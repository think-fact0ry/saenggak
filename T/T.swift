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
          if let x = ans { for i in 1...4 { a.buttons[x].firstMatch.tap(); sleep(2); if !a.exists { print("RES \(name) PRESSED \(x) \(i)"); break }; print("RES \(name) STILL \(i)") } }   // 좌표로 누르면 XCTest가 창을 먼저 스스로 「허용」으로 닫는다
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

  let RK = "https://think-factory.kr/q/check/real.html", RG = "https://think-fact0ry.github.io/saenggak/uatest/real.html"
  func pg(_ k: String) { print("RES \(k) PAGE \(s.webViews.staticTexts.allElementsBoundByIndex.prefix(16).map { $0.label }.joined(separator: " / "))"); shot(k) }
  func rec(_ k: String) { let b = s.webViews.buttons["기록"].firstMatch; if b.waitForExistence(timeout: 5) { b.tap(); sleep(1); pg(k); let c = s.webViews.buttons["닫기"].firstMatch; if c.exists { c.tap() } } else { print("RES \(k) NOREC"); shot(k) } }
  func go1(_ k: String, _ a: String?) -> Bool { let b = s.webViews.buttons["다음"].firstMatch; guard b.waitForExistence(timeout: 12) else { print("RES \(k) NONEXT"); pg(k); return false }; sleep(1); shot(k + "_before"); b.tap(); return prompt(k, a) }
  // 끝까지. 안내 화면이 떠 있는 동안은 글을 읽지 않고 좌표로만 누르고 사진만 찍는다
  // 안내 그림만 0.6초마다. 층이 겹치는 순서는 PC에서 다르게 나오므로(12-30 연두 칸이 글자를 가림) 그림을 고치면 꼭 이 사진으로 본다
  func testAFilm() { start("https://think-factory.kr/contact/"); open(RK + "?d=1&pc=1&s=3&film=1"); film("a", 20, 250000) }
  func testFlow() { flow() }
  func testFlowTop() { tabs("상단"); flow() }
  func flow() { start("https://think-factory.kr/contact/"); let f = s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch.frame; print("RES ICON \(f)"); open(RK)
    _ = prompt("f1_kr", "허용 안 함"); sleep(3); shot("f2_one"); _ = go1("f3_gh", "허용 안 함"); film("f4", 5, 900000)
    at(f.midX, f.midY).tap(); sleep(1); film("f6", 4, 500000); at(343.6, 797.6).tap(); sleep(3); shot("f7_menu")
    for _ in 0..<3 { sb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.78)).press(forDuration: 0.05, thenDragTo: sb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.25))); sleep(1) }
    shot("f8_bottom"); at(46, 768).tap(); sleep(2); shot("f9_list")
    let d = s.buttons["허용"].firstMatch; if d.waitForExistence(timeout: 4) { at(d.frame.midX, d.frame.midY).press(forDuration: 0.9); print("RES SET") } else { print("RES NOSET") }; sleep(3); shot("f10_set")
    for l in ["닫기", "완료", "Close"] { let c = s.buttons[l].firstMatch; if c.exists && c.isHittable { print("RES CLOSE \(l) \(c.frame)"); c.tap(); break } }
    sleep(2); shot("f11_closed"); _ = prompt("f12_cam", "허용"); shot("f13_x"); at(195, 420).tap(); sleep(2); shot("f14_tap1"); rec("f17_rec") }
  // 안내 화면만. 화면이 바뀌는 동안 글을 읽으면 시험이 죽으므로 사진만 찍고, 글은 끝에 기록 한 번만 읽는다
  func film(_ k: String, _ c: Int, _ gap: UInt32) { for i in 0..<c { shot("\(k)_\(i)"); usleep(gap) } }
  // 누름은 좌표로만(버튼을 찾으면 시험 도구가 사파리를 붙잡아 가짜 늦음이 생긴다 — 자리는 앞 화면에서 미리 읽는다)
  func guide(_ k: String, _ base: String) { let f = s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch.frame; print("RES \(k) ICON \(f)"); open(base + "?d=1&x=\(k)"); film(k + "1", 3, 700000)
    for r in 0..<4 { at(f.midX, f.midY).tap(); usleep(1800000); film(k + "2open\(r)", 2, 500000); at(195, 330).tap(); usleep(1800000); film(k + "3close\(r)", 2, 300000) }
    let b = s.webViews.buttons["기록"].firstMatch; if b.waitForExistence(timeout: 5) { b.tap(); sleep(2); shot(k + "9rec"); let p = s.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS '초 ' OR label CONTAINS '칸 사이' OR label CONTAINS '안내 '")); print("RES \(k) REC \(p.allElementsBoundByIndex.map { $0.label }.joined(separator: " / "))") } else { print("RES \(k) NOREC") } }
  // 우리 그림이 사파리 막대와 작은 창 뒤까지 그려지나
  func testUnder() { start("https://think-factory.kr/contact/"); let f = s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch.frame
    for v in ["a", "b", "c", "d"] { open("https://think-fact0ry.github.io/saenggak/uatest/under.html?v=\(v)"); shot("u_\(v)"); at(f.midX, f.midY).tap(); sleep(2); shot("u_\(v)_pop"); at(195, 150).tap(); sleep(1) } }
  let R2 = "https://think-fact0ry.github.io/saenggak/uatest/real2.html"
  func testGuide() { start("https://think-factory.kr/contact/"); guide("g", R2) }
  func testTop() { let p = XCUIApplication(bundleIdentifier: "com.apple.Preferences"); p.launch(); sleep(3)
    func hit(_ l: String) -> Bool { for _ in 0..<7 { let e = p.descendants(matching: .any).matching(NSPredicate(format: "label == %@", l)).firstMatch; if e.exists && e.isHittable { e.tap(); sleep(2); return true }; p.swipeUp(); sleep(1) }; print("RES T NO \(l)"); shot("t_no_" + l); return false }
    if hit("앱"), hit("Safari") { print("RES T SET \(hit("상단"))"); shot("t_set") }
    p.terminate(); start("https://think-factory.kr/contact/"); guide("t", R2) }
  func testReset() { start("https://think-factory.kr/contact/")
    for i in 1...3 { open(RG); print("RES == r\(i) prompt=\(go1("r\(i)", "허용"))"); sleep(2) }
    loc("rm", "묻기"); for l in ["닫기", "완료", "Close"] { let c = s.buttons[l].firstMatch; if c.exists && c.isHittable { c.tap(); break } }; sleep(2)
    open(RG); print("RES == r4_ask prompt=\(go1("r4", "허용"))"); sleep(2)
    let more = s.buttons["TabOverviewButton"].firstMatch; if more.exists { more.tap() } else { let b = s.buttons["MoreMenuButton"].firstMatch; if b.exists { b.tap() } }; sleep(3); shot("p1"); print("RES TREE\n" + s.debugDescription.split(separator: "\n").filter { $0.contains("Button") }.prefix(60).joined(separator: "\n"))
    for l in ["모든 탭", "모든 탭 보기"] { let b = s.buttons[l].firstMatch; if b.exists { b.tap(); sleep(3); shot("p2"); break } }
    let pr = s.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '개인정보 보호' AND label != '개인정보 보호 리포트'")).firstMatch; if pr.waitForExistence(timeout: 4) { print("RES PRIV \(pr.label) \(pr.frame)"); pr.tap(); sleep(3); shot("p3") } else { print("RES NOPRIV") }
    for l in ["새로운 탭", "새 탭", "NewTabButton", "계속"] { let b = s.buttons[l].firstMatch; if b.exists && b.isHittable { print("RES HIT \(l)"); b.tap(); sleep(2) } }
    shot("p4"); open(RG); shot("p5"); print("RES == p_ask prompt=\(go1("p6", "허용"))"); sleep(2); rec("p7") }

  // ── 12-30 자가 점검: 옛 판(real)과 새 판(real2)을 같은 자리에서 번갈아 ──
  func recs(_ k: String) { let b = s.webViews.buttons["기록"].firstMatch; if b.waitForExistence(timeout: 5) { b.tap(); sleep(1); let p = s.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS '초 ' OR label CONTAINS '신호' OR label CONTAINS '오류'")); print("RES \(k) REC \(p.allElementsBoundByIndex.map { $0.label }.joined(separator: " | ").replacingOccurrences(of: "\n", with: " | "))") } else { print("RES \(k) NOREC") } }
  func tabs(_ l: String) { let p = XCUIApplication(bundleIdentifier: "com.apple.Preferences"); p.launch(); sleep(3)
    func hit(_ l: String) -> Bool { for _ in 0..<7 { let e = p.descendants(matching: .any).matching(NSPredicate(format: "label == %@", l)).firstMatch; if e.exists && e.isHittable { e.tap(); sleep(2); return true }; p.swipeUp(); sleep(1) }; print("RES NO \(l)"); return false }
    if hit("앱"), hit("Safari") { print("RES TABS \(l) \(hit(l))") }; p.terminate() }
  // 4번 장면(연두 칸)이 가끔 안 그려지나: 새로 열기 여섯 번씩. 여는 데 7초 = 4번 장면 즈음
  func testBRow() { start("https://think-factory.kr/contact/"); for r in 0..<6 { for (n, u) in [("old", RK), ("new", R2)] { open(u + "?d=1&pc=1&s=3&film=1&r=\(r)"); film("row_\(n)\(r)", 6, 150000) } } }
  // 안 눌렀는데 넘어가나: 열고 12초 그대로
  func idle(_ k: String, _ c: Int) { for r in 0..<c { for (n, u) in [("old", RK), ("new", R2)] { open(u + "?d=1&i=\(r)"); sleep(6); shot("\(k)_\(n)\(r)"); recs("\(k)_\(n)\(r)") } } }
  func testCIdle() { start("https://think-factory.kr/contact/"); idle("idle", 5) }
  // 새로 연 첫 순간(화면 녹화와 같이 돌린다)
  func testDFirst() { for (k, l) in [("top", "상단"), ("bot", "하단")] { tabs(l); start("https://think-factory.kr/contact/"); for r in 0..<2 { for (n, u) in [("old", RG), ("new", R2)] { open("https://think-factory.kr/contact/"); s.open(URL(string: u + "?d=1&f=\(k)\(n)\(r)")!); shot("first_\(k)_\(n)\(r)"); sleep(5); shot("then_\(k)_\(n)\(r)"); recs("first_\(k)_\(n)\(r)") } } } }
  // 상단: 여닫기 네 번 + 작은 창이 뜬 채 한 바퀴 다(허용 목록, 되풀이 이음매) + 안 누르고 두기
  func testETop() { tabs("상단"); start("https://think-factory.kr/contact/"); guide("t", R2); let f = s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch.frame; open(R2 + "?d=1&w=1"); film("one", 22, 250000); at(f.midX, f.midY).tap(); usleep(1500000); film("loop", 24, 200000); at(195, 330).tap(); sleep(1); idle("tidle", 3) }
  // 상단에서 작은 창을 띄운 채 4번부터 「허용」 뒤까지: 「위치」 줄의 글자가 빠지는 때가 있나
  func testFPop() { tabs("상단"); start("https://think-factory.kr/contact/"); let f = s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch.frame
    for r in 0..<6 { for (n, u) in [("old", RK), ("new", R2)] { open(u + "?d=1&p=\(r)"); at(f.midX, f.midY).tap(); sleep(6); film("pop_\(n)\(r)", 11, 150000); at(195, 330).tap(); sleep(1) } } }
  // 새 판만: 작은 창을 띄운 채 「허용」을 고르기 앞뒤. 축소(기본)와 상단
  func after(_ k: String) { start("https://think-factory.kr/contact/"); let f = s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch.frame
    for r in 0..<8 { open(R2 + "?d=1&q=\(r)"); at(f.midX, f.midY).tap(); sleep(7); film("\(k)\(r)", 11, 150000); at(195, 330).tap(); sleep(1) } }
  func testFAfter() { after("ac") }
  func testFAfterTop() { tabs("상단"); after("at") }
  // 안내가 저절로 2안내로 넘어가는 것이 시험 도구의 찾기 때문인가: 답을 누른 뒤 아무것도 안 찾는 실제 흐름 + 가만히 두기(q0)와 일부러 찾기(q1) 번갈아
  func press(_ k: String) { let a = s.alerts.firstMatch; if a.waitForExistence(timeout: 12) { sleep(1); a.buttons["허용 안 함"].firstMatch.tap() } else { print("RES \(k) NOALERT") } }
  func quiet(_ k: String) { start("https://think-factory.kr/contact/")
    for r in 0..<2 { open(RK + "?z=\(r)"); press("\(k)\(r)_kr"); sleep(4); let b = s.webViews.buttons["다음"].firstMatch; if b.waitForExistence(timeout: 12) { b.tap(); press("\(k)\(r)_gh") } else { print("RES \(k)\(r) NONEXT") }; sleep(5); film("\(k)\(r)_real", 3, 700000); recs("\(k)\(r)_real") }
    for r in 0..<5 { for q in 0..<2 { open("https://think-factory.kr/contact/"); s.open(URL(string: RK + "?d=1&y=\(r)\(q)")!); usleep(2500000); if q == 1 { for _ in 0..<4 { _ = s.alerts.firstMatch.exists; usleep(300000) } } else { sleep(3) }; sleep(4); shot("\(k)\(r)_q\(q)"); recs("\(k)\(r)_q\(q)") } } }
  // 12-30 고른 글: 둘째 안내를 작은 창이 뜬 채 한 바퀴(3번 글 「맨 아래까지」 포함) 두 번
  func words(_ k: String) { start("https://think-factory.kr/contact/"); let f = s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch.frame
    for r in 0..<2 { open(RK + "?d=1&w=\(r)"); at(f.midX, f.midY).tap(); usleep(1500000); film("\(k)\(r)", 26, 200000); at(195, 330).tap(); sleep(1); shot("\(k)\(r)_closed") } }
  // 열자마자 누름: 작은 창 높이가 늘 같은가(번역 줄이 생기나)
  func quick(_ k: String) { start("https://think-factory.kr/contact/"); let f = s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch.frame
    for (r, w) in [800000, 1500000, 2500000, 4000000, 8000000].enumerated() { open("https://think-factory.kr/contact/"); s.open(URL(string: RK + "?d=1&h=\(r)")!); usleep(UInt32(w)); at(f.midX, f.midY).tap(); usleep(1500000); shot("\(k)\(r)_a"); sleep(2); shot("\(k)\(r)_b"); at(195, 330).tap(); sleep(1) } }
  func testIQuick() { quick("ic") }
  func testIQuickTop() { tabs("상단"); quick("it") }
  func testHWords() { words("wc") }
  func testHWordsTop() { tabs("상단"); words("wt") }
  func testGQuiet() { quiet("qc") }
  func testGQuietTop() { tabs("상단"); quiet("qt") }
  // 12-31 겉 페이지가 그리는 안내(q/index.html + guide.js) + 흉내 앱 칸. 끝까지: 거부 → 안내 → 여닫기 → 허용 → 저절로 새로 열려 읽힘
  func app(_ k: String) { start("https://think-factory.kr/contact/"); let f = s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch.frame; print("RES ICON \(f)"); open("https://think-factory.kr/q/check/app.html?scan=1")
    _ = prompt("\(k)_ask", "허용 안 함"); sleep(7); film("\(k)a_one", 2, 900000)
    for r in 0..<4 { at(f.midX, f.midY).tap(); usleep(1800000); film("\(k)b_open\(r)", 2, 700000); at(195, 330).tap(); usleep(1800000); film("\(k)c_close\(r)", 2, 300000) }
    at(f.midX, f.midY).tap(); sleep(2); shot("\(k)d_pop"); at(343.6, 797.6).tap(); sleep(3); shot("\(k)e_menu")
    for _ in 0..<3 { sb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.78)).press(forDuration: 0.05, thenDragTo: sb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.25))); sleep(1) }
    shot("\(k)f_bottom"); at(46, 768).tap(); sleep(2); shot("\(k)g_list")
    let d = s.buttons["허용"].firstMatch; if d.waitForExistence(timeout: 4) { at(d.frame.midX, d.frame.midY).press(forDuration: 0.9); sleep(2); for n in 0..<3 where d.exists { print("RES AGAIN \(n) \(d.frame)"); d.tap(); sleep(2) }; print("RES SET left=\(d.exists)") } else { print("RES NOSET") }; sleep(3); shot("\(k)h_set")
    for l in ["닫기", "완료", "Close"] { let c = s.buttons[l].firstMatch; if c.exists && c.isHittable { c.tap(); break } }
    usleep(1200000); shot("\(k)i_closed"); sleep(4); shot("\(k)j_after"); at(195, 420).tap(); sleep(6); shot("\(k)k_tap"); pg("\(k)_end") }
  func testKApp() { app("kb") }
  func testKAppTop() { tabs("상단"); app("kt") }
  // 까만 화면: 다른 앱에서 같은 주소를 다시 열기
  func testLSame() { start("https://think-factory.kr/contact/"); let u = RK + "?d=1&same=1"; for r in 0..<6 { s.open(URL(string: u)!); sleep(5); shot("same\(r)"); XCUIDevice.shared.press(.home); sleep(2) } }
  // 작은 창에 줄이 더 생기나(한국어로 번역, 읽기 도구 보기): 우리말 글을 까는 법 네 가지 x 여는 때 셋
  func testMKo() { start("https://think-factory.kr/contact/"); let f = s.descendants(matching: .any)["PageFormatMenuButton"].firstMatch.frame
    for v in 0..<4 { open("https://think-factory.kr/q/check/app.html?scan=1&ko=\(v)"); _ = prompt("ko\(v)", "허용 안 함"); sleep(3)
      for r in 0..<3 { at(f.midX, f.midY).tap(); sleep(3); shot("ko\(v)_\(r)"); at(195, 330).tap(); sleep(4) } } }
}
