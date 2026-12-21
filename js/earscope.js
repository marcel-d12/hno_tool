// Paukenröhrchen im Detail: Trommelfell, wie man es durch das Ohrmikroskop sieht, das Röhrchen und die Ohrinstrumente.
// Alles ist in Trommelfell-Koordinaten gebaut (Meter): Ursprung = Mitte des Trommelfells, +z = aus dem Gehörgang heraus,
// +y = oben, +x = im Bild rechts. a = +1: vorn liegt rechts (rechtes Ohr), a = -1: vorn liegt links (linkes Ohr).
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const DRUM_R = 0.0042;
// Trichterform des Trommelfells: Tiefe nach innen je Abstand von der Mitte (Spitze = Umbo)
const PROF = [[0, 0.00158], [0.0005, 0.0015], [0.0012, 0.00122], [0.0022, 0.00078], [0.0034, 0.00028], [DRUM_R, 0]];
export function drumDepth(r) {
  for (let i = 1; i < PROF.length; i++) if (r <= PROF[i][0]) { const [r0, h0] = PROF[i - 1], [r1, h1] = PROF[i]; return h0 + (h1 - h0) * (r - r0) / (r1 - r0); }
  return 0;
}
export const onDrum = (x, y, lift = 0, zs = 1) => V(x, y, -drumDepth(Math.hypot(x, y)) * zs + lift);
// Flächennormale (zeigt in den Gehörgang) an einer Stelle des Trommelfells
export function drumNormal(x, y, zs = 1) {
  const e = 0.00012, px = onDrum(x + e, y, 0, zs).sub(onDrum(x - e, y, 0, zs)), py = onDrum(x, y + e, 0, zs).sub(onDrum(x, y - e, 0, zs));
  return px.cross(py).normalize();
}

const STEEL = () => new THREE.MeshPhysicalMaterial({ color: 0xe2e7ec, metalness: 1, roughness: 0.3, envMapIntensity: 1.9, side: THREE.DoubleSide });
const SATIN = () => new THREE.MeshPhysicalMaterial({ color: 0xb9c1c9, metalness: 1, roughness: 0.5, envMapIntensity: 1.6, side: THREE.DoubleSide });
const quatY = (dir) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());

// ---- Trommelfell ----------------------------------------------------------------------------------
function discGeometry(lift = 0, rings = 36, seg = 96, R = DRUM_R) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
    const r = R * i / rings, t = j / seg * Math.PI * 2, x = r * Math.cos(t) * 0.94, y = r * Math.sin(t);   // leicht hochoval
    const p = onDrum(x, y, lift); pos.push(p.x, p.y, p.z); uv.push(0.5 + x / (2 * R), 0.5 + y / (2 * R));
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const k = i * (seg + 1) + j; idx.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// Zeichnung des Trommelfells nach einem Otoskopbild: perlgraue Membran, Hammergriff mit kurzem Fortsatz, Gefäße, Faserring, Pars flaccida
function paintDrum(a) {
  const N = 1024, c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d"), K = N / 2 / DRUM_R * 0.94 / 0.94, X = (x) => N / 2 + x * K, Y = (y) => N / 2 - y * K, R = DRUM_R;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = "#e6d8cc"; g.fillRect(0, 0, N, N);
  let gr = g.createRadialGradient(X(0), Y(0), 0, X(0), Y(0), R * K);
  gr.addColorStop(0, "#c2bab6"); gr.addColorStop(0.45, "#b5adaa"); gr.addColorStop(0.85, "#c3b6ae"); gr.addColorStop(1, "#d8c8bc");
  g.fillStyle = gr; g.beginPath(); g.arc(X(0), Y(0), R * K, 0, 7); g.fill();
  const shade = (x, y, r, col) => { const q = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * K); q.addColorStop(0, col); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.beginPath(); g.arc(X(x), Y(y), r * K, 0, 7); g.fill(); };
  shade(a * 0.3 * R, -0.05 * R, 0.55 * R, "rgba(226,178,160,0.42)");            // Promontorium schimmert rosig durch
  shade(-a * 0.42 * R, 0.34 * R, 0.4 * R, "rgba(96,82,88,0.42)");               // Amboss-Steigbügel-Gegend hinten oben, dunkler
  shade(-a * 0.36 * R, -0.46 * R, 0.27 * R, "rgba(70,62,70,0.45)");             // Nische des runden Fensters
  shade(a * 0.5 * R, -0.5 * R, 0.5 * R, "rgba(255,255,255,0.10)");
  // langer Ambossschenkel als heller Schatten hinter dem Trommelfell
  g.strokeStyle = "rgba(238,228,214,0.28)"; g.lineWidth = 0.07 * R * K; g.lineCap = "round"; g.beginPath(); g.moveTo(X(-a * 0.3 * R), Y(0.62 * R)); g.lineTo(X(-a * 0.36 * R), Y(0.12 * R)); g.stroke();
  // Fasern: radiär und zirkulär
  for (let i = 0; i < 220; i++) { const t = rnd() * 6.283, r0 = (0.1 + 0.25 * rnd()) * R, r1 = (0.75 + 0.2 * rnd()) * R; g.strokeStyle = rnd() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(70,60,60,0.045)"; g.lineWidth = 1 + rnd() * 1.6; g.beginPath(); g.moveTo(X(Math.cos(t) * r0), Y(Math.sin(t) * r0)); g.lineTo(X(Math.cos(t) * r1), Y(Math.sin(t) * r1)); g.stroke(); }
  for (let i = 0; i < 9; i++) { g.strokeStyle = "rgba(255,255,255,0.035)"; g.lineWidth = 2; g.beginPath(); g.arc(X(0), Y(0), (0.3 + 0.07 * i) * R * K, 0, 7); g.stroke(); }
  // Pars flaccida oben: schlaffer, rosiger Anteil über dem kurzen Hammerfortsatz
  const sp = [a * 0.1 * R, 0.6 * R];
  gr = g.createRadialGradient(X(sp[0]), Y(0.88 * R), 0, X(sp[0]), Y(0.86 * R), 0.42 * R * K); gr.addColorStop(0, "rgba(214,138,128,0.95)"); gr.addColorStop(0.6, "rgba(214,150,138,0.7)"); gr.addColorStop(1, "rgba(214,150,138,0)");
  g.fillStyle = gr; g.beginPath(); g.ellipse(X(sp[0]), Y(0.86 * R), 0.46 * R * K, 0.26 * R * K, 0, 0, 7); g.fill();
  // Hammerfalten vom kurzen Fortsatz zum Rand
  g.strokeStyle = "rgba(246,236,224,0.5)"; g.lineWidth = 0.022 * R * K;
  for (const k of [1, -1]) { g.beginPath(); g.moveTo(X(sp[0]), Y(sp[1])); g.quadraticCurveTo(X(sp[0] + k * 0.3 * R), Y(0.66 * R), X(sp[0] + k * 0.62 * R), Y(0.74 * R)); g.stroke(); }
  // Hammergriff: vom kurzen Fortsatz schräg nach hinten unten bis zum Umbo
  const hx = (t) => sp[0] * (1 - t), hy = (t) => sp[1] * (1 - t);
  for (const [w, col] of [[0.13, "rgba(120,96,92,0.25)"], [0.095, "#e9dcc6"], [0.05, "#f6eedd"]]) { g.strokeStyle = col; g.lineWidth = w * R * K; g.beginPath(); g.moveTo(X(hx(0)), Y(hy(0))); g.lineTo(X(hx(1)), Y(hy(1))); g.stroke(); }
  g.fillStyle = "#efe3cf"; g.beginPath(); g.ellipse(X(0), Y(0), 0.075 * R * K, 0.085 * R * K, 0, 0, 7); g.fill();          // Umbo
  gr = g.createRadialGradient(X(sp[0] - a * 0.015 * R), Y(sp[1] + 0.015 * R), 0, X(sp[0]), Y(sp[1]), 0.085 * R * K); gr.addColorStop(0, "#fffaf0"); gr.addColorStop(1, "#e2d2ba");
  g.fillStyle = gr; g.beginPath(); g.arc(X(sp[0]), Y(sp[1]), 0.08 * R * K, 0, 7); g.fill();                                  // kurzer Fortsatz
  // Gefäße: am Hammergriff entlang und vom oberen Rand her
  const vessel = (pts, w, al) => { g.strokeStyle = `rgba(178,48,52,${al})`; g.lineWidth = w; g.lineJoin = "round"; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); };
  for (const k of [1, -1]) { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([hx(t) + k * (0.055 + 0.012 * Math.sin(t * 17 + k)) * R, hy(t) + 0.01 * R * Math.sin(t * 23)]); } vessel(pts, 2.2, 0.5); }
  for (let i = 0; i < 7; i++) { const t0 = 1.0 + i * 0.17 + 0.05 * rnd(), pts = []; for (let j = 0; j <= 8; j++) { const r = (0.97 - 0.05 * j) * R; pts.push([Math.cos(t0 + 0.03 * Math.sin(j * 1.7 + i)) * r, Math.sin(t0 + 0.03 * Math.sin(j * 1.7 + i)) * r]); } vessel(pts, 1.6, 0.34); }
  for (let i = 0; i < 16; i++) { const t0 = rnd() * 6.283, pts = []; for (let j = 0; j <= 5; j++) { const r = (0.97 - 0.035 * j) * R; pts.push([Math.cos(t0 + 0.02 * j * (rnd() - 0.5)) * r, Math.sin(t0) * r]); } vessel(pts, 1.1, 0.2); }
  // Faserring am Rand
  g.strokeStyle = "rgba(244,236,226,0.95)"; g.lineWidth = 0.05 * R * K; g.beginPath(); g.arc(X(0), Y(0), 0.965 * R * K, 0, 7); g.stroke();
  g.strokeStyle = "rgba(120,96,90,0.28)"; g.lineWidth = 0.012 * R * K; g.beginPath(); g.arc(X(0), Y(0), 0.93 * R * K, 0, 7); g.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}
