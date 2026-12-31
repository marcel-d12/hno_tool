// Das Ohr als aufgeschnittenes 3D-Modell und das Paukenröhrchen daran.
// models/ear/ wird von scripts/ear/ erzeugt: Ohrblock (Ohrmuschel, Gehörgang, Schläfenbein, Paukenhöhle, Ohrtrompete),
// Gehörknöchelchen und Innenohr mit eingerechnetem Licht, dazu das Trommelfell wie im Otoskop.
// Zwei Koordinatensysteme:
//   Block (mm): x nach innen, y oben, z nach vorn, immer als rechtes Ohr. Das linke Ohr ist dasselbe, gespiegelt.
//   Rig (m): Ursprung Trommelfellmitte, +z aus dem Gehörgang heraus, +y oben, +x vorn (siehe earscope.js).
import * as THREE from "three";
import { DRUM_R, drumDepth, onDrum, drumNormal, grommetTube, myringotome, earSuction, alligator, seatNeedle, aim, jaw } from "./earscope.js";
import { earFrame } from "./extras.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const seg = (t, a, b) => ease(clamp01((t - a) / (b - a)));
const quatY = (dir) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
const SL = 0.00105;                                       // halbe Schnittlänge
const MM = 0.001, TEX = 0.0105;                          // Kantenlänge der Trommelfell-Bilder
const DN = V(1, 0.2, 0).normalize(), YR = V(-DN.y, DN.x, 0), DC = V(26.7, 0, 0);

// ---- Laden ------------------------------------------------------------------------------------------------------
let data = null, pending = null;
export const earReady = () => !!data;
export function loadEar(url = "./models/ear/") {
  if (pending) return pending;
  const tl = new THREE.TextureLoader();
  const tex = (n) => tl.loadAsync(url + n + ".jpg").then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const names = ["earA", "earB", "earC", "drum_healthy", "drum_effusion", "drum_behind", "canalskin"];
  pending = Promise.all([fetch(url + "ear.json").then((r) => { if (!r.ok) throw new Error("ear.json"); return r.json(); }), ...names.map(tex)])
    .then(([J, ...T]) => { data = { J, T: Object.fromEntries(names.map((n, i) => [n, T[i]])), G: {} }; T[6].wrapS = THREE.RepeatWrapping; return data; })
    .catch((e) => { pending = null; throw e; });
  return pending;
}
const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;
function geo(k) {
  if (data.G[k]) return data.G[k];
  const p = data.J.parts[k], q = new Uint16Array(bytes(p.pos)), pos = new Float32Array(q.length), g = new THREE.BufferGeometry();
  for (let i = 0; i < q.length; i++) pos[i] = p.min[i % 3] + q[i] * p.scale[i % 3];
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(p.w === 4 ? new Uint32Array(bytes(p.idx)) : new Uint16Array(bytes(p.idx)), 1));
  if (p.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(bytes(p.uv)), 2, true));
  if (p.nrm) g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(bytes(p.nrm)), 3, true)); else g.computeVertexNormals();
  return (data.G[k] = g);
}
// Oberfläche mit eingerechnetem Licht: Farbe kommt fertig aus dem Bild, dazu nur noch feuchter Glanz
const baked = (map, o = {}) => new THREE.MeshPhysicalMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: map, roughness: o.rough ?? 0.5, clearcoat: o.coat ?? 0.3, clearcoatRoughness: 0.35, envMapIntensity: o.env ?? 0.3, toneMapped: false });

