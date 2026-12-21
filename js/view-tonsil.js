// Mandelentfernung: Blick des Operateurs in den Mund (Stirnlampe, Mundsperrer) und ein Querschnitt durch das Mandelbett.
// Alles gemalt; Zange, Messer, Dissektor und bipolare Pinzette sind 3D-Instrumente davor.
import * as THREE from "three";
import { Paper, Board, rng, rgb, lerpC, mix, clamp01 } from "./painted.js";

export const K = 12;                                         // Pixel je mm
export const W = 128, H = 80;                                // Bildgröße in mm
// Mundöffnung (vom Mundsperrer aufgehalten)
export const MOUTH = (() => { const p = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); p.push([c * (24 - 2.5 * s), s * (s > 0 ? 21 : 24) - 1]); } return p; })();
export const TON = (sd) => [sd * 12.6, -3.2];               // Mitte der Mandel (sd = +1 rechts im Bild)
export const BED = (sd) => [sd * 13.4, -3.4];
// Rand des vorderen Gaumenbogens über der Mandel: hier wird die Schleimhaut eingeschnitten
export const CUT = (sd) => [[8.4, 8.6], [13, 6.6], [16.6, 1.6], [18.6, -5], [19.6, -11]].map(([x, y]) => [sd * x, y]);
const MUC = [205, 103, 103], RED = [178, 38, 44], PALE = [226, 160, 150];

// ---- Mandel als Sprite: zerklüftete Oberfläche mit Krypten; entzündet dunkelrot mit Stippchen ------------------------
export function tonsilSprite(inflamed, seed) {
  const p = new Paper(16, 22, K), r = rng(seed), out = p.blob(0, 0, 6.2, 9.4, 0.06, seed, 26);
  const base = inflamed ? [184, 52, 58] : [214, 112, 110], dark = inflamed ? [120, 22, 30] : [160, 64, 66];
  p.path(out); p.fill(p.rg(-1.2, 2, 0.5, 11, [[0, rgb(lerpC(base, [255, 210, 200], 0.18))], [0.6, rgb(base)], [1, rgb(dark)]]));
  p.clip(() => p.path(out));
  p.mottle(r, 260, -7, -10, 7, 10, 0.25, 0.9, (rr) => `rgba(${rr() < 0.5 ? "255,200,190" : "110,20,30"},${0.05 + 0.08 * rr()})`);
  // Läppchen: helle Buckel mit dunklen Furchen dazwischen
  for (let i = 0; i < 16; i++) { const x = mix(-5, 5, r()), y = mix(-8, 8, r()), rx = mix(1.2, 2.2, r());
    p.ellipse(x, y, rx, rx * mix(0.7, 1.1, r()), r() * 3).fill(p.rg(x - 0.4, y + 0.5, 0.1, rx, [[0, "rgba(255,215,205,0.28)"], [0.7, "rgba(255,200,190,0.05)"], [1, `rgba(${dark.join(",")},0.35)`]])); }
  // Krypten: gebogene dunkle Spalten
  for (let i = 0; i < 11; i++) { const x = mix(-4.6, 4.6, r()), y = mix(-7.5, 7.5, r()), a = r() * 3, l = mix(0.8, 1.8, r());
    p.path([[x - Math.cos(a) * l, y - Math.sin(a) * l], [x + 0.3, y + 0.25], [x + Math.cos(a) * l, y + Math.sin(a) * l]], false).stroke(`rgba(${inflamed ? "70,8,16" : "110,36,40"},0.85)`, 0.32);
    if (inflamed && r() < 0.75) { p.ellipse(x + 0.2, y + 0.1, mix(0.35, 0.7, r()), mix(0.3, 0.55, r()), a).fill("rgba(246,240,206,0.95)"); p.shine(x, y + 0.2, 0.3, 0.2, 0.7); } }
  // feine Gefäße
  for (let i = 0; i < 7; i++) p.vessels(r, mix(-5, 5, r()), mix(-8, 8, r()), r() * 6.3, mix(2, 4, r()), 0.09, `rgba(${inflamed ? "120,10,25" : "150,40,50"},0.55)`, 2);
  p.restore();
  p.innerShadow(() => p.path(out), 2.2, "rgba(60,0,10,0.75)", 0.6, -0.5);
  p.shine(-1.6, 3.6, 2.6, 1.4, 0.55, 0.5); p.shine(1.5, -3.5, 1.2, 0.6, 0.35, -0.4);
  return p;
}

