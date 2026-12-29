import ShiniCore
import SwiftUI

/// The view only receives the day's rows. EventKit objects and meeting audio
/// stay with their owners. Calendar addresses never cross the web bridge.
struct AgendaEntry: Identifiable {
    let id: String
    let time: Date
    let title: String
    let detail: String
    let symbol: String
    var actionTitle: String? = nil
    var join: (() -> Void)? = nil
    let open: () -> Void
}

struct AgendaSource: Identifiable {
    let id: String
    let name: String
    let account: String
    let color: Color
    let selected: Bool
    let toggle: () -> Void
}

struct AgendaMonth {
    private static let locale = Locale(identifier: "ru_RU")
    static var calendar: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.locale = locale
        c.firstWeekday = 2
        return c
    }
    let heading: String
    let title: String
    let weekday: String
    let days: [Date]
    init(_ date: Date) {
        let c = Self.calendar
        let month = c.component(.month, from: date) - 1
        let year = c.component(.year, from: date)
        heading = c.standaloneMonthSymbols[month].capitalized + " " + String(year)
        title = String(c.component(.day, from: date)) + " " + c.monthSymbols[month]
        weekday = c.weekdaySymbols[c.component(.weekday, from: date) - 1]
        let first = c.dateInterval(of: .month, for: date)?.start ?? date
        let offset = (c.component(.weekday, from: first) - c.firstWeekday + 7) % 7
        let length = c.range(of: .day, in: .month, for: date)?.count ?? 31
        let count = offset + length > 35 ? 42 : 35
        days = (0..<count).compactMap { c.date(byAdding: .day, value: $0 - offset, to: first) }
    }
}

private struct AgendaInk {
    let dark: Bool
    var page: Color { dark ? Color(red: 0.095, green: 0.10, blue: 0.115) : .white }
    var rail: Color { dark ? Color(red: 0.065, green: 0.07, blue: 0.083) : Color(red: 0.963, green: 0.972, blue: 0.987) }
    var text: Color { dark ? Color(white: 0.96) : Color(red: 0.082, green: 0.107, blue: 0.15) }
    var muted: Color { dark ? Color(red: 0.66, green: 0.70, blue: 0.76) : Color(red: 0.36, green: 0.41, blue: 0.49) }
    var blue: Color { Color(red: 0.13, green: 0.37, blue: 0.91) }
    var tint: Color { dark ? Color(red: 0.54, green: 0.73, blue: 1) : blue }
    var line: Color { text.opacity(dark ? 0.105 : 0.09) }
    var hover: Color { text.opacity(dark ? 0.09 : 0.055) }
    var wash: Color { Color(red: 0.20, green: 0.48, blue: 0.99).opacity(dark ? 0.19 : 0.10) }
    var sky: [Color] {
        dark ? [Color(red: 0.11, green: 0.155, blue: 0.22), Color(red: 0.14, green: 0.225, blue: 0.385)] :
            [Color(red: 0.936, green: 0.96, blue: 1), Color(red: 0.84, green: 0.904, blue: 1)]
    }
}

private struct AgendaPress: ButtonStyle {
    let radius: CGFloat
    @Environment(\.colorScheme) var scheme
    @Environment(\.accessibilityReduceMotion) var reduced
    @State private var hovered = false
    init(_ radius: CGFloat = 10) { self.radius = radius }
    func makeBody(configuration: Configuration) -> some View {
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        return configuration.label.contentShape(shape)
            .background(hovered ? AgendaInk(dark: scheme == .dark).hover : .clear, in: shape)
            .opacity(configuration.isPressed ? 0.65 : 1)
            .animation(reduced ? nil : .easeOut(duration: 0.12), value: hovered)
            .onHover { hovered = $0 }
    }
}

struct AgendaPanel: View {
    @Binding var day: Date
    @Binding var managing: Bool
    let today: Date
    let marked: Set<Date>
    let events: [AgendaEntry]
    let recordings: [AgendaEntry]
    let sources: [AgendaSource]
    let authorized: Bool
    let blocked: Bool
    let problem: String?
    let google: NSImage?
    let request: () -> Void
    let addGoogle: () -> Void
    let accounts: () -> Void
    let openMac: () -> Void
    let close: () -> Void
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduced
    private var ink: AgendaInk { AgendaInk(dark: scheme == .dark) }
    private var selected: Int { sources.filter(\.selected).count }
    private var motion: Animation? { reduced ? nil : .easeOut(duration: 0.16) }

