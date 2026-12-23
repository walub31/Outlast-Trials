# OUTLAST TRIALS — REAGENT ARM WRESTLING

Unofficial fan-made portrait arm-wrestling game inspired by the Murkoff recreation room.

**Version:** 0.12.0  
**Platforms:** HTML5 / PWA · iPhone · Android  
**Language:** English  
**Orientation:** Portrait only  
**Audio:** Disabled — no sound playback is implemented.

## Visual direction — 0.12.0
Singleplayer and Multiplayer now follow the supplied screenshot composition:
- Actual male and female Reagent portrait crops from the user's reference, each with a separate visible MALE/FEMALE paper label.
- Warm selected-card glow, rough frame edges, distressed paper section labels and a CRT monitor detail.
- Separate lower room scenes for Solo A-01 and Multiplayer A-02, including the restraint arm-wrestling table and chairs.
- Easy, Normal and Hard difficulty choices use three-star indicators.

## Singleplayer
- Choose a male or female Reagent.
- Choose Easy, Normal or Hard bot difficulty.
- Difficulty adjusts pointer speed, bot reaction interval, hit accuracy and pressure damage.
- The rotating timing pointer and colored skill-check zones remain the core mechanic.
- START TRIAL opens the existing solo duel.

## Multiplayer
- Choose a male or female Reagent.
- CREATE ROOM creates a private six-digit numeric room code displayed in six separate boxes.
- Use the share icon to send the code with the native share sheet where supported; otherwise it copies the code.
- JOIN ROOM lets the other player enter the invite code.
- The host can START MATCH only after the opponent connects. The guest sees WAITING FOR HOST.
- PeerJS Cloud brokers the WebRTC connection. Gameplay messages are sent peer-to-peer; they do not pass through PeerJS servers.
- There is no public room browser or random matchmaking. Room codes should only be shared with invited friends.
- Multiplayer requires internet access and the PeerJS Cloud signaling service. Some restrictive networks may still prevent direct WebRTC connectivity.

## Controls
Watch the rotating pointer and press once when it enters a colored target zone. Accurate timing builds a combo and applies pressure. Repeated holding does not improve the result.

## Update system
- `version.json` is the release source of truth.
- `update-manager.js` checks on launch and every 30 seconds.
- New versions show an update dialog. A manual update check is available in Settings.
- The service worker uses versioned caches and pre-caches the app shell, portraits and cell-table scenes.

## Test status
JavaScript syntax, HTML/JS DOM references, asset paths, version alignment, room-code rendering logic, room-flow controls and service-worker asset references are checked statically. Real iPhone visual testing and two-device multiplayer tests are still required.

## Version history
### 0.12.0
- Matched the supplied Singleplayer/Multiplayer screenshot composition more closely.
- Replaced the prior generic portraits with the exact male/female reference crops and separate paper labels.
- Added lower A-01/A-02 recreation-room scenes with visible restraint arm-wrestling tables and chairs.
- Added the CRT monitor detail, paper section tabs, boxed difficulty cards and large start buttons.
- Rebuilt the room code as six individual boxes with share/copy.
- Kept the host-start-after-opponent-connected rule and guest waiting state.
- Preserved the 0.11.0 backup branch.

### 0.11.0
- Rebuilt both mode screens around the supplied distressed Murkoff recreation-room references.
- Added worn-paper section labels, metal picture frames, warm selection glow, star-based difficulty and a restraint-table backdrop.
- Added male/female Reagent portraits.

### 0.10.0
- Simplified Singleplayer and Multiplayer, replaced manual offer/answer strings with a six-character private room code and direct peer-to-peer gameplay.

## Disclaimer
Unofficial fan project, not affiliated with Red Barrels. OUTLAST TRIALS and related names and characters are the property of their respective rights holders.
