// Baut models/head.json + models/head.bin aus dem BodyParts3D-Paket von human-atlas.
// Aufruf: node scripts/build-head.mjs <Ordner mit atlas.json und body-N.bin>
// Quelle und Lizenz: siehe ATTRIBUTION.md
import fs from 'node:fs';
import path from 'node:path';
const src = process.argv[2];
if (!src) throw new Error('Quellordner fehlt');
const out = new URL('../models/', import.meta.url);
const atlas = JSON.parse(fs.readFileSync(path.join(src, 'atlas.json'), 'utf8'));
const chunks = atlas.chunks.map((c) => fs.readFileSync(path.join(src, path.basename(c.url))));

const CUT = +(process.env.CUT || 1.452);            // Halsschnitt (Meter über Boden)
const KEEP_SYSTEMS = new Set(['nervous', 'skeletal', 'muscular', 'respiratory', 'sensory', 'digestive', 'connective', 'integumentary']);
const DROP = /clavicle|rib$|costal|thoracic|supraspinatus|subclavius|bronchial|levator scapulae|platysma|levatores costarum|rhomboid|serratus|Hair of head|Pubic|trapezius|Choroid plexus|check ligament|tendinous ring|corona ciliaris|Suspensory ligament of|lacrimal lake|lacrimal canaliculus|Trochlea|Tendon of|intermediate tendon|vitreous|choroid|retina|Anterior chamber/i;
const KEEP_EXTRA = /^(Esophagus|Thyroid gland|Left lobe of thyroid gland|Right lobe of thyroid gland|Isthmus of thyroid gland)$/i;

const groupOf = (p) => {
  if (p.za && p.system === 'muscular') return 'muscle';
  const n = p.name.toLowerCase();
  if (p.system === 'nervous') return 'brain';
  if (n === 'skin' || n === 'eyebrow' || n === 'lip' || n === 'soft tissue') return 'skin';
  if (n === 'external ear') return 'ear';
  if (/nasal|concha|vomer|alar cartilage|ethmoid/.test(n)) return 'nose';
  if (/thyroid|cricoid|arytenoid|corniculate|cuneiform|epiglott|vocal|vocalis|conus elasticus|trachea|hyoid bone|aryepiglott|cricothyroid|crico-arytenoid/.test(n)) return 'larynx';
  if (/pharyng|palat|uvula|tongue|gloss|gland|esophagus|raphe|tooth|gingiva/.test(n) && !/palatine bone|lacrimal/.test(n)) return 'throat';
  if (/lacrimal bone/.test(n)) return 'bone';
  if (p.system === 'sensory' || /rectus$|oblique$|palpebrae/.test(n) && !/capitis/.test(n)) return 'eye';
  if (p.system === 'muscular') return 'muscle';
  if (p.system === 'skeletal') return 'bone';
  if (p.system === 'connective') return 'larynx';
  return 'other';
};

const seen = new Set();
const sel = atlas.parts.filter((p) => {
  const key = p.name.toLowerCase() + '|' + p.bounds.flat().map((x) => x.toFixed(3)).join(',');
  if (seen.has(key)) return false;   // doppelte Netze im Datensatz
  seen.add(key);
  if (p.bounds[1][1] < CUT + 0.012 && !KEEP_EXTRA.test(p.name)) return false;
  if (KEEP_EXTRA.test(p.name)) return p.bounds[1][1] > CUT;
  if (!KEEP_SYSTEMS.has(p.system)) return false;
  if (p.system === 'nervous' && (/nerve|plexus|ganglion|root|ramus|branch|trunk|chiasm|tract/i.test(p.name) || p.indexCount < 900)) return false;   // nur das Gehirn, keine Nerven
  return !DROP.test(p.name);
});

