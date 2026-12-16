// 29 상담사례 선생님 화면 — 시안 6판의 확정 흐름(첫 화면 = 나이 칸 + 띠 뱃지 + 회기 칸)을 서버에 붙인 것.
// 글(회기 이름, 의뢰 사유, 아이, 상담 글)은 전부 서버가 열쇠를 확인한 뒤에 준다. 이 파일엔 글이 없다.
// 서버 = 29 웹앱 doPost(text/plain JSON). 답이 가끔 구글 HTML로 오거나 수십 초 늦다:
//   읽기(hello, kids, read, state) = 재시도 + 4초 뒤 같은 요청 하나 더(먼저 온 것)
//   start = 화면이 만든 작업 번호 j를 cs-job에 두고 같은 j, 같은 본문으로만 다시 보냄
//   go = 같은 작업에 둘까지 같이(쓰기와 고침이 나란히). 답이 깨지면 바로 다시 go 하지 않고 state 먼저
//   작업이 멈춤, 끝, 넘김이 되면 그 j로는 더 안 돈다 → 「다시 시도」, 「이어서 만들기」 = 새 j로 start(이어/다시)
(function(){
var GAS='https://script.google.com/macros/s/AKfycbwN0nDpTcaN3zT8LFrFN0klaBRVrOroXFXdrtIGJKZV5lYNken-Juh4LisL4sHkcDLqpg/exec';
var KEY_STORE='cs-key',JOB_STORE='cs-job';   // ⛔ 저장소 통째 지우기 금지 — 같은 출처(github.io)의 다른 앱 열쇠가 날아간다
var $=function(i){return document.getElementById(i)};
var esc=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')};
var pl=function(p,c){return '<svg'+(c?' class="'+c+'"':'')+' viewBox="0 0 24 24"><polyline points="'+p+'"/></svg>'};
var BACK='<svg viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',R=pl('9 6 15 12 9 18','chv'),DN=pl('6 9 12 15 18 9','chv'),CK=pl('4 12 9 17 20 6','ckk'),LT=pl('15 6 9 12 15 18'),RT=pl('9 6 15 12 9 18'),DOTS='<span class="ld-dots"><i></i><i></i><i></i></span>';
function lsGet(k){try{return localStorage.getItem(k)||''}catch(e){return ''}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function jobGet(){try{var o=JSON.parse(lsGet(JOB_STORE)||'null');return o&&o.j?o:null}catch(e){return null}}
function jobSet(o){lsSet(JOB_STORE,JSON.stringify(o))}
function jobDrop(j){var o=jobGet();if(o&&o.j===j)try{localStorage.removeItem(JOB_STORE)}catch(e){}}   // 내 작업일 때만(다른 창이 새로 둔 것은 안 지움)

// ── 서버에서 받는 것 ──
var N=[],WHY=[],BANDS=['유치원','저학년','고학년'],KEY='';
var kids=[],kidsAt=0;   // 아이 = {id, age, band, sex(여자|남자), why, has:{n:1}, t:[48], loaded}
var G=[['초기',1,12],['중기',13,30],['심화',31,42],['종결',43,48]];
var GR=[['유치원',5,6],['초등 저학년',7,9],['초등 고학년',10,11]],grT=function(g){return GR[g][1]+'~'+GR[g][2]};
var name=function(k){return (k.age?k.age+'세 ':k.band!=null?GR[k.band][0]+' ':'')+(k.sex||'')+'아이'};
var mins=function(n){return n<2?'30초쯤':Math.max(1,Math.round((n*22.3+7.8)/60))+'분쯤'};
var rng=function(a,b){return a===b?a+'회기':a+'~'+b+'회기'};
var list=function(a,b){var o=[];for(;a<=b;a++)o.push(a);return o};
var has=function(k,n){return !!(k.t[n-1]||k.has[n])};
var sexOut=function(s){return s==='여'?'여자':s==='남'?'남자':s||''};
function mergeKids(rows){rows.forEach(function(r){var k=kids.find(function(x){return x.id===r.번호});
  if(!k){k={id:r.번호,t:Array(48).fill(null),has:{},loaded:false};kids.push(k)}
  k.age=+r.나이||k.age;k.band=null;k.sex=sexOut(r.성별);k.why=r.의뢰사유||k.why||'';(r.있는회기||[]).forEach(function(n){k.has[n]=1})});kidsAt=Date.now()}

// ── 서버 부르기 ──
function once(b){var body=Object.assign({k:KEY},b);
  return fetch(GAS,{method:'POST',body:JSON.stringify(body)}).then(function(r){return r.text()}).then(function(t){
    var o;try{o=JSON.parse(t)}catch(x){throw new Error('BAD_REPLY')}   // 구글이 JSON 대신 HTML 화면을 줄 때가 있다
    if(!o||typeof o!=='object')throw new Error('BAD_REPLY');
    if(o.ok===false){var e=new Error(o.error||'server');e.srv=1;throw e}return o})}
function soft(x){return !x.srv||x.message==='busy'}   // 응답을 못 받음(서버가 했는지 모름) 또는 잠금 바쁨
// 읽기 = 4초 안에 안 오면 같은 요청 하나 더(먼저 온 것). 깨진 답이면 0.7초 뒤 바로 하나 더, 모두 세 번까지
function read(b){return new Promise(function(res,rej){var started=0,inflight=0,done=false,timer=0;
  var go=function(){started++;inflight++;once(b).then(function(d){inflight--;if(done)return;done=true;clearTimeout(timer);res(d)},function(x){inflight--;if(done)return;
    if(!soft(x)){done=true;clearTimeout(timer);return rej(x)}
    if(started<3){clearTimeout(timer);return setTimeout(function(){if(!done)go()},700)}
    if(!inflight){done=true;rej(x)}})};
  go();timer=setTimeout(function(){if(!done&&started<2)go()},4000)})}

// ── 화면 겹(pay.js 결) ──
var stack=[];
function cur(){return stack[stack.length-1]}
function place(e,c){e.classList.remove('gone','off-r','off-l');if(c)e.classList.add(c)}
function settle(){setTimeout(function(){document.querySelectorAll('.pg').forEach(function(p){if(p.id!==cur()){p.classList.add('gone');p.classList.remove('off-r','off-l')}});fadeAll()},380)}
function push(id){if(cur()===id){fadeAll();return}var f=$(cur()),t=$(id);stack.push(id);place(t,'off-r');void t.offsetWidth;requestAnimationFrame(function(){t.classList.remove('off-r');if(f)f.classList.add('off-l')});settle();setTimeout(fadeAll,40)}
function pop(){if(stack.length<2)return;if(job)pause();var f=$(stack.pop()),t=$(cur());if(cur()==='pHome')home();if(cur()==='pKid')kidPage(now.k);place(t,'off-l');void t.offsetWidth;requestAnimationFrame(function(){t.classList.remove('off-l');f.classList.add('off-r')});settle()}
function swap(id){var f=$(stack.pop());if(cur()===id)stack.pop();push(id);f.classList.add('off-l')}   // 바로 밑이 같은 화면(끝난 뒤 겹을 걷어 숨겨 둔 아이 화면)이면 그 겹을 빼고 다시 올림 — 시안에선 안 보이는 채로 남았다
function scOf(p){var d=p.querySelector('.deck');return d?d.children[Math.round(d.scrollLeft/Math.max(1,d.clientWidth))]:p.querySelector('.body')}
function fade(p){if(p.classList.contains('gone'))return;var s=scOf(p),b=p.querySelector('.deck')||s;if(!s)return;p.style.setProperty('--sf-t',b.offsetTop+'px');p.style.setProperty('--sf-h',b.clientHeight+'px');var o=s.scrollHeight-s.clientHeight>2;p.classList.toggle('moreTop',o&&s.scrollTop>2);p.classList.toggle('more',o&&s.scrollTop+s.clientHeight<s.scrollHeight-2)}
function fadeAll(){document.querySelectorAll('.pg').forEach(fade)}
document.addEventListener('scroll',function(e){var p=e.target.closest&&e.target.closest('.pg');if(p)fade(p)},true);
addEventListener('resize',function(){fadeAll();fit();if(cur()==='pKid')segFit('#pKid .seg')});   // 화면 폭이 바뀌면 세그 필도 다시 잼
function put(id,h){$(id).innerHTML=h;fade($(id))}
var tT=0;
function toast(m,ok,ms){var t=$('toast'),c=$(cur())&&$(cur()).querySelector('.cta,.foot');t.querySelector('.tx').textContent=m;t.classList.toggle('okk',!!ok);t.style.bottom=c?c.offsetHeight+12+'px':'';t.classList.add('on');clearTimeout(tT);tT=setTimeout(function(){t.classList.remove('on')},ms||2600)}
function shake(e){e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake')}
document.addEventListener('pointerdown',function(e){var b=e.target.closest&&e.target.closest('.btn');if(!b||/\b(off|line|gray)\b/.test(b.className))return;if(!b.querySelector('.bl'))b.innerHTML='<span class="bl">'+b.innerHTML+'</span>';var r=b.getBoundingClientRect(),x=e.clientX-r.left,s=document.createElement('span');s.className='rip';s.style.left=x+'px';s.style.setProperty('--rs',Math.ceil(Math.hypot(Math.max(x,r.width-x),r.height/2)/15)+1);b.appendChild(s);requestAnimationFrame(function(){s.classList.add('go')});setTimeout(function(){s.classList.add('fade');setTimeout(function(){s.remove()},320)},420)});
function close(){['mdim','cmodal','sheet'].forEach(function(i){$(i).classList.remove('on')})}
function dimClose(){if($('cmodal').classList.contains('on')&&$('cmR').querySelector('[data-a=leave]'))return A.leave();close()}   // 멈춤 다이얼로그는 어떻게 닫아도 「확인」과 같게
$('mdim').onclick=dimClose;
function box(t,s,btns){$('cmT').textContent=t;$('cmS').textContent=s;$('cmR').innerHTML=btns.map(function(b){return '<button class="btn'+(b[1]?'':' gray')+'" data-a="'+(b[2]||'close')+'">'+b[0]+'</button>'}).join('');$('mdim').classList.add('on');$('cmodal').classList.add('on')}
function sheet(t,rows){$('shT').textContent=t;$('shIn').innerHTML='<div class="mlist">'+rows.join('')+'</div>';$('mdim').classList.add('on');$('sheet').classList.add('on');$('shIn').scrollTop=0;shFade()}
function shFade(){var b=$('shIn'),s=$('sheet');s.style.setProperty('--sh-t',b.offsetTop+'px');s.classList.toggle('more',b.scrollTop+b.clientHeight<b.scrollHeight-2);s.classList.toggle('moretop',b.scrollTop>2)}   // 위아래 띠(§4.13-6 A안)
$('shIn').addEventListener('scroll',shFade);
var sy=null;
$('sheet').addEventListener('pointerdown',function(e){if(e.clientY-$('sheet').getBoundingClientRect().top<64){sy=e.clientY;$('sheet').style.transition='transform .12s';$('sheet').style.transform='scale(.97)'}});   // 잡는 순간 살짝 작아짐(§4.3-5ⓒ)
addEventListener('pointermove',function(e){if(sy!==null){$('sheet').style.transition='none';$('sheet').style.transform='translateY('+Math.max(0,e.clientY-sy)+'px) scale(.97)'}});
function shDrop(e){if(sy!==null){var d=e.clientY-sy;sy=null;$('sheet').style.transition='';$('sheet').style.transform='';if(d>80)close()}}
addEventListener('pointerup',shDrop);addEventListener('pointercancel',function(){if(sy!==null){sy=null;$('sheet').style.transition='';$('sheet').style.transform=''}});   // 끊긴 끌기 = 제자리(리뷰 8)

// ── 조각 ──
function row(a,n,s,r,c){return '<button class="mrow '+(c||'')+'" data-a="'+a+'"><span class="n">'+n+(s?'<small>'+s+'</small>':'')+'</span>'+(r===undefined?'<span class="chev">'+R+'</span>':r)+'</button>'}
function hd(t,r){return '<div class="hd"><button class="ic" data-a="back" aria-label="뒤로">'+BACK+'</button><div class="t">'+(t||'')+'</div>'+(r||'<span></span>')+'</div>'}
var OUT='<button class="tx" data-a="out" id="dOut">출력</button>';
function who(k,s){return '<div class="kid"><b>'+esc(name(k))+'</b><span>'+esc(s||k.why)+'</span></div>'}
function art(k,n){return '<div class="art"><h2><em>'+n+'회기</em>'+esc(N[n-1])+'</h2><p>'+(k.t[n-1]?esc(k.t[n-1]):'')+'</p></div>'}
function fld(id,l,u,v,ph){var on=v!==undefined&&v!=='';return '<div class="tfield fl'+(l?'':' nolab')+(on?' up has-val':'')+'">'+(l?'<label for="'+id+'">'+l+'</label>':'')+'<div class="tin-wrap nin"><input id="'+id+'" inputmode="numeric" maxlength="2" autocomplete="off"'+(l?'':' aria-label="'+u+'"')+' placeholder="'+(on&&l?'':l||ph)+'" data-ph="'+(l||ph)+'" value="'+(v||'')+'"><button class="clr" data-a="clr:'+id+'" aria-label="지우기" tabindex="-1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg></button><i>'+u+'</i></div></div>'}
function flUp(e){var f=e.closest('.tfield');if(!f)return;var on=!!e.value||document.activeElement===e;f.classList.toggle('up',on);f.classList.toggle('has-val',!!e.value);if(!f.classList.contains('nolab'))e.placeholder=on?'':e.dataset.ph}
function ageFld(id,v,g){var on=g!==undefined&&g!=='',h=fld(id,'나이','세',on?grT(g):v);if(on)h=h.replace('<input ','<input data-g="'+g+'" ');return h+'<div class="chips" data-for="'+id+'">'+GR.map(function(x,i){return '<button class="chip'+(on&&+g===i?' on':'')+'" data-a="ag:'+i+'" data-t="'+x[0]+'">'+x[0]+'</button>'}).join('')+'</div>'}
function setG(e,g){if(g==='')delete e.dataset.g;else e.dataset.g=g;document.querySelectorAll('.chips[data-for='+e.id+'] .chip').forEach(function(b,i){b.classList.toggle('on',String(i)===String(g))});if(e.id==='qAge')Q.g=g}
var FAIL='<div class="state"><div class="ill"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><polyline points="20 4 20 8 16 8"/></svg></div><b>초안을 불러오지 못했어요</b><p>잠시 뒤 다시 시도해 주세요</p></div>';
var LOCK='<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function sk(n){var h='';while(n--)h+='<div class="mrow"><span class="n"><span class="sk-b" style="width:58%;height:20px"></span><small><span class="sk-b" style="width:78%;height:16px"></span></small></span></div>';return h}
var SKREAD='<div class="body">'+sk(1)+'<span class="sk-b" style="display:block;margin-top:14px;width:100%;height:220px;border-radius:var(--r-md)"></span></div>';
// 첫 화면 덩어리 = 실제 첫 화면 모양(이어서 줄, 제목 두 줄, 나이 칸, 회기 칸 — §5.4 같은 자리 같은 크기)
function skHome(cont){var B=function(w,h,m,r){return '<span class="sk-b" style="display:block;width:'+w+';height:'+h+'px;margin-top:'+m+'px'+(r?';border-radius:var('+r+')':'')+'"></span>'};return '<div class="body top64">'+(cont?B('100%',72,0,'--r-lg')+'<div style="height:26px"></div>':'')+B('70%',30,0)+B('46%',30,8)+B('100%',58,30,'--r-md')+B('60%',36,12,'--r-md')+B('100%',58,20,'--r-md')+'</div>'}
var retryFn=null;
// 못 불러옴(일시 오류) = 빨강 없이, 다시 시도 하나(§4.5). 화면 전체가 못 쓰게 된 곳에만
function failIn(id,fn,noHd){retryFn=fn;put(id,(noHd?'':hd())+'<div class="body top64">'+FAIL+'</div><div class="cta"><button class="btn" data-a="retry">다시 시도</button></div>')}
// 열쇠 없음, 바뀜 = 이 화면에서 할 수 있는 일이 없다(버튼 없음)
function keyState(first){job=null;close();stack=['pHome'];document.querySelectorAll('.pg').forEach(function(p){p.classList.add('gone')});place($('pHome'));
  put('pHome','<div class="body top64"><div class="state"><div class="ill">'+LOCK+'</div><b>'+(first?'이 휴대폰에서는 처음이라 열 수 없어요':'링크가 바뀌었어요')+'</b><p>'+(first?'대표님께 받은 링크로 한 번만 열어 주세요':'대표님께 새 링크를 받아 한 번만 열어 주세요')+'</p></div></div>')}

// ── 열기: 열쇠 → hello → 아이들 + 저장된 작업 ──
var Q={age:'',n:'',g:''},bootOk=false,bootP=null,pend=null;
var keys=[],savedKey='',skel=false;   // skel = 첫 화면을 덩어리로 그려 둠(다 읽으면 다시 그림). 아니면 다시 안 그림(치던 칸의 포커스를 안 뺏음)
function boot(){
  bootP=tryKey(0).then(function(){return Promise.all([read({a:'kids'}).then(function(d){mergeKids(d.아이들||[])}),loadPend()])}).then(function(){bootOk=true;if(cur()==='pHome'&&(skel||pend)){skel=false;home()}},function(x){
    if(x&&x.message==='key')return;   // keyState를 이미 그림
    failIn('pHome',function(){skel=true;put('pHome',skHome());boot()},1);throw x});
  bootP.catch(function(){});return bootP}
function tryKey(i){if(KEY&&i===0)return read({a:'hello'}).then(hello);   // 다시 시도 = 받아 준 열쇠로
  return read({a:'hello',k:keys[i]}).then(function(d){KEY=keys[i];if(KEY!==savedKey){lsSet(KEY_STORE,KEY);savedKey=KEY}hashOff();hello(d)},function(x){
    if(x.srv&&x.message==='key'){if(i+1<keys.length)return tryKey(i+1);keyState(false);throw x}throw x})}   // 안 맞아도 저장값은 그대로 둔다
function hello(d){N=d.회기이름||[];WHY=d.의뢰사유||[];if(d.띠&&d.띠.length===3)BANDS=d.띠;if(d.한도없음)try{localStorage.removeItem('cs-limit')}catch(e){}}   // 하루 한도 없는 분(대표) = 이 폰에 남은 「오늘 다 만듦」 표시도 지움
// 저장된 작업: state로 어디까지 됐는지 읽어 「이어서 만들기」로(끝났으면 지움)
function loadPend(){var s=jobGet();if(!s)return null;
  return read({a:'state',j:s.j}).then(function(d){var w=d.작업||{},kid=w.아이||s.kid;if(!kid){jobDrop(s.j);return}
    if(w.상태==='끝'&&s.redo){jobDrop(s.j);return}
    var dn={};((d.진행&&d.진행.된)||[]).forEach(function(n){dn[n]=1});
    if(!s.redo&&!list(s.from,s.to).some(function(n){return !dn[n]})){jobDrop(s.j);return}
    s.kid=kid;jobSet(s);pend={kid:kid,from:s.from,to:s.to,redo:!!s.redo,done:dn}},
  function(x){if(x.srv&&x.message==='job'){if(s.kid)pend={kid:s.kid,from:s.from,to:s.to,redo:!!s.redo,done:{}};else jobDrop(s.j)}
    else if(x.srv&&x.message==='key')throw x;
    else if(s.kid)pend={kid:s.kid,from:s.from,to:s.to,redo:!!s.redo,done:{}}})}   // 못 읽음 = 아이 회기로 셈
function freshKids(){if(!bootOk||Date.now()-kidsAt<60000)return;kidsAt=Date.now();read({a:'kids'}).then(function(d){mergeKids(d.아이들||[])},function(){})}
// 서버 글 첫 줄 「미술치료: 활동」은 화면 제목과 출력 머리줄이 이미 씀 → 떼고 본문만(12-16 PC 캡처에서 두 번 보임)
function loadKid(k){return read({a:'read',아이:k.id}).then(function(d){var g=d.글||{};k.t=list(1,48).map(function(n){return g[n]?String(g[n]).replace(/^미술치료:[^\n]*\n+/,''):null});k.has={};Object.keys(g).forEach(function(n){k.has[n]=1});k.loaded=true})}

// ── 첫 화면 ──
function pendKid(){return pend&&kids.find(function(k){return k.id===pend.kid})}
function left(){var k=pendKid();if(!k)return 0;if(pend.redo)return pend.from;return list(pend.from,pend.to).find(function(n){return !pend.done[n]&&!(k.has[n]&&!pend.redo)})||0}
function today(){return new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'})}
function limited(){try{return localStorage.getItem('cs-limit')===today()}catch(e){return false}}
function cont(){var k=pendKid(),n=left();if(!k||!n)return '';return '<button class="cont" data-a="resume"><span class="l">'+(pend.redo?n+'회기 다시 만들기 이어서':n+'회기부터 이어서 만들기')+'<small>'+(limited()?'내일 이어서 만들 수 있어요':esc(name(k))+', '+esc(k.why))+'</small></span>'+R+'</button>'}
function home(){freshKids();
  put('pHome','<div class="body top64">'+cont()+'<h1>어떤 상담일지 초안이<br>필요하세요?</h1>'+ageFld('qAge',Q.age,Q.g)+fld('qN','','회기',Q.n,'0')+'</div><div class="cta"><button class="btn off" data-a="find" id="go1">초안 보기</button></div>');gate()}

// 종이 한 쪽 = 네 회기(A4)
function page(k,ns){var h='';ns.forEach(function(n){var t=k.t[n-1],c='';
  if(t)c='<div>미술치료: '+esc(N[n-1])+'<br>'+esc(t).replace(/\n/g,'<br>')+'</div>';
  h+='<tr><td class="rc">'+n+'회차</td><td class="rd">'+c+'</td></tr>'});
 return '<div class="r-h"><div class="r-title">'+rng(ns[0],ns[ns.length-1])+'</div><div class="r-sub">'+esc(name(k))+', '+esc(k.why)+'</div></div><table class="r-tbl"><colgroup><col style="width:13%"><col></colgroup><thead><tr><th>제공회차</th><th>상세내용</th></tr></thead><tbody>'+h+'</tbody></table><table class="r-tbl r-bigo-tbl"><tr><th>비고란</th></tr><tr><td class="r-bigo"></td></tr></table>'}

// ── 아이 한 명 ──
var now={k:null,n:1,g:0,ns:null,list:null};
function kidPage(k){now.k=k;var g=G[now.g],h='';
 for(var n=g[1];n<=g[2];n++){var t=has(k,n);h+='<button class="mrow'+(t?'':' none')+'" data-a="'+(t?'one:':'here:')+n+'"><span class="no">'+n+'</span><span class="n">'+esc(N[n-1])+'</span>'+(t?'<span class="chev">'+R+'</span>':'<span class="st2">만들기</span>')+'</button>'}
 put('pKid',hd('',OUT)+'<div class="body"><h1>'+esc(name(k))+'</h1><p class="lead">'+esc(k.why)+'</p><div class="seg">'+G.map(function(x,i){return '<button data-a="seg:'+i+'" class="'+(i===now.g?'on':'')+'">'+x[0]+'</button>'}).join('')+'</div><div class="mlist">'+h+'</div></div>');segFit('#pKid .seg')}
var segLast={},segKeep=false;   // 세그를 눌러 다시 그릴 때 = 앞 자리에서 미끄러지게(폭 0에서 다시 자라지 않게 — §4.9)
function segFit(q){var s=document.querySelector(q),b=s&&s.querySelector('.on');if(!b)return;var L=segKeep&&segLast[q];segKeep=false;if(L){s.style.setProperty('--sw',L[0]);s.style.setProperty('--sx',L[1])}
  requestAnimationFrame(function(){requestAnimationFrame(function(){var w=b.offsetWidth+'px',x=b.offsetLeft+'px';s.style.setProperty('--sw',w);s.style.setProperty('--sx',x);segLast[q]=[w,x]})})}
function one(n){now.n=n;now.list=null;var k=now.k,a=n>1&&has(k,n-1),b=n<48&&has(k,n+1);
 put('pRead',hd('',OUT)+'<div class="body">'+who(k)+art(k,n)+'<button class="lk tl" data-a="again">이 회기 다시 만들기</button></div><div class="foot"><button class="nav" data-a="one:'+(n-1)+'" aria-disabled="'+!a+'">'+LT+(n-1)+'회기</button><button class="nav" data-a="one:'+(n+1)+'" aria-disabled="'+!b+'">'+(n+1)+'회기'+RT+'</button></div>')}
// 여러 아이를 옆으로 넘겨 읽기
function deck(l,ns,msg){now.list=l;now.ns=ns;now.k=l[0];now.n=ns[0];var last=ns[ns.length-1];
 put('pRead',hd('',OUT)+'<div class="deck" id="deck">'+l.map(function(k){return '<div class="leaf">'+who(k,msg)+ns.map(function(n){return art(k,n)}).join('')+'<button class="lk tl" data-a="kid:'+kids.indexOf(k)+'">이 아이 다른 회기 보기</button></div>'}).join('')+'<div class="leaf"><div class="center"><h1>다른 아이 초안도<br>만들어 볼까요?</h1><p class="lead">'+rng(ns[0],last)+', '+mins(ns.length)+' 걸려요</p><button class="btn" style="margin-top:26px" data-a="newsame">새 아이로 만들기</button></div></div></div><div class="foot"><button class="nav" data-a="dk:-1" id="dkL">'+LT+'앞 아이</button><span class="pos" id="dkP"></span><button class="nav" data-a="dk:1" id="dkR">다음 아이'+RT+'</button></div>');
 $('deck').addEventListener('scroll',dk,{passive:true});dk()}
function dk(){var d=$('deck');if(!d)return;var i=Math.round(d.scrollLeft/Math.max(1,d.clientWidth)),m=now.list.length;$('dkL').setAttribute('aria-disabled',i<1);$('dkR').setAttribute('aria-disabled',i>=m);$('dkP').textContent=i<m?(i+1)+' / '+m+'명':'';$('dkR').innerHTML=(i>=m-1?'새 아이':'다음 아이')+RT;$('pRead').querySelector('#dOut').style.visibility=i<m?'':'hidden';if(i<m)now.k=now.list[i]}
function find(age,ns,sex,hi){hi=hi||age;var far=function(k){return Math.max(age-k.age,k.age-hi,0)};var ok=kids.filter(function(k){return k.age&&(!sex||k.sex===sex)&&ns.every(function(n){return has(k,n)})});if(!ok.length)return null;var d=Math.min.apply(0,ok.map(far));return {d:d,l:ok.filter(function(k){return far(k)===d})}}
// 글을 아직 안 받은 아이는 read로 받고(돈 0) 그린다. 받는 동안 덩어리, 못 받으면 못 불러옴 + 다시 시도
var rdGen=0;
function withText(l,draw,isPush){var need=l.filter(function(k){return !k.loaded}),my=++rdGen;
 if(!need.length){draw();if(isPush)push('pRead');return}
 put('pRead',hd()+SKREAD);if(isPush)push('pRead');
 Promise.all(need.map(loadKid)).then(function(){if(my===rdGen&&cur()==='pRead')draw()},function(x){if(my!==rdGen||cur()!=='pRead')return;if(x.srv&&x.message==='key')return keyState(false);failIn('pRead',function(){withText(l,draw)})})}

// ── 만들기 ──
var M={sex:'',why:''};
function makePage(pre){M={sex:pre.sex||'',why:''};
 put('pMake',hd()+'<div class="body"><h1>어떤 초안을<br>만들까요?</h1>'+ageFld('mAge',pre.age,pre.g)+'<div class="flab">성별</div><div class="opts">'+['','여자','남자'].map(function(x){return '<button class="opt'+(M.sex===x?' on':'')+'" data-a="ms:'+x+'">'+(x||'상관없음')+'</button>'}).join('')+'</div><div class="flab">의뢰 사유</div><button class="pick" data-a="why"><span id="whyT">상관없음</span>'+DN+'</button><div class="two">'+fld('mFrom','시작','회기',pre.from)+fld('mTo','끝','회기',pre.to)+'</div></div><div class="cta"><button class="btn off" data-a="make" id="goM">만들기</button></div>');gate();push('pMake')}
var val=function(i){var e=$(i);return e?(e.dataset.g?GR[e.dataset.g][1]:+e.value):0};
function bad(ids){ids.forEach(function(i){var e=$(i),w=e.closest('.tfield')||e;w.classList.add('bad');shake(w)})}
function check(a,f,t){var b=[a,f,t].filter(function(x,i,l){return x&&l.indexOf(x)===i&&!val(x)});
 if(b.length)return [b,b.indexOf(a)<0?'회기를 적어 주세요':b.length>1?'나이와 회기를 적어 주세요':'나이를 적어 주세요'];   // 빈 칸마다 다른 말(§4.9)
 if(val(a)<5||val(a)>11)return [[a],'5세부터 11세까지\n만들 수 있어요'];
 if(!f)return null;b=[f,t].filter(function(x,i,l){return l.indexOf(x)===i&&val(x)>48});
 if(b.length)return [b,'1회기부터 48회기까지 있어요'];
 return val(f)>val(t)?[[t],'끝 회기를 시작 회기보다\n뒤로 적어 주세요']:null}
function label(b,t){b.textContent=t}
function gate(){var b;
 if((b=$('go1'))&&!b.dataset.wait)b.classList.toggle('off',!(val('qAge')&&val('qN')));
 if((b=$('goM'))){var n=val('mTo')-val('mFrom')+1;b.classList.toggle('off',!(val('mAge')&&val('mFrom')&&val('mTo')));label(b,check('mAge','mFrom','mTo')?'만들기':n+'회기 만들기, '+mins(n))}}

// ── 만드는 중(작업) ──
// job = { k, from, to, redo, j, done:{n:1}, run, err, long, inflight, sent:[시각], started(서버가 작업을 받음) }
var job=null,body0=null;
var mkJ=function(){return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)};
function curN(J){if(J.redo)return J.from;return list(J.from,J.to).find(function(n){return !J.done[n]})||J.to}
function start(k,from,to,redo,newBody){
 if(kids.indexOf(k)<0)kids.unshift(k);
 var dn={};if(!redo)list(from,to).forEach(function(n){if(k.has[n])dn[n]=1});
 job={k:k,from:from,to:to,redo:!!redo,j:'',done:dn,run:true,err:false,long:false,inflight:0,sent:[],started:false};now.k=k;now.list=null;
 if(newBody)body0=Object.assign({a:'start',j:mkJ()},newBody);
 goPage();if(cur()==='pMake')swap('pGo');else push('pGo');begin(job,newBody?body0:null)}
// 서버에 작업 만들기. 새 아이는 처음 만든 본문 그대로(같은 j), 있는 아이는 새 j로 남은 회기부터
function begin(J,b){J.err=false;J.run=true;J.started=false;J.waitSince=0;   // 새 작업의 start 답 전에는 worker를 안 돌림(리뷰 1)
 if(!b){var n=curN(J);if(!J.redo&&J.done[n])return done(J);
  b=J.redo?{a:'start',j:mkJ(),종류:'다시',아이:J.k.id,n:J.from}:{a:'start',j:mkJ(),종류:'이어',아이:J.k.id,부터:n,까지:J.to}}
 J.j=b.j;jobSet({j:b.j,kid:J.k.id||null,from:J.from,to:J.to,redo:J.redo,body:J.k.id?null:b});
 var tries=0;
 var send=function(){if(job!==J)return;tries++;
  once(b).then(function(d){if(job!==J)return;J.started=true;var id=d.작업&&d.작업.아이;
   if(id&&!J.k.id){J.k.id=id;J.k.loaded=false;kidsAt=0;read({a:'kids'}).then(function(x){mergeKids(x.아이들||[])},function(){})}
   jobSet({j:b.j,kid:J.k.id,from:J.from,to:J.to,redo:J.redo});
   worker(J);setTimeout(function(){worker(J)},400)},
  function(x){if(job!==J)return;
   if(x.srv){var e=x.message;
    if(e==='busy'&&tries<6)return setTimeout(send,2000);
    if(e==='key')return keyState(false);
    if(e==='other'){jobDrop(b.j);return stopBox(J,'other')}
    if(e==='stop')return stopBox(J,'stop');
    if(e==='redo_none'){jobDrop(b.j);job=null;pend=null;if(cur()==='pGo')pop();return toast('이 회기는 아직 만드는 중이에요\n끝나면 다시 만들 수 있어요')}
    if(e==='job_mismatch'&&tries<2){b=Object.assign({},b,{j:mkJ()});J.j=b.j;return send()}
    return paused(J)}
   if(tries<3)return setTimeout(send,1500);   // 같은 j, 같은 본문 = 서버가 같은 답(두 번 안 만듦)
   paused(J)})};
 send();goPage()}
function worker(J){if(job!==J||!J.run||!J.started||J.inflight>=2)return;J.inflight++;var t0=Date.now(),jj=J.j;J.sent.push(t0);
 var off=function(){J.inflight--;J.sent.splice(J.sent.indexOf(t0),1)};
 // 답이 보낸 작업 번호(jj)의 것인지 봄 — 다시 시도로 새 작업이 생긴 뒤 옛 go 답이 오면 진행만 받고 버림(리뷰 1)
 once({a:'go',j:jj}).then(function(d){off();if(job!==J||!J.run||jj!==J.j){if(d&&d.진행)prog(J,d.진행);return}onGo(J,d)},function(x){off();if(job!==J||!J.run||jj!==J.j)return;onGoErr(J,x)})}
function later(J,ms){setTimeout(function(){worker(J)},ms)}
function onGo(J,d){
 if(d.진행)prog(J,d.진행);
 if(d.끝)return done(J);
 if(d.한도)return stopBox(J,'limit');
 if(d.돈상한)return stopBox(J,'money');
 if(d.other)return stopBox(J,'other');
 if(d.작업상태){var w=d.작업상태;if(w==='끝')return done(J);if(w==='넘김')return moved(J);if(d.까닭==='한도')return stopBox(J,'limit');if(d.까닭==='돈 상한')return stopBox(J,'money');return paused(J)}   // 멈춤, 없음 = 새 j로 다시 시도
 if(d.결과==='멈춤'||d.멈춤)return paused(J);
 if(d.기다림){if(!J.waitSince)J.waitSince=Date.now();if(Date.now()-J.waitSince>10*60*1000)return paused(J);return later(J,2000)}   // 기다림이 10분 넘게 이어지면 멈춤(서버 7분 규칙보다 길게 — 리뷰 2)
 J.waitSince=0;worker(J)}   // 받음, 다시, 늦음, 복구 = 다음 단계
function onGoErr(J,x){
 if(x.srv){var e=x.message;if(e==='busy')return later(J,2000);if(e==='key')return keyState(false);if(e==='stop')return stopBox(J,'stop');return paused(J)}
 // 답이 깨짐 = 서버가 했는지 모름 → 바로 go 하지 않고 state 먼저
 look(J).then(function(r){if(job!==J||!J.run)return;if(r==='go')worker(J);else if(r==='end')done(J);else paused(J)})}
// state = 읽기만(돈 0). 'go' 이어서 / 'end' 끝남 / 'stop' 멈춤
function look(J){if(J.looking)return J.looking;
 J.looking=read({a:'state',j:J.j}).then(function(d){J.looking=null;if(d.진행)prog(J,d.진행);if(d.오래!==undefined)setLong(J,!!d.오래);var s=d.작업&&d.작업.상태;return s==='끝'?'end':s&&s!=='도는중'?'stop':'go'},
  function(x){J.looking=null;if(x.srv&&x.message==='key'){keyState(false);return 'stop'}return 'stop'});return J.looking}
function prog(J,p){if(J.redo)return;var ch=false,live=job===J&&J.run;(p.된||[]).forEach(function(n){J.k.has[n]=1;if(n>=J.from&&n<=J.to&&!J.done[n]){J.done[n]=1;ch=true}});
 if(ch){J.long=false;J.k.loaded=false;if(live&&cur()==='pGo')goPage()}}   // 멈춘 뒤 돌아온 답도 된 회기는 받음(pend.done과 같은 표 — 이어서 만들기가 맞는 회기부터). 첫 화면은 다시 안 그림(치던 칸 포커스)
function setLong(J,v){if(J.long!==v){J.long=v;if(cur()==='pGo'&&job===J)goPage()}}
// 3분 넘게 안 돌아온 go가 있으면 state로 서버에게 물어 「평소보다 오래 걸려요」만
setInterval(function(){var J=job;if(!J||!J.run||!J.started)return;if(J.sent.some(function(t){return Date.now()-t>180000}))look(J)},20000);
function paused(J){if(job!==J)return;J.run=false;J.err=true;if(cur()==='pGo')goPage()}
function moved(J){if(job!==J)return;J.run=false;job=null;pend=null;if(cur()==='pGo')pop()}   // 같은 분이 다른 창에서 이 아이를 새로 시작함 = 이 창은 조용히 멈춤(cs-job은 그 창 것이라 안 지움)
function stopBox(J,why){if(job!==J)return;J.run=false;
 if(why==='limit'){try{localStorage.setItem('cs-limit',today())}catch(e){}}
 if(why==='limit')box('오늘 만들 수 있는 만큼 다 만들었어요','내일 다시 만들 수 있어요.\n만들어 둔 초안은 지금도 읽을 수 있어요.',[['확인',1,'leave']]);
 else if(why==='money')box('지금은 더 만들 수 없어요','만들기에 쓸 수 있는 금액을 다 썼어요. 대표님께 알려 주세요.\n만들어 둔 초안은 지금도 읽을 수 있어요.',[['확인',1,'leave']]);
 else if(why==='stop')box('지금은 만들기를 쉬고 있어요','만들어 둔 초안은 지금도 읽을 수 있어요.',[['확인',1,'leave']]);
 else {jobDrop(J.j);J.drop=true;box('다른 분이 이 아이를 만들고 있어요','끝나면 이 아이 회기 목록에서 읽을 수 있어요.',[['확인',1,'leave']])}}
// 뒤로 = 멈추되 작업은 남김(첫 화면 「이어서 만들기」)
function pause(){var J=job;if(!J)return;J.run=false;job=null;if(J.drop||!J.k.id){pend=null;return}pend={kid:J.k.id,from:J.from,to:J.to,redo:J.redo,done:J.done}}
function done(J){if(job!==J)return;J.run=false;job=null;pend=null;jobDrop(J.j);J.k.loaded=false;
 var ns=J.redo?[J.from]:list(J.from,J.to).filter(function(n){return J.done[n]});if(!J.redo&&!ns.length)ns=list(J.from,J.to);finish(J,ns)}
function finish(J,ns){var m=J.redo?J.from+'회기를 다시 만들었어요':rng(ns[0],ns[ns.length-1])+' 초안을 다 만들었어요';
 now.k=J.k;stack=stack.filter(function(x){return x==='pHome'||x==='pKid'});
 document.querySelectorAll('.pg').forEach(function(p){p.classList.add('gone')});
 var draw=function(){if(J.redo)one(J.from);else deck([J.k],ns)};
 withText([J.k],function(){draw();setTimeout(function(){toast(m,1)},420)},1)}
function goPage(){var J=job;if(!J)return;var all=J.to-J.from+1,dn=0,h='',c=curN(J);for(var n=J.from;n<=J.to;n++){var t=!J.redo&&J.done[n];if(t)dn++;h+='<div class="mrow'+(t?'':' none')+'" style="cursor:default"><span class="no">'+n+'</span><span class="n">'+esc(N[n-1])+'</span>'+(t?CK:n===c&&!J.err?DOTS:'')+'</div>'}
 var b=$('pGo').querySelector('.body'),st=b&&cur()==='pGo'?b.scrollTop:0;
 put('pGo',hd()+'<div class="body"><h1>'+c+'회기를<br>'+(J.err?'잠시 멈췄어요':'쓰고 있어요')+'</h1><p class="lead">'+(J.err?'만든 회기는 그대로 있어요':J.long?'평소보다 오래 걸려요':'화면을 켜 두면 계속 만들어요')+'</p><div class="prog"><i style="width:'+Math.max(4,dn/all*100)+'%"></i></div><div class="mlist" style="margin-top:14px">'+h+'</div></div><div class="cta">'+(J.err?'<button class="btn" data-a="goagain">다시 시도</button>':'')+'<button class="btn '+(J.err?'gray':'line')+'" data-a="halt">여기까지만 만들기</button></div>');$('pGo').querySelector('.body').scrollTop=st}

// ── 출력 ──
var oAll=false;
function chunks(){var k=now.k,o=[],h,i;h=list(1,48).filter(function(n){return k.t[n-1]});for(i=0;i<h.length;i++){var l=o[o.length-1];if(l&&l.length<4&&l[l.length-1]===h[i]-1)l.push(h[i]);else o.push([h[i]])}return o}
function outPage(){var k=now.k,from=cur();
 var go=function(){var n=from==='pKid'?G[now.g][1]:now.n,c=chunks();if(!c.length)return toast('초안을 만들면 출력할 수 있어요');now.p=Math.max(0,c.findIndex(function(x){return x[x.length-1]>=n}));oAll=false;drawOut();push('pOut');fit()};
 if(k.loaded)return go();
 var my=++rdGen;loadKid(k).then(function(){if(my===rdGen&&cur()===from)go()},function(){if(my===rdGen)toast('초안을 불러오지 못했어요\n잠시 뒤 다시 시도해 주세요')})}
function pages(){var c=chunks();return oAll?c:[c[now.p]]}
function sheets(){return pages().map(function(p){return '<div class="a4 sht">'+page(now.k,p)+'</div>'}).join('')}
function pg1(){return chunks()[now.p]}
function drawOut(){put('pOut','<div style="background:#fff">'+hd('출력')+'<div style="padding:6px var(--side) 16px"><div class="seg" style="margin:0"><button data-a="oa:0" class="'+(oAll?'':'on')+'">'+rng(pg1()[0],pg1()[pg1().length-1])+'</button><button data-a="oa:1" class="'+(oAll?'on':'')+'">만든 글 전부</button></div></div></div><div class="body a4w">'+sheets()+'</div><div class="cta"><button class="btn" data-a="print">출력 / PDF 저장, '+pages().length+'쪽</button></div>');fit();segFit('#pOut .seg')}
function fit(){var b=$('pOut').querySelector('.body');if(b&&b.clientWidth>60)b.querySelectorAll('.a4').forEach(function(x){x.style.zoom=(b.clientWidth-28)/794})}

// ── 누름 ──
var upLock=0;
var A={
 back:pop,close:close,
 retry:function(){if(retryFn)retryFn()},
 find:function(v,b){var c=check('qAge','qN','qN');if(c){shake(b);bad(c[0]);return toast(c[1])}var g=Q.g;Q.age=g===''?val('qAge'):'';Q.n=val('qN');
  if(!bootOk){if(b.dataset.wait)return;b.dataset.wait=1;b.innerHTML='초안을 찾고 있어요'+DOTS;   // 첫 읽기가 덜 끝남 = 끝나면 이어서
   return bootP.then(function(){delete b.dataset.wait;if(cur()==='pHome'&&document.contains(b)){label(b,'초안 보기');A.find('',b)}},function(){delete b.dataset.wait})}
  var r=g===''?find(Q.age,[Q.n]):find(GR[g][1],[Q.n],'',GR[g][2]);if(!r)return makePage({age:Q.age,g:g,from:Q.n,to:Q.n});
  var msg=r.d?(g===''?Q.age+'세':GR[g][0])+' 초안이 생기기 전이라 가장 가까운 나이예요':'',n=Q.n;withText(r.l,function(){deck(r.l,[n],msg)},1)},
 kid:function(v){now.g=0;if(now.list&&cur()==='pRead')now.g=G.findIndex(function(g){return now.n>=g[1]&&now.n<=g[2]});kidPage(kids[v]);if(cur()==='pRead')swap('pKid');else push('pKid')},
 seg:function(v){now.g=+v;segKeep=true;kidPage(now.k);$('pKid').querySelector('.body').scrollTop=0},
 one:function(v){var k=now.k;if(k.loaded){one(+v);return push('pRead')}withText([k],function(){one(+v)},1)},
 dk:function(v){var d=$('deck');d.scrollBy({left:d.clientWidth*v,behavior:'smooth'})},
 newsame:function(){makePage({age:Q.age,g:Q.g,from:now.ns[0],to:now.ns[now.ns.length-1]})},
 ag:function(v,b){var e=$(b.parentNode.dataset.for),off=e.dataset.g===v;setG(e,off?'':v);e.value=off?'':grT(v);if(e.id==='qAge')Q.age='';e.classList.remove('bad');e.closest('.tfield').classList.remove('bad');flUp(e);gate()},
 clr:function(v){var e=$(v);if(e.dataset.g)setG(e,'');e.value='';e.dispatchEvent(new Event('input',{bubbles:true}));e.focus()},
 ms:function(v,b){M.sex=v;b.parentNode.querySelectorAll('.opt').forEach(function(x){x.classList.toggle('on',x===b)})},
 why:function(){sheet('의뢰 사유를 골라 주세요',[''].concat(WHY).map(function(x){return row('wy:'+esc(x),x?esc(x):'상관없음','',M.why===x?CK:'')}))},
 wy:function(v){M.why=v;$('whyT').textContent=v||'상관없음';close()},
 make:function(v,b){var c=check('mAge','mFrom','mTo');if(c){shake(b);bad(c[0]);return toast(c[1])}
  var g=$('mAge').dataset.g,nb={종류:'새',부터:val('mFrom'),까지:val('mTo')};
  if(g!==undefined&&g!=='')nb.띠=BANDS[+g];else nb.나이=val('mAge');
  if(M.sex)nb.성별=M.sex==='여자'?'여':'남';if(M.why)nb.의뢰사유=M.why;
  var k={id:null,age:nb.나이||0,band:nb.띠?+g:null,sex:M.sex,why:M.why,has:{},t:Array(48).fill(null),loaded:false};
  start(k,nb.부터,nb.까지,false,nb)},
 resume:function(){var k=pendKid();if(!k||job)return;if(limited())return toast('오늘 만들 수 있는 만큼 다 만들었어요\n내일 이어서 만들 수 있어요');Object.keys(pend.done).forEach(function(n){k.has[n]=1});var p=pend;pend=null;start(k,p.from,p.to,p.redo)},
 here:function(v){var n=+v;if(job)return toast('지금 쓰는 글이 끝나면 만들 수 있어요');var e=Math.ceil(n/4)*4,o=[n];if(e>n)o.push(e);if(e<48)o.push(48);sheet(n+'회기부터 어디까지 만들까요?',o.map(function(x){return row('upto:'+n+'-'+x,x===n?n+'회기만':x+'회기까지','','<span class="st2">'+mins(x-n+1)+'</span>')}))},
 upto:function(v){if(job||upLock)return;upLock=1;close();v=v.split('-');setTimeout(function(){upLock=0;start(now.k,+v[0],+v[1])},200)},   // 두 줄을 빨리 눌러도 시작 한 번(리뷰 2)
 again:function(){box('이 회기를 다시 만들까요?','지금 초안도 지워지지 않고 남아요.',[['닫기',0],['다시 만들기',1,'redo']])},
 redo:function(){close();start(now.k,now.n,now.n,true)},
 goagain:function(){var J=job;if(!J||J.run)return;begin(J,J.started||J.k.id?null:body0)},   // 서버가 받기 전이면 같은 j, 같은 본문
 halt:function(){var J=job;if(!J)return;J.run=false;job=null;pend=null;jobDrop(J.j);
  var ns=list(J.from,J.to).filter(function(n){return J.done[n]&&!J.redo});if(ns.length){J.k.loaded=false;return finish(J,ns)}pop()},
 leave:function(){close();var J=job;if(J&&!J.drop&&J.k.id)pend={kid:J.k.id,from:J.from,to:J.to,redo:J.redo,done:J.done};else if(J)pend=null;job=null;if(cur()==='pGo')pop()},
 out:outPage,
 oa:function(v){oAll=v==='1';drawOut()},
 print:function(){$('prn').innerHTML=sheets();window.print()}
};
// kb = 키보드가 떠 있음(입력칸 포커스 + 보이는 높이가 가장 컸던 높이보다 120px 넘게 작음) → 바닥 버튼 꽉 차게(§4.1-5). 폰 뒤로로 키보드만 내려도 풀림(리뷰 4)
var vvMax=0;function kbSync(){var v=window.visualViewport,h=v?v.height:innerHeight;vvMax=Math.max(vvMax,h);var a=document.activeElement,up=!!(a&&a.tagName==='INPUT')&&h<vvMax-120;document.querySelectorAll('.pg').forEach(function(p){p.classList.toggle('kb',up&&p.contains(a))})}
if(window.visualViewport)visualViewport.addEventListener('resize',kbSync);
// 누르면 다른 화면, 시트로 가는 줄과 아이콘 = .press로 .17초 잡은 뒤에 동작(§5.3 — :active만이면 짧은 탭에 축소가 안 보임)
var PRESS='.mrow,.pick,.cont,.ic';
document.addEventListener('pointerdown',function(e){var b=e.target.closest&&e.target.closest(PRESS);if(b){b.classList.add('press');b._pt=Date.now();b._pg=cur()}},true);
function pressOff(){document.querySelectorAll('.press').forEach(function(x){var l=170-(Date.now()-(x._pt||0));setTimeout(function(){x.classList.remove('press')},Math.max(0,l))})}
addEventListener('pointerup',pressOff,true);addEventListener('pointercancel',pressOff,true);
document.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b||b.getAttribute('aria-disabled')==='true')return;var s=b.dataset.a,i=s.indexOf(':'),f=A[i<0?s:s.slice(0,i)];if(!f)return;
  if(b._run)return;var pg=b._pg,run=function(){b._run=0;if(!document.contains(b)||(pg&&pg!==cur()))return;f(i<0?'':s.slice(i+1),b)},l=b.matches(PRESS)&&b._pt?170-(Date.now()-b._pt):0;if(l>0){b._run=1;setTimeout(run,l)}else run()});   // 미루는 사이 두 번 누름 = 한 번(리뷰 2), 그사이 화면이 바뀌면 안 돎(리뷰 6)
document.addEventListener('input',function(e){var t=e.target,gi=GR.findIndex(function(q,i){return grT(i)===t.value});if(gi>=0&&document.querySelector('.chips[data-for='+t.id+']')){setG(t,String(gi));if(t.id==='qAge')Q.age='';flUp(t);return gate()}var v=t.value.replace(/\D/g,''),m={qAge:'age',qN:'n'}[t.id];if(t.dataset.g)setG(t,'');if(v!==t.value)t.value=v;t.classList.remove('bad');var f=t.closest('.tfield');if(f)f.classList.remove('bad');if(m)Q[m]=v;if(f)flUp(t);gate()});
document.addEventListener('focusin',function(e){var f=e.target.closest('.tfield');if(f)f.classList.add('focus');if(e.target.tagName==='INPUT')kbSync();if(e.target.dataset.g)e.target.value='';if(f&&e.target.tagName==='INPUT')flUp(e.target)});   // kb = 키보드가 뜸 → 바닥 버튼 꽉 차게(§4.1-5)
document.addEventListener('focusout',function(e){var f=e.target.closest('.tfield');if(f)f.classList.remove('focus');if(e.target.tagName==='INPUT')requestAnimationFrame(kbSync);if(e.target.dataset.g)e.target.value=grT(e.target.dataset.g);if(f&&e.target.tagName==='INPUT'){var t=e.target,o=!!t.value;f.classList.toggle('up',o);f.classList.toggle('has-val',o);if(!f.classList.contains('nolab'))t.placeholder=o?'':t.dataset.ph}});
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName==='INPUT'){var b=$(cur()).querySelector('.cta .btn');if(b){e.target.blur();b.click()}}if(e.key==='Escape')dimClose()});

