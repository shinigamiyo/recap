import Foundation
import ShiniCore

/// Run with HOME and CFFIXED_USER_HOME set to the same disposable check-home.*.
@main struct ProjectCatalogCheck {
    @MainActor static func main() throws {
        let home = URL(fileURLWithPath: ProcessInfo.processInfo.environment["CFFIXED_USER_HOME"] ?? "/")
        let root = Library().base.resolvingSymlinksInPath().path
        guard home.lastPathComponent.hasPrefix("check-home."),
              root.hasPrefix(home.resolvingSymlinksInPath().path + "/") else { throw Problem("Expected temporary library") }
        let model = Workspace()
        precondition(model.meetings.isEmpty && model.skipped == 0)
        let store = model.library
        let examples = ["Личное", "Личное", "Работа"]
        for (i, title) in examples.enumerated() {
            var page = Meeting(title: "Встреча \(i)", project: title, source: "Fixture")
            let clip = Clip(side: .system, start: 0, seconds: 2)
            page.phase = .saved
            page.clips = [clip]
            page.lines = [Line(clip: clip.id, side: .system, at: 0, text: "Фраза \(i)")]
            page.notes = "Заметка \(i)"
            var decision = Decision(topic: "Сроки", action: "Проверка", evidence: page.lines[0].id)
            decision.review = i == 1 ? .draft : .approved
            page.decisions = [decision]
            try store.prepare(page.id)
            try Data([1, 2, UInt8(i)]).write(to: store.file(page.id, clip))
            try store.save(page)
            model.meetings.append(page)
        }
        let first = model.meetings[0], second = model.meetings[1]
        let payload: [String:Any] = ["id":UUID().uuidString,"date":0,"project":"Личное",
            "sources":[first.id.uuidString,second.id.uuidString],"model":"example","links":[],
            "question":"Что сделали?", "answer":"Ответ", "partial":false]
        try JSONSerialization.data(withJSONObject: [payload]).write(to: store.home(first.id).appendingPathComponent("conversation.json"))
        let file = store.home(first.id).appendingPathComponent("meeting.json")
        let original = try Data(contentsOf: file)
        var folder = "Личное"
        @MainActor func run(_ op: String,_ old: String,_ title: String,_ count: Int, reject: Bool = false) throws {
            let req = UUID().uuidString
            let data = try JSONSerialization.data(withJSONObject: ["request":req,"operation":op,"from":old,"title":title,"count":count] as [String:Any])
            folder = model.manageProject(String(decoding:data,as:UTF8.self), selectedFolder:folder)
            precondition(model.projectResult["request"] == req && (model.projectResult["error"] != nil) == reject)
        }
        try run("rename","Личное","  рАБОТА ",2,reject:true)
        try run("remove","Личное","",1,reject:true)
        try run("create",""," ",0,reject:true)
        try run("create","","Новый",0)
        try run("rename","Личное","Дела | 2026",2)
        precondition(folder == "Дела | 2026")
        let renamed = try store.load()
        let example = renamed.meetings.first { $0.id == first.id }!
        precondition(renamed.meetings.filter { $0.project == folder }.count == 2 && renamed.projects.names.contains("Новый"))
        let history = try store.dialogue(example, project: true, archive: renamed.meetings)
        precondition(history.count == 1 && history[0].answer == "Ответ")
        try run("remove","Дела | 2026","",2)
        precondition(folder.isEmpty)
        let unchanged = try Data(contentsOf:file)
        precondition(original == unchanged)
        try run("create","","Личное",0)
        let reopened = Workspace()
        precondition(reopened.meetings.count == 3 && reopened.skipped == 0)
        precondition(reopened.projects.names.count == 3 && reopened.meetings.filter { $0.project.isEmpty }.count == 2)
        var copy = reopened.meetings.first { $0.id == first.id }!
        precondition(copy.lines[0].text == "Фраза 0" && copy.notes == "Заметка 0" && copy.hasAudio)
        let marker = try Data(contentsOf:store.file(copy.id,copy.clips[0]))
        precondition(marker == Data([1,2,0]))
        let chain = reopened.ledger.history(project:copy.decisionScope,topic:"Сроки")
        precondition(chain.count == 2 && reopened.ledger.history(project:"Работа",topic:"Сроки").count == 1)
        var fresh = Meeting(title:"Новая",project:"Личное",source:"Fixture")
        reopened.projects.assign(&fresh,to:"Личное")
        precondition(fresh.projectKey != copy.projectKey)
        copy.notes = "Снова"
        try store.save(copy)
        let final = try store.load()
        precondition(final.meetings.first { $0.id == first.id }?.project == "")
        print("OK • project commands, conflicts, reload, transcript, audio marker, notes, decisions, project chat and name reuse")
    }
}
