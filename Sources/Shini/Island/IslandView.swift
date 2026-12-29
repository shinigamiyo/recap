import SwiftUI
import ShiniCore

extension IslandController.Mode {
    var accent: Color {
        switch self {
        case .running: return Color(red: 1, green: 0.32, blue: 0.38)
        case .attention, .paused: return Color(red: 1, green: 0.72, blue: 0.31)
        case .processing: return Color(red: 0.72, green: 0.64, blue: 1)
        case .result: return Color(red: 0.30, green: 0.9, blue: 0.72)
        case .call, .idle: return Color(red: 0.38, green: 0.67, blue: 1)
        }
    }
}

struct IslandStatus {
    var mode: IslandController.Mode
    var time: Double = 0
    var level: Double = 0
    var demo = false
    var muted = false
    var cloud = false
    var warning = false
    var marked = false

    @MainActor
    init(_ island: IslandController, live: Readout, draft: LiveDraft, model: Workspace) {
        mode = island.mode
        demo = island.trial != nil
        time = mode == .result || mode == .attention
            ? (island.trial?.elapsed ?? model.finishedPage?.duration ?? 0) : island.elapsed
        muted = island.muted
        cloud = !demo && mode.live && draft.cloud && draft.enabled
        warning = !demo && mode.live && (island.warning != nil || draft.cloudWarning != nil)
        marked = mode.live && island.feedback != nil
        if mode == .running {
            if demo {
                level = muted ? 0 : 0.56 + 0.19 * cos(time * 3.2) + 0.17 * sin(time * 8.7)
            } else {
                // Both channels matter. Never simulate speech for a silent input.
                for (side, signal) in live.signals where live.expects(side) && live.elapsed - signal.receivedAt < 0.8 {
                    level = max(level, min(1, sqrt(Double(max(0, signal.peak))) * 1.65))
                }
            }
        }
    }

    init(mode: IslandController.Mode, time: Double = 0, level: Double = 0, demo: Bool = false) {
        self.mode = mode
        self.time = time
        self.level = level
        self.demo = demo
    }

    var tint: Color { marked ? .mint : (demo && mode == .running ? Paper.sky : mode.accent) }
    var spoken: String {
        switch mode {
        case .running, .paused:
            return (demo ? "Проба. " : "") + (mode == .paused ? "Пауза " : "Идёт запись ") + stamp(time)
        case .processing: return "Обработка"
        case .result: return demo ? "Проба завершена" : "Запись сохранена"
        case .attention: return "Проверьте запись"
        case .call: return "Подготовить запись звонка"
        case .idle: return AppProfile.displayName
        }
    }
}

struct IslandView: View {
    @ObservedObject var island: IslandController
    @ObservedObject var motion: IslandMotion
    @ObservedObject var model: Workspace
    @ObservedObject var live: Live
    @ObservedObject var draft: LiveDraft
    @Environment(\.accessibilityReduceMotion) private var reduced

    var body: some View {
        let status = IslandStatus(island, live: live.value, draft: draft, model: model)
        IslandSurface(form: motion.current, layout: motion.layout, status: status, reduced: reduced) {
            CallControls(island: island, model: model, live: live, draft: draft)
                .allowsHitTesting(island.open && motion.current.reveal > 0.65)
                .accessibilityHidden(!island.open)
        } header: { header in
            header
                .contentShape(Rectangle())
                .onTapGesture { island.tap() }
                .simultaneousGesture(DragGesture(minimumDistance: 5, coordinateSpace: .global)
                    .onChanged { _ in motion.move() }
                    .onEnded { _ in motion.commit(model) })
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("Островок · " + status.spoken)
                .accessibilityHint(island.open ? "Свернуть" : "Развернуть")
                .accessibilityAddTraits(.isButton)
                .accessibilityAction { island.tap() }
        }
        .onHover { inside in island.hover(inside) }
        .onExitCommand { if island.trial != nil { island.endTrial() } else { island.decline() } }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .ignoresSafeArea()
        .environment(\.colorScheme, .dark)
    }
}

/// The header follows the outline, while controls retain their final width.
/// On reversal the same layers retrace their path without reflowing the text.
struct IslandSurface<Controls: View, Header: View>: View {
    let form: IslandForm
    let layout: IslandLayout
    let status: IslandStatus
    let reduced: Bool
    @ViewBuilder let controls: () -> Controls
    @ViewBuilder let header: (IslandHeader) -> Header

