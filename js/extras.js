// Schematische Ergänzungen: Strukturen und Hohlräume, die im BodyParts3D-Datensatz fehlen (Luftwege, Mittel- und
// Innenohr, Mandeln, Nebenhöhlen, Stimmlippen). Lage und Größe folgen der Anatomie, die Form ist vereinfacht.
// Hohlräume (lumen) erscheinen im Schnitt als Öffnung mit sichtbarer Innenwand.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Außenseite nach außen drehen (positives Volumen), damit Innenwände und Schnittflächen stimmen
export function orient(geo) {
  const g = geo.index ? geo : geo;
  const p = g.attributes.position, ix = g.index;
  const n = ix ? ix.count : p.count;
  let vol = 0; const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), o = V(0, 0, 0);
  g.computeBoundingBox(); g.boundingBox.getCenter(o);
  for (let i = 0; i < n; i += 3) {
    const [i0, i1, i2] = ix ? [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)] : [i, i + 1, i + 2];
    a.fromBufferAttribute(p, i0).sub(o); b.fromBufferAttribute(p, i1).sub(o); c.fromBufferAttribute(p, i2).sub(o);
    vol += a.dot(b.cross(c));
  }
  if (vol < 0) {
    if (ix) { for (let i = 0; i < n; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } ix.needsUpdate = true; }
    else { const arr = p.array; for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { const t = arr[(i + 1) * 3 + k]; arr[(i + 1) * 3 + k] = arr[(i + 2) * 3 + k]; arr[(i + 2) * 3 + k] = t; } p.needsUpdate = true; }
  }
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

// mehrere Geometrien zu einer zusammenfügen (ohne Index)
export function merge(geos) {
  const pos = [], nor = [];
  for (const g0 of geos) {
    orient(g0);                                     // glatte Normalen am indizierten Netz
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}
const at = (geo, p, rot, scale) => geo.applyMatrix4(new THREE.Matrix4().compose(p, rot || new THREE.Quaternion(), scale || V(1, 1, 1)));
const quatY = (dir) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
const stick = (a, b, r) => at(new THREE.CapsuleGeometry(r, a.distanceTo(b), 4, 10), a.clone().add(b).multiplyScalar(0.5), quatY(b.clone().sub(a)));
// Ellipsoid mit leichten Buckeln; basis = drei Achsen (Spalten), sonst Weltachsen
export function blob(c, rx, ry, rz, lumps = 0, basis = null, seg = 30) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i));
    const k = 1 + lumps * (Math.sin(v.x * 7 + v.y * 5) * Math.cos(v.z * 6 + v.y * 3));
    v.multiplyScalar(k).multiply(V(rx, ry, rz));
    if (basis) v.copy(basis[0].clone().multiplyScalar(v.x).addScaledVector(basis[1], v.y).addScaledVector(basis[2], v.z));
    p.setXYZ(i, v.x + c.x, v.y + c.y, v.z + c.z);
  }
  return orient(g);
}

// Gaumenmandel: mandelförmig, mit flachen Grübchen (Krypten) auf der zum Rachen zeigenden Seite (s = Körperseite)
export function tonsilGeometry(s) {
  const g = new THREE.SphereGeometry(1, 56, 40), p = g.attributes.position;
  const crypts = [[0.55, 0.1], [0.2, 0.55], [-0.15, -0.35], [-0.5, 0.3], [0.75, -0.45], [-0.75, -0.2], [0.1, -0.75], [0.45, 0.8]].map(([y, z]) => { const x = -s * Math.sqrt(Math.max(0.05, 1 - y * y * 0.8 - z * z * 0.8)); return V(x, y, z).normalize(); });
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i));
    let k = 1 + 0.05 * Math.sin(v.y * 6 + v.z * 4) * Math.cos(v.z * 5 - v.x * 3) + 0.06 * v.y * (1 - v.y * v.y);      // leicht höckerig, oben etwas voller
    for (const c of crypts) { const d = v.distanceTo(c); k -= 0.13 * Math.exp(-((d / 0.17) ** 2)); }
    v.multiplyScalar(k).multiply(V(0.0056, 0.0098, 0.0068));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return orient(g);
}

