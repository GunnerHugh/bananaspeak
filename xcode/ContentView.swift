//  바나나스픽 아이폰 앱
//  Xcode에서 새 iOS App(SwiftUI)을 만들고 ContentView.swift 전체를 이 코드로 바꾸세요.
//  레슨 화면은 웹에서 불러오고, 마이크는 사파리 대신 아이폰 음성 인식을 직접 씁니다.
//  학습 기록은 앱 안에 날마다 백업합니다. API 키는 백업하지 않습니다.
//
//  꼭 필요한 설정: TARGETS > Info 에 아래 두 줄을 추가하세요.
//    Privacy - Microphone Usage Description
//    Privacy - Speech Recognition Usage Description

import AVFoundation
import OSLog
import Speech
import SwiftUI
import WebKit

private let home = URL(string: "https://gunnerhugh.github.io/bananaspeak/")!
nonisolated private let log = Logger(subsystem: "BananaSpeak", category: "App")

struct ContentView: View {
    @State private var failed = false
    @State private var attempt = 0

    /// 이 두 줄이 없으면 마이크를 켜는 순간 앱이 꺼지므로, 먼저 알려 줍니다.
    private var missing: [String] {
        [("NSMicrophoneUsageDescription", "Privacy - Microphone Usage Description"),
         ("NSSpeechRecognitionUsageDescription", "Privacy - Speech Recognition Usage Description")]
            .filter { Bundle.main.object(forInfoDictionaryKey: $0.0) == nil }
            .map { $0.1 }
    }

    var body: some View {
        if !missing.isEmpty {
            notice("설정이 하나 남았어요", "Xcode의 TARGETS > Info에 추가하세요.\n\n" + missing.joined(separator: "\n"))
        } else if failed {
            VStack(spacing: 20) {
                notice("화면을 불러오지 못했어요", "인터넷 연결을 확인하고 다시 눌러 주세요.")
                Button("다시 시도") { failed = false; attempt += 1 }
                    .buttonStyle(.borderedProminent)
                    .controlSize(.large)
            }
        } else {
            WebScreen(failed: $failed).id(attempt).ignoresSafeArea()
        }
    }

    private func notice(_ title: String, _ text: String) -> some View {
        VStack(spacing: 12) {
            Text(title).font(.title2.bold())
            Text(text).multilineTextAlignment(.center)
        }
        .padding()
    }
}

// MARK: - 웹 화면

struct WebScreen: UIViewRepresentable {
    @Binding var failed: Bool

    func makeCoordinator() -> Bridge { Bridge(failed: $failed) }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(context.coordinator, name: "mic")
        config.userContentController.addUserScript(
            WKUserScript(source: Bridge.script, injectionTime: .atDocumentStart, forMainFrameOnly: true))

        config.userContentController.addScriptMessageHandler(context.coordinator.backup, contentWorld: .page, name: "backup")
        config.userContentController.addUserScript(
            WKUserScript(source: Backup.restoreScript(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        #if DEBUG
        // 테스트용: 화면 저장소가 비었을 때 백업에서 되살아나는지 봅니다.
        if ProcessInfo.processInfo.arguments.contains("-empty-web") { config.websiteDataStore = .nonPersistent() }
        #endif

        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = context.coordinator
        web.uiDelegate = context.coordinator
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.isOpaque = false
        web.backgroundColor = .systemBackground
        context.coordinator.web = web
        web.load(URLRequest(url: home))
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {}

    static func dismantleUIView(_ web: WKWebView, coordinator: Bridge) {
        coordinator.mic.cancel()
        web.configuration.userContentController.removeScriptMessageHandler(forName: "mic")
        web.configuration.userContentController.removeScriptMessageHandler(forName: "backup", contentWorld: .page)
    }
}

/// 웹이 부르는 음성 인식을 아이폰 음성 인식으로 바꿔치기합니다.
@MainActor
final class Bridge: NSObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    weak var web: WKWebView?
    let mic = Mic()
    let backup = Backup()
    private let failed: Binding<Bool>

    init(failed: Binding<Bool>) {
        self.failed = failed
        super.init()
        mic.onEvent = { [weak self] id, type, value in self?.send(id, type, value) }
    }

    static let script = """
    (() => {
      let last = 0;
      let live = null;
      const post = (cmd, id, lang) => webkit.messageHandlers.mic.postMessage({ cmd, id, lang });
      class Recognition {
        start() {
          this.id = ++last;
          live = this;
          post('start', this.id, this.lang || 'en-US');
        }
        stop() { if (live === this) post('stop', this.id, ''); }
        abort() {
          if (live !== this) return;
          live = null;
          post('cancel', this.id, '');
        }
      }
      window.__mic = (id, type, value) => {
        const r = live;
        if (!r || r.id !== id) return;
        if (type === 'start') r.onstart?.();
        if (type === 'text') r.onresult?.({ results: [[{ transcript: value }]] });
        if (type === 'error') r.onerror?.({ error: value });
        if (type === 'end') { live = null; r.onend?.(); }
      };
      for (const name of ['SpeechRecognition', 'webkitSpeechRecognition'])
        Object.defineProperty(window, name, { value: Recognition, configurable: true, writable: true });
    })();
    """

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        // 내 웹 화면에서 온 요청만 받습니다.
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.host == home.host,
              let body = message.body as? [String: Any],
              let cmd = body["cmd"] as? String, let id = body["id"] as? Int else { return }
        switch cmd {
        case "start": mic.start(id, language: body["lang"] as? String ?? "en-US")
        case "stop": mic.stop(id)
        default: mic.cancel()
        }
    }

    private func send(_ id: Int, _ type: String, _ value: String) {
        web?.callAsyncJavaScript("window.__mic(id, type, value)", arguments: ["id": id, "type": type, "value": value],
                                 in: nil, in: .page, completionHandler: nil)
    }

    /// 유튜브처럼 밖으로 나가는 링크는 사파리로 엽니다.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url { UIApplication.shared.open(url) }
        return nil
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { failed.wrappedValue = true }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        mic.cancel()
        webView.reload()
    }
}

