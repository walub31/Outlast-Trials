(() => {
'use strict';
const VERSION='0.8.1';
const subjects=[
{id:'coyle',name:'Sergeant Leland Coyle',short:'COYLE',tag:'THE POLICEMAN',description:'A corrupt police sergeant in a worn uniform and cap, with his signature electric cattle prod.',strength:66,skill:46,portrait:'./assets/characters/coyle.webp'},
{id:'gooseberry',name:'Mother Gooseberry',short:'GOOSEBERRY',tag:'THE DOCTOR',description:'Phyllis Futterman, the unsettling television host, with Doctor Futterman at her side.',strength:73,skill:58,portrait:'./assets/characters/gooseberry.webp'},
{id:'franco',name:'Franco Barbi',short:'FRANCO',tag:'IL BAMBINO',description:'A violent gangster in a pale pinstripe suit, purple shirt and unsettling childlike persona.',strength:79,skill:68,portrait:'./assets/characters/franco.webp'},
{id:'kress',name:'Otto & Arora Kress',short:'KRESS TWINS',tag:'THE TWINS',description:'The conjoined twins: two faces, one terrifying opponent.',strength:82,skill:74,portrait:'./assets/characters/kress.webp'},
{id:'liliya',name:'Liliya Bogomolova',short:'LILIYA',tag:'THE DOLL',description:'A pale, unsettling figure with wild hair and a severe, haunted expression.',strength:76,skill:70,portrait:'./assets/characters/liliya.webp'},
{id:'whitehorn',name:'Prescott Whitehorn',short:'WHITEHORN',tag:'THE GENERAL',description:'A towering, intimidating Prime Asset with a commanding military presence.',strength:88,skill:82,portrait:'./assets/characters/whitehorn.webp'}];
const $=id=>document.getElementById(id),screens=['homeScreen','charactersScreen','multiplayerScreen','matchScreen','resultScreen'];
const state={selected:'coyle',onlineFighter:'coyle',mode:'solo',round:1,rounds:1,playerScore:50,enemyScore:50,combo:0,angle:0,targetAngle:270,raf:null,running:false,paused:false,resolved:false,wins:0,losses:0,online:null,activeOpponent:null,armProgress:0,pushing:false,remotePushing:false,lastTick:0,lastSync:0,matchStartedAt:0,nextRivalCheck:0};
try{const d=JSON.parse(localStorage.getItem('murkoffArmWrestling')||'{}');state.wins=Number(d.wins)||0;state.losses=Number(d.losses)||0;}catch(_){}
const subject=()=>subjects.find(s=>s.id===state.selected)||subjects[0];
const onlineFighter=()=>subjects.find(s=>s.id===state.onlineFighter)||subjects[0];
const localFighter={id:'reagent',name:'REAGENT',short:'YOU',tag:'THE REAGENT',strength:50,skill:50,portrait:'./assets/characters/reagent.svg'};
const showScreen=id=>screens.forEach(x=>$(x).classList.toggle('hidden',x!==id));
const toast=m=>{const el=$('toast');el.textContent=m;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2300);};
const save=()=>{try{localStorage.setItem('murkoffArmWrestling',JSON.stringify({wins:state.wins,losses:state.losses}));}catch(_){}};
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderRoster(){
 $('opponentGrid').innerHTML=subjects.map(s=>'<button class="opponent-card '+(state.selected===s.id?'selected':'')+'" data-subject="'+s.id+'" aria-pressed="'+(state.selected===s.id)+'"><div class="portrait"><img src="'+s.portrait+'" alt="'+safe(s.name)+'"></div><span class="card-info"><strong class="card-name">'+safe(s.name.replace('Sergeant ',''))+'</strong><span class="card-role">'+s.tag+'</span><span class="difficulty"><span style="width:'+s.strength+'%"></span></span></span></button>').join('');
 $('opponentGrid').querySelectorAll('[data-subject]').forEach(b=>b.addEventListener('click',()=>{state.selected=b.dataset.subject;renderRoster();if(state.online?.connected)send({type:'hello',id:state.online.localId,name:$('playerName').value.trim().slice(0,18)||'REAGENT',character:state.selected});}));
 const s=subject();$('selectedPortrait').src=s.portrait;$('selectedPortrait').alt=s.name;$('selectedName').textContent=s.name.toUpperCase();$('selectedDescription').textContent=s.description;
 $('selectedRating').innerHTML='STRENGTH<br><b>'+s.strength+'</b>';$('rosterCount').textContent='06 PRIME ASSETS · '+s.short;
}
function renderOnlineFighter(){
 const s=onlineFighter();$('onlineCharacterSelect').value=s.id;$('onlineFighterPortrait').src=s.portrait;$('onlineFighterPortrait').alt=s.name;$('onlineFighterName').textContent=s.name.toUpperCase();$('onlineFighterRole').textContent=s.tag;
}
function showArenaCharacters(player,enemy){
 $('playerTagLabel').textContent=player.tag||'REAGENT';$('playerTagName').textContent=player.short||player.name||'YOU';
 $('enemyTagLabel').textContent=enemy.tag||'PRIME ASSET';$('enemyShortName').textContent=enemy.short||enemy.name||'RIVAL';
 $('arenaPlayerArt').src=player.portrait;$('arenaEnemyArt').src=enemy.portrait;
 $('playerPortrait').src=player.portrait;$('playerPortrait').alt=player.name||player.short;$('playerPortraitName').textContent=player.short||player.name;
 $('enemyPortrait').src=enemy.portrait;$('enemyPortrait').alt=enemy.name||enemy.short;$('enemyPortraitName').textContent=enemy.short||enemy.name;
}
function setMode(m){state.mode=m;}


function scrollToHomeSection(id){
 const target=$(id);if(!target)return;
 target.scrollIntoView({behavior:document.documentElement.classList.contains('reduce-motion')?'auto':'smooth',block:'center'});
}
let menuSettings={reducedMotion:false};
try{menuSettings={...menuSettings,...JSON.parse(localStorage.getItem('murkoffMenuSettings')||'{}')};}catch(_){}
function applyMenuSettings(){
 document.documentElement.classList.toggle('reduce-motion',!!menuSettings.reducedMotion);
 $('reducedMotionButton').setAttribute('aria-pressed',String(!!menuSettings.reducedMotion));
 $('motionStatus').textContent=menuSettings.reducedMotion?'ON':'OFF';
}

function stopLoop(){state.running=false;if(state.raf)cancelAnimationFrame(state.raf);state.raf=null;}
function closePeer(){
 stopLoop();if(state.online?.pc){try{state.online.dc?.close();state.online.pc.close();}catch(_){}}
 state.online=null;state.remotePushing=false;state.pushing=false;$('createRoomButton').disabled=false;$('prepareAnswerButton').disabled=false;$('onlineStartButton').classList.add('hidden');$('hostStep').classList.add('hidden');$('guestStep').classList.add('hidden');$('answerBlock').classList.add('hidden');
 ['offerCodeOutput','answerCodeInput','offerCodeInput','answerCodeOutput'].forEach(id=>$(id).value='');$('connectionLabel').textContent='FACILITY ONLINE';
}
function localArmProgress(){return state.mode==='online'&&state.online?.role==='guest'?-state.armProgress:state.armProgress;}
function updateScores(){
 const p=Math.max(0,Math.min(100,Math.round(50+localArmProgress()/2)));state.playerScore=p;state.enemyScore=100-p;
 $('playerScore').textContent=String(p);$('enemyScore').textContent=String(100-p);$('strengthFill').style.width=p+'%';
}

function clamp(v,min,max){return Math.max(min,Math.min(max,v));}
function impact(){const a=$('arena');a.classList.remove('shake');void a.offsetWidth;a.classList.add('shake');const i=$('impactRing');i.classList.remove('hit');void i.offsetWidth;i.classList.add('hit');}
function animateClash(progress){
 const lead=clamp(progress/100,-1,1),tilt=lead*35,arena=$('arena');
 arena.style.setProperty('--left-arm-rotation',(-tilt*.62)+'deg');arena.style.setProperty('--right-arm-rotation',(tilt*.62)+'deg');
 arena.style.setProperty('--grip-tilt',tilt+'deg');arena.style.setProperty('--player-lean',(-lead*4)+'deg');arena.style.setProperty('--enemy-lean',(lead*4)+'deg');
 arena.classList.remove('push-left','push-right','push-even');arena.classList.add(lead>.08?'push-right':lead<-.08?'push-left':'push-even');
}
function updateArmVisual(){
 const p=localArmProgress();animateClash(p);updateScores();
 $('arenaStatus').textContent=p>8?'PLAYER ADVANTAGE':p< -8?'RIVAL ADVANTAGE':'MATCH EVEN';
 if(p>55)$('timingTitle').textContent='You are taking control.';else if(p< -55)$('timingTitle').textContent='The rival is taking control.';else $('timingTitle').textContent='Watch the pointer.';
}
function stopArmLoop(){state.running=false;if(state.raf)cancelAnimationFrame(state.raf);state.raf=null;}
const HIT_ZONES=[
 {start:34,end:58,points:5,label:'GOOD',color:'green'},
 {start:119,end:134,points:9,label:'GREAT',color:'red'},
 {start:211,end:219,points:16,label:'PERFECT',color:'white'},
 {start:300,end:320,points:6,label:'GOOD',color:'green'}
];
function currentNeedleAngle(now){const elapsed=Math.max(0,now-state.matchStartedAt),speed=205+Math.min(state.combo,10)*17;return (elapsed*speed/1000)%360;}
function zoneAt(angle){
 for(const zone of HIT_ZONES){let a=(angle-zone.start+360)%360;if(a<((zone.end-zone.start+360)%360))return zone;}
 return null;
}
function armFightTick(now){
 if(!state.running||state.resolved)return;
 const angle=currentNeedleAngle(now);
 $('dialNeedle').style.transform='rotate('+angle+'deg)';
 if(state.mode==='solo'){
  if(now>=state.nextRivalCheck){
   const rival=state.activeOpponent||subjects[0],chance=.56+rival.skill/260;
   const hit=Math.random()<chance,points=hit?Math.round(4+rival.strength/18+Math.random()*3):0;
   if(hit){state.armProgress=clamp(state.armProgress-points,-100,100);$('lastHitLabel').textContent='RIVAL HIT';$('roundFeedback').textContent=(rival.short||'RIVAL')+' LANDED A HIT · -'+points;}
   state.nextRivalCheck=now+Math.max(650,1450-rival.skill*5)+Math.random()*450;
   updateArmVisual();
  }
 }else if(state.online?.role==='host'&&now-state.lastSync>120){
  state.lastSync=now;send({type:'armState',progress:state.armProgress});
 }
 if(state.mode!=='online'||state.online?.role==='host'){
  if(state.armProgress>=100){if(state.mode==='online')send({type:'matchEnd',winner:'host'});finishArmFight(true,false);return;}
  if(state.armProgress<=-100){if(state.mode==='online')send({type:'matchEnd',winner:'guest'});finishArmFight(false,false);return;}
 }
 state.raf=requestAnimationFrame(armFightTick);
}
function startArmLoop(){state.running=true;state.lastTick=performance.now();state.raf=requestAnimationFrame(armFightTick);}
function startArmFight(){
 stopArmLoop();state.resolved=false;state.paused=false;state.armProgress=0;state.pushing=false;state.remotePushing=false;state.lastSync=0;
 state.combo=0;state.matchStartedAt=performance.now();state.nextRivalCheck=state.matchStartedAt+1050;
 $('arena').style.setProperty('--left-arm-rotation','0deg');$('arena').style.setProperty('--right-arm-rotation','0deg');$('arena').style.setProperty('--grip-tilt','0deg');
 $('tapButton').disabled=false;$('tapButton').classList.remove('hidden');$('tapButton').querySelector('span').textContent='PRESS!';$('tapButton').querySelector('small').textContent='TIMED PRESS · NOT HOLD';
 $('roundLabel').textContent='LIVE MATCH';$('arenaStatus').textContent='GRIP READY';$('phaseLabel').textContent='TIMING SKILL CHECK';
 $('timingTitle').textContent='Watch the pointer.';$('timingHint').textContent='Press when the pointer enters a colored segment. Red and white zones give the strongest push.';
 $('comboCount').textContent='x0';$('lastHitLabel').textContent='READY';$('roundFeedback').textContent='WAIT FOR THE POINTER · ONE PRESS PER ATTEMPT.';
 $('dialNeedle').style.transform='rotate(0deg)';updateArmVisual();startArmLoop();
}
function registerSkillCheck(){
 if(!state.running||state.resolved)return;
 const angle=currentNeedleAngle(performance.now()),zone=zoneAt(angle);
 if(zone){
  state.combo++;const points=zone.points+Math.min(8,state.combo-1);
  $('lastHitLabel').textContent=zone.label;$('comboCount').textContent='x'+state.combo;
  $('roundFeedback').textContent=zone.label+' HIT · +'+points+' PRESSURE';
  impact();
  if(state.mode==='solo'){state.armProgress=clamp(state.armProgress+points,-100,100);updateArmVisual();}
  else if(state.online?.role==='host'){state.armProgress=clamp(state.armProgress+points,-100,100);send({type:'armState',progress:state.armProgress});updateArmVisual();}
  else if(state.online?.role==='guest'){send({type:'skillHit',points});}
 }else{
  state.combo=0;$('comboCount').textContent='x0';$('lastHitLabel').textContent='MISS';
  $('roundFeedback').textContent='MISSED · COMBO RESET';
  if(state.mode==='online'&&state.online?.role==='guest')send({type:'skillMiss'});
 }
}

function startSolo(){
 closePeer();state.mode='solo';state.round=1;state.playerScore=50;state.enemyScore=50;state.combo=0;state.activeOpponent=subject();
 const me={...localFighter},them={...state.activeOpponent};
 showArenaCharacters(me,them);$('matchEyebrow').textContent='RECREATION ROOM / SOLO THERAPY';$('pressureOpponentLabel').textContent='RIVAL PUSH';showScreen('matchScreen');startArmFight();
}
function finishResult(online,localWon){
 stopArmLoop();const won=typeof localWon==='boolean'?localWon:localArmProgress()>=0;if(won)state.wins++;else state.losses++;save();
 $('resultStamp').textContent=won?(online?'RIVAL DEFEATED':'SUBJECT DEFEATED'):(online?'RIVAL WINS':'SUBJECT REPORT · LOSS');
 $('resultTitle').innerHTML=won?'YOU<br><em>WIN.</em>':'YOU WERE<br><em>DEFEATED.</em>';
 const enemy=online?(state.online?.remote?.name||'YOUR OPPONENT'):(state.activeOpponent?.name||'YOUR OPPONENT');
 $('resultDescription').textContent=online?(won?'You won the live arm-wrestling duel against '+enemy+'. Murkoff has saved your result.':enemy+' forced your arm down. The session is over.'):(won?enemy+' could not hold the table. Murkoff has recorded your result.':enemy+' forced your arm down. Report for another session when ready.');
 state.playerScore=won?100:0;state.enemyScore=won?0:100;$('finalPlayerScore').textContent=state.playerScore;$('finalEnemyScore').textContent=state.enemyScore;$('winsCount').textContent=state.wins;$('chooseAgainButton').textContent=online?'BACK TO MULTIPLAYER':'CHOOSE ANOTHER OPPONENT';showScreen('resultScreen');
}
function finishArmFight(localWon,broadcast=true){
 if(state.resolved)return;state.resolved=true;stopArmLoop();state.pushing=false;state.remotePushing=false;
 if(broadcast&&state.mode==='online'&&state.online?.role==='host')send({type:'matchEnd',winner:localWon?'host':'guest'});
 if(state.mode==='solo')state.armProgress=localWon?100:-100;else if(state.online?.role==='host')state.armProgress=localWon?100:-100;else state.armProgress=localWon?-100:100;
 updateArmVisual();finishResult(state.mode==='online',localWon);
}
function resumeArmFight(){if(state.resolved||state.running)return;state.paused=false;startArmLoop();}
function pauseArmFight(){if(!state.running||state.mode!=='solo')return;state.pushing=false;stopArmLoop();state.paused=true;$('timingHint').textContent='SESSION PAUSED · RESUME WHEN READY.';}

function encode(value){const bytes=new TextEncoder().encode(JSON.stringify(value));let bin='';bytes.forEach(b=>bin+=String.fromCharCode(b));return btoa(bin);}
function decode(value){const bin=atob(value.trim().replace(/\s/g,'')),bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));return JSON.parse(new TextDecoder().decode(bytes));}
function waitIce(pc){return new Promise(resolve=>{if(pc.iceGatheringState==='complete')return resolve();let done=false;const finish=()=>{if(done)return;done=true;pc.removeEventListener('icegatheringstatechange',check);resolve();};const check=()=>{if(pc.iceGatheringState==='complete')finish();};pc.addEventListener('icegatheringstatechange',check);setTimeout(finish,12000);});}
function status(s){$('onlineStatus').textContent=s;}
function wire(dc){
 const opened=()=>{if(!state.online)return;state.online.connected=true;dc.send(JSON.stringify({type:'hello',id:state.online.localId,name:$('playerName').value.trim().slice(0,18)||'REAGENT',character:state.onlineFighter}));status('Connected. Waiting for the other player …');$('connectionLabel').textContent='P2P CONNECTED';};
 dc.onopen=opened;dc.onclose=()=>{status('Connection closed.');$('connectionLabel').textContent='FACILITY ONLINE';};dc.onerror=()=>status('Connection error. Check the room code.');dc.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch(_){return;}peerMessage(m);};if(dc.readyState==='open')opened();
}
function createPeer(role){
 if(!window.RTCPeerConnection)throw new Error('WebRTC is not supported by this browser.');
 stopLoop();if(state.online?.pc){try{state.online.dc?.close();state.online.pc.close();}catch(_){}}state.online=null;$('connectionLabel').textContent='FACILITY ONLINE';
 const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
 state.online={role,pc,dc:null,connected:false,remote:null,localId:role==='host'?'A':'B',remoteShot:null,localShot:null,roundAdded:false};
 pc.onconnectionstatechange=()=>{if(['failed','disconnected'].includes(pc.connectionState))status('Connection interrupted. Try creating a new room code.');};
 if(role==='host'){const dc=pc.createDataChannel('murkoff-arm-duel',{ordered:true});state.online.dc=dc;wire(dc);}else pc.ondatachannel=e=>{state.online.dc=e.channel;wire(e.channel);};return pc;
}
async function createRoom(){
 try{$('createRoomButton').disabled=true;status('Creating direct room …');const pc=createPeer('host');const offer=await pc.createOffer();await pc.setLocalDescription(offer);await waitIce(pc);$('offerCodeOutput').value=encode(pc.localDescription);$('hostStep').classList.remove('hidden');$('guestStep').classList.add('hidden');status('Room created. Send the code to your opponent.');}
 catch(e){status(e.message||'Could not create room.');$('createRoomButton').disabled=false;}
}
async function prepareJoin(){
 try{$('prepareAnswerButton').disabled=true;status('Preparing connection …');const pc=createPeer('guest');await pc.setRemoteDescription(decode($('offerCodeInput').value));const answer=await pc.createAnswer();await pc.setLocalDescription(answer);await waitIce(pc);$('answerCodeOutput').value=encode(pc.localDescription);$('answerBlock').classList.remove('hidden');status('Answer code created. Send it to the host.');}
 catch(e){status('Invalid room code or connection failed: '+(e.message||''));$('prepareAnswerButton').disabled=false;}
}
async function connectHost(){
 try{if(!state.online||state.online.role!=='host')throw new Error('No active host room.');await state.online.pc.setRemoteDescription(decode($('answerCodeInput').value));status('Answer accepted. Connecting …');}
 catch(e){status('Invalid answer code: '+(e.message||''));}
}
function maybeStartReady(){if(!state.online?.connected||!state.online.remote)return;const host=state.online.role==='host';$('onlineStartButton').classList.toggle('hidden',!host);status(host?'Opponent connected: '+state.online.remote.name+'. You can start.':'Connected to '+state.online.remote.name+'. Waiting for the host.');}
function send(m){if(state.online?.dc?.readyState==='open')state.online.dc.send(JSON.stringify(m));}
function peerMessage(m){
 if(!state.online)return;
 if(m.type==='hello'){if(m.id===state.online.localId)return;const ch=subjects.find(s=>s.id===m.character);if(!ch)return;state.online.remote={id:m.id,name:String(m.name||'REAGENT').slice(0,18),character:ch};maybeStartReady();return;}
 if(m.type==='beginMatch'&&state.online.role==='guest'){showOnlineMatch();return;}
 if(m.type==='skillHit'&&state.online.role==='host'){const points=clamp(Number(m.points)||0,0,30);state.armProgress=clamp(state.armProgress-points,-100,100);send({type:'armState',progress:state.armProgress});updateArmVisual();return;}
 if(m.type==='skillMiss'&&state.online.role==='host'){return;}
 if(m.type==='armState'&&state.online.role==='guest'){if(Number.isFinite(m.progress)){state.armProgress=clamp(m.progress,-100,100);updateArmVisual();}return;}
 if(m.type==='matchEnd'){const localWon=m.winner===state.online.role;state.armProgress=m.winner==='host'?100:-100;finishArmFight(localWon,false);return;}
}
function showOnlineMatch(){
 if(!state.online?.remote)return;state.mode='online';stopArmLoop();state.activeOpponent=null;state.playerScore=50;state.enemyScore=50;
 const me={...onlineFighter(),short:onlineFighter().short,name:$('playerName').value.trim()||'REAGENT'},them={...state.online.remote.character,short:state.online.remote.character.short,name:state.online.remote.name};
 showArenaCharacters(me,them);$('matchEyebrow').textContent='ONLINE ARENA / LIVE 1 VS 1';$('pressureOpponentLabel').textContent='RIVAL PUSH';showScreen('matchScreen');
 if(state.online.role==='host')send({type:'beginMatch'});startArmFight();
}
function copy(value){if(!value)return;if(navigator.clipboard?.writeText)navigator.clipboard.writeText(value).then(()=>toast('Code copied.')).catch(()=>fallbackCopy(value));else fallbackCopy(value);}
function fallbackCopy(value){const t=document.createElement('textarea');t.value=value;document.body.appendChild(t);t.select();try{document.execCommand('copy');toast('Code copied.');}catch(_){toast('Please copy the code manually.');}t.remove();}

