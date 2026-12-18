// Die fünf vorbereiteten Eingriffe: je vier Schritte (Normalzustand, Erkrankung, Eingriff, danach).
// Jeder Schritt legt Kamera und Sichtbarkeit fest und animiert eigene Hilfsobjekte (Flüssigkeit, Röhrchen, Instrumente).
import * as THREE from "three";
import { ANCHOR, EXTRA_SETS, septumGeometry } from "./extras.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const seg = (t, a, b) => ease(clamp01((t - a) / (b - a)));   // Teilabschnitt einer Schritt-Animation
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: o.metal ? 0.6 : 0, transparent: o.opacity != null, opacity: o.opacity ?? 1, side: THREE.DoubleSide, depthWrite: o.opacity == null || o.opacity > 0.9, ...o.extra });
const quatY = (dir) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
const sideOf = (S) => (S === "L" ? 1 : -1);

// Instrument: dünner Stab, der mit der Spitze auf "tip" zeigt und aus Richtung "from" kommt
function rod(radius, length, color, metal = true) {
  const g = new THREE.CylinderGeometry(radius, radius, length, 14);
  g.translate(0, length / 2, 0);                  // Ursprung = Spitze
  return new THREE.Mesh(g, mat(color, { metal }));
}
function placeRod(mesh, tip, from, back = 0) {
  const dir = from.clone().sub(tip).normalize();
  mesh.quaternion.copy(quatY(dir));
  mesh.position.copy(tip).add(dir.multiplyScalar(back));
}

// Luft- oder Schallteilchen entlang einer Kurve
class Flow {
  constructor(scene, curve, n, color, size) {
    this.curve = curve; this.items = [];
    const g = new THREE.SphereGeometry(size, 10, 8);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthTest: false }));
      m.renderOrder = 20; m.userData.u = i / n; scene.add(m); this.items.push(m);
    }
    this.speed = 0.25; this.reach = 1; this.visible = true;
  }
  update(dt) {
    for (const m of this.items) {
      m.userData.u = (m.userData.u + dt * this.speed) % 1;
      const u = m.userData.u;
      m.visible = this.visible && u <= this.reach;
      if (!m.visible) continue;
      m.position.copy(this.curve.getPoint(u));
      m.material.opacity = 0.9 * Math.min(1, u * 8, (this.reach - u) * 8 + 0.15);
    }
  }
  color(hex) { for (const m of this.items) m.material.color.setHex(hex); }
  dispose(scene) { for (const m of this.items) scene.remove(m); }
}

const ids = (viewer, re) => [...viewer.parts.values()].filter((p) => re.test(p.name)).map((p) => p.id);
const ov = (base, ...lists) => {
  const m = new Map(base);
  for (const [state, list] of lists) for (const id of list) m.set(id, state);
  return m;
};

