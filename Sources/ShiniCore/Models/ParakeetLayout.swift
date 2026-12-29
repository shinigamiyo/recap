import Darwin
import Foundation

/// A private, temporary ONNX view of the verified Studio Parakeet encoder.
/// The weights are already contiguous in TensorProto.raw_data. APFS can
/// snapshot them without copying 650 MB or ever writing to the source pack.
/// ONNX Runtime's POSIX mapper rounds each byte offset down to a page boundary.
final class ParakeetLayout {
    let encoder: URL
    private enum Failure: Error { case unavailable }

    init(verifiedEncoder source: URL) throws {
        let fm = FileManager.default
        let folder = fm.temporaryDirectory.appendingPathComponent("Shini-layout-" + UUID().uuidString)
        encoder = folder.appendingPathComponent("encoder.int8.onnx")
        let weights = folder.appendingPathComponent("encoder.weights")
        try fm.createDirectory(at: folder, withIntermediateDirectories: false, attributes: [.posixPermissions: 0o700])
        do {
            // A regular file only. No deep-copy fallback on an unsupported volume.
            let attributes = try source.resourceValues(forKeys: [.isRegularFileKey, .isSymbolicLinkKey])
            guard attributes.isRegularFile == true, attributes.isSymbolicLink != true,
                  clonefile(source.path, weights.path, 0) == 0 else { throw Failure.unavailable }
            let bytes = try Data(contentsOf: weights, options: .alwaysMapped)
            try Self.externalGraph(bytes).write(to: encoder, options: .withoutOverwriting)
        } catch {
            try? fm.removeItem(at: folder)
            throw error
        }
    }

    deinit { try? FileManager.default.removeItem(at: encoder.deletingLastPathComponent()) }

    // Only descend through ModelProto.graph (7), GraphProto.initializer (5)
    // and TensorProto.raw_data (9). Preserve every other field verbatim.
    // Unknown formats simply go through the ordinary, verified encoder.
    static func externalGraph(_ data: Data) throws -> Data {
        guard !data.isEmpty, data.count < Int(Int32.max) else { throw Failure.unavailable }
        return try data.withUnsafeBytes { (bytes: UnsafeRawBufferPointer) -> Data in
            var moved = 0
            let limit = 64 * 1024 * 1024
            func read(_ cursor: inout Int, _ end: Int) throws -> UInt64 {
                var value: UInt64 = 0
                for shift in stride(from: 0, through: 63, by: 7) {
                    guard cursor < end else { throw Failure.unavailable }
                    let b = bytes[cursor]
                    cursor += 1
                    guard shift < 63 || b <= 1 else { throw Failure.unavailable }
                    value |= UInt64(b & 127) << shift
                    if b < 128 { return value }
                }
                throw Failure.unavailable
            }
            func append(_ tag: UInt8, _ payload: Data, to output: inout Data) {
                output.append(tag)
                var n = payload.count
                while n >= 128 { output.append(UInt8(n & 127) | 128); n >>= 7 }
                output.append(UInt8(n))
                output.append(payload)
            }
            func rewrite(_ span: Range<Int>, depth: Int) throws -> Data {
                let target = [7, 5, 9][depth]
                var output = Data()
                var cursor = span.lowerBound
                let end = span.upperBound
                var external = false
                while cursor < end {
                    let start = cursor
                    let tag = try read(&cursor, end)
                    guard tag > 7, tag <= UInt32.max else { throw Failure.unavailable }
                    let number = Int(tag >> 3)
                    if depth == 2, number == 13 { throw Failure.unavailable }
                    if depth == 2, number == 14 {
                        guard tag & 7 == 0, try read(&cursor, end) == 0 else { throw Failure.unavailable }
                        continue // An explicit DEFAULT must not override EXTERNAL.
                    }
                    var length = 0
                    switch tag & 7 {
                    case 0: _ = try read(&cursor, end)
                    case 1: length = 8
                    case 2:
                        let count = try read(&cursor, end)
                        guard count <= UInt64(end - cursor) else { throw Failure.unavailable }
                        length = Int(count)
                    case 5: length = 4
                    default: throw Failure.unavailable
                    }
                    guard length <= end - cursor else { throw Failure.unavailable }
                    let payload = cursor..<(cursor + length)
                    cursor += length
                    if number == target, tag & 7 == 2, depth < 2 {
                        try Task.checkCancellation()
                        let nested = try rewrite(payload, depth: depth + 1)
                        guard nested.count <= limit - output.count else { throw Failure.unavailable }
                        append(UInt8(tag), nested, to: &output)
                    } else if depth == 2, number == 9, tag & 7 == 2, length >= 16 * 1024 {
                        guard !external else { throw Failure.unavailable }
                        external = true
                        // StringStringEntryProto key=1, value=2. TensorProto
                        // external_data=13, data_location=14 (EXTERNAL=1).
                        for (key, value) in [("location", "encoder.weights"),
                                             ("offset", String(payload.lowerBound)), ("length", String(length))] {
                            var pair = Data()
                            append(0x0a, Data(key.utf8), to: &pair)
                            append(0x12, Data(value.utf8), to: &pair)
                            append(0x6a, pair, to: &output)
                        }
                        output.append(contentsOf: [0x70, 1])
                        moved += length
                    } else {
                        guard cursor - start <= limit - output.count else { throw Failure.unavailable }
                        output.append(bytes.baseAddress!.advanced(by: start).assumingMemoryBound(to: UInt8.self), count: cursor - start)
                    }
                }
                return output
            }
            let graph = try rewrite(0..<bytes.count, depth: 0)
            guard moved > bytes.count / 2, graph.count <= limit else { throw Failure.unavailable }
            return graph
        }
    }
}
