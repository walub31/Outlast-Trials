# OUTLAST TRIALS — Brick Edition · Trial 001: Police Station

**Version:** 1.3.0  
**Format:** HTML5 / PWA  
**Target:** iPhone Safari / Home Screen, portrait orientation  
**Language:** English  
**Visual style:** Dark, brick-built toy-horror interpretation

## Upload to GitHub Pages

1. Extract the ZIP file.
2. Select every file inside it.
3. Upload/replace those files directly in the root of your GitHub repository.
4. Do not create an `assets` folder or another project folder. Every required file is at the repository root.
5. In GitHub, open **Settings → Pages** and publish from the desired branch and `/ (root)`.
6. Open the published URL in Safari on the iPhone. Use portrait orientation and choose **Add to Home Screen** from the Share menu.

## Version 1.3.0 changes

- Complete brick-built visual pass across the menu, police station, props, floor, walls, map and characters.
- Distinct male and female survivor minifigure-style skins selectable before starting a new trial.
- Coyle redesigned as a threatening dark-uniform police toy-brick figure with cap, dark glasses, badge, cable pack and electric baton.
- More readable dark-brick lighting and moulded studs across the level.
- Simplified controls: one left movement stick, one contextual ACTION button, THROW, LIGHT and MAP.
- Gently push the movement stick to creep; push it fully outward to sprint.
- ACTION handles nearby objects and entering/leaving lockers or empty barrels.
- Autosave now stores the selected survivor skin and remains compatible with the previous save format.
- PWA auto-update version bumped to 1.3.0.

## Controls

- Left stick: move. Gentle push = quiet creep; full push = sprint.
- ACTION: interact with fuses, supplies and the generator; enter or leave a nearby hiding place.
- THROW: throw a bottle or brick in the direction you are facing.
- LIGHT: toggle flashlight.
- MAP: open the precinct plan; the trial pauses while the map is open.
- Pause icon: pause and save.

Keyboard testing: WASD / arrow keys to move, Shift to sprint, E / Enter to interact, Space to throw, P / Escape to pause.

## Trial objective

Recover three power fuses from Records, Holding Cells and Interrogation. Install them at the basement generator and escape through the loading bay. Sergeant Coyle patrols the precinct, investigates noises and chases when he spots the subject. Broken glass and tripwires can reveal your position.

## Automatic updates

The app checks for new Service Worker and version metadata on launch, when returning to the foreground and when the device comes online. The Settings screen also has **CHECK FOR UPDATES**. For every release, update `version.json`, `CURRENT_VERSION` in `game.js` and `update-manager.js`, the visible build number in `index.html`, and the versioned cache name in `service-worker.js`. iOS can defer checks while the Home Screen app is suspended; the check runs when it next resumes.

## Technical notes

- All game artwork is drawn procedurally in Canvas/CSS; no remote assets or asset folders are required.
- Synthesized effects are generated locally with Web Audio after the first user interaction.
- Progress and selected character are stored locally on the device.
- This is a private fan-inspired tribute build. It uses original procedural artwork and does not include original game assets.
