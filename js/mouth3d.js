// Mandelentfernung in echtem 3D: offener Mund am Kopfmodell (echte Zähne, Zunge), Lippen und Gesicht, Gaumen mit Bögen,
// Zäpfchen, Mandeln, Rachenhinterwand. Die Oberflächen tragen die gemalten Texturen aus view-tonsil.js; deren Bildkoordinaten
// (mm, Blick von vorn) werden auf Kopfkoordinaten abgebildet, so dass Farben und Formen genau zusammenpassen.
import * as THREE from "three";
import { backLayer, frontLayer, tonsilSprite, bedSprite, TON, BED, CUT, W, H } from "./view-tonsil.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SX = 1.25e-3, SY = 1.1e-3, Y0 = 1.5385 + 3.2 * SY;
export const MP = (xp, yp, z) => V(xp * SX, Y0 + yp * SY, z);          // Bildpunkt (mm) → Kopfkoordinaten
const tex = (paper) => { const t = new THREE.CanvasTexture(paper.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const clamp01 = (t) => Math.max(0, Math.min(1, t));

// Gitterfläche über Bildkoordinaten; F(xp, yp) liefert den Raumpunkt, UV kommen aus den Bildkoordinaten
function gridSurface(x0, x1, y0, y1, nx, ny, F) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const xp = x0 + (x1 - x0) * i / nx, yp = y0 + (y1 - y0) * j / ny, p = F(xp, yp);
    pos.push(p.x, p.y, p.z); uv.push((xp + W / 2) / W, (yp + H / 2) / H);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const wet = (map, o = {}) => new THREE.MeshPhysicalMaterial({ map, roughness: o.rough ?? 0.45, clearcoat: o.coat ?? 0.45, clearcoatRoughness: 0.3, envMapIntensity: 0.45, side: THREE.DoubleSide, transparent: !!o.transparent, alphaTest: o.alphaTest ?? 0, depthWrite: o.depthWrite ?? true });
// zwei gleiche Flächen übereinander: normal und entzündet; set(k) blendet über
function dual(geo, pa, pb, o = {}) {
  const a = new THREE.Mesh(geo, wet(tex(pa), o)), b = new THREE.Mesh(geo, wet(tex(pb), { ...o, transparent: true, depthWrite: false }));
  b.material.polygonOffset = true; b.material.polygonOffsetFactor = -1; b.renderOrder = 1;
  const g = new THREE.Group(); g.add(a, b);
  return { g, set(k) { b.material.opacity = k; b.visible = k > 0.01; a.visible = k < 0.999 || !!o.transparent; } };
}

// Rachenhinterwand mit hinteren Gaumenbögen und Mandelnischen (gemalt), nach vorn gewölbt
const wallF = (xp, yp) => MP(xp, yp, -0.003 + 0.012 * (xp / 26) ** 2 - 0.004 * clamp01((-yp - 12) / 12));
// vorderer Vorhang: weicher Gaumen und vordere Bögen; oben biegt er nach vorn zum harten Gaumen, seitlich zu den Wangen
export function curtainF(xp, yp) {
  const t = clamp01((yp - 8.5) / 9), side = clamp01((Math.abs(xp) - 19) / 8);
  const z = 0.0165 + 0.008 * (xp / 24) ** 2 + 0.058 * t ** 1.25 + 0.05 * side ** 1.6;
  const y = Y0 + (yp - 6 * t ** 1.6 + 2.5 * t) * SY;
  return V(xp * SX * (1 - 0.06 * t), y, z);
}
// Lippen und Gesicht: Ring um die Mundöffnung; innen Lippenrot, nach außen Haut, die im Dunkel verläuft
const LIPC = 1.5275, LW = 0.0265, LZ = 0.0745;
function lipEdge(a) {
  // Oberlippe liegt vor dem Zahnfleisch der oberen Schneidezähne, Unterlippe geht mit dem geöffneten Unterkiefer nach unten hinten
  const c = Math.cos(a), s = Math.sin(a), up = s >= 0, u = Math.abs(c), f = Math.pow(Math.max(0, 1 - u * u), up ? 0.7 : 0.85);
  return up ? V(LW * c, LIPC + 0.0195 * f, LZ + 0.0145 * f) : V(LW * c, LIPC - 0.0235 * f, LZ - 0.0075 * f);
}
function faceGeometry() {
  const NA = 160, NR = 26, pos = [], col = [], idx = [];
  const lip = new THREE.Color(0xa8444c), lipDark = new THREE.Color(0x7a2a32), skin = new THREE.Color(0xc58e76), dark = new THREE.Color(0x0d0707), c = new THREE.Color();
  for (let j = 0; j <= NR; j++) {
    const r = j / NR;
    for (let i = 0; i <= NA; i++) {
      const a = (i / NA) * Math.PI * 2, e = lipEdge(a), e2 = lipEdge(a + 0.01);
      let n = V(e2.y - e.y, -(e2.x - e.x), 0).normalize(); if (n.dot(V(e.x, e.y - LIPC, 0)) < 0) n.negate();
      const d = 0.0028 * r * 8 * (r < 0.125 ? 1 : 0) + (r >= 0.125 ? 0.0028 + 0.07 * ((r - 0.125) / 0.875) ** 1.25 : 0);
      const lipBulge = 0.0045 * Math.sin(Math.min(1, r / 0.2) * Math.PI) * (1 - 0.6 * Math.abs(Math.cos(a)));
      const p = e.clone().addScaledVector(n, d); p.z += lipBulge - 0.05 * Math.max(0, r - 0.2) ** 1.6;
      pos.push(p.x, p.y, p.z);
      const kl = r < 0.04 ? 0 : clamp01((r - 0.16) / 0.07);
      c.copy(r < 0.05 ? lipDark : lip).lerp(skin, kl).lerp(dark, clamp01((r - 0.18) / 0.3) ** 0.8);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, cc = a + NA + 1, d = cc + 1; idx.push(a, d, b, a, cc, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Mandel als Körper: gewölbte Vorderseite mit der gemalten Oberfläche (planar von vorn aufgetragen)
function tonsilGeometry(sd) {
  const g = new THREE.SphereGeometry(1, 64, 48), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.05 * Math.sin(x * 9 + y * 7) * Math.sin(y * 11 - z * 5);
    x *= 5.2 * n; y *= 7.8 * n; z *= (z > 0 ? 4.6 : 3.2) * n;          // mm
    uv.setXY(i, sd > 0 ? (x + 8) / 16 : 1 - (x + 8) / 16, (y + 11) / 22);
    p.setXYZ(i, x * SX, y * SY, z * 1e-3);
  }
  g.computeVertexNormals(); return g;
}
function bedGeometry() {
  const g = new THREE.PlaneGeometry(16 * SX, 24 * SY, 24, 32), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (8 * SX), y = p.getY(i) / (12 * SY); p.setZ(i, -0.004 * Math.max(0, 1 - x * x - y * y)); }
  g.computeVertexNormals(); return g;
}

// Mandelfasszange (nach Blohmke): zwei schlanke Branchen mit Kastenschloss, gebogene Mäuler mit Zähnchen, Ringgriffe.
// Ursprung zwischen den Maulspitzen, Schaft +Y. grasp(g, k): 0 offen … 1 geschlossen
const STEEL = () => new THREE.MeshPhysicalMaterial({ color: 0xd0d6dc, metalness: 1, roughness: 0.2, envMapIntensity: 1.7, side: THREE.DoubleSide });
const SATIN = () => new THREE.MeshPhysicalMaterial({ color: 0xa3abb2, metalness: 1, roughness: 0.42, envMapIntensity: 1.5, side: THREE.DoubleSide });
export function tonsilForceps() {
  const g = new THREE.Group(), L = 0.15, steel = STEEL(), satin = SATIN();
  for (const k of [1, -1]) {
    const arm = new THREE.Group(); arm.position.y = L; arm.userData.k = k; g.add(arm);
    // Branche von der Spitze bis zum Schloss (im Arm-Koordinatensystem liegt das Schloss bei 0)
    const shaft = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(k * 0.0022, -L + 0.004, 0), V(k * 0.0016, -L + 0.03, 0), V(k * 0.0009, -0.03, 0), V(k * 0.0006, 0, 0)]), 40, 0.0011, 10);
    arm.add(new THREE.Mesh(shaft, steel));
    // Maul: nach innen gebogener Haken mit drei Zähnchen
    const hook = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(k * 0.0022, -L + 0.004, 0), V(k * 0.0024, -L + 0.0012, 0.0004), V(k * 0.0012, -L - 0.0012, 0.0012), V(k * 0.0001, -L - 0.0016, 0.0016)]), 16, 0.0009, 8);
    arm.add(new THREE.Mesh(hook, steel));
    for (let i = 0; i < 3; i++) { const c = new THREE.ConeGeometry(0.00035, 0.0011, 6); c.rotateZ(k * Math.PI / 2); c.translate(k * (0.0012 - i * 0.0005), -L - 0.0008 + i * 0.0014, 0.0009); arm.add(new THREE.Mesh(c, steel)); }
    // Griff über dem Schloss mit Fingerring
    const handle = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(k * 0.0006, 0, 0), V(-k * 0.004, 0.025, 0), V(-k * 0.012, 0.05, 0)]), 20, 0.0014, 8);
    arm.add(new THREE.Mesh(handle, satin));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0016, 10, 36), satin); ring.position.set(-k * 0.017, 0.058, 0); arm.add(ring);
  }
  const lock = new THREE.BoxGeometry(0.0045, 0.009, 0.0032); lock.translate(0, L, 0); g.add(new THREE.Mesh(lock, satin));
  const screw = new THREE.CylinderGeometry(0.0013, 0.0013, 0.0038, 14); screw.rotateX(Math.PI / 2); screw.translate(0, L, 0); g.add(new THREE.Mesh(screw, steel));
  grasp(g, 1); return g;
}
export function grasp(g, k) { for (const a of g.children) if (a.userData.k) a.rotation.z = -a.userData.k * 0.055 * (1 - k); }