// ---------------------------------------------------------------------------
// 1. Paukenröhrchen
const grommet = {
  id: "grommet", icon: "ear", region: "ear", sided: true,
  setup(ctx) {
    const s = sideOf(ctx.side), E = ANCHOR.eardrum(s), med = V(-s, 0, 0), sc = ctx.viewer.scene;
    const P = {};
    P.fluid = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), mat(0xd9a521, { opacity: 0.78 }));
    P.fluid.position.copy(E).add(V(-s * 0.0042, 0.0012, -0.0006)); P.fluid.scale.set(0.0001, 0.0001, 0.0001); P.fluid.renderOrder = 2;
    P.fluidSize = V(0.0034, 0.0056, 0.0048);
    const spot = E.clone().add(V(-s * 0.0005, -0.0019, 0.0019));     // vorderer unterer Quadrant
    P.cut = new THREE.Mesh(new THREE.CircleGeometry(0.0007, 20), new THREE.MeshBasicMaterial({ color: 0x3a1c1c, side: THREE.DoubleSide }));
    P.cut.position.copy(spot).add(V(s * 0.0002, 0, 0)); P.cut.quaternion.setFromUnitVectors(V(0, 0, 1), V(s, 0, 0)); P.cut.scale.set(0.01, 0.01, 1);
    const prof = [[0.00052, -0.0009], [0.00115, -0.0009], [0.00115, -0.00055], [0.0007, -0.00055], [0.0007, 0.00055], [0.00115, 0.00055], [0.00115, 0.0009], [0.00052, 0.0009], [0.00052, -0.0009]].map(([r, h]) => new THREE.Vector2(r, h));
    P.tube = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), mat(0x19b5a5));
    P.tube.quaternion.copy(quatY(med)); P.tubeHome = spot.clone().add(V(-s * 0.0002, 0, 0));
    P.knife = rod(0.00035, 0.03, 0xb8c0c8); P.suction = rod(0.00055, 0.03, 0x8fa3b5);
    P.spot = spot; P.outside = V(s * 0.075, 1.5805, -0.004);
    for (const k of ["fluid", "cut", "tube", "knife", "suction"]) { P[k].visible = false; sc.add(P[k]); }
    const canal = new THREE.CatmullRomCurve3([V(s * 0.085, 1.578, -0.007), V(s * 0.071, 1.5792, -0.0065), V(s * 0.061, 1.5822, -0.003), V(s * 0.053, 1.5816, -0.0045), E.clone(), E.clone().add(V(-s * 0.006, 0.002, -0.001)), E.clone().add(V(-s * 0.012, 0.0005, 0.005))]);
    P.sound = new Flow(sc, canal, 7, 0x2f7de1, 0.0007); P.sound.speed = 0.22;
    P.drum = ctx.viewer.parts.get("X_DRUM_" + ctx.side);
    ctx.P = P;
  },
  dispose(ctx) { const sc = ctx.viewer.scene, P = ctx.P; for (const k of ["fluid", "cut", "tube", "knife", "suction"]) sc.remove(P[k]); P.sound.dispose(sc); P.drum.mat.color.copy(P.drum.base); },
  vis(ctx, step) {
    const S = ctx.side, v = ctx.viewer, side = S === "L" ? "Left" : "Right";
    const base = [["*", "hide"], ["@skin", "ghostskin"]];
    const ear = EXTRA_SETS.ear(S);
    const m = ov(base, ["ghost", ids(v, new RegExp(`^(${side} temporal bone|External ear|${side} parietal bone|${side} zygomatic bone|Sphenoid bone|Occipital bone|Mandible)$`))], ["show", ear]);
    if (step >= 2) { m.set("X_CANAL_" + S, "ghost"); }
    return m;
  },
  camera(ctx, step) {
    const s = sideOf(ctx.side), E = ANCHOR.eardrum(s);
    if (step === 2) return { target: E.clone().add(V(-s * 0.001, 0, 0)), dir: V(s * 1, 0.18, 0.95), distance: 0.05 };
    return { target: E.clone().add(V(s * 0.004, 0.001, 0.003)), dir: V(s * 0.8, 0.3, 1), distance: 0.082 };
  },
  focus: (ctx, step) => [],
  update(ctx, step, t, dt) {
    const P = ctx.P, s = sideOf(ctx.side);
    let fluid = 0, cut = 0, tube = 0, reach = 1;
    P.knife.visible = P.suction.visible = false;
    if (step === 1) { fluid = seg(t, 0.05, 0.7); reach = 1 - 0.42 * fluid; }
    if (step === 2) {
      fluid = 1 - seg(t, 0.38, 0.66); cut = seg(t, 0.14, 0.26); tube = seg(t, 0.7, 0.95); reach = 0.58;
      if (t < 0.34) { P.knife.visible = true; placeRod(P.knife, P.spot, P.outside, 0.012 * (1 - seg(t, 0.02, 0.14)) + 0.012 * seg(t, 0.26, 0.34)); }
      else if (t < 0.7) { P.suction.visible = true; placeRod(P.suction, P.spot, P.outside, 0.012 * (1 - seg(t, 0.34, 0.4)) + 0.012 * seg(t, 0.64, 0.7)); }
    }
    if (step === 3) { cut = 1; tube = 1; }
    P.fluid.visible = fluid > 0.01; P.fluid.scale.copy(P.fluidSize).multiplyScalar(Math.max(0.01, fluid));
    P.cut.visible = cut > 0.01 && tube < 0.99; P.cut.scale.set(Math.max(0.01, cut) * 1.5, Math.max(0.01, cut) * 0.5, 1);
    P.tube.visible = tube > 0.01; P.tube.position.copy(P.tubeHome).add(V(s * 0.016 * (1 - tube), 0, 0));
    P.drum.mat.color.copy(P.drum.base).lerp(new THREE.Color(0xc99a3a), fluid * 0.75);
    P.sound.reach = reach; P.sound.color(fluid > 0.4 ? 0xd9482b : 0x2f7de1); P.sound.update(dt);
  },
};