// Erguss hinter dem Trommelfell: bernsteinfarben bis zur Spiegellinie, darin Luftbläschen. level 0..1, time für das Wippen der Bläschen
function paintEffusion(ctx2d, N, level, time, a) {
  const g = ctx2d; g.clearRect(0, 0, N, N); if (level <= 0.01) return;
  const R = N / 2 * 0.985, cx = N / 2, cy = N / 2, yl = cy + R * (0.92 - 1.84 * level);      // Spiegellinie (Bildkoordinaten, y nach unten)
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
  g.fillStyle = `rgba(196,170,120,${0.16 * Math.min(1, level * 2)})`; g.fillRect(0, 0, N, N);                       // insgesamt matter
  g.beginPath(); g.moveTo(0, yl); g.quadraticCurveTo(cx, yl + R * 0.07, N, yl); g.lineTo(N, N); g.lineTo(0, N); g.closePath();
  const gr = g.createLinearGradient(0, yl, 0, cy + R); gr.addColorStop(0, "rgba(214,160,52,0.60)"); gr.addColorStop(1, "rgba(176,112,24,0.78)");
  g.fillStyle = gr; g.fill();
  g.strokeStyle = "rgba(96,60,14,0.6)"; g.lineWidth = N / 300; g.beginPath(); g.moveTo(0, yl); g.quadraticCurveTo(cx, yl + R * 0.07, N, yl); g.stroke();
  g.strokeStyle = "rgba(255,236,170,0.55)"; g.lineWidth = N / 220; g.beginPath(); g.moveTo(0, yl + N / 110); g.quadraticCurveTo(cx, yl + R * 0.07 + N / 110, N, yl + N / 110); g.stroke();
  const B = [[0.22, 0.3, 0.05], [-0.3, 0.42, 0.036], [0.05, 0.55, 0.045], [-0.12, 0.2, 0.028], [0.4, 0.5, 0.03], [-0.42, 0.18, 0.04]];
  for (const [i, [bx, by, br]] of B.entries()) {
    const x = cx + a * bx * R + Math.sin(time * 0.9 + i * 2.1) * R * 0.012, y = yl + R * (0.1 + by * (0.25 + level)) + Math.sin(time * 1.3 + i) * R * 0.012, r = br * R;
    if (y - r < yl + R * 0.03 || Math.hypot(x - cx, y - cy) > R * 0.86) continue;
    g.fillStyle = "rgba(255,240,196,0.20)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = "rgba(92,58,14,0.55)"; g.lineWidth = N / 380; g.stroke();
    g.strokeStyle = "rgba(255,250,228,0.8)"; g.lineWidth = N / 300; g.beginPath(); g.arc(x, y, r * 0.72, 3.5, 4.6); g.stroke();
  }
  g.restore();
}

