# Ohrmodell bauen

Erzeugt `models/ear/` (Geometrie und eingebrannte Farben) für `js/ear3d.js`.
Benötigt Python mit `bpy`, `numpy`, `scipy`, `scikit-image`, `trimesh`, `xatlas`, `libigl`, `Pillow`.
Die Skripte arbeiten in `/tmp/ear` und lesen `models/` aus `/home/claude/hno_tool`; Pfade bei Bedarf anpassen.

Reihenfolge:

1. `mc.py .2 380000` – Gewebeblock als Abstandsfeld (`field.py`, `block.py`) zu einem Netz
2. `dec.py 170000`, `uv.py`, `tex.py 3072 A B`, `inner.py` – vereinfachen, abwickeln, Farben malen, Innenohr
3. `bake.py 160 1536`, `comp.py 1.12` – Licht mit Cycles einbrennen und mit den Farben verrechnen
4. `t3.py`, `t4.py`, `drum.py`, `canalskin.py` – Trommelfell, Mittelohr dahinter, Gehörgangshaut
5. `export.py` – `ear.json` schreiben

Gehörknöchelchen, Hörschnecke und Bogengänge: Z-Anatomy (CC BY-SA 4.0). Ohrmuschel: Scan Lee Perry-Smith (CC BY 3.0).