// Runder Schlauch mit wechselndem Radius entlang einer Kurve (Knöchelchen, Schnecke, Nerven); Enden abgerundet
export function taperTube(pts, radii, { seg = 14, steps = 0 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const n = steps || Math.max(8, (pts.length - 1) * 8), fr = curve.computeFrenetFrames(n, false);
  const rad = (t) => { const f = t * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(f)); return radii[k] + (radii[k + 1] - radii[k]) * (f - k); };
  const pos = [], idx = [];
  const ring = (c, N, B, r) => { for (let j = 0; j < seg; j++) { const a = (j / seg) * Math.PI * 2; pos.push(c.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * r, c.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * r, c.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * r); } };
  // abgerundete Kappen: je drei zusätzliche Ringe
  const capK = [[-0.95, 0.31], [-0.7, 0.71], [-0.35, 0.94]];
  const p0 = curve.getPointAt(0), p1 = curve.getPointAt(1), r0 = rad(0), r1 = rad(1);
  for (const [o, k] of capK) ring(p0.clone().addScaledVector(fr.tangents[0], o * r0), fr.normals[0], fr.binormals[0], r0 * k);
  for (let i = 0; i <= n; i++) ring(curve.getPointAt(i / n), fr.normals[i], fr.binormals[i], rad(i / n));
  for (const [o, k] of [...capK].reverse()) ring(p1.clone().addScaledVector(fr.tangents[n], -o * r1), fr.normals[n], fr.binormals[n], r1 * k);
  const rings = n + 1 + 6;
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
  const e0 = pos.length / 3; pos.push(...p0.clone().addScaledVector(fr.tangents[0], -r0).toArray());
  const e1 = e0 + 1; pos.push(...p1.clone().addScaledVector(fr.tangents[n], r1).toArray());
  for (let j = 0; j < seg; j++) { idx.push(e0, (j + 1) % seg, j); idx.push(e1, (rings - 1) * seg + j, (rings - 1) * seg + (j + 1) % seg); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return orient(g);
}

// Schlauch mit wechselndem Querschnitt entlang einer Mittellinie.
// st: [{ c, h, w, taper }] ; w = halbe Breite entlang wAxis, h = halbe Höhe quer dazu, taper = oben schmaler (0..1)
export function sweep(st, wAxis, { rings = 64, seg = 28, pow = 2.5 } = {}) {
  const curve = new THREE.CatmullRomCurve3(st.map((s) => s.c), false, "centripetal");
  const n = st.length - 1, pos = [], idx = [];
  const sp = (v) => Math.sign(v) * Math.abs(v) ** (2 / pow);
  for (let r = 0; r <= rings; r++) {
    const t = r / rings, f = t * n, k = Math.min(n - 1, Math.floor(f)), u = f - k, sm = u * u * (3 - 2 * u);
    const L = (key) => (st[k][key] || 0) + ((st[k + 1][key] || 0) - (st[k][key] || 0)) * sm;
    const c = curve.getPoint(t), tan = curve.getTangent(t);
    const hA = new THREE.Vector3().crossVectors(wAxis, tan).normalize();
    const wA = new THREE.Vector3().crossVectors(tan, hA).normalize();
    const h = L("h"), w = L("w"), taper = L("taper");
    for (let s = 0; s < seg; s++) {
      const a = (s / seg) * Math.PI * 2, sy = sp(Math.sin(a)), cx = sp(Math.cos(a));
      const q = c.clone().addScaledVector(wA, cx * w * (1 - taper * (1 + sy) / 2)).addScaledVector(hA, sy * h);
      pos.push(q.x, q.y, q.z);
    }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
    const a = r * seg + s, b = r * seg + (s + 1) % seg, c = a + seg, d = b + seg;
    idx.push(a, b, c, b, d, c);
  }
  const e0 = pos.length / 3; pos.push(...curve.getPoint(0).toArray());
  const e1 = e0 + 1; pos.push(...curve.getPoint(1).toArray());
  for (let s = 0; s < seg; s++) { idx.push(e0, (s + 1) % seg, s); idx.push(e1, rings * seg + s, rings * seg + (s + 1) % seg); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return orient(g);
}

// ---- Ankerpunkte (Meter, Kopf-Koordinaten des Modells). s = +1 linke Seite des Patienten, -1 rechte. ----------
// Ohr: alle Teile liegen in einer senkrechten Ebene, die dem Gehörgang und der Ohrtrompete folgt (rund 20° zur Stirnebene)
export function earFrame(s) {
  const A = V(s * 0.071, 0, -0.010), d = V(-s * 0.937, 0, 0.349), nrm = V(s * 0.349, 0, 0.937), up = V(0, 1, 0);
  const P = (u, y, off = 0) => A.clone().addScaledVector(d, u).addScaledVector(nrm, off).setY(y);
  return { A, d, nrm, up, P, basis: [d, up, nrm] };
}
export const EAR = { drumU: 0.0267, drumY: 1.581, drumR: 0.0042, tilt: 0.2 };
// Trommelfell-Ebene: oben etwas nach außen geneigt. M(a, dy, off): a = Abstand nach innen von dieser Ebene
export function earGeo(s) {
  const F = earFrame(s), c = F.P(EAR.drumU, EAR.drumY);
  const n = F.d.clone().addScaledVector(F.up, EAR.tilt).normalize();
  const M = (a, dy, off = 0) => F.P(EAR.drumU + a - EAR.tilt * dy, EAR.drumY + dy, off);
  // Punkte jenseits der Ebene entlang der Gehörgangsachse auf die Ebene ziehen (side = +1: innen liegende Punkte)
  const clampTo = (g, side, shift = 0) => {
    const p = g.attributes.position, v = V(0, 0, 0), k = F.d.dot(n);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const dist = v.clone().sub(c).dot(n) - shift; if (dist * side > 0) { v.addScaledVector(F.d, -dist / k); p.setXYZ(i, v.x, v.y, v.z); } }
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  };
  const vest = M(0.0102, 0.0022, -0.0008);
  const cochC = vest.clone().addScaledVector(F.d, 0.0040).addScaledVector(F.up, -0.0022).addScaledVector(F.nrm, 0.0012);
  return {
    F, c, n, M, clampTo, vest, cochC,
    umbo: M(0.0019, -0.0002), malleusHead: M(0.0022, 0.0060), incusBody: M(0.0036, 0.0060, -0.0011), stapesHead: M(0.0052, 0.0020, -0.0008), footplate: M(0.0079, 0.0020, -0.0008),
    lab: { cochlea: M(0.0074, -0.0009, 0.0037), canals: M(0.0094, 0.0062, -0.0045) },   // Beschriftungspunkte an den fertigen Innenohr-Netzen
    canals: vest.clone().addScaledVector(F.up, 0.0045), quadrant: M(0.0006, -0.0022, 0.0016),      // vorderer unterer Quadrant: Ort des Röhrchens
  };
}
// Ohrtrompete; pinch (0..1) schnürt die Engstelle zu (geschwollene Schleimhaut)
export function tubeGeometry(s, pinch = 0) {
  const F = earFrame(s), k = 1 - 0.86 * pinch;
  const st = [[EAR.drumU + 0.0062, 1.5772, 0.0016], [0.0385, 1.5750, 0.0013], [0.0435, 1.5737, 0.0011 * k], [0.0490, 1.5718, 0.0011 * k], [0.0545, 1.5696, 0.0013], [0.0645, 1.5655, 0.0021]].map(([u, y, r]) => ({ c: F.P(u, y), h: r, w: r }));
  return sweep(st, F.nrm, { rings: 44, seg: 16, pow: 2 });
}
export const ANCHOR = {
  eardrum: (s) => earFrame(s).P(EAR.drumU, EAR.drumY),
  tonsil: (s) => V(s * 0.0158, 1.5385, 0.011),
  adenoid: V(0, 1.5725, 0.006),
  maxSinus: (s) => V(s * 0.029, 1.5722, 0.050),
  maxOstium: (s) => V(s * 0.0165, 1.5852, 0.050),
  frontalSinus: (s) => V(s * 0.009, 1.619, 0.071),
  sphenoidSinus: (s) => V(s * 0.0075, 1.590, 0.040),
  ethmoid: (s) => V(s * 0.0105, 1.598, 0.050),
  glottis: V(0, 1.4828, 0.0145),          // vordere Kommissur
  jawAxis: V(0, 1.578, -0.004),           // Drehachse des Kiefergelenks (quer)
  tubeMouth: (s) => V(s * 0.012, 1.5655, 0.012),
};

// Luftweg von den Nasenlöchern bis zur Luftröhre (Mittellinie in der Körpermitte)
const X = V(1, 0, 0);
const AIRWAY = [
  [0.0985, 1.5605, 0.0035, 0.0115, 0], [0.092, 1.5675, 0.0065, 0.0115, 0.2], [0.080, 1.5745, 0.0135, 0.013, 0.5], [0.062, 1.5755, 0.0155, 0.0146, 0.5],
  [0.044, 1.5705, 0.0105, 0.0142, 0.4], [0.028, 1.567, 0.009, 0.0125, 0.2], [0.013, 1.563, 0.0105, 0.012, 0], [0.0045, 1.551, 0.0092, 0.013, 0],
  [0.004, 1.535, 0.009, 0.015, 0], [0.004, 1.516, 0.0082, 0.014, 0], [0.0035, 1.501, 0.007, 0.011, 0], [0.006, 1.491, 0.0075, 0.0085, 0],
  [0.0065, 1.4828, 0.0082, 0.0056, 0], [0.0045, 1.474, 0.007, 0.007, 0], [0.003, 1.463, 0.0075, 0.008, 0], [0.0025, 1.4535, 0.0075, 0.008, 0],
].map(([z, y, h, w, taper]) => ({ c: V(0, y, z), h, w, taper }));
// Teilstück des Luftwegs (Stationen a…b), damit ein Eingriff nur den Abschnitt zeigt, um den es geht
export const airwayGeometry = (a = 0, b = AIRWAY.length - 1) => sweep(AIRWAY.slice(a, b + 1), X, { rings: a === 0 && b === AIRWAY.length - 1 ? 110 : Math.max(24, (b - a) * 9), seg: 30 });
// Nasenhöhle für die Naseneingriffe: birnenförmig (unten weit, oben schmal), hoch genug für Scheidewand und Muscheln
const NASAL = [
  [0.0985, 1.5605, 0.0035, 0.0115, 0], [0.092, 1.5675, 0.0065, 0.0115, 0.2], [0.080, 1.575, 0.016, 0.0145, 0.45], [0.062, 1.577, 0.0195, 0.0165, 0.5],
  [0.044, 1.576, 0.0185, 0.0165, 0.5], [0.028, 1.570, 0.0125, 0.0135, 0.3], [0.013, 1.563, 0.0105, 0.012, 0],
].map(([z, y, h, w, taper]) => ({ c: V(0, y, z), h, w, taper }));
export const nasalGeometry = () => sweep(NASAL, X, { rings: 60, seg: 36, pow: 2.1 });
// Nasenmuschel: Wulst, der an der Seitenwand ansetzt, zur Mitte zieht und sich nach unten einrollt.
// root = Ansatz [x, y] (x für die linke Seite), len = Länge des Querschnitts, r0/r1 = Dicke am Ansatz / am freien Rand
export function conchaGeometry(s, { root, len, r0 = 0.0009, r1 = 0.0021, z0 = 0.03, z1 = 0.072, curl = 2.3, tilt = 0.25, drop = 0.004 }) {
  const NT = 14, NZ = 28, pos = [], idx = [];
  const ringPts = (k, dy) => {       // Umriss eines Querschnitts, k = Größe (zu den Enden hin kleiner)
    const cl = []; let x = root[0], y = root[1] + dy;
    for (let i = 0; i <= NT; i++) {
      const t = i / NT, phi = tilt + curl * t ** 1.4, r = (r0 + (r1 - r0) * (t * t * (3 - 2 * t))) * (0.45 + 0.55 * k);
      cl.push({ x, y, nx: Math.sin(phi), ny: -Math.cos(phi), r });
      x -= Math.cos(phi) * (len * k / NT); y -= Math.sin(phi) * (len * k / NT);
    }
    const out = cl.map((c) => [c.x + c.nx * c.r, c.y + c.ny * c.r]);
    const e = cl[NT], ph = tilt + curl;                                   // runder freier Rand
    for (let j = 1; j < 6; j++) { const a = (j / 6) * Math.PI, dx = -Math.cos(ph), dyy = -Math.sin(ph); out.push([e.x + (e.nx * Math.cos(a) + dx * Math.sin(a)) * e.r, e.y + (e.ny * Math.cos(a) + dyy * Math.sin(a)) * e.r]); }
    for (let i = NT; i >= 0; i--) out.push([cl[i].x - cl[i].nx * cl[i].r, cl[i].y - cl[i].ny * cl[i].r]);
    return out;
  };
  let M = 0;
  for (let j = 0; j <= NZ; j++) {
    const u = j / NZ, k = Math.sin(Math.PI * (0.08 + 0.84 * u)) ** 0.6, ring = ringPts(k, -drop * (u - 0.35) ** 2 * 4);
    M = ring.length; for (const [x, y] of ring) pos.push(s * x, y, z0 + (z1 - z0) * u);
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < M; i++) { const a = j * M + i, b = j * M + (i + 1) % M, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
  for (const j of [0, NZ]) {        // Enden schließen
    const c = pos.length / 3; let cx = 0, cy = 0; for (let i = 0; i < M; i++) { cx += pos[(j * M + i) * 3]; cy += pos[(j * M + i) * 3 + 1]; }
    pos.push(cx / M, cy / M, pos[j * M * 3 + 2] + (j ? 0.0012 : -0.0012));
    for (let i = 0; i < M; i++) idx.push(j * M + i, j * M + (i + 1) % M, c);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return orient(g);
}
export const CONCHA = { inferior: { root: [0.0128, 1.5748], len: 0.0098, r0: 0.001, r1: 0.0024, z0: 0.03, z1: 0.074 }, middle: { root: [0.0099, 1.5888], len: 0.0072, r0: 0.0008, r1: 0.0017, z0: 0.032, z1: 0.068, curl: 2.0 } };
// Mundhöhle: open = 0 Ruhelage (schmaler Spalt über der Zunge) … 1 Zunge heruntergedrückt
export function oralGeometry(open = 0) {
  // Boden folgt dem geöffneten Unterkiefer (vorn weit, hinten wenig) und der heruntergedrückten Zunge
  const st = [[0.086, 1.5435, 1.5395, 0.012, 0.032], [0.074, 1.5515, 1.5455, 0.017, 0.03], [0.056, 1.553, 1.546, 0.0195, 0.025], [0.038, 1.553, 1.546, 0.0195, 0.02], [0.022, 1.552, 1.543, 0.0175, 0.015], [0.008, 1.549, 1.537, 0.014, 0.008]]
    .map(([z, roof, floor, w, drop]) => { const f = floor - drop * open; return { c: V(0, (roof + f) / 2, z), h: (roof - f) / 2, w, taper: 0 }; });
  return sweep(st, X, { rings: 30, seg: 26, pow: 2.8 });
}

// Lippen als geschlossener Ring um den Mund; open = 0 geschlossen … 1 weit geöffnet (Unterlippe folgt dem Unterkiefer)
export function lipGeometry(open = 0) {
  const L = (y0, z0, y1, z1) => [y0 + (y1 - y0) * open, z0 + (z1 - z0) * open];
  const up = [[0, 1.5385, 0.0915], [0.012, 1.5378, 0.0885], [0.021, 1.5362, 0.081]];
  const [cy, cz] = L(1.535, 0.0745, 1.521, 0.07), [my, mz] = L(1.5325, 0.083, 1.5045, 0.069), [by, bz] = L(1.532, 0.0905, 1.5005, 0.0715);
  const half = [...up, [0.0255 - 0.002 * open, cy, cz], [0.016, my, mz], [0, by, bz]];
  const pts = [...half, ...half.slice(1, -1).reverse().map(([x, y, z]) => [-x, y, z])].map(([x, y, z]) => V(x, y, z));
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, "centripetal"), 96, 0.0042, 14, true);
  g.computeVertexNormals();
  return g;
}

// Nasenscheidewand als Platte; bend (Meter) wölbt sie zur linken Seite des Patienten
export function septumGeometry(bend) {
  const nu = 30, nv = 18, th = 0.0013, pos = [], idx = [];
  const mid = (u, v) => {
    const zf = 0.0945 - 0.024 * v ** 1.6;
    const z = 0.0265 + u * (zf - 0.0265), y = 1.5578 + v * 0.0375;
    const x = bend * Math.exp(-(((z - 0.066) / 0.03) ** 2 + ((y - 1.5715) / 0.0085) ** 2)) - bend * 0.22 * Math.exp(-(((z - 0.066) / 0.03) ** 2 + ((y - 1.587) / 0.006) ** 2));   // Biegung reicht bis zur Vorderkante, damit sie von vorn zu sehen ist
    return [x, y, z];
  };
  for (const sgn of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z] = mid(i / nu, j / nv); pos.push(x + sgn * th, y, z); }
  const N = (nu + 1) * (nv + 1), id = (l, i, j) => l * N + j * (nu + 1) + i;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    idx.push(id(0, i, j), id(0, i + 1, j), id(0, i, j + 1), id(0, i + 1, j), id(0, i + 1, j + 1), id(0, i, j + 1));
    idx.push(id(1, i, j), id(1, i, j + 1), id(1, i + 1, j), id(1, i + 1, j), id(1, i, j + 1), id(1, i + 1, j + 1));
  }
  const rim = [];
  for (let i = 0; i < nu; i++) rim.push([i, 0]); for (let j = 0; j < nv; j++) rim.push([nu, j]);
  for (let i = nu; i > 0; i--) rim.push([i, nv]); for (let j = nv; j > 0; j--) rim.push([0, j]);
  for (let k = 0; k < rim.length; k++) {
    const [i0, j0] = rim[k], [i1, j1] = rim[(k + 1) % rim.length];
    idx.push(id(0, i0, j0), id(1, i0, j0), id(0, i1, j1), id(0, i1, j1), id(1, i0, j0), id(1, i1, j1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return orient(g);
}

// Stimmlippe: Keil von der vorderen Kommissur nach hinten, Drehpunkt vorn
function vocalFoldGeometry(s) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.lineTo(s * 0.0003, -0.0146); sh.lineTo(s * 0.0082, -0.0140); sh.lineTo(s * 0.0036, -0.0014); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.0034, bevelEnabled: true, bevelThickness: 0.0007, bevelSize: 0.0005, bevelSegments: 4 });
  g.rotateX(Math.PI / 2);       // Form liegt jetzt in der x-z-Ebene, Dicke nach unten
  return orient(g.toNonIndexed());
}

