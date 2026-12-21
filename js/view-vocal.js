// Stimmlippen: Blick durch das Laryngoskop (gemalt, etwa dreifach vergrößert) und ein Schnitt durch die Stimmlippe.
// Vorne (vordere Kommissur) ist oben, die Stellknorpel liegen unten, wie beim Blick des Operateurs vom Kopfende.
import * as THREE from "three";
import { Paper, Board, rng, rgb, lerpC, mix, clamp01 } from "./painted.js";

const K = 12, W = 128, H = 80, R = 33;                 // R: Sichtfeld des Laryngoskops
const AC = [0, 20];                                      // vordere Kommissur
const FL = 40;                                           // Länge der Stimmlippe (gemalt)
const ANG_OPEN = 0.3, ANG_SURG = 0.16;

// Stimmlippe als Band, das von der vorderen Kommissur senkrecht nach unten zeigt (Drehpunkt oben); sd = Seite im Bild
function foldSprite(sd, seed) {
  const p = new Paper(14, FL + 6, K), r = rng(seed), top = FL / 2 + 1;
  // medialer Rand (frei, scharf) bei x = 0, lateral bis in die Tasche
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, y = top - t * FL, w = 1 + 3.6 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.7; pts.push([sd * -0.2, y]); }
  const lat = []; for (let i = 16; i >= 0; i--) { const t = i / 16, y = top - t * FL, w = 0.8 + 4 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.6; lat.push([sd * w, y]); }
  const shape = [...pts, ...lat];
  p.poly(shape).fill(p.lg(0, 0, sd * 5, 0, [[0, "#fbf8f2"], [0.35, "#efe8de"], [0.8, "#e2c8c0"], [1, "#cf9a96"]]));
  p.clip(() => p.poly(shape));
  for (let i = 0; i < 5; i++) { const x = sd * mix(1.2, 3.6, r()); p.vessels(r, x, top - 2, -Math.PI / 2 + sd * 0.05, FL * 0.9, 0.07, "rgba(200,60,70,0.45)", 1); }
  p.mottle(r, 120, -6, -top, 6, top, 0.15, 0.5, "rgba(255,255,255,0.12)");
  p.restore();
  p.path(pts, false).stroke("rgba(255,255,255,0.9)", 0.22);
  p.shine(sd * 1.2, 0, 0.9, FL * 0.3, 0.55);
  return p;
}
function polypSprite() {
  const p = new Paper(10, 10, K), r = rng(7), out = p.blob(0, 0, 2.8, 3.2, 0.06, 4, 18);
  p.path(out).fill(p.rg(-0.6, 0.6, 0.2, 3.6, [[0, "#f4a3a2"], [0.55, "#d55a64"], [1, "#9b2032"]]));
  p.clip(() => p.path(out)); for (let i = 0; i < 4; i++) p.vessels(r, mix(-1.5, 1.5, r()), mix(-2, 2, r()), r() * 6.3, 2.4, 0.09, "rgba(130,10,30,0.8)", 2); p.restore();
  p.innerShadow(() => p.path(out), 1, "rgba(80,0,10,0.6)");
  p.shine(-0.7, 1, 1, 0.6, 0.8); p.shine(0.8, -1.2, 0.4, 0.3, 0.5);
  return p;
}
function stillLayer(back) {
  const p = new Paper(W, H, K), r = rng(back ? 3 : 4);
  if (back) {
    p.clear("#050303");
    // tief unten: Luftröhre mit Knorpelringen
    p.ellipse(0, -2, 14, 18).fill(p.rg(0, -4, 1, 18, [[0, "#1a0607"], [0.5, "#4a1a1c"], [1, "#7a3034"]]));
    for (let i = 0; i < 5; i++) p.ellipse(0, -2 - i * 2, 11 - i * 1.6, 13 - i * 2.2).stroke(`rgba(230,190,180,${0.18 - i * 0.03})`, 0.6);
    // Taschenfalten (falsche Stimmlippen) und Ventrikel
    for (const sd of [1, -1]) {
      const vf = [[sd * 2.5, 23], [sd * 10, 18], [sd * 19, 2], [sd * 22, -14], [sd * 17, -20], [sd * 13, -10], [sd * 9, 4], [sd * 4, 18]];
      p.path(vf).fill(p.lg(sd * 4, 0, sd * 21, 0, [[0, "#9a3b44"], [0.35, "#d27a7c"], [1, "#a8484e"]]));
      p.clip(() => p.path(vf)); p.mottle(r, 200, sd * 2, -20, sd * 23, 24, 0.2, 0.6, "rgba(255,210,200,0.1)"); for (let i = 0; i < 6; i++) p.vessels(r, sd * mix(8, 18, r()), mix(-12, 16, r()), -Math.PI / 2 + sd * 0.4, 10, 0.12, "rgba(150,20,35,0.5)", 2); p.restore();
      p.innerShadow(() => p.path(vf), 2, "rgba(40,0,6,0.7)"); p.shine(sd * 13, 4, 1.2, 6, 0.4, sd * 0.35);
      // Ventrikel: dunkle Spalte zwischen Taschenfalte und Stimmlippe
      p.path([[sd * 1.6, 21], [sd * 6.5, 12], [sd * 10.5, -2], [sd * 12, -12]], false).stroke("rgba(30,4,8,0.85)", 1.6);
    }
    // Aryepiglottische Falten und Kehlkopfrand
    const rim = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; rim.push([Math.cos(a) * 27, Math.sin(a) * 27 - 2]); }
    p.q.save(); p.path(rim); p.q.rect(p.X(-80), p.Y(60), 160 * K, 120 * K); p.q.clip("evenodd"); p.path(rim.map(([x, y]) => [x * 1.6, y * 1.5])).fill(p.rg(0, -2, 20, 44, [[0, "#c96a6e"], [1, "#5a1c20"]])); p.q.restore();
    p.innerShadow(() => p.path(rim), 3, "rgba(30,0,4,0.8)");
  } else {
    // Laryngoskop: Metallrand und dunkles Umfeld, Licht von oben
    const field = []; for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; field.push([Math.cos(a) * R * 1.06, Math.sin(a) * R * 1.0]); }
    p.q.save(); p.poly(field); p.q.rect(p.X(-80), p.Y(60), 160 * K, 120 * K); p.q.clip("evenodd"); p.clear("#0a0808");
    p.poly(field.map(([x, y]) => [x * 1.08, y * 1.1])).fill(p.lg(-R, 0, R, 0, [[0, "#30353a"], [0.3, "#b8c0c6"], [0.5, "#646b71"], [0.75, "#c9d0d5"], [1, "#30353a"]])); p.q.restore();
    p.poly(field).stroke("rgba(255,255,255,0.35)", 0.4);
    p.innerShadow(() => p.poly(field), 6, "rgba(0,0,0,0.85)");
  }
  return p;
}
function arySprite(sd) {
  const p = new Paper(14, 14, K), out = p.blob(0, 0, 5, 4.4, 0.05, 9, 16);
  p.path(out).fill(p.rg(-sd, 1, 0.5, 6, [[0, "#e9a6a4"], [0.6, "#c4686c"], [1, "#8a3036"]]));
  p.innerShadow(() => p.path(out), 1.4, "rgba(60,0,8,0.6)"); p.shine(-sd * 1.2, 1.4, 1.6, 0.9, 0.5);
  return p;
}

