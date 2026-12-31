// Zwei weitere Eingriffe am Ohrmodell aus ear3d.js: Loch im Trommelfell verschließen (Tympanoplastik)
// und Steigbügel ersetzen (Stapesplastik bei Otosklerose).
import * as THREE from "three";
import { V, clamp01, seg, quatY } from "./tools.js";
import { onDrum, drumNormal, aim, jaw } from "./earscope.js";
import { grommet, earReady, loadEar } from "./ear3d.js";

const mix = (a, b, t) => a + (b - a) * t, YA = V(0, 1, 0);
const DN = V(1, 0.2, 0).normalize(), YR = V(-DN.y, DN.x, 0), DC = V(26.7, 0, 0);
const toRig = (p) => { const q = p.clone().sub(DC); return V(q.z, q.dot(YR), -q.dot(DN)).multiplyScalar(0.001); };   // Block-mm in Rig-Meter
const away = (t, t0, t1, t2, t3) => 0.034 * (1 - seg(t, t0, t1)) + 0.034 * seg(t, t2, t3);

function base(ctx, step, dt) {                              // alles, was beide Eingriffe nicht brauchen, ausblenden
  const P = ctx.P, E = P.E; P.time += dt; for (const o of Object.values(E.tools)) o.visible = false;
  E.tube.visible = E.drop.visible = P.air.visible = false; P.air.update(dt); E.fluid.set(-99, P.time); E.swell.userData.set(0); E.scope.userData.amber.value = 0;
  E.U.uTime.value = P.time; E.U.uAmt.value = 0; E.U.uSlit.value.set(0, 0, 0, 0);
}
function hear(ctx, dt, sound, drum, chain, col) {           // Schallwellen, Schwingung der Kette und Leuchten der Hörschnecke
  const P = ctx.P, E = P.E, s = Math.sin(P.time * 20); P.sound.strength = sound; P.sound.col.setHex(col); P.sound.update(dt);
  E.surf.position.z = -0.00013 * drum * s; E.bones.forEach((b, i) => b.position.set(0.16 * [1, 0.85, 0.7][i] * chain[i] * s, 0, 0));
  const g = chain[2] * sound * (0.5 + 0.5 * Math.sin(P.time * 4)); E.mI.emissive.setRGB(1 - 0.22 * g, 1 - 0.04 * g, 1 + 0.22 * g);
}

