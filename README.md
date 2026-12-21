# OUTLAST TRIALS — Brick Edition · Trial 001: Police Station

**Version:** 1.8.0  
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
6. Reopen the installed Home Screen app online so the new service worker can install and refresh the build.

## Version 1.8.0 changes

- Refined the CRT transmission: **INCOMING MURKOFF TRANSMISSION** and **RECORDED MESSAGE · FILE 001-A** remain in the outer header. Inside the picture, **MURKOFF CORPORATION** is centered at the top and the recording indicator is a simple `REC` with a red dot. The stray facility label has been removed.
- Removed the small `MURKOFF / TELE-VISION` bezel caption. `DR. EASTERMAN / PROGRAM DIRECTOR` is centered inside the lower part of the picture.
- Shortened the psychological message: Reagent is told that the past means nothing and obedience is the only purpose, then receives the three-fuse, generator and loading-bay instructions. The warning now reads: **“Avoid Sergeant Leland Coyle. He will do you no good.”**
- Added a post-trial performance report with **A+, A, A-, B+, B, B-, C+, C, C- and D** grades. It tracks fuse recovery, damage taken, Coyle detections, traps triggered, items thrown and hiding-place use. Completion time is shown but does not affect the grade.
- The grade formula is a project-specific scoring model inspired by the original game's post-trial action-based performance grade concept; it is not a reproduction of Red Barrels' internal scoring formula.
- Save files now persist run statistics when the player pauses and resumes. Existing version 1 and 2 saves remain loadable.
- Incremented the Service Worker cache and update metadata to 1.8.0.

## Controls

- Left stick: move. Gentle push = quiet creep; full push = sprint.
- ACTION: interact with fuses, supplies and the generator; enter or leave a nearby hiding place.
- THROW: throw a bottle or brick in the direction you are facing to distract Coyle.
- LIGHT: toggle the flashlight.
- Pause icon: pause and save.

## Automatic updates

The app checks for new Service Worker and version metadata on launch, when returning to the foreground and when the device comes online. The Settings screen also has **CHECK FOR UPDATES**. For every release, update `version.json`, `CURRENT_VERSION` in `game.js` and `update-manager.js`, the visible build number in `index.html`, and the versioned cache name in `service-worker.js`. iOS and Android can defer checks while the Home Screen app is suspended; the check runs when it next resumes.

## Technical notes

- The generated Easterman broadcast still (`easterman-broadcast.jpg`) and bundled male English radio-filtered briefing voice (`easterman-briefing.mp3`) are local files pre-cached by the Service Worker.
- All remaining in-game artwork is drawn procedurally with Canvas/CSS.
- Footsteps, doors, impacts, generator and CRT broadcast sounds are synthesized locally with Web Audio after the first user interaction.
- Progress, selected Reagent skin and in-progress trial statistics are stored locally on the device.
- The project-specific grade reports the run's tracked actions and is not the original game's exact private scoring algorithm.
