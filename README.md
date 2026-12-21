# OUTLAST TRIALS — Trial 001: Police Station

**Version:** 1.2.0  
**Format:** HTML5 / PWA  
**Target:** iPhone Safari / Home Screen, portrait orientation  
**Language:** English

## Upload to GitHub Pages

1. Extract the ZIP file.
2. Select every file inside it.
3. Upload/replace those files directly in the root of your GitHub repository.
4. Do not create an `assets` folder or another project folder. Every required file is at the repository root.
5. In GitHub, open **Settings → Pages** and publish from the desired branch and `/ (root)`.
6. Open the published URL in Safari on the iPhone. Use portrait orientation and choose **Add to Home Screen** from the Share menu.

## Automatic updates

- The app checks GitHub Pages for an updated service worker when it launches.
- It checks again when the app returns to the foreground or the device comes back online.
- The Settings screen also has **CHECK FOR UPDATES** for an immediate check.
- New builds use a new versioned cache. The service worker downloads the complete app shell, activates the new cache, removes the previous OUTLAST TRIALS cache and reloads an already-controlled app when the new worker takes over.
- `version.json` is fetched from the network without using a stale cache. Update its `version` field for every new release. Also update `CURRENT_VERSION` in `game.js` and `update-manager.js`, the displayed build in `index.html`, and `CACHE_NAME` in `service-worker.js`.
- iOS may defer background work while the Home Screen app is suspended. The update check runs when the app next launches or returns to the foreground; iOS does not allow a website to silently replace an already-running app process.

### First update from an older build

After uploading this version, fully close the existing Home Screen app once and reopen it while online. If it still shows the old build, open the GitHub Pages URL in Safari and reload it once, then reopen the Home Screen app. Later releases use the automatic update process above.

## Controls

- Left virtual stick: move.
- LIGHT: toggle flashlight.
- CROUCH: move more quietly and reduce detection range.
- RUN: hold to sprint; stamina drains while sprinting.
- THROW: throw a bottle or brick in the direction you are facing to distract the patrol.
- USE: recover fuses, collect supplies, activate the generator and open the exit.
- HIDE: enter a nearby locker or empty barrel; tap again to leave.
- MAP: open the precinct blueprint; the trial pauses while it is open.
- Pause button: pause and save.

Keyboard controls are also available for testing: WASD / arrow keys to move, Shift to run, E / Enter to interact, Space to throw, P / Escape to pause.

## Trial objective

Recover three power fuses from Records, Holding Cells and Interrogation. Install them at the basement generator and escape through the loading bay. Sergeant Coyle patrols the precinct, investigates noises and chases when he spots the subject. Broken glass and tripwires can reveal your position.

## Features

- Top-down survival-horror view designed for portrait iPhone play.
- Landscape-orientation warning screen; gameplay is portrait-only.
- Main menu, Settings, English FAQ / How to Play.
- Original synthesized sound effects for footsteps, impacts, throwables, alarms and sparse room ambience. No continuous white-noise background. Sound ON/OFF setting.
- Automatic PWA service-worker update checks and safe reload on app launch/return to foreground.
- Manual update check in Settings and online comparison against `version.json`.
- Responsive layout for different iPhone screen sizes.
- Flashlight with battery, crouching, sprint stamina and throwable distractions.
- Hiding lockers and empty barrels, sound-reactive enemy AI, patrol and chase states.
- Three fuses, generator objective, loading bay escape.
- Broken-glass and tripwire hazards.
- In-game precinct map overlay showing player position, Coyle and remaining objectives; the trial pauses while the map is open.
- Procedural environmental artwork, blood effects and original top-down patrolman character art.
- Autosave using local storage and offline PWA caching after first successful load.

## Notes

This is a private, fan-made tribute build. It uses original code and procedural artwork; it does not include original game assets. Browser audio starts after a user interaction. For the best experience, enable sound and use headphones.