// Mundsperrer: gebogener Zungenspatel auf der Zunge, vorn ein Rahmen, der sich oben an den Schneidezähnen abstützt
function mouthGag3d() {
  const g = new THREE.Group(), steel = STEEL(), satin = SATIN();
  const path = new THREE.CatmullRomCurve3([V(0, 1.5045, 0.098), V(0, 1.5095, 0.078), V(0, 1.5165, 0.055), V(0, 1.5215, 0.034), V(0, 1.5225, 0.022)]);
  const N = 40, w0 = 0.0085, pos = [], idx = [];
  for (let i = 0; i <= N; i++) { const t = i / N, p = path.getPoint(t), w = w0 * (1 - 0.12 * t); const up = 0.0004;
    for (const [sx, sy] of [[-1, up], [1, up], [1, -up], [-1, -up]]) { const curl = 0.0018 * Math.abs(sx); pos.push(sx * w, p.y + sy + curl * (sx * sx), p.z); } }
  for (let i = 0; i < N; i++) for (let q = 0; q < 4; q++) { const a = i * 4 + q, b = i * 4 + (q + 1) % 4, c = a + 4, d = b + 4; idx.push(a, c, b, b, c, d); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals();
  g.add(new THREE.Mesh(bg, steel));
  // Stiel nach vorn unten aus dem Mund
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 1.5045, 0.098), V(0, 1.497, 0.11), V(0, 1.47, 0.12)]), 16, 0.0022, 10), satin));
  return g;
}

