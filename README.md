# WATCH — Die Welt. Jetzt.

Eine eigenständige Weltzeit-Webseite mit einem drehbaren Globus. Sie zeigt die aktuelle Ortszeit für alle vom Browser unterstützten IANA-Zeitzonen und markiert zahlreiche Referenzstädte auf der Weltkugel.

## Funktionen

- Globus mit Maus, Touch oder Pfeiltasten drehen
- Zoom per Mausrad oder über die Plus-/Minus-Schaltflächen
- Optionale automatische Drehung
- Tag-/Nacht-Darstellung anhand der ungefähren Sonnenposition
- Live-Uhr in UTC, in der eigenen Zeitzone und in der ausgewählten Zeitzone
- Durchsuchbares Verzeichnis aller unterstützten IANA-Zeitzonen
- Auswahl über das Verzeichnis oder durch Anklicken einer Stadt auf dem Globus
- Kopierbarer Link zur ausgewählten Zeitzone (`#zone=...`)
- Responsives Layout ohne externe Bibliotheken, Konten oder Tracking

## Lokal starten

Es ist kein Build-Schritt nötig. Öffne `index.html` direkt im Browser oder starte im Projektverzeichnis einen statischen Server:

```sh
python3 -m http.server 8000
```

Danach <http://localhost:8000> öffnen.

## Auf GitHub Pages veröffentlichen

1. In den Repository-Einstellungen **Pages** öffnen.
2. Unter **Build and deployment** als Quelle **Deploy from a branch** wählen.
3. Branch **main** und Ordner **/ (root)** auswählen und speichern.

Die Zeiten und Zeitzonendaten kommen aus der internationalen `Intl`-API des jeweiligen Browsers. Die Konturdaten des Globus sind bewusst vereinfacht; die Seite ist eine Weltzeit-Ansicht, keine kartografisch präzise Landkarte.
