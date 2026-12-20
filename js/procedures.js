// Die fünf vorbereiteten Eingriffe: je vier Schritte (Normalzustand, Erkrankung, Eingriff, danach).
// Jeder Schritt legt Kamera, Schnittebene, Beschriftungen und Sichtbarkeit fest und animiert eigene Hilfsobjekte
// (Flüssigkeit, Röhrchen, Instrumente, Luft- und Schallteilchen).
import * as THREE from "three";
import { NECK_FADE } from "./viewer.js";
import { ANCHOR, EAR, CONCHA, conchaGeometry, nasalGeometry, airwayGeometry, earFrame, earGeo, tubeGeometry, septumGeometry, oralGeometry, lipGeometry, tympanumGeometry, sinusFill, ostiumGeometry, blob } from "./extras.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const seg = (t, a, b) => ease(clamp01((t - a) / (b - a)));   // Teilabschnitt einer Schritt-Animation
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? 0.35, metalness: o.metal ? 1 : 0, envMapIntensity: o.metal ? 1.35 : 1, clearcoat: o.metal ? 0 : 0.4, transparent: o.opacity != null, opacity: o.opacity ?? 1, side: THREE.DoubleSide });
const quatY = (dir) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
const sideOf = (S) => (S === "L" ? 1 : -1);
const lerpColor = (m, a, b, k) => m.color.setHex(a).lerp(new THREE.Color(b), clamp01(k));

// Instrument: dünner Stab, Ursprung an der Spitze
function rod(radius, length, color, metal = true) {
  const g = new THREE.CylinderGeometry(radius, radius * 1.6, length, 16);
  g.translate(0, length / 2, 0);
  return new THREE.Mesh(g, mat(color, { metal, rough: 0.3 }));
}
// Instrumente nach echten Vorbildern, Ursprung jeweils an der Spitze, Schaft entlang +Y.
// Polierter Chirurgenstahl spiegelt die Umgebung, Griffe sind matt gebürstet (blenden im OP nicht).
const STEEL = () => new THREE.MeshPhysicalMaterial({ color: 0xaab3bc, metalness: 1, roughness: 0.2, envMapIntensity: 1.35, side: THREE.DoubleSide });
const SATIN = () => new THREE.MeshPhysicalMaterial({ color: 0x8d969f, metalness: 1, roughness: 0.48, envMapIntensity: 1.3, side: THREE.DoubleSide });
const DARK = () => mat(0x2b3138, { rough: 0.55 });
// Scherengriff (Blakesley, Hartmann, Mikrozangen): fester und beweglicher Griffarm mit Fingerringen, Schloss mit Schraube, Blattfeder
function ringHandle(g, y, r) {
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
function forceps(length = 0.12, r = 0.0006, jaw = 0.009) {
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
function grip(g, k) {
  const jaw = g.userData.jaw;
  for (const m of g.children) if (m.userData.k) { const a = m.userData.k * 0.42 * k; m.rotation.z = -a; m.position.set(-Math.sin(a) * jaw, jaw - Math.cos(a) * jaw, 0); }
}
// Elevatorium nach Freer: flache, leicht gebogene Arbeitsspitze, runder Hals, achtkantiger gebürsteter Griff mit Rillen, zweites Ende hinten
function spatula(length = 0.12, r = 0.0007) {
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
function endoscope(length = 0.14, r = 0.0014) {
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
// Mundsperrer mit Zungenspatel (nach McIvor): Bügel vor dem Mund, Spatel hält die Zunge unten
function mouthGag() {
  const g = new THREE.Group(), steel = STEEL();
  const blade = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 1.5075, 0.074), V(0, 1.5115, 0.058), V(0, 1.5165, 0.04), V(0, 1.5185, 0.024)]), 20, 0.0012, 8);
  blade.scale(9, 1, 1); g.add(new THREE.Mesh(blade, steel));
  const frame = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.006, 1.5075, 0.075), V(0.03, 1.509, 0.082), V(0.033, 1.524, 0.088), V(0.026, 1.5375, 0.088), V(0.01, 1.5395, 0.087), V(-0.01, 1.5395, 0.087), V(-0.026, 1.5375, 0.088), V(-0.033, 1.524, 0.088), V(-0.03, 1.509, 0.082), V(-0.006, 1.5075, 0.075)]), 60, 0.0011, 8);
  g.add(new THREE.Mesh(frame, steel));
  const handle = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 1.5075, 0.074), V(0, 1.5, 0.085), V(0, 1.478, 0.094), V(0, 1.45, 0.098)]), 16, 0.0019, 10); g.add(new THREE.Mesh(handle, steel));
  return g;
}
function placeRod(mesh, tip, from, back = 0) {
  const dir = from.clone().sub(tip).normalize();
  mesh.quaternion.copy(quatY(dir));
  mesh.position.copy(tip).add(dir.multiplyScalar(back));
}

// Teilchen entlang einer Kurve (Luft, Sekret)
class Flow {
  constructor(scene, curve, n, color, size) {
    this.curve = curve; this.items = []; this.scene = scene;
    const g = new THREE.SphereGeometry(size, 12, 10);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, toneMapped: false }));
      m.renderOrder = 900; m.userData.u = i / n; scene.add(m); this.items.push(m);
    }
    this.speed = 0.25; this.reach = 1; this.visible = true; this.from = 0;
  }
  update(dt) {
    for (const m of this.items) {
      m.userData.u = (m.userData.u + dt * this.speed) % 1;
      const u = m.userData.u;
      m.visible = this.visible && u <= this.reach && u >= this.from;
      if (!m.visible) continue;
      m.position.copy(this.curve.getPoint(u));
      m.material.opacity = 0.95 * Math.min(1, (u - this.from) * 10, (this.reach - u) * 10 + 0.1);
    }
  }
  color(hex) { for (const m of this.items) m.material.color.setHex(hex); }
  dispose() { for (const m of this.items) this.scene.remove(m); }
}
// Schallwellen: Ringe, die den Gehörgang entlangwandern
class Waves {
  constructor(scene, curve, n, radius) {
    this.curve = curve; this.scene = scene; this.items = [];
    const g = new THREE.TorusGeometry(radius, radius * 0.09, 8, 40);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x2f7de1, transparent: true, opacity: 0.9, toneMapped: false }));
      m.userData.u = i / n; m.renderOrder = 900; scene.add(m); this.items.push(m);
    }
    this.speed = 0.3; this.reach = 1; this.strength = 1;
  }
  update(dt) {
    for (const m of this.items) {
      m.userData.u = (m.userData.u + dt * this.speed) % 1;
      const u = m.userData.u;
      m.visible = u <= this.reach;
      if (!m.visible) continue;
      m.position.copy(this.curve.getPoint(u));
      m.quaternion.setFromUnitVectors(V(0, 0, 1), this.curve.getTangent(u));
      m.material.opacity = this.strength * 0.9 * Math.min(1, u * 8, (this.reach - u) * 6 + 0.05);
    }
  }
  color(hex) { for (const m of this.items) m.material.color.setHex(hex); }
  dispose() { for (const m of this.items) this.scene.remove(m); }
}

const ids = (viewer, re) => [...viewer.parts.values()].filter((p) => re.test(p.name)).map((p) => p.id);
const hide = (viewer, re, extra = []) => new Map([...ids(viewer, re), ...extra].map((id) => [id, "hide"]));
// Hilfsteil mit eigener Schnittfläche (Flüssigkeit, Sekret …)
function helper(ctx, id, geometry, tissue, o = {}) {
  const p = ctx.viewer.addPart({ id, name: id, group: "nose", geometry, tissue, extra: true, noClip: !!o.noClip, alpha: o.alpha ?? 1 });
  p.auto = true; p.always = true; p.manual = true; p.helper = true;
  (ctx.helpers || (ctx.helpers = [])).push(id);
  return p;
}
function disposeCommon(ctx) {
  const sc = ctx.viewer.scene;
  for (const id of ctx.helpers || []) ctx.viewer.removePart(id);
  for (const o of ctx.objects || []) sc.remove(o);
  for (const f of ctx.flows || []) f.dispose();
}
const obj = (ctx, o) => { (ctx.objects || (ctx.objects = [])).push(o); o.visible = false; ctx.viewer.scene.add(o); return o; };
const flow = (ctx, f) => { (ctx.flows || (ctx.flows = [])).push(f); return f; };
// Schichten abtragen statt schneiden: alles aus, Knochen und Haut nur als Glaskontur, die genannten Teile voll sichtbar.
// Hohlräume (Gehörgang, Nase, Mund …) zeigen dabei ihre Innenwand, man blickt von außen hinein.
const peel = (ctx, show, more = {}) => {
  const m = new Map([["*", "hide"], ["@bone", "ghost"], ["@skin", "glass"], ["@ear", "glass"]]);
  for (const id of show) m.set(id, "show");
  for (const [k, val] of Object.entries(more)) m.set(k, val);
  return m;
};
const SAG = (x = 0.004) => ({ n: V(1, 0, 0), p: V(x, 1.57, 0.02) });           // linke Kopfhälfte bleibt, Blick von rechts
const COR = (z) => ({ n: V(0, 0, -1), p: V(0, 1.57, z) });                      // hintere Hälfte bleibt, Blick von vorn