$('startButton').addEventListener('click',()=>{renderRoster();showScreen('charactersScreen');});
$('onlineMenuButton').addEventListener('click',()=>{renderOnlineFighter();showScreen('multiplayerScreen');});
$('settingsMenuButton').addEventListener('click',()=>{$('settingsModal').classList.remove('hidden');});
$('settingsCloseButton').addEventListener('click',()=>{$('settingsModal').classList.add('hidden');});
$('settingsModal').addEventListener('click',e=>{if(e.target===$('settingsModal'))$('settingsModal').classList.add('hidden');});
$('reducedMotionButton').addEventListener('click',()=>{menuSettings.reducedMotion=!menuSettings.reducedMotion;try{localStorage.setItem('murkoffMenuSettings',JSON.stringify(menuSettings));}catch(_){}applyMenuSettings();});
applyMenuSettings();
$('charactersBackButton').addEventListener('click',()=>showScreen('homeScreen'));
$('characterDoneButton').addEventListener('click',startSolo);
$('multiplayerBackButton').addEventListener('click',()=>{closePeer();showScreen('homeScreen');});
$('backButton').addEventListener('click',()=>{const returnScreen=state.mode==='online'?'multiplayerScreen':'homeScreen';closePeer();showScreen(returnScreen);});
$('tapButton').addEventListener('click',registerSkillCheck);
$('rematchButton').addEventListener('click',()=>{if(state.mode==='online'&&state.online?.connected){if(state.online.role==='host')showOnlineMatch();else toast('Ask the host to request a rematch.');}else startSolo();});
$('chooseAgainButton').addEventListener('click',()=>{if(state.mode==='online'){closePeer();renderOnlineFighter();showScreen('multiplayerScreen');}else{renderRoster();showScreen('charactersScreen');}});
$('onlineCharacterSelect').addEventListener('change',()=>{state.onlineFighter=$('onlineCharacterSelect').value;renderOnlineFighter();if(state.online?.connected)send({type:'hello',id:state.online.localId,name:$('playerName').value.trim().slice(0,18)||'REAGENT',character:state.onlineFighter});});
$('createRoomButton').addEventListener('click',createRoom);
$('showJoinButton').addEventListener('click',()=>{$('guestStep').classList.remove('hidden');$('hostStep').classList.add('hidden');});
$('prepareAnswerButton').addEventListener('click',prepareJoin);
$('connectHostButton').addEventListener('click',connectHost);
$('onlineStartButton').addEventListener('click',()=>{if(state.online?.role==='host'&&state.online.remote)showOnlineMatch();});
$('copyOfferButton').addEventListener('click',()=>copy($('offerCodeOutput').value));
$('copyAnswerButton').addEventListener('click',()=>copy($('answerCodeOutput').value));

