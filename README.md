# OUTLAST TRIALS — Brick Edition · Trial 001: Police Station

**Version:** 1.4.0  
**Format:** HTML5 / PWA  
**Target:** iPhone Safari / Home Screen, portrait orientation  
**Language:** English  
**Visual style:** Dark, toy-brick minifigure horror with glossy plastic, studs and moulded character pieces

## Upload to GitHub Pages

1. Extract the ZIP file.
2. Select every file inside it.
3. Upload/replace those files directly in the root of your GitHub repository.
4. Do not create an `assets` folder or another project folder. Every required file is at the repository root.
5. In GitHub, open **Settings → Pages** and publish from the desired branch and `/ (root)`.
6. Open the published URL in Safari on the iPhone. Use portrait orientation and choose **Add to Home Screen** from the Share menu.

## Version 1.4.0 changes

- Stronger toy-brick finish across the main menu, mission panels, controls, props and environment: glossy moulded plastic, rounded brick edges, studded surfaces and a miniature police-station diorama.
- Survivor and Sergeant Leland Coyle are drawn as articulated minifigure-style characters with cylindrical yellow heads, printed torsos, hair/cap pieces, C-shaped hands and separate legs.
- Actual walk, creep and sprint animation cycles: alternating leg stride, counter-swinging arms, body bob and faster cadence while sprinting. Coyle also has a moving patrol/chase cycle.
- Removed the MAP button, map overlay and map instructions. Objectives are delivered through the pre-trial broadcast and the in-game recovery order HUD.
- Added a pre-trial CRT broadcast featuring an original, shadowed brick-built doctor presentation labelled Dr. Hendrick Joliet Easterman. The briefing text types onto the screen; compatible browsers may read it with the device's English text-to-speech voice when sound is enabled. Captions remain available if speech synthesis is unavailable.
- Simplified in-trial controls to three large actions: ACTION, THROW and LIGHT. Movement stick pressure controls quiet movement and sprinting.
- Retained two selectable survivor skins, autosave, sound settings and the automatic PWA update system.

## Controls

- Left stick: move. Gentle push = quiet creep; full push = sprint.
- ACTION: interact with fuses, supplies and the generator; enter or leave a nearby hiding place.
- THROW: throw a bottle or brick in the direction you are facing to distract Coyle.
- LIGHT: toggle the flashlight.
- Pause icon: pause and save.

Keyboard testing: WASD / arrow keys to move, Shift to sprint, E / Enter to interact, Space to throw, P / Escape to pause.

## Recorded mission briefing

The new trial begins with a CRT broadcast and a short briefing. The message instructs the subject to recover three power fuses from Records, Holding Cells and Interrogation, restart the basement generator and escape through the loading bay while avoiding Sergeant Leland Coyle. Press **CONTINUE** to enter the trial. The in-game HUD repeats the active objective, so no floorplan is needed.

## Automatic updates

The app checks for new Service Worker and version metadata on launch, when returning to the foreground and when the device comes online. The Settings screen also has **CHECK FOR UPDATES**. For every release, update `version.json`, `CURRENT_VERSION` in `game.js` and `update-manager.js`, the visible build number in `index.html`, and the versioned cache name in `service-worker.js`. iOS can defer checks while the Home Screen app is suspended; the check runs when it next resumes.

## Technical notes

- All game artwork is drawn procedurally in Canvas/CSS; no remote assets or asset folders are required.
- Footsteps, doors, impacts, generator and CRT broadcast sounds are synthesized locally with Web Audio after the first user interaction. The doctor briefing can use the device's own speech synthesis if available and enabled.
- Progress and selected character are stored locally on the device.
- This private fan-inspired tribute build uses original procedural artwork and does not contain original game assets, models or voice recordings.
