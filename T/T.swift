import XCTest
final class T: XCTestCase {
  let s = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  let KR = "https://think-factory.kr/q/check/ten.html", GH = "https://think-fact0ry.github.io/saenggak/uatest/ten.html"
  var n = 0
  func shot(_ x: String) { n += 1; let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = String(format: "%02d_", n) + x; a.lifetime = .keepAlways; add(a) }
  func at(_ x: CGFloat, _ y: CGFloat) -> XCUICoordinate { sb.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)) }
  func tap(_ e: XCUIElement) { let f = e.frame; at(f.midX, f.midY).tap() }
  func open(_ u: String) { s.open(URL(string: u)!); sleep(7) }
  // 새 사파리가 띄우는 안내 말풍선을 닫는다
  func tips() { for l in ["닫기", "Close"] { let c = s.buttons[l].firstMatch; if c.exists && c.isHittable { print("RES TIP \(c.frame)"); tap(c); sleep(1) } } }
  @discardableResult func web(_ t: String, _ w: Double = 25) -> Bool {
    let b = s.webViews.buttons[t].firstMatch
    if b.waitForExistence(timeout: w) {
      for _ in 0..<5 { tips(); if !b.exists { return true }; tap(b); let e = Date().addingTimeInterval(3); while Date() < e { if !b.exists || s.alerts.firstMatch.exists { return true }; usleep(200000) } }
      print("RES STUCK \(t)"); shot("stuck"); return false
    }
    print("RES NOBUTTON \(t)"); shot("nobutton"); return false
  }
  // 허용 창: 뜨면 치수와 글을 적고 답을 누른다
  func prompt(_ name: String, _ ans: String?) -> Bool {
    for _ in 0..<8 {
      for (w, app) in [("safari", s), ("springboard", sb)] {
        let a = app.alerts.firstMatch
        if a.exists {
          sleep(1); print("RES \(name) PROMPT in=\(w) screen=\(sb.frame) alert=\(a.frame)")
          for t in a.staticTexts.allElementsBoundByIndex { print("RES \(name) TEXT \(t.frame) \(t.label)") }
          for b in a.buttons.allElementsBoundByIndex { print("RES \(name) BTN \(b.frame) \(b.label)") }
          shot(name + "_prompt")
          if let x = ans { let b = a.buttons[x].firstMatch; if b.exists { tap(b) } else { print("RES \(name) NOANS"); tap(a.buttons.element(boundBy: x == "허용" ? a.buttons.count - 1 : 0)) } }
          sleep(2); return true
        }
      }
      sleep(1)
    }
    print("RES \(name) NOPROMPT"); shot(name + "_noprompt"); return false
  }
  func texts(_ k: String) { let a = s.webViews.staticTexts.allElementsBoundByIndex.prefix(14).map { $0.label }; print("RES \(k) PAGE \(a.joined(separator: " / "))") }
  func start(_ u: String) { continueAfterFailure = true; s.launch(); sleep(4); open(u); at(195, 600).tap(); sleep(1); tips(); open(u) }
  // 첫째 화면에서 묻고(a), 다른 주소로 가서 다시 묻는다(b)
  func round(_ k: String, _ a: String, _ b: String) {
    web("위치 물어보기"); _ = prompt(k + "1", a); sleep(1); texts(k + "1"); shot(k + "1_after")
    web("다음"); sleep(7); texts(k + "2 before"); shot(k + "2_before")
    if s.webViews.buttons["다시 물어보기"].exists { web("다시 물어보기"); _ = prompt(k + "2", b); sleep(1); texts(k + "2"); shot(k + "2_after") }
  }
  func end() { for t in ["떴어요", "안 떴어요"] where s.webViews.buttons[t].exists { web(t, 1); break }; sleep(6); texts("end"); shot("end") }
  func testSwap() { start(KR); round("swap", "허용 안 함", "허용"); end() }
  func testFrameGh() { start(KR + "?f=gh"); round("fgh", "허용 안 함", "허용"); end() }
  func testFrameKr() { start(KR + "?f=kr"); round("fkr", "허용 안 함", "허용"); end() }
  func testAgain() { start(KR); for i in 1...3 { print("RES ROUND \(i)"); web("위치 물어보기"); _ = prompt("again\(i)", "허용 안 함"); sleep(1); texts("again\(i)"); open(KR) } }
  // 메뉴에서 이 주소를 거부로 바꾼 뒤
  func menu(_ k: String) {
    let m = s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch; print("RES \(k) MENU \(m.exists ? m.frame : .zero)")
    if m.exists { tap(m) }; sleep(4); shot(k + "_menu1"); for b in s.buttons.allElementsBoundByIndex.suffix(14) { print("RES MBTN \(b.frame) \(b.identifier) \(b.label)") }; at(sb.frame.width - 46, sb.frame.height - 47).tap(); sleep(3); shot(k + "_menu2")
    for _ in 0..<3 { at(sb.frame.width / 2, 640).press(forDuration: 0.05, thenDragTo: at(sb.frame.width / 2, 220)); sleep(1) }; sleep(2); shot(k + "_menu3")
  }
  func testDenyGh() { deny("gh") }
  func testDenyKr() { deny("kr") }
  func deny(_ f: String) { start(KR); menu("deny"); let p = NSPredicate(format: "label BEGINSWITH '위치'")
    for e in s.descendants(matching: .any).matching(p).allElementsBoundByIndex { print("RES LOC \(e.elementType.rawValue) \(e.frame) \(e.label) \(String(describing: e.value))") }
    if let e = s.descendants(matching: .any).matching(p).allElementsBoundByIndex.last(where: { $0.isHittable }) { at(sb.frame.width - 60, e.frame.midY).tap(); sleep(2); shot("deny_list")
      let d = s.buttons["거부"].firstMatch; if d.waitForExistence(timeout: 4) { tap(d) } else { print("RES NODENY") }; sleep(2); shot("deny_set") }
    s.swipeDown(); open(KR + "?f=" + f); round("deny_" + f, "허용 안 함", "허용"); end() }
}
