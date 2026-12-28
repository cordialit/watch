# WATCH — Die Welt. Jetzt.

Eigenständige Weltzeit-Webseite mit dreh- und zoombarem Globus, Live-Zeiten für alle vom Browser unterstützten IANA-Zeitzonen und zahlreichen Referenzstädten.

## Funktionen

- Globus mit Maus, Touch oder Pfeiltasten drehen; Zoom und Pinch-Zoom
- Tag-/Nacht-Darstellung und optionale automatische Drehung
- Durchsuchbares IANA-Zeitzonenverzeichnis und kopierbare Zeitzonen-Links
- Ungefähre Sonnenaufgangs- und Untergangszeiten für die ausgewählte Referenzstadt, einschließlich Polarnacht und Mitternachtssonne
- Umschaltbare Neujahrsansicht: Countdown, Zahl der Zeitzonen im neuen Jahr und goldene, mitwandernde schematische Datumsgrenze
- Responsives Layout ohne Anmeldung oder eigenes Tracking

## Lokal starten

Kein Build-Schritt nötig. `index.html` öffnen oder im Projektverzeichnis:

```sh
python3 -m http.server 8000
```

Danach <http://localhost:8000> öffnen.

## GitHub Pages

In den Repository-Einstellungen unter **Pages** als Quelle **Deploy from a branch**, Branch **main** und Ordner **/ (root)** wählen.

Zeiten und Zeitzonen stammen aus der `Intl`-API des Browsers. Sonnenzeiten verwenden eine NOAA-Näherung. Landkonturen und die goldene Neujahrslinie sind bewusst schematisch; die Zuordnung der einzelnen Zeitzonen und Städte zum neuen Jahr wird dagegen mit den IANA-Daten berechnet.

## Version 2026.12.28-10

Die Suche berücksichtigt Referenzstädte und alternative Zeitzonennamen. Die Liste enthält UTC−12 (Etc/GMT+12) für den vollständigen Jahreswechsel. Die Anzahl hängt von den Zeitzonendaten des Browsers ab.

Unter **Neujahr → Feuerwerk testen** startet eine kurze Probe, ohne die Uhr oder den Zähler zu verstellen. Bei reduzierter Bewegung ist sie deaktiviert.

D3 und Natural Earth werden über jsDelivr geladen. Ohne diese Dienste bleiben grobe Konturen verfügbar. Open-Meteo erhält für das Wetter die Koordinaten der Referenzstädte. Browser stellen dabei direkte Verbindungen zu den Anbietern her. Sortierung, Drehmodus und Referenzstadt werden lokal gespeichert.

## Regressionstests

Im Stammverzeichnis mit Node.js 24 `node tests/regression.cjs` ausführen. Die Tests simulieren DOM, Netzwerk und Uhr. Rendering, Gesten und Live-Wetter erfordern zusätzlich einen Browser.

## Silvesterstudio · 2026.12.28-13

Neujahr → Generalprobe öffnet den Simulator. Alle Eingaben sind UTC. Sprungmarken starten 15 Sekunden vor dem Jahreswechsel der Stadt. Während der Simulation zeigt die Leiste die Testzeit. Live beendet sie. Die Weltreise dauert bei 60× rund 26 Minuten. Wetter bleibt im Test ausgeblendet. TV-Modus nutzt nach Möglichkeit Vollbild und eine Bildschirmsperre gegen Standby. Über Regie lässt sich die Simulation dort ebenfalls öffnen.

## Kameramodus · 2026.12.28-16

Unter Neujahr → Generalprobe oder TV-Modus → Regie wird die Wahl sofort lokal gespeichert. Silvester folgt ausschließlich den Jahreswechseln. Weltreise wechselt im TV-Modus alle 18 Sekunden die Stadt, mit Vorrang für die Jahreswechsel. Freie Ansicht lässt die Kamera an der gewählten Stelle. Der 26-Minuten-Zeitraffer ist unabhängig von der Kamera.

### Globus · 2026.12.28-17

Die Beleuchtung ist eine stilisierte Darstellung, kein Satellitenbild. Der Goldschimmer bleibt während der Neujahrsansicht bis zum Wechsel des Zieljahres sichtbar. Das Raster in terrain.js kombiniert [Natural Earth](https://www.naturalearthdata.com/) Land 1:50m und Zeitzonen 1:10m in 0,5°-Zellen. Wo sich mehrere Ortszeiten ein Kartenfeature teilen, wird der nächstgelegene IANA-Referenzort dieses Features verwendet. Bei kleinen Inseln, regionalen Zeitänderungen und Grenzverläufen sind Abweichungen möglich. Für die Zähler und Stadtmarkierungen gelten weiterhin die jeweiligen Browser-Zeitzonen.

### Binnenkonturen · 2026.12.28-20

Die Goldfläche nutzt mit D3 und Path2D Vektorkonturen aus Natural Earth (Zeitzonen 1:10m, Abtastung 1/16 Grad, vereinfacht). In gemeinsamen Kartenregionen dient der nächstgelegene IANA-Referenzort zur Zuordnung. Die Konturen bleiben eine Annäherung. Das frühere Raster dient als Rückfalloption.
