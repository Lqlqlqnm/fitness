/* 只缓存静态页面和图片；训练记录仍由 app.js 保存在本机。 */
(() => {
  'use strict';
  let registration, installPrompt, checking, pollId;
  const workerURL=new URL('../sw.js',document.currentScript?.src||new URL('assets/offline.js',location.href));
  const status = {ready:false, state:'preparing', text:'正在准备离线资源，请保持联网…'};
  const api = window.FitnessOffline = {status, canInstall:false, retry:prepare, install};
  function update(text, ready=false, state='unavailable') {
    status.text=text;status.ready=ready;status.state=state;
    const el=document.getElementById('offline-status');
    if(el){el.textContent=text;el.dataset.ready=String(ready);el.parentElement.dataset.offlineState=state;}
    window.dispatchEvent(new Event('fitness-offline-change'));
  }
  function workerStatus(worker, repair=false) {
    return new Promise(resolve=>{
      const channel=new MessageChannel();
      const timer=setTimeout(()=>{channel.port1.close();resolve(null);},4000);
      channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data);};
      try{worker.postMessage({type:repair?'FITNESS_REPAIR':'FITNESS_STATUS'},[channel.port2]);}
      catch(e){clearTimeout(timer);channel.port1.close();resolve(null);}
    });
  }
  async function check() {
    if(!registration)return;
    const worker=registration.active;
    const info=worker?await workerStatus(worker):null;
    if(info?.ready){
      const controlled=!!navigator.serviceWorker.controller;
      if(!controlled){update('离线资源已备好，请联网刷新一次后再断网',false,'refresh');return;}
      clearInterval(pollId);
      update((navigator.onLine?'离线已就绪 · 记录只存本机':'当前离线 · 记录只存本机')+(registration.waiting?' · 有新版，结束后关闭全部页面再打开更新':''),true,registration.waiting?'update':'ready');
    }else if(registration.installing){update('正在准备离线资源，请保持联网…',false,'preparing');}
    else{update('离线尚未就绪，请联网后重新检查');}
  }
  function watch(worker) {
    if(!worker)return;
    worker.addEventListener('statechange',()=>{
      if(worker.state==='redundant'&&!registration.active)update('离线准备失败，请联网后重试');
      else check();
    });
  }
  async function prepare(repair=true) {
    if(checking)return checking;
    if(!['http:','https:'].includes(location.protocol)||!window.isSecureContext||!('serviceWorker' in navigator)){
      update('此入口暂不支持离线；请通过 HTTPS 正式网址打开',false,'unsupported');return;
    }
    checking=(async()=>{
      try{
        // 已安装时复用本作用域的注册；离线重开不强制重新请求脚本。
        const scope=new URL('./',workerURL).href;
        const existing=await navigator.serviceWorker.getRegistration(scope);
        registration=existing?.scope===scope&&existing.active?.scriptURL===workerURL.href
          ?existing:await navigator.serviceWorker.register(workerURL,{updateViaCache:'none'});
        watch(registration.installing);
        registration.addEventListener('updatefound',()=>watch(registration.installing));
        clearInterval(pollId);pollId=setInterval(check,2000);
        setTimeout(()=>clearInterval(pollId),60000);
        if(repair&&registration.active)await workerStatus(registration.active,true);
        await check();
        // 新版本等待所有页面关闭后接管，不在训练中自动刷新或强制更新。
        // 导航时浏览器自行检查更新，手动重试时再主动检查一次。
        if(repair&&navigator.onLine)registration.update().catch(()=>{});
      }catch(e){update('离线准备未完成，请联网后重新检查');}
    })();
    try{await checking;}finally{checking=null;}
  }
  async function install() {
    if(!installPrompt)return;
    const prompt=installPrompt;installPrompt=null;api.canInstall=false;
    try{await prompt.prompt();await prompt.userChoice;}catch(e){/* 可继续从浏览器菜单添加。 */}
    window.dispatchEvent(new Event('fitness-offline-change'));
  }
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;api.canInstall=true;window.dispatchEvent(new Event('fitness-offline-change'));});
  window.addEventListener('appinstalled',()=>{installPrompt=null;api.canInstall=false;check();});
  if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('controllerchange',check);
  window.addEventListener('online',check);window.addEventListener('offline',check);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
  prepare(false);
})();