function hashOff(){if(location.hash)try{history.replaceState(history.state,'',location.pathname+location.search)}catch(e){}}

// ── 뒤로(폰 뒤로, 스와이프) = 눈에 보이는 한 겹만 (디자인 원칙 §4.11) ──
// 히스토리 칸 수(hHave)를 「화면 겹 수 − 1 + 시트나 상자가 열렸으면 1」에 맞춘다. 그 아래 맨 밑 = 가드 1칸.
// 첫 화면에서 뒤로 = 가드를 씀 → 「한 번 더 뒤로 가면 나가요.」 2초(가드 다시 안 쌓음 = 두 번째 뒤로는 브라우저가 받아 나감).
// 2초가 지나거나 화면을 만지면 가드를 다시 쌓는다. 칸을 넣고 빼는 곳은 hSync 하나(직접 pushState 금지 — 한 칸 밀리면 나가기가 한 번 늦어짐).
// 칸마다 {cs, sid(이 페이지 열기 번호), n(깊이)}를 실어, 돌아온 칸의 n으로 hHave를 정한다(줄여 세지 않음 — 빠른 두 번 뒤로, 새로고침 전 옛 칸에도 안 꼬임, 12-16 리뷰 1, 3).
var SID=Math.random().toString(36).slice(2),hHave=0,hGuard=false,hArm=0,hT=0,hQ=0,hPend=0,hGoing=0;   // hPend = ← 단추가 부른 back 중 아직 안 온 수, hGoing = 코드가 칸을 걷는 중
function ovOn(){return $('sheet').classList.contains('on')||$('cmodal').classList.contains('on')}
function hWant(){return stack.length-1+(ovOn()?1:0)}
function hGuardOn(){if(hGuard||hHave)return;hGuard=true;try{history.pushState({cs:'g',sid:SID},'')}catch(e){}}
function hSync(){if(hGoing)return;var w=hWant();   // 걷는 중이면 도착(popstate) 뒤에 다시
  if(w>hHave){hGuardOn();while(hHave<w){hHave++;try{history.pushState({cs:'v',sid:SID,n:hHave},'')}catch(e){}}}
  else if(w<hHave){hGoing=1;history.go(-(hHave-w))}}   // 손으로 닫은 시트, 코드가 걷은 화면 = 그 칸도 걷음
