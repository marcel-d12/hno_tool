// 3D-Ansicht: lädt den Kopf, verwaltet Sichtbarkeit, Hervorhebung, Kameraflüge und Anklicken.
import * as THREE from "three";
import { OrbitControls } from "three/addons/OrbitControls.js";

export const GROUPS = ["skin", "bone", "muscle", "ear", "nose", "throat", "larynx", "eye"];
const COLORS = {
  skin: 0xe8b99a, bone: 0xe9e2d0, muscle: 0xb5524a, ear: 0xe3a98c, nose: 0xcfd9e2,
  throat: 0xd98a86, larynx: 0x9fc3d6, eye: 0xf2f2ee, extra: 0xffc857,
};
const PART_COLORS = [
  [/tooth/i, 0xfaf8f0], [/gingiva/i, 0xe58f95], [/tongue/i, 0xd9737a], [/gland/i, 0xd9b36c], [/iris/i, 0x4f7a9c],
  [/cornea|lens/i, 0xcfe3ee], [/vocal|vocalis/i, 0xf4e7d7], [/epiglottis/i, 0xe7d28a], [/trachea/i, 0xa9cfe0],
  [/esophagus/i, 0xc98a7a], [/eyebrow/i, 0x5a4636], [/^lip$/i, 0xc9736f], [/concha/i, 0xe39a9a],
  [/disk/i, 0x9cc0cf], [/hyoid bone/i, 0xe9e2d0], [/rectus$|oblique$|palpebrae/i, 0xb5524a],
];
const HIGHLIGHT = new THREE.Color(0xffb400);