// ---- Mandelbett: Kapsel und Muskel, nach Entfernung; mit Fibrinbelag beim Heilen ------------------------------------
export function bedSprite(kind, seed) {
  const p = new Paper(16, 24, K), r = rng(seed), out = p.blob(0, 0, 5.8, 9.6, 0.05, seed, 22);
  p.path(out);
  if (kind === "raw") {
    p.fill(p.rg(0, 1, 0.5, 10, [[0, "#e9b6a8"], [0.7, "#cf7f76"], [1, "#9c3c3e"]]));
    p.clip(() => p.path(out));
    for (let i = 0; i < 40; i++) { const x = mix(-6, 6, r()); p.path([[x, -10], [x + mix(-1, 1, r()), 0], [x + mix(-1.5, 1.5, r()), 10]], false).stroke("rgba(160,40,45,0.25)", 0.25); }   // Muskelfasern
    p.mottle(r, 120, -6, -10, 6, 10, 0.2, 0.6, "rgba(250,225,215,0.12)");
    for (let i = 0; i < 6; i++) p.vessels(r, mix(-4, 4, r()), mix(-8, 8, r()), r() * 6.3, 3, 0.12, "rgba(150,10,25,0.6)", 2);
    p.restore();
  } else if (kind === "fibrin") {
    p.fill(p.rg(0, 1, 0.5, 10, [[0, "#f3ecc8"], [0.75, "#e6d9a6"], [1, "#c99a7c"]]));
    p.clip(() => p.path(out)); p.mottle(r, 160, -6, -10, 6, 10, 0.2, 0.9, (rr) => `rgba(${rr() < 0.5 ? "255,255,240" : "205,180,120"},${0.15 + 0.15 * rr()})`); p.restore();
  } else {
    p.fill(p.rg(0, 1, 0.5, 10, [[0, "#dc8f8a"], [0.8, "#c86d6c"], [1, "#a94c50"]]));
    p.clip(() => p.path(out)); p.mottle(r, 120, -6, -10, 6, 10, 0.2, 0.7, "rgba(255,215,205,0.12)");
    for (let i = 0; i < 4; i++) p.vessels(r, mix(-4, 4, r()), mix(-8, 8, r()), r() * 6.3, 3, 0.09, "rgba(150,30,40,0.45)", 2); p.restore();
  }
  p.innerShadow(() => p.path(out), 2.8, "rgba(50,0,8,0.85)", -0.4, -0.8);
  p.shine(0.6, 3, 1.8, 0.9, 0.35);
  return p;
}

// ---- Hintergrund: Rachenhinterwand, hintere Gaumenbögen, Mandelnischen ---------------------------------------------
export function backLayer(inflamed) {
  const p = new Paper(W, H, K), r = rng(11);
  p.clear("#0b0605");
  p.clip(() => p.path(MOUTH));
  p.poly([[-40, -40], [40, -40], [40, 40], [-40, 40]]).fill(p.rg(0, -3, 1, 26, [[0, "#3a0f12"], [0.5, "#6a2328"], [1, "#2a0a0c"]]));
  // Rachenhinterwand mit Lymphknötchen
  const wall = [[-8.5, 9], [8.5, 9], [10.5, -2], [9.5, -14], [-9.5, -14], [-10.5, -2]];
  p.path(wall).fill(p.rg(0, 1, 1, 14, [[0, rgb(lerpC([196, 92, 92], RED, inflamed * 0.4))], [0.7, "#8f3438"], [1, "#4a1216"]]));
  p.clip(() => p.path(wall));
  p.mottle(r, 300, -11, -14, 11, 10, 0.2, 0.8, (rr) => `rgba(${rr() < 0.5 ? "255,190,180" : "90,10,20"},${0.06 + 0.06 * rr()})`);
  for (let i = 0; i < 22; i++) { const x = mix(-8, 8, r()), y = mix(-10, 7, r()), rr2 = mix(0.5, 1.2, r()); p.ellipse(x, y, rr2, rr2 * 0.8).fill(p.rg(x - 0.2, y + 0.3, 0.05, rr2, [[0, "rgba(240,160,150,0.9)"], [1, "rgba(180,70,70,0)"]])); p.shine(x - 0.2, y + 0.3, rr2 * 0.4, rr2 * 0.25, 0.4); }
  for (let i = 0; i < 9; i++) p.vessels(r, mix(-8, 8, r()), mix(-12, 8, r()), r() * 6.3, mix(4, 7, r()), 0.14, "rgba(130,20,32,0.5)", 3);
  p.restore();
  p.innerShadow(() => p.path(wall), 3, "rgba(30,0,4,0.8)");
  // Abgang nach unten in den Kehlkopfeingang: dunkel
  p.ellipse(0, -14, 9, 4).fill(p.rg(0, -14, 0.5, 9, [[0, "rgba(10,2,3,0.95)"], [1, "rgba(30,6,8,0)"]]));
  // hintere Gaumenbögen und Nischen
  for (const sd of [1, -1]) {
    const post = [[sd * 4.6, 9.6], [sd * 8.4, 6.4], [sd * 10, -2], [sd * 10.4, -15], [sd * 8.6, -15], [sd * 8.2, -2], [sd * 7, 4.6], [sd * 3.6, 8.6]];
    const niche = p.blob(BED(sd)[0] + sd * 0.6, BED(sd)[1], 7.6, 11.5, 0.04, 5 + sd, 22);
    p.path(niche).fill(p.rg(BED(sd)[0], BED(sd)[1], 1, 11, [[0, "#7a2a2e"], [1, "#3a0e12"]]));
    p.path(post).fill(p.lg(sd * 7, 0, sd * 10.4, 0, [[0, rgb(lerpC([190, 96, 96], RED, inflamed * 0.45))], [1, "#7a2a30"]]));
    p.clip(() => p.path(post)); p.mottle(r, 80, sd * 4, -16, sd * 13, 10, 0.2, 0.6, "rgba(255,210,200,0.1)"); p.vessels(r, sd * 9, 4, -1.7, 12, 0.12, "rgba(140,20,30,0.5)", 2); p.restore();
    p.innerShadow(() => p.path(post), 1.6, "rgba(40,0,6,0.7)"); p.shine(sd * 8.6, 2, 0.5, 3, 0.25, sd * 0.2);
  }
  p.restore();
  return p;
}

