/* 선생님 화면 보기 — 바깥 틀. 열쇠(# 뒤)는 주소에서 바로 지우고 이 탭에만 둔다(새로고침은 되고, 탭을 닫으면 사라진다). 수명 1시간은 서버가 잰다. */
(function () {
  'use strict';
  var GAS_EXEC = 'https://script.google.com/macros/s/AKfycbzIFRx1AxDRByNQB_KLG09nhdMd8LQwBLkglJlsrBgWB-Y0qfMB4FpcXfr7vQz0Ez7tIA/exec';   // = ../pay.js GAS_EXEC
  var STORE = 'tf_pay_peek';
  var sel = document.getElementById('who'), bar = document.getElementById('bar'), box = document.getElementById('main'), msgEl = document.getElementById('msg');
  var K = '', frame = null;

  function readKey() {
    var m = /^#k=([\w\-.]+)$/.exec(location.hash);
    try { if (m) sessionStorage.setItem(STORE, m[1]); } catch (e) { }
    if (location.hash) history.replaceState(null, '', location.pathname);
    if (m) return m[1];
    try { return sessionStorage.getItem(STORE) || ''; } catch (e) { return ''; }
  }
  function drop() { if (frame) { frame.remove(); frame = null; } window.PAY_PEEK = null; }
  function say(t) { msgEl.textContent = t; }
  function ended() {   // 열쇠가 없거나 1시간이 지남
    drop(); bar.hidden = true;
    try { sessionStorage.removeItem(STORE); } catch (e) { }
    say('급여 시트에서 다시 열어 주세요\n급여 매크로 > 6-3. 선생님 화면 보기');
  }
  function post(body) {   // 읽기만 = 구글이 가끔 HTML을 돌려주면 한 번 더
    body.k = K;
    var once = function () { return fetch(GAS_EXEC, { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.text(); }).then(JSON.parse); };
    return once().catch(once);
  }
  var NEVER = new Promise(function () { });
  function show(name) {
    drop(); say('');
    var mine = window.PAY_PEEK = {
      name: name,
      call: function (b) {   // 선생님 화면이 부르는 것 중 읽기 둘만 보기용으로 바꿔 보낸다. 그 밖(문자·확인)은 안 나간다
        var body = b.action === 'my' ? { action: 'peek', name: name } : b.action === 'file' ? { action: 'peekfile', name: name, id: b.id } : null;
        if (!body) return Promise.resolve({ ok: false, code: 'bad' });
        return post(body).then(function (r) {
          if (r && r.code === 'auth') { if (window.PAY_PEEK === mine) ended(); return NEVER; }
          return r;
        });
      }
    };
    frame = document.createElement('iframe');
    frame.title = name + ' 선생님 화면'; frame.src = '../?view=1';   // 뒤에 붙인 글은 옛 화면이 캐시에서 나오는 것을 피하려고
    frame.onload = function () {   // 옛 pay.js가 캐시에서 나와 보기를 모르면 = 이 PC에 로그인된 다른 분 화면일 수 있다 → 걷는다
      if (this !== frame) return;
      var ok = false; try { ok = !!this.contentWindow.PAY_PEEKED; } catch (e) { }
      if (!ok) { drop(); fail(); }
    };
    box.appendChild(frame);
  }
  function list() {
    if (!K) { ended(); return; }
    say('선생님 명단을 불러오고 있어요');
    var key = K;
    post({ action: 'peeklist' }).then(function (r) {
      if (key !== K) return;   // 기다리는 사이 새 열쇠가 들어왔다 = 옛 응답은 버린다
      if (!r || !r.ok) { if (r && r.code === 'auth') ended(); else fail(); return; }
      if (!r.people.length) { say('아직 올라온 명세서가 없어요'); return; }
      var top = r.people.reduce(function (a, p) { return p.ym > a ? p.ym : a; }, '');
      sel.textContent = '';
      var groups = {};
      r.people.forEach(function (p) {   // 가장 최근 달이 있는 분 먼저, 없는 분(그만둔 분 등)은 아래 묶음
        var key = p.ym === top ? 'a' : 'b';
        if (!groups[key]) { groups[key] = document.createElement('optgroup'); groups[key].label = key === 'a' ? month(top) + '분 명세서가 있는 분' : '지난 달 명세서만 있는 분'; }
        groups[key].appendChild(new Option(p.name, p.name));
      });
      ['a', 'b'].forEach(function (k) { if (groups[k]) sel.appendChild(groups[k]); });
      bar.hidden = false; show(sel.value);
    }).catch(function () { if (key === K) fail(); });
  }
  function month(ym) { return +String(ym).split('.')[1] + '월'; }
  function fail() { say('연결이 안 됐어요\n새로고침해 주세요'); }
  sel.addEventListener('change', function () { show(sel.value); });
  window.addEventListener('hashchange', function () { K = readKey(); bar.hidden = true; drop(); list(); });   // 열린 탭에 새 주소가 들어왔을 때
  K = readKey(); list();
})();
