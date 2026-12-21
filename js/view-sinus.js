// Nasennebenhöhlen: Blick durch das Endoskop in den mittleren Nasengang (gemalt) und ein Schnitt von vorn durch Nase und Kieferhöhlen.
// L = +1: seitliche Nasenwand rechts im Bild (linke Nase), L = -1: links im Bild (rechte Nase).
import * as THREE from "three";
import { Paper, Board, rng, rgb, lerpC, mix, clamp01 } from "./painted.js";

const K = 12, W = 128, H = 80, R = 36;

function mucosaFill(p, pts, c0, c1, c2, seed, n = 200, vs = 6) {
  const r = rng(seed), xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rr = Math.max(x1 - x0, y1 - y0) / 2;
  p.path(pts).fill(p.rg(cx - rr * 0.2, cy + rr * 0.25, rr * 0.05, rr * 1.15, [[0, c0], [0.6, c1], [1, c2]]));
  p.clip(() => p.path(pts));
  p.mottle(r, n, x0, y0, x1, y1, 0.2, 0.7, (rn) => `rgba(${rn() < 0.5 ? "255,215,205" : "120,20,30"},${0.04 + 0.06 * rn()})`);
  for (let i = 0; i < vs; i++) p.vessels(r, mix(x0, x1, r()), mix(y0, y1, r()), r() * 6.3, rr * 0.5, 0.12, "rgba(150,25,40,0.45)", 2);
  p.restore();
}

