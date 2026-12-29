import Foundation

/// Fixed at build time, including when a developer runs the executable directly.
/// The matching bundle identifier also isolates AppStorage and UserDefaults.
package enum AppProfile {
    #if SHINI_LIGHT
    package static let isLight = true
    #else
    package static let isLight = false
    #endif

    #if SHINI_STUDIO
    // Recap continues Studio 0.8.0. Keep its library and security identifiers stable.
    package static let isStudio = true
    package static let displayName = "Recap"
    package static let service = "com.shinigamiyo.shini.light.studio"
    #else
    package static let isStudio = false
    package static let displayName = isLight ? "Shini Light" : "Shini"
    package static let service = isLight ? "com.shinigamiyo.shini.light" : "com.shinigamiyo.shini"
    #endif

    package static let support = URL.applicationSupportDirectory
        .appendingPathComponent(isStudio ? "Shini Light Studio" : displayName, isDirectory: true)
    package static let trialPrefix = service + ".soundcheck-"
    package static let voicePrefix = service + ".voice-"
}
