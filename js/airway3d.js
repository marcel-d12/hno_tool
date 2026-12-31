// Weitere Eingriffe an Nase, Nasenrachen und Luftröhre an den vorhandenen Schnittmodellen (models/sag, models/nose):
// Rachenmandel entfernen, untere Nasenmuscheln verkleinern, Luftröhrenschnitt.
import * as THREE from "three";
import { V, clamp01, seg, longScalpel, spatula, STEEL, SATIN } from "./tools.js";
import { modelReady, loadModel, disposeTree } from "./baked.js";
import { buildSag, buildNose, buildSeptum, noseReady, loadNose, rodAt, inOut, wet } from "./nose3d.js";
import { Stream } from "./ear3d.js";

const hideAll = () => new Map([["*", "hide"], ["@bone", "hide"], ["@skin", "hide"], ["@ear", "hide"]]);
const AIR = 0x3f9bf0, BAD = 0xe0563c, mix = (a, b, t) => a + (b - a) * t;
const loadSag = () => loadModel("sag", ["A", "B"]), sagReady = () => modelReady("sag");
const fleshy = (o = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.25, envMapIntensity: 0.4, side: THREE.DoubleSide, ...o });
const hash = (x, y, z) => { const s = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5; return s - Math.floor(s); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k); let r = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) r += hash(i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  return r;
}
// Rachenmandel: gefurchtes Polster am Rachendach, an der Schnittebene glatt abgeschnitten. Ursprung am Dach.
function adenoid() {
  const g = new THREE.SphereGeometry(1, 120, 90), p = g.attributes.position, col = [], c = new THREE.Color(), a = new THREE.Color(0xc4655c), b = new THREE.Color(0xe88c7e), d = new THREE.Color(0x7c2c2a), cut = new THREE.Color(0xe07d70), rim = new THREE.Color(0xb9544d);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = noise(x * 3 + 5, y * 3, z * 3), fur = Math.exp(-((Math.sin(z * 7.5 + 1.2 * n + x * 0.8) / 0.33) ** 2)) * clamp01(0.6 - y);
    const k = 1 + 0.10 * (n - 0.5) - 0.13 * fur; if (y > 0.35) y = 0.35 + (y - 0.35) * 0.35; x *= 9.8 * k * (1 + 0.10 * y); y *= 7.8 * k; z = -1.5 + z * 9.5 * k;
    const flat = z > 0.25, r = Math.hypot(p.getX(i), p.getY(i)); if (flat) z = 0.25; p.setXYZ(i, x, y - 4.2, z);
    if (flat) c.copy(cut).lerp(b, noise(x * 1.1, y * 1.1, 3)).lerp(rim, clamp01((r - 0.86) * 9)).lerp(d, 0.22 * clamp01((noise(x * 0.8 + 9, y * 0.8, 1) - 0.6) * 5)); else c.copy(a).lerp(b, noise(x * 0.6, y * 0.6, z * 0.6)).lerp(d, 0.75 * fur);
    const sh = flat ? 0.95 : 0.8; col.push(c.r * sh, c.g * sh, c.b * sh);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, fleshy());
}
// ödematöses Polster (Luftweg am Kehlkopf): blasse, glasige Schleimhaut, an der Schnittebene flach
function swollen(seed) {
  const g = new THREE.SphereGeometry(1, 72, 54), p = g.attributes.position, col = [], c = new THREE.Color(), a = new THREE.Color(0xe5796d), b = new THREE.Color(0xd9655b), rim = new THREE.Color(0xc4483f);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.2 * (noise(x * 1.6 + seed, y * 1.6 + 7, 2) - 0.5), r = Math.hypot(x, y), flat = z > 0; p.setXYZ(i, x * k, y * k, flat ? 0 : z * k); c.copy(a).lerp(b, clamp01(noise(x * 4 + seed, y * 4, 3) * 1.3 - 0.25)); if (flat) c.lerp(rim, clamp01((r - 0.86) * 5)); else c.lerp(rim, 0.35).multiplyScalar(0.8); col.push(c.r, c.g, c.b); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, fleshy({ clearcoat: 0.9 }));
}
// Stab entlang einer Kurve, der sich vorschieben lässt: set(k) zeigt den Anteil 0..k ab dem Griff
function snake(pts, r, mat) {
  const c = new THREE.CatmullRomCurve3(pts), N = 160, m = new THREE.Mesh(new THREE.TubeGeometry(c, N, r, 14), mat);
  return { c, m, len: c.getLength(), set(k) { m.visible = k > 0.01; m.geometry.setDrawRange(0, Math.floor(clamp01(k) * N) * 14 * 6); } };
}
const place = (o, c, k) => { const p = c.getPointAt(clamp01(k)), t = c.getTangentAt(clamp01(k)); o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 1, 0), t); };

