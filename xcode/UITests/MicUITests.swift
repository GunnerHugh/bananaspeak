import XCTest

/// 말하기를 세 번 이어서 눌러도 매번 마이크가 열리는지 봅니다.
final class MicUITests: XCTestCase {
    override func setUp() { continueAfterFailure = false }

    func testMicOpensEveryTime() {
        let app = XCUIApplication()
        app.launch()
        let web = app.webViews.firstMatch
        XCTAssertTrue(web.waitForExistence(timeout: 90))
        let start = web.buttons.matching(NSPredicate(format: "label CONTAINS '시작하기' OR label CONTAINS '이어서 하기'")).firstMatch
        XCTAssertTrue(start.waitForExistence(timeout: 60), "홈 화면이 뜨지 않음")
        shot("1-home")
        start.tap()
        let ready = button(web, "감각 잡혔어")
        if ready.waitForExistence(timeout: 8) { ready.tap() }

        // 말이 없으면 스스로 끝납니다. 정말 열렸는지는 CI가 앱 기록에서 셉니다.
        for turn in 1...3 {
            // 첫 번째는 말할 차례가 되면 저절로 켜집니다.
            if turn > 1 { tap(web, "눌러서 말하기") }
            allowAlerts(wait: turn == 1 ? 15 : 0)
            if turn == 1 { XCTAssertTrue(button(web, "말하기 끝내기").waitForExistence(timeout: 20), "저절로 켜지지 않음") }
            shot("2-turn\(turn)")
            let ended = button(web, "눌러서 말하기").waitForExistence(timeout: 40)
            shot("3-after\(turn)")
            XCTAssertTrue(ended, "\(turn)번째: 끝나지 않음")
        }
    }

    /// 화면 저장소가 비어도 앱 백업에서 진도가 살아나야 합니다. (위 테스트가 진도를 남긴 뒤에 돕니다)
    func testRestoresFromBackup() {
        let app = XCUIApplication()
        app.launchArguments = ["-empty-web"]
        app.launch()
        let web = app.webViews.firstMatch
        XCTAssertTrue(button(web, "이어서 하기").waitForExistence(timeout: 120), "백업에서 되살아나지 않음")
        shot("4-restored")
        tap(web, "설정")
        let export = button(web, "파일로 내보내기")
        XCTAssertTrue(export.waitForExistence(timeout: 20))
        for _ in 0..<4 where !export.isHittable { web.swipeUp() }
        tap(web, "지난 백업에서 되돌리기")
        XCTAssertTrue(button(web, "기록 합치기").waitForExistence(timeout: 20), "백업 날짜가 보이지 않음")
        shot("5-days")
        export.tap()
        let sheet = app.otherElements["ActivityListView"]
        let opened = sheet.waitForExistence(timeout: 30)
        shot("6-share")
        XCTAssertTrue(opened, "공유 창이 열리지 않음")
    }

    private func button(_ web: XCUIElement, _ label: String) -> XCUIElement {
        web.buttons.matching(NSPredicate(format: "label CONTAINS %@", label)).firstMatch
    }

    private func tap(_ web: XCUIElement, _ label: String) {
        let target = button(web, label)
        XCTAssertTrue(target.waitForExistence(timeout: 20), "\(label) 버튼이 없음")
        target.tap()
    }

    /// 음성 인식과 마이크 권한을 차례로 허용합니다.
    private func allowAlerts(wait: TimeInterval) {
        let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        guard wait > 0 else { return }
        for _ in 0..<2 {
            let allow = board.alerts.buttons.matching(NSPredicate(format: "label IN %@", ["Allow", "OK", "허용", "확인"])).firstMatch
            guard allow.waitForExistence(timeout: wait) else { return }
            allow.tap()
        }
    }

    /// 화면을 빌드 기록에 남깁니다.
    private func shot(_ name: String) {
        let full = XCUIScreen.main.screenshot().image
        let size = CGSize(width: 260, height: 260 * full.size.height / full.size.width)
        let small = UIGraphicsImageRenderer(size: size, format: { let f = UIGraphicsImageRendererFormat(); f.scale = 1; return f }())
            .jpegData(withCompressionQuality: 0.5) { _ in full.draw(in: CGRect(origin: .zero, size: size)) }
        print("SHOT \(name) \(small.base64EncodedString())")
    }
}
