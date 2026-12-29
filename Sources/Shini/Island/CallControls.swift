import SwiftUI
import ShiniCore

struct CallControls: View {
    @ObservedObject var island: IslandController
    @State private var naming: Line?
    @State private var person = ""
    @FocusState private var typing: Bool
    @ObservedObject var model: Workspace
    @ObservedObject var live: Live
    @ObservedObject var draft: LiveDraft
    @Environment(\.accessibilityReduceMotion) private var reduced

    private func endNaming() {
        naming = nil
        typing = false
        island.editingSpeaker = false
    }

    private func saveName() {
        guard let naming, !person.clean.isEmpty else { return }
        do { try draft.name(naming, as: person, in: model); endNaming() }
        catch { model.notice = error.localizedDescription }
    }

    var body: some View {
        VStack(spacing: 0) {
            switch island.mode {
            case .idle: idleRow
            case .call: suggestion
            case .processing:
                HStack(spacing: 10) {
                    Text(model.progress ?? (model.mode == .closing ? "Сохраняю запись…" :
                        (model.soundCheck.capturing ? "Проверка звука" : "Готовлю запись…")))
                        .font(.system(size: 13, weight: .medium)).lineLimit(2)
                    Spacer(minLength: 4)
                    revealButton
                }.padding(.top, 5)
            case .result, .attention: completion
            case .running, .paused:
                if island.showsLine {
                    liveText.frame(maxWidth: .infinity, minHeight: 66, maxHeight: 66, alignment: .topLeading)
                }
                IslandTransport(paused: island.mode == .paused, muted: island.muted,
                                room: island.trial == nil && model.capture?.microphoneOnly == true,
                                marked: island.feedback != nil, mic: island.toggleMic,
                                mark: island.mark, pause: island.pause, stop: island.stop)
                    .padding(.top, 5)
            }
        }
        .buttonStyle(.plain)
        .frame(maxWidth: .infinity, alignment: .leading)
        .animation(reduced ? .easeOut(duration: 0.1) : .timingCurve(0.22, 1, 0.36, 1, duration: 0.25), value: island.mode)
        .onDisappear { endNaming() }
        .onChange(of: model.recordingID) { _, _ in endNaming() }
        .onExitCommand { if naming != nil { endNaming() } else { island.decline() } }
    }

    private var idleRow: some View {
        HStack(spacing: 8) {
            Button(action: island.startRecording) {
                HStack(spacing: 7) {
                    Image(systemName: "record.circle.fill").foregroundStyle(Color(red: 0.9, green: 0.13, blue: 0.23))
                        .font(.system(size: 16, weight: .semibold))
                    Text("Новая запись")
                }.frame(maxWidth: .infinity)
            }.buttonStyle(IslandKey(kind: .bright)).disabled(model.sheet != nil)
            Button("Проба", systemImage: "play.fill", action: island.startTrial)
                .buttonStyle(IslandKey()).disabled(model.sheet != nil)
                .help("Попробовать островок без записи звука")
            revealButton
        }.padding(.top, 6)
    }

    private var revealButton: some View {
        Button("Открыть \(AppProfile.displayName)", systemImage: "arrow.up.right", action: island.showApp)
            .labelStyle(.iconOnly).buttonStyle(IslandKey(icon: true)).help("Открыть \(AppProfile.displayName)")
    }

    @ViewBuilder private var suggestion: some View {
        if let hint = island.hint {
            let allowed = CaptureAccess().ready
            VStack(alignment: .leading, spacing: 5) {
                Text(hint.service ?? hint.name).font(.system(size: 14, weight: .semibold)).lineLimit(1)
                Text((hint.browser ? "Все вкладки " + hint.name : hint.name)
                     + (model.muteNext ? " · без микрофона" : " и микрофон независимо от звонка")
                     + ". Убедитесь, что все согласны на запись.")
                    .foregroundStyle(.white.opacity(0.72)).font(.system(size: 12)).lineLimit(3)
                    .frame(maxWidth: .infinity, minHeight: 34, alignment: .leading)
                HStack {
                    Button(allowed ? "Настроить запись" : "Проверить доступ",
                           systemImage: allowed ? "record.circle" : "lock.open", action: island.startRecording)
                        .buttonStyle(IslandKey(kind: .bright))
                    Button("Позже", action: island.decline).buttonStyle(IslandKey())
                    Spacer()
                    revealButton
                }.padding(.top, 4)
            }.padding(.top, 1)
        }
    }

