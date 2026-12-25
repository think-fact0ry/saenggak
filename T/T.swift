import XCTest
final class T: XCTestCase {
  let s = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  func mark(_ x: String) { print("MARK \(Int(Date().timeIntervalSince1970*1000)) \(x)") }
  func shot(_ n: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = n; a.lifetime = .keepAlways; add(a) }
  // 사파리 구조를 안 건드리게 홈 화면 앱(springboard) 좌표로 누른다. 모든 누름이 같은 길이다
  func tap(_ p: CGPoint) { sb.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: p.x, dy: p.y)).tap() }
  func mid(_ e: XCUIElement) -> CGPoint { let f = e.frame; return CGPoint(x: f.midX, y: f.midY) }
  struct R: RandomNumberGenerator { var x: UInt64 = 88172645463325252; mutating func next() -> UInt64 { x ^= x << 13; x ^= x >> 7; x ^= x << 17; return x } }
  func round(_ tag: String, _ url: String, _ n: Int) {
    s.open(URL(string: url)!); sleep(8)
    let b = s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch
    guard b.exists else { print("NOMENU \(tag)\n\(s.debugDescription)"); shot("\(tag)_nomenu"); return }
    let menu = mid(b), more = mid(s.buttons["More"].firstMatch), bk = s.buttons["Back"].firstMatch
    let inert = bk.exists && !bk.isEnabled ? mid(bk) : CGPoint(x: 200, y: 866)
    let page = CGPoint(x: 200, y: 560), away = CGPoint(x: 200, y: 260)
    print("POINTS \(tag) menu \(menu) more \(more) inert \(inert)")
    var g = R(), k = 0
    for r in 0...n {
      for a in ["menu", "inert", "page", "idle", "more"].shuffled(using: &g) {
        let id = "\(tag)-\(r)-\(a)"
        usleep(900_000)
        mark("\(id) go")
        switch a { case "menu": tap(menu); case "more": tap(more); case "inert": tap(inert); case "page": tap(page); default: usleep(600_000) }
        mark("\(id) did"); usleep(2_000_000)
        if r < 2 { shot(id) }
        mark("\(id) close"); tap(away); mark("\(id) closed"); usleep(900_000)
        k += 1
      }
    }
  }
  func testProbe() throws {
    continueAfterFailure = true
    s.launch(); sleep(5)
    round("a", "http://localhost:8000/?x=1", 10)
    round("h", "http://localhost:8000/?hold=1&video=1", 3)
    s.open(URL(string: "http://localhost:8000/?video=0")!); sleep(6)
  }
}