// Abflussweg der Kieferhöhle in den mittleren Nasengang; k weitet ihn (nach der Operation)
export function ostiumGeometry(s, k = 1) {
  const r = 0.00135 * k;
  const st = [[0.0245, 1.5795], [0.0205, 1.5832], [0.0165, 1.5852], [0.0125, 1.5858], [0.0092, 1.5842]].map(([x, y]) => ({ c: V(s * x, y, 0.050), h: r, w: r * 1.5 }));
  return sweep(st, V(0, 0, 1), { rings: 24, seg: 16, pow: 2 });
}
// Kieferhöhle mit Sekretspiegel: Form der Höhle, oben bei "level" (0..1) flach abgeschnitten
export function sinusFill(s, level) {
  const c = ANCHOR.maxSinus(s), g = blob(c, 0.0100, 0.0113, 0.0132, 0.04);
  const p = g.attributes.position, top = c.y - 0.0113 + 0.0226 * level;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > top) p.setY(i, top);
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}
// Paukenhöhle (Form für Hohlraum und Erguss); level < 1 schneidet oben flach ab
export function tympanumGeometry(s, level = 1, shrink = 0) {
  const F = earFrame(s), c = F.P(EAR.drumU + 0.0038, 1.5822);
  const g = blob(c, 0.0042 - shrink, 0.0078 - shrink, 0.0052 - shrink, 0.03, F.basis);
  earGeo(s).clampTo(g, -1, shrink);                    // Außenwand liegt in der Ebene des Trommelfells
  if (level < 1) {
    const p = g.attributes.position, top = c.y - 0.0078 + 0.0156 * level;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > top) p.setY(i, top);
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  }
  return g;
}

