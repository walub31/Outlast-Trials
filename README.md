# OUTLAST TRIALS — REAGENT ARM WRESTLING

Unofficial fan-made portrait arm-wrestling game inspired by the Murkoff recreation room.

**Version:** 0.10.0  
**Platforms:** HTML5 / PWA · iPhone · Android  
**Language:** English  
**Orientation:** Portrait only  
**Audio:** Disabled — no sound playback is implemented.

## Main menu
- The original portrait main menu, artwork, layout and navigation are preserved.
- SINGLEPLAYER, MULTIPLAYER and SETTINGS remain the three direct menu entries.

## Singleplayer
- Choose a male or female Reagent portrait.
- Choose Easy, Normal or Hard bot difficulty.
- Difficulty adjusts pointer speed, bot reaction interval, hit accuracy and pressure damage.
- The rotating timing pointer and colored skill-check zones remain the core mechanic.

## Multiplayer
- Choose a Reagent appearance and optional callsign.
- Create a private room and share the six-character invite code.
- Your friend enters that code and connects directly.
- The host starts the duel once the opponent is connected.
- PeerJS Cloud brokers only the WebRTC connection. Gameplay data is sent peer-to-peer; it does not pass through PeerJS servers.
- There is no public room browser or random matchmaking. Room codes should only be shared with invited friends.
- Multiplayer requires an internet connection and the PeerJS Cloud signaling service. Some restrictive networks may still prevent direct WebRTC connectivity.

## Controls
Watch the rotating pointer and press once when it enters a colored target zone. Accurate timing builds a combo and applies pressure. Repeated holding does not improve the result.

## Update system
- `version.json` is the release source of truth.
- `update-manager.js` checks on launch and every 30 seconds.
- New versions show an update dialog. A manual update check is available in Settings.
- The service worker uses versioned caches and pre-caches the app shell and portrait assets.

## Test status
JavaScript syntax, menu and screen references, room-flow controls, asset references and version alignment are checked statically. Real iPhone visual testing and two-device multiplayer tests are still required.

## Version history
### 0.10.0
- Reworked Singleplayer and Multiplayer as matching minimal Murkoff recreation screens.
- Added realistic male/female Reagent portraits and removed the old schematic character illustrations.
- Matched the version and copyright footer to the main menu; removed the top-right Facility Online/version display.
- Replaced manual offer/answer strings with a six-character private room code using PeerJS signaling.
- Added create, copy, join, opponent-ready and host-start states.

### 0.9.0
- Rebuilt the game as Reagent vs Reagent; removed Prime Asset characters and opponent selection.
- Added male and female Reagent models.
- Added Easy, Normal and Hard Singleplayer bot profiles with different timing speed, reactions, accuracy and pressure.
- Reworked Multiplayer as a direct Reagent 1 vs 1 duel.
- Replaced the recreation-room backdrop with a Murkoff cellblock environment.
- Kept the main menu composition unchanged.

### 0.8.1
- Renamed Play to Singleplayer so Singleplayer and Multiplayer are separate, direct choices in the main menu.

### 0.8.0
- Replaced continuous hold/tap arm-wrestling with a rotating timing skill-check wheel.
- Accurate presses build combo and pressure; red/white zones award stronger hits, pointer speed increases with combo, and misses reset combo.

## Disclaimer
Unofficial fan project, not affiliated with Red Barrels. OUTLAST TRIALS and related names and characters are the property of their respective rights holders.
