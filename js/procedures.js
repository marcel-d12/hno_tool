// Die fünf vorbereiteten Eingriffe: je vier Schritte (Normalzustand, Erkrankung, Eingriff, danach).
// Jeder Schritt legt Kamera, Schnittebene, Beschriftungen und Sichtbarkeit fest und animiert eigene Hilfsobjekte
// (Flüssigkeit, Röhrchen, Instrumente, Luft- und Schallteilchen).
import * as THREE from "three";
import { NECK_FADE } from "./viewer.js";
import { buildMouth3D, tonsilForceps, grasp, curtainF, MP } from "./mouth3d.js";
import { buildTonsilView, longScalpel, bipolar, pinch } from "./view-tonsil.js";
import { rng, mix } from "./painted.js";
import { buildSeptumView } from "./view-septum.js";
import { buildSinusView, nasalSuction } from "./view-sinus.js";
import { buildVocalView, microScissors, snip } from "./view-vocal.js";
const ANG_OPEN_V = 0.3;
import { buildEarRig, aim, jaw, drumDepth, DRUM_R, tissuePlate, profileSection } from "./earscope.js";
import { ANCHOR, EAR, CONCHA, conchaGeometry, nasalGeometry, airwayGeometry, earFrame, earGeo, tubeGeometry, septumGeometry, oralGeometry, lipGeometry, tympanumGeometry, sinusFill, ostiumGeometry, blob, FACE_CUT, FACE_FIT } from "./extras.js";
export const EARFIT = [0.011, -0.0106, -0.021];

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
    // Wellenfront: feiner heller Ring mit zart gefüllter Fläche; außerhalb des Ohrs weit, im Gehörgang eng (flare)
    const g = new THREE.TorusGeometry(radius, radius * 0.05, 8, 56), gd = new THREE.RingGeometry(radius * 0.35, radius, 56, 1);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x2f7de1, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }));
      const d = new THREE.Mesh(gd, new THREE.MeshBasicMaterial({ color: 0x2f7de1, transparent: true, opacity: 0.1, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })); m.add(d); m.userData.disc = d;
      m.userData.u = i / n; m.renderOrder = 900; d.renderOrder = 899; scene.add(m); this.items.push(m);
    }
    this.speed = 0.3; this.reach = 1; this.strength = 1; this.flare = null;
  }
  update(dt) {
    for (const m of this.items) {
      m.userData.u = (m.userData.u + dt * this.speed) % 1;
      const u = m.userData.u;
      m.visible = u <= this.reach;
      if (!m.visible) continue;
      m.position.copy(this.curve.getPoint(u));
      m.quaternion.setFromUnitVectors(V(0, 0, 1), this.curve.getTangent(u));
      const o = this.strength * Math.min(1, u * 5, (this.reach - u) * 6 + 0.05);
      m.material.opacity = 0.8 * o; m.userData.disc.material.opacity = 0.13 * o;
      m.scale.setScalar(this.flare ? this.flare(u) : 1);
    }
  }
  color(hex) { for (const m of this.items) { m.material.color.setHex(hex); m.userData.disc.material.color.setHex(hex); } }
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
  id: "grommet", sided: true, steps: 5, secs: [8, 10, 26, 10, 12],
  setup(ctx) {
    const s = sideOf(ctx.side), E = earGeo(s), F = E.F, v = ctx.viewer, S = ctx.side, a = -s;
    const P = { s, F, E, a };
    // Trommelfell, Röhrchen und Instrumente als ein Aufbau in Trommelfell-Koordinaten (earscope.js); er sitzt am echten Trommelfell
    // und wird für das Mikroskopbild kurz in eine eigene kleine Szene versetzt. So zeigen beide Bilder genau dasselbe.
    const R = buildEarRig(a); P.R = R;
    const zr = E.n.clone().multiplyScalar(-1), yr = F.up.clone().addScaledVector(zr, -F.up.dot(zr)).normalize(), xr = yr.clone().cross(zr).normalize();
    P.home = { p: E.c.clone(), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xr, yr, zr)) };
    P.toWorld = (p) => p.clone().applyQuaternion(P.home.q).add(P.home.p);
    obj(ctx, R.rig); R.rig.visible = true; R.rig.position.copy(P.home.p); R.rig.quaternion.copy(P.home.q);
    obj(ctx, R.scene);
    // Erguss: füllt die Paukenhöhle, liegt überall hinter dem trichterförmigen Trommelfell
    const inv = P.home.q.clone().invert(), tmp = V(0, 0, 0);
    P.fluidGeo = (level) => {
      const g = tympanumGeometry(s, level, 0.0003), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        tmp.fromBufferAttribute(p, i).sub(P.home.p).applyQuaternion(inv);
        const lim = -drumDepth(Math.min(DRUM_R, Math.hypot(tmp.x / 0.94, tmp.y))) * 1.25 - 0.00028;
        if (tmp.z > lim) { tmp.z = lim; tmp.applyQuaternion(P.home.q).add(P.home.p); p.setXYZ(i, tmp.x, tmp.y, tmp.z); }
      }
      g.computeVertexNormals(); return g;
    };
    P.fluid = helper(ctx, "H_FLUID", P.fluidGeo(0.02), "fluid"); P.level = -1; P.pinch = -1;
    P.spot = P.toWorld(R.Qp);
    P.outside = F.P(-0.03, 1.5800, 0.0012);
    P.axis = P.outside.clone().sub(P.spot).normalize();                 // Richtung aus dem Gehörgang heraus
    // Ohrtrichter im Gehörgangseingang (nur im großen Bild)
    { const g = new THREE.CylinderGeometry(0.0088, 0.0031, 0.021, 40, 1, true); g.translate(0, 0.0105, 0);
      P.speculum = obj(ctx, new THREE.Mesh(g, mat(0xdfe5ea, { rough: 0.25, opacity: 0.3 }))); P.speculum.material.depthWrite = false; P.speculum.renderOrder = 5;
      P.speculum.quaternion.copy(quatY(P.axis)); P.speculum.position.copy(P.spot).addScaledVector(P.axis, 0.0135); }
    // Richtung, aus der die Instrumente kommen (Trommelfell-Koordinaten), und Haltung des Röhrchens an der Zange
    P.TD = V(a * 0.2, 0.17, 1).normalize();
    { const w = R.ty.clone().multiplyScalar(Math.sign(P.TD.dot(R.ty)) || 1), beta = Math.atan2(P.TD.dot(w), P.TD.dot(R.nQ));
      P.u = w.clone().multiplyScalar(-Math.cos(beta)).addScaledVector(R.nQ, Math.sin(beta)).normalize();        // Achse des Röhrchens, solange die Zange es hält
      P.FD = P.TD.clone().addScaledVector(P.u, -P.TD.dot(P.u)).normalize();                                      // Schaft der Zange
      P.qHeld = quatY(P.u); P.qSeat = quatY(R.nQ); }
    // zweites Bild: Blick durch das Ohrmikroskop, gerade auf das Trommelfell
    { const O = V(0, 4, 0), cam = new THREE.PerspectiveCamera(34, 1, 0.0006, 0.2);
      cam.position.copy(O).add(V(-a * 0.07, 0.2, 1).normalize().multiplyScalar(0.0168)); cam.up.set(0, 1, 0); cam.lookAt(O.clone().add(V(0, 0.0001, -0.0006)));
      R.scene.position.copy(O); let keep = null; P.O = O;
      // während des Eingriffs: zweites Bild als Seitenansicht im Schnitt durch die Stelle des Röhrchens
      P.prof = profileSection(R.Qp.x); R.rig.add(P.prof.group);
      const pc = new THREE.PerspectiveCamera(30, 1, 0.001, 0.3), pt = O.clone().add(V(R.Qp.x, -0.0008, 0.0028));
      pc.position.copy(pt).add(V(a * 0.05, 0.003, 0.006)); pc.up.set(0, 1, 0); pc.lookAt(pt);
      P.profile = { camera: pc, target: pt, caption: "profileView", big: true, background: 0x1b1316,
        before: () => { R.surf.visible = false; R.scene.visible = false; P.prof.group.visible = true; },
        after: () => { R.surf.visible = true; R.scene.visible = true; P.prof.group.visible = false; } };
      P.inset = { camera: cam, target: O.clone(), caption: "scopeView",
        before: () => { keep = [R.rig.position.clone(), R.rig.quaternion.clone()]; R.rig.position.copy(O).add(V(0, 0, P.vib || 0)); R.rig.quaternion.identity(); R.scene.visible = true; },
        after: () => { R.rig.position.copy(keep[0]); R.rig.quaternion.copy(keep[1]); R.scene.visible = false; } }; }
    const cl = [F.P(-0.06, 1.5790, 0.0004), F.P(-0.04, 1.5790, 0.0004), F.P(-0.022, 1.5790, 0.0004), F.P(-0.007, 1.5792, 0.0004), F.P(0, 1.5798, 0.0004), F.P(0.009, 1.5822, 0.0004), F.P(0.018, 1.5818, 0.0004), E.M(-0.0014, 0, 0.0004)];
    P.sound = flow(ctx, new Waves(v.scene, new THREE.CatmullRomCurve3(cl), 11, 0.0029)); P.sound.speed = 0.16;
    P.sound.flare = (u) => 1 + 4.5 * Math.pow(Math.max(0, 1 - u / 0.62), 1.6);        // draußen breite Wellenfronten, die in den Gehörgang einlaufen
    // die Schwingung läuft über Hammer, Amboss und Steigbügel weiter zur Hörschnecke
    { const ctr = (k) => { const g = v.parts.get(`X_${k}_${S}`).mesh.geometry; g.computeBoundingBox(); return g.boundingBox.getCenter(V(0, 0, 0)); };
      const coch = ctr("COCHLEA"), stp = ctr("STAPES");
      P.chain = flow(ctx, new Flow(v.scene, new THREE.CatmullRomCurve3([E.umbo, E.malleusHead, E.incusBody, stp, stp.clone().lerp(coch, 0.5), coch]), 5, 0x2f7de1, 0.00034)); P.chain.speed = 0.55; }
    P.air = flow(ctx, new Flow(v.scene, new THREE.CatmullRomCurve3([F.P(0.006, 1.5815, 0.0012), F.P(0.018, 1.5808, 0.0014), P.toWorld(R.Qp.clone().addScaledVector(R.nQ, 0.002)), P.toWorld(R.Qp.clone().addScaledVector(R.nQ, -0.002)), E.M(0.0042, 0.001, 0.0012), E.M(0.0046, 0.0044, 0.001)]), 7, 0x12b5a6, 0.00042));
    P.air.speed = 0.22;
    P.drain = flow(ctx, new Flow(v.scene, new THREE.CatmullRomCurve3([E.M(0.006, -0.0036, 0.0006), F.P(0.045, 1.5732, 0.0006), F.P(0.056, 1.569, 0.0006), F.P(0.066, 1.5645, 0.0006)]), 6, 0x12b5a6, 0.00042));
    P.drain.speed = 0.16;
    P.parts = Object.fromEntries(["MALLEUS", "INCUS", "STAPES", "COCHLEA", "TUBE", "TYMP"].map((k) => [k, v.parts.get(`X_${k}_${S}`)]));
    // Übersicht wie im Lehrbuch: echtes (gescanntes) Ohr mit einem Stück Haut, dahinter ein Gewebeschnitt
    P.plate = obj(ctx, tissuePlate(F.P));
    P.cutC = F.P(-0.002, 1.58);
    P.time = 0;
    ctx.P = P;
  },
  dispose(ctx) {
    const P = ctx.P;
    ctx.viewer.faceForce = false; FACE_CUT.uCutC.value.w = 0; if (ctx.viewer.face) { ctx.viewer.face.visible = false; ctx.viewer.face.position.set(FACE_FIT.x, FACE_FIT.y, FACE_FIT.z); if (ctx.viewer.face.userData.eyes) ctx.viewer.face.userData.eyes.visible = true; }
    for (const k of ["MALLEUS", "INCUS", "STAPES"]) P.parts[k].mesh.position.set(0, 0, 0);
    P.parts.COCHLEA.mat.emissive.setHex(0); P.parts.TUBE.mat.color.copy(P.parts.TUBE.base);
    ctx.viewer.setGeometry(P.parts.TUBE, tubeGeometry(P.s, 0));
    ctx.viewer.inset = null; document.body.classList.remove("dark");
    disposeCommon(ctx);
  },
  vis(ctx, step) {
    const S = ctx.side, ear = ids(ctx.viewer, /^External ear$/);
    const more = { X_AIRWAY: "ghost" };
    if (ctx.viewer.face) { for (const id of ear) more[id] = "hide"; ear.length = 0; }
    // beim Eingriff schaut man schräg in den Gehörgang: Ohrmuschel und Gangwand werden durchsichtig
    return peel(ctx, [...ear, ...["CANAL", "TYMP", "TUBE", "MALLEUS", "INCUS", "STAPES", "COCHLEA", "CANALS", "NERVE", "TORUS"].map((k) => `X_${k}_${S}`)], more);
  },
  view(ctx, step) {
    const { F, s, E } = ctx.P;
    const dir = F.nrm.clone().add(V(s * 0.05, 0.1, 0));
    if (step === 0) return { target: F.P(0.014, 1.5800), dir, distance: 0.16 };
    // der Eingriff selbst: das große Bild ist der Blick durch das Ohrmikroskop
    if (step === 2) return { target: ctx.P.O.clone().add(V(0, 0.0002, 0)), dir: V(-ctx.P.a * 0.05, 0.2, 1), distance: 0.025, cut: true };
    return { target: F.P(0.031, 1.5795), dir, distance: step >= 3 ? 0.07 : 0.082 };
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
    if (step === 2) { const O = ctx.P.O, a = ctx.P.a, R = ctx.P.R, sp = O.clone().add(R.Qp), L = (px, py, pz) => O.clone().add(V(a * px, py, pz)); return [
      { at: sp, key: "incision", dx: a * 150, dy: 130, hot: true, when: [0.03, 0.26] },
      { at: sp, key: "suction", dx: a * 150, dy: 130, hot: true, when: [0.26, 0.54] },
      { at: sp, key: "tubeInsert", dx: a * 150, dy: 130, hot: true, when: [0.54, 2] },
      { at: L(-0.0026, 0.0012, -0.0008), key: "eardrum", dx: a * -150, dy: -60 }, { at: L(0.0003, 0.0015, -0.0012), key: "ossicles", dx: a * 60, dy: -170 },
      { at: L(-0.0016, -0.0026, -0.0007), key: "fluid", dx: a * -160, dy: 110, when: [0, 0.46] },
    ]; }
    return [
      ...(step === 3 ? [{ at: spot, key: "grommet", dx: x(120), dy: 140, hot: true }, { at: M(0.0045, 0.002), key: "airIn", dx: x(-150), dy: 150, hot: true }] : [{ at: spot, key: "tubeOut", dx: x(120), dy: 140, hot: true }]),
      { at: M(0.0003, 0.0034), key: "eardrum", dx: x(110), dy: -120 }, { at: F.P(0.05, 1.5712), key: "tube", dx: x(-60), dy: 90 },
    ];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, E = P.E, v = ctx.viewer, R = P.R, T = R.tools, a = P.a; P.time += dt;
    let fluid = 0, pinch = 0, cut = 0, gap = 1, drop = 0, tubeOn = false;
    for (const o of Object.values(T)) o.visible = false;
    if (step === 1) { pinch = seg(t, 0.02, 0.35); fluid = seg(t, 0.25, 0.9) * 0.86; }
    if (step === 2) { pinch = 1; fluid = 0.86 * (1 - seg(t, 0.33, 0.49)); cut = seg(t, 0.105, 0.2); drop = seg(t, 0.14, 0.24) * (1 - seg(t, 0.31, 0.37)); }
    const leave = step === 4 ? ease(seg(t, 0.2, 0.55)) : 0, heal = step === 4 ? seg(t, 0.5, 0.9) : 0;
    if (step >= 3) { cut = 1 - heal; pinch = step === 3 ? 1 - 0.75 * seg(t, 0.15, 0.7) : 0.25; }
    const damp = clamp01(fluid / 0.5), busy = step === 2 && t < 0.97;
    // Trommelfell: gesund mit Lichtreflex; beim Erguss matt, bernsteinfarben und nach innen gezogen
    const zs = 1 + 0.2 * damp; R.surf.scale.z = zs;
    const Qz = V(R.Qp.x, R.Qp.y, R.Qp.z * zs), tx = R.rd, nQ = R.nQ;
    const away = (t0, t1, t2, t3) => 0.036 * (1 - seg(t, t0, t1)) + 0.036 * seg(t, t2, t3);
    const tube = R.tube;
    if (step === 2) {
      if (t > 0.03 && t < 0.27) {            // Parazentesemesser: heranführen, einstechen, radiär nach außen schneiden, zurückziehen
        T.knife.visible = true;
        const dip = 0.0007 * seg(t, 0.09, 0.105) * (1 - seg(t, 0.2, 0.215));
        const tip = Qz.clone().addScaledVector(tx, 0.00125 * (2 * cut - 1)).addScaledVector(nQ, 0.00012 - dip);
        aim(T.knife, tip, P.TD, away(0.03, 0.09, 0.215, 0.27), "x", tx);
      } else if (t >= 0.27 && t < 0.55) {    // Sauger an den Schnitt, Erguss absaugen
        T.suction.visible = true;
        aim(T.suction, Qz.clone().addScaledVector(nQ, 0.00022), P.TD, away(0.27, 0.32, 0.5, 0.55), "z", V(-a, 0.6, 0));
      }
      if (t >= 0.55) {
        tubeOn = true;
        // Höhe der inneren Tellermitte über dem Schnitt: heranführen, dann die Tellerkante in den Schnitt schieben
        const h = 0.0021 - 0.0013 * seg(t, 0.63, 0.7), seat = seg(t, 0.84, 0.92);
        const held = Qz.clone().addScaledVector(nQ, h).addScaledVector(P.u, 0.00057).addScaledVector(P.FD, away(0.55, 0.63, 2, 3));
        tube.quaternion.copy(P.qHeld).slerp(P.qSeat, seat); tube.position.copy(held).lerp(Qz, seat);
        gap = 1 + 1.5 * seg(t, 0.63, 0.7);
        if (t < 0.81) {                        // Ohrzange hält den äußeren Teller am Rand, lässt los und geht zurück
          T.forceps.visible = true;
          const open = seg(t, 0.71, 0.74), back = 0.036 * seg(t, 0.75, 0.81);
          aim(T.forceps, V(0, 0, 0), P.FD, 0, "x", tx);
          T.forceps.position.copy(held).sub(V(0, -0.00076, -0.00044).applyQuaternion(T.forceps.quaternion)).addScaledVector(P.FD, back + 0.0004 * open);
          jaw(T.forceps, 0.115 + 0.75 * open);
        }
        if (t >= 0.79 && t < 0.98) {           // feine Nadel drückt das Röhrchen in den Schnitt, bis das Trommelfell zwischen beiden Tellern liegt
          T.needle.visible = true;
          const ax = V(0, 1, 0).applyQuaternion(tube.quaternion), tip = tube.position.clone().addScaledVector(ax, 0.00078).addScaledVector(tx, -0.00088);
          aim(T.needle, tip, P.TD, away(0.79, 0.84, 0.93, 0.98) + 0.0003 * (1 - seg(t, 0.84, 0.85)), "z", ax.clone().multiplyScalar(-1));
          T.needle.position.sub(V(0, 0, 0.0005).applyQuaternion(T.needle.quaternion));
        }
      }
    }
    if (step >= 3) {                          // Röhrchen sitzt; nach Monaten schiebt das Trommelfell es heraus, es liegt dann im Gehörgang
      tubeOn = true;
      const out = seg(leave, 0, 0.45), fall = seg(leave, 0.4, 1);
      const p0 = Qz.clone().addScaledVector(nQ, 0.0011 * out), p1 = V(Qz.x * 0.5, -0.003, 0.0022);
      tube.position.copy(p0).lerp(p1, fall);
      tube.quaternion.copy(P.qSeat).slerp(quatY(V(a * 0.5, 0.25, 0.83).normalize()), fall);
      gap = 2.5 * (1 - heal);
    }
    tube.visible = tubeOn;
    // sobald das Röhrchen im Trommelfell steckt: Loch für den Schaft statt Durchdringen; nach dem Herausfallen schließt es sich
    const seated = step === 2 ? seg(t, 0.86, 0.9) : step === 3 ? 1 : step === 4 ? 1 - heal : 0;
    R.setHole(seated > 0.01 ? 0.00079 * seated : 0);
    if (seated > 0.5) gap = Math.min(gap, 1.2);
    R.setSlit(cut, gap); R.setDrop(drop);
    R.setEffusion(fluid / 0.86, P.time);
    R.reflex.visible = damp < 0.25; R.reflex.material.opacity = 0.5 * (1 - damp * 4);
    // im Eingriff steht der Aufbau in der Mikroskop-Szene (großes Bild), sonst am Ohr mit kleinem Mikroskopbild
    const micro = step === 2;
    if (micro && P.shown !== step) document.dispatchEvent(new Event("hno:scope"));
    P.shown = step;
    P.microT = micro ? (P.microT || 0) + dt : 0;
    // die Seitenansicht kommt erst, wenn sich das Okular geöffnet hat
    v.inset = micro ? (P.microT > 3.3 || t > 0.08 ? P.profile : null) : (v.fly ? v.inset : P.inset);
    P.prof.update(fluid / 0.86, seated > 0.01 ? 0.00079 * seated : 0, R.Qp.y);
    R.scene.visible = micro; P.speculum.visible = false; P.plate.visible = !micro;
    if (v.face && !P.faced) { P.faced = true; v.setOverrides(grommet.vis(ctx, step)); }      // der Scan kann erst nach dem Start geladen sein
    if (v.face) { v.faceForce = !micro; v.face.visible = !micro; if (v.face.userData.eyes) v.face.userData.eyes.visible = false; FACE_CUT.uCutC.value.set(P.cutC.x, P.cutC.y, P.cutC.z, 0.045); FACE_CUT.uCutN.value.copy(E.F.nrm);
      // der Scan hat etwas andere Proportionen als das Anatomiemodell: für die Ohransicht so verschieben, dass sein Gehörgang auf dem des Modells liegt
      v.face.position.set(FACE_FIT.x + P.s * EARFIT[0], FACE_FIT.y + EARFIT[1], FACE_FIT.z + EARFIT[2]); } document.body.classList.toggle("dark", micro);
    if (Math.abs(fluid - P.level) > 0.0015 || (fluid === 0) !== (P.level === 0)) { P.level = fluid; v.setGeometry(P.fluid, P.fluidGeo(Math.max(0.02, fluid))); }
    P.fluid.mesh.visible = fluid > 0.03;
    // Ohrtrompete: geschwollene Schleimhaut schnürt die Engstelle zu
    if (Math.abs(pinch - P.pinch) > 0.03 || (pinch === 0) !== (P.pinch === 0) || (pinch === 1) !== (P.pinch === 1)) { P.pinch = pinch; v.setGeometry(P.parts.TUBE, tubeGeometry(P.s, pinch)); }
    lerpColor(P.parts.TUBE.mat, 0xc46f72, 0xb8434b, pinch * 0.8);
    // Schall: mit Flüssigkeit schwingt das Trommelfell kaum, die Wellen enden gedämpft
    P.sound.strength = busy ? 0 : 1 - 0.55 * damp; P.sound.color(damp > 0.5 ? 0xd9482b : 0x2f7de1); P.sound.update(dt);
    P.chain.visible = !micro && damp < 0.4; P.chain.update(dt);
    const amp = busy ? 0 : (1 - 0.88 * damp) * 0.00022 * Math.sin(P.time * 22);
    for (const [k, f] of [["MALLEUS", 1], ["INCUS", 0.9], ["STAPES", 0.8]]) P.parts[k].mesh.position.copy(E.F.d).multiplyScalar(amp * f + (k === "STAPES" ? 0 : 0.00028 * damp));
    P.vib = -amp * 0.8;
    if (micro) { R.rig.position.copy(P.O); R.rig.quaternion.identity(); } else { R.rig.position.copy(P.home.p).addScaledVector(E.n, amp * 0.8); R.rig.quaternion.copy(P.home.q); }
    P.parts.COCHLEA.mat.emissive.setRGB(0.05, 0.16, 0.5).multiplyScalar(busy ? 0 : (1 - damp) * (0.5 + 0.5 * Math.sin(P.time * 5)));
    P.air.visible = step >= 3 && leave < 0.05; P.air.update(dt);
    P.drain.visible = step === 0 || (step >= 3 && pinch < 0.5); P.drain.update(dt);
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
  id: "tonsillectomy", secs: [8, 10, 34, 12],
  setup(ctx) {
    const v = ctx.viewer, P = {};
    P.tongue = [...v.parts.values()].find((p) => p.name === "Tongue");
    P.jaw = [...v.parts.values()].filter((p) => /^Mandible$|lower .*tooth$|^Gingiva of lower jaw$/.test(p.name));
    // Schritte 1 bis 3: echter 3D-Mund (Zähne und Zunge des Modells, eigene Lippen, Gaumen, Mandeln) mit gemalten Oberflächen;
    // dazu der gemalte Querschnitt in Höhe der Mandeln als zweites Bild
    const T = buildTonsilView(V(0, 5, 0), V(0, 5.4, 0)); P.T = T; obj(ctx, T.S.group);
    const M = buildMouth3D(); P.M = M; obj(ctx, M.G);
    P.tool = obj(ctx, tonsilForceps()); P.knife = obj(ctx, longScalpel()); P.diss = obj(ctx, spatula(0.15, 0.0009)); P.bip = obj(ctx, bipolar());
    { const { cam, target } = T.S.camera(50, 0, -2);
      P.inset = { camera: cam, target, caption: "tonsilSection", background: 0x1b1316, before: () => { T.S.group.visible = true; M.G.visible = false; }, after: () => { T.S.group.visible = false; M.G.visible = P.mouthOn; } }; }
    P.open = -1; ctx.P = P;
  },
  dispose(ctx) {
    const P = ctx.P; openJaw(P, 0);
    ctx.viewer.inset = null; document.body.classList.remove("dark");
    P.T.B.dispose(); P.T.S.dispose();
    disposeCommon(ctx);
  },
  vis(ctx, step) {
    const v = ctx.viewer;
    if (step === 0) return peel(ctx, ["X_ORAL", "X_AIRWAY", "X_TONSIL_L", "X_TONSIL_R", "X_ARCH_L", "X_ARCH_R", "X_UVULA", ...ids(v, /^Tongue$/)], Object.fromEntries(ids(v, /^Left .*tooth/).map((id) => [id, "ghost"])));
    // im offenen Mund nur Zähne, Zahnfleisch und Zunge des Modells; alles andere liefert der eigene Mund
    return peel(ctx, ids(v, /tooth$|^Gingiva|^Tongue$/), { "@bone": "hide", "@skin": "hide", "@ear": "hide" });
  },
  view(ctx, step) {
    if (step === 0) return { section: SAG(0.004), target: V(0, 1.536, 0.03), dir: V(-1, 0.06, 0.22), distance: 0.3 };
    return { target: V(0, 1.531, 0.03), dir: V(0, -0.2, 1), distance: step === 2 ? 0.13 : 0.138, cut: true, wide: 1.3 };
  },
  labels(ctx, step) {
    const T = ANCHOR.tonsil;
    if (step === 0) return [
      { at: V(0.004, 1.5565, 0.05), key: "palate", dx: 60, dy: -130 }, { at: V(0.004, 1.53, 0.04), key: "tongue", dx: 150, dy: 60 },
      { at: V(0.004, 1.5385, 0.0105), key: "uvula", dx: -60, dy: -150 }, { at: T(1).add(V(-0.005, -0.003, 0)), key: "tonsil", dx: -170, dy: -20, hot: true },
      { at: V(0.016, 1.515, 0.0), key: "throat", dx: -150, dy: 60 }, { at: V(0.004, 1.573, 0.055), key: "nasalCavity", dx: 120, dy: -110 },
    ];
    const A = (x, y, z = 0.016) => MP(x, y, z), base = [{ at: A(0, 1, 0.017), key: "uvula", dx: 0, dy: -200 }];
    if (step === 1) return [...base, { at: A(-11, -2), key: "tonsilSwollen", dx: -210, dy: -30, hot: true }, { at: A(11, -2), key: "tonsilSwollen", dx: 210, dy: -30, hot: true },
      { at: curtainF(-17, 4), key: "archFront", dx: -170, dy: -120 }, { at: A(3, -9, 0.004), key: "throatBack", dx: 150, dy: 160 }];
    if (step === 2) return [...base, { at: V(0.006, 1.512, 0.06), key: "tongueBlade", dx: 200, dy: 80 },
      { at: A(9.5, 1), key: "tonsilGrasp", dx: 210, dy: -60, hot: true, when: [0.02, 0.13] }, { at: curtainF(16.6, 1.6), key: "archIncision", dx: 210, dy: -60, hot: true, when: [0.13, 0.26] },
      { at: A(13.4, 1, 0.008), key: "tonsilDissect", dx: 210, dy: -60, hot: true, when: [0.26, 0.46] }, { at: A(13.4, -3, 0.007), key: "bleedStop", dx: 210, dy: -60, hot: true, when: [0.46, 0.6] },
      { at: A(-11, -2), key: "otherSide", dx: -210, dy: -60, hot: true, when: [0.6, 2] }];
    return [...base, { at: A(-13, -2, 0.008), key: "fibrin", dx: -210, dy: -40, hot: true, when: [0, 0.5] }, { at: A(-13, -2, 0.008), key: "healed", dx: -210, dy: -40, hot: true, when: [0.5, 2] }, { at: A(13, -2, 0.008), key: "woundBed", dx: 210, dy: -40 }];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, v = ctx.viewer, T = P.T, st = T.st, M = P.M;
    const inMouth = step > 0;
    if (inMouth && !P.wasIn) document.dispatchEvent(new CustomEvent("hno:scope", { detail: { kind: "lamp", title: "lampIntro", sub: "lampIntroSub" } }));
    P.wasIn = inMouth; document.body.classList.toggle("dark", inMouth);
    P.mouthOn = inMouth; M.G.visible = inMouth; T.S.group.visible = false;
    if (v.face) { v.faceForce = false; v.face.visible = !inMouth && v.face.visible; }
    const open = inMouth ? 1 : 0; if (open !== P.open) { P.open = open; openJaw(P, open); }
    P.tool.visible = P.knife.visible = P.diss.visible = P.bip.visible = false;
    P.inT = inMouth ? (P.inT || 0) + dt : 0;
    v.inset = inMouth && !v.fly && (P.inT > 3.3 || t > 0.06) ? Object.assign(P.inset, { big: step === 2 }) : null;
    if (!inMouth) return;
    st.time += dt;
    st.infl = step === 1 ? seg(t, 0.05, 0.6) : step === 2 ? 1 : 0;
    st.swell = step === 1 ? seg(t, 0.1, 0.75) : step === 2 ? 1 : 0;
    st.fibrin = step === 3 ? 1 : 0; st.heal = step === 3 ? seg(t, 0.5, 0.85) : 0; st.spark = null; st.gag = step === 2;
    for (let i = 0; i < 2; i++) st.side[i] = step === 3 ? { out: 1, cut: 1 } : {};
    const carry = [null, null];
    if (step === 2) {
      const run = (i, a, b) => {
        const k = (x) => a + (b - a) * x, s = st.side[i], sd = T.sides[i], tt = (x0, x1) => seg(t, k(x0), k(x1));
        s.pull = tt(0.1, 0.2); s.cut = tt(0.2, 0.38); s.lift = tt(0.42, 0.74); s.out = tt(0.74, 0.86); s.bleed = tt(0.78, 0.82); s.coag = tt(0.86, 0.98);
        // Weg der gelösten Mandel: aus dem Bett nach vorn, durch die Mundöffnung hinaus
        if (s.out > 0) { const c = new THREE.CatmullRomCurve3([MP(sd * 9, -4, 0.02), V(sd * 0.006, 1.533, 0.055), V(sd * 0.008, 1.526, 0.1), V(sd * 0.02, 1.49, 0.19)]); carry[i] = c.getPoint(s.out); }
        if (!(t > k(0) && t < k(1))) return;
        const from = (dx, dy = 1.45, dz = 0.2) => V(sd * dx, dy, dz);
        // Fasszange: fasst die Mandel vorn, zieht sie zur Mitte, hält sie beim Ablösen und bringt sie aus dem Mund
        if (t < k(0.9)) { P.tool.visible = true; const tip = s.out > 0 ? carry[i] : M.tonsilCenter(i);
          placeRod(P.tool, tip, tip.clone().add(V(sd * 0.03, -0.05, 0.16)), 0.05 * (1 - tt(0, 0.08)) + 0.06 * tt(0.86, 0.9)); grasp(P.tool, t < k(0.08) ? 0 : 1); }
        // Messer: Schnitt entlang des vorderen Gaumenbogens
        if (t > k(0.16) && t < k(0.42)) { P.knife.visible = true; const p = T.B.along(T.CUT(sd), Math.max(0.001, s.cut));
          placeRod(P.knife, curtainF(p[0], p[1]).add(V(0, 0, 0.0005)), from(0.045, 1.46), 0.05 * (1 - tt(0.16, 0.2)) + 0.05 * tt(0.38, 0.42)); }
        // Dissektor: löst die Mandel samt Kapsel von oben nach unten
        if (t > k(0.4) && t < k(0.78)) { P.diss.visible = true; const [bx, by] = T.BED(sd), y = by + 7 - 12 * s.lift;
          placeRod(P.diss, MP(bx - sd * (1.5 + 0.6 * Math.sin(st.time * 9)), y + 0.5 * Math.sin(st.time * 13), 0.009), from(0.05, 1.47), 0.05 * (1 - tt(0.4, 0.44)) + 0.05 * tt(0.74, 0.78)); }
        // bipolare Pinzette: verödet die Blutpunkte nacheinander
        if (t > k(0.84)) { P.bip.visible = true; const c = s.coag, j = Math.min(3, Math.floor(c * 4)), bp = M.bp(i, j);
          placeRod(P.bip, bp, from(0.04, 1.46), 0.05 * (1 - tt(0.84, 0.87)) + 0.05 * tt(0.97, 1)); pinch(P.bip, 0.6 + 0.4 * Math.sin(st.time * 20));
          if (c > 0 && c < 1 && (c * 4) % 1 > 0.25) st.spark = bp; }
      };
      run(0, 0.02, 0.6); run(1, 0.6, 0.97);
    }
    M.update(st, carry);
    T.paint();
  },
};

