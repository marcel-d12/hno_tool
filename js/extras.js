// Schematische Ergänzungen: Strukturen, die im BodyParts3D-Datensatz fehlen (Mittel- und Innenohr,
// Mandeln, Nebenhöhlen, Stimmlippen). Lage und Größe folgen der Anatomie, die Form ist vereinfacht.
import * as THREE from "three";

// mehrere Geometrien zu einer zusammenfügen (ohne Index)
export function merge(geos) {
  const pos = [], nor = [];
  for (const g0 of geos) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (geo, p, rot, scale) => {
  const m = new THREE.Matrix4().compose(p, rot || new THREE.Quaternion(), scale || V(1, 1, 1));
  return geo.applyMatrix4(m);
};
const quatY = (dir) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
const stick = (a, b, r) => at(new THREE.CapsuleGeometry(r, a.distanceTo(b), 4, 10), a.clone().add(b).multiplyScalar(0.5), quatY(b.clone().sub(a)));
const blob = (c, rx, ry, rz, lumps = 0) => {
  const g = new THREE.SphereGeometry(1, 28, 20);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i));
    const k = 1 + lumps * (Math.sin(v.x * 7 + v.y * 5) * Math.cos(v.z * 6 + v.y * 3));
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  g.computeVertexNormals();
  return at(g, c, null, V(rx, ry, rz));
};

// Ankerpunkte (Meter, Kopf-Koordinaten des Modells). s = +1 linke Seite des Patienten, -1 rechte.
export const ANCHOR = {
  eardrum: (s) => V(s * 0.046, 1.581, -0.004),
  tonsil: (s) => V(s * 0.0165, 1.5385, 0.011),
  adenoid: V(0, 1.574, 0.004),
  maxSinus: (s) => V(s * 0.027, 1.578, 0.052),
  maxOstium: (s) => V(s * 0.0175, 1.5885, 0.049),
  frontalSinus: (s) => V(s * 0.011, 1.623, 0.068),
  sphenoidSinus: (s) => V(s * 0.008, 1.597, 0.022),
  glottis: V(0, 1.4828, 0.0145),          // vordere Kommissur
  jawAxis: V(0, 1.578, -0.004),           // Drehachse des Kiefergelenks (quer)
};

export function septumGeometry(bend) {
  // Platte in der Mittelebene; bend (Meter) wölbt sie zur linken Seite des Patienten
  const g = new THREE.PlaneGeometry(1, 1, 30, 18);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5;         // 0..1
    const front = 0.4 + 0.6 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.5); // vorn unten zur Nasenspitze
    const z = 0.014 + u * (0.050 + 0.040 * (1 - Math.abs(v - 0.35)) * front);
    const y = 1.556 + v * 0.041;
    const x = bend * Math.exp(-(((z - 0.058) / 0.019) ** 2 + ((y - 1.572) / 0.011) ** 2));
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

function vocalFoldGeometry(s) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.lineTo(s * 0.0004, -0.0142); sh.lineTo(s * 0.0078, -0.0136); sh.lineTo(s * 0.0034, -0.0016); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.0026, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0004, bevelSegments: 3 });
  g.rotateX(Math.PI / 2);       // Form liegt jetzt in der x-z-Ebene, Dicke nach unten
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