// ---------------------------------------------------------------------------
// 1. Paukenröhrchen
const grommet = {
  id: "grommet", sided: true, secs: [8, 10, 20, 15],
  setup(ctx) {
    const s = sideOf(ctx.side), E = earGeo(s), F = E.F, v = ctx.viewer, S = ctx.side;
    const P = { s, F, E };
    P.fluid = helper(ctx, "H_FLUID", tympanumGeometry(s, 0.02, 0.0003), "fluid"); P.level = -1; P.pinch = -1;
    P.spot = E.quadrant;
    P.outside = F.P(-0.03, 1.5800, 0.0012);
    P.axis = P.outside.clone().sub(P.spot).normalize();                 // Richtung aus dem Gehörgang heraus
    P.radial = P.spot.clone().sub(E.c).normalize();                     // Schnitt verläuft radiär
    // kleiner Schnitt im Trommelfell
    P.slit = obj(ctx, new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: 0x4a1418, toneMapped: false })));
    P.slit.position.copy(P.spot).addScaledVector(E.n, -0.00008);
    P.slit.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(P.radial, E.n.clone().cross(P.radial).normalize(), E.n));
    // Röhrchen: kleine Spule mit Bohrung
    const prof = [[0.00052, -0.001], [0.00125, -0.001], [0.00125, -0.0006], [0.00072, -0.0006], [0.00072, 0.0006], [0.00125, 0.0006], [0.00125, 0.001], [0.00052, 0.001], [0.00052, -0.001]].map(([r, h]) => new THREE.Vector2(r, h));
    P.tube = obj(ctx, new THREE.Mesh(new THREE.LatheGeometry(prof, 32), mat(0x12b5a6, { rough: 0.25 })));
    P.tube.quaternion.copy(quatY(E.n));
    // Bajonettgriff wie bei Ohrinstrumenten: dünner Arbeitsschaft, Knick aus der Blickachse, geriffelter Griff
    const bayonet = (g, r, from) => {
      const steel = STEEL();
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, from, 0), V(0, 0.034, 0), V(0, 0.04, 0.003), V(0, 0.046, 0.009), V(0, 0.052, 0.0115), V(0, 0.062, 0.012)], false, "catmullrom", 0.2), 40, r, 10), steel));
      for (let i = 0; i < 10; i++) { const c = new THREE.CylinderGeometry(r * 3.2, r * 3.2, 0.0034, 10); c.translate(0, 0.064 + i * 0.0042, 0.012); g.add(new THREE.Mesh(c, steel)); }
    };
    // Parazentesemesser: flache, lanzettförmige Klinge
    P.knife = obj(ctx, new THREE.Group());
    { const blade = new THREE.ConeGeometry(0.00105, 0.0052, 4); blade.rotateX(Math.PI); blade.translate(0, 0.0026, 0); blade.scale(1, 1, 0.16);
      P.knife.add(new THREE.Mesh(blade, mat(0xf2f5f7, { metal: true, rough: 0.12 }))); bayonet(P.knife, 0.00034, 0.005); }
    // Sauger: dünne Kanüle mit Fingerplatte und Schlauch
    P.suction = obj(ctx, new THREE.Group());
    { const g = new THREE.CylinderGeometry(0.00052, 0.00052, 0.034, 14, 1, true); g.translate(0, 0.017, 0); P.suction.add(new THREE.Mesh(g, STEEL())); bayonet(P.suction, 0.0006, 0.033);
      P.suction.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.104, 0.012), V(0, 0.12, 0.014), V(0, 0.14, 0.024), V(0, 0.15, 0.045)]), 20, 0.0021, 10), mat(0x9fb5a8, { rough: 0.5, opacity: 0.85 }))); }
    // Ohrtrichter im Gehörgangseingang
    { const g = new THREE.CylinderGeometry(0.0088, 0.0031, 0.021, 40, 1, true); g.translate(0, 0.0105, 0);
      P.speculum = obj(ctx, new THREE.Mesh(g, mat(0xdfe5ea, { rough: 0.25, opacity: 0.3 }))); P.speculum.material.depthWrite = false; P.speculum.renderOrder = 5;
      P.speculum.quaternion.copy(quatY(P.axis)); P.speculum.position.copy(P.spot).addScaledVector(P.axis, 0.0135); }
    // Lichtreflex vorn unten auf dem gesunden Trommelfell
    { const g = new THREE.CircleGeometry(0.0021, 3, -0.32, 0.64);
      P.reflex = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      const dn = E.F.up.clone().multiplyScalar(-1).addScaledVector(E.F.nrm, 0.75).normalize();          // nach vorn unten
      const dn2 = dn.clone().addScaledVector(E.n, -dn.dot(E.n)).normalize();
      P.reflex.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dn2, E.n.clone().cross(dn2).normalize(), E.n));
      P.reflex.position.copy(E.c).addScaledVector(dn2, 0.0006).addScaledVector(E.n, -0.0011); P.reflex.renderOrder = 6;
      obj(ctx, P.reflex); }
    // Luftbläschen im Erguss, direkt hinter dem Trommelfell
    P.bubbles = [[0.0012, 0.0008, 0.0012], [0.0016, -0.0004, -0.0014], [0.0011, 0.0016, -0.0004], [0.0019, 0.0002, 0.0002], [0.0013, -0.0012, 0.0016]].map(([a, dy, off], i) => {
      const m = obj(ctx, new THREE.Mesh(new THREE.SphereGeometry(0.00028 + 0.00012 * (i % 3), 14, 10), new THREE.MeshPhysicalMaterial({ color: 0xfff6d8, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.75 })));
      m.userData.home = E.M(a, dy, off); m.userData.ph = i * 1.7; return m;
    });
    // zweites Bild: Blick wie durch das Ohrmikroskop gerade auf das Trommelfell; ein eigener Hauttrichter ersetzt dort den gebogenen Gehörgang
    { const cam = new THREE.PerspectiveCamera(34, 1, 0.0006, 0.2), dirc = E.n.clone().multiplyScalar(-1).addScaledVector(P.axis, 0.35).normalize();
      cam.position.copy(E.c).addScaledVector(dirc, 0.0165); cam.up.copy(E.F.up); cam.lookAt(E.c);
      const tg = new THREE.CylinderGeometry(0.0075, EAR.drumR * 1.04, 0.019, 48, 1, true); tg.translate(0, 0.0095, 0);
      P.tunnel = obj(ctx, new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: 0xd49c82, roughness: 0.7, side: THREE.BackSide })));
      P.tunnel.quaternion.copy(quatY(dirc)); P.tunnel.position.copy(E.c).addScaledVector(E.n, 0.0002);
      const canal = v.parts.get(`X_CANAL_${S}`); let keep = null;
      P.inset = { camera: cam, target: E.c.clone(),
        before: () => { const dots = [...P.sound.items, ...P.air.items, ...P.drain.items];
          keep = [canal.mesh.visible, P.speculum.visible, dots.map((w) => w.visible), dots];
          canal.mesh.visible = false; P.speculum.visible = false; P.tunnel.visible = true; for (const w of dots) w.visible = false; },
        after: () => { canal.mesh.visible = keep[0]; P.speculum.visible = keep[1]; P.tunnel.visible = false; keep[3].forEach((w, i) => { w.visible = keep[2][i]; }); } }; }
    // Fasszange: Schaft mit zwei feinen Branchen, die das Röhrchen halten
    P.forceps = obj(ctx, new THREE.Group());
    for (const k of [1, -1]) { const g = new THREE.CylinderGeometry(0.00016, 0.00026, 0.0075, 8); g.translate(0, 0.00375, 0); const m = new THREE.Mesh(g, mat(0xc9d1d9, { metal: true })); m.rotation.z = k * 0.19; m.position.set(k * 0.0014, 0.0004, 0); P.forceps.add(m); m.userData.k = k; }
    { const g = new THREE.CylinderGeometry(0.00045, 0.0006, 0.06, 12); g.translate(0, 0.0375, 0); P.forceps.add(new THREE.Mesh(g, mat(0xb9c2cb, { metal: true }))); }
    const cl = [F.P(-0.022, 1.5790, 0.0004), F.P(-0.007, 1.5792, 0.0004), F.P(0, 1.5798, 0.0004), F.P(0.009, 1.5822, 0.0004), F.P(0.018, 1.5818, 0.0004), E.M(-0.0014, 0, 0.0004)];
    P.sound = flow(ctx, new Waves(v.scene, new THREE.CatmullRomCurve3(cl), 5, 0.0029));
    P.air = flow(ctx, new Flow(v.scene, new THREE.CatmullRomCurve3([F.P(0.006, 1.5815, 0.0012), F.P(0.018, 1.5808, 0.0014), P.spot.clone().addScaledVector(E.n, -0.002), P.spot.clone().addScaledVector(E.n, 0.002), E.M(0.0042, 0.001, 0.0012), E.M(0.0046, 0.0044, 0.001)]), 7, 0x12b5a6, 0.00042));
    P.air.speed = 0.22;
    P.drain = flow(ctx, new Flow(v.scene, new THREE.CatmullRomCurve3([E.M(0.006, -0.0036, 0.0006), F.P(0.045, 1.5732, 0.0006), F.P(0.056, 1.569, 0.0006), F.P(0.066, 1.5645, 0.0006)]), 6, 0x12b5a6, 0.00042));
    P.drain.speed = 0.16;
    P.parts = Object.fromEntries(["DRUM", "MALLEUS", "INCUS", "STAPES", "COCHLEA", "TUBE", "TYMP"].map((k) => [k, v.parts.get(`X_${k}_${S}`)]));
    P.time = 0;
    ctx.P = P;
  },
  dispose(ctx) {
    const P = ctx.P;
    for (const k of ["DRUM", "MALLEUS", "INCUS", "STAPES"]) P.parts[k].mesh.position.set(0, 0, 0);
    P.parts.DRUM.mat.color.copy(P.parts.DRUM.base); P.parts.COCHLEA.mat.emissive.setHex(0); P.parts.TUBE.mat.color.copy(P.parts.TUBE.base);
    ctx.viewer.setGeometry(P.parts.TUBE, tubeGeometry(P.s, 0));
    ctx.viewer.inset = null;
    disposeCommon(ctx);
  },
  vis(ctx, step) {
    const S = ctx.side, ear = ids(ctx.viewer, /^External ear$/);
    const more = { X_AIRWAY: "ghost" };
    // beim Eingriff schaut man schräg in den Gehörgang: Ohrmuschel und Gangwand werden durchsichtig
    if (step === 2) { for (const id of ear) more[id] = "glass"; more[`X_CANAL_${S}`] = "soft"; }
    return peel(ctx, [...ear, ...["CANAL", "TYMP", "TUBE", "DRUM", "MALLEUS", "INCUS", "STAPES", "COCHLEA", "CANALS", "NERVE", "TORUS"].map((k) => `X_${k}_${S}`)], more);
  },
  view(ctx, step) {
    const { F, s, E } = ctx.P;
    const dir = F.nrm.clone().add(V(s * 0.05, 0.1, 0));
    if (step === 0) return { target: F.P(0.027, 1.5800), dir, distance: 0.135 };
    if (step === 2) return { target: E.M(-0.001, -0.0004), dir: F.d.clone().multiplyScalar(-1).addScaledVector(F.nrm, 0.8).add(V(0, 0.28, 0)), distance: 0.046 };
    return { target: F.P(0.031, 1.5795), dir, distance: step === 3 ? 0.07 : 0.082 };
  },
  labels(ctx, step) {
    const { F, E, spot } = ctx.P, M = E.M, s = ctx.P.s, x = (px) => s * px;   // Bild ist für die rechte Seite gespiegelt
    if (step === 0) return [
      { at: F.P(0.008, 1.582), key: "earCanal", dx: x(40), dy: 110 }, { at: M(0.0003, 0.0034), key: "eardrum", dx: x(80), dy: -120 },
      { at: E.malleusHead, key: "ossicles", dx: x(10), dy: -150 }, { at: E.lab.cochlea, key: "cochlea", dx: x(-130), dy: 60 }, { at: E.lab.canals, key: "balance", dx: x(-110), dy: -120 },
      { at: M(0.004, -0.0042), key: "middleEar", dx: x(60), dy: 170 }, { at: F.P(0.05, 1.5712), key: "tube", dx: x(-40), dy: 110 },
    ];
    if (step === 1) return [
      { at: M(0.0042, -0.0045), key: "fluid", dx: x(120), dy: 130, hot: true }, { at: F.P(0.0462, 1.5728), key: "tubeBlocked", dx: x(-90), dy: 120, hot: true },
      { at: M(0.0003, 0.0034), key: "eardrum", dx: x(110), dy: -120 }, { at: E.malleusHead, key: "ossicles", dx: x(-20), dy: -150 },
    ];
    if (step === 2) return [
      { at: spot, key: "incision", dx: x(150), dy: 150, hot: true, when: [0.02, 0.3] },
      { at: spot, key: "suction", dx: x(150), dy: 150, hot: true, when: [0.3, 0.66] },
      { at: spot, key: "tubeInsert", dx: x(150), dy: 150, hot: true, when: [0.66, 2] },
      { at: M(0.0003, 0.0034), key: "eardrum", dx: x(140), dy: -130 }, { at: M(0.0042, -0.0046), key: "fluid", dx: x(-150), dy: 150, when: [0, 0.6] },
    ];
    return [
      { at: spot, key: "grommet", dx: x(120), dy: 140, hot: true, when: [0, 0.68] }, { at: M(0.0045, 0.002), key: "airIn", dx: x(-150), dy: 150, hot: true, when: [0, 0.68] },
      { at: spot, key: "tubeOut", dx: x(120), dy: 140, hot: true, when: [0.68, 2] },
      { at: M(0.0003, 0.0034), key: "eardrum", dx: x(110), dy: -120 }, { at: F.P(0.05, 1.5712), key: "tube", dx: x(-60), dy: 90 },
    ];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, E = P.E, v = ctx.viewer; P.time += dt;
    let fluid = 0, pinch = 0, tube = 0, cut = 0;
    P.knife.visible = P.suction.visible = P.forceps.visible = false;
    const along = (o, tip, back) => { o.quaternion.copy(quatY(P.axis)); o.position.copy(tip).addScaledVector(P.axis, back); };
    if (step === 1) { pinch = seg(t, 0.02, 0.35); fluid = seg(t, 0.25, 0.9) * 0.86; }
    if (step === 2) {
      pinch = 1; fluid = 0.86 * (1 - seg(t, 0.38, 0.6)); cut = seg(t, 0.1, 0.2); tube = seg(t, 0.76, 0.87);
      if (t < 0.28) {            // Messer: heranführen, radiär schneiden, zurückziehen
        P.knife.visible = true;
        const tip = P.spot.clone().addScaledVector(P.radial, (cut - 0.5) * 0.0016).addScaledVector(P.axis, -0.0006 * Math.sin(Math.PI * cut));
        along(P.knife, tip, 0.03 * (1 - seg(t, 0, 0.1)) + 0.03 * seg(t, 0.21, 0.28));
        P.knife.rotateY(Math.atan2(P.radial.dot(E.F.up), P.radial.dot(E.F.nrm)) + Math.PI / 2);
      } else if (t < 0.66) {     // Sauger durch den Schnitt, Erguss absaugen
        P.suction.visible = true;
        along(P.suction, P.spot.clone().addScaledVector(P.axis, -0.0007), 0.03 * (1 - seg(t, 0.28, 0.36)) + 0.03 * seg(t, 0.6, 0.66));
      } else if (t < 0.97) {     // Zange setzt das Röhrchen in den Schnitt
        P.forceps.visible = true;
        const back = 0.03 * (1 - seg(t, 0.66, 0.76)) + 0.0021 * (1 - tube) + 0.03 * seg(t, 0.9, 0.97);
        along(P.forceps, P.spot.clone().addScaledVector(P.axis, 0.0008), back);
        const open = seg(t, 0.87, 0.91);
        for (const m of P.forceps.children) if (m.userData.k) m.position.x = m.userData.k * (0.0014 + 0.0007 * open);
      }
    }
    // danach: Luft strömt, nach Monaten wandert das Röhrchen heraus und das Loch schließt sich
    const leave = step === 3 ? ease(seg(t, 0.68, 0.86)) : 0, heal = step === 3 ? seg(t, 0.84, 0.97) : 0;
    if (step === 3) { tube = 1; cut = 1 - heal; pinch = 1 - 0.75 * seg(t, 0.15, 0.6); }
    v.inset = v.fly ? v.inset : P.inset;
    P.speculum.visible = step === 2;
    if (Math.abs(fluid - P.level) > 0.012 || (fluid === 0) !== (P.level === 0)) { P.level = fluid; v.setGeometry(P.fluid, tympanumGeometry(P.s, Math.max(0.02, fluid), 0.0003)); }
    P.fluid.mesh.visible = fluid > 0.03;
    // Ohrtrompete: geschwollene Schleimhaut schnürt die Engstelle zu
    if (Math.abs(pinch - P.pinch) > 0.03 || (pinch === 0) !== (P.pinch === 0) || (pinch === 1) !== (P.pinch === 1)) { P.pinch = pinch; v.setGeometry(P.parts.TUBE, tubeGeometry(P.s, pinch)); }
    lerpColor(P.parts.TUBE.mat, 0xc46f72, 0xb8434b, pinch * 0.8);
    P.slit.visible = cut > 0.02 && (tube < 0.5 || leave > 0.6); P.slit.scale.set(0.0012 * cut, 0.00024, 0.00012);
    // Röhrchen: erst an der Zange vor dem Trommelfell, dann im Schnitt
    P.tube.visible = (step === 3 && leave < 0.99) || (step === 2 && t >= 0.66);
    const seat = P.spot.clone();
    if (step === 2 && t < 0.87) P.tube.position.copy(seat).addScaledVector(P.axis, 0.03 * (1 - seg(t, 0.66, 0.76)) + 0.0021 * (1 - tube)); else P.tube.position.copy(seat).addScaledVector(P.axis, 0.006 * leave).addScaledVector(E.F.up, -0.004 * leave * leave);
    P.tube.scale.setScalar(1 - 0.5 * seg(leave, 0.6, 1));
    // Schall: mit Flüssigkeit schwingt das Trommelfell kaum, die Wellen enden gedämpft
    const damp = clamp01(fluid / 0.5), busy = step === 2 && t < 0.97;
    P.sound.strength = busy ? 0 : 1 - 0.55 * damp; P.sound.color(damp > 0.5 ? 0xd9482b : 0x2f7de1); P.sound.update(dt);
    const amp = busy ? 0 : (1 - 0.88 * damp) * 0.00022 * Math.sin(P.time * 22);
    for (const [k, f] of [["DRUM", 0.8], ["MALLEUS", 1], ["INCUS", 0.9], ["STAPES", 0.8]]) P.parts[k].mesh.position.copy(E.F.d).multiplyScalar(amp * f + (k === "STAPES" ? 0 : 0.00028 * damp));
    lerpColor(P.parts.DRUM.mat, 0xe6ddd2, 0xcf9d3c, damp * 0.7);
    P.parts.COCHLEA.mat.emissive.setRGB(0.05, 0.16, 0.5).multiplyScalar(busy ? 0 : (1 - damp) * (0.5 + 0.5 * Math.sin(P.time * 5)));
    P.air.visible = step === 3 && leave < 0.05; P.air.update(dt);
    // Trommelfell: gesund mit Lichtreflex, beim Erguss matt, bernsteinfarben und nach innen gezogen
    P.reflex.visible = damp < 0.25 && !(step === 2 && t > 0.05); P.reflex.material.opacity = 0.55 * (1 - damp * 4);
    P.reflex.position.copy(P.reflexHome || (P.reflexHome = P.reflex.position.clone())).add(P.parts.DRUM.mesh.position);
    for (const b of P.bubbles) {
      b.visible = fluid > 0.35; if (!b.visible) continue;
      b.position.copy(b.userData.home).addScaledVector(E.F.up, 0.00035 * Math.sin(P.time * 1.3 + b.userData.ph) - 0.0022 * (0.86 - fluid));
    }
    P.drain.visible = step === 0 || (step === 3 && pinch < 0.5); P.drain.update(dt);
  },
};