    var body: some View {
        let outline = IslandOutline(shoulder: form.shoulder, radius: form.radius)
        let show = min(1, max(0, (form.reveal - 0.32) / 0.68))
        ZStack(alignment: .top) {
            Color.black
            RadialGradient(colors: [status.tint.opacity(0.20), .clear], center: .bottomLeading,
                           startRadius: 0, endRadius: form.width * 0.76)
                .opacity(0.22 + 0.78 * form.reveal)
                .animation(reduced ? nil : .easeInOut(duration: 0.26), value: status.tint)
            if form.reveal > 0.001 {
                controls()
                    .frame(width: layout.fullWidth - 32, height: layout.details, alignment: .top)
                    .scaleEffect(reduced ? 1 : 0.963 + 0.037 * show, anchor: .top)
                    .offset(y: form.header - (reduced ? 0 : 9 * (1 - show)))
                    .blur(radius: reduced ? 0 : (1 - show) * 3.6)
                    .opacity(show)
            }
            header(IslandHeader(status: status, form: form, reduced: reduced))
                .frame(width: form.width, height: form.header)
        }
        .frame(width: form.size.width, height: form.height, alignment: .top)
        .clipShape(outline)
        .overlay {
            outline.stroke(.white.opacity(layout.docked ? 0.06 : 0.16), lineWidth: 0.9)
                .allowsHitTesting(false)
        }
        .foregroundStyle(.white)
        .contentShape(outline)
    }
}

private struct IslandFade: ViewModifier {
    let fraction: CGFloat
    func body(content: Content) -> some View {
        content.blur(radius: 3 * fraction)
            .scaleEffect(1 - 0.045 * fraction)
            .opacity(1 - fraction)
    }
}

struct IslandHeader: View {
    let status: IslandStatus
    let form: IslandForm
    let reduced: Bool
    private static let mascot = Bundle.main.url(forResource: "ShiniBuddy", withExtension: "png")
        .flatMap { NSImage(contentsOf: $0) }
    private var wide: Bool {
        guard form.shoulder > 0 else { return true }
        return form.reveal >= 0.82 && status.mode != .processing && status.mode != .attention
    }
    private var swap: AnyTransition {
        reduced ? .opacity : .modifier(active: IslandFade(fraction: 1), identity: IslandFade(fraction: 0))
    }

    var body: some View {
        HStack(spacing: 0) {
            HStack(spacing: 7) {
                leading
                if status.mode.live {
                    Text(stamp(status.time)).font(.system(size: 13.5, weight: .semibold, design: .rounded))
                        .monospacedDigit().contentTransition(reduced ? .identity : .numericText())
                        .animation(reduced ? nil : .easeOut(duration: 0.17), value: Int(status.time))
                    if status.demo && form.shoulder == 0 && form.reveal > 0.8 { badge("Проба") }
                } else if wide {
                    Text(title).font(.system(size: 13, weight: .semibold)).tracking(-0.2)
                        .transition(.opacity)
                }
            }
            .fixedSize()
            Spacer(minLength: 3)
            HStack(spacing: 6) {
                if status.cloud { Image(systemName: "cloud.fill").foregroundStyle(Color.cyan).font(.system(size: 11)) }
                if status.warning { Image(systemName: "exclamationmark.triangle.fill").foregroundStyle(.orange).font(.system(size: 11)) }
                if status.muted && status.mode.live && !status.warning {
                    Image(systemName: "mic.slash.fill").foregroundStyle(.orange).font(.system(size: 11))
                }
                trailing
            }
            .fixedSize()
        }
        .padding(.horizontal, 12 + 6 * form.reveal)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .animation(reduced ? nil : .timingCurve(0.22, 1, 0.36, 1, duration: 0.28), value: status.mode)
        .animation(reduced ? nil : .easeOut(duration: 0.2), value: status.marked)
        .lineLimit(1)
    }

    private var title: String {
        switch status.mode {
        case .idle: return AppProfile.displayName
        case .call: return "Звонок"
        case .result: return "Готово"
        case .attention: return "Проверить"
        case .processing: return "Обработка"
        case .paused, .running: return ""
        }
    }

