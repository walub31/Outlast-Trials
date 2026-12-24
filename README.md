# OUTLAST TRIALS — REAGENT ARM WRESTLING

Unofficial fan-made portrait arm-wrestling game inspired by the Murkoff recreation room.

**Version:** 0.13.23  
**Platforms:** HTML5 / PWA · iPhone · Android  
**Language:** English  
**Orientation:** Portrait only  
**Audio:** Disabled — no sound playback is implemented.

## Visual direction — 0.13.23
- Replaces the default app icon with the exact user-provided arm-wrestling artwork for the browser tab, PWA install and iPhone Home Screen.
- Retains the male/female Reagent portraits from the supplied reference.
- Removes the decorative CRT/vent icon from the selection screens.
- Fixes the six-digit room-code display with six equal-width cells.
- Rebuilds the match screen around a restrained cell feed, the two Reagents, arm-control meter and touch-friendly drive controls.

## New game mechanics
### Moving hold-and-release window
- The green release band now moves continuously while the player is charging; its position and width also vary slightly.
- The game scores the exact green-band position visible at the moment of release, so a memorised fixed charge value no longer works.
- EASY uses a wider, slower moving band; NORMAL narrows and accelerates it; HARD uses a very narrow, fast-moving band with a stronger drift.

### Hold and release
- Press and hold **HOLD TO DRIVE** to build force.
- Release inside the highlighted green band for a clean, strong push.
- Releasing too early creates a weak push; holding too long causes overstrain and can move the match backwards.
- Stamina drains when pushing and slowly recovers while resting. Low stamina reduces the strength of the next drive.

### Solo counter attacks
- The Murkoff training Reagent periodically telegraphs a counter attack.
- When **COUNTER THE RIVAL** appears, tap it before the countdown expires.
- A successful counter turns the attack into an advantage. Missing the window lets the bot push your arm towards the pin.
- EASY, NORMAL and HARD adjust the release window, bot cadence, counter time and bot pressure.

### Multiplayer
- Players set a callsign before creating or joining a room; the name is remembered on the device and shown in the lobby and match.
- The lobby shows Player 01 (host) and Player 02 (guest), their Reagent portraits, names and readiness states.
- Player 02 must confirm Ready before Player 01 can start the duel; the host then starts the match for both players.
- Both players use the same hold/release drive mechanic and the same Normal release-window profile for a fair duel; solo bot difficulty remains separate.
- Private room joining retries short-lived room lookup/WebRTC negotiation failures a limited number of times, then displays a clear error instead of waiting forever. Host-side peer-level WebRTC errors also release the pending slot.
- A 20-second connection watchdog releases stalled attempts so the host can accept a fresh join.
- PeerJS Cloud is used for signaling. The game uses Google STUN for direct ICE and supports TURN relay credentials imported locally in Settings.
- No-account test path: open https://rstream.io/tools/turn-server, press Generate, download the JSON credentials file, then use Settings → Network Relay → Load Downloaded JSON File → Save / Activate Relay on each phone. These public evaluation credentials expire after about one hour; this implementation conservatively expires them 45 minutes after import. They are intended for short tests, not permanent public production. Share the downloaded file privately between the two devices; never commit TURN credentials to the public repository.
- An optional HTTPS credential endpoint is still supported for users who already have one.
- The guest sends drive power to the host; the host remains authoritative for shared arm position and win/loss.
- The host starts the match only after the guest is connected.
- Private six-digit numeric room codes remain supported through PeerJS Cloud signaling. Gameplay messages are peer-to-peer.
- Multiplayer requires internet access; restrictive networks may still prevent direct WebRTC connectivity.
- Bot counter attacks are exclusive to Singleplayer; Multiplayer is Reagent versus Reagent.

## Controls
- Hold the large drive button to charge.
- Release in the green band to push.
- In Singleplayer, tap COUNTER THE RIVAL during the warning window.
- Touch, mouse and pointer input are supported by the hold button.

## Update system
- `version.json` is the release source of truth.
- `update-manager.js` checks on launch and every 30 seconds.
- New versions show an update dialog; a manual update check is available in Settings.
- The service worker uses versioned caches and pre-caches the app shell and all game images.