export function buildMouth3D() {
  const G = new THREE.Group(); G.visible = false;
  const wall = dual(gridSurface(-28, 28, -26, 16, 56, 42, wallF), backLayer(0), backLayer(1)); G.add(wall.g);
  const cur = dual(gridSurface(-30, 30, -26, 19, 90, 70, curtainF), frontLayer(0, true), frontLayer(1, true), { alphaTest: 0.6 }); G.add(cur.g);
  const face = new THREE.Mesh(faceGeometry(), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.3, side: THREE.DoubleSide })); G.add(face);
  // Zäpfchen
  { const prof = []; for (let i = 0; i <= 20; i++) { const t = i / 20, r = 0.0027 * (1 - 0.25 * t) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.8) / 0.2), 2))); prof.push(new THREE.Vector2(Math.max(0.00005, r), -t * 0.0115)); }
    const ug = new THREE.LatheGeometry(prof, 32); ug.scale(1, 1, 0.8);
    const um = new THREE.Mesh(ug, new THREE.MeshPhysicalMaterial({ color: 0xc8706f, roughness: 0.4, clearcoat: 0.5, envMapIntensity: 0.45 }));
    um.position.copy(MP(0, 9.4, 0.0175)); um.rotation.x = -0.12; G.add(um); G.userData.uvula = um; }
  // Mandeln, Betten, Schnitt, Blutpunkte
  const T = [1, -1].map((sd, i) => {
    const geo = tonsilGeometry(sd), d = dual(geo, tonsilSprite(false, i ? 8 : 3), tonsilSprite(true, i ? 8 : 3), { alphaTest: 0.35 });
    const piv = new THREE.Group(); piv.add(d.g); G.add(piv);
    const home = MP(TON(sd)[0], TON(sd)[1], 0.0105);
    const bedG = bedGeometry(), beds = ["raw", "fibrin", "healed"].map((k, j) => { const m = new THREE.Mesh(bedG, wet(tex(bedSprite(k, i ? 15 : 12)), { alphaTest: j ? 0 : 0.3, transparent: j > 0, depthWrite: j === 0 })); if (sd < 0) m.scale.x = -1; m.position.copy(MP(BED(sd)[0], BED(sd)[1], 0.0075)); m.renderOrder = j; G.add(m); return m; });
    const cutPts = CUT(sd).map(([x, y]) => curtainF(x, y).add(V(0, 0, 0.0004)));
    const cut = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cutPts), 60, 0.00045, 6), new THREE.MeshPhysicalMaterial({ color: 0x9a0c18, roughness: 0.2, clearcoat: 1 })); G.add(cut);
    const drops = [0, 1, 2, 3].map((j) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0009, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0x96000e, roughness: 0.1, clearcoat: 1 })); G.add(m); return m; });
    return { sd, d, piv, home, beds, cut, drops };
  });
  const gag = mouthGag3d(); G.add(gag);
  // dunkle Umgebung: nur der beleuchtete Mund ist zu sehen
  { const bg = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), new THREE.MeshBasicMaterial({ color: 0x0d0707, side: THREE.BackSide })); bg.position.set(0, 1.535, 0.03); G.add(bg); }
  const lamp = new THREE.SpotLight(0xfff1dc, 0.7, 0.6, 0.42, 0.7, 1); lamp.position.set(0, 1.545, 0.24); lamp.target.position.set(0, 1.536, 0.01); G.add(lamp, lamp.target);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.0016, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfffbe8, transparent: true, opacity: 0.9, toneMapped: false })); G.add(spark);

  // Blutpunkte im Bett (Bildkoordinaten wie im gemalten Bild)
  const bp = (i, j) => { const sd = T[i].sd, [bx, by] = BED(sd), r = [[-1.6, 3], [1.4, -1], [-0.6, -4.6], [1.2, 4.4]][j]; return MP(bx + sd * r[0], by + r[1], 0.0062); };
  // Zustand wie bei der gemalten Fassung: st.infl, st.swell, st.fibrin, st.heal, st.side[i] = { pull, cut, lift, out, bleed, coag }, st.gag
  const update = (st, carry) => {
    wall.set(st.infl); cur.set(st.infl); gag.visible = !!st.gag;
    spark.visible = !!st.spark; if (st.spark) { spark.position.copy(st.spark); spark.material.opacity = 0.5 + 0.5 * Math.random(); }
    T.forEach((o, i) => {
      const s = st.side[i] || {}, sd = o.sd, sw = st.swell;
      const pull = s.pull || 0, lift = s.lift || 0, out = s.out || 0;
      o.d.set(st.infl);
      // Mandel: geschwollen größer, beim Ziehen zur Mitte und nach vorn, beim Ablösen kippt sie um den unteren Pol aus dem Bett
      const k = 1 + 0.22 * sw;
      o.piv.position.copy(o.home).add(V(-sd * (0.0018 * sw + 0.003 * pull + 0.003 * lift), -0.0095 * k, 0.003 * pull + 0.006 * lift));
      o.piv.rotation.set(-0.5 * lift, 0, sd * (0.12 * pull + 0.6 * lift));
      o.d.g.position.set(0, 0.0095 * k, 0); o.d.g.scale.setScalar(k);
      if (out > 0 && carry && carry[i]) { o.piv.position.copy(carry[i]); o.piv.rotation.set(-0.5 - 0.6 * out, 0, sd * 0.6); }
      o.piv.visible = out < 0.999;
      const exposed = Math.max(lift, out) > 0.01 || st.fibrin > 0 || st.heal > 0;
      const kb = 1 + 0.15 * sw;
      o.beds.forEach((m, j) => { m.visible = exposed && (j === 0 ? st.heal < 0.999 : true); m.scale.set(sd * kb, kb, 1); });
      o.beds[1].material.opacity = st.fibrin * (1 - st.heal); o.beds[1].visible = o.beds[1].visible && o.beds[1].material.opacity > 0.01;
      o.beds[2].material.opacity = st.heal; o.beds[2].visible = o.beds[2].visible && st.heal > 0.01;
      const c = s.cut || 0; o.cut.visible = c > 0.01; o.cut.geometry.setDrawRange(0, Math.floor(c * 60) * 6 * 6);
      o.cut.material.opacity = 1; o.cut.scale.setScalar(1);
      o.drops.forEach((m, j) => { const b = s.bleed || 0, cg = clamp01((s.coag || 0) * 4 - j); m.visible = b > 0.05 && exposed; m.position.copy(bp(i, j)); m.scale.setScalar(Math.max(0.1, b));
        m.material.color.setHex(cg > 0.5 ? 0x5c3426 : 0x96000e); });
    });
  };
  return { G, T, update, bp, tonsilCenter: (i) => T[i].piv.localToWorld(V(0, 0.0095 * T[i].d.g.scale.y, 0.004)) };
}