// ---------------------------------------------------------------------------
// 2. Mandelentfernung
// Zunge herunterdrücken (wie mit dem Spatel): in der Höhe stauchen, Unterkante bleibt
// Mund öffnen: Unterkiefer mit Zähnen und Zahnfleisch dreht um das Kiefergelenk, die Zunge geht mit und wird flach gedrückt
const JAW_PIVOT = V(0, 1.58, -0.005), JAW_MAX = 0.36;
function openJaw(P, k) {
  const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), JAW_MAX * k);
  const off = JAW_PIVOT.clone().sub(JAW_PIVOT.clone().applyQuaternion(q));
  for (const p of P.jaw) { p.mesh.quaternion.copy(q); p.mesh.position.copy(off); }
  const sy = 1 - 0.34 * k, m = P.tongue.mesh;
  m.matrixAutoUpdate = k === 0;
  if (k === 0) { m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1); m.updateMatrix(); return; }
  m.matrix.makeTranslation(off.x, off.y, off.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q))
    .multiply(new THREE.Matrix4().makeTranslation(0, 1.508 * (1 - sy), 0)).multiply(new THREE.Matrix4().makeScale(1, sy, 1));
  m.matrixWorldNeedsUpdate = true;
}
const tonsillectomy = {
  id: "tonsillectomy",
  setup(ctx) {
    const v = ctx.viewer, P = {};
    P.tongue = [...v.parts.values()].find((p) => p.name === "Tongue");
    P.oral = v.parts.get("X_ORAL"); P.open = -1; P.airway = v.parts.get("X_AIRWAY");
    P.jaw = [...v.parts.values()].filter((p) => /^Mandible$|lower .*tooth$|^Gingiva of lower jaw$/.test(p.name));
    P.lips = helper(ctx, "H_LIPS", lipGeometry(1), "lip");
    P.t = ["L", "R"].map((S) => v.parts.get("X_TONSIL_" + S));
    // Stippchen (Beläge) auf den entzündeten Mandeln
    P.spots = P.t.map((p, i) => {
      const g = new THREE.Group(), s = i ? -1 : 1;
      for (const [y, z] of [[0.004, 0.002], [-0.002, 0.004], [0.0005, -0.002], [-0.005, 0.0005], [0.0065, -0.001]]) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.00075, 12, 10), mat(0xf4efcf, { rough: 0.6 }));
        m.position.set(-s * 0.0052 * Math.sqrt(Math.max(0.05, 1 - (y / 0.0096) ** 2 - (z / 0.0068) ** 2)), y, z); m.scale.set(0.8, 1.1, 1.1); g.add(m);
      }
      g.visible = false; p.mesh.add(g); return g;
    });
    P.beds = [1, -1].map((s, i) => {
      const b = helper(ctx, "H_BED" + i, blob(V(0, 0, 0), 0.0024, 0.0088, 0.0062), "ligament");
      b.mesh.position.copy(ANCHOR.tonsil(s)).add(V(-s * 0.0012, 0, 0.0005)); return b;
    });
    P.tool = obj(ctx, forceps(0.13, 0.0008, 0.011)); P.snare = obj(ctx, spatula(0.13, 0.0008)); P.gag = obj(ctx, mouthGag());
    ctx.P = P;
  },
  dispose(ctx) {
    const v = ctx.viewer, P = ctx.P;
    openJaw(P, 0); v.setGeometry(P.oral, oralGeometry(0)); v.setGeometry(P.airway, airwayGeometry());
    [1, -1].forEach((s, i) => { const p = P.t[i]; p.mesh.remove(P.spots[i]); p.mesh.scale.setScalar(1); p.mesh.position.copy(ANCHOR.tonsil(s)); p.mat.color.copy(p.base); p.manual = false; p.mesh.visible = true; });
    disposeCommon(ctx);
  },
  vis(ctx, step) {
    const v = ctx.viewer, base = ["X_ORAL", "X_AIRWAY", "X_TONSIL_L", "X_TONSIL_R", "X_ARCH_L", "X_ARCH_R", "X_UVULA", ...ids(v, /^Tongue$/)];
    // Zähne nur als zarte Kontur zur Orientierung: von der Seite eine Zahnreihe, von vorn nur die Backenzähne
    if (step === 0) return peel(ctx, base, Object.fromEntries(ids(v, /^Left .*tooth/).map((id) => [id, "ghost"])));
    // Blick in den geöffneten Mund: Zähne und Zahnfleisch rahmen den Rachen wie beim Blick in den Hals
    return peel(ctx, [...base, ...ids(v, /tooth$|^Gingiva|^Mandible$|maxilla$/)]);
  },
  view(ctx, step) {
    if (step === 0) return { section: SAG(0.004), target: V(0, 1.536, 0.03), dir: V(-1, 0.06, 0.22), distance: 0.3 };
    return { section: null, target: V(0, 1.531, 0.03), dir: V(0, -0.17, 1), distance: step === 2 ? 0.145 : 0.125 };   // leicht von unten, an den oberen Schneidezähnen vorbei
  },
  labels(ctx, step) {
    const T = (s) => ANCHOR.tonsil(s);
    if (step === 0) return [
      { at: V(0.004, 1.5565, 0.05), key: "palate", dx: 60, dy: -130 }, { at: V(0.004, 1.53, 0.04), key: "tongue", dx: 150, dy: 60 },
      { at: V(0.004, 1.5385, 0.0105), key: "uvula", dx: -60, dy: -150 }, { at: T(1).add(V(-0.005, -0.003, 0)), key: "tonsil", dx: -170, dy: -20, hot: true },
      { at: V(0.016, 1.515, 0.0), key: "throat", dx: -150, dy: 60 }, { at: V(0.004, 1.573, 0.055), key: "nasalCavity", dx: 120, dy: -110 },
    ];
    const base = [{ at: V(0, 1.5385, 0.0115), key: "uvula", dx: 0, dy: -150 }, { at: V(0, 1.512, 0.05), key: "tongue", dx: 0, dy: 150 }];
    if (step === 1) return [...base, { at: T(-1).add(V(0.004, 0, 0.004)), key: "tonsilSwollen", dx: -190, dy: -40, hot: true }, { at: T(1).add(V(-0.004, 0, 0.004)), key: "tonsilSwollen", dx: 190, dy: -40, hot: true }, { at: V(0, 1.528, 0.0), key: "throatNarrow", dx: 170, dy: 120 }];
    if (step === 2) return [...base, { at: T(-1).add(V(0.003, 0, 0.004)), key: "tonsilRemove", dx: -190, dy: -40, hot: true }];
    return [...base, { at: T(-1).add(V(0.001, 0, 0.003)), key: "woundBed", dx: -190, dy: -30, hot: true }, { at: V(0, 1.528, 0.0), key: "throatFree", dx: 170, dy: 120 }];
  },
  update(ctx, step, t) {
    const P = ctx.P, v = ctx.viewer;
    const open = step === 0 ? 0 : step === 1 ? ease(seg(t, 0, 0.22)) : 1;
    if (Math.abs(open - P.open) > 0.02 || (open === 1) !== (P.open === 1) || (open === 0) !== (P.open === 0)) {
      if ((open > 0) !== (P.open > 0)) v.setGeometry(P.airway, open ? airwayGeometry(7, 10) : airwayGeometry());
      P.open = open; openJaw(P, open); v.setGeometry(P.oral, oralGeometry(open)); v.setGeometry(P.lips, lipGeometry(open));
    }
    P.lips.mesh.visible = step > 0;
    const swell = step === 0 ? 0 : step === 1 ? seg(t, 0.1, 0.75) : 1;
    P.tool.visible = P.snare.visible = false; P.gag.visible = step === 2;
    [1, -1].forEach((s, i) => {
      const p = P.t[i], home = ANCHOR.tonsil(s);
      const out = step === 2 ? seg(t, 0.12 + i * 0.4, 0.46 + i * 0.4) : step === 3 ? 1 : 0;
      p.manual = true;
      p.mesh.scale.setScalar((1 + 0.5 * swell) * (1 - 0.5 * seg(out, 0.25, 1)));
      p.mat.color.copy(p.base).lerp(new THREE.Color(0xb3202c), swell * 0.85);
      p.mesh.position.copy(home).add(V(-s * 0.0028 * swell, 0, 0)).lerp(V(s * 0.005, 1.5255, 0.056), ease(clamp01(out * 1.15 - 0.15)));
      p.mesh.visible = out < 0.98;
      P.spots[i].visible = swell > 0.5; P.spots[i].scale.setScalar(clamp01((swell - 0.5) * 2));
      P.beds[i].mesh.visible = out > 0.15;
      const heal = step === 3 ? seg(t, 0.1, 0.8) : 0;
      lerpColor(P.beds[i].mat, 0xf1e6b4, 0xd47478, heal);
      if (step === 2 && out > 0 && out < 1) {
        P.tool.visible = P.snare.visible = true;
        // Zange fasst die Mandel, der Dissektor löst sie aus ihrem Bett
        placeRod(P.tool, p.mesh.position.clone().add(V(-s * 0.003, 0, 0.004)), V(-s * 0.03, 1.47, 0.2)); grip(P.tool, out < 0.08 ? 1 : 0.35);
        P.snare.visible = out < 0.6;
        placeRod(P.snare, home.clone().add(V(s * 0.001, 0.006 * Math.cos(out * 14), 0.003)), V(s * 0.05, 1.475, 0.2));
      }
    });
  },
};