function hLater(){if(!hQ)hQ=setTimeout(function(){hQ=0;hSync()},0)}   // 한 손짓 안의 닫기 + 열기는 한 번에 셈(칸을 걷자마자 쌓아 꼬이지 않게)
function hRearm(){if(!hArm)return;hArm=0;clearTimeout(hT);hGuardOn()}
function hPeel(){if(ovOn())dimClose();else if(stack.length>1)pop()}   // 한 겹: 시트, 상자 먼저, 그다음 화면
addEventListener('popstate',function(e){var s=e.state,mine=!!(s&&s.cs&&s.sid===SID),L=!mine?-1:s.cs==='v'?s.n:0;   // L = 가드 위 몇 번째 칸(-1 = 가드 아래, 옛 칸)
  if(hPend)hPend--;var going=hGoing;hGoing=0;
  if(L>=0){var d=hHave-L;hHave=L;hGuard=true;if(!going)while(d-->0)hPeel();hLater();return}
  hGuard=false;hHave=0;if(going||ovOn()||stack.length>1){close();while(stack.length>1)pop()}   // 코드가 걷는 사이 손 뒤로가 겹쳐 가드 아래까지 = 첫 화면으로 모으고 안내
  if(hArm){history.back();return}   // 안내 중 또 뒤로인데 아직 이 페이지 = 새로고침 전 옛 칸 → 계속 나감
  hArm=1;toast('한 번 더 뒤로 가면 나가요.',1,2000);clearTimeout(hT);hT=setTimeout(hRearm,2000)});
