# OUTLAST TRIALS — Trial 001: Police Station

**Version:** 1.0.1  
**Format:** HTML5 / PWA  
**Target:** iPhone Safari / Home Screen, portrait orientation  
**Language:** English

## Upload to GitHub Pages

1. Extract the ZIP file.
2. Select every file inside it.
3. Upload those files directly into the root of your GitHub repository.
4. Do not create an `assets` folder or another project folder. Every required file is at the repository root.
5. In GitHub, open **Settings → Pages** and publish from the desired branch and `/ (root)`.
6. Open the published URL in Safari on the iPhone. Use portrait orientation and choose **Add to Home Screen** from the Share menu.

## Controls

- Left virtual stick: move.
- LIGHT: toggle flashlight.
- CROUCH: move more quietly and reduce detection range.
- RUN: hold to sprint; stamina drains while sprinting.
- THROW: throw a bottle or brick in the direction you are facing to distract the patrol.
- USE: recover fuses, collect supplies, activate the generator and open the exit.
- HIDE: enter a nearby locker or empty barrel; tap again to leave.
- Pause button: pause and save.

Keyboard controls are also available for testing: WASD / arrow keys to move, Shift to run, E / Enter to interact, Space to throw, P / Escape to pause.

## Trial objective

Recover three power fuses from Records, Holding Cells and Interrogation. Install them at the basement generator and escape through the loading bay. Sergeant Coyle patrols the precinct, investigates noises and chases when he spots the subject. Broken glass and tripwires can reveal your position.

## Features

- Top-down survival-horror view designed for portrait iPhone play.
- Landscape-orientation warning screen; gameplay is portrait-only.
- Main menu, Settings, English FAQ / How to Play.
- Original synthesized sound effects for footsteps, impacts, throwables, alarms and sparse room ambience. No continuous white-noise background. Sound ON/OFF setting.
- Installed-version display and online comparison against `version.json` on GitHub Pages.
- Responsive layout for different iPhone screen sizes.
- Flashlight with battery, crouching, sprint stamina and throwable distractions.
- Hiding lockers and empty barrels, sound-reactive enemy AI, patrol and chase states.
- Three fuses, generator objective, loading bay escape.
- Broken-glass and tripwire hazards.
- In-game precinct map overlay showing player position, Coyle and remaining objectives; the trial pauses while the map is open.
- Enhanced procedural blood pools, smears, splatter and handprint decals.
- Custom original top-down patrolman character artwork inspired by retro police-horror silhouettes.
- Autosave using local storage and offline PWA caching after first successful load.

## Update check

The Settings menu fetches `version.json` from the same GitHub Pages site. When you upload a newer build, update the version in both the game and `version.json` so the checker can compare them. The current build is **1.0.1**.

## Notes

This is a private, fan-made tribute build. It uses original code and procedural artwork; it does not include original game assets. Browser audio starts after a user interaction. For the best experience, enable sound and use headphones.