// ---------------------------------------------------------------------------
// 3. Nasenscheidewand
const airPath = (s, bulge = 0) => new THREE.CatmullRomCurve3([V(s * 0.0066, 1.5655, 0.088), V(s * (0.0066 + bulge), 1.569, 0.072), V(s * (0.0068 + bulge), 1.5705, 0.052), V(s * 0.0066, 1.568, 0.032), V(s * 0.0055, 1.561, 0.016)]);
const BEND = 0.0066;
const septoplasty = {
  id: "septoplasty",
  setup(ctx) {
    const v = ctx.viewer, P = {};
    P.septum = v.parts.get("X_SEPTUM");
    v.setGeometry(v.parts.get("X_AIRWAY"), nasalGeometry());            // nur die Nasenhöhle, ohne Rachen und Luftröhre
    [1, -1].forEach((sd, i) => helper(ctx, "H_INFC" + i, conchaGeometry(sd, CONCHA.inferior), "mucosa"));
    P.air = [1, -1].map((s) => { const f = flow(ctx, new Flow(v.scene, airPath(s), 8, 0x2f7de1, 0.001)); f.speed = 0.3; return f; });
    P.tool = obj(ctx, spatula(0.1, 0.0007));
    P.bend = -1; ctx.P = P;
  },
  dispose(ctx) { const P = ctx.P; ctx.viewer.setGeometry(ctx.viewer.parts.get("X_AIRWAY"), airwayGeometry()); ctx.viewer.setGeometry(P.septum, septumGeometry(0)); P.septum.mat.color.copy(P.septum.base); disposeCommon(ctx); },
  vis(ctx) {
    return peel(ctx, ["X_AIRWAY", "X_SEPTUM", "X_MIDCONCHA_L", "X_MIDCONCHA_R", "X_MAXSINUS_L", "X_MAXSINUS_R"], { "@nose": "ghost" });
  },
  view(ctx, step) {
    if (step === 0) return { section: null, target: V(0, 1.577, 0.052), dir: V(0.1, 0.16, 1), distance: 0.2 };
    return { section: null, target: V(0, 1.5745, 0.05), dir: V(0.1, 0.16, 1), distance: 0.125 };   // von vorn: die Biegung zur Seite ist direkt zu sehen
  },
  labels(ctx, step) {
    const z = 0.052;
    const base = [{ at: V(-0.0095, 1.5695, z), key: "concha", dx: -170, dy: 110 }, { at: V(-0.0285, 1.5745, z), key: "maxSinus", dx: -160, dy: -20 }];
    if (step === 0) return [{ at: V(0, 1.5835, z), key: "septum", dx: 30, dy: -170, hot: true }, ...base, { at: V(0.0055, 1.5665, z), key: "airway", dx: 170, dy: 100 }, { at: V(0.03, 1.598, z), key: "orbit", dx: 150, dy: -60 }];
    if (step === 1) return [{ at: V(BEND * 0.95, 1.5715, z), key: "septumBent", dx: 60, dy: -180, hot: true }, { at: V(0.0105, 1.566, z), key: "narrow", dx: 180, dy: 90, hot: true }, ...base];
    if (step === 2) return [{ at: V(BEND * 0.5, 1.5715, z), key: "septumFix", dx: 60, dy: -180, hot: true }, ...base];
    return [{ at: V(0, 1.5835, z), key: "septumStraight", dx: 30, dy: -170, hot: true }, { at: V(0.0055, 1.5665, z), key: "airFree", dx: 170, dy: 100 }, ...base];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P;
    const bend = step === 0 ? 0 : step === 1 ? seg(t, 0.1, 0.7) : step === 2 ? 1 - seg(t, 0.35, 0.85) : 0;
    if (Math.abs(bend - P.bend) > 0.004) {
      P.bend = bend; ctx.viewer.setGeometry(P.septum, septumGeometry(BEND * bend));
      P.air[0].curve = airPath(1, BEND * 0.45 * bend);
    }
    lerpColor(P.septum.mat, 0xdc8f8c, 0xd0503f, bend * 0.6);
    // linke Seite des Patienten wird eng
    P.air[0].speed = 0.3 * (1 - 0.78 * bend); P.air[0].reach = 1 - 0.62 * bend; P.air[0].color(bend > 0.4 ? 0xd9482b : 0x2f7de1);
    P.air.forEach((f) => f.update(dt));
    P.tool.visible = step === 2 && t > 0.05 && t < 0.92;
    if (P.tool.visible) placeRod(P.tool, V(BEND * bend + 0.0016, 1.5715 + 0.006 * Math.sin(t * 16), 0.055), V(0.012, 1.535, 0.2), 0.03 * (1 - seg(t, 0.05, 0.3)) + 0.04 * seg(t, 0.82, 0.92));
  },
};