// ---- Trommelfell --------------------------------------------------------------------------------------------------
const HANDLE = [[-0.40, 3.3], [-0.62, 2.0], [-0.30, 1.0], [0.25, -0.3]].map(([x, y]) => [x * MM, y * MM]);     // Hammergriff (aus dem Netz abgelesen)
function handleDist(x, y) {
  let b = 1;
  for (let i = 1; i < HANDLE.length; i++) { const [ax, ay] = HANDLE[i - 1], dx = HANDLE[i][0] - ax, dy = HANDLE[i][1] - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); b = Math.min(b, Math.hypot(x - ax - t * dx, y - ay - t * dy)); }
  return b;
}
function drumGeometry() {
  const pos = [], uv = [], idx = [], R = 56, S = 144;
  for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) {
    const r = DRUM_R * 1.012 * i / R, t = j / S * Math.PI * 2, x = r * Math.cos(t) * 0.94, y = r * Math.sin(t), h = handleDist(x, y) / 0.00034, sp = Math.hypot(x + 0.0004, y - 0.0032) / 0.00036;
    const z = -drumDepth(Math.min(r, DRUM_R)) + 0.00015 * Math.exp(-h * h) + 0.00026 * Math.exp(-sp * sp);
    pos.push(x, y, z); uv.push(0.5 + x / TEX, 0.5 + y / TEX);
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const k = i * (S + 1) + j; idx.push(k, k + S + 1, k + 1, k + 1, k + S + 1, k + S + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const DRUM_PARS = `
uniform sampler2D uEff; uniform float uLine, uAmt, uTime, uHole, uHeal; uniform vec4 uSlit; uniform vec2 uQ, uT; varying vec2 vP;
float bub(vec2 p, vec2 c, float r) { return length(p - c) / r; }
`;
// Spiegellinie, Bläschen, Schnitt und Loch werden im Bild des Trommelfells gerechnet (Millimeter, Mitte = 0)
const DRUM_MAP = `
vec2 P = vP * 1000.0; vec3 base = texture2D(map, vMapUv).rgb;
if (uAmt > 0.001) {
  vec3 eff = texture2D(uEff, vMapUv).rgb;
  float line = uLine + 0.10 * cos(P.x * 0.7) + 0.02 * sin(uTime * 1.6 + P.x * 1.3), d = line - P.y;
  float k = smoothstep(-0.03, 0.05, d) * uAmt;
  base = mix(base, mix(base, eff, 0.35), uAmt);
  base = mix(base, eff, k);
  base = mix(base, eff * 0.45, uAmt * 0.75 * exp(-pow((d - 0.03) / 0.045, 2.0)));
  base += uAmt * vec3(0.42, 0.33, 0.16) * exp(-pow((d - 0.12) / 0.035, 2.0));
  for (int i = 0; i < 7; i++) {
    float f = float(i); vec2 c = vec2(sin(f * 2.4 + 0.6) * 2.3 + 0.05 * sin(uTime * 0.7 + f), line - 0.35 - fract(f * 0.37) * 1.5 + 0.05 * sin(uTime + f * 2.0)); float r = 0.13 + 0.2 * fract(f * 0.61), q = bub(P, c, r);
    if (length(c) < 3.5) { base = mix(base, eff * 1.25 + 0.03, uAmt * 0.55 * smoothstep(1.0, 0.8, q)); base = mix(base, eff * 0.4, uAmt * 0.8 * exp(-pow((q - 1.0) / 0.10, 2.0)));
      base += uAmt * vec3(0.9, 0.8, 0.55) * exp(-pow(bub(P, c + vec2(-0.35, 0.4) * r, r * 0.22), 2.0)) * 0.8; }
  }
}
{ // Schnitt: Linse mit Halblänge uSlit.x, Klaffen uSlit.y; uSlit.z verschiebt die Mitte
  vec2 q = P - uQ; float u = dot(q, uT) - uSlit.z, w = dot(q, vec2(-uT.y, uT.x)), L = max(uSlit.x, 1e-4), e = 1.0 - (u / L) * (u / L);
  if (uSlit.x > 0.01) {
    float half_ = uSlit.y * max(e, 0.0), dist = abs(w) - half_ + 0.35 * max(0.0, abs(u) - L);
    if (e > 0.0 && dist < 0.0) discard;
    base = mix(base, vec3(0.42, 0.045, 0.04), 0.9 * exp(-pow(max(dist, 0.0) / 0.055, 1.4)));
    base = mix(base, base * vec3(1.0, 0.62, 0.58), 0.7 * exp(-pow(max(dist, 0.0) / 0.32, 1.6)));
  }
  float h = length(q); if (uHole > 0.9) { float an = atan(q.y, q.x); h += 0.10 * sin(an * 3.0 + 0.7) + 0.05 * sin(an * 7.0); } if (uHole > 0.0) { if (h < uHole) discard; base = mix(base, base * vec3(0.95, 0.55, 0.5), 0.6 * exp(-pow((h - uHole) / 0.5, 2.0))); }
  if (uHeal > 0.0) base = mix(base, vec3(0.80, 0.70, 0.64), uHeal * 0.6 * exp(-pow(h / 0.6, 2.0)));
}
diffuseColor.rgb *= pow(base, vec3(1.0 + 0.45 * (1.0 - uAmt))) * 0.94;
`;
function drumMaterial() {
  const u = { uEff: { value: data.T.drum_effusion }, uLine: { value: -9 }, uAmt: { value: 0 }, uTime: { value: 0 }, uHole: { value: 0 }, uHeal: { value: 0 }, uSlit: { value: new THREE.Vector4() }, uQ: { value: new THREE.Vector2() }, uT: { value: new THREE.Vector2(1, 0) } };
  const m = new THREE.MeshPhysicalMaterial({ map: data.T.drum_healthy, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.24, envMapIntensity: 0.55, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position.xy;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + DRUM_PARS).replace("#include <map_fragment>", DRUM_MAP); };
  m.userData.u = u; return m;
}

// ---- Erguss in der Paukenhöhle: Körper bis zur Schnittebene, oberhalb des Spiegels weggelassen ------------------------
function fluidMeshes() {
  const lv = { value: -99 }, tm = { value: 0 }, G = new THREE.Group();
  const mk = (side, order, o) => { const m = new THREE.MeshPhysicalMaterial({ color: 0xc98418, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.8, transparent: true, side, depthWrite: side === THREE.FrontSide, ...o });
    m.onBeforeCompile = (sh) => { sh.uniforms.uLv = lv; sh.uniforms.uTm = tm;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vB;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvB = position;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vB; uniform float uLv, uTm;")
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nfloat surf = uLv + 0.05 * sin(vB.x * 1.7 + uTm * 1.7) + 0.04 * sin(uTm * 1.1 + vB.x * 0.6); if (vB.y > surf) discard;")
        .replace("#include <color_fragment>", `#include <color_fragment>\n{ float d = surf - vB.y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.20, 0.025), clamp(d / 9.0, 0.0, 0.75)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.80, 0.42), 0.75 * exp(-pow(d / 0.10, 2.0))); ${side === THREE.BackSide ? "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.68, 0.24), 0.65);" : ""} }`); };
    m.customProgramCacheKey = () => "fluid" + side;
    const h = new THREE.Mesh(geo("FLUID"), m); h.renderOrder = order; G.add(h); return h; };
  mk(THREE.BackSide, 2, { opacity: 0.9 }); mk(THREE.FrontSide, 3, { opacity: 0.6 });
  const bm = new THREE.MeshPhysicalMaterial({ color: 0xffe3a0, transparent: true, opacity: 0.5, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.5, depthWrite: false }), bs = [];
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16 + 0.1 * ((i * 0.61) % 1), 16, 12), bm); b.renderOrder = 4; b.userData = { x: 28.0 + ((i * 1.73) % 3.0), d: 0.5 + ((i * 0.83) % 2.6), z: 2.0 }; G.add(b); bs.push(b); }
  return { group: G, set(level, time) { G.visible = level > -7.2; lv.value = level; tm.value = time; for (const [i, b] of bs.entries()) { const y = level - b.userData.d; b.visible = y > -4.2; b.position.set(b.userData.x + 0.06 * Math.sin(time * 0.8 + i), y + 0.08 * Math.sin(time * 1.2 + i * 2), b.userData.z); } } };
}