// ---------------------------------------------------------------------------
// 3. Nasenscheidewand
const airPath = (s, bulge = 0) => new THREE.CatmullRomCurve3([V(s * 0.0066, 1.5655, 0.088), V(s * (0.0066 + bulge), 1.569, 0.072), V(s * (0.0068 + bulge), 1.5705, 0.052), V(s * 0.0066, 1.568, 0.032), V(s * 0.0055, 1.561, 0.016)]);
const BEND = 0.0066;
const septoplasty = {
  id: "septoplasty", secs: [8, 10, 34, 12],
  setup(ctx) {
    const v = ctx.viewer, P = {};
    P.septum = v.parts.get("X_SEPTUM");
    v.setGeometry(v.parts.get("X_AIRWAY"), nasalGeometry());            // nur die Nasenhöhle, ohne Rachen und Luftröhre
    [1, -1].forEach((sd, i) => helper(ctx, "H_INFC" + i, conchaGeometry(sd, CONCHA.inferior), "mucosa"));
    P.air = [1, -1].map((s) => { const f = flow(ctx, new Flow(v.scene, airPath(s), 8, 0x2f7de1, 0.001)); f.speed = 0.3; return f; });
    // Schritte 1 bis 3: gemalter Schnitt von vorn, dazu die Seitenansicht der Scheidewand
    const T = buildSeptumView(V(0, 8, 0), V(0, 8.4, 0)); P.T = T; obj(ctx, T.B.group); obj(ctx, T.S.group);
    { const { cam, target } = T.S.camera(52, 0, 2);
      P.sec = { camera: cam, target, caption: "septumSide", background: 0x1b1316, before: () => { T.S.group.visible = true; }, after: () => { T.S.group.visible = false; } }; }
    P.knife = obj(ctx, longScalpel()); P.el = obj(ctx, spatula(0.15, 0.001)); P.fc = obj(ctx, forceps(0.15, 0.0011, 0.011));
    ctx.P = P;
  },
  dispose(ctx) { const P = ctx.P; ctx.viewer.inset = null; document.body.classList.remove("dark"); ctx.viewer.setGeometry(ctx.viewer.parts.get("X_AIRWAY"), airwayGeometry()); ctx.viewer.setGeometry(P.septum, septumGeometry(0)); P.septum.mat.color.copy(P.septum.base); P.T.B.dispose(); P.T.S.dispose(); disposeCommon(ctx); },
  vis(ctx) {
    return peel(ctx, ["X_AIRWAY", "X_SEPTUM", "X_MIDCONCHA_L", "X_MIDCONCHA_R", "X_MAXSINUS_L", "X_MAXSINUS_R"], { "@nose": "ghost" });
  },
  view(ctx, step) {
    if (step === 0) return { target: V(0, 1.577, 0.052), dir: V(0.1, 0.16, 1), distance: 0.2 };
    return { target: ctx.P.T.B.at(0, 0), dir: V(0, 0, 1), distance: 0.12, cut: true };
  },
  labels(ctx, step) {
    if (step === 0) { const z = 0.052; return [{ at: V(0, 1.5835, z), key: "septum", dx: 30, dy: -170, hot: true }, { at: V(-0.0095, 1.5695, z), key: "concha", dx: -170, dy: 110 }, { at: V(-0.0285, 1.5745, z), key: "maxSinus", dx: -160, dy: -20 }, { at: V(0.0055, 1.5665, z), key: "airway", dx: 170, dy: 100 }, { at: V(0.03, 1.598, z), key: "orbit", dx: 150, dy: -60 }]; }
    const T = ctx.P.T, B = T.B, sp = (y, dx = 0) => B.at(T.DEV * T.bump(y) * (step === 3 ? 0 : 1) + dx, y);
    const base = [{ at: B.at(-12, -12), key: "concha", dx: -170, dy: 120 }];
    if (step === 1) return [{ at: sp(-3), key: "septumBent", dx: 190, dy: -150, hot: true }, { at: B.at(10, -6), key: "narrow", dx: 190, dy: 120, hot: true, when: [0.4, 2] }, { at: sp(16, 0.8), key: "mucosa", dx: -130, dy: -170 }, { at: sp(18), key: "cartilage", dx: 140, dy: -170 }, ...base];
    if (step === 2) return [
      { at: sp(-19), key: "septumIncision", dx: 190, dy: 90, hot: true, when: [0.02, 0.14] }, { at: sp(-2, 2.2), key: "mucosaLift", dx: 200, dy: -130, hot: true, when: [0.14, 0.36] },
      { at: sp(-3), key: "crookedOut", dx: 200, dy: -130, hot: true, when: [0.36, 0.52] }, { at: B.at(0, -3), key: "straightBack", dx: 200, dy: -130, hot: true, when: [0.52, 0.64] },
      { at: B.at(1.6, 2), key: "layBack", dx: 200, dy: -130, hot: true, when: [0.64, 0.86] }, { at: B.at(3.2, -6), key: "splints", dx: 200, dy: 120, hot: true, when: [0.86, 2] }, ...base];
    return [{ at: B.at(0, 14), key: "septumStraight", dx: 40, dy: -190, hot: true }, { at: B.at(3.2, -6), key: "splints", dx: 200, dy: 120, when: [0, 0.5] }, { at: B.at(7, -6), key: "airBoth", dx: 200, dy: 120, hot: true, when: [0.5, 2] }, ...base];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, v = ctx.viewer, T = P.T, st = T.st;
    const painted = step > 0;
    if (painted && step === 2 && P.shownStep !== 2) document.dispatchEvent(new CustomEvent("hno:scope", { detail: { kind: "lamp", title: "septumIntro", sub: "septumIntroSub" } }));
    P.shownStep = step; document.body.classList.toggle("dark", painted);
    T.B.group.visible = painted; T.S.group.visible = false; P.knife.visible = P.el.visible = P.fc.visible = false;
    P.inT = painted ? (P.inT || 0) + dt : 0;
    v.inset = painted ? (!v.fly && (P.inT > (step === 2 ? 3.3 : 1.2) || t > 0.06) ? Object.assign(P.sec, { big: step === 2 }) : null) : null;
    // 3D-Übersicht (Schritt 0): gerade Scheidewand, Luft auf beiden Seiten
    if (P.bend !== 0) { P.bend = 0; v.setGeometry(P.septum, septumGeometry(0)); P.air[0].curve = airPath(1, 0); }
    P.air.forEach((f) => { f.visible = !painted; f.update(dt); });
    if (!painted) return;
    st.time += dt;
    const S0 = { devCore: 0, devMuc: 0, lift: 0, removed: 0, reinsert: 0, suture: 0, splint: 0, cut: 0, red: 0, narrow: 0 };
    Object.assign(st, S0);
    if (step === 1) { const b = seg(t, 0.08, 0.6); st.devCore = st.devMuc = b; st.narrow = b; st.red = 0.4 * b; }
    if (step === 2) {
      st.cut = seg(t, 0.03, 0.13); st.lift = seg(t, 0.15, 0.34) * (1 - seg(t, 0.64, 0.76));
      st.removed = t > 0.45 ? 1 : 0; st.devCore = st.removed ? 0 : 1; st.reinsert = seg(t, 0.52, 0.62);
      st.devMuc = 1 - seg(t, 0.64, 0.76); st.narrow = st.devMuc; st.suture = seg(t, 0.78, 0.84); st.splint = seg(t, 0.87, 0.95); st.red = 0.4;
      const B = T.B, from = (dx, dy = -80) => B.at(dx * 2.2, dy, 70);
      if (t > 0.02 && t < 0.15) { P.knife.visible = true; placeRod(P.knife, B.at(T.mucAt(-19) + 2.4, -19 + 3 * st.cut, 1), from(22), 0.06 * (1 - seg(t, 0.02, 0.05)) + 0.06 * seg(t, 0.12, 0.15)); }
      if (t > 0.14 && t < 0.38) { P.el.visible = true; const sd = t < 0.25 ? 1 : -1, y = -14 + 26 * ((t * 7) % 1);
        placeRod(P.el, B.at(T.mucAt(y) + sd * 1.6, y, 0.6), from(sd * 20), 0.06 * (1 - seg(t, 0.14, 0.17)) + 0.06 * seg(t, 0.35, 0.38)); }
      if (t > 0.36 && t < 0.64) { P.fc.visible = true; const carry = seg(t, 0.45, 0.5) * (1 - seg(t, 0.52, 0.58));
        placeRod(P.fc, B.at(t < 0.5 ? T.DEV * T.bump(-3) : 0, -3, 1 + 40 * carry), from(14), 0.06 * (1 - seg(t, 0.36, 0.4)) + 0.06 * seg(t, 0.6, 0.64)); grip(P.fc, t < 0.42 ? 1 : 0.2); }
      if (t > 0.76 && t < 0.97) { P.fc.visible = true; const y = t < 0.86 ? (t < 0.81 ? -8 : 2) : -2;
        placeRod(P.fc, B.at(t < 0.86 ? 0.4 : 3.1, y, 1), from(16), 0.06 * (1 - seg(t, 0.76, 0.79)) + 0.06 * seg(t, 0.94, 0.97)); grip(P.fc, 0.15); }
    }
    if (step === 3) { st.splint = 1 - seg(t, 0.35, 0.55); st.suture = 1 - seg(t, 0.35, 0.55); }
    T.paint();
  },
};

