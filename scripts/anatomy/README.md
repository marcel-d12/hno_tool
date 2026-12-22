# Modelle für Nase, Mund, Rachen und Kehlkopf bauen

Jedes Modell ist ein Python-Modul mit Form (`solid`), Farbe (`colour`), beweglichen Teilen (`PARTS`) und Licht (`lights`).
`kit.py` macht daraus Netz, Abwicklung, Farben und eingebranntes Licht und schreibt `models/<name>/`.
Zusätzlich werden `field.py`, `bl.py`, `tex.py` und `comp.py` aus `scripts/ear/` benötigt (alles in einen Ordner legen,
hier `/tmp/ear`; Pfade in `kit.py` bei Bedarf anpassen). Python-Pakete wie dort, dazu `matplotlib` und `fast-simplification`.

`bash run.sh <modul> <raster mm> <dreiecke fein> <dreiecke fertig> <textur> <strahlen> <lichtkarte> <belichtung>`

| Modul | Inhalt | Aufruf |
|---|---|---|
| `nose` | Nase und Nebenhöhlen, Schnitt von vorn | siehe `run.sh`, Raster .25 |
| `nosein` | Blick des Endoskops in den mittleren Nasengang | `.2 260000 80000 2048 128 2048 1.0` |
| `sag` | Längsschnitt durch Nase, Mund, Rachen, Kehlkopf | `.36 480000 140000 3072 80 1280 1.0` |
| `lar` | Kehlkopf von oben | `.2 300000 90000 2048 128 1536 1.0` |
| `larc` | Kehlkopf, Schnitt von vorn | `.2 260000 80000 2048 128 1536 1.0` |
| `mund` | offener Mund mit Zähnen, Zunge, Mandeln | `.26 420000 100000 3072 96 2048 1.0` |
| `mundq` | Schnitt durch den Mund in Höhe der Mandeln | `.22 380000 100000 3072 96 1536 1.0` |

Schnelle Vorschau ohne Berechnung: `prev.py` (Schnittfläche), `ray.py` (räumlich).
Alle Formen sind eigene, schematische Modelle und noch nicht ärztlich geprüft.