// ---- Geschwollene Schleimhaut der Ohrtrompete: zwei Polster, die den Gang zudrücken -----------------------------------
function swelling() {
  const C = data.J.tube.slice(0, 48), zc = data.J.zc, n = C.length, rows = 13, pos = new Float32Array(n * rows * 2 * 3), idx = [], g = new THREE.BufferGeometry();
  for (let s = 0; s < 2; s++) for (let i = 0; i < n - 1; i++) for (let j = 0; j < rows - 1; j++) { const k = (s * n + i) * rows + j; if (s) idx.push(k, k + 1, k + rows, k + 1, k + rows + 1, k + rows); else idx.push(k, k + rows, k + 1, k + 1, k + rows, k + rows + 1); }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0xa8483f, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2, envMapIntensity: 0.5, side: THREE.DoubleSide })); m.frustumCulled = false;
  let last = -1;
  m.userData.set = (k) => { m.visible = k > 0.02; if (!m.visible || Math.abs(k - last) < 0.004) return; last = k;
    for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) {
      const [cx, cy, mx, my, up, dn] = C[i], u = i / (n - 1), w = (s ? dn : up) + 0.12, win = Math.pow(Math.sin(Math.PI * clamp01(u * 0.96 + 0.02)), 0.55), bump = 1 + 0.07 * Math.sin(i * 0.9 + s * 2) + 0.05 * Math.sin(i * 0.37 + s);
      const l = Math.max(0.015, w * (1 - 0.985 * k * win * bump)), sg = s ? -1 : 1;
      for (let j = 0; j < rows; j++) { let r, z;
        if (j < 7) { const q = j / 6; r = w + (l - w) * q; z = zc + 0.02 + (w - l) * 0.20 * Math.sin(Math.PI * Math.min(1, q * 0.98)) - (q > 0.85 ? 0.05 : 0); }
        else { const f = (j - 6) / 6 * Math.PI / 2; r = l * Math.cos(f); z = zc - 0.03 - Math.max(l, 0.35) * 1.1 * Math.sin(f); }
        const o = ((s * n + i) * rows + j) * 3; pos[o] = cx + sg * mx * r; pos[o + 1] = cy + sg * my * r; pos[o + 2] = z; }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
  return m;
}

