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

const CUT = 1.4;            // Halsschnitt (Meter über Boden)
const KEEP_SYSTEMS = new Set(['skeletal', 'muscular', 'respiratory', 'sensory', 'digestive', 'connective', 'integumentary']);
const DROP = /clavicle|rib$|costal|thoracic|supraspinatus|subclavius|bronchial|levator scapulae|platysma|levatores costarum|rhomboid|serratus|Hair of head|Pubic|trapezius|Choroid plexus|check ligament|tendinous ring|corona ciliaris|Suspensory ligament of|lacrimal lake|lacrimal canaliculus|Trochlea|Tendon of|intermediate tendon|vitreous|choroid|retina|Anterior chamber/i;
const KEEP_EXTRA = /^(Esophagus|Thyroid gland|Left lobe of thyroid gland|Right lobe of thyroid gland|Isthmus of thyroid gland)$/i;

const groupOf = (p) => {
  const n = p.name.toLowerCase();
  if (n === 'skin' || n === 'eyebrow' || n === 'lip') return 'skin';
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
  if (p.bounds[1][1] < 1.45 && !KEEP_EXTRA.test(p.name)) return false;
  if (KEEP_EXTRA.test(p.name)) return p.bounds[1][1] > CUT;
  if (!KEEP_SYSTEMS.has(p.system)) return false;
  return !DROP.test(p.name);
});

// globale Grenzen für die Quantisierung
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
const meshes = [];
for (const p of sel) {
  const b = chunks[p.chunk];
  const pos = new Float32Array(b.buffer.slice(b.byteOffset + p.positions, b.byteOffset + p.positions + p.vertexCount * 12));
  const idx = new Uint32Array(b.buffer.slice(b.byteOffset + p.indices, b.byteOffset + p.indices + p.indexCount * 4));
  // Dreiecke unterhalb des Halsschnitts verwerfen, Vertices neu nummerieren
  const remap = new Int32Array(p.vertexCount).fill(-1); const np = []; const ni = [];
  for (let i = 0; i < idx.length; i += 3) {
    const t = [idx[i], idx[i + 1], idx[i + 2]];
    if (t.every((v) => pos[v * 3 + 1] < CUT)) continue;
    // Haut: nur Kopf und Hals (keine Schultern)
    if (p.name === 'Skin' && t.some((v) => Math.abs(pos[v * 3]) > 0.1 || pos[v * 3 + 1] < 1.43)) continue;
    if (p.name !== 'Skin' && t.some((v) => Math.abs(pos[v * 3]) > 0.085 && pos[v * 3 + 1] < 1.47)) continue;   // Ausläufer zur Schulter
    for (const v of t) {
      if (remap[v] < 0) { remap[v] = np.length / 3; np.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); }
      ni.push(remap[v]);
    }
  }
  if (!ni.length) continue;
  for (let i = 0; i < np.length; i += 3) for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], np[i + a]); max[a] = Math.max(max[a], np[i + a]); }
  meshes.push({ p, np, ni });
}
const scale = max.map((m, a) => (m - min[a]) / 65535);
const bufs = []; let offset = 0; const parts = [];
const push = (buf) => { const pad = (4 - (offset % 4)) % 4; if (pad) { bufs.push(Buffer.alloc(pad)); offset += pad; } const o = offset; bufs.push(buf); offset += buf.length; return o; };
for (const { p, np, ni } of meshes) {
  const q = new Uint16Array(np.length);
  for (let i = 0; i < np.length; i++) q[i] = Math.round((np[i] - min[i % 3]) / scale[i % 3]);
  const vc = np.length / 3;
  const ia = vc > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  parts.push({ id: p.id, name: p.name, fma: p.conceptId, group: groupOf(p), v: vc, i: ni.length, po: push(Buffer.from(q.buffer)), io: push(Buffer.from(ia.buffer)), w: vc > 65535 ? 4 : 2 });
}
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(new URL('head.bin', out), Buffer.concat(bufs));
fs.writeFileSync(new URL('head.json', out), JSON.stringify({ source: 'BodyParts3D 4.0, CC BY 4.0', min, scale, parts }));
const g = {}; for (const p of parts) g[p.group] = (g[p.group] || 0) + 1;
console.log(parts.length, 'Teile', (offset / 1e6).toFixed(1), 'MB', parts.reduce((s, p) => s + p.i / 3, 0), 'Dreiecke', g);