// ---- Schädel, Zähne und Gesichtsmuskeln aus Z-Anatomy (CC BY-SA 4.0), optional über ZA=<raw.json aus scripts/export-zanatomy.py> ----
// Z-Anatomy ist feiner modelliert und enthält die mimische Muskulatur und die Kaumuskeln, die im BodyParts3D-Paket fehlen.
const zaParts = [];
if (process.env.ZA) {
  const raw = JSON.parse(fs.readFileSync(process.env.ZA, 'utf8'));
  const REPLACED = /^(Frontal bone|Occipital bone|Sphenoid bone|Mandible|Ethmoid|Vomer|(Left|Right) (lacrimal bone|maxilla|palatine bone|parietal bone|temporal bone|zygomatic bone|nasal bone)|.* tooth|Gingiva of (upper|lower) jaw)$/;
  const boundsOf = (list) => { const b = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]; for (const [lo, hi] of list) for (let a = 0; a < 3; a++) { b[0][a] = Math.min(b[0][a], lo[a]); b[1][a] = Math.max(b[1][a], hi[a]); } return b; };
  const rawBounds = (m) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.pos.length; i++) { const a = i % 3; if (m.pos[i] < lo[a]) lo[a] = m.pos[i]; if (m.pos[i] > hi[a]) hi[a] = m.pos[i]; } return [lo, hi]; };
  // Lage angleichen: Hirnschädel beider Datensätze übereinanderlegen (nur Verschiebung)
  const VAULT = /^(Frontal bone|Occipital bone|(Left|Right) parietal bone|(Left|Right) temporal bone)$/, VAULT_ZA = /^(Frontal bone|Occipital bone|Parietal bone\.[lr]|Temporal bone\.[lr])$/;
  const ours = boundsOf(sel.filter((p) => VAULT.test(p.name)).map((p) => p.bounds)), theirs = boundsOf(Object.entries(raw).filter(([n]) => VAULT_ZA.test(n)).map(([, m]) => rawBounds(m)));
  const off = [0, 1, 2].map((a) => a === 0 ? 0 : (ours[0][a] + ours[1][a]) / 2 - (theirs[0][a] + theirs[1][a]) / 2);
  console.log('Z-Anatomy Verschiebung', off.map((x) => x.toFixed(4)), 'Größenverhältnis', [0, 1, 2].map((a) => ((ours[1][a] - ours[0][a]) / (theirs[1][a] - theirs[0][a])).toFixed(3)));
  const TOOTH = { 'canine': 'secondary canine tooth', 'first molar tooth': 'first secondary molar tooth', 'second molar tooth': 'second secondary molar tooth', 'first premolar': 'first secondary premolar tooth', 'second premolar': 'second secondary premolar tooth', 'lateral incisor': 'lateral secondary incisor tooth', 'medial incisor': 'central secondary incisor tooth' };
  const rename = (n) => {
    const m = n.match(/^(.*?)\.([lr])$/), side = m ? (m[2] === 'l' ? 'Left ' : 'Right ') : '';
    let b = (m ? m[1] : n);
    const t = b.match(/^(Upper|Lower) (.*)$/);
    if (t && TOOTH[t[2]]) return side + t[1].toLowerCase() + ' ' + TOOTH[t[2]];
    b = b.replace(/^Ethmoid bone$/, 'Ethmoid').replace(/^(Deep|Superficial) part of masseter$/, 'Masseter').replace(/^(Superior|Inferior) head of lateral pterygoid muscle$/, 'Lateral pterygoid')
      .replace(/^(Orbital|Palpebral) part of orbicularis oculi$/, 'Orbicularis oculi').replace(/^Bucinator$/, 'Buccinator').replace(/ muscle$/, '');
    return side ? side + b[0].toLowerCase() + b.slice(1) : b;
  };
  for (let i = sel.length - 1; i >= 0; i--) if (REPLACED.test(sel[i].name)) sel.splice(i, 1);
  // Zahnfleisch ist in Z-Anatomy ein Netz für beide Kiefer: in zusammenhängende Stücke teilen, damit sich der Unterkiefer öffnen lässt
  if (raw.Gingiva) {
    const g = raw.Gingiva, par = Array.from({ length: g.v }, (_, i) => i), find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    const key = new Map(); for (let i = 0; i < g.v; i++) { const q = g.pos.slice(i * 3, i * 3 + 3).map((x) => x.toFixed(5)).join(','); if (key.has(q)) par[find(i)] = find(key.get(q)); else key.set(q, i); }
    for (let i = 0; i < g.idx.length; i += 3) { par[find(g.idx[i])] = find(g.idx[i + 1]); par[find(g.idx[i])] = find(g.idx[i + 2]); }
    let ymin = 1e9, ymax = -1e9; for (let i = 0; i < g.v; i++) { ymin = Math.min(ymin, g.pos[i * 3 + 1]); ymax = Math.max(ymax, g.pos[i * 3 + 1]); }
    const sum = new Map(); for (let i = 0; i < g.v; i++) { const r = find(i), e = sum.get(r) || [0, 0]; e[0] += g.pos[i * 3 + 1]; e[1]++; sum.set(r, e); }
    const upper = (v) => { const e = sum.get(find(v)); return e[0] / e[1] > (ymin + ymax) / 2; };
    for (const [nm, want] of [['Gingiva of upper jaw', true], ['Gingiva of lower jaw', false]]) {
      const map = new Map(), pos = [], idx = [];
      for (let i = 0; i < g.idx.length; i += 3) { if (upper(g.idx[i]) !== want) continue; for (let c = 0; c < 3; c++) { const v = g.idx[i + c]; if (!map.has(v)) { map.set(v, pos.length / 3); pos.push(g.pos[v * 3], g.pos[v * 3 + 1], g.pos[v * 3 + 2]); } idx.push(map.get(v)); } }
      raw[nm] = { v: pos.length / 3, pos, idx };
    }
    delete raw.Gingiva;
  }
  let k = 0;
  for (const [n, m] of Object.entries(raw)) {
    if (/^(Atlas|Axis|Vertebra|Hyoid)/.test(n)) continue;          // Halswirbel und Zungenbein bleiben aus BodyParts3D (passen zu Hals und Kehlkopf)
    const pos = new Float32Array(m.pos.length); for (let i = 0; i < pos.length; i++) pos[i] = m.pos[i] + off[i % 3];
    const name = rename(n), muscle = /muscle|masseter|Bucinator|supercilii|Depressor|Levator|Mentalis|Nasalis|Orbicularis|oculi|Procerus|Risorius|Zygomaticus (major|minor)|Occipitalis|Temporopar|pterygoid/i.test(n);
    // gespiegelte Objekte haben eine umgekehrte Umlaufrichtung: Außenseite nach außen drehen (positives Volumen)
    const idx = Uint32Array.from(m.idx); let vol = 0; const c = [0, 0, 0];
    for (let i = 0; i < pos.length; i++) c[i % 3] += pos[i] / (pos.length / 3);
    for (let i = 0; i < idx.length; i += 3) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = [idx[i], idx[i + 1], idx[i + 2]].flatMap((v) => [pos[v * 3] - c[0], pos[v * 3 + 1] - c[1], pos[v * 3 + 2] - c[2]]);
      vol += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    }
    if (vol < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    zaParts.push({ id: 'ZA' + String(++k).padStart(3, '0'), name, conceptId: '', system: muscle ? 'muscular' : 'skeletal', za: { pos, idx } });
  }
  console.log('Z-Anatomy:', zaParts.length, 'Teile,', [...new Set(zaParts.map((p) => p.name.replace(/^(Left|Right) /, '').toLowerCase()))].join(', '));
}

