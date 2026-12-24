(() => {
'use strict';
const VERSION='0.13.23';
const $=id=>document.getElementById(id);
const screens=['homeScreen','charactersScreen','multiplayerScreen','matchScreen','resultScreen'];
const GENDERS={
 male:{label:'MALE REAGENT',short:'MALE',portrait:'./assets/reagent-male-portrait.webp'},
 female:{label:'FEMALE REAGENT',short:'FEMALE',portrait:'./assets/reagent-female-portrait.webp'}
};
const DIFFICULTY={
 easy:{label:'EASY',aiInterval:5200,counterWindow:1450,botDamage:7,optimalMin:54,optimalMax:82,targetDrift:9,targetSpeed:2.1,targetWobble:1.6,description:'RELAXED TRAINING · A slower moving release window with room to recover.'},
 normal:{label:'NORMAL',aiInterval:4100,counterWindow:1050,botDamage:10,optimalMin:62,optimalMax:78,targetDrift:17,targetSpeed:3.0,targetWobble:3,description:'STANDARD TRAINING · The release window drifts and tightens while you hold.'},
 hard:{label:'HARD',aiInterval:3200,counterWindow:760,botDamage:14,optimalMin:67,optimalMax:76,targetDrift:23,targetSpeed:4.0,targetWobble:4.4,description:'ELITE TRAINING · A narrow, fast-moving release window and aggressive rival pressure.'}
};
const state={
 gender:'male',difficulty:'normal',mode:'solo',online:null,remote:null,
 wins:0,losses:0,combo:0,armProgress:0,playerScore:50,enemyScore:50,
 activeOpponent:null,raf:null,running:false,resolved:false,matchStartedAt:0,
 targetPhase:0,targetWindow:null,
 nextRivalCheck:0,lastSync:0,lastTickAt:0,paused:false,
 stamina:100,isCharging:false,chargeStartedAt:0,chargeLevel:0,
 rivalAttackActive:false,rivalAttackEndsAt:0,rivalAttackDamage:0
};
try{
 const saved=JSON.parse(localStorage.getItem('murkoffArmWrestling')||'{}');
 state.wins=Number(saved.wins)||0;state.losses=Number(saved.losses)||0;
 if(saved.gender==='male'||saved.gender==='female')state.gender=saved.gender;
 if(DIFFICULTY[saved.difficulty])state.difficulty=saved.difficulty;
}catch(_){}
let roomSetupToken=0;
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
function localCallsign(role=state.online?.role||'host'){
 const value=String($('playerName')?.value||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,18);
 return value||(role==='guest'?'REAGENT-02':'REAGENT-01');
}
try{$('playerName').value=localStorage.getItem('murkoffReagentCallsign')||'';}catch(_){}
const localPlayer=()=>profile(localCallsign(),state.gender,'YOUR REAGENT');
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
function stopLoop(){
 state.running=false;
 if(state.raf)cancelAnimationFrame(state.raf);
 state.raf=null;
 state.isCharging=false;
 state.chargeLevel=0;
 if($('driveButton'))$('driveButton').classList.remove('is-charging');
}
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
 $('onlineLobbyPanel').classList.add('hidden');
 $('onlineReadyButton').classList.add('hidden');
 $('playerName').disabled=false;
 $('onlineStartButton').classList.add('hidden');
 $('onlineStartButton').disabled=true;
 $('onlineStartButton').querySelector('span').textContent='WAITING FOR PLAYER';
 renderRoomCode('------');
 $('roomCodeInput').value='';
 $('createRoomButton').disabled=false;
 $('joinRoomButton').disabled=false;
}
function clearPeerTimers(current){
 if(!current)return;
 ['peerOpenTimer','connectionWatchdog','connectionRetryTimer','reconnectTimer'].forEach(key=>{
  if(current[key]){clearTimeout(current[key]);current[key]=null;}
 });
}
function closePeer(){
 roomSetupToken++;
 stopLoop();
 const current=state.online;
 clearPeerTimers(current);
 if(current?.dc){try{current.dc.close();}catch(_){}}
 if(current?.peer){try{current.peer.destroy();}catch(_){}}
 state.online=null;state.remote=null;
 resetRoomUI();
 status("Create a room or join your friend's room.");
}
function localArmProgress(){return state.mode==='online'&&state.online?.role==='guest'?-state.armProgress:state.armProgress;}
function updateScores(){
 const player=clamp(Math.round(50+localArmProgress()/2),0,100);
 state.playerScore=player;state.enemyScore=100-player;
 $('playerScore').textContent=String(player);$('enemyScore').textContent=String(100-player);
 $('strengthFill').style.width=player+'%';
}
function impact(){
 const arena=$('arena');
 arena.classList.remove('shake');
 void arena.offsetWidth;
 arena.classList.add('shake');
 const ring=$('impactRing');
 ring.classList.remove('hit');
 void ring.offsetWidth;
 ring.classList.add('hit');
}
function animateClash(progress){
 const lead=clamp(progress/100,-1,1);
 const arena=$('arena');
 arena.style.setProperty('--pressure-shift',(lead*100)+'%');
 arena.classList.remove('push-left','push-right','push-even');
 arena.classList.add(lead>.08?'push-right':lead<-.08?'push-left':'push-even');
}
function updateArmVisual(){
 const progress=localArmProgress();
 animateClash(progress);
 updateScores();
 $('gripStatus').textContent=progress>8?'YOUR REAGENT ADVANTAGE':progress< -8?'RIVAL ADVANTAGE':'EVEN PRESSURE';
 $('arenaStatus').textContent=progress>8?'PLAYER CONTROL':progress< -8?'RIVAL CONTROL':'GRIP LOCKED';
}
function driveConfig(){
 if(state.mode==='online')return DIFFICULTY.normal;
 return DIFFICULTY[state.difficulty]||DIFFICULTY.normal;
}
// The release window is a moving target, not a fixed spot on the rail.
// The same elapsed-time calculation drives both its animation and hit validation.
function movingTargetWindow(elapsedMs,config,phase=state.targetPhase){
 const seconds=Math.max(0,Number(elapsedMs)||0)/1000;
 const baseWidth=Math.max(6,config.optimalMax-config.optimalMin);
 const baseCenter=(config.optimalMin+config.optimalMax)/2;
 const drift=config.targetDrift??12;
 const speed=config.targetSpeed??2.6;
 const wobble=config.targetWobble??2.2;
 const centerOffset=Math.sin(seconds*speed+phase)*drift+
  Math.sin(seconds*speed*1.73+phase*1.37)*wobble;
 const center=clamp(baseCenter+centerOffset,baseWidth/2+3,97-baseWidth/2);
 const pulse=.5+.5*Math.sin(seconds*speed*.87+phase*.53);
 const width=baseWidth*(.72+.28*pulse);
 return {min:center-width/2,max:center+width/2,center,width};
}
function renderDriveGauge(now=performance.now()){
 const visible=clamp(state.chargeLevel,0,100);
 if(state.isCharging){
  state.targetWindow=movingTargetWindow(now-state.chargeStartedAt,driveConfig(),state.targetPhase);
 }
 const target=state.targetWindow||movingTargetWindow(0,driveConfig(),state.targetPhase);
 $('driveTarget').style.left=target.min+'%';
 $('driveTarget').style.width=(target.max-target.min)+'%';
 $('driveFill').style.width=visible+'%';
 $('driveMarker').style.left=visible+'%';
 $('chargeValue').textContent=state.chargeLevel>100?'OVER':String(Math.round(state.chargeLevel)).padStart(2,'0')+'%';
 $('driveCard').classList.toggle('overstrain',state.chargeLevel>100);
}
function renderStamina(){
 const value=clamp(state.stamina,0,100);
 $('staminaFill').style.width=value+'%';
 $('staminaValue').textContent=Math.round(value)+'%';
 $('staminaFill').parentElement.classList.toggle('low',value<25);
}
function applyLocalPressure(points){
 const amount=clamp(Math.round(points),-8,24);
 if(state.mode==='solo'||state.online?.role==='host'){
  state.armProgress=clamp(state.armProgress+amount,-100,100);
  if(state.mode==='online')send({type:'armState',progress:state.armProgress});
 }else if(state.mode==='online'&&state.online?.role==='guest'){
  send({type:'drive',points:amount});
 }
 updateArmVisual();
}
function evaluateDrive(charge,stamina,config,combo,targetWindow){
 const value=clamp(Number(charge)||0,0,110);
 const min=targetWindow?.min??config.optimalMin;
 const max=targetWindow?.max??config.optimalMax;
 let points=0,label='WEAK PUSH',good=false,overstrain=false;
 const center=(min+max)/2;
 const half=(max-min)/2;
 if(value>92){
  points=-7;label='OVERSTRAIN';overstrain=true;
 }else if(value>=min&&value<=max){
  const precision=1-Math.abs(value-center)/(half||1);
  points=Math.round(12+precision*7);
  good=true;
  label=precision>.72?'CLEAN DRIVE':'SOLID DRIVE';
 }else if(value<min){
  points=Math.max(2,Math.round(3+value*.055));
  label='EARLY PUSH';
 }else{
  points=5;label='LATE PUSH';
 }
 const reserve=stamina<20?.62:stamina<40?.8:1;
 if(points>0)points=Math.round(points*reserve);
 if(good&&combo>0)points+=Math.min(4,combo);
 const staminaCost=overstrain?25:(value<min?8:11+value*.07);
 return {points,label,good,overstrain,staminaCost,targetMin:min,targetMax:max};
}
function beginDrive(){
 if(!state.running||state.resolved||state.rivalAttackActive||state.isCharging)return;
 if(state.stamina<8){
  $('roundFeedback').textContent='GRIP EXHAUSTED · TAKE A MOMENT TO RECOVER';
  $('timingTitle').textContent='Recover your grip.';
  return;
 }
 state.isCharging=true;
 state.chargeStartedAt=performance.now();
 state.chargeLevel=0;
 state.targetPhase=Math.random()*Math.PI*2;
 state.targetWindow=movingTargetWindow(0,driveConfig(),state.targetPhase);
 renderDriveGauge(state.chargeStartedAt);
 $('driveButton').classList.add('is-charging');
 $('driveButtonLabel').textContent='BUILDING PRESSURE';
 $('driveButtonHint').textContent='TRACK THE MOVING GREEN WINDOW';
 $('timingTitle').textContent='Hold steady…';
 $('roundFeedback').textContent='POWER BUILDING · TRACK THE MOVING GREEN WINDOW';
}
function releaseDrive(){
 if(!state.isCharging||!state.running||state.resolved)return;
 const now=performance.now();
 const elapsed=now-state.chargeStartedAt;
 state.chargeLevel=clamp(elapsed/1150*100,0,110);
 state.targetWindow=movingTargetWindow(elapsed,driveConfig(),state.targetPhase);
 renderDriveGauge(now);
 state.isCharging=false;
 $('driveButton').classList.remove('is-charging');
 $('driveButtonLabel').textContent='HOLD TO DRIVE';
 $('driveButtonHint').textContent='TRACK THE MOVING GREEN WINDOW';
 const result=evaluateDrive(state.chargeLevel,state.stamina,driveConfig(),state.combo,state.targetWindow);
 state.stamina=clamp(state.stamina-result.staminaCost,0,100);
 if(result.good){
  state.combo++;
  $('timingTitle').textContent=result.label==='CLEAN DRIVE'?'Perfect release. Drive through.':'Good release. Keep the pressure.';
 }else{
  state.combo=0;
  $('timingTitle').textContent=result.overstrain?'You pushed past your limit.':'You lost power on the release.';
 }
 $('phaseLabel').textContent='GRIP CONTROL / HOLD & RELEASE';
 $('roundFeedback').textContent=result.label+' · '+(result.points>=0?'+':'')+result.points+' ARM CONTROL';
 $('lastHitLabel').textContent=result.label;
 applyLocalPressure(result.points);
 if(result.points>0)impact();
 renderStamina();
 renderDriveGauge();
 if(result.overstrain){
  $('driveCard').classList.add('overstrain-flash');
  setTimeout(()=>$('driveCard').classList.remove('overstrain-flash'),360);
 }
}
function botTurn(now){
 if(state.rivalAttackActive||state.isCharging)return;
 const ai=driveConfig();
 state.rivalAttackActive=true;
 state.rivalAttackEndsAt=now+ai.counterWindow;
 state.rivalAttackDamage=ai.botDamage;
 $('counterButton').classList.remove('hidden');
 $('driveButton').disabled=true;
 $('driveButtonLabel').textContent='RIVAL ATTACK';
 $('driveButtonHint').textContent='COUNTER THE ATTACK BELOW';
 $('arenaStatus').textContent='RIVAL WINDING UP';
 $('timingTitle').textContent='The rival is winding up.';
 $('timingHint').textContent='Watch the counter window. Hit COUNTER before it closes to turn the rival’s push against them.';
 $('roundFeedback').textContent='INCOMING PUSH · COUNTER NOW';
 $('counterButton').classList.add('counter-live');
}
function resolveBotAttack(now){
 state.rivalAttackActive=false;
 $('counterButton').classList.add('hidden');
 $('counterButton').classList.remove('counter-live');
 $('driveButton').disabled=false;
 $('driveButtonLabel').textContent='HOLD TO DRIVE';
 $('driveButtonHint').textContent='TRACK THE MOVING GREEN WINDOW';
 state.armProgress=clamp(state.armProgress-state.rivalAttackDamage,-100,100);
 state.combo=0;
 $('timingTitle').textContent='The rival broke through.';
 $('timingHint').textContent='Recover your grip, build pressure and counter the next attack.';
 $('roundFeedback').textContent='RIVAL HIT · -'+state.rivalAttackDamage+' ARM CONTROL';
 $('lastHitLabel').textContent='RIVAL HIT';
 state.nextRivalCheck=now+driveConfig().aiInterval;
 updateArmVisual();
}
function registerCounter(){
 if(!state.running||state.resolved||!state.rivalAttackActive){
  toast('WAIT FOR THE RIVAL TO ATTACK');
  return;
 }
 const now=performance.now();
 if(now>state.rivalAttackEndsAt){
  resolveBotAttack(now);
  return;
 }
 state.rivalAttackActive=false;
 $('counterButton').classList.add('hidden');
 $('counterButton').classList.remove('counter-live');
 $('driveButton').disabled=false;
 $('driveButtonLabel').textContent='HOLD TO DRIVE';
 $('driveButtonHint').textContent='TRACK THE MOVING GREEN WINDOW';
 state.stamina=clamp(state.stamina-9,0,100);
 state.combo++;
 const counterPoints=14+Math.min(4,state.combo-1);
 $('timingTitle').textContent='Counter successful. Take control.';
 $('timingHint').textContent='The rival left an opening. Use your grip while they recover.';
 $('roundFeedback').textContent='COUNTER SUCCESSFUL · +'+counterPoints+' ARM CONTROL';
 $('lastHitLabel').textContent='COUNTER';
 state.nextRivalCheck=now+Math.round(driveConfig().aiInterval*.82);
 applyLocalPressure(counterPoints);
 renderStamina();
 impact();
}
function armFightTick(now){
 if(!state.running||state.resolved)return;
 const dt=clamp((now-state.lastTickAt)/1000,0,.06);
 state.lastTickAt=now;
 if(state.isCharging){
  state.chargeLevel=clamp((now-state.chargeStartedAt)/1150*100,0,110);
  renderDriveGauge();
 }else{
  state.stamina=clamp(state.stamina+7.5*dt,0,100);
  renderStamina();
 }
 if(state.mode==='solo'){
  if(!state.rivalAttackActive&&now>=state.nextRivalCheck)botTurn(now);
  else if(state.rivalAttackActive){
   const remaining=Math.max(0,state.rivalAttackEndsAt-now);
   $('counterTimer').textContent=(remaining/1000).toFixed(1)+' S';
   if(now>=state.rivalAttackEndsAt)resolveBotAttack(now);
  }
 }
 if(state.mode==='online'&&state.online?.role==='host'&&now-state.lastSync>120){
  state.lastSync=now;
  send({type:'armState',progress:state.armProgress});
 }
 if(state.mode!=='online'||state.online?.role==='host'){
  if(state.armProgress>=100){
   if(state.mode==='online')send({type:'matchEnd',winner:'host'});
   finishArmFight(true,false);return;
  }
  if(state.armProgress<=-100){
   if(state.mode==='online')send({type:'matchEnd',winner:'guest'});
   finishArmFight(false,false);return;
  }
 }
 state.raf=requestAnimationFrame(armFightTick);
}
function startArmLoop(){
 state.lastTickAt=performance.now();
 state.running=true;
 state.raf=requestAnimationFrame(armFightTick);
}
function startArmFight(){
 stopLoop();
 state.resolved=false;
 state.paused=false;
 state.armProgress=0;
 state.combo=0;
 state.stamina=100;
 state.isCharging=false;
 state.chargeLevel=0;
 state.rivalAttackActive=false;
 state.rivalAttackDamage=0;
 state.lastSync=0;
 const now=performance.now();
 state.matchStartedAt=now;
 state.nextRivalCheck=now+(driveConfig().aiInterval*.72);
 const config=driveConfig();
 state.targetPhase=Math.random()*Math.PI*2;
 state.targetWindow=movingTargetWindow(0,config,state.targetPhase);
 $('arena').style.setProperty('--pressure-shift','0%');
 $('driveButton').disabled=false;
 $('driveButton').classList.remove('is-charging');
 $('driveButtonLabel').textContent='HOLD TO DRIVE';
 $('driveButtonHint').textContent='TRACK THE MOVING GREEN WINDOW';
 $('counterButton').classList.add('hidden');
 $('counterButton').classList.remove('counter-live');
 $('roundLabel').textContent=state.mode==='online'?'LIVE 1 VS 1':config.label+' BOT';
 $('arenaStatus').textContent='GRIP READY';
 $('gripStatus').textContent='EVEN PRESSURE';
 $('phaseLabel').textContent='GRIP CONTROL / HOLD & RELEASE';
 $('timingTitle').textContent='Build pressure. Track the moving green.';
 $('timingHint').textContent='Hold to build force. The green window moves while you charge — release when your marker enters it. Holding too long strains your grip.';
 $('chargeValue').textContent='00%';
 renderDriveGauge(now);
 $('counterTimer').textContent=(config.counterWindow/1000).toFixed(1)+' S';
 $('roundFeedback').textContent='HOLD TO BUILD PRESSURE · TRACK THE MOVING GREEN WINDOW.';
 updateArmVisual();
 renderDriveGauge();
 renderStamina();
 startArmLoop();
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
function makeRoomCode(){return String(Math.floor(100000+Math.random()*900000));}
function sendHello(){
 const current=state.online;
 if(!current?.localId||!current.dc?.open)return;
 send({
  type:'hello',
  protocol:1,
  id:current.localId,
  role:current.role,
  name:localCallsign(current.role),
  gender:state.gender,
  ready:current.role==='host'
 });
}
function renderLobbySlot(number,player){
 const suffix=number===1?'One':'Two';
 $('lobbyPlayer'+suffix+'Portrait').src=(GENDERS[player.gender]||GENDERS.male).portrait;
 $('lobbyPlayer'+suffix+'Portrait').alt='Player '+String(number)+' '+player.name;
 $('lobbyPlayer'+suffix+'Name').textContent=player.name;
 $('lobbyPlayer'+suffix+'Status').textContent=player.status;
}
function renderLobby(){
 const current=state.online;
 const panel=$('onlineLobbyPanel');
 if(!current){panel.classList.add('hidden');return;}
 panel.classList.remove('hidden');
 const attempts=current.connectionAttempts||0;
 let playerOne,playerTwo,lobbyMessage;
 if(current.role==='host'){
  playerOne={
   name:localCallsign('host'),gender:state.gender,
   status:current.localId?'ROOM ONLINE · HOST READY':'CONNECTING TO SIGNAL SERVER'
  };
  if(current.remote){
   playerTwo={
    name:current.remote.name,gender:current.remote.gender,
    status:current.remote.ready?'CONNECTED · READY':'CONNECTED · NOT READY'
   };
  }else if(current.connectionPending){
   playerTwo={name:'PLAYER 02',gender:'female',status:'INCOMING CONNECTION · VERIFYING'};
  }else if(current.connectionFailed){
   playerTwo={name:'PLAYER 02 NOT REACHED',gender:'female',status:'CONNECTION FAILED · ROOM STILL OPEN'};
  }else{
   playerTwo={name:'WAITING FOR PLAYER 02',gender:'female',status:'SHARE CODE · WAITING AT TABLE'};
  }
  lobbyMessage=current.remote?.ready
   ?'BOTH REAGENTS READY · HOST CAN START'
   :current.remote
    ?'PLAYER 02 CONNECTED · WAITING FOR READY'
    :current.connectionPending
     ?'PLAYER 02 IS CONNECTING · VERIFYING DATA CHANNEL'
     :current.localId
      ?'ROOM ONLINE · SHARE CODE WITH PLAYER 02'
      :'OPENING PRIVATE ROOM · PLEASE WAIT';
 }else{
  playerOne=current.remote
   ?{name:current.remote.name,gender:current.remote.gender,status:current.remote.ready?'HOST · READY':'HOST · CONNECTED'}
   :{
    name:current.connectionFailed?'HOST NOT REACHED':'WAITING FOR PLAYER 01',
    gender:'male',
    status:current.connectionFailed?'CHECK CODE OR HOST STATUS':
     current.connectionPending?'ESTABLISHING DATA CHANNEL':
     attempts?'HOST LOOKUP · RETRY '+attempts+'/'+MAX_ROOM_CONNECT_ATTEMPTS:
     current.localId?'SIGNAL SERVER ONLINE · LOOKING FOR HOST':'CONNECTING TO SIGNAL SERVER'
   };
  playerTwo={
   name:localCallsign('guest'),gender:state.gender,
   status:current.localReady?'YOU · READY':
    current.connected?'CONNECTED · PRESS READY':
    current.connectionFailed?'NOT CONNECTED · TRY AGAIN':
    current.connectionPending?'CONNECTING TO HOST':
    current.localId?'CONTACTING PLAYER 01':'CONNECTING TO SIGNAL SERVER'
  };
  lobbyMessage=current.connectionFailed
   ?'HOST NOT FOUND · CHECK THAT PLAYER 01 IS STILL IN THE ROOM'
   :current.connected&&current.remote
    ?current.localReady?'PLAYER 02 READY · WAITING FOR HOST':'CONNECTED · PLAYER 02 MUST CONFIRM READY'
    :current.connectionPending
     ?'ROOM FOUND · ESTABLISHING DIRECT DATA CHANNEL'
     :attempts
      ?'HOST LOOKUP IN PROGRESS · ATTEMPT '+attempts+'/'+MAX_ROOM_CONNECT_ATTEMPTS
      :current.localId
       ?'SIGNAL SERVER ONLINE · SEARCHING FOR PLAYER 01'
       :'CONNECTING TO PEERJS SIGNAL SERVER';
 }
 renderLobbySlot(1,playerOne);
 renderLobbySlot(2,playerTwo);
 const connected=!!current.connected&&!!current.remote;
 $('onlineReadyButton').classList.toggle('hidden',!(current.role==='guest'&&connected));
 $('onlineReadyButton').disabled=!!current.localReady||!connected;
 $('onlineReadyButton').textContent=current.localReady?'READY · WAITING FOR HOST':"I'M READY";
 $('onlineStartButton').classList.remove('hidden');
 if(current.role==='host'){
  $('onlineStartButton').disabled=!connected||!current.remote.ready;
  $('onlineStartButton').querySelector('span').textContent=current.remote?.ready?'START DUEL':connected?'WAITING FOR PLAYER 02':'WAITING FOR PLAYER';
 }else{
  $('onlineStartButton').disabled=true;
  $('onlineStartButton').querySelector('span').textContent='WAITING FOR HOST';
 }
 if(current.turnConfigured&&current.turnExpiresAt){
  const minutes=Math.max(0,Math.floor((current.turnExpiresAt-Date.now())/60000));
  $('lobbyStatusText').textContent=lobbyMessage+' · RELAY '+minutes+' MIN LEFT';
 }else{
  $('lobbyStatusText').textContent=lobbyMessage;
 }
}
function markOnlineReady(){
 const current=state.online;
 if(!current||current.role!=='guest'||!current.connected||!current.remote||current.localReady)return;
 current.localReady=true;
 renderLobby();
 status('YOU ARE READY · WAITING FOR PLAYER 01');
 send({type:'ready',protocol:1,id:current.localId,name:localCallsign('guest')});
}
const MAX_ROOM_CONNECT_ATTEMPTS=6;
const ROOM_CONNECTION_TIMEOUT_MS=25000;
function finishRoomJoinFailure(message){
 const current=state.online;
 if(!current||current.role!=='guest')return;
 current.connectionPending=false;
 current.connectionFailed=true;
 current.lastConnectionError=message;
 if(current.peerOpenTimer){clearTimeout(current.peerOpenTimer);current.peerOpenTimer=null;}
 if(current.connectionWatchdog){clearTimeout(current.connectionWatchdog);current.connectionWatchdog=null;}
 if(current.connectionRetryTimer){clearTimeout(current.connectionRetryTimer);current.connectionRetryTimer=null;}
 if(current.dc){const old=current.dc;current.dc=null;try{old.close();}catch(_){}}
 renderLobby();
 const relayHint=!current.turnConfigured&&/WEBRTC|DIRECT CONNECTION|ICE|TIMED OUT/i.test(String(current.lastConnectionError||message));
 status(relayHint?message+' · TURN RELAY MAY BE REQUIRED · CHECK SETTINGS':message);
 $('joinRoomButton').disabled=false;
 $('onlineStartButton').classList.add('hidden');
 $('onlineStartButton').disabled=true;
}
function retryRoomConnection(reason){
 const current=state.online;
 if(!current||current.role!=='guest'||current.connected||current.connectionRetryTimer)return;
 if(current.connectionWatchdog){clearTimeout(current.connectionWatchdog);current.connectionWatchdog=null;}
 if(current.dc){
  const previous=current.dc;
  current.dc=null;
  current.connectionPending=false;
  try{previous.close();}catch(_){}
 }
 if(current.connectionAttempts>=MAX_ROOM_CONNECT_ATTEMPTS){
  finishRoomJoinFailure('ROOM NOT REACHED · CHECK THE SIX-DIGIT CODE AND MAKE SURE THE HOST ROOM IS OPEN');
  return;
 }
 const nextAttempt=current.connectionAttempts+1;
 current.connectionFailed=false;
 current.lastConnectionError=reason||'ROOM NOT READY';
 renderLobby();
 status((reason||'HOST NOT READY')+' · RETRY '+nextAttempt+'/'+MAX_ROOM_CONNECT_ATTEMPTS);
 const retryDelay=Math.min(1200+current.connectionAttempts*900,4500);
 current.connectionRetryTimer=setTimeout(()=>{
  current.connectionRetryTimer=null;
  if(state.online!==current||current.connected||!current.peer||current.peer.destroyed)return;
  if(current.peer.disconnected){
   status('SIGNAL SERVER RECONNECTING…');
   try{current.peer.reconnect();}catch(error){console.warn('PeerJS reconnect failed.',error);}
   return;
  }
  connectToRoom(current.peer,current.roomCode);
 },retryDelay);
}
function connectToRoom(peer,code){
 const current=state.online;
 if(!current||current.role!=='guest'||current.peer!==peer||current.connected||current.connectionPending)return;
 if(current.connectionAttempts>=MAX_ROOM_CONNECT_ATTEMPTS){
  finishRoomJoinFailure('ROOM NOT REACHED · CHECK THE SIX-DIGIT CODE AND MAKE SURE THE HOST ROOM IS OPEN');
  return;
 }
 current.connectionAttempts++;
 current.connectionPending=true;
 current.connectionFailed=false;
 const attempt=current.connectionAttempts;
 renderLobby();
 status(attempt===1?'CONTACTING HOST ROOM · '+code:'RETRYING HOST LOOKUP · '+attempt+'/'+MAX_ROOM_CONNECT_ATTEMPTS);
 let connection;
 try{
  connection=peer.connect('MURKOFF-'+code,{
   reliable:true,
   serialization:'json',
   metadata:{app:'murkoff-reagent-arm-wrestling',protocol:1,roomCode:code}
  });
 }catch(error){
  console.warn('PeerJS could not create the room connection.',error);
  current.connectionPending=false;
  retryRoomConnection('CONNECTION SETUP FAILED');
  return;
 }
 current.dc=connection;
 wire(connection);
}
function wire(connection){
 const current=state.online;
 if(!current)return;
 const opened=()=>{
  if(state.online!==current||current.dc!==connection)return;
  if(current.connectionWatchdog){clearTimeout(current.connectionWatchdog);current.connectionWatchdog=null;}
  current.connected=true;
  current.connectionPending=false;
  current.connectionFailed=false;
  sendHello();
  renderLobby();
  status('DIRECT CONNECTION ESTABLISHED · LOBBY OPEN');
  if(current.remote)maybeStartReady();
 };
 connection.on('open',opened);
 connection.on('data',payload=>{
  let message=payload;
  if(typeof payload==='string'){try{message=JSON.parse(payload);}catch(_){return;}}
  peerMessage(message);
 });
 connection.on('close',()=>{
  if(state.online!==current||current.dc!==connection)return;
  const wasConnected=current.connected;
  current.connected=false;
  current.connectionPending=false;
  current.dc=null;
  current.localReady=false;
  if(current.connectionWatchdog){clearTimeout(current.connectionWatchdog);current.connectionWatchdog=null;}
  if(current.role==='guest'&&!wasConnected){renderLobby();retryRoomConnection('ROOM CONNECTION CLOSED');}
  else if(current.role==='host'){
   current.remote=null;
   current.connectionFailed=false;
   renderLobby();
   status('PLAYER DISCONNECTED · ROOM IS OPEN AGAIN');
  }else if(wasConnected){
   renderLobby();
   status('CONNECTION LOST · RETURN TO MULTIPLAYER AND REJOIN');
  }
 });
 connection.on('error',error=>{
  console.warn('PeerJS data connection error.',error);
  if(state.online!==current||current.dc!==connection)return;
  const detail=String(error?.type||error?.message||'DATA CHANNEL ERROR').toUpperCase();
  if(current.role==='guest'&&!current.connected){
   retryRoomConnection(detail==='PEER-UNAVAILABLE'?'HOST ROOM NOT ACTIVE':'DIRECT CONNECTION FAILED · '+detail);
  }else if(current.role==='host'&&!current.connected){
   // A failed incoming channel must release the host's pending slot.
   // Otherwise later retries are rejected forever as a duplicate connection.
   current.connectionPending=false;
   current.connectionFailed=true;
   current.lastConnectionError=detail;
   current.dc=null;
   if(current.connectionWatchdog){clearTimeout(current.connectionWatchdog);current.connectionWatchdog=null;}
   try{connection.close();}catch(_){}
   renderLobby();
   status('PLAYER 02 CONNECTION FAILED · ROOM IS OPEN FOR RETRY');
  }else{
   status('CONNECTION ERROR · '+detail);
  }
 });
 const pc=connection.peerConnection;
 if(pc&&typeof pc.addEventListener==='function'){
  pc.addEventListener('iceconnectionstatechange',()=>{
   if(state.online!==current||current.dc!==connection||current.connected)return;
   const iceState=pc.iceConnectionState;
   if(iceState==='failed'){
    if(current.role==='guest')retryRoomConnection('ICE PATH FAILED · TRYING ANOTHER ROUTE');
    else{
     current.connectionPending=false;current.dc=null;current.connectionFailed=true;
     try{connection.close();}catch(_){}
     renderLobby();
     status('NETWORK PATH FAILED · WAITING FOR PLAYER 02 TO RETRY');
    }
   }else if(iceState==='checking'){
    status('CHECKING NETWORK ROUTE · PLEASE WAIT…');
   }
  });
  pc.addEventListener('connectionstatechange',()=>{
   if(state.online!==current||current.dc!==connection||current.connected)return;
   if(pc.connectionState==='failed'){
    if(current.role==='guest')retryRoomConnection('WEBRTC PATH FAILED · RETRYING');
    else{
     current.connectionPending=false;current.dc=null;current.connectionFailed=true;
     try{connection.close();}catch(_){}
     renderLobby();
     status('WEBRTC PATH FAILED · WAITING FOR PLAYER 02 TO RETRY');
    }
   }
  });
  pc.addEventListener('icecandidateerror',event=>{
   if(state.online!==current)return;
   console.warn('ICE candidate error.',event.errorCode,event.url,event.errorText);
  });
 }
 current.connectionWatchdog=setTimeout(()=>{
  if(state.online!==current||current.dc!==connection||connection.open)return;
  if(current.role==='guest')retryRoomConnection('CONNECTION TIMED OUT');
  else{
   current.connectionPending=false;
   current.dc=null;
   current.connectionFailed=true;
   current.lastConnectionError='DATA CHANNEL OPEN TIMEOUT';
   try{connection.close();}catch(_){}
   renderLobby();
   status('NETWORK ROUTE TIMED OUT · PLAYER 02 CAN RETRY');
  }
 },ROOM_CONNECTION_TIMEOUT_MS);
 if(connection.open)opened();
}
async function loadIceServerConfiguration(){
 let endpoint='',raw='',expiresAt=0;
 try{
  endpoint=localStorage.getItem('murkoffTurnCredentialsUrl')||'';
  raw=localStorage.getItem('murkoffTurnCredentialsJson')||'';
  expiresAt=Number(localStorage.getItem('murkoffTurnCredentialsExpiresAt'))||0;
 }catch(_){}
 if(raw){
  if(!expiresAt||Date.now()>=expiresAt){
   try{
    localStorage.removeItem('murkoffTurnCredentialsJson');
    localStorage.removeItem('murkoffTurnCredentialsExpiresAt');
   }catch(_){}
   throw new Error('FREE TURN CREDENTIALS EXPIRED · GENERATE AND IMPORT A NEW JSON FILE IN SETTINGS');
  }
  let iceServers;
  try{iceServers=validateTurnIceServers(JSON.parse(raw));}
  catch(error){throw new Error('SAVED TURN CREDENTIALS INVALID · IMPORT THE JSON FILE AGAIN');}
  const hasStun=iceServers.some(server=>{
   const urls=Array.isArray(server?.urls)?server.urls:[server?.urls];
   return urls.some(url=>typeof url==='string'&&/^stun:/i.test(url));
  });
  if(!hasStun)iceServers.unshift({urls:'stun:stun.l.google.com:19302'});
  return {iceServers,turnConfigured:true,turnExpiresAt:expiresAt};
 }
 if(!endpoint){
  return {iceServers:[{urls:'stun:stun.l.google.com:19302'}],turnConfigured:false};
 }
 let parsed;
 try{parsed=new URL(endpoint);}catch(_){throw new Error('TURN SETTINGS INVALID · OPEN SETTINGS / NETWORK RELAY');}
 if(parsed.protocol!=='https:')throw new Error('TURN ENDPOINT MUST USE HTTPS');
 const response=await fetch(parsed.href,{method:'GET',cache:'no-store',mode:'cors'});
 if(!response.ok)throw new Error('TURN CREDENTIALS REQUEST FAILED · HTTP '+response.status);
 let payload;
 try{payload=await response.json();}catch(_){throw new Error('TURN SERVICE RETURNED INVALID JSON');}
 const supplied=extractIceServerList(payload);
 const iceServers=validateTurnIceServers(supplied);
 const hasStun=iceServers.some(server=>{
  const urls=Array.isArray(server?.urls)?server.urls:[server?.urls];
  return urls.some(url=>typeof url==='string'&&/^stun:/i.test(url));
 });
 if(!hasStun)iceServers.unshift({urls:'stun:stun.l.google.com:19302'});
 return {iceServers,turnConfigured:true};
}

async function attachPeer(role,code,setupToken=roomSetupToken){
 if(typeof window.Peer!=='function')throw new Error('MULTIPLAYER SERVICE UNAVAILABLE · CHECK YOUR INTERNET CONNECTION');
 status('PREPARING NETWORK ROUTE…');
 const iceConfiguration=await loadIceServerConfiguration();
 if(setupToken!==roomSetupToken)return;
 const peerOptions={
  host:'0.peerjs.com',
  port:443,
  path:'/',
  secure:true,
  key:'peerjs',
  debug:2,
  config:{
   iceServers:iceConfiguration.iceServers,
   sdpSemantics:'unified-plan'
  }
 };
 const peer=role==='host'
  ?new window.Peer('MURKOFF-'+code,peerOptions)
  :new window.Peer(undefined,peerOptions);
 state.online={
  role,peer,dc:null,connected:false,connectionPending:false,remote:null,localId:'',roomCode:code,
  turnConfigured:iceConfiguration.turnConfigured,
  turnExpiresAt:iceConfiguration.turnExpiresAt||0,
  localReady:false,connectionFailed:false,connectionAttempts:0,
  peerOpenTimer:null,connectionWatchdog:null,connectionRetryTimer:null,reconnectTimer:null
 };
 $('playerName').disabled=true;
 renderLobby();
 state.remote=null;
 state.online.peerOpenTimer=setTimeout(()=>{
  const current=state.online;
  if(current?.peer!==peer||current.localId)return;
  current.connectionFailed=true;
  current.lastConnectionError='PEER SERVER DID NOT OPEN';
  renderLobby();
  status('ROOM SERVICE NOT RESPONDING · CHECK YOUR INTERNET AND TRY AGAIN');
  if(role==='guest')$('joinRoomButton').disabled=false;
 },15000);
 peer.on('open',id=>{
  const current=state.online;
  if(current?.peer!==peer)return;
  if(current.peerOpenTimer){clearTimeout(current.peerOpenTimer);current.peerOpenTimer=null;}
  current.localId=id;
  current.connectionFailed=false;
  if(role==='host'){
   renderRoomCode(code);
   renderLobby();
   status('ROOM READY · PLAYER 01 · SHARE THE CODE');
  }else{
   $('joinRoomButton').disabled=true;
   renderLobby();
   status('SIGNAL SERVER READY · LOOKING FOR PLAYER 01');
   connectToRoom(peer,code);
  }
 });
 if(role==='host')peer.on('connection',connection=>{
  const current=state.online;
  if(!current||current.peer!==peer)return;
  if(current.connected){connection.close();return;}
  if(current.connectionPending&&current.dc){
   // A guest may retry while an older WebRTC negotiation is still pending.
   // Replace that stale attempt only when it is the same guest peer.
   if(current.dc.peer!==connection.peer){connection.close();return;}
   const stale=current.dc;
   current.dc=null;
   current.connectionPending=false;
   if(current.connectionWatchdog){clearTimeout(current.connectionWatchdog);current.connectionWatchdog=null;}
   try{stale.close();}catch(_){}
  }
  current.dc=connection;
  current.connectionPending=true;
  current.connectionFailed=false;
  renderLobby();
  wire(connection);
 });
 peer.on('error',error=>{
  const current=state.online;
  if(!current||current.peer!==peer)return;
  console.warn('PeerJS room error.',error);
  if(role==='host'&&error?.type==='webrtc'){
   const failedConnection=current.dc;
   if(current.connectionWatchdog){clearTimeout(current.connectionWatchdog);current.connectionWatchdog=null;}
   current.connectionPending=false;
   current.connectionFailed=true;
   current.lastConnectionError=String(error?.message||error);
   current.dc=null;
   if(failedConnection){try{failedConnection.close();}catch(_){}}
   renderLobby();
   status(current.turnConfigured
    ?'WEBRTC NEGOTIATION FAILED · PLAYER 02 CAN RETRY'
    :'WEBRTC FAILED · TURN RELAY MAY BE REQUIRED · CHECK SETTINGS');
   return;
  }
  if(role==='host'&&error?.type==='unavailable-id'){
   current.connectionFailed=true;
   current.localId='';
   renderRoomCode('------');
   renderLobby();
   status('ROOM CODE ALREADY IN USE · CANCEL AND CREATE A NEW ROOM');
   return;
  }
  if(role==='guest'&&!current.connected&&['peer-unavailable','webrtc','network'].includes(error?.type)){
   retryRoomConnection(error.type==='peer-unavailable'?'ROOM NOT READY YET':'SIGNAL OR WEBRTC RETRY');
   return;
  }
  if(error?.type==='unavailable-id'&&role==='host'){
   status('ROOM CODE ALREADY IN USE · CANCEL AND CREATE A NEW ROOM');
   return;
  }
  if(error?.type==='peer-unavailable'){
   finishRoomJoinFailure('ROOM NOT FOUND · CHECK THE SIX-DIGIT CODE AND MAKE SURE THE HOST IS ONLINE');
   return;
  }
  if(error?.type==='browser-incompatible'){
   finishRoomJoinFailure('THIS BROWSER CANNOT START WEBRTC · OPEN THE GAME IN SAFARI OR CHROME');
   return;
  }
  if(error?.type==='network'||error?.type==='server-error'||error?.type==='socket-error'||error?.type==='socket-closed'){
   status('SIGNAL SERVICE UNAVAILABLE · CHECK INTERNET AND TRY AGAIN');
   if(role==='guest')$('joinRoomButton').disabled=false;
   return;
  }
  status('CONNECTION ERROR · '+String(error?.type||'UNKNOWN ERROR').toUpperCase());
 });
 peer.on('disconnected',()=>{
  const current=state.online;
  if(!current||current.peer!==peer)return;
  status('SIGNAL SERVICE INTERRUPTED · RECONNECTING…');
  if(current.reconnectTimer)clearTimeout(current.reconnectTimer);
  current.reconnectTimer=setTimeout(()=>{
   current.reconnectTimer=null;
   if(state.online!==current||peer.destroyed||!peer.disconnected)return;
   try{peer.reconnect();}catch(error){console.warn('PeerJS signal reconnect failed.',error);}
  },900);
 });
}
async function createRoom(){
 closePeer();
 const setupToken=roomSetupToken;
 const code=makeRoomCode();
 $('roomActions').classList.remove('hidden');
 $('hostRoomPanel').classList.remove('hidden');
 $('joinRoomPanel').classList.add('hidden');
 $('roomCodeInput').value='';
 renderRoomCode('------');
 $('onlineStartButton').classList.remove('hidden');
 $('onlineStartButton').disabled=true;
 $('onlineStartButton').querySelector('span').textContent='WAITING FOR PLAYER';
 status('CREATING PRIVATE ROOM…');
 try{await attachPeer('host',code,setupToken);}
 catch(error){
  if(setupToken!==roomSetupToken)return;
  status(error.message||'COULD NOT CREATE ROOM');
  $('hostRoomPanel').classList.add('hidden');
  $('onlineStartButton').classList.add('hidden');
  $('playerName').disabled=false;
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
 status('ENTER YOUR FRIEND\'S SIX-DIGIT CODE');
}
async function joinRoom(){
 const code=$('roomCodeInput').value.replace(/\D/g,'').slice(0,6);
 $('roomCodeInput').value=code;
 if(code.length!==6){status('ENTER ALL SIX DIGITS OF THE ROOM CODE');return;}
 closePeer();
 const setupToken=roomSetupToken;
 $('roomActions').classList.remove('hidden');
 $('hostRoomPanel').classList.add('hidden');
 $('joinRoomPanel').classList.remove('hidden');
 $('joinRoomButton').disabled=true;
 $('onlineStartButton').classList.remove('hidden');
 $('onlineStartButton').disabled=true;
 $('onlineStartButton').querySelector('span').textContent='CONNECTING…';
 status('CONNECTING TO ROOM…');
 try{await attachPeer('guest',code,setupToken);}
 catch(error){
  if(setupToken!==roomSetupToken)return;
  status(error.message||'COULD NOT JOIN ROOM');
  $('joinRoomButton').disabled=false;
  $('playerName').disabled=false;
 }
}
function cancelRoom(){closePeer();}
function cancelJoin(){closePeer();}
async function shareRoomCode(){
 const value=$('roomCodeValue').textContent;
 if(state.online?.role==='host'&&!state.online.localId){
  toast('ROOM IS STILL OPENING · PLEASE WAIT');
  return;
 }
 if(!value||value==='------')return;
 const invite='Join my Reagent arm-wrestling duel. Room code: '+value;
 if(navigator.share){
  try{await navigator.share({title:'Murkoff Recreation Duel',text:invite});return;}
  catch(error){if(error?.name==='AbortError')return;}
 }
 copy(value);
}
function maybeStartReady(){
 if(!state.online)return;
 renderLobby();
 if(!state.online.connected||!state.online.remote)return;
 if(state.online.role==='host'){
  status(state.online.remote.ready?'BOTH REAGENTS READY · START THE DUEL':'PLAYER 02 CONNECTED · WAITING FOR READY');
 }else{
  $('joinRoomPanel').classList.add('hidden');
  status(state.online.localReady?'PLAYER 02 READY · WAITING FOR HOST':'CONNECTED · CONFIRM WHEN READY');
 }
}
function send(message){
 const connection=state.online?.dc;
 if(!connection?.open)return;
 try{connection.send(message);}
 catch(error){console.warn('Could not send multiplayer message.',error);}
}
function peerMessage(message){
 if(!state.online||!message||typeof message!=='object')return;
 if(message.type==='hello'){
  if(message.id===state.online.localId)return;
  if((message.protocol&&message.protocol!==1)||!['male','female'].includes(message.gender))return;
  const previous=state.online.remote;
  state.online.remote={
   id:message.id,
   name:String(message.name||'REAGENT').replace(/[\u0000-\u001f\u007f]/g,'').slice(0,18),
   gender:message.gender,
   ready:message.ready===true||previous?.ready===true
  };
  maybeStartReady();return;
 }
 if(message.type==='ready'&&state.online.role==='host'&&state.online.remote&&message.id===state.online.remote.id){
  state.online.remote.ready=true;
  maybeStartReady();
  return;
 }
 if(message.type==='beginMatch'&&state.online.role==='guest'&&state.online.connected&&state.online.localReady){
  showOnlineMatch(false);return;
 }
 if(message.type==='drive'&&state.online.role==='host'&&state.running){
  const points=clamp(Number(message.points)||0,-8,24);
  state.armProgress=clamp(state.armProgress-points,-100,100);
  send({type:'armState',progress:state.armProgress});
  updateArmVisual();
  return;
 }
 if(message.type==='armState'&&state.online.role==='guest'){
  if(Number.isFinite(message.progress)){state.armProgress=clamp(message.progress,-100,100);updateArmVisual();}
  return;
 }
 if(message.type==='matchEnd'){
  const localWon=message.winner===state.online.role;
  state.armProgress=message.winner==='host'?100:-100;
  finishArmFight(localWon,false);
  return;
 }
}

function showOnlineMatch(notifyGuest=true){
 if(!state.online?.remote||!state.online.connected)return;
 if(state.online.role==='host'&&!state.online.remote.ready){toast('WAIT FOR PLAYER 02 TO CONFIRM READY');return;}
 if(state.online.role==='guest'&&!state.online.localReady)return;
 state.online.matchStarted=true;
 state.mode='online';stopLoop();state.activeOpponent=null;
 const player=profile(localCallsign(state.online.role),state.gender,'YOUR REAGENT');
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
function loadTurnRelaySettings(){
 let endpoint='',expiresAt=0,raw='';
 try{
  endpoint=localStorage.getItem('murkoffTurnCredentialsUrl')||'';
  raw=localStorage.getItem('murkoffTurnCredentialsJson')||'';
  expiresAt=Number(localStorage.getItem('murkoffTurnCredentialsExpiresAt'))||0;
 }catch(_){}
 $('turnCredentialsUrl').value=endpoint;
 if(raw&&expiresAt>Date.now()){
  $('turnRelaySummaryStatus').textContent='TEMP RELAY SAVED';
  $('turnRelayStatus').textContent='NO-ACCOUNT TURN CREDENTIALS SAVED · APPROX. '+Math.max(1,Math.floor((expiresAt-Date.now())/60000))+' MIN LEFT';
 }else if(raw){
  $('turnRelaySummaryStatus').textContent='EXPIRED';
  $('turnRelayStatus').textContent='TEMPORARY CREDENTIALS EXPIRED · GENERATE A NEW FILE';
 }else if(endpoint){
  $('turnRelaySummaryStatus').textContent='ENDPOINT SAVED';
  $('turnRelayStatus').textContent='HTTPS ENDPOINT SAVED ON THIS DEVICE · FETCHED WHEN A ROOM OPENS';
 }else{
  $('turnRelaySummaryStatus').textContent='NOT SET';
  $('turnRelayStatus').textContent='DIRECT STUN ONLY · NO TURN RELAY CONFIGURED';
 }
}
$('turnCredentialsFile').addEventListener('change',event=>{
 const file=event.target.files?.[0];
 if(!file)return;
 if(file.size>250000){$('turnRelayStatus').textContent='FILE TOO LARGE · SELECT THE TURN JSON DOWNLOAD';return;}
 const reader=new FileReader();
 reader.onload=()=>{
  $('turnCredentialsUrl').value=String(reader.result||'');
  $('turnRelayStatus').textContent='FILE LOADED · PRESS SAVE / ACTIVATE RELAY';
 };
 reader.onerror=()=>{$('turnRelayStatus').textContent='COULD NOT READ FILE · TRY PASTING THE JSON';};
 reader.readAsText(file);
});
function extractIceServerList(payload){
 if(Array.isArray(payload))return payload;
 if(!payload||typeof payload!=='object')return null;
 const candidates=[
  payload.iceServers,payload.ice_servers,payload.servers,
  payload.data?.iceServers,payload.result?.iceServers,
  payload.credentials?.iceServers
 ];
 return candidates.find(Array.isArray)||null;
}
function validateTurnIceServers(iceServers){
 if(!Array.isArray(iceServers)||!iceServers.length)throw new Error('NO ICE SERVERS FOUND IN THE JSON FILE');
 const turnServers=iceServers.filter(server=>{
  const urls=Array.isArray(server?.urls)?server.urls:[server?.urls];
  return urls.some(url=>typeof url==='string'&&/^turns?:/i.test(url));
 });
 if(!turnServers.length)throw new Error('JSON FILE CONTAINS NO TURN RELAY URL');
 if(turnServers.some(server=>!server.username||!server.credential))throw new Error('TURN USERNAME OR CREDENTIAL IS MISSING');
 return iceServers;
}
function saveTurnRelaySettings(){
 const value=$('turnCredentialsUrl').value.trim();
 if(!value){
  try{
   localStorage.removeItem('murkoffTurnCredentialsUrl');
   localStorage.removeItem('murkoffTurnCredentialsJson');
   localStorage.removeItem('murkoffTurnCredentialsExpiresAt');
  }catch(_){}
  loadTurnRelaySettings();
  toast('TURN RELAY REMOVED · DIRECT CONNECTION ONLY');
  return;
 }
 if(/^https:\/\//i.test(value)){
  try{
   const parsed=new URL(value);
   if(!parsed.hostname||parsed.username||parsed.password)throw new Error('INVALID HTTPS ENDPOINT');
  }catch(error){$('turnRelayStatus').textContent='INVALID URL · USE AN HTTPS CREDENTIALS ENDPOINT';return;}
  try{
   localStorage.setItem('murkoffTurnCredentialsUrl',value);
   localStorage.removeItem('murkoffTurnCredentialsJson');
   localStorage.removeItem('murkoffTurnCredentialsExpiresAt');
  }catch(_){$('turnRelayStatus').textContent='COULD NOT SAVE · CHECK BROWSER STORAGE';return;}
  loadTurnRelaySettings();
  toast('TURN ENDPOINT SAVED ON THIS DEVICE');
  return;
 }
 let payload,iceServers;
 try{
  payload=JSON.parse(value);
  iceServers=validateTurnIceServers(extractIceServerList(payload));
 }catch(error){
  $('turnRelayStatus').textContent=String(error.message||'INVALID TURN JSON').toUpperCase();
  return;
 }
 // Public no-account evaluation credentials are documented as valid for one hour.
 // Store a conservative 45-minute window from import so the app stops using them early.
 const expiresAt=Date.now()+45*60*1000;
 try{
  localStorage.setItem('murkoffTurnCredentialsJson',JSON.stringify(iceServers));
  localStorage.setItem('murkoffTurnCredentialsExpiresAt',String(expiresAt));
  localStorage.removeItem('murkoffTurnCredentialsUrl');
 }catch(_){$('turnRelayStatus').textContent='COULD NOT SAVE · CHECK BROWSER STORAGE';return;}
 $('turnCredentialsUrl').value='';
 $('turnRelaySummaryStatus').textContent='TEMP RELAY SAVED';
 $('turnRelayStatus').textContent='NO-ACCOUNT TURN RELAY ACTIVE · VALID FOR ABOUT 45 MIN';
 toast('TEMPORARY TURN RELAY ACTIVATED');
}
$('saveTurnRelayButton').addEventListener('click',saveTurnRelaySettings);
loadTurnRelaySettings();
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
const driveButton=$('driveButton');
driveButton.addEventListener('pointerdown',event=>{
 if(event.pointerType==='mouse'&&event.button!==0)return;
 event.preventDefault();
 try{driveButton.setPointerCapture(event.pointerId);}catch(_){}
 beginDrive();
});
driveButton.addEventListener('pointerup',event=>{event.preventDefault();releaseDrive();});
driveButton.addEventListener('pointercancel',()=>{releaseDrive();});
driveButton.addEventListener('lostpointercapture',()=>{if(state.isCharging)releaseDrive();});
$('counterButton').addEventListener('click',registerCounter);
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
$('playerName').addEventListener('input',()=>{
 const input=$('playerName');
 input.value=input.value.replace(/[\u0000-\u001f\u007f]/g,'').slice(0,18);
 try{localStorage.setItem('murkoffReagentCallsign',input.value);}catch(_){}
 if(state.online&&!state.online.connected)renderLobby();
 if(state.online?.connected)sendHello();
});
$('createRoomButton').addEventListener('click',createRoom);
$('showJoinButton').addEventListener('click',showJoinRoom);
$('joinRoomButton').addEventListener('click',joinRoom);
$('cancelRoomButton').addEventListener('click',cancelRoom);
$('cancelJoinButton').addEventListener('click',cancelJoin);
$('copyRoomButton').addEventListener('click',shareRoomCode);
$('roomCodeInput').addEventListener('input',()=>{
 const input=$('roomCodeInput');
 input.value=input.value.replace(/\D/g,'').slice(0,6);
});
$('roomCodeInput').addEventListener('keydown',event=>{if(event.key==='Enter')joinRoom();});
$('onlineReadyButton').addEventListener('click',markOnlineReady);
$('onlineStartButton').addEventListener('click',()=>{if(state.online?.role==='host'&&state.online.remote?.ready)showOnlineMatch();});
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