## Test status
JavaScript syntax, HTML/JS DOM references, room-code grid markup, pressure scoring logic, solo bot-counter logic, multiplayer drive-message validation, asset paths, version alignment and service-worker asset references are checked statically/simulated. JavaScript syntax, lobby state flow and the arm-control scoring path have been checked locally. Peer-level host WebRTC error cleanup and TURN credential parsing are checked locally/simulated. No-account TURN JSON parsing, expiry handling and host peer-level WebRTC cleanup are checked locally/simulated. A real iPhone test using freshly generated credentials and two-device multiplayer test are still required; no successful live peer-to-peer session is claimed from local simulation.

## Version history
### 0.13.23
- Removed the Easterman image and all related CRT overlay effects; the original television screen is restored.

### 0.13.11
- Reduced the Easterman picture to the exact inner CRT-glass proportions, centered it and kept the original monitor bezel visible around all four sides.
- Removed the too-wide placement that caused the overlay to cover the monitor contour; kept only a subtle rounded glass edge, scanlines and restrained flicker.

### 0.13.10
- Rebuilt the Easterman monitor WebP from the actual uploaded JPEG and removed the camera-search badge.
- Positioned it inside the inner CRT glass area using the unchanged menu screenshot as reference; removed the overlay frame/shadow so the original TV bezel remains visible.

### 0.13.9
- Replaced the incorrect monitor image with the actual user-uploaded JPEG source, cropped to remove the phone camera-search badge while retaining the whole seated figure, cigarette, hands and desk.
- Added the cropped 568×400 WebP image as a real asset and placed it directly in the TV glass area with correct proportions.
- Added monochrome phosphor tint, scanlines, glow, vignette and restrained flicker; removed the former SVG portrait layering and polygon clip path.

### 0.13.8
- Replaced the prior generated portrait with the exact source silhouette-at-desk photo supplied by the user.
- Cropped it to the CRT's 1.42:1 aperture, preserving the head, torso, glowing cigarette and hands and removing the phone camera-search overlay.
- Added green CRT tint, scanlines, grain, vignette and stronger intermittent flicker.

### 0.13.7
- Replaced the prior monitor portrait with the exact user-supplied silhouette image, centered and cropped to the CRT's 16:9 display.
- Increased the intermittent CRT flicker and preserved the green surveillance treatment and scanlines.

### 0.13.6
- Replaced the previous invented Easterman likeness with the user's own backlit desk reference crop in the main-menu CRT.
- Repositioned and sized the feed to align with the television in the background art; kept scanlines, green monochrome treatment and restrained flicker.

### 0.13.5
- Added a monochrome Dr. Easterman-inspired surveillance portrait to the main-menu CRT, including scanlines and subtle flicker.

### 0.13.4
- Removed the main-menu button icons and centered the Singleplayer, Multiplayer and Settings labels.

### 0.13.3
- Improved the six-digit room-code input with a clearer placeholder, numeric keypad and more legible typography.

### 0.13.2
- Removed the oval lamp decoration above the Murkoff header on the Singleplayer and Multiplayer screens.

### 0.13.1
- Added the Last Move status row required by the revised match UI.

### 0.13.0
- Fixed six-digit room code stacking in Multiplayer.
- Removed the CRT/vent decoration from Reagent selection screens.
- Replaced the spin wheel with hold-and-release pressure, stamina and overstrain.
- Added telegraphed bot attacks and timed counters in Singleplayer.
- Rebuilt the match screen and arm-control UI while retaining Reagent portrait art.
- Updated Multiplayer to use the same drive mechanic and host-authoritative arm control.

### 0.12.0
- Matched the supplied Singleplayer/Multiplayer screenshot composition more closely.
- Replaced generic portraits with male/female reference crops and separate paper labels.
- Added lower A-01/A-02 cell scenes with visible restraint arm-wrestling tables.
- Added six separate numeric room-code boxes and native share.

### 0.11.0
- Rebuilt the mode screens around distressed Murkoff recreation-room references.
- Added aged-paper labels, warm selection glow and a cell backdrop.

### 0.10.0
- Simplified Singleplayer and Multiplayer and replaced manual offer/answer strings with a private room code.

## Disclaimer
Unofficial fan project, not affiliated with Red Barrels. OUTLAST TRIALS and related names and characters are the property of their respective rights holders.