// Bühne: alles, was sich nicht bewegt (Scheidewand, seitliche Wand, untere Muschel, Tiefe)
function stage(L, swollen) {
  const p = new Paper(W, H, K);
  p.clear("#140606");
  p.ellipse(L * 6, 4, 30, 30).fill(p.rg(L * 6, 2, 1, 30, [[0, "#120404"], [0.5, "#3a1012"], [1, "#6e2a2e"]]));
  const sw = swollen ? 1 : 0, base = (c) => rgb(lerpC(c, [190, 50, 60], sw * 0.4));
  // Nasenscheidewand (zur Mitte hin) als große Wand
  const sep = [[-L * 18, 40], [-L * 60, 40], [-L * 60, -40], [-L * 20, -40], [-L * 16, -16], [-L * 15, 10]];
  mucosaFill(p, sep, base([236, 160, 154]), base([206, 110, 110]), "#7a2c30", 3, 300, 8);
  p.innerShadow(() => p.path(sep), 3, "rgba(30,0,4,0.7)", L * 1, 0); p.shine(-L * 22, 6, 2, 9, 0.35);
  // seitliche Nasenwand
  const lw = [[L * 22, 40], [L * 60, 40], [L * 60, -40], [L * 26, -40], [L * 20, -12], [L * 19, 14]];
  mucosaFill(p, lw, base([222, 140, 136]), base([196, 100, 102]), "#6a2428", 5, 300, 8);
  p.innerShadow(() => p.path(lw), 3, "rgba(30,0,4,0.7)", -L * 1, 0);
  // untere Nasenmuschel: großer Wulst unten von der Seite
  const inf = [[L * 30, -12], [L * 10, -14], [-L * 10, -18], [-L * 16, -24], [-L * 10, -40], [L * 34, -40]];
  mucosaFill(p, inf, base([232, 150, 146]), base([204, 104, 108]), "#7a2c30", 7, 300, 6);
  p.innerShadow(() => p.path(inf), 2.4, "rgba(30,0,4,0.75)", 0, 0.8); p.shine(-L * 2, -18, 6, 1.2, 0.4, -L * 0.15);
  // Siebbeinblase in der Tiefe des mittleren Nasengangs
  const bul = p.blob(L * 8, 9, 7, 6, 0.04, 9, 18);
  mucosaFill(p, bul, base([214, 128, 126]), base([180, 84, 90]), "#5a1a20", 9, 120, 3);
  p.innerShadow(() => p.path(bul), 2, "rgba(30,0,4,0.7)"); p.shine(L * 6, 12, 2.4, 1.2, 0.35);
  return p;
}
// Kieferhöhlenöffnung: dunkles Loch mit Blick ins Innere der Höhle
function ostiumSprite(clear) {
  const p = new Paper(24, 20, K), out = p.blob(0, 0, 10, 8, 0.03, 3, 22);
  p.path(out).fill(p.rg(0.5, -0.5, 0.5, 11, clear ? [[0, "#e2a39c"], [0.45, "#b45c60"], [0.8, "#5a1a1e"], [1, "#2a0a0c"]] : [[0, "#2a0a0a"], [0.7, "#3a1010"], [1, "#1a0505"]]));
  if (clear) { const r = rng(4); p.clip(() => p.path(out)); for (let i = 0; i < 5; i++) p.vessels(r, mix(-5, 5, r()), mix(-4, 4, r()), r() * 6.3, 4, 0.1, "rgba(150,30,40,0.45)", 2); p.restore(); p.shine(-1.5, 1.6, 2.4, 1.4, 0.45); }
  p.innerShadow(() => p.path(out), 2.4, "rgba(10,0,2,0.9)");
  p.path(out).stroke("rgba(255,215,205,0.5)", 0.35);
  return p;
}
// Hakenfortsatz: sichelförmige dünne Knochenlamelle mit Schleimhaut vor der Öffnung
function uncinateSprite(L, swollen) {
  const p = new Paper(18, 40, K);
  const s = [[-L * 1.6, 17], [L * 1.4, 14], [L * 3, 4], [L * 3, -6], [L * 1.4, -15], [-L * 0.4, -17], [-L * 1.6, -15], [-L * 0.4, -6], [-L * 0.6, 4], [-L * 3, 14]];
  const c = swollen ? [[214, 90, 96], [176, 52, 64]] : [[232, 156, 150], [196, 104, 108]];
  mucosaFill(p, s, rgb(c[0]), rgb(c[1]), "#7a2c30", 11, 120, 3);
  p.innerShadow(() => p.path(s), 1.2, "rgba(40,0,6,0.6)", L * 0.6, 0); p.shine(L * 1, 2, 0.8, 7, 0.5);
  return p;
}
function middleTurbinate(swollen) {
  const p = new Paper(22, 46, K), s = [[-7, 23], [7, 23], [8, 0], [7, -12], [3.6, -18.5], [-2, -19], [-6.6, -14], [-8, 0]];
  const c = swollen ? [[226, 116, 116], [190, 70, 80]] : [[238, 166, 160], [210, 116, 116]];
  mucosaFill(p, s, rgb(c[0]), rgb(c[1]), "#7a2c30", 13, 220, 6);
  p.innerShadow(() => p.path(s), 2.2, "rgba(40,0,6,0.7)", 0, 0.6); p.shine(-1.5, -6, 3, 5, 0.45, 0.2); p.shine(-2, -15, 2, 1, 0.5);
  return p;
}
function pusSprite() {
  const p = new Paper(10, 30, K), s = [[-1.4, 13], [1.6, 13], [2.2, 0], [1.6, -12], [0, -14], [-1.2, -12], [-1.8, 0]];
  p.path(s).fill(p.lg(-2, 0, 2, 0, [[0, "rgba(190,180,60,0.9)"], [0.5, "rgba(238,228,140,0.95)"], [1, "rgba(180,170,60,0.9)"]])); p.shine(-0.4, 4, 0.5, 5, 0.8);
  return p;
}
function lensLayer() {
  const p = new Paper(W, H, K), field = []; for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; field.push([Math.cos(a) * R, Math.sin(a) * R]); }
  p.q.save(); p.poly(field); p.q.rect(p.X(-80), p.Y(60), 160 * K, 120 * K); p.q.clip("evenodd"); p.clear("#0d0707"); p.q.restore();
  p.innerShadow(() => p.poly(field), 9, "rgba(0,0,0,0.9)");
  p.poly(field).stroke("rgba(30,30,30,1)", 0.8);
  return p;
}