// ---------------------------------------------------------------------------
// 4. Nasennebenhöhlen (FESS)
const fess = {
  id: "fess", sided: true,
  setup(ctx) {
    const v = ctx.viewer, s = sideOf(ctx.side), S = ctx.side, P = { s };
    const c = ANCHOR.maxSinus(s), os = ANCHOR.maxOstium(s);
    P.c = c; P.os = os;
    P.pus = helper(ctx, "H_PUS", sinusFill(s, 0.02), "pus"); P.level = -1;
    P.swC = [V(s * 0.0205, 1.5822, 0.05), V(s * 0.0165, 1.5862, 0.05), V(s * 0.0125, 1.5848, 0.05)];
    P.swell = P.swC.map((c, i) => helper(ctx, "H_SW" + i, blob(c, 0.0027, 0.0021, 0.0036, 0.05), "tonsil"));
    P.wide = -1;
    P.ost = v.parts.get("X_OSTIUM_" + S); P.sinus = v.parts.get("X_MAXSINUS_" + S);
    v.setGeometry(v.parts.get("X_AIRWAY"), nasalGeometry());
    [1, -1].forEach((sd, i) => helper(ctx, "H_INFC" + i, conchaGeometry(sd, CONCHA.inferior), "mucosa"));
    P.scope = obj(ctx, endoscope(0.14, 0.0013)); P.tool = obj(ctx, forceps(0.13, 0.0006, 0.006));
    P.light = obj(ctx, new THREE.Mesh(new THREE.SphereGeometry(0.0014, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff6c0, toneMapped: false })));
    const z = 0.0485;
    P.clear = flow(ctx, new Flow(v.scene, new THREE.CatmullRomCurve3([V(c.x + s * 0.004, c.y - 0.01, z), V(c.x - s * 0.0072, c.y - 0.006, z), V(c.x - s * 0.0068, c.y + 0.0062, z), V(s * 0.0205, 1.5832, z), V(s * 0.0165, 1.5852, z), V(s * 0.0125, 1.5858, z), V(s * 0.0095, 1.584, z), V(s * 0.0098, 1.576, z - 0.002), V(s * 0.0075, 1.5665, z - 0.006), V(s * 0.006, 1.563, 0.03)]), 10, 0x2aa876, 0.0006));
    P.clear.speed = 0.13;
    P.airIn = flow(ctx, new Flow(v.scene, new THREE.CatmullRomCurve3([V(s * 0.0075, 1.568, 0.08), V(s * 0.0092, 1.578, 0.056), V(s * 0.0098, 1.5842, z), V(s * 0.0125, 1.5858, z), V(s * 0.0165, 1.5852, z), V(s * 0.0205, 1.5832, z), V(c.x - s * 0.004, c.y + 0.004, z), V(c.x, c.y - 0.002, z)]), 7, 0x2f7de1, 0.0006));
    P.airIn.speed = 0.2;
    // zweites Bild: so sieht es die Ärztin durch das Endoskop im mittleren Nasengang. Dafür steht abseits des Kopfes eine eigene kleine Szene:
    // links/rechts Nasenscheidewand und seitliche Nasenwand, oben die mittlere, unten die untere Nasenmuschel, dazwischen die Öffnung der Kieferhöhle.
    { const O = V(0, 3, 0), G = obj(ctx, new THREE.Group()); G.position.copy(O);
      const pm = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: o.rough ?? 0.3, clearcoat: o.coat ?? 0.9, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color(0xffd2c0), side: o.side ?? THREE.FrontSide });
      const tun = new THREE.CylinderGeometry(0.0088, 0.0012, 0.07, 44, 10, true); tun.rotateX(Math.PI / 2); tun.translate(0, 0, -0.03); tun.scale(0.66, 1, 1);
      G.add(new THREE.Mesh(tun, pm(0xc46f72, { side: THREE.BackSide, rough: 0.42 })));
      G.add(new THREE.Mesh(blob(V(-s * 0.0019, 0.0046, -0.025), 0.0018, 0.0046, 0.014, 0.03), pm(0xd47478)));                 // mittlere Nasenmuschel
      G.add(new THREE.Mesh(blob(V(s * 0.002, -0.0072, -0.023), 0.0038, 0.003, 0.017, 0.03), pm(0xd0686e)));                   // untere Nasenmuschel
      G.add(new THREE.Mesh(blob(V(s * 0.0062, 0.0002, -0.021), 0.0026, 0.0044, 0.0095, 0.04), pm(0xcf7a7c)));                 // seitliche Wand mit der Mündung
      const Q = V(s * 0.0039, 0.0003, -0.0185), nq = V(-s * 0.86, 0, 0.5).normalize(), e1 = V(0, 1, 0), e2 = e1.clone().cross(nq).normalize();
      const face = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(e2, e1, nq));
      P.eHole = new THREE.Mesh(new THREE.CircleGeometry(0.00105, 28), new THREE.MeshBasicMaterial({ color: 0x1d0609, toneMapped: false }));
      P.eRim = new THREE.Mesh(new THREE.TorusGeometry(0.00112, 0.00026, 10, 32), pm(0xe3a09c));
      for (const m of [P.eHole, P.eRim]) { m.quaternion.copy(face); m.position.copy(Q).addScaledVector(nq, m === P.eHole ? 0.00022 : 0.00012); G.add(m); }
      P.eSw = [[0.0001, 0.00085, 0.0013], [-0.0008, -0.0006, 0.00115], [0.0008, -0.0007, 0.0012], [0.0016, 0.0006, 0.001]].map(([a, b2, r]) => {
        const m = new THREE.Mesh(blob(V(0, 0, 0), r, r * 0.95, r * 0.8, 0.05), pm(0xb3212d, { rough: 0.16, coat: 1 }));
        m.userData.home = Q.clone().addScaledVector(e2, a).addScaledVector(e1, b2).addScaledVector(nq, 0.0003); m.position.copy(m.userData.home); G.add(m); return m; });
      P.ePus = new THREE.Mesh(blob(V(0, -0.0009, 0), 0.0008, 0.0017, 0.0006, 0.06), new THREE.MeshPhysicalMaterial({ color: 0xcfc640, roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.92 }));
      P.ePus.position.copy(Q).addScaledVector(nq, 0.0005); G.add(P.ePus);
      P.eTool = obj(ctx, forceps(0.13, 0.0005, 0.0045)); P.eQ = O.clone().add(Q).addScaledVector(nq, 0.0006); P.eFrom = O.clone().add(V(s * 0.002, -0.012, 0.06));
      const cam = new THREE.PerspectiveCamera(62, 1, 0.0004, 0.2), tgt = O.clone().add(V(s * 0.0026, 0.0001, -0.0195));
      cam.position.copy(O).add(V(-s * 0.0012, 0.0006, -0.0055)); cam.up.set(0, 1, 0); cam.lookAt(tgt);
      P.inset = { camera: cam, target: tgt, caption: "endoView", background: 0x120506,
        before: () => { G.visible = true; P.eTool.visible = !!P.eToolOn; },
        after: () => { G.visible = false; P.eTool.visible = false; } }; }
    ctx.P = P;
  },
  dispose(ctx) {
    const P = ctx.P;
    ctx.viewer.setGeometry(ctx.viewer.parts.get("X_AIRWAY"), airwayGeometry());
    ctx.viewer.setGeometry(P.ost, ostiumGeometry(P.s)); P.sinus.mat.color.copy(P.sinus.base);
    ctx.viewer.inset = null;
    disposeCommon(ctx);
  },
  vis(ctx) {
    const LR = (k) => ["L", "R"].map((S) => `X_${k}_${S}`);
    return peel(ctx, ["X_AIRWAY", "X_SEPTUM", ...LR("MIDCONCHA"), ...LR("MAXSINUS"), ...LR("OSTIUM"), ...LR("ETHMOID"), ...LR("FRONTSINUS")], { "@nose": "ghost" });
  },
  view(ctx, step) {
    const s = ctx.P.s;
    if (step === 0) return { section: COR(0.05), target: V(s * 0.012, 1.582, 0.05), dir: V(s * 0.12, 0.12, 1), distance: 0.2 };
    return { section: COR(0.05), target: V(s * 0.019, 1.5805, 0.05), dir: V(s * 0.1, 0.1, 1), distance: step === 2 ? 0.095 : 0.11 };
  },
  labels(ctx, step) {
    const { s, c, os } = ctx.P, z = 0.05, x = (px) => s * px;
    const base = [{ at: V(s * 0.0095, 1.5695, z), key: "concha", dx: x(-150), dy: 140 }, { at: V(s * 0.031, 1.6, z), key: "orbit", dx: x(120), dy: -120 }];
    if (step === 0) return [{ at: c.clone().add(V(s * 0.003, 0.002, 0)), key: "maxSinus", dx: x(170), dy: 60, hot: true }, { at: os, key: "ostium", dx: x(-40), dy: -200, hot: true }, { at: ANCHOR.ethmoid(s), key: "ethmoid", dx: x(-170), dy: -110 }, { at: V(0, 1.5835, 0.052), key: "septum", dx: x(-170), dy: 20 }, ...base];
    if (step === 1) return [{ at: os, key: "ostiumBlocked", dx: x(-80), dy: -190, hot: true }, { at: c.clone().add(V(s * 0.002, -0.006, 0)), key: "secretion", dx: x(170), dy: 90, hot: true }, ...base];
    if (step === 2) return [{ at: os, key: "ostiumWiden", dx: x(-80), dy: -190, hot: true }, { at: V(s * 0.009, 1.576, 0.058), key: "endoscope", dx: x(-170), dy: 150 }, { at: c.clone().add(V(s * 0.002, -0.006, 0)), key: "secretion", dx: x(170), dy: 90 }];
    return [{ at: os, key: "ostiumWide", dx: x(-80), dy: -190, hot: true }, { at: c.clone().add(V(s * 0.003, 0.002, 0)), key: "sinusFree", dx: x(170), dy: 60, hot: true }, ...base];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, s = P.s, v = ctx.viewer;
    v.inset = v.fly ? v.inset : step > 0 ? P.inset : null;
    const block = step === 0 ? 0 : step === 1 ? seg(t, 0.05, 0.4) : step === 2 ? 1 - seg(t, 0.32, 0.58) : 0;
    const level = step === 1 ? seg(t, 0.3, 0.92) * 0.78 : step === 2 ? 0.78 * (1 - seg(t, 0.6, 0.96)) : 0;
    const wide = step === 2 ? seg(t, 0.36, 0.6) : step === 3 ? 1 : 0;
    if (Math.abs(level - P.level) > 0.012 || (level === 0) !== (P.level === 0)) { P.level = level; v.setGeometry(P.pus, sinusFill(s, Math.max(0.02, level))); }
    P.pus.mesh.visible = level > 0.03;
    if (Math.abs(wide - P.wide) > 0.02 || (wide === 1) !== (P.wide === 1)) { P.wide = wide; v.setGeometry(P.ost, ostiumGeometry(s, 1 + 1.7 * wide)); }
    for (const [i, sw] of P.swell.entries()) {
      const g = Math.max(0.05, block);
      sw.mesh.visible = block > 0.04; sw.mesh.scale.setScalar(g); sw.mesh.position.copy(P.swC[i]).multiplyScalar(1 - g);
      sw.mat.color.setHex(0xb3212d); sw.mat.roughness = 0.18; sw.mat.clearcoat = 1;   // entzündet: dunkelrot und feucht glänzend
    }
    lerpColor(P.sinus.mat, 0xd28a84, 0xc0453f, Math.max(block * 0.7, level));
    P.clear.visible = block < 0.25 && level < 0.1; P.clear.update(dt);
    P.airIn.visible = step === 3 && t > 0.15; P.airIn.update(dt);
    const inP = step === 2 ? seg(t, 0.04, 0.3) - seg(t, 0.9, 1) : 0;
    P.scope.visible = inP > 0.01; P.light.visible = false; P.tool.visible = step === 2 && t > 0.3 && t < 0.66;
    const tip = V(s * 0.008, 1.55, 0.13).lerp(V(s * 0.0098, 1.578, 0.058), inP);
    placeRod(P.scope, tip, V(s * 0.012, 1.52, 0.26)); P.light.position.copy(tip);
    if (P.tool.visible) grip(P.tool, 0.5 + 0.5 * Math.sin(t * 60));
    // dasselbe im Endoskopbild
    P.eRim.scale.setScalar(1 + 1.25 * wide); P.eHole.scale.setScalar(1 + 1.25 * wide);
    for (const m of P.eSw) { const g = Math.max(0.03, block); m.visible = block > 0.04; m.scale.setScalar(g); }
    const ooze = step === 2 ? seg(t, 0.56, 0.68) * (1 - seg(t, 0.84, 0.97)) : 0;
    P.ePus.visible = ooze > 0.03; P.ePus.scale.set(1, Math.max(0.05, ooze), 1);
    P.eToolOn = P.tool.visible; P.eTool.visible = false;
    if (P.eToolOn) { grip(P.eTool, 0.5 + 0.5 * Math.sin(t * 60)); placeRod(P.eTool, P.eQ.clone().add(V(0, 0.0004 * Math.sin(t * 40), 0)), P.eFrom, 0.02 * (1 - seg(t, 0.3, 0.38)) + 0.02 * seg(t, 0.6, 0.66)); }
    if (P.tool.visible) placeRod(P.tool, V(s * (0.0135 + 0.002 * Math.sin(t * 40)), 1.5856, 0.052), V(s * 0.004, 1.515, 0.26), 0.03 * (1 - seg(t, 0.3, 0.38)) + 0.03 * seg(t, 0.6, 0.66));
  },
};

