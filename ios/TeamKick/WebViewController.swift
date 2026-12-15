import UIKit
import WebKit
import SafariServices
import AuthenticationServices
import CryptoKit

// 팀킥 웹(https://teamkick.co.kr)을 띄우고, 아래 탭은 아이폰 기본 탭(UITabBar)으로 그린다.
// 웹과의 약속은 app/native.tsx 에 적혀 있다:
//   - User-Agent 끝에 "TeamKickiOS/버전" 을 붙인다 → 웹이 자기 아래 탭을 숨긴다.
//   - 웹 → 앱: messageHandlers.teamkick 으로 {type:"view", view, badges} / {type:"tabs", show:false}
//   - 앱 → 웹: window.teamkickNative.setView("schedule")
final class WebViewController: UIViewController {
    static let home = URL(string: "https://teamkick.co.kr/")!

    // 앱 안에서 그대로 여는 주소. 팀킥 자체와 로그인 중 거쳐 가는 곳.
    private static let appHosts: Set<String> = ["teamkick.co.kr", "www.teamkick.co.kr"]
    private static let loginHosts: Set<String> = [
        "kauth.kakao.com", "accounts.kakao.com", "logins.daum.net",
        "nid.naver.com",
        "appleid.apple.com",
    ]
    // 소셜 로그인 시작 주소. 앱 속 화면에서는 구글이 로그인을 막고 카카오톡 앱 로그인도 돌아오지 못해서
    // 이 주소들은 애플 시스템 로그인 창(ASWebAuthenticationSession)으로 연다(서버 쪽은 lib/handoff.ts).
    private static let socialStarts: Set<String> = ["/api/google", "/api/naver", "/api/kakao", "/api/apple"]
    private var authSession: ASWebAuthenticationSession?

    private struct Tab { let id: String; let title: String; let symbol: String }
    private let tabs: [Tab] = [
        Tab(id: "home", title: "홈", symbol: "house"),
        Tab(id: "schedule", title: "일정", symbol: "calendar"),
        Tab(id: "matching", title: "매칭", symbol: "sportscourt"),
        Tab(id: "records", title: "기록", symbol: "chart.bar"),
        Tab(id: "team", title: "MY", symbol: "person.2"),
    ]

    private var webView: WKWebView!
    private let tabBar = UITabBar()
    private let offline = OfflineView()
    private let refresh = UIRefreshControl()
    private var webBottomToTabs: NSLayoutConstraint!
    private var webBottomToView: NSLayoutConstraint!

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground

        let config = WKWebViewConfiguration()
        config.applicationNameForUserAgent = "TeamKickiOS/" + Self.appVersion
        config.allowsInlineMediaPlayback = true
        config.websiteDataStore = .default()
        let contents = WKUserContentController()
        // 첫 그림 전에 클래스를 달아 웹 아래 탭이 잠깐 보였다 사라지는 일을 막는다.
        contents.addUserScript(WKUserScript(
            source: "document.documentElement.classList.add('ios-app')",
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        // 공유(navigator.share)가 없는 웹 화면이면 아이폰 공유 시트로 이어 준다. 사진 파일도 넘긴다.
        contents.addUserScript(WKUserScript(source: Self.shareShim, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        contents.add(WeakScriptHandler(self), name: "teamkick")
        config.userContentController = contents

        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        webView.scrollView.refreshControl = refresh
        refresh.addTarget(self, action: #selector(pullToRefresh), for: .valueChanged)

        tabBar.delegate = self
        tabBar.tintColor = Theme.green
        tabBar.items = tabs.enumerated().map { index, tab in
            UITabBarItem(title: tab.title, image: UIImage(systemName: tab.symbol), tag: index)
        }
        tabBar.isHidden = true

        offline.isHidden = true
        offline.onRetry = { [weak self] in self?.retry() }

        for v in [webView!, tabBar, offline] as [UIView] {
            v.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(v)
        }
        webBottomToTabs = webView.bottomAnchor.constraint(equalTo: tabBar.topAnchor)
        webBottomToView = webView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webBottomToView,
            tabBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            tabBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            tabBar.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            tabBar.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -49),
            offline.topAnchor.constraint(equalTo: view.topAnchor),
            offline.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            offline.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            offline.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])

        webView.load(URLRequest(url: Self.home))
    }

    private static let shareShim = """
    (function(){
      if (navigator.share) return;
      var post = function(m){ window.webkit.messageHandlers.teamkick.postMessage(m); };
      var read = function(f){ return new Promise(function(ok){ var r = new FileReader(); r.onload = function(){ ok(String(r.result)); }; r.onerror = function(){ ok(''); }; r.readAsDataURL(f); }); };
      navigator.canShare = function(){ return true; };
      navigator.share = function(d){
        d = d || {};
        return Promise.all((d.files || []).map(read)).then(function(files){
          post({ type: 'share', title: d.title || '', text: d.text || '', url: d.url || '', files: files.filter(Boolean) });
        });
      };
    })();
    """

    static var appVersion: String {
        Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1"
    }

    // MARK: - 탭

    private func setTabsVisible(_ visible: Bool) {
        guard tabBar.isHidden == visible else { return }
        tabBar.isHidden = !visible
        webBottomToTabs.isActive = visible
        webBottomToView.isActive = !visible
    }

    fileprivate func handle(message body: [String: Any]) {
        switch body["type"] as? String {
        case "view":
            setTabsVisible(true)
            let current = body["view"] as? String
            if let index = tabs.firstIndex(where: { $0.id == current }) {
                tabBar.selectedItem = tabBar.items?[index]
            } else {
                tabBar.selectedItem = nil
            }
            let badges = body["badges"] as? [String: Any] ?? [:]
            for (index, tab) in tabs.enumerated() {
                let n = (badges[tab.id] as? NSNumber)?.intValue ?? 0
                tabBar.items?[index].badgeValue = n > 0 ? (n > 99 ? "99+" : String(n)) : nil
            }
        case "tabs":
            setTabsVisible((body["show"] as? Bool) ?? false)
        case "share":
            presentShare(body)
        default:
            break
        }
    }

    // MARK: - 공유 시트

    private func presentShare(_ body: [String: Any]) {
        var items: [Any] = []
        for dataURL in body["files"] as? [String] ?? [] {
            guard let comma = dataURL.firstIndex(of: ","),
                  let data = Data(base64Encoded: String(dataURL[dataURL.index(after: comma)...])) else { continue }
            if let image = UIImage(data: data) { items.append(image) }
        }
        let text = [body["text"] as? String, body["url"] as? String]
            .compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: "\n")
        if !text.isEmpty { items.append(text) }
        guard !items.isEmpty else { return }
        let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        present(sheet, animated: true)
    }

