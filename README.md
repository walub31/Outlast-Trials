# OUTLAST TRIALS — Brick Edition · Trial 001: Police Station

**Version:** 1.7.0  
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

## Version 1.7.0 changes

- Dr. Easterman's previous geometric, mannequin-like figure has been replaced by a human broadcast portrait: a middle-aged man in a dark suit, seated behind a desk, face in shadow, hands clasped. The image is framed inside the CRT with scanlines, vignetting and restrained broadcast motion.
- The speaker image is a bundled local file, `easterman-broadcast.jpg`; it is cached by the Service Worker for offline use. The speaking voice is also bundled as `easterman-briefing.mp3` and pre-cached.
- The briefing is shorter and more direct: a brief psychological put-down followed by the three fuses, basement generator and loading-bay objective.
- Speech synthesis waits briefly for the iOS/Android voice list to load, prefers named masculine-sounding English voices and uses a lower pitch/rate. Sparse radio ticks add a CRT broadcast character without continuous background hiss. Voice selection and timbre remain device-controlled; the original game's voice recording is not included.
- Movement collision now uses circle-vs-wall/furniture checks and small movement substeps. This reduces snagging at corners and narrow doorways.
- Enemy routing checks actor clearance, routes toward a safe tile beside the player, and replans if it is blocked. Coyle's line-of-sight is blocked by furniture.
- Coyle's attack knockback now uses collision-safe movement, includes a hit cooldown and restores the player's last safe position if any invalid overlap occurs.
- Added low-cost deterministic tile scuffs, damp marks and extra grime for more varied police-station floors.
- The Service Worker cache was incremented to 1.7.0 and pre-caches the Easterman broadcast image.

## Controls

- Left stick: move. Gentle push = quiet creep; full push = sprint.
- ACTION: interact with fuses, supplies and the generator; enter or leave a nearby hiding place.
- THROW: throw a bottle or brick in the direction you are facing to distract Coyle.
- LIGHT: toggle the flashlight.
- Pause icon: pause and save.

## Automatic updates

The app checks for new Service Worker and version metadata on launch, when returning to the foreground and when the device comes online. The Settings screen also has **CHECK FOR UPDATES**. For every release, update `version.json`, `CURRENT_VERSION` in `game.js` and `update-manager.js`, the visible build number in `index.html`, and the versioned cache name in `service-worker.js`. iOS and Android can defer checks while the Home Screen app is suspended; the check runs when it next resumes.

## Technical notes

- The generated Easterman broadcast still (`easterman-broadcast.jpg`) and original male English radio-filtered briefing voice (`easterman-briefing.mp3`) are bundled locally; no separate asset folder or remote connection is required.
- All remaining in-game artwork is drawn procedurally with Canvas/CSS.
- Footsteps, doors, impacts, generator and CRT broadcast sounds are synthesized locally with Web Audio after the first user interaction.
- The spoken briefing uses a bundled original male English synthetic voice with a vintage radio-band filter, compression and subtle echo, so its male timbre and monitor-like sound remain consistent across supported iPhone and Android browsers. System text-to-speech is only a fallback if the bundled audio cannot play.
- Progress and selected Reagent skin are stored locally on the device.
- This private fan-inspired tribute build uses an original stylized presentation and does not contain original game model files or voice recordings.
