# OUTLAST TRIALS — Brick Edition · Trial 001: Police Station

**Version:** 1.9.0  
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

## Version 1.9.0 changes

- The Easterman still now fills the inner CRT picture area and is clipped to curved screen corners. The previous visible inset rectangle is removed.
- `MURKOFF CORPORATION` is left-aligned near the upper-left inside the screen. `REC` remains at the upper-right.
- `DR. EASTERMAN / PROGRAM DIRECTOR` is left-aligned in the lower-third inside the screen.
- Removed the `REAGENT: A/B` metadata field. The transmission metadata now contains only `TRIAL 001` and `POLICE STATION`, aligned to opposite sides.
- Removed the separate footer watermark. Easterman now speaks the final warning as part of the briefing: **“Your progress is being observed. Do not disappoint us.”**
- Replaced the previous mismatched narration with five original male English radio-filtered audio clips. Each exact caption appears when its matching audio clip starts; the clips play sequentially. If local playback fails, the browser speech engine is used line-by-line when available.
- Updated the build, update metadata and Service Worker cache to 1.9.0.

## Briefing sequence

1. Reagent. You were not chosen because you are special. You were chosen because you are broken. Murkoff will give your failure a purpose.
2. Recover the three power fuses in Records, Holding Cells, and Interrogation.
3. Restart the basement generator and escape through the loading bay.
4. Avoid Sergeant Leland Coyle. He is not here to help you.
5. Your progress is being observed. Do not disappoint us.

Each line has its own matching audio file (`easterman-line-01.mp3` through `easterman-line-05.mp3`). The captions are shown sentence-by-sentence as the corresponding audio begins.

## Controls

- Left stick: move. Gentle push = quiet creep; full push = sprint.
- ACTION: interact with fuses, supplies and the generator; enter or leave a nearby hiding place.
- THROW: throw a bottle or brick in the direction you are facing to distract Coyle.
- LIGHT: toggle the flashlight.
- Pause icon: pause and save.

## Automatic updates

The app checks for new Service Worker and version metadata on launch, when returning to the foreground and when the device comes online. The Settings screen also has **CHECK FOR UPDATES**. For every release, update `version.json`, `CURRENT_VERSION` in `game.js` and `update-manager.js`, the visible build number in `index.html`, and the versioned cache name in `service-worker.js`. iOS and Android can defer checks while the Home Screen app is suspended; the check runs when it next resumes.

## Technical notes

- The Easterman broadcast still (`easterman-broadcast.jpg`) and all five original male English radio-filtered briefing clips are local files pre-cached by the Service Worker.
- All remaining in-game artwork is drawn procedurally with Canvas/CSS.
- Footsteps, doors, impacts, generator and CRT broadcast sounds are synthesized locally with Web Audio after the first user interaction.
- Progress, selected Reagent skin and in-progress trial statistics are stored locally on the device.
- The post-trial grade is a project-specific scoring model inspired by the original game's grade concept; it is not a reproduction of Red Barrels' internal scoring formula.
