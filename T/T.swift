import XCTest
final class T: XCTestCase {
  let s = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  func mark(_ x: String) { print("MARK \(Int(Date().timeIntervalSince1970*1000)) \(x)") }
  func shot(_ n: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = n; a.lifetime = .keepAlways; add(a) }
  func at(_ x: CGFloat, _ y: CGFloat) -> XCUICoordinate { sb.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)) }
  func mid(_ e: XCUIElement) -> CGPoint { let f = e.frame; return CGPoint(x: f.midX, y: f.midY) }
  // 여는 것과 「시작」까지. 시작이 정말 눌렸는지 글로 확인한다
  func begin(_ q: String) -> (CGPoint, CGPoint) {
    continueAfterFailure = true
    s.launch(); sleep(3); s.open(URL(string: "http://localhost:8000/\(q)")!)
    let b = s.webViews.buttons.firstMatch; _ = b.waitForExistence(timeout: 30); sleep(4)
    let menu = mid(s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch), go = mid(b)
    print("POINTS menu \(menu) go \(go)")
    for _ in 0..<4 { at(go.x, go.y).tap(); if s.webViews.staticTexts["폰을 가만히 두세요"].waitForExistence(timeout: 4) { mark("start"); break } }
    return (menu, go)
  }
  func testWalk() throws {
    let (menu, go) = begin("")
    sleep(9)
    for i in 1...5 {
      sleep(2); mark("press\(i)"); at(menu.x, menu.y).tap(); sleep(2); shot("press\(i)"); mark("close\(i)"); at(200, 200).tap(); sleep(2); at(go.x, go.y).tap(); mark("next\(i)")
    }
    shot("rub"); for _ in 0..<3 { at(200, 560).press(forDuration: 0.05, thenDragTo: at(200, 460)) }
    sleep(4); at(120, 2).press(forDuration: 0.1, thenDragTo: at(120, 700)); sleep(2); shot("notif"); at(200, 868).press(forDuration: 0.05, thenDragTo: at(200, 200)); sleep(3); shot("back")
    at(go.x, go.y).tap(); sleep(2); shot("result")
  }
  func testIdle() throws { _ = begin("?geo=1"); sleep(33); shot("idle") }
  func film(_ q: String) {
    continueAfterFailure = true
    s.launch(); sleep(3); s.open(URL(string: "http://localhost:8000/\(q)")!)
    let b = s.webViews.buttons.firstMatch; _ = b.waitForExistence(timeout: 40); sleep(5)
    let menu = mid(s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch), go = mid(b); print("POINTS menu \(menu) go \(go)")
    sleep(1); for _ in 0..<3 { at(go.x, go.y).tap(); sleep(2) }; sleep(12); mark("start"); sleep(3); shot("start"); sleep(32); mark("idleend")
    for i in 1...8 { mark("press\(i)"); at(menu.x, menu.y).tap(); sleep(2); shot("press\(i)"); mark("close\(i)"); at(200, 160).tap(); sleep(6) }
    shot("end")
  }
  func testFilm() throws { film("") }
  func testStill() throws { film("?still=1") }
  func testFull() throws { film("?full=1") }
  func testSteps() throws {
    continueAfterFailure = true
    s.launch(); sleep(3); s.open(URL(string: "http://localhost:8000/")!)
    let b = s.webViews.buttons.firstMatch; _ = b.waitForExistence(timeout: 40); sleep(5)
    let menu = mid(s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch), go = mid(b); print("POINTS menu \(menu) go \(go)")
    sleep(1); for _ in 0..<3 { at(go.x, go.y).tap(); sleep(2) }; sleep(12); mark("start"); sleep(10)
    for i in 1...5 { mark("open\(i)"); at(menu.x, menu.y).tap(); sleep(8); shot("open\(i)"); mark("close\(i)"); at(200, 160).tap(); sleep(6); shot("closed\(i)") }
    for i in 1...4 { mark("open_m\(i)"); at(menu.x, menu.y).tap(); sleep(4); mark("dots\(i)"); at(356, 827).tap(); sleep(4); shot("menu\(i)"); mark("x\(i)"); at(41, 98).tap(); sleep(6); shot("back\(i)") }
  }
}
