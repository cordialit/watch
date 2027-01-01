# WATCH — Die Welt. Jetzt.

Interaktive Weltuhr mit dreh- und zoombarem Globus, Live-Zeiten und einem Silvesterstudio mit TV-Modus.

**[WATCH öffnen](https://watch.csrh.de/)** · Aktuelle App-Version: **2026.12.31-38**

## Weltuhr

- Lokale Uhrzeit, UTC und Ortszeiten der vom Browser unterstützten IANA-Zeitzonen.
- Durchsuchbares Zeitzonenverzeichnis mit zahlreichen Referenzstädten und kopierbaren Links.
- Interaktiver Globus mit Tag-/Nacht-Darstellung, Zoom und den Drehmodi Echtzeit, Automatisch und Manuell.
- Ungefähre Sonnenaufgangs- und Untergangszeiten für Referenzstädte, einschließlich Polarnacht und Mitternachtssonne.
- Bedienung per Maus, Tastatur und Touch. Auf Smartphones wird der Globus im zentralen Bereich bedient; Wischen am linken oder rechten Rand scrollt die Seite.

## Silvester LIVE

Über **Silvester LIVE** lässt sich der weltweite Jahreswechsel von UTC+14 bis UTC−12 verfolgen.

- Fortschrittsanzeige der Zeitzonen, die das neue Jahr erreicht haben.
- Countdown bis Mitternacht (UTC) sowie eigenständiger Countdown bis zur nächsten Zeitzone.
- Goldene Mitternachtsgrenze, leuchtende Markierungen, goldene Landflächen und Feuerwerk.
- Regie zur Wahl des Kameramodus und der Feuerwerksdauer.

### TV-Modus

Der TV-Modus bietet eine großflächige Darstellung des Globus mit Ortszeit, Jahreswechselfortschritt und automatischen Kamerafahrten. Er passt sich an Hoch- und Querformat an und nutzt, sofern der Browser es unterstützt, Vollbild und die Bildschirm-Wake-Lock-Funktion.

In der Regie stehen drei Kameramodi zur Verfügung:

| Kameramodus | Verhalten |
| --- | --- |
| Silvester | Folgt den weltweiten Jahreswechseln. |
| Weltreise | Wechselt im TV-Modus etwa alle 18 Sekunden den Ort; Jahreswechsel haben Vorrang. |
| Freie Ansicht | Belässt die Kamera in der gewählten Ansicht. |

### Generalprobe und Simulation

Der separate Testmodus ist über den URL-Parameter `?test=1` erreichbar (auch bei lokalem Start). Unter **Silvester LIVE → Generalprobe** können ein UTC-Startzeitpunkt und ein Zeitfaktor gewählt werden. Sprungmarken für ausgewählte Städte beginnen 15 Sekunden vor deren Jahreswechsel. Die gesamte 26-stündige Weltreise dauert bei 60-facher Geschwindigkeit rund 26 Minuten.

Die Simulation ist deutlich als Test gekennzeichnet; sie verändert die angezeigten Uhren, nicht die tatsächliche Systemzeit. Über **Live** kehrt WATCH zur Echtzeit zurück. Besucherstatistik ist im Testmodus deaktiviert.

## Technik

WATCH ist eine statische Webanwendung aus HTML, CSS und JavaScript. Zeiten und Zeitzonen stammen aus der `Intl`-API des Browsers. Die Sonnenzeiten beruhen auf einer NOAA-Näherung.

Die Darstellung kombiniert geografische Daten von [Natural Earth](https://www.naturalearthdata.com/) (Public Domain) mit [D3](https://d3js.org/). Für detaillierte Landkonturen und Projektionen lädt der Browser Daten bzw. Bibliotheken über jsDelivr; vereinfachte lokale Geometrien dienen als Rückfalloption.

Landbeleuchtung, Mitternachtsgrenze und goldene Landflächen sind bewusst schematisch. Bei kleinen Inseln, regionalen Zeitänderungen und Grenzverläufen können geografische Abweichungen auftreten. Die Zeitberechnung, Zeitzonenzähler und Stadtmarkierungen verwenden die jeweiligen IANA-Zeitzonen des Browsers.

## Datenschutz

WATCH funktioniert ohne Anmeldung. Einstellungen wie Referenzstadt, Sortierung und Dreh- bzw. Kameramodus werden lokal im Browser gespeichert. Die freiwillige Besucherstatistik wird erst nach ausdrücklicher Zustimmung aktiviert; die Zustimmung kann jederzeit über **Besucherstatistik** widerrufen werden. Die Anwendung funktioniert auch ohne Zustimmung. Im Testmodus und beim lokalen Start bleibt die Besucherstatistik deaktiviert.

[Impressum](https://stats.csrh.de/impressum.php) · [Datenschutz](https://stats.csrh.de/datenschutz.php)

## Lokal starten

Ein Build-Schritt ist nicht erforderlich. Im Projektverzeichnis:

```sh
python3 -m http.server 8000
```

Danach [http://localhost:8000](http://localhost:8000) öffnen.

## Regressionstests

Im Stammverzeichnis mit Node.js (getestet mit Node.js 24):

```sh
node tests/regression.cjs
```

Die Tests simulieren DOM, Netzwerk und Uhr. Rendering, Gesten, Smartphone-Layouts und Vollbildbetrieb zusätzlich im Browser prüfen.

## GitHub Pages

Die Veröffentlichung erfolgt über GitHub Pages aus dem Branch `main` (Ordner `/ (root)`). Die öffentliche Anwendung ist unter [watch.csrh.de](https://watch.csrh.de/) erreichbar.

---

Ein kostenloses Projekt von EDV-Service-Schmidt.