// ---------------------------------------------------------------------------
// 2. Mandelentfernung
function setJaw(ctx, angle) {
  const piv = ANCHOR.jawAxis;
  for (const p of ctx.jaw) {
    const k = p.jawK;
    p.mesh.rotation.x = angle * k;
    p.mesh.position.set(0, piv.y - (piv.y * Math.cos(angle * k) - piv.z * Math.sin(angle * k)), piv.z - (piv.y * Math.sin(angle * k) + piv.z * Math.cos(angle * k)));
  }
}
const tonsillectomy = {
  id: "tonsillectomy", icon: "throat", region: "throat",
  setup(ctx) {
    const v = ctx.viewer, sc = v.scene, P = {};
    ctx.jaw = [];
    for (const p of v.parts.values()) {
      if (/^Mandible$|lower .*tooth|Gingiva of lower jaw/.test(p.name)) { p.jawK = 1; ctx.jaw.push(p); }
      else if (/^Tongue$|genioglossus|sublingual/.test(p.name)) { p.jawK = 0.55; ctx.jaw.push(p); }
    }
    P.t = ["L", "R"].map((S) => v.parts.get("X_TONSIL_" + S));
    P.beds = [1, -1].map((s) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat(0xe9dfb5));
      m.position.copy(ANCHOR.tonsil(s)).add(V(s * 0.003, 0, -0.001)); m.scale.set(0.0022, 0.0075, 0.005); m.visible = false; sc.add(m); return m;
    });
    P.tool = rod(0.0007, 0.09, 0xb8c0c8); P.tool.visible = false; sc.add(P.tool);
    ctx.P = P;
  },
  dispose(ctx) {
    const sc = ctx.viewer.scene; setJaw(ctx, 0);
    for (const b of ctx.P.beds) sc.remove(b); sc.remove(ctx.P.tool);
    for (const [i, s] of [[0, 1], [1, -1]]) { const p = ctx.P.t[i]; p.mesh.scale.setScalar(1); p.mesh.position.copy(ANCHOR.tonsil(s)); p.mat.color.copy(p.base); p.mat.opacity = 1; p.mat.transparent = false; }
  },
  vis(ctx, step) {
    const v = ctx.viewer;
    return ov([["*", "hide"], ["@skin", "ghostskin"], ["@bone", "ghost"]],
      ["show", ids(v, /tooth|Gingiva|^Tongue$|Uvular|palatopharyngeus|superior pharyngeal|Mandible|maxilla|palatine bone/)],
      ["show", step >= 3 ? [] : ["X_TONSIL_L", "X_TONSIL_R"]], ["show", step === 2 ? ["X_TONSIL_L", "X_TONSIL_R"] : []],
      ["soft", ids(v, /Mandible|maxilla/)]);
  },
  camera(ctx, step) { return { target: V(0, 1.535, 0.03), dir: V(0.12, -0.16, 1), distance: step === 0 ? 0.2 : 0.15 }; },
  focus: () => [],
  update(ctx, step, t) {
    const P = ctx.P;
    setJaw(ctx, 0.42 * (step === 0 ? seg(t, 0.1, 0.6) : step === 3 ? 1 - seg(t, 0.6, 1) : 1));
    const swell = step === 0 ? 0 : step === 1 ? seg(t, 0.1, 0.8) : 1;
    P.tool.visible = false;
    [1, -1].forEach((s, i) => {
      const p = P.t[i], home = ANCHOR.tonsil(s);
      const out = step === 2 ? seg(t, 0.15 + i * 0.38, 0.45 + i * 0.38) : step === 3 ? 1 : 0;
      p.mesh.scale.setScalar(1 + 0.42 * swell);
      p.mat.color.copy(p.base).lerp(new THREE.Color(0xb3262f), swell * 0.85);
      p.mesh.position.copy(home).add(V(-s * 0.0018 * swell, 0, 0)).lerp(V(s * 0.004, 1.528, 0.12), out);
      p.mat.transparent = out > 0.6; p.mat.opacity = 1 - seg(out, 0.6, 1);
      P.beds[i].visible = out > 0.25;
      const heal = step === 3 ? seg(t, 0.1, 0.7) : 0;
      P.beds[i].material.color.setHex(0xe9dfb5).lerp(new THREE.Color(0xd98a86), heal);
      if (step === 2 && out > 0 && out < 1) { P.tool.visible = true; placeRod(P.tool, p.mesh.position, V(s * 0.004, 1.53, 0.16)); }
    });
  },
};

