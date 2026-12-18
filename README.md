# HNO erklärt

Ein Browser-Tool, mit dem HNO-Ärztinnen und -Ärzte Patienten zeigen, was bei ihrer Erkrankung und ihrem Eingriff passiert:
ein 3D-Kopf aus einzeln benannten Strukturen, fünf animierte Standardeingriffe, freie Texteingabe, Patienten- und
Fachsprache, fünf Sprachen und Vorlesen. Proof of Concept, kein Medizinprodukt.

## Starten

Die App ist eine statische Seite ohne Build-Schritt. Lokal reicht ein beliebiger Webserver im Projektordner:

```sh
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

Direkt per Doppelklick auf `index.html` funktioniert es nicht, weil Browser ES-Module und das Modell nur über HTTP laden.

Für die Website genügt es, den Ordner (ohne `scripts/` und `proxy/`) als Unterordner, z. B. `hno/`, in das Website-Repo
zu kopieren. Alle Pfade sind relativ.

## Was der Prototyp kann

- **3D-Kopf:** 245 echte anatomische Strukturen (Knochen, Muskeln, Nase, Rachen, Kehlkopf, Auge) aus BodyParts3D, dazu
  vereinfachte Ergänzungen für Mittel- und Innenohr, Mandeln, Nebenhöhlen und Stimmlippen. Drehen, zoomen, antippen.
- **Freie Eingabe:** „Zeig mir den Kehldeckel“ fliegt zur Struktur, färbt sie ein und blendet den Rest aus.
- **Eingriffe:** Paukenröhrchen, Mandelentfernung, Nasenscheidewand, Nasennebenhöhlen, Stimmlippenpolyp. Je vier
  Schritte: Normalzustand, Erkrankung, Eingriff, danach. Ein Satz wie „Der Patient bekommt links ein Paukenröhrchen“
  startet die passende Animation.
- **Sprachebene:** Umschalter zwischen Patientensprache und Fachsprache (lateinische Nomenklatur).
- **Sprachen:** Deutsch, Englisch, Arabisch (rechts nach links), Ukrainisch, Russisch.
- **Vorlesen:** über die Sprachausgabe des Browsers, mit Stumm-Taste. Welche Stimmen es gibt, hängt vom Gerät ab.

## Mit und ohne KI

Ohne Zugang läuft alles oben Genannte lokal im Browser (Stichwort- und Namenssuche). Mit Claude-Zugang versteht die
Eingabe frei formulierte Sätze und erklärt jede Struktur in zwei bis drei Sätzen in der gewählten Sprache und
Sprachebene. Der API-Schlüssel liegt dabei nie im Browser, sondern in einem Cloudflare Worker. Einrichtung:
[proxy/ANLEITUNG.md](proxy/ANLEITUNG.md).

## Datenschutz

Die App speichert keine Patientendaten. Im Browser bleiben nur Sprache, Sprachebene, Stumm-Einstellung und der
Demo-Code. Mit KI-Zugang wird der eingegebene Satz an die Anthropic-API geschickt, deshalb steht in der App der Hinweis,
keine Patientendaten einzugeben.

## Grenzen

- Mittel- und Innenohr, Mandeln, Nebenhöhlen, Stimmlippen und die Nasenscheidewand in der Animation sind vereinfacht
  modelliert (in der App als „Vereinfachte Darstellung“ markiert). Lage und Größe folgen der Anatomie, die Form nicht
  im Detail.
- Im Datensatz fehlen Kau- und mimische Muskulatur, Schilddrüse, Ohrspeicheldrüse, Gefäße und Nerven.
- Die medizinischen Texte sind allgemein gehalten und nicht fachlich geprüft. Vor einem echten Einsatz müssen sie von
  HNO-Fachleuten und die Übersetzungen von Muttersprachlern gegengelesen werden.
- Die KI-Anbindung ist gegen eine Attrappe der API getestet, nicht gegen die echte API (dafür fehlte ein Schlüssel).

## Aufbau

| Pfad | Inhalt |
|---|---|
| `index.html`, `css/app.css` | Oberfläche |
| `js/viewer.js` | 3D-Ansicht, Sichtbarkeit, Kameraflüge, Anklicken |
| `js/extras.js` | vereinfachte Ergänzungen (Ohr, Mandeln, Nebenhöhlen, Stimmlippen) |
| `js/procedures.js`, `js/texts.js` | Animationen der fünf Eingriffe und ihre Texte |
| `js/names.js`, `js/i18n.js` | Strukturnamen und Oberflächentexte in fünf Sprachen |
| `js/intent.js`, `js/claude.js`, `js/config.js` | Freitext-Erkennung, Claude-Anbindung, Einstellungen |
| `js/tts.js` | Vorlesen |
| `models/` | Kopfmodell (3,8 MB), erzeugt mit `scripts/build-head.mjs` |
| `proxy/` | Cloudflare Worker und Anleitung |
| `vendor/` | three.js und Anthropic-SDK (jeweils MIT-Lizenz) |

## Lizenzen

Anatomiedaten: BodyParts3D, © The Database Center for Life Science, CC BY 4.0. Details in
[ATTRIBUTION.md](ATTRIBUTION.md).