// ---- Vordergrund: vordere Gaumenbögen, Gaumensegel mit Zäpfchen, Zunge, Spatel, Zähne, Lippen, Gesicht ---------------
export function frontLayer(inflamed, only = false) {
  const p = new Paper(W, H, K), r = rng(23);
  // Gaumen und vordere Bögen als ein Vorhang: oben geschlossen, unten seitlich bis zur Zunge
  const curtain = [];
  curtain.push([-30, 30], [30, 30], [30, -30], [22, -30], [21.4, -16], [20, -6], [17.6, 2], [13.6, 7.2], [8, 9.4], [3.2, 9.6], [2.2, 8], [-2.2, 8], [-3.2, 9.6], [-8, 9.4], [-13.6, 7.2], [-17.6, 2], [-20, -6], [-21.4, -16], [-22, -30], [-30, -30]);
  if (only) p.q.save(); else p.clip(() => p.path(MOUTH));
  const mc = rgb(lerpC(MUC, RED, inflamed * 0.35));
  p.poly(curtain).fill(p.rg(0, 14, 2, 30, [[0, "#e7a3a0"], [0.45, mc], [1, "#7c2a2e"]]));
  p.clip(() => p.poly(curtain));
  p.mottle(r, 500, -26, -26, 26, 24, 0.2, 0.8, (rr) => `rgba(${rr() < 0.5 ? "255,215,205" : "120,20,30"},${0.04 + 0.06 * rr()})`);
  for (let i = 0; i < 16; i++) p.vessels(r, mix(-20, 20, r()), mix(6, 18, r()), r() * 6.3, mix(4, 8, r()), 0.13, "rgba(150,25,40,0.45)", 3);
  // Mittellinie des Gaumens (Raphe) und Querfalten vorn
  p.path([[0, 22], [0.2, 16], [0, 11]], false).stroke("rgba(255,225,215,0.35)", 0.5);
  for (let i = 0; i < 4; i++) { const y = 17 + i * 1.6; p.path([[-6 + i, y], [0, y + 0.6], [6 - i, y]], false).stroke("rgba(160,60,60,0.25)", 0.35); }
  p.restore();
  // Kanten der Bögen: hell, mit Schatten darunter (Tiefe)
  for (const sd of [1, -1]) {
    const edge = [[sd * 3.2, 9.6], [sd * 8, 9.4], [sd * 13.6, 7.2], [sd * 17.6, 2], [sd * 20, -6], [sd * 21.4, -16]];
    p.path(edge.map(([x, y]) => [x + sd * 0.4, y - 0.6]), false).stroke("rgba(40,0,6,0.55)", 1.6);
    p.path(edge, false).stroke("rgba(255,215,205,0.45)", 0.55); p.shine(sd * 16.4, 3.6, 2.2, 0.7, 0.4, sd * 0.8);
  }
  if (only) return p;
  // Zäpfchen
  const uv = [[-2.4, 9], [2.4, 9], [2.6, 4], [2.2, 0.6], [1.2, -1.6], [0, -2], [-1.2, -1.6], [-2.2, 0.6], [-2.6, 4]];
  p.dropShadow(() => p.path(uv), 2, "rgba(20,0,4,0.8)", 0.3, -0.8);
  p.path(uv).fill(p.lg(-2.6, 0, 2.6, 0, [[0, "#a0414a"], [0.45, rgb(lerpC([232, 140, 138], RED, inflamed * 0.3))], [1, "#9a3a42"]]));
  p.clip(() => p.path(uv)); p.vessels(r, -0.6, 7, -1.6, 6, 0.08, "rgba(150,20,35,0.5)", 2); p.vessels(r, 0.8, 6, -1.4, 5, 0.08, "rgba(150,20,35,0.5)", 2); p.restore();
  p.shine(-0.6, 2.2, 0.8, 2.2, 0.6);
  // Zunge, vom Spatel nach unten gedrückt
  const tongue = [[-24, -14], [-15, -12.2], [-6, -11.4], [6, -11.4], [15, -12.2], [24, -14], [26, -30], [-26, -30]];
  p.path(tongue).fill(p.rg(0, -12, 1, 18, [[0, "#d98585"], [0.6, "#c46a6c"], [1, "#7a2c30"]]));
  p.clip(() => p.path(tongue)); p.mottle(r, 900, -26, -26, 26, -11, 0.12, 0.35, (rr) => `rgba(${rr() < 0.6 ? "250,205,200" : "150,50,60"},${0.18 + 0.2 * rr()})`); p.restore();
  p.innerShadow(() => p.path(tongue), 1.4, "rgba(255,230,220,0.35)", 0, -0.6);
  // Zungenspatel des Mundsperrers: poliertes Blatt mit Rillen
  const blade = [[-7.2, -11.2], [7.2, -11.2], [8.6, -30], [-8.6, -30]];
  p.dropShadow(() => p.poly(blade), 1.6, "rgba(20,0,0,0.8)", 0, -0.8);
  p.poly(blade).fill(p.lg(-8.6, 0, 8.6, 0, [[0, "#5d656c"], [0.18, "#c9d1d7"], [0.32, "#f3f6f8"], [0.5, "#9aa3aa"], [0.7, "#dfe5ea"], [0.88, "#7d868d"], [1, "#4a5157"]]));
  for (let i = 0; i < 3; i++) { const y = -14.5 - i * 4; p.path([[-5.6, y], [5.6, y]], false).stroke("rgba(60,66,72,0.3)", 0.2); p.path([[-5.6, y - 0.25], [5.6, y - 0.25]], false).stroke("rgba(255,255,255,0.25)", 0.12); }
  p.path([[-7.2, -11.2], [7.2, -11.2]], false).stroke("rgba(255,255,255,0.6)", 0.3);
  p.restore();
  // Mundrand: Zähne oben, Lippen und Gesicht außen
  p.clip(() => p.path(MOUTH));
  for (let i = -3; i <= 3; i++) { const x = i * 4.6, y = 19.6 - Math.abs(i) * 1.2 - (Math.abs(i) > 1 ? 0.6 : 0), w = Math.abs(i) > 2 ? 3.3 : 4.1;
    const tooth = [[x - w / 2, y + 4], [x + w / 2, y + 4], [x + w / 2 - 0.2, y + 0.8], [x + w * 0.3, y - 0.4], [x - w * 0.3, y - 0.4], [x - w / 2 + 0.2, y + 0.8]];
    p.path(tooth).fill(p.lg(x, y + 4, x, y - 0.4, [[0, "#cfc6b2"], [0.5, "#f4efe4"], [1, "#e9e2d2"]])); p.path(tooth).stroke("rgba(120,100,80,0.45)", 0.16); p.shine(x - w * 0.15, y + 1.6, w * 0.16, 1.2, 0.7); }
  p.restore();
  // Bügel des Mundsperrers über den Zähnen
  p.path([[-17, 22.6], [-8, 24.2], [0, 24.6], [8, 24.2], [17, 22.6]], false).stroke("#6c757c", 1.9).stroke("#d7dde2", 1.1);
  const outer = []; for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; outer.push([Math.cos(a) * 70, Math.sin(a) * 50]); }
  // Lippen und Gesicht: Ringfläche um die Mundöffnung
  const ring = () => { p.path(outer); const q = p.q; const m = MOUTH.slice().reverse(); q.moveTo(p.X(m[0][0]), p.Y(m[0][1])); for (const [x, y] of m) q.lineTo(p.X(x), p.Y(y)); q.closePath(); };
  ring(); p.q.fillStyle = p.rg(0, -1, 20, 64, [[0, "#b55e5c"], [0.12, "#c87a72"], [0.2, "#c99079"], [0.5, "#6a4436"], [1, "#0b0605"]]); p.q.fill("evenodd");
  // Lippenrot: Ring direkt an der Öffnung
  const lip = MOUTH.map(([x, y]) => [x * 1.13, y * 1.13 - 0.2]);
  p.q.save(); ring(); p.q.clip("evenodd"); p.path(lip).fill(p.rg(0, -1, 22, 30, [[0, "#9e3f44"], [0.5, "#c06a6c"], [1, "rgba(190,110,100,0)"]])); p.restore();
  p.innerShadow(() => p.path(MOUTH), 3.2, "rgba(20,0,4,0.9)");
  p.path(MOUTH).stroke("rgba(255,220,210,0.35)", 0.35);
  for (const [x, y] of [[-14, 20.8], [12, -24.2], [-6, -25.4]]) p.shine(x, y, 3, 0.7, 0.45);
  return p;
}

