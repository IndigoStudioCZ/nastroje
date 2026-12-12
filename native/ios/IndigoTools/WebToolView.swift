import SwiftUI
import WebKit

// Nástroj bez nativní verze: webová stránka z nastroje.indigostudio.cz/<nástroj>.
// Jedna doména pro všechny nástroje = jedno úložiště (zapamatované zadání) a service worker
// (offline po prvním otevření). Lištu a patičku webu skryje vložený styl, název je v navigaci.
struct WebToolView: View {
    let tool: Tool
    @State private var failed = false
    @State private var loading = true
    @State private var reload = 0

    var body: some View {
        let palette = Palette(tool.slug)
        ZStack {
            palette.paper.ignoresSafeArea()
            WebView(url: tool.webURL, failed: $failed, loading: $loading)
                .id(reload)
                .opacity(failed ? 0 : 1)
            if failed {
                VStack(spacing: 16) {
                    Image(systemName: "wifi.slash").font(.largeTitle).accessibilityHidden(true)
                    Text(L.t("loadFailed")).multilineTextAlignment(.center)
                    Button(L.t("retry")) {
                        failed = false
                        loading = true
                        reload += 1
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(palette.accent)
                }
                .foregroundStyle(palette.ink)
                .padding(32)
            } else if loading {
                ProgressView().tint(palette.ink)
            }
        }
        .toolbarBackground(palette.paper, for: .navigationBar)
        .toolbarColorScheme(palette.dark ? .dark : .light, for: .navigationBar)
    }
}

private struct WebView: UIViewRepresentable {
    let url: URL
    @Binding var failed: Bool
    @Binding var loading: Bool

    // Jako náhled v přehledu (body.embed ve style.css), ale se zapamatovaným zadáním a offline.
    private static let style = """
    .topbar,.footer,.all-tools,.skip-link,.intro h1{display:none!important}
    .page{min-height:0!important}
    .main{padding-top:1rem!important}
    """

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.limitsNavigationsToAppBoundDomains = true
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.applicationNameForUserAgent = "IndigoTools/\(Bundle.main.infoDictionary?["CFBundleShortVersionString"] ?? "")"
        let css = Self.style.replacingOccurrences(of: "\n", with: "")
        let script = "const s=document.createElement('style');s.textContent=`\(css)`;document.documentElement.appendChild(s);"
        configuration.userContentController.addUserScript(
            WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true))

        let view = WKWebView(frame: .zero, configuration: configuration)
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        view.isOpaque = false
        view.backgroundColor = .clear
        view.allowsBackForwardNavigationGestures = false
        view.isInspectable = true
        view.load(URLRequest(url: url))
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
        private let parent: WebView
        private var downloads: [WKDownload: URL] = [:]

        init(_ parent: WebView) { self.parent = parent }

        private func isOwn(_ url: URL?) -> Bool {
            guard let url else { return false }
            return url.host == "nastroje.indigostudio.cz" || ["about", "blob", "data"].contains(url.scheme ?? "")
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if action.shouldPerformDownload { return decisionHandler(.download) }
            // odkazy mimo nástroje (zdroje, Indigo Studio) do Safari
            if !isOwn(action.request.url), let url = action.request.url {
                if action.targetFrame?.isMainFrame ?? true { UIApplication.shared.open(url) }
                return decisionHandler(.cancel)
            }
            decisionHandler(.allow)
        }

        func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
                     decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
            decisionHandler(response.canShowMIMEType ? .allow : .download)
        }

        // target="_blank": vlastní stránky ve stejném okně, cizí v Safari
        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                     for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = action.request.url {
                if isOwn(url) { webView.load(action.request) } else { UIApplication.shared.open(url) }
            }
            return nil
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            parent.loading = false
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            fail(error)
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            fail(error)
        }

        private func fail(_ error: Error) {
            parent.loading = false
            // zrušené načtení (přesměrování, stahování) není chyba
            let code = (error as NSError).code
            if code == NSURLErrorCancelled || code == 102 { return }
            parent.failed = true
        }

        // Stažené soubory (obrázky, QR kód, převody) nabídne sdílení: uložit do Fotek, Souborů, poslat.
        func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
            download.delegate = self
        }

        func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
            download.delegate = self
        }

        func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String,
                      completionHandler: @escaping (URL?) -> Void) {
            let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
            try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            let file = folder.appendingPathComponent(suggestedFilename.isEmpty ? "soubor" : suggestedFilename)
            downloads[download] = file
            completionHandler(file)
        }

        func downloadDidFinish(_ download: WKDownload) {
            guard let file = downloads.removeValue(forKey: download) else { return }
            let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            guard let scene = UIApplication.shared.connectedScenes.first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene,
                  var top = scene.keyWindow?.rootViewController else { return }
            while let presented = top.presentedViewController { top = presented }
            sheet.popoverPresentationController?.sourceView = top.view
            sheet.popoverPresentationController?.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.maxY - 80, width: 1, height: 1)
            top.present(sheet, animated: true)
        }

        func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
            downloads.removeValue(forKey: download)
        }
    }
}
