importScripts('./offline-assets.js');

const prefix='ck-ipad-offline-';
const cacheName=prefix+GAME_ASSETS.version;
const scope=self.registration.scope;
const urlFor=file=>new URL(file,scope).href;
const indexURL=urlFor('index.html');
const completeURL=urlFor('.offline-ready');
const assets=new Set(GAME_ASSETS.files.map(urlFor));
let saving;

async function hasPreviousSave(){
  for(const key of await caches.keys()){
    if(!key.startsWith(prefix)||key===cacheName)continue;
    const cache=await caches.open(key);
    // The last bundled asset also recognizes complete saves from older workers.
    if(await cache.match(completeURL)||
      (await cache.match(indexURL)&&await cache.match(urlFor('voices/welcome.wav'))))return true;
  }
  return false;
}

self.addEventListener('install',event=>event.waitUntil((async()=>{
  if(await hasPreviousSave())await saveGame();
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  await pruneOldSaves().catch(()=>{});
})()));
self.addEventListener('message',event=>{
  if(event.data!=='download-game'||!event.ports[0])return;
  saving??=saveGame().finally(()=>{saving=undefined});
  event.waitUntil(saving.then(async()=>{
    await pruneOldSaves().catch(()=>{});
    event.ports[0].postMessage({saved:true});
  },()=>event.ports[0].postMessage({saved:false})));
});

async function saveGame(){
  const cache=await caches.open(cacheName);
  if(await cache.match(completeURL))return;
  try{
    const files=[...assets];
    for(let i=0;i<files.length;i+=6){
      await cache.addAll(files.slice(i,i+6).map(url=>new Request(url,{cache:'reload'})));
    }
    await cache.put(completeURL,new Response(GAME_ASSETS.version));
  }catch(error){
    await caches.delete(cacheName);
    throw error;
  }
}

async function pruneOldSaves(){
  const cache=await caches.open(cacheName);
  if(!await cache.match(completeURL))return;
  for(const key of await caches.keys()){
    if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
  }
}

async function rangeResponse(response,range){
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!match||(!match[1]&&!match[2]))return null;
  const blob=await response.blob();
  const start=match[1]?Number(match[1]):Math.max(0,blob.size-Number(match[2]));
  const end=match[1]&&match[2]?Math.min(blob.size-1,Number(match[2])):blob.size-1;
  if(start>end||start>=blob.size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}});
  const part=blob.slice(start,end+1);
  return new Response(part,{status:206,headers:{
    'Content-Type':response.headers.get('Content-Type')||'application/octet-stream',
    'Content-Range':`bytes ${start}-${end}/${blob.size}`,
    'Content-Length':part.size,'Accept-Ranges':'bytes',
  }});
}

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  const scopedHome=url.origin===new URL(scope).origin&&url.pathname===new URL(scope).pathname;
  if(!scopedHome&&!assets.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    if(!await cache.match(completeURL))return fetch(request);
    const cached=await cache.match(scopedHome?indexURL:url.href);
    if(!cached)return fetch(request);
    const range=request.headers.get('Range');
    return range ? await rangeResponse(cached,range)??fetch(request) : cached;
  })());
});
