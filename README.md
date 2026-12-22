# OUTLAST TRIALS — SLEEP ROOM ARM WRESTLING

Unofficial fan-made portrait arm-wrestling game inspired by the Murkoff Sleep Room.

**Version:** 0.5.0  
**Platforms:** HTML5 / PWA · iPhone · Android · Desktop browsers  
**Language:** English  
**Orientation:** Portrait only

## Main menu and navigation
- Full-screen portrait arm-wrestling artwork and Outlast Trials / Murkoff-style branding.
- Four main menu entries: Play, Multiplayer, Characters and Settings.
- Character selection appears only after opening Characters.
- Multiplayer room setup has its own screen.

## Arm-wrestling gameplay
- Solo Therapy is a continuous arm-wrestling struggle, not a timing minigame.
- Press and hold PUSH to drive the arm, or tap repeatedly for quick force impulses.
- The opponent applies live counter-pressure based on character strength.
- The arm moves continuously while the struggle is active. The match ends immediately when one side is pinned.
- There is no manual Next Round button or timing dial.

## Multiplayer
- Direct 1v1 over a WebRTC data channel using manually exchanged room codes.
- The host relays live push-state and arm-balance updates to the other player.
- This GitHub Pages app does not have a central matchmaking/signalling backend. A public STUN service is used; some networks may require a TURN relay.

## Update system
- `version.json` is the release source of truth.
- `update-manager.js` checks on launch and every 30 seconds.
- New versions show an update dialog.
- The service worker uses versioned caches and pre-caches the app shell and all local art.

## Test status
JavaScript syntax, menu and screen references, event bindings, local asset paths, PWA manifest settings and version alignment are checked statically. Device-level gameplay, multi-device WebRTC behaviour and visual layout on iOS Safari still require a real-device test.

## Version history
### 0.5.0
- Main menu rebuilt to match the supplied portrait reference.
- Character selection moved to its own screen.
- Multiplayer setup moved to its own screen.
- Timing minigame replaced by immediate hold-or-tap arm-wrestling.
- Continuous arm movement, live opponent pressure and instant pin/result handling.
- PWA update version and cache synchronized.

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
