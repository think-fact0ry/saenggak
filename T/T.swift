import XCTest
final class T: XCTestCase {
  let s = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  func mark(_ x: String) { print("MARK \(Int(Date().timeIntervalSince1970*1000)) \(x)") }
  func shot(_ n: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = n; a.lifetime = .keepAlways; add(a) }
  func at(_ x: CGFloat, _ y: CGFloat) -> XCUICoordinate { sb.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)) }
  func mid(_ e: XCUIElement) -> CGPoint { let f = e.frame; return CGPoint(x: f.midX, y: f.midY) }
  // 폰에서 재는 화면을 사람이 하는 차례 그대로 밟는다
  func testWalk() throws {
    continueAfterFailure = true
    s.launch(); sleep(3); s.open(URL(string: "http://localhost:8000/")!); sleep(6)
    let menu = mid(s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch), go = mid(s.webViews.buttons.firstMatch)
    print("POINTS menu \(menu) go \(go)")
    at(go.x, go.y).tap(); mark("start"); sleep(9)
    for i in 1...5 {
      sleep(1); mark("press\(i)"); at(menu.x, menu.y).tap(); sleep(2); shot("press\(i)"); at(200, 200).tap(); sleep(1); at(go.x, go.y).tap(); mark("next\(i)")
    }
    shot("rub"); for _ in 0..<4 { at(200, 560).press(forDuration: 0.05, thenDragTo: at(200, 460)) }
    sleep(4); at(120, 2).press(forDuration: 0.1, thenDragTo: at(120, 700)); sleep(2); shot("notif"); at(200, 868).press(forDuration: 0.05, thenDragTo: at(200, 200)); sleep(2); shot("back")
    at(go.x, go.y).tap(); sleep(1); shot("result")
    print("RESULT\n\(s.webViews.staticTexts.allElementsBoundByIndex.map { $0.label }.joined(separator: "\n"))")
  }
}
