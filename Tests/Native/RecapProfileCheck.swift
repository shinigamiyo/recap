import Foundation

/// A fake 0.8.0 library. Refuse to run against any regular home.
@main struct RecapProfileCheck {
    static func main() throws {
        let home = ProcessInfo.processInfo.environment["CFFIXED_USER_HOME"] ?? "/"
        let base = URL(fileURLWithPath: home).resolvingSymlinksInPath()
        let root = URL.applicationSupportDirectory.resolvingSymlinksInPath()
        precondition(base.lastPathComponent.hasPrefix("check-home.") && root.path.hasPrefix(base.path + "/"))
        precondition(AppProfile.isStudio && AppProfile.displayName == "Recap")
        precondition(AppProfile.service == "com.shinigamiyo.shini.light.studio")
        let studio = root.appendingPathComponent("Shini Light Studio", isDirectory: true)
        let previous = Library(base: studio.appendingPathComponent("Meetings", isDirectory: true))
        let item = Meeting(title: "Studio fixture", project: "Project", source: "Fixture")
        try previous.prepare(item.id)
        try previous.save(item)
        let upgraded = try Library().load()
        precondition(upgraded.meetings.count == 1 && upgraded.meetings.first?.id == item.id)
        let pack = PackStorage(rawValue: "asr-tiny", sources: [])
        precondition(pack.folder.resolvingSymlinksInPath().path == studio.path + "/Models/asr-tiny")
        precondition(!FileManager.default.fileExists(atPath: root.appendingPathComponent("Recap").path))
        print("PASS Studio library, model path, profile and service after rename")
    }
}