    // MARK: - 새로고침·오프라인

    @objc private func pullToRefresh() {
        if webView.url == nil { webView.load(URLRequest(url: Self.home)) } else { webView.reload() }
    }

    private func retry() {
        offline.isHidden = true
        pullToRefresh()
    }

    private func show(error: Error) {
        refresh.endRefreshing()
        let e = error as NSError
        // 사용자가 다른 곳을 눌러 앞선 로딩이 멈춘 것, 또는 우리가 막은 주소는 오류가 아니다.
        if e.domain == NSURLErrorDomain && e.code == NSURLErrorCancelled { return }
        if e.domain == "WebKitErrorDomain" && e.code == 102 { return }
        let offlineCodes = [NSURLErrorNotConnectedToInternet, NSURLErrorNetworkConnectionLost,
                            NSURLErrorTimedOut, NSURLErrorCannotFindHost, NSURLErrorCannotConnectToHost,
                            NSURLErrorDNSLookupFailed, NSURLErrorDataNotAllowed]
        if e.domain == NSURLErrorDomain && offlineCodes.contains(e.code) {
            offline.isHidden = false
        }
    }

    // MARK: - 스토어 사진 찍기용(시뮬레이터에서만 씀)

    // GitHub 맥에서 `simctl launch … -TKShot matching` 처럼 켜면 샘플 팀을 열고 그 탭으로 간다
    // (.github/workflows/ios-screens.yml). 일반 사용자는 이 값을 넣을 방법이 없어 아무 일도 없다.
    private var shotDone = false
    private func openShotView() {
        guard !shotDone, let view = UserDefaults.standard.string(forKey: "TKShot"),
              tabs.contains(where: { $0.id == view }) else { return }
        shotDone = true
        let script = """
        (function(){
          var n=0, t=setInterval(function(){
            var b=[].slice.call(document.querySelectorAll('button')).find(function(x){return x.textContent.trim()==='샘플 팀 둘러보기'});
            if(!b && ++n<40) return;
            clearInterval(t); if(b) b.click();
            setTimeout(function(){if(window.teamkickNative)window.teamkickNative.setView('\(view)');window.scrollTo(0,0)},1500);
          },500);
        })()
        """
        webView.evaluateJavaScript(script, completionHandler: nil)
    }

    // MARK: - 소셜 로그인(시스템 로그인 창)

    private func startSystemLogin(_ start: URL) {
        guard authSession == nil else { return }
        var bytes = [UInt8](repeating: 0, count: 32)
        guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else { return }
        // verifier 는 이 앱만 안다. 서버에는 그 해시(challenge)만 보낸다.
        let verifier = Data(bytes).base64URL
        let challenge = Data(SHA256.hash(data: Data(verifier.utf8))).base64URL
        guard var parts = URLComponents(url: start, resolvingAgainstBaseURL: false) else { return }
        parts.queryItems = (parts.queryItems ?? []).filter { $0.name != "app" } + [URLQueryItem(name: "app", value: challenge)]
        guard let url = parts.url else { return }
        let session = ASWebAuthenticationSession(url: url, callbackURLScheme: "teamkick") { [weak self] callback, _ in
            DispatchQueue.main.async { self?.finishSystemLogin(callback, verifier: verifier) }
        }
        session.presentationContextProvider = self
        // 사파리에 남은 구글·카카오 로그인을 그대로 쓴다(매번 비밀번호를 다시 넣지 않게).
        session.prefersEphemeralWebBrowserSession = false
        authSession = session
        if !session.start() { authSession = nil }
    }