// ---- Rachenmandel entfernen -------------------------------------------------------------------------------------------
export const adenoidectomy = {
  id: "adenoidectomy", secs: [9, 11, 26, 12], ready: sagReady, load: loadSag,
  setup(ctx) {
    const v = ctx.viewer, G = buildSag(v.scene), P = (ctx.P = { G, time: 0 }), B = G.R.B; G.part("TONS", { coat: 0.7 });
    P.ad = adenoid(); P.root = V(6.2, 82.2, 0); P.ad.position.copy(P.root); B.add(P.ad);
    P.raw = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), wet(0x9c2420)); P.raw.position.set(5.6, 81.8, -5); B.add(P.raw);
    P.air = new Stream(B, [V(118, 58, 1.2), V(100, 66, 1.2), V(80, 70, -3), V(55, 78, -3), V(34, 78, -3), V(22, 74, -2), V(9, 66, -1), V(3, 52, -1), V(2, 30, -1), V(4, 8, -1), V(7, -8, -1), V(5, -30, -1), V(2, -54, -1)], 30, AIR, 2.7); P.air.speed = 0.11;
    P.jam = new Stream(B, [V(118, 58, 1.2), V(100, 66, 1.2), V(80, 70, -3), V(55, 78, -3), V(34, 78, -3), V(19.5, 76, 0.6)], 14, BAD, 2.7); P.jam.speed = 0.09;
    P.sn = snake([V(135, 26, 3), V(96, 35.5, 3), V(76, 41, 3), V(56, 50.2, 3), V(36, 50.6, 3), V(16, 43, 3), V(3.5, 41, 3), V(-0.6, 50, 3), V(1, 62, 3), V(5, 73, 3)], 1.15, STEEL()); B.add(P.sn.m);
    P.ring = new THREE.Group(); const f = new THREE.CatmullRomCurve3([V(0, 0, 0), V(-3.6, 1.5, 0), V(-5.4, 7, 0), V(-3.4, 11.4, 0), V(3.4, 11.4, 0), V(5.4, 7, 0), V(3.6, 1.5, 0)], true); P.ring.add(new THREE.Mesh(new THREE.TubeGeometry(f, 90, 0.75, 10, true), STEEL())); const w = new THREE.Group(); w.add(P.ring); P.head = w; P.ring.rotation.y = 0.9; B.add(w);
    P.bi = snake([V(135, 26, 3), V(96, 35.5, 3), V(76, 41, 3), V(56, 50.2, 3), V(36, 50.6, 3), V(16, 43, 3), V(4, 42, 3), V(0.5, 52, 2.4), V(1.6, 66, 1.4), V(4, 80, 0.6)], 1.0, SATIN()); P.tip = new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0xe7c36a, metalness: 1, roughness: 0.3, envMapIntensity: 1.3 })); B.add(P.bi.m, P.tip);
  },
  dispose(ctx) { ctx.viewer.scene.remove(ctx.P.G.R.W); disposeTree(ctx.P.G.R.W); ctx.viewer.inset = null; },
  vis: hideAll,
  view(ctx, step) { const R = ctx.P.G.R; return step === 0 ? { target: R.at(42, 44, 0), dir: V(-1, 0.05, 0.18), distance: 0.26 } : { target: R.at(step === 2 ? 34 : 30, step === 2 ? 62 : 68, 0), dir: V(-1, 0.04, 0.2), distance: step === 2 ? 0.185 : 0.165 }; },
  labels(ctx, step) {
    const S = (x, y, z = 0.3) => ctx.P.G.R.at(x, y, z), ad = { at: S(6, 77), key: "adenoid", dx: -150, dy: -110, hot: true };
    if (step === 0) return [ad, { at: S(60, 82, -4), key: "nasalCavity", dx: 110, dy: -140 }, { at: S(4.4, 43), key: "uvula", dx: -170, dy: 30 }, { at: S(10, 33, -9), key: "tonsil", dx: -160, dy: 110 }, { at: S(13.5, 71, -13), key: "tubeOpening", dx: -190, dy: -10 }, { at: S(46, 30), key: "tongue", dx: 130, dy: 150 }];
    if (step === 1) return [{ ...ad, key: "adenoidBig" }, { at: S(22, 76), key: "noseBlocked", dx: 170, dy: -120, hot: true, when: [0.35, 2] }, { at: S(12, 71, -10), key: "tubeBlocked", dx: -170, dy: 90, when: [0.5, 2] }];
    if (step === 2) return [{ at: S(56, 50.2, 3), key: "throughMouth", dx: 120, dy: 130, hot: true, when: [0.05, 0.36] }, { at: S(5, 76), key: "adenoidRemove", dx: -150, dy: -110, hot: true, when: [0.36, 0.72] }, { at: S(5, 81), key: "bleedStop", dx: -150, dy: -90, hot: true, when: [0.72, 2] }, { at: S(28, 57), key: "palate", dx: 60, dy: -190 }];
    return [{ at: S(12, 76), key: "noseFree", dx: -150, dy: -110, hot: true }, { at: S(13.5, 71, -13), key: "tubeOpening", dx: -190, dy: 60 }, { at: S(60, 82, -4), key: "nasalCavity", dx: 110, dy: -130 }];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P; P.time += dt; const big = step === 1 ? seg(t, 0.05, 0.45) : step === 2 ? 1 : 0, ins = step === 2 ? seg(t, 0.06, 0.34) * (1 - seg(t, 0.56, 0.72)) : 0, cut = step === 2 ? seg(t, 0.38, 0.54) : 0, out = step === 2 ? seg(t, 0.56, 0.72) : 0;
    P.ad.visible = step < 2 || (step === 2 && t < 0.70); const k = mix(0.42, 1.12, big);
    P.ad.scale.set(k * (step ? 1 : 1), k, k); P.ad.position.copy(P.root).add(V(0, step === 0 ? 0 : 0.3, 0)); P.ad.rotation.z = 0;
    P.sn.set(ins); P.head.visible = ins > 0.02; place(P.head, P.sn.c, ins);
    if (step === 2 && cut > 0) { P.ad.position.y -= 2.2 * cut; P.ad.rotation.z = 0.12 * cut; if (out > 0) { const q = P.sn.c.getPointAt(ins), s = k * mix(1, 0.62, clamp01(out * 3)); P.ad.position.lerp(V(q.x, q.y + 6 * s, 3.4), clamp01(out * 3)); P.ad.scale.setScalar(s); } }
    const bi = step === 2 ? seg(t, 0.75, 0.83) * (1 - seg(t, 0.93, 0.995)) : 0; P.bi.set(bi); P.tip.visible = bi > 0.02; if (P.tip.visible) { P.tip.position.copy(P.bi.c.getPointAt(bi)); if (bi > 0.99) P.tip.position.x += 1.6 * Math.sin(P.time * 4); }
    if (step === 2 && t > 0.36 && t < 0.56) P.head.position.x += 0.7 * Math.sin(P.time * 7);
    const raw = step === 2 ? cut * mix(1, 0.8, seg(t, 0.75, 1)) : step === 3 ? 0.8 * (1 - seg(t, 0.15, 0.75)) : 0; P.raw.visible = raw > 0.03; P.raw.scale.set(8.4 * Math.min(1, raw * 1.4), 2.0 * raw, 6.2 * raw + 0.1); P.raw.material.color.setHex(0x9c2420).lerp(new THREE.Color(0xd98a7e), step === 3 ? seg(t, 0.1, 0.7) : 0);
    P.air.visible = step === 0 || (step === 1 && t < 0.2) || (step === 3 && t > 0.1); P.air.update(dt); P.jam.visible = step === 1 && t > 0.35; P.jam.update(dt); ctx.viewer.inset = null;
  },
};