// ---- Querschnitt durch den Rachen in Höhe der Mandeln (von oben gesehen) --------------------------------------------
export function sectionStatic(p) {
  const r = rng(31);
  p.clear("#1b1316");
  const body = p.blob(0, -2, 34, 22, 0.02, 3, 40);
  p.path(body).fill(p.rg(0, 0, 4, 34, [[0, "#d9a48a"], [1, "#b98166"]]));
  p.clip(() => p.path(body)); p.mottle(r, 900, -36, -26, 36, 22, 0.3, 1.2, (rr) => `rgba(${rr() < 0.5 ? "250,220,200" : "150,90,70"},0.08)`);
  // Unterkieferäste (Knochen) seitlich vorn
  for (const sd of [1, -1]) { const b = [[sd * 20, 12], [sd * 27, 8], [sd * 28, -1], [sd * 25, -2], [sd * 22, 6]]; p.path(b).fill("#eadfc6"); p.path(b).stroke("#c8b892", 0.5); }
  // Wirbelsäule hinten
  p.ellipse(0, -17, 7.5, 5).fill("#eadfc6"); p.ellipse(0, -17, 7.5, 5).stroke("#c8b892", 0.6); p.ellipse(0, -17, 4.8, 3).fill("#e2d2ad");
  // Schlundmuskeln (rot) und Kaumuskeln
  const constr = [[-15, 2], [-12, -8], [-6, -11.5], [6, -11.5], [12, -8], [15, 2], [12.6, 2.4], [10, -6], [5, -9], [-5, -9], [-10, -6], [-12.6, 2.4]];
  p.path(constr).fill("#b0473f");
  for (const sd of [1, -1]) { const m = p.blob(sd * 23, -2, 4.5, 8, 0.05, 7 + sd, 18); p.path(m).fill("#a8463e"); p.clip(() => p.path(m)); for (let i = 0; i < 12; i++) p.path([[sd * 20 + i * 0.6 * sd, 6], [sd * 21 + i * 0.6 * sd, -10]], false).stroke("rgba(80,10,10,0.25)", 0.2); p.restore(); }
  // Zunge vorn
  const tg = [[-11, 3], [-9, 14], [0, 18], [9, 14], [11, 3], [5, 1.5], [-5, 1.5]];
  p.path(tg).fill(p.rg(0, 8, 1, 14, [[0, "#d27f7d"], [1, "#a8504f"]])); p.clip(() => p.path(tg)); p.mottle(r, 200, -12, 1, 12, 18, 0.15, 0.35, "rgba(250,200,200,0.25)"); p.restore();
  p.restore();
}
export function sectionLayer(p, st) {
  // st: swell 0..1, pull (Mandel zur Mitte gezogen) 0..1, gone 0..1 (rechte Mandel entfernt), gone2 (linke), heal 0..1
  const air = [[-9, 2.4], [-7, -3], [-4.6, -8], [4.6, -8], [7, -3], [9, 2.4], [5, 1.8], [-5, 1.8]];
  // Luftweg wird durch geschwollene Mandeln eng
  const pinch = 3.2 * st.swell;
  const airS = air.map(([x, y]) => [x - Math.sign(x) * (Math.abs(y + 3) < 6 ? pinch * (1 - Math.abs(y + 3) / 6) : 0), y]);
  p.path(airS).fill("#2a1d20");
  p.innerShadow(() => p.path(airS), 1.2, "rgba(0,0,0,0.7)");
  for (const sd of [1, -1]) {
    const gone = sd > 0 ? st.gone : st.gone2;
    // Mandelbett zwischen den Gaumenbögen: Kapsel liegt auf dem Schlundmuskel
    const bed = p.blob(sd * 11.2, -3.2, 3.2, 5.2, 0.03, 4, 18);
    p.path(bed).fill(gone > 0.5 ? (st.heal > 0.5 ? "#c9706e" : st.fibrin > 0.5 ? "#efe4b8" : "#b8504c") : "#cf8a80");
    p.path(bed).stroke("#f1e6d2", 0.35);
    if (gone < 0.999) {
      const k = 1 + 0.32 * st.swell, cx = sd * (11 - 2.2 * st.swell - 3.5 * (sd > 0 ? st.pull : st.pull2 || 0)), cy = -3 + 6 * gone;
      const ton = p.blob(cx, cy, 3.4 * k, 4.8 * k, 0.07, 9 + sd, 22);
      p.q.save(); p.q.globalAlpha = 1 - gone;
      p.path(ton).fill(p.rg(cx, cy, 0.5, 5.5 * k, [[0, rgb(lerpC([222, 130, 126], [190, 56, 62], st.swell))], [1, rgb(lerpC([176, 80, 82], [130, 26, 36], st.swell))]]));
      for (let i = 0; i < 4; i++) p.path([[cx - sd * 3 * k, cy + (i - 1.5) * 2], [cx - sd * 0.8, cy + (i - 1.5) * 1.6]], false).stroke("rgba(90,10,20,0.7)", 0.25);
      p.path(ton).stroke("rgba(255,225,215,0.4)", 0.25); p.q.restore();
    }
  }
}

