(() => {
'use strict';
const APP_VERSION='0.5.8',INTERVAL=30000;
const modal=document.getElementById('updateModal');
const message=document.getElementById('updateMessage');
const later=document.getElementById('laterUpdateButton');
const apply=document.getElementById('applyUpdateButton');
let registration=null,checking=false,found=null,dismissedVersion=null,applying=false;

function newer(a,b){
 const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);
 for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0;}
 return false;
}
function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms));}

const currentUrl=new URL(location.href);
if(currentUrl.searchParams.has('update')){
 currentUrl.searchParams.delete('update');
 currentUrl.searchParams.delete('_');
 history.replaceState(null,'',currentUrl.href);
}

async function check(){
 if(checking)return null;
 checking=true;
 try{
  const response=await fetch('./version.json?check='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error('Version check failed: '+response.status);
  const data=await response.json();
  if(data.version&&newer(data.version,APP_VERSION)&&data.version!==dismissedVersion){
   found=data.version;
   message.textContent='Version '+found+' is available. Install the update to get the latest Murkoff session.';
   modal.classList.remove('hidden');
   return true;
  }
  if(registration)registration.update().catch(()=>{});
  return false;
 }catch(error){
  console.warn('Murkoff update check failed.',error);
  return null;
 }finally{checking=false;}
}

later.addEventListener('click',()=>{
 dismissedVersion=found;
 modal.classList.add('hidden');
});

apply.addEventListener('click',async()=>{
 if(applying)return;
 applying=true;
 apply.disabled=true;
 apply.textContent='INSTALLING UPDATE …';
 message.textContent='Preparing the latest Murkoff session. Please keep the app open.';
 try{
  if('serviceWorker'in navigator){
   try{
    registration=registration||await navigator.serviceWorker.getRegistration();
    if(!registration)registration=await navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'});
    await Promise.race([registration.update().catch(()=>null),wait(5000)]);
   }catch(error){console.warn('Service worker update check deferred to the fresh-load fallback.',error);}
  }

  // Remove only this game's caches. Other GitHub Pages projects on this origin are untouched.
  if('caches'in window){
   const keys=await caches.keys();
   await Promise.all(keys.filter(key=>key.startsWith('murkoff-arm-wrestling-')).map(key=>caches.delete(key)));
  }

  // The unique navigation URL bypasses the old cache-first app shell.
  // Versioned CSS/JS URLs in index.html also bypass previously cached scripts.
  const refreshUrl=new URL('./',location.href);
  refreshUrl.searchParams.set('update',found||APP_VERSION);
  refreshUrl.searchParams.set('_',String(Date.now()));
  location.replace(refreshUrl.href);
 }catch(error){
  console.error('Murkoff update installation failed.',error);
  message.textContent='UPDATE FAILED. Please check your connection and try again.';
  apply.disabled=false;
  apply.textContent='UPDATE NOW';
  applying=false;
 }
});

if('serviceWorker'in navigator){
 navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'})
  .then(reg=>{
   registration=reg;
   check();
   setInterval(check,INTERVAL);
  })
  .catch(error=>console.warn('Service worker registration failed.',error));

 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  const key='murkoff-controller-reload-version';
  if(sessionStorage.getItem(key)!==APP_VERSION){
   sessionStorage.setItem(key,APP_VERSION);
   location.reload();
  }
 });
}
window.checkMurkoffUpdate=check;
window.addEventListener('load',check);
})();