// ---- Schnitt von vorn (koronar) -----------------------------------------------------------------------------------
function sectionPaint(p, L, st) {
  const r = rng(8);
  p.clear("#1b1316");
  const head = p.blob(0, 0, 38, 28, 0.02, 2, 40);
  p.path(head).fill("#e6d9bd"); p.clip(() => p.path(head)); p.mottle(r, 700, -40, -30, 40, 30, 0.15, 0.4, "rgba(150,118,80,0.15)"); p.restore();
  // Augenhöhlen oben seitlich
  for (const sd of [1, -1]) { const o = p.blob(sd * 18, 15, 10, 9, 0.03, 4 + sd, 20); p.path(o).fill("#d9a76a"); p.ellipse(sd * 18, 15, 5.5, 5.5).fill("#f2f0ea"); p.ellipse(sd * 18, 15, 2, 2).fill("#4f7a9c"); }
  // Nasenhöhle mit Scheidewand und Muscheln
  const nc = [[-4, 22], [4, 22], [11, 4], [12, -14], [10, -22], [-10, -22], [-12, -14], [-11, 4]];
  p.path(nc).fill("#2a1d20");
  p.path([[0, 22], [0.6, 0], [-0.4, -22]], false).stroke("#d6877f", 2.2).stroke("#eadfc6", 0.7);
  for (const sd of [1, -1]) {
    p.path([[sd * 10.8, 4], [sd * 6, 2], [sd * 4.6, -4], [sd * 6.4, -6], [sd * 10.5, -2]]).fill("#d98a84");      // mittlere Muschel
    p.path([[sd * 11.8, -12], [sd * 5.6, -12], [sd * 3.8, -17], [sd * 6, -20], [sd * 11.5, -19]]).fill("#d98a84"); // untere Muschel
    // Siebbeinzellen zwischen Augenhöhle und Nase
    for (let i = 0; i < 6; i++) { const x = sd * (5.6 + (i % 2) * 2.6), y = 6 + Math.floor(i / 2) * 4.2; p.ellipse(x, y, 1.2, 1.8).fill("#2a1d20"); p.ellipse(x, y, 1.2, 1.8).stroke("#d6877f", 0.3); }
  }
  // Kieferhöhlen: links und rechts; die erkrankte Seite (L) mit verdickter Schleimhaut und Sekret
  for (const sd of [1, -1]) {
    const sin = [[sd * 13, 4], [sd * 28, 2], [sd * 31, -10], [sd * 26, -20], [sd * 14, -20]];
    const ill = sd === L ? st.ill : 0;
    p.path(sin).fill("#2a1d20");
    p.q.save(); p.path(sin); p.q.clip(); p.path(sin).stroke(rgb(lerpC([214, 135, 127], [190, 60, 70], ill)), 0.7 + 3 * ill);
    if (ill > 0.01 && st.fluid > 0.01) { const y = -20 + 16 * st.fluid; p.poly([[sd * 10, -22], [sd * 34, -22], [sd * 34, y], [sd * 10, y]]).fill("rgba(214,192,80,0.85)"); p.path([[sd * 12, y], [sd * 32, y]], false).stroke("rgba(255,245,180,0.8)", 0.3); }
    p.q.restore();
    // Verbindungsgang zur Nase (Ostium): eng oder zugeschwollen, nach der OP weit
    const w = sd === L ? mix(0.9, 0.15, st.block) + 2.6 * st.wide : 0.9, oy = 0;
    p.poly([[sd * 11.2, oy + w], [sd * 13.6, oy + w + 0.6], [sd * 13.6, oy - w], [sd * 11.2, oy - w * 0.5]]).fill("#2a1d20");
    if (sd === L && st.flowOut > 0) for (let i = 0; i < 4; i++) { const k = ((st.time * 0.5 + i / 4) % 1); p.ellipse(sd * mix(22, 10, k), mix(-10, 0, Math.min(1, k * 1.5)), 0.6, 0.6).fill(`rgba(46,170,120,${st.flowOut * 0.9})`); }
  }
  // Mund/Gaumen unten
  p.path([[-30, -22], [30, -22], [28, -27], [-28, -27]]).fill("#eadfc6");
}

const STEEL = () => new THREE.MeshPhysicalMaterial({ color: 0xc9d0d6, metalness: 1, roughness: 0.22, envMapIntensity: 1.6, side: THREE.DoubleSide });
// Nasensauger: gerades Rohr mit Knick am Griff, Ursprung an der Öffnung
export function nasalSuction() {
  const g = new THREE.Group(), r = 0.0011;
  const can = new THREE.CylinderGeometry(r, r, 0.12, 16, 1, true); can.translate(0, 0.06, 0); g.add(new THREE.Mesh(can, STEEL()));
  const bore = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 16), new THREE.MeshBasicMaterial({ color: 0x0c0c0e, toneMapped: false, side: THREE.DoubleSide })); bore.rotation.x = Math.PI / 2; bore.position.y = 0.0002; g.add(bore);
  const rim = new THREE.TorusGeometry(r * 0.9, r * 0.18, 6, 20); rim.rotateX(Math.PI / 2); g.add(new THREE.Mesh(rim, STEEL()));
  const hose = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(0, 0.14, 0.004), new THREE.Vector3(0.01, 0.17, 0.02)]), 12, 0.003, 10);
  g.add(new THREE.Mesh(hose, new THREE.MeshPhysicalMaterial({ color: 0xd9e3da, roughness: 0.35, transparent: true, opacity: 0.6 })));
  return g;
}

