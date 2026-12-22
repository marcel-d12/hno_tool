# Quellen und Lizenzen

## Anatomiedaten

BodyParts3D, © The Database Center for Life Science (DBCLS), lizenziert unter
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- Datensatz: BodyParts3D 4.0, https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- Lizenz: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
- Publikation: Mitsuhashi et al. (2009), BodyParts3D: 3D structure database for anatomical concepts.
  https://doi.org/10.1093/nar/gkn613

Die Netze stammen aus der bereits vereinfachten Fassung des Projekts
[human-atlas](https://github.com/ashemag/human-atlas) (Achsen und Einheiten umgerechnet, Geometrie vereinfacht).

Änderungen für dieses Projekt (`scripts/build-head.mjs`): Auswahl der Strukturen von Kopf und Hals, Schnitt am
Halsansatz mit geschlossenen Schnittkanten, Haut, Lippen und Ohrmuschel zweimal nach Loop unterteilt, berechneter Weichteilkörper aus der Hautform, Entfernen doppelter Netze, Quantisierung der Koordinaten auf 16 Bit, Normalen werden im Browser neu
berechnet, eigene Gruppierung und Farben. BodyParts3D zeigt einen erwachsenen männlichen Referenzkörper und bildet
nicht jede Struktur oder Variante ab.

Schädelknochen, Unterkiefer, Zähne, Zahnfleisch, die Gesichts- und Kaumuskeln sowie Gehörknöchelchen (Hammer, Amboss, Steigbügel), Hörschnecke, Vorhof mit Bogengängen und Hörnerv stammen aus
[Z-Anatomy](https://www.z-anatomy.com/) (https://github.com/Z-Anatomy/The-blend), lizenziert unter
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Z-Anatomy baut selbst auf BodyParts3D auf.

Änderungen für dieses Projekt: Schädel, Zähne, Zahnfleisch und Muskeln werden mit `scripts/export-zanatomy.py` aus `Startup.blend` exportiert und von `scripts/build-head.mjs` (Aufruf mit `ZA=<Export>`) auf den BodyParts3D-Schädel verschoben, umbenannt, das Zahnfleisch in Ober- und Unterkiefer geteilt und zusammen mit den übrigen Teilen in `models/head.bin` geschrieben. Damit enthält auch `models/head.bin` Material unter CC BY-SA 4.0. Ohr (`scripts/build-real.mjs`): Export der sechs Netze der linken Seite aus `Startup.blend`,
Umrechnung der Achsen, starre Verschiebung, Drehung und Skalierung (Faktor 0,86) als Ganzes auf das Trommelfell des
Modells, Quantisierung auf 16 Bit, rechte Seite durch Spiegeln. Die Datei `models/real.json` ist damit eine Bearbeitung
von Z-Anatomy und steht ebenfalls unter CC BY-SA 4.0 (Namensnennung, Weitergabe unter gleichen Bedingungen).

Trommelfell, Gehörgang und Paukenhöhle (`models/ear`) sowie die Schnittmodelle für Nase, Nebenhöhlen, Mund, Rachen und
Kehlkopf (`models/nose`, `nosein`, `sag`, `mund`, `mundq`, `lar`, `larc`) sind eigene, schematische Geometrie
(`scripts/ear`, `scripts/anatomy`). `models/ear` enthält zusätzlich Teile aus Z-Anatomy (CC BY-SA 4.0) und dem Kopfscan (CC BY 3.0).

## Software

- three.js r170, MIT-Lizenz (`vendor/three/LICENSE`)
- Anthropic TypeScript SDK, MIT-Lizenz (`vendor/anthropic-sdk-LICENSE`)

## Hautansicht

`models/face.json`: „Infinite, 3D Head Scan“ von Lee Perry-Smith (www.triplegangers.com), Creative Commons Attribution 3.0 Unported, übernommen aus den Beispielen von three.js. Erzeugt mit `scripts/build-face.mjs`.
