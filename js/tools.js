// Instrumente und kleine Rechenhelfer für die Eingriffe.
import * as THREE from "three";

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
export const clamp01 = (t) => Math.max(0, Math.min(1, t));
export const seg = (t, a, b) => ease(clamp01((t - a) / (b - a)));   // Teilabschnitt einer Schritt-Animation
export const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? 0.35, metalness: o.metal ? 1 : 0, envMapIntensity: o.metal ? 1.35 : 1, clearcoat: o.metal ? 0 : 0.4, transparent: o.opacity != null, opacity: o.opacity ?? 1, side: THREE.DoubleSide });
export const quatY = (dir) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
export const sideOf = (S) => (S === "L" ? 1 : -1);
export const lerpColor = (m, a, b, k) => m.color.setHex(a).lerp(new THREE.Color(b), clamp01(k));

// Instrumente nach echten Vorbildern, Ursprung jeweils an der Spitze, Schaft entlang +Y.
// Polierter Chirurgenstahl spiegelt die Umgebung, Griffe sind matt gebürstet (blenden im OP nicht).
export const STEEL = () => new THREE.MeshPhysicalMaterial({ color: 0xaab3bc, metalness: 1, roughness: 0.2, envMapIntensity: 1.35, side: THREE.DoubleSide });
export const SATIN = () => new THREE.MeshPhysicalMaterial({ color: 0x8d969f, metalness: 1, roughness: 0.48, envMapIntensity: 1.3, side: THREE.DoubleSide });
export const DARK = () => mat(0x2b3138, { rough: 0.55 });
// Scherengriff (Blakesley, Hartmann, Mikrozangen): fester und beweglicher Griffarm mit Fingerringen, Schloss mit Schraube, Blattfeder
export function ringHandle(g, y, r) {
  const steel = STEEL(), satin = SATIN(), L = 0.056, R = 0.0102;
  for (const k of [1, -1]) {
    const ang = k > 0 ? 1.15 : 1.75, arm = new THREE.Group(); arm.position.set(0, y, 0); arm.rotation.z = k * ang; g.add(arm);
    const bar = new THREE.BoxGeometry(r * 3.4, L, r * 2.0, 1, 6, 1);
    { const p = bar.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / L + 0.5; p.setX(i, p.getX(i) * (1 - 0.35 * t) + Math.sin(t * Math.PI) * r * 2.2 * k); } bar.translate(0, L / 2, 0); bar.computeVertexNormals(); }
    arm.add(new THREE.Mesh(bar, satin));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, r * 1.7, 12, 44), satin); ring.position.set(0, L + R, 0); ring.scale.set(0.86, 1, 1); arm.add(ring);
    if (k < 0) { const rest = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, L + 2 * R, 0), V(-r * 3, L + 2 * R + 0.006, 0), V(-r * 9, L + 2 * R + 0.009, 0)]), 10, r * 1.2, 8), satin); arm.add(rest); }   // Fingerhaken
  }
  const lock = new THREE.BoxGeometry(r * 5.5, r * 9, r * 3.2); lock.translate(0, y, 0); g.add(new THREE.Mesh(lock, satin));
  const screw = new THREE.CylinderGeometry(r * 1.9, r * 1.9, r * 4.2, 16); screw.rotateX(Math.PI / 2); screw.translate(0, y, 0); g.add(new THREE.Mesh(screw, steel));
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.004, y + 0.002, 0), V(-0.016, y + 0.012, 0), V(-0.03, y + 0.014, 0)]), 12, r * 0.7, 6), steel); spring.scale.z = 2.4; g.add(spring);
}
// Fasszange (Blakesley): Rohrschaft mit aufliegender Schubstange, vorn zwei löffelförmige Mäulchen mit Gelenk. grip(o, k): 0 geschlossen … 1 offen
export function forceps(length = 0.12, r = 0.0006, jaw = 0.009) {
  const g = new THREE.Group(), steel = STEEL();
  for (const k of [1, -1]) {
    // Löffelmaul: außen gewölbt, innen flach, zur Spitze hin schmaler
    const cup = new THREE.SphereGeometry(1, 20, 14);
    { const p = cup.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i) * k; const yy = p.getY(i); if (x < 0) x *= 0.18; const w = 1 - 0.38 * Math.max(0, yy); p.setXYZ(i, k * x * r * 1.25 * w, yy * jaw / 2, p.getZ(i) * r * 1.55 * w); } cup.translate(k * r * 0.5, jaw / 2, 0); cup.computeVertexNormals(); }
    const m = new THREE.Mesh(cup, steel); m.userData.k = k; g.add(m);
  }
  const hinge = new THREE.CylinderGeometry(r * 1.3, r * 1.3, r * 3.6, 14); hinge.rotateX(Math.PI / 2); hinge.translate(0, jaw, 0); g.add(new THREE.Mesh(hinge, steel));
  const sh = new THREE.CylinderGeometry(r, r, length, 20); sh.translate(0, jaw + length / 2, 0); g.add(new THREE.Mesh(sh, steel));
  const push = new THREE.CylinderGeometry(r * 0.48, r * 0.48, length * 0.985, 10); push.translate(0, jaw + length * 0.5, r * 1.12); g.add(new THREE.Mesh(push, steel));
  const collar = new THREE.CylinderGeometry(r * 2.1, r * 1.5, 0.007, 16); collar.translate(0, jaw + length - 0.0075, 0); g.add(new THREE.Mesh(collar, SATIN()));
  ringHandle(g, jaw + length, r);
  g.userData.jaw = jaw; grip(g, 0);
  return g;
}
// Mäulchen drehen um das Gelenk am Schaftanfang
export function grip(g, k) {
  const jaw = g.userData.jaw;
  for (const m of g.children) if (m.userData.k) { const a = m.userData.k * 0.42 * k; m.rotation.z = -a; m.position.set(-Math.sin(a) * jaw, jaw - Math.cos(a) * jaw, 0); }
}
// Elevatorium nach Freer: flache, leicht gebogene Arbeitsspitze, runder Hals, achtkantiger gebürsteter Griff mit Rillen, zweites Ende hinten
export function spatula(length = 0.12, r = 0.0007) {
  const g = new THREE.Group(), steel = STEEL(), satin = SATIN();
  const blade = (sign) => { const t = new THREE.SphereGeometry(1, 20, 14); const p = t.attributes.position;
    for (let i = 0; i < p.count; i++) { const yy = p.getY(i); p.setXYZ(i, p.getX(i) * r * 2.5 * (1 - 0.25 * yy * yy), yy * 0.006, p.getZ(i) * r * 0.42 + (1 - yy) * (1 - yy) * r * 0.5); }
    t.translate(0, 0.006, 0); if (sign < 0) { t.rotateZ(Math.PI); t.translate(0, length + 0.012, 0); } t.computeVertexNormals(); return new THREE.Mesh(t, steel); };
  g.add(blade(1), blade(-1));
  for (const [y0, y1, r0, r1] of [[0.011, length * 0.34, r * 0.85, r * 1.5], [length * 0.72, length + 0.001, r * 1.5, r * 0.85]]) { const c = new THREE.CylinderGeometry(r1, r0, y1 - y0, 16); c.translate(0, (y0 + y1) / 2, 0); g.add(new THREE.Mesh(c, steel)); }
  const h = new THREE.CylinderGeometry(r * 3.1, r * 3.1, length * 0.38, 8); h.translate(0, length * 0.53, 0); g.add(new THREE.Mesh(h, satin));
  for (let i = 0; i < 14; i++) { const ring = new THREE.TorusGeometry(r * 3.12, r * 0.22, 5, 8); ring.rotateX(Math.PI / 2); ring.rotateY(Math.PI / 8); ring.translate(0, length * (0.36 + 0.026 * i), 0); g.add(new THREE.Mesh(ring, DARK())); }
  return g;
}
// Starres Endoskop (Hopkins-Optik): Stahlschaft, Okular, seitlicher Lichtanschluss mit Kabel, Lichtkegel nach vorn
export function endoscope(length = 0.14, r = 0.0014) {
  const g = new THREE.Group(), steel = STEEL(), dark = DARK();
  const sh = new THREE.CylinderGeometry(r, r, length, 18); sh.translate(0, length / 2, 0); g.add(new THREE.Mesh(sh, steel));
  const lens = new THREE.Mesh(new THREE.CircleGeometry(r * 0.75, 18), new THREE.MeshBasicMaterial({ color: 0xfff6c0, toneMapped: false, side: THREE.DoubleSide })); lens.rotation.x = Math.PI / 2; lens.position.y = -0.00005; g.add(lens);
  const cone = new THREE.ConeGeometry(0.0085, 0.02, 28, 1, true); cone.translate(0, -0.01, 0);
  g.add(new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })));
  const body = new THREE.CylinderGeometry(r * 3.2, r * 2.4, 0.022, 18); body.translate(0, length + 0.011, 0); g.add(new THREE.Mesh(body, steel));
  const post = new THREE.CylinderGeometry(r * 1.6, r * 1.6, 0.016, 12); post.rotateZ(Math.PI / 2); post.translate(0.011, length + 0.008, 0); g.add(new THREE.Mesh(post, steel));
  const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.019, length + 0.008, 0), V(0.03, length + 0.012, 0), V(0.04, length + 0.035, 0), V(0.045, length + 0.08, 0)]), 16, r * 1.5, 8); g.add(new THREE.Mesh(cable, dark));
  const eye = new THREE.CylinderGeometry(r * 5, r * 3.2, 0.012, 20); eye.translate(0, length + 0.028, 0); g.add(new THREE.Mesh(eye, dark));
  const cam = new THREE.BoxGeometry(0.02, 0.03, 0.02); cam.translate(0, length + 0.049, 0); g.add(new THREE.Mesh(cam, mat(0x4b5560, { rough: 0.5 })));
  return g;
}
export function placeRod(mesh, tip, from, back = 0) {
  const dir = from.clone().sub(tip).normalize();
  mesh.quaternion.copy(quatY(dir));
  mesh.position.copy(tip).add(dir.multiplyScalar(back));
}