export function buildSinusView(O, Osec, L) {
  const B = new Board(O, W, H, W * K), S = new Board(Osec, 84, 60, 1100);
  const stg = [stage(L, false), stage(L, true)], mt = [middleTurbinate(false), middleTurbinate(true)], un = [uncinateSprite(L, false), uncinateSprite(L, true)];
  const ost = [ostiumSprite(false), ostiumSprite(true)], pus = pusSprite(), lens = lensLayer();
  const st = { swell: 0, medial: 0, unc: 1, ost: 0, wide: 0, pus: 0, clear: 0, block: 0, ill: 0, fluid: 0, flowOut: 0, time: 0 };
  const OST = [L * 11.5, -1.5], UNC = [L * 10.5, 0];
  const paint = () => {
    const q = (v, n = 60) => Math.round(v * n);
    const sig = [q(st.swell, 30), q(st.medial), q(st.unc), q(st.ost), q(st.wide), q(st.pus), q(st.clear, 30)].join(",");
    B.paint(sig, () => {
      B.clear("#0d0707");
      if (st.swell < 0.999) B.sprite(stg[0], 0, 0); B.sprite(stg[1], 0, 0, 0, 1, 1, st.swell);
      // Öffnung der Kieferhöhle: erst hinter dem Hakenfortsatz verborgen, dann sichtbar und erweitert
      const ok = 0.35 + 0.35 * st.ost + 0.6 * st.wide;
      if (st.ost > 0.01) { if (st.clear < 0.999) B.sprite(ost[0], OST[0], OST[1], 0, ok, ok * 1.1, st.ost); B.sprite(ost[1], OST[0], OST[1], 0, ok, ok * 1.1, st.ost * st.clear); }
      // Eiter läuft aus dem mittleren Nasengang
      if (st.pus > 0.01) B.sprite(pus, L * 9, -8 - 6 * (1 - st.pus), L * 0.15, 0.55, Math.max(0.1, st.pus), 0.85 * Math.min(1, st.pus * 1.5));
      // Hakenfortsatz: wird mit der Zange abgetragen
      if (st.unc > 0.01) { const k = 1 + 0.25 * st.swell; if (st.swell < 0.999) B.sprite(un[0], UNC[0], UNC[1] - 17, 0, k, Math.max(0.05, st.unc), st.unc > 0.3 ? 1 : st.unc / 0.3, 0, -17);
        B.sprite(un[1], UNC[0], UNC[1] - 17, 0, k, Math.max(0.05, st.unc), (st.unc > 0.3 ? 1 : st.unc / 0.3) * st.swell, 0, -17); }
      // mittlere Muschel: wird vorsichtig zur Mitte gedrückt, damit Platz entsteht
      const mx = -L * (5 + 3.5 * st.medial), k2 = 1 + 0.18 * st.swell;
      if (st.swell < 0.999) B.sprite(mt[0], mx, 6, 0, k2, 1); B.sprite(mt[1], mx, 6, 0, k2, 1, st.swell);
      // Licht der Optik: in der Mitte hell, zum Rand hin dunkler
      B.q.save(); B.q.globalCompositeOperation = "multiply"; B.ellipse(0, 0, R + 2, R + 2).fill(B.rg(0, 0, 4, R, [[0, "#ffffff"], [0.55, "#e6dcda"], [1, "#4a3434"]])); B.q.restore();
      B.sprite(lens, 0, 0);
    });
    S.paint([q(st.ill, 20), q(st.fluid, 30), q(st.block, 20), q(st.wide, 30), st.flowOut > 0 ? q(st.time, 30) : 0].join(","), () => sectionPaint(S, L, st));
  };
  return { B, S, st, paint, OST, UNC };
}
