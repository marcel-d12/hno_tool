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

// globale Grenzen für die Quantisierung
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
const meshes = [];
for (const p of sel) {
  const b = chunks[p.chunk];
  const pos = new Float32Array(b.buffer.slice(b.byteOffset + p.positions, b.byteOffset + p.positions + p.vertexCount * 12));
  const idx = new Uint32Array(b.buffer.slice(b.byteOffset + p.indices, b.byteOffset + p.indices + p.indexCount * 4));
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
  if (!ni.length) continue;
  for (let i = 0; i < np.length; i += 3) for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], np[i + a]); max[a] = Math.max(max[a], np[i + a]); }
  meshes.push({ p, np, ni, cut });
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
for (const { p, np, ni, cut, capOnly } of meshes) {
  let q = new Uint16Array(np.length);
  for (let i = 0; i < np.length; i++) q[i] = Math.round((np[i] - min[i % 3]) / scale[i % 3]);
  if (cut) { const extra = closeMesh(q, ni); if (extra) { const q2 = new Uint16Array(q.length + extra.length); q2.set(q); q2.set(extra, q.length); q = q2; console.log('geschlossen:', p.name, extra.length / 3, 'Schleifen'); } }
  const vc = q.length / 3;
  const open = closeMesh(q, ni, true) > 0;   // offene Netze (Membranen) bekommen keine Schnittfläche
  const ia = vc > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  parts.push({ id: p.id, name: p.name, fma: p.conceptId, group: groupOf(p), v: vc, i: ni.length, po: push(Buffer.from(q.buffer)), io: push(Buffer.from(ia.buffer)), w: vc > 65535 ? 4 : 2, ...(open ? { o: 1 } : {}), ...(capOnly ? { c: 1 } : {}) });
}
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(new URL('head.bin', out), Buffer.concat(bufs));
fs.writeFileSync(new URL('head.json', out), JSON.stringify({ source: 'BodyParts3D 4.0, CC BY 4.0', min, scale, parts }));
const g = {}; for (const p of parts) g[p.group] = (g[p.group] || 0) + 1;
console.log('offen:', parts.filter((p) => p.o).map((p) => p.name).join(', '));
console.log(parts.length, 'Teile', (offset / 1e6).toFixed(1), 'MB', parts.reduce((s, p) => s + p.i / 3, 0), 'Dreiecke', g);