// ---- Schnitt durch beide Stimmlippen (von vorn) -----------------------------------------------------------------
function sectionPaint(p, st) {
  const r = rng(5);
  p.clear("#1b1316");
  // Schildknorpel außen, Ringknorpel unten
  for (const sd of [1, -1]) {
    const th = [[sd * 16, 22], [sd * 30, 20], [sd * 33, 0], [sd * 30, -14], [sd * 27, -14], [sd * 29.5, 0], [sd * 27, 17], [sd * 16, 19]];
    p.path(th).fill(p.lg(sd * 16, 0, sd * 33, 0, [[0, "#d6e3ea"], [1, "#a9c0cc"]])); p.path(th).stroke("#e9f2f6", 0.4);
    const cr = [[sd * 9, -16], [sd * 25, -14], [sd * 24, -24], [sd * 9, -22]]; p.path(cr).fill("#c8d8e1");
    // Muskel (Vocalis/Thyreoarytaenoideus), Reinke-Raum, Schleimhaut
    const mus = [[sd * 27, 8], [sd * 27, -12], [sd * 12, -12], [sd * 5.2, -2], [sd * 5.4, 1.6], [sd * 12, 6]];
    p.path(mus).fill("#b0473f"); p.clip(() => p.path(mus)); for (let i = 0; i < 20; i++) p.path([[sd * mix(6, 27, r()), 8], [sd * mix(6, 27, r()), -12]], false).stroke("rgba(80,10,10,0.25)", 0.2); p.restore();
    // Taschenfalte oben
    const ff = [[sd * 27, 18], [sd * 27, 10], [sd * 12, 8], [sd * 7.5, 11], [sd * 9, 16], [sd * 16, 18.5]];
    p.path(ff).fill("#d49a8a"); p.mottle(r, 60, sd * 8, 9, sd * 26, 18, 0.2, 0.6, "rgba(240,210,190,0.4)");
  }
  // Luftweg (dunkel)
  const gap = 0.5 + 3.5 * st.open;
  const air = [[-7.5, 22], [7.5, 22], [9, 12], [gap + 1.6, 1], [gap, -0.2], [gap + 1, -3], [8.5, -14], [8.5, -24], [-8.5, -24], [-8.5, -14], [-gap - 1, -3], [-gap, -0.2], [-gap - 1.6, 1], [-9, 12]];
  p.path(air).fill("#2a1d20");
  for (const sd of [1, -1]) {
    // Stimmlippenrand: Schleimhaut über dem lockeren Reinke-Raum
    const edge = [[sd * 12, 6], [sd * (gap + 2.4), 1.6], [sd * gap, 0], [sd * (gap + 0.6), -1.6], [sd * (gap + 2.6), -3], [sd * 12, -10]];
    p.path([...edge, [sd * 12, -12], [sd * 5, -2], [sd * 5.2, 1.4]], true).fill("#f1e2c4");
    p.path(edge, false).stroke("#f6d0c8", 0.55);
    // Polyp im Reinke-Raum der rechten Stimmlippe (im Bild links)
    if (sd < 0 && st.polyp > 0.01) {
      const k = st.polyp, b = p.blob(-gap + 1.1 - 1.6 * k, 0.2, 2.6 * k, 2.2 * k, 0.05, 3, 16);
      p.path(b).fill(p.rg(-gap - 0.6, 0.6, 0.1, 2.8, [[0, "#f2a2a0"], [1, "#c24654"]])); p.path(b).stroke("#f6d0c8", 0.4);
    }
    if (sd < 0 && st.raw > 0.01) p.path([[-gap - 0.2, 1.2], [-gap - 0.3, -1]], false).stroke(`rgba(200,40,50,${st.raw})`, 0.5);
  }
}

