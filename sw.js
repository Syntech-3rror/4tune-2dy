// 앱 화면과 시세 data.json은 캐시해 두고(오프라인에서도 열림), 항상 네트워크 먼저 받는다. 3초 안에 안 오면 캐시로.
const V='4tune-2dy-v40';
const SHELL=['./','index.html','style.css','strategy.js','budget.js','home.js','data.json','manifest.webmanifest','icons/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return; // 구글시트 요청은 캐시하지 않음
  const net=fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r});
  const late=new Promise(res=>setTimeout(()=>caches.match(e.request,{ignoreSearch:true}).then(c=>c&&res(c)),3000));
  e.respondWith(Promise.race([net,late]).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