// ---- Röhrchen -------------------------------------------------------------------------------------
// Spule mit zwei Tellern und durchgehender Bohrung, Achse entlang +Y, Mitte = Ebene des Trommelfells, +Y = Gehörgangsseite
export function grommetTube() {
  const g = new THREE.Group();
  const pr = [[0.00056, -0.00072], [0.00118, -0.00072], [0.00126, -0.00064], [0.00126, -0.0005], [0.00118, -0.00042], [0.00082, -0.00042], [0.00078, -0.00036], [0.00078, 0.00036], [0.00082, 0.00042],
    [0.00118, 0.00042], [0.00126, 0.0005], [0.00126, 0.00064], [0.00118, 0.00072], [0.00062, 0.00072], [0.00056, 0.00066], [0.00056, -0.00072]].map(([r, h]) => new THREE.Vector2(r, h));
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xd8a441, metalness: 1, roughness: 0.3, envMapIntensity: 1.7, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pr, 56), gold));
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.00056, 32), new THREE.MeshBasicMaterial({ color: 0x160607, toneMapped: false, side: THREE.DoubleSide })); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.00045; g.add(hole);
  return g;
}

// ---- Instrumente: Ursprung an der Spitze, Schaft entlang +Y ---------------------------------------
// Bajonettform der Ohrinstrumente: der Griff ist aus der Blickachse des Mikroskops herausgeknickt (hier nach -Z)
function bayonetHandle(g, r, y0) {
  const steel = STEEL(), satin = SATIN();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, y0, 0), V(0, 0.044, 0), V(0, 0.05, -0.003), V(0, 0.056, -0.0105), V(0, 0.062, -0.0135), V(0, 0.07, -0.014)], false, "catmullrom", 0.25), 48, r, 12), steel));
  const h = new THREE.CylinderGeometry(0.0023, 0.002, 0.072, 8); h.translate(0, 0.106, -0.014); g.add(new THREE.Mesh(h, satin));
  for (let i = 0; i < 22; i++) { const k = new THREE.TorusGeometry(0.00222, 0.00012, 5, 8); k.rotateX(Math.PI / 2); k.rotateY(Math.PI / 8); k.translate(0, 0.075 + i * 0.0028, -0.014); g.add(new THREE.Mesh(k, steel)); }
  const cap = new THREE.SphereGeometry(0.0023, 12, 8); cap.scale(1, 0.6, 1); cap.translate(0, 0.142, -0.014); g.add(new THREE.Mesh(cap, satin));
}
// Parazentesemesser (Myringotom): kleine lanzettförmige, beidseitig geschliffene Klinge an dünnem Hals. Klinge liegt in der XY-Ebene.
export function myringotome() {
  const g = new THREE.Group();
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.0003, 0.0007, 0.00052, 0.0013); sh.quadraticCurveTo(0.0005, 0.0019, 0.00016, 0.0025); sh.lineTo(-0.00016, 0.0025); sh.quadraticCurveTo(-0.0005, 0.0019, -0.00052, 0.0013); sh.quadraticCurveTo(-0.0003, 0.0007, 0, 0);
  const blade = new THREE.ExtrudeGeometry(sh, { depth: 0.00003, bevelEnabled: true, bevelThickness: 0.00007, bevelSize: 0.00005, bevelSegments: 2, curveSegments: 14 }); blade.translate(0, 0, -0.000015);
  g.add(new THREE.Mesh(blade, new THREE.MeshPhysicalMaterial({ color: 0xe8edf2, metalness: 1, roughness: 0.08, envMapIntensity: 2.2, side: THREE.DoubleSide })));
  const neck = new THREE.CylinderGeometry(0.00034, 0.00017, 0.0125, 12); neck.translate(0, 0.0025 + 0.00625, 0); g.add(new THREE.Mesh(neck, STEEL()));
  bayonetHandle(g, 0.00036, 0.0148);
  return g;
}
// Ohrsauger: dünne Kanüle, Fingerplatte mit Loch zum Regeln des Sogs, Schlaucholive und Silikonschlauch
export function earSuction() {
  const g = new THREE.Group(), steel = STEEL();
  const can = new THREE.CylinderGeometry(0.00052, 0.00046, 0.03, 18, 1, true); can.translate(0, 0.015, 0); g.add(new THREE.Mesh(can, steel));
  const rim = new THREE.TorusGeometry(0.00041, 0.00007, 6, 20); rim.rotateX(Math.PI / 2); g.add(new THREE.Mesh(rim, steel));
  const bore = new THREE.Mesh(new THREE.CircleGeometry(0.00038, 16), new THREE.MeshBasicMaterial({ color: 0x0c0c0e, toneMapped: false, side: THREE.DoubleSide })); bore.rotation.x = Math.PI / 2; bore.position.y = 0.00012; g.add(bore);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.03, 0), V(0, 0.044, 0), V(0, 0.05, -0.003), V(0, 0.056, -0.0105), V(0, 0.062, -0.0135), V(0, 0.072, -0.014)], false, "catmullrom", 0.25), 40, 0.00056, 12), steel));
  const plate = new THREE.CylinderGeometry(0.0052, 0.0052, 0.0009, 28); plate.rotateX(Math.PI / 2); plate.scale(0.72, 1.25, 1); plate.translate(0, 0.08, -0.0128); g.add(new THREE.Mesh(plate, SATIN()));
  const vent = new THREE.Mesh(new THREE.CircleGeometry(0.0011, 18), new THREE.MeshBasicMaterial({ color: 0x0c0c0e, toneMapped: false })); vent.position.set(0, 0.08, -0.0123); g.add(vent);
  const body = new THREE.CylinderGeometry(0.0012, 0.0009, 0.02, 14); body.translate(0, 0.082, -0.014); g.add(new THREE.Mesh(body, steel));
  for (let i = 0; i < 4; i++) { const o = new THREE.CylinderGeometry(0.0013 + 0.0002 * (i % 2), 0.0017, 0.003, 14); o.translate(0, 0.0935 + i * 0.003, -0.014); g.add(new THREE.Mesh(o, steel)); }
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.1, -0.014), V(0, 0.118, -0.016), V(0.004, 0.14, -0.026), V(0.012, 0.152, -0.05), V(0.016, 0.15, -0.09)]), 30, 0.0024, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xd9e3da, roughness: 0.35, transparent: true, opacity: 0.6, clearcoat: 0.6 })); g.add(hose);
  return g;
}
// Ohrzange nach Hartmann („Krokodilzange“): langer dünner Schaft, vorn ein festes und ein bewegliches geriffeltes Maul,
// bewegt über eine Schubstange vom Scherengriff. jaw(g, k): 0 geschlossen … 1 offen. Das Maul öffnet in der YZ-Ebene.
export function alligator() {
  const g = new THREE.Group(), steel = STEEL(), satin = SATIN(), JL = 0.0042;
  const jawGeo = (sign) => { const b = new THREE.BoxGeometry(0.00072, JL, 0.00034, 1, 30, 1), p = b.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / JL, w = 0.55 + 0.45 * (1 - t) ; let z = p.getZ(i); const inner = z * sign < 0;
      if (inner) z += sign * 0.000022 * (Math.round(t * 30) % 2 ? 1 : -1);                      // Riffelung der Greifflächen
      p.setXYZ(i, p.getX(i) * w * (1 - 0.35 * t * t), p.getY(i), (z + sign * 0.00019) * (inner ? 1 : 1 - 0.45 * t)); }
    b.translate(0, -JL / 2, 0); b.computeVertexNormals(); return b; };
  const fixed = new THREE.Mesh(jawGeo(-1), steel); fixed.position.y = JL; g.add(fixed);
  const piv = new THREE.Group(); piv.position.set(0, JL, 0); const mov = new THREE.Mesh(jawGeo(1), steel); piv.add(mov); g.add(piv); g.userData.piv = piv;
  const pin = new THREE.CylinderGeometry(0.00013, 0.00013, 0.00092, 10); pin.rotateZ(Math.PI / 2); pin.translate(0, JL, 0.00006); g.add(new THREE.Mesh(pin, satin));
  const sh = new THREE.CylinderGeometry(0.00044, 0.00038, 0.072, 14); sh.translate(0, JL + 0.036, -0.00012); g.add(new THREE.Mesh(sh, steel));
  const rod = new THREE.Group(); const rg = new THREE.CylinderGeometry(0.00016, 0.00016, 0.071, 8); rg.translate(0, JL + 0.0362, 0.00036); rod.add(new THREE.Mesh(rg, steel)); g.add(rod); g.userData.rod = rod;
  // Scherengriff: fester Arm mit Ring, beweglicher Arm zieht die Schubstange
  const Y = JL + 0.072, L = 0.05, RR = 0.0098;
  const lock = new THREE.BoxGeometry(0.0018, 0.006, 0.0036); lock.translate(0, Y + 0.002, -0.0006); g.add(new THREE.Mesh(lock, satin));
  const screw = new THREE.CylinderGeometry(0.0011, 0.0011, 0.0024, 14); screw.rotateZ(Math.PI / 2); screw.translate(0, Y + 0.002, -0.0006); g.add(new THREE.Mesh(screw, steel));
  for (const [ang, key] of [[-2.15, "arm0"], [-1.3, "arm1"]]) {
    const arm = new THREE.Group(); arm.position.set(0, Y + 0.002, -0.0006); arm.rotation.x = ang; g.add(arm); g.userData[key] = arm; arm.userData.rest = ang;
    const bar = new THREE.BoxGeometry(0.0014, L, 0.002, 1, 6, 1); { const p = bar.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / L + 0.5; p.setZ(i, p.getZ(i) * (1 - 0.3 * t) + Math.sin(t * Math.PI) * 0.0022 * (key === "arm0" ? -1 : 1)); } bar.translate(0, L / 2, 0); bar.computeVertexNormals(); }
    arm.add(new THREE.Mesh(bar, satin));
    const ring = new THREE.TorusGeometry(RR, 0.0011, 10, 40); ring.rotateY(Math.PI / 2); ring.scale(1, 1, 0.86); ring.translate(0, L + RR, 0); arm.add(new THREE.Mesh(ring, satin));
  }
  jaw(g, 0);
  return g;
}
export function jaw(g, k) {
  g.userData.piv.rotation.x = -0.62 * k; g.userData.rod.position.y = -0.0006 * k;
  g.userData.arm1.rotation.x = g.userData.arm1.userData.rest + 0.3 * k;
}
// feine Nadel mit leicht abgewinkelter Spitze zum Zurechtrücken des Röhrchens
export function seatNeedle() {
  const g = new THREE.Group(), steel = STEEL();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0.0005), V(0, 0.0007, 0.00012), V(0, 0.0016, 0), V(0, 0.006, 0), V(0, 0.0152, 0)], false, "catmullrom", 0.3), 30, 0.00013, 8), steel));
  const tip = new THREE.SphereGeometry(0.00015, 8, 6); tip.translate(0, 0, 0.0005); g.add(new THREE.Mesh(tip, steel));
  const neck = new THREE.CylinderGeometry(0.00034, 0.00013, 0.0105, 10); neck.translate(0, 0.0152 + 0.00525, 0); g.add(new THREE.Mesh(neck, steel));
  bayonetHandle(g, 0.00036, 0.0255);
  return g;
}
// Instrument ausrichten: Spitze an tip, Schaft in Richtung dir, um den Schaft so gedreht, dass die lokale Achse axis ("x" oder "z") möglichst nach want zeigt
export function aim(o, tip, dir, back = 0, axis = null, want = null) {
  const d = dir.clone().normalize(), q = quatY(d);
  if (axis && want) {
    const cur = (axis === "x" ? V(1, 0, 0) : V(0, 0, 1)).applyQuaternion(q), w = want.clone().addScaledVector(d, -want.dot(d));
    if (w.lengthSq() > 1e-12) { w.normalize(); const ang = Math.atan2(cur.clone().cross(w).dot(d), cur.dot(w)); q.premultiply(new THREE.Quaternion().setFromAxisAngle(d, ang)); }
  }
  o.quaternion.copy(q); o.position.copy(tip).addScaledVector(d, back);
}

