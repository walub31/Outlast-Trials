# OUTLAST TRIALS — SLEEP ROOM ARM WRESTLING

Unofficial fan-made mobile arm-wrestling game inspired by the Murkoff Sleep Room.

**Version:** 0.4.2  
**Platforms:** HTML5 / PWA · iPhone · Android · Desktop browsers  
**Language:** English  
**Orientation:** Portrait only

## Main menu
- Portrait-first cinematic Sleep Room artwork.
- Main navigation: Play Solo, Multiplayer, Characters and Settings.
- Six-character horizontal portrait carousel, designed for touch scrolling.
- Reduced-motion setting stored locally on the device.

## Game modes
- Solo Therapy: five timing rounds against a selected Prime Asset.
- Online Duel: direct 1v1 match using a WebRTC data channel and manually exchanged room codes.

## Controls
Tap when the needle enters the green zone. More accurate timing yields more force. Perfect and strong hits build a combo. The five-round total determines the winner.

## Online connection
This GitHub Pages app does not have a backend or central matchmaking server. Players exchange a WebRTC offer/answer room code manually. Gameplay data is sent over a peer-to-peer data channel. A public STUN service is used; some carrier, router or corporate networks may still require a TURN relay. A hosted signalling service and TURN server would be the next step for smooth public matchmaking.

## Update system
- `version.json` is the release source of truth.
- `update-manager.js` checks on launch and every 30 seconds.
- New versions show an update dialog.
- The service worker uses versioned caches and pre-caches the app shell and all local art.

## Test status
JavaScript syntax, menu button references, roster element references, local asset paths, PWA manifest values and version alignment are checked statically. A full live visual pass and device interaction test on iOS Safari and Android Chrome are still required.

## Version history
### 0.4.2
- Recompressed the portrait menu background to a verified mobile-sized WebP.
- Verified menu backdrop and Mother Gooseberry portrait binary assets.
- Refreshed the service-worker cache.

### 0.4.1
- Corrected the menu background and Mother Gooseberry WebP uploads.
- Advanced the service-worker cache and update version to refresh installed web apps.

### 0.4.0
- New portrait-first cinematic main menu based on the approved reference direction
- New arm-wrestling scene artwork and matching Gooseberry portrait
- Play Solo, Multiplayer, Characters and Settings navigation
- Swipeable character portrait carousel
- Persistent reduced-motion option

### 0.3.0
- English UI and game messages
- Realistic fan-art character portraits for selected Prime Assets
- Layered SVG arm-wrestling rig with opponent pressure and impact animation

### 0.2.3
- Arena impact reference and version labels fixed

### 0.2.2
- Guest WebRTC connection flow corrected

### 0.2.1
- Arena layering and background behaviour polished

### 0.2.0
- Sleep Room redesign, character art and WebRTC 1v1 mode
- Automatic update checks

## Disclaimer
Unofficial fan project, not affiliated with Red Barrels. OUTLAST TRIALS and all related names and characters are the property of their respective rights holders.
