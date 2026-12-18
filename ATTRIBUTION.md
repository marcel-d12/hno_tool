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
Halsansatz mit geschlossenen Schnittkanten, berechneter Weichteilkörper aus der Hautform, Entfernen doppelter Netze, Quantisierung der Koordinaten auf 16 Bit, Normalen werden im Browser neu
berechnet, eigene Gruppierung und Farben. BodyParts3D zeigt einen erwachsenen männlichen Referenzkörper und bildet
nicht jede Struktur oder Variante ab.

Mittel- und Innenohr, Mandeln, Nebenhöhlen, Stimmlippen und die Nasenscheidewand der Animation sind nicht Teil von
BodyParts3D, sondern eigene vereinfachte Geometrie (`js/extras.js`).

## Software

- three.js r170, MIT-Lizenz (`vendor/three/LICENSE`)
- Anthropic TypeScript SDK, MIT-Lizenz (`vendor/anthropic-sdk-LICENSE`)
