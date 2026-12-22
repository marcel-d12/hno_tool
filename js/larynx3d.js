// Kehlkopf als 3D-Modell: Blick von oben durch das Laryngoskop (models/lar), Schnitt von vorn (models/larc), Längsschnitt (models/sag).
// mm: x = links des Patienten, y = oben (0 = Stimmlippen), z = nach vorn. Stimmlippen drehen sich um ihren vorderen Ansatz.
import * as THREE from "three";
import { V, ease, seg, forceps, grip, microScissors, snip, placeRod } from "./tools.js";
import { modelReady, loadModel, disposeTree } from "./baked.js";
import { mesh, rig, rodAt, inOut, eyeRing, wet, lump, buildSag } from "./nose3d.js";
import { Stream } from "./ear3d.js";

const ZA = 9.3, OPEN = 0.30, REST = 0.17, PZ = 2.2, MM = 0.001;
const dark = (on) => document.body.classList.toggle("dark", on);
function folds(R, name) {
  const mk = (k, s) => { const g = new THREE.Group(), m = mesh(name, k, "B", { rough: 0.3, coat: 0.8, env: 0.35 }); g.position.z = ZA; m.position.z = -ZA; g.add(m); R.B.add(g); g.userData.s = s; return g; };
  return [mk("VFL", 1), mk("VFR", -1)];
}
const PIN = () => new THREE.MeshPhysicalMaterial({ color: 0xdfeaf0, roughness: 0.18, clearcoat: 1, transparent: true, opacity: 0.62, envMapIntensity: 0.9, side: THREE.DoubleSide });
function breathingTube() {
  const G = new THREE.Group(), path = new THREE.CatmullRomCurve3([V(0, -40, -3), V(0, -12, -4), V(0, 2, -5.4), V(0, 16, -8.2), V(0, 44, -13)]);
  G.add(new THREE.Mesh(new THREE.TubeGeometry(path, 60, 2.7, 36), PIN()), new THREE.Mesh(new THREE.TubeGeometry(path, 60, 2.1, 30), new THREE.MeshPhysicalMaterial({ color: 0xb9c7cf, roughness: 0.4, side: THREE.BackSide })));
  const l = new THREE.CatmullRomCurve3(path.getPoints(30).map((p) => p.clone().add(V(0.7, 0, 2.62)))); G.add(new THREE.Mesh(new THREE.TubeGeometry(l, 60, 0.22, 8), new THREE.MeshBasicMaterial({ color: 0x3a6fb5, toneMapped: false }))); return G;
}
export const loadLarynx = () => Promise.all([loadModel("lar", ["B"]), loadModel("larc", ["A", "B"]), loadModel("sag", ["A", "B"])]);
export const larynxReady = () => modelReady("lar") && modelReady("larc") && modelReady("sag");

