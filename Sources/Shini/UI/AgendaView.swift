import EventKit
import SwiftUI
import ShiniCore

struct AgendaView: View {
    @ObservedObject var model: Workspace
    let project: String
    @StateObject private var agenda = Agenda()
    @State private var day = Date()
    @State private var preparing: Appointment?
    @State private var managing = false
    @State private var requesting = false
    @State private var launchError: String?
    private static let google = Bundle.main.url(forResource: "GoogleCalendar", withExtension: "png")
        .flatMap { NSImage(contentsOf: $0) }
    private static let internet = "com.apple.Internet-Accounts-Settings.extension"
    private var blocked: Bool {
        let status = EKEventStore.authorizationStatus(for: .event)
        return status == .denied || status == .restricted
    }

    var body: some View {
        if let item = preparing {
            let join: (() -> Void)? = item.link.map { url in { _ = NSWorkspace.shared.open(url) } }
            StartSheet(model: model, project: project.isEmpty ? item.calendar : project, title: item.title,
                       occurrence: item.id, context: item.service + "  ·  " + item.clock, withoutCapture: join, join: join)
        } else {
            let calendar = AgendaMonth.calendar
            let linked = Set(agenda.items.map(\.id))
            let pages = model.meetings.filter {
                calendar.isDate($0.date, inSameDayAs: day) && !linked.contains($0.recordedOccurrence ?? "")
            }.sorted { $0.date > $1.date }
            AgendaPanel(day: $day, managing: $managing, today: Date(),
                        marked: Set(model.meetings.map { calendar.startOfDay(for: $0.date) }),
                        events: agenda.items.map(eventRow), recordings: pages.map(recordingRow),
                        sources: agenda.calendars.map(sourceRow),
                        authorized: agenda.connected, blocked: blocked, problem: launchError ?? agenda.problem,
                        google: Self.google, request: request,
                        addGoogle: { settings(Self.internet + "?ADD_ACCOUNT", fallback: Self.internet) },
                        accounts: { settings(Self.internet) }, openMac: openMac, close: { model.sheet = nil })
                .onAppear { agenda.refresh(day) }
                .onChange(of: day) { _, date in agenda.refresh(date) }
                .onReceive(NotificationCenter.default.publisher(for: .EKEventStoreChanged)) { _ in agenda.refresh(day) }
                .onReceive(NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)) { _ in
                    agenda.refresh(day)
                }
        }
    }

    private func request() {
        guard !requesting else { return }
        if blocked {
            settings("com.apple.preference.security?Privacy_Calendars", fallback: "com.apple.settings.PrivacySecurity.extension")
            return
        }
        requesting = true
        Task { @MainActor in
            defer { requesting = false }
            let original = day
            await agenda.connect(on: original)
            if day != original { agenda.refresh(day) }
        }
    }

    private func settings(_ pane: String, fallback: String? = nil) {
        launchError = nil
        for path in [pane, fallback].compactMap({ $0 }) {
            if let url = URL(string: "x-apple.systempreferences:" + path), NSWorkspace.shared.open(url) { return }
        }
        launchError = pane == Self.internet || fallback == Self.internet
            ? "Откройте «Учётные записи интернета» в системных настройках."
            : "Откройте «Конфиденциальность и безопасность» → «Календари» в системных настройках."
        if let app = NSWorkspace.shared.urlForApplication(withBundleIdentifier: "com.apple.systempreferences") {
            NSWorkspace.shared.open(app)
        }
    }

    private func openMac() {
        if let url = NSWorkspace.shared.urlForApplication(withBundleIdentifier: "com.apple.iCal"),
           NSWorkspace.shared.open(url) { launchError = nil; return }
        launchError = "Не удалось открыть приложение «Календарь»."
    }

    private func sourceRow(_ calendar: EKCalendar) -> AgendaSource {
        let id = calendar.calendarIdentifier
        let checked = agenda.selected.contains(id)
        return AgendaSource(id: id, name: calendar.title, account: calendar.source?.title ?? "На Mac",
                            color: calendar.color.map { Color(nsColor: $0) } ?? .blue,
                            selected: checked, toggle: {
            agenda.select(calendar, enabled: !checked, day: day)
        })
    }

    private func recordingRow(_ page: Meeting) -> AgendaEntry {
        let id = page.id
        let generic = "Встреча " + page.date.formatted(date: .numeric, time: .shortened)
        let title = page.title == generic ? (page.project.isEmpty || page.project == "Личное" ? "Запись встречи" : page.project) : page.title
        let status: String
        if !page.warnings.isEmpty || page.phase == .interrupted { status = "Проверьте запись" }
        else if page.phase == .writing { status = page.phase.rawValue }
        else if !page.overview.isEmpty { status = "Итоги готовы" }
        else if page.complete || !page.hasAudio && !page.lines.isEmpty { status = "Текст готов" }
        else if page.hasAudio { status = "Аудио сохранено" }
        else { status = page.phase.rawValue }
        let duration = page.duration > 0 ? stamp(page.duration) + "  ·  " : ""
        return AgendaEntry(id: id.uuidString, time: page.date, title: title, detail: duration + status,
                           symbol: page.hasAudio ? "waveform" : "doc.text", open: { model.showMeeting(id) })
    }

    private func eventRow(_ event: Appointment) -> AgendaEntry {
        let id = model.meetings.first { $0.recordedOccurrence == event.id }?.id
        let minutes = Int(event.end.timeIntervalSince(event.time) / 60)
        let name = event.link == nil ? event.calendar : event.service
        let detail = minutes > 0 ? name + "  ·  \(minutes) мин" : name
        let join: (() -> Void)? = event.link.map { url in { _ = NSWorkspace.shared.open(url) } }
        return AgendaEntry(id: event.id, time: event.time, title: event.title, detail: detail,
                           symbol: id != nil ? "waveform" : (event.link == nil ? "calendar" : "video"),
                           actionTitle: id != nil ? "К записи" : (event.link == nil ? "Подготовить" : "К звонку"),
                           join: join, open: {
            if let id { model.showMeeting(id) } else { preparing = event }
        })
    }
}