    private var completion: some View {
        VStack(alignment: .leading, spacing: 11) {
            if let trial = island.trial {
                Text("Проба завершена · Аудио не записывалось")
                    .font(.system(size: 13, weight: .medium)).lineLimit(1)
                HStack(spacing: 8) {
                    Button("Готово", systemImage: "checkmark", action: island.endTrial)
                        .buttonStyle(IslandKey(kind: .bright))
                    Button("Повторить", systemImage: "arrow.clockwise", action: island.startTrial)
                        .buttonStyle(IslandKey())
                    Spacer(minLength: 2)
                    Label(String(trial.marks), systemImage: "bookmark.fill")
                        .font(.system(size: 12, weight: .medium)).foregroundStyle(.mint)
                }
            } else if let page = model.finishedPage {
                Text(page.title).font(.system(size: 14, weight: .semibold)).lineLimit(1)
                HStack {
                    Button(island.mode == .attention ? "Проверить запись" : "Открыть встречу",
                           systemImage: "arrow.up.right") {
                        island.decline()
                        model.openResult(page)
                    }.buttonStyle(IslandKey(kind: .bright))
                    Spacer()
                    Button("Скрыть результат", systemImage: "xmark") {
                        island.decline()
                        model.finishedID = nil
                    }.labelStyle(.iconOnly).buttonStyle(IslandKey(icon: true)).help("Скрыть результат")
                }
            }
        }.frame(maxWidth: .infinity, alignment: .leading).padding(.top, 6)
    }

    @ViewBuilder private var liveText: some View {
        if let trial = island.trial {
            IslandTrialLine(time: trial.elapsed, paused: trial.mode == .paused, muted: trial.muted,
                            feedback: island.feedback)
        } else if let line = naming {
            VStack(alignment: .leading, spacing: 5) {
                Text(stamp(line.at) + "  " + line.text).lineLimit(1).font(.caption)
                HStack {
                    TextField("Кто говорит?", text: $person).focused($typing).onSubmit(saveName)
                        .textFieldStyle(.roundedBorder)
                    Button("Готово", action: saveName).buttonStyle(IslandKey(kind: .bright)).disabled(person.clean.isEmpty)
                    Button("Отмена", systemImage: "xmark", action: endNaming)
                        .labelStyle(.iconOnly).buttonStyle(IslandKey(icon: true))
                }
            }.onAppear { typing = true }
        } else {
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 8) {
                    if let feedback = island.feedback {
                        Label(feedback, systemImage: "bookmark.fill").foregroundStyle(.mint)
                    } else if island.mode == .paused {
                        Label("На паузе", systemImage: "pause.fill").foregroundStyle(island.mode.accent)
                    } else if island.warning != nil {
                        Text("Проверьте звук").foregroundStyle(.orange)
                    } else if let line = draft.visible.last {
                        Text(line.participant).foregroundStyle(Paper.sky)
                    } else {
                        Text(model.activePage?.title ?? "Идёт запись").foregroundStyle(Paper.sky)
                    }
                    Spacer(minLength: 2)
                    if let remote = draft.visible.last(where: { $0.side == .system }), island.mode == .running {
                        Button {
                            person = remote.name ?? ""
                            naming = remote
                            island.editingSpeaker = true
                        } label: { Label("Кто говорил · " + stamp(remote.at), systemImage: "pencil") }
                            .foregroundStyle(.white.opacity(0.78))
                    }
                }.lineLimit(1).font(.system(size: 12, weight: .semibold))
                Group {
                    if island.mode == .paused { Text(model.activePage?.title ?? "Запись приостановлена") }
                    else if let warning = island.warning { Text(warning).foregroundStyle(.orange) }
                    else if let line = draft.visible.last { Text(line.text).truncationMode(.head) }
                    else if draft.enabled { Text(draft.status) }
                    else { Button("Включить реплики в \(AppProfile.displayName)", action: island.showApp).foregroundStyle(Paper.sky) }
                }.font(.system(size: 13.5, weight: .medium)).lineLimit(2).lineSpacing(1.5)
            }.padding(.horizontal, 3).padding(.top, 2)
        }
    }
}

