import Foundation

/// A project is one entry in an atomically replaced index. Legacy recordings and
/// their chats used the original title as the key. An empty label retires that
/// key so recreating a folder cannot pick up the old recordings or conversation.
package struct ProjectCatalog: Codable, Sendable {
    private var labels = [String: String]()
    fileprivate var revision: UUID?

    package init() {}

    package var names: [String] {
        labels.values.filter { !$0.isEmpty }.sorted { $0.localizedStandardCompare($1) == .orderedAscending }
    }
    package var defaultName: String { labels["Личное"] ?? "Личное" }

    package func including(_ meetings: [Meeting]) -> Self {
        var copy = self
        for m in meetings where !m.project.isEmpty && copy.labels[m.projectKey] == nil {
            copy.labels[m.projectKey] = m.project
        }
        return copy
    }

    private func unusedKey(_ title: String) -> String {
        var key = title
        while labels[key] != nil { key = "\u{1D}" + key }
        return key
    }

    // Only on explicit moves, new captures and imports. Ordinary metadata saves
    // must keep the original key, including for a previously deleted folder.
    package func assign(_ meeting: inout Meeting, to title: String) {
        let name = title.clean
        if name == meeting.project && meeting.projectID != nil { return }
        let match = name.isEmpty ? nil : (labels.first { $0.value == name } ??
                                         labels.first { $0.value.key == name.key })
        meeting.project = match?.value ?? name
        meeting.projectID = match?.key ?? (name.isEmpty ? nil : unusedKey(name))
    }

    package func resolve(_ meeting: inout Meeting) {
        let id = meeting.projectKey
        guard let title = labels[id], title != meeting.project else { return }
        let delivery = meeting.teamDelivery
        meeting.project = title
        meeting.projectID = id
        // Renaming a folder is not an edit to the reviewed meeting itself.
        meeting.teamDelivery = delivery
    }

    package enum Operation: String, Codable { case create, rename, remove }

    @discardableResult
    package mutating func change(_ operation: Operation, from old: String, to proposed: String) throws -> String {
        let title = proposed.clean
        if operation != .remove {
            guard !title.isEmpty, title.count <= 80,
                  title.rangeOfCharacter(from: .controlCharacters.union(.newlines)) == nil else {
                throw Problem("Введите название в одну строку, до 80 символов.")
            }
            guard !names.contains(where: { $0.key == title.key && $0 != old }) else {
                throw Problem("Проект с таким названием уже есть.")
            }
        }
        if operation == .create {
            guard old.isEmpty else { throw Problem("Проверьте название проекта.") }
            labels[unusedKey(title)] = title
        } else {
            guard !old.isEmpty, old != title, let id = labels.first(where: { $0.value == old })?.key,
                  operation != .remove || proposed.isEmpty else {
                throw Problem("Проект изменился. Откройте его заново.")
            }
            labels[id] = title
        }
        return title
    }
}

package extension Meeting {
    var projectKey: String { projectID ?? project }
    // A folderless recording must not supersede decisions from other folders.
    var decisionScope: String {
        project.isEmpty ? "\u{1E}" + (projectID ?? id.uuidString).key : project.key
    }
}

package extension Library {
    private var projectFile: URL { base.appendingPathComponent("projects.json") }

    func readProjects() throws -> ProjectCatalog {
        guard FileManager.default.fileExists(atPath: projectFile.path) else { return ProjectCatalog() }
        return try JSONDecoder().decode(ProjectCatalog.self, from: Data(contentsOf: projectFile))
    }

    func storeProjects(_ catalog: ProjectCatalog) throws -> ProjectCatalog {
        guard try readProjects().revision == catalog.revision else {
            throw Problem("Список проектов уже изменён. Откройте \(AppProfile.displayName) заново.")
        }
        var copy = catalog
        copy.revision = UUID()
        try JSONEncoder().encode(copy).write(to: projectFile, options: .atomic)
        return copy
    }
}
