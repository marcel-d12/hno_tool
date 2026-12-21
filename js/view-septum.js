// Nasenscheidewand: Schnitt von vorn durch die Nase (Hauptbild) und Seitenansicht der Scheidewand (zweites Bild), beide gemalt.
// Die Scheidewand besteht aus Knorpel bzw. Knochen in der Mitte und Schleimhaut auf beiden Seiten.
import { Paper, Board, rng, rgb, lerpC, mix, clamp01 } from "./painted.js";

const K = 12, W = 128, H = 80;
const TOP = 25, BOT = -23;
const bump = (y) => Math.exp(-Math.pow((y + 3) / 9, 2)) * 1.0 + 0.25 * Math.exp(-Math.pow((y - 14) / 6, 2)) * -1;
const DEV = 6.4;                                         // Auslenkung der Verbiegung (mm im Bild), zur rechten Bildseite

function wall(p, sd) {
  // seitliche Nasenwand mit unterer und mittlerer Muschel, Kieferhöhle dahinter
  const r = rng(sd > 0 ? 3 : 4), m = (x) => sd * x;
  const sin = p.blob(m(32), -4, 13, 14, 0.04, 5 + sd, 22); p.path(sin).fill("#2a1d20"); p.path(sin).stroke("#d6877f", 0.9);
  const orb = p.blob(m(28), 26, 12, 8, 0.03, 7 + sd, 20); p.path(orb).fill("#d9a76a");
  // Nasenhaupthöhle (Luft) dieser Seite
  const cav = [[m(1), TOP], [m(9), 22], [m(16), 8], [m(18), -10], [m(17), -20], [m(1), BOT]];
  p.path(cav).fill("#2a1d20");
  const muc = (pts, seed) => { p.path(pts).fill(p.rg(pts[0][0], pts[0][1], 0.5, 8, [[0, "#e9a19c"], [0.7, "#cf7a7a"], [1, "#9a3c42"]])); p.clip(() => p.path(pts)); p.mottle(rng(seed), 80, m(0), -24, m(20), 24, 0.15, 0.5, "rgba(255,215,205,0.15)"); p.restore(); p.innerShadow(() => p.path(pts), 1.2, "rgba(60,0,8,0.55)"); };
  muc([[m(17.5), -4], [m(10), -6], [m(6.4), -11], [m(7.8), -16], [m(12), -18], [m(17.4), -15.5]], 11 + sd);       // untere Muschel
  muc([[m(15.6), 12], [m(10.6), 10], [m(8.6), 5.2], [m(10.2), 2.6], [m(15.8), 5]], 13 + sd);                         // mittlere Muschel
  p.path([[m(1), TOP], [m(9), 22], [m(16), 8], [m(18), -10], [m(17), -20], [m(1), BOT]], false).stroke("#d07c78", 0.8);
}
function staticSection() {
  const p = new Paper(W, H, K);
  p.clear("#1b1316");
  const head = p.blob(0, 0, 52, 34, 0.02, 2, 48);
  p.clip(() => p.path(head));
  p.path(head).fill("#e6d9bd"); p.mottle(rng(2), 1400, -54, -36, 54, 36, 0.15, 0.4, "rgba(150,118,80,0.15)");
  wall(p, 1); wall(p, -1);
  // harter Gaumen unten, Mundhöhle darunter angedeutet
  p.poly([[-40, -23], [40, -23], [40, -28], [-40, -28]]).fill("#eadfc6"); p.poly([[-40, -28], [40, -28], [40, -40], [-40, -40]]).fill("#b45f5f");
  p.restore();
  p.path(head).stroke("rgba(255,255,255,0.08)", 0.5);
  return p;
}
// Scheidewand als drei Streifen: Schleimhaut links, Knorpel, Schleimhaut rechts
function septum(p, st) {
  const N = 48, ys = []; for (let i = 0; i <= N; i++) ys.push(mix(BOT, TOP, i / N));
  const lift = (y) => st.lift * 1.8 * clamp01((18 - Math.abs(y + 2)) / 4);
  const inGap = (y) => y > -15 && y < 9;
  const coreX = (y) => DEV * st.devCore * bump(y), mucX = (y) => DEV * st.devMuc * bump(y);
  const band = (fx, w0, w1) => [...ys.map((y) => [fx(y) + w0(y), y]), ...ys.slice().reverse().map((y) => [fx(y) + w1(y), y])];
  // Knorpel/Knochen in der Mitte; das verbogene Stück fehlt, solange es draußen ist
  const coreCol = "#d3e2ea";
  if (st.removed < 0.5) p.poly(band(coreX, () => -0.75, () => 0.75)).fill(coreCol);
  else {
    const top = ys.filter((y) => y >= 9), bot = ys.filter((y) => y <= -15);
    for (const seg of [top, bot]) p.poly([...seg.map((y) => [coreX(y) - 0.75, y]), ...seg.slice().reverse().map((y) => [coreX(y) + 0.75, y])]).fill(coreCol);
    if (st.reinsert > 0.01) { const mid = ys.filter((y) => y > -15 && y < 9); p.q.save(); p.q.globalAlpha = st.reinsert; p.poly([...mid.map((y) => [-0.75, y]), ...mid.slice().reverse().map((y) => [0.75, y])]).fill(coreCol); p.q.restore(); }
  }
  // Schleimhaut beidseits (bei abgehobener Schleimhaut mit Spalt zum Knorpel)
  const mc = rgb(lerpC([214, 120, 116], [196, 70, 70], st.red));
  for (const sd of [1, -1]) {
    const inner = (y) => mucX(y) + sd * (0.75 + lift(y)), outer = (y) => mucX(y) + sd * (0.75 + lift(y) + 1.6);
    const pts = [...ys.map((y) => [inner(y), y]), ...ys.slice().reverse().map((y) => [outer(y), y])];
    p.poly(pts).fill(mc); p.path(ys.map((y) => [outer(y), y]), false).stroke("rgba(255,220,210,0.55)", 0.3);
  }
  // Schienen (dünne Silikonfolien) an beiden Seiten
  if (st.splint > 0.01) for (const sd of [1, -1]) { p.q.save(); p.q.globalAlpha = st.splint;
    p.poly([[sd * 2.6, 17], [sd * 3.6, 17], [sd * 3.6, -19], [sd * 2.6, -19]]).fill("rgba(215,235,245,0.85)"); p.poly([[sd * 2.6, 17], [sd * 3.6, 17], [sd * 3.6, -19], [sd * 2.6, -19]]).stroke("rgba(120,170,200,0.9)", 0.2); p.q.restore(); }
  // Nähte durch Schleimhaut und Knorpel
  if (st.suture > 0.01) for (const y of [-8, 2]) { p.q.save(); p.q.globalAlpha = st.suture; p.path([[-2.6, y + 0.6], [0, y], [2.6, y - 0.6]], false).stroke("#2c3c78", 0.28); p.q.restore(); }
  return { coreX, mucX };
}
function airDots(p, st) {
  // Atemluft: Punkte in beiden Nasengängen; auf der engen Seite kaum Durchfluss
  const r = rng(77);
  for (const sd of [1, -1]) {
    const narrow = sd > 0 ? st.narrow : 0, n = Math.round(12 * (1 - 0.8 * narrow));
    for (let i = 0; i < n; i++) { const x0 = sd * mix(3.8, 9, r()), y = mix(-20, 18, r()), ph = r() * 6.3;
      const x = x0 + (sd > 0 ? DEV * st.devMuc * bump(y) * 0.9 : 0), a = 0.35 + 0.35 * Math.sin(st.time * 3 + ph);
      if (sd > 0 && x < DEV * st.devMuc * bump(y) + 4) continue;
      p.ellipse(x, y, 0.75, 0.75).fill(narrow > 0.5 && sd > 0 ? `rgba(217,72,43,${a})` : `rgba(47,125,225,${a})`); }
  }
}