    private func badge(_ title: String) -> some View {
        Text(title).font(.system(size: 10, weight: .semibold))
            .foregroundStyle(.white.opacity(0.87)).padding(.horizontal, 6).padding(.vertical, 3)
            .background(.white.opacity(0.15), in: Capsule())
    }

    @ViewBuilder private var leading: some View {
        switch status.mode {
        case .idle:
            Group {
                if let art = Self.mascot {
                    Image(nsImage: art).resizable().interpolation(.high).scaledToFit()
                } else { Image(systemName: "headphones").foregroundStyle(status.tint) }
            }
            .frame(width: 26 + 5 * form.lift, height: 26 + 5 * form.lift)
            .rotationEffect(.degrees(reduced ? 0 : -6 * form.lift))
            .transition(swap)
        case .running:
            if status.demo {
                Image(systemName: "play.circle.fill")
                    .font(.system(size: 15, weight: .semibold)).foregroundStyle(Paper.sky)
                    .transition(swap)
            } else {
                Circle().fill(status.mode.accent).frame(width: 8, height: 8)
                    .background(Circle().fill(status.mode.accent.opacity(0.22)).padding(-3))
                    .shadow(color: status.mode.accent.opacity(0.4), radius: 5)
                    .padding(.horizontal, 3).transition(swap)
            }
        case .processing:
            if reduced { glyph("hourglass") }
            else { ProgressView().controlSize(.mini).frame(width: 16, height: 16).transition(swap) }
        case .paused: glyph("pause.fill")
        case .attention: glyph("exclamationmark.triangle.fill")
        case .result: glyph("checkmark.circle.fill")
        case .call: glyph("phone.fill")
        }
    }

    private func glyph(_ symbol: String) -> some View {
        Image(systemName: symbol).font(.system(size: 15, weight: .semibold))
            .foregroundStyle(status.mode.accent).transition(swap)
    }

    @ViewBuilder private var trailing: some View {
        if status.marked && !status.warning && !status.cloud && !status.muted && form.reveal < 0.5 {
            HStack(spacing: 5) {
                Image(systemName: "bookmark.fill")
                Text("Метка")
            }.font(.system(size: 11.5, weight: .semibold)).foregroundStyle(.mint).transition(swap)
        } else if status.mode == .result || status.mode == .attention {
            Text(stamp(status.time)).monospacedDigit().font(.system(size: 12, weight: .medium))
                .foregroundStyle(.white.opacity(0.82)).transition(swap)
        } else if status.mode == .call {
            glyph("video.fill")
        } else if status.mode == .processing {
            glyph("sparkles")
        } else {
            IslandWave(status: status, hover: form.lift, reduced: reduced).transition(swap)
        }
    }
}

struct IslandWave: View {
    let status: IslandStatus
    let hover: CGFloat
    let reduced: Bool

    private func height(_ index: Int) -> CGFloat {
        let curve = [0.19, 0.48, 0.88, 0.43, 0.95, 0.67, 0.38, 0.62, 0.21][index]
        if status.mode == .idle {
            return 3 + 13 * curve + (reduced ? 0 : hover * 5 * sin(Double(index) * 1.7 + hover * 4))
        }
        guard status.mode == .running else { return 3 }
        let t = status.time
        let amplitude = reduced ? curve : abs(sin(6.7 * t - Double(index) * 0.84) * 0.62 + curve * 0.8)
        return 3 + min(19, status.level * (3 + 15 * amplitude))
    }

    var body: some View {
        HStack(spacing: 2) {
            ForEach(0..<9, id: \.self) { i in
                Capsule()
                    .fill(LinearGradient(colors: [status.tint, status.tint.opacity(0.72)],
                                         startPoint: .top, endPoint: .bottom))
                    .frame(width: 2.5, height: max(2.5, height(i)))
            }
        }
        .frame(height: 24)
        .shadow(color: status.tint.opacity(0.22), radius: 4)
        .animation(reduced ? nil : .easeInOut(duration: 0.175), value: status.time)
        .animation(reduced ? nil : .easeOut(duration: 0.18), value: status.level)
        .accessibilityHidden(true)
    }
}