// ---------------------------------------------------------------------------
// 5. Stimmlippen (Mikrolaryngoskopie)
const AX = { n: V(0, -1, 0), p: V(0, 1.4885, 0) };                  // unterer Teil bleibt, Blick von oben
const vocal = {
  id: "vocal",
  setup(ctx) {
    const v = ctx.viewer, P = {};
    P.f = ["L", "R"].map((S) => v.parts.get("X_VF_" + S));
    v.setGeometry(v.parts.get("X_AIRWAY"), airwayGeometry(7, 15));      // nur Rachen, Kehlkopf und Luftröhre
    // Polyp: breitbasig aufsitzendes, glasig-rötliches Knötchen mit unregelmäßiger Oberfläche und feinen Gefäßen
    P.polyp = new THREE.Group();
    { const m = new THREE.MeshPhysicalMaterial({ color: 0xd9606a, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.93, sheen: 0.4 });
      P.polyp.add(new THREE.Mesh(blob(V(0, 0, 0), 0.00135, 0.00095, 0.0017, 0.05), m));
      const base = blob(V(-0.0007, -0.0002, 0), 0.0011, 0.0007, 0.0021, 0.1); P.polyp.add(new THREE.Mesh(base, new THREE.MeshPhysicalMaterial({ color: 0xe9b9b0, roughness: 0.25, clearcoat: 0.8 })));
      for (const [a0, z0] of [[0.5, -0.0006], [1.1, 0.0004], [1.9, -0.0001]]) {
        const pts = [0, 1, 2, 3].map((i) => V(0.00138 * Math.cos(a0 + i * 0.28) - 0.0002, 0.00098 * Math.sin(a0 + i * 0.28), z0 + i * 0.00028));
        P.polyp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.00006, 5), new THREE.MeshBasicMaterial({ color: 0x8e1420 })));
      } }
    P.polyp.position.set(0.0006, 0.0002, -0.0058); P.polyp.visible = false; P.f[0].mesh.add(P.polyp);
    // Laryngoskop-Rohr: der Blick des Operateurs durch das Metallrohr auf die Stimmlippen
    { const ax = V(0, 1, 0.42).normalize(), g = new THREE.CylinderGeometry(0.0128, 0.0136, 0.022, 48, 1, true); g.translate(0, 0.011, 0);
      P.scopeTube = obj(ctx, new THREE.Mesh(g, mat(0xdde3e8, { rough: 0.28 })));
      P.scopeTube.quaternion.copy(quatY(ax)); P.scopeAxis = ax; }
    // rosa Schleimhauttrichter des Kehlkopfs rund um die Stimmlippen
    { const g = new THREE.LatheGeometry([[0.0088, -0.0004], [0.0098, 0.003], [0.0118, 0.008], [0.0142, 0.013]].map(([r, h]) => new THREE.Vector2(r, h)), 48); g.scale(1, 1, 1.22);
      P.collar = obj(ctx, new THREE.Mesh(g, mat(0xd47478, { rough: 0.3 }))); P.collar.position.set(0, 1.4834, 0.0064); }
    P.tool = obj(ctx, forceps(0.13, 0.00045, 0.004)); P.tool2 = obj(ctx, forceps(0.13, 0.00045, 0.004));
    P.air = flow(ctx, new Flow(v.scene, new THREE.CatmullRomCurve3([V(0.0005, 1.515, 0.004), V(0.0005, 1.5, 0.0045), V(0.0005, 1.489, 0.0068), V(0.0005, 1.479, 0.0055), V(0.0005, 1.462, 0.0035), V(0.0005, 1.452, 0.003)]), 8, 0x2f7de1, 0.0007));
    P.air.speed = 0.3;
    P.depth = obj(ctx, new THREE.Mesh(new THREE.CircleGeometry(0.011, 32), new THREE.MeshBasicMaterial({ color: 0x4a2226, toneMapped: false })));
    P.depth.rotation.x = -Math.PI / 2; P.depth.position.set(0, 1.4755, 0.005);
    // zweites Bild im ersten Schritt: der Blick von oben auf die Stimmlippen, wie ihn die Ärztin durch das Laryngoskop hat
    { const T = V(0, 1.4885, 0.0066), cam = new THREE.PerspectiveCamera(31, 1, 0.002, 0.3);
      cam.position.copy(T).addScaledVector(V(0, 1, 0.42).normalize(), 0.046); cam.up.set(0, 0, -1); cam.lookAt(T);
      const keepOn = new Set(["X_VF_L", "X_VF_R", ...ids(v, /^Thyroid cartilage$|Cricoid|arytenoid cartilage|^Trachea$/)]);
      let keep = null;
      P.inset = { camera: cam, target: T, caption: "laryngoView", background: 0x1c0d0e,
        before: () => { keep = []; for (const p of v.parts.values()) if (!keepOn.has(p.id) && p.mesh.visible) { keep.push(p.mesh); p.mesh.visible = false; }
          for (const w of P.air.items) if (w.visible) { keep.push(w); w.visible = false; }
          P.collar.visible = P.depth.visible = true; },
        after: () => { for (const m of keep) m.visible = true; P.collar.visible = P.depth.visible = false; } }; }
    P.time = 0; ctx.P = P;
  },
  dispose(ctx) { const P = ctx.P; ctx.viewer.inset = null; ctx.viewer.setGeometry(ctx.viewer.parts.get("X_AIRWAY"), airwayGeometry()); P.f[0].mesh.remove(P.polyp); P.f.forEach((p) => { p.mesh.rotation.y = 0; }); disposeCommon(ctx); },
  vis(ctx, step) {
    const v = ctx.viewer;
    if (step === 0) return peel(ctx, ["X_AIRWAY", "X_VF_L", "X_VF_R", ...ids(v, /^Tongue$|^Trachea$|Epiglottis$|Cricoid|arytenoid cartilage|Hyoid bone|epiglottic ligament/)], Object.fromEntries(ids(v, /^Thyroid cartilage$|thyrohyoid|cricothyroid/).map((id) => [id, "ghost"])));
    // von oben: rosa Schleimhaut des Kehlkopfs um die perlmuttfarbenen Stimmlippen
    return peel(ctx, ["X_VF_L", "X_VF_R", ...ids(v, /^Thyroid cartilage$|Cricoid|arytenoid cartilage|^Trachea$/)]);
  },
  view(ctx, step) {
    if (step === 0) return { section: SAG(0.0008), target: V(0, 1.497, 0.012), dir: V(-1, 0.08, 0.22), distance: 0.2 };
    return { section: AX, target: V(0, 1.4885, 0.0066), dir: V(0, 1, 0.42), distance: 0.08 };
  },
  labels(ctx, step) {
    if (step === 0) return [
      { at: V(0.001, 1.512, 0.0125), key: "epiglottis", dx: 150, dy: -110 }, { at: V(0.003, 1.4815, 0.007), key: "vocalFold", dx: -170, dy: -30, hot: true },
      { at: V(0.001, 1.462, 0.003), key: "trachea", dx: -150, dy: 60 }, { at: V(0.001, 1.53, 0.04), key: "tongue", dx: 130, dy: -90 }, { at: V(0.001, 1.488, 0.019), key: "larynx", dx: 170, dy: 60 },
    ];
    const y = 1.4885;
    const base = [{ at: V(-0.0028, 1.4828, 0.007), key: "vocalFold", dx: -180, dy: -60 }, { at: V(0, 1.47, 0.0055), key: "trachea", dx: 0, dy: 185 }, { at: V(0.013, y, 0.016), key: "thyroid", dx: 170, dy: -120 }];
    if (step === 1) return [{ at: V(0.001, 1.4832, 0.0087), key: "polyp", dx: 180, dy: -40, hot: true }, ...base, { at: V(0, 1.4828, 0.003), key: "gap", dx: 170, dy: 110, hot: true }];
    if (step === 2) return [{ at: V(0.001, 1.4832, 0.0087), key: "polypRemove", dx: 180, dy: -40, hot: true }, ...base];
    return [{ at: V(0.0012, 1.4828, 0.0075), key: "foldSmooth", dx: 60, dy: -170, hot: true }, ...base];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P; P.time += dt;
    ctx.viewer.inset = ctx.viewer.fly ? ctx.viewer.inset : step === 0 ? P.inset : null;
    // Zyklus: atmen (offen) und sprechen (geschlossen, schwingend)
    const cyc = (P.time % 6) / 6;
    let open = cyc < 0.42 ? 1 : cyc < 0.52 ? 1 - ease((cyc - 0.42) / 0.1) : cyc < 0.9 ? 0 : ease((cyc - 0.9) / 0.1);
    const speaking = open < 0.05;
    let gap = 0, polyp = 0, vib = 1;
    if (step === 1) { polyp = seg(t, 0.05, 0.5); gap = 0.085 * polyp; vib = 1 - 0.55 * polyp; }
    if (step === 2) { polyp = 1 - seg(t, 0.55, 0.75); open = 1; }
    P.polyp.visible = polyp > 0.02; P.polyp.scale.setScalar(Math.max(0.02, polyp));
    P.collar.visible = step > 0;
    P.scopeTube.visible = step === 2;
    P.scopeTube.position.copy(V(0, 1.4885, 0.0066)).addScaledVector(P.scopeAxis, 0.012 + 0.06 * (1 - ease(seg(t, 0, 0.1))) + 0.06 * ease(seg(t, 0.93, 1)));
    const wob = speaking && step !== 2 ? 0.014 * vib * Math.sin(P.time * 55) : 0;
    const irregular = step === 1 && speaking ? 0.012 * Math.sin(P.time * 31) : 0;
    P.f[0].mesh.rotation.y = -(0.36 * open + gap + Math.max(0, wob + irregular));
    P.f[1].mesh.rotation.y = 0.36 * open + gap + Math.max(0, wob);
    P.air.visible = step === 0; P.air.update(dt); P.depth.visible = step > 0;
    P.tool.visible = P.tool2.visible = step === 2 && t > 0.08 && t < 0.92;
    if (P.tool.visible) {
      const target = V(0.0014, 1.4836, 0.0087), from = V(0.006, 1.62, 0.085);
      const back = 0.03 * (1 - seg(t, 0.08, 0.36)) + 0.04 * seg(t, 0.78, 0.92);
      grip(P.tool, t < 0.4 ? 1 : 0.1); grip(P.tool2, 0.5 + 0.5 * Math.sin(t * 40));
      placeRod(P.tool, target, from, back);
      placeRod(P.tool2, target.clone().add(V(-0.0016, 0.0004, -0.0006)), from.clone().add(V(-0.02, 0, 0)), back + 0.0012 * (1 + Math.sin(t * 40)));
    }
  },
};