// ---------------------------------------------------------------------------
// 4. Nasennebenhöhlen (FESS)
const fess = {
  id: "fess", sided: true, secs: [8, 10, 32, 10],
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
    // Schritte 1 bis 3: gemalter Blick durch das Endoskop, dazu ein Schnitt von vorn
    { const T = buildSinusView(V(0, 7, 0), V(0, 7.4, 0), s); P.T = T; obj(ctx, T.B.group); obj(ctx, T.S.group);
      const { cam, target } = T.S.camera(56, 0, -1);
      P.sec = { camera: cam, target, caption: "sinusSection", background: 0x1b1316, before: () => { T.S.group.visible = true; }, after: () => { T.S.group.visible = false; } };
      P.pf = obj(ctx, forceps(0.15, 0.0012, 0.011)); P.pe = obj(ctx, spatula(0.15, 0.001)); P.ps = obj(ctx, nasalSuction()); }
    ctx.P = P;
  },
  dispose(ctx) {
    const P = ctx.P;
    ctx.viewer.setGeometry(ctx.viewer.parts.get("X_AIRWAY"), airwayGeometry());
    ctx.viewer.setGeometry(P.ost, ostiumGeometry(P.s)); P.sinus.mat.color.copy(P.sinus.base);
    ctx.viewer.inset = null; document.body.classList.remove("dark"); P.T.B.dispose(); P.T.S.dispose();
    disposeCommon(ctx);
  },
  vis(ctx) {
    const LR = (k) => ["L", "R"].map((S) => `X_${k}_${S}`);
    return peel(ctx, ["X_AIRWAY", "X_SEPTUM", ...LR("MIDCONCHA"), ...LR("MAXSINUS"), ...LR("OSTIUM"), ...LR("ETHMOID"), ...LR("FRONTSINUS")], { "@nose": "ghost" });
  },
  view(ctx, step) {
    const s = ctx.P.s;
    if (step === 0) return { section: COR(0.05), target: V(s * 0.012, 1.582, 0.05), dir: V(s * 0.12, 0.12, 1), distance: 0.2 };
    return { target: ctx.P.T.B.at(0, 0), dir: V(0, 0, 1), distance: 0.128, cut: true };
  },
  labels(ctx, step) {
    const { s, c, os } = ctx.P, z = 0.05, x = (px) => s * px;
    const base = [{ at: V(s * 0.0095, 1.5695, z), key: "concha", dx: x(-150), dy: 140 }, { at: V(s * 0.031, 1.6, z), key: "orbit", dx: x(120), dy: -120 }];
    if (step === 0) return [{ at: c.clone().add(V(s * 0.003, 0.002, 0)), key: "maxSinus", dx: x(170), dy: 60, hot: true }, { at: os, key: "ostium", dx: x(-40), dy: -200, hot: true }, { at: ANCHOR.ethmoid(s), key: "ethmoid", dx: x(-170), dy: -110 }, { at: V(0, 1.5835, 0.052), key: "septum", dx: x(-170), dy: 20 }, ...base];
    const B = ctx.P.T.B, L = s, O2 = ctx.P.T.OST, U = ctx.P.T.UNC, mt = B.at(-L * 6, 0), sep = B.at(-L * 24, 10), dir = (px) => L * px;
    if (step === 1) return [{ at: B.at(U[0], U[1] + 4), key: "ostiumBlocked", dx: dir(190), dy: -110, hot: true }, { at: B.at(L * 6.5, -10), key: "pusOut", dx: dir(170), dy: 120, hot: true, when: [0.4, 2] },
      { at: mt, key: "turbMiddle", dx: dir(-150), dy: -150 }, { at: sep, key: "septumWall", dx: dir(-120), dy: -170 }, { at: B.at(-L * 4, -22), key: "concha", dx: dir(-150), dy: 110 }];
    if (step === 2) return [{ at: mt, key: "turbPush", dx: dir(-170), dy: -150, hot: true, when: [0.04, 0.2] },
      { at: B.at(U[0], U[1] + 5), key: "uncinate", dx: dir(190), dy: -120, hot: true, when: [0.2, 0.3] }, { at: B.at(U[0], U[1] + 2), key: "uncRemove", dx: dir(190), dy: -120, hot: true, when: [0.3, 0.46] },
      { at: B.at(O2[0], O2[1]), key: "ostiumWiden", dx: dir(190), dy: -120, hot: true, when: [0.46, 0.7] }, { at: B.at(O2[0], O2[1] - 3), key: "suctionNose", dx: dir(190), dy: 120, hot: true, when: [0.7, 2] },
      { at: B.at(-L * 4, -22), key: "concha", dx: dir(-150), dy: 110 }];
    if (step === 3) return [{ at: B.at(O2[0], O2[1]), key: "ostiumWide", dx: dir(190), dy: -110, hot: true }, { at: B.at(O2[0] + L * 1, O2[1] - 2), key: "sinusFree", dx: dir(170), dy: 120, hot: true }, { at: mt, key: "turbMiddle", dx: dir(-150), dy: -150 }];
    if (step === 1) return [{ at: os, key: "ostiumBlocked", dx: x(-80), dy: -190, hot: true }, { at: c.clone().add(V(s * 0.002, -0.006, 0)), key: "secretion", dx: x(170), dy: 90, hot: true }, ...base];
    if (step === 2) return [{ at: os, key: "ostiumWiden", dx: x(-80), dy: -190, hot: true }, { at: V(s * 0.009, 1.576, 0.058), key: "endoscope", dx: x(-170), dy: 150 }, { at: c.clone().add(V(s * 0.002, -0.006, 0)), key: "secretion", dx: x(170), dy: 90 }];
    return [{ at: os, key: "ostiumWide", dx: x(-80), dy: -190, hot: true }, { at: c.clone().add(V(s * 0.003, 0.002, 0)), key: "sinusFree", dx: x(170), dy: 60, hot: true }, ...base];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, v = ctx.viewer, T = P.T, st = T.st, L = P.s;
    fess.update3d(ctx, 0, 0, dt);
    const painted = step > 0;
    if (painted && P.shownStep !== step && (step <= 2 || !P.wasPainted))
      document.dispatchEvent(new CustomEvent("hno:scope", { detail: { kind: "endo", title: "noseEndoIntro", sub: step === 2 ? "fessIntroSub" : "noseEndoSub" } }));
    P.shownStep = step; P.wasPainted = painted; document.body.classList.toggle("dark", painted);
    T.B.group.visible = painted; T.S.group.visible = false; P.pf.visible = P.pe.visible = P.ps.visible = false;
    P.inT = painted ? (P.inT || 0) + dt : 0;
    v.inset = painted ? (!v.fly && (P.inT > 3.3 || t > 0.08) ? Object.assign(P.sec, { big: step === 2 }) : null) : null;
    if (!painted) return;
    st.time += dt;
    if (step === 1) { st.swell = seg(t, 0.05, 0.4); st.ill = seg(t, 0.05, 0.4); st.block = st.ill; st.fluid = seg(t, 0.3, 0.9) * 0.6; st.pus = seg(t, 0.45, 0.8); st.medial = 0; st.unc = 1; st.ost = 0; st.wide = 0; st.clear = 0; st.flowOut = 0; }
    if (step === 2) {
      st.swell = 1 - 0.5 * seg(t, 0.8, 1); st.ill = 1; st.medial = seg(t, 0.06, 0.18); st.unc = 1 - seg(t, 0.32, 0.46); st.ost = seg(t, 0.36, 0.46); st.wide = seg(t, 0.5, 0.68);
      st.block = 1 - seg(t, 0.36, 0.46); st.pus = 1 - seg(t, 0.72, 0.86); st.fluid = 0.6 * (1 - seg(t, 0.7, 0.92)); st.flowOut = t > 0.68 && t < 0.92 ? 1 : 0; st.clear = seg(t, 0.82, 0.96);
      const B = T.B, from = (dx) => B.at(L * dx, -46, 100), O2 = T.OST, U = T.UNC;
      if (t > 0.03 && t < 0.22) { P.pe.visible = true; placeRod(P.pe, B.at(-L * (5 + 3.5 * st.medial) + L * 6.5, 2, 1), from(-10), 0.06 * (1 - seg(t, 0.03, 0.07)) + 0.06 * seg(t, 0.18, 0.22)); }
      if (t > 0.24 && t < 0.7) { P.pf.visible = true;
        const tip = t < 0.48 ? B.at(U[0], U[1] + 12 * Math.max(0.1, st.unc) - 6, 1) : B.at(O2[0] + L * (4 + 2 * st.wide) * Math.cos(t * 30), O2[1] + 3 * Math.sin(t * 30), 1);
        placeRod(P.pf, tip, from(22), 0.06 * (1 - seg(t, 0.24, 0.3)) + 0.06 * seg(t, 0.64, 0.7)); grip(P.pf, 0.5 + 0.5 * Math.sin(st.time * 7)); }
      if (t > 0.7 && t < 0.94) { P.ps.visible = true; placeRod(P.ps, B.at(O2[0] - L * 2, O2[1] - 3 + 2 * Math.sin(st.time * 3), 1), from(16), 0.06 * (1 - seg(t, 0.7, 0.75)) + 0.06 * seg(t, 0.9, 0.94)); }
    }
    if (step === 3) { st.swell = 0; st.ill = 1 - seg(t, 0.1, 0.6); st.block = 0; st.fluid = 0; st.pus = 0; st.medial = 0.3; st.unc = 0; st.ost = 1; st.wide = 1; st.clear = 1; st.flowOut = 0; }
    T.paint();
  },
  update3d(ctx, step, t, dt) {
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
  id: "vocal", secs: [8, 12, 30, 12],
  setup(ctx) {
    const v = ctx.viewer, P = {};
    P.f = ["L", "R"].map((S) => v.parts.get("X_VF_" + S));
    v.setGeometry(v.parts.get("X_AIRWAY"), airwayGeometry(7, 15));      // nur Rachen, Kehlkopf und Luftröhre
    P.air = flow(ctx, new Flow(v.scene, new THREE.CatmullRomCurve3([V(0.0005, 1.515, 0.004), V(0.0005, 1.5, 0.0045), V(0.0005, 1.489, 0.0068), V(0.0005, 1.479, 0.0055), V(0.0005, 1.462, 0.0035), V(0.0005, 1.452, 0.003)]), 8, 0x2f7de1, 0.0007));
    P.air.speed = 0.3;
    // Schritte 1 bis 3: gemalter Blick von oben auf die Stimmlippen (Spiegelung, dann OP-Mikroskop), dazu ein Schnitt durch die Stimmlippen
    const T = buildVocalView(V(0, 6, 0), V(0, 6.4, 0)); P.T = T; obj(ctx, T.B.group); obj(ctx, T.S.group);
    { const { cam, target } = T.S.camera(48, 0, -1);
      P.inset = { camera: cam, target, caption: "foldSection", background: 0x1b1316, before: () => { T.S.group.visible = true; }, after: () => { T.S.group.visible = false; } }; }
    P.tool = obj(ctx, forceps(0.2, 0.0012, 0.009)); P.sc = obj(ctx, microScissors());
    P.time = 0; ctx.P = P;
  },
  dispose(ctx) { const P = ctx.P; ctx.viewer.inset = null; document.body.classList.remove("dark"); ctx.viewer.setGeometry(ctx.viewer.parts.get("X_AIRWAY"), airwayGeometry()); P.f.forEach((p) => { p.mesh.rotation.y = 0; }); P.T.B.dispose(); P.T.S.dispose(); disposeCommon(ctx); },
  vis(ctx) {
    const v = ctx.viewer;
    return peel(ctx, ["X_AIRWAY", "X_VF_L", "X_VF_R", ...ids(v, /^Tongue$|^Trachea$|Epiglottis$|Cricoid|arytenoid cartilage|Hyoid bone|epiglottic ligament/)], Object.fromEntries(ids(v, /^Thyroid cartilage$|thyrohyoid|cricothyroid/).map((id) => [id, "ghost"])));
  },
  view(ctx, step) {
    if (step === 0) return { section: SAG(0.0008), target: V(0, 1.497, 0.012), dir: V(-1, 0.08, 0.22), distance: 0.2 };
    return { target: ctx.P.T.B.at(0, 0), dir: V(0, 0, 1), distance: 0.122, cut: true };
  },
  labels(ctx, step) {
    if (step === 0) return [
      { at: V(0.001, 1.512, 0.0125), key: "epiglottis", dx: 150, dy: -110 }, { at: V(0.003, 1.4815, 0.007), key: "vocalFold", dx: -170, dy: -30, hot: true },
      { at: V(0.001, 1.462, 0.003), key: "trachea", dx: -150, dy: 60 }, { at: V(0.001, 1.53, 0.04), key: "tongue", dx: 130, dy: -90 }, { at: V(0.001, 1.488, 0.019), key: "larynx", dx: 170, dy: 60 },
    ];
    const T = ctx.P.T, B = T.B, fp = (sd, u, a) => { const p = T.foldPoint(sd, u, a); return B.at(p[0], p[1]); };
    const base = [{ at: fp(1, 0.55, 0.2), key: "vocalFold", dx: 190, dy: -40 }, { at: B.at(15, 4), key: "falseFold", dx: 170, dy: -120 }];
    if (step === 1) return [...base, { at: fp(-1, T.PU, 0.15).add(V(0.003, 0, 0)), key: "polyp", dx: -190, dy: -40, hot: true }, { at: B.at(0, -6), key: "gap", dx: -170, dy: 150, hot: true, when: [0.45, 2] }];
    if (step === 2) return [{ at: B.at(0, -12), key: "breathTube", dx: 170, dy: 130 }, { at: fp(1, 0.55, T.ANG_SURG), key: "vocalFold", dx: 190, dy: -40 },
      { at: fp(-1, T.PU, T.ANG_SURG).add(V(0.003, 0, 0)), key: "polypGrasp", dx: -200, dy: -60, hot: true, when: [0.06, 0.3] },
      { at: fp(-1, T.PU, T.ANG_SURG).add(V(0.002, 0, 0)), key: "polypCut", dx: -200, dy: -60, hot: true, when: [0.3, 0.62] },
      { at: fp(-1, T.PU, T.ANG_SURG), key: "foldSmooth", dx: -200, dy: -60, hot: true, when: [0.68, 2] }];
    return [...base, { at: fp(-1, T.PU, 0.15), key: "foldSmooth", dx: -200, dy: -40, hot: true }];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, v = ctx.viewer, T = P.T, st = T.st; P.time += dt;
    const painted = step > 0;
    if (painted && P.shownStep !== step && (step === 1 || step === 2 || !P.wasPainted))
      document.dispatchEvent(new CustomEvent("hno:scope", { detail: step === 2 ? { kind: "micro", title: "scopeIntro", sub: "laryngoIntroSub" } : { kind: "endo", title: "endoIntro", sub: "endoIntroSub" } }));
    P.shownStep = step; P.wasPainted = painted; document.body.classList.toggle("dark", painted);
    T.B.group.visible = painted; T.S.group.visible = false; P.tool.visible = P.sc.visible = false;
    P.inT = painted ? (P.inT || 0) + dt : 0;
    v.inset = painted && !v.fly && (P.inT > 3.3 || t > 0.08) ? Object.assign(P.inset, { big: step === 2 }) : null;
    // 3D-Übersicht: Atmen und Sprechen
    const cyc = (P.time % 6) / 6;
    let open = cyc < 0.42 ? 1 : cyc < 0.52 ? 1 - ease((cyc - 0.42) / 0.1) : cyc < 0.9 ? 0 : ease((cyc - 0.9) / 0.1);
    if (!painted) {
      const wob = open < 0.05 ? 0.014 * Math.sin(P.time * 55) : 0;
      P.f[0].mesh.rotation.y = -(0.36 * open + Math.max(0, wob)); P.f[1].mesh.rotation.y = 0.36 * open + Math.max(0, wob);
      P.air.visible = true; P.air.update(dt); return;
    }
    P.air.visible = false; P.air.update(dt);
    st.time = P.time;
    if (step === 2) {
      // in Narkose: Stimmlippen ruhig, leicht geöffnet um den Beatmungsschlauch
      st.tube = 1; st.ang = T.ANG_SURG; st.vib = 0; st.open = 0.45;
      st.polyp = 1; st.pull = seg(t, 0.2, 0.3) * (1 - seg(t, 0.56, 0.62)); st.cut = seg(t, 0.33, 0.55); st.gone = seg(t, 0.56, 0.68); st.raw = seg(t, 0.56, 0.6) * (1 - 0.6 * seg(t, 0.75, 1));
      const B = T.B, pp = T.polypPos();
      if (t > 0.06 && t < 0.78) { P.tool.visible = true;
        const away = 0.06 * (1 - seg(t, 0.06, 0.18)) + 0.08 * seg(t, 0.62, 0.78);
        placeRod(P.tool, B.at(pp[0] + 0.6, pp[1] + 1.2, 1.5), B.at(-26, -60, 100), away); grip(P.tool, t < 0.18 ? 1 : 0.1); }
      if (t > 0.28 && t < 0.62) { P.sc.visible = true; const base = T.foldPoint(-1, T.PU, st.ang);
        placeRod(P.sc, B.at(base[0] + 1.4, base[1] - 0.8 + 1.6 * st.cut, 1.2), B.at(24, -62, 100), 0.06 * (1 - seg(t, 0.28, 0.33)) + 0.06 * seg(t, 0.56, 0.62)); snip(P.sc, 0.5 + 0.5 * Math.sin(P.time * 9)); }
    } else {
      // wach: Atmen (offen) und Sprechen (geschlossen, schwingend); mit Polyp bleibt beim Sprechen ein Spalt
      st.tube = 0; st.polyp = step === 1 ? seg(t, 0.05, 0.45) : 0; st.pull = st.cut = st.gone = 0; st.raw = step === 3 ? 0.4 * (1 - seg(t, 0.1, 0.6)) : 0;
      const shut = 0.008 + 0.05 * st.polyp;
      st.ang = shut + (ANG_OPEN_V - shut) * open; st.vib = open < 0.05 ? 1 : 0; st.open = open;
    }
    T.paint();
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
  get last() { return ((this.proc && this.proc.steps) || 4) - 1; }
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
    this.step = Math.max(0, Math.min(this.last, step)); this.t = 0; this.paused = false;
    v.setFocus(null);
    const view = this.proc.view(this.ctx, this.step);
    view.section = null;                 // Eingriffe laufen ohne Schnitt, Schichten werden abgetragen
    // neue Schnittebene fährt von außen herein
    if (!sameSection(view.section, this.sec)) this.sweep = view.section ? { t: 0 } : null;
    this.sec = view.section || null;
    this._section();
    v.setOverrides(this.proc.vis ? this.proc.vis(this.ctx, this.step) : null);
    // Wechsel in eine eigene Szene (z. B. Blick durchs Mikroskop) oder zurück: harter Schnitt mit kurzer Überblendung statt Kameraflug
    const cut = !!view.cut !== !!this.wasCut; this.wasCut = !!view.cut;
    if (cut) { const el = v.canvas; el.style.transition = "none"; el.style.opacity = "0"; requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = "opacity 0.6s ease"; el.style.opacity = "1"; })); }
    v.flyTo({ target: view.target, dir: view.dir, distance: view.distance * v.narrowFactor() ** (view.wide || 1), duration: cut ? 0.02 : 1.7 });
    this.proc.update(this.ctx, this.step, 0, 0);
    this.labelSpec = this.proc.labels ? this.proc.labels(this.ctx, this.step) : [];
    this.labelSig = ""; this.secs = (this.proc.secs && this.proc.secs[this.step]) || this.animSeconds;
    this.labelWait = this.sweep ? 2.3 : cut && view.cut ? 3.4 : 1.5;
    this.hold = cut && view.cut ? 2.6 : 0;            // Einstieg ins Mikroskop: Animation wartet, bis sich das Okular geöffnet hat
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
    this.proc = null; this.ctx = null; this.wasCut = false; this.sec = null; this.sweep = null; this.labelSpec = null;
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
    if (this.hold > 0) this.hold -= dt;
    else if (!this.paused && !this.viewer.fly && !this.sweep) this.t = Math.min(1, this.t + dt / (this.secs || this.animSeconds));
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