    var body: some View {
        let month = AgendaMonth(day)
        HStack(spacing: 0) {
            sidebar(month)
            ink.line.frame(width: 1)
            VStack(alignment: .leading, spacing: 0) {
                heading(month)
                if managing {
                    sourceList
                } else {
                    schedule
                }
            }
            .padding(.horizontal, 26).padding(.vertical, 24)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .background(ink.page)
        }
        .font(.system(size: 13)).foregroundStyle(ink.text)
        .frame(width: 806, height: 522)
        .environment(\.locale, Locale(identifier: "ru_RU"))
    }

    private func pick(_ date: Date) {
        withAnimation(motion) { day = date; managing = false }
    }

    private func sidebar(_ month: AgendaMonth) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 9) {
                Image(systemName: "calendar").font(.system(size: 17, weight: .medium)).foregroundStyle(ink.tint)
                Text("Календарь").font(.system(size: 19, weight: .semibold)).tracking(-0.55)
                Spacer()
                Button { pick(today) } label: {
                    Text("Сегодня").font(.system(size: 12, weight: .medium))
                        .padding(.horizontal, 12).frame(height: 30)
                        .background(ink.page, in: RoundedRectangle(cornerRadius: 9))
                        .overlay(RoundedRectangle(cornerRadius: 9).strokeBorder(ink.line))
                }.buttonStyle(AgendaPress())
            }.padding(.horizontal, 2).padding(.bottom, 32)
            HStack(spacing: 1) {
                Text(month.heading).font(.system(size: 16, weight: .semibold)).tracking(-0.35)
                Spacer()
                arrow(-1)
                arrow(1)
            }.padding(.leading, 5).padding(.bottom, 14)
            HStack(spacing: 0) {
                ForEach(["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"], id: \.self) {
                    Text($0).frame(width: 34, height: 25)
                }
            }.font(.system(size: 11.5, weight: .medium)).foregroundStyle(ink.muted).padding(.bottom, 4)
            let calendar = AgendaMonth.calendar
            VStack(spacing: 1) {
                ForEach(0..<(month.days.count / 7), id: \.self) { week in
                    HStack(spacing: 0) {
                        ForEach(0..<7, id: \.self) { column in
                            dayCell(month.days[week * 7 + column], calendar: calendar)
                        }
                    }
                }
            }
            HStack(spacing: 7) {
                Circle().fill(ink.tint).frame(width: 5, height: 5)
                Text("Есть записи").font(.system(size: 12)).foregroundStyle(ink.muted)
            }.padding(.top, 14).padding(.leading, 14)
            Spacer(minLength: 4)
            ink.line.frame(height: 1).padding(.horizontal, 4)
            Button { withAnimation(motion) { managing.toggle() } } label: {
                HStack(spacing: 10) {
                    Image(systemName: "slider.horizontal.3").font(.system(size: 15, weight: .medium))
                        .foregroundStyle(ink.tint).frame(width: 33, height: 33)
                        .background(ink.wash, in: RoundedRectangle(cornerRadius: 10))
                    VStack(alignment: .leading, spacing: 3) {
                        Text("Мои календари").font(.system(size: 13.5, weight: .medium))
                        Text(selected == 0 ? "Не подключены" : "Выбрано \(selected) из \(sources.count)")
                            .font(.system(size: 12)).foregroundStyle(ink.muted)
                    }
                    Spacer()
                    Image(systemName: managing ? "chevron.left" : "chevron.right").foregroundStyle(ink.muted)
                        .font(.system(size: 11, weight: .semibold))
                }.padding(.horizontal, 6).frame(height: 51)
            }.buttonStyle(AgendaPress()).padding(.top, 10)
        }
        .padding(.horizontal, 25).padding(.top, 25).padding(.bottom, 16)
        .frame(width: 288, height: 522).background(ink.rail)
    }

    private func arrow(_ delta: Int) -> some View {
        Button {
            if let date = AgendaMonth.calendar.date(byAdding: .month, value: delta, to: day) { pick(date) }
        } label: {
            Image(systemName: delta < 0 ? "chevron.left" : "chevron.right")
                .font(.system(size: 12, weight: .semibold)).frame(width: 28, height: 29)
        }.buttonStyle(AgendaPress(8)).accessibilityLabel(delta < 0 ? "Предыдущий месяц" : "Следующий месяц")
    }

    private func dayCell(_ date: Date, calendar: Calendar) -> some View {
        let active = calendar.isDate(date, inSameDayAs: day)
        let current = calendar.isDate(date, inSameDayAs: today)
        let dim = !calendar.isDate(date, equalTo: day, toGranularity: .month)
        let dot = marked.contains(date)
        let tone = current ? ink.tint : calendar.isDateInWeekend(date) ? ink.muted : ink.text
        return Button { pick(date) } label: {
            ZStack {
                Circle().fill(active ? ink.blue : Color.clear)
                    .overlay(Circle().strokeBorder(current && !active ? ink.tint : .clear, lineWidth: 1))
                    .frame(width: 31, height: 31)
                Text(String(calendar.component(.day, from: date)))
                    .font(.system(size: 13.5, weight: active || current ? .semibold : .regular).monospacedDigit())
                    .foregroundStyle(active ? .white : tone.opacity(dim ? 0.34 : 1))
                if dot {
                    Circle().fill(active ? Color.white : ink.tint).frame(width: 3.5, height: 3.5).offset(y: 11)
                }
            }.frame(width: 34, height: 34)
        }.buttonStyle(AgendaPress(17))
            .accessibilityLabel(date.formatted(.dateTime.locale(Locale(identifier: "ru_RU")).day().month(.wide).year()))
            .accessibilityValue(dot ? "Есть записи" : "")
            .accessibilityAddTraits(active ? .isSelected : [])
    }

    private func heading(_ month: AgendaMonth) -> some View {
        HStack(alignment: .top, spacing: 10) {
            if managing {
                Button { withAnimation(motion) { managing = false } } label: {
                    Image(systemName: "arrow.left").frame(width: 30, height: 30)
                }.buttonStyle(AgendaPress()).accessibilityLabel("К расписанию")
            }
            VStack(alignment: .leading, spacing: 4) {
                Text(managing ? "Мои календари" : month.title)
                    .font(.system(size: managing ? 24 : 28, weight: .bold)).tracking(-0.95)
                if !managing {
                    let isToday = AgendaMonth.calendar.isDate(day, inSameDayAs: today)
                    Text(isToday ? "Сегодня, " + month.weekday : month.weekday.capitalized)
                        .font(.system(size: 14)).foregroundStyle(ink.muted)
                }
            }
            Spacer(minLength: 0)
            Button(action: close) {
                Text("Готово").font(.system(size: 13, weight: .medium)).foregroundStyle(ink.tint)
                    .padding(.horizontal, 14).frame(height: 32).background(ink.wash, in: RoundedRectangle(cornerRadius: 10))
            }.buttonStyle(AgendaPress()).keyboardShortcut(.cancelAction)
        }.padding(.bottom, managing ? 18 : 24)
    }

    private var schedule: some View {
        VStack(spacing: 12) {
            if events.isEmpty && recordings.isEmpty {
                VStack(spacing: 10) {
                    Image(systemName: "calendar.badge.checkmark").font(.system(size: 29, weight: .light)).foregroundStyle(ink.tint)
                        .frame(width: 60, height: 60).background(ink.wash, in: Circle())
                    Text(selected == 0 ? "За этот день нет записей" : "Свободный день")
                        .font(.system(size: 17, weight: .semibold))
                    Text(selected == 0 ? "Выберите дату с синей точкой." : "Встреч и записей на эту дату нет.")
                        .foregroundStyle(ink.muted)
                }.frame(maxWidth: .infinity, maxHeight: .infinity)
            } else {
                adaptiveList {
                    VStack(alignment: .leading, spacing: 22) {
                        if !events.isEmpty { group("По расписанию", rows: events) }
                        if !recordings.isEmpty { group("Мои записи", rows: recordings) }
                    }.frame(maxWidth: .infinity, alignment: .leading)
                }.id(day)
            }
            if selected == 0 { invite }
        }
    }

    // Keep short agendas static. Long days scroll below the persistent date.
    private func adaptiveList<Rows: View>(@ViewBuilder content: () -> Rows) -> some View {
        let rows = content()
        return ViewThatFits(in: .vertical) {
            rows.fixedSize(horizontal: false, vertical: true)
            ScrollView { rows }
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private func group(_ title: String, rows: [AgendaEntry]) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 8) {
                Text(title).font(.system(size: 16, weight: .semibold)).tracking(-0.35)
                Text(String(rows.count)).font(.system(size: 11.5, weight: .medium)).foregroundStyle(ink.muted)
                    .padding(.horizontal, 7).frame(height: 19).background(ink.hover, in: Capsule())
            }.padding(.bottom, 7)
            ForEach(rows) { row in
                if row.id != rows.first?.id { ink.line.frame(height: 1).padding(.leading, 64) }
                HStack(spacing: 1) {
                    Button(action: row.open) {
                        HStack(spacing: 12) {
                            Text(row.time.formatted(.dateTime.hour(.twoDigits(amPM: .omitted)).minute(.twoDigits)))
                                .font(.system(size: 13.5, weight: .medium).monospacedDigit())
                                .frame(width: 48, alignment: .leading)
                            Image(systemName: row.symbol).font(.system(size: 16, weight: .medium))
                                .foregroundStyle(ink.tint).frame(width: 36, height: 36)
                                .background(ink.wash, in: RoundedRectangle(cornerRadius: 11))
                            VStack(alignment: .leading, spacing: 4) {
                                Text(row.title).font(.system(size: 14, weight: .semibold)).tracking(-0.22)
                                Text(row.detail).font(.system(size: 12.5)).foregroundStyle(ink.muted)
                            }.lineLimit(1).truncationMode(.tail)
                            Spacer(minLength: 0)
                            if let label = row.actionTitle {
                                Text(label).font(.system(size: 12, weight: .medium)).foregroundStyle(ink.tint)
                                    .lineLimit(1).fixedSize().padding(.horizontal, 10).frame(height: 29)
                                    .background(ink.wash, in: RoundedRectangle(cornerRadius: 8))
                            } else {
                                Image(systemName: "chevron.right").font(.system(size: 11, weight: .medium)).foregroundStyle(ink.muted)
                            }
                        }.padding(.leading, 3).padding(.trailing, 10).frame(height: 66)
                    }.buttonStyle(AgendaPress()).help(row.title + "\n" + row.detail)
                    if let join = row.join {
                        Button(action: join) {
                            Image(systemName: "arrow.up.right").frame(width: 28, height: 32)
                        }.buttonStyle(AgendaPress()).help("Открыть ссылку без записи")
                            .accessibilityLabel("Открыть ссылку без записи")
                    }
                }
            }
        }
    }

    private func connect() {
        withAnimation(motion) { managing = true }
        if !authorized && !blocked { request() }
    }

    private var invite: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("Встречи из календаря").font(.system(size: 17, weight: .semibold)).tracking(-0.42)
            Text("Открывайте звонки прямо из расписания.").foregroundStyle(ink.muted)
                .font(.system(size: 13)).padding(.top, 5)
            HStack(spacing: 11) {
                Button(action: connect) {
                    Text("Подключить Google").font(.system(size: 13, weight: .semibold)).foregroundStyle(.white)
                        .padding(.horizontal, 14).frame(height: 34).background(ink.blue, in: RoundedRectangle(cornerRadius: 10))
                }.buttonStyle(AgendaPress())
                Button { withAnimation(motion) { managing = true } } label: {
                    Text("Другие календари").font(.system(size: 13, weight: .medium))
                        .padding(.horizontal, 7).frame(height: 34)
                }.buttonStyle(AgendaPress())
            }.padding(.top, 17)
        }
        .padding(19).frame(maxWidth: .infinity, alignment: .leading)
        .background(alignment: .trailing) { calendarArt }
        .background(LinearGradient(colors: ink.sky, startPoint: .topLeading, endPoint: .bottomTrailing))
        .clipShape(RoundedRectangle(cornerRadius: 17, style: .continuous))
    }

    private var calendarArt: some View {
        ZStack {
            ForEach(0..<4, id: \.self) { i in
                Circle().stroke(ink.tint.opacity(0.13), lineWidth: 1)
                    .frame(width: CGFloat(94 + i * 33), height: CGFloat(94 + i * 33))
            }
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .fill(.white).frame(width: 61, height: 61)
                .shadow(color: ink.blue.opacity(0.18), radius: 11, y: 6)
                .overlay {
                    if let google { Image(nsImage: google).resizable().frame(width: 43, height: 43) }
                    else { Image(systemName: "calendar").font(.system(size: 30)).foregroundStyle(ink.blue) }
                }
                .rotationEffect(.degrees(9))
            Image(systemName: "sparkle").font(.system(size: 15)).foregroundStyle(.white).offset(x: -46, y: -27)
            Image(systemName: "sparkle").font(.system(size: 10)).foregroundStyle(ink.tint).offset(x: 35, y: 37)
        }.frame(width: 137, height: 114).offset(x: 4, y: -4).accessibilityHidden(true)
    }

    private var sourceList: some View {
        adaptiveList {
            VStack(alignment: .leading, spacing: 16) {
                VStack(alignment: .leading, spacing: 10) {
                    HStack(spacing: 9) {
                        if let google { Image(nsImage: google).resizable().frame(width: 23, height: 23) }
                        Text("Google Календарь").font(.system(size: 16, weight: .semibold))
                    }
                    Text("Если аккаунта ещё нет на Mac, выберите Google в настройках и включите «Календари».")
                        .foregroundStyle(ink.muted).fixedSize(horizontal: false, vertical: true)
                    HStack(spacing: 10) {
                        primary("Добавить Google", action: addGoogle)
                        Button(action: accounts) {
                            Text("Аккаунты Mac ↗").fontWeight(.medium).padding(.horizontal, 7).frame(height: 32)
                        }.buttonStyle(AgendaPress())
                    }
                }.padding(16).frame(maxWidth: .infinity, alignment: .leading)
                    .background(ink.rail, in: RoundedRectangle(cornerRadius: 14))
                if let problem {
                    Text(problem).foregroundStyle(ink.muted).fixedSize(horizontal: false, vertical: true)
                }
                if authorized {
                    Text("Показывать в \(AppProfile.displayName)").font(.system(size: 15, weight: .semibold))
                    if sources.isEmpty {
                        Text("Календари пока не появились. Проверьте синхронизацию в Календаре Mac.")
                            .foregroundStyle(ink.muted).fixedSize(horizontal: false, vertical: true)
                    } else {
                        VStack(spacing: 1) {
                            ForEach(sources) { source in
                                Button(action: source.toggle) {
                                    HStack(spacing: 12) {
                                        Circle().fill(source.color).frame(width: 10, height: 10)
                                        VStack(alignment: .leading, spacing: 2) {
                                            Text(source.name).fontWeight(.medium)
                                            Text(source.account).font(.system(size: 12)).foregroundStyle(ink.muted)
                                        }.lineLimit(1)
                                        Spacer()
                                        Image(systemName: source.selected ? "checkmark.square.fill" : "square")
                                            .font(.system(size: 17)).foregroundStyle(source.selected ? ink.tint : ink.muted)
                                    }.padding(.horizontal, 10).frame(height: 46)
                                }.buttonStyle(AgendaPress()).accessibilityValue(source.selected ? "Выбран" : "Не выбран")
                            }
                        }
                    }
                } else {
                    Text("Доступ к расписанию").font(.system(size: 15, weight: .semibold))
                    Text("macOS запросит полный доступ. \(AppProfile.displayName) только читает события из календарей, которые вы выберете.")
                        .foregroundStyle(ink.muted).fixedSize(horizontal: false, vertical: true)
                    primary(blocked ? "Настроить доступ в macOS" : "Выбрать календари Mac", action: request)
                }
                Button(action: openMac) {
                    Text("Открыть Календарь Mac ↗").fontWeight(.medium).foregroundStyle(ink.tint)
                        .padding(.vertical, 6)
                }.buttonStyle(AgendaPress())
            }.frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private func primary(_ label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(label).font(.system(size: 13, weight: .medium)).foregroundStyle(.white)
                .padding(.horizontal, 14).frame(height: 33).background(ink.blue, in: RoundedRectangle(cornerRadius: 9))
        }.buttonStyle(AgendaPress())
    }
}
