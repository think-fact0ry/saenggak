// 사파리 버튼을 누를 때 웹 화면에 오는 신호 재기. 겉과 칸이 같이 쓴다
var WHO=window.top===window?'top':'frame',Q=new URLSearchParams(location.search),M=Q.get('m')||'none',B=[];
function say(s){B.push(Date.now()+' '+M+' '+WHO+' '+s)}
setInterval(function(){if(B.length){var b=B.join('\n');B=[];fetch('/log',{method:'POST',body:b}).catch(function(){})}},300);
['blur','focus','pagehide','pageshow','resize','scroll'].forEach(function(n){addEventListener(n,function(e){if(e.target===window||e.target===document)say('W.'+n)},true)});
['focusin','focusout'].forEach(function(n){document.addEventListener(n,function(e){say('D.'+n+' '+(e.target.id||e.target.tagName))},true)});
['visibilitychange','selectionchange'].forEach(function(n){document.addEventListener(n,function(){say('D.'+n+(n[0]=='v'?document.visibilityState:' '+String(getSelection()).length))})});
['pointerdown','pointercancel','touchcancel','click'].forEach(function(n){document.addEventListener(n,function(e){say('D.'+n+' '+Math.round(e.clientX||0)+','+Math.round(e.clientY||0))},true)});
if(window.visualViewport)['resize','scroll'].forEach(function(n){visualViewport.addEventListener(n,function(){say('VV.'+n+' '+Math.round(visualViewport.height)+'+'+Math.round(visualViewport.offsetTop))})});
var st=function(){return 'hasFocus='+document.hasFocus()+' h='+innerHeight+' ae='+((document.activeElement||{}).id||(document.activeElement||{}).tagName)},s0='';
setInterval(function(){var s=st();if(s!==s0){s0=s;say('S '+s)}},50);
var r1=performance.now();(function f(){requestAnimationFrame(function(t){var d=t-r1;r1=t;if(d>45)say('RAF '+Math.round(d));f()})})();
var t1=performance.now(),ch=new MessageChannel();ch.port1.onmessage=function(){var n=performance.now(),d=n-t1;t1=n;if(d>30)say('LOOP '+Math.round(d));setTimeout(function(){t1=performance.now();ch.port2.postMessage(0)},4)};ch.port2.postMessage(0);
function hold(){var e=document.getElementById(M);if(M==='sel'){var r=document.createRange();r.selectNodeContents(document.getElementById('txt'));var g=getSelection();g.removeAllRanges();g.addRange(r)}else if(e)e.focus({preventScroll:true});say('HOLD '+st())}