export const vocal = {
  id: "vocal", secs: [10, 13, 34, 12], ready: larynxReady, load: loadLarynx,
  setup(ctx) {
    const v = ctx.viewer, P = (ctx.P = { time: 0 }); P.sag = buildSag(v.scene); P.sept = P.sag.part("SEPTM", { coat: 0.6 }); P.tons = P.sag.part("TONS");
    P.air = new Stream(P.sag.R.B, [V(106, 60, -4), V(92, 72, -4), V(60, 80, -4), V(30, 78, -3), V(8, 72, -2), V(1, 50, -2), V(2, 25, -2), V(4, 5, -2), V(7, -10, -1.5), V(6.5, -18, -1), V(4, -30, -2), V(2, -52, -2)], 26, 0x3f9bf0, 2.6); P.air.speed = 0.12;
    // Blick von oben
    const T = (P.T = rig(v.scene, V(0, 14, 0), new THREE.Matrix4().makeBasis(V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0)))); P.body = mesh("lar", "B", "B", { rough: 0.36, coat: 0.7, env: 0.22 }); T.B.add(P.body); P.f = folds(T, "lar");
    // Schnitt von vorn
    const C = (P.C = rig(v.scene, V(0, 15, 0))); C.B.add(mesh("larc", "A", "A"), mesh("larc", "B", "B", { coat: 0.55 })); P.g = folds(C, "larc");
    P.pol = [[T, P.f[1], "lar"], [C, P.g[1], "larc"]].map(([R, g, n]) => { const o = new THREE.Group(), m = mesh(n, "POLYP", "B", { rough: 0.2, coat: 1, env: 0.4 }); o.position.set(0.75, 0.15, (n === "lar" ? PZ : 1.0) - ZA); o.add(m); g.add(o);
      const raw = new THREE.Mesh(lump(0.62, 3, [0.35, 0.7, 1.5]), wet(0xa3262a)); raw.position.set(-0.45, 0.1, (n === "lar" ? PZ : 0.8) - ZA); g.add(raw); return { o, m, raw }; });
    P.tube = [T, C].map((R) => { const t = breathingTube(); R.B.add(t); return t; });
    P.down = new Stream(C.B, [V(0, 24, -2), V(0, 8, -2), V(0, 0, -1.5), V(0, -10, -2), V(0, -34, -2)], 9, 0x3f9bf0, 1.5); P.down.speed = 0.25;
    P.ring = eyeRing(v.scene); P.fc = forceps(0.2, 0.0007, 0.0048); P.sc = microScissors(); P.f2 = forceps(0.2, 0.0006, 0.0048); P.s2 = microScissors(); for (const o of [P.fc, P.sc, P.f2, P.s2]) { o.visible = false; v.scene.add(o); }
    const show = (k) => { P.sag.R.W.visible = k === "sag"; T.W.visible = k === "top"; C.W.visible = k === "cut"; P.ring.m.visible = false; for (const o of [P.fc, P.sc]) o.visible = k === "top" && !!o.userData.on; for (const o of [P.f2, P.s2]) o.visible = k === "cut" && !!o.userData.on; }; P.show = show;
    { const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 1), tg = C.at(0, -1, 0); cam.position.copy(C.at(9, 16, 74)); cam.lookAt(tg); P.sec = { camera: cam, target: tg, caption: "foldSection", background: 0x1d1719, before: () => show("cut"), after: () => show(P.main) }; }
    { const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 1), tg = T.at(0, 0, 0.5); cam.position.copy(T.at(0, 66, -3)); cam.lookAt(tg); P.top = { camera: cam, target: tg, caption: "endoView", background: 0x0a0405, before: () => show("top"), after: () => show(P.main) }; }
  },
  dispose(ctx) { const v = ctx.viewer, P = ctx.P; v.inset = null; dark(false); for (const o of [P.sag.R.W, P.T.W, P.C.W, P.ring.m, P.fc, P.sc, P.f2, P.s2]) { v.scene.remove(o); disposeTree(o); } },
  vis: () => new Map([["*", "hide"], ["@bone", "hide"], ["@skin", "hide"], ["@ear", "hide"]]),
  view(ctx, step) {
    const P = ctx.P;
    if (step === 0) return { target: P.sag.R.at(26, 4, 0), dir: V(-1, 0.10, 0.22), distance: 0.235 };
    const tg = P.T.at(0, 2, step === 2 ? 0.2 : 0.8), p = P.T.at(0, step === 2 ? 72 : 84, -4); return { target: tg, dir: p.sub(tg), distance: step === 2 ? 0.068 : 0.082, cut: true };
  },
  labels(ctx, step) {
    const P = ctx.P, S = (x, y, z = 0.2) => P.sag.R.at(x, y, z), T = (x, y, z) => P.T.at(x, y, z);
    if (step === 0) return [{ at: S(9.6, 13), key: "epiglottis", dx: 190, dy: -130 }, { at: S(8, -17.8, -1), key: "vocalFold", dx: -190, dy: -30, hot: true }, { at: S(3, -44, -4), key: "trachea", dx: -170, dy: 20 }, { at: S(44, 30), key: "tongue", dx: 90, dy: -190 }, { at: S(20, -17), key: "larynx", dx: 190, dy: 50 }];
    const fold = { at: T(1.4, 1.2, 1), key: "vocalFold", dx: -190, dy: -90 }, fal = { at: T(6.2, 6.5, 1), key: "falseFold", dx: -200, dy: 60 }, pol = () => P.pol[0].o.getWorldPosition(V(0, 0, 0));
    if (step === 1) return [fold, fal, { at: pol, key: "polyp", dx: 190, dy: -80, hot: true, when: [0.2, 2] }, { at: T(0, 0, -3), key: "gap", dx: 180, dy: 170, hot: true, when: [0.5, 2] }, { at: T(0, 24, 13), key: "epiglottis", dx: 120, dy: -110 }];
    if (step === 2) return [fold, { at: T(0, 6, -5.5), key: "breathTube", dx: -170, dy: 130 }, { at: pol, key: "polypGrasp", dx: 190, dy: -90, hot: true, when: [0.06, 0.3] }, { at: T(-1.6, 1, PZ), key: "polypCut", dx: 190, dy: -90, hot: true, when: [0.3, 0.6] }, { at: T(-1.9, 1, PZ), key: "foldSmooth", dx: 190, dy: -90, hot: true, when: [0.68, 2] }];
    return [fold, fal, { at: T(-1.4, 1, PZ), key: "foldSmooth", dx: 190, dy: -80, hot: true }, { at: T(0, 24, 13), key: "epiglottis", dx: 120, dy: -110 }];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, v = ctx.viewer; P.time += dt; const top = step > 0; P.main = top ? "top" : "sag";
    if (top && P.shown !== step && (step === 1 || step === 2 || !P.wasTop)) document.dispatchEvent(new CustomEvent("hno:scope", { detail: step === 2 ? { kind: "micro", title: "scopeIntro", sub: "laryngoIntroSub" } : { kind: "endo", title: "endoIntro", sub: "endoIntroSub" } }));
    P.shown = step; P.wasTop = top; P.topT = top ? (P.topT || 0) + dt : 0; dark(top);
    // Atmen (offen) und Sprechen (geschlossen, schwingend)
    const c = (P.time % 6) / 6, open = c < 0.42 ? 1 : c < 0.52 ? 1 - ease((c - 0.42) / 0.1) : c < 0.9 ? 0 : ease((c - 0.9) / 0.1);
    const has = step === 1 ? seg(t, 0.06, 0.45) : step === 2 ? 1 : 0, shut = 0.004 + 0.055 * has; let ang = shut + (OPEN - shut) * open; const talk = open < 0.05 && step !== 2;
    if (step === 2) ang = REST;
    const w = (i) => ang + (talk ? 0.012 * Math.max(0, Math.sin(P.time * 46 + i * 0.5)) * (i && has ? 0.5 : 1) : 0);
    P.f.forEach((g, i) => { g.rotation.y = -g.userData.s * w(i); }); P.g.forEach((g, i) => { g.position.x = g.userData.s * ZA * Math.tan(w(i)); });
    for (const o of [P.fc, P.sc, P.f2, P.s2]) { o.visible = false; o.userData.on = false; }
    // Polyp: fassen, anspannen, an der Basis abschneiden, herausnehmen
    const pull = step === 2 ? seg(t, 0.2, 0.3) : 0, out = step === 2 ? seg(t, 0.58, 0.7) : 0, k = has, gone = step === 2 && t > 0.7;
    P.pol.forEach(({ o, m, raw }, i) => { o.visible = k > 0.03 && !gone; o.scale.setScalar(Math.max(0.02, k)); m.position.set(0.7 * pull + 3 * out, 0.4 * pull + 48 * out, -1 * pull - 16 * out); const q = step === 2 ? seg(t, 0.46, 0.58) * (1 - 0.55 * seg(t, 0.75, 1)) : step === 3 ? 0.45 * (1 - seg(t, 0.1, 0.6)) : 0; raw.visible = q > 0.02; raw.scale.set(q, q, q); });
    P.tube.forEach((o) => { o.visible = step === 2; });
    if (step === 2) for (const [R, i, fc, sc, z] of [[P.T, 0, P.fc, P.sc, PZ], [P.C, 1, P.f2, P.s2, 1.0]]) {
      const f = i ? P.g[1] : P.f[1]; f.updateMatrixWorld(true); const base = R.B.worldToLocal(P.pol[i].o.getWorldPosition(V(0, 0, 0))), tp = [base.x + 0.9 + 0.7 * pull + 3 * out, base.y + 0.9 + 0.4 * pull + 48 * out, base.z - 0.3 - pull - 16 * out], F1 = [9, 170, -26], F2 = [-22, 170, -14];
      if (t > 0.05 && t < 0.72) { rodAt(R, fc, tp, F1, 55 * (1 - seg(t, 0.05, 0.15))); grip(fc, t < 0.15 ? 0.9 : 0.9 - 0.65 * seg(t, 0.15, 0.2)); fc.userData.on = true; }
      if (t > 0.28 && t < 0.64) { rodAt(R, sc, [base.x - 1.15, base.y + 0.7, base.z + 1.4 - 2.0 * seg(t, 0.38, 0.56)], F2, inOut(t, 0.28, 0.36, 0.57, 0.64)); snip(sc, t > 0.36 && t < 0.57 ? 0.5 + 0.5 * Math.sin(P.time * 6) : 0.4); sc.userData.on = true; }
    }
    P.air.visible = !top; P.air.update(dt); P.down.visible = top && step !== 2 && open > 0.5; P.down.update(dt);
    P.show(P.main); if (top) P.ring.follow(v.camera, 0.47);
    v.inset = v.fly ? (top ? null : v.inset === P.top ? v.inset : null) : !top ? P.top : P.topT > 3.3 || t > 0.08 ? Object.assign(P.sec, { big: step === 2 }) : null;
  },
};