// globale Grenzen für die Quantisierung
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
const meshes = [];
for (const p of [...sel, ...zaParts]) {
  const b = p.za ? null : chunks[p.chunk];
  const pos = p.za ? p.za.pos : new Float32Array(b.buffer.slice(b.byteOffset + p.positions, b.byteOffset + p.positions + p.vertexCount * 12));
  const idx = p.za ? p.za.idx : new Uint32Array(b.buffer.slice(b.byteOffset + p.indices, b.byteOffset + p.indices + p.indexCount * 4));
  // am Halsschnitt sauber abschneiden (Dreiecke teilen), Vertices neu nummerieren
  const remap = new Map(); const np = []; const ni = []; let cut = false;
  const vert = (key, x, y, z) => { let i = remap.get(key); if (i === undefined) { i = np.length / 3; remap.set(key, i); np.push(x, y, z); } return i; };
  const orig = (v) => vert(v, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
  const mid = (a, b) => {   // Schnittpunkt der Kante a-b mit der Ebene y = CUT
    const [lo, hi] = a < b ? [a, b] : [b, a];
    const t = (CUT - pos[lo * 3 + 1]) / (pos[hi * 3 + 1] - pos[lo * 3 + 1]);
    return vert(lo + '_' + hi, pos[lo * 3] + t * (pos[hi * 3] - pos[lo * 3]), CUT, pos[lo * 3 + 2] + t * (pos[hi * 3 + 2] - pos[lo * 3 + 2]));
  };
  for (let i = 0; i < idx.length; i += 3) {
    const t = [idx[i], idx[i + 1], idx[i + 2]];
    const up = t.map((v) => pos[v * 3 + 1] >= CUT);
    const n = up.filter(Boolean).length;
    if (n === 3) { ni.push(orig(t[0]), orig(t[1]), orig(t[2])); continue; }
    cut = true;
    if (n === 0) continue;
    const k = n === 1 ? up.indexOf(true) : up.indexOf(false);
    const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]];
    if (n === 1) ni.push(orig(a), mid(a, b), mid(a, c));
    else { const ab = mid(a, b), ac = mid(a, c); ni.push(ab, orig(b), orig(c), ab, orig(c), ac); }
  }
  if (p.name === 'Skin') {
    // Die Haut ist im Datensatz eine dünne Schale. Für gefüllte Schnittflächen braucht es einen vollen Körper:
    // die äußere Hautfläche wird von einem Punkt im Kopf aus abgetastet (Kugelkoordinaten) und unten flach geschlossen.
    const C = [0, 1.585, 0.008], NA = 200, NE = 100, R0 = 0.5;
    const tri = []; for (let i = 0; i < ni.length; i += 3) tri.push([0, 1, 2].map((k) => [np[ni[i + k] * 3], np[ni[i + k] * 3 + 1], np[ni[i + k] * 3 + 2]]));
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const T = tri.map(([a, b, c]) => ({ a, e1: sub(b, a), e2: sub(c, a) }));
    const fv = [], fi = [];
    for (let e = 0; e <= NE; e++) for (let a = 0; a < NA; a++) {
      const th = (e / NE) * Math.PI, ph = (a / NA) * Math.PI * 2;
      const d = [Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)];
      const o = [C[0] + d[0] * R0, C[1] + d[1] * R0, C[2] + d[2] * R0], dir = [-d[0], -d[1], -d[2]];
      let best = Infinity;
      for (const t of T) {   // Möller–Trumbore
        const h = cross(dir, t.e2), det = dot(t.e1, h); if (Math.abs(det) < 1e-12) continue;
        const f = 1 / det, sv = sub(o, t.a), u = f * dot(sv, h); if (u < 0 || u > 1) continue;
        const q = cross(sv, t.e1), v = f * dot(dir, q); if (v < 0 || u + v > 1) continue;
        const tt = f * dot(t.e2, q); if (tt > 0 && tt < best) best = tt;
      }
      let r = best < R0 ? R0 - best : -1;
      const rBase = d[1] < -1e-6 ? (CUT - C[1]) / d[1] : Infinity;   // flacher Boden am Halsschnitt
      if (r < 0 || r > rBase) r = Math.min(rBase, 0.2);
      r -= 0.0004;                                                    // knapp unter der Hautoberfläche
      fv.push(C[0] + d[0] * r, Math.max(CUT, C[1] + d[1] * r), C[2] + d[2] * r);
    }
    for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) {
      const i0 = e * NA + a, i1 = e * NA + (a + 1) % NA, i2 = i0 + NA, i3 = i1 + NA;
      if (e > 0) fi.push(i0, i2, i1); if (e < NE - 1) fi.push(i1, i2, i3);
    }
    for (let i = 0; i < fv.length; i += 3) for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], fv[i + a]); max[a] = Math.max(max[a], fv[i + a]); }
    meshes.push({ p: { id: 'FLESH', name: 'Soft tissue', conceptId: '', system: 'integumentary' }, np: fv, ni: fi, cut: false, capOnly: true });
  }
  // Haut, Lippen und Ohrmuschel sind im Datensatz grob: zweimal nach Loop unterteilen, das glättet Kontur und Schattierung
  if (/^(Skin|Lip|External ear)$/.test(p.name) && ni.length) {
    for (let it = 0; it < 2; it++) {
      const nv = np.length / 3, edges = new Map(), nb = Array.from({ length: nv }, () => new Set());
      const ek = (a, b) => a < b ? a * nv + b : b * nv + a;
      for (let i = 0; i < ni.length; i += 3) for (let e = 0; e < 3; e++) {
        const a = ni[i + e], b = ni[i + (e + 1) % 3], c = ni[i + (e + 2) % 3], k = ek(a, b);
        let ed = edges.get(k); if (!ed) edges.set(k, ed = { a, b, opp: [], id: -1 }); ed.opp.push(c); nb[a].add(b); nb[b].add(a);
      }
      const bnd = Array.from({ length: nv }, () => []);
      for (const ed of edges.values()) if (ed.opp.length !== 2) { bnd[ed.a].push(ed.b); bnd[ed.b].push(ed.a); }
      const out = new Array(nv * 3);
      for (let v = 0; v < nv; v++) {
        const o = v * 3;
        if (bnd[v].length === 2) { for (let c = 0; c < 3; c++) out[o + c] = 0.75 * np[o + c] + 0.125 * (np[bnd[v][0] * 3 + c] + np[bnd[v][1] * 3 + c]); }
        else if (bnd[v].length) { for (let c = 0; c < 3; c++) out[o + c] = np[o + c]; }
        else { const n = nb[v].size, beta = n > 3 ? 3 / (8 * n) : 3 / 16; for (let c = 0; c < 3; c++) { let sm = 0; for (const w of nb[v]) sm += np[w * 3 + c]; out[o + c] = (1 - n * beta) * np[o + c] + beta * sm; } }
      }
      for (const ed of edges.values()) {
        ed.id = out.length / 3;
        for (let c = 0; c < 3; c++) out.push(ed.opp.length === 2 ? 0.375 * (np[ed.a * 3 + c] + np[ed.b * 3 + c]) + 0.125 * (np[ed.opp[0] * 3 + c] + np[ed.opp[1] * 3 + c]) : 0.5 * (np[ed.a * 3 + c] + np[ed.b * 3 + c]));
      }
      const tri = [];
      for (let i = 0; i < ni.length; i += 3) {
        const [a, b, c] = [ni[i], ni[i + 1], ni[i + 2]], ab = edges.get(ek(a, b)).id, bc = edges.get(ek(b, c)).id, ca = edges.get(ek(c, a)).id;
        tri.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      }
      np.length = 0; for (let i = 0; i < out.length; i++) np.push(out[i]);
      ni.length = 0; for (let i = 0; i < tri.length; i++) ni.push(tri[i]);
    }
  }
  if (!ni.length) continue;
  for (let i = 0; i < np.length; i += 3) for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], np[i + a]); max[a] = Math.max(max[a], np[i + a]); }
  meshes.push({ p, np, ni, cut });
}

