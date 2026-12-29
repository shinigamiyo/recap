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
    // A native evaluation build with its own defaults, library, models and keychain service.
    package static let isStudio = true
    package static let displayName = "Shini Light Studio"
    package static let service = "com.shinigamiyo.shini.light.studio"
    #else
    package static let isStudio = false
    package static let displayName = isLight ? "Shini Light" : "Shini"
    package static let service = isLight ? "com.shinigamiyo.shini.light" : "com.shinigamiyo.shini"
    #endif

    package static let support = URL.applicationSupportDirectory
        .appendingPathComponent(displayName, isDirectory: true)
    package static let trialPrefix = service + ".soundcheck-"
    package static let voicePrefix = service + ".voice-"
}
