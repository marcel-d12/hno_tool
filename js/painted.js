// Gemalte Bilder für den Blick des Arztes und für Lehrbuch-Schnitte.
// Ein "Paper" ist eine Zeichenfläche in Millimetern (Ursprung in der Mitte, y nach oben), ein "Board" zeigt sie als
// Fläche in einer eigenen kleinen Szene. Teure Teile (Schleimhaut mit Gefäßen, Mandeln …) werden einmal als Sprite
// gemalt und pro Bild nur noch verschoben, gedreht und überblendet; so bleibt die Animation flüssig.
import * as THREE from "three";

export const rng = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const clamp01 = (t) => Math.max(0, Math.min(1, t));
export const mix = (a, b, k) => a + (b - a) * k;
// Farben als [r,g,b]; mischen und als CSS ausgeben
export const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const lerpC = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

export class Paper {
  constructor(w, h, K) {
    this.w = w; this.h = h; this.K = K;
    this.c = document.createElement("canvas"); this.c.width = Math.round(w * K); this.c.height = Math.round(h * K);
    this.q = this.c.getContext("2d");
  }
  X(x) { return (x + this.w / 2) * this.K; }
  Y(y) { return (this.h / 2 - y) * this.K; }
  clear(color = null) { const q = this.q; q.setTransform(1, 0, 0, 1, 0, 0); if (color) { q.fillStyle = color; q.fillRect(0, 0, this.c.width, this.c.height); } else q.clearRect(0, 0, this.c.width, this.c.height); }
  // geglätteter Pfad durch Punkte [[x,y],…] (Mittelpunkt-Quadratik)
  path(pts, closed = true) {
    const q = this.q, n = pts.length; q.beginPath();
    if (!closed) { q.moveTo(this.X(pts[0][0]), this.Y(pts[0][1])); }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const start = closed ? mid(pts[n - 1], pts[0]) : pts[0];
    if (closed) q.moveTo(this.X(start[0]), this.Y(start[1]));
    for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) {
      const p = pts[i], m = mid(p, pts[(i + 1) % n]);
      q.quadraticCurveTo(this.X(p[0]), this.Y(p[1]), this.X(m[0]), this.Y(m[1]));
    }
    if (!closed) { const p = pts[n - 1]; q.lineTo(this.X(p[0]), this.Y(p[1])); } else q.closePath();
    return this;
  }
  poly(pts) { const q = this.q; q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(this.X(x), this.Y(y)) : q.moveTo(this.X(x), this.Y(y)))); q.closePath(); return this; }
  ellipse(x, y, rx, ry, rot = 0) { const q = this.q; q.beginPath(); q.ellipse(this.X(x), this.Y(y), Math.max(0.01, rx * this.K), Math.max(0.01, ry * this.K), -rot, 0, Math.PI * 2); return this; }
  // unregelmäßige Ellipse als Punktliste
  blob(x, y, rx, ry, wob = 0.08, seed = 1, n = 18, rot = 0) {
    const r = rng(seed), pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = 1 + wob * (r() * 2 - 1), cx = Math.cos(a) * rx * k, cy = Math.sin(a) * ry * k;
      pts.push([x + cx * Math.cos(rot) - cy * Math.sin(rot), y + cx * Math.sin(rot) + cy * Math.cos(rot)]); }
    return pts;
  }
  rg(x, y, r0, r1, stops, x1 = x, y1 = y) { const g = this.q.createRadialGradient(this.X(x1), this.Y(y1), r0 * this.K, this.X(x), this.Y(y), r1 * this.K); for (const [o, c] of stops) g.addColorStop(o, c); return g; }
  lg(x0, y0, x1, y1, stops) { const g = this.q.createLinearGradient(this.X(x0), this.Y(y0), this.X(x1), this.Y(y1)); for (const [o, c] of stops) g.addColorStop(o, c); return g; }
  fill(style) { this.q.fillStyle = style; this.q.fill(); return this; }
  stroke(style, wmm) { this.q.strokeStyle = style; this.q.lineWidth = wmm * this.K; this.q.lineCap = "round"; this.q.lineJoin = "round"; this.q.stroke(); return this; }
  clip(pathFn) { this.q.save(); pathFn(); this.q.clip(); }
  restore() { this.q.restore(); }
  // viele kleine, durchscheinende Tupfen (Gewebestruktur) im Rechteck, innerhalb des aktuellen Clips
  mottle(rnd, n, x0, y0, x1, y1, r0, r1, color) {
    const q = this.q;
    for (let i = 0; i < n; i++) { const x = mix(x0, x1, rnd()), y = mix(y0, y1, rnd()), r = mix(r0, r1, rnd());
      q.fillStyle = typeof color === "function" ? color(rnd, x, y) : color; q.beginPath(); q.ellipse(this.X(x), this.Y(y), r * this.K, r * this.K * mix(0.6, 1, rnd()), rnd() * 3, 0, 7); q.fill(); }
  }
  // feine Gefäße: verzweigt, leicht geschlängelt
  vessels(rnd, x, y, ang, len, w, color, depth = 3) {
    const q = this.q; let px = x, py = y, a = ang;
    q.strokeStyle = color; q.lineCap = "round"; q.lineWidth = w * this.K; q.beginPath(); q.moveTo(this.X(px), this.Y(py));
    const n = 8;
    for (let i = 0; i < n; i++) { a += (rnd() - 0.5) * 0.7; px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; q.lineTo(this.X(px), this.Y(py));
      if (depth > 0 && rnd() < 0.28) { const sx = px, sy = py, sa = a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6); q.stroke(); this.vessels(rnd, sx, sy, sa, len * 0.55, w * 0.65, color, depth - 1); q.strokeStyle = color; q.lineWidth = w * this.K; q.beginPath(); q.moveTo(this.X(px), this.Y(py)); } }
    q.stroke();
  }
  // nasser Glanzpunkt
  shine(x, y, rx, ry, a = 0.6, rot = 0) {
    const q = this.q; q.save(); q.translate(this.X(x), this.Y(y)); q.rotate(-rot); q.scale(1, ry / rx);
    const g = q.createRadialGradient(0, 0, 0, 0, 0, rx * this.K); g.addColorStop(0, `rgba(255,252,246,${a})`); g.addColorStop(0.45, `rgba(255,246,236,${a * 0.35})`); g.addColorStop(1, "rgba(255,240,230,0)");
    q.fillStyle = g; q.beginPath(); q.arc(0, 0, rx * this.K, 0, 7); q.fill(); q.restore();
  }
  // Schatten innen an der Kante einer Form (Tiefe), bzw. außen darunter (liegt auf)
  innerShadow(pathFn, blur, color, dx = 0, dy = 0) {
    const q = this.q; q.save(); pathFn(); q.clip();
    q.shadowColor = color; q.shadowBlur = blur * this.K; q.shadowOffsetX = dx * this.K; q.shadowOffsetY = -dy * this.K;
    pathFn(); q.rect(this.c.width * 3, -this.c.height * 2, -this.c.width * 5, this.c.height * 5); q.fillStyle = "#000"; q.fill("evenodd"); q.restore();
  }
  dropShadow(pathFn, blur, color, dx = 0, dy = 0) {
    const q = this.q; q.save(); q.shadowColor = color; q.shadowBlur = blur * this.K; q.shadowOffsetX = dx * this.K + 20000; q.shadowOffsetY = -dy * this.K;
    q.translate(-20000, 0); pathFn(); q.fillStyle = "#000"; q.fill(); q.restore();
  }
  // anderes Paper als Sprite zeichnen: Mitte (des Sprites) bei x,y, gedreht, skaliert, mit Deckkraft; ox/oy verschieben den Drehpunkt im Sprite
  sprite(p, x, y, rot = 0, sx = 1, sy = sx, alpha = 1, ox = 0, oy = 0) {
    if (alpha <= 0.002) return;
    const q = this.q, k = this.K / p.K; q.save(); q.globalAlpha = alpha; q.translate(this.X(x), this.Y(y)); q.rotate(-rot); q.scale(sx * k, sy * k);
    q.drawImage(p.c, -p.c.width / 2 - ox * p.K, -p.c.height / 2 + oy * p.K); q.restore();
  }
  // Teil eines offenen Pfades bis zum Anteil k (für Schnitte, die entstehen)
  partial(pts, k) {
    if (k <= 0) return [];
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const want = L[L.length - 1] * Math.min(1, k), out = [pts[0]];
    for (let i = 1; i < pts.length; i++) { if (L[i] <= want) { out.push(pts[i]); continue; } const f = (want - L[i - 1]) / (L[i] - L[i - 1]); out.push([mix(pts[i - 1][0], pts[i][0], f), mix(pts[i - 1][1], pts[i][1], f)]); break; }
    return out;
  }
  // Punkt entlang einer Polyline bei Anteil k
  along(pts, k) { const p = this.partial(pts, Math.max(1e-4, k)); return p[p.length - 1]; }
}