export const PROCEDURES = [grommet, tonsillectomy, septoplasty, fess, vocal];

// ---------------------------------------------------------------------------
// Abspielen
const sameSection = (a, b) => !!a && !!b && a.n.distanceTo(b.n) < 1e-4 && Math.abs(a.n.dot(a.p) - b.n.dot(b.p)) < 1e-5;
export class Player {
  constructor(viewer) {
    this.viewer = viewer; this.ctx = null; this.proc = null; this.step = 0; this.t = 0; this.animSeconds = 8;
    this.onStep = null; this.onLabels = null; this.paused = false; this.sec = null; this.sweep = null; this.labelWait = 0; this.labelSpec = null;
    viewer.tickers.add((dt) => this._tick(dt));
  }
  get active() { return !!this.proc; }
  start(id, side = "R") {
    this.stop(true);
    const proc = PROCEDURES.find((p) => p.id === id);
    if (!proc) return;
    this.proc = proc; this.ctx = { viewer: this.viewer, side };
    this.viewer.peel = true; NECK_FADE.set(1.4525, 1.46);      // Kehlkopf liegt im Auslauf: währenddessen nur ein schmaler Rand
    proc.setup(this.ctx);
    this.go(0);
  }
  go(step) {
    if (!this.proc) return;
    const v = this.viewer;
    this.step = Math.max(0, Math.min(3, step)); this.t = 0; this.paused = false;
    v.setFocus(null);
    const view = this.proc.view(this.ctx, this.step);
    view.section = null;                 // Eingriffe laufen ohne Schnitt, Schichten werden abgetragen
    // neue Schnittebene fährt von außen herein
    if (!sameSection(view.section, this.sec)) this.sweep = view.section ? { t: 0 } : null;
    this.sec = view.section || null;
    this._section();
    v.setOverrides(this.proc.vis ? this.proc.vis(this.ctx, this.step) : null);
    v.flyTo({ target: view.target, dir: view.dir, distance: view.distance * v.narrowFactor(), duration: 1.7 });
    this.proc.update(this.ctx, this.step, 0, 0);
    this.labelSpec = this.proc.labels ? this.proc.labels(this.ctx, this.step) : [];
    this.labelSig = ""; this.secs = (this.proc.secs && this.proc.secs[this.step]) || this.animSeconds;
    this.labelWait = this.sweep ? 2.3 : 1.5;
    this.onLabels && this.onLabels([]);
    this.onStep && this.onStep(this.proc, this.step, this.ctx.side);
  }
  _section() {
    const s = this.sec;
    if (!s) return this.viewer.setSection(null);
    const off = this.sweep ? 0.14 * (1 - ease(this.sweep.t)) : 0;
    this.viewer.setSection(s.n, s.p.clone().addScaledVector(s.n, -off));
  }
  replay() { this.t = 0; this.paused = false; }
  stop(silent = false) {
    if (!this.proc) return;
    this.proc.dispose(this.ctx);
    this.proc = null; this.ctx = null; this.sec = null; this.sweep = null; this.labelSpec = null;
    this.viewer.setSection(null);
    this.viewer.peel = false; NECK_FADE.set(1.453, 1.482);
    this.viewer.setOverrides(null);
    this.onLabels && this.onLabels([]);
    if (!silent) this.onStep && this.onStep(null, 0);
  }
  _tick(dt) {
    if (!this.proc) return;
    if (this.sweep) {
      this.sweep.t = Math.min(1, this.sweep.t + dt / 1.7);
      this._section();
      if (this.sweep.t >= 1) this.sweep = null;
    }
    if (!this.paused && !this.viewer.fly && !this.sweep) this.t = Math.min(1, this.t + dt / (this.secs || this.animSeconds));
    if (this.labelWait > 0) this.labelWait -= dt;
    if (this.labelWait <= 0 && this.onLabels) {
      // Beschriftungen können an einen Zeitabschnitt des Schritts gebunden sein (when: [von, bis])
      const act = (this.labelSpec || []).filter((l) => !l.when || (this.t >= l.when[0] && this.t < l.when[1]));
      const sig = this.step + ":" + act.map((l) => l.key).join(",");
      if (sig !== this.labelSig) { this.labelSig = sig; this.onLabels(act); }
    }
    this.proc.update(this.ctx, this.step, this.t, this.paused ? 0 : dt);
  }
}
