# OUTLAST TRIALS — SLEEP ROOM ARM WRESTLING

Ein inoffizielles Fanprojekt für ein eigenständiges Armdrück-Spiel im Look eines düsteren, industriellen Murkoff-Sleep-Rooms.

**Version:** 0.2.3  
**Plattform:** HTML5 / PWA · iPhone · Android · Desktop-Browser  
**Sprache:** Deutsch · **Ausrichtung:** Hochkant

## Spielmodi
- Solo Therapy: fünf Timing-Runden gegen einen auswählbaren Prime Asset.
- Online Duel: direktes 1-gegen-1-Duell mit einem zweiten Spieler über WebRTC DataChannel.

## Online-Verbindung
Diese GitHub-Pages-Web-App hat keinen eigenen Backend- oder Matchmaking-Server. Die Verbindung wird daher direkt zwischen zwei Browsern aufgebaut. Der Host erstellt einen Raumcode (WebRTC Offer), sendet ihn an den Gast. Der Gast erzeugt einen Antwortcode (WebRTC Answer) und sendet diesen zurück. Danach laufen die Spieldaten über einen direkten DataChannel.

Es wird ein öffentlicher STUN-Dienst zur NAT-Erkennung verwendet. Ohne TURN-Server können bestimmte Router-, Mobilfunk- oder Unternehmensnetzwerke direkte P2P-Verbindungen verhindern. Der Code ist ein Verbindungsangebot, kein Zugangspasswort. Teile ihn nur mit deinem Mitspieler.

## Charaktere
Die sechs Charakterdarstellungen sind neu erstellte, vektorbasierte Fan-Illustrationen. Es werden keine extrahierten Original-3D-Modelle, Texturen oder Audiodateien aus dem Originalspiel ausgeliefert.
- Sergeant Leland Coyle
- Mother Gooseberry
- Franco Barbi
- Otto & Arora Kress
- Liliya Bogomolova
- Prescott Whitehorn

## Spielmechanik
Der Zeiger läuft durch einen kreisförmigen Timing-Ring. Der Trefferbereich ist grün markiert. Perfekte Treffer erzeugen mehr Kraft und bauen eine Kombo auf. In Online-Duellen erhält jeder Spieler denselben Startwinkel, Zielbereich und Startzeitpunkt; die Trefferpunkte werden über den Datenkanal ausgetauscht.

## Update-System
- version.json ist die zentrale Versionsquelle.
- update-manager.js prüft alle 30 Sekunden und beim Laden auf neuere Versionen.
- Bei einer neuen Version erscheint ein Dialog.
- Der Service Worker verwendet versionierte Cache-Namen und aktiviert die neue App-Shell.

## Technische Grenzen / Teststatus
Der Code implementiert WebRTC-P2P ohne zentralen Signalisierungs-, Lobby- oder TURN-Server. Verbindungserfolg hängt deshalb von den Netzwerken beider Spieler ab. Für öffentliche Nutzung wäre ein kleiner Signalisierungsserver plus TURN-Relay robuster.

Vor einem Release sind Browser-/Gerätetests auf iOS Safari, Android Chrome und Desktop sowie Tests mit zwei separaten Geräten/Netzwerken erforderlich. Ein erfolgreicher GitHub-Commit ist kein Ersatz für diese Tests.

## Versionshistorie
### 0.2.3 — 22.12.2026
- Trefferimpuls-Element korrekt mit ID versehen

### 0.2.2 — 22.12.2026
- Gast-Verbindungsablauf nach der WebRTC-Angebotsannahme korrigiert

### 0.2.1 — 22.12.2026
- Arena-Layering, Reagent-Avatar und Online-Hintergrundverhalten korrigiert
- Charakterauswahl wird mit Peer synchronisiert

### 0.2.0 — 22.12.2026
- Sleep-Room-Redesign, Charakterillustrationen und Animationen
- Direkter 1-gegen-1-WebRTC-Modus
- Automatische Update-Prüfung und Update-Dialog

### 0.1.1 — 22.12.2026
- Timing-Fenster und Trefferbewertung abgeglichen
- Hintergrundpause repariert

### 0.1.0 — 22.12.2026
- Erstes Solo-Grundgerüst

## Hinweis
Inoffizielles Fanprojekt, nicht mit Red Barrels verbunden. OUTLAST TRIALS, seine Figuren und die zugehörigen Marken sind Eigentum ihrer jeweiligen Rechteinhaber.
