// Nase und Nebenhöhlen als aufgeschnittenes 3D-Modell, dazu die Eingriffe an Nasenscheidewand und Nebenhöhlen.
// models/nose: Schnitt von vorn; models/nosein: Nasenhöhle von innen (Endoskop); models/sag: Längsschnitt.
// Maße in mm: x = links des Patienten, y = oben ab Nasenboden, z = nach vorn, Schnittebene z = 0. Alles wird in ein Rig (m) gehängt.
import * as THREE from "three";
import { V, clamp01, seg, sideOf, forceps, grip, spatula, longScalpel, nasalSuction, placeRod } from "./tools.js";
import { modelReady, loadModel, model, partGeo, bakedMat, fluidIn, disposeTree } from "./baked.js";
import { Stream } from "./ear3d.js";

const MM = 0.001, mix = (a, b, t) => a + (b - a) * t;
export const mesh = (name, k, map, o = {}) => { const T = model(name).T; const m = new THREE.Mesh(partGeo(name, k), bakedMat(T[map], { ill: T[map + "ill"], swell: !!model(name).J.parts[k].swell, ...o })); m.name = k; return m; };
export const loadNose = () => Promise.all([loadModel("nose", ["A", "B", "Aill", "Bill"]), loadModel("nosein", ["B", "Bill"]), loadModel("sag", ["A", "B"])]);
export const noseReady = () => modelReady("nose") && modelReady("nosein") && modelReady("sag");

// Rig: Gruppe in mm an einem Ort der Szene, Hilfen für Punkte und Richtungen
export function rig(scene, origin, basis, k = 1) {
  const W = new THREE.Group(), B = new THREE.Group(); W.position.copy(origin); if (basis) W.quaternion.setFromRotationMatrix(basis); B.scale.setScalar(MM * k); W.add(B); scene.add(W); W.updateMatrixWorld(true);
  return { W, B, at: (x, y, z = 0) => B.localToWorld(V(x, y, z)), dir: (x, y, z) => V(x, y, z).transformDirection(W.matrixWorld) };
}
export const rodAt = (R, o, tip, from, back = 0) => { o.visible = true; placeRod(o, R.at(...tip), R.at(...from), back * MM); };
export const inOut = (t, a, b, c, d, dist = 55) => dist * (1 - seg(t, a, b)) + dist * seg(t, c, d);        // heranführen (a–b), zurückziehen (c–d)