// ---------------------------------------------------------------------------
// 3. Nasenscheidewand
const airPath = (s, bulge = 0) => new THREE.CatmullRomCurve3([V(s * 0.0065, 1.540, 0.108), V(s * 0.0062, 1.556, 0.094), V(s * (0.0062 + bulge), 1.570, 0.07), V(s * (0.0066 + bulge), 1.572, 0.045), V(s * 0.006, 1.566, 0.018), V(s * 0.003, 1.548, 0.004), V(0, 1.52, 0.0)]);
const septoplasty = {
  id: "septoplasty", icon: "nose", region: "nose",
  setup(ctx) {
    const sc = ctx.viewer.scene, P = {};
    P.septum = ctx.viewer.parts.get("X_SEPTUM");
    P.air = [1, -1].map((s) => { const f = new Flow(sc, airPath(s), 9, 0x2f7de1, 0.0011); f.speed = 0.3; return f; });
    P.tool = rod(0.0006, 0.07, 0xb8c0c8); P.tool.visible = false; sc.add(P.tool);
    P.bend = -1; ctx.P = P;
  },
  dispose(ctx) { const sc = ctx.viewer.scene, P = ctx.P; P.air.forEach((f) => f.dispose(sc)); sc.remove(P.tool); P.septum.mesh.geometry.dispose(); P.septum.mesh.geometry = septumGeometry(0); },
  vis(ctx) {
    const v = ctx.viewer;
    return ov([["*", "hide"], ["@skin", "ghostskin"], ["@bone", "ghost"]], ["ghost", ids(v, /alar cartilage|lateral nasal cartilage|nasal bone/)], ["show", ids(v, /inferior nasal concha/)], ["show", ["X_SEPTUM"]]);
  },
  camera(ctx, step) { return { target: V(0, 1.573, 0.06), dir: V(0.07, 0.42, 1), distance: 0.15 }; },
  focus: () => [],
  update(ctx, step, t, dt) {
    const P = ctx.P;
    const bend = step === 0 ? 0 : step === 1 ? seg(t, 0.1, 0.7) : step === 2 ? 1 - seg(t, 0.35, 0.8) : 0;
    if (Math.abs(bend - P.bend) > 0.004) { P.bend = bend; P.septum.mesh.geometry.dispose(); P.septum.mesh.geometry = septumGeometry(0.0062 * bend); }
    P.septum.mat.color.copy(P.septum.base).lerp(new THREE.Color(0xe08a5a), bend * 0.7);
    // linke Seite des Patienten wird eng
    P.air[0].speed = 0.3 * (1 - 0.8 * bend); P.air[0].reach = 1 - 0.55 * bend; P.air[0].color(bend > 0.4 ? 0xd9482b : 0x2f7de1);
    P.air.forEach((f) => f.update(dt));
    P.tool.visible = step === 2 && t > 0.05 && t < 0.9;
    if (P.tool.visible) placeRod(P.tool, V(0.004, 1.572, 0.066 - 0.02 * Math.sin(t * 9)), V(0.006, 1.535, 0.13), 0.02 * (1 - seg(t, 0.05, 0.3)) + 0.03 * seg(t, 0.8, 0.9));
  },
};

