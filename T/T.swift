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
          if let x = ans { a.buttons[x].firstMatch.tap(); print("RES \(name) PRESSED \(x)") }   // 좌표로 누르면 XCTest가 창을 먼저 스스로 「허용」으로 닫는다
          sleep(2); return true
        }
      }
      sleep(1)
    }
    print("RES \(name) NOPROMPT"); shot(name + "_noprompt"); return false
  }
  func texts(_ k: String) { let a = s.webViews.staticTexts.allElementsBoundByIndex.prefix(14).map { $0.label }; print("RES \(k) PAGE \(a.joined(separator: " / "))") }
  func start(_ u: String) { continueAfterFailure = true; s.launch(); sleep(4); open(u); at(195, 600).tap(); sleep(1); tips(); open(u) }
  // 한 번 열어 한 번 묻는다. 결과 = 화면 아래 적힌 줄(전 상태 > 결과 ms > 뒤 상태)
  func ask(_ k: String, _ u: String, _ a: String) {
    open(u); if !web("위치 물어보기", 15) { print("RES \(k) NOWEB"); return }
    let p = prompt(k, a); sleep(2); let l = s.webViews.staticTexts.allElementsBoundByIndex.map { $0.label }.filter { $0.contains(" > ") || $0.contains("막혔") || $0.contains("막히지") }
    print("RES == \(k) prompt=\(p) \(l.joined(separator: " / "))"); shot(k)
  }
  func testCount() { start(KR)
    ask("c1_kr_gh", KR + "?f=gh", "허용 안 함"); ask("c2_kr_gh", KR + "?f=gh", "허용 안 함"); ask("c3_kr_gh", KR + "?f=gh", "허용 안 함")
    ask("c4_gh_gh", GH + "?f=gh", "허용 안 함"); ask("c5_kr_kr", KR + "?f=kr", "허용 안 함"); ask("c6_gh_kr", GH + "?f=kr", "허용") }
  func loc(_ k: String, _ v: String) {   // 이 주소의 메뉴 맨 아래 「위치」를 v로
    s.buttons["PageFormatMenuButton"].firstMatch.exists ? s.buttons["PageFormatMenuButton"].firstMatch.tap() : s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch.tap()
    sleep(3); shot(k + "_1"); s.buttons["MoreMenuItem"].firstMatch.tap(); sleep(3); shot(k + "_2")
    for _ in 0..<3 { sb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.78)).press(forDuration: 0.05, thenDragTo: sb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.25))); sleep(1) }
    sleep(1); shot(k + "_3"); print("RES TREE\n" + s.debugDescription.split(separator: "\n").filter { $0.contains("위치") || $0.contains("거부") || $0.contains("묻기") }.prefix(12).joined(separator: "\n"))
    let p = NSPredicate(format: "label BEGINSWITH '위치' AND NOT label CONTAINS '물어' AND NOT label CONTAINS '안내'")
    let q = s.descendants(matching: .any).matching(p); let n = q.count; print("RES LOCN \(n)"); if n > 0 { q.element(boundBy: n - 1).tap(); sleep(2); shot(k + "_4") }
    let d = s.buttons[v].firstMatch; if d.waitForExistence(timeout: 4) { d.tap(); print("RES SET \(v)") } else { print("RES NOSET") }; sleep(2); shot(k + "_5")
  }
  func testMenu() { start(KR); loc("m", "거부")
    ask("m1_kr_gh", KR + "?f=gh", "허용"); ask("m2_kr_kr", KR + "?f=kr", "허용"); ask("m3_gh_gh", GH + "?f=gh", "허용"); ask("m4_gh_kr", GH + "?f=kr", "허용") }
}