export class Viewer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.002, 10);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.1;
    this.controls.minDistance = 0.012;
    this.controls.maxDistance = 1.6;
    this.controls.zoomSpeed = 0.9;
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.15));
    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.7);
    this.scene.add(this.keyLight);
    this.root = new THREE.Group();     // Kopf
    this.scene.add(this.root);
    this.parts = new Map();            // id -> Teil
    this.layer = Object.fromEntries(GROUPS.map((g) => [g, true]));
    this.skinOpacity = 0.28;
    this.focus = null;                 // Menge hervorgehobener ids
    this.isolate = false;
    this.extraOn = new Set();          // eingeblendete schematische Ergänzungen
    this.overrides = new Map();        // id -> "show" | "ghost" | "hide" (aus Animationen)
    this.fly = null;
    this.tickers = new Set();
    this.onPick = null;
    this.center = new THREE.Vector3(0, 1.585, 0);
    this.clock = new THREE.Clock();
    this._bindPicking();
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(canvas.parentElement);
    this.resize();
    this.home(true);
    this.renderer.setAnimationLoop(() => this._frame());
  }

  async load(url, onProgress) {
    const meta = await (await fetch(url + "head.json")).json();
    let bin;
    const res = await fetch(url + "head.bin").catch(() => null);
    if (res && res.ok) {
      const total = +res.headers.get("content-length") || 3.8e6;
      const reader = res.body.getReader();
      const bufs = []; let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bufs.push(value); got += value.length;
        onProgress && onProgress(Math.min(1, got / total));
      }
      bin = new Uint8Array(got); let o = 0;
      for (const b of bufs) { bin.set(b, o); o += b.length; }
    } else {
      // Ausweichformat für Hosts, die keine Binärdateien ausliefern: dieselben Daten als Base64-Text
      const b64 = await (await fetch(url + "head.b64.txt")).text();
      bin = Uint8Array.from(atob(b64.trim()), (c) => c.charCodeAt(0));
      onProgress && onProgress(1);
    }
    const { min, scale } = meta;
    for (const p of meta.parts) {
      const q = new Uint16Array(bin.buffer, p.po, p.v * 3);
      const pos = new Float32Array(p.v * 3);
      for (let i = 0; i < pos.length; i++) pos[i] = min[i % 3] + q[i] * scale[i % 3];
      const idx = p.w === 4 ? new Uint32Array(bin.buffer, p.io, p.i) : new Uint16Array(bin.buffer, p.io, p.i);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      geo.computeBoundingBox();
      this.addPart({ id: p.id, name: p.name, group: p.group, geometry: geo });
    }
    this.apply();
  }

  // Teil registrieren (aus dem Modell oder schematische Ergänzung)
  addPart({ id, name, group, geometry, color, extra = false, object = null, parent = null }) {
    let base = color ?? COLORS[group] ?? 0xcccccc;
    if (color == null) for (const [re, c] of PART_COLORS) if (re.test(name)) { base = c; break; }
    const mat = new THREE.MeshStandardMaterial({ color: base, roughness: group === "bone" ? 0.62 : 0.5, metalness: 0.0, side: THREE.DoubleSide });
    const mesh = object || new THREE.Mesh(geometry, mat);
    if (object) mesh.material = mat;
    mesh.userData.partId = id;
    (parent || this.root).add(mesh);
    const part = { id, name, group, mesh, mat, base: new THREE.Color(base), extra, state: "", side: /^Left | of left |left /i.test(name) ? "L" : /^Right | of right |right /i.test(name) ? "R" : "" };
    this.parts.set(id, part);
    return part;
  }

  resize() {
    const el = this.canvas.parentElement;
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Bild verschieben, damit das Modell nicht unter Bedienfeld oder Karte liegt
    const [fx, fy] = this.shift || [0, 0];
    if (fx || fy) this.camera.setViewOffset(w, h, -fx * w, fy * h, w, h); else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }
  setShift(fx, fy) { const s = this.shift || [0, 0]; if (s[0] === fx && s[1] === fy) return; this.shift = [fx, fy]; this.resize(); }
  // Hochformat: weiter weg, damit feste Kameraabstände der Eingriffe passen
  narrowFactor() { const a = this.camera.aspect; return a >= 1.1 ? 1 : Math.min(2.1, 1.1 / a) ** 0.85; }

  // ---- Sichtbarkeit -------------------------------------------------------
  setLayer(group, on) { this.layer[group] = on; this.apply(); }
  setFocus(ids, isolate = false) { this.focus = ids && ids.length ? new Set(ids) : null; this.isolate = isolate; this.apply(); }
  setExtras(ids, on) { for (const id of ids) on ? this.extraOn.add(id) : this.extraOn.delete(id); this.apply(); }
  setOverrides(map) { this.overrides = map || new Map(); this.apply(); }

  stateOf(part) {
    const ov = this.overrides.get(part.id) ?? this.overrides.get("@" + part.group) ?? (this.overrides.size ? this.overrides.get("*") : undefined);
    if (this.focus && this.focus.has(part.id)) return "focus";
    if (ov) return ov;
    const on = part.extra ? this.extraOn.has(part.id) : this.layer[part.group];
    if (!on) return "hide";
    if (this.focus && this.isolate) return part.group === "skin" ? "faint" : part.group === "bone" ? "ghost" : "faint";
    return part.group === "skin" ? "skin" : "show";
  }

  apply() {
    for (const part of this.parts.values()) {
      const s = this.stateOf(part);
      if (s === part.state) continue;
      part.state = s;
      const m = part.mat;
      part.mesh.visible = s !== "hide";
      m.emissive.setHex(0x000000);
      m.color.copy(part.base);
      part.mesh.renderOrder = 0;
      const a = part.alpha ?? 1;
      if (s === "show") { m.transparent = a < 1; m.opacity = a; m.depthWrite = a === 1; if (a < 1) part.mesh.renderOrder = 4; }
      else if (s === "focus") { m.transparent = a < 1; m.opacity = a; m.depthWrite = a === 1; if (a < 1) part.mesh.renderOrder = 4; m.color.copy(part.extra ? part.base : HIGHLIGHT); m.emissive.setHex(part.extra ? 0x1c1206 : 0x5a3200); }
      else if (s === "skin") { m.transparent = true; m.opacity = this.skinOpacity; m.depthWrite = false; part.mesh.renderOrder = 5; }
      else if (s === "ghostskin") { m.transparent = true; m.opacity = 0.07; m.depthWrite = false; part.mesh.renderOrder = 5; }
      else if (s === "ghost") { m.transparent = true; m.opacity = 0.06; m.depthWrite = false; part.mesh.renderOrder = 1; }
      else if (s === "faint") { m.transparent = true; m.opacity = 0.022; m.depthWrite = false; part.mesh.renderOrder = 1; }
      else if (s === "soft") { m.transparent = true; m.opacity = 0.32; m.depthWrite = false; part.mesh.renderOrder = 3; }
      m.needsUpdate = true;
    }
  }

  pickable(part) { return part.mesh.visible && (part.state === "show" || part.state === "focus"); }

  // ---- Kamera -------------------------------------------------------------
  home(instant = false) {
    this.flyTo({ target: this.center.clone(), dir: new THREE.Vector3(0.55, 0.12, 1), distance: this._fitDistance(0.2), instant });
  }

  _fitDistance(radius) {
    const v = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const h = Math.atan(Math.tan(v) * Math.min(1, this.camera.aspect));
    return (radius / Math.sin(Math.min(v, h))) * 1.08;
  }

  boundsOf(ids) {
    const box = new THREE.Box3();
    for (const id of ids) {
      const p = this.parts.get(id);
      if (!p) continue;
      p.mesh.updateWorldMatrix(true, false);
      const g = p.mesh.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      box.union(g.boundingBox.clone().applyMatrix4(p.mesh.matrixWorld));
    }
    return box;
  }

  flyToParts(ids, opts = {}) {
    const box = this.boundsOf(ids);
    if (box.isEmpty()) return;
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    let dir = opts.dir;
    if (!dir) {
      // von der Seite, auf der die Struktur liegt; Mittellinie von vorn
      const dx = sphere.center.x, dz = sphere.center.z - this.center.z;
      dir = new THREE.Vector3(Math.abs(dx) > 0.012 ? Math.sign(dx) * 1.0 : 0.35, 0.15, dz < -0.03 ? -0.8 : 1.0);
      if (Math.abs(dx) > 0.045) dir.set(Math.sign(dx), 0.1, 0.35);
    }
    this.flyTo({ target: sphere.center, dir, distance: this._fitDistance(Math.max(sphere.radius, 0.004)) * (opts.zoom || 1.5), duration: opts.duration });
  }

  flyTo({ target, dir, distance, position, duration = 1.4, instant = false }) {
    const endPos = position ? position.clone() : target.clone().add(dir.clone().normalize().multiplyScalar(distance));
    if (instant) { this.camera.position.copy(endPos); this.controls.target.copy(target); this.controls.update(); this.fly = null; return Promise.resolve(); }
    return new Promise((resolve) => {
      this.fly = { t: 0, duration, p0: this.camera.position.clone(), p1: endPos, t0: this.controls.target.clone(), t1: target.clone(), resolve };
    });
  }

  _frame() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (this.fly) {
      const f = this.fly;
      f.t = Math.min(1, f.t + dt / f.duration);
      const k = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
      // Ziel wandert linear, Kamera auf einem Bogen um das Ziel (kein Flug durch den Schädel)
      const tgt = f.t0.clone().lerp(f.t1, k);
      const a = f.p0.clone().sub(f.t0), b = f.p1.clone().sub(f.t1);
      const la = a.length(), lb = b.length();
      const q = new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
      const d = a.clone().normalize().applyQuaternion(new THREE.Quaternion().slerp(q, k)).multiplyScalar(la + (lb - la) * k);
      this.camera.position.copy(tgt).add(d);
      this.controls.target.copy(tgt);
      if (f.t >= 1) { this.fly = null; f.resolve(); }
    }
    for (const fn of this.tickers) fn(dt);
    this.controls.update();
    this.keyLight.position.copy(this.camera.position).add(new THREE.Vector3(0.2, 0.4, 0).applyQuaternion(this.camera.quaternion));
    this.keyLight.target.position.copy(this.controls.target);
    this.keyLight.target.updateMatrixWorld();
    const dist = this.camera.position.distanceTo(this.controls.target);
    this.camera.near = Math.max(0.0008, dist * 0.02);
    this.camera.far = dist + 2;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }

  // ---- Anklicken ----------------------------------------------------------
  _bindPicking() {
    const ray = new THREE.Raycaster();
    let down = null;
    this.canvas.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; if (this.fly) { const f = this.fly; this.fly = null; f.resolve(); } });
    this.canvas.addEventListener("pointerup", (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const quick = performance.now() - down.t < 600;
      down = null;
      if (moved > 6 || !quick) return;
      const r = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, this.camera);
      const meshes = [];
      for (const p of this.parts.values()) if (this.pickable(p)) meshes.push(p.mesh);
      const hit = ray.intersectObjects(meshes, false)[0];
      this.onPick && this.onPick(hit ? this.parts.get(hit.object.userData.partId) : null);
    });
  }
}
