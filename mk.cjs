const fs=require('fs'),Q=process.argv[2];let h=fs.readFileSync(Q+'index.html','utf8');
const r=(a,b)=>{if(h.split(a).length!==2)throw a;h=h.replace(a,()=>b)};
h=h.replace(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/,'http://127.0.0.1:8000/app.html');r('/^https:\\/\\/[a-z0-9-]+-script\\.googleusercontent\\.com$/','/^http:\\/\\/127\\.0\\.0\\.1:8000$/');
h=h.replace(/\/\*[\s\S]*?\*\//g,"");h=h.replace(/<!--[\s\S]*?-->/g,'');fs.writeFileSync('site/q/index.html',h);fs.copyFileSync(Q+'guide.js','site/q/guide.js');fs.copyFileSync(Q+'jsqr.js','site/q/jsqr.js');
fs.writeFileSync('site/app.html',`<!doctype html><html lang="ko"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font:20px sans-serif;background:#fff"><h1 id="t">기다림</h1><script>
var up=0,say=function(x){document.getElementById('t').textContent=x},post=function(m){m.tfcam=1;top.postMessage(m,'http://localhost:8000')},n=+(new URLSearchParams(location.search).get('n')||0);
addEventListener('message',function(e){var m=e.data;if(!m||m.tfcam!==1)return;if(m.op==='ready'&&!up){up=1;say('물음 gd '+m.gd);navigator.geolocation.getCurrentPosition(function(){say('위치 읽음 '+n)},function(e){say('거절 '+e.code+' '+n);if(e.code===1)post({op:'guide',on:true,url:'http://localhost:8000/q/?scan=1&n='+(n+1)})},{enableHighAccuracy:true,timeout:20000,maximumAge:0})}
if(m.op==='guide'&&m.s==='again')setTimeout(function(){post({op:'go'})},200)});
[0,300,900].forEach(function(t){setTimeout(function(){if(!up)post({op:'hello'})},t)});</script></body></html>`);
