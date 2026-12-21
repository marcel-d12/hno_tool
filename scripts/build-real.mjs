// Baut models/real.json: fertige Anatomie-Netze aus Z-Anatomy (CC BY-SA 4.0), siehe ATTRIBUTION.md.
// Aufruf: node scripts/build-real.mjs <raw.json>   (raw.json = Export aus Startup.blend, Koordinaten schon als x, oben, vorn in Metern)
// Die Ohrteile (linke Seite) werden als Ganzes starr auf das Trommelfell des Modells gesetzt, die rechte Seite entsteht beim Laden durch Spiegeln.
import fs from 'node:fs';
const raw = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const K = +(process.env.EARSCALE || 0.86);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => mul(a, 1 / Math.hypot(...a));
// Rodrigues: dreht a auf kürzestem Weg nach b
const rotTo = (a, b) => { const ax = cross(a, b), s = Math.hypot(...ax), c = dot(a, b), k = norm(ax); return (v) => add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c))); };

// Ohr-Rahmen des Modells (wie earFrame/earGeo in js/extras.js, linke Seite)
const A = [0.071, 0, -0.010], d = [-0.937, 0, 0.349], nrm = [0.349, 0, 0.937], drumU = 0.0267, drumY = 1.581, tilt = 0.2;
const c = [A[0] + d[0] * drumU, drumY, A[2] + d[2] * drumU], n = norm([d[0], tilt, d[2]]);
const tip = add(c, mul(n, 0.0015));                                 // Innenseite der Trommelfellspitze (Umbo)
const N_REAL = norm([-0.867, 0.494, -0.062]), UMBO_REAL = [0.0467, 1.5786, -0.0030];   // aus dem Netz „Tympanic membrane.l“ bestimmt
const R = rotTo(N_REAL, n);
const ear = (p) => add(tip, mul(R(sub(p, UMBO_REAL)), K));
const head = (p) => add(p, [0, 0.0055, -0.0118]), larynx = (p) => add(p, [0, 0.0085, -0.0085]);
const mirror = (f) => (p) => f([-p[0], p[1], p[2]]);

const PARTS = [
  ['R_MALLEUS', 'Malleus.l', ear], ['R_INCUS', 'Incus.l', ear], ['R_STAPES', 'Stapes.l', ear], ['R_COCHLEA', 'Cochlea.l', ear], ['R_VESTIBULE', 'Vestibule.l', ear],
  ['R_NERVE', 'Cochlear nerve', mirror(ear), true], ['R_DRUM', 'Tympanic membrane.l', ear],
  ...(process.env.ALL ? [
    ['R_UVULA', 'Uvula of palate', head], ['R_PALATE', 'Soft palate', head], ['R_TONSIL', 'Palatine tonsil.l', head], ['R_NASALMUCOSA', 'Mucosa of nasal cavity', head],
    ['R_FRONTSINUS', 'Sinus of frontal bone', head], ['R_SPHENSINUS', 'Sinus of sphenoid bone', head], ['R_ETHA', 'Anterior cells of ethmoid bone.l', head], ['R_ETHM', 'Middle cells of ethmoid bone.l', head], ['R_ETHP', 'Posterior cells of ethmoid bone.l', head],
    ['R_ARYTENOID', 'Arytenoid cartilage.l', larynx], ['R_TA', 'External part of thyro-arytenoid muscle.l', larynx], ['R_TE', 'Thyro-epiglottic part of thyro-arytenoid muscle.l', larynx], ['R_LARPH', 'Laryngopharynx', larynx], ['R_OROPH', 'Oropharynx', head], ['R_NASOPH', 'Nasopharynx', head],
  ] : []),
];
const out = { source: 'Z-Anatomy (z-anatomy.com), CC BY-SA 4.0, auf Basis von BodyParts3D', parts: {} };
const b64 = (ta) => Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength).toString('base64');
for (const [id, name, f, flip] of PARTS) {
  const m = raw[name]; if (!m) throw new Error('fehlt: ' + name);
  const pts = []; for (let i = 0; i < m.v; i++) pts.push(f([m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]]));
  const min = [0, 1, 2].map((a) => Math.min(...pts.map((p) => p[a]))), max = [0, 1, 2].map((a) => Math.max(...pts.map((p) => p[a])));
  const scale = max.map((v, a) => (v - min[a]) / 65535 || 1e-9);
  const q = new Uint16Array(m.v * 3); pts.forEach((p, i) => { for (let a = 0; a < 3; a++) q[i * 3 + a] = Math.round((p[a] - min[a]) / scale[a]); });
  const idx = m.v < 65536 ? new Uint16Array(m.idx) : new Uint32Array(m.idx);
  if (flip) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  out.parts[id] = { name, v: m.v, min: min.map((x) => +x.toFixed(6)), scale, pos: b64(q), idx: b64(idx), w: idx.BYTES_PER_ELEMENT };
  const cen = mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);
  if (f === ear || flip) { const dy = cen[1] - drumY, rel = sub(cen, A); console.log(id, 'M(', (dot(rel, d) - drumU + tilt * dy).toFixed(4), dy.toFixed(4), dot(rel, nrm).toFixed(4), ')', 'y', min[1].toFixed(4), max[1].toFixed(4)); }
}
fs.writeFileSync(new URL('../models/real.json', import.meta.url), JSON.stringify(out));
console.log('real.json', (fs.statSync(new URL('../models/real.json', import.meta.url)).size / 1024).toFixed(0), 'KB');