// ---- alles zusammen: Trommelfell-Aufbau (in beiden Bildern sichtbar) und Mikroskop-Kulisse (nur im zweiten Bild) ------------
export function buildEarRig(a) {
  const rig = new THREE.Group(), surf = new THREE.Group(); rig.add(surf);
  const tex = paintDrum(a);
  // Loch, in dem das Röhrchen sitzt: Trommelfell und Erguss-Schicht werden dort ausgespart (kein Durchdringen)
  const hole = { uHole: { value: new THREE.Vector3(0, 0, 0) } };
  const punch = (m) => { m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, hole);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vLp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLp = position.xy;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vLp; uniform vec3 uHole;").replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (uHole.z > 0.0 && length(vLp - uHole.xy) < uHole.z) discard;"); }; return m; };
  const drum = new THREE.Mesh(discGeometry(0), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.32, clearcoat: 0.55, clearcoatRoughness: 0.3, sheen: 0.3, sheenColor: new THREE.Color(0xffe6d8), side: THREE.DoubleSide }));
  surf.add(drum); punch(drum.material);
  { const ring = new THREE.TorusGeometry(DRUM_R, 0.0002, 10, 72); ring.scale(0.94, 1, 0.7); surf.add(new THREE.Mesh(ring, new THREE.MeshPhysicalMaterial({ color: 0xe9d9cb, roughness: 0.45, clearcoat: 0.3 }))); }
  // Erguss-Schicht
  const N = 512, cv = document.createElement("canvas"); cv.width = cv.height = N; const c2 = cv.getContext("2d"), etex = new THREE.CanvasTexture(cv); etex.colorSpace = THREE.SRGBColorSpace;
  const eff = new THREE.Mesh(discGeometry(0.00003, 24, 72), new THREE.MeshPhysicalMaterial({ map: etex, transparent: true, roughness: 0.6, clearcoat: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  eff.renderOrder = 3; eff.visible = false; surf.add(eff); punch(eff.material);
  let last = -1, lastT = -1;
  const setEffusion = (level, time) => { drum.material.clearcoat = 0.55 * (1 - 0.9 * Math.min(1, level * 2.5)); drum.material.roughness = 0.32 + 0.4 * Math.min(1, level * 2.5); eff.visible = level > 0.012; if (!eff.visible) { last = -1; return; } if (Math.abs(level - last) < 0.004 && time - lastT < 0.12) return; last = level; lastT = time; paintEffusion(c2, N, level, time, a); etex.needsUpdate = true; };
  // Lichtreflex: heller Keil vom Umbo nach vorn unten
  const th = Math.atan2(-0.78, a * 0.62), rp = [], ri = [];
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 6; j++) { const r = DRUM_R * (0.1 + 0.68 * i / 10), t = th + (j / 6 - 0.5) * 0.5 * (i / 10); const p = onDrum(Math.cos(t) * r * 0.94, Math.sin(t) * r, 0.00005); rp.push(p.x, p.y, p.z); }
  for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) { const k = i * 7 + j; ri.push(k, k + 7, k + 1, k + 1, k + 7, k + 8); }
  const rgeo = new THREE.BufferGeometry(); rgeo.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3)); rgeo.setIndex(ri);
  const reflex = new THREE.Mesh(rgeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); reflex.renderOrder = 4; surf.add(reflex);
  // Schnitt vorn unten, radiär: dunkler Spalt mit leicht gerötetem Rand
  const Q = [a * 0.41 * DRUM_R, -0.46 * DRUM_R], rd = V(Q[0], Q[1], 0).normalize();
  const Qp = onDrum(Q[0], Q[1]), nQ = drumNormal(Q[0], Q[1]), tx = onDrum(Q[0] + rd.x * 0.0002, Q[1] + rd.y * 0.0002).sub(onDrum(Q[0] - rd.x * 0.0002, Q[1] - rd.y * 0.0002)).normalize(), ty = nQ.clone().cross(tx).normalize();
  const frame = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(tx, ty, nQ));
  const lens = (col, op) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: col, transparent: op < 1, opacity: op, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })); m.quaternion.copy(frame); m.visible = false; surf.add(m); return m; };
  const slitRim = lens(0xb04a48, 0.4), slit = lens(0x220709, 1); slitRim.renderOrder = 5; slit.renderOrder = 6;
  // cut 0..1: Länge des Schnitts (wächst vom inneren Ende nach außen), gap: Klaffen
  const setSlit = (cut, gap = 1) => {
    slit.visible = slitRim.visible = cut > 0.02; if (!slit.visible) return;
    const L = 0.00125 * cut, c = Qp.clone().addScaledVector(tx, -0.00125 + L);
    slit.position.copy(c).addScaledVector(nQ, 0.00004); slit.scale.set(L, 0.00006 * gap + 0.00002, 1);
    slitRim.position.copy(c).addScaledVector(nQ, 0.00003); slitRim.scale.set(L + 0.00008, 0.00011 * gap + 0.00006, 1);
  };
  // Ergusstropfen, der aus dem Schnitt quillt
  const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0xd9a233, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.86 }));
  drop.visible = false; rig.add(drop);
  const setDrop = (k) => { drop.visible = k > 0.03; drop.position.copy(Qp).addScaledVector(nQ, 0.00008 * k).add(V(0, -0.00028 * k, 0)); drop.scale.set(0.00042 * k, 0.00055 * k, 0.00016 * k); };
  const tube = grommetTube(); tube.visible = false; rig.add(tube);
  const tools = { knife: myringotome(), suction: earSuction(), forceps: alligator(), needle: seatNeedle() };
  for (const o of Object.values(tools)) { o.visible = false; rig.add(o); }
  // Kulisse nur für das Mikroskopbild: Gehörgangshaut als Trichter, vorn etwas vorgewölbte Vorderwand
  const scene = new THREE.Group();
  { const rings = 26, seg = 64, pos = [], col = [], idx = [], c0 = new THREE.Color(0xc98274), c1 = new THREE.Color(0xe9b9a2), cc = new THREE.Color();
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
      const t = i / rings, z = -0.0002 + 0.024 * t, th2 = j / seg * Math.PI * 2;
      let r = DRUM_R * 1.0 + 0.0002 + 0.0046 * Math.pow(t, 0.85) + 0.00018 * Math.sin(th2 * 3 + t * 9) * t;
      r -= 0.0011 * Math.exp(-Math.pow((t - 0.3) / 0.2, 2)) * Math.max(0, Math.cos(th2 - (a > 0 ? 0 : Math.PI) + 0.5));       // Vorderwand wölbt sich vor
      pos.push(Math.cos(th2) * r * 0.95, Math.sin(th2) * r + 0.2 * Math.max(0, z), z); cc.copy(c0).lerp(c1, Math.min(1, t * 1.5)); col.push(cc.r, cc.g, cc.b);
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const k = i * (seg + 1) + j; idx.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); cg.setIndex(idx); cg.computeVertexNormals();
    scene.add(new THREE.Mesh(cg, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, clearcoat: 0.25, sheen: 0.5, sheenColor: new THREE.Color(0xffd8c8), side: THREE.DoubleSide }))); }
  // Ohrtrichter (dunkel eloxiert), durch den Mikroskop und Instrumente in den Gehörgang reichen, und dunkle Umgebung
  { const pr = [[0.0052, 0.0125], [0.0062, 0.016], [0.0088, 0.024], [0.0128, 0.034], [0.0175, 0.045], [0.0179, 0.045], [0.0131, 0.034], [0.0091, 0.024], [0.0065, 0.016], [0.0055, 0.0125], [0.0052, 0.0125]].map(([r, z]) => new THREE.Vector2(r, z));
    const sg = new THREE.LatheGeometry(pr, 72); sg.rotateX(Math.PI / 2); const p = sg.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.2 * p.getZ(i));
    sg.computeVertexNormals();
    scene.add(new THREE.Mesh(sg, new THREE.MeshPhysicalMaterial({ color: 0x3a3e44, metalness: 1, roughness: 0.42, envMapIntensity: 0.9, side: THREE.DoubleSide })));
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 16), new THREE.MeshBasicMaterial({ color: 0x0d0707, side: THREE.BackSide, toneMapped: false }))); }
  scene.visible = false;
  // r: Radius des Lochs (0 = kein Loch), mittig auf dem Schnitt
  const setHole = (r) => hole.uHole.value.set(Qp.x, Qp.y, r);
  return { rig, surf, drum, reflex, tube, tools, scene, setEffusion, setSlit, setDrop, setHole, Q, Qp, nQ, rd: tx, ty };
}