// ---- Instrumente -------------------------------------------------------------------------------------------------
const STEEL = () => new THREE.MeshPhysicalMaterial({ color: 0xc9d0d6, metalness: 1, roughness: 0.22, envMapIntensity: 1.6, side: THREE.DoubleSide });
const SATIN = () => new THREE.MeshPhysicalMaterial({ color: 0x9aa3ab, metalness: 1, roughness: 0.45, envMapIntensity: 1.4, side: THREE.DoubleSide });
// langes Skalpell (Klinge Nr. 12, sichelförmig) am schlanken Griff; Ursprung an der Spitze, Schaft +Y
export function longScalpel() {
  const g = new THREE.Group(), s = new THREE.Shape();
  s.moveTo(0, 0); s.quadraticCurveTo(0.0016, 0.0015, 0.0018, 0.0062); s.lineTo(0.0012, 0.0115); s.lineTo(-0.0011, 0.0115); s.quadraticCurveTo(-0.0012, 0.004, 0, 0);
  const b = new THREE.ExtrudeGeometry(s, { depth: 0.00008, bevelEnabled: true, bevelThickness: 0.0001, bevelSize: 0.00008, bevelSegments: 2, curveSegments: 16 }); b.translate(0, 0, -0.00004);
  g.add(new THREE.Mesh(b, new THREE.MeshPhysicalMaterial({ color: 0xe9eef2, metalness: 1, roughness: 0.1, envMapIntensity: 2.2, side: THREE.DoubleSide })));
  const neck = new THREE.CylinderGeometry(0.0011, 0.0013, 0.07, 14); neck.translate(0, 0.0115 + 0.035, 0); g.add(new THREE.Mesh(neck, STEEL()));
  const h = new THREE.BoxGeometry(0.0062, 0.09, 0.0026); h.translate(0, 0.126, 0); g.add(new THREE.Mesh(h, SATIN()));
  for (let i = 0; i < 18; i++) { const k = new THREE.BoxGeometry(0.0064, 0.0006, 0.0028); k.translate(0, 0.1 + i * 0.0026, 0); g.add(new THREE.Mesh(k, STEEL())); }
  return g;
}
// bipolare Pinzette in Bajonettform: zwei blau isolierte Branchen mit blanken Spitzen; pinch(o, k) 0 offen … 1 zu
export function bipolar() {
  const g = new THREE.Group(), blue = new THREE.MeshPhysicalMaterial({ color: 0x2f5fa8, roughness: 0.35, clearcoat: 0.6 });
  for (const k of [1, -1]) {
    const arm = new THREE.Group(); arm.userData.k = k; g.add(arm);
    const tip = new THREE.CylinderGeometry(0.0005, 0.00028, 0.012, 10); tip.translate(0, 0.006, 0); arm.add(new THREE.Mesh(tip, STEEL()));
    const sh = new THREE.CylinderGeometry(0.0011, 0.0006, 0.1, 12); sh.translate(0, 0.062, 0); arm.add(new THREE.Mesh(sh, blue));
    const plug = new THREE.CylinderGeometry(0.0012, 0.0012, 0.012, 10); plug.translate(0, 0.118, 0); arm.add(new THREE.Mesh(plug, SATIN()));
  }
  const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.124, 0), new THREE.Vector3(0, 0.14, 0.004), new THREE.Vector3(0.01, 0.17, 0.02)]), 12, 0.0016, 8);
  g.add(new THREE.Mesh(cable, new THREE.MeshPhysicalMaterial({ color: 0x3a3f45, roughness: 0.6 })));
  pinch(g, 0); return g;
}
export function pinch(g, k) { for (const a of g.children) if (a.userData.k) { a.position.x = a.userData.k * 0.0016 * (1 - k); a.rotation.z = -a.userData.k * 0.02 * (1 - k); } }