// MARK: - 기록 백업

/// 웹이 보낸 학습 기록을 날짜별 파일로 남깁니다. 아이폰의 iCloud 백업에도 함께 들어갑니다.
@MainActor
final class Backup: NSObject, WKScriptMessageHandlerWithReply {
    private static let keep = 14
    private static let folder = URL.applicationSupportDirectory.appending(path: "Backups")
    private static func file(_ day: String) -> URL { folder.appending(path: day + ".json") }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping @MainActor @Sendable (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.host == home.host,
              let body = message.body as? [String: Any], let cmd = body["cmd"] as? String else {
            return replyHandler(nil, "refused")
        }
        do {
            switch cmd {
            case "save":
                try Self.save(body["file"] as? String ?? "", reset: body["reset"] as? Bool ?? false)
                replyHandler(true, nil)
            case "days":
                replyHandler(Self.days(), nil)
            case "read":
                // 목록에 있는 날짜만 읽습니다.
                guard let day = body["day"] as? String, Self.days().contains(day) else { return replyHandler(nil, "missing") }
                replyHandler(try String(contentsOf: Self.file(day), encoding: .utf8), nil)
            case "share":
                let text = try Self.withoutKey(body["file"] as? String ?? "")
                share(text, name: body["name"] as? String ?? "", from: message.webView) { replyHandler($0, nil) }
            case "paste":
                replyHandler(UIPasteboard.general.string ?? "", nil)
            default:
                replyHandler(nil, "unknown")
            }
        } catch {
            log.error("백업 오류: \(error, privacy: .public)")
            replyHandler(nil, "failed")
        }
    }

    private static func save(_ text: String, reset: Bool) throws {
        let clean = try withoutKey(text)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        // 초기화 직전 기록은 따로 남겨, 같은 날 다시 공부해도 덮이지 않게 합니다.
        try clean.write(to: file(reset ? today() + "-reset" : today()), atomically: true, encoding: .utf8)
        for old in days().dropFirst(keep) { try FileManager.default.removeItem(at: file(old)) }
        log.notice("백업 저장 \(today(), privacy: .public)")
    }

    /// 백업이 있는 날짜. 최근 것부터
    private static func days() -> [String] {
        let names = (try? FileManager.default.contentsOfDirectory(atPath: folder.path)) ?? []
        return names.filter { $0.hasSuffix(".json") }.map { String($0.dropLast(5)) }.sorted(by: >)
    }

    private static func today() -> String {
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US_POSIX")
        format.dateFormat = "yyyy-MM-dd"
        return format.string(from: Date())
    }