// mikrochirurgische Instrumente (lang, sehr schlank), Ursprung an der Spitze, Schaft +Y
const STEEL = () => new THREE.MeshPhysicalMaterial({ color: 0xc9d0d6, metalness: 1, roughness: 0.22, envMapIntensity: 1.6, side: THREE.DoubleSide });
export function microScissors() {
  const g = new THREE.Group();
  for (const k of [1, -1]) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(k * 0.0012, 0.0075); s.lineTo(0, 0.0078); s.lineTo(0, 0);
    const b = new THREE.ExtrudeGeometry(s, { depth: 0.0003, bevelEnabled: false }); b.translate(0, 0, k * 0.00016 - 0.00015); const m = new THREE.Mesh(b, STEEL()); m.userData.k = k;
    const piv = new THREE.Group(); piv.position.y = 0.0078; m.position.y = -0.0078; piv.add(m); piv.userData.k = k; g.add(piv); }
  const sh = new THREE.CylinderGeometry(0.0011, 0.0013, 0.2, 14); sh.translate(0, 0.0078 + 0.1, 0); g.add(new THREE.Mesh(sh, STEEL()));
  return g;
}
export function snip(g, k) { for (const c of g.children) if (c.userData.k) c.rotation.z = c.userData.k * 0.28 * k; }