// ---- Instrumente für Mandeln, Nase und Kehlkopf ----
export function longScalpel() {
  const g = new THREE.Group(), s = new THREE.Shape();
  s.moveTo(0, 0); s.quadraticCurveTo(0.0016, 0.0015, 0.0018, 0.0062); s.lineTo(0.0012, 0.0115); s.lineTo(-0.0011, 0.0115); s.quadraticCurveTo(-0.0012, 0.004, 0, 0);
  const b = new THREE.ExtrudeGeometry(s, { depth: 0.00008, bevelEnabled: true, bevelThickness: 0.0001, bevelSize: 0.00008, bevelSegments: 2, curveSegments: 16 }); b.translate(0, 0, -0.00004);
  g.add(new THREE.Mesh(b, new THREE.MeshPhysicalMaterial({ color: 0xe9eef2, metalness: 1, roughness: 0.1, envMapIntensity: 2.2, side: THREE.DoubleSide })));
  const neck = new THREE.CylinderGeometry(0.0011, 0.0013, 0.07, 14); neck.translate(0, 0.0115 + 0.035, 0); g.add(new THREE.Mesh(neck, STEEL()));
  const h = new THREE.BoxGeometry(0.0062, 0.09, 0.0026); h.translate(0, 0.126, 0); g.add(new THREE.Mesh(h, SATIN()));
  for (let i = 0; i < 18; i++) { const k = new THREE.BoxGeometry(0.0064, 0.0006, 0.0028); k.translate(0, 0.1 + i * 0.0026, 0); g.add(new THREE.Mesh(k, STEEL())); }
  return g;
}
export function bipolar() {
  const g = new THREE.Group(), blue = new THREE.MeshPhysicalMaterial({ color: 0x2f5fa8, roughness: 0.35, clearcoat: 0.6 });
  for (const k of [1, -1]) {
    const arm = new THREE.Group(); arm.userData.k = k; g.add(arm);
    const tip = new THREE.CylinderGeometry(0.0005, 0.00028, 0.012, 10); tip.translate(0, 0.006, 0); arm.add(new THREE.Mesh(tip, STEEL()));
    const sh = new THREE.CylinderGeometry(0.0011, 0.0006, 0.1, 12); sh.translate(0, 0.062, 0); arm.add(new THREE.Mesh(sh, blue));
    const plug = new THREE.CylinderGeometry(0.0012, 0.0012, 0.012, 10); plug.translate(0, 0.118, 0); arm.add(new THREE.Mesh(plug, SATIN()));
  }
  const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.124, 0), V(0, 0.14, 0.004), V(0.01, 0.17, 0.02)]), 12, 0.0016, 8);
  g.add(new THREE.Mesh(cable, new THREE.MeshPhysicalMaterial({ color: 0x3a3f45, roughness: 0.6 })));
  pinch(g, 0); return g;
}
export function pinch(g, k) { for (const a of g.children) if (a.userData.k) { a.position.x = a.userData.k * 0.0016 * (1 - k); a.rotation.z = -a.userData.k * 0.02 * (1 - k); } }
export function nasalSuction() {
  const g = new THREE.Group(), r = 0.0011;
  const can = new THREE.CylinderGeometry(r, r, 0.12, 16, 1, true); can.translate(0, 0.06, 0); g.add(new THREE.Mesh(can, STEEL()));
  const bore = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 16), new THREE.MeshBasicMaterial({ color: 0x0c0c0e, toneMapped: false, side: THREE.DoubleSide })); bore.rotation.x = Math.PI / 2; bore.position.y = 0.0002; g.add(bore);
  const rim = new THREE.TorusGeometry(r * 0.9, r * 0.18, 6, 20); rim.rotateX(Math.PI / 2); g.add(new THREE.Mesh(rim, STEEL()));
  const hose = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.12, 0), V(0, 0.14, 0.004), V(0.01, 0.17, 0.02)]), 12, 0.003, 10);
  g.add(new THREE.Mesh(hose, new THREE.MeshPhysicalMaterial({ color: 0xd9e3da, roughness: 0.35, transparent: true, opacity: 0.6 })));
  return g;
}
export function microScissors() {
  const g = new THREE.Group();
  for (const k of [1, -1]) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(k * 0.0012, 0.0075); s.lineTo(0, 0.0078); s.lineTo(0, 0);
    const b = new THREE.ExtrudeGeometry(s, { depth: 0.0003, bevelEnabled: false }); b.translate(0, 0, k * 0.00016 - 0.00015); const m = new THREE.Mesh(b, STEEL()); m.userData.k = k;
    const piv = new THREE.Group(); piv.position.y = 0.0078; m.position.y = -0.0078; piv.add(m); piv.userData.k = k; g.add(piv); }
  const sh = new THREE.CylinderGeometry(0.0011, 0.0013, 0.2, 14); sh.translate(0, 0.0078 + 0.1, 0); g.add(new THREE.Mesh(sh, STEEL()));
  return g;
}
export function snip(g, k) { for (const c of g.children) if (c.userData.k) c.rotation.z = c.userData.k * 0.28 * k; }
// Mandelfasszange (nach Blohmke): zwei schlanke Branchen mit Kastenschloss, gebogene Mäuler mit Zähnchen, Ringgriffe.
// Ursprung zwischen den Maulspitzen, Schaft +Y. grasp(g, k): 0 offen … 1 geschlossen
export function tonsilForceps() {
  const g = new THREE.Group(), L = 0.15, steel = STEEL(), satin = SATIN();
  for (const k of [1, -1]) {
    const arm = new THREE.Group(); arm.position.y = L; arm.userData.k = k; g.add(arm);
    // Branche von der Spitze bis zum Schloss (im Arm-Koordinatensystem liegt das Schloss bei 0)
    const shaft = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(k * 0.0022, -L + 0.004, 0), V(k * 0.0016, -L + 0.03, 0), V(k * 0.0009, -0.03, 0), V(k * 0.0006, 0, 0)]), 40, 0.0011, 10);
    arm.add(new THREE.Mesh(shaft, steel));
    // Maul: nach innen gebogener Haken mit drei Zähnchen
    const hook = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(k * 0.0022, -L + 0.004, 0), V(k * 0.0024, -L + 0.0012, 0.0004), V(k * 0.0012, -L - 0.0012, 0.0012), V(k * 0.0001, -L - 0.0016, 0.0016)]), 16, 0.0009, 8);
    arm.add(new THREE.Mesh(hook, steel));
    for (let i = 0; i < 3; i++) { const c = new THREE.ConeGeometry(0.00035, 0.0011, 6); c.rotateZ(k * Math.PI / 2); c.translate(k * (0.0012 - i * 0.0005), -L - 0.0008 + i * 0.0014, 0.0009); arm.add(new THREE.Mesh(c, steel)); }
    // Griff über dem Schloss mit Fingerring
    const handle = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(k * 0.0006, 0, 0), V(-k * 0.004, 0.025, 0), V(-k * 0.012, 0.05, 0)]), 20, 0.0014, 8);
    arm.add(new THREE.Mesh(handle, satin));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0016, 10, 36), satin); ring.position.set(-k * 0.017, 0.058, 0); arm.add(ring);
  }
  const lock = new THREE.BoxGeometry(0.0045, 0.009, 0.0032); lock.translate(0, L, 0); g.add(new THREE.Mesh(lock, satin));
  const screw = new THREE.CylinderGeometry(0.0013, 0.0013, 0.0038, 14); screw.rotateX(Math.PI / 2); screw.translate(0, L, 0); g.add(new THREE.Mesh(screw, steel));
  grasp(g, 1); return g;
}
export function grasp(g, k) { for (const a of g.children) if (a.userData.k) a.rotation.z = -a.userData.k * 0.055 * (1 - k); }