    /// 웹에서 이미 뺐지만, 파일로 쓰기 전에 API 키를 한 번 더 지웁니다.
    private static func withoutKey(_ text: String) throws -> String {
        guard var root = try JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any],
              var state = root["state"] as? [String: Any] else { throw CocoaError(.fileReadCorruptFile) }
        if var settings = state["settings"] as? [String: Any] {
            settings["apiKey"] = nil
            state["settings"] = settings
        }
        root["state"] = state
        return String(decoding: try JSONSerialization.data(withJSONObject: root), as: UTF8.self)
    }

    /// 화면 저장소가 비어 있을 때만 가장 최근 백업을 넣어 둡니다. 기록이 있으면 건드리지 않습니다.
    static func restoreScript() -> String {
        guard let day = days().first(where: { !$0.hasSuffix("-reset") }),
              let text = try? withoutKey(String(contentsOf: file(day), encoding: .utf8)),
              let quoted = try? JSONEncoder().encode(text) else { return "" }
        return """
        if (location.host === '\(home.host ?? "")' && !localStorage.getItem('bananaspeak:v1'))
          localStorage.setItem('bananaspeak:v1', JSON.stringify(JSON.parse(\(String(decoding: quoted, as: UTF8.self))).state));
        """
    }

    private func share(_ text: String, name: String, from web: WKWebView?, done: @escaping @MainActor @Sendable (Bool) -> Void) {
        let safe = name.replacingOccurrences(of: "/", with: "-")
        let url = FileManager.default.temporaryDirectory.appending(path: safe.isEmpty ? "bananaspeak.json" : safe)
        guard let web, var top = web.window?.rootViewController,
              (try? text.write(to: url, atomically: true, encoding: .utf8)) != nil else { return done(false) }
        while let next = top.presentedViewController { top = next }
        let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        sheet.completionWithItemsHandler = { _, completed, _, _ in
            try? FileManager.default.removeItem(at: url)
            done(completed)
        }
        // 아이패드는 창이 나올 자리를 정해 주지 않으면 앱이 꺼집니다.
        sheet.popoverPresentationController?.sourceView = web
        sheet.popoverPresentationController?.sourceRect = CGRect(x: web.bounds.midX, y: web.bounds.midY, width: 1, height: 1)
        top.present(sheet, animated: true)
    }
}

// MARK: - 마이크

/// 말할 때마다 녹음 장치와 인식기를 새로 만들고, 끝나면 모두 놓아 줍니다.
@MainActor
final class Mic {
    /// (번호, 종류, 내용). 종류는 start, text, error, end입니다.
    var onEvent: ((Int, String, String) -> Void)?

    private var id = 0
    private var engine: AVAudioEngine?
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private var transcript = Transcript()

    init() {
        // 전화가 오거나 시리가 켜지면 들은 데까지만 받아 적고 끝냅니다.
        _ = NotificationCenter.default.addObserver(
            forName: AVAudioSession.interruptionNotification, object: nil, queue: .main
        ) { [weak self] note in
            guard note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt == AVAudioSession.InterruptionType.began.rawValue else { return }
            Task { @MainActor in
                guard let self else { return }
                self.stop(self.id)
            }
        }
    }

