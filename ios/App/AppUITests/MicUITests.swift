import XCTest

/// 말하기를 세 번 이어서 눌러도 매번 마이크가 열리는지 봅니다.
final class MicUITests: XCTestCase {
    func testMicOpensEveryTime() {
        let app = XCUIApplication()
        app.launch()
        let web = app.webViews.firstMatch
        XCTAssertTrue(web.waitForExistence(timeout: 60))
        shot("1-home")
        tap(web, "시작하기")
        shot("2-lesson")
        tap(web, "감각 잡혔어")
        shot("3-drill")

        for turn in 1...3 {
            tap(web, "눌러서 말하기")
            if turn == 1 { allowAlerts() }
            let stop = button(web, "말하기 끝내기")
            XCTAssertTrue(stop.waitForExistence(timeout: 10), "\(turn)번째: 마이크가 열리지 않음")
            sleep(2)
            shot("4-turn\(turn)")
            if stop.exists { stop.tap() }
            XCTAssertTrue(button(web, "눌러서 말하기").waitForExistence(timeout: 15), "\(turn)번째: 끝나지 않음")
            shot("5-after\(turn)")
        }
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
    private func allowAlerts() {
        let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        for _ in 0..<2 {
            let allow = board.alerts.buttons.matching(NSPredicate(format: "label IN %@", ["Allow", "OK", "허용", "확인"])).firstMatch
            if allow.waitForExistence(timeout: 8) { allow.tap() }
        }
    }

    private func shot(_ name: String) {
        let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        picture.name = name
        picture.lifetime = .keepAlways
        add(picture)
    }
}