document.addEventListener('pointerdown',hRearm,true);   // 안내가 떠 있는 동안 만지면 바로 가드 복구(그 사이 연 시트의 뒤로가 페이지를 닫지 않게)
(function(){var w=function(f){return function(){var r=f.apply(this,arguments);hLater();return r}};
  push=w(push);pop=w(pop);swap=w(swap);close=w(close);box=w(box);sheet=w(sheet);keyState=w(keyState)})();
A.back=function(){if(hHave-hPend>0){hPend++;history.back()}else if(!hPend)pop()};A.close=close;   // ← 단추도 폰 뒤로와 같은 길(popstate). 빨리 여러 번 눌러도 남은 칸보다 많이 안 걷음(페이지 밖으로 안 나감)
function hBoot(){var s=history.state;if(s&&s.cs){hGuard=true;try{history.replaceState({cs:'g',sid:SID},'')}catch(e){}}else hGuardOn()}   // 새로고침 = 지금 칸을 가드로(옛 칸 위에 또 안 쌓음)
// ── 시작 ──
stack=['pHome'];place($('pHome'));hBoot();   // 가드 1칸(단독 페이지). 한 번도 안 만진 채의 첫 스와이프는 크롬이 칸을 건너뛰어 바로 나감 — §4.11 웹 한계
(function(){
 savedKey=lsGet(KEY_STORE);
 var h=location.hash.replace(/^#/,''),fresh=/^[A-Za-z0-9_-]{22,64}$/.test(h)?h:'';
 if(location.hash&&!fresh)hashOff();   // 열쇠 꼴이 아닌 #은 바로 지움. 열쇠는 서버가 받아 준 뒤 저장하고 그때 지움 — 서버 답이 깨져 새로고침해도 링크 열쇠가 남게(리뷰 4)
 if(fresh)keys.push(fresh);if(savedKey&&savedKey!==fresh)keys.push(savedKey);
 if(!keys.length)return keyState(true);
 if(jobGet()){skel=true;put('pHome',skHome(1))}   // 이어서 만들 것이 있으면 그 줄이 들어올 자리를 덩어리로(나중에 밀리지 않게)
 else home();
 boot();fadeAll()})();
})();