// ---------------------------------------------------------------------------
// 4. Nasennebenhöhlen (FESS)
const fess = {
  id: "fess", icon: "sinus", region: "nose", sided: true,
  setup(ctx) {
    const v = ctx.viewer, sc = v.scene, s = sideOf(ctx.side), P = {};
    v.renderer.localClippingEnabled = true;
    const c = ANCHOR.maxSinus(s);
    P.plane = new THREE.Plane(V(0, -1, 0), c.y - 0.014);
    P.mucus = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), mat(0xc9c23a, { extra: { clippingPlanes: [P.plane] } }));
    P.mucus.position.copy(c); P.mucus.scale.set(0.0098, 0.0128, 0.0128); P.c = c; sc.add(P.mucus);
    P.ost = new THREE.Mesh(new THREE.TorusGeometry(0.0022, 0.0006, 10, 28), mat(0x2aa876));
    P.ost.position.copy(ANCHOR.maxOstium(s)); P.ost.quaternion.setFromUnitVectors(V(0, 0, 1), V(s, -0.35, 0).normalize()); sc.add(P.ost);
    P.scope = rod(0.0011, 0.11, 0x59636e); sc.add(P.scope);
    P.light = new THREE.Mesh(new THREE.SphereGeometry(0.0015, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff3b0 })); sc.add(P.light);
    P.sinus = v.parts.get("X_MAXSINUS_" + ctx.side);
    P.drain = new Flow(sc, new THREE.CatmullRomCurve3([c.clone().add(V(-s * 0.004, 0.004, 0)), ANCHOR.maxOstium(s), ANCHOR.maxOstium(s).add(V(-s * 0.006, -0.004, -0.004)), V(s * 0.008, 1.566, 0.02), V(s * 0.003, 1.548, 0.004)]), 6, 0x2aa876, 0.0009);
    ctx.P = P;
  },
  dispose(ctx) { const sc = ctx.viewer.scene, P = ctx.P; for (const k of ["mucus", "ost", "scope", "light"]) sc.remove(P[k]); P.drain.dispose(sc); P.sinus.mat.color.copy(P.sinus.base); },
  vis(ctx) {
    const v = ctx.viewer;
    return ov([["*", "hide"], ["@skin", "ghostskin"], ["@bone", "ghost"]], ["ghost", ids(v, /alar cartilage|lateral nasal cartilage|Septal nasal/)], ["show", ids(v, /inferior nasal concha/)], ["show", EXTRA_SETS.sinuses]);
  },
  camera(ctx, step) {
    const s = sideOf(ctx.side);
    if (step === 0) return { target: V(0, 1.595, 0.05), dir: V(s * 0.45, 0.1, 1), distance: 0.3 };
    return { target: ANCHOR.maxSinus(s).add(V(-s * 0.006, 0.004, 0)), dir: V(s * 0.25, 0.12, 1), distance: 0.12 };
  },
  focus: () => [],
  update(ctx, step, t, dt) {
    const P = ctx.P, s = sideOf(ctx.side);
    const block = step === 0 ? 0 : step === 1 ? seg(t, 0.05, 0.4) : step === 2 ? 1 - seg(t, 0.4, 0.6) : 0;
    const level = step === 1 ? seg(t, 0.25, 0.9) * 0.8 : step === 2 ? 0.8 * (1 - seg(t, 0.6, 0.95)) : 0;
    const wide = step === 2 ? seg(t, 0.4, 0.6) : step === 3 ? 1 : 0;
    P.plane.constant = P.c.y - 0.0128 + 0.0256 * level;
    P.mucus.visible = level > 0.01;
    P.ost.scale.setScalar(1 - 0.55 * block + 0.9 * wide);
    P.ost.material.color.setHex(0x2aa876).lerp(new THREE.Color(0xd9482b), block);
    P.sinus.mat.color.copy(P.sinus.base).lerp(new THREE.Color(0xe58a7a), Math.max(block, level));
    P.drain.visible = block < 0.3; P.drain.speed = 0.35; P.drain.update(dt);
    const inP = step === 2 ? seg(t, 0.05, 0.35) - seg(t, 0.92, 1) : 0;
    P.scope.visible = P.light.visible = inP > 0.01;
    const tip = V(s * 0.007, 1.548, 0.105).lerp(ANCHOR.maxOstium(s).add(V(-s * 0.003, -0.002, 0.004)), inP);
    placeRod(P.scope, tip, V(s * 0.004, 1.515, 0.2)); P.light.position.copy(tip);
  },
};

