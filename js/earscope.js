// Paukenröhrchen im Detail: Trommelfell, wie man es durch das Ohrmikroskop sieht, das Röhrchen und die Ohrinstrumente.
// Alles ist in Trommelfell-Koordinaten gebaut (Meter): Ursprung = Mitte des Trommelfells, +z = aus dem Gehörgang heraus,
// +y = oben, +x = im Bild rechts. a = +1: vorn liegt rechts (rechtes Ohr), a = -1: vorn liegt links (linkes Ohr).
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const DRUM_R = 0.0042;
// Trichterform des Trommelfells: Tiefe nach innen je Abstand von der Mitte (Spitze = Umbo)
const PROF = [[0, 0.00158], [0.0005, 0.0015], [0.0012, 0.00122], [0.0022, 0.00078], [0.0034, 0.00028], [DRUM_R, 0]];
export function drumDepth(r) {
  for (let i = 1; i < PROF.length; i++) if (r <= PROF[i][0]) { const [r0, h0] = PROF[i - 1], [r1, h1] = PROF[i]; return h0 + (h1 - h0) * (r - r0) / (r1 - r0); }
  return 0;
}
export const onDrum = (x, y, lift = 0, zs = 1) => V(x, y, -drumDepth(Math.hypot(x, y)) * zs + lift);
// Flächennormale (zeigt in den Gehörgang) an einer Stelle des Trommelfells
export function drumNormal(x, y, zs = 1) {
  const e = 0.00012, px = onDrum(x + e, y, 0, zs).sub(onDrum(x - e, y, 0, zs)), py = onDrum(x, y + e, 0, zs).sub(onDrum(x, y - e, 0, zs));
  return px.cross(py).normalize();
}

const STEEL = () => new THREE.MeshPhysicalMaterial({ color: 0xe2e7ec, metalness: 1, roughness: 0.3, envMapIntensity: 1.9, side: THREE.DoubleSide });
const SATIN = () => new THREE.MeshPhysicalMaterial({ color: 0xb9c1c9, metalness: 1, roughness: 0.5, envMapIntensity: 1.6, side: THREE.DoubleSide });
const quatY = (dir) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());

// ---- Röhrchen -------------------------------------------------------------------------------------
// Spule mit zwei Tellern und durchgehender Bohrung, Achse entlang +Y, Mitte = Ebene des Trommelfells, +Y = Gehörgangsseite
export function grommetTube() {
  const g = new THREE.Group();
  const pr = [[0.00056, -0.00072], [0.00118, -0.00072], [0.00126, -0.00064], [0.00126, -0.0005], [0.00118, -0.00042], [0.00082, -0.00042], [0.00078, -0.00036], [0.00078, 0.00036], [0.00082, 0.00042],
    [0.00118, 0.00042], [0.00126, 0.0005], [0.00126, 0.00064], [0.00118, 0.00072], [0.00062, 0.00072], [0.00056, 0.00066], [0.00056, -0.00072]].map(([r, h]) => new THREE.Vector2(r, h));
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xd8a441, metalness: 1, roughness: 0.3, envMapIntensity: 1.7, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pr, 56), gold));
  return g;
}