export function buildVocalView(O, Osec) {
  const B = new Board(O, W, H, W * K), back = stillLayer(true), lens = stillLayer(false);
  const fold = [foldSprite(1, 3), foldSprite(-1, 5)], ary = [arySprite(1), arySprite(-1)], polyp = polypSprite();
  const S = new Board(Osec, 76, 54, 1000);
  const st = { open: 0.3, vib: 0, polyp: 0, pull: 0, cut: 0, gone: 0, raw: 0, tube: 0, time: 0 };
  // Polyp sitzt an der rechten Stimmlippe des Patienten (im Bild links), am Übergang vorderes/mittleres Drittel
  const PU = 0.36;
  const foldPoint = (sd, u, ang) => [AC[0] + sd * Math.sin(ang) * FL * u, AC[1] - Math.cos(ang) * FL * u];
  const polypPos = () => { const ang = st.ang, base = foldPoint(-1, PU, ang); return [base[0] + 1.6 + 3.2 * st.pull, base[1] + 0.6 * st.pull + 18 * st.gone]; };
  const paint = () => {
    const q = (v, n = 80) => Math.round(v * n);
    const vib = st.vib > 0 ? Math.round((st.time * 40) % 4) : 0;
    const sig = [q(st.ang, 400), vib, q(st.polyp, 40), q(st.pull), q(st.cut), q(st.gone), q(st.raw, 20), q(st.tube, 10)].join(",");
    B.paint(sig, () => {
      B.clear("#050303"); B.sprite(back, 0, 0);
      const ang = st.ang;
      // Beatmungstubus zwischen den hinteren Stimmlippenenden (nur in Narkose)
      if (st.tube > 0.01) { B.q.save(); B.q.globalAlpha = st.tube;
        const tb = [[-4.6, -8], [4.6, -8], [5.6, -40], [-5.6, -40]]; B.poly(tb).fill(B.lg(-5.6, 0, 5.6, 0, [[0, "rgba(180,190,200,0.75)"], [0.35, "rgba(245,248,250,0.85)"], [0.6, "rgba(210,220,228,0.8)"], [1, "rgba(150,160,170,0.75)"]]));
        B.path([[1.8, -8.4], [2.2, -40]], false).stroke("rgba(40,90,170,0.9)", 0.45); B.ellipse(0, -8, 4.6, 1.2).fill("rgba(40,30,30,0.85)"); B.q.restore(); }
      for (let i = 0; i < 2; i++) {
        const sd = i ? -1 : 1, a = ang + (st.vib > 0 ? 0.012 * Math.sin(vib * 1.6 + i) : 0);
        const end = foldPoint(sd, 1, a);
        B.sprite(ary[i], end[0] + sd * 3.6, end[1] - 2.6, sd * a * 0.6);
        B.sprite(fold[i], AC[0], AC[1], sd * a, 1, 1, 1, 0, FL / 2 + 1);
        if (st.vib > 0) B.sprite(fold[i], AC[0] - sd * 0.5, AC[1], sd * (a + 0.02), 1, 1, 0.35, 0, FL / 2 + 1);
      }
      // Polyp
      if (st.polyp > 0.01 && st.gone < 0.999) {
        const [x, y] = polypPos(), base = foldPoint(-1, PU, ang), k = Math.max(0.05, st.polyp);
        // Stiel, der sich beim Ziehen streckt und beim Schneiden durchtrennt wird
        if (st.gone < 0.01 && st.pull > 0.05) { const w = 2.2 * (1 - st.cut); if (w > 0.1) B.path([[base[0] + 0.6, base[1]], [x - 1.4, y]], false).stroke("rgba(214,110,118,0.95)", w); }
        B.sprite(polyp, x, y, 0, k * (1 + 0.1 * st.pull), k, 1 - clamp01((st.gone - 0.5) * 2));
      }
      // Wundrand nach Abtragung
      if (st.raw > 0.01) { const b = foldPoint(-1, PU, ang); B.ellipse(b[0] + 0.4, b[1], 0.7, 2.2, -ang).fill(`rgba(225,90,100,${0.8 * st.raw})`); }
      B.sprite(lens, 0, 0);
    });
    S.paint([q(st.open, 20), q(st.polyp, 30), q(st.raw, 10)].join(","), () => sectionPaint(S, { open: st.open, polyp: st.polyp, raw: st.raw }));
  };
  return { B, S, st, paint, polypPos, foldPoint, PU, AC, ANG_OPEN, ANG_SURG };
}
