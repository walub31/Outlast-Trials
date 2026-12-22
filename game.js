(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const $ = (id) => document.getElementById(id);
  const ui = {
    hud: $('gameHud'), title: $('titleScreen'), pause: $('pauseScreen'), fail: $('failScreen'), complete: $('completeScreen'),
    fieldTestToggle: $('fieldTestToggleBtn'), fieldTestPopup: $('fieldTestPopup'), fieldTestClose: $('fieldTestCloseBtn'),
    start: $('startBtn'), cont: $('continueBtn'), resume: $('resumeBtn'), restart: $('restartBtn'), retry: $('retryBtn'), again: $('againBtn'),
    characterScreen: $('characterScreen'), beginSelected: $('beginSelectedBtn'), backCharacter: $('backCharacterBtn'), characterCards: [...document.querySelectorAll('.characterCard')], settingsScreen: $('settingsScreen'), faqScreen: $('faqScreen'), settingsBtn: $('settingsBtn'), faqBtn: $('faqBtn'), soundToggle: $('soundToggleBtn'), checkVersion: $('checkVersionBtn'), versionStatus: $('versionStatus'), backSettings: $('backSettingsBtn'), backFaq: $('backFaqBtn'),
    pauseBtn: $('pauseBtn'), objective: $('objectiveText'), fuseCount: $('fuseCount'), progress: $('objectiveProgress'),
    health: $('health'), battery: $('battery'), throwables: $('throwables'), stamina: $('staminaFill'), alert: $('alert'), toast: $('toast'),
    prompt: $('prompt'), hiddenNotice: $('hiddenNotice'), damageFx: $('damageFx'), completionText: $('completionText'), gradeLetter: $('gradeLetter'), gradeLabel: $('gradeLabel'), gradeScore: $('gradeScore'), gradeComment: $('gradeComment'), statFuses: $('statFuses'), statDamage: $('statDamage'), statDetections: $('statDetections'), statTraps: $('statTraps'), statThrows: $('statThrows'), statHides: $('statHides'),
    joystick: $('joystick'), knob: $('stickKnob'), missionBriefing: $('missionBriefingScreen'), missionContinue: $('missionContinueBtn'), briefingText: $('briefingText')
  };

  const TILE = 48, MAP_W = 34, MAP_H = 28, SAVE_KEY = 'outlast_trials_topdown_v1_save', SETTINGS_KEY = 'outlast_trials_settings_v1', CURRENT_VERSION = '2.0.0';
  let dpr = 1, viewW = 0, viewH = 0, lastTime = 0, running = false, paused = false, completed = false, failed = false;
  let world, player, coyle, particles = [], projectiles = [], noisePulse = [], elapsed = 0;
  let audioCtx = null, masterGain = null, sfxBus = null, reverbSend = null, reverbNode = null, ambientTimer = 0, stepTimer = 0, saveTimer = 0, toastTimer = 0, alertTimer = 0, damageTimer = 0;
  let stickPointer = null, stickVector = { x: 0, y: 0 }, keys = Object.create(null), runHeld = false, soundStarted = false, selectedSkin = 'male', briefingTimer = null, briefingUtterance = null, briefingVoiceRetry = null, briefingRadioTimer = null, briefingAudio = null, briefingGapTimer = null, briefingClipIndex = 0;
  let soundEnabled = loadSoundSetting();
  let runStats = freshRunStats();
  const BRIEFING_LINES = [
    'Reagent. You were not chosen because you are special. You were chosen because you are broken. Murkoff will give your failure a purpose.',
    'Recover the three power fuses in Records, Holding Cells, and Interrogation.',
    'Restart the basement generator and escape through the loading bay.',
    'Avoid Sergeant Leland Coyle. He is not here to help you.',
    'Your progress is being observed. Do not disappoint us.'
  ];
  const BRIEFING_AUDIO = ['./easterman-line-01.mp3','./easterman-line-02.mp3','./easterman-line-03.mp3','./easterman-line-04.mp3','./easterman-line-05.mp3'];

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const rand = (a, b) => a + Math.random() * (b - a);
  const isFloor = (x, y) => {
    const tx = Math.floor(x), ty = Math.floor(y);
    return !!world && !!world.map[ty] && world.map[ty][tx] === '.';
  };
  const visible = (el) => el && el.classList.contains('visible');

  function freshRunStats(){ return { damageTaken:0, detections:0, trapsTriggered:0, throwablesUsed:0, hidesUsed:0, suppliesCollected:0 }; }

  function createMap() {
    const map = Array.from({ length: MAP_H }, () => Array(MAP_W).fill('#'));
    const carve = (x1, y1, x2, y2) => {
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) map[y][x] = '.';
    };
    // Police precinct plan: front offices, records, holding cells, interview rooms and lower service wing.
    carve(2, 2, 9, 8);      // Main office
    carve(12, 2, 19, 8);    // Dispatch
    carve(22, 2, 31, 8);    // Records
    carve(2, 9, 31, 12);    // Main corridor
    carve(2, 13, 31, 13);   // Cross passage
    carve(2, 14, 9, 20);    // Holding cells
    carve(12, 14, 19, 20);  // Service / evidence
    carve(22, 14, 31, 20);  // Interrogation
    carve(2, 21, 31, 21);   // Basement passage
    carve(2, 22, 9, 26);    // Storage
    carve(12, 22, 19, 26);  // Generator
    carve(22, 22, 31, 26); // Loading bay / exit
    // Door thresholds and short wall returns make the plan legible from above.
    [[5,8],[16,8],[27,8],[5,12],[16,12],[27,12],[5,20],[16,20],[27,20]].forEach(([x,y]) => { map[y][x] = '.'; });
    // Reinforced wall nibs create room shapes while keeping all routes open.
    [[10,3],[10,4],[10,5],[10,6],[11,3],[11,4],[11,5],[11,6],
     [20,3],[20,4],[20,5],[20,6],[21,3],[21,4],[21,5],[21,6],
     [10,15],[10,16],[10,17],[11,15],[11,16],[11,17],
     [20,15],[20,16],[20,17],[21,15],[21,16],[21,17]].forEach(([x,y]) => { map[y][x] = '#'; });
    // Keep perimeter sealed.
    for (let x = 0; x < MAP_W; x++) { map[0][x] = '#'; map[MAP_H - 1][x] = '#'; }
    for (let y = 0; y < MAP_H; y++) { map[y][0] = '#'; map[y][MAP_W - 1] = '#'; }
    return map;
  }

  function createWorld() {
    const objects = [
      { id:'fuse-records', type:'fuse', x:28.2, y:4.7, label:'POWER FUSE · RECORDS', collected:false },
      { id:'fuse-cells', type:'fuse', x:5.1, y:17.2, label:'POWER FUSE · HOLDING CELLS', collected:false },
      { id:'fuse-interview', type:'fuse', x:28.4, y:17.1, label:'POWER FUSE · INTERROGATION', collected:false },
      { id:'battery-1', type:'battery', x:4.0, y:5.0, collected:false },
      { id:'battery-2', type:'battery', x:17.3, y:16.5, collected:false },
      { id:'bottle-1', type:'bottle', x:7.7, y:10.4, collected:false },
      { id:'bottle-2', type:'bottle', x:24.0, y:11.0, collected:false },
      { id:'brick-1', type:'brick', x:13.3, y:18.8, collected:false },
      { id:'locker-office', type:'locker', x:8.1, y:6.8, label:'OFFICE LOCKER' },
      { id:'locker-dispatch', type:'locker', x:13.2, y:6.9, label:'DISPATCH LOCKER' },
      { id:'locker-cells', type:'locker', x:3.0, y:19.2, label:'CELL BLOCK LOCKER' },
      { id:'locker-interview', type:'locker', x:30.0, y:15.0, label:'INTERROGATION LOCKER' },
      { id:'barrel-records', type:'barrel', x:30.0, y:7.0, label:'EMPTY BARREL' },
      { id:'barrel-evidence', type:'barrel', x:18.0, y:19.0, label:'EMPTY BARREL' },
      { id:'barrel-storage', type:'barrel', x:4.7, y:24.2, label:'EMPTY BARREL' },
      { id:'generator', type:'generator', x:16.1, y:24.2, label:'BASEMENT GENERATOR' },
      { id:'exit', type:'exit', x:29.7, y:24.0, label:'LOADING BAY EXIT' },
      { id:'glass-a', type:'glass', x:10.2, y:10.5, triggered:false },
      { id:'glass-b', type:'glass', x:21.3, y:13.2, triggered:false },
      { id:'glass-c', type:'glass', x:8.9, y:21.1, triggered:false },
      { id:'wire-a', type:'wire', x:18.7, y:11.0, triggered:false },
      { id:'wire-b', type:'wire', x:26.0, y:21.1, triggered:false },
    ];
    // Furniture is drawn with individual top-down details and participates in collision.
    const furniture = [
      {type:'desk',x:3.3,y:3.3,w:2.4,h:1.15,rot:0.02}, {type:'desk',x:6.8,y:5.0,w:1.7,h:1.0,rot:0},
      {type:'cabinet',x:2.8,y:6.7,w:.65,h:1.2}, {type:'chair',x:5.4,y:3.8,w:.55,h:.55},
      {type:'console',x:13.0,y:3.1,w:2.3,h:1.05}, {type:'console',x:16.0,y:3.1,w:2.3,h:1.05},
      {type:'cabinet',x:18.3,y:6.3,w:.65,h:1.1}, {type:'chair',x:14.0,y:4.6,w:.55,h:.55}, {type:'chair',x:17.0,y:4.6,w:.55,h:.55},
      {type:'shelf',x:23.0,y:2.8,w:3.5,h:.65}, {type:'shelf',x:23.0,y:6.8,w:3.5,h:.65}, {type:'shelf',x:30.4,y:3.4,w:.7,h:2.7},
      {type:'desk',x:26.1,y:4.4,w:1.9,h:1.0,rot:0.01}, {type:'cabinet',x:29.0,y:6.2,w:.7,h:1.0},
      {type:'cell',x:2.6,y:14.8,w:1.35,h:2.4}, {type:'cell',x:5.0,y:14.8,w:1.35,h:2.4}, {type:'cell',x:7.4,y:14.8,w:1.35,h:2.4},
      {type:'bench',x:3.3,y:18.0,w:1.9,h:.7}, {type:'desk',x:13.0,y:15.0,w:2.0,h:1.0},
      {type:'cabinet',x:17.5,y:14.8,w:.7,h:1.2}, {type:'shelf',x:13.0,y:18.6,w:3.2,h:.65},
      {type:'table',x:24.1,y:15.4,w:3.4,h:1.55}, {type:'chair',x:23.5,y:16.0,w:.5,h:.5}, {type:'chair',x:27.5,y:16.0,w:.5,h:.5},
      {type:'cabinet',x:29.8,y:18.5,w:.7,h:1.1},
      {type:'crate',x:3.0,y:23.3,w:1.0,h:.9}, {type:'shelf',x:6.0,y:24.8,w:2.6,h:.65},
      {type:'pipe',x:13.0,y:22.8,w:1.8,h:.55}, {type:'generator',x:15.0,y:23.1,w:2.6,h:1.8},
      {type:'crate',x:23.0,y:23.2,w:1.1,h:1.0}, {type:'crate',x:26.0,y:25.0,w:1.2,h:.8}, {type:'van',x:25.8,y:23.0,w:2.3,h:1.5}
    ];
    const patrol = [ {x:16.0,y:10.6},{x:27.5,y:10.5},{x:27.5,y:15.0},{x:16.2,y:15.1},{x:5.2,y:15.1},{x:5.2,y:10.6} ];
    return { map:createMap(), objects, furniture, patrol, decorSeed:1234 };
  }

  function freshPlayer() {
    return { x:16.2,y:5.8,safeX:16.2,safeY:5.8,dir:Math.PI/2,skin:selectedSkin,health:3,stamina:100,battery:100,flashlight:true,crouched:false,hidden:false,
      fuses:0,generatorOn:false,bottles:1,bricks:1,hitCooldown:0,footTimer:0,elapsed:0,slowTimer:0,animPhase:0,moveAmount:0,sprinting:false };
  }
  function freshCoyle() {
    return { x:27.5,y:10.6,dir:Math.PI,state:'patrol',patrolIndex:0,path:[],pathIndex:0,pathTimer:0,attackTimer:0,investigateTimer:0,
      searchTimer:0,target:{x:16.0,y:10.6},lastSeen:null,lastSeenAt:0,stun:0,anim:0,voiceTimer:8,alertLevel:0 };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = Math.max(320, window.innerWidth);
    viewH = Math.max(200, window.innerHeight);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    canvas.style.width = `${viewW}px`; canvas.style.height = `${viewH}px`;
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  window.addEventListener('resize', resize); window.addEventListener('orientationchange', resize); resize();

  function solidAt(x,y,rad=.18) {
    // Circle collision against tile walls. This avoids the corner-only box test that could
    // wedge a Reagent at wall joins or push them into geometry after an enemy hit.
    const minX=Math.floor(x-rad), maxX=Math.floor(x+rad);
    const minY=Math.floor(y-rad), maxY=Math.floor(y+rad);
    const rr=rad*rad;
    for(let ty=minY;ty<=maxY;ty++) for(let tx=minX;tx<=maxX;tx++){
      if(isFloor(tx+.5,ty+.5)) continue;
      const cx=clamp(x,tx,tx+1), cy=clamp(y,ty,ty+1);
      const dx=x-cx, dy=y-cy;
      if(dx*dx+dy*dy < rr-1e-8) return true;
    }
    // Furniture uses the same rounded-rectangle clearance for the player and for Coyle.
    for(const f of world.furniture){
      if(['chair','generator'].includes(f.type)) continue;
      const left=f.x-f.w/2-.035, right=f.x+f.w/2+.035;
      const top=f.y-f.h/2-.035, bottom=f.y+f.h/2+.035;
      const cx=clamp(x,left,right), cy=clamp(y,top,bottom);
      const dx=x-cx, dy=y-cy;
      if(dx*dx+dy*dy < rr-1e-8) return true;
    }
    return false;
  }
  function recoverEntityPosition(entity,rad=.2,fallbackX=null,fallbackY=null){
    if(!solidAt(entity.x,entity.y,rad)) return true;
    // Search a small ring around the embedded position before restoring the last known safe point.
    for(let ring=1;ring<=10;ring++){
      const distance=ring*.075;
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8, nx=entity.x+Math.cos(a)*distance, ny=entity.y+Math.sin(a)*distance;
        if(!solidAt(nx,ny,rad)){entity.x=nx;entity.y=ny;return true;}
      }
    }
    if(fallbackX!==null&&fallbackY!==null&&!solidAt(fallbackX,fallbackY,rad)){
      entity.x=fallbackX;entity.y=fallbackY;return true;
    }
    return false;
  }
  function moveEntity(entity,dx,dy,rad=.18) {
    if(solidAt(entity.x,entity.y,rad)) recoverEntityPosition(entity,rad,entity.safeX,entity.safeY);
    // Sub-stepping prevents tunnelling and gives reliable wall sliding on narrow doorways.
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/.065));
    const sx=dx/steps, sy=dy/steps; let moved=false;
    for(let i=0;i<steps;i++){
      if(Math.abs(sx)>1e-7&&!solidAt(entity.x+sx,entity.y,rad)){entity.x+=sx;moved=true;}
      if(Math.abs(sy)>1e-7&&!solidAt(entity.x,entity.y+sy,rad)){entity.y+=sy;moved=true;}
    }
    return moved;
  }
  function lineOfSight(x1,y1,x2,y2) {
    const d=Math.hypot(x2-x1,y2-y1), steps=Math.ceil(d*12);
    for(let i=1;i<steps;i++){const t=i/steps,x=lerp(x1,x2,t),y=lerp(y1,y2,t);if(!isFloor(x,y))return false;
      for(const f of world.furniture){if(['chair','generator'].includes(f.type))continue;if(x>f.x-f.w/2&&x<f.x+f.w/2&&y>f.y-f.h/2&&y<f.y+f.h/2)return false;}}
    return true;
  }
  function findPath(sx,sy,gx,gy,rad=.22) {
    const W=MAP_W,H=MAP_H,total=W*H;
    const valid=(x,y)=>x>0&&y>0&&x<W-1&&y<H-1&&isFloor(x+.5,y+.5)&&!solidAt(x+.5,y+.5,rad);
    const nearestValid=(px,py,maxRing=3)=>{
      const bx=Math.floor(px),by=Math.floor(py);
      for(let ring=0;ring<=maxRing;ring++){
        let best=null,bestD=Infinity;
        for(let oy=-ring;oy<=ring;oy++) for(let ox=-ring;ox<=ring;ox++){
          if(Math.max(Math.abs(ox),Math.abs(oy))!==ring) continue;
          const tx=bx+ox,ty=by+oy;if(!valid(tx,ty))continue;
          const d=Math.hypot(tx+.5-px,ty+.5-py);if(d<bestD){bestD=d;best={x:tx,y:ty};}
        }
        if(best)return best;
      }
      return null;
    };
    const start=nearestValid(sx,sy,2);if(!start)return [];
    const gx0=Math.floor(gx),gy0=Math.floor(gy),goalCells=[];
    // Coyle approaches a walkable tile beside the Reagent instead of trying to occupy
    // the same point. This prevents path goals from sitting inside a player/furniture edge.
    for(let oy=-3;oy<=3;oy++) for(let ox=-3;ox<=3;ox++){
      const tx=gx0+ox,ty=gy0+oy;if(!valid(tx,ty))continue;
      const d=Math.hypot(tx+.5-gx,ty+.5-gy);
      if(d>=.36&&d<=1.35)goalCells.push({x:tx,y:ty,d});
    }
    if(!goalCells.length){const fallback=nearestValid(gx,gy,3);if(fallback)goalCells.push({...fallback,d:0});}
    if(!goalCells.length)return [];
    const goalSet=new Set(goalCells.map(p=>p.y*W+p.x));
    const prev=new Int32Array(total);prev.fill(-1);const q=new Int32Array(total);
    const startId=start.y*W+start.x;let head=0,tail=0,found=-1;prev[startId]=startId;q[tail++]=startId;
    const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
    while(head<tail){const cur=q[head++];if(goalSet.has(cur)){found=cur;break;}
      const x=cur%W,y=(cur/W)|0;
      for(const [dx,dy] of dirs){const nx=x+dx,ny=y+dy,ni=ny*W+nx;
        if(nx<1||ny<1||nx>=W-1||ny>=H-1||prev[ni]!==-1||!valid(nx,ny))continue;
        prev[ni]=cur;q[tail++]=ni;
      }
    }
    if(found<0)return [];
    const out=[];let n=found;while(n!==startId){out.push({x:n%W+.5,y:((n/W)|0)+.5});n=prev[n];if(n<0)break;}out.reverse();return out;
  }

  function loadSoundSetting(){try{return JSON.parse(localStorage.getItem(SETTINGS_KEY)||'{}').sound!==false;}catch(_){return true;}}
  function updateSoundButton(){if(ui.soundToggle)ui.soundToggle.textContent=soundEnabled?'SOUND ON':'SOUND OFF';}
  function setSoundEnabled(enabled){soundEnabled=!!enabled;try{localStorage.setItem(SETTINGS_KEY,JSON.stringify({sound:soundEnabled}));}catch(_){}if(!soundEnabled&&briefingAudio){try{briefingAudio.pause();briefingAudio.currentTime=0;}catch(_){}setDoctorSpeaking(false);}if(soundEnabled)initAudio();if(masterGain&&audioCtx){const target=soundEnabled?.68:0;try{masterGain.gain.setTargetAtTime(target,audioCtx.currentTime,.08);}catch(_){masterGain.gain.value=target;}}updateSoundButton();}
  function hideAllMenuScreens(){ui.title.classList.remove('visible');ui.characterScreen.classList.remove('visible');ui.missionBriefing.classList.remove('visible');ui.settingsScreen.classList.remove('visible');ui.faqScreen.classList.remove('visible');}
  function openSettings(){hideAllMenuScreens();ui.settingsScreen.classList.add('visible');updateSoundButton();}
  function openFaq(){hideAllMenuScreens();ui.faqScreen.classList.add('visible');}
  function openCharacterSelect(){hideAllMenuScreens();ui.characterScreen.classList.add('visible');updateCharacterCards();}
  function updateCharacterCards(){ui.characterCards.forEach(card=>{const chosen=card.dataset.skin===selectedSkin;card.classList.toggle('selected',chosen);card.setAttribute('aria-pressed',chosen?'true':'false');const em=card.querySelector('em');if(em)em.textContent=chosen?'SELECTED':'SELECT';});}
  function returnToMenu(){ui.settingsScreen.classList.remove('visible');ui.faqScreen.classList.remove('visible');ui.characterScreen.classList.remove('visible');ui.missionBriefing.classList.remove('visible');ui.title.classList.add('visible');ui.cont.classList.toggle('hidden',!hasSave());}
  function setDoctorSpeaking(active){
    const feed=document.querySelector('.eastermanFeed');
    if(feed)feed.classList.toggle('speaking',!!active);
    const still=document.querySelector('.doctorSilhouette');
    if(still)still.classList.toggle('speaking',!!active);
  }
  function appendBriefingCaption(text){
    const line=document.createElement('span');
    line.className='briefingLine speakingLine';
    line.textContent=text;
    ui.briefingText.appendChild(line);
    ui.briefingText.scrollTop=ui.briefingText.scrollHeight;
    const previous=ui.briefingText.querySelectorAll('.briefingLine');
    previous.forEach((node,index)=>{if(index<previous.length-1)node.classList.remove('speakingLine');});
    return line;
  }
  function stopBriefingVoice(){
    if(briefingTimer){clearInterval(briefingTimer);briefingTimer=null;}
    if(briefingGapTimer){clearTimeout(briefingGapTimer);briefingGapTimer=null;}
    if(briefingVoiceRetry){clearTimeout(briefingVoiceRetry);briefingVoiceRetry=null;}
    if(briefingRadioTimer){clearInterval(briefingRadioTimer);briefingRadioTimer=null;}
    if(briefingAudio){try{briefingAudio.onended=null;briefingAudio.onerror=null;briefingAudio.pause();briefingAudio.currentTime=0;}catch(_){}briefingAudio=null;}
    if('speechSynthesis' in window){try{window.speechSynthesis.cancel();}catch(_){}}
    briefingUtterance=null;briefingClipIndex=0;setDoctorSpeaking(false);
  }
  function chooseMasculineEnglishVoice(voices){
    const english=(voices||[]).filter(v=>/^en(-|_)/i.test(v.lang||''));
    const preferred=/(daniel|alex|fred|aaron|arthur|oliver|guy|tom|david|james|lee|nathan|reed|matthew|thomas|mark|rishi|george|andrew|male|masculine)/i;
    return english.find(v=>preferred.test(`${v.name||''} ${v.voiceURI||''}`))||english.find(v=>/^en-GB/i.test(v.lang||''))||english.find(v=>/^en-US/i.test(v.lang||''))||english[0]||null;
  }
  function speakFallbackLine(index,lineNode){
    const text=BRIEFING_LINES[index];
    if(!soundEnabled||!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){
      appendBriefingCaption(text);
      const duration=Math.max(2100,text.split(/\s+/).length*390);
      briefingGapTimer=setTimeout(()=>playBriefingLine(index+1),duration);
      return;
    }
    try{
      briefingUtterance=new SpeechSynthesisUtterance(text);
      briefingUtterance.lang='en-GB';briefingUtterance.rate=.78;briefingUtterance.pitch=.48;briefingUtterance.volume=1;
      const voice=chooseMasculineEnglishVoice(window.speechSynthesis.getVoices?.()||[]);
      if(voice){briefingUtterance.voice=voice;briefingUtterance.lang=voice.lang||'en-GB';}
      briefingUtterance.onstart=()=>{appendBriefingCaption(text);setDoctorSpeaking(true);};
      briefingUtterance.onend=()=>{setDoctorSpeaking(false);briefingGapTimer=setTimeout(()=>playBriefingLine(index+1),360);};
      briefingUtterance.onerror=()=>{setDoctorSpeaking(false);if(!lineNode)appendBriefingCaption(text);briefingGapTimer=setTimeout(()=>playBriefingLine(index+1),Math.max(1800,text.split(/\s+/).length*320));};
      window.speechSynthesis.speak(briefingUtterance);
    }catch(_){appendBriefingCaption(text);briefingGapTimer=setTimeout(()=>playBriefingLine(index+1),2600);}
  }
  function playBriefingLine(index){
    if(index>=BRIEFING_LINES.length){setDoctorSpeaking(false);return;}
    briefingClipIndex=index;
    const text=BRIEFING_LINES[index];
    if(!soundEnabled){speakFallbackLine(index,null);return;}
    const audio=new Audio(BRIEFING_AUDIO[index]);
    briefingAudio=audio;audio.preload='auto';audio.volume=.98;
    audio.onplay=()=>{appendBriefingCaption(text);setDoctorSpeaking(true);};
    audio.onended=()=>{setDoctorSpeaking(false);briefingAudio=null;briefingGapTimer=setTimeout(()=>playBriefingLine(index+1),320);};
    audio.onerror=()=>{briefingAudio=null;setDoctorSpeaking(false);speakFallbackLine(index,null);};
    const promise=audio.play();
    if(promise&&typeof promise.catch==='function')promise.catch(()=>{if(briefingAudio===audio){briefingAudio=null;setDoctorSpeaking(false);speakFallbackLine(index,null);}});
  }
  function openMissionBriefing(){
    hideAllMenuScreens();ui.missionBriefing.classList.add('visible');ui.briefingText.textContent='';stopBriefingVoice();initAudio();soundBroadcast();playBriefingLine(0);
  }
  function continueFromBriefing(){stopBriefingVoice();startNew();}
  async function checkForUpdates(){ui.versionStatus.textContent='CHECKING FOR UPDATES…';ui.checkVersion.disabled=true;try{if(window.AppUpdater){ui.versionStatus.textContent=await window.AppUpdater.check({manual:true});}else{ui.versionStatus.textContent='UPDATE SERVICE IS STARTING. PLEASE TRY AGAIN.';}}catch(_){ui.versionStatus.textContent='UPDATE CHECK UNAVAILABLE. CONNECT TO THE INTERNET AND TRY AGAIN.';}finally{ui.checkVersion.disabled=false;}}

  function showToast(text,duration=2100){ui.toast.textContent=text;ui.toast.classList.add('visible');toastTimer=duration;}
  function showAlert(text,duration=1900){ui.alert.textContent=text;ui.alert.classList.add('visible');alertTimer=duration;}

  // Original, synthesized audio design. No continuous white-noise layer: only short effects and sparse room cues.
  function initAudio(){
    if(soundStarted){if(audioCtx?.state==='suspended')audioCtx.resume().catch(()=>{});if(masterGain&&audioCtx)masterGain.gain.setTargetAtTime(soundEnabled?.68:0,audioCtx.currentTime,.08);return;}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    try{
      audioCtx=new AC({latencyHint:'interactive'});
      masterGain=audioCtx.createGain();masterGain.gain.value=soundEnabled?.68:0;
      const limiter=audioCtx.createDynamicsCompressor();limiter.threshold.value=-22;limiter.knee.value=18;limiter.ratio.value=3.2;limiter.attack.value=.008;limiter.release.value=.18;
      sfxBus=audioCtx.createGain();sfxBus.gain.value=.78;sfxBus.connect(limiter);
      reverbNode=audioCtx.createConvolver();const irLength=Math.floor(audioCtx.sampleRate*.72),ir=audioCtx.createBuffer(2,irLength,audioCtx.sampleRate);
      for(let ch=0;ch<2;ch++){const data=ir.getChannelData(ch);for(let i=0;i<irLength;i++){const t=i/irLength;data[i]=(Math.random()*2-1)*Math.pow(1-t,4)*.11;}}
      reverbNode.buffer=ir;reverbSend=audioCtx.createGain();reverbSend.gain.value=.10;reverbSend.connect(reverbNode);reverbNode.connect(limiter);limiter.connect(masterGain);masterGain.connect(audioCtx.destination);
      soundStarted=true;
    }catch(_){audioCtx=null;masterGain=null;sfxBus=null;}
  }
  function playTone(freq=120,duration=.12,type='sine',volume=.04,slide=0){
    if(!soundEnabled||!audioCtx||!sfxBus)return;
    try{const now=audioCtx.currentTime,osc=audioCtx.createOscillator(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();
      osc.type=type;osc.frequency.setValueAtTime(Math.max(28,freq),now);if(slide)osc.frequency.exponentialRampToValueAtTime(Math.max(28,freq+slide),now+duration);
      filter.type='lowpass';filter.frequency.value=Math.min(5200,Math.max(180,freq*7));filter.Q.value=.55;
      gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
      osc.connect(filter);filter.connect(gain);gain.connect(sfxBus);if(reverbSend)gain.connect(reverbSend);osc.start(now);osc.stop(now+duration+.025);
    }catch(_){}
  }
  function playNoiseBurst(duration=.06,low=180,high=1100,volume=.018){
    if(!soundEnabled||!audioCtx||!sfxBus)return;
    try{const now=audioCtx.currentTime,length=Math.max(128,Math.floor(audioCtx.sampleRate*duration)),buffer=audioCtx.createBuffer(1,length,audioCtx.sampleRate),data=buffer.getChannelData(0);
      for(let i=0;i<length;i++){const env=Math.pow(1-i/length,2.4);data[i]=(Math.random()*2-1)*env;}
      const src=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();src.buffer=buffer;filter.type='bandpass';filter.frequency.value=(low+high)*.5;filter.Q.value=.7;
      gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),now+.006);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
      src.connect(filter);filter.connect(gain);gain.connect(sfxBus);if(reverbSend)gain.connect(reverbSend);src.start(now);src.stop(now+duration+.01);
    }catch(_){}
  }
  function soundStep(){playTone(92,.075,'triangle',.048,-28);playTone(165,.035,'square',.012,-48);playNoiseBurst(.022,320,900,.008);}
  function soundScare(){playTone(68,.42,'sawtooth',.09,-36);playTone(188,.19,'triangle',.035,-95);playNoiseBurst(.18,70,460,.04);}
  function soundPickup(){playTone(480,.095,'sine',.045,130);playTone(720,.13,'sine',.035,105);}
  function soundThrow(){playTone(170,.15,'triangle',.04,-92);playNoiseBurst(.11,220,900,.026);}
  function soundHit(){playTone(74,.2,'triangle',.08,-38);playNoiseBurst(.075,85,540,.035);}
  function soundGlass(){playTone(1180,.11,'sine',.03,-460);playNoiseBurst(.16,900,5200,.04);playTone(680,.18,'triangle',.025,-260);}
  function soundWire(){playTone(940,.07,'square',.025,-250);playTone(120,.34,'sawtooth',.055,-45);}
  function soundGenerator(){playTone(58,.75,'sawtooth',.055,27);playTone(114,.55,'sine',.035,72);playNoiseBurst(.22,90,480,.025);}
  function soundDoor(){playTone(92,.26,'triangle',.032,-28);playNoiseBurst(.08,80,330,.018);}
  function soundAmbientCue(){if(Math.random()<.5){playTone(rand(48,66),rand(.35,.65),'sine',.009,-rand(6,13));}else{playTone(rand(185,260),.18,'triangle',.007,-rand(30,75));playNoiseBurst(.12,210,520,.005);}}
  function soundBroadcast(){playNoiseBurst(.045,360,1800,.012);playTone(74,.46,'sine',.018,-11);playTone(188,.12,'triangle',.013,-38);setTimeout(()=>{playNoiseBurst(.025,700,2300,.009);playTone(58,.28,'sine',.012,-7);},230);}

  function saveGame(){
    if(!player||!world||completed||failed)return;
    const data={version:3,skin:selectedSkin,stats:runStats,player:{x:player.x,y:player.y,dir:player.dir,health:player.health,stamina:player.stamina,battery:player.battery,flashlight:player.flashlight,fuses:player.fuses,generatorOn:player.generatorOn,bottles:player.bottles,bricks:player.bricks},
      collected:world.objects.filter(o=>o.collected).map(o=>o.id),enemy:{x:coyle.x,y:coyle.y,state:coyle.state,patrolIndex:coyle.patrolIndex},elapsed};
    try{localStorage.setItem(SAVE_KEY,JSON.stringify(data));}catch(_){ }
  }
  function loadGame(){
    try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;const d=JSON.parse(raw);if(d.version!==1&&d.version!==2&&d.version!==3)return false;
      selectedSkin=d.skin==='female'?'female':'male';runStats=Object.assign(freshRunStats(),d.stats||{});player=Object.assign(freshPlayer(),d.player||{});player.skin=selectedSkin;player.safeX=player.x;player.safeY=player.y;if(solidAt(player.x,player.y,.2)){player.x=16.2;player.y=5.8;player.safeX=16.2;player.safeY=5.8;}coyle=Object.assign(freshCoyle(),d.enemy||{});elapsed=d.elapsed||0;
      (d.collected||[]).forEach(id=>{const o=world.objects.find(q=>q.id===id);if(o)o.collected=true;});
      world.objects.filter(o=>o.type==='fuse'&&o.collected).forEach(()=>{});return true;
    }catch(_){return false;}
  }
  function hasSave(){try{return !!localStorage.getItem(SAVE_KEY);}catch(_){return false;}}

  function startNew(){try{screen.orientation?.lock?.('portrait').catch(()=>{});}catch(_){}stopBriefingVoice();initAudio();world=createWorld();player=freshPlayer();coyle=freshCoyle();runStats=freshRunStats();particles=[];projectiles=[];noisePulse=[];elapsed=0;completed=false;failed=false;paused=false;running=true;
    ui.title.classList.remove('visible');ui.characterScreen.classList.remove('visible');ui.missionBriefing.classList.remove('visible');ui.settingsScreen.classList.remove('visible');ui.faqScreen.classList.remove('visible');ui.pause.classList.remove('visible');ui.fail.classList.remove('visible');ui.complete.classList.remove('visible');ui.hud.classList.remove('hidden');
    ui.cont.classList.toggle('hidden',!hasSave());showToast('FIND THREE POWER FUSES. STAY OUT OF COYLE’S SIGHT.',2500);updateHud();saveGame();lastTime=performance.now();requestAnimationFrame(loop);}
  function continueGame(){try{screen.orientation?.lock?.('portrait').catch(()=>{});}catch(_){}stopBriefingVoice();initAudio();world=createWorld();if(!loadGame()){openCharacterSelect();return;}particles=[];projectiles=[];noisePulse=[];completed=false;failed=false;paused=false;running=true;
    ui.title.classList.remove('visible');ui.missionBriefing.classList.remove('visible');ui.hud.classList.remove('hidden');ui.pause.classList.remove('visible');ui.cont.classList.toggle('hidden',!hasSave());showToast('TRIAL RESUMED. KEEP MOVING.',1800);updateHud();lastTime=performance.now();requestAnimationFrame(loop);}
  function pauseGame(){if(!running||paused||completed||failed)return;paused=true;saveGame();ui.pause.classList.add('visible');}
  function resumeGame(){if(!paused)return;initAudio();paused=false;ui.pause.classList.remove('visible');lastTime=performance.now();requestAnimationFrame(loop);}
  function restartGame(){try{localStorage.removeItem(SAVE_KEY);}catch(_){}startNew();}
  function failGame(){failed=true;running=false;saveTimer=0;try{localStorage.removeItem(SAVE_KEY);}catch(_){}ui.fail.classList.add('visible');soundScare();}
  function calculateTrialGrade(){
    // A compact, transparent performance model inspired by the post-trial action-based grade concept.
    // Completion and objectives matter most; damage, detection and traps reduce the result. Time is reported, not scored.
    let score=520 + (player.fuses*55) + (player.generatorOn?90:0) + 100;
    score += runStats.damageTaken===0?40:0;
    score += runStats.detections===0?35:0;
    score += runStats.trapsTriggered===0?30:0;
    score += Math.min(3,runStats.throwablesUsed)*5 + Math.min(3,runStats.hidesUsed)*5 + Math.min(3,runStats.suppliesCollected)*5;
    score -= runStats.damageTaken*78 + runStats.detections*40 + runStats.trapsTriggered*38;
    score=clamp(Math.round(score),0,1000);
    const bands=[
      [960,'A+','EXEMPLARY'],[910,'A','OUTSTANDING'],[860,'A-','EXCELLENT'],
      [810,'B+','VERY GOOD'],[760,'B','GOOD'],[710,'B-','PROMISING'],
      [660,'C+','ACCEPTABLE'],[610,'C','SATISFACTORY'],[560,'C-','BARELY ACCEPTABLE'],[0,'D','UNSATISFACTORY']
    ];
    const band=bands.find(([min])=>score>=min)||bands[bands.length-1];
    return {score,letter:band[1],label:band[2]};
  }
  function completeGame(){
    completed=true;running=false;try{localStorage.removeItem(SAVE_KEY);}catch(_){}
    const grade=calculateTrialGrade();
    const time=`${Math.floor(elapsed/60)}:${String(Math.floor(elapsed%60)).padStart(2,'0')}`;
    ui.completionText.textContent=`TRIAL 001 CLEARED · ${time} ELAPSED. TIME DOES NOT AFFECT YOUR GRADE.`;
    ui.gradeLetter.textContent=grade.letter;ui.gradeLabel.textContent=grade.label;ui.gradeScore.textContent=`${grade.score} / 1000 POINTS`;
    ui.statFuses.textContent=`${player.fuses} / 3`;ui.statDamage.textContent=String(runStats.damageTaken);ui.statDetections.textContent=String(runStats.detections);ui.statTraps.textContent=String(runStats.trapsTriggered);ui.statThrows.textContent=String(runStats.throwablesUsed);ui.statHides.textContent=String(runStats.hidesUsed);
    const comment=grade.letter==='A+'?'MURKOFF APPROVES. A MODEL REAGENT.':grade.letter.startsWith('A')?'ACCEPTABLE PROGRESS. FURTHER CONDITIONING IS ADVISED.':grade.letter.startsWith('B')?'YOU SURVIVED. YOUR PERFORMANCE NEEDS CORRECTION.':'YOU ESCAPED. DO NOT MISTAKE SURVIVAL FOR SUCCESS.';
    ui.gradeComment.textContent=comment;ui.complete.classList.add('visible');playTone(310,.28,'sine',.055,170);
    try{localStorage.setItem('outlast_trials_trial001_last_result',JSON.stringify({version:'2.0.0',grade:grade.letter,score:grade.score,stats:runStats,time}));}catch(_){}
  }

  function nearestObject(types,maxDist=1.15){let best=null,bestD=maxDist;for(const o of world.objects){if(!types.includes(o.type)||(o.collected)||o.type==='glass'||o.type==='wire')continue;const d=Math.hypot(player.x-o.x,player.y-o.y);if(d<bestD){best=o;bestD=d;}}return best;}
  function nearestLocker(){return nearestObject(['locker','barrel'],1.35);}
  function interact(){if(!running||paused||player.hidden)return;initAudio();const o=nearestObject(['fuse','battery','bottle','brick','generator','exit','locker','barrel'],1.28);
    if(!o){showToast('NOTHING TO INTERACT WITH.',900);return;}
    if(o.type==='fuse'){o.collected=true;player.fuses++;soundPickup();showToast('POWER FUSE RECOVERED.',1500);setNoise(player.x,player.y,2.2,'metal');}
    else if(o.type==='battery'){o.collected=true;runStats.suppliesCollected++;player.battery=clamp(player.battery+38,0,100);soundPickup();showToast('FLASHLIGHT BATTERY +38%.',1400);}
    else if(o.type==='bottle'){o.collected=true;runStats.suppliesCollected++;player.bottles++;soundPickup();showToast('GLASS BOTTLE COLLECTED.',1300);}
    else if(o.type==='brick'){o.collected=true;runStats.suppliesCollected++;player.bricks++;soundPickup();showToast('BRICK COLLECTED.',1300);}
    else if(o.type==='generator'){
      if(player.generatorOn){showToast('GENERATOR IS ALREADY RUNNING.',1200);}
      else if(player.fuses<3){showToast(`GENERATOR LOCKED · ${3-player.fuses} FUSE(S) MISSING.`,1700);playTone(105,.18,'triangle',.04,-32);}
      else{player.generatorOn=true;showAlert('POWER RESTORED · EXIT UNLOCKED',2500);showToast('GENERATOR ONLINE. GET TO THE LOADING BAY.',2100);soundGenerator();setNoise(player.x,player.y,11,'generator');}
    }else if(o.type==='exit'){
      if(!player.generatorOn){showToast('EXIT LOCKED · RESTORE THE GENERATOR.',1600);}
      else completeGame();
    }else if(o.type==='locker'||o.type==='barrel'){hideInLocker(o);}
    updateHud();saveGame();}
  function hideInLocker(o){if(player.hidden){player.hidden=false;player.x=o.x-.62;player.y=o.y;showToast('YOU LEFT YOUR HIDING PLACE.',1100);soundDoor();}else{player.hidden=true;runStats.hidesUsed++;player.hideId=o.id;player.crouched=true;player.x=o.x;player.y=o.y;showToast('HIDDEN. DO NOT MOVE.',1200);soundDoor();}updateHud();}
  function hideAction(){if(player.hidden){const o=world.objects.find(q=>q.id===player.hideId);if(o)hideInLocker(o);return;}const o=nearestLocker();if(o){hideInLocker(o);}else showToast('NO HIDING PLACE NEARBY.',1100);}
  function setNoise(x,y,radius,kind='sound'){noisePulse.push({x,y,r:0.1,max:radius,t:0,kind});if(coyle&&coyle.state!=='chase'&&Math.hypot(coyle.x-x,coyle.y-y)<radius){coyle.state='investigate';coyle.target={x,y};coyle.investigateTimer=5.5;coyle.pathTimer=0;}}

  function throwItem(){if(!running||paused||player.hidden)return;let type=player.bottles>0?'bottle':player.bricks>0?'brick':null;if(!type){showToast('NO THROWABLES LEFT.',1000);return;}
    if(type==='bottle')player.bottles--;else player.bricks--;runStats.throwablesUsed++;
    const speed=type==='bottle'?5.0:5.5;projectiles.push({x:player.x+Math.cos(player.dir)*.35,y:player.y+Math.sin(player.dir)*.35,vx:Math.cos(player.dir)*speed,vy:Math.sin(player.dir)*speed,t:.7,type});soundThrow();updateHud();saveGame();}

  function updatePlayer(dt){if(player.hidden)return;
    let ix=stickVector.x,iy=stickVector.y;
    if(keys.ArrowLeft||keys.a||keys.A)ix-=1;if(keys.ArrowRight||keys.d||keys.D)ix+=1;if(keys.ArrowUp||keys.w||keys.W)iy-=1;if(keys.ArrowDown||keys.s||keys.S)iy+=1;
    const len=Math.hypot(ix,iy);if(len>1){ix/=len;iy/=len;}
    const moving=len>.08; if(moving){player.dir=Math.atan2(iy,ix);}
    player.crouched=moving&&len<.38;
    const sprint=(len>.82||runHeld||keys.Shift)&&!player.crouched&&player.stamina>2&&moving;
    const speed=(player.crouched?1.12:(sprint?3.35:2.25))*(player.slowTimer>0?.68:1);
    player.moveAmount=moving?(sprint?1:(player.crouched?.34:.66)):0;player.sprinting=!!sprint;player.animPhase=(player.animPhase||0)+dt*(sprint?15.5:(moving?10.5:2.2));
    if(moving){const beforeX=player.x,beforeY=player.y;const didMove=moveEntity(player,ix*speed*dt,iy*speed*dt,.2);if(!solidAt(player.x,player.y,.2)){player.safeX=player.x;player.safeY=player.y;}player.footTimer-=dt;if(player.footTimer<=0){player.footTimer=sprint?.28:(player.crouched?.78:.48);soundStep();if(!player.crouched&&didMove)setNoise(player.x,player.y,sprint?5.7:3.3,'footstep');}if(!didMove){player.moveAmount=0;player.sprinting=false;}}
    if(sprint)player.stamina=Math.max(0,player.stamina-27*dt);else player.stamina=Math.min(100,player.stamina+17*dt);
    if(player.flashlight&&player.battery>0){player.battery=Math.max(0,player.battery-.24*dt);if(player.battery===0){player.flashlight=false;showToast('FLASHLIGHT BATTERY DEPLETED.',1700);}}
    if(player.hitCooldown>0)player.hitCooldown-=dt;if(player.slowTimer>0)player.slowTimer-=dt;if(solidAt(player.x,player.y,.2))recoverEntityPosition(player,.2,player.safeX,player.safeY);else{player.safeX=player.x;player.safeY=player.y;}
  }

  function updateProjectiles(dt){for(let i=projectiles.length-1;i>=0;i--){const p=projectiles[i];p.t-=dt;const nx=p.x+p.vx*dt,ny=p.y+p.vy*dt;
      if(!isFloor(nx,ny)||p.t<=0){noisePulse.push({x:p.x,y:p.y,r:.1,max:p.type==='bottle'?8.5:6.5,t:0,kind:p.type});if(coyle.state!=='chase'){coyle.state='investigate';coyle.target={x:p.x,y:p.y};coyle.investigateTimer=7;coyle.pathTimer=0;}if(p.type==='bottle'){soundGlass();}else{playTone(118,.13,'triangle',.05,-72);playNoiseBurst(.06,120,520,.022);}particles.push({x:p.x,y:p.y,t:.55,max:.55,type:'impact'});projectiles.splice(i,1);continue;}
      p.x=nx;p.y=ny;}}

  function updateCoyle(dt){if(coyle.stun>0){coyle.stun-=dt;coyle.moving=false;return;}
    coyle.moving=false;coyle.anim+=dt*(coyle.state==='chase'?18:9);coyle.attackTimer=Math.max(0,coyle.attackTimer-dt);coyle.voiceTimer-=dt;
    if(coyle.voiceTimer<=0){coyle.voiceTimer=rand(12,19);if(coyle.state==='patrol'||coyle.state==='investigate'){playTone(rand(58,74),.25,'sine',.012,-10);playNoiseBurst(.06,100,300,.006);}}
    const d=dist(coyle,player);
    const exposure=player.sprinting?1.18:1;
    const sightRange=(player.crouched?3.7:(player.flashlight?7.8:5.5))*exposure;
    const lookAngle=Math.abs(Math.atan2(Math.sin(angleTo(coyle,player)-coyle.dir),Math.cos(angleTo(coyle,player)-coyle.dir)));
    const canSee=!player.hidden&&d<sightRange&&lineOfSight(coyle.x,coyle.y,player.x,player.y)&&(!player.crouched||d<2.35)&&(lookAngle<1.28||d<1.5);
    if(canSee){
      coyle.alertLevel=Math.min(1,coyle.alertLevel+dt*1.9);coyle.lastSeen={x:player.x,y:player.y};coyle.lastSeenAt=elapsed;
      if(coyle.alertLevel>.30){if(coyle.state!=='chase'){runStats.detections++;showAlert('SERGEANT COYLE HAS FOUND YOU',1900);soundScare();}coyle.state='chase';coyle.target={x:player.x,y:player.y};coyle.pathTimer=0;}
    }else coyle.alertLevel=Math.max(0,coyle.alertLevel-dt*.30);
    if(coyle.state==='chase'){
      if(!player.hidden&&canSee){coyle.target={x:player.x,y:player.y};}
      else if(coyle.lastSeen){coyle.target={x:coyle.lastSeen.x,y:coyle.lastSeen.y};}
      const lostFor=elapsed-(coyle.lastSeenAt||elapsed);
      if((player.hidden&&d<4.2)||(d>12)||(lostFor>3.6&&coyle.lastSeen&&dist(coyle,coyle.lastSeen)<.72)){
        coyle.state='search';coyle.searchTimer=5.8;coyle.target=coyle.lastSeen||{x:coyle.x,y:coyle.y};coyle.pathTimer=0;
      }
    }else if(coyle.state==='investigate'){
      coyle.investigateTimer-=dt;if(coyle.investigateTimer<=0&&dist(coyle,coyle.target)<.9){coyle.state='search';coyle.searchTimer=3.5;}
    }else if(coyle.state==='search'){
      coyle.searchTimer-=dt;if(coyle.searchTimer<=0){coyle.state='patrol';coyle.alertLevel=0;coyle.pathTimer=0;}
    }
    if(coyle.state==='patrol'){
      const target=world.patrol[coyle.patrolIndex];if(dist(coyle,target)<.7){coyle.patrolIndex=(coyle.patrolIndex+1)%world.patrol.length;coyle.target=world.patrol[coyle.patrolIndex];coyle.pathTimer=0;}else coyle.target=target;
    }
    if(coyle.state==='search'&&coyle.searchTimer>0){coyle.target={x:coyle.x+Math.cos(elapsed*1.7)*1.45,y:coyle.y+Math.sin(elapsed*1.7)*1.45};}
    coyle.pathTimer-=dt;if(coyle.pathTimer<=0){coyle.path=findPath(coyle.x,coyle.y,coyle.target.x,coyle.target.y);coyle.pathIndex=0;coyle.pathTimer=coyle.state==='chase'?.24:.68;}
    let next=coyle.path[coyle.pathIndex];if(next&&Math.hypot(coyle.x-next.x,coyle.y-next.y)<.29){coyle.pathIndex++;next=coyle.path[coyle.pathIndex];}
    if(next){const a=Math.atan2(next.y-coyle.y,next.x-coyle.x);coyle.dir=a;const speed=coyle.state==='chase'?2.72:(coyle.state==='investigate'?1.9:1.25);const moved=moveEntity(coyle,Math.cos(a)*speed*dt,Math.sin(a)*speed*dt,.22);coyle.moving=!!moved;if(!moved)coyle.pathTimer=0;}
    const closeRange=dist(coyle,player);
    if(!player.hidden&&closeRange<.78&&coyle.attackTimer<=0&&player.hitCooldown<=0){coyle.attackTimer=1.18;player.health--;runStats.damageTaken++;player.hitCooldown=1.05;const push=angleTo(coyle,player);moveEntity(player,Math.cos(push)*.36,Math.sin(push)*.36,.2);if(solidAt(player.x,player.y,.2))recoverEntityPosition(player,.2,player.safeX,player.safeY);else{player.safeX=player.x;player.safeY=player.y;}ui.damageFx.classList.add('hit');damageTimer=230;soundHit();showAlert('SERGEANT COYLE STRUCK YOU',1300);if(player.health<=0)failGame();updateHud();}
  }

  function updateHazards(){if(player.hidden)return;for(const o of world.objects){if(o.type==='glass'&&!o.triggered&&dist(player,o)<.55){o.triggered=true;runStats.trapsTriggered++;player.slowTimer=1.6;setNoise(o.x,o.y,9,'glass');showAlert('BROKEN GLASS · YOU MADE A NOISE',1800);particles.push({x:o.x,y:o.y,t:.6,max:.6,type:'glass'});soundGlass();}
      if(o.type==='wire'&&!o.triggered&&dist(player,o)<.48){o.triggered=true;runStats.trapsTriggered++;player.slowTimer=2.0;setNoise(o.x,o.y,12,'wire');showAlert('TRIPWIRE TRIGGERED',1900);soundWire();}}
  }
  function updateHud(){if(!player)return;ui.fuseCount.textContent=`${player.fuses} / 3 FUSES`;ui.progress.style.width=`${player.fuses/3*100}%`;
    ui.objective.textContent=player.generatorOn?'REACH THE LOADING BAY EXIT':player.fuses>=3?'RESTORE THE BASEMENT GENERATOR':'FIND THE THREE POWER FUSES';
    ui.health.textContent='♥ '.repeat(Math.max(0,player.health)).trim()||'—';ui.battery.textContent=`${Math.ceil(player.battery)}%`;
    ui.throwables.textContent=`BOTTLE ${player.bottles} · BRICK ${player.bricks}`;ui.stamina.style.width=`${player.stamina}%`;const actionLabel=document.getElementById('actionLabel');if(actionLabel)actionLabel.textContent=player.hidden?'LEAVE':'ACTION';
    ui.hiddenNotice.classList.toggle('visible',player.hidden);
    document.querySelector('[data-action="lamp"]')?.classList.toggle('active',player.flashlight);
  }
  function updatePrompt(){if(!player||player.hidden){ui.prompt.classList.remove('visible');return;}const o=nearestObject(['fuse','battery','bottle','brick','generator','exit','locker','barrel'],1.35);if(!o){ui.prompt.classList.remove('visible');return;}
    let t='TAP USE';if(o.type==='fuse')t='RECOVER POWER FUSE';if(o.type==='battery')t='TAKE BATTERY';if(o.type==='bottle'||o.type==='brick')t='PICK UP THROWABLE';if(o.type==='generator')t=player.fuses>=3?'RESTORE GENERATOR':'GENERATOR LOCKED';if(o.type==='exit')t=player.generatorOn?'ESCAPE THE STATION':'EXIT LOCKED';if(o.type==='locker')t='HIDE IN LOCKER';if(o.type==='barrel')t='HIDE IN EMPTY BARREL';
    ui.prompt.textContent=`◎  ${t}`;ui.prompt.classList.add('visible');}

  function update(dt){elapsed+=dt;player.elapsed=elapsed;updatePlayer(dt);updateProjectiles(dt);updateCoyle(dt);updateHazards();
    for(const n of noisePulse){n.t+=dt;n.r=lerp(.1,n.max,Math.min(1,n.t/.55));}noisePulse=noisePulse.filter(n=>n.t<.7);
    particles.forEach(p=>p.t-=dt);particles=particles.filter(p=>p.t>0);
    toastTimer=Math.max(0,toastTimer-dt*1000);if(toastTimer===0)ui.toast.classList.remove('visible');alertTimer=Math.max(0,alertTimer-dt*1000);if(alertTimer===0)ui.alert.classList.remove('visible');damageTimer=Math.max(0,damageTimer-dt*1000);if(damageTimer===0)ui.damageFx.classList.remove('hit');
    saveTimer+=dt;if(saveTimer>4){saveTimer=0;saveGame();}
    ambientTimer+=dt;if(ambientTimer>13){ambientTimer=0;if(Math.random()<.62)soundAmbientCue();}
    updatePrompt();updateHud();}

  function drawStud(x,y,r,base='#555c55'){
    const g=ctx.createRadialGradient(x-r*.28,y-r*.36,1,x,y,r*1.35);g.addColorStop(0,'rgba(239,236,215,.46)');g.addColorStop(.28,base);g.addColorStop(.78,'rgba(12,16,14,.86)');g.addColorStop(1,'rgba(0,0,0,.8)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.34)';ctx.lineWidth=.8;ctx.stroke();
    ctx.strokeStyle='rgba(238,232,210,.16)';ctx.beginPath();ctx.arc(x-r*.1,y-r*.16,r*.62,Math.PI*1.05,Math.PI*1.8);ctx.stroke();
  }
  function drawStudGrid(x,y,w,h,spacing=16,base='#555c55'){
    if(w<8||h<8)return;const cols=Math.max(1,Math.floor((w-7)/spacing)),rows=Math.max(1,Math.floor((h-7)/spacing));
    const sx=(w-6)/cols,sy=(h-6)/rows;for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)drawStud(x+3+sx*(col+.5),y+3+sy*(row+.5),Math.min(3.2,sx*.22,sy*.22),base);
  }
  function drawFloorTile(x,y,px,py,s){
    const seed=(x*928371+y*364479+13)>>>0;const shade=(seed%15)-7;const v=clamp(35+shade,22,49);
    ctx.fillStyle=`rgb(${v},${v+3},${v+1})`;ctx.fillRect(px,py,s,s);
    ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(px+1,py+s-4,s-2,3);ctx.fillRect(px+s-4,py+1,3,s-2);
    ctx.fillStyle='rgba(191,197,174,.10)';ctx.fillRect(px+2,py+2,s-4,2);ctx.fillRect(px+2,py+2,2,s-4);
    ctx.strokeStyle='rgba(0,0,0,.42)';ctx.lineWidth=1;ctx.strokeRect(px+.5,py+.5,s-1,s-1);
    // Four low-profile moulded studs make the floor read as worn, dark construction bricks.
    const studBase=seed%4===0?'#697166':seed%3===0?'#575f57':'#4a544c';
    drawStud(px+s*.27,py+s*.28,4.1,studBase);drawStud(px+s*.73,py+s*.28,4.1,studBase);
    drawStud(px+s*.27,py+s*.72,4.1,studBase);drawStud(px+s*.73,py+s*.72,4.1,studBase);
    if(seed%8===0){ctx.strokeStyle='rgba(100,16,18,.62)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px+s*.15,py+s*.54);ctx.lineTo(px+s*.52,py+s*.62);ctx.lineTo(px+s*.78,py+s*.46);ctx.stroke();}
    if(seed%13===0){ctx.fillStyle='rgba(150,25,29,.46)';ctx.beginPath();ctx.arc(px+s*.62,py+s*.43,2.4,0,Math.PI*2);ctx.fill();}
    // Fixed deterministic scuffs, grit and damp wear make individual brick tiles less repetitive.
    if(seed%5===0){ctx.strokeStyle='rgba(5,8,7,.28)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(px+s*.12,py+s*.86);ctx.lineTo(px+s*.31,py+s*.79);ctx.moveTo(px+s*.66,py+s*.14);ctx.lineTo(px+s*.84,py+s*.19);ctx.stroke();}
    if(seed%11===0){ctx.fillStyle='rgba(127,136,119,.10)';ctx.beginPath();ctx.ellipse(px+s*.53,py+s*.49,7,3.2,(seed%7)*.18,0,Math.PI*2);ctx.fill();}
    if(seed%17===0){ctx.fillStyle='rgba(111,22,25,.35)';ctx.beginPath();ctx.ellipse(px+s*.22,py+s*.67,3.8,1.8,.4,0,Math.PI*2);ctx.fill();}
  }
  function drawWall(x,y,px,py,s){
    ctx.fillStyle='#101513';ctx.fillRect(px,py,s,s);
    const brickColors=['#303a34','#3a4039','#303731'];
    for(let row=0;row<3;row++){
      const yy=py+row*s/3,bh=s/3-1,offset=row%2?s*.25:0;
      for(let col=0;col<2;col++){
        const xx=px+col*s*.5+offset;if(xx>=px+s)continue;const ww=Math.min(s*.5-(offset?0:1),px+s-xx);
        ctx.fillStyle=brickColors[(x*3+y*5+row+col)%brickColors.length];ctx.fillRect(xx+1,yy+1,ww-2,bh-1);
        ctx.fillStyle='rgba(216,218,191,.13)';ctx.fillRect(xx+2,yy+2,ww-4,2);
        ctx.fillStyle='rgba(0,0,0,.38)';ctx.fillRect(xx+2,yy+bh-2,ww-4,2);
        drawStud(xx+ww*.5,yy+bh*.52,4.1,'#515a50');
      }
    }
    ctx.fillStyle='rgba(5,8,7,.62)';ctx.fillRect(px,py+s*.88,s,s*.12);
    if((x+y)%7===0){ctx.fillStyle='rgba(112,23,26,.42)';ctx.fillRect(px+s*.15,py+s*.45,s*.26,2);ctx.fillRect(px+s*.28,py+s*.48,2,s*.18);}
    ctx.strokeStyle='rgba(0,0,0,.5)';ctx.strokeRect(px+.5,py+.5,s-1,s-1);
  }
  function drawRoomLabels(camX,camY,s){
    const labels=[['MAIN OFFICE',5.5,2.55],['DISPATCH',16,2.55],['RECORDS & ARCHIVES',27,2.55],['HOLDING CELLS',5.5,14.55],['EVIDENCE / SERVICE',16,14.55],['INTERROGATION',27,14.55],['STORAGE',5.5,22.55],['GENERATOR ROOM',16,22.55],['LOADING BAY',27,22.55]];
    ctx.save();ctx.font='700 8px Arial';ctx.textAlign='center';ctx.fillStyle='rgba(202,194,174,.22)';for(const [t,x,y] of labels){const sx=x*TILE-camX,sy=y*TILE-camY;if(sx>-50&&sx<viewW+50&&sy>-20&&sy<viewH+20){ctx.fillText(t,sx,sy);}}ctx.restore();
  }
  const BLOOD_MARKS=[
    {x:4.75,y:17.55,rx:.78,ry:.43,rot:.25,kind:'pool'}, {x:8.9,y:10.35,rx:.55,ry:.18,rot:-.8,kind:'drag'},
    {x:13.6,y:11.0,rx:.42,ry:.25,rot:.5,kind:'smear'}, {x:23.3,y:10.65,rx:.72,ry:.19,rot:-.14,kind:'drag'},
    {x:27.5,y:16.9,rx:.58,ry:.34,rot:.9,kind:'pool'}, {x:29.4,y:18.75,rx:.32,ry:.25,rot:.4,kind:'smear'},
    {x:16.6,y:19.1,rx:.53,ry:.22,rot:-.4,kind:'drag'}, {x:4.9,y:24.9,rx:.54,ry:.23,rot:.2,kind:'pool'},
    {x:11.7,y:21.3,rx:.62,ry:.15,rot:-.1,kind:'drag'}, {x:20.9,y:13.0,rx:.44,ry:.27,rot:1.2,kind:'hand'},
    {x:26.6,y:4.7,rx:.34,ry:.22,rot:-.7,kind:'smear'}, {x:5.2,y:7.8,rx:.29,ry:.16,rot:.5,kind:'smear'},
    {x:18.6,y:6.8,rx:.38,ry:.19,rot:-.4,kind:'pool'}, {x:29.3,y:23.0,rx:.52,ry:.16,rot:.1,kind:'drag'},
    {x:15.8,y:10.6,rx:.22,ry:.13,rot:1.2,kind:'smear'}
  ];
  function drawBloodMark(b,camX,camY){
    const x=b.x*TILE-camX,y=b.y*TILE-camY,rx=b.rx*TILE,ry=b.ry*TILE;if(x+rx<-40||x-rx>viewW+40||y+ry<-40||y-ry>viewH+40)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(b.rot||0);
    const g=ctx.createRadialGradient(-rx*.12,-ry*.12,1,0,0,Math.max(rx,ry)*1.25);g.addColorStop(0,'rgba(91,13,17,.82)');g.addColorStop(.48,'rgba(66,10,14,.78)');g.addColorStop(.83,'rgba(42,8,11,.48)');g.addColorStop(1,'rgba(24,7,9,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(114,20,23,.34)';ctx.beginPath();ctx.ellipse(-rx*.18,-ry*.08,rx*.47,ry*.24,-.25,0,Math.PI*2);ctx.fill();
    if(b.kind==='drag'){
      ctx.strokeStyle='rgba(90,13,17,.62)';ctx.lineWidth=Math.max(2,ry*.22);ctx.lineCap='round';
      for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(-rx*.75,-ry*.5+i*ry*.42);ctx.bezierCurveTo(-rx*.2,-ry*.7+i*ry*.42,rx*.25,ry*.55+i*ry*.18,rx*.88,ry*.08+i*ry*.28);ctx.stroke();}
    }else if(b.kind==='hand'){
      ctx.fillStyle='rgba(73,10,14,.6)';ctx.beginPath();ctx.ellipse(0,ry*.16,rx*.26,ry*.3,.1,0,Math.PI*2);ctx.fill();
      for(let i=0;i<5;i++){const fx=(-.42+i*.21)*rx,top=-ry*(.92+(i===2?.18:0));ctx.strokeStyle='rgba(80,10,13,.64)';ctx.lineWidth=Math.max(2,rx*.11);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(fx,ry*.02);ctx.lineTo(fx*1.03,top);ctx.stroke();}
    }
    // Irregular droplets around the central stain; seeded from world coordinates so they do not flicker.
    const seed=(Math.floor(b.x*97+b.y*173)*1103515245)>>>0;
    for(let i=0;i<9;i++){const a=((seed+i*37)%360)*Math.PI/180,r=.65+((seed+i*19)%80)/100,dx=Math.cos(a)*rx*r,dy=Math.sin(a)*ry*r;ctx.fillStyle=i%3===0?'rgba(112,19,23,.68)':'rgba(59,10,14,.62)';ctx.beginPath();ctx.ellipse(dx,dy,1.2+(i%3)*.65,.9+(i%2)*.7,a,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }
  function drawFloorDetails(camX,camY){
    // Old fluorescent fixtures cast isolated, uneven pools of sickly light.
    const lights=[[5,5],[16,5],[27,5],[5,17],[16,17],[27,17],[5,24],[16,24],[28,24]];
    ctx.save();for(let i=0;i<lights.length;i++){const [x,y]=lights[i],sx=(x+.5)*TILE-camX,sy=(y+.5)*TILE-camY;let flicker=.86+Math.sin(elapsed*(i%3+1)*1.35+i)*.08;if(i===5||i===7)flicker*=.5+Math.max(0,Math.sin(elapsed*3+i))*.42;const r=ctx.createRadialGradient(sx,sy,2,sx,sy,TILE*2.7);r.addColorStop(0,`rgba(177,160,119,${.11*flicker})`);r.addColorStop(1,'rgba(177,160,119,0)');ctx.fillStyle=r;ctx.fillRect(sx-TILE*3,sy-TILE*3,TILE*6,TILE*6);
      ctx.fillStyle=`rgba(187,179,151,${.12*flicker})`;ctx.fillRect(sx-13,sy-19,26,4);ctx.fillStyle=`rgba(210,191,145,${.15*flicker})`;ctx.fillRect(sx-10,sy-18,20,1);}
    // Blood stains, dragged smears, a handprint and scattered paper/grit.
    for(const mark of BLOOD_MARKS)drawBloodMark(mark,camX,camY);
    for(let i=0;i<38;i++){const x=((i*13)%MAP_W+.2)*TILE-camX,y=((i*17+4)%MAP_H+.4)*TILE-camY;if(x>-20&&x<viewW+20&&y>-20&&y<viewH+20){ctx.fillStyle=i%4===0?'rgba(92,23,22,.34)':'rgba(190,185,164,.08)';ctx.save();ctx.translate(x,y);ctx.rotate(i*.73);ctx.fillRect(-3,-1,7,2);ctx.restore();}}
    ctx.restore();
  }
  function drawFurniture(f,camX,camY){const s=TILE,x=f.x*TILE-camX,y=f.y*TILE-camY,w=f.w*s,h=f.h*s;ctx.save();
    const shadow=()=>{ctx.fillStyle='rgba(0,0,0,.42)';ctx.fillRect(x+4,y+6,w,h);};
    if(f.type==='desk'||f.type==='console'||f.type==='table'){
      shadow();ctx.fillStyle=f.type==='console'?'#33362e':'#3e3329';ctx.fillRect(x,y,w,h);ctx.fillStyle='#685846';ctx.fillRect(x+2,y+2,w-4,h-4);ctx.fillStyle='rgba(212,188,144,.18)';ctx.fillRect(x+3,y+3,w-6,2);
      ctx.fillStyle='#272b27';ctx.fillRect(x+w*.16,y+h*.17,w*.24,h*.28);ctx.fillStyle='#768078';ctx.fillRect(x+w*.18,y+h*.19,w*.2,h*.2);ctx.fillStyle='#a38c64';ctx.fillRect(x+w*.63,y+h*.2,Math.max(3,w*.14),h*.12);
      ctx.fillStyle='#262521';ctx.fillRect(x+w*.08,y+h*.72,w*.18,h*.12);ctx.fillRect(x+w*.74,y+h*.72,w*.16,h*.12);
      if(f.type==='console'){ctx.fillStyle='#78918a';for(let i=0;i<4;i++){ctx.fillRect(x+w*.12+i*w*.18,y+h*.62,4,3);}}
    }else if(f.type==='shelf'||f.type==='cabinet'){
      shadow();ctx.fillStyle='#292d29';ctx.fillRect(x,y,w,h);ctx.fillStyle='#4b4d43';ctx.fillRect(x+2,y+2,w-4,h-4);ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=2;ctx.strokeRect(x+3,y+3,w-6,h-6);
      const count=Math.max(2,Math.floor(w/11));for(let i=0;i<count;i++){ctx.fillStyle=['#645746','#454c46','#6a4038','#68614f'][i%4];const bx=x+5+i*(w-10)/count;ctx.fillRect(bx,y+5,Math.max(3,(w-12)/count-2),Math.max(4,h-10));}
      ctx.fillStyle='rgba(220,210,183,.12)';ctx.fillRect(x+2,y+2,w-4,2);
    }else if(f.type==='chair'||f.type==='bench'){
      shadow();ctx.fillStyle='#282a26';ctx.fillRect(x+2,y+2,w-4,h-4);ctx.fillStyle='#585344';ctx.fillRect(x+4,y+4,w-8,h-8);ctx.strokeStyle='#171a18';ctx.strokeRect(x+4,y+4,w-8,h-8);
    }else if(f.type==='cell'){
      shadow();ctx.fillStyle='#242927';ctx.fillRect(x,y,w,h);ctx.fillStyle='#454a43';ctx.fillRect(x+3,y+3,w-6,h-6);ctx.fillStyle='#716c5c';ctx.fillRect(x+5,y+h*.66,w-10,h*.19);
      ctx.strokeStyle='#9b9b8a';ctx.lineWidth=2;for(let i=0;i<6;i++){const bx=x+5+i*(w-10)/5;ctx.beginPath();ctx.moveTo(bx,y+2);ctx.lineTo(bx,y+h-2);ctx.stroke();}ctx.strokeStyle='#222825';ctx.lineWidth=3;ctx.strokeRect(x+2,y+2,w-4,h-4);
    }else if(f.type==='crate'){
      shadow();ctx.fillStyle='#3d3b31';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#82765b';ctx.lineWidth=2;ctx.strokeRect(x+2,y+2,w-4,h-4);ctx.beginPath();ctx.moveTo(x+3,y+3);ctx.lineTo(x+w-3,y+h-3);ctx.moveTo(x+w-3,y+3);ctx.lineTo(x+3,y+h-3);ctx.stroke();
    }else if(f.type==='pipe'){
      ctx.fillStyle='#484a43';ctx.fillRect(x,y+h*.35,w,h*.3);ctx.fillStyle='#868474';ctx.fillRect(x,y+h*.35,w,3);ctx.fillStyle='#202521';ctx.fillRect(x+w*.2,y+h*.25,4,h*.5);ctx.fillRect(x+w*.75,y+h*.25,4,h*.5);
    }else if(f.type==='generator'){
      shadow();ctx.fillStyle='#262d29';ctx.fillRect(x,y,w,h);ctx.fillStyle='#48524a';ctx.fillRect(x+4,y+4,w-8,h-8);ctx.fillStyle='#1b211e';ctx.fillRect(x+10,y+10,w-20,h-20);ctx.strokeStyle='#9a8b61';ctx.strokeRect(x+5,y+5,w-10,h-10);ctx.fillStyle='#b44b39';ctx.fillRect(x+w*.74,y+h*.2,5,5);ctx.fillStyle='#b9ad87';ctx.fillRect(x+w*.18,y+h*.2,w*.36,3);
    }else if(f.type==='van'){
      shadow();ctx.fillStyle='#252a28';ctx.fillRect(x,y,w,h);ctx.fillStyle='#60635c';ctx.fillRect(x+4,y+4,w-8,h-8);ctx.fillStyle='#1a2629';ctx.fillRect(x+w*.15,y+6,w*.34,h*.25);ctx.fillRect(x+w*.55,y+6,w*.29,h*.25);ctx.fillStyle='#282d2a';ctx.fillRect(x+6,y+h*.62,w-12,h*.2);ctx.fillStyle='#8c8a77';ctx.fillRect(x+w*.48,y+4,2,h-8);
    }
    // Moulded studs and bevels unify the station props into a physical brick-built set.
    if(!['pipe'].includes(f.type)){
      ctx.fillStyle='rgba(230,220,190,.12)';ctx.fillRect(x+2,y+2,Math.max(0,w-4),1.5);
      if(w>18&&h>17)drawStudGrid(x+4,y+4,w-8,h-8,17,f.type==='cell'?'#777b70':'#62685c');
    }
    ctx.restore();
  }
  function drawObject(o,camX,camY){if(o.collected)return;const x=o.x*TILE-camX,y=o.y*TILE-camY,s=TILE;ctx.save();
    if(o.type==='fuse'){ctx.translate(x,y);ctx.rotate(Math.sin(elapsed*2+o.x)*.07);ctx.fillStyle='rgba(185,154,91,.18)';ctx.beginPath();ctx.arc(0,0,17+Math.sin(elapsed*3)*2,0,Math.PI*2);ctx.fill();ctx.fillStyle='#c1b58d';ctx.fillRect(-8,-5,16,10);ctx.fillStyle='#454e48';ctx.fillRect(-5,-3,10,6);ctx.fillStyle='#d2c28f';ctx.fillRect(-2,-2,4,4);ctx.fillStyle='#81724d';ctx.fillRect(-10,-2,3,4);ctx.fillRect(7,-2,3,4);}
    else if(o.type==='battery'){ctx.fillStyle='rgba(146,182,154,.16)';ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.fill();ctx.fillStyle='#7d9b7c';ctx.fillRect(x-7,y-10,14,20);ctx.fillStyle='#c0d0a6';ctx.fillRect(x-3,y-5,6,10);ctx.fillStyle='#bbc9a4';ctx.fillRect(x-2,y-13,4,3);}
    else if(o.type==='bottle'){ctx.save();ctx.translate(x,y);ctx.rotate(.55);ctx.fillStyle='#101b1a';ctx.fillRect(-6,-12,12,24);ctx.fillStyle='#547a69';ctx.fillRect(-5,-10,10,20);ctx.fillStyle='#a8b99c';ctx.fillRect(-2,-16,4,5);drawStud(0,-3,2.2,'#9bb2a0');ctx.restore();}
    else if(o.type==='brick'){ctx.fillStyle='#141714';ctx.fillRect(x-10,y-5,20,12);ctx.fillStyle='#8c493c';ctx.fillRect(x-9,y-7,18,10);drawStud(x-4,y-2,2.5,'#bc7660');drawStud(x+4,y-2,2.5,'#bc7660');}
    else if(o.type==='barrel'){ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(x+2,y+5,13,16,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#41443b';ctx.beginPath();ctx.ellipse(x,y,12,16,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#686353';ctx.beginPath();ctx.ellipse(x,y-2,9,12,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#282c28';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y-7,10,3,0,0,Math.PI*2);ctx.ellipse(x,y+7,10,3,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#191d1b';ctx.beginPath();ctx.ellipse(x,y-2,5,7,0,0,Math.PI*2);ctx.fill();}
    else if(o.type==='locker'){ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(x-12,y-17,26,36);ctx.fillStyle='#3d4540';ctx.fillRect(x-13,y-19,25,34);ctx.fillStyle='#5e655a';ctx.fillRect(x-11,y-17,21,30);ctx.fillStyle='#222a25';ctx.fillRect(x-5,y-14,2,23);ctx.fillStyle='#c09a5e';ctx.fillRect(x+6,y-2,2,3);ctx.fillStyle='rgba(220,213,190,.18)';ctx.fillRect(x-9,y-14,16,1);}
    else if(o.type==='generator'){ctx.fillStyle='rgba(190,158,92,.14)';ctx.beginPath();ctx.arc(x,y,21,0,Math.PI*2);ctx.fill();ctx.fillStyle=player.generatorOn?'#9cae79':'#9b4d3e';ctx.fillRect(x-5,y-5,10,10);}
    else if(o.type==='exit'){ctx.fillStyle=player.generatorOn?'rgba(145,180,119,.18)':'rgba(155,57,47,.15)';ctx.beginPath();ctx.arc(x,y,19,0,Math.PI*2);ctx.fill();ctx.strokeStyle=player.generatorOn?'#99b279':'#9a4a40';ctx.lineWidth=3;ctx.strokeRect(x-10,y-14,20,28);}
    else if(o.type==='glass'){ctx.globalAlpha=.7;ctx.strokeStyle='#b7c4c0';ctx.lineWidth=1.5;for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(x-12+i*5,y+rand(-4,4));ctx.lineTo(x-6+i*5,y-8+rand(-3,3));ctx.stroke();}}
    else if(o.type==='wire'){ctx.strokeStyle='#8a8b7b';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-17,y-5);ctx.lineTo(x+17,y+5);ctx.stroke();ctx.fillStyle='#aa4b3b';ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();}
    ctx.restore();}

  function drawPerson(x,y,dir,kind,camX,camY,anim=0,motion=0,sprinting=false){
    const sx=x*TILE-camX,sy=y*TILE-camY,enemy=kind==='enemy';
    ctx.save();ctx.translate(sx,sy);ctx.rotate(dir);
    const gait=motion>0?Math.sin(anim):0;
    const stride=gait*(sprinting?8.8:5.4)*motion;
    const bob=motion>0?Math.abs(Math.sin(anim*2))*(sprinting?3.0:1.65):Math.sin(anim*1.4)*.45;
    const bodySway=motion>0?Math.sin(anim)*(sprinting?.075:.045):0;
    const skin=enemy?'#d0a437':'#e0b945';
    const torso=enemy?'#252d2a':(player?.skin==='female'?'#9c4938':'#315f70');
    const limb=enemy?'#222b28':(player?.skin==='female'?'#a6513d':'#31515b');
    const dark='#101613';
    // Soft contact shadow and a subtle toy-plastic rim light.
    ctx.fillStyle='rgba(0,0,0,.62)';ctx.beginPath();ctx.ellipse(-1,11,enemy?22:19,enemy?14:12,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(214,190,126,.13)';ctx.beginPath();ctx.ellipse(-1,7,enemy?17:15,9,0,0,Math.PI*2);ctx.fill();
    // Two separately articulated minifigure legs. Opposite swing creates a readable run cycle.
    const drawLeg=(yOff,phase)=>{
      ctx.save();ctx.translate(-9,yOff);ctx.rotate(phase);
      ctx.fillStyle='#080c0b';ctx.beginPath();ctx.roundRect(-12,-4.8,20,10.5,3.8);ctx.fill();
      const g=ctx.createLinearGradient(-10,-5,7,5);g.addColorStop(0,enemy?'#50554b':(player?.skin==='female'?'#53616a':'#536b70'));g.addColorStop(.38,enemy?'#202824':'#293b43');g.addColorStop(1,dark);
      ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(-11,-4.4,18,8.8,3);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.2)';ctx.fillRect(-8,-3.3,9,1.1);
      ctx.fillStyle='#090d0b';ctx.fillRect(3,-3.8,4,7.6);
      drawStud(-5,0,1.7,enemy?'#737b69':'#83938b');
      ctx.restore();
    };
    drawLeg(-7, stride*.052);drawLeg(7,-stride*.052);
    // Upper body counter-swings against the legs, giving the minifigure a fuller toy-game run cycle.
    ctx.translate(0,bob*.22);ctx.rotate(bodySway);
    // Back pack and waist block add a recognisable studded toy silhouette.
    if(enemy){
      const pack=ctx.createLinearGradient(-23,-8,-10,8);pack.addColorStop(0,'#596052');pack.addColorStop(.5,'#303a32');pack.addColorStop(1,'#151c18');
      ctx.fillStyle='#070b09';ctx.beginPath();ctx.roundRect(-23,-8+bob,12,17,3);ctx.fill();ctx.fillStyle=pack;ctx.beginPath();ctx.roundRect(-22,-7+bob,10,15,2.5);ctx.fill();
      ctx.fillStyle='#a18e5d';ctx.fillRect(-20,-3+bob,6,2);drawStud(-17,3+bob,2.1,'#9b8b61');
    }else{
      ctx.fillStyle='#0a100f';ctx.beginPath();ctx.roundRect(-22,-6+bob,8,13,2.8);ctx.fill();ctx.fillStyle='#3d514e';ctx.fillRect(-21,-5+bob,6,11);drawStud(-18,-1+bob,2,'#9aa991');
    }
    // Minifigure torso: bevelled moulding, printed uniform and a glossy shoulder line.
    const bodyGrad=ctx.createLinearGradient(-10,-12,10,13);bodyGrad.addColorStop(0,enemy?'#647066':(player?.skin==='female'?'#d1785e':'#6793a0'));bodyGrad.addColorStop(.24,torso);bodyGrad.addColorStop(.72,enemy?'#202824':(player?.skin==='female'?'#78362f':'#244754'));bodyGrad.addColorStop(1,'#111a17');
    ctx.fillStyle='#070b09';ctx.beginPath();ctx.roundRect(-10,-12+bob,21,24,5.2);ctx.fill();
    ctx.fillStyle=bodyGrad;ctx.beginPath();ctx.roundRect(-10.5,-13+bob,20,23,4.7);ctx.fill();
    ctx.strokeStyle='rgba(239,231,201,.24)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-6,-10+bob);ctx.lineTo(5,-10+bob);ctx.stroke();
    // Printed chest plate, seams, buttons and pocket studs.
    if(enemy){
      ctx.fillStyle='#b9a16c';ctx.fillRect(-3,-8+bob,5,7);ctx.fillStyle='#252b25';ctx.fillRect(-2,-7+bob,3,5);ctx.fillStyle='#bba36e';ctx.fillRect(4,-8+bob,3,5);ctx.fillRect(4,3+bob,3,5);
      ctx.fillStyle='#0c1311';ctx.fillRect(-5,-2+bob,8,7);ctx.fillStyle='#d2b579';ctx.fillRect(-4,-1+bob,6,1.5);ctx.fillRect(-4,2+bob,4,1.2);
    }else{
      ctx.fillStyle=player?.skin==='female'?'#e7c89a':'#b8c5b5';ctx.fillRect(-3,-8+bob,6,10);ctx.fillStyle='#26312e';ctx.fillRect(-2,-6+bob,4,7);
      ctx.fillStyle='#d4bd7d';ctx.fillRect(4,-8+bob,3,4);ctx.fillRect(4,3+bob,3,4);ctx.fillStyle='rgba(255,255,255,.16)';ctx.fillRect(-7,-10+bob,2,17);
    }
    drawStud(0,-10+bob,2.7,enemy?'#6c796d':(player?.skin==='female'?'#df987d':'#8ab5b4'));
    // Hinged arms swing opposite to the legs; round C-hands have a moulded toy-plastic finish.
    const armColor=enemy?'#303a33':(player?.skin==='female'?'#ba6b52':'#3e7180');
    const handColor=enemy?'#cba23a':'#e3b844';
    const drawArm=(side,angle)=>{
      ctx.save();ctx.translate(-1,side*8+bob);ctx.rotate(angle*side);
      ctx.fillStyle='#080c0b';ctx.beginPath();ctx.roundRect(-5,side*0,11,14,4.5);ctx.fill();
      const ag=ctx.createLinearGradient(-5,0,6,13);ag.addColorStop(0,'rgba(255,255,255,.22)');ag.addColorStop(.22,armColor);ag.addColorStop(1,'#111815');
      ctx.fillStyle=ag;ctx.beginPath();ctx.roundRect(-4.5,side*1,10,12,4);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(-2,side>0?2:-2,5,1.2);
      ctx.fillStyle=handColor;ctx.beginPath();ctx.arc(0,side*13,4.2,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='rgba(114,77,28,.8)';ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(1,side*13,2.1,-.8,2.4);ctx.stroke();
      ctx.restore();
    };
    const armSwing=stride*.06;drawArm(-1,armSwing);drawArm(1,-armSwing);
    // Classic cylindrical minifigure head with printed face and glossy mould seams.
    ctx.fillStyle='#080c0b';ctx.beginPath();ctx.arc(13,-1+bob,10.3,0,Math.PI*2);ctx.fill();
    const headGrad=ctx.createRadialGradient(10,-6+bob,1,14,0,12);headGrad.addColorStop(0,'#ffe07a');headGrad.addColorStop(.34,skin);headGrad.addColorStop(.78,enemy?'#a47725':'#ad7f2c');headGrad.addColorStop(1,'#4e3818');
    ctx.fillStyle=headGrad;ctx.beginPath();ctx.arc(13,-1+bob,9.1,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='rgba(255,239,157,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(13,-1+bob,8.5,-1.7,1.4);ctx.stroke();
    // Face print faces forward (+x) and stays readable at the chosen direction.
    ctx.fillStyle='#211c17';ctx.beginPath();ctx.arc(17,-4+bob,1.1,0,Math.PI*2);ctx.arc(17,2+bob,1.1,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#5b3820';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(18,-1+bob);ctx.quadraticCurveTo(20,1+bob,18,3+bob);ctx.stroke();
    if(enemy){
      // Police cap, visor, aviator lenses and the brick-built shock baton.
      ctx.fillStyle='#080d0c';ctx.beginPath();ctx.ellipse(11,-5+bob,10.5,7.8,0,0,Math.PI*2);ctx.fill();
      const cap=ctx.createLinearGradient(4,-12,19,-1);cap.addColorStop(0,'#687064');cap.addColorStop(.35,'#303a32');cap.addColorStop(1,'#101715');ctx.fillStyle=cap;ctx.beginPath();ctx.ellipse(11,-7+bob,8.5,5.8,0,Math.PI,Math.PI*2);ctx.fill();
      ctx.fillStyle='#c2a15c';ctx.beginPath();ctx.arc(12,-11+bob,2.3,0,Math.PI*2);ctx.fill();drawStud(12,-11+bob,1.2,'#e1c47b');
      ctx.fillStyle='#101919';ctx.beginPath();ctx.roundRect(15,-4+bob,7.8,4.2,1.4);ctx.fill();
      ctx.fillStyle='#7db0ad';ctx.fillRect(16,-3.1+bob,2.4,1.4);ctx.fillRect(19.2,-3.1+bob,2.4,1.4);
      ctx.fillStyle='#191f1b';ctx.beginPath();ctx.roundRect(4,-4+bob,3.6,4.4,1);ctx.fill();
      // Weathered face print: scar, rough moustache and a hard, fixed expression.
      ctx.strokeStyle='rgba(82,40,31,.95)';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(15,1+bob);ctx.lineTo(19,5+bob);ctx.lineTo(17,7+bob);ctx.stroke();
      ctx.fillStyle='#28231d';ctx.beginPath();ctx.ellipse(18,5+bob,3.1,1.8,.12,0,Math.PI*2);ctx.fill();
      // Cable run from the oversized battery pack over the shoulder.
      ctx.strokeStyle='#bd9a42';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-19,-3+bob);ctx.bezierCurveTo(-12,-13+bob,-5,-14+bob,1,-9+bob);ctx.stroke();
      ctx.strokeStyle='#3d7c83';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-18,3+bob);ctx.bezierCurveTo(-10,12+bob,-3,9+bob,2,4+bob);ctx.stroke();
      // Police badge and belt hardware on the front of his uniform.
      ctx.fillStyle='#d5b66e';ctx.beginPath();ctx.arc(4,-6+bob,2.4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#413722';ctx.beginPath();ctx.arc(4,-6+bob,1.15,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#a18b5c';ctx.fillRect(-7,8+bob,14,2);ctx.fillStyle='#222820';ctx.fillRect(-1,7.5+bob,4,3);
      ctx.strokeStyle='#111815';ctx.lineWidth=5.5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(2,12+bob);ctx.lineTo(21,22+bob);ctx.stroke();
      ctx.strokeStyle='#a7b0a1';ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(7,15+bob);ctx.lineTo(21,22+bob);ctx.stroke();
      ctx.fillStyle='#69d1c6';ctx.beginPath();ctx.arc(22,22+bob,3.5,0,Math.PI*2);ctx.fill();drawStud(22,22+bob,1.8,'#d7fff2');
      if(coyle.state==='chase'||coyle.stun>0){ctx.strokeStyle='rgba(122,225,211,.95)';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(22,19+bob);ctx.lineTo(27,14+bob);ctx.lineTo(28,21+bob);ctx.lineTo(32,16+bob);ctx.stroke();}
    }else if(player?.skin==='female'){
      // Long, straight honey-blonde moulded hair, with two animated shoulder-length panels.
      const hairSway=Math.sin(anim*.55)*(motion>0?(sprinting?2.8:1.4):.25);
      const hair=ctx.createLinearGradient(-9,-16,13,12);hair.addColorStop(0,'#fff0a0');hair.addColorStop(.22,'#d9b45a');hair.addColorStop(.56,'#b98232');hair.addColorStop(.82,'#76501f');hair.addColorStop(1,'#3e2b18');
      ctx.fillStyle=hair;ctx.beginPath();ctx.moveTo(10,-10+bob);ctx.bezierCurveTo(5,-16+bob,-5,-15+bob,-8,-7+bob+hairSway);ctx.lineTo(-8,9+bob+hairSway);ctx.quadraticCurveTo(-3,13+bob+hairSway,2,8+bob);ctx.lineTo(7,3+bob);ctx.quadraticCurveTo(3,-2+bob,10,-10+bob);ctx.fill();
      ctx.fillStyle='rgba(255,235,154,.55)';ctx.lineWidth=1.6;ctx.strokeStyle='rgba(255,235,154,.58)';ctx.beginPath();ctx.moveTo(6,-12+bob);ctx.quadraticCurveTo(-1,-9+bob,-5,-2+bob+hairSway);ctx.lineTo(-5,7+bob+hairSway);ctx.stroke();
      ctx.fillStyle='#f6d77d';ctx.beginPath();ctx.arc(10,-8+bob,6.6,Math.PI,Math.PI*2);ctx.quadraticCurveTo(16,-8+bob,18,-3+bob);ctx.quadraticCurveTo(12,-5+bob,10,-8+bob);ctx.fill();
      ctx.fillStyle='#6b4a21';ctx.fillRect(1,-5+bob,1.3,11);ctx.fillRect(-4,-2+bob+hairSway,1.1,9);
    }else{
      // Male Reagent: short, swept dark-brown hair with a lifted front quiff.
      const hair=ctx.createLinearGradient(5,-16,19,-1);hair.addColorStop(0,'#a17a4c');hair.addColorStop(.3,'#65432d');hair.addColorStop(.72,'#30231d');hair.addColorStop(1,'#171613');ctx.fillStyle=hair;
      ctx.beginPath();ctx.moveTo(5,-7+bob);ctx.quadraticCurveTo(5,-17+bob,13,-15+bob);ctx.quadraticCurveTo(20,-14+bob,19,-5+bob);ctx.lineTo(16,-3+bob);ctx.quadraticCurveTo(12,-9+bob,8,-5+bob);ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(224,190,126,.38)';ctx.beginPath();ctx.moveTo(9,-13+bob);ctx.quadraticCurveTo(13,-17+bob,17,-12+bob);ctx.strokeStyle='rgba(224,190,126,.42)';ctx.lineWidth=1.2;ctx.stroke();
      ctx.fillStyle='rgba(39,29,23,.72)';ctx.fillRect(15,-1+bob,2,4);
    }
    // Upper plastic highlights and subtle joint rings make the figure read as a physical minifigure.
    ctx.strokeStyle='rgba(255,242,193,.2)';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(-1,-10+bob,4.5,3.4,5.7);ctx.stroke();
    ctx.restore();
  }
  function drawProjectiles(camX,camY){for(const p of projectiles){const x=p.x*TILE-camX,y=p.y*TILE-camY;ctx.save();ctx.translate(x,y);ctx.rotate(elapsed*9);ctx.fillStyle=p.type==='bottle'?'#7b9b87':'#9a765c';ctx.fillRect(-4,-6,8,12);ctx.restore();}}
  function drawParticles(camX,camY){for(const p of particles){const x=p.x*TILE-camX,y=p.y*TILE-camY,a=p.t/p.max;ctx.save();ctx.globalAlpha=a;if(p.type==='glass'){ctx.strokeStyle='#b9d1c9';for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand(-14,14),y+rand(-10,10));ctx.stroke();}}else{ctx.fillStyle='#bba574';ctx.beginPath();ctx.arc(x,y,(1-a)*12+2,0,Math.PI*2);ctx.fill();}ctx.restore();}}

  function drawLighting(camX,camY){
    const px=player.x*TILE-camX,py=player.y*TILE-camY;
    ctx.save();
    // The precinct is deliberately underlit. A soft ambient pool follows the subject.
    const darkness=ctx.createRadialGradient(px,py,TILE*.65,px,py,TILE*(player.hidden?2.1:player.crouched?5.0:6.5));
    darkness.addColorStop(0,'rgba(0,0,0,.03)');
    darkness.addColorStop(.38,'rgba(0,0,0,.23)');
    darkness.addColorStop(1,'rgba(0,0,0,.66)');
    ctx.fillStyle=darkness;ctx.fillRect(0,0,viewW,viewH);
    if(player.flashlight&&player.battery>0&&!player.hidden){
      const len=TILE*7.7,spread=.55;
      ctx.beginPath();ctx.moveTo(px,py);ctx.arc(px,py,len,player.dir-spread,player.dir+spread);ctx.closePath();
      const cone=ctx.createRadialGradient(px,py,8,px+Math.cos(player.dir)*len*.72,py+Math.sin(player.dir)*len*.72,len);
      cone.addColorStop(0,'rgba(206,196,157,.19)');cone.addColorStop(.62,'rgba(190,181,146,.10)');cone.addColorStop(1,'rgba(190,181,146,0)');
      ctx.fillStyle=cone;ctx.fill();
    }
    // Ceiling fixtures add small muted pools of institutional light.
    for(const [x,y] of [[5,5],[16,5],[27,5],[5,17],[16,17],[27,17],[16,24]]){
      const sx=(x+.5)*TILE-camX,sy=(y+.5)*TILE-camY;
      const g=ctx.createRadialGradient(sx,sy,3,sx,sy,TILE*2.1);g.addColorStop(0,'rgba(183,167,128,.08)');g.addColorStop(1,'rgba(183,167,128,0)');
      ctx.fillStyle=g;ctx.fillRect(sx-TILE*2.3,sy-TILE*2.3,TILE*4.6,TILE*4.6);
    }
    const vignette=ctx.createRadialGradient(viewW/2,viewH/2,Math.min(viewW,viewH)*.18,viewW/2,viewH/2,Math.max(viewW,viewH)*.74);
    vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,0,.36)');ctx.fillStyle=vignette;ctx.fillRect(0,0,viewW,viewH);
    ctx.restore();
  }
  function drawNoise(){for(const n of noisePulse){const x=n.x*TILE-camera.x,y=n.y*TILE-camera.y;ctx.save();ctx.globalAlpha=Math.max(0,1-n.t/.7)*.4;ctx.strokeStyle=n.kind==='wire'?'#bd5949':'#c3b28a';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(x,y,n.r*TILE,0,Math.PI*2);ctx.stroke();ctx.restore();}}
  let camera={x:0,y:0};
  function render(){if(!world||!player)return;const targetX=player.x*TILE-viewW/2,targetY=player.y*TILE-viewH/2;camera.x=lerp(camera.x,targetX,.12);camera.y=lerp(camera.y,targetY,.12);
    // Prevent showing outside the floor plan; retain a little dark margin around the precinct.
    camera.x=clamp(camera.x,-TILE*1.5,MAP_W*TILE-viewW+TILE*1.5);camera.y=clamp(camera.y,-TILE*1.5,MAP_H*TILE-viewH+TILE*1.5);
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#050706';ctx.fillRect(0,0,viewW,viewH);
    const minX=Math.max(0,Math.floor(camera.x/TILE)-1),maxX=Math.min(MAP_W-1,Math.ceil((camera.x+viewW)/TILE)+1);
    const minY=Math.max(0,Math.floor(camera.y/TILE)-1),maxY=Math.min(MAP_H-1,Math.ceil((camera.y+viewH)/TILE)+1);
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const px=x*TILE-camera.x,py=y*TILE-camera.y;if(world.map[y][x]==='.')drawFloorTile(x,y,px,py,TILE);else drawWall(x,y,px,py,TILE);}
    drawFloorDetails(camera.x,camera.y);drawRoomLabels(camera.x,camera.y,TILE);
    for(const f of world.furniture){if(f.x*TILE-camera.x>-100&&f.x*TILE-camera.x<viewW+100&&f.y*TILE-camera.y>-100&&f.y*TILE-camera.y<viewH+100)drawFurniture(f,camera.x,camera.y);}
    for(const o of world.objects)drawObject(o,camera.x,camera.y);
    // Threats and loose items sit under the low-light layer; the subject remains readable above it.
    if(coyle){const ex=coyle.x*TILE-camera.x,ey=coyle.y*TILE-camera.y;ctx.fillStyle=coyle.state==='chase'?'rgba(153,45,36,.20)':'rgba(0,0,0,0)';ctx.beginPath();ctx.arc(ex,ey,30,0,Math.PI*2);ctx.fill();drawPerson(coyle.x,coyle.y,coyle.dir,'enemy',camera.x,camera.y,coyle.anim,coyle.moving?(coyle.state==='chase'?1:.58):0,coyle.state==='chase');}
    drawProjectiles(camera.x,camera.y);drawParticles(camera.x,camera.y);drawLighting(camera.x,camera.y);
    drawPerson(player.x,player.y,player.dir,'player',camera.x,camera.y,player.animPhase,player.moveAmount,player.sprinting);drawNoise();
    // Objective direction marker when generator is powered.
    if(player.generatorOn){const ex=29.7*TILE-camera.x,ey=24*TILE-camera.y;if(ex>0&&ex<viewW&&ey>0&&ey<viewH){ctx.fillStyle='rgba(163,190,132,.8)';ctx.font='bold 10px Arial';ctx.textAlign='center';ctx.fillText('EXIT',ex,ey-27);}}
  }
  function loop(now){if(!running||paused)return;const portrait=window.innerHeight>=window.innerWidth;if(!portrait){lastTime=now;requestAnimationFrame(loop);return;}const dt=Math.min(.04,(now-lastTime)/1000||.016);lastTime=now;update(dt);render();if(running&&!paused)requestAnimationFrame(loop);}

  function bindControls(){
    ui.start.addEventListener('click',openCharacterSelect);ui.cont.addEventListener('click',continueGame);ui.beginSelected.addEventListener('click',openMissionBriefing);ui.missionContinue.addEventListener('click',continueFromBriefing);ui.backCharacter.addEventListener('click',returnToMenu);ui.characterCards.forEach(card=>card.addEventListener('click',()=>{selectedSkin=card.dataset.skin==='female'?'female':'male';updateCharacterCards();}));ui.resume.addEventListener('click',resumeGame);ui.restart.addEventListener('click',restartGame);ui.retry.addEventListener('click',startNew);ui.again.addEventListener('click',startNew);ui.pauseBtn.addEventListener('click',pauseGame);
    const setFieldTest = enabled => {
      if (!ui.fieldTestPopup || !ui.fieldTestToggle) return;
      ui.fieldTestPopup.classList.toggle('hidden', !enabled);
      ui.fieldTestToggle.classList.toggle('isOn', enabled);
      ui.fieldTestToggle.setAttribute('aria-expanded', String(enabled));
      ui.fieldTestToggle.innerHTML = enabled ? 'FIELD TEST <strong>ON</strong>' : 'FIELD TEST <strong>OFF</strong>';
    };
    ui.fieldTestToggle?.addEventListener('click', () => setFieldTest(ui.fieldTestPopup.classList.contains('hidden')));
    ui.fieldTestClose?.addEventListener('click', () => setFieldTest(false));
    ui.settingsBtn.addEventListener('click',openSettings);ui.faqBtn.addEventListener('click',openFaq);ui.backSettings.addEventListener('click',returnToMenu);ui.backFaq.addEventListener('click',returnToMenu);ui.soundToggle.addEventListener('click',()=>setSoundEnabled(!soundEnabled));ui.checkVersion.addEventListener('click',checkForUpdates);
    document.querySelectorAll('.action').forEach(btn=>{const a=btn.dataset.action;
      btn.addEventListener('click',()=>{if(!running||paused)return;initAudio();if(a==='lamp'){player.flashlight=!player.flashlight;if(player.flashlight&&player.battery<=0){player.battery=2;}showToast(player.flashlight?'FLASHLIGHT ON':'FLASHLIGHT OFF',700);updateHud();}
        else if(a==='throw')throwItem();else if(a==='interact'){if(player.hidden)hideAction();else interact();}});
    });
    ui.joystick.addEventListener('pointerdown',e=>{e.preventDefault();stickPointer=e.pointerId;ui.joystick.setPointerCapture?.(e.pointerId);updateStick(e);initAudio();});
    ui.joystick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer){e.preventDefault();updateStick(e);}});
    const release= e=>{if(e.pointerId===stickPointer){stickPointer=null;stickVector={x:0,y:0};ui.knob.style.transform='translate(-50%,-50%)';}};
    ui.joystick.addEventListener('pointerup',release);ui.joystick.addEventListener('pointercancel',release);ui.joystick.addEventListener('lostpointercapture',release);
    function updateStick(e){const r=ui.joystick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=r.width*.34,len=Math.hypot(dx,dy),k=len>max?max/len:1;stickVector={x:dx*k/max,y:dy*k/max};ui.knob.style.transform=`translate(calc(-50% + ${dx*k}px),calc(-50% + ${dy*k}px))`;}
    window.addEventListener('keydown',e=>{keys[e.key]=true;if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();if(e.key==='Escape'||e.key==='p')pauseGame();if(e.key==='e'||e.key==='Enter')interact();if(e.key===' ')throwItem();if(e.key==='Shift')runHeld=true;});
    window.addEventListener('keyup',e=>{keys[e.key]=false;if(e.key==='Shift')runHeld=false;});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)pauseGame();});
  }
  bindControls();
  ui.cont.classList.toggle('hidden',!hasSave());updateSoundButton();
})();