// Fertige Netze (Z-Anatomy, CC BY-SA 4.0) aus models/real.json. Liefert real(id, s): Geometrie für die Körperseite s oder null.
export async function loadReal(url) {
  let meta = null;
  try { const r = await fetch(url + "real.json"); if (r.ok) meta = await r.json(); } catch { /* ohne Datei bleiben die schematischen Formen */ }
  const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;
  return (id, s = 1) => {
    const p = meta && meta.parts[id]; if (!p) return null;
    const q = new Uint16Array(bytes(p.pos)), pos = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) pos[i] = p.min[i % 3] + q[i] * p.scale[i % 3];
    const idx = p.w === 4 ? new Uint32Array(bytes(p.idx)) : new Uint16Array(bytes(p.idx));
    if (s < 0) { for (let i = 0; i < pos.length; i += 3) pos[i] = -pos[i]; for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  };
}

// Gescannter Kopf für die Hautansicht (models/face.json, Lee Perry-Smith, CC BY 3.0). Liefert ein fertiges Netz oder null.
export const FACE_FIT = { s: 0.040, x: 0, y: 1.546, z: 0.001, rx: 0 };
export async function loadFace(url) {
  let d = null;
  try { const r = await fetch(url + "face.json"); if (r.ok) d = await r.json(); } catch { /* ohne Datei bleibt die Haut des Anatomiemodells */ }
  if (!d) return null;
  const buf = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(buf(d.pos)), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(buf(d.nrm)), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(buf(d.uv)), 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf(d.idx)), 1));
  const tex = (src, srgb) => { const t = new THREE.TextureLoader().load(src); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const m = new THREE.MeshPhysicalMaterial({ map: tex(d.color, true), normalMap: tex(d.normal, false), roughness: 0.58, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffd9c8), clearcoat: 0.08, clearcoatRoughness: 0.6, side: THREE.DoubleSide });
  // Hals läuft nach unten gerastert aus, wie beim Anatomiemodell
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFade = { value: FACE_FADE }; Object.assign(sh.uniforms, FACE_CUT);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vWy; varying vec3 vWp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp = (modelMatrix * vec4(position, 1.0)).xyz; vWy = vWp.y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vWy; varying vec3 vWp; uniform vec2 uFade; uniform vec4 uCutC; uniform vec3 uCutN;")
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n{ float k = smoothstep(uFade.x, uFade.y, vWy); vec2 q = floor(gl_FragCoord.xy); float dth = fract(52.9829189 * fract(0.06711056 * q.x + 0.00583715 * q.y)); if (uCutC.w > 0.0) { vec3 r = vWp - uCutC.xyz; if (dot(r, uCutN) > 0.0) discard; k = 1.0 - smoothstep(uCutC.w * 0.72, uCutC.w, length(r)); } if (k < dth) discard; }");
  };
  const mesh = new THREE.Mesh(g, m), F = FACE_FIT;
  // Der Scan hat die Augen geschlossen. Offene Augen liegen als dünne, der Lidwölbung folgende Flächen direkt auf den Lidern.
  try {
    const uv = g.attributes.uv, pos = g.attributes.position, ray = new THREE.Raycaster(), eyes = new THREE.Group(); mesh.updateMatrixWorld();
    const cvs = document.createElement("canvas"); cvs.width = 512; cvs.height = 256;
    for (const [eu, ev, k] of FACE_EYES) {
      let best = 0, bd = 1e9; for (let i = 0; i < uv.count; i++) { const dd = (uv.getX(i) - eu) ** 2 + (uv.getY(i) - ev) ** 2; if (dd < bd) { bd = dd; best = i; } }
      const cx = pos.getX(best), cy = pos.getY(best) + 0.03, W = 0.37, H = 0.155, nx = 20, ny = 10, P = [], U = [], I = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const x = cx + (i / nx - 0.5) * 2 * W, y = cy + (j / ny - 0.5) * 2 * H; ray.set(new THREE.Vector3(x, y, 10), new THREE.Vector3(0, 0, -1));
        const h = ray.intersectObject(mesh, false)[0]; P.push(x, y, (h ? h.point.z : pos.getZ(best)) + 0.012); U.push(k > 0 ? i / nx : 1 - i / nx, j / ny);
      }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; I.push(q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1); }
      const eg = new THREE.BufferGeometry(); eg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); eg.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); eg.setIndex(I); eg.computeVertexNormals();
      eyes.add(new THREE.Mesh(eg, null));
    }
    // Zeichnung eines offenen Auges (für das rechte Bildauge, das andere wird gespiegelt): Lidspalte, Augenweiß, Iris, Pupille, Lidschatten, Wimpernrand
    const c = cvs.getContext("2d"), ex = 256, ey = 128, w = 236, h = 92;
    const upper = () => { c.moveTo(ex - w, ey + 14); c.bezierCurveTo(ex - w * 0.5, ey - h * 1.25, ex + w * 0.45, ey - h * 1.15, ex + w, ey + 4); };
    const shape = () => { c.beginPath(); upper(); c.bezierCurveTo(ex + w * 0.4, ey + h * 0.95, ex - w * 0.45, ey + h * 0.9, ex - w, ey + 14); c.closePath(); };
    c.save(); shape(); c.clip();
    let gr = c.createRadialGradient(ex, ey, 20, ex, ey, w); gr.addColorStop(0, "#f3efea"); gr.addColorStop(0.7, "#e6dcd5"); gr.addColorStop(1, "#cf9d95");
    c.fillStyle = gr; c.fillRect(0, 0, 512, 256);
    const ix = ex + 6, iy = ey - 12, ir = 84;
    gr = c.createRadialGradient(ix, iy, 8, ix, iy, ir); gr.addColorStop(0, "#5a4632"); gr.addColorStop(0.35, "#5e7482"); gr.addColorStop(0.85, "#465e6c"); gr.addColorStop(1, "#1d2a33");
    c.fillStyle = gr; c.beginPath(); c.arc(ix, iy, ir, 0, 7); c.fill();
    for (let i = 0; i < 70; i++) { const t = i / 70 * 6.283; c.strokeStyle = i % 2 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)"; c.lineWidth = 2; c.beginPath(); c.moveTo(ix + Math.cos(t) * 30, iy + Math.sin(t) * 30); c.lineTo(ix + Math.cos(t) * 78, iy + Math.sin(t) * 78); c.stroke(); }
    c.fillStyle = "#08080a"; c.beginPath(); c.arc(ix, iy, 31, 0, 7); c.fill();
    c.fillStyle = "rgba(255,255,255,0.9)"; c.beginPath(); c.ellipse(ix - 26, iy - 24, 11, 8, -0.5, 0, 7); c.fill();
    gr = c.createLinearGradient(0, ey - h, 0, ey - 10); gr.addColorStop(0, "rgba(50,26,22,0.75)"); gr.addColorStop(1, "rgba(50,26,22,0)"); c.fillStyle = gr; c.fillRect(0, 0, 512, ey);
    c.fillStyle = "rgba(214,120,110,0.55)"; c.beginPath(); c.ellipse(ex + w - 26, ey + 8, 26, 16, 0, 0, 7); c.fill();       // Tränenwärzchen im inneren Augenwinkel
    c.restore();
    c.strokeStyle = "rgba(44,26,20,0.95)"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); upper(); c.stroke();
    c.strokeStyle = "rgba(160,104,94,0.8)"; c.lineWidth = 4; shape(); c.stroke();
    const et = new THREE.CanvasTexture(cvs); et.colorSpace = THREE.SRGBColorSpace; et.anisotropy = 8;
    const em = new THREE.MeshPhysicalMaterial({ map: et, transparent: true, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    for (const e of eyes.children) { e.material = em; e.renderOrder = 2; }
    mesh.add(eyes); mesh.userData.eyes = eyes;
  } catch (err) { console.warn("eyes", err); }
  mesh.scale.setScalar(F.s); mesh.position.set(F.x, F.y, F.z); mesh.rotation.x = F.rx; mesh.visible = false;
  return mesh;
}
export const FACE_FADE = new THREE.Vector2(1.47, 1.5);
// Augenmitten im Farbbild (uv) und Seite
export const FACE_EYES = [[0.427, 0.712, 1], [0.569, 0.712, -1]];
// Ausschnitt für Eingriffe am Ohr: nur die Haut im Umkreis uCutC.w um uCutC.xyz bleibt, und nur hinter der Ebene mit Normale uCutN (w = 0: ganzer Kopf)
export const FACE_CUT = { uCutC: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutN: { value: new THREE.Vector3(0, 0, 1) } };