// ---- Instrumente: Ursprung an der Spitze, Schaft entlang +Y ---------------------------------------
// Bajonettform der Ohrinstrumente: der Griff ist aus der Blickachse des Mikroskops herausgeknickt (hier nach -Z)
function bayonetHandle(g, r, y0) {
  const steel = STEEL(), satin = SATIN();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, y0, 0), V(0, 0.044, 0), V(0, 0.05, -0.003), V(0, 0.056, -0.0105), V(0, 0.062, -0.0135), V(0, 0.07, -0.014)], false, "catmullrom", 0.25), 48, r, 12), steel));
  const h = new THREE.CylinderGeometry(0.0023, 0.002, 0.072, 8); h.translate(0, 0.106, -0.014); g.add(new THREE.Mesh(h, satin));
  for (let i = 0; i < 22; i++) { const k = new THREE.TorusGeometry(0.00222, 0.00012, 5, 8); k.rotateX(Math.PI / 2); k.rotateY(Math.PI / 8); k.translate(0, 0.075 + i * 0.0028, -0.014); g.add(new THREE.Mesh(k, steel)); }
  const cap = new THREE.SphereGeometry(0.0023, 12, 8); cap.scale(1, 0.6, 1); cap.translate(0, 0.142, -0.014); g.add(new THREE.Mesh(cap, satin));
}
// Parazentesemesser (Myringotom): kleine lanzettförmige, beidseitig geschliffene Klinge an dünnem Hals. Klinge liegt in der XY-Ebene.
export function myringotome() {
  const g = new THREE.Group();
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.0003, 0.0007, 0.00052, 0.0013); sh.quadraticCurveTo(0.0005, 0.0019, 0.00016, 0.0025); sh.lineTo(-0.00016, 0.0025); sh.quadraticCurveTo(-0.0005, 0.0019, -0.00052, 0.0013); sh.quadraticCurveTo(-0.0003, 0.0007, 0, 0);
  const blade = new THREE.ExtrudeGeometry(sh, { depth: 0.00003, bevelEnabled: true, bevelThickness: 0.00007, bevelSize: 0.00005, bevelSegments: 2, curveSegments: 14 }); blade.translate(0, 0, -0.000015);
  g.add(new THREE.Mesh(blade, new THREE.MeshPhysicalMaterial({ color: 0xe8edf2, metalness: 1, roughness: 0.08, envMapIntensity: 2.2, side: THREE.DoubleSide })));
  const neck = new THREE.CylinderGeometry(0.00034, 0.00017, 0.0125, 12); neck.translate(0, 0.0025 + 0.00625, 0); g.add(new THREE.Mesh(neck, STEEL()));
  bayonetHandle(g, 0.00036, 0.0148);
  return g;
}
// Ohrsauger: dünne Kanüle, Fingerplatte mit Loch zum Regeln des Sogs, Schlaucholive und Silikonschlauch
export function earSuction() {
  const g = new THREE.Group(), steel = STEEL();
  const can = new THREE.CylinderGeometry(0.00052, 0.00046, 0.03, 18, 1, true); can.translate(0, 0.015, 0); g.add(new THREE.Mesh(can, steel));
  const rim = new THREE.TorusGeometry(0.00041, 0.00007, 6, 20); rim.rotateX(Math.PI / 2); g.add(new THREE.Mesh(rim, steel));
  const bore = new THREE.Mesh(new THREE.CircleGeometry(0.00038, 16), new THREE.MeshBasicMaterial({ color: 0x0c0c0e, toneMapped: false, side: THREE.DoubleSide })); bore.rotation.x = Math.PI / 2; bore.position.y = 0.00012; g.add(bore);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.03, 0), V(0, 0.044, 0), V(0, 0.05, -0.003), V(0, 0.056, -0.0105), V(0, 0.062, -0.0135), V(0, 0.072, -0.014)], false, "catmullrom", 0.25), 40, 0.00056, 12), steel));
  const plate = new THREE.CylinderGeometry(0.0052, 0.0052, 0.0009, 28); plate.rotateX(Math.PI / 2); plate.scale(0.72, 1.25, 1); plate.translate(0, 0.08, -0.0128); g.add(new THREE.Mesh(plate, SATIN()));
  const vent = new THREE.Mesh(new THREE.CircleGeometry(0.0011, 18), new THREE.MeshBasicMaterial({ color: 0x0c0c0e, toneMapped: false })); vent.position.set(0, 0.08, -0.0123); g.add(vent);
  const body = new THREE.CylinderGeometry(0.0012, 0.0009, 0.02, 14); body.translate(0, 0.082, -0.014); g.add(new THREE.Mesh(body, steel));
  for (let i = 0; i < 4; i++) { const o = new THREE.CylinderGeometry(0.0013 + 0.0002 * (i % 2), 0.0017, 0.003, 14); o.translate(0, 0.0935 + i * 0.003, -0.014); g.add(new THREE.Mesh(o, steel)); }
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.1, -0.014), V(0, 0.118, -0.016), V(0.004, 0.14, -0.026), V(0.012, 0.152, -0.05), V(0.016, 0.15, -0.09)]), 30, 0.0024, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xd9e3da, roughness: 0.35, transparent: true, opacity: 0.6, clearcoat: 0.6 })); g.add(hose);
  return g;
}
// Ohrzange nach Hartmann („Krokodilzange“): langer dünner Schaft, vorn ein festes und ein bewegliches geriffeltes Maul,
// bewegt über eine Schubstange vom Scherengriff. jaw(g, k): 0 geschlossen … 1 offen. Das Maul öffnet in der YZ-Ebene.
export function alligator() {
  const g = new THREE.Group(), steel = STEEL(), satin = SATIN(), JL = 0.0042;
  const jawGeo = (sign) => { const b = new THREE.BoxGeometry(0.00072, JL, 0.00034, 1, 30, 1), p = b.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / JL, w = 0.55 + 0.45 * (1 - t) ; let z = p.getZ(i); const inner = z * sign < 0;
      if (inner) z += sign * 0.000022 * (Math.round(t * 30) % 2 ? 1 : -1);                      // Riffelung der Greifflächen
      p.setXYZ(i, p.getX(i) * w * (1 - 0.35 * t * t), p.getY(i), (z + sign * 0.00019) * (inner ? 1 : 1 - 0.45 * t)); }
    b.translate(0, -JL / 2, 0); b.computeVertexNormals(); return b; };
  const fixed = new THREE.Mesh(jawGeo(-1), steel); fixed.position.y = JL; g.add(fixed);
  const piv = new THREE.Group(); piv.position.set(0, JL, 0); const mov = new THREE.Mesh(jawGeo(1), steel); piv.add(mov); g.add(piv); g.userData.piv = piv;
  const pin = new THREE.CylinderGeometry(0.00013, 0.00013, 0.00092, 10); pin.rotateZ(Math.PI / 2); pin.translate(0, JL, 0.00006); g.add(new THREE.Mesh(pin, satin));
  const sh = new THREE.CylinderGeometry(0.00044, 0.00038, 0.072, 14); sh.translate(0, JL + 0.036, -0.00012); g.add(new THREE.Mesh(sh, steel));
  const rod = new THREE.Group(); const rg = new THREE.CylinderGeometry(0.00016, 0.00016, 0.071, 8); rg.translate(0, JL + 0.0362, 0.00036); rod.add(new THREE.Mesh(rg, steel)); g.add(rod); g.userData.rod = rod;
  // Scherengriff: fester Arm mit Ring, beweglicher Arm zieht die Schubstange
  const Y = JL + 0.072, L = 0.05, RR = 0.0098;
  const lock = new THREE.BoxGeometry(0.0018, 0.006, 0.0036); lock.translate(0, Y + 0.002, -0.0006); g.add(new THREE.Mesh(lock, satin));
  const screw = new THREE.CylinderGeometry(0.0011, 0.0011, 0.0024, 14); screw.rotateZ(Math.PI / 2); screw.translate(0, Y + 0.002, -0.0006); g.add(new THREE.Mesh(screw, steel));
  for (const [ang, key] of [[-2.15, "arm0"], [-1.3, "arm1"]]) {
    const arm = new THREE.Group(); arm.position.set(0, Y + 0.002, -0.0006); arm.rotation.x = ang; g.add(arm); g.userData[key] = arm; arm.userData.rest = ang;
    const bar = new THREE.BoxGeometry(0.0014, L, 0.002, 1, 6, 1); { const p = bar.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / L + 0.5; p.setZ(i, p.getZ(i) * (1 - 0.3 * t) + Math.sin(t * Math.PI) * 0.0022 * (key === "arm0" ? -1 : 1)); } bar.translate(0, L / 2, 0); bar.computeVertexNormals(); }
    arm.add(new THREE.Mesh(bar, satin));
    const ring = new THREE.TorusGeometry(RR, 0.0011, 10, 40); ring.rotateY(Math.PI / 2); ring.scale(1, 1, 0.86); ring.translate(0, L + RR, 0); arm.add(new THREE.Mesh(ring, satin));
  }
  jaw(g, 0);
  return g;
}
export function jaw(g, k) {
  g.userData.piv.rotation.x = -0.62 * k; g.userData.rod.position.y = -0.0006 * k;
  g.userData.arm1.rotation.x = g.userData.arm1.userData.rest + 0.3 * k;
}
// feine Nadel mit leicht abgewinkelter Spitze zum Zurechtrücken des Röhrchens
export function seatNeedle() {
  const g = new THREE.Group(), steel = STEEL();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0.0005), V(0, 0.0007, 0.00012), V(0, 0.0016, 0), V(0, 0.006, 0), V(0, 0.0152, 0)], false, "catmullrom", 0.3), 30, 0.00013, 8), steel));
  const tip = new THREE.SphereGeometry(0.00015, 8, 6); tip.translate(0, 0, 0.0005); g.add(new THREE.Mesh(tip, steel));
  const neck = new THREE.CylinderGeometry(0.00034, 0.00013, 0.0105, 10); neck.translate(0, 0.0152 + 0.00525, 0); g.add(new THREE.Mesh(neck, steel));
  bayonetHandle(g, 0.00036, 0.0255);
  return g;
}
// Instrument ausrichten: Spitze an tip, Schaft in Richtung dir, um den Schaft so gedreht, dass die lokale Achse axis ("x" oder "z") möglichst nach want zeigt
export function aim(o, tip, dir, back = 0, axis = null, want = null) {
  const d = dir.clone().normalize(), q = quatY(d);
  if (axis && want) {
    const cur = (axis === "x" ? V(1, 0, 0) : V(0, 0, 1)).applyQuaternion(q), w = want.clone().addScaledVector(d, -want.dot(d));
    if (w.lengthSq() > 1e-12) { w.normalize(); const ang = Math.atan2(cur.clone().cross(w).dot(d), cur.dot(w)); q.premultiply(new THREE.Quaternion().setFromAxisAngle(d, ang)); }
  }
  o.quaternion.copy(q); o.position.copy(tip).addScaledVector(d, back);
}