// ---- Trommelfell verschließen ---------------------------------------------------------------------------------------------
const HQ = [0.00105, -0.00185], HR = 1.25, GR = 0.0019;
function graft() {                                          // dünnes Häutchen (Faszie), das sich falten und unter das Loch legen lässt
  const R = 22, S = 64, pos = new Float32Array((R + 1) * (S + 1) * 3), col = [], idx = [], g = new THREE.BufferGeometry(), c = new THREE.Color();
  for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const a = j / S * 6.2832, fib = 0.5 + 0.5 * Math.sin(i / R * Math.cos(a) * 26 + 2 * Math.sin(i / R * Math.sin(a) * 5)); c.setRGB(0.62 + 0.08 * fib, 0.46 + 0.10 * fib, 0.36 + 0.10 * fib); col.push(c.r, c.g, c.b); }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const k = i * (S + 1) + j; idx.push(k, k + S + 1, k + 1, k + 1, k + S + 1, k + S + 2); }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3, envMapIntensity: 0.35, side: THREE.DoubleSide })); m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
  const n = drumNormal(HQ[0], HQ[1]), u = V(1, 0, 0).addScaledVector(n, -n.x).normalize(), v = n.clone().cross(u);
  m.userData.set = (at, fold, seat) => {                    // at: Mitte, fold: 0 flach … 1 eingerollt, seat: 1 = liegt innen am Trommelfell an
    for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const a = j / S * 6.2832, r = GR * i / R * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5)), x = r * Math.cos(a), y = r * Math.sin(a), k = fold * 1250, o = (i * (S + 1) + j) * 3;
      const cx = k > 1 ? Math.sin(x * k) / k : x, cz = k > 1 ? (1 - Math.cos(x * k)) / k : 0, p = at.clone().addScaledVector(u, cx).addScaledVector(v, y).addScaledVector(n, cz);
      if (seat > 0) { let X = HQ[0] + x, Y = HQ[1] + y; const l = Math.hypot(X, Y); if (l > 0.0040) { X *= 0.0040 / l; Y *= 0.0040 / l; } p.lerp(onDrum(X, Y, -0.00013), seat); }
      pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z; }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
  return m;
}
export const tympanoplasty = {
  id: "tympanoplasty", sided: true, secs: [10, 11, 28, 12], ready: earReady, load: loadEar,
  setup(ctx) { grommet.setup(ctx); const P = ctx.P, E = P.E; E.U.uQ.value.set(HQ[0] * 1000, HQ[1] * 1000); P.Q = onDrum(HQ[0], HQ[1]); P.n = drumNormal(HQ[0], HQ[1]); P.graft = graft(); E.surf.add(P.graft); },
  dispose: grommet.dispose, vis: grommet.vis,
  view(ctx, step) { const E = ctx.P.E; return step === 0 ? grommet.view(ctx, 0) : step === 2 ? grommet.view(ctx, 2) : { target: E.P(27.5, 0, 0), dir: E.D(-0.45, 0.13, 1), distance: 0.085 }; },
  labels(ctx, step) {
    const E = ctx.P.E, P = E.P, x = (px) => (ctx.side === "L" ? -px : px), q = E.rig(ctx.P.Q), dl = E.rig(V(0.0014, 0.0030, -0.0004));
    if (step === 0) return grommet.labels(ctx, 0);
    if (step === 1) return [{ at: q, key: "drumHole", dx: x(-120), dy: 150, hot: true }, { at: dl, key: "eardrum", dx: x(-110), dy: -120 }, { at: P(27.9, 6.0, 0), key: "ossicles", dx: x(40), dy: -160 }, { at: P(33.5, -1.2, 6.6), key: "cochlea", dx: x(150), dy: -60 }];
    if (step === 2) return [{ at: q, key: "edgeFresh", dx: x(160), dy: 110, hot: true, when: [0.04, 0.3] }, { at: q, key: "graftIn", dx: x(160), dy: 110, hot: true, when: [0.33, 0.68] }, { at: q, key: "graftUnder", dx: x(160), dy: 110, hot: true, when: [0.68, 2] },
      { at: E.rig(V(-0.0029, 0.0008, -0.0004)), key: "eardrum", dx: x(-150), dy: -30 }, { at: E.rig(V(-0.0004, 0.0016, -0.0009)), key: "malleusHandle", dx: x(50), dy: -190 }];
    return [{ at: q, key: "drumClosed", dx: x(-120), dy: 150, hot: true }, { at: P(27.9, 6.0, 0), key: "ossicles", dx: x(40), dy: -160 }, { at: P(33.5, -1.2, 6.6), key: "cochlea", dx: x(150), dy: -60 }];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, E = P.E, T = E.tools, v = ctx.viewer, n = P.n; base(ctx, step, dt);
    const heal = step === 3 ? seg(t, 0.08, 0.55) : 0, hole = step === 1 ? HR * (0.25 + 0.75 * seg(t, 0.02, 0.3)) : step === 2 ? HR + 0.08 * seg(t, 0.08, 0.28) : step === 3 ? HR * (1 - heal) : 0;
    E.U.uHole.value = hole > 0.03 ? hole : 0; E.U.uHeal.value = heal; E.reflex.visible = step === 0; E.reflex.material.opacity = 0.62; E.surf.scale.z = 1;
    const G = P.graft; G.visible = (step === 2 && t > 0.33) || (step === 3 && heal < 0.98);
    if (step === 3) G.userData.set(P.Q, 0, 1);
    if (step === 2) {
      if (t > 0.03 && t < 0.32) {                            // Rand rundum anfrischen
        T.needle.visible = true; const a = 0.6 + 6.0 * clamp01((t - 0.09) / 0.17), r = hole * 0.001, w = 0.00006 * Math.sin(P.time * 9);
        aim(T.needle, onDrum(HQ[0] + Math.cos(a) * (r + w), HQ[1] + Math.sin(a) * (r + w), 0.00005), P.TD, away(t, 0.03, 0.09, 0.26, 0.32), "z", V(-Math.cos(a), -Math.sin(a), 0));
      }
      if (t >= 0.33) {
        const come = seg(t, 0.33, 0.46), dip = seg(t, 0.48, 0.58), un = seg(t, 0.58, 0.68), at = P.Q.clone().addScaledVector(P.TD, 0.034 * (1 - come)).addScaledVector(n, mix(0.0017, -0.00062, dip));
        G.userData.set(at, 0.92 * (1 - un), seg(t, 0.62, 0.86));
        if (t < 0.74) { T.forceps.visible = true; const open = seg(t, 0.6, 0.64), hold = at.clone().addScaledVector(n, 0.00012 + 0.0004 * open); aim(T.forceps, V(0, 0, 0), P.FD, 0, "x", E.tx); T.forceps.position.copy(hold).sub(V(0, -0.00076, -0.00044).applyQuaternion(T.forceps.quaternion)).addScaledVector(P.FD, 0.036 * seg(t, 0.66, 0.74)); jaw(T.forceps, 0.05 + 0.8 * open); }
        if (t >= 0.72 && t < 0.97) { T.needle.visible = true; const a = 2.4 + 5.2 * clamp01((t - 0.78) / 0.12); aim(T.needle, onDrum(HQ[0] + Math.cos(a) * 0.0009, HQ[1] + Math.sin(a) * 0.0009, 0.00002), P.TD, away(t, 0.72, 0.78, 0.91, 0.97), "z", V(Math.cos(a), Math.sin(a), 0)); }
      }
    }
    const micro = step === 2; if (micro && P.shown !== step) document.dispatchEvent(new Event("hno:scope"));
    P.shown = step; P.microT = micro ? (P.microT || 0) + dt : 0; P.micro(micro); document.body.classList.toggle("dark", micro);
    v.inset = micro ? (P.microT > 3.3 || t > 0.08 ? P.profile : null) : (v.fly ? v.inset : P.scopeInset);
    const loss = step === 1 ? seg(t, 0.1, 0.35) : step === 3 ? 1 - heal : 0, k = 1 - 0.75 * loss; P.drain.visible = !micro; P.drain.update(dt);
    hear(ctx, dt, micro ? 0 : 1 - 0.4 * loss, k, [k, k, k], loss > 0.5 ? 0xd9705a : 0x5b9fe8);
  },
};