// ---- Aufbau --------------------------------------------------------------------------------------------------------
export function buildTonsilView(O, Osec) {
  const B = new Board(O, W, H, Math.round(W * K));
  const back = [backLayer(0), backLayer(1)], front = [frontLayer(0), frontLayer(1)];
  const ton = [[tonsilSprite(false, 3), tonsilSprite(true, 3)], [tonsilSprite(false, 8), tonsilSprite(true, 8)]];
  const bed = [["raw", "fibrin", "healed"].map((k) => bedSprite(k, 12)), ["raw", "fibrin", "healed"].map((k) => bedSprite(k, 15))];
  // Querschnitt (zweites Bild)
  const S = new Board(Osec, 80, 54, 1100), stat = new Paper(80, 54, S.K); sectionStatic(stat);
  // pro Seite: pull (Zug zur Mitte), cut (Schnitt am Bogen), lift (Ablösen von oben nach unten), out (Mandel draußen), bleed, coag
  const st = { infl: 0, swell: 0, side: [{}, {}], fibrin: 0, heal: 0, spark: null, time: 0 };
  const sides = [1, -1];
  // Lage der Mandel im Bild abhängig vom Zustand
  const pose = (i) => {
    const sd = sides[i], s = st.side[i], [x0, y0] = TON(sd), sw = st.swell;
    const lift = s.lift || 0, out = s.out || 0;
    // Drehpunkt am unteren Pol: beim Ablösen kippt die Mandel nach innen unten
    const ang = sd * (0.12 * (s.pull || 0) + 0.85 * lift);
    const k = 1 + 0.34 * sw + 0.25 * out;
    let x = x0 - sd * (1.6 * sw + 2.4 * (s.pull || 0) + 2.5 * lift), y = y0 - 2.2 * lift;
    x = mix(x, sd * 3, out); y = mix(y, 2, out);
    return { x, y, ang, k, alpha: 1 - clamp01((out - 0.6) / 0.4) };
  };
  const grabPoint = (i) => { const p = pose(i), sd = sides[i]; return [p.x - sd * 2.2 * p.k * Math.cos(p.ang), p.y + 2.6 * p.k]; };
  const paint = () => {
    const q = (v, n = 60) => Math.round(v * n);
    const sig = [q(st.infl, 20), q(st.swell), q(st.fibrin, 30), q(st.heal, 30), st.spark ? q(st.time, 20) : 0, ...st.side.flatMap((s) => [q(s.pull || 0), q(s.cut || 0), q(s.lift || 0), q(s.out || 0), q(s.bleed || 0, 20), q(s.coag || 0, 20)])].join(",");
    B.paint(sig, () => {
      B.clear("#0b0605");
      if (st.infl < 0.999) B.sprite(back[0], 0, 0); B.sprite(back[1], 0, 0, 0, 1, 1, st.infl);
      for (let i = 0; i < 2; i++) {
        const sd = sides[i], s = st.side[i], [bx, by] = BED(sd);
        const exposed = Math.max(s.lift || 0, s.out || 0);
        if (exposed > 0.01 || st.fibrin > 0 || st.heal > 0) {
          const k = 1 + 0.15 * st.swell;
          if (st.heal < 0.999 && st.fibrin < 0.999) B.sprite(bed[i][0], bx, by, 0, sd * k, k);
          B.sprite(bed[i][1], bx, by, 0, sd * k, k, st.fibrin * (1 - st.heal));
          B.sprite(bed[i][2], bx, by, 0, sd * k, k, st.heal);
          // Blutpunkte und Verschorfung
          if ((s.bleed || 0) > 0.01) { const rr = rng(40 + i);
            for (let j = 0; j < 4; j++) { const x = bx + sd * mix(-2.5, 2.5, rr()), y = by + mix(-6, 5, rr()), c = clamp01((s.coag || 0) * 4 - j);
              B.ellipse(x, y, 0.7 * s.bleed, 0.7 * s.bleed).fill(rgb(lerpC([150, 0, 14], [92, 52, 38], c), 0.95));
              if (c < 0.5) { B.path([[x, y], [x + 0.3, y - 1.6 * s.bleed], [x, y - 3 * s.bleed]], false).stroke("rgba(150,0,14,0.85)", 0.45 * s.bleed); B.shine(x - 0.2, y + 0.2, 0.3, 0.2, 0.8); }
              else B.ellipse(x, y, 1.1 * s.bleed, 1.1 * s.bleed).stroke("rgba(240,230,210,0.5)", 0.25); } }
        }
        // Mandel
        const p = pose(i);
        if ((s.out || 0) < 0.999) {
          const spr = ton[i];
          const ox = 0, oy = -8.6;      // Drehpunkt unten
          if (st.infl < 0.999) B.sprite(spr[0], p.x, p.y, p.ang, sd * p.k, p.k, p.alpha, ox, oy);
          B.sprite(spr[1], p.x, p.y, p.ang, sd * p.k, p.k, p.alpha * st.infl, ox, oy);
        }
      }
      if (st.infl < 0.999) B.sprite(front[0], 0, 0); B.sprite(front[1], 0, 0, 0, 1, 1, st.infl);
      // Stirnlampe: Licht in der Mitte, zum Rand hin dunkler
      B.q.save(); B.q.globalCompositeOperation = "multiply"; B.poly([[-70, -50], [70, -50], [70, 50], [-70, 50]]).fill(B.rg(0, -1, 10, 50, [[0, "#ffffff"], [0.5, "#e2dad6"], [1, "#2a2320"]])); B.q.restore();
      // Schnitt in die Schleimhaut am vorderen Gaumenbogen: entsteht mit dem Messer, klafft beim Ablösen
      for (let i = 0; i < 2; i++) {
        const s = st.side[i], c = s.cut || 0; if (c <= 0) continue;
        const pts = B.partial(CUT(sides[i]), c), gap = 0.35 + 0.9 * Math.max(s.lift || 0, s.out || 0);
        const fade = 1 - 0.75 * Math.max(st.fibrin, st.heal); if (pts.length > 1) { B.path(pts, false).stroke(`rgba(110,0,12,${0.95 * fade})`, gap * (1 - 0.5 * st.heal)); B.path(pts, false).stroke(`rgba(200,30,40,${0.9 * fade})`, gap * 0.5); }
        if ((s.out || 0) < 0.5) for (let j = 1; j < pts.length; j += 2) { const [x, y] = pts[j]; B.ellipse(x + 0.2, y - 0.4, 0.35, 0.5).fill("rgba(160,0,16,0.9)"); }
      }
      // Funken der bipolaren Pinzette
      if (st.spark) { const [x, y] = st.spark; for (let j = 0; j < 3; j++) B.ellipse(x, y, 1.6 + j * 0.8, 1.6 + j * 0.8).fill(`rgba(255,250,235,${0.25 - j * 0.07})`); B.ellipse(x, y, 0.5, 0.5).fill("rgba(255,255,255,0.95)"); }
    });
    // Querschnitt
    const sig2 = [q(st.fibrin, 4), q(st.swell), q(st.side[0].out || 0), q(st.side[1].out || 0), q(st.heal, 10), q(st.side[0].pull || 0)].join(",");
    S.paint(sig2, () => { S.clear(); S.sprite(stat, 0, 0);
      sectionLayer(S, { fibrin: st.fibrin, swell: st.swell, gone: clamp01(st.side[0].out || 0), gone2: clamp01(st.side[1].out || 0), heal: st.heal, pull: Math.max(st.side[0].pull || 0, st.side[0].lift || 0) * 0.6, pull2: Math.max(st.side[1].pull || 0, st.side[1].lift || 0) * 0.6 }); });
  };
  return { B, S, st, pose, grabPoint, paint, CUT, BED, TON, sides };
}
