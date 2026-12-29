import AppKit
import Combine
import SwiftUI
import ShiniCore

@MainActor
final class IslandController: NSObject, ObservableObject {
    @Published private(set) var expanded = false
    @Published private(set) var hint: CallHint?
    @Published private(set) var offering = false
    private var offers = CallOffer()
    private var linkTask: Task<Void, Never>?
    private var offerTimeout: Task<Void, Never>?
    private var callPoll: AnyCancellable?
    private var lastFinished: UUID?
    private var finishedSource: CallHint?
    private let model: Workspace
    private var mirrors = [CameraPanel]()
    private let panel = CameraPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                                backing: .buffered, defer: false)
    private var subscriptions = Set<AnyCancellable>()
    var editingSpeaker = false
    private var closeTask: Task<Void, Never>?

    init(_ model: Workspace) {
        self.model = model
        super.init()
        configure(panel)
        model.tryIsland = { [weak self] in self?.startTrial() }
        model.live.$value.map { ($0.warning != nil ? 1 : 0) + ($0.elapsed >= 3600 ? 2 : 0) }
            .removeDuplicates().receive(on: RunLoop.main)
            .sink { [weak self] _ in if self?.model.recording == true { self?.place() } }
            .store(in: &subscriptions)
        NotificationCenter.default.publisher(for: NSApplication.didChangeScreenParametersNotification)
            .receive(on: RunLoop.main).sink { [weak self] _ in self?.place() }.store(in: &subscriptions)
        model.objectWillChange.receive(on: RunLoop.main).sink { [weak self] _ in
            self?.refresh()
        }.store(in: &subscriptions)
        NSWorkspace.shared.notificationCenter.publisher(for: NSWorkspace.didActivateApplicationNotification)
            .receive(on: RunLoop.main).sink { [weak self] _ in self?.refresh() }.store(in: &subscriptions)
        refresh()
    }

    private func configure(_ panel: CameraPanel) {
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = true
        panel.isMovable = false
        panel.becomesKeyOnlyIfNeeded = true
        panel.title = "Островок \(AppProfile.displayName)"
        panel.isFloatingPanel = true
        panel.hidesOnDeactivate = false
        panel.isReleasedWhenClosed = false
        panel.acceptsMouseMovedEvents = true
        panel.level = NSWindow.Level(rawValue: NSWindow.Level.statusBar.rawValue + 1)
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        let view = NSHostingView(rootView: IslandView(island: self, motion: panel.motion, model: model, live: model.live, draft: model.draft))
        view.sizingOptions = []
        panel.contentView = view
    }

    private func hide() {
        expandTask?.cancel()
        closeTask?.cancel()
        hovering = false
        ignoreUntilLeave = false
        if peeking { peeking = false }
        if expanded { expanded = false }
        panel.motion.hide()
        mirrors.forEach { $0.motion.hide() }
    }

    // Workspace changes and app activation restart polling when needed.
    // Avoid a permanent 1.5 s timer during a call or with suggestions off.
    private func syncCallPolling() {
        guard model.prefs.island, !model.hiddenOverlays, model.mode == .idle, model.progress == nil,
              model.sheet == nil, model.prefs.suggestCalls ?? true else {
            callPoll?.cancel()
            callPoll = nil
            return
        }
        guard callPoll == nil else { return }
        callPoll = Timer.publish(every: 1.5, tolerance: 0.25, on: .main, in: .common)
            .autoconnect().sink { [weak self] _ in
                guard let self, !self.model.busy else { return }
                self.refresh()
            }
    }

    private func refresh() {
        syncCallPolling()
        if trial != nil {
            if model.busy || model.sheet != nil || (trialStartedWithIsland && !model.prefs.island) || model.hiddenOverlays {
                cancelTrial()
                expanded = false
                peeking = false
            } else { place(); return }
        }
        guard model.prefs.island, !model.hiddenOverlays else {
            linkTask?.cancel()
            linkTask = nil
            dismissOffer()
            hide()
            if hint != nil { hint = nil }
            return
        }
        let next = !model.busy && model.sheet == nil && (model.prefs.suggestCalls ?? true) ? CallHint.current() : nil
        if let next, model.prefs.chromeLinks == true, next.chromeCandidate {
            guard linkTask == nil else { return }
            linkTask = Task { [weak self] in
                let resolved = await next.resolvingLink()
                guard !Task.isCancelled, let self else { return }
                self.linkTask = nil
                self.present(resolved)
            }
        } else {
            linkTask?.cancel()
            linkTask = nil
            present(next)
        }
    }

    private func present(_ next: CallHint?) {
        let justFinished = model.finishedID != nil && lastFinished != model.finishedID
        lastFinished = model.finishedID
        if justFinished { finishedSource = next }
        if next != finishedSource || lastFinished == nil { finishedSource = nil }
        let visible = next == finishedSource ? nil : next
        // Preserve the suggestion across a brief focus switch. recordHint revalidates the source.
        if visible == nil, offering, !model.busy, model.sheet == nil, model.prefs.suggestCalls ?? true {
            place()
            return
        }
        if visible != hint {
            dismissOffer()
            hint = visible
        }
        if offers.shouldShow(next, now: ProcessInfo.processInfo.systemUptime, suppress: justFinished) {
            offering = true
            offerTimeout = Task { [weak self] in
                try? await Task.sleep(for: .seconds(12))
                guard !Task.isCancelled else { return }
                self?.dismissOffer()
            }
        }
        place()
    }

    func dismissOffer() {
        offerTimeout?.cancel()
        offerTimeout = nil
        guard offering else { return }
        offering = false
        place()
    }

    enum Mode: Hashable {
        case idle, call, running, paused, processing, result, attention
        var live: Bool { self == .running || self == .paused }
    }

    struct Trial {
        var mode = Mode.running
        var elapsed = 0.0
        var muted = false
        var marks = 0
    }

    @Published private(set) var trial: Trial?
    @Published private(set) var feedback: String?
    @Published private(set) var peeking = false
    private var feedbackTask: Task<Void, Never>?
    private var expandTask: Task<Void, Never>?
    private var trialTask: Task<Void, Never>?
    private var completionTask: Task<Void, Never>?
    private var hovering = false
    private var ignoreUntilLeave = false
    private var trialPinned = false
    private var trialStartedWithIsland = false

    var mode: Mode {
        if let trial { return trial.mode }
        if model.recording { return model.mode == .paused ? .paused : .running }
        if model.busy { return .processing }
        if let page = model.finishedPage, model.prefs.layout.showResult, hint?.service == nil {
            return page.phase == .interrupted || !page.warnings.isEmpty ? .attention : .result
        }
        if hint != nil && model.sheet == nil { return .call }
        return .idle
    }

    var open: Bool { expanded || offering || trialPinned }
    var muted: Bool { trial?.muted ?? model.micMuted }
    var elapsed: Double { trial?.elapsed ?? model.live.value.elapsed }
    var warning: String? { trial == nil && model.recording ? model.live.value.warning : nil }
    var showsLine: Bool { trial != nil || model.prefs.layout.showText || warning != nil }

    private func place() {
        let options = model.prefs.layout
        let enabled = trial != nil || (model.prefs.island && !model.hiddenOverlays &&
            (options.idle || model.busy || offering || (options.showResult && model.finishedID != nil)))
        guard enabled, let primary = NSScreen.screens.first(where: { $0.safeAreaInsets.top > 0 })
                ?? NSScreen.main else { hide(); return }
        let side: CGFloat
        let details: CGFloat
        switch mode {
        case .running, .paused:
            side = elapsed >= 3600 || (trial == nil && model.draft.cloud) ? 102 : 81
            details = showsLine ? 126 : 60
        case .processing: side = 60; details = 68
        case .call: side = 65; details = 122
        case .attention, .result: side = 70; details = 94
        case .idle: side = 56; details = 61
        }

        func show(_ target: CameraPanel, on screen: NSScreen) {
            let notch = (screen.auxiliaryTopRightArea?.minX ?? screen.frame.midX) -
                        (screen.auxiliaryTopLeftArea?.maxX ?? screen.frame.midX)
            let metrics = IslandLayout(settings: options, notch: notch, safeTop: screen.safeAreaInsets.top,
                                       side: side, details: details, limit: screen.frame.width)
            let form = metrics.form(open: open, peek: peeking && !open)
            target.motion.place(panel: target, screen: screen, layout: metrics, goal: form,
                                preferences: options)
        }

        show(panel, on: primary)
        let others = options.external ? NSScreen.screens.filter { $0 != primary } : []
        while mirrors.count < others.count {
            let mirror = CameraPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                                     backing: .buffered, defer: false)
            configure(mirror)
            mirrors.append(mirror)
        }
        for (i, mirror) in mirrors.enumerated() {
            if i < others.count { show(mirror, on: others[i]) }
            else { mirror.motion.hide() }
        }
    }

    func decline() {
        expandTask?.cancel()
        closeTask?.cancel()
        ignoreUntilLeave = hovering
        expanded = false
        peeking = false
        trialPinned = false
        dismissOffer()
        place()
    }

    func tap() {
        if open { decline(); return }
        ignoreUntilLeave = false
        expandTask?.cancel()
        closeTask?.cancel()
        expanded = true
        place()
    }

    func hover(_ inside: Bool) {
        guard hovering != inside else { return }
        hovering = inside
        closeTask?.cancel()
        expandTask?.cancel()
        if inside {
            guard !ignoreUntilLeave else { return }
            if open { expanded = true; return }
            peeking = true
            place()
            expandTask = Task { [weak self] in
                try? await Task.sleep(for: .milliseconds(260))
                guard !Task.isCancelled, let self, self.hovering, !self.ignoreUntilLeave else { return }
                if self.model.prefs.haptics {
                    NSHapticFeedbackManager.defaultPerformer.perform(.alignment, performanceTime: .now)
                }
                self.expanded = true
                self.place()
            }
        } else {
            ignoreUntilLeave = false
            closeTask = Task { [weak self] in
                try? await Task.sleep(for: .milliseconds(self?.open == true ? 185 : 80))
                guard !Task.isCancelled, let self, !self.editingSpeaker, !self.hovering else { return }
                self.expanded = false
                self.peeking = false
                self.trialPinned = false
                self.place()
            }
        }
    }

    func showApp() {
        if trial != nil { endTrial() }
        decline()
        model.showWindow()
    }

    func startRecording() {
        guard trial == nil else { return }
        decline()
        model.requestStart()
    }

    // The test has its own clock and transport. It never writes to the
    // recording state, creates meetings or instantiates a capture session.
    func startTrial() {
        guard !model.busy, model.sheet == nil else { return }
        trialTask?.cancel()
        completionTask?.cancel()
        clearFeedback()
        linkTask?.cancel()
        linkTask = nil
        dismissOffer()
        hint = nil
        if model.hiddenOverlays { model.hiddenOverlays = false }
        trialStartedWithIsland = model.prefs.island
        trial = Trial()
        trialPinned = true
        expanded = true
        ignoreUntilLeave = false
        closeTask?.cancel()
        expandTask?.cancel()
        place()
        startTrialClock()
    }

    private func startTrialClock() {
        trialTask?.cancel()
        trialTask = Task { [weak self] in
            var previous = ProcessInfo.processInfo.systemUptime
            while !Task.isCancelled {
                try? await Task.sleep(for: .milliseconds(150))
                guard !Task.isCancelled, let self, var current = self.trial, current.mode == .running else { return }
                let now = ProcessInfo.processInfo.systemUptime
                current.elapsed = min(45, current.elapsed + min(0.35, now - previous))
                self.trial = current
                if current.elapsed >= 45 { self.stop(); return }
                previous = now
            }
        }
    }

    func endTrial() {
        if trial == nil { return }
        cancelTrial()
        decline()
        refresh()
    }

    private func cancelTrial() {
        trialTask?.cancel()
        trialTask = nil
        completionTask?.cancel()
        completionTask = nil
        clearFeedback()
        trialPinned = false
        trial = nil
    }

    private func clearFeedback() {
        feedbackTask?.cancel()
        if feedback != nil { feedback = nil }
    }

    func toggleMic() {
        if trial != nil { trial?.muted.toggle() } else { model.toggleMic() }
    }

    func pause() {
        clearFeedback()
        if let value = trial {
            guard value.mode.live else { return }
            if value.mode == .paused {
                trial?.mode = .running
                startTrialClock()
            } else {
                trialTask?.cancel()
                trial?.mode = .paused
            }
        } else { model.pause() }
        place()
    }

    func mark() {
        if trial != nil { trial?.marks += 1 }
        else {
            let count = model.activePage?.flags.count
            model.mark()
            guard let count, model.activePage?.flags.count == count + 1 else { return }
        }
        clearFeedback()
        feedback = "Метка · " + stamp(elapsed)
        feedbackTask = Task { [weak self] in
            try? await Task.sleep(for: .milliseconds(1550))
            guard !Task.isCancelled else { return }
            self?.feedback = nil
        }
    }

    func stop() {
        clearFeedback()
        if trial == nil { model.finish(); return }
        trialTask?.cancel()
        trial?.mode = .result
        trialPinned = true
        place()
        completionTask = Task { [weak self] in
            try? await Task.sleep(for: .seconds(9))
            guard !Task.isCancelled else { return }
            self?.endTrial()
        }
    }
}

struct Meter: View {
    let side: Side
    let reading: Readout
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let signal = reading.signals[side] ?? Signal()
        let level = reading.elapsed - signal.receivedAt > 0.8 ? 0 : sqrt(signal.peak)
        let active = scheme == .dark ? Paper.sky : Paper.ink
        HStack(spacing: 2) {
            ForEach(0..<7, id: \.self) { i in
                Capsule()
                    .fill(Float(i) < level * 10 ? active : Color.secondary.opacity(0.38))
                    .frame(width: 3, height: CGFloat([5, 10, 14, 8, 15, 11, 6][i]))
            }
        }.accessibilityLabel(side.rawValue + (level > 0.05 ? " · есть звук" : " · тишина"))
    }
}
