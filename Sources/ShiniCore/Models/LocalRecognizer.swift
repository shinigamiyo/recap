import Foundation

/// A short-lived helper contains the native runtime and its memory. No temporary
/// transcript files and no inherited credentials or server configuration.
package struct LocalRecognizer {
    package static var available: Bool { FileManager.default.isExecutableFile(atPath: SpeechModel.parakeet.executable.path) }
    private let executable: URL
    private let arguments: [String]
    private let layout: ParakeetLayout?
    private let cpuConfig: String?
    private struct Segment: Decodable { let start, end: Double; let text: String; let pieces: [SpeechPiece]? }

    package init(_ choice: SpeechModel, language: String) async throws {
        executable = choice.executable
        guard FileManager.default.isExecutableFile(atPath: executable.path) else {
            throw Problem("В этой сборке нет выбранного движка речи.")
        }
        var files = try choice.verifiedFiles()
        switch choice {
        case .tinyASR:
            guard ["", "ru", "en", "uk"].contains(language) else {
                throw Problem("Выберите русский, английский, украинский или автоматическое определение языка.")
            }
        case .parakeet: break
        default: files.insert("", at: 2) // Whisper has no transducer joiner.
        }
        arguments = files + [choice == .parakeet ? "" : language]
        let config = Bundle.main.bundleURL.appendingPathComponent("Contents/Resources/ort.config")
        if choice == .parakeet, AppProfile.isStudio, FileManager.default.isReadableFile(atPath: config.path) {
            cpuConfig = "cpu:" + config.path
            layout = try? ParakeetLayout(verifiedEncoder: URL(fileURLWithPath: files[0]))
        } else {
            cpuConfig = nil
            layout = nil
        }
    }

    package func check() async throws { _ = try await run([""]) }

    package func transcribe(_ clip: Clip, at url: URL) async throws -> [Line] {
        try await transcribe([(clip, url)])[0]
    }

    /// Keep a small batch in one helper. Long imports still report progress
    /// after every clip, and the model is released between batches.
    package func transcribe(_ files: [(Clip, URL)]) async throws -> [[Line]] {
        guard (1...4).contains(files.count) else { throw Problem("Неверное число фрагментов.") }
        let data = try await run(files.map { $0.1.path })
        let decoder = JSONDecoder()
        let rows = try files.count == 1 ? [decoder.decode([Segment].self, from: data)]
            : decoder.decode([[Segment]].self, from: data)
        guard rows.count == files.count else { throw Problem("Не все фрагменты обработаны.") }
        return zip(files, rows).map { file, segments in lines(for: file.0, segments: segments) }
    }

    private func lines(for clip: Clip, segments: [Segment]) -> [Line] {
        return segments.flatMap { part -> [Line] in
            let end = min(part.end, clip.seconds)
            guard part.start >= 0, end > part.start, !part.text.clean.isEmpty else { return [] }
            let row = Line(clip: clip.id, side: clip.side, at: clip.start + part.start,
                        text: part.text.clean, end: clip.start + end)
            return WordTiming.lines(part.pieces ?? [], for: row)
        }
    }

    private func run(_ audio: [String], optimized: Bool = true) async throws -> Data {
        try Task.checkCancellation()
        defer { withExtendedLifetime(layout) {} }
        var inputs = arguments
        if optimized, let cpuConfig {
            inputs[4] = cpuConfig
            if let layout { inputs[0] = layout.encoder.path }
        }
        let child = Process()
        child.executableURL = executable
        child.arguments = inputs + audio
        child.environment = [:]
        let pipe = Pipe()
        child.standardOutput = pipe
        child.standardError = FileHandle.nullDevice
        child.standardInput = FileHandle.nullDevice
        try child.run()
        return try await withTaskCancellationHandler {
            let bytes = try pipe.fileHandleForReading.readToEnd() ?? Data()
            child.waitUntilExit()
            try Task.checkCancellation()
            guard child.terminationStatus == 0 else {
                if optimized, cpuConfig != nil,
                   child.terminationStatus == 3 || child.terminationReason == .uncaughtSignal {
                    // Retry a failed load once using the original pinned pack.
                    return try await run(audio, optimized: false)
                }
                if child.terminationStatus == 4 { throw Problem("Не удалось прочитать аудиофрагмент.") }
                throw Problem("Локальная модель не запустилась. Попробуйте другую в разделе «Модели и ключи».")
            }
            return bytes
        } onCancel: {
            if child.isRunning { child.terminate() }
        }
    }
}