// ---- Gewebeschnitt hinter dem Ohr (wie im Lehrbuchbild): Haut, Fett, Knorpel, Schläfenbein mit Warzenfortsatz-Zellen ----------
// P(u, y, off): Punkt in der Ohrebene (u = nach innen, y = Höhe, off = nach vorn). Die Tafel liegt knapp hinter Gehörgang und Paukenhöhle.
export function tissuePlate(P, off = -0.0056) {
  const U0 = -0.0045, U1 = 0.092, Y0 = 1.538, Y1 = 1.622, K = 1024 / (U1 - U0), W = 1024, H = Math.round((Y1 - Y0) * K);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), X = (u) => (u - U0) * K, Y = (y) => (Y1 - y) * K, mm = K / 1000;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const path = (pts) => { g.beginPath(); pts.forEach(([u, y], i) => (i ? g.lineTo(X(u), Y(y)) : g.moveTo(X(u), Y(y)))); };
  // Knochen
  g.fillStyle = "#e9ddc3"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { const x = rnd() * W, y = rnd() * H, r = (0.12 + 0.3 * rnd()) * mm; g.fillStyle = `rgba(150,118,78,${0.1 + 0.16 * rnd()})`; g.beginPath(); g.ellipse(x, y, r * (1 + rnd()), r, rnd() * 3, 0, 7); g.fill(); }
  // dichtes Felsenbein um das Innenohr
  let gr = g.createRadialGradient(X(0.041), Y(1.583), 0, X(0.041), Y(1.583), 17 * mm); gr.addColorStop(0, "rgba(246,239,222,1)"); gr.addColorStop(0.7, "rgba(244,236,218,0.9)"); gr.addColorStop(1, "rgba(244,236,218,0)");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // luftgefüllte Zellen des Warzenfortsatzes (oben und unter dem Gehörgang)
  const cells = (u0, u1, y0, y1, n) => { for (let i = 0; i < n; i++) { const u = u0 + rnd() * (u1 - u0), y = y0 + rnd() * (y1 - y0), r = (0.35 + 0.75 * rnd()) * mm;
    g.fillStyle = "#dccfb1"; g.strokeStyle = "#f1e8d4"; g.lineWidth = 0.25 * mm; g.beginPath(); g.ellipse(X(u), Y(y), r * (0.8 + 0.6 * rnd()), r, rnd() * 3, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "rgba(90,66,45,0.22)"; g.beginPath(); g.ellipse(X(u) + r * 0.15, Y(y) - r * 0.15, r * 0.6, r * 0.55, 0, 0, 7); g.fill(); } };
  cells(0.011, 0.03, 1.594, 1.618, 110); cells(0.01, 0.022, 1.548, 1.569, 45);
  // Weichteile außen: Muskel und Bindegewebe bis zur gewellten Knochengrenze, darüber Fett und Haut
  const bone = (y) => 0.0092 + 0.0016 * Math.sin(y * 420) + 0.001 * Math.sin(y * 990);
  const band = (uA, uB, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(X(uA(Y1)), 0); for (let y = Y1; y >= Y0; y -= 0.0008) g.lineTo(X(uB(y)), Y(y)); for (let y = Y0; y <= Y1; y += 0.0008) g.lineTo(X(uA(y)), Y(y)); g.closePath(); g.fill(); };
  const skinU = (y) => -0.0034 + 0.0006 * Math.sin(y * 300);
  band(skinU, bone, "#cf958a");
  for (let i = 0; i < 160; i++) { const y = Y0 + rnd() * (Y1 - Y0), u = 0.002 + rnd() * 0.0065; g.strokeStyle = `rgba(150,70,66,${0.12 + 0.12 * rnd()})`; g.lineWidth = 0.25 * mm; g.beginPath(); g.moveTo(X(u), Y(y)); g.lineTo(X(u + 0.001 + 0.002 * rnd()), Y(y + 0.004 * (rnd() - 0.5))); g.stroke(); }
  band((y) => skinU(y) + 0.0013, (y) => skinU(y) + 0.0048 + 0.0005 * Math.sin(y * 700), "#f0d79c");
  for (let i = 0; i < 240; i++) { const y = Y0 + rnd() * (Y1 - Y0), u = skinU(y) + 0.0016 + rnd() * 0.003; g.strokeStyle = "rgba(196,150,70,0.5)"; g.lineWidth = 0.18 * mm; g.beginPath(); g.arc(X(u), Y(y), (0.35 + 0.3 * rnd()) * mm, 0, 7); g.stroke(); }
  band(skinU, (y) => skinU(y) + 0.0013, "#dca58c");
  g.strokeStyle = "#b9795f"; g.lineWidth = 0.3 * mm; g.beginPath(); for (let y = Y1; y >= Y0; y -= 0.0008) g.lineTo(X(skinU(y)) + 0.15 * mm, Y(y)); g.stroke();
  // Knochenrand (Kompakta) als helle Linie
  g.strokeStyle = "#f7f0df"; g.lineWidth = 0.7 * mm; g.beginPath(); for (let y = Y1; y >= Y0; y -= 0.0008) g.lineTo(X(bone(y)), Y(y)); g.stroke();
  // Gehörgang: außen Knorpel, innen knöchern, durchgehend mit Haut ausgekleidet
  const canal = [[-0.006, 1.5794], [0.002, 1.58], [0.009, 1.5822], [0.018, 1.5818], [0.0265, 1.581]];
  g.lineCap = "butt"; g.lineJoin = "round";
  path(canal.slice(0, 3)); g.strokeStyle = "#cfdde2"; g.lineWidth = 2 * 7.4 * mm; g.stroke();
  path(canal.slice(0, 3)); g.strokeStyle = "#cf958a"; g.lineWidth = 2 * 5.6 * mm; g.stroke();
  path(canal); g.strokeStyle = "#f7f0df"; g.lineWidth = 2 * 5.5 * mm; g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.0; g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  path(canal); g.strokeStyle = "#e3a898"; g.lineWidth = 2 * 5.1 * mm; g.stroke();
  path(canal); g.strokeStyle = "#a9635c"; g.lineWidth = 2 * 4.1 * mm; g.stroke();
  // Paukenhöhle und Ohrtrompete: Schleimhaut, zur Nase hin von Muskel umgeben
  path([[0.047, 1.5745], [0.058, 1.5685], [0.07, 1.5625], [0.094, 1.553]]); g.strokeStyle = "rgba(205,140,130,0.9)"; g.lineWidth = 15 * mm; g.lineCap = "round"; g.stroke();
  path([[0.06, 1.567], [0.075, 1.56], [0.094, 1.55]]); g.strokeStyle = "rgba(190,112,108,0.55)"; g.lineWidth = 8 * mm; g.stroke();
  g.fillStyle = "#e2a79a"; g.beginPath(); g.ellipse(X(0.0305), Y(1.5822), 5.6 * mm, 9.2 * mm, 0, 0, 7); g.fill();
  g.fillStyle = "#a6605a"; g.beginPath(); g.ellipse(X(0.0305), Y(1.5822), 4.4 * mm, 8 * mm, 0, 0, 7); g.fill();
  // weiche Ränder oben, unten und innen
  g.globalCompositeOperation = "destination-out";
  const edge = (x0, y0, x1, y1) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, "rgba(0,0,0,1)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  edge(0, 0, 0, 0.12 * H); edge(0, H, 0, 0.88 * H); edge(W, 0, 0.86 * W, 0);
  g.globalCompositeOperation = "source-over";
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const geo = new THREE.BufferGeometry(), cs = [[U0, Y0], [U1, Y0], [U1, Y1], [U0, Y1]].map(([u, y]) => P(u, y, off));
  geo.setAttribute("position", new THREE.Float32BufferAttribute(cs.flatMap((p) => [p.x, p.y, p.z]), 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, alphaHash: true, side: THREE.DoubleSide }));
}

