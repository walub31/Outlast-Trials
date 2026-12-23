(() => {
'use strict';
const VERSION='0.12.0';
const $=id=>document.getElementById(id);
const screens=['homeScreen','charactersScreen','multiplayerScreen','matchScreen','resultScreen'];
const GENDERS={
 male:{label:'MALE REAGENT',short:'MALE',portrait:'./assets/reagent-male-portrait.webp'},
 female:{label:'FEMALE REAGENT',short:'FEMALE',portrait:'./assets/reagent-female-portrait.webp'}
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
 document.querySelectorAll('.reagent-choice').forEach(button=>{
  const selected=button.dataset.gender===state.gender;
  button.classList.toggle('active',selected);
  button.setAttribute('aria-pressed',String(selected));
 });
 save();
 if(state.online?.connected)sendHello();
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
function renderRoomCode(code){
 const value=String(code||'------').slice(0,6).padEnd(6,'-');
 const node=$('roomCodeValue');
 node.replaceChildren(...Array.from(value,character=>{
  const cell=document.createElement('span');
  cell.className='room-code-digit';
  cell.textContent=character;
  return cell;
 }));
 node.setAttribute('aria-label','Room code '+value);
}
function resetRoomUI(){
 $('roomActions').classList.remove('hidden');
 $('hostRoomPanel').classList.add('hidden');
 $('joinRoomPanel').classList.add('hidden');
 $('opponentReady').classList.add('hidden');
 $('onlineStartButton').classList.add('hidden');
 $('onlineStartButton').disabled=true;
 $('onlineStartButton').querySelector('span').textContent='WAITING FOR PLAYER';
 renderRoomCode('------');
 $('roomCodeInput').value='';
 $('createRoomButton').disabled=false;
 $('joinRoomButton').disabled=false;
}
function closePeer(){
 stopLoop();
 const current=state.online;
 if(current?.dc){try{current.dc.close();}catch(_){}}
 if(current?.peer){try{current.peer.destroy();}catch(_){}}
 state.online=null;state.remote=null;
 resetRoomUI();
 status('Create a room or join your friend\'s room.');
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
 const config=state.mode==='online'?DIFFICULTY.normal:(DIFFICULTY[state.difficulty]||DIFFICULTY.normal);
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
function status(message){$('onlineStatus').textContent=message;}
function makeRoomCode(){
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 let code='';
 for(let i=0;i<6;i++)code+=alphabet[Math.floor(Math.random()*alphabet.length)];
 return code;
}
function sendHello(){send({type:'hello',id:state.online?.localId,name:$('playerName').value.trim().slice(0,18)||'REAGENT-01',gender:state.gender});}
function wire(connection){
 const opened=()=>{if(!state.online)return;state.online.connected=true;sendHello();status('CONNECTED · WAITING FOR YOUR OPPONENT');};
 connection.on('open',opened);
 connection.on('data',payload=>{
  let message=payload;
  if(typeof payload==='string'){try{message=JSON.parse(payload);}catch(_){return;}}
  peerMessage(message);
 });
 connection.on('close',()=>{if(state.online)status('CONNECTION CLOSED · CREATE A NEW ROOM');});
 connection.on('error',error=>{console.warn('PeerJS connection error.',error);status('CONNECTION ERROR · CHECK YOUR CODE AND TRY AGAIN');});
 if(connection.open)opened();
}
function attachPeer(role,code){
 if(typeof window.Peer!=='function')throw new Error('MULTIPLAYER SERVICE UNAVAILABLE · CHECK YOUR INTERNET CONNECTION');
 const peerOptions={host:'0.peerjs.com',port:443,path:'/',secure:true,debug:0};
 const peer=role==='host'?new window.Peer('MURKOFF-'+code,peerOptions):new window.Peer(undefined,peerOptions);
 state.online={role,peer,dc:null,connected:false,remote:null,localId:'',roomCode:code};
 const openTimer=setTimeout(()=>{if(state.online?.peer===peer&&!state.online.localId)status('ROOM SERVICE NOT RESPONDING · TRY AGAIN');},15000);
 peer.on('open',id=>{
  clearTimeout(openTimer);
  if(!state.online||state.online.peer!==peer)return;
  state.online.localId=id;
  if(role==='host'){ renderRoomCode(code);status('ROOM READY · SHARE THE CODE WITH YOUR FRIEND'); }
  else{ status('LOOKING FOR ROOM · PLEASE WAIT');const connection=peer.connect('MURKOFF-'+code,{reliable:true,serialization:'json'});state.online.dc=connection;wire(connection); }
 });
 if(role==='host')peer.on('connection',connection=>{
  if(!state.online||state.online.peer!==peer)return;
  if(state.online.dc?.open){connection.close();return;}
  state.online.dc=connection;wire(connection);
 });
 peer.on('error',error=>{
  console.warn('PeerJS room error.',error);
  if(error?.type==='unavailable-id')status('ROOM CODE ALREADY IN USE · CANCEL AND CREATE A NEW ROOM');
  else if(error?.type==='peer-unavailable')status('ROOM NOT FOUND · CHECK THE SIX-CHARACTER CODE');
  if(state.online?.role==='guest')$('joinRoomButton').disabled=false;
  else if(error?.type==='network'||error?.type==='server-error')status('CONNECTION SERVICE UNAVAILABLE · TRY AGAIN');
  else status('CONNECTION ERROR · TRY AGAIN');
 });
 peer.on('disconnected',()=>status('SIGNAL SERVICE INTERRUPTED · RECONNECTING…'));
}
function createRoom(){
 closePeer();
 const code=makeRoomCode();
 $('roomActions').classList.remove('hidden');
 $('hostRoomPanel').classList.remove('hidden');
 $('joinRoomPanel').classList.add('hidden');
 $('roomCodeInput').value='';
 renderRoomCode(code);
 $('onlineStartButton').classList.remove('hidden');
 $('onlineStartButton').disabled=true;
 $('onlineStartButton').querySelector('span').textContent='WAITING FOR PLAYER';
 status('CREATING PRIVATE ROOM…');
 try{attachPeer('host',code);}
 catch(error){
  status(error.message||'COULD NOT CREATE ROOM');
  $('hostRoomPanel').classList.add('hidden');
  $('onlineStartButton').classList.add('hidden');
 }
}
function showJoinRoom(){
 closePeer();
 $('roomActions').classList.remove('hidden');
 $('hostRoomPanel').classList.add('hidden');
 $('joinRoomPanel').classList.remove('hidden');
 $('onlineStartButton').classList.add('hidden');
 $('roomCodeInput').value='';
 $('roomCodeInput').focus();
 status('ENTER YOUR FRIEND\'S SIX-CHARACTER CODE');
}
function joinRoom(){
 const code=$('roomCodeInput').value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
 $('roomCodeInput').value=code;
 if(code.length!==6){status('ENTER ALL SIX CHARACTERS OF THE ROOM CODE');return;}
 closePeer();
 $('roomActions').classList.remove('hidden');
 $('hostRoomPanel').classList.add('hidden');
 $('joinRoomPanel').classList.remove('hidden');
 $('joinRoomButton').disabled=true;
 $('onlineStartButton').classList.remove('hidden');
 $('onlineStartButton').disabled=true;
 $('onlineStartButton').querySelector('span').textContent='CONNECTING…';
 status('CONNECTING TO ROOM…');
 try{attachPeer('guest',code);}
 catch(error){status(error.message||'COULD NOT JOIN ROOM');$('joinRoomButton').disabled=false;}
}
function cancelRoom(){closePeer();}
function cancelJoin(){closePeer();}
async function shareRoomCode(){
 const value=$('roomCodeValue').textContent;
 if(!value||value==='------')return;
 const invite='Join my Reagent arm-wrestling duel. Room code: '+value;
 if(navigator.share){
  try{await navigator.share({title:'Murkoff Recreation Duel',text:invite});return;}
  catch(error){if(error?.name==='AbortError')return;}
 }
 copy(value);
}
function maybeStartReady(){
 if(!state.online?.connected||!state.online.remote)return;
 const remote=state.online.remote;
 $('onlineOpponentPortrait').src=(GENDERS[remote.gender]||GENDERS.male).portrait;
 $('onlineOpponentPortrait').alt=remote.name;
 $('onlineOpponentName').textContent=remote.name;
 $('opponentReady').classList.remove('hidden');
 $('onlineStartButton').classList.remove('hidden');
 if(state.online.role==='host'){
  $('hostRoomPanel').classList.remove('hidden');
  $('onlineStartButton').disabled=false;
  $('onlineStartButton').querySelector('span').textContent='START MATCH';
  $('onlineOpponentStatus').textContent='CONNECTED · READY TO PLAY';
  status('OPPONENT CONNECTED · START THE MATCH');
 }else{
  $('joinRoomPanel').classList.add('hidden');
  $('onlineStartButton').disabled=true;
  $('onlineStartButton').querySelector('span').textContent='WAITING FOR HOST';
  $('onlineOpponentStatus').textContent='CONNECTED · WAITING FOR HOST';
  status('CONNECTED · WAITING FOR THE HOST TO START');
 }
}
function send(message){if(state.online?.dc?.open)state.online.dc.send(message);}
function peerMessage(message){
 if(!state.online||!message||typeof message!=='object')return;
 if(message.type==='hello'){
  if(message.id===state.online.localId)return;
  if(!['male','female'].includes(message.gender))return;
  state.online.remote={id:message.id,name:String(message.name||'REAGENT').slice(0,18),gender:message.gender};maybeStartReady();return;
 }
 if(message.type==='beginMatch'&&state.online.role==='guest'){showOnlineMatch(false);return;}
 if(message.type==='skillHit'&&state.online.role==='host'){
  const points=clamp(Number(message.points)||0,0,30);state.armProgress=clamp(state.armProgress-points,-100,100);
  send({type:'armState',progress:state.armProgress});updateArmVisual();return;
 }
 if(message.type==='armState'&&state.online.role==='guest'){
  if(Number.isFinite(message.progress)){state.armProgress=clamp(message.progress,-100,100);updateArmVisual();}return;
 }
 if(message.type==='matchEnd'){
  const localWon=message.winner===state.online.role;state.armProgress=message.winner==='host'?100:-100;finishArmFight(localWon,false);return;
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
document.querySelectorAll('.reagent-choice').forEach(button=>button.addEventListener('click',()=>{if(button.dataset.gender==='male'||button.dataset.gender==='female'){state.gender=button.dataset.gender;applyGender();}}));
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
$('showJoinButton').addEventListener('click',showJoinRoom);
$('joinRoomButton').addEventListener('click',joinRoom);
$('cancelRoomButton').addEventListener('click',cancelRoom);
$('cancelJoinButton').addEventListener('click',cancelJoin);
$('copyRoomButton').addEventListener('click',shareRoomCode);
$('roomCodeInput').addEventListener('input',()=>{
 const input=$('roomCodeInput');
 input.value=input.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
});
$('roomCodeInput').addEventListener('keydown',event=>{if(event.key==='Enter')joinRoom();});
$('onlineStartButton').addEventListener('click',()=>{if(state.online?.role==='host'&&state.online.remote)showOnlineMatch();});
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