(() => {
'use strict';
const APP_VERSION='0.5.7',INTERVAL=30000,modal=document.getElementById('updateModal'),message=document.getElementById('updateMessage'),later=document.getElementById('laterUpdateButton'),apply=document.getElementById('applyUpdateButton');
let registration=null,checking=false,found=null,dismissedVersion=null;
function newer(a,b){const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0;}return false;}
async function check(){if(checking)return null;checking=true;let hasUpdate=false;try{const r=await fetch('./version.json?check='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('version fetch');const data=await r.json();if(data.version&&newer(data.version,APP_VERSION)&&data.version!==dismissedVersion){found=data.version;hasUpdate=true;message.textContent='Version '+found+' is available. Install the update to get the latest Murkoff session.';modal.classList.remove('hidden');}if(registration)await registration.update();return hasUpdate;}catch(_){return null;}finally{checking=false;}}
later.addEventListener('click',()=>{dismissedVersion=found;modal.classList.add('hidden');});
apply.addEventListener('click',async()=>{apply.disabled=true;apply.textContent='INSTALLING UPDATE …';try{if(registration){await registration.update();if(registration.waiting)registration.waiting.postMessage({type:'SKIP_WAITING'});else if(registration.installing){await new Promise(resolve=>{const w=registration.installing;w.addEventListener('statechange',()=>{if(w.state==='installed')resolve();});setTimeout(resolve,14000);});registration.waiting?.postMessage({type:'SKIP_WAITING'});}}}catch(_){}setTimeout(()=>location.reload(),800);});
if('serviceWorker'in navigator){navigator.serviceWorker.register('./service-worker.js').then(r=>{registration=r;check();setInterval(check,INTERVAL);}).catch(()=>{});navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!sessionStorage.getItem('murkoffUpdated')){sessionStorage.setItem('murkoffUpdated','1');location.reload();}});}
window.checkMurkoffUpdate=check;
window.addEventListener('load',check);
})();