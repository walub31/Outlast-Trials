(() => {
  'use strict';
  const VERSION = '0.1.1';
  const subjects = [
    {id:'coyle',name:'Leland Coyle',short:'COYLE',role:'THE POLICEMAN',initials:'LC',tone:'#d6c2a4',glow:'#633027',strength:66,skill:46},
    {id:'gooseberry',name:'Mother Gooseberry',short:'GOOSEBERRY',role:'THE DOCTOR',initials:'MG',tone:'#cda5a2',glow:'#60312e',strength:73,skill:58},
    {id:'franco',name:'Franco Barbi',short:'FRANCO',role:'IL BAMBINO',initials:'FB',tone:'#d1b78e',glow:'#62412b',strength:79,skill:68},
    {id:'kress',name:'Otto & Arora Kress',short:'KRESS TWINS',role:'THE TWINS',initials:'KK',tone:'#c1bba8',glow:'#4d4940',strength:82,skill:74},
    {id:'liliya',name:'Liliya Bogomolova',short:'LILIYA',role:'THE DOLL',initials:'LB',tone:'#d8c2bd',glow:'#593a43',strength:76,skill:70},
    {id:'whitehorn',name:'Prescott Whitehorn',short:'WHITEHORN',role:'THE GENERAL',initials:'PW',tone:'#d9c6a9',glow:'#6a4930',strength:88,skill:82}
  ];
  const $ = id => document.getElementById(id);
  const screens = ['homeScreen','matchScreen','resultScreen'];
  const state = {
    selected:'coyle', round:1, rounds:5, playerScore:0, enemyScore:0,
    playerWins:0, enemyWins:0, combo:0, angle:0, targetAngle:270,
    timer:null, raf:null, running:false, paused:false, resolved:false, wins:0, losses:0
  };
  try {
    const saved = JSON.parse(localStorage.getItem('murkoffArmWrestling') || '{}');
    state.wins = Number(saved.wins) || 0;
    state.losses = Number(saved.losses) || 0;
  } catch (_) {}

  const selectedSubject = () => subjects.find(s => s.id === state.selected) || subjects[0];
  const showScreen = id => screens.forEach(screen => $(screen).classList.toggle('hidden', screen !== id));
  const toast = message => {
    const el = $('toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2200);
  };
  const saveStats = () => {
    try { localStorage.setItem('murkoffArmWrestling', JSON.stringify({wins:state.wins,losses:state.losses})); } catch (_) {}
  };
  function renderRoster() {
    $('opponentGrid').innerHTML = subjects.map(s => `
      <button class="opponent-card ${state.selected === s.id ? 'selected' : ''}" data-subject="${s.id}" aria-pressed="${state.selected === s.id}">
        <div class="portrait" style="--glow:${s.glow};--tone:${s.tone}"><span class="portrait-mark"></span><span class="portrait-symbol">${s.initials}</span></div>
        <span class="card-info"><strong class="card-name">${s.name}</strong><span class="card-role">${s.role}</span><span class="difficulty"><span style="width:${s.strength}%"></span></span></span>
      </button>`).join('');
    $('opponentGrid').querySelectorAll('[data-subject]').forEach(button => button.addEventListener('click', () => {
      state.selected = button.dataset.subject; renderRoster();
    }));
    $('rosterCount').textContent = String(subjects.length).padStart(2,'0') + ' SUBJECTS';
  }

  function startMatch() {
    stopLoop();
    state.round = 1; state.playerScore = 0; state.enemyScore = 0;
    state.playerWins = 0; state.enemyWins = 0; state.combo = 0;
    $('enemyShortName').textContent = selectedSubject().short;
    showScreen('matchScreen');
    prepareRound();
  }

  function prepareRound() {
    stopLoop();
    state.resolved = false; state.running = true; state.angle = Math.random() * 360;
    state.targetAngle = Math.floor(Math.random() * 360);
    const zoneWidth = 48 - selectedSubject().skill * .17;
    const zoneStart = (state.targetAngle - zoneWidth / 2 + 360) % 360;
    state.targetAngle = (zoneStart + 17.5) % 360;
    state.paused = false;
    $('dial').style.setProperty('--zone-start', zoneStart + 'deg');
    $('roundLabel').textContent = 'RUNDE ' + state.round + '/' + state.rounds;
    $('arenaStatus').textContent = 'ROUND ' + String(state.round).padStart(2,'0') + ' · LIVE';
    $('phaseLabel').textContent = 'TIMING TEST / ' + (state.combo ? 'COMBO ×' + state.combo : 'FIND YOUR MOMENT');
    $('timingTitle').textContent = 'Triff das rote Fenster.';
    $('timingHint').textContent = 'Tippe, wenn der Zeiger im markierten Bereich steht.';
    $('roundFeedback').textContent = 'BEREIT?';
    $('tapButton').disabled = false; $('tapButton').classList.remove('hidden');
    $('tapButton').querySelector('span').textContent = 'JETZT DRÜCKEN';
    $('nextRoundButton').classList.add('hidden');
    updateScoreboard();
    const speed = 155 + state.round * 14 + selectedSubject().skill * .65;
    let last = performance.now();
    const tick = now => {
      if (!state.running) return;
      const delta = Math.min(60, now - last); last = now;
      state.angle = (state.angle + delta * speed / 1000) % 360;
      $('needle').style.transform = 'rotate(' + state.angle + 'deg)';
      state.raf = requestAnimationFrame(tick);
    };
    state.raf = requestAnimationFrame(tick);
  }

  function angularDistance(a,b) {
    const d = Math.abs((a % 360) - (b % 360));
    return Math.min(d,360-d);
  }
  function stopLoop() {
    state.running = false;
    if (state.raf) cancelAnimationFrame(state.raf);
    if (state.timer) clearTimeout(state.timer);
    state.raf = null; state.timer = null;
  }

  function takeShot() {
    if (!state.running || state.resolved) return;
    state.resolved = true; stopLoop();
    const distance = angularDistance(state.angle,state.targetAngle);
    let quality, points, message;
    if (distance <= 8) { quality='PERFECT'; points=27; message='PERFEKT · VOLLE KRAFT'; state.combo++; }
    else if (distance <= 18) { quality='STRONG'; points=21; message='STARKER TREFFER'; state.combo++; }
    else if (distance <= 31) { quality='HIT'; points=14; message='GUTER TREFFER'; state.combo=0; }
    else if (distance <= 48) { quality='WEAK'; points=6; message='KNAPP DANEBEN'; state.combo=0; }
    else { quality='MISS'; points=0; message='VERFEHLT · KOMBO VERLOREN'; state.combo=0; }
    points += Math.min(12, Math.max(0,state.combo-1)*3);
    const rival = selectedSubject();
    const enemyBase = 8 + rival.strength * .095 + state.round * .6;
    const enemyPoints = Math.max(3, Math.round(enemyBase + (Math.random() * rival.skill * .24) - 5));
    state.playerScore += points; state.enemyScore += enemyPoints;
    if (points >= enemyPoints) state.playerWins++; else state.enemyWins++;
    $('roundFeedback').textContent = message + '  +' + points + ' / GEGNER +' + enemyPoints;
    $('timingTitle').textContent = quality === 'MISS' ? 'Der Griff rutscht ab.' : quality === 'PERFECT' ? 'Sauberer Volltreffer.' : 'Du drückst dagegen.';
    $('timingHint').textContent = 'Runde ' + state.round + ' abgeschlossen. ' + (points >= enemyPoints ? 'Du hast diese Runde gewonnen.' : 'Dein Gegner war stärker.');
    $('phaseLabel').textContent = quality + (state.combo ? ' / KOMBO ×' + state.combo : '');
    $('arenaStatus').textContent = quality + ' · ' + (points >= enemyPoints ? 'PLAYER ADVANTAGE' : 'OPPONENT ADVANTAGE');
    $('tapButton').disabled = true;
    $('tapButton').querySelector('span').textContent = 'TREFFER ERFASST';
    updateScoreboard();
    const balance = state.playerScore - state.enemyScore;
    const tilt = Math.max(-24,Math.min(24,balance*.42));
    document.querySelector('.grip-wrap').style.transform = 'translateX(-50%) rotate(' + (-tilt) + 'deg)';
    $('nextRoundButton').classList.remove('hidden');
    $('nextRoundButton').textContent = state.round >= state.rounds ? 'ERGEBNIS ANZEIGEN →' : 'NÄCHSTE RUNDE →';
  }

  function updateScoreboard() {
    $('playerScore').textContent = state.playerScore;
    $('enemyScore').textContent = state.enemyScore;
    const total = state.playerScore + state.enemyScore;
    const ratio = total ? state.playerScore / total * 100 : 50;
    $('strengthFill').style.width = ratio + '%';
  }

  function nextRound() {
    if (state.paused) { state.paused = false; prepareRound(); return; }
    if (state.round >= state.rounds) return finishMatch();
    state.round++; prepareRound();
  }

  function finishMatch() {
    stopLoop();
    const won = state.playerScore >= state.enemyScore;
    if (won) state.wins++; else state.losses++;
    saveStats();
    $('resultStamp').textContent = won ? 'SUBJECT DEFEATED' : 'SUBJECT REPORT · LOSS';
    $('resultTitle').innerHTML = won ? 'DU HAST<br><em>GEWONNEN.</em>' : 'DU WURDEST<br><em>BESIEGT.</em>';
    $('resultDescription').textContent = won
      ? selectedSubject().name + ' musste nach fünf Runden nachgeben. Murkoff hat deine Leistung registriert.'
      : selectedSubject().name + ' behält die Oberhand. Deine nächste Therapie kann warten – eine Revanche nicht.';
    $('finalPlayerScore').textContent = state.playerScore;
    $('finalEnemyScore').textContent = state.enemyScore;
    $('winsCount').textContent = state.wins;
    showScreen('resultScreen');
  }

  $('startButton').addEventListener('click',startMatch);
  $('backButton').addEventListener('click',() => { stopLoop(); showScreen('homeScreen'); });
  $('tapButton').addEventListener('click',takeShot);
  $('nextRoundButton').addEventListener('click',nextRound);
  $('rematchButton').addEventListener('click',startMatch);
  $('chooseAgainButton').addEventListener('click',() => { showScreen('homeScreen'); renderRoster(); });
  document.addEventListener('visibilitychange',() => {
    if (document.hidden && state.running) {
      stopLoop();
      state.paused = true;
      $('roundFeedback').textContent = 'MATCH PAUSIERT · APP IM HINTERGRUND';
      $('timingTitle').textContent = 'Pause durch Murkoff.';
      $('timingHint').textContent = 'Tippe auf Fortsetzen, wenn du zurück bist.';
      $('tapButton').disabled = true;
      $('nextRoundButton').classList.remove('hidden');
      $('nextRoundButton').textContent = 'FORTSETZEN · RUNDE NEU STARTEN →';
    }
  });
  $('versionLabel').textContent = 'v' + VERSION;
  $('footerVersion').textContent = 'VERSION ' + VERSION;
  renderRoster();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load',() => navigator.serviceWorker.register('./service-worker.js').catch(() => {}));
  }
})();