// ---- Seitenansicht der Scheidewand -------------------------------------------------------------------------------
function sideStatic() {
  const p = new Paper(80, 54, 13), r = rng(9);
  p.clear("#1b1316");
  // Nase und Gesicht im Profil (Blick von rechts: vorn ist rechts)
  const face = [[-40, 27], [4, 27], [14, 18], [24, 2], [30, -10], [28, -14], [20, -15], [18, -19], [14, -21], [-40, -21]];
  p.path(face).fill("#e8c0a6");
  // Knöchernes Gerüst hinten oben
  p.poly([[-40, 27], [6, 27], [10, 20], [-2, 10], [-10, -2], [-40, -2]]).fill("#e6d9bd");
  p.clip(() => p.poly([[-40, 27], [6, 27], [10, 20], [-2, 10], [-10, -2], [-40, -2]])); p.mottle(r, 300, -40, -2, 10, 27, 0.15, 0.4, "rgba(150,118,80,0.18)"); p.restore();
  // Gaumen unten
  p.poly([[-40, -14], [12, -14], [14, -17], [-40, -17]]).fill("#eadfc6");
  return p;
}
function sidePaint(p, stat, st) {
  p.clear(); p.sprite(stat, 0, 0);
  // knorpeliger Teil (viereckige Platte) vorn
  const cart = [[-10, -2], [-2, 10], [10, 20], [22, 2], [24, -6], [14, -13], [-8, -13]];
  p.path(cart).fill("#d3e2ea"); p.path(cart).stroke("#a9c0cc", 0.4);
  // Verbiegung als dunklere, gewellte Zone
  const crook = [[-6, -2], [4, 6], [12, 2], [10, -9], [-4, -10]];
  if (st.removed < 0.5) { p.q.save(); p.q.globalAlpha = 0.85 * st.devCore; p.path(crook).fill("rgba(150,170,190,0.9)"); for (let i = 0; i < 4; i++) p.path([[-4 + i * 4, -8], [-2 + i * 4, -2], [-4 + i * 4, 4]], false).stroke("rgba(80,100,120,0.7)", 0.35); p.q.restore(); }
  else { p.path(crook).fill("#2a1d20"); if (st.reinsert > 0.01) { p.q.save(); p.q.globalAlpha = st.reinsert; p.path(crook.map(([x, y]) => [x * 0.92 + 0.5, y * 0.92])).fill("#d3e2ea"); p.path(crook.map(([x, y]) => [x * 0.92 + 0.5, y * 0.92])).stroke("#a9c0cc", 0.3); p.q.restore(); } }
  // abgehobene Schleimhaut als durchscheinende Fläche
  if (st.lift > 0.01) { p.q.save(); p.q.globalAlpha = 0.35 * st.lift * (1 - st.suture); p.path([[-8, 4], [8, 16], [20, 2], [18, -11], [-6, -12]]).fill("#f2b8ae"); p.q.restore(); }
  // Schnitt am Vorderrand der Scheidewand (im Naseneingang)
  if (st.cut > 0.01) { const pts = p.partial([[21.5, 3], [23, -2], [22.5, -7], [19, -11]], st.cut); if (pts.length > 1) p.path(pts, false).stroke("rgba(180,20,30,0.95)", 0.6); }
  if (st.splint > 0.01) { p.q.save(); p.q.globalAlpha = st.splint; p.path([[-6, 8], [10, 15], [18, 0], [16, -10], [-6, -11]]).stroke("rgba(100,160,200,0.95)", 0.5); p.q.restore(); }
  // Nasenloch
  p.ellipse(22, -13.6, 3, 1.2).fill("#5a2a2a");
}