// ---- Tiefenschattierung (Ambient Occlusion) je Vertex vorberechnen -------------------------------
// Strahlen über der Oberfläche: je mehr Nachbargeometrie in der Nähe, desto dunkler. Gibt Knochen und Muskeln Tiefe.
{
  const t0 = Date.now();
  const CELL = 0.006, TMAX = 0.022, RAYS = 20;
  const gmin = min.map((v) => v - 0.03), dims = max.map((v, a) => Math.ceil((v + 0.03 - gmin[a]) / CELL) + 1);
  const layerOf = (m) => { const g = groupOf(m.p); const n = m.p.name.toLowerCase(); return m.capOnly || g === 'skin' ? 'skin' : g === 'brain' ? 'brain' : g === 'bone' || g === 'nose' || /tooth/.test(n) ? 'hard' : 'soft'; };
  const makeGrid = (list) => {
    let nt = 0; for (const m of list) nt += m.ni.length / 3;
    const T = new Float32Array(nt * 9); let k = 0;
    for (const m of list) for (let i = 0; i < m.ni.length; i++) { const v = m.ni[i] * 3; T[k++] = m.np[v]; T[k++] = m.np[v + 1]; T[k++] = m.np[v + 2]; }
    const cells = new Map();
    const ci = (x, a) => Math.max(0, Math.min(dims[a] - 1, Math.floor((x - gmin[a]) / CELL)));
    for (let t = 0; t < nt; t++) {
      const o = t * 9; const lo = [0, 0, 0], hi = [0, 0, 0];
      for (let a = 0; a < 3; a++) { lo[a] = ci(Math.min(T[o + a], T[o + 3 + a], T[o + 6 + a]), a); hi[a] = ci(Math.max(T[o + a], T[o + 3 + a], T[o + 6 + a]), a); }
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
        const key = (x * dims[1] + y) * dims[2] + z; let c = cells.get(key); if (!c) cells.set(key, c = []); c.push(t);
      }
    }
    return { T, cells };
  };
  // nächster Treffer entlang des Strahls (bis TMAX), sonst Infinity
  const trace = (G, ox, oy, oz, dx, dy, dz) => {
    const { T, cells } = G; let best = Infinity;
    const steps = Math.ceil(TMAX / (CELL * 0.5)); let last = -1;
    for (let s = 0; s <= steps; s++) {
      const tt = Math.min(TMAX, s * CELL * 0.5);
      const cx = Math.floor((ox + dx * tt - gmin[0]) / CELL), cy = Math.floor((oy + dy * tt - gmin[1]) / CELL), cz = Math.floor((oz + dz * tt - gmin[2]) / CELL);
      const key = (cx * dims[1] + cy) * dims[2] + cz; if (key === last) continue; last = key;
      const c = cells.get(key); if (!c) continue;
      for (let j = 0; j < c.length; j++) {
        const o = c[j] * 9;
        const ax = T[o], ay = T[o + 1], az = T[o + 2], e1x = T[o + 3] - ax, e1y = T[o + 4] - ay, e1z = T[o + 5] - az, e2x = T[o + 6] - ax, e2y = T[o + 7] - ay, e2z = T[o + 8] - az;
        const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x;
        const det = e1x * hx + e1y * hy + e1z * hz; if (det > -1e-14 && det < 1e-14) continue;
        const f = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az;
        const u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
        const v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue;
        const t = f * (e2x * qx + e2y * qy + e2z * qz);
        if (t > 1e-5 && t < best) best = t;
      }
      if (best <= tt + CELL * 0.5) break;
    }
    return best < TMAX ? best : Infinity;
  };
  const by = { hard: [], soft: [], brain: [], skin: [] };
  for (const m of meshes) by[layerOf(m)].push(m);
  const grids = { hard: makeGrid(by.hard), soft: makeGrid([...by.hard, ...by.soft]), brain: makeGrid(by.brain), skin: makeGrid(by.skin.filter((m) => !m.capOnly)) };
  // feste Richtungen auf der Halbkugel (kosinusgewichtet)
  const dirs = []; for (let i = 0; i < RAYS; i++) { const r = Math.sqrt((i + 0.5) / RAYS), ph = i * 2.399963; dirs.push([r * Math.cos(ph), r * Math.sin(ph), Math.sqrt(1 - r * r)]); }
  for (const m of meshes) {
    const { np, ni } = m, vc = np.length / 3, N = new Float32Array(np.length);
    for (let i = 0; i < ni.length; i += 3) {
      const a = ni[i] * 3, b = ni[i + 1] * 3, c = ni[i + 2] * 3;
      const ux = np[b] - np[a], uy = np[b + 1] - np[a + 1], uz = np[b + 2] - np[a + 2], vx = np[c] - np[a], vy = np[c + 1] - np[a + 1], vz = np[c + 2] - np[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { N[k] += nx; N[k + 1] += ny; N[k + 2] += nz; }
    }
    const ao = new Uint8Array(vc); const G = grids[layerOf(m)];
    for (let v = 0; v < vc; v++) {
      if (m.capOnly) { ao[v] = 255; continue; }
      let nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      // Basis um die Normale
      let tx = Math.abs(nx) < 0.9 ? 0 : 1, ty = Math.abs(nx) < 0.9 ? -nz : 0, tz = Math.abs(nx) < 0.9 ? ny : 0;
      if (Math.abs(nx) >= 0.9) { tx = -nz; ty = 0; tz = nx; }
      const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      const bx = ny * tz - nz * ty, bY = nz * tx - nx * tz, bz = nx * ty - ny * tx;
      const ox = np[v * 3] + nx * 0.0007, oy = np[v * 3 + 1] + ny * 0.0007, oz = np[v * 3 + 2] + nz * 0.0007;
      let occ = 0;
      for (const d of dirs) {
        const dx = tx * d[0] + bx * d[1] + nx * d[2], dy = ty * d[0] + bY * d[1] + ny * d[2], dz = tz * d[0] + bz * d[1] + nz * d[2];
        const t = trace(G, ox, oy, oz, dx, dy, dz);
        if (t < Infinity) occ += 1 - t / TMAX;
      }
      ao[v] = Math.round(255 * Math.max(0, 1 - 1.15 * occ / RAYS));
    }
    m.ao = ao;
  }
  console.log('Schattierung berechnet in', ((Date.now() - t0) / 1000).toFixed(0), 's');
}
const scale = max.map((m, a) => (m - min[a]) / 65535);
const bufs = []; let offset = 0; const parts = [];
const push = (buf) => { const pad = (4 - (offset % 4)) % 4; if (pad) { bufs.push(Buffer.alloc(pad)); offset += pad; } const o = offset; bufs.push(buf); offset += buf.length; return o; };
// Abgeschnittene Netze wieder schließen (Fächer je Randschleife), damit Schnittflächen sauber gefüllt werden können
function closeMesh(q, ni, onlyCheck = false) {
  const key = (v) => q[v * 3] + '_' + q[v * 3 + 1] + '_' + q[v * 3 + 2];
  const canon = new Map(); const cid = (v) => { const k = key(v); if (!canon.has(k)) canon.set(k, v); return canon.get(k); };
  const edges = new Map();
  for (let i = 0; i < ni.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = cid(ni[i + e]), b = cid(ni[i + (e + 1) % 3]);
    if (a === b) continue;
    const back = b + '>' + a;
    if (edges.has(back)) { const n = edges.get(back) - 1; n ? edges.set(back, n) : edges.delete(back); } else edges.set(a + '>' + b, (edges.get(a + '>' + b) || 0) + 1);
  }
  if (onlyCheck) return edges.size;
  if (!edges.size) return 0;
  const par = new Map(); const find = (x) => { while (par.get(x) !== x) { par.set(x, par.get(par.get(x))); x = par.get(x); } return x; };
  const list = [];
  for (const [k, n] of edges) { const [a, b] = k.split('>').map(Number); for (let j = 0; j < n; j++) list.push([a, b]); for (const v of [a, b]) if (!par.has(v)) par.set(v, v); par.set(find(a), find(b)); }
  const loops = new Map();
  for (const [a, b] of list) { const r = find(a); if (!loops.has(r)) loops.set(r, []); loops.get(r).push([a, b]); }
  const extra = [];
  for (const es of loops.values()) {
    const c = [0, 0, 0]; for (const [a] of es) for (let k = 0; k < 3; k++) c[k] += q[a * 3 + k] / es.length;
    const ci = (q.length + extra.length) / 3; extra.push(...c.map(Math.round));
    for (const [a, b] of es) ni.push(b, a, ci);
  }
  return extra;
}
for (const { p, np, ni, cut, capOnly, ao } of meshes) {
  let q = new Uint16Array(np.length);
  for (let i = 0; i < np.length; i++) q[i] = Math.round((np[i] - min[i % 3]) / scale[i % 3]);
  if (cut) { const extra = closeMesh(q, ni); if (extra) { const q2 = new Uint16Array(q.length + extra.length); q2.set(q); q2.set(extra, q.length); q = q2; console.log('geschlossen:', p.name, extra.length / 3, 'Schleifen'); } }
  const vc = q.length / 3;
  const aoFull = new Uint8Array(vc).fill(255); aoFull.set(ao.subarray(0, Math.min(ao.length, vc)));   // Verschlusspunkte am Hals bleiben hell
  const open = closeMesh(q, ni, true) > 0;   // offene Netze (Membranen) bekommen keine Schnittfläche
  const ia = vc > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  parts.push({ id: p.id, name: p.name, fma: p.conceptId, group: groupOf(p), v: vc, i: ni.length, po: push(Buffer.from(q.buffer)), io: push(Buffer.from(ia.buffer)), w: vc > 65535 ? 4 : 2, ao: push(Buffer.from(aoFull.buffer)), ...(open ? { o: 1 } : {}), ...(capOnly ? { c: 1 } : {}) });
}
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(new URL('head.bin', out), Buffer.concat(bufs));
fs.writeFileSync(new URL('head.json', out), JSON.stringify({ source: process.env.ZA ? 'BodyParts3D 4.0, CC BY 4.0; Z-Anatomy, CC BY-SA 4.0' : 'BodyParts3D 4.0, CC BY 4.0', min, scale, parts }));
const g = {}; for (const p of parts) g[p.group] = (g[p.group] || 0) + 1;
console.log('offen:', parts.filter((p) => p.o).map((p) => p.name).join(', '));
console.log(parts.length, 'Teile', (offset / 1e6).toFixed(1), 'MB', parts.reduce((s, p) => s + p.i / 3, 0), 'Dreiecke', g);
