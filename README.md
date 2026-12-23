# OUTLAST TRIALS — REAGENT ARM WRESTLING

Unofficial fan-made portrait arm-wrestling game inspired by the Murkoff recreation cells.

**Version:** 0.9.0  
**Platforms:** HTML5 / PWA · iPhone · Android  
**Language:** English  
**Orientation:** Portrait only  
**Audio:** Disabled — no sound playback is implemented.

## Main menu
- The existing portrait main menu and its visual composition are retained.
- SINGLEPLAYER, MULTIPLAYER and SETTINGS remain the three direct menu entries.
- Main-menu artwork, typography, placement and navigation are unchanged.

## Game concept
- Reagent vs Reagent only. Prime Asset characters and their selection flow have been removed.
- Choose the male or female Reagent model. Both models use the same Murkoff-issued worn uniform, restraint hood and identification plate.
- The match takes place in a dark Murkoff cellblock recreation area.
- The rotating timing pointer and colored skill-check zones remain the core mechanic. Accurate presses build combo and apply pressure; misses reset the combo.

## Singleplayer
- Fight a Murkoff training Reagent bot.
- Choose Easy, Normal or Hard before entering the cell.
- Difficulty changes pointer speed, bot reaction interval, hit accuracy and pressure damage.
- Hard is designed to be demanding and punishes missed timing windows.

## Multiplayer
- One player hosts and one player joins for a direct 1 vs 1 duel.
- Each player chooses their Reagent appearance and callsign.
- The selected gender and player name are exchanged over the existing WebRTC data channel.
- Room setup continues to use manual offer/answer code exchange. There is no public matchmaking server or central backend.

## Controls
Watch the rotating pointer and press once when it enters a colored target zone. Accurate timing builds a combo and applies pressure. Repeated holding does not improve the result.

## Update system
- `version.json` is the release source of truth.
- `update-manager.js` checks on launch and every 30 seconds.
- New versions show an update dialog. A manual update check is available in Settings.
- The service worker uses versioned caches and pre-caches the app shell.

## Test status
JavaScript syntax, menu and screen references, Reagent assets, version alignment and static gameplay rules are checked before release. Real browser, iPhone and two-device multiplayer tests are still required.

## Version history
### 0.9.0
- Rebuilt the game as Reagent vs Reagent; removed Prime Asset characters and opponent selection.
- Added male and female Reagent models.
- Added Easy, Normal and Hard Singleplayer bot profiles with different timing speed, reactions, accuracy and pressure damage.
- Reworked Multiplayer as a direct Reagent 1 vs 1 duel and synchronized player appearance/callsign.
- Replaced the recreation-room backdrop with a Murkoff cellblock environment.
- Kept the main menu composition unchanged.

### 0.8.1
- Renamed Play to Singleplayer so Singleplayer and Multiplayer are separate, direct choices in the main menu.
- Both entries retain their existing dedicated setup screens; Settings remains a separate menu option.

### 0.8.0
- Replaced continuous hold/tap arm-wrestling with a rotating timing skill-check wheel.
- Accurate presses build combo and pressure; red/white zones award stronger hits, pointer speed increases with combo, and misses reset combo.
- Multiplayer exchanges timed hit results through WebRTC.

## Disclaimer
Unofficial fan project, not affiliated with Red Barrels. OUTLAST TRIALS and related names and characters are the property of their respective rights holders.
