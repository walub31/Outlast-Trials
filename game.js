(() => {
'use strict';
const VERSION='0.4.0';
const subjects=[
{id:'coyle',name:'Sergeant Leland Coyle',short:'COYLE',tag:'THE POLICEMAN',description:'A corrupt police sergeant in a worn uniform and cap, with his signature electric cattle prod.',strength:66,skill:46,portrait:'./assets/characters/coyle.webp'},
{id:'gooseberry',name:'Mother Gooseberry',short:'GOOSEBERRY',tag:'THE DOCTOR',description:'Phyllis Futterman, the unsettling television host, with Doctor Futterman at her side.',strength:73,skill:58,portrait:'./assets/characters/gooseberry.webp'},
{id:'franco',name:'Franco Barbi',short:'FRANCO',tag:'IL BAMBINO',description:'A violent gangster in a pale pinstripe suit, purple shirt and unsettling childlike persona.',strength:79,skill:68,portrait:'./assets/characters/franco.webp'},
{id:'kress',name:'Otto & Arora Kress',short:'KRESS TWINS',tag:'THE TWINS',description:'The conjoined twins: two faces, one terrifying opponent.',strength:82,skill:74,portrait:'./assets/characters/kress.webp'},
{id:'liliya',name:'Liliya Bogomolova',short:'LILIYA',tag:'THE DOLL',description:'A pale, unsettling figure with wild hair and a severe, haunted expression.',strength:76,skill:70,portrait:'./assets/characters/liliya.webp'},
{id:'whitehorn',name:'Prescott Whitehorn',short:'WHITEHORN',tag:'THE GENERAL',description:'A towering, intimidating Prime Asset with a commanding military presence.',strength:88,skill:82,portrait:'./assets/characters/whitehorn.webp'}];
const $=id=>document.getElementById(id),screens=['homeScreen','matchScreen','resultScreen'];
const state={selected:'coyle',mode:'solo',round:1,rounds:5,playerScore:0,enemyScore:0,combo:0,angle:0,targetAngle:270,raf:null,running:false,paused:false,resolved:false,wins:0,losses:0,online:null};
try{const d=JSON.parse(localStorage.getItem('murkoffArmWrestling')||'{}');state.wins=Number(d.wins)||0;state.losses=Number(d.losses)||0;}catch(_){}
const subject=()=>subjects.find(s=>s.id===state.selected)||subjects[0];
const showScreen=id=>screens.forEach(x=>$(x).classList.toggle('hidden',x!==id));
const toast=m=>{const el=$('toast');el.textContent=m;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2300);};
const save=()=>{try{localStorage.setItem('murkoffArmWrestling',JSON.stringify({wins:state.wins,losses:state.losses}));}catch(_){}};
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderRoster(){
 $('opponentGrid').innerHTML=subjects.map(s=>'<button class="opponent-card '+(state.selected===s.id?'selected':'')+'" data-subject="'+s.id+'" aria-pressed="'+(state.selected===s.id)+'"><div class="portrait"><img src="'+s.portrait+'" alt="'+safe(s.name)+'"></div><span class="card-info"><strong class="card-name">'+safe(s.name.replace('Sergeant ',''))+'</strong><span class="card-role">'+s.tag+'</span><span class="difficulty"><span style="width:'+s.strength+'%"></span></span></span></button>').join('');
 $('opponentGrid').querySelectorAll('[data-subject]').forEach(b=>b.addEventListener('click',()=>{state.selected=b.dataset.subject;renderRoster();if(state.online?.connected){send({type:'hello',id:state.online.localId,name:$('playerName').value.trim().slice(0,18)||'REAGENT',character:state.selected});}}));
 const s=subject();$('selectedPortrait').src=s.portrait;$('selectedPortrait').alt=s.name;$('selectedName').textContent=s.name.toUpperCase();$('selectedDescription').textContent=s.description;$('selectedRating').innerHTML='THREAT<br><b>'+s.strength+'</b>';$('rosterCount').textContent='06 SUBJECTS · '+s.short;
}
function setMode(m){state.mode=m;const solo=m==='solo';$('soloModeButton').classList.toggle('active',solo);$('onlineModeButton').classList.toggle('active',!solo);$('soloModeButton').setAttribute('aria-selected',String(solo));$('onlineModeButton').setAttribute('aria-selected',String(!solo));$('soloPanel').classList.toggle('hidden',!solo);$('onlinePanel').classList.toggle('hidden',solo);$('rosterHeading').textContent=solo?'Choose your opponent':'Choose your fighter';$('selectionDetail').querySelector('.micro-label').textContent=solo?'SELECTED PRIME ASSET':'YOUR FIGHTER';}
function showArenaCharacters(me,them){
 $('arenaPlayerArt').src=me.portrait;$('arenaPlayerArt').alt=me.name;$('arenaEnemyArt').src=them.portrait;$('arenaEnemyArt').alt=them.name;$('playerPortrait').src=me.portrait;$('enemyPortrait').src=them.portrait;
 $('playerPortraitName').textContent=me.short;$('enemyPortraitName').textContent=them.short;$('playerTagName').textContent=me.short;$('enemyShortName').textContent=them.short;
 $('playerTagLabel').textContent=state.mode==='online'?'ONLINE PLAYER':'REAGENT';$('enemyTagLabel').textContent=state.mode==='online'?'ONLINE PLAYER':'PRIME ASSET';
}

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
 state.online=null;$('createRoomButton').disabled=false;$('prepareAnswerButton').disabled=false;$('onlineStartButton').classList.add('hidden');$('hostStep').classList.add('hidden');$('guestStep').classList.add('hidden');$('answerBlock').classList.add('hidden');
 ['offerCodeOutput','answerCodeInput','offerCodeInput','answerCodeOutput'].forEach(id=>$(id).value='');$('connectionLabel').textContent='FACILITY ONLINE';
}
function updateScores(){ $('playerScore').textContent=state.playerScore;$('enemyScore').textContent=state.enemyScore;const t=state.playerScore+state.enemyScore;$('strengthFill').style.width=(t?state.playerScore/t*100:50)+'%';}
function beginRound(zoneStart,zoneWidth,speed,label,startAngle=null,startAt=null){
 state.resolved=false;state.running=true;state.angle=startAngle===null?Math.random()*360:startAngle;$('arena').style.setProperty('--left-arm-rotation','0deg');$('arena').style.setProperty('--right-arm-rotation','0deg');$('arena').style.setProperty('--grip-tilt','0deg');$('arena').classList.remove('push-left','push-right','push-even');
 $('dial').style.setProperty('--zone-start',zoneStart+'deg');$('dial').style.setProperty('--zone-width',zoneWidth+'deg');$('roundLabel').textContent=label;$('arenaStatus').textContent='ROUND '+String(state.round).padStart(2,'0')+' · LIVE';
 $('phaseLabel').textContent='TIMING TEST / '+(state.combo?'COMBO ×'+state.combo:'FIND YOUR MOMENT');$('timingTitle').textContent='Hit the green timing window.';$('timingHint').textContent='Tap when the needle enters the marked zone.';$('roundFeedback').textContent='READY?';
 $('tapButton').disabled=false;$('tapButton').querySelector('span').textContent='TAP NOW';$('tapButton').classList.remove('hidden');$('nextRoundButton').classList.add('hidden');$('nextRoundButton').disabled=false;updateScores();
 let last=performance.now();const tick=now=>{if(!state.running)return;const d=Math.min(60,now-last);last=now;if(startAt!==null)state.angle=(startAngle+Math.max(0,Date.now()-startAt)*speed/1000)%360;else state.angle=(state.angle+d*speed/1000)%360;$('needle').style.transform='rotate('+state.angle+'deg)';state.raf=requestAnimationFrame(tick);};state.raf=requestAnimationFrame(tick);
}
function prepareSolo(){stopLoop();state.resolved=false;state.paused=false;state.running=true;state.angle=Math.random()*360;state.targetAngle=Math.floor(Math.random()*360);const width=48-subject().skill*.17,start=(state.targetAngle-width/2+360)%360;state.targetAngle=(start+width/2)%360;beginRound(start,width,155+state.round*14+subject().skill*.65,'ROUND '+state.round+'/'+state.rounds);}
function distance(a,b){const d=Math.abs(a%360-b%360);return Math.min(d,360-d);}
function scoreHit(dist,combo){let q,p,m;if(dist<=7){q='PERFECT';p=28;m='PERFECT · FULL POWER';combo++;}else if(dist<=16){q='STRONG';p=21;m='STRONG HIT';combo++;}else if(dist<=29){q='HIT';p=14;m='GOOD HIT';combo=0;}else if(dist<=46){q='WEAK';p=6;m='CLOSE';combo=0;}else{q='MISS';p=0;m='MISS · COMBO LOST';combo=0;}p+=Math.min(15,Math.max(0,combo-1)*3);return{quality:q,points:p,message:m,combo};}
function impact(){const a=$('arena');a.classList.remove('shake');void a.offsetWidth;a.classList.add('shake');const i=$('impactRing');i.classList.remove('hit');void i.offsetWidth;i.classList.add('hit');}function animateClash(mine,theirs){
 const lead=Math.max(-1,Math.min(1,(mine-theirs)/32)),tilt=lead*13,arena=$('arena');
 arena.style.setProperty('--left-arm-rotation',(-tilt*.62)+'deg');
 arena.style.setProperty('--right-arm-rotation',(tilt*.62)+'deg');
 arena.style.setProperty('--grip-tilt',tilt+'deg');
 arena.style.setProperty('--player-lean',(-lead*3.2)+'deg');
 arena.style.setProperty('--enemy-lean',(lead*3.2)+'deg');
 arena.classList.remove('push-left','push-right','push-even');
 arena.classList.add(lead>.08?'push-right':lead<-.08?'push-left':'push-even');
}
function feedback(r,mine,theirs){$('roundFeedback').textContent=r.message+'  +'+mine+' / RIVAL +'+theirs;$('timingTitle').textContent=r.quality==='MISS'?'Your grip slips.':r.quality==='PERFECT'?'Perfect hit.':'You push back.';$('timingHint').textContent='Round '+state.round+' complete. '+(mine>=theirs?'You win this round.':'Your opponent pushed harder.');$('phaseLabel').textContent=r.quality+(r.combo?' / KOMBO ×'+r.combo:'');$('arenaStatus').textContent=r.quality+' · '+(mine>=theirs?'PLAYER ADVANTAGE':'OPPONENT ADVANTAGE');$('tapButton').disabled=true;$('tapButton').querySelector('span').textContent='HIT RECORDED';}
function submitSolo(){
 if(!state.running||state.resolved)return;state.resolved=true;stopLoop();const r=scoreHit(distance(state.angle,state.targetAngle),state.combo);state.combo=r.combo;const s=subject(),enemy=Math.max(3,Math.round(8+s.strength*.095+state.round*.6+(Math.random()*s.skill*.24)-5));
 state.playerScore+=r.points;state.enemyScore+=enemy;feedback(r,r.points,enemy);updateScores();animateClash(r.points,enemy);impact();$('nextRoundButton').classList.remove('hidden');$('nextRoundButton').textContent=state.round>=state.rounds?'VIEW RESULTS →':'NEXT ROUND →';
}
function finishResult(online){
 stopLoop();const won=state.playerScore>=state.enemyScore;if(won)state.wins++;else state.losses++;save();
 $('resultStamp').textContent=online?(won?'RIVAL DEFEATED':'RIVAL WINS'):(won?'SUBJECT DEFEATED':'SUBJECT REPORT · LOSS');
 $('resultTitle').innerHTML=won?'YOU<br><em>WIN.</em>':'YOU WERE<br><em>DEFEATED.</em>';
 const enemy=online?(state.online?.remote?.name||'YOUR OPPONENT'):subject().name;
 $('resultDescription').textContent=online?(won?'You won the direct match against '+enemy+'. Murkoff has saved your result.':enemy+' won this duel. A rematch is waiting.'):(won?enemy+' gave in after five rounds. Murkoff has recorded your performance.':enemy+' holds the advantage. Your next therapy can wait — a rematch cannot.');
 $('finalPlayerScore').textContent=state.playerScore;$('finalEnemyScore').textContent=state.enemyScore;$('winsCount').textContent=state.wins;showScreen('resultScreen');
}
function nextSolo(){if(state.paused){state.paused=false;prepareSolo();return;}if(state.round>=state.rounds){finishResult(false);return;}state.round++;prepareSolo();}
function startSolo(){closePeer();state.mode='solo';state.round=1;state.playerScore=0;state.enemyScore=0;state.combo=0;const me={id:'reagent',short:'REAGENT',name:'REAGENT',portrait:'./assets/characters/reagent.svg'};showArenaCharacters(me,{...subject(),short:subject().short});$('matchEyebrow').textContent='RECREATION ROOM / SOLO THERAPY';$('pressureOpponentLabel').textContent='OPPONENT PRESSURE';showScreen('matchScreen');prepareSolo();}