// ---- Scheidewand aus drei Schichten, die sich biegen, abheben und stückweise fehlen können -------------------------
let mucTex = null;
function mucosaTexture() {
  if (mucTex) return mucTex;
  const c = document.createElement("canvas"); c.width = 512; c.height = 768; const g = c.getContext("2d"); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = "#dd978c"; g.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 260; i++) { const x = r() * 512, y = r() * 768, q = 14 + r() * 60, h = g.createRadialGradient(x, y, 0, x, y, q), k = r() < 0.5 ? "190,84,78" : "240,190,176"; h.addColorStop(0, `rgba(${k},0.16)`); h.addColorStop(1, `rgba(${k},0)`); g.fillStyle = h; g.fillRect(x - q, y - q, 2 * q, 2 * q); }
  g.lineCap = "round";
  const vein = (x, y, a, w, n) => { for (let i = 0; i < n; i++) { const x2 = x + Math.cos(a) * 9, y2 = y + Math.sin(a) * 9; g.strokeStyle = `rgba(150,44,48,${0.14 + 0.2 * w / 3})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); x = x2; y = y2; a += (r() - 0.5) * 0.9; w *= 0.975; if (r() < 0.07 && w > 0.8) vein(x, y, a + (r() < 0.5 ? 0.8 : -0.8), w * 0.65, n >> 1); } };
  for (let i = 0; i < 16; i++) vein(r() * 512, r() * 768, r() * 6.3, 1.4 + r() * 1.8, 34);
  mucTex = new THREE.CanvasTexture(c); mucTex.colorSpace = THREE.SRGBColorSpace; return mucTex;
}
const white = () => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; };
class Slab {                                               // senkrechte Platte von z=0 nach hinten; xa/xb(y,z) sind linke und rechte Fläche
  constructor(map, y0, y1, col, cap) {
    const NY = (this.NY = Math.max(8, Math.round((y1 - y0) * 2))), NZ = (this.NZ = 14); this.y0 = y0; this.y1 = y1;
    const n = (NY + 1) * (NZ + 1), tot = n * 2 + (NY + 1) * 2 + 8, pos = new Float32Array(tot * 3), uv = new Float32Array(tot * 2), c = new Float32Array(tot * 3), idx = [], a = new THREE.Color(col), q = new THREE.Color(cap);
    for (let s = 0; s < 2; s++) for (let i = 0; i <= NY; i++) for (let j = 0; j <= NZ; j++) {
      const k = s * n + i * (NZ + 1) + j, u = j / NZ, y = mix(y0, y1, i / NY), d = 0.10 + 0.90 * Math.exp(-u * u * 31 / 13) * (0.72 + 0.28 * Math.min(1, u * 9 + 0.3)); uv[k * 2] = s ? u : 1 - u; uv[k * 2 + 1] = y / 47; c.set([a.r * d, a.g * d * (0.9 + 0.1 * d), a.b * d * (0.88 + 0.12 * d)], k * 3);
      if (i < NY && j < NZ) { const e = k + NZ + 1; s ? idx.push(k, k + 1, e, k + 1, e + 1, e) : idx.push(k, e, k + 1, k + 1, e, e + 1); }
    }
    this.f = n * 2; for (let i = 0; i <= NY; i++) { const k = this.f + i * 2; for (let e = 0; e < 2; e++) { c.set([q.r, q.g, q.b], (k + e) * 3); uv.set([0.4 + 0.02 * e, mix(y0, y1, i / NY) / 47], (k + e) * 2); } if (i < NY) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    this.e = this.f + (NY + 1) * 2; for (let e = 0; e < 8; e++) c.set([q.r * 0.8, q.g * 0.8, q.b * 0.8], (this.e + e) * 3); { const k = this.e; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3, k + 4, k + 5, k + 6, k + 5, k + 7, k + 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, bakedMat(map, { vc: true, rough: 0.45, coat: 0.5, env: 0.3, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.g = g;
  }
  set(xa, xb) {
    const p = this.g.attributes.position.array, { NY, NZ } = this, n = (NY + 1) * (NZ + 1);
    for (let i = 0; i <= NY; i++) { const y = mix(this.y0, this.y1, i / NY);
      for (let j = 0; j <= NZ; j++) { const z = 0.03 - 31 * (j / NZ) ** 1.4, a = xa(y, z), b = xb(y, z), k = (i * (NZ + 1) + j) * 3; p[k] = a; p[k + 1] = y; p[k + 2] = z; p[n * 3 + k] = b; p[n * 3 + k + 1] = y; p[n * 3 + k + 2] = z;
        if (!j) { const q = (this.f + i * 2) * 3; p[q] = a; p[q + 1] = y; p[q + 2] = z; p[q + 3] = b; p[q + 4] = y; p[q + 5] = z; } } }
    for (const [e, y] of [[0, this.y0], [4, this.y1]]) for (let q = 0; q < 4; q++) { const z = q < 2 ? 0.03 : -30.97, k = (this.e + e + q) * 3; p[k] = (q % 2 ? xb : xa)(y, z); p[k + 1] = y; p[k + 2] = z; }
    this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  }
}
const Y0 = 5.5, Y1 = 27, DEV = 3.0;
const bump = (y) => Math.exp(-(((y - 15.5) / 6.2) ** 2)) - 0.28 * Math.exp(-(((y - 30) / 4.5) ** 2));
const bend = (y, z) => DEV * bump(y) * (0.45 + 0.55 * Math.exp(-((z / 20) ** 2)));
export function buildSeptum() {
  const G = new THREE.Group(), w = white(), mt = mucosaTexture();
  const low = new Slab(w, -0.4, Y0, 0xe6d7b6, 0xf3e9cf), mid = new Slab(w, Y0, Y1, 0xbdd0d6, 0xdfe9ea), top = new Slab(w, Y1, 46.6, 0xe6d7b6, 0xf3e9cf), ml = new Slab(mt, -0.4, 46.6, 0xffffff, 0xf0c0b4), mr = new Slab(mt, -0.4, 46.6, 0xffffff, 0xf0c0b4);
  for (const s of [low, mid, top, ml, mr]) G.add(s.mesh);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 47), new THREE.MeshBasicMaterial({ color: 0x4a1f1d, side: THREE.DoubleSide })); back.position.set(0, 23.2, -31.2); G.add(back);   // Abschluss hinten
  const sheet = new THREE.MeshPhysicalMaterial({ color: 0xcfe6f2, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.55, envMapIntensity: 1.1, side: THREE.DoubleSide });
  const spl = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 30, 26), sheet); m.position.set(s * 2.35, 19, -13.4); G.add(m); return m; });
  const thr = new THREE.MeshPhysicalMaterial({ color: 0x3b56a8, roughness: 0.5 }), st = [10, 17, 24].map((y) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-2.2, y + 0.9, -0.6), V(-2.0, y + 0.4, 0.28), V(0, y, 0.36), V(2.0, y - 0.4, 0.28), V(2.2, y - 0.9, -0.6)]), 24, 0.16, 8), thr); G.add(m); return m; });
  let key = "";
  return { G, mid, set(s) {
    G.visible = true; spl.forEach((m, i) => { m.visible = s.splint > 0.01; m.position.z = -13.4 + 34 * (1 - s.splint); m.position.x = (i ? 1 : -1) * (2.35 + 0.8 * (1 - s.splint)); }); st.forEach((m, i) => { const k = clamp01(s.suture * 3 - i); m.visible = k > 0.02; m.scale.set(1, 1, k); });
    mid.mesh.visible = !s.removed || s.reinsert > 0.01;
    mid.mesh.position.set(s.carry * 7, -s.carry * 14 - 0, s.carry * 62 + (s.removed ? 42 * (1 - s.reinsert) : 0)); mid.mesh.rotation.z = s.carry * -0.5;
    const q = [s.core, s.muc, s.lift, +s.removed].map((x) => x.toFixed(3)).join(); if (q === key) return; key = q;
    const c = (y, z) => bend(y, z) * s.core, m = (y, z) => bend(y, z) * s.muc, l = (y, z) => 1.5 * s.lift * clamp01((13.5 - Math.abs(y - 16)) / 4) * clamp01((z + 27) / 8);
    for (const p of [low, top]) p.set((y, z) => c(y, z) * (s.removed ? 0.3 : 1) - 0.72, (y, z) => c(y, z) * (s.removed ? 0.3 : 1) + 0.72);
    const k = s.removed ? 0 : 1; mid.set((y, z) => bend(y, z) * s.core * k - 0.7, (y, z) => bend(y, z) * s.core * k + 0.7);
    ml.set((y, z) => m(y, z) - 1.72 - l(y, z), (y, z) => m(y, z) - 0.74 - l(y, z)); mr.set((y, z) => m(y, z) + 0.74 + l(y, z), (y, z) => m(y, z) + 1.72 + l(y, z));
  } };
}
// ---- gemeinsamer Aufbau ------------------------------------------------------------------------------------------------
const O = V(0, 1.562, 0.05);
export function buildNose(scene) {
  const R = rig(scene, O), A = mesh("nose", "A", "A", { rough: 0.42, coat: 0.5, env: 0.32 }), Bm = mesh("nose", "B", "B", { rough: 0.42, coat: 0.55, env: 0.3 }), ul = mesh("nose", "UNCL", "B"), ur = mesh("nose", "UNCR", "B");
  R.B.add(A, Bm, ul, ur); const U = [A, Bm].map((m) => m.material.userData.u);
  return { R, unc: { 1: ul, [-1]: ur }, ill(k, side = 0, mm = 0.9) { for (const u of U) { u.uIll.value = k; u.uSwell.value = k * mm; u.uSide.value = side; } for (const s of [1, -1]) { const u = (s > 0 ? ul : ur).material.userData.u; u.uIll.value = side && side !== s ? 0 : k; } } };
}
const dark = (on) => document.body.classList.toggle("dark", on);
const hideAll = () => new Map([["*", "hide"], ["@bone", "hide"], ["@skin", "hide"], ["@ear", "hide"]]);
const AIR = 0x3f9bf0;

// Längsschnitt (models/sag): X nach vorn, Y oben (0 = 1,5 m), Z zum Betrachter; liegt passend zum Kopfmodell
export function buildSag(scene, origin = V(0, 1.5, 0)) {
  const R = rig(scene, origin, new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)));
  const A = mesh("sag", "A", "A", { rough: 0.45, coat: 0.45, env: 0.3 }), B = mesh("sag", "B", "B", { rough: 0.45, coat: 0.5, env: 0.28 });
  R.B.add(A, B); const part = (k, o) => { const m = mesh("sag", k, "B", o); R.B.add(m); return m; };
  return { R, part };
}
function wipe(m) {                                         // Teil von vorn nach hinten ausblenden (abgehobene Schleimhaut)
  const u = { value: 200 }, old = m.material.onBeforeCompile; m.material.onBeforeCompile = (sh) => { old(sh); sh.uniforms.uWipe = u; sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "vB = position;\n#include <begin_vertex>").replace("#include <common>", "#include <common>\nvarying vec3 vB;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vB; uniform float uWipe;").replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nfloat wv = vB.x + 1.2 * sin(vB.y * 0.7) + 0.5 * sin(vB.y * 2.1); if (wv > uWipe) discard;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(vec3(0.55, 0.05, 0.05), totalEmissiveRadiance, smoothstep(0.0, 1.6, uWipe - wv));"); }; m.material.customProgramCacheKey = () => "wipe"; return u;
}

// ---- 3. Nasenscheidewand ----------------------------------------------------------------------------------------------
export const septoplasty = {
  id: "septoplasty", secs: [9, 10, 36, 12], ready: noseReady, load: loadNose,
  setup(ctx) {
    const v = ctx.viewer, N = buildNose(v.scene), S = buildSeptum(), P = (ctx.P = { N, S, time: 0 }); N.R.B.add(S.G);
    P.air = [1, -1].map((s) => new Stream(N.R.B, [V(s * 6, 0, 46), V(s * 4.4, 6, 24), V(s * 3.4, 12, 6), V(s * 3.2, 16, -6), V(s * 3.3, 17, -18), V(s * 3.6, 14, -29)], 16, AIR, 2.3)); P.air.forEach((a) => { a.speed = 0.24; });
    P.jam = new Stream(N.R.B, [V(6, 0, 46), V(5, 6, 26), V(5.4, 11, 10), V(5.6, 14, 3)], 7, 0xe0563c, 2.1); P.jam.speed = 0.09;
    P.knife = longScalpel(); P.el = spatula(0.15, 0.0009); P.fc = forceps(0.15, 0.001, 0.010); for (const o of [P.knife, P.el, P.fc]) { o.visible = false; v.scene.add(o); }
    // zweites Bild: Scheidewand von der Seite
    const G = (P.G = buildSag(v.scene, V(0, 11.5, 0))); P.sm = G.part("SEPTM", { coat: 0.6 }); P.sf = G.part("SEPTF", { coat: 0.2 }); P.sp = G.part("SEPTP", { coat: 0.2 }); P.wipe = wipe(P.sm); G.R.W.visible = false;
    P.k2 = longScalpel(); P.e2 = spatula(0.15, 0.0014); P.f2 = forceps(0.15, 0.0014, 0.013); for (const o of [P.k2, P.e2, P.f2]) { o.visible = false; v.scene.add(o); }
    const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 1), tg = G.R.at(70, 84, 0); cam.position.copy(G.R.at(84, 90, 128)); cam.lookAt(tg);
    P.side = { camera: cam, target: tg, caption: "septumSide", background: 0x1d1719, before: () => { G.R.W.visible = true; for (const o of [P.k2, P.e2, P.f2]) o.visible = !!o.userData.on; }, after: () => { G.R.W.visible = false; for (const o of [P.k2, P.e2, P.f2]) o.visible = false; } };
  },
  dispose(ctx) { const v = ctx.viewer, P = ctx.P; v.inset = null; dark(false); for (const o of [P.N.R.W, P.G.R.W, P.knife, P.el, P.fc, P.k2, P.e2, P.f2]) { v.scene.remove(o); disposeTree(o); } },
  vis: hideAll,
  view(ctx, step) {
    const R = ctx.P.N.R;
    if (step === 0) return { target: R.at(0, 23, 0), dir: V(0.14, 0.16, 1), distance: 0.185 };
    if (step === 1) return { target: R.at(1, 19, 0), dir: V(0.12, 0.12, 1), distance: 0.105 };
    if (step === 2) return { target: R.at(0, 18, 0), dir: V(0.1, 0.07, 1), distance: 0.088 };
    return { target: R.at(0, 20, 0), dir: V(-0.12, 0.12, 1), distance: 0.12 };
  },
  labels(ctx, step) {
    const R = ctx.P.N.R, a = (x, y, z = 0.2) => R.at(x, y, z), con = { at: a(-9, 9), key: "concha", dx: -170, dy: 110 };
    if (step === 0) return [{ at: a(0, 34), key: "septum", dx: 60, dy: -210, hot: true }, con, { at: a(-28, 15), key: "maxSinus", dx: -120, dy: 170 }, { at: a(4, 4, -2), key: "airway", dx: 60, dy: 210 }, { at: a(32, 44), key: "orbit", dx: 110, dy: -130 }, { at: a(-8, 28), key: "turbMiddle", dx: -190, dy: -90 }];
    if (step === 1) return [{ at: a(DEV, 15.5), key: "septumBent", dx: 170, dy: -170, hot: true }, { at: a(5.4, 13, 1), key: "narrow", dx: 190, dy: 90, hot: true, when: [0.45, 2] }, { at: a(-0.2, 21), key: "cartilage", dx: -190, dy: -130 }, { at: a(1.0, 12), key: "mucosa", dx: -180, dy: 20 }, con];
    if (step === 2) return [{ at: a(0.6, 6), key: "septumIncision", dx: -190, dy: 120, hot: true, when: [0.02, 0.15] }, { at: a(3.6, 21), key: "mucosaLift", dx: 180, dy: -120, hot: true, when: [0.15, 0.36] }, { at: a(DEV, 15), key: "crookedOut", dx: -190, dy: -90, hot: true, when: [0.36, 0.52] },
      { at: a(0, 16), key: "straightBack", dx: -190, dy: -90, hot: true, when: [0.52, 0.66] }, { at: a(1.4, 24), key: "layBack", dx: -190, dy: -90, hot: true, when: [0.66, 0.86] }, { at: a(2.4, 10), key: "splints", dx: -190, dy: 90, hot: true, when: [0.86, 2] }];
    return [{ at: a(0, 32), key: "septumStraight", dx: 40, dy: -190, hot: true }, { at: a(2.5, 12), key: "splints", dx: 190, dy: 110, when: [0, 0.4] }, { at: a(4.2, 6), key: "airBoth", dx: 190, dy: 110, hot: true, when: [0.45, 2] }, con];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, v = ctx.viewer, R = P.N.R, G = P.G.R; P.time += dt;
    const s = { core: 0, muc: 0, lift: 0, removed: false, reinsert: 0, carry: 0, suture: 0, splint: 0 }; let ill = 0, wp = 200, piece = 1, off = 0;
    for (const o of [P.knife, P.el, P.fc, P.k2, P.e2, P.f2]) { o.visible = false; o.userData.on = false; }
    const second = (o, tip, from, back) => { placeRod(o, G.at(...tip), G.at(...from), back * MM); o.userData.on = true; };
    if (step === 1) { s.core = s.muc = seg(t, 0.06, 0.5); ill = 0.35 * s.core; }
    if (step === 2) {
      ill = 0.35; s.core = 1; s.removed = t >= 0.5; s.lift = seg(t, 0.16, 0.34) * (1 - seg(t, 0.64, 0.76)); s.muc = 1 - seg(t, 0.62, 0.76); s.carry = s.removed ? 0 : seg(t, 0.42, 0.5); s.reinsert = seg(t, 0.52, 0.62); s.suture = seg(t, 0.76, 0.86); s.splint = seg(t, 0.87, 0.95);
      const cx = (y) => bend(y, 0) * s.muc, F = [16, -26, 120];
      if (t > 0.02 && t < 0.16) { const y = mix(4, 9, seg(t, 0.06, 0.13)), b = inOut(t, 0.02, 0.06, 0.13, 0.16); rodAt(R, P.knife, [cx(y) + 1.9, y, 0.3], F, b); second(P.k2, [104.5, mix(76, 64, seg(t, 0.06, 0.13)), 0.6], [150, 40, 60], b); }
      if (t > 0.15 && t < 0.38) { const sd = t < 0.26 ? 1 : -1, y = 15 + 9 * Math.sin((t - 0.15) * 60), b = inOut(t, 0.15, 0.18, 0.35, 0.38); rodAt(R, P.el, [cx(y) + sd * (0.9 + 0.75 * s.lift), y, 0.4], [sd * 20, -30, 120], b); second(P.e2, [mix(98, 62, s.lift), 78 + 5 * Math.sin(t * 60), 1.2], [160, 40, 46], b); }
      if (t > 0.36 && t < 0.66) { const c = s.removed ? 1 - s.reinsert : s.carry, x = s.removed ? 0 : bend(12, 0), b = inOut(t, 0.36, 0.41, 0.62, 0.66); if (t < 0.5 || t > 0.52) { rodAt(R, P.fc, [x + c * 7 * (s.removed ? 0 : 1), 11 - 14 * c * (s.removed ? 0 : 1), 0.6 + (s.removed ? 42 : 62) * c - 3], F, b); grip(P.fc, t < 0.41 || t > 0.62 ? 0.8 : 0.22); second(P.f2, [94 + 40 * c, 72 - 16 * c, 0], [170, 40, 40], b); grip(P.f2, t < 0.41 || t > 0.62 ? 0.8 : 0.15); } }
      if (t > 0.75 && t < 0.88) { const i = Math.min(2, Math.floor(s.suture * 3)), y = [10, 17, 24][i]; rodAt(R, P.fc, [2.1 * Math.cos(s.suture * 19), y, 0.5], F, inOut(t, 0.75, 0.78, 0.85, 0.88)); grip(P.fc, 0.1); }
      wp = mix(118, 34, seg(t, 0.16, 0.34)) + 90 * seg(t, 0.64, 0.76); piece = s.removed ? s.reinsert : 1; off = s.removed ? 1 - s.reinsert : s.carry;
    }
    if (step === 3) { s.splint = 1 - seg(t, 0.22, 0.4); s.suture = 1 - seg(t, 0.3, 0.45); ill = 0.35 * (1 - seg(t, 0.1, 0.6)); }
    P.S.set(s); P.N.ill(ill, 0, 1.0); P.wipe.value = wp; P.sp.visible = piece > 0.01; P.sp.position.set(46 * off, -20 * off, 5 * off); P.sp.scale.z = step === 2 && s.removed ? 0.8 : 1;
    const busy = step === 2; P.air[0].visible = !busy && (step !== 1 || t < 0.15); P.air[1].visible = !busy; P.jam.visible = step === 1 && t > 0.4; P.air.forEach((a) => a.update(dt)); P.jam.update(dt);
    P.inT = busy ? (P.inT || 0) + dt : 0; v.inset = busy && !v.fly ? Object.assign(P.side, { big: true }) : null;
  },
};

// ---- schwarze Blende um das Endoskopbild; folgt der Kamera --------------------------------------------------------------
export function eyeRing(scene) {
  const m = new THREE.Mesh(new THREE.RingGeometry(1, 9, 96, 1), new THREE.MeshBasicMaterial({ color: 0x060405, transparent: true, side: THREE.DoubleSide, depthTest: false, toneMapped: false })); m.renderOrder = 5000; m.visible = false; m.frustumCulled = false; scene.add(m);
  let f = 0.47; const p = new THREE.Vector3(), q = new THREE.Vector3();      // Lage erst beim Zeichnen bestimmen, damit die Blende auch im Kameraflug sitzt
  m.onBeforeRender = (r, sc, cam) => { const d = cam.near * 3, h = 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); p.set(0, 0, -d).applyQuaternion(cam.quaternion).add(cam.position); m.matrixWorld.compose(p, cam.quaternion, q.setScalar(h * f)); };
  return { m, follow(frac = 0.47) { f = frac; m.visible = true; } };       // frac: Radius als Anteil der Bildhöhe
}
// Wulst oder Tropfen mit unregelmäßiger Oberfläche
export function lump(r, seed = 1, sq = [1, 1, 1], rough = 0.12) {
  const g = new THREE.SphereGeometry(r, 40, 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + rough * (Math.sin(3.1 * x + seed) * Math.cos(2.7 * y - seed) + 0.6 * Math.sin(5.3 * z + 2 * seed + 2 * x)); p.setXYZ(i, x * r * k * sq[0], y * r * k * sq[1], z * r * k * sq[2]); }
  g.computeVertexNormals(); return g;
}
export const wet = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? 0.3, clearcoat: 1, clearcoatRoughness: 0.18, envMapIntensity: o.env ?? 0.55, transparent: o.opacity != null, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide });

// ---- 4. Nasennebenhöhlen (FESS) --------------------------------------------------------------------------------------------
// Rand der Kieferhöhlenöffnung: Schleimhautring, dessen Loch sich weiten lässt (Nasenhöhlen-mm, Öffnung zeigt zur Nase)
function ostiumRing() {
  const N = 72, M = 14, pos = new Float32Array((N + 1) * (M + 1) * 3), col = new Float32Array(pos.length), idx = [], g = new THREE.BufferGeometry();
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * (M + 1) + j; idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1); }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, bakedMat(mucosaTexture(), { vc: true, side: THREE.DoubleSide, coat: 0.7, env: 0.3 })); m.frustumCulled = false; g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 2), 2));
  let last = -1;
  m.userData.set = (r, red) => { const key = Math.round(r * 200) + red * 1000; if (key === last) return; last = key; const uv = g.attributes.uv.array;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const a = i / N * Math.PI * 2, q = j / M, k = i * (M + 1) + j, wob = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 7), R = 3.35, rr = r * wob + (R - r * wob) * q, bulge = 0.42 * Math.exp(-(((q - 0.16) / 0.16) ** 2)), inn = q < 0.12 ? (0.12 - q) * 6 : 0;
      pos.set([14.1 - bulge + inn + 0.25 * q, 26.6 + Math.cos(a) * rr, -1 + Math.sin(a) * rr * 1.33], k * 3); uv[k * 2] = 0.3 + 0.1 * Math.cos(a) * rr / 3; uv[k * 2 + 1] = 0.5 + 0.1 * Math.sin(a) * rr / 3;
      const s = 0.62 * (0.55 + 0.45 * Math.min(1, q * 6 + 0.1)); col.set([s, s * (1 - 0.34 * red), s * (1 - 0.34 * red)], k * 3); }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = uv && (g.attributes.uv.needsUpdate = true); g.computeVertexNormals(); };
  return m;
}
const PUS = { color: 0xc2b24a, deep: 0x7d7424, rim: 0xf3ecb4, opacity: 0.8 };
export const fess = {
  id: "fess", sided: true, secs: [10, 11, 36, 12], ready: noseReady, load: loadNose,
  setup(ctx) {
    const v = ctx.viewer, s = sideOf(ctx.side), N = buildNose(v.scene), P = (ctx.P = { s, N, time: 0 }), R = N.R;
    P.sept = mesh("nose", "SEPT", "B"); R.B.add(P.sept); P.fluid = fluidIn(partGeo("nose", s > 0 ? "PUSL" : "PUSR"), PUS); R.B.add(P.fluid.group);
    P.sw = [[13.2, 30.2, -1.0, 1.75], [15.2, 27.6, -1.2, 1.9], [11.6, 31.4, -0.8, 1.3], [16.4, 25.4, -1.4, 1.3]].map(([x, y, z, r], i) => { const m = new THREE.Mesh(lump(r, i + 1, [1, 1, 0.9]), wet(0xb24a44)); m.position.set(s * x, y, z); R.B.add(m); return m; });
    const S = (pts) => pts.map(([x, y, z]) => V(s * x, y, z));
    P.nat = new Stream(R.B, S([[30, 5, -4], [22, 5, -3], [17.8, 14, -3], [17.2, 24, -1.5], [17, 29, -1], [14.6, 29.6, -0.5], [12.6, 31.4, -0.3], [10, 30, 0], [9.4, 25, -3], [10, 18.6, -12], [8.6, 17.5, -26]]), 13, 0x35d0b4, 1.7); P.nat.speed = 0.1;
    P.op = new Stream(R.B, S([[31, 5, -4], [23, 5, -3], [18.6, 13, -2], [17.4, 22, -1], [15, 26.6, -0.5], [12, 27, 0], [10.4, 23, -1], [10.6, 18.8, -9], [8.8, 17.5, -26]]), 15, 0x35d0b4, 1.8); P.op.speed = 0.13;
    P.airIn = new Stream(R.B, S([[6, 0, 46], [5, 8, 22], [4.4, 20, 6], [9.6, 25, 1], [13, 26.8, 0], [18, 26, -2], [25, 20, -4], [30, 14, -5]]), 11, AIR, 2.2); P.airIn.speed = 0.15;
    // Blick durch das Endoskop: eigene Szene, vierfach vergrößert, rechte Seite gespiegelt
    const E = (P.E = rig(v.scene, V(0, 13, 0), null, 4)); E.B.scale.x *= s; E.W.updateMatrixWorld(true);
    P.wall = mesh("nosein", "B", "B", { rough: 0.36, coat: 0.7, env: 0.22, side: THREE.DoubleSide }); P.mt = mesh("nosein", "MT", "B", { rough: 0.34, coat: 0.75, env: 0.25 }); P.un = mesh("nosein", "UNC", "B", { rough: 0.34, coat: 0.75, env: 0.25 });
    P.mtP = new THREE.Group(); P.mtP.position.set(6.1, 36, 0); P.mt.position.set(-6.1, -36, 0); P.mtP.add(P.mt); P.ost = ostiumRing(); E.B.add(P.wall, P.mtP, P.un, P.ost);
    { const path = new THREE.CatmullRomCurve3([V(14.4, 26.8, -1), V(12.9, 25.2, 1.2), V(12.6, 22, 3.4), V(12.0, 19.2, 5.0), V(10.6, 17.9, 7.0), V(9.8, 15.4, 9.0)]), g = new THREE.TubeGeometry(path, 90, 0.72, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 15) / 90, c = path.getPoint(u), k = 0.8 + 0.35 * Math.sin(u * 17) + 0.5 * Math.sin(u * Math.PI); p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k); } g.computeVertexNormals(); P.pus = new THREE.Mesh(g, wet(0xc9bb58, { rough: 0.2 })); P.pus.userData.n = g.index.count; E.B.add(P.pus); }
    P.ring = eyeRing(v.scene); E.W.visible = false;
    P.pe = spatula(0.15, 0.0008); P.pf = forceps(0.15, 0.0011, 0.0075); P.ps = nasalSuction(); for (const o of [P.pe, P.pf, P.ps]) { o.scale.setScalar(4); o.visible = false; v.scene.add(o); }
    P.f2 = forceps(0.15, 0.0009, 0.007); P.s2 = nasalSuction(); P.e2 = spatula(0.15, 0.0008); for (const o of [P.f2, P.s2, P.e2]) { o.visible = false; v.scene.add(o); }
    const endo = (on) => { E.W.visible = on; R.W.visible = !on; for (const o of [P.pe, P.pf, P.ps]) o.visible = on && !!o.userData.on; for (const o of [P.f2, P.s2, P.e2]) o.visible = !on && !!o.userData.on; P.ring.m.visible = false; }; P.endo = endo;
    { const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 1), tg = R.at(s * 15, 24, -2); cam.position.copy(R.at(s * 6, 32, 78)); cam.lookAt(tg); P.sec = { camera: cam, target: tg, caption: "sinusSection", big: true, background: 0x1d1719, before: () => endo(false), after: () => endo(true) }; }
    { const cam = new THREE.PerspectiveCamera(66, 1, 0.003, 1), tg = E.at(9.6, 24, 0); cam.position.copy(E.at(5.0, 15.5, 17.5)); cam.lookAt(tg); P.view = { camera: cam, target: tg, caption: "endoView", background: 0x0a0405, before: () => endo(true), after: () => endo(false) }; }
  },
  dispose(ctx) { const v = ctx.viewer, P = ctx.P; v.inset = null; dark(false); for (const o of [P.N.R.W, P.E.W, P.ring.m, P.pe, P.pf, P.ps, P.f2, P.s2, P.e2]) { v.scene.remove(o); disposeTree(o); } },
  vis: hideAll,
  view(ctx, step) {
    const { N: { R }, E, s } = ctx.P;
    if (step === 0) return { target: R.at(0, 23, 0), dir: V(s * 0.14, 0.16, 1), distance: 0.185 };
    if (step === 1) return { target: R.at(s * 19, 21, 0), dir: V(-s * 0.16, 0.12, 1), distance: 0.115 };
    if (step === 2) { const tg = E.at(9.8, 24.0, 0), p = E.at(5.0, 15.8, 17.5); return { target: tg, dir: p.clone().sub(tg), distance: p.distanceTo(tg), cut: true, fov: 62, wide: 0 }; }
    return { target: R.at(s * 18, 21, 0), dir: V(-s * 0.14, 0.12, 1), distance: 0.12 };
  },
  labels(ctx, step) {
    const { N: { R }, E, s } = ctx.P, a = (x, y, z = 0.2) => R.at(s * x, y, z), e = (x, y, z) => E.at(x, y, z), d = (px) => s * px;
    if (step === 0) return [{ at: a(29, 14, -6), key: "maxSinus", dx: d(80), dy: 190, hot: true }, { at: a(13, 30, -1), key: "ostium", dx: d(190), dy: -160, hot: true }, { at: a(-12, 41, -1), key: "ethmoid", dx: d(-150), dy: -150 }, { at: a(-0.2, 40), key: "septum", dx: d(20), dy: -190 }, { at: a(-9, 9), key: "concha", dx: d(-150), dy: 170 }, { at: a(34, 47), key: "orbit", dx: d(110), dy: -130 }];
    if (step === 1) return [{ at: a(13.6, 29, 1), key: "ostiumBlocked", dx: d(-130), dy: -170, hot: true }, { at: a(29, 10, -0.3), key: "secretion", dx: d(60), dy: 170, hot: true, when: [0.35, 2] }, { at: a(6, 26), key: "turbMiddle", dx: d(-180), dy: -40 }, { at: a(32, 40), key: "orbit", dx: d(110), dy: -110 }];
    if (step === 2) return [{ at: e(6.3, 22, 7), key: "turbPush", dx: d(-180), dy: 40, hot: true, when: [0.03, 0.18] }, { at: e(13, 24, 5), key: "uncinate", dx: d(180), dy: -120, hot: true, when: [0.18, 0.3] }, { at: e(13, 24, 5), key: "uncRemove", dx: d(180), dy: -120, hot: true, when: [0.3, 0.46] },
      { at: e(14, 27, -1), key: "ostiumWiden", dx: d(180), dy: -120, hot: true, when: [0.46, 0.7] }, { at: e(13, 24, 1), key: "suctionNose", dx: d(180), dy: 110, hot: true, when: [0.7, 2] }, { at: e(9, 14, 12), key: "concha", dx: d(-160), dy: 120 }, { at: e(6.3, 24, 7), key: "turbMiddle", dx: d(-180), dy: -110, when: [0.2, 2] }];
    return [{ at: a(13.4, 27, -0.5), key: "ostiumWide", dx: d(-120), dy: -190, hot: true }, { at: a(29, 14, -6), key: "sinusFree", dx: d(60), dy: 170, hot: true, when: [0.3, 2] }, { at: a(6, 26), key: "turbMiddle", dx: d(-180), dy: -20 }];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, v = ctx.viewer, { N, E, s } = P, R = N.R; P.time += dt;
    let ill = 0, swell = 0, fluid = 0, unc = 1, wide = 0, medial = 0, pus = 0, uo = [0, 0, 0];
    for (const o of [P.pe, P.pf, P.ps, P.f2, P.s2, P.e2]) { o.visible = false; o.userData.on = false; }
    const both = (big, small, tip, b, from = [4, -8, 60]) => { placeRod(big, E.at(...tip), E.at(...from), b * MM * 4); placeRod(small, R.at(s * tip[0], tip[1], Math.min(tip[2], 1) + 0.5), R.at(s * from[0], from[1] - 20, from[2] + 60), b * MM); big.userData.on = small.userData.on = true; };
    if (step === 1) { ill = seg(t, 0.03, 0.35); swell = seg(t, 0.1, 0.42); fluid = 0.72 * seg(t, 0.35, 0.92); pus = 0.55 * seg(t, 0.6, 0.95); }
    if (step === 2) {
      ill = 1 - 0.35 * seg(t, 0.86, 1); medial = seg(t, 0.07, 0.16); const out = seg(t, 0.38, 0.46); unc = t < 0.46 ? 1 : 0; swell = 1 - seg(t, 0.36, 0.46); wide = seg(t, 0.5, 0.68); fluid = 0.72 * (1 - seg(t, 0.72, 0.93)); pus = (0.55 + 0.45 * seg(t, 0.46, 0.56)) * (1 - seg(t, 0.74, 0.86));
      if (t > 0.02 && t < 0.2) both(P.pe, P.e2, [7.6 - 1.4 * medial, 23, 7.5], inOut(t, 0.02, 0.07, 0.16, 0.2, 30));
      if (t > 0.22 && t < 0.47) { const b = 34 * (1 - seg(t, 0.22, 0.29)) + 40 * out, wig = t > 0.3 && t < 0.38 ? Math.sin((t - 0.3) * 160) * 0.25 : 0; both(P.pf, P.f2, [13.3 + wig, 23.4, 5.2], b); const k = t < 0.26 ? 0.8 : t < 0.31 ? 0.8 - 0.65 * seg(t, 0.28, 0.31) : 0.15; grip(P.pf, k); grip(P.f2, k); const dir = V(4 - 13.3, -8 - 23.4, 60 - 5.2).normalize(); uo = [dir.x * 40 * out + wig, dir.y * 40 * out, dir.z * 40 * out]; }
      if (t > 0.47 && t < 0.71) { const c = 4, u = clamp01((t - 0.52) / 0.15) * c, i = Math.floor(u), f = u - i, a = i * 1.9 + 0.6, r = 0.9 + 1.8 * wide, back = 5 * Math.sin(Math.PI * clamp01(f * 1.0)) * (u > 0 && u < c ? 1 : 0); both(P.pf, P.f2, [13.6, 26.6 + r * Math.cos(a), -0.6 + r * Math.sin(a) * 1.2], inOut(t, 0.47, 0.52, 0.67, 0.71, 34) + back); const k = f < 0.25 ? 0.8 - 3 * f : f > 0.8 ? 0.8 : 0.1; grip(P.pf, k); grip(P.f2, k); }
      if (t > 0.71 && t < 0.95) both(P.ps, P.s2, [13.9 + 0.8 * Math.sin(P.time * 1.6), 25.8 + 0.8 * Math.cos(P.time * 1.3), -0.4 + 1.4 * seg(t, 0.76, 0.8) * -1], inOut(t, 0.71, 0.76, 0.91, 0.95, 34));
    }
    if (step === 3) { ill = 0.65 * (1 - seg(t, 0.05, 0.6)); unc = 0; wide = 1; medial = 0.35; }
    N.ill(ill, s, 0.9); const uu = N.unc[s]; uu.visible = unc > 0; uu.position.set(s * uo[0], uo[1], uo[2]); P.un.visible = unc > 0 && (step !== 2 || t < 0.415); P.un.position.set(uo[0], uo[1], uo[2]);
    P.sw.forEach((m, i) => { const k = swell * (1 + 0.03 * Math.sin(P.time * 1.4 + i)); m.visible = k > 0.03; m.scale.setScalar(Math.max(0.01, k)); });
    P.fluid.set(fluid > 0.01 ? 0.6 + 26 * fluid : -99, P.time);
    for (const m of [P.wall, P.mt, P.un]) { const u = m.material.userData.u; u.uIll.value = ill * 0.85; u.uSwell.value = 0.55 * ill; } P.mtP.rotation.z = -0.13 * medial; P.ost.userData.set(0.85 + 1.75 * wide, ill);
    P.pus.visible = pus > 0.02; P.pus.geometry.setDrawRange(0, Math.floor(P.pus.userData.n * pus / 6 / 14) * 6 * 14);
    P.nat.visible = step === 0; P.op.visible = step === 3; P.airIn.visible = step === 3 && t > 0.25; for (const a of [P.nat, P.op, P.airIn]) a.update(dt);
    const micro = step === 2; if (micro && P.shown !== step) document.dispatchEvent(new CustomEvent("hno:scope", { detail: { kind: "endo", title: "noseEndoIntro", sub: "fessIntroSub" } })); P.shown = step; P.mT = micro ? (P.mT || 0) + dt : 0; dark(micro);
    P.endo(micro); if (micro) P.ring.follow();
    v.inset = v.fly ? (micro ? null : v.inset && v.inset !== P.sec ? v.inset : null) : micro ? (P.mT > 3.3 || t > 0.08 ? P.sec : null) : P.view;
  },
};