// ---- Untere Nasenmuscheln verkleinern ------------------------------------------------------------------------------------
const IT = [[16.6, 15.8, 1.5], [12.6, 16.2, 1.7], [9.0, 14.2, 2.3], [7.6, 10.4, 2.6], [9.3, 7.0, 2.45], [11.9, 7.4, 1.8]];
class Turbinate {                                          // Muschel als Wulst entlang der Linie IT; vorn an der Schnittebene abgeflacht
  constructor(s) {
    this.s = s; this.c = new THREE.CatmullRomCurve3(IT.map(([x, y]) => V(s * x, y, 0))); const NU = (this.NU = 70), NR = (this.NR = 72), n = (NU + 1) * (NR + 1), idx = [], g = (this.g = new THREE.BufferGeometry());
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); for (let i = 0; i < NU; i++) for (let j = 0; j < NR; j++) { const k = i * (NR + 1) + j; idx.push(k, k + 1, k + NR + 1, k + 1, k + NR + 2, k + NR + 1); }
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(this.col, 3)); g.setIndex(idx); this.m = new THREE.Mesh(g, fleshy()); this.m.frustumCulled = false; this.last = -1;
  }
  set(k, burn = 0) {                                       // k: 0 normal … 1 stark geschwollen
    const key = Math.round(k * 200) + burn * 1000; if (key === this.last) return; this.last = key; const { NU, NR, pos, col, c } = this, C = (h) => new THREE.Color(h), bone = C(0xeedfba), cav = C(0xb4524c), cav2 = C(0x7f2b2e), muc = C(0xe0958a), red = C(0xc9584f), dead = C(0xd8b9a0), q = new THREE.Color();
    for (let i = 0; i <= NU; i++) { const u = i / NU, a = u * (IT.length - 1), e = Math.min(IT.length - 2, Math.floor(a)), r0 = mix(IT[e][2], IT[e + 1][2], a - e), p = c.getPoint(u), T = c.getTangent(u), end = Math.sqrt(clamp01(1 - ((u - 0.9) / 0.1) ** 2 * (u > 0.9 ? 1 : 0)) + 0.0001), grow = 1 + 0.92 * k * Math.sin(Math.PI * clamp01(u * 0.85 + 0.12)), r = (r0 + 0.25) * grow * end;
      for (let j = 0; j <= NR; j++) { const f = j / NR * Math.PI * 2, d = r * Math.cos(f), wob = 1 + 0.05 * Math.sin(u * 23 + f * 2) * (Math.abs(Math.sin(f)) > 0.05 ? 1 : 0.3), o = (i * (NR + 1) + j) * 3; let x = p.x - T.y * d * wob, y = p.y + T.x * d * wob, z = Math.sin(f) * r * (Math.sin(f) < 0 ? 5.5 : 1) - 0.0; const flat = z > 0.16; if (flat) z = 0.16 + 0.004 * (1 - Math.abs(Math.cos(f)));
        pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; const n = noise(x * 1.7 + 50, y * 1.7 + 9, 2 + z * 0.4), l = r - Math.abs(d); q.copy(cav).lerp(cav2, clamp01((n - 0.45) * 5)); const heat = burn * Math.exp(-(((u - 0.55) / 0.22) ** 2)); q.lerp(dead, heat * 0.75); q.lerp(red.clone().lerp(muc, 1 - 0.6 * k), clamp01((0.75 - l) * 4)); q.lerp(bone, clamp01((0.55 * end - Math.abs(d)) * 6)); if (!flat) { q.copy(muc).lerp(red, 0.45 * k + 0.3 * n); const sh = 0.55 + 0.45 * Math.exp(z / 6); q.multiplyScalar(sh * 0.85); }
        col[o] = q.r; col[o + 1] = q.g; col[o + 2] = q.b; } }
    this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true; this.g.computeVertexNormals();
  }
}
export const turbinoplasty = {
  id: "turbinoplasty", secs: [9, 10, 26, 12], ready: noseReady, load: loadNose,
  setup(ctx) {
    const v = ctx.viewer, N = buildNose(v.scene), S = buildSeptum(), P = (ctx.P = { N, S, time: 0 }), B = N.R.B; B.add(S.G); P.T = [1, -1].map((s) => { const t = new Turbinate(s); B.add(t.m); return t; });
    P.air = [1, -1].map((s) => new Stream(B, [V(s * 6, 0, 46), V(s * 4.2, 6, 24), V(s * 3.4, 12, 6), V(s * 3.3, 17, -6), V(s * 3.4, 18, -18), V(s * 3.6, 14, -29)], 16, AIR, 2.3)); P.air.forEach((a) => { a.speed = 0.24; });
    P.jam = [1, -1].map((s) => new Stream(B, [V(s * 6, 0, 46), V(s * 5, 5, 26), V(s * 4.5, 9, 10), V(s * 4, 10, 3)], 7, BAD, 2.1)); P.jam.forEach((a) => { a.speed = 0.09; });
    P.probe = new THREE.Group(); const tip = new THREE.CylinderGeometry(0.00042, 0.00012, 0.011, 12); tip.translate(0, 0.0055, 0); P.probe.add(new THREE.Mesh(tip, new THREE.MeshPhysicalMaterial({ color: 0xe7c36a, metalness: 1, roughness: 0.25, envMapIntensity: 1.4 }))); const sh = new THREE.CylinderGeometry(0.0009, 0.0009, 0.09, 16); sh.translate(0, 0.056, 0); P.probe.add(new THREE.Mesh(sh, new THREE.MeshPhysicalMaterial({ color: 0x2f5fa8, roughness: 0.35, clearcoat: 0.6 }))); const h = new THREE.CylinderGeometry(0.004, 0.003, 0.05, 20); h.translate(0, 0.125, 0); P.probe.add(new THREE.Mesh(h, SATIN())); v.scene.add(P.probe);
    P.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.air[0].items[0].material.map, color: 0xffd9a0, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); P.glow.renderOrder = 30; B.add(P.glow);
  },
  dispose(ctx) { const v = ctx.viewer, P = ctx.P; v.inset = null; for (const o of [P.N.R.W, P.probe]) { v.scene.remove(o); disposeTree(o); } },
  vis: hideAll,
  view(ctx, step) { const R = ctx.P.N.R; return step === 0 ? { target: R.at(0, 23, 0), dir: V(0.14, 0.16, 1), distance: 0.185 } : { target: R.at(0, 14, 0), dir: V(0.08, 0.1, 1), distance: step === 2 ? 0.088 : 0.1 }; },
  labels(ctx, step) {
    const a = (x, y, z = 0.4) => ctx.P.N.R.at(x, y, z), s = { at: a(0, 34), key: "septum", dx: 60, dy: -170 };
    if (step === 0) return [{ at: a(-8.4, 11), key: "concha", dx: -170, dy: 130, hot: true }, s, { at: a(-8, 28), key: "turbMiddle", dx: -190, dy: -90 }, { at: a(-28, 15), key: "maxSinus", dx: -120, dy: 170 }, { at: a(4, 4, -2), key: "airway", dx: 60, dy: 210 }];
    if (step === 1) return [{ at: a(-8, 10), key: "conchaBig", dx: -180, dy: 100, hot: true }, { at: a(3, 9), key: "narrow", dx: 180, dy: 110, hot: true, when: [0.45, 2] }, s];
    if (step === 2) return [{ at: a(8, 11), key: "probeIn", dx: 180, dy: -110, hot: true, when: [0.05, 0.22] }, { at: a(8, 11), key: "probeHeat", dx: 180, dy: -110, hot: true, when: [0.22, 0.5] }, { at: a(-8, 11), key: "otherSide", dx: -180, dy: -90, hot: true, when: [0.52, 2] }, { at: a(12.6, 16.2), key: "boneStays", dx: 150, dy: -190, when: [0.22, 0.5] }];
    return [{ at: a(-8.4, 11), key: "conchaSmall", dx: -180, dy: 110, hot: true }, { at: a(4.2, 7), key: "airBoth", dx: 180, dy: 110, hot: true, when: [0.3, 2] }, s];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, R = P.N.R; P.time += dt; P.probe.visible = P.glow.visible = false; const sw = step === 1 ? seg(t, 0.06, 0.55) : step === 2 ? 1 : 0;
    P.S.set({ core: 0, muc: 0, lift: 0, removed: false, reinsert: 0, carry: 0, suture: 0, splint: 0 }); P.N.ill(0.5 * (step === 3 ? 0.6 * (1 - seg(t, 0.1, 0.6)) : sw), 0, 0.6);
    P.T.forEach((o, i) => {
      const [a, b] = i ? [0.52, 0.96] : [0.04, 0.5], k = (x) => a + (b - a) * x, act = step === 2 ? seg(t, k(0.35), k(0.85)) : 0; o.m.visible = step > 0;
      o.set(step === 2 ? 1 - 0.72 * act : step === 3 ? 0.28 * (1 - seg(t, 0.05, 0.6)) : sw, step === 2 ? act : step === 3 ? 1 - seg(t, 0.1, 0.6) : 0);
      if (step === 2 && t > k(0) && t < k(1)) { const s = o.s, p = [s * mix(7.4, 8.4, 0.5 + 0.5 * Math.sin(P.time * 0.8)), 11.4, mix(1.5, -3, seg(t, k(0.18), k(0.3)))]; rodAt(R, P.probe, p, [s * 14, -40, 110], inOut(t, k(0), k(0.18), k(0.88), k(1))); if (act > 0.01 && act < 0.99) { P.glow.visible = true; P.glow.position.set(p[0], p[1], 1); P.glow.scale.setScalar(5 + 1.2 * Math.sin(P.time * 18)); P.glow.material.opacity = 0.55; } }
    });
    const jam = step === 1 && t > 0.4; P.air.forEach((a) => { a.visible = step === 0 || step === 3 || (step === 1 && t < 0.2); a.update(dt); }); P.jam.forEach((a) => { a.visible = jam; a.update(dt); }); ctx.viewer.inset = null;
  },
};

