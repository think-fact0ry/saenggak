import XCTest
// 장면마다: 열기 → 사진 → 칸 누르기 → 키보드 뜬 사진(1.5초, 4초 뒤) → 자리 기록. 크기는 화면이 스스로 서버에 적는다(kbd.js)
final class T: XCTestCase {
  let s = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  func shot(_ x: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = x; a.lifetime = .keepAlways; add(a) }
  func mark(_ x: String) { usleep(500000); let g = DispatchSemaphore(value: 0); URLSession.shared.dataTask(with: URL(string: "http://localhost:8000/mark?x=" + x)!) { _, _, _ in g.signal() }.resume(); _ = g.wait(timeout: .now() + 5) }
  func at(_ x: CGFloat, _ y: CGFloat) -> XCUICoordinate { sb.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)) }
  func tips() { for l in ["닫기", "Close", "계속", "Continue"] { let c = s.buttons[l].firstMatch; if c.exists && c.isHittable { c.tap(); sleep(1) } } }
  func pos(_ g: String) -> [String: Any] { guard let d = try? Data(contentsOf: URL(string: "http://localhost:8000/pos?g=" + g)!), let j = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return [:] }; return j }
  let P: [(String, String)] = [("ct_name", "contact.html?"), ("ct_notes", "contact.html?"), ("ct_otp", "contact.html?"), ("ct_lk", "contact.html?"), ("ct_agree", "contact.html?"), ("ct_lkotp", "contact.html?"), ("rg_otp", "register.html?"),
    ("rc_name", "receipt.html?"), ("rc_phone", "receipt.html?"), ("rc_full", "receipt.html?"), ("rc_full_old", "receipt_old.html?"), ("rc_name_old", "receipt_old.html?"), ("re_lk", "recommend.html?"), ("re_p1", "recommend.html?"), ("re_p2", "recommend.html?"), ("re_p3", "recommend.html?"), ("ml_mail", "mail.html?demo=1&"),
    ("mo_gate", "monitoring.html?"), ("mo_full", "monitoring.html?"), ("mo_text", "monitoring.html?"), ("fe_gate", "feedback.html?"), ("fe_text", "feedback.html?"), ("sf_end", "safety.html?demo=1&"), ("sf_card", "safety.html?demo=1&"), ("rs_dob", "result.html?demo=1&"), ("ask", "ask.html?"), ("ask2", "ask.html?"), ("c", "c.html?k=testroomkey1&")]
  func testKbd() {
    continueAfterFailure = true; for _ in 0..<3 { s.launch(); if s.state == .runningForeground { break }; sleep(10) }; sleep(4); s.open(URL(string: "http://localhost:8000/blank.html")!); sleep(5); tips(); at(190, 330).tap(); sleep(2)
    let cy = CGFloat((pos("blank")["y"] as? NSNumber)?.doubleValue ?? 0), top = 330 - cy; print("RES TOP \(top) cy=\(cy)"); shot("blank")   // 화면 좌표 - 웹 좌표
    let only = (try? String(contentsOf: URL(string: "http://localhost:8000/only.txt")!, encoding: .utf8))?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    let drag = only.contains("drag")
    for (g, u) in P where only.isEmpty || only.split(separator: ",").contains(Substring(g)) {
      s.open(URL(string: "http://localhost:8000/" + u + "go=" + g)!)
      var p: [String: Any] = [:]; for _ in 0..<35 { sleep(1); p = pos(g); if let q = p["st"] as? String, q != "go" { break } }
      if (p["st"] as? String) == nil { print("RES \(g) NOTARGET"); shot(g + "_0none"); continue }
      sleep(2); tips(); shot(g + "_1open"); mark(g + "_open")
      p = pos(g); let r = (p["t"] as? [NSNumber] ?? []).map { CGFloat($0.doubleValue) }; if r.count < 4 { print("RES \(g) NORECT"); continue }
      let vt = CGFloat((p["vt"] as? NSNumber)?.doubleValue ?? 0); at((r[0] + r[2]) / 2, (r[1] + r[3]) / 2 - vt + top).tap(); usleep(1500000); shot(g + "_2kb"); mark(g + "_kb"); sleep(3)
      print("RES \(g) kb=\(s.keyboards.firstMatch.exists) frame=\(s.keyboards.firstMatch.exists ? s.keyboards.firstMatch.frame : .zero)"); shot(g + "_3kb"); mark(g + "_kb2")
      if drag {   // 키보드가 뜬 채 화면을 움직이고, 닫고, 다시 움직인다(유성 12-31: 버튼이 화면에 붙어 따라다님, 닫은 뒤에도 남음)
        let up = { (n: String, a: CGFloat, b: CGFloat) in self.at(190, a).press(forDuration: 0.05, thenDragTo: self.at(190, b)); usleep(900000); self.shot(g + n); self.mark(g + n) }
        up("_4up", 330, 210); up("_5down", 200, 360)
        var shut = false; for l in ["완료", "Done", "확인"] { let c = s.buttons[l].firstMatch; if c.exists && c.isHittable { c.tap(); shut = true; break } }; sleep(2); print("RES \(g) closed=\(shut) kb=\(s.keyboards.firstMatch.exists)"); shot(g + "_6shut"); mark(g + "_shut")
        up("_7up", 500, 350); up("_8down", 330, 520)
      }
    }
  }
}
