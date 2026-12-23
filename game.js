(() => {
'use strict';
const VERSION='0.9.0';
const $=id=>document.getElementById(id);
const screens=['homeScreen','charactersScreen','multiplayerScreen','matchScreen','resultScreen'];
const GENDERS={
 male:{label:'MALE REAGENT',short:'MALE',portrait:'./assets/characters/reagent.svg'},
 female:{label:'FEMALE REAGENT',short:'FEMALE',portrait:'./assets/characters/reagent-female.svg'}
};
const DIFFICULTY={
 easy:{label:'EASY',pointerSpeed:178,aiInterval:1480,aiJitter:260,accuracy:.55,minDamage:4,maxDamage:7,description:'RELAXED TRAINING · The rival leaves more openings and gives you time to read the pointer.'},
 normal:{label:'NORMAL',pointerSpeed:205,aiInterval:1080,aiJitter:180,accuracy:.75,minDamage:5,maxDamage:9,description:'STANDARD TRAINING · The rival reacts quickly and punishes missed timing checks.'},
 hard:{label:'HARD',pointerSpeed:232,aiInterval:830,aiJitter:125,accuracy:.88,minDamage:7,maxDamage:11,description:'ELITE TRAINING · Fast attacks, precise pressure and very little room for mistakes.'}
};
const state={
 gender:'male',difficulty:'normal',mode:'solo',online:null,remote:null,
 wins:0,losses:0,combo:0,armProgress:0,playerScore:50,enemyScore:50,
 activeOpponent:null,raf:null,running:false,resolved:false,matchStartedAt:0,
 nextRivalCheck:0,lastSync:0,lastPlayerPress:0,paused:false
};
try{
 const saved=JSON.parse(localStorage.getItem('murkoffArmWrestling')||'{}');
 state.wins=Number(saved.wins)||0;state.losses=Number(saved.losses)||0;
 if(saved.gender==='male'||saved.gender==='female')state.gender=saved.gender;
 if(DIFFICULTY[saved.difficulty])state.difficulty=saved.difficulty;
}catch(_){}
const showScreen=id=>screens.forEach(screen=>$(screen).classList.toggle('hidden',screen!==id));
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const save=()=>{
 try{localStorage.setItem('murkoffArmWrestling',JSON.stringify({wins:state.wins,losses:state.losses,gender:state.gender,difficulty:state.difficulty}));}catch(_){}
};
const currentAppearance=()=>GENDERS[state.gender]||GENDERS.male;
const profile=(name,gender,tag)=>{
 const appearance=GENDERS[gender]||GENDERS.male;
 return {name:String(name||'REAGENT').slice(0,18),short:String(name||'REAGENT').slice(0,16).toUpperCase(),tag:tag||appearance.label,gender,portrait:appearance.portrait};
};
const localPlayer=()=>profile($('playerName')?.value.trim()||'REAGENT-01',state.gender,'YOUR REAGENT');
function toast(message){
 const el=$('toast');el.textContent=message;el.classList.add('show');
 clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2400);
}
function applyGender(){
 const appearance=currentAppearance();
 $('soloReagentPortrait').src=appearance.portrait;
 $('soloReagentPortrait').alt=appearance.label;
 $('soloGenderText').textContent=appearance.label;
 $('onlineFighterPortrait').src=appearance.portrait;
 $('onlineFighterPortrait').alt=appearance.label;
 $('onlineFighterName').textContent='REAGENT';
 $('onlineFighterRole').textContent=appearance.short+' · STANDARD ISSUE';
 document.querySelectorAll('.gender-choice').forEach(button=>{
  const selected=button.dataset.gender===state.gender;
  button.classList.toggle('active',selected);
  button.setAttribute('aria-pressed',String(selected));
 });
 save();
 if(state.online?.connected)send({type:'hello',id:state.online.localId,name:$('playerName').value.trim().slice(0,18)||'REAGENT-01',gender:state.gender});
}
function setDifficulty(level){
 if(!DIFFICULTY[level])return;
 state.difficulty=level;
 document.querySelectorAll('.difficulty-choice').forEach(button=>{
  const selected=button.dataset.difficulty===level;
  button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));
 });
 $('difficultyNote').textContent=DIFFICULTY[level].description;
 save();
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
 stopLoop();
 if(state.online?.pc){try{state.online.dc?.close();state.online.pc.close();}catch(_){}}
 state.online=null;state.remote=null;
 $('createRoomButton').disabled=false;$('prepareAnswerButton').disabled=false;
 $('onlineStartButton').classList.add('hidden');$('hostStep').classList.add('hidden');
 $('guestStep').classList.add('hidden');$('answerBlock').classList.add('hidden');
 ['offerCodeOutput','answerCodeInput','offerCodeInput','answerCodeOutput'].forEach(id=>$(id).value='');
 $('connectionLabel').textContent='FACILITY ONLINE';
 status('Not connected.');
}
function localArmProgress(){return state.mode==='online'&&state.online?.role==='guest'?-state.armProgress:state.armProgress;}
function updateScores(){
 const player=clamp(Math.round(50+localArmProgress()/2),0,100);
 state.playerScore=player;state.enemyScore=100-player;
 $('playerScore').textContent=String(player);$('enemyScore').textContent=String(100-player);
 $('strengthFill').style.width=player+'%';
}
function impact(){
 const arena=$('arena');arena.classList.remove('shake');void arena.offsetWidth;arena.classList.add('shake');
 const ring=$('impactRing');ring.classList.remove('hit');void ring.offsetWidth;ring.classList.add('hit');
}
function animateClash(progress){
 const lead=clamp(progress/100,-1,1),tilt=lead*35,arena=$('arena');
 arena.style.setProperty('--left-arm-rotation',(-tilt*.62)+'deg');
 arena.style.setProperty('--right-arm-rotation',(tilt*.62)+'deg');
 arena.style.setProperty('--grip-tilt',tilt+'deg');
 arena.style.setProperty('--player-lean',(-lead*4)+'deg');
 arena.style.setProperty('--enemy-lean',(lead*4)+'deg');
 arena.classList.remove('push-left','push-right','push-even');
 arena.classList.add(lead>.08?'push-right':lead<-.08?'push-left':'push-even');
}
function updateArmVisual(){
 const progress=localArmProgress();animateClash(progress);updateScores();
 $('arenaStatus').textContent=progress>8?'YOUR REAGENT ADVANTAGE':progress< -8?'RIVAL ADVANTAGE':'MATCH EVEN';
}
const HIT_ZONES=[
 {start:34,end:58,points:5,label:'GOOD'},
 {start:119,end:134,points:9,label:'GREAT'},
 {start:211,end:219,points:16,label:'PERFECT'},
 {start:300,end:320,points:6,label:'GOOD'}
];
function currentNeedleAngle(now){
 const config=DIFFICULTY[state.difficulty]||DIFFICULTY.normal;
 const speed=config.pointerSpeed+Math.min(state.combo,8)*4;
 return (Math.max(0,now-state.matchStartedAt)*speed/1000)%360;
}
function zoneAt(angle){return HIT_ZONES.find(zone=>angle>=zone.start&&angle<zone.end)||null;}
function botTurn(now){
 const ai=DIFFICULTY[state.difficulty]||DIFFICULTY.normal;
 const pressureBonus=state.combo>=3?.04:0;
 const chance=Math.min(.96,ai.accuracy+pressureBonus);
 if(Math.random()<chance){
  const points=ai.minDamage+Math.floor(Math.random()*(ai.maxDamage-ai.minDamage+1));
  state.armProgress=clamp(state.armProgress-points,-100,100);
  $('lastHitLabel').textContent='RIVAL HIT';
  $('roundFeedback').textContent='RIVAL REAGENT LANDED A HIT · -'+points+' PRESSURE';
  $('timingTitle').textContent='The rival is pushing back.';
 }else{
  $('lastHitLabel').textContent='BOT MISS';
  $('roundFeedback').textContent='RIVAL REAGENT MISSED · TAKE THE OPENING';
  $('timingTitle').textContent='The rival left an opening.';
 }
 state.nextRivalCheck=now+Math.max(540,ai.aiInterval+((Math.random()-.5)*ai.aiJitter)-(state.combo>=4?90:0));
 updateArmVisual();
}
function armFightTick(now){
 if(!state.running||state.resolved)return;
 $('dialNeedle').style.transform='rotate('+currentNeedleAngle(now)+'deg)';
 if(state.mode==='solo'&&now>=state.nextRivalCheck)botTurn(now);
 if(state.mode==='online'&&state.online?.role==='host'&&now-state.lastSync>120){
  state.lastSync=now;send({type:'armState',progress:state.armProgress});
 }
 if(state.mode!=='online'||state.online?.role==='host'){
  if(state.armProgress>=100){if(state.mode==='online')send({type:'matchEnd',winner:'host'});finishArmFight(true,false);return;}
  if(state.armProgress<=-100){if(state.mode==='online')send({type:'matchEnd',winner:'guest'});finishArmFight(false,false);return;}
 }
 state.raf=requestAnimationFrame(armFightTick);
}
function startArmLoop(){state.running=true;state.raf=requestAnimationFrame(armFightTick);}
function startArmFight(){
 stopLoop();state.resolved=false;state.paused=false;state.armProgress=0;state.combo=0;state.lastSync=0;state.lastPlayerPress=0;
 state.matchStartedAt=performance.now();
 const ai=DIFFICULTY[state.difficulty]||DIFFICULTY.normal;
 state.nextRivalCheck=state.matchStartedAt+Math.round(ai.aiInterval*.72);
 $('arena').style.setProperty('--left-arm-rotation','0deg');
 $('arena').style.setProperty('--right-arm-rotation','0deg');
 $('arena').style.setProperty('--grip-tilt','0deg');
 $('tapButton').disabled=false;$('tapButton').classList.remove('hidden');
 $('roundLabel').textContent=state.mode==='online'?'LIVE 1 VS 1':DIFFICULTY[state.difficulty].label+' BOT';
 $('arenaStatus').textContent='GRIP READY';$('phaseLabel').textContent='TIMING SKILL CHECK';
 $('timingTitle').textContent='Read the pointer.';
 $('timingHint').textContent='Press once when the pointer enters a colored segment. Accurate hits build a combo and move the rival toward the pin.';
 $('comboCount').textContent='x0';$('lastHitLabel').textContent='READY';
 $('roundFeedback').textContent='WAIT FOR THE POINTER · ONE PRESS PER ATTEMPT.';
 $('dialNeedle').style.transform='rotate(0deg)';
 updateArmVisual();startArmLoop();
}
function registerSkillCheck(){
 if(!state.running||state.resolved)return;
 const now=performance.now();
 if(now-state.lastPlayerPress<190)return;
 state.lastPlayerPress=now;
 const zone=zoneAt(currentNeedleAngle(now));
 if(zone){
  state.combo++;const points=zone.points+Math.min(8,state.combo-1);
  $('lastHitLabel').textContent=zone.label;$('comboCount').textContent='x'+state.combo;
  $('roundFeedback').textContent=zone.label+' HIT · +'+points+' PRESSURE';
  $('timingTitle').textContent=zone.label==='PERFECT'?'Perfect grip. Keep control.':'Good timing. Hold the advantage.';
  impact();
  if(state.mode==='solo'||state.online?.role==='host'){
   state.armProgress=clamp(state.armProgress+points,-100,100);
   if(state.mode==='online')send({type:'armState',progress:state.armProgress});
   updateArmVisual();
  }else if(state.online?.role==='guest')send({type:'skillHit',points});
 }else{
  state.combo=0;$('comboCount').textContent='x0';$('lastHitLabel').textContent='MISS';
  $('roundFeedback').textContent='MISSED · COMBO RESET';
  $('timingTitle').textContent='You lost the rhythm.';
  if(state.mode==='online'&&state.online?.role==='guest')send({type:'skillMiss'});
  if(state.mode==='solo')state.nextRivalCheck=Math.min(state.nextRivalCheck,now+280);
 }
}
function showArenaCharacters(player,enemy){
 $('playerTagLabel').textContent=player.tag||'YOUR REAGENT';
 $('playerTagName').textContent=player.name||'REAGENT-01';
 $('enemyTagLabel').textContent=enemy.tag||'RIVAL REAGENT';
 $('enemyShortName').textContent=enemy.name||'REAGENT-02';
 $('arenaPlayerArt').src=player.portrait;$('arenaEnemyArt').src=enemy.portrait;
 $('playerPortrait').src=player.portrait;$('playerPortrait').alt=player.name;
 $('playerPortraitName').textContent=player.name;
 $('enemyPortrait').src=enemy.portrait;$('enemyPortrait').alt=enemy.name;
 $('enemyPortraitName').textContent=enemy.name;
}
function startSolo(){
 closePeer();state.mode='solo';
 const player=profile('REAGENT-01',state.gender,'YOUR REAGENT');
 const botGender=state.gender==='male'?'female':'male';
 const bot=profile('REAGENT-02',botGender,'MURKOFF TRAINING BOT');
 state.activeOpponent=bot;
 showArenaCharacters(player,bot);
 $('matchEyebrow').textContent='RECREATION CELL / SOLO THERAPY';
 $('pressureOpponentLabel').textContent='BOT PRESSURE';
 showScreen('matchScreen');startArmFight();
}
function finishResult(online,localWon){
 stopLoop();if(localWon)state.wins++;else state.losses++;save();
 $('resultStamp').textContent=localWon?'DUEL WON':'DUEL LOST';
 $('resultTitle').innerHTML=localWon?'YOU<br><em>WIN.</em>':'YOU WERE<br><em>PINNED.</em>';
 const enemy=online?(state.online?.remote?.name||'THE RIVAL REAGENT'):'REAGENT-02';
 $('resultDescription').textContent=online
  ?(localWon?'You pinned '+enemy+'. The recreation cell records your victory.':enemy+' forced your Reagent down. The session is over.')
  :(localWon?'You defeated the Murkoff training Reagent. Your result has been recorded.':'The training Reagent pinned you. Adjust your timing or difficulty and try again.');
 $('finalPlayerScore').textContent=localWon?'100':'0';
 $('finalEnemyScore').textContent=localWon?'0':'100';
 $('winsCount').textContent=state.wins;
 $('chooseAgainButton').textContent=online?'BACK TO MULTIPLAYER':'CHANGE SOLO SETTINGS';
 showScreen('resultScreen');
}
function finishArmFight(localWon,broadcast=true){
 if(state.resolved)return;
 state.resolved=true;stopLoop();
 if(broadcast&&state.mode==='online'&&state.online?.role==='host')send({type:'matchEnd',winner:localWon?'host':'guest'});
 if(state.mode==='solo')state.armProgress=localWon?100:-100;
 updateArmVisual();finishResult(state.mode==='online',localWon);
}
function encode(value){
 const bytes=new TextEncoder().encode(JSON.stringify(value));let binary='';
 bytes.forEach(byte=>binary+=String.fromCharCode(byte));return btoa(binary);
}
function decode(value){
 const binary=atob(value.trim().replace(/\s/g,'')),bytes=Uint8Array.from(binary,char=>char.charCodeAt(0));
 return JSON.parse(new TextDecoder().decode(bytes));
}
function waitIce(pc){
 return new Promise(resolve=>{
  if(pc.iceGatheringState==='complete')return resolve();
  let done=false;
  const finish=()=>{if(done)return;done=true;pc.removeEventListener('icegatheringstatechange',check);resolve();};
  const check=()=>{if(pc.iceGatheringState==='complete')finish();};
  pc.addEventListener('icegatheringstatechange',check);setTimeout(finish,12000);
 });
}
function status(message){$('onlineStatus').textContent=message;}
function sendHello(){
 send({type:'hello',id:state.online?.localId,name:$('playerName').value.trim().slice(0,18)||'REAGENT-01',gender:state.gender});
}
function wire(dc){
 const opened=()=>{
  if(!state.online)return;
  state.online.connected=true;sendHello();
  status('Connected. Waiting for the other Reagent …');
  $('connectionLabel').textContent='P2P CONNECTED';
 };
 dc.onopen=opened;
 dc.onclose=()=>{status('Connection closed.');$('connectionLabel').textContent='FACILITY ONLINE';};
 dc.onerror=()=>status('Connection error. Check the room code.');
 dc.onmessage=event=>{let message;try{message=JSON.parse(event.data);}catch(_){return;}peerMessage(message);};
 if(dc.readyState==='open')opened();
}
function createPeer(role){
 if(!window.RTCPeerConnection)throw new Error('WebRTC is not supported by this browser.');
 stopLoop();
 if(state.online?.pc){try{state.online.dc?.close();state.online.pc.close();}catch(_){}}
 state.online=null;state.remote=null;$('connectionLabel').textContent='FACILITY ONLINE';
 const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
 state.online={role,pc,dc:null,connected:false,remote:null,localId:role==='host'?'A':'B'};
 pc.onconnectionstatechange=()=>{
  if(['failed','disconnected'].includes(pc.connectionState))status('Connection interrupted. Create a new room code and try again.');
 };
 if(role==='host'){
  const dc=pc.createDataChannel('murkoff-reagent-duel',{ordered:true});state.online.dc=dc;wire(dc);
 }else pc.ondatachannel=event=>{state.online.dc=event.channel;wire(event.channel);};
 return pc;
}
async function createRoom(){
 try{
  $('createRoomButton').disabled=true;status('Creating direct room …');
  const pc=createPeer('host'),offer=await pc.createOffer();
  await pc.setLocalDescription(offer);await waitIce(pc);
  $('offerCodeOutput').value=encode(pc.localDescription);
  $('hostStep').classList.remove('hidden');$('guestStep').classList.add('hidden');
  status('Room created. Send the code to your opponent.');
 }catch(error){status(error.message||'Could not create room.');$('createRoomButton').disabled=false;}
}
async function prepareJoin(){
 try{
  $('prepareAnswerButton').disabled=true;status('Joining room …');
  const pc=createPeer('guest');
  await pc.setRemoteDescription(decode($('offerCodeInput').value));
  const answer=await pc.createAnswer();await pc.setLocalDescription(answer);await waitIce(pc);
  $('answerCodeOutput').value=encode(pc.localDescription);
  $('answerBlock').classList.remove('hidden');status('Answer code created. Send it back to the host.');
 }catch(error){status('Invalid room code or connection failed: '+(error.message||''));$('prepareAnswerButton').disabled=false;}
}
async function connectHost(){
 try{
  if(!state.online||state.online.role!=='host')throw new Error('No active host room.');
  await state.online.pc.setRemoteDescription(decode($('answerCodeInput').value));
  status('Answer accepted. Connecting …');
 }catch(error){status('Invalid answer code: '+(error.message||''));}
}
function maybeStartReady(){
 if(!state.online?.connected||!state.online.remote)return;
 if(state.online.role==='host'){
  $('onlineStartButton').classList.remove('hidden');
  status('Opponent connected: '+state.online.remote.name+'. Start the duel when ready.');
 }else{
  $('onlineStartButton').classList.add('hidden');
  status('Connected to '+state.online.remote.name+'. Waiting for the host.');
 }
}
function send(message){
 if(state.online?.dc?.readyState==='open')state.online.dc.send(JSON.stringify(message));
}
function peerMessage(message){
 if(!state.online)return;
 if(message.type==='hello'){
  if(message.id===state.online.localId)return;
  if(!['male','female'].includes(message.gender))return;
  state.online.remote={id:message.id,name:String(message.name||'REAGENT').slice(0,18),gender:message.gender};
  maybeStartReady();return;
 }
 if(message.type==='beginMatch'&&state.online.role==='guest'){showOnlineMatch(false);return;}
 if(message.type==='skillHit'&&state.online.role==='host'){
  const points=clamp(Number(message.points)||0,0,30);
  state.armProgress=clamp(state.armProgress-points,-100,100);
  send({type:'armState',progress:state.armProgress});updateArmVisual();return;
 }
 if(message.type==='armState'&&state.online.role==='guest'){
  if(Number.isFinite(message.progress)){state.armProgress=clamp(message.progress,-100,100);updateArmVisual();}
  return;
 }
 if(message.type==='matchEnd'){
  const localWon=message.winner===state.online.role;
  state.armProgress=message.winner==='host'?100:-100;
  finishArmFight(localWon,false);return;
 }
}
function showOnlineMatch(notifyGuest=true){
 if(!state.online?.remote)return;
 state.mode='online';stopLoop();state.activeOpponent=null;
 const player=profile($('playerName').value.trim()||'REAGENT-01',state.gender,'YOUR REAGENT');
 const rival=profile(state.online.remote.name,state.online.remote.gender,'RIVAL REAGENT');
 showArenaCharacters(player,rival);
 $('matchEyebrow').textContent='RECREATION CELL / LIVE 1 VS 1';
 $('pressureOpponentLabel').textContent='RIVAL PRESSURE';
 showScreen('matchScreen');
 if(state.online.role==='host'&&notifyGuest)send({type:'beginMatch'});
 startArmFight();
}
function copy(value){
 if(!value)return;
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(value).then(()=>toast('Code copied.')).catch(()=>fallbackCopy(value));
 else fallbackCopy(value);
}
function fallbackCopy(value){
 const area=document.createElement('textarea');area.value=value;document.body.appendChild(area);area.select();
 try{document.execCommand('copy');toast('Code copied.');}catch(_){toast('Please copy the code manually.');}
 area.remove();
}