    func start(_ newID: Int, language: String) {
        cancel()
        id = newID
        Task {
            let allowed = await Permission.ask()
            guard id == newID else { return } // 권한을 묻는 사이에 취소됨
            guard allowed else { return end("not-allowed") }
            guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: language)), recognizer.isAvailable else {
                return end("service-not-allowed")
            }
            do {
                try open(recognizer)
                log.notice("마이크 열림 \(newID)")
                onEvent?(newID, "start", "")
            } catch {
                log.error("마이크를 열지 못함: \(error, privacy: .public)")
                end("audio-capture")
            }
        }
    }

    /// 녹음을 멈추고 마지막 결과를 1초까지 기다립니다. (웹은 1.5초까지 기다립니다)
    func stop(_ target: Int) {
        guard target == id, id != 0 else { return }
        guard engine != nil else { return end(nil) }
        closeMicrophone()
        request?.endAudio()
        Task {
            try? await Task.sleep(nanoseconds: 1_000_000_000)
            if id == target { end(nil) }
        }
    }

    /// 아무 소식도 전하지 않고 버립니다.
    func cancel() {
        id = 0
        closeMicrophone()
        task?.cancel()
        task = nil
        request = nil
        transcript = Transcript()
    }

    private func end(_ error: String?) {
        let finished = id
        log.notice("마이크 끝 \(finished)")
        cancel()
        if let error { onEvent?(finished, "error", error) }
        onEvent?(finished, "end", "")
    }

    private func open(_ recognizer: SFSpeechRecognizer) throws {
        let audio = AVAudioSession.sharedInstance()
        try audio.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker])
        try audio.setActive(true)

        let engine = AVAudioEngine()
        self.engine = engine
        let request = SFSpeechAudioBufferRecognitionRequest()
        request.shouldReportPartialResults = true
        request.taskHint = .dictation
        self.request = request

        let format = engine.inputNode.outputFormat(forBus: 0)
        // 마이크가 없을 때 그대로 연결하면 앱이 꺼집니다.
        guard format.sampleRate > 0, format.channelCount > 0 else { throw NoMicrophone() }
        engine.inputNode.installTap(onBus: 0, bufferSize: 1024, format: format, block: Background.feed(request))
        engine.prepare()
        try engine.start()

        let mine = id
        task = recognizer.recognitionTask(with: request, resultHandler: Background.results { [weak self] news in
            guard let self, self.id == mine else { return }
            self.receive(news)
        })
    }

    private func receive(_ news: News) {
        if let text = news.text {
            transcript.update(text, closed: news.closed)
            onEvent?(id, "text", transcript.text)
            if news.isFinal { return end(nil) }
        }
        if let error = news.error { end(error.isEmpty ? nil : error) }
    }

    private func closeMicrophone() {
        guard let engine else { return }
        engine.stop()
        engine.inputNode.removeTap(onBus: 0)
        self.engine = nil
        // 튜터 목소리가 다시 스피커로 크게 나오도록 되돌립니다.
        let audio = AVAudioSession.sharedInstance()
        try? audio.setActive(false, options: .notifyOthersOnDeactivation)
        try? audio.setCategory(.playback)
    }
}

private struct NoMicrophone: Error {}

/// 인식기가 보낸 소식에서 필요한 것만 뽑은 것
private struct News: Sendable {
    var text: String?
    var closed = false
    var isFinal = false
    /// 빈 글자는 '말소리가 없었음'
    var error: String?

    nonisolated init() {}
}

/// 소리와 인식 결과는 화면과 다른 스레드에서 오므로 따로 떼어 둡니다.
private enum Background {
    nonisolated static func feed(_ request: SFSpeechAudioBufferRecognitionRequest) -> AVAudioNodeTapBlock {
        { buffer, _ in request.append(buffer) }
    }

    nonisolated static func results(_ handler: @escaping @MainActor @Sendable (News) -> Void) -> (SFSpeechRecognitionResult?, Error?) -> Void {
        { result, error in
            var news = News()
            if let result {
                news.text = result.bestTranscription.formattedString
                news.closed = result.speechRecognitionMetadata != nil
                news.isFinal = result.isFinal
            }
            if let error = error as NSError? {
                log.error("인식 오류: \(error, privacy: .public)")
                news.error = reason(error)
            }
            let sent = news
            DispatchQueue.main.async { handler(sent) }
        }
    }

    nonisolated private static func reason(_ error: NSError) -> String {
        switch (error.domain, error.code) {
        case ("kAFAssistantErrorDomain", 1110), ("kAFAssistantErrorDomain", 203): return "" // 말소리가 없었음
        case ("kLSRErrorDomain", 201): return "service-not-allowed" // 아이폰 받아쓰기가 꺼져 있음
        default: return "network"
        }
    }
}

private enum Permission {
    nonisolated static func ask() async -> Bool {
        let speech = await withCheckedContinuation { (done: CheckedContinuation<Bool, Never>) in
            SFSpeechRecognizer.requestAuthorization { done.resume(returning: $0 == .authorized) }
        }
        guard speech else { return false }
        return await withCheckedContinuation { (done: CheckedContinuation<Bool, Never>) in
            AVAudioApplication.requestRecordPermission { done.resume(returning: $0) }
        }
    }
}

/// 말을 쉬면 인식기가 앞 문장을 잊고 새로 시작하는 iOS 버전이 있어, 앞 문장을 따로 붙여 둡니다.
private struct Transcript {
    private var kept = ""
    private var current = ""
    private var closed = false

    var text: String { [kept, current].filter { !$0.isEmpty }.joined(separator: " ") }

    mutating func update(_ next: String, closed nowClosed: Bool) {
        guard !next.isEmpty else { return }
        if closed, !continues(next) { kept = text }
        current = next
        closed = nowClosed
    }

    private func continues(_ next: String) -> Bool {
        let first = { (s: String) in s.lowercased().split(separator: " ").first }
        return first(current) == first(next) && next.count >= current.count
    }
}

#Preview {
    ContentView()
}
