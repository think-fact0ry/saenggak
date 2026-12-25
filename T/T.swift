import XCTest
final class T: XCTestCase {
  let s = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  func mark(_ x: String) { print("MARK \(Int(Date().timeIntervalSince1970*1000)) \(x)") }
  func shot(_ n: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = n; a.lifetime = .keepAlways; add(a) }
  func menu() -> XCUIElement? {
    for k in ["PageFormatMenuButton","PageMenuButton","TabOverflowMenuButton"] { let e = s.descendants(matching: .any)[k].firstMatch; if e.exists { return e } }
    let p = NSPredicate(format: "identifier CONTAINS[c] 'format' OR identifier CONTAINS[c] 'pagemenu' OR label CONTAINS[c] 'page menu' OR label CONTAINS[c] 'page settings' OR label CONTAINS[c] 'view options'")
    let e = s.descendants(matching: .any).matching(p).firstMatch
    return e.exists ? e : nil
  }
  func testProbe() throws {
    continueAfterFailure = true
    s.launch(); sleep(4); shot("00_launch")
    var first = true
    for m in ["none","in-none","in-ro","in-ro-none","in-plain","ce-none","ce-plain","btn","tabx","sel","t-none","t-ce"] {
      s.open(URL(string: "http://localhost:8000/?m=\(m)")!); sleep(first ? 6 : 3)
      if first { print("TREE-BEGIN\n\(s.debugDescription)\nTREE-END"); shot("01_first") }
      let c = s.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
      mark("\(m) tap"); c.tap(); sleep(3); shot("\(m)_1held")
      guard let b = menu() else { mark("\(m) NOMENU"); if first { first = false }; continue }
      if first { print("MENU \(b.debugDescription)") }
      let bc = b.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
      mark("\(m) press"); bc.tap(); mark("\(m) pressed"); sleep(3); shot("\(m)_2popup")
      if first { print("TREE2-BEGIN\n\(s.debugDescription)\nTREE2-END") }
      mark("\(m) close"); s.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.25)).tap(); sleep(3); shot("\(m)_3closed")
      mark("\(m) idle"); sleep(5); mark("\(m) end")
      first = false
    }
  }
}
