// Mandelentfernung als 3D-Modell: offener Mund von vorn (models/mund), waagerechter Schnitt in Höhe der Mandeln (models/mundq),
// Längsschnitt als Überblick (models/sag). mm: x = links des Patienten, y = oben, z = nach vorn (0 = Mandelebene).
import * as THREE from "three";
import { V, seg, spatula, longScalpel, bipolar, pinch, tonsilForceps, grasp, STEEL } from "./tools.js";
import { modelReady, loadModel, disposeTree } from "./baked.js";
import { mesh, rig, rodAt, inOut, buildSag, wet } from "./nose3d.js";

const SHEEN = { rough: 0.34, coat: 0.7, env: 0.26 };
const PIV = [21, -12.5, 1.5];                              // unterer Pol: um ihn kippt die Mandel beim Ablösen
const dark = (on) => document.body.classList.toggle("dark", on);
const uniforms = (m) => m.material.userData.u;

// Mundsperrer: Spatel liegt auf der Zunge und läuft über die Unterlippe nach außen
function mouthGag() {
  const path = new THREE.CatmullRomCurve3([V(0, -12.4, 9), V(0, -12.8, 17), V(0, -13.8, 27), V(0, -17.2, 38), V(0, -21.2, 48), V(0, -23.8, 58), V(0, -25.6, 68), V(0, -30, 77), V(0, -50, 83)]);
  const N = 80, M = 12, pos = [], idx = [];
  for (let i = 0; i <= N; i++) { const t = i / N, p = path.getPoint(t), w = 9.5 * (1 - 0.1 * t) * Math.sqrt(Math.min(1, t * 9 + 0.05));
    for (let j = 0; j <= M; j++) { const u = j / M * 2 - 1; pos.push(u * w, p.y - 1.6 * u * u, p.z); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, c = a + M + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const G = new THREE.Group(); G.add(new THREE.Mesh(g, STEEL()));
  for (const s of [1, -1]) { const e = Array.from({ length: 41 }, (_, i) => { const k = (i * 2) * (M + 1) + (s > 0 ? M : 0); return V(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); }); G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(e), 80, 0.45, 8), STEEL())); }
  return G;
}
// eine Mandel im Bild: Gruppe mit Drehpunkt am unteren Pol
function tonsil(R, name, s) {
  const piv = new THREE.Group(), m = mesh(name, s > 0 ? "TONL" : "TONR", "B", SHEEN), q = name === "mund" ? [s * PIV[0], PIV[1], PIV[2]] : [s * PIV[0], -PIV[2], -8];
  piv.position.set(...q); m.position.set(-q[0], -q[1], -q[2]); piv.add(m); R.B.add(piv); return { piv, m, q: V(...q) };
}
export const loadMouth = () => Promise.all([loadModel("mund", ["B", "Bill"]), loadModel("mundq", ["A", "B", "Aill", "Bill"]), loadModel("sag", ["A", "B"])]);
export const mouthReady = () => modelReady("mund") && modelReady("mundq") && modelReady("sag");

