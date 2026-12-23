# OUTLAST TRIALS — ARM WRESTLING

Unofficial fan-made portrait arm-wrestling game inspired by the Murkoff Sleep Room.

**Version:** 0.8.1  
**Platforms:** HTML5 / PWA · iPhone · Android  
**Language:** English  
**Orientation:** Portrait only  
**Audio:** Disabled — no sound playback is implemented.

## Main menu
- Portrait title screen based on the supplied reference.
- Original gritty arm-wrestling artwork fills the screen.
- OUTLAST TRIALS branding at upper left and MURKOFF CORPORATION at upper right.
- Three simple menu entries: Singleplayer, Multiplayer and Settings. Singleplayer opens the opponent picker directly; Multiplayer opens the room setup directly.
- Centered vertical title and three central menu buttons, with version and a short fan-project notice in the footer.
- High-resolution portrait main-menu artwork; no pinch-to-zoom; portrait only.
- Settings contains the update check, reduced-motion control and short fan-project notice.

## Game modes
- Solo Therapy: choose one of six Prime Assets from Singleplayer, then arm-wrestle as the Reagent against that opponent.
- Online Duel: choose a fighter in Multiplayer, then create a room or join by code for a direct 1v1 WebRTC match.

## Controls
Watch the rotating pointer and press when it enters a colored target zone. Accurate timing builds a combo and applies pressure; missing a zone resets the combo.

## Online connection
This GitHub Pages app does not have a central backend or public matchmaking server. Players exchange a WebRTC offer/answer room code manually. Gameplay data is sent over a peer-to-peer data channel. Some networks may require a TURN relay.

## Update system
- `version.json` is the release source of truth.
- `update-manager.js` checks on launch and every 30 seconds.
- New versions show an update dialog. A manual update check is available in Settings.
- The service worker uses versioned caches and pre-caches the app shell and local artwork.

## Test status
JavaScript syntax, menu button references, screen IDs, version alignment, portrait manifest setting and cached local asset paths are checked statically. Device-level visual testing on iOS Safari and Android Chrome is still required.

## Version history
### 0.8.1
- Renamed Play to Singleplayer so Singleplayer and Multiplayer are separate, direct choices in the main menu.
- Both entries retain their existing dedicated setup screens; Settings remains a separate menu option.

### 0.8.0
- Replaced continuous button holding with an Outlast Trials-inspired rotating timing wheel and colored skill-check zones.
- Accurate presses build combo and pressure; red/white zones award stronger hits, pointer speed increases with combo, and misses reset combo.
- Solo opponents counter with timed automatic hits; multiplayer exchanges hit results through WebRTC.

### 0.7.0
- Main menu now contains Play, Multiplayer and Settings; the standalone Characters button has been removed.
- Play now opens a Prime Asset opponent picker and starts a solo match as the Reagent against the selected Outlast Trials subject.
- Multiplayer now includes fighter selection before creating a room or joining with a room code.
- Retained direct WebRTC host/guest signaling, manual offer/answer code exchange and host-controlled match start.
- Restored the arena's character and portrait binding and synchronized the runtime/update/cache version to 0.7.0.

### 0.6.5
- Removed the highlighted Play-button treatment so all main-menu buttons use the same visual style.

### 0.6.4
- Removed the last inherited hanging-drip silhouettes from the title plate; the blood treatment is now flat splatter and stain marks only.
- Removed the TM mark from the displayed wordmark and app metadata.
- Centered OUTLAST / TRIALS as one coherent title group.
- Replaced the previous drip detail with restrained irregular blood stains and fine splatter on the ARM WRESTLING plaque.
- Added a subtle dried-blood treatment to the ARM WRESTLING title plate while keeping the text readable.
- Added the centered divider, version and fan-project copyright footer to Settings, matching the supplied reference.
- Simplified Settings to one compact Check for Updates row with the current version and live status; removed the duplicate version panel.
- Removed generic Settings helper text and added installed/latest version fields with a centered live update status, matching the Solitaire update-check flow.
- Fixed Update Now with an app-scoped cache purge and a unique cache-busting reload URL.
- Service worker now uses network-first for HTML/CSS/JS and keeps cached offline fallbacks.
- Precache only essential app files; optional artwork no longer blocks service-worker installation.
- Centered version and copyright together in the footer.
- Removed THE from the title wordmark; branding now reads OUTLAST / TRIALS.
- Restyled the footer copyright in the muted, uppercase, widely tracked style of the Zen Idle reference, with version left and copyright right.
- Corrected the six artwork parts to binary AVIF data; browser now combines their ArrayBuffers into a validated image.
- Kept the Settings update check and minimal footer (version left, fan-project notice right).
- Moved CHECK FOR UPDATES to Settings.
- Simplified the menu footer: version left, short fan-project notice right.
- Replaced the damaged background payload with a validated 640 × 1352 AVIF asset.
- Centered vertical title stack and clean portrait main-menu layout.
- High-resolution 640 × 1352 menu artwork displayed without cropping.
- Zen Idle-style copyright footer, version number and manual update-check button.
- iOS gesture zoom disabled; portrait-only behaviour retained.
- Replaced the title-screen background with a full-screen portrait arm-wrestling scene focused on the two fighters and Murkoff table.
- Restyled the main menu to follow the supplied reference while leaving multiplayer and other screens separate.
- Corrected the menu backdrop upload to use the verified WebP asset.
- Main menu composition aligned to the supplied portrait reference.
- Removed the download icon from the menu.
- Copyright and fan-project notice added to Settings.
- Portrait-only layout blocker and install-manifest orientation.
- English-only UI; no sound playback.

### 0.5.0
- Main menu rebuilt with full-screen art and four menu buttons.
- Character selection moved to a dedicated Characters screen.
- Multiplayer setup moved to a dedicated Multiplayer screen.
- Timing minigame replaced by immediate hold-or-tap arm-wrestling.

### 0.4.2
- Recompressed the portrait menu background to a verified mobile-sized WebP.
- Verified menu backdrop and Mother Gooseberry portrait binary assets.
- Refreshed the service-worker cache.

### 0.4.1
- Corrected the menu background and Mother Gooseberry WebP uploads.
- Advanced the service-worker cache and update version to refresh existing installed web apps.

### 0.4.0
- Portrait-first cinematic main menu and character portrait carousel.
- Play Solo, Multiplayer, Characters and Settings navigation.

### 0.3.0
- English-only UI and realistic fan-art character portraits.
- Layered SVG arm rig and arena movement effects.

## Disclaimer
Unofficial fan project, not affiliated with Red Barrels. OUTLAST TRIALS and related names and characters are the property of their respective rights holders.