// ---- Steigbügel ersetzen ----------------------------------------------------------------------------------------------------
const HOOK = V(29.5, 2.0, -2.15), FOOT = V(33.0, 1.3, -1.0);
function split(g, x0) {                                     // Netz an der Ebene x = x0 in Bogen und Fußplatte teilen
  const p = g.attributes.position, I = g.index.array, A = [], B = []; for (let i = 0; i < I.length; i += 3) ((p.getX(I[i]) + p.getX(I[i + 1]) + p.getX(I[i + 2])) / 3 < x0 ? A : B).push(I[i], I[i + 1], I[i + 2]);
  return [A, B].map((ix) => { const h = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) h.setAttribute(k, g.attributes[k].clone()); h.setIndex(ix); return h; });
}
function piston() {                                         // Prothese: Titanöse um den langen Ambossfortsatz, Stempel in die Fußplatte. Ursprung an der Öse
  const G = new THREE.Group(), ti = new THREE.MeshPhysicalMaterial({ color: 0xd7dce2, metalness: 1, roughness: 0.22, envMapIntensity: 1.5 }), wh = new THREE.MeshPhysicalMaterial({ color: 0xf6f7f4, roughness: 0.3, clearcoat: 0.8, envMapIntensity: 0.6 });
  const ax = FOOT.clone().sub(HOOK), L = ax.length(), loop = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.11, 14, 48, 5.6), ti); loop.rotation.set(Math.PI / 2, 0, 0.35); G.add(loop);
  const d = ax.clone().normalize(), rod = (r, a, b, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, b - a, 24), m); c.quaternion.copy(quatY(d)); c.position.copy(d).multiplyScalar((a + b) / 2); G.add(c); }; rod(0.11, 0.6, 1.7, ti); rod(0.30, 1.55, L + 0.35, wh); rod(0.34, 1.5, 1.72, ti);
  return G;
}
export const stapes = {
  id: "stapes", sided: true, secs: [10, 11, 30, 12], ready: earReady, load: loadEar,
  setup(ctx) {
    grommet.setup(ctx); const P = ctx.P, E = P.E, S = E.bones[2], [a, b] = split(S.geometry, 32.35); P.arch = new THREE.Mesh(a, S.material); P.foot = new THREE.Mesh(b, S.material); for (const m of [P.arch, P.foot]) { m.material.side = THREE.DoubleSide; S.parent.add(m); }
    P.pist = piston(); E.B.add(P.pist);
    const bone = new THREE.MeshPhysicalMaterial({ color: 0xe9d3a4, roughness: 0.65, clearcoat: 0.25, envMapIntensity: 0.3 }), red = bone.clone(); red.color.setHex(0xdf9d7a); P.lumps = new THREE.Group(); E.B.add(P.lumps);
    for (let i = 0; i < 16; i++) { const f = i / 16 * 6.2832, g = new THREE.SphereGeometry(0.34 + 0.13 * ((i * 0.618) % 1), 20, 14), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const w = 1 + 0.12 * Math.sin(q.getX(k) * 13 + i) * Math.sin(q.getY(k) * 11 + i * 2) + 0.08 * Math.sin(q.getZ(k) * 15); q.setXYZ(k, q.getX(k) * w, q.getY(k) * w, q.getZ(k) * w); } g.computeVertexNormals(); const m = new THREE.Mesh(g, i % 3 ? bone : red); m.position.set(32.85 + 0.12 * Math.sin(i * 2.3), 1.3 + 0.86 * Math.sin(f), -1.0 + 1.38 * Math.cos(f)); P.lumps.add(m); }
    P.hole = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 16), new THREE.MeshBasicMaterial({ color: 0x2a0d0b })); P.hole.position.copy(FOOT).add(V(-0.30, 0, 0)); P.hole.scale.x = 0.35; E.B.add(P.hole);
    P.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 10), new THREE.MeshBasicMaterial({ color: 0x57ff8a, transparent: true, opacity: 0.75, toneMapped: false })); E.B.add(P.beam);
    P.spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.air.items[0].material.map, color: 0xaaffc4, transparent: true, depthTest: false, toneMapped: false })); P.spark.renderOrder = 30; E.B.add(P.spark);
    P.rest = E.drum.geometry.attributes.position.array.slice(); P.flapAt = 0;
    P.flap = (k) => { if (Math.abs(k - P.flapAt) < 0.004) return; P.flapAt = k; const a = E.drum.geometry.attributes.position, r = P.rest, h = -0.00075, th = 2.0 * k; for (let i = 0; i < a.count; i++) { const X = r[i * 3], Y = r[i * 3 + 1], Z = r[i * 3 + 2]; if (X < h) { const d = h - X, f = th * clamp01(d / 0.0009), s = d * 1; a.setXYZ(i, h - s * Math.cos(f), Y, Z + s * Math.sin(f)); } else a.setXYZ(i, X, Y, Z); } a.needsUpdate = true; E.drum.geometry.computeVertexNormals(); };
  },
  dispose: grommet.dispose, vis: grommet.vis,
  view(ctx, step) { const E = ctx.P.E; return step === 0 ? grommet.view(ctx, 0) : step === 1 ? { target: E.P(30.5, 1.8, 0), dir: E.D(-0.25, 0.16, 1), distance: 0.05 } : step === 2 ? { target: E.P(30.6, 1.5, -0.5), dir: E.D(-0.2, 0.2, 1), distance: 0.028 } : { target: E.P(29, 0.8, 0), dir: E.D(-0.25, 0.14, 1), distance: 0.075 }; },
  labels(ctx, step) {
    const E = ctx.P.E, P = E.P, x = (px) => (ctx.side === "L" ? -px : px), st = P(31.4, 1.1, -0.6), f = P(32.9, 1.4, 0);
    if (step === 0) return grommet.labels(ctx, 0);
    const anvil = { at: P(28.9, 4.6, -1.4), key: "incus", dx: x(60), dy: -150 };
    if (step === 1) return [{ at: st, key: "stapesBone", dx: x(-60), dy: 170, hot: true }, { at: f, key: "stapesFixed", dx: x(170), dy: 110, hot: true, when: [0.3, 2] }, anvil, { at: E.rig(V(0.0012, 0.0030, -0.0004)), key: "eardrum", dx: x(-150), dy: -90 }];
    if (step === 2) return [{ at: E.rig(V(-0.0009, 0.001, 0.0008)), key: "drumFold", dx: x(-130), dy: 150, hot: true, when: [0.02, 0.18] }, { at: st, key: "stapesOut", dx: x(60), dy: 180, hot: true, when: [0.18, 0.42] }, { at: f, key: "footHole", dx: x(140), dy: 140, hot: true, when: [0.42, 0.58] }, { at: P(31.3, 1.6, -1.5), key: "pistonIn", dx: x(60), dy: 180, hot: true, when: [0.58, 2] }, anvil];
    return [{ at: P(31.3, 1.6, -1.5), key: "piston", dx: x(40), dy: 170, hot: true }, anvil, { at: P(33.5, -1.2, 6.6), key: "cochlea", dx: x(150), dy: 20 }, { at: E.rig(V(0.0012, 0.0030, -0.0004)), key: "eardrum", dx: x(-130), dy: -110 }];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, E = P.E, T = E.tools; base(ctx, step, dt); P.micro(false); ctx.viewer.inset = null; E.U.uHole.value = E.U.uHeal.value = 0; E.surf.scale.z = 1;
    const grow = step === 0 ? 0 : step === 1 ? seg(t, 0.08, 0.4) : 1, op = step === 2, done = step === 3; P.lumps.visible = grow > 0.02; P.lumps.children.forEach((m, i) => m.scale.setScalar(Math.max(0.01, clamp01(grow * 1.6 - (i % 5) * 0.12))));
    P.flap(op ? seg(t, 0.03, 0.14) * (1 - seg(t, 0.92, 0.99)) : 0); E.reflex.visible = !op; E.reflex.material.opacity = 0.62;
    const whole = !op && !done; E.bones[2].visible = whole; P.foot.visible = !whole; P.arch.visible = op && t < 0.41; P.beam.visible = P.spark.visible = false; P.hole.visible = done || (op && t > 0.5);
    P.pist.visible = done || (op && t > 0.6); P.pist.position.copy(HOOK); P.arch.position.set(0, 0, 0); P.arch.rotation.set(0, 0, 0);
    const out = toRigDir(P.TD);
    const hold = (p, o, open) => { T.forceps.visible = true; aim(T.forceps, V(0, 0, 0), P.FD, 0, "x", E.tx); T.forceps.position.copy(toRig(p)).sub(V(0, -0.00076, -0.00044).applyQuaternion(T.forceps.quaternion)).addScaledVector(P.FD, o); jaw(T.forceps, open); };
    if (op) {
      const G = V(31.2, 1.15, -1.3);
      if (t > 0.16 && t < 0.42) { const lift = seg(t, 0.29, 0.41), wig = t > 0.25 && t < 0.3 ? 0.08 * Math.sin(P.time * 16) : 0, off = out.clone().multiplyScalar(34 * lift); off.y += wig + 0.9 * Math.sin(Math.PI * clamp01(lift * 3)); off.z += 2.2 * clamp01(lift * 5); P.arch.position.copy(off); hold(G.clone().add(off), 0.034 * (1 - seg(t, 0.16, 0.23)), 0.75 - 0.6 * seg(t, 0.23, 0.26)); }
      if (t > 0.44 && t < 0.56) { const a = FOOT.clone().add(V(-0.3, 0, 0)), b = a.clone().addScaledVector(out, 32), d = b.clone().sub(a); P.beam.visible = P.spark.visible = Math.sin(P.time * 22) > -0.5; P.beam.position.copy(a).addScaledVector(d, 0.5); P.beam.scale.y = d.length(); P.beam.quaternion.setFromUnitVectors(YA, d.normalize()); P.spark.position.copy(a); P.spark.scale.setScalar(1.6 + 0.4 * Math.sin(P.time * 40)); P.hole.visible = t > 0.47; P.hole.scale.set(0.35, 1, 1).multiplyScalar(seg(t, 0.47, 0.55) + 0.05); } else P.hole.scale.set(0.35, 1, 1);
      if (t > 0.6 && t < 0.92) { const c = seg(t, 0.6, 0.76), off = out.clone().multiplyScalar(34 * (1 - c)); off.z += 1.6 * (1 - seg(t, 0.72, 0.8)); P.pist.position.add(off); hold(HOOK.clone().add(V(0.9, -0.2, 0.3)).add(off), 0.034 * seg(t, 0.85, 0.92), 0.12 + 0.6 * seg(t, 0.81, 0.84)); }
    } else P.hole.scale.set(0.35, 1, 1);
    const loss = step === 1 ? seg(t, 0.15, 0.45) : 0, k = op ? 0 : 1; P.drain.visible = false; P.drain.update(dt);
    hear(ctx, dt, k, k * (1 - 0.4 * loss), [k * (1 - 0.6 * loss), k * (1 - 0.75 * loss), k * (1 - loss)], loss > 0.5 ? 0xd9705a : 0x5b9fe8); P.pist.position.x += done ? 0.14 * Math.sin(P.time * 20) : 0;
  },
};
function toRigDir(d) { return V(0, 0, 0).addScaledVector(V(0, 0, 1), d.x).addScaledVector(YR, d.y).addScaledVector(DN, -d.z).normalize(); }   // Rig-Richtung im Block