// ---- Gehörgang und Ohrtrichter für den Mikroskopblick ------------------------------------------------------------------
function scopeScene() {
  const G = new THREE.Group();
  { const Z = 0.0132, rings = 60, S = 120, pos = [], uv = [], col = [], idx = [];
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= S; j++) {
      const t = i / rings, z = -0.0001 + Z * t, th = j / S * Math.PI * 2;
      let r = DRUM_R * 0.995 + 0.0011 * Math.pow(t, 0.75) + 0.00010 * Math.sin(th * 3 + t * 7) * t + 0.00004 * Math.sin(th * 9 + t * 23);
      r -= 0.00035 * Math.exp(-(((t - 0.30) / 0.17) ** 2)) * Math.max(0, Math.cos(th + 0.55)) ** 1.5;            // Vorderwand wölbt sich vor
      pos.push(Math.cos(th) * r * 0.95, Math.sin(th) * r + 0.2 * Math.max(0, z), z); uv.push(j / S * 1, z / 0.016);
      const ao = (0.30 + 0.70 * Math.min(1, t * 7)) * (1 - 0.45 * Math.max(0, (t - 0.35) / 0.65)); col.push(ao, ao * (0.93 + 0.07 * Math.min(1, t * 5)), ao * (0.92 + 0.08 * Math.min(1, t * 5)));
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < S; j++) { const k = i * (S + 1) + j; idx.push(k, k + 1, k + S + 1, k + 1, k + S + 2, k + S + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: data.T.canalskin, bumpMap: data.T.canalskin, bumpScale: 1.4, vertexColors: true, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.4, side: THREE.DoubleSide })); m.receiveShadow = true; G.add(m);
    // feine Härchen am äußeren Rand
    let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, hm = new THREE.MeshStandardMaterial({ color: 0x6b4a34, roughness: 0.6 });
    for (let i = 0; i < 16; i++) { const th = rnd() * 6.283, z = 0.0085 + rnd() * 0.004, r = 0.0050, b = V(Math.cos(th) * r * 0.95, Math.sin(th) * r + 0.2 * z, z), inn = V(-Math.cos(th), -Math.sin(th), 0), tw = V(-Math.sin(th), Math.cos(th), 0).multiplyScalar((rnd() - 0.5) * 0.0012), L = 0.0007 + rnd() * 0.0008;
      G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([b, b.clone().addScaledVector(inn, L * 0.5).addScaledVector(tw, 0.4).add(V(0, 0, L * 0.5)), b.clone().addScaledVector(inn, L * 0.8).add(tw).add(V(0, 0, L * 1.3))]), 8, 0.000007, 4), hm)); } }
  { const pr = [[0.00515, 0.0112], [0.0053, 0.0110], [0.0056, 0.0113], [0.0068, 0.018], [0.0098, 0.028], [0.0145, 0.040], [0.0142, 0.040], [0.0095, 0.028], [0.0065, 0.018], [0.00515, 0.0112]].map(([r, z]) => new THREE.Vector2(r, z));
    const g = new THREE.LatheGeometry(pr, 96); g.rotateX(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.2 * p.getZ(i)); g.computeVertexNormals();
    G.add(new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x565c64, metalness: 1, roughness: 0.34, envMapIntensity: 0.8, side: THREE.DoubleSide })));
    G.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: 0x070505, side: THREE.BackSide, toneMapped: false }))); }
  // Mittelohr hinter dem Trommelfell, sichtbar durch Schnitt und Röhrchen
  const am = { value: 0 }, bm = new THREE.MeshBasicMaterial({ map: data.T.drum_behind, toneMapped: false });
  bm.onBeforeCompile = (sh) => { sh.uniforms.uAm = am; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uAm;").replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= 0.5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.27, 0.035), uAm);"); };
  const bg = new THREE.CircleGeometry(0.0052, 48), bu = bg.attributes.uv, bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) bu.setXY(i, 0.5 + bp.getX(i) / TEX, 0.5 + bp.getY(i) / TEX);
  const back = new THREE.Mesh(bg, bm); back.position.z = -0.0032; G.add(back);
  // Mikroskoplicht aus der Blickrichtung, mit Schatten der Instrumente
  const sp = new THREE.SpotLight(0xfff1e0, 3.1, 0, 0.115, 0.9, 0); sp.position.set(-0.0065, 0.0235, 0.058); sp.target.position.set(0, 0.0004, 0); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.camera.near = 0.01; sp.shadow.camera.far = 0.08; sp.shadow.radius = 5; sp.shadow.bias = -0.0006;
  G.add(sp, sp.target);
  G.userData.amber = am;
  return G;
}