export function addExtras(viewer) {
  const add = (id, key, group, geometry, color, opts = {}) => {
    const part = viewer.addPart({ id, name: key, group, geometry, color, extra: true });
    part.nameKey = key; part.side = opts.side || ""; part.alpha = opts.alpha ?? 1;
    if (opts.position) part.mesh.position.copy(opts.position);
    return part;
  };
  for (const s of [1, -1]) {
    const S = s > 0 ? "L" : "R";
    const E = ANCHOR.eardrum(s);
    const med = V(-s, 0, 0);                       // nach innen
    const P = (m, up, fwd) => E.clone().add(V(-s * m, up, fwd));
    // Gehörgang
    const canal = new THREE.CatmullRomCurve3([V(s * 0.071, 1.5792, -0.0065), V(s * 0.061, 1.5822, -0.003), V(s * 0.053, 1.5816, -0.0045), E.clone().add(V(s * 0.0004, 0, 0))]);
    add("X_CANAL_" + S, "x ear canal", "ear", new THREE.TubeGeometry(canal, 40, 0.0038, 20, false), 0xe7b6a0, { side: S, alpha: 0.42 });
    // Trommelfell: flacher Trichter, Spitze (Umbo) nach innen
    const drum = new THREE.LatheGeometry([new THREE.Vector2(0.00001, 0.0011), new THREE.Vector2(0.0022, 0.0005), new THREE.Vector2(0.0042, 0)], 36);
    add("X_DRUM_" + S, "x eardrum", "ear", at(drum, E, quatY(med)), 0xd9d3c7, { side: S, alpha: 0.72 });
    // Gehörknöchelchen
    const mHead = P(0.0034, 0.0056, 0.0004);
    add("X_MALLEUS_" + S, "x malleus", "ear", merge([stick(P(0.0013, 0.0002, 0), P(0.0024, 0.0042, 0.0003), 0.00036), blob(mHead, 0.0013, 0.0015, 0.0012)]), 0xf3ecd8, { side: S });
    const iBody = P(0.0036, 0.0054, -0.0022);
    add("X_INCUS_" + S, "x incus", "ear", merge([blob(iBody, 0.0013, 0.0012, 0.0015), stick(iBody, P(0.0046, 0.0022, -0.0022), 0.00034), stick(iBody, P(0.0034, 0.005, -0.0048), 0.00034)]), 0xeee3c6, { side: S });
    const st0 = P(0.0048, 0.0021, -0.0022), st1 = P(0.0074, 0.0021, -0.0022);
    const ring = at(new THREE.TorusGeometry(0.0011, 0.00024, 8, 20), st0.clone().lerp(st1, 0.5), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), V(1.15, 1, 1));
    add("X_STAPES_" + S, "x stapes", "ear", merge([ring, blob(st1, 0.00028, 0.0013, 0.0008), blob(st0, 0.0004, 0.0004, 0.0004)]), 0xe9dcb8, { side: S });
    // Hörschnecke: 2,5 Windungen
    const C = P(0.0105, 0.0002, 0.0052);
    const axis = V(s * 0.45, -0.25, 0.86).normalize();
    const e1 = V(0, 1, 0).cross(axis).normalize(), e2 = axis.clone().cross(e1);
    const pts = [];
    for (let i = 0; i <= 90; i++) {
      const t = i / 90, a = t * 2.6 * Math.PI * 2, r = 0.0043 * (1 - 0.7 * t);
      pts.push(C.clone().add(e1.clone().multiplyScalar(Math.cos(a) * r)).add(e2.clone().multiplyScalar(Math.sin(a) * r)).add(axis.clone().multiplyScalar(0.0046 * t)));
    }
    add("X_COCHLEA_" + S, "x cochlea", "ear", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.00115, 10, false), 0x8fb8e0, { side: S });
    // Bogengänge
    const B = P(0.0098, 0.0048, -0.0052);
    const tor = (euler, off) => at(new THREE.TorusGeometry(0.0031, 0.00048, 8, 30), B.clone().add(off), new THREE.Quaternion().setFromEuler(euler));
    add("X_CANALS_" + S, "x semicircular canals", "ear", merge([
      tor(new THREE.Euler(0, s * 0.8, 0), V(0, 0.0026, 0.0012)), tor(new THREE.Euler(0, s * -0.75, 0), V(0, 0.002, -0.0026)), tor(new THREE.Euler(Math.PI / 2, 0, 0), V(s * 0.0022, 0.0002, -0.0012)),
      blob(B, 0.002, 0.0022, 0.0024), stick(B, C, 0.0011),
    ]), 0x9cc7a8, { side: S });
    // Ohrtrompete
    const tube = new THREE.CatmullRomCurve3([P(0.004, -0.0012, 0.002), P(0.012, -0.006, 0.008), P(0.024, -0.014, 0.015), V(s * 0.0135, 1.5625, 0.0155)]);
    add("X_TUBE_" + S, "x eustachian tube", "ear", new THREE.TubeGeometry(tube, 40, 0.00125, 12, false), 0xe59c8f, { side: S });
    // Mandeln und Nebenhöhlen
    add("X_TONSIL_" + S, "x palatine tonsil", "throat", blob(V(0, 0, 0), 0.0058, 0.0098, 0.0068, 0.07), 0xe2777f, { side: S, position: ANCHOR.tonsil(s) });
    add("X_MAXSINUS_" + S, "x maxillary sinus", "nose", blob(ANCHOR.maxSinus(s), 0.0105, 0.0135, 0.0135, 0.05), 0x9fd0ee, { side: S, alpha: 0.5 });
    add("X_FRONTSINUS_" + S, "x frontal sinus", "nose", blob(ANCHOR.frontalSinus(s), 0.0088, 0.0098, 0.0058, 0.06), 0x9fd0ee, { side: S, alpha: 0.5 });
    add("X_SPHENSINUS_" + S, "x sphenoid sinus", "nose", blob(ANCHOR.sphenoidSinus(s), 0.0068, 0.0078, 0.0088, 0.05), 0x9fd0ee, { side: S, alpha: 0.5 });
    add("X_VF_" + S, "x vocal fold", "larynx", vocalFoldGeometry(s), 0xf5ecdd, { side: S, position: ANCHOR.glottis });
  }
  add("X_ADENOID", "x adenoid", "throat", blob(ANCHOR.adenoid, 0.0085, 0.005, 0.006, 0.09), 0xe2777f);
  add("X_SEPTUM", "x nasal septum", "nose", septumGeometry(0), 0xd9e2ea);
}

// Gruppen von Ergänzungen, die bei einer Region mit eingeblendet werden
export const EXTRA_SETS = {
  ear: (S) => ["X_CANAL_", "X_DRUM_", "X_MALLEUS_", "X_INCUS_", "X_STAPES_", "X_COCHLEA_", "X_CANALS_", "X_TUBE_"].map((p) => p + S),
  sinuses: ["X_MAXSINUS_L", "X_MAXSINUS_R", "X_FRONTSINUS_L", "X_FRONTSINUS_R", "X_SPHENSINUS_L", "X_SPHENSINUS_R"],
  tonsils: ["X_TONSIL_L", "X_TONSIL_R", "X_ADENOID"],
};
