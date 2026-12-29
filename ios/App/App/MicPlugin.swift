import AVFoundation
import Capacitor
import Speech

/// 웹 화면에 아이폰 음성 인식을 이어 줍니다.
/// 말할 때마다 녹음 장치와 인식기를 새로 만들고, 끝나면 모두 놓아 줍니다.
@objc(MicPlugin)
final class MicPlugin: CAPInstancePlugin, CAPBridgedPlugin {
    let identifier = "MicPlugin"
    let jsName = "Mic"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise)
    ]

    // 아래 값은 모두 메인 스레드에서만 만집니다.
    private var session: ListeningSession?
    /// 권한을 묻는 사이에 취소되었는지 가리는 번호
    private var ticket = 0

    override func load() {
        NotificationCenter.default.addObserver(
            self, selector: #selector(interrupted), name: AVAudioSession.interruptionNotification, object: nil)
    }

    @objc func start(_ call: CAPPluginCall) {
        let language = call.getString("language") ?? "en"
        DispatchQueue.main.async {
            self.session?.discard()
            self.session = nil
            self.ticket += 1
            let mine = self.ticket
            call.resolve()
            Self.askPermission { allowed in
                guard mine == self.ticket else { return }
                if allowed { self.open(language) } else { self.idle("not_granted") }
            }
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let session = self.session {
                session.finish()
            } else {
                self.ticket += 1
                self.idle(nil)
            }
            call.resolve()
        }
    }

    private func open(_ language: String) {
        let locale = Locale(identifier: language == "en" ? "en-US" : language)
        guard let recognizer = SFSpeechRecognizer(locale: locale), recognizer.isAvailable else {
            return idle("unavailable")
        }
        let next = ListeningSession(recognizer: recognizer)
        next.onPartial = { [weak self] text in self?.notifyListeners("partial", data: ["text": text]) }
        next.onEnd = { [weak self] text, reason in
            guard let self = self else { return }
            self.session = nil
            if !text.isEmpty { self.notifyListeners("final", data: ["text": text]) }
            self.idle(reason)
        }
        session = next
        do {
            try next.begin()
            notifyListeners("state", data: ["state": "listening"])
        } catch {
            CAPLog.print("Mic:", error)
            next.discard()
            session = nil
            idle("no_microphone")
        }
    }

    private func idle(_ reason: String?) {
        var data: [String: Any] = ["state": "idle"]
        if let reason = reason { data["reason"] = reason }
        notifyListeners("state", data: data)
    }

    /// 전화가 오거나 시리가 켜지면 들은 데까지만 받아 적고 끝냅니다.
    @objc private func interrupted(_ note: Notification) {
        let kind = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
        guard kind == AVAudioSession.InterruptionType.began.rawValue else { return }
        DispatchQueue.main.async { self.session?.finish() }
    }

    private static func askPermission(_ done: @escaping (Bool) -> Void) {
        SFSpeechRecognizer.requestAuthorization { status in
            guard status == .authorized else { return DispatchQueue.main.async { done(false) } }
            AVAudioSession.sharedInstance().requestRecordPermission { allowed in
                DispatchQueue.main.async { done(allowed) }
            }
        }
    }
}

/// 말하기 한 번. 다시 쓰지 않습니다.
private final class ListeningSession {
    enum Failure: Error { case noInput }

    var onPartial: ((String) -> Void)?
    var onEnd: ((String, String?) -> Void)?

    private let recognizer: SFSpeechRecognizer
    private let request = SFSpeechAudioBufferRecognitionRequest()
    private let engine = AVAudioEngine()
    private var task: SFSpeechRecognitionTask?
    private var recording = false
    private var ended = false
    private var transcript = Transcript()

    /// 멈춘 뒤 마지막 결과를 기다리는 시간. 화면 쪽은 1.5초까지 기다립니다.
    private static let lastWords: TimeInterval = 1.0

    init(recognizer: SFSpeechRecognizer) {
        self.recognizer = recognizer
    }

    func begin() throws {
        let audio = AVAudioSession.sharedInstance()
        try audio.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetooth])
        try audio.setActive(true)
        recording = true

        request.shouldReportPartialResults = true
        request.taskHint = .dictation

        let input = engine.inputNode
        let format = input.outputFormat(forBus: 0)
        // 마이크가 없을 때 그대로 연결하면 앱이 꺼집니다.
        guard format.sampleRate > 0, format.channelCount > 0 else { throw Failure.noInput }
        input.installTap(onBus: 0, bufferSize: 1024, format: format) { [request] buffer, _ in request.append(buffer) }
        engine.prepare()
        try engine.start()

        task = recognizer.recognitionTask(with: request) { [weak self] result, error in
            DispatchQueue.main.async { self?.receive(result, error) }
        }
    }

    /// 녹음을 멈추고 마지막 결과를 잠깐 기다립니다.
    func finish() {
        guard recording, !ended else { return }
        release()
        request.endAudio()
        DispatchQueue.main.asyncAfter(deadline: .now() + Self.lastWords) { self.end(nil) }
    }

    /// 아무 소식도 전하지 않고 버립니다.
    func discard() {
        ended = true
        release()
        task?.cancel()
        task = nil
    }

    private func receive(_ result: SFSpeechRecognitionResult?, _ error: Error?) {
        guard !ended else { return }
        if let result = result {
            transcript.update(result.bestTranscription.formattedString, closed: result.speechRecognitionMetadata != nil)
            if result.isFinal { return end(nil) }
            onPartial?(transcript.text)
        }
        if let error = error as NSError? {
            CAPLog.print("Mic:", error)
            end(Self.reason(error))
        }
    }

    private func end(_ reason: String?) {
        guard !ended else { return }
        discard()
        onEnd?(transcript.text, reason)
    }

    private func release() {
        guard recording else { return }
        recording = false
        engine.stop()
        engine.inputNode.removeTap(onBus: 0)
        // 튜터 목소리가 다시 스피커로 크게 나오도록 되돌립니다.
        let audio = AVAudioSession.sharedInstance()
        try? audio.setActive(false, options: .notifyOthersOnDeactivation)
        try? audio.setCategory(.playback)
    }

    private static func reason(_ error: NSError) -> String? {
        switch (error.domain, error.code) {
        case ("kAFAssistantErrorDomain", 1110): return nil // 말소리가 없었음
        case ("kLSRErrorDomain", 201): return "dictation_off"
        case (NSURLErrorDomain, _): return "network"
        default: return "upstream_error"
        }
    }
}

/// 말을 쉬면 인식기가 앞 문장을 잊고 새로 시작하는 iOS 버전이 있어, 앞 문장을 따로 붙여 둡니다.
struct Transcript {
    private var kept = ""
    private var current = ""
    private var closed = false

    var text: String { [kept, current].filter { !$0.isEmpty }.joined(separator: " ") }

    mutating func update(_ next: String, closed nowClosed: Bool) {
        guard !next.isEmpty else { return }
        if closed, !Self.sameStart(current, next) { kept = text }
        current = next
        closed = nowClosed
    }

    private static func sameStart(_ a: String, _ b: String) -> Bool {
        let first = { (s: String) in s.lowercased().split(separator: " ").first }
        return first(a) == first(b) && b.count >= a.count
    }
}
