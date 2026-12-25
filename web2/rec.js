// 신호 재기 2판. 줄 = 시각(ms) 어디 종류 값. R = 그리기 간격 전부, P = 권한 물음 왕복(화면 껍데기 쪽 일손), L = 이 화면 안 일손이 밀린 것, E = 온갖 이벤트, S = 값이 바뀐 것
var W=window.top===window?'top':'frame',B=[],T0=performance.timeOrigin,N=function(){return performance.now()},Q=new URLSearchParams(location.search);
function say(k,v,t){B.push((T0+(t||N())).toFixed(1)+' '+W+' '+k+' '+v)}
setInterval(function(){if(B.length){var b=B.join('\n');B=[];fetch('/log',{method:'POST',body:b}).catch(function(){})}},900);
var clk=document.getElementById('clk'),r=N();
(function fr(){requestAnimationFrame(function(){var t=N();say('R',(t-r).toFixed(1),t);r=t;clk.textContent=String(Math.floor(T0+t)%1000000);fr()})})();
(function pq(){var t=N();if(!navigator.permissions)return say('P','none');navigator.permissions.query({name:'geolocation'}).then(function(s){say('P',(N()-t).toFixed(1)+' '+s.state,t);setTimeout(pq,8)},function(e){say('P','err '+e.name,t)})})();
var l=N(),ch=new MessageChannel();ch.port1.onmessage=function(){var n=N();if(n-l>12)say('L',(n-l).toFixed(1),l);l=n;setTimeout(function(){ch.port2.postMessage(0)},2)};ch.port2.postMessage(0);
var seen={},skip={pointermove:1,mousemove:1,touchmove:1};
[[window,'W'],[document,'D'],[window.visualViewport,'V'],[screen.orientation,'O'],[navigator.mediaDevices,'M'],[navigator.mediaSession,'MS'],[window.navigation,'NV']].forEach(function(a){var o=a[0];if(!o)return;var n={};for(var k in o)if(/^on/.test(k))n[k.slice(2)]=1;for(var j in HTMLElement.prototype)if(a[1]=='D'&&/^on/.test(j))n[j.slice(2)]=1;
 ['focusin','focusout','DOMActivate','selectionchange','webkitvisibilitychange','webkitmouseforcechanged'].forEach(function(x){if(a[1]=='D')n[x]=1});
 Object.keys(n).forEach(function(k){if(skip[k])return;try{o.addEventListener(k,function(e){say('E',a[1]+'.'+k+(e.clientX!=null?' '+Math.round(e.clientX)+','+Math.round(e.clientY):''))},true)}catch(_){}})});
var mq=['(prefers-color-scheme:dark)','(prefers-reduced-motion:reduce)','(prefers-reduced-transparency:reduce)','(prefers-contrast:more)','(inverted-colors:inverted)','(dynamic-range:high)','(hover:hover)','(pointer:coarse)','(orientation:portrait)','(display-mode:browser)','(color-gamut:p3)'];
var env=['top','right','bottom','left'].map(function(s){var d=document.createElement('div');d.style.cssText='position:fixed;visibility:hidden;width:1px;height:env(safe-area-inset-'+s+')';document.body.appendChild(d);return d}).concat(['100svh','100lvh','100dvh','100vh','100%'].map(function(h){var d=document.createElement('div');d.style.cssText='position:fixed;visibility:hidden;width:1px;top:0;height:'+h;document.body.appendChild(d);return d}));
var col=['AccentColor','Highlight','-apple-system-blue','-apple-system-label','-apple-system-background','Canvas'].map(function(c){var d=document.createElement('i');d.style.color=c;document.body.appendChild(d);return d}),was={};
function chk(k,v){v=String(v);if(was[k]!==v){was[k]=v;say('S',k+'='+v)}}
setInterval(function(){chk('focus',document.hasFocus());chk('vis',document.visibilityState);chk('ae',(document.activeElement||{}).id||(document.activeElement||{}).tagName);chk('in',innerWidth+'x'+innerHeight+' o'+outerWidth+'x'+outerHeight+' s'+screen.availWidth+'x'+screen.availHeight+' xy'+screenX+','+screenY+' dpr'+devicePixelRatio);
 if(window.visualViewport)chk('vv',[visualViewport.width,visualViewport.height,visualViewport.offsetTop,visualViewport.pageTop,visualViewport.scale].join());
 chk('mq',mq.map(function(m){return matchMedia(m).matches?1:0}).join(''));chk('env',env.map(function(d){return d.getBoundingClientRect().height}).join());chk('col',col.map(function(d){return getComputedStyle(d).color}).join(';'));chk('ua',navigator.userActivation?navigator.userActivation.isActive+'/'+navigator.userActivation.hasBeenActive:'-');chk('sy',scrollY+' '+history.length+' '+navigator.onLine)},60);
if(Q.get('hold')&&W==='top')document.addEventListener('click',function(){document.getElementById('btn').focus({preventScroll:true})});
