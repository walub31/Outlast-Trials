(() => {
  'use strict';

  const CURRENT_VERSION = '1.2.0';
  const SW_URL = './service-worker.js';
  const VERSION_URL = './version.json';
  let registration = null;
  let checking = false;
  let lastAutoCheck = 0;
  let reloadQueued = false;
  const hadControllerAtStartup = !!(navigator.serviceWorker && navigator.serviceWorker.controller);

  function setStatus(message) {
    const node = document.getElementById('versionStatus');
    if (node) node.textContent = message;
  }

  function compareVersions(a, b) {
    const aa = String(a).split('.').map(v => parseInt(v, 10) || 0);
    const bb = String(b).split('.').map(v => parseInt(v, 10) || 0);
    for (let i = 0; i < Math.max(aa.length, bb.length); i++) {
      const diff = (aa[i] || 0) - (bb[i] || 0);
      if (diff) return diff > 0 ? 1 : -1;
    }
    return 0;
  }

  function reloadAfterControllerChange() {
    if (!hadControllerAtStartup || reloadQueued) return;
    reloadQueued = true;
    setStatus('UPDATE INSTALLED · RELOADING THE LATEST BUILD…');
    // A guard prevents duplicate reloads if iOS emits more than one event.
    window.setTimeout(() => window.location.reload(), 180);
  }

  async function registerWorker() {
    if (!('serviceWorker' in navigator)) return null;
    navigator.serviceWorker.addEventListener('controllerchange', reloadAfterControllerChange);
    registration = await navigator.serviceWorker.register(SW_URL, {
      scope: './',
      updateViaCache: 'none'
    });
    registration.addEventListener('updatefound', () => {
      const installing = registration.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          setStatus('NEW BUILD DOWNLOADED · APPLYING UPDATE…');
        }
      });
    });
    // Explicit update() is important for Home Screen PWAs that may resume from memory.
    try { await registration.update(); } catch (_) { /* network may be unavailable */ }
    return registration;
  }

  async function check(options = {}) {
    const manual = !!options.manual;
    if (checking) return 'UPDATE CHECK ALREADY RUNNING…';
    checking = true;
    try {
      if (registration) {
        try { await registration.update(); } catch (_) { /* version check below reports connectivity */ }
      }
      const response = await fetch(`${VERSION_URL}?check=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Version check failed (${response.status})`);
      const data = await response.json();
      const latest = String(data.version || '').trim();
      if (!/^\d+(\.\d+){1,2}$/.test(latest)) throw new Error('Invalid version metadata');

      const comparison = compareVersions(latest, CURRENT_VERSION);
      if (comparison > 0) {
        const message = `NEW VERSION ${latest} FOUND · DOWNLOADING UPDATE…`;
        setStatus(message);
        // If a waiting worker exists (for example after an interrupted install), activate it.
        if (registration && registration.waiting) {
          registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        return message;
      }
      if (comparison < 0) {
        const message = `INSTALLED BUILD ${CURRENT_VERSION} IS NEWER THAN THE ONLINE VERSION ${latest}.`;
        setStatus(message);
        return message;
      }

      const message = `YOU ARE RUNNING THE LATEST VERSION · ${CURRENT_VERSION}`;
      setStatus(message);
      return message;
    } catch (error) {
      const message = 'UPDATE CHECK UNAVAILABLE · CHECK YOUR INTERNET CONNECTION AND TRY AGAIN.';
      setStatus(message);
      return message;
    } finally {
      checking = false;
      if (manual) lastAutoCheck = Date.now();
    }
  }

  window.AppUpdater = { check, get currentVersion() { return CURRENT_VERSION; } };

  async function start() {
    try {
      await registerWorker();
      // Do an online version and service-worker check on each fresh launch.
      await check({ manual: false });
    } catch (_) {
      setStatus('OFFLINE MODE · UPDATE CHECK WILL RETRY WHEN CONNECTED.');
    }
  }

  function checkWhenReturning() {
    if (document.visibilityState !== 'visible') return;
    const now = Date.now();
    if (now - lastAutoCheck < 5 * 60 * 1000) return;
    lastAutoCheck = now;
    check({ manual: false });
  }

  window.addEventListener('online', checkWhenReturning);
  window.addEventListener('pageshow', checkWhenReturning);
  document.addEventListener('visibilitychange', checkWhenReturning);
  window.addEventListener('load', start, { once: true });
})();