export function buildSeptumView(O, Osec) {
  const B = new Board(O, W, H, W * K), stat = staticSection();
  const S = new Board(Osec, 80, 54, 1040), side = sideStatic();
  const st = { devCore: 0, devMuc: 0, lift: 0, removed: 0, reinsert: 0, suture: 0, splint: 0, cut: 0, red: 0, narrow: 0, time: 0 };
  let geo = null;
  const paint = () => {
    const q = (v, n = 60) => Math.round(v * n);
    const sig = [q(st.devCore), q(st.devMuc), q(st.lift), q(st.removed, 4), q(st.reinsert, 20), q(st.suture, 10), q(st.splint, 20), q(st.red, 20), q(st.time, 15)].join(",");
    B.paint(sig, () => { B.clear(); B.sprite(stat, 0, 0); airDots(B, st); geo = septum(B, st); });
    S.paint([q(st.devCore, 20), q(st.lift, 20), q(st.removed, 4), q(st.reinsert, 20), q(st.cut, 30), q(st.splint, 20), q(st.suture, 10)].join(","), () => sidePaint(S, side, st));
  };
  // Punkt am Knorpel bzw. im Spalt unter der Schleimhaut (für die Instrumente)
  const coreAt = (y) => DEV * st.devCore * bump(y), mucAt = (y) => DEV * st.devMuc * bump(y);
  return { B, S, st, paint, coreAt, mucAt, bump, DEV };
}