struct IslandTrialLine: View {
    let time: Double
    let paused: Bool
    let muted: Bool
    let feedback: String?
    @Environment(\.accessibilityReduceMotion) private var reduced
    private var phrase: String {
        if paused { return "Таймер остановлен. Нажмите «Продолжить»." }
        if muted { return "В пробе микрофон всегда выключен." }
        switch Int(time / 5) % 4 {
        case 0: return "Покажем первую версию в пятницу."
        case 1: return "Я соберу отзывы и принесу их на встречу."
        case 2: return "Отметим этот момент, чтобы вернуться к нему."
        default: return "Согласуем дату после ответа банка."
        }
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 5) {
                Text(feedback ?? (paused ? "На паузе" : "Пример реплики"))
                    .foregroundStyle(feedback != nil ? Color.mint : paused ? .orange : Paper.sky)
                    .contentTransition(.opacity)
                Spacer()
                Text("Без записи звука").foregroundStyle(.white.opacity(0.62))
            }.font(.system(size: 12, weight: .medium))
            Text(phrase).font(.system(size: 14, weight: .medium)).lineLimit(2).lineSpacing(1.5)
                .contentTransition(.opacity).animation(.easeOut(duration: reduced ? 0.1 : 0.24), value: phrase)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 3).padding(.top, 2)
    }
}

struct IslandTransport: View {
    var paused: Bool, muted: Bool, room: Bool, marked: Bool
    var mic: () -> Void
    var mark: () -> Void
    var pause: () -> Void
    var stop: () -> Void

    var body: some View {
        HStack(spacing: 7) {
            let label = room ? "Только микрофон" : muted ? "Включить микрофон \(AppProfile.displayName)" : "Отключить микрофон \(AppProfile.displayName)"
            Button(label, systemImage: muted ? "mic.slash.fill" : "mic.fill", action: mic)
                .labelStyle(.iconOnly).buttonStyle(IslandKey(kind: muted ? .amber : .base, icon: true))
                .disabled(room).help(room ? "В режиме микрофона используйте паузу" : label)
            Button("Поставить метку", systemImage: marked ? "bookmark.fill" : "bookmark", action: mark)
                .labelStyle(.iconOnly).buttonStyle(IslandKey(kind: marked ? .mint : .base, icon: true))
                .help("Поставить метку")
            Button(action: pause) {
                HStack(spacing: 6) {
                    Image(systemName: paused ? "play.fill" : "pause.fill")
                    Text(paused ? "Продолжить" : "Пауза")
                }.frame(maxWidth: .infinity)
            }.buttonStyle(IslandKey(kind: paused ? .amber : .bright))
            Button("Стоп", systemImage: "stop.fill", action: stop)
                .buttonStyle(IslandKey(kind: .stop))
        }.lineLimit(1)
    }
}

struct IslandKey: ButtonStyle {
    enum Kind { case base, stop, bright, amber, mint }
    var kind = Kind.base
    var icon = false
    @Environment(\.isEnabled) private var enabled
    @Environment(\.accessibilityReduceMotion) private var reduced
    @State private var hovering = false

    private var fill: Color {
        switch kind {
        case .base: return .white.opacity(0.12)
        case .stop: return Color(red: 0.91, green: 0.19, blue: 0.26)
        case .bright: return Color(red: 0.94, green: 0.96, blue: 1)
        case .amber: return .orange.opacity(0.19)
        case .mint: return .mint.opacity(0.18)
        }
    }

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: icon ? 15 : 13, weight: .semibold))
            .lineLimit(1).minimumScaleFactor(0.89)
            .foregroundStyle(kind == .bright ? Color.black : kind == .amber ? .orange : kind == .mint ? .mint : .white)
            .padding(.horizontal, icon ? 0 : 14)
            .frame(width: icon ? 38 : nil, height: 38)
            .background(fill, in: Capsule())
            .overlay(Capsule().stroke(.white.opacity(hovering ? 0.24 : 0.07), lineWidth: 0.8))
            .contentShape(Capsule())
            .opacity(!enabled ? 0.55 : configuration.isPressed ? 0.68 : 1)
            .scaleEffect(reduced ? 1 : (configuration.isPressed ? 0.96 : (hovering && enabled ? 1.025 : 1)))
            .onHover { hovering = $0 }
            .animation(.easeOut(duration: 0.12), value: configuration.isPressed)
            .animation(.easeOut(duration: 0.15), value: hovering)
    }
}

struct CloudConsent: View {
    @ObservedObject var model: Workspace
    @ObservedObject var draft: LiveDraft
    var body: some View {
        VStack(spacing: 5) {
            Text("GPT Transcribe · до ≈ $0.54/ч за две дорожки. Отправим записанный звук с начала встречи, включая последние фрагменты после «Стоп».")
                .font(.caption).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
            if let warning = draft.cloudWarning {
                Text(warning).font(.caption).foregroundStyle(.orange).lineLimit(2)
            }
            Button("Отправлять звук в OpenAI") { draft.authorizeCloud(model) }
                .buttonStyle(.borderedProminent).tint(Paper.key).disabled(model.mode != .running)
        }
    }
}