// Disable iOS gesture zoom while keeping game controls touch responsive.
['gesturestart','gesturechange','gestureend'].forEach(type=>document.addEventListener(type,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1)e.preventDefault();},{passive:false});

// Build the high-resolution menu artwork from cacheable base64 chunks.
async function loadMenuArtwork(){
 try{
  const paths=Array.from({length:6},(_,i)=>'./assets/menu-avif-part-'+String(i+1).padStart(2,'0')+'.b64');
  const chunks=await Promise.all(paths.map(async path=>{
   const response=await fetch(path,{cache:'force-cache'});
   if(!response.ok)throw new Error('Artwork part unavailable: '+path);
   return new Uint8Array(await response.arrayBuffer());
  }));
  const totalBytes=chunks.reduce((total,part)=>total+part.length,0);
  if(totalBytes!==16398)throw new Error('Artwork size mismatch: '+totalBytes);
  const bytes=new Uint8Array(totalBytes);
  let offset=0;
  for(const part of chunks){bytes.set(part,offset);offset+=part.length;}
  const signature=String.fromCharCode(...bytes.slice(4,12));
  if(signature!=='ftypavif')throw new Error('Artwork is not a valid AVIF image.');
  const objectUrl=URL.createObjectURL(new Blob([bytes],{type:'image/avif'}));
  const backdrop=document.querySelector('.main-menu-backdrop');
  const preview=new Image();
  preview.onload=()=>{if(backdrop)backdrop.style.backgroundImage='linear-gradient(180deg,rgba(0,0,0,.2) 0%,rgba(0,0,0,.02) 38%,rgba(0,0,0,.06) 57%,rgba(0,0,0,.62) 100%),url("'+objectUrl+'")';};
  preview.onerror=()=>{URL.revokeObjectURL(objectUrl);console.warn('AVIF artwork could not be decoded by this browser.');};
  preview.src=objectUrl;
 }catch(error){console.warn('High-resolution menu artwork could not be loaded.',error);}
}
loadMenuArtwork();
$('checkUpdatesButton').addEventListener('click',async()=>{
 const button=$('checkUpdatesButton'),status=$('updateCheckStatus');
 button.disabled=true;status.textContent='CHECKING...';
 try{
  const result=await window.checkMurkoffUpdate?.();
  status.textContent=result===true?'UPDATE AVAILABLE':result===false?'YOU ARE UP TO DATE':'CHECK FAILED. TRY AGAIN.';
 }catch(_){status.textContent='CHECK FAILED. TRY AGAIN.';}
 finally{button.disabled=false;}
});

document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.mode==='solo'&&state.running)pauseArmFight();else if(!document.hidden&&state.paused&&!$('matchScreen').classList.contains('hidden'))resumeArmFight();});
$('versionLabel').textContent='v'+VERSION;$('menuVersionLabel').textContent='v'+VERSION;$('footerVersion').textContent='VERSION '+VERSION;renderRoster();renderOnlineFighter();setMode('solo');
})();