// ---- alles zusammen ----------------------------------------------------------------------------------------------------
export function buildEar(s) {
  const F = earFrame(s), W = new THREE.Group(), T = data.T, J = data.J;
  W.matrixAutoUpdate = false; W.matrix.makeBasis(F.d, F.up, F.nrm).setPosition(F.P(0, 1.581)); W.matrixWorldNeedsUpdate = true;
  const B = new THREE.Group(); B.scale.setScalar(MM); W.add(B);
  const add = (k, mat) => { const m = new THREE.Mesh(geo(k), mat); B.add(m); return m; };
  const mA = baked(T.earA, { rough: 0.42, coat: 0.45, env: 0.35 }), mB = baked(T.earB, { rough: 0.55, coat: 0.18, env: 0.22 }), mC = baked(T.earC, { rough: 0.32, coat: 0.6, env: 0.4 }), mI = mC.clone();
  add("BLOCK_A", mA); add("BLOCK_B", mB);
  const bones = ["MALLEUS", "INCUS", "STAPES"].map((k) => add(k, mC)); add("COCHLEA", mI); add("VESTIBULE", mI); add("NERVE", mC);
  const fluid = fluidMeshes(), swell = swelling(); B.add(fluid.group, swell);
  // Rig am Trommelfell
  const R = new THREE.Group(); R.matrixAutoUpdate = false; R.matrix.makeBasis(V(0, 0, 1), YR, DN.clone().negate()).setPosition(DC.clone().multiplyScalar(MM)); W.add(R);
  const surf = new THREE.Group(); R.add(surf);
  const dm = drumMaterial(), drum = new THREE.Mesh(drumGeometry(), dm); drum.receiveShadow = true; surf.add(drum);
  const ring = new THREE.TorusGeometry(DRUM_R * 1.0, 0.00021, 12, 96); ring.scale(0.94, 1, 0.8); const rm = new THREE.Mesh(ring, new THREE.MeshPhysicalMaterial({ color: 0xeadccb, roughness: 0.45, clearcoat: 0.4, envMapIntensity: 0.5 })); rm.receiveShadow = true; surf.add(rm);
  // Lichtreflex: weicher Keil vom Umbo nach vorn unten
  const th = Math.atan2(-0.78, 0.62), rp = [], rc = [], ri = [];
  for (let i = 0; i <= 16; i++) for (let j = 0; j <= 12; j++) { const k = i / 16, r = DRUM_R * (0.1 + 0.66 * k), t = th + (j / 12 - 0.5) * 0.62 * (0.25 + 0.75 * k); const p = onDrum(Math.cos(t) * r * 0.94, Math.sin(t) * r, 0.00004); rp.push(p.x, p.y, p.z); const a = Math.pow(Math.sin(Math.PI * j / 12), 1.6) * Math.min(1, k * 7) * Math.pow(1 - k, 0.75); rc.push(1, 0.98, 0.94, a); }
  for (let i = 0; i < 16; i++) for (let j = 0; j < 12; j++) { const k = i * 13 + j; ri.push(k, k + 13, k + 1, k + 1, k + 13, k + 14); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute("color", new THREE.Float32BufferAttribute(rc, 4)); rg.setIndex(ri);
  const reflex = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); reflex.renderOrder = 5; surf.add(reflex);
  // Ort des Schnitts: vorn unten, radiär
  const Q = [0.41 * DRUM_R, -0.46 * DRUM_R], rd = V(Q[0], Q[1], 0).normalize(), Qp = onDrum(Q[0], Q[1]), nQ = drumNormal(Q[0], Q[1]);
  const tx = onDrum(Q[0] + rd.x * 0.0002, Q[1] + rd.y * 0.0002).sub(onDrum(Q[0] - rd.x * 0.0002, Q[1] - rd.y * 0.0002)).normalize(), ty = nQ.clone().cross(tx).normalize();
  const U = dm.userData.u; U.uQ.value.set(Q[0] * 1000, Q[1] * 1000); U.uT.value.set(rd.x, rd.y);
  const tube = grommetTube(); R.add(tube);
  const tools = { knife: myringotome(), suction: earSuction(), forceps: alligator(), needle: seatNeedle() }; for (const o of Object.values(tools)) R.add(o);
  R.traverse((o) => { if (o.isMesh && o !== drum && o !== rm && o !== reflex) o.castShadow = true; });
  const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshPhysicalMaterial({ color: 0xd69420, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.88, envMapIntensity: 1.4 })); R.add(drop);
  const scope = scopeScene(); R.add(scope);
  return { F, W, B, R, surf, drum, U, reflex, tube, tools, drop, scope, fluid, swell, bones, mI, Q, Qp, nQ, tx, ty,
    // Block-Millimeter in Weltkoordinaten, als Punkt oder Richtung
    P: (x, y, z) => V(x * MM, y * MM, z * MM).applyMatrix4(W.matrix), D: (x, y, z) => V(x, y, z).transformDirection(W.matrix),
    rig: (p) => p.clone().applyMatrix4(R.matrix).applyMatrix4(W.matrix), rigBlock: (p) => p.clone().applyMatrix4(R.matrix).multiplyScalar(1000) };
}

// ---- Schall und Luft ---------------------------------------------------------------------------------------------------
export class Stream {                                          // Teilchen mit weichem Hof entlang einer Kurve (Block-mm)
  constructor(B, pts, n, color, size) {
    this.c = new THREE.CatmullRomCurve3(pts); this.items = []; this.speed = 0.2; this.visible = true;
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(0.25, "rgba(255,255,255,0.85)"); q.addColorStop(0.5, "rgba(255,255,255,0.28)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c);
    for (let i = 0; i < n; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 20; m.userData = { u: i / n, r: ((i * 0.618) % 1 - 0.5) * 0.9, s: size * (0.75 + 0.5 * ((i * 0.37) % 1)) }; B.add(m); this.items.push(m); }
  }
  update(dt) { for (const m of this.items) { const d = m.userData; d.u = (d.u + dt * this.speed) % 1; m.visible = this.visible; if (!this.visible) continue; m.position.copy(this.c.getPoint(d.u)); m.position.y += d.r; m.position.z += d.r * 0.5; m.scale.setScalar(d.s); m.material.opacity = 0.95 * Math.min(1, d.u * 8, (1 - d.u) * 8); } }
}
export class Sound {                                           // Druckwellen: durchscheinende gewölbte Fronten, die in den Gehörgang laufen
  constructor(B, pts, radii, n) {
    this.c = new THREE.CatmullRomCurve3(pts); this.radii = radii; this.items = []; this.strength = 1; this.speed = 0.13; this.col = new THREE.Color(0x5b9fe8);
    const g = new THREE.SphereGeometry(1.35, 48, 12, 0, Math.PI * 2, 0, 0.84); g.translate(0, -0.9, 0); g.rotateX(Math.PI / 2);
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: this.col }, o: { value: 1 } },
      vertexShader: "varying float r; void main(){ r = length(position.xy); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform vec3 c; uniform float o; varying float r; void main(){ float a = 0.05 + 0.42 * smoothstep(0.45, 0.99, r) * smoothstep(1.02, 0.97, r); gl_FragColor = vec4(c, a * o); }" }));
      m.renderOrder = 10; m.userData.u = i / n; B.add(m); this.items.push(m); }
  }
  update(dt) { for (const m of this.items) { const u = (m.userData.u = (m.userData.u + dt * this.speed) % 1); m.visible = this.strength > 0.01; if (!m.visible) continue; m.position.copy(this.c.getPoint(u)); m.quaternion.setFromUnitVectors(V(0, 0, 1), this.c.getTangent(u));
    const k = u * (this.radii.length - 1), i = Math.min(this.radii.length - 2, Math.floor(k)); m.scale.setScalar(this.radii[i] + (this.radii[i + 1] - this.radii[i]) * (k - i)); m.material.uniforms.o.value = this.strength * Math.min(1, u * 6, (1 - u) * 12); } }
}

