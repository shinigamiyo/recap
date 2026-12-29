import SwiftUI
import WebKit
import UniformTypeIdentifiers

// An isolated host for the offline example. No Shini workspace, credentials,
// calendar, microphone or speech runtime is initialized in this target.
@main
struct ShiniLightPreview: App {
    @StateObject private var surface = PreviewSurface()

    var body: some Scene {
        Window("Shini Light · Деморежим", id: "local-example") {
            SampleWindow(host: surface)
                .frame(minWidth: 760, minHeight: 570)
                .preferredColorScheme(surface.theme)
        }
        .defaultSize(width: 1320, height: 860)
        .commands {
            CommandGroup(replacing: .newItem) {
                Button("Новая демозапись") { surface.command("record") }
                    .keyboardShortcut("n")
            }
            CommandGroup(replacing: .appSettings) {
                Button("Настройки примера…") { surface.command("settings") }
                    .keyboardShortcut(",")
            }
            CommandMenu("Встречи") {
                Button("Поиск встреч") { surface.command("search") }
                    .keyboardShortcut("k")
                Button("О деморежиме") { surface.command("demo") }
                Divider()
                Button("Восстановить пример") { surface.command("reset") }
                    .keyboardShortcut("r", modifiers: [.command, .shift])
            }
        }
    }
}

@MainActor
final class PreviewSurface: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    @Published var theme: ColorScheme?
    weak var webView: WKWebView?

    func command(_ key: String) {
        webView?.callAsyncJavaScript("window.shiniCommand?.(key)", arguments: ["key":key],
                                    in: nil, in: .page, completionHandler: nil)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.name == "sampleTheme" else { return }
        switch message.body as? String {
        case "Тёмная": theme = .dark
        case "Светлая": theme = .light
        default: theme = nil
        }
    }

    func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.absoluteString == "about:blank" ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        guard frame.isMainFrame, let window = webView.window else { completionHandler(nil); return }
        let picker = NSOpenPanel()
        picker.allowsMultipleSelection = false
        picker.canChooseDirectories = false
        picker.allowedContentTypes = [.audio]
        picker.beginSheetModal(for: window) { answer in completionHandler(answer == .OK ? picker.urls : nil) }
    }
}

struct SampleWindow: NSViewRepresentable {
    @ObservedObject var host: PreviewSurface

    func makeNSView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(host, name: "sampleTheme")
        let view = WKWebView(frame: .zero, configuration: config)
        host.webView = view
        view.navigationDelegate = host
        view.uiDelegate = host
        if let source = Bundle.main.url(forResource: "Sample", withExtension: "html"),
           let contents = try? String(contentsOf: source, encoding: .utf8) {
            view.loadHTMLString(contents, baseURL: nil)
        } else {
            view.loadHTMLString("<p>Не удалось открыть встроенный пример. Откройте файл Shini Light.html.</p>", baseURL: nil)
        }
        return view
    }

    func updateNSView(_ view: WKWebView, context: Context) {}

    static func dismantleNSView(_ view: WKWebView, coordinator: ()) {
        view.configuration.userContentController.removeScriptMessageHandler(forName: "sampleTheme")
        view.stopLoading()
    }
}