    private func finishSystemLogin(_ callback: URL?, verifier: String) {
        authSession = nil
        // 사용자가 창을 닫았으면 callback 이 없다. 아무것도 하지 않는다.
        guard let callback, let items = URLComponents(url: callback, resolvingAgainstBaseURL: false)?.queryItems else { return }
        if let code = items.first(where: { $0.name == "code" })?.value {
            var next = URLComponents(string: "https://teamkick.co.kr/api/handoff")!
            next.queryItems = [URLQueryItem(name: "code", value: code), URLQueryItem(name: "verifier", value: verifier)]
            if let url = next.url { webView.load(URLRequest(url: url)) }
        } else if let message = items.first(where: { $0.name == "error" })?.value {
            var next = URLComponents(string: "https://teamkick.co.kr/")!
            next.queryItems = [URLQueryItem(name: "social", value: message)]
            if let url = next.url { webView.load(URLRequest(url: url)) }
        }
    }

    private func openOutside(_ url: URL) {
        if url.scheme == "http" || url.scheme == "https" {
            present(SFSafariViewController(url: url), animated: true)
        } else {
            UIApplication.shared.open(url)
        }
    }
}

// MARK: - 탭 누름

extension WebViewController: UITabBarDelegate {
    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        guard tabs.indices.contains(item.tag) else { return }
        UISelectionFeedbackGenerator().selectionChanged()
        let id = tabs[item.tag].id
        webView.evaluateJavaScript(
            "if(window.teamkickNative){window.teamkickNative.setView('\(id)');window.scrollTo(0,0)}",
            completionHandler: nil)
    }
}

// MARK: - 주소 이동

extension WebViewController: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { return decisionHandler(.cancel) }
        let scheme = url.scheme?.lowercased() ?? ""
        if ["about", "blob", "data"].contains(scheme) { return decisionHandler(.allow) }
        // tel:, mailto:, kakaotalk: 같은 주소는 아이폰이 알맞은 앱으로 연다.
        if scheme != "http" && scheme != "https" {
            UIApplication.shared.open(url)
            return decisionHandler(.cancel)
        }
        // 화면 속 작은 틀(지도 등)은 그대로 둔다.
        if let frame = navigationAction.targetFrame, !frame.isMainFrame { return decisionHandler(.allow) }
        let host = url.host?.lowercased() ?? ""
        // 로그인 버튼(GET /api/kakao 등, code 없음)은 시스템 로그인 창으로. 탈퇴 확인 같은 다른 흐름은 그대로 둔다.
        if Self.appHosts.contains(host), Self.socialStarts.contains(url.path),
           (navigationAction.request.httpMethod ?? "GET") == "GET",
           !(URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems ?? []).contains(where: { $0.name == "code" || $0.name == "error" }) {
            startSystemLogin(url)
            return decisionHandler(.cancel)
        }
        if Self.appHosts.contains(host) || Self.loginHosts.contains(host) {
            return decisionHandler(.allow)
        }
        // 그 밖의 사이트는 앱 안 사파리 창으로 연다(팀킥 화면은 그대로 남는다).
        openOutside(url)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        // 새 페이지가 열리면 탭은 웹이 다시 알려줄 때까지 숨긴다(로그인 화면 등에는 탭이 없다).
        setTabsVisible(false)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        refresh.endRefreshing()
        offline.isHidden = true
        openShotView()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        show(error: error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        show(error: error)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }
}

// MARK: - 새 창·알림창

extension WebViewController: WKUIDelegate {
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        // target="_blank" 나 window.open: 팀킥 주소면 이 화면에서, 아니면 밖에서 연다.
        if let url = navigationAction.request.url {
            if Self.appHosts.contains(url.host?.lowercased() ?? "") {
                webView.load(navigationAction.request)
            } else {
                openOutside(url)
            }
        }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "확인", style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "취소", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "확인", style: .default) { _ in completionHandler(true) })
        present(alert, animated: true)
    }
}

// MARK: - 시스템 로그인 창을 띄울 곳

extension WebViewController: ASWebAuthenticationPresentationContextProviding {
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        view.window ?? ASPresentationAnchor()
    }
}

private extension Data {
    var base64URL: String {
        base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }
}

// MARK: - 웹 → 앱 메시지

// WKUserContentController 가 처리기를 강하게 잡아 화면이 메모리에서 안 풀리는 것을 막는다.
private final class WeakScriptHandler: NSObject, WKScriptMessageHandler {
    weak var target: WebViewController?
    init(_ target: WebViewController) { self.target = target }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        target?.handle(message: body)
    }
}
