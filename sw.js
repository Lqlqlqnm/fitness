/* 静态资源有改动时同步更新版本；不缓存第三方请求或任何健康记录。 */
'use strict';
const VERSION = '20261229-7';
const PREFIX = 'fitness-offline:' + encodeURIComponent(self.registration.scope) + ':';
const CACHE = PREFIX + VERSION;
const ASSETS = [
  './index.html', './动作手册.html', './manifest.webmanifest',
  './assets/style.css', './assets/editorial.css', './assets/data.js', './assets/core.js', './assets/menu.js', './assets/journey.js', './assets/app.js', './assets/offline.js',
  './img/icons/icon-192.png', './img/icons/icon-512.png', './img/icons/apple-touch-icon.png',
  './img/keyframes/birddog-action.jpg',
  './img/keyframes/birddog-start.jpg',
  './img/keyframes/calf-action.jpg',
  './img/keyframes/calf-start.jpg',
  './img/keyframes/climber-action.jpg',
  './img/keyframes/climber-start.jpg',
  './img/keyframes/crunch-action.jpg',
  './img/keyframes/crunch-start.jpg',
  './img/keyframes/curl-action.jpg',
  './img/keyframes/curl-start.jpg',
  './img/keyframes/deadbug-action.jpg',
  './img/keyframes/deadbug-start.jpg',
  './img/keyframes/facepull-action.jpg',
  './img/keyframes/facepull-start.jpg',
  './img/keyframes/highknees-action.jpg',
  './img/keyframes/highknees-start.jpg',
  './img/keyframes/lateral-action.jpg',
  './img/keyframes/lateral-start.jpg',
  './img/keyframes/legraise-action.jpg',
  './img/keyframes/legraise-start.jpg',
  './img/keyframes/lunge-action.jpg',
  './img/keyframes/lunge-start.jpg',
  './img/keyframes/plank-action.jpg',
  './img/keyframes/plank-start.jpg',
  './img/keyframes/press-action.jpg',
  './img/keyframes/press-start.jpg',
  './img/keyframes/pulldown-action.jpg',
  './img/keyframes/pulldown-start.jpg',
  './img/keyframes/pushup-action.jpg',
  './img/keyframes/pushup-start.jpg',
  './img/keyframes/rdl-action.jpg',
  './img/keyframes/rdl-start.jpg',
  './img/keyframes/row-action.jpg',
  './img/keyframes/row-start.jpg',
  './img/keyframes/sidewalk-action.jpg',
  './img/keyframes/sidewalk-start.jpg',
  './img/keyframes/split-action.jpg',
  './img/keyframes/split-start.jpg',
  './img/keyframes/squat-action.jpg',
  './img/keyframes/squat-start.jpg',
  './img/keyframes/triceps-action.jpg',
  './img/keyframes/triceps-start.jpg',
  './img/keyframes/twist-action.jpg',
  './img/keyframes/twist-start.jpg',
  './img/keyframes/vacuum-action.jpg',
  './img/keyframes/vacuum-start.jpg'
].map(path=>new URL(path,self.registration.scope).href);
const HOME = new URL('./index.html',self.registration.scope).href;
const ROOT = new URL('./',self.registration.scope).href;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})));})());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(name=>name.startsWith(PREFIX)&&name!==CACHE).map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  url.search='';url.hash='';
  const key=url.href===ROOT?HOME:url.href;
  if(!ASSETS.includes(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE),saved=await cache.match(key);
    // 已安装版本固定使用同一批文件，避免更新半途混用脚本。
    if(saved)return saved;
    return fetch(event.request);
  })());
});
self.addEventListener('message',event=>{
  if(!['FITNESS_STATUS','FITNESS_REPAIR'].includes(event.data?.type)||!event.ports?.[0])return;
  event.waitUntil((async()=>{
    try{
      const cache=await caches.open(CACHE);
      if(event.data.type==='FITNESS_REPAIR'){const missing=[];for(const url of ASSETS)if(!await cache.match(url))missing.push(new Request(url,{cache:'reload'}));if(missing.length)await cache.addAll(missing);}
      const keys=await cache.keys(),urls=new Set(keys.map(request=>request.url));
      event.ports[0].postMessage({ready:ASSETS.every(url=>urls.has(url)),version:VERSION,assets:ASSETS.length});
    }catch(e){event.ports[0].postMessage({ready:false});}
  })());
});
