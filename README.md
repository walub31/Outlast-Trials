# OUTLAST TRIALS — Brick Edition · Trial 001: Police Station

**Version:** 1.5.0  
**Format:** HTML5 / PWA  
**Target:** iPhone Safari / Home Screen and Android Chrome / Installable PWA  
**Orientation:** Portrait  
**Language:** English  
**Visual style:** Dark, glossy toy-brick/minifigure survival horror

## Upload to GitHub Pages

1. Extract the ZIP file.
2. Select every file inside it.
3. Upload/replace those files directly in the root of your GitHub repository.
4. Do not create an `assets` folder or another project folder. Every required file is at the repository root.
5. In GitHub, open **Settings → Pages** and publish from the desired branch and `/ (root)`.
6. Open the published URL in Safari on iPhone or Chrome on Android. Add it to the Home Screen / Install app for the best full-screen experience.

## Version 1.5.0 changes

- Rebuilt the Dr. Easterman mission transmission to occupy the full device viewport, including safe-area-aware top and bottom padding. It adapts to short, tall, narrow and wide portrait displays, with internal scrolling only as a fallback on very short screens.
- Simplified all broadcast labels to **DR. EASTERMAN**. Removed the long-form name from the on-screen television labels.
- Corrected the facility label to **SINYALA FACILITY**. The top-right TV indicator remains a simple **REC** indicator with a recording light.
- Updated player terminology to **REAGENT**, the term used in official Outlast Trials communication, replacing Subject/Agent labels in player-facing menus and mission metadata.
- Expanded the recorded briefing with psychological-conditioning language: the Reagent's former identity is framed as a burden and obedience as a sign of recovery, while retaining the practical mission objectives.
- Updated the optional English device text-to-speech preference to favour a deeper, measured voice where the platform exposes a suitable English voice. Actual voice availability and timbre depend on the iPhone/Android system voice catalog; this build does not contain the original game's voice recording or reproduce its voice actor.
- Preserved the Brick Edition minifigures, movement animations, Police Station mission, three-action mobile controls, autosave and PWA automatic-update flow.

## Recorded mission briefing

The Reagent is instructed to recover three power fuses from Records, Holding Cells and Interrogation, restart the basement generator and reach the loading bay while avoiding Sergeant Leland Coyle. Dr. Easterman's transmission adds a short psychological-conditioning message before **CONTINUE** starts the trial. The in-game HUD repeats the active recovery order; no floorplan overlay is required.

## Controls

- Left stick: move. Gentle push = quiet creep; full push = sprint.
- ACTION: interact with fuses, supplies and the generator; enter or leave a nearby hiding place.
- THROW: throw a bottle or brick in the direction you are facing to distract Coyle.
- LIGHT: toggle the flashlight.
- Pause icon: pause and save.

## Automatic updates

The app checks for new Service Worker and version metadata on launch, when returning to the foreground and when the device comes online. The Settings screen also has **CHECK FOR UPDATES**. For every release, update `version.json`, `CURRENT_VERSION` in `game.js` and `update-manager.js`, the visible build number in `index.html`, and the versioned cache name in `service-worker.js`. iOS and Android can defer checks while the Home Screen app is suspended; the check runs when it next resumes.

## Technical notes

- All game artwork is drawn procedurally in Canvas/CSS; no remote assets or asset folders are required.
- Footsteps, doors, impacts, generator and CRT broadcast sounds are synthesized locally with Web Audio after the first user interaction.
- The Dr. Easterman briefing can use the device's English text-to-speech voice if available and enabled. A system male-sounding voice is preferred by name where possible, but browsers do not guarantee a voice gender or the exact same voice across devices. The original game's actor recording is not included.
- Progress and selected Reagent skin are stored locally on the device.
- This private fan-inspired tribute build uses original procedural artwork and does not contain original game assets, models or voice recordings.