// ---- 1. Paukenröhrchen ---------------------------------------------------------------------------------------------------
export const grommet = {
  id: "grommet", sided: true, steps: 5, secs: [10, 10, 30, 11, 13],
  ready: earReady, load: loadEar,
  setup(ctx) {
    const v = ctx.viewer, E = buildEar(ctx.side === "L" ? 1 : -1), P = { E, time: 0, light: [v.keyLight.intensity, v.fillLight.intensity] };
    v.scene.add(E.W); E.W.updateMatrixWorld(true);
    // Richtung, aus der die Instrumente kommen, und Haltung des Röhrchens an der Zange (Rig-Koordinaten)
    P.TD = V(0.2, 0.17, 1).normalize();
    const w = E.ty.clone().multiplyScalar(Math.sign(P.TD.dot(E.ty)) || 1), beta = Math.atan2(P.TD.dot(w), P.TD.dot(E.nQ));
    P.u = w.clone().multiplyScalar(-Math.cos(beta)).addScaledVector(E.nQ, Math.sin(beta)).normalize();
    P.FD = P.TD.clone().addScaledVector(P.u, -P.TD.dot(P.u)).normalize(); P.qHeld = quatY(P.u); P.qSeat = quatY(E.nQ);
    P.sound = new Sound(E.B, [V(-40, 3, 14), V(-24, 1, 8), V(-9, -1.5, 3), V(0, -1.4, 0.6), V(9, 1.2, -0.2), V(18, 0.8, 0), V(25, 0.1, 0)], [13, 10, 6.4, 4.3, 3.6, 3.5, 3.7], 8);
    const q = E.rigBlock(E.Qp), n = E.nQ.clone().transformDirection(E.R.matrix);
    P.air = new Stream(E.B, [V(3, -1, 1.2), V(12, 0.6, 1.4), q.clone().addScaledVector(n, 4), q.clone().addScaledVector(n, 0.8), q.clone().addScaledVector(n, -0.8), V(29.5, 0.5, 2.0), V(29.3, 4.5, 1.6)], 12, 0x2fe0cf, 0.95);
    P.drain = new Stream(E.B, [V(29.6, -2.4, 2.2), ...data.J.tube.filter((_, i) => i % 8 === 3).map((c) => V(c[0], c[1], 2.2))], 9, 0x2fe0cf, 0.85); P.drain.speed = 0.13;
    const micro = (on) => { E.B.visible = !on; E.scope.visible = on; [v.keyLight.intensity, v.fillLight.intensity] = on ? [P.light[0] * 0.10, P.light[1] * 0.12] : P.light; E.drum.material.envMapIntensity = on ? 0.3 : 0.55; };
    P.micro = micro;
    { const cam = new THREE.PerspectiveCamera(30, 1, 0.001, 0.4), tg = E.P(24.2, -0.2, 1.4); cam.position.copy(E.P(18, 9, 58)); cam.up.set(0, 1, 0); cam.lookAt(tg);
      P.profile = { camera: cam, target: tg, caption: "profileView", big: true, background: 0x1d1719, before: () => micro(false), after: () => micro(true) }; }
    { const cam = new THREE.PerspectiveCamera(30, 1, 0.001, 0.4), tg = E.rig(V(0, 0.0001, -0.0006)); cam.position.copy(E.rig(V(-0.0012, 0.0036, 0.0182))); cam.up.set(0, 1, 0); cam.lookAt(tg);
      P.scopeInset = { camera: cam, target: tg, caption: "scopeView", background: 0x070505, before: () => micro(true), after: () => micro(false) }; }
    ctx.P = P;
  },
  dispose(ctx) {
    const v = ctx.viewer, P = ctx.P; P.micro(false); v.scene.remove(P.E.W); v.inset = null; document.body.classList.remove("dark");
    const keep = new Set([...Object.values(data.G)]);
    P.E.W.traverse((o) => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.isSpotLight) o.dispose(); });
  },
  vis() { return new Map([["*", "hide"], ["@bone", "hide"], ["@skin", "hide"], ["@ear", "hide"]]); },
  view(ctx, step) {
    const E = ctx.P.E;
    if (step === 0) return { target: E.P(17, 0, 0), dir: E.D(-0.30, 0.14, 1), distance: 0.215 };
    if (step === 1) return { target: E.P(36, -1.5, 0), dir: E.D(-0.10, 0.13, 1), distance: 0.098 };
    if (step === 2) return { target: E.rig(V(0, 0.0002, 0)), dir: E.rig(V(-0.05, 0.2, 1)).sub(E.rig(V(0, 0, 0))), distance: 0.0245, cut: true };
    return { target: E.P(29, -0.8, 0), dir: E.D(-0.16, 0.13, 1), distance: step === 3 ? 0.088 : 0.074 };
  },
  labels(ctx, step) {
    const E = ctx.P.E, P = E.P, x = (px) => (ctx.side === "L" ? -px : px), spot = E.rig(E.Qp), dl = E.rig(V(0.0024, 0.0026, -0.0004));
    if (step === 0) return [
      { at: P(9, -2.4, 0), key: "earCanal", dx: x(-20), dy: 150 }, { at: dl, key: "eardrum", dx: x(-70), dy: -150 }, { at: P(27.8, 5.6, 0), key: "ossicles", dx: x(0), dy: -205 },
      { at: P(33.5, -1.2, 6.6), key: "cochlea", dx: x(190), dy: -75 }, { at: P(36.8, 6.6, 1), key: "balance", dx: x(80), dy: -140 }, { at: P(28.8, -3.6, 1), key: "middleEar", dx: x(10), dy: 190 }, { at: P(51, -9.9, 2), key: "tube", dx: x(20), dy: 110 },
    ];
    if (step === 1) return [
      { at: P(29.0, -3.4, 2.3), key: "fluid", dx: x(-60), dy: 150, hot: true }, { at: P(45, -7.8, 2.4), key: "tubeBlocked", dx: x(20), dy: 120, hot: true }, { at: dl, key: "eardrum", dx: x(-110), dy: -110 }, { at: P(27.9, 6.0, 0), key: "ossicles", dx: x(-20), dy: -150 },
    ];
    if (step === 2) return [
      { at: spot, key: "incision", dx: x(150), dy: 110, hot: true, when: [0.03, 0.26] }, { at: spot, key: "suction", dx: x(150), dy: 110, hot: true, when: [0.26, 0.54] }, { at: spot, key: "tubeInsert", dx: x(150), dy: 110, hot: true, when: [0.54, 2] },
      { at: E.rig(V(-0.0029, 0.0008, -0.0004)), key: "eardrum", dx: x(-150), dy: -30 }, { at: E.rig(V(-0.0004, 0.0016, -0.0009)), key: "malleusHandle", dx: x(50), dy: -190 }, { at: E.rig(V(-0.0018, -0.0024, -0.0006)), key: "fluid", dx: x(-160), dy: 110, when: [0, 0.4] },
    ];
    return [...(step === 3 ? [{ at: spot, key: "grommet", dx: x(-90), dy: 150, hot: true }, { at: P(29.4, 2.2, 2), key: "airIn", dx: x(120), dy: -190, hot: true }] : [{ at: () => E.tube.getWorldPosition(V(0, 0, 0)), key: "tubeOut", dx: x(-40), dy: 140, hot: true }]),
      { at: dl, key: "eardrum", dx: x(-110), dy: -120 }, { at: P(45, -7.8, 2), key: "tube", dx: x(30), dy: 100 }];
  },
  update(ctx, step, t, dt) {
    const P = ctx.P, E = P.E, v = ctx.viewer, T = E.tools, nQ = E.nQ, tx = E.tx, tube = E.tube; P.time += dt;
    let fluid = 0, pinch = 0, cut = 0, gap = 1, drop = 0, tubeOn = false;
    for (const o of Object.values(T)) o.visible = false;
    if (step === 1) { pinch = seg(t, 0.02, 0.35); fluid = seg(t, 0.25, 0.9); }
    if (step === 2) { pinch = 1; fluid = 1 - seg(t, 0.33, 0.49); cut = seg(t, 0.105, 0.2); drop = seg(t, 0.14, 0.24) * (1 - seg(t, 0.31, 0.37)); }
    const leave = step === 4 ? ease(seg(t, 0.2, 0.55)) : 0, heal = step === 4 ? seg(t, 0.5, 0.9) : 0;
    if (step >= 3) { cut = 1 - heal; pinch = step === 3 ? 1 - 0.8 * seg(t, 0.15, 0.7) : 0.2 * (1 - seg(t, 0, 0.6)); }
    const damp = clamp01(fluid / 0.55), busy = step === 2 && t < 0.97;
    const zs = 1 + 0.2 * damp; E.surf.scale.z = zs;            // beim Erguss nach innen gezogen
    const Qz = V(E.Qp.x, E.Qp.y, E.Qp.z * zs), away = (t0, t1, t2, t3) => 0.036 * (1 - seg(t, t0, t1)) + 0.036 * seg(t, t2, t3);
    if (step === 2) {
      if (t > 0.03 && t < 0.27) {                              // Parazentesemesser: heranführen, einstechen, radiär schneiden, zurückziehen
        T.knife.visible = true; const dip = 0.0007 * seg(t, 0.09, 0.105) * (1 - seg(t, 0.2, 0.215));
        aim(T.knife, Qz.clone().addScaledVector(tx, SL * (2 * cut - 1)).addScaledVector(nQ, 0.00012 - dip), V(0.10, 0.26, 1), away(0.03, 0.09, 0.215, 0.27), "x", tx);
      } else if (t >= 0.27 && t < 0.55) {                      // Sauger an den Schnitt, Erguss absaugen
        T.suction.visible = true; const wob = t > 0.33 && t < 0.49 ? 0.00005 : 0;
        aim(T.suction, Qz.clone().addScaledVector(nQ, 0.00020).add(V(wob * Math.sin(P.time * 5), wob * Math.cos(P.time * 4.1), 0)), P.TD, away(0.27, 0.32, 0.5, 0.55), "z", V(-1, 0.6, 0));
      }
      if (t >= 0.55) {
        tubeOn = true;
        const h = 0.0021 - 0.0013 * seg(t, 0.63, 0.7), seat = seg(t, 0.84, 0.92);
        const held = Qz.clone().addScaledVector(nQ, h).addScaledVector(P.u, 0.00057).addScaledVector(P.FD, away(0.55, 0.63, 2, 3));
        tube.quaternion.copy(P.qHeld).slerp(P.qSeat, seat); tube.position.copy(held).lerp(Qz, seat); gap = 1 + 1.5 * seg(t, 0.63, 0.7);
        if (t < 0.81) {                                        // Ohrzange hält den äußeren Teller, lässt los und geht zurück
          T.forceps.visible = true; const open = seg(t, 0.71, 0.74), back = 0.036 * seg(t, 0.75, 0.81);
          aim(T.forceps, V(0, 0, 0), P.FD, 0, "x", tx);
          T.forceps.position.copy(held).sub(V(0, -0.00076, -0.00044).applyQuaternion(T.forceps.quaternion)).addScaledVector(P.FD, back + 0.0004 * open); jaw(T.forceps, 0.115 + 0.75 * open);
        }
        if (t >= 0.79 && t < 0.98) {                           // Nadel drückt das Röhrchen in den Schnitt
          T.needle.visible = true; const ax = V(0, 1, 0).applyQuaternion(tube.quaternion), tip = tube.position.clone().addScaledVector(ax, 0.00078).addScaledVector(tx, -0.00088);
          aim(T.needle, tip, P.TD, away(0.79, 0.84, 0.93, 0.98) + 0.0003 * (1 - seg(t, 0.84, 0.85)), "z", ax.clone().multiplyScalar(-1)); T.needle.position.sub(V(0, 0, 0.0005).applyQuaternion(T.needle.quaternion));
        }
      }
    }
    if (step >= 3) {                                           // Röhrchen sitzt; nach Monaten schiebt das Trommelfell es heraus
      tubeOn = true; const out = seg(leave, 0, 0.45), fall = seg(leave, 0.4, 1), p0 = Qz.clone().addScaledVector(nQ, 0.0011 * out), p1 = V(Qz.x * 0.75, -0.0024, 0.0058);
      tube.position.copy(p0).lerp(p1, fall); tube.position.y -= 0.0; tube.quaternion.copy(P.qSeat).slerp(quatY(V(0.55, 0.45, 0.7).normalize()), fall); gap = 2.5 * (1 - heal);
    }
    tube.visible = tubeOn;
    const seated = step === 2 ? seg(t, 0.86, 0.9) : step === 3 ? 1 : step === 4 ? 1 - heal : 0;
    if (seated > 0.5) gap = Math.min(gap, 1.2);
    const U = E.U, top = -7.4 + 10.2 * fluid; U.uTime.value = P.time; U.uHole.value = seated > 0.01 ? 0.79 * seated : 0; U.uHeal.value = heal;
    U.uSlit.value.set(cut > 0.02 ? SL * 1000 * cut : 0, 0.075 * gap, SL * 1000 * (cut - 1), 0); if (step >= 3) U.uSlit.value.set(0, 0, 0, 0);
    U.uAmt.value = clamp01(fluid * 6); U.uLine.value = top;
    E.drop.visible = drop > 0.03; E.drop.position.copy(Qz).addScaledVector(nQ, 0.00006 * drop).add(V(0, -0.00022 * drop, 0)); E.drop.scale.set(0.0004 * drop, 0.0005 * drop, 0.00020 * drop);
    E.reflex.visible = damp < 0.3; E.reflex.material.opacity = 0.62 * (1 - damp / 0.3); E.drum.material.clearcoat = 0.55 - 0.25 * damp;
    E.fluid.set(fluid > 0.01 ? top : -99, P.time); E.swell.userData.set(pinch); E.scope.userData.amber.value = 0.85 * fluid;
    const micro = step === 2;
    if (micro && P.shown !== step) document.dispatchEvent(new Event("hno:scope"));
    P.shown = step; P.microT = micro ? (P.microT || 0) + dt : 0; P.micro(micro); document.body.classList.toggle("dark", micro);
    // die Seitenansicht kommt erst, wenn sich das Okular geöffnet hat
    v.inset = micro ? (P.microT > 3.3 || t > 0.08 ? P.profile : null) : (v.fly ? v.inset : step === 0 || v.inset ? P.scopeInset : P.scopeInset);
    // Schall: mit Erguss schwingt das Trommelfell kaum
    P.sound.strength = busy ? 0 : (step === 4 ? 0.5 : 1) * (1 - 0.6 * damp); P.sound.col.setHex(damp > 0.5 ? 0xd9705a : 0x5b9fe8); P.sound.update(dt);
    const amp = busy ? 0 : (1 - 0.9 * damp) * Math.sin(P.time * 20);
    for (const [i, b] of E.bones.entries()) b.position.set(0.16 * amp * [1, 0.85, 0.7][i] + (i < 2 ? 0.22 * damp : 0), 0, 0);
    E.surf.position.z = -0.00013 * amp;
    const glow = busy ? 0 : (1 - damp) * (0.5 + 0.5 * Math.sin(P.time * 4)); E.mI.emissive.setRGB(1 - 0.22 * glow, 1 - 0.04 * glow, 1 + 0.22 * glow);
    P.air.visible = step >= 3 && leave < 0.05 && !micro; P.air.update(dt); P.drain.visible = (step === 0 || step >= 3) && pinch < 0.45; P.drain.update(dt);
  },
};
export const earData = () => data;