export function addExtras(viewer, real = () => null) {
  const add = (id, key, group, geometry, tissue, o = {}) => {
    const part = viewer.addPart({ id, name: key, group, geometry, tissue, extra: true, lumen: !!o.lumen, alpha: o.alpha ?? 1, noClip: !!o.noClip });
    part.nameKey = key; part.side = o.side || ""; part.auto = o.auto !== false;
    if (o.position) part.mesh.position.copy(o.position);
    return part;
  };
  // Luftwege
  add("X_AIRWAY", "x airway", "nose", airwayGeometry(), "wall", { lumen: true });
  add("X_ORAL", "x oral cavity", "throat", oralGeometry(0), "wall", { lumen: true });
  add("X_SEPTUM", "x nasal septum", "nose", septumGeometry(0), "septum");
  add("X_UVULA", "x uvula", "throat", merge([blob(V(0, 1.5455, 0.012), 0.0042, 0.003, 0.005), blob(V(0, 1.5405, 0.0108), 0.0024, 0.0048, 0.0025)]), "mucosa");
  add("X_ADENOID", "x adenoid", "throat", blob(ANCHOR.adenoid, 0.0085, 0.0042, 0.0062, 0.09), "tonsil");

  for (const s of [1, -1]) {
    const S = s > 0 ? "L" : "R", F = earFrame(s), P = F.P;
    // ---- Ohr ----
    const E = earGeo(s), M = E.M, R = EAR.drumR;
    // Gehörgang: endet genau in der (geneigten) Ebene des Trommelfells
    const canal = [[-0.0025, 1.5794, 0.0048], [0.002, 1.5800, 0.0044], [0.009, 1.5822, 0.004], [0.018, 1.5818, 0.0039], [EAR.drumU - 0.003, EAR.drumY, R], [EAR.drumU + 0.0016, EAR.drumY, R]].map(([u, y, r]) => ({ c: P(u, y), h: r, w: r }));
    add("X_CANAL_" + S, "x ear canal", "ear", E.clampTo(sweep(canal, F.nrm, { rings: 48, seg: 28, pow: 2 }), 1), "canalskin", { side: S, lumen: true });
    add("X_TYMP_" + S, "x tympanic cavity", "ear", tympanumGeometry(s), "wall", { side: S, lumen: true });
    add("X_TUBE_" + S, "x eustachian tube", "ear", tubeGeometry(s), "wall", { side: S, lumen: true });
    // Trommelfell: dünne, flach trichterförmige Membran (Spitze = Umbo nach innen) mit Faserring am Rand
    const drumQ = quatY(E.n);
    const prof = [[0.00001, 0.00165], [0.0009, 0.00135], [0.0022, 0.00078], [0.0034, 0.00028], [R, 0.00002], [R, -0.00012], [0.0034, 0.00014], [0.0022, 0.00064], [0.0009, 0.00121], [0.00001, 0.0015]].map(([r, h]) => new THREE.Vector2(r, h));
    add("X_DRUM_" + S, "x eardrum", "ear", merge([at(new THREE.LatheGeometry(prof, 56), E.c, drumQ), at(new THREE.TorusGeometry(R, 0.00034, 10, 56), E.c, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), E.n))]), "drum", { side: S, noClip: true });
    // Gehörknöchelchen
    add("X_MALLEUS_" + S, "x malleus", "ear", real("R_MALLEUS", s) || merge([
      taperTube([E.umbo, M(0.0013, 0.0016), M(0.0009, 0.0031), M(0.0013, 0.0044), M(0.0019, 0.0054)], [0.0002, 0.00027, 0.00036, 0.00034, 0.0005]),   // Griff und Hals
      blob(M(0.0005, 0.0032), 0.00042, 0.00042, 0.00042),                                                                                             // kurzer Fortsatz
      blob(E.malleusHead, 0.00115, 0.0014, 0.00115),                                                                                                  // Kopf
    ]), "ossicle", { side: S, noClip: true });
    add("X_INCUS_" + S, "x incus", "ear", real("R_INCUS", s) || merge([
      blob(E.incusBody, 0.0013, 0.00115, 0.0012),
      taperTube([E.incusBody, M(0.0040, 0.0059, -0.0026), M(0.0043, 0.0057, -0.0040)], [0.0008, 0.0005, 0.00026]),                                  // kurzer Schenkel nach hinten
      taperTube([E.incusBody, M(0.0040, 0.0042, -0.0010), M(0.0043, 0.0024, -0.0008), M(0.0049, 0.0020, -0.0008)], [0.0007, 0.0004, 0.00027, 0.0003]), // langer Schenkel mit Linsenfortsatz
    ]), "ossicle", { side: S, noClip: true });
    // Steigbügel: Köpfchen, zwei Schenkel als Bogen, ovale Fußplatte im ovalen Fenster
    const w = F.nrm.clone().multiplyScalar(0.5).addScaledVector(F.up, 0.86).normalize();
    const sh = E.stapesHead, fp = E.footplate, midS = sh.clone().lerp(fp, 0.55);
    const crus = (k) => taperTube([sh, midS.clone().addScaledVector(w, k * 0.00105), fp.clone().addScaledVector(w, k * 0.00115)], [0.00022, 0.00017, 0.0002], { seg: 10 });
    add("X_STAPES_" + S, "x stapes", "ear", real("R_STAPES", s) || merge([blob(sh, 0.00036, 0.00036, 0.00036), crus(1), crus(-1), blob(fp, 0.00022, 0.0016, 0.00075, 0, [F.d, w, F.d.clone().cross(w).normalize()])]), "ossicle", { side: S, noClip: true });
    // Hörschnecke: Schneckenhaus mit zweieinhalb aneinanderliegenden Windungen, zur Spitze hin enger
    const axis = F.nrm.clone().multiplyScalar(0.78).addScaledVector(F.d, -0.3).addScaledVector(F.up, -0.18).normalize();
    const toV = E.vest.clone().sub(E.cochC); toV.addScaledVector(axis, -toV.dot(axis)).normalize();
    const e2 = axis.clone().cross(toV).normalize();
    const cp = [], cr = [];
    for (let i = 0; i <= 120; i++) {
      const t = i / 120, a = t * 2.6 * Math.PI * 2, r = 0.0036 * (1 - 0.76 * t);
      cp.push(E.cochC.clone().addScaledVector(toV, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r).addScaledVector(axis, 0.0040 * t)); cr.push(0.00158 * (1 - 0.56 * t));
    }
    add("X_COCHLEA_" + S, "x cochlea", "ear", real("R_COCHLEA", s) || taperTube(cp, cr, { seg: 16, steps: 260 }), "labyrinth", { side: S, noClip: true });
    // Vorhof und drei Bogengänge, etwa rechtwinklig zueinander, jeweils mit Ampulle
    const B = E.vest;
    const loop = (c, a1, a2, r) => { const pts = []; for (let i = 0; i <= 20; i++) { const a = -0.62 + (i / 20) * (Math.PI + 1.24); pts.push(c.clone().addScaledVector(a1, Math.cos(a) * r).addScaledVector(a2, Math.sin(a) * r)); } return taperTube(pts, [0.00062, 0.0004, 0.0004, 0.0004, 0.00046], { seg: 10, steps: 60 }); };
    add("X_CANALS_" + S, "x semicircular canals", "ear", real("R_VESTIBULE", s) || merge([
      blob(B, 0.0023, 0.0021, 0.0021),
      loop(B.clone().addScaledVector(F.up, 0.0016).addScaledVector(F.d, 0.0006), F.d, F.up, 0.0031),                                                   // oberer
      loop(B.clone().addScaledVector(F.up, 0.0012).addScaledVector(F.nrm, -0.0012), F.nrm.clone().negate(), F.up, 0.0029),                             // hinterer
      loop(B.clone().addScaledVector(F.nrm, -0.0010).addScaledVector(F.d, -0.0004), F.nrm.clone().negate(), F.d.clone().negate(), 0.0028),             // seitlicher
      taperTube([B, B.clone().lerp(cp[0], 0.6), cp[0]], [0.0015, 0.0015, 0.0015], { seg: 12 }),
    ]), "labyrinth", { side: S, noClip: true });
    const nEnd = E.cochC.clone().addScaledVector(F.d, 0.0105).addScaledVector(F.up, 0.0030);
    add("X_NERVE_" + S, "x auditory nerve", "ear", real("R_NERVE", s) || merge([
      taperTube([E.cochC.clone().addScaledVector(axis, 0.0004), E.cochC.clone().addScaledVector(F.d, 0.0045).addScaledVector(F.up, 0.0012), nEnd], [0.0009, 0.0011, 0.0012]),
      taperTube([B.clone().addScaledVector(F.d, 0.0012), B.clone().addScaledVector(F.d, 0.0052).addScaledVector(F.up, 0.0014), nEnd], [0.0006, 0.0008, 0.0009]),
    ]), "nerve", { side: S, noClip: true });
    // ---- Rachen ----
    add("X_TONSIL_" + S, "x palatine tonsil", "throat", tonsilGeometry(s), "tonsil", { side: S, position: ANCHOR.tonsil(s) });
    const arch = (pts, r) => orient(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => V(s * x, y, z))), 24, r, 10, false));
    add("X_ARCH_" + S, "x palatal arch", "throat", merge([
      arch([[0, 1.548, 0.0162], [0.0095, 1.5465, 0.0175], [0.0158, 1.539, 0.018], [0.0176, 1.526, 0.0185], [0.0168, 1.514, 0.0185]], 0.0024),
      arch([[0, 1.5468, 0.0095], [0.0085, 1.5445, 0.006], [0.0138, 1.536, 0.003], [0.0149, 1.523, 0.002], [0.014, 1.511, 0.002]], 0.002),
    ]), "mucosa", { side: S });
    const tm = ANCHOR.tubeMouth(s);
    add("X_TORUS_" + S, "x tube opening", "throat", orient(at(new THREE.TorusGeometry(0.0026, 0.0011, 10, 24), tm.clone().add(V(-s * 0.0004, 0, 0)), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(s, 0, 0)))), "mucosa", { side: S });
    // ---- Nase und Nebenhöhlen ----
    add("X_MIDCONCHA_" + S, "x middle concha", "nose", conchaGeometry(s, CONCHA.middle), "mucosa", { side: S });
    add("X_MAXSINUS_" + S, "x maxillary sinus", "nose", blob(ANCHOR.maxSinus(s), 0.0105, 0.0118, 0.0138, 0.04), "sinus", { side: S, lumen: true });
    add("X_OSTIUM_" + S, "x sinus opening", "nose", ostiumGeometry(s), "sinus", { side: S, lumen: true });
    add("X_FRONTSINUS_" + S, "x frontal sinus", "nose", blob(ANCHOR.frontalSinus(s), 0.0068, 0.0098, 0.0042, 0.05), "sinus", { side: S, lumen: true });
    add("X_SPHENSINUS_" + S, "x sphenoid sinus", "nose", blob(ANCHOR.sphenoidSinus(s), 0.0058, 0.0075, 0.012, 0.05), "sinus", { side: S, lumen: true });
    add("X_ETHMOID_" + S, "x ethmoid cells", "nose", merge([blob(ANCHOR.ethmoid(s), 0.0036, 0.0046, 0.0055), blob(ANCHOR.ethmoid(s).add(V(s * 0.001, 0.0005, -0.011)), 0.0038, 0.0046, 0.0055), blob(ANCHOR.ethmoid(s).add(V(0, 0.001, 0.0105)), 0.0032, 0.004, 0.0048)]), "sinus", { side: S, lumen: true });
    // ---- Kehlkopf ----
    add("X_VF_" + S, "x vocal fold", "larynx", vocalFoldGeometry(s), "vocal", { side: S, position: ANCHOR.glottis });
  }
  // echte Teile, die im Schnitt durch die schematischen ersetzt werden
  for (const p of viewer.parts.values()) if (/^Vomer$|^Septal nasal cartilage$|vocal ligament|vocalis$|conus elasticus|thyro-arytenoid$|pharyngeal constrictor|palatopharyngeus|salpingopharyngeus|stylopharyngeus|veli palatini|Uvular muscle|raphe/i.test(p.name)) p.hideInSection = true;
}

// Gruppen von Ergänzungen, die außerhalb des Schnitts über die Schalter eingeblendet werden
export const EXTRA_SETS = {
  ear: (S) => ["X_CANAL_", "X_TYMP_", "X_DRUM_", "X_MALLEUS_", "X_INCUS_", "X_STAPES_", "X_COCHLEA_", "X_CANALS_", "X_NERVE_", "X_TUBE_"].map((p) => p + S),
  sinuses: ["X_MAXSINUS_L", "X_MAXSINUS_R", "X_FRONTSINUS_L", "X_FRONTSINUS_R", "X_SPHENSINUS_L", "X_SPHENSINUS_R", "X_ETHMOID_L", "X_ETHMOID_R"],
  tonsils: ["X_TONSIL_L", "X_TONSIL_R", "X_ADENOID", "X_UVULA"],
};
