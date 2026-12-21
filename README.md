# OUTLAST TRIALS — Brick Edition · Trial 001: Police Station

**Version:** 1.6.0  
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

## Version 1.6.0 changes

- Dr. Easterman has a more developed CRT silhouette: seated posture, shoulders, coat, tie, glasses, eyes, mouth, clasped hands and desk are drawn separately.
- The monitor presenter now breathes and nods subtly. While the briefing is being spoken, the mouth moves, the head responds and one hand makes a restrained gesture.
- The English conditioning speech is longer and more unsettling, then gives the practical objectives: collect the three fuses in Records, Holding Cells and Interrogation; restart the basement generator; reach the loading bay.
- The briefing prefers a low-pitched masculine-sounding English system voice (for example, Daniel, Alex, Fred, Arthur or similar names) when the device exposes one. The final voice and its sound depend on the voices installed on iOS/Android. It is not the original game's voice recording or actor imitation.
- The female Reagent now has long, straight honey-blonde hair with slight movement while walking/running. The male Reagent has a distinct dark swept hairstyle. Both keep the glossy toy/minifigure proportions.
- Walking and sprint cycles have more pronounced leg stride, body counter-sway and bounce.
- Sergeant Leland Coyle is the correct name for the pursuing police enemy. His visual details are strengthened with a worn cap, dark aviator glasses, scar, stubble, badge, cable harness, battery pack and electrified baton. His chase memory is longer, detection reacts to sprinting/flashlight exposure, and he moves more decisively while pursuing.
- Automatic PWA updates are versioned at 1.6.0. The Service Worker cache was incremented so GitHub Pages can deliver the new files.

## Controls

- Left stick: move. Gentle push = quiet creep; full push = sprint.
- ACTION: interact with fuses, supplies and the generator; enter or leave a nearby hiding place.
- THROW: throw a bottle or brick in the direction you are facing to distract Coyle.
- LIGHT: toggle the flashlight.
- Pause icon: pause and save.

## Automatic updates

The app checks for new Service Worker and version metadata on launch, when returning to the foreground and when the device comes online. The Settings screen also has **CHECK FOR UPDATES**. For every release, update `version.json`, `CURRENT_VERSION` in `game.js` and `update-manager.js`, the visible build number in `index.html`, and the versioned cache name in `service-worker.js`. iOS and Android can defer checks while the Home Screen app is suspended; the check runs when it next resumes.

## Technical notes

- All in-game artwork is drawn procedurally with Canvas/CSS; no remote assets or asset folders are required.
- Footsteps, doors, impacts, generator and CRT broadcast sounds are synthesized locally with Web Audio after the first user interaction.
- The spoken briefing uses system text-to-speech where available. A deeper masculine-sounding English voice is preferred by voice name, but the device controls the available voice list, and voice gender/timbre cannot be guaranteed consistently across platforms.
- Progress and selected Reagent skin are stored locally on the device.
- This private fan-inspired tribute build uses original procedural artwork and does not contain original game assets, models or voice recordings.