export const tonsillectomy = {
  id: "tonsillectomy", secs: [8, 10, 34, 12], ready: mouthReady, load: loadMouth,
  setup(ctx) {
    const v = ctx.viewer, P = (ctx.P = { time: 0 });
    P.sag = buildSag(v.scene); P.sag.part("SEPTM", { coat: 0.6 }); P.sag.part("TONS", SHEEN);
    // offener Mund
    const R = (P.R = rig(v.scene, V(0, 16, 0))); P.body = mesh("mund", "B", "B", { ...SHEEN, env: 0.17 }); R.B.add(P.body);
    R.B.add(new THREE.Mesh(new THREE.SphereGeometry(420, 24, 16), new THREE.MeshBasicMaterial({ color: 0x050303, side: THREE.BackSide })));
    P.gag = mouthGag(); R.B.add(P.gag);
    // Punkte auf der Oberfläche suchen (Blick von vorn), damit Schnitt und Instrumente genau aufliegen
    const ray = new THREE.Raycaster(), hit = (m, x, y) => { ray.set(R.at(x, y, 40), V(0, 0, -1)); const h = ray.intersectObject(m, false)[0]; return h ? R.B.worldToLocal(h.point) : V(x, y, 8); };
    P.T = [1, -1].map((s) => {
      const t = tonsil(R, "mund", s); t.s = s; t.bed = mesh("mund", s > 0 ? "BEDL" : "BEDR", "B", { ...SHEEN, side: THREE.DoubleSide }); R.B.add(t.bed); R.W.updateMatrixWorld(true);
      const line = new THREE.CatmullRomCurve3([[13.4, 10.4], [17.6, 4.4], [19.6, -4], [20.1, -11], [19.8, -17.5]].map(([x, y]) => V(s * x, y, 0)));
      t.pts = line.getPoints(26).map((p) => hit(P.body, p.x, p.y)); for (let i = 1; i < t.pts.length - 1; i++) t.pts[i].z = Math.max(t.pts[i].z, (t.pts[i - 1].z + t.pts[i + 1].z) / 2); t.edge = new THREE.CatmullRomCurve3(t.pts);
      t.cut = [new THREE.Mesh(new THREE.TubeGeometry(t.edge, 80, 0.55, 8), wet(0x8c0b14)), new THREE.Mesh(new THREE.TubeGeometry(t.edge, 80, 0.26, 6), wet(0xd8504a))]; t.cut[1].position.z = 0.4; R.B.add(...t.cut);
      t.spots = [[18.6, 3.2], [17.4, -1.6], [18.4, -6.2], [17.2, -10.4]].map(([x, y]) => hit(t.bed, s * x, y)); t.drops = t.spots.map((p) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), wet(0x9a0612)); m.position.copy(p); R.B.add(m); return m; });
      return t;
    });
    P.spark = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfffbe8, transparent: true, opacity: 0.9, toneMapped: false })); R.B.add(P.spark);
    P.tool = tonsilForceps(); P.knife = longScalpel(); P.diss = spatula(0.15, 0.0011); P.bip = bipolar(); P.main = [P.tool, P.knife, P.diss, P.bip];
    // zweites Bild: Schnitt in Höhe der Mandeln, von oben gesehen
    const Q = (P.Q = rig(v.scene, V(0, 17, 0))); P.qm = [mesh("mundq", "A", "A", { coat: 0.45 }), mesh("mundq", "B", "B", SHEEN)]; Q.B.add(...P.qm); P.U = [1, -1].map((s) => tonsil(Q, "mundq", s));
    P.t2 = tonsilForceps(); P.d2 = spatula(0.15, 0.0011); P.sub = [P.t2, P.d2]; for (const o of [...P.main, ...P.sub]) { o.visible = false; v.scene.add(o); }
    const show = (k) => { P.sag.R.W.visible = k === "sag"; R.W.visible = k === "mouth"; Q.W.visible = k === "cut"; for (const o of P.main) o.visible = k === "mouth" && !!o.userData.on; for (const o of P.sub) o.visible = k === "cut" && !!o.userData.on; }; P.show = show;
    const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 1), tg = Q.at(0, -13, 0); cam.position.copy(Q.at(6, -62, 212)); cam.lookAt(tg);
    P.sec = { camera: cam, target: tg, caption: "tonsilSection", background: 0x1d1719, before: () => show("cut"), after: () => show(P.scene) };
  },
  dispose(ctx) { const v = ctx.viewer, P = ctx.P; v.inset = null; dark(false); for (const o of [P.sag.R.W, P.R.W, P.Q.W, ...P.main, ...P.sub]) { v.scene.remove(o); disposeTree(o); } },
  vis: () => new Map([["*", "hide"], ["@bone", "hide"], ["@skin", "hide"], ["@ear", "hide"]]),
  view(ctx, step) {
    const P = ctx.P; if (step === 0) return { target: P.sag.R.at(42, 40, 0), dir: V(-1, 0.06, 0.2), distance: 0.26 };
    const near = step === 2, tg = P.R.at(0, near ? -3.5 : -4, near ? 14 : 22); return { target: tg, dir: V(0, -0.02, 1), distance: near ? 0.128 : 0.158, cut: true, wide: 1.2 };
  },
  labels(ctx, step) {
    const P = ctx.P, S = (x, y, z = 0.2) => P.sag.R.at(x, y, z), A = (x, y, z) => P.R.at(x, y, z), uv = { at: A(0, 1, 9), key: "uvula", dx: -50, dy: -120 };
    if (step === 0) return [{ at: S(50, 54), key: "palate", dx: 60, dy: -190 }, { at: S(46, 30), key: "tongue", dx: 150, dy: 130 }, { at: S(4.4, 43), key: "uvula", dx: -170, dy: -110 }, { at: S(10, 33, -9), key: "tonsil", dx: -190, dy: 10, hot: true }, { at: S(2, 8, -3), key: "throat", dx: -150, dy: 120 }, { at: S(60, 82, -4), key: "nasalCavity", dx: 110, dy: -130 }];
    const at = (i) => () => P.T[i].m.localToWorld(V(P.T[i].s * 12.5, -2, 5));
    if (step === 1) return [uv, { at: at(1), key: "tonsilSwollen", dx: -210, dy: -30, hot: true }, { at: at(0), key: "tonsilSwollen", dx: 210, dy: -30, hot: true }, { at: P.R.B.localToWorld(P.T[1].pts[6].clone()), key: "archFront", dx: -170, dy: -130 }, { at: A(2, -9, -11), key: "throatBack", dx: 150, dy: 160 }];
    const bed = (i) => P.R.B.localToWorld(P.T[i].spots[1].clone());
    if (step === 2) return [uv, { at: A(5, -17, 38), key: "tongueBlade", dx: 200, dy: 110 }, { at: at(0), key: "tonsilGrasp", dx: 210, dy: -60, hot: true, when: [0.02, 0.13] }, { at: P.R.B.localToWorld(P.T[0].pts[8].clone()), key: "archIncision", dx: 210, dy: -60, hot: true, when: [0.13, 0.26] },
      { at: bed(0), key: "tonsilDissect", dx: 210, dy: -60, hot: true, when: [0.26, 0.445] }, { at: at(0), key: "tonsilRemove", dx: 210, dy: -60, hot: true, when: [0.445, 0.52] }, { at: bed(0), key: "bleedStop", dx: 210, dy: -60, hot: true, when: [0.52, 0.6] }, { at: at(1), key: "otherSide", dx: -210, dy: -60, hot: true, when: [0.6, 0.86] }];
    return [uv, { at: bed(1), key: "fibrin", dx: -210, dy: -40, hot: true, when: [0, 0.5] }, { at: bed(1), key: "healed", dx: -210, dy: -40, hot: true, when: [0.5, 2] }, { at: bed(0), key: "woundBed", dx: 210, dy: -40, when: [0, 0.5] }];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, v = ctx.viewer, R = P.R, Q = P.Q, inMouth = step > 0; P.time += dt; P.scene = inMouth ? "mouth" : "sag";
    if (inMouth && !P.wasIn) document.dispatchEvent(new CustomEvent("hno:scope", { detail: { kind: "lamp", title: "lampIntro", sub: "lampIntroSub" } }));
    P.wasIn = inMouth; P.inT = inMouth ? (P.inT || 0) + dt : 0; dark(inMouth);
    for (const o of [...P.main, ...P.sub]) { o.visible = false; o.userData.on = false; }
    const infl = step === 1 ? seg(t, 0.05, 0.6) : step === 2 ? 1 : step === 3 ? 0.5 * (1 - seg(t, 0.05, 0.5)) : 0, swell = step === 1 ? seg(t, 0.1, 0.75) : step === 2 ? 1 : 0, heal = step === 3 ? seg(t, 0.5, 0.85) : 0;
    for (const m of [P.body, ...P.qm]) uniforms(m).uIll.value = infl; P.gag.visible = step === 2; P.spark.visible = false;
    P.T.forEach((o, i) => {
      const s = o.s, u = P.U[i], [a, b] = i ? [0.6, 0.97] : [0.02, 0.6], k = (x) => a + (b - a) * x, tt = (x0, x1) => (step === 3 ? 1 : step === 2 ? seg(t, k(x0), k(x1)) : 0);
      const pull = tt(0.1, 0.2), cut = tt(0.2, 0.38), lift = tt(0.42, 0.72), out = tt(0.73, 0.88), bleed = tt(0.76, 0.82), coag = tt(0.86, 0.98), f = 1 + 0.16 * swell;
      // Mandel im Mund: zur Mitte ziehen, von oben nach unten auslösen, durch die Mundöffnung herausnehmen
      const off = V(-s * (1.6 * pull + 3.2 * lift), 0.6 * lift, 1.2 * pull + 5.5 * lift);
      if (out > 0) off.lerp(V(-s * 8, 5, 34), Math.min(1, out / 0.35)).lerp(V(s * 14, -46, 165), Math.max(0, (out - 0.35) / 0.65));
      o.piv.position.copy(o.q).add(off); o.piv.rotation.set(0.45 * lift, 0, s * (0.05 * pull + 0.5 * lift)); o.piv.scale.setScalar(f); o.piv.visible = out < 0.999; uniforms(o.m).uIll.value = infl; uniforms(o.m).uGain.value = 1 + 0.9 * lift;
      u.piv.position.copy(u.q).add(V(-s * (1.8 * pull + 3.4 * lift) - s * 6 * Math.min(1, out * 3), -1.5 * pull - 6 * lift - 130 * out, 1.5 * lift + 34 * out)); u.piv.rotation.set(0, 0, -s * 0.4 * lift); u.piv.scale.set(f, f, 1); u.piv.visible = out < 0.999; uniforms(u.m).uIll.value = infl;
      // Wundbett: roh, dann weißlicher Belag, dann neue Schleimhaut
      o.bed.visible = (lift > 0.01 || step === 3) && heal < 0.995; o.bed.position.x = s * 1.6 * heal; uniforms(o.bed).uIll.value = step === 3 ? 1 : 0;
      o.cut.forEach((c, j) => { c.visible = cut > 0.01 && (step === 2 || (!j && heal < 0.6)); c.geometry.setDrawRange(0, Math.floor(cut * 80) * (j ? 36 : 48)); }); o.cut[0].scale.setScalar(1); o.cut[0].material.color.setHex(step === 3 ? 0xb8564e : 0x8c0b14);
      o.drops.forEach((m, j) => { const c = Math.max(0, Math.min(1, coag * 4 - j)); m.visible = step === 2 && bleed > 0.03; const r = 0.95 * bleed; m.scale.set(r, r * (1.25 - 0.3 * c), r * (0.7 - 0.45 * c)); m.material.color.setHex(c > 0.5 ? 0x4a261c : 0x9a0612); });
      if (step !== 2 || !(t > k(0) && t < k(1))) return;
      R.W.updateMatrixWorld(true); Q.W.updateMatrixWorld(true);
      const from = (x, y = -78, z = 190) => [s * x, y, z], rod = (m, p, fr, back) => { rodAt(R, m, p.toArray ? p.toArray() : p, fr, back); m.userData.on = true; };
      if (t < k(0.9)) {
        const g = R.B.worldToLocal(o.m.localToWorld(V(s * 12.6, 0.5, 6.4))), h = Q.B.worldToLocal(u.m.localToWorld(V(s * 12.6, -6.2, 0.6))), bk = 60 * (1 - tt(0, 0.08)) + 60 * tt(0.86, 0.9);
        rod(P.tool, g, [g.x + s * 26, g.y - 58, g.z + 165], bk); rodAt(Q, P.t2, h.toArray(), [h.x + s * 20, h.y - 170, h.z + 46], bk); P.t2.userData.on = true; for (const x of [P.tool, P.t2]) grasp(x, t < k(0.08) ? 0 : 1);
      }
      if (t > k(0.16) && t < k(0.42)) rod(P.knife, o.edge.getPoint(Math.max(0.001, cut)).add(V(0, 0, 0.5)), from(52), inOut(t, k(0.16), k(0.2), k(0.38), k(0.42)));
      if (t > k(0.4) && t < k(0.76)) { const y = 5 - 15 * lift, bk = inOut(t, k(0.4), k(0.44), k(0.72), k(0.76)); rod(P.diss, [s * (19 + 0.7 * Math.sin(P.time * 7)), y + 0.6 * Math.sin(P.time * 11), 8 - 3 * lift], from(60), bk); rodAt(Q, P.d2, [s * (22.5 - 1.5 * lift), -7 + 9 * lift + Math.sin(P.time * 7), 0.8], [s * 6, -190, 50], bk); P.d2.userData.on = true; }
      if (t > k(0.84)) { const j = Math.min(3, Math.floor(coag * 4)), p = o.spots[j]; rod(P.bip, p, from(44), inOut(t, k(0.84), k(0.87), k(0.97), k(1))); pinch(P.bip, 0.6 + 0.4 * Math.sin(P.time * 20)); if (coag > 0 && coag < 1 && (coag * 4) % 1 > 0.25) { P.spark.visible = true; P.spark.position.copy(p); P.spark.material.opacity = 0.4 + 0.5 * Math.random(); } }
    });
    P.show(P.scene); v.inset = inMouth && !v.fly && (P.inT > 3.3 || t > 0.06) ? Object.assign(P.sec, { big: step === 2 }) : null;
  },
};
