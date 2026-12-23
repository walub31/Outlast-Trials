# OUTLAST TRIALS — REAGENT ARM WRESTLING

Unofficial fan-made portrait arm-wrestling game inspired by the Murkoff recreation room.

**Version:** 0.11.0  
**Platforms:** HTML5 / PWA · iPhone · Android  
**Language:** English  
**Orientation:** Portrait only  
**Audio:** Disabled — no sound playback is implemented.

## Main menu
- The original main menu artwork and navigation are preserved.
- SINGLEPLAYER, MULTIPLAYER and SETTINGS remain the three direct menu entries.

## Visual direction — 0.11.0
- Singleplayer and Multiplayer now follow the supplied Murkoff recreation-room mockups.
- Distressed concrete/steel atmosphere, aged paper labels, warm pale-yellow selection glow and a restraint-table backdrop.
- Male and female Reagent portraits are based on the supplied reference art.

## Singleplayer
- Choose a male or female Reagent.
- Choose Easy, Normal or Hard bot difficulty.
- Difficulty adjusts pointer speed, bot reaction interval, hit accuracy and pressure damage.
- The rotating timing pointer and colored skill-check zones remain the core mechanic.
- START TRIAL opens the existing solo duel.

## Multiplayer
- Choose a male or female Reagent.
- CREATE ROOM creates a private six-character room code; share it with a friend.
- JOIN ROOM lets the other player enter the invite code.
- The opponent-ready state appears after connection. The host can then START DUEL.
- PeerJS Cloud brokers the WebRTC connection. Gameplay messages are sent peer-to-peer; they do not pass through PeerJS servers.
- There is no public room browser or random matchmaking. Room codes should only be shared with invited friends.
- Multiplayer requires internet access and the PeerJS Cloud signaling service. Some restrictive networks may still prevent direct WebRTC connectivity.

## Controls
Watch the rotating pointer and press once when it enters a colored target zone. Accurate timing builds a combo and applies pressure. Repeated holding does not improve the result.

## Update system
- `version.json` is the release source of truth.
- `update-manager.js` checks on launch and every 30 seconds.
- New versions show an update dialog. A manual update check is available in Settings.
- The service worker uses versioned caches and pre-caches the app shell and portrait/cell assets.

## Test status
JavaScript syntax, DOM references, asset paths, version alignment, room-flow controls and service-worker asset references are checked statically. Real iPhone visual testing and two-device multiplayer tests are still required.

## Version history
### 0.11.0
- Rebuilt both mode screens around the supplied distressed Murkoff recreation-room references.
- Added worn-paper section labels, metal picture frames, warm selection glow, star-based difficulty and a restraint-table backdrop.
- Replaced male/female Reagent portraits with crops from the supplied mockups.
- Simplified Multiplayer to CREATE ROOM / JOIN ROOM, a six-character room code and START DUEL after connection.
- Kept the 0.10.0 game mechanics and PeerJS peer-to-peer room connection.

### 0.10.0
- Reworked Singleplayer and Multiplayer as matching minimal Murkoff recreation screens.
- Added male/female Reagent portraits and removed the old schematic character illustrations.
- Matched the version and copyright footer to the main menu; removed the top-right Facility Online/version display.
- Replaced manual offer/answer strings with a six-character private room code using PeerJS signaling.
- Added create, copy, join, opponent-ready and host-start states.

### 0.9.0
- Rebuilt the game as Reagent vs Reagent; removed Prime Asset characters and opponent selection.
- Added male and female Reagent models.
- Added Easy, Normal and Hard Singleplayer bot profiles.
- Reworked Multiplayer as a direct Reagent 1 vs 1 duel.

### 0.8.1
- Renamed Play to Singleplayer so Singleplayer and Multiplayer are separate, direct choices in the main menu.

### 0.8.0
- Replaced continuous hold/tap arm-wrestling with a rotating timing skill-check wheel.
- Accurate presses build combo and pressure; colored zones award stronger hits, pointer speed increases with combo, and misses reset combo.

## Disclaimer
Unofficial fan project, not affiliated with Red Barrels. OUTLAST TRIALS and related names and characters are the property of their respective rights holders.