// ---- Luftröhrenschnitt -------------------------------------------------------------------------------------------------------
export const tracheostomy = {
  id: "tracheostomy", secs: [10, 11, 28, 13], ready: sagReady, load: loadSag,
  setup(ctx) {
    const v = ctx.viewer, G = buildSag(v.scene), P = (ctx.P = { G, time: 0 }), B = G.R.B; G.part("SEPTM", { coat: 0.6 }); G.part("TONS", { coat: 0.7 });
    P.air = new Stream(B, [V(118, 58, 1.2), V(100, 66, 1.2), V(80, 70, 1), V(55, 78, 1), V(28, 76, 1), V(8, 68, 1), V(2, 50, 1), V(2, 25, 1), V(4, 5, 1), V(7, -10, 1), V(6.5, -18, 1), V(4, -30, 1), V(2, -54, 1)], 28, AIR, 2.4); P.air.speed = 0.11;
    P.jam = new Stream(B, [V(55, 78, 1), V(28, 76, 1), V(8, 68, 1), V(2, 50, 1), V(2, 25, 1), V(4, 6, 1), V(6, -4, 1)], 13, BAD, 2.3); P.jam.speed = 0.08;
    P.nu = new Stream(B, [V(46, -30, 2.4), V(34, -37, 2.4), V(24, -42.4, 2.4), V(13, -43.8, 2.4), V(5, -47, 2.4), V(2, -53, 1), V(1, -58, 1)], 15, AIR, 1.9); P.nu.speed = 0.2;
    P.block = [[11.6, -11, 5.6, 8.4], [2.2, -12.5, 5.2, 8.8], [1.4, -1, 3.6, 6.2]].map(([x, y, a, b]) => { const m = swollen(x + y); m.position.set(x, y, 0); m.userData.s = [a, b, 7]; B.add(m); return m; });
    // Zugang durch Haut und Luftröhrenwand: dunkler Kanal auf der Schnittfläche mit feuchtem Rand
    P.hole = new THREE.Group(); P.hole.position.set(14.6, -43, 0.32); { const g = new THREE.PlaneGeometry(13, 2, 60, 24), p = g.attributes.position, col = [], c = new THREE.Color(), e1 = new THREE.Color(0xcf6a5e), e2 = new THREE.Color(0x93372f), e3 = new THREE.Color(0x52191a);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), h = (2.75 + 0.3 * noise(x * 0.9, y > 0 ? 3 : 8, 1)) * (1 + 0.10 * clamp01((Math.abs(x) - 5) / 1.5)), k = Math.abs(y); c.copy(e3).lerp(e2, clamp01(k * 1.35)).lerp(e1, clamp01((k - 0.72) * 4.5)); c.multiplyScalar(0.92 + 0.16 * noise(x * 2, y * 4, 5)); p.setXYZ(i, x, y * h, 0.12 * k); col.push(c.r, c.g, c.b); }
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); P.hole.add(new THREE.Mesh(g, fleshy())); } B.add(P.hole);
    // Kanüle: gebogenes Rohr mit Halteplatte, Innenrohr und Ballon
    P.can = new THREE.Group(); const cp = new THREE.CatmullRomCurve3([V(27, -41.4, 3.2), V(20, -42.6, 3.2), V(12, -43.6, 3.0), V(6, -46, 2.6), V(3.2, -50, 2.2), V(2.2, -54.5, 1.8)]), pvc = new THREE.MeshPhysicalMaterial({ color: 0xe8eef0, roughness: 0.22, clearcoat: 1, envMapIntensity: 0.8, side: THREE.DoubleSide });
    P.can.add(new THREE.Mesh(new THREE.TubeGeometry(cp, 80, 2.7, 28), pvc), new THREE.Mesh(new THREE.TubeGeometry(cp, 80, 2.1, 24), new THREE.MeshPhysicalMaterial({ color: 0x7d8b92, roughness: 0.5, side: THREE.BackSide })));
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 11, 30, 1, 1, 1), new THREE.MeshPhysicalMaterial({ color: 0xf4f6f6, roughness: 0.4, clearcoat: 0.5 })); plate.position.set(21.6, -42.4, -2); plate.rotation.z = -0.16; P.can.add(plate); const con = new THREE.CylinderGeometry(3.6, 3.6, 5, 32, 1, true); con.rotateZ(Math.PI / 2 - 0.17); const cm = new THREE.Mesh(con, new THREE.MeshPhysicalMaterial({ color: 0x5b9fd0, roughness: 0.3, clearcoat: 0.8, side: THREE.DoubleSide })); cm.position.set(27, -41.4, 3.2); P.can.add(cm);
    P.cuff = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xbfe0ef, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.55, envMapIntensity: 1 })); P.cuff.position.set(3.0, -50.6, 1.6); P.can.add(P.cuff); B.add(P.can);
    P.knife = longScalpel(); P.hook = spatula(0.15, 0.0011); for (const o of [P.knife, P.hook]) { o.visible = false; v.scene.add(o); }
  },
  dispose(ctx) { const v = ctx.viewer, P = ctx.P; v.inset = null; for (const o of [P.G.R.W, P.knife, P.hook]) { v.scene.remove(o); disposeTree(o); } },
  vis: hideAll,
  view(ctx, step) { const R = ctx.P.G.R; if (step === 0) return { target: R.at(38, 22, 0), dir: V(-1, 0.05, 0.2), distance: 0.29 }; return { target: step === 2 ? R.at(16, -36, 0) : R.at(20, -18, 0), dir: V(-1, 0.06, 0.26), distance: step === 2 ? 0.11 : 0.165 }; },
  labels(ctx, step) {
    const S = (x, y, z = 0.4) => ctx.P.G.R.at(x, y, z), tr = { at: S(3, -46, -4), key: "trachea", dx: -170, dy: 30 }, vf = { at: S(8, -17.8, -1), key: "vocalFold", dx: -180, dy: -30 };
    if (step === 0) return [{ ...tr, hot: true }, vf, { at: S(20, -17), key: "larynx", dx: 170, dy: 50 }, { at: S(2, 8, -3), key: "throat", dx: -160, dy: -60 }, { at: S(60, 82, -4), key: "nasalCavity", dx: 110, dy: -130 }, { at: S(46, 30), key: "tongue", dx: 140, dy: 100 }];
    if (step === 1) return [{ at: S(8, -11), key: "airwayBlocked", dx: 180, dy: -90, hot: true, when: [0.2, 2] }, tr, { at: S(20, -17), key: "larynx", dx: 180, dy: 60 }];
    if (step === 2) return [{ at: S(19.5, -43), key: "neckCut", dx: 150, dy: 110, hot: true, when: [0.03, 0.32] }, { at: S(10, -43), key: "tracheaOpen", dx: -180, dy: 90, hot: true, when: [0.32, 0.56] }, { at: S(13, -43.6, 5), key: "cannulaIn", dx: 150, dy: 110, hot: true, when: [0.56, 2] }, { at: S(20, -17), key: "larynx", dx: 170, dy: -60 }];
    return [{ at: S(22, -42, 5), key: "cannula", dx: 160, dy: 90, hot: true }, { at: S(3, -53, 1), key: "airLungs", dx: -170, dy: 60, hot: true }];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, R = P.G.R; P.time += dt; for (const o of [P.knife, P.hook]) o.visible = false;
    const bl = step === 1 ? seg(t, 0.05, 0.4) : step > 1 ? 1 : 0; for (const m of P.block) { m.visible = bl > 0.02; const s = m.userData.s; m.scale.set(s[0] * bl, s[1] * bl, s[2] * bl); m.position.z = 0.3; }
    const cut = step === 2 ? seg(t, 0.1, 0.26) : step === 3 ? 1 : 0, open = step === 2 ? 0.35 * cut + 0.65 * seg(t, 0.34, 0.5) : cut, inn = step === 2 ? seg(t, 0.58, 0.82) : step === 3 ? 1 : 0;
    P.hole.visible = cut > 0.01; const len = step === 2 ? 0.55 * cut + 0.45 * seg(t, 0.36, 0.48) : 1; P.hole.scale.set(len, Math.max(0.05, open), 1); P.hole.position.x = 14.6 + 6.4 * (1 - len);
    P.can.visible = step === 3 || (step === 2 && t > 0.56); const e = 1 - inn; P.can.position.set(30 * e, 0.9 + 5 * e + 6 * Math.sin(Math.PI * inn) * 0.4, 6 * e); P.can.rotation.z = 0; P.can.scale.setScalar(1);
    const cf = step === 2 ? seg(t, 0.86, 0.96) : 1; P.cuff.scale.set(5.6 * Math.max(0.5, cf), 3.4, 5.2 * Math.max(0.5, cf));
    if (step === 2) {
      if (t > 0.03 && t < 0.34) rodAt(R, P.knife, [mix(20, 13.5, cut), -43 + 1.2 * Math.sin(P.time * 5) * (cut > 0 && cut < 1 ? 1 : 0), 1.0], [95, -10, 60], inOut(t, 0.03, 0.1, 0.28, 0.34));
      if (t > 0.34 && t < 0.58) rodAt(R, P.hook, [11, -43 + 3.2 * open, 1.4], [90, 10, 60], inOut(t, 0.34, 0.38, 0.52, 0.58));
    }
    P.air.visible = step === 0 || (step === 1 && t < 0.1); P.air.update(dt); P.jam.visible = step === 1 && t > 0.2; P.jam.update(dt); P.nu.visible = step === 3 || (step === 2 && t > 0.88); P.nu.update(dt); ctx.viewer.inset = null;
  },
};