// ---------------------------------------------------------------------------
// 5. Stimmlippen (Mikrolaryngoskopie)
const vocal = {
  id: "vocal", icon: "larynx", region: "larynx",
  setup(ctx) {
    const v = ctx.viewer, sc = v.scene, P = {};
    P.f = ["L", "R"].map((S) => v.parts.get("X_VF_" + S));
    P.polyp = new THREE.Mesh(new THREE.SphereGeometry(0.0013, 16, 12), mat(0xc7313b));
    P.polyp.position.set(0.0006, -0.0006, -0.0052); P.polyp.visible = false; P.f[0].mesh.add(P.polyp);
    P.scope = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0075, 0.1, 28, 1, true), mat(0x9aa7b4, { opacity: 0.3, metal: true }));
    P.scope.visible = false; sc.add(P.scope);
    P.tool = rod(0.0005, 0.12, 0xb8c0c8); P.tool.visible = false; sc.add(P.tool);
    P.time = 0; ctx.P = P;
  },
  dispose(ctx) { const sc = ctx.viewer.scene, P = ctx.P; P.f[0].mesh.remove(P.polyp); sc.remove(P.scope); sc.remove(P.tool); P.f.forEach((p) => { p.mesh.rotation.y = 0; }); },
  vis(ctx) {
    const v = ctx.viewer;
    return ov([["*", "hide"], ["@skin", "ghostskin"]], ["soft", ids(v, /^Thyroid cartilage$|^Hyoid bone$/)], ["show", ids(v, /^Cricoid cartilage$|arytenoid cartilage|^Trachea$|corniculate/)], ["show", ["X_VF_L", "X_VF_R"]]);
  },
  camera(ctx, step) { return { target: V(0, 1.482, 0.0065), dir: V(0, 1, 0.3), distance: step === 0 ? 0.085 : 0.062 }; },
  focus: () => [],
  update(ctx, step, t, dt) {
    const P = ctx.P; P.time += dt;
    // Zyklus: atmen (offen) und sprechen (geschlossen, schwingend)
    const cyc = (P.time % 6) / 6;
    let open = cyc < 0.4 ? 1 : cyc < 0.5 ? 1 - ease((cyc - 0.4) / 0.1) : cyc < 0.9 ? 0 : ease((cyc - 0.9) / 0.1);
    const speaking = open < 0.05;
    let gap = 0, polyp = 0, vib = 1;
    if (step === 1) { polyp = seg(t, 0.05, 0.5); gap = 0.075 * polyp; vib = 1 - 0.5 * polyp; }
    if (step === 2) { polyp = 1 - seg(t, 0.55, 0.75); open = 1; }
    P.polyp.visible = polyp > 0.02; P.polyp.scale.setScalar(Math.max(0.02, polyp));
    const wob = speaking && step !== 2 ? 0.012 * vib * Math.sin(P.time * 55) : 0;
    const irregular = step === 1 && speaking ? 0.01 * Math.sin(P.time * 31) : 0;
    P.f[0].mesh.rotation.y = -(0.34 * open + gap + Math.max(0, wob + irregular));
    P.f[1].mesh.rotation.y = 0.34 * open + gap + Math.max(0, wob);
    const inP = step === 2 ? seg(t, 0.05, 0.3) - seg(t, 0.85, 1) : 0;
    P.scope.visible = inP > 0.01; P.tool.visible = step === 2 && t > 0.3 && t < 0.85;
    const mouthDir = V(0, 0.93, 0.36).normalize();
    P.scope.quaternion.copy(quatY(mouthDir));
    P.scope.position.copy(V(0, 1.4828, 0.007)).add(mouthDir.clone().multiplyScalar(0.062 + 0.06 * (1 - inP)));
    if (P.tool.visible) {
      const target = V(0.0015, 1.4832, 0.0092);
      placeRod(P.tool, target, target.clone().add(mouthDir.clone().multiplyScalar(0.2)), 0.02 * (1 - seg(t, 0.3, 0.5)) + 0.03 * seg(t, 0.7, 0.85));
    }
  },
};

export const PROCEDURES = [grommet, tonsillectomy, septoplasty, fess, vocal];

// ---------------------------------------------------------------------------
// Abspielen
export class Player {
  constructor(viewer) {
    this.viewer = viewer; this.ctx = null; this.proc = null; this.step = 0; this.t = 0; this.animSeconds = 7;
    this.onStep = null; this.paused = false;
    viewer.tickers.add((dt) => this._tick(dt));
  }
  get active() { return !!this.proc; }
  start(id, side = "R") {
    this.stop(true);
    const proc = PROCEDURES.find((p) => p.id === id);
    if (!proc) return;
    this.proc = proc; this.ctx = { viewer: this.viewer, side };
    proc.setup(this.ctx);
    this.go(0);
  }
  go(step) {
    if (!this.proc) return;
    this.step = Math.max(0, Math.min(3, step)); this.t = 0; this.paused = false;
    this.viewer.setFocus(null);
    this.viewer.setOverrides(this.proc.vis(this.ctx, this.step));
    const cam = this.proc.camera(this.ctx, this.step);
    this.viewer.flyTo({ ...cam, distance: cam.distance * this.viewer.narrowFactor(), duration: 1.6 });
    this.proc.update(this.ctx, this.step, 0, 0);
    this.onStep && this.onStep(this.proc, this.step, this.ctx.side);
  }
  replay() { this.t = 0; this.paused = false; }
  stop(silent = false) {
    if (!this.proc) return;
    this.proc.dispose(this.ctx);
    this.proc = null; this.ctx = null;
    this.viewer.setOverrides(null);
    if (!silent) this.onStep && this.onStep(null, 0);
  }
  _tick(dt) {
    if (!this.proc) return;
    if (!this.paused && !this.viewer.fly) this.t = Math.min(1, this.t + dt / this.animSeconds);
    this.proc.update(this.ctx, this.step, this.t, this.paused ? 0 : dt);
  }
}