$('startButton').addEventListener('click',()=>{applyGender();setDifficulty(state.difficulty);showScreen('charactersScreen');});
$('onlineMenuButton').addEventListener('click',()=>{applyGender();showScreen('multiplayerScreen');});
document.querySelectorAll('.gender-choice').forEach(button=>button.addEventListener('click',()=>{if(button.dataset.gender==='male'||button.dataset.gender==='female'){state.gender=button.dataset.gender;applyGender();}}));
document.querySelectorAll('.difficulty-choice').forEach(button=>button.addEventListener('click',()=>setDifficulty(button.dataset.difficulty)));
$('settingsMenuButton').addEventListener('click',()=>{$('settingsModal').classList.remove('hidden');});
$('settingsCloseButton').addEventListener('click',()=>{$('settingsModal').classList.add('hidden');});
$('settingsModal').addEventListener('click',event=>{if(event.target===$('settingsModal'))$('settingsModal').classList.add('hidden');});
$('checkUpdatesButton').addEventListener('click',()=>{if(typeof window.checkMurkoffUpdate==='function')window.checkMurkoffUpdate();});
$('reducedMotionButton').addEventListener('click',()=>{
 menuSettings.reducedMotion=!menuSettings.reducedMotion;
 try{localStorage.setItem('murkoffMenuSettings',JSON.stringify(menuSettings));}catch(_){}
 applyMenuSettings();
});
applyMenuSettings();applyGender();setDifficulty(state.difficulty);
$('charactersBackButton').addEventListener('click',()=>showScreen('homeScreen'));
$('characterDoneButton').addEventListener('click',startSolo);
$('multiplayerBackButton').addEventListener('click',()=>{closePeer();showScreen('homeScreen');});
$('backButton').addEventListener('click',()=>{
 const returnScreen=state.mode==='online'?'multiplayerScreen':'charactersScreen';
 if(state.mode==='online')closePeer();else stopLoop();
 showScreen(returnScreen);
});
$('tapButton').addEventListener('click',registerSkillCheck);
$('rematchButton').addEventListener('click',()=>{
 if(state.mode==='online'){
  if(state.online?.connected&&state.online.role==='host')showOnlineMatch();
  else toast('Ask the host to start the next duel.');
 }else startSolo();
});
$('chooseAgainButton').addEventListener('click',()=>{
 if(state.mode==='online'){closePeer();showScreen('multiplayerScreen');}
 else showScreen('charactersScreen');
});
$('playerName').addEventListener('change',()=>{if(state.online?.connected)sendHello();});
$('createRoomButton').addEventListener('click',createRoom);
$('showJoinButton').addEventListener('click',()=>{$('guestStep').classList.remove('hidden');$('hostStep').classList.add('hidden');});
$('prepareAnswerButton').addEventListener('click',prepareJoin);
$('connectHostButton').addEventListener('click',connectHost);
$('onlineStartButton').addEventListener('click',()=>{if(state.online?.role==='host'&&state.online.remote)showOnlineMatch();});
$('copyOfferButton').addEventListener('click',()=>copy($('offerCodeOutput').value));
$('copyAnswerButton').addEventListener('click',()=>copy($('answerCodeOutput').value));