// ---- Seitenansicht im Schnitt (zweites Bild während des Eingriffs) ---------------------------------------------
// Schnitt senkrecht zum Trommelfell durch die Stelle des Röhrchens (x = x0): Trommelfell als Band, Gehörgangswände,
// knöcherne Innenwand der Paukenhöhle und der Erguss dazwischen. Gezeichnet in der Ebene (u = y, v = z).
export function profileSection(x0) {
  const g = new THREE.Group(), R = DRUM_R, Ry = Math.sqrt(Math.max(0, R * R - x0 * x0)) * 0.995;
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0))); g.position.x = x0;
  const zD = (y) => -drumDepth(Math.hypot(x0, y));
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, side: THREE.DoubleSide, ...o });
  const shape = (pts) => { const s = new THREE.Shape(); pts.forEach(([u, v], i) => (i ? s.lineTo(u, v) : s.moveTo(u, v))); return new THREE.ShapeGeometry(s); };
  const add = (geo, m, ro = 0) => { const k = new THREE.Mesh(geo, m); k.renderOrder = ro; g.add(k); return k; };
  const N = 60, T = 0.00016;
  // Untergrund wie ein Lehrbuch-Schnitt: Schläfenbein mit Luftzellen, Gehörgang mit Haut ausgekleidet, Paukenhöhle mit Schleimhaut,
  // Promontorium als Vorwölbung der Innenwand. Gezeichnet auf eine Fläche (u = y, v = z), Trommelfell und Erguss liegen davor.
  const zM = (y) => -0.0034 + 0.0009 * Math.exp(-Math.pow((y + 0.0004) / 0.0022, 2));
  { const U0 = -0.017, U1 = 0.017, V0 = -0.012, V1 = 0.018, PX = 1400, K = PX / (U1 - U0), PY = Math.round((V1 - V0) * K);
    const c = document.createElement("canvas"); c.width = PX; c.height = PY; const q = c.getContext("2d"), X = (u) => (u - U0) * K, Y = (v) => (V1 - v) * K, mm = K / 1000;
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const poly = (pts) => { q.beginPath(); pts.forEach(([u, v], i) => (i ? q.lineTo(X(u), Y(v)) : q.moveTo(X(u), Y(v)))); q.closePath(); };
    // Knochen
    let gr = q.createLinearGradient(0, 0, PX, 0); gr.addColorStop(0, "#e2d4b8"); gr.addColorStop(0.5, "#ece2cc"); gr.addColorStop(1, "#e2d4b8"); q.fillStyle = gr; q.fillRect(0, 0, PX, PY);
    for (let i = 0; i < 2200; i++) { q.fillStyle = `rgba(150,118,80,${0.08 + 0.12 * rnd()})`; q.beginPath(); q.arc(rnd() * PX, rnd() * PY, (0.03 + 0.06 * rnd()) * mm, 0, 7); q.fill(); }
    for (let i = 0; i < 70; i++) { const u = U0 + rnd() * (U1 - U0), v = V0 + rnd() * (V1 - V0), r = (0.15 + 0.4 * rnd()) * mm; if (Math.abs(u) < Ry + 0.0035 && v > -0.0045) continue;
      q.fillStyle = "#d3c2a0"; q.strokeStyle = "#f4ecda"; q.lineWidth = 0.08 * mm; q.beginPath(); q.ellipse(X(u), Y(v), r * (0.8 + 0.5 * rnd()), r, rnd() * 3, 0, 7); q.fill(); q.stroke(); }
    // Gehörgang (Luft) mit Hautauskleidung
    const canalPts = (d) => [[Ry + d, 0], [Ry + 0.0009 + d, 0.004], [Ry + 0.0024 + d, V1 + 0.001], [-Ry - 0.0024 - d, V1 + 0.001], [-Ry - 0.0009 - d, 0.004], [-Ry - d, 0]];
    q.fillStyle = "#d9a18f"; poly(canalPts(0.00055)); q.fill();
    q.fillStyle = "#e9b9a6"; poly(canalPts(0.00022)); q.fill();
    // Paukenhöhle (Luft) mit Schleimhaut, Innenwand mit Promontorium
    const cav = (d) => { const pts = [], n = 40, y0 = -Ry - 0.0006 - d, y1 = Ry + 0.0006 + d; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; pts.push([y, zM(y) - d]); } pts.push([y1, 0.0003], [y0, 0.0003]); return pts; };
    q.fillStyle = "#cf8c84"; poly(cav(0.0003)); q.fill();
    // Luft dunkel: Gehörgang und Paukenhöhle
    gr = q.createLinearGradient(0, Y(V1), 0, Y(0)); gr.addColorStop(0, "#241a1c"); gr.addColorStop(1, "#2e2124"); q.fillStyle = gr; poly(canalPts(0)); q.fill();
    q.fillStyle = "#2a1d20"; poly(cav(0)); q.fill();
    // Schleimhaut-Glanz an der Innenwand
    q.strokeStyle = "rgba(255,220,210,0.35)"; q.lineWidth = 0.05 * mm; q.beginPath(); for (let i = 0; i <= 40; i++) { const y = -Ry - 0.0006 + (2 * Ry + 0.0012) * i / 40; i ? q.lineTo(X(y), Y(zM(y) + 0.00005)) : q.moveTo(X(y), Y(zM(y) + 0.00005)); } q.stroke();
    // Faserring: kräftiger Knochenwulst, in dem das Trommelfell eingespannt ist
    for (const sgn of [1, -1]) { q.fillStyle = "#f2ead8"; q.beginPath(); q.ellipse(X(sgn * (Ry + 0.00035)), Y(-0.00005), 0.45 * mm, 0.32 * mm, 0, 0, 7); q.fill(); }
    // weicher Rand
    gr = q.createRadialGradient(PX / 2, Y(0.002), PX * 0.3, PX / 2, Y(0.002), PX * 0.48); gr.addColorStop(0, "rgba(27,19,22,0)"); gr.addColorStop(1, "rgba(27,19,22,1)"); q.fillStyle = gr; q.fillRect(0, 0, PX, PY);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const pg = new THREE.PlaneGeometry(U1 - U0, V1 - V0); pg.translate((U0 + U1) / 2, (V0 + V1) / 2, -0.00002);
    // als Hintergrund zuerst gezeichnet, ohne Tiefe: Instrumente und Röhrchen liegen immer davor
    add(pg, new THREE.MeshBasicMaterial({ map: tex, depthTest: false, depthWrite: false, side: THREE.DoubleSide }), -10); }
  // Erguss zwischen Trommelfell und Innenwand bis zur Spiegellinie
  const fluidM = new THREE.MeshBasicMaterial({ color: 0xc9902f, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }), drumM = new THREE.MeshBasicMaterial({ color: 0xcdb4a8, side: THREE.DoubleSide });
  let fluid = null, drum = [], lastL = -1, lastH = -1;
  const update = (level, hole, hy) => {
    if (Math.abs(level - lastL) > 0.004 || (level === 0) !== (lastL === 0)) {
      lastL = level; if (fluid) { g.remove(fluid); fluid.geometry.dispose(); fluid = null; }
      if (level > 0.01) { const yl = Math.min(Ry, R * (1.84 * level - 0.92)), pts = [];
        if (yl > -Ry) { for (let i = 0; i <= N; i++) { const y = -Ry + (yl + Ry) * i / N; pts.push([y, zD(y) - T]); } for (let i = N; i >= 0; i--) { const y = -Ry + (yl + Ry) * i / N; pts.push([y, zM(y)]); } fluid = add(shape(pts), fluidM, 2); } } }
    if (Math.abs(hole - lastH) > 0.00002 || (hole === 0) !== (lastH === 0)) {
      lastH = hole; for (const m of drum) { g.remove(m); m.geometry.dispose(); } drum = [];
      const parts = hole > 0 ? [[-Ry, hy - hole], [hy + hole, Ry]] : [[-Ry, Ry]];
      for (const [a, b] of parts) { if (b - a < 0.00005) continue; const pts = []; for (let i = 0; i <= N; i++) { const y = a + (b - a) * i / N; pts.push([y, zD(y)]); } for (let i = N; i >= 0; i--) { const y = a + (b - a) * i / N; pts.push([y, zD(y) - T]); } drum.push(add(shape(pts), drumM, 3)); } }
  };
  update(0, 0, 0); g.visible = false;
  return { group: g, update };
}