// Board: Paper als Fläche in einer eigenen Szene bei O (Meter), Blick entlang -Z. Instrumente liegen davor (z > 0).
export class Board extends Paper {
  constructor(O, w, h, px = 1600) {
    super(w, h, px / w);
    this.O = O.clone();
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w / 1000, h / 1000), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }));
    this.group = new THREE.Group(); this.group.position.copy(this.O); this.group.add(this.mesh); this.group.visible = false;
    this.sig = null;
  }
  // Weltpunkt zu einer Stelle im Bild (mm), z in mm vor dem Bild
  at(x, y, z = 0) { return this.O.clone().add(new THREE.Vector3(x / 1000, y / 1000, z / 1000)); }
  // neu malen, wenn sich der Zustand (sig) geändert hat
  paint(sig, fn) { if (sig === this.sig) return false; this.sig = sig; this.q.setTransform(1, 0, 0, 1, 0, 0); fn(this); this.tex.needsUpdate = true; return true; }
  // Kamera, die das Bild (oder einen Ausschnitt von hmm Höhe um cx,cy) genau füllt
  camera(hmm = this.h, cx = 0, cy = 0, fov = 30) {
    const cam = new THREE.PerspectiveCamera(fov, 1, 0.002, 1), d = (hmm / 2000) / Math.tan((fov * Math.PI) / 360);
    cam.position.copy(this.at(cx, cy)).add(new THREE.Vector3(0, 0, d)); cam.lookAt(this.at(cx, cy)); return { cam, d, target: this.at(cx, cy) };
  }
  dispose() { this.tex.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