document.addEventListener('visibilitychange',()=>{
 if(state.mode==='solo'&&document.hidden&&state.running){stopLoop();state.paused=true;$('timingHint').textContent='SESSION PAUSED · RETURN TO CONTINUE.';}
 else if(state.mode==='solo'&&!document.hidden&&state.paused&&!state.resolved){state.paused=false;startArmLoop();}
});
['gesturestart','gesturechange','gestureend'].forEach(type=>document.addEventListener(type,event=>event.preventDefault(),{passive:false}));
document.addEventListener('touchmove',event=>{if(event.touches&&event.touches.length>1)event.preventDefault();},{passive:false});

async function loadMenuArtwork(){
 try{
  const paths=Array.from({length:6},(_,index)=>'./assets/menu-avif-part-'+String(index+1).padStart(2,'0')+'.b64');
  const chunks=await Promise.all(paths.map(async path=>{
   const response=await fetch(path,{cache:'force-cache'});
   if(!response.ok)throw new Error('Artwork part unavailable: '+path);
   return new Uint8Array(await response.arrayBuffer());
  }));
  const totalBytes=chunks.reduce((total,part)=>total+part.length,0);
  if(totalBytes!==16398)throw new Error('Artwork size mismatch: '+totalBytes);
  const bytes=new Uint8Array(totalBytes);let offset=0;
  for(const part of chunks){bytes.set(part,offset);offset+=part.length;}
  if(String.fromCharCode(...bytes.slice(4,12))!=='ftypavif')throw new Error('Artwork is not a valid AVIF image.');
  const objectUrl=URL.createObjectURL(new Blob([bytes],{type:'image/avif'}));
  const backdrop=document.querySelector('.main-menu-backdrop'),preview=new Image();
  preview.onload=()=>{if(backdrop)backdrop.style.backgroundImage='linear-gradient(180deg,rgba(0,0,0,.2) 0%,rgba(0,0,0,.02) 38%,rgba(0,0,0,.06) 57%,rgba(0,0,0,.62) 100%),url("'+objectUrl+'")';};
  preview.onerror=()=>{URL.revokeObjectURL(objectUrl);console.warn('AVIF artwork could not be decoded by this browser.');};
  preview.src=objectUrl;
 }catch(error){console.warn('High-resolution menu artwork could not be loaded.',error);}
}
loadMenuArtwork();
})();