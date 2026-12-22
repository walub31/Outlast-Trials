(() => {
'use strict';
const VERSION='0.2.3';
const subjects=[
{id:'coyle',name:'Sergeant Leland Coyle',short:'COYLE',tag:'THE POLICEMAN',description:'Ein korrupter Sergeant. Lederuniform, Polizeimütze und ein elektrisch verstärkter Schlagstock.',strength:66,skill:46,portrait:'./assets/characters/coyle.svg'},
{id:'gooseberry',name:'Mother Gooseberry',short:'GOOSEBERRY',tag:'THE DOCTOR',description:'Phyllis Futterman – eine verstörende Kinder-Show-Ikone mit Doctor Futterman an ihrer Seite.',strength:73,skill:58,portrait:'./assets/characters/gooseberry.svg'},
{id:'franco',name:'Franco Barbi',short:'FRANCO',tag:'IL BAMBINO',description:'Ein brutaler Gangster mit kindlich verstörender Maske und eleganter Kleidung.',strength:79,skill:68,portrait:'./assets/characters/franco.svg'},
{id:'kress',name:'Otto & Arora Kress',short:'KRESS TWINS',tag:'THE TWINS',description:'Die miteinander verbundenen Zwillinge – zwei Gesichter, ein gemeinsamer Gegner.',strength:82,skill:74,portrait:'./assets/characters/kress.svg'},
{id:'liliya',name:'Liliya Bogomolova',short:'LILIYA',tag:'THE DOLL',description:'Eine unheimliche Gestalt mit blassem Antlitz, verwildertem Haar und dunkler Ausstrahlung.',strength:76,skill:70,portrait:'./assets/characters/liliya.svg'},
{id:'whitehorn',name:'Prescott Whitehorn',short:'WHITEHORN',tag:'THE GENERAL',description:'Ein massiver, bedrohlicher Prime Asset mit militärischer Präsenz.',strength:88,skill:82,portrait:'./assets/characters/whitehorn.svg'}];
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
 const s=subject();$('selectedPortrait').src=s.portrait;$('selectedPortrait').alt=s.name;$('selectedName').textContent=s.name.toUpperCase();$('selectedDescription').textContent=s.description;$('selectedRating').innerHTML='THREAT<br><b>'+s.strength+'</b>';$('rosterCount').textContent='06 SUBJECTS';
}
function setMode(m){state.mode=m;const solo=m==='solo';$('soloModeButton').classList.toggle('active',solo);$('onlineModeButton').classList.toggle('active',!solo);$('soloModeButton').setAttribute('aria-selected',String(solo));$('onlineModeButton').setAttribute('aria-selected',String(!solo));$('soloPanel').classList.toggle('hidden',!solo);$('onlinePanel').classList.toggle('hidden',solo);$('startButton').classList.toggle('hidden',!solo);$('rosterHeading').textContent=solo?'Wähle deinen Gegner':'Wähle deinen Charakter';$('selectionDetail').querySelector('.micro-label').textContent=solo?'SELECTED PRIME ASSET':'YOUR FIGHTER';}
function showArenaCharacters(me,them){
 $('arenaPlayerArt').src=me.portrait;$('arenaPlayerArt').alt=me.name;$('arenaEnemyArt').src=them.portrait;$('arenaEnemyArt').alt=them.name;$('playerPortrait').src=me.portrait;$('enemyPortrait').src=them.portrait;
 $('playerPortraitName').textContent=me.short;$('enemyPortraitName').textContent=them.short;$('playerTagName').textContent=me.short;$('enemyShortName').textContent=them.short;
 $('playerTagLabel').textContent=state.mode==='online'?'ONLINE PLAYER':'REAGENT';$('enemyTagLabel').textContent=state.mode==='online'?'ONLINE PLAYER':'PRIME ASSET';
}
function stopLoop(){state.running=false;if(state.raf)cancelAnimationFrame(state.raf);state.raf=null;}
function closePeer(){
 stopLoop();if(state.online?.pc){try{state.online.dc?.close();state.online.pc.close();}catch(_){}}
 state.online=null;$('createRoomButton').disabled=false;$('prepareAnswerButton').disabled=false;$('onlineStartButton').classList.add('hidden');$('hostStep').classList.add('hidden');$('guestStep').classList.add('hidden');$('answerBlock').classList.add('hidden');
 ['offerCodeOutput','answerCodeInput','offerCodeInput','answerCodeOutput'].forEach(id=>$(id).value='');$('connectionLabel').textContent='FACILITY ONLINE';
}
function updateScores(){ $('playerScore').textContent=state.playerScore;$('enemyScore').textContent=state.enemyScore;const t=state.playerScore+state.enemyScore;$('strengthFill').style.width=(t?state.playerScore/t*100:50)+'%';}
function beginRound(zoneStart,zoneWidth,speed,label,startAngle=null,startAt=null){
 state.resolved=false;state.running=true;state.angle=startAngle===null?Math.random()*360:startAngle;
 $('dial').style.setProperty('--zone-start',zoneStart+'deg');$('dial').style.setProperty('--zone-width',zoneWidth+'deg');$('roundLabel').textContent=label;$('arenaStatus').textContent='ROUND '+String(state.round).padStart(2,'0')+' · LIVE';
 $('phaseLabel').textContent='TIMING TEST / '+(state.combo?'COMBO ×'+state.combo:'FIND YOUR MOMENT');$('timingTitle').textContent='Triff das grüne Fenster.';$('timingHint').textContent='Tippe, wenn der Zeiger im markierten Bereich steht.';$('roundFeedback').textContent='BEREIT?';
 $('tapButton').disabled=false;$('tapButton').querySelector('span').textContent='JETZT DRÜCKEN';$('tapButton').classList.remove('hidden');$('nextRoundButton').classList.add('hidden');$('nextRoundButton').disabled=false;updateScores();
 let last=performance.now();const tick=now=>{if(!state.running)return;const d=Math.min(60,now-last);last=now;if(startAt!==null)state.angle=(startAngle+Math.max(0,Date.now()-startAt)*speed/1000)%360;else state.angle=(state.angle+d*speed/1000)%360;$('needle').style.transform='rotate('+state.angle+'deg)';state.raf=requestAnimationFrame(tick);};state.raf=requestAnimationFrame(tick);
}
function prepareSolo(){stopLoop();state.resolved=false;state.paused=false;state.running=true;state.angle=Math.random()*360;state.targetAngle=Math.floor(Math.random()*360);const width=48-subject().skill*.17,start=(state.targetAngle-width/2+360)%360;state.targetAngle=(start+width/2)%360;beginRound(start,width,155+state.round*14+subject().skill*.65,'RUNDE '+state.round+'/'+state.rounds);}
function distance(a,b){const d=Math.abs(a%360-b%360);return Math.min(d,360-d);}
function scoreHit(dist,combo){let q,p,m;if(dist<=7){q='PERFECT';p=28;m='PERFEKT · VOLLE KRAFT';combo++;}else if(dist<=16){q='STRONG';p=21;m='STARKER TREFFER';combo++;}else if(dist<=29){q='HIT';p=14;m='GUTER TREFFER';combo=0;}else if(dist<=46){q='WEAK';p=6;m='KNAPP DANEBEN';combo=0;}else{q='MISS';p=0;m='VERFEHLT · KOMBO VERLOREN';combo=0;}p+=Math.min(15,Math.max(0,combo-1)*3);return{quality:q,points:p,message:m,combo};}
function impact(){const a=$('arena');a.classList.remove('shake');void a.offsetWidth;a.classList.add('shake');const i=$('impactRing');i.classList.remove('hit');void i.offsetWidth;i.classList.add('hit');}
function feedback(r,mine,theirs){$('roundFeedback').textContent=r.message+'  +'+mine+' / GEGNER +'+theirs;$('timingTitle').textContent=r.quality==='MISS'?'Der Griff rutscht ab.':r.quality==='PERFECT'?'Sauberer Volltreffer.':'Du drückst dagegen.';$('timingHint').textContent='Runde '+state.round+' abgeschlossen. '+(mine>=theirs?'Du hast diese Runde gewonnen.':'Dein Gegner war stärker.');$('phaseLabel').textContent=r.quality+(r.combo?' / KOMBO ×'+r.combo:'');$('arenaStatus').textContent=r.quality+' · '+(mine>=theirs?'PLAYER ADVANTAGE':'OPPONENT ADVANTAGE');$('tapButton').disabled=true;$('tapButton').querySelector('span').textContent='TREFFER ERFASST';}
function submitSolo(){
 if(!state.running||state.resolved)return;state.resolved=true;stopLoop();const r=scoreHit(distance(state.angle,state.targetAngle),state.combo);state.combo=r.combo;const s=subject(),enemy=Math.max(3,Math.round(8+s.strength*.095+state.round*.6+(Math.random()*s.skill*.24)-5));
 state.playerScore+=r.points;state.enemyScore+=enemy;feedback(r,r.points,enemy);updateScores();const tilt=Math.max(-28,Math.min(28,(state.playerScore-state.enemyScore)*.45));$('gripWrap').style.transform='translate(-50%,-50%) rotate('+(-tilt)+'deg)';impact();$('nextRoundButton').classList.remove('hidden');$('nextRoundButton').textContent=state.round>=state.rounds?'ERGEBNIS ANZEIGEN →':'NÄCHSTE RUNDE →';
}
function finishResult(online){
 stopLoop();const won=state.playerScore>=state.enemyScore;if(won)state.wins++;else state.losses++;save();
 $('resultStamp').textContent=online?(won?'RIVAL DEFEATED':'RIVAL WINS'):(won?'SUBJECT DEFEATED':'SUBJECT REPORT · LOSS');
 $('resultTitle').innerHTML=won?'DU HAST<br><em>GEWONNEN.</em>':'DU WURDEST<br><em>BESIEGT.</em>';
 const enemy=online?(state.online?.remote?.name||'DEIN GEGNER'):subject().name;
 $('resultDescription').textContent=online?(won?'Du hast das direkte Duell gegen '+enemy+' gewonnen. Murkoff hat dein Ergebnis gespeichert.':enemy+' hat dieses Duell für sich entschieden. Eine Revanche wartet bereits.'):(won?enemy+' musste nach fünf Runden nachgeben. Murkoff hat deine Leistung registriert.':enemy+' behält die Oberhand. Deine nächste Therapie kann warten – eine Revanche nicht.');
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
 const opened=()=>{if(!state.online)return;state.online.connected=true;dc.send(JSON.stringify({type:'hello',id:state.online.localId,name:$('playerName').value.trim().slice(0,18)||'REAGENT',character:state.selected}));status('Verbindung steht. Warte auf den zweiten Spieler …');$('connectionLabel').textContent='P2P CONNECTED';};
 dc.onopen=opened;dc.onclose=()=>{status('Verbindung getrennt.');$('connectionLabel').textContent='FACILITY ONLINE';};dc.onerror=()=>status('Verbindungsfehler. Bitte Raumcode prüfen.');dc.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch(_){return;}peerMessage(m);};if(dc.readyState==='open')opened();
}
function createPeer(role){
 if(!window.RTCPeerConnection)throw new Error('WebRTC wird von diesem Browser nicht unterstützt.');
 stopLoop();if(state.online?.pc){try{state.online.dc?.close();state.online.pc.close();}catch(_){}}state.online=null;$('connectionLabel').textContent='FACILITY ONLINE';
 const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
 state.online={role,pc,dc:null,connected:false,remote:null,localId:role==='host'?'A':'B',remoteShot:null,localShot:null,roundAdded:false};
 pc.onconnectionstatechange=()=>{if(['failed','disconnected'].includes(pc.connectionState))status('Verbindung unterbrochen. Versucht es mit einem neuen Raumcode erneut.');};
 if(role==='host'){const dc=pc.createDataChannel('murkoff-arm-duel',{ordered:true});state.online.dc=dc;wire(dc);}else pc.ondatachannel=e=>{state.online.dc=e.channel;wire(e.channel);};return pc;
}
async function createRoom(){
 try{$('createRoomButton').disabled=true;status('Direkten Raum erstellen …');const pc=createPeer('host');const offer=await pc.createOffer();await pc.setLocalDescription(offer);await waitIce(pc);$('offerCodeOutput').value=encode(pc.localDescription);$('hostStep').classList.remove('hidden');$('guestStep').classList.add('hidden');status('Raum erstellt. Sende den Code an deinen Gegner.');}
 catch(e){status(e.message||'Raum konnte nicht erstellt werden.');$('createRoomButton').disabled=false;}
}
async function prepareJoin(){
 try{$('prepareAnswerButton').disabled=true;status('Verbindung vorbereiten …');const pc=createPeer('guest');await pc.setRemoteDescription(decode($('offerCodeInput').value));const answer=await pc.createAnswer();await pc.setLocalDescription(answer);await waitIce(pc);$('answerCodeOutput').value=encode(pc.localDescription);$('answerBlock').classList.remove('hidden');status('Antwortcode erstellt. Sende ihn an den Host.');}
 catch(e){status('Raumcode ungültig oder Verbindung fehlgeschlagen: '+(e.message||''));$('prepareAnswerButton').disabled=false;}
}
async function connectHost(){
 try{if(!state.online||state.online.role!=='host')throw new Error('Kein eigener Raum aktiv.');await state.online.pc.setRemoteDescription(decode($('answerCodeInput').value));status('Antwort angenommen. Verbindungsaufbau läuft …');}
 catch(e){status('Antwortcode ungültig: '+(e.message||''));}
}
function maybeStartReady(){if(!state.online?.connected||!state.online.remote)return;const host=state.online.role==='host';$('onlineStartButton').classList.toggle('hidden',!host);status(host?'Gegner verbunden: '+state.online.remote.name+'. Du kannst starten.':'Verbunden mit '+state.online.remote.name+'. Warte auf den Host.');}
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
 if(!b){$('roundFeedback').textContent=a.message+' · WARTE AUF GEGNER …';$('timingTitle').textContent='Dein Zug ist erfasst.';$('timingHint').textContent='Warte, bis dein Gegner seine Runde abgeschlossen hat.';return;}
 if(o.roundAdded)return;o.roundAdded=true;state.playerScore+=a.points;state.enemyScore+=b.points;updateScores();
 $('roundFeedback').textContent='DU +'+a.points+' / GEGNER +'+b.points;$('timingTitle').textContent=a.points>b.points?'Du gewinnst die Runde.':a.points<b.points?'Dein Gegner gewinnt die Runde.':'Gleichstand.';$('timingHint').textContent='Beide Treffer wurden registriert. Der Host startet die nächste Runde.';$('phaseLabel').textContent='DEIN TREFFER: '+a.quality+' / GEGNER: '+b.quality;$('arenaStatus').textContent=a.points>b.points?'PLAYER ADVANTAGE':'RIVAL ADVANTAGE';
 const tilt=Math.max(-28,Math.min(28,(state.playerScore-state.enemyScore)*.3));$('gripWrap').style.transform='translate(-50%,-50%) rotate('+(-tilt)+'deg)';$('nextRoundButton').classList.remove('hidden');
 if(o.role==='host'){$('nextRoundButton').disabled=false;$('nextRoundButton').textContent=state.round>=state.rounds?'MATCH BEENDEN →':'NÄCHSTE RUNDE →';}else{$('nextRoundButton').disabled=true;$('nextRoundButton').textContent='WARTE AUF HOST …';}
}
function nextOnline(){
 const o=state.online;if(!o||o.role!=='host'||!o.roundAdded)return;
 if(state.round>=state.rounds){send({type:'matchEnd'});finishResult(true);return;}
 state.round++;startHostRound();
}
function nextRound(){if(state.mode==='online')nextOnline();else nextSolo();}
function copy(value){if(!value)return;if(navigator.clipboard?.writeText)navigator.clipboard.writeText(value).then(()=>toast('Code kopiert.')).catch(()=>fallbackCopy(value));else fallbackCopy(value);}
function fallbackCopy(value){const t=document.createElement('textarea');t.value=value;document.body.appendChild(t);t.select();try{document.execCommand('copy');toast('Code kopiert.');}catch(_){toast('Bitte manuell kopieren.');}t.remove();}
$('soloModeButton').addEventListener('click',()=>setMode('solo'));$('onlineModeButton').addEventListener('click',()=>setMode('online'));$('startButton').addEventListener('click',startSolo);
$('backButton').addEventListener('click',()=>{closePeer();showScreen('homeScreen');});$('tapButton').addEventListener('click',()=>state.mode==='online'?submitOnline():submitSolo());$('nextRoundButton').addEventListener('click',nextRound);
$('rematchButton').addEventListener('click',()=>{if(state.mode==='online'&&state.online?.connected){if(state.online.role==='host'){state.round=1;state.playerScore=0;state.enemyScore=0;state.combo=0;showOnlineMatch();}else toast('Bitte den Host um eine Revanche bitten.');}else startSolo();});
$('chooseAgainButton').addEventListener('click',()=>{closePeer();showScreen('homeScreen');});$('createRoomButton').addEventListener('click',createRoom);$('showJoinButton').addEventListener('click',()=>{$('guestStep').classList.remove('hidden');$('hostStep').classList.add('hidden');});
$('prepareAnswerButton').addEventListener('click',prepareJoin);$('connectHostButton').addEventListener('click',connectHost);$('onlineStartButton').addEventListener('click',()=>{if(state.online?.role==='host'&&state.online.remote)showOnlineMatch();});
$('copyOfferButton').addEventListener('click',()=>copy($('offerCodeOutput').value));$('copyAnswerButton').addEventListener('click',()=>copy($('answerCodeOutput').value));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.running&&state.mode!=='online'){stopLoop();state.paused=true;$('roundFeedback').textContent='MATCH PAUSIERT · APP IM HINTERGRUND';$('timingTitle').textContent='Pause durch Murkoff.';$('timingHint').textContent='Tippe auf Fortsetzen, wenn du zurück bist.';$('tapButton').disabled=true;$('nextRoundButton').classList.remove('hidden');$('nextRoundButton').disabled=false;$('nextRoundButton').textContent='FORTSETZEN · RUNDE NEU STARTEN →';}});
$('versionLabel').textContent='v'+VERSION;$('footerVersion').textContent='VERSION '+VERSION;renderRoster();setMode('solo');
})();