/* WebRTC peer-to-peer. The room offer/answer is exchanged out of band by copy and paste. */
function encode(value){const bytes=new TextEncoder().encode(JSON.stringify(value));let bin='';bytes.forEach(b=>bin+=String.fromCharCode(b));return btoa(bin);}
function decode(value){const bin=atob(value.trim().replace(/\s/g,'')),bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));return JSON.parse(new TextDecoder().decode(bytes));}
function waitIce(pc){return new Promise(resolve=>{if(pc.iceGatheringState==='complete')return resolve();let done=false;const finish=()=>{if(done)return;done=true;pc.removeEventListener('icegatheringstatechange',check);resolve();};const check=()=>{if(pc.iceGatheringState==='complete')finish();};pc.addEventListener('icegatheringstatechange',check);setTimeout(finish,12000);});}
function status(s){$('onlineStatus').textContent=s;}
function wire(dc){
 const opened=()=>{if(!state.online)return;state.online.connected=true;dc.send(JSON.stringify({type:'hello',id:state.online.localId,name:$('playerName').value.trim().slice(0,18)||'REAGENT',character:state.selected}));status('Connected. Waiting for the other player …');$('connectionLabel').textContent='P2P CONNECTED';};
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
 if(m.type==='roundStart'&&state.online.role==='guest'){startOnlineRound(m.data);return;}
 if(m.type==='shot'){receiveShot(m);return;}
 if(m.type==='matchEnd'){finishResult(true);return;}
}
function showOnlineMatch(){
 if(!state.online?.remote)return;state.mode='online';stopLoop();state.round=1;state.playerScore=0;state.enemyScore=0;state.combo=0;
 const me={...subject(),short:subject().short,name:$('playerName').value.trim()||'REAGENT'};
 const them={...state.online.remote.character,short:state.online.remote.character.short,name:state.online.remote.name};
 showArenaCharacters(me,them);$('matchEyebrow').textContent='ONLINE ARENA / DIRECT 1 VS 1';$('pressureOpponentLabel').textContent='RIVAL PRESSURE';showScreen('matchScreen');
 if(state.online.role==='host'){send({type:'beginMatch'});startHostRound();}
}
function startHostRound(){
 const target=Math.floor(Math.random()*360),width=36,start=(target-width/2+360)%360,data={round:state.round,target,width,start,startAngle:Math.floor(Math.random()*360),speed:205+state.round*8,startAt:Date.now()+1800};
 send({type:'roundStart',data});startOnlineRound(data);
}
function startOnlineRound(d){
 if(!state.online)return;stopLoop();state.round=d.round;state.targetAngle=d.target;state.online.localShot=null;state.online.remoteShot=null;state.online.roundAdded=false;
 beginRound(d.start,d.width,d.speed,'RUNDE '+state.round+'/'+state.rounds,d.startAngle,d.startAt);$('matchEyebrow').textContent='ONLINE ARENA / DIRECT 1 VS 1';
}
function submitOnline(){
 if(!state.running||!state.online||state.resolved)return;state.resolved=true;stopLoop();const r=scoreHit(distance(state.angle,state.targetAngle),state.combo);state.combo=r.combo;
 state.online.localShot={id:state.online.localId,points:r.points,quality:r.quality,message:r.message,combo:r.combo};send({type:'shot',id:state.online.localId,points:r.points,quality:r.quality,message:r.message,combo:r.combo});renderOnlineShots();impact();
}
function receiveShot(m){if(!state.online||m.id===state.online.localId||!Number.isFinite(m.points)||state.online.remoteShot)return;state.online.remoteShot={id:m.id,points:Math.max(0,Math.min(100,m.points)),quality:String(m.quality||'HIT'),message:String(m.message||''),combo:Number(m.combo)||0};renderOnlineShots();}
function renderOnlineShots(){
 const o=state.online;if(!o?.localShot)return;const a=o.localShot,b=o.remoteShot;$('tapButton').disabled=true;$('tapButton').querySelector('span').textContent='TREFFER ERFASST';
 if(!b){$('roundFeedback').textContent=a.message+' · WAITING FOR OPPONENT …';$('timingTitle').textContent='Your move is recorded.';$('timingHint').textContent='Wait for your opponent to finish the round.';return;}
 if(o.roundAdded)return;o.roundAdded=true;state.playerScore+=a.points;state.enemyScore+=b.points;updateScores();
 $('roundFeedback').textContent='YOU +'+a.points+' / RIVAL +'+b.points;$('timingTitle').textContent=a.points>b.points?'You win this round.':a.points<b.points?'Your opponent wins this round.':'A tie.';$('timingHint').textContent='Both moves are recorded. The host will start the next round.';$('phaseLabel').textContent='YOUR HIT: '+a.quality+' / RIVAL: '+b.quality;$('arenaStatus').textContent=a.points>b.points?'PLAYER ADVANTAGE':'RIVAL ADVANTAGE';
 animateClash(a.points,b.points);impact();$('nextRoundButton').classList.remove('hidden');
 if(o.role==='host'){$('nextRoundButton').disabled=false;$('nextRoundButton').textContent=state.round>=state.rounds?'END MATCH →':'NEXT ROUND →';}else{$('nextRoundButton').disabled=true;$('nextRoundButton').textContent='WAITING FOR HOST …';}
}
function nextOnline(){
 const o=state.online;if(!o||o.role!=='host'||!o.roundAdded)return;
 if(state.round>=state.rounds){send({type:'matchEnd'});finishResult(true);return;}
 state.round++;startHostRound();
}
function nextRound(){if(state.mode==='online')nextOnline();else nextSolo();}
function copy(value){if(!value)return;if(navigator.clipboard?.writeText)navigator.clipboard.writeText(value).then(()=>toast('Code copied.')).catch(()=>fallbackCopy(value));else fallbackCopy(value);}
function fallbackCopy(value){const t=document.createElement('textarea');t.value=value;document.body.appendChild(t);t.select();try{document.execCommand('copy');toast('Code copied.');}catch(_){toast('Please copy the code manually.');}t.remove();}
$('soloModeButton').addEventListener('click',()=>setMode('solo'));$('onlineModeButton').addEventListener('click',()=>setMode('online'));$('startButton').addEventListener('click',startSolo);
$('onlineMenuButton').addEventListener('click',()=>{setMode('online');scrollToHomeSection('onlinePanel');});
$('charactersMenuButton').addEventListener('click',()=>scrollToHomeSection('selectionPanel'));
$('settingsMenuButton').addEventListener('click',()=>{$('settingsModal').classList.remove('hidden');});
$('settingsCloseButton').addEventListener('click',()=>{$('settingsModal').classList.add('hidden');});
$('settingsModal').addEventListener('click',e=>{if(e.target===$('settingsModal'))$('settingsModal').classList.add('hidden');});
$('reducedMotionButton').addEventListener('click',()=>{menuSettings.reducedMotion=!menuSettings.reducedMotion;try{localStorage.setItem('murkoffMenuSettings',JSON.stringify(menuSettings));}catch(_){}applyMenuSettings();});
applyMenuSettings();
$('backButton').addEventListener('click',()=>{closePeer();showScreen('homeScreen');});$('tapButton').addEventListener('click',()=>state.mode==='online'?submitOnline():submitSolo());$('nextRoundButton').addEventListener('click',nextRound);
$('rematchButton').addEventListener('click',()=>{if(state.mode==='online'&&state.online?.connected){if(state.online.role==='host'){state.round=1;state.playerScore=0;state.enemyScore=0;state.combo=0;showOnlineMatch();}else toast('Ask the host to request a rematch.');}else startSolo();});
$('chooseAgainButton').addEventListener('click',()=>{closePeer();showScreen('homeScreen');});$('createRoomButton').addEventListener('click',createRoom);$('showJoinButton').addEventListener('click',()=>{$('guestStep').classList.remove('hidden');$('hostStep').classList.add('hidden');});
$('prepareAnswerButton').addEventListener('click',prepareJoin);$('connectHostButton').addEventListener('click',connectHost);$('onlineStartButton').addEventListener('click',()=>{if(state.online?.role==='host'&&state.online.remote)showOnlineMatch();});
$('copyOfferButton').addEventListener('click',()=>copy($('offerCodeOutput').value));$('copyAnswerButton').addEventListener('click',()=>copy($('answerCodeOutput').value));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.running&&state.mode!=='online'){stopLoop();state.paused=true;$('roundFeedback').textContent='MATCH PAUSED · APP IN BACKGROUND';$('timingTitle').textContent='Murkoff has paused the session.';$('timingHint').textContent='Resume the round when you return.';$('tapButton').disabled=true;$('nextRoundButton').classList.remove('hidden');$('nextRoundButton').disabled=false;$('nextRoundButton').textContent='RESUME · RESTART ROUND →';}});
$('versionLabel').textContent='v'+VERSION;$('footerVersion').textContent='VERSION '+VERSION;renderRoster();setMode('solo');
})();