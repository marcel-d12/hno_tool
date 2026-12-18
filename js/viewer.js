// 3D-Ansicht: lädt den Kopf, verwaltet Gewebe-Materialien, Sichtbarkeit, Schnittebene mit gefüllten
// Schnittflächen, Beschriftungen, Kameraflüge und Anklicken.
import * as THREE from "three";
import { OrbitControls } from "three/addons/OrbitControls.js";
import { RoomEnvironment } from "three/addons/RoomEnvironment.js";

export const GROUPS = ["skin", "muscle", "bone", "brain", "ear", "nose", "throat", "larynx", "eye"];

// Gewebe: Farbe, Rauheit, Glanzschicht, Farbe der Schnittfläche. inner = liegt in einem Hohlraum (Schnittfläche bleibt dort sichtbar)
export const TISSUE = {
  skin: { color: 0xd8a184, rough: 0.62, sheen: 0.3, cut: 0xf2cdb8 },
  lip: { color: 0xb96a66, rough: 0.5, cut: 0xf2cdb8 },
  hair: { color: 0x4a382b, rough: 0.9, cut: 0xf2cdb8 },
  muscle: { color: 0xa9483f, rough: 0.55, cut: 0xb5463f },
  softmuscle: { color: 0xc0655c, rough: 0.5, coat: 0.2, cut: 0xb2564f },
  bone: { color: 0xe6dcc2, rough: 0.72, cut: 0xe9d59e },
  cartilage: { color: 0xcbdbe4, rough: 0.45, coat: 0.25, cut: 0xb4cad6 },
  elastic: { color: 0xe3d08f, rough: 0.45, coat: 0.25, cut: 0xd4be78, inner: true },
  ligament: { color: 0xe6dcc6, rough: 0.6, cut: 0xd6cab0 },
  brain: { color: 0xd9a9a0, rough: 0.5, coat: 0.3, cut: 0xe6bdb6 },
  mucosa: { color: 0xd47478, rough: 0.35, coat: 0.6, cut: 0xc7666b, inner: true },
  tongue: { color: 0xcf6c70, rough: 0.5, coat: 0.3, cut: 0xb9575c, inner: true },
  gum: { color: 0xe08a90, rough: 0.4, coat: 0.5, cut: 0xd07a80, inner: true },
  tooth: { color: 0xf6f1e4, rough: 0.25, coat: 0.6, cut: 0xfbf6ea, inner: true },
  gland: { color: 0xd7a970, rough: 0.55, cut: 0xc79a62 },
  sclera: { color: 0xf3f1ec, rough: 0.2, coat: 1, cut: 0xdfe8ee },
  iris: { color: 0x4f7a9c, rough: 0.3, coat: 1, cut: 0x4f7a9c },
  clear: { color: 0xeaf4fa, rough: 0.05, coat: 1, cut: 0xcfe3ee, alpha: 0.25 },
  trachea: { color: 0xd9b7ae, rough: 0.5, coat: 0.2, cut: 0xc9a59c },
  ossicle: { color: 0xf4ecd6, rough: 0.4, coat: 0.3, cut: 0xe6dcc0, inner: true },
  drum: { color: 0xe6ddd2, rough: 0.3, coat: 0.6, cut: 0xd8cfc4, inner: true },
  labyrinth: { color: 0x8fb4dc, rough: 0.35, coat: 0.4, cut: 0x7ea3cc },
  wall: { color: 0xc46f72, rough: 0.5, coat: 0.3, cut: 0xc46f72 },          // Schleimhaut-Wand eines Hohlraums
  canalskin: { color: 0xd9a488, rough: 0.6, cut: 0xd9a488 },
  sinus: { color: 0xd28a84, rough: 0.5, coat: 0.3, cut: 0xd28a84 },
  septum: { color: 0xdc8f8c, rough: 0.4, coat: 0.5, cut: 0xdfe9ee, inner: true },
  tonsil: { color: 0xd9727a, rough: 0.4, coat: 0.5, cut: 0xcc646c, inner: true },
  vocal: { color: 0xf3e8da, rough: 0.3, coat: 0.7, cut: 0xe9dccb, inner: true },
  nerve: { color: 0xe8cf6a, rough: 0.5, cut: 0xdcc25c, inner: true },
  fluid: { color: 0xd9a521, rough: 0.15, coat: 1, cut: 0xcf9a1c, inner: true },
  pus: { color: 0xc9c23a, rough: 0.3, coat: 0.6, cut: 0xbdb632, inner: true },
};
const BY_GROUP = { skin: "skin", muscle: "muscle", bone: "bone", brain: "brain", ear: "skin", nose: "bone", throat: "softmuscle", larynx: "cartilage", eye: "sclera" };
const BY_NAME = [
  [/tooth/i, "tooth"], [/gingiva/i, "gum"], [/^tongue$/i, "tongue"], [/gland/i, "gland"], [/iris/i, "iris"], [/cornea|lens/i, "clear"],
  [/eyebrow/i, "hair"], [/^lip$/i, "lip"], [/concha/i, "mucosa"], [/epiglottis$/i, "elastic"], [/trachea/i, "trachea"], [/esophagus/i, "softmuscle"],
  [/hyoid bone/i, "bone"], [/ligament|membrane|raphe|conus|tarsal|lacrimal sac|nasolacrimal/i, "ligament"],
  [/cartilage/i, "cartilage"], [/rectus$|oblique$|palpebrae/i, "muscle"],
  [/vocalis|arytenoid$|aryepiglotticus|cricothyroid$|thyro-arytenoid/i, "muscle"],
];
const tissueOf = (name, group) => { for (const [re, t] of BY_NAME) if (re.test(name)) return t; return BY_GROUP[group] || "bone"; };
const FLAT_IN_SECTION = new Set(["bone", "muscle", "brain", "cartilage", "ligament", "gland", "softmuscle"]);
const HIGHLIGHT = new THREE.Color(0xffb000);

export class Viewer {
  constructor(canvas, labelLayer) {
    this.canvas = canvas;
    this.labelLayer = labelLayer;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.localClippingEnabled = true;
    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.62;
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.002, 10);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.1;
    this.controls.minDistance = 0.012;
    this.controls.maxDistance = 1.6;
    this.controls.zoomSpeed = 0.9;
    this.keyLight = new THREE.DirectionalLight(0xfff4e8, 1.9);
    this.fillLight = new THREE.DirectionalLight(0xdfe9ff, 0.55);
    this.scene.add(this.keyLight, this.fillLight);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.parts = new Map();
    this.layer = Object.fromEntries(GROUPS.map((g) => [g, true]));
    this.xray = false;
    this.filter = null;                // optional: (part) => false blendet aus
    this.focus = null;
    this.isolate = false;
    this.extraOn = new Set();
    this.overrides = new Map();
    this.fly = null;
    this.tickers = new Set();
    this.onPick = null;
    this.center = new THREE.Vector3(0, 1.585, 0.005);
    this.clock = new THREE.Clock();
    // Schnitt
    this.plane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
    this.clipPlanes = [];              // gemeinsame Liste aller Materialien; leer = kein Schnitt
    this.section = false;
    this.caps = new Map();             // Schnittflächen-Klassen
    this.capRoot = new THREE.Group();
    this.scene.add(this.capRoot);
    this.labels = [];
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
      const total = +res.headers.get("content-length") || 5.5e6;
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
      const part = this.addPart({ id: p.id, name: p.name, group: p.group, geometry: geo, open: !!p.o });
      if (p.c) part.capOnly = true;
      if (p.group === "brain") part.nameKey = /cerebell/i.test(p.name) ? "cerebellum" : /pons|medulla|midbrain|mesenceph|peduncle|tectum|tegment|collicul|olive|pyramid/i.test(p.name) ? "brainstem" : "brain";
    }
    this.apply();
  }

  // Teil registrieren (aus dem Modell oder schematische Ergänzung)
  // lumen: Hohlraum (Luft). Wird im Schnitt als Loch mit sichtbarer Innenwand gezeigt.
  addPart({ id, name, group, geometry, tissue, extra = false, open = false, lumen = false, alpha = 1, noClip = false, parent = null }) {
    const tk = tissue || tissueOf(name, group);
    const T = TISSUE[tk];
    const mat = new THREE.MeshPhysicalMaterial({
      color: T.color, roughness: T.rough, metalness: 0, clearcoat: T.coat || 0, clearcoatRoughness: 0.35,
      sheen: T.sheen || 0, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffd2c0),
      side: THREE.DoubleSide, clippingPlanes: noClip ? null : this.clipPlanes,
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.userData.partId = id;
    (parent || this.root).add(mesh);
    const part = {
      id, name, group, mesh, mat, tissue: tk, base: new THREE.Color(T.color), cutColor: T.cut, inner: !!T.inner, extra, open, lumen, alpha: T.alpha ?? alpha, noClip, state: "",
      side: /^Left | of left |left /i.test(name) ? "L" : /^Right | of right |right /i.test(name) ? "R" : "",
    };
    this.parts.set(id, part);
    return part;
  }
  removePart(id) {
    const p = this.parts.get(id);
    if (!p) return;
    p.mesh.removeFromParent(); p.mat.dispose();
    this.parts.delete(id);
  }

  // Geometrie eines Teils austauschen (bewegte oder verformte Ergänzungen)
  setGeometry(part, geo) {
    part.mesh.geometry.dispose(); part.mesh.geometry = geo;
    if (part.capMeshes) for (const m of part.capMeshes) m.geometry = geo;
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
  narrowFactor() { const a = this.viewAspect || this.camera.aspect; return a >= 1.1 ? 1 : Math.min(2.1, 1.1 / a) ** 0.85; }

  // ---- Sichtbarkeit -------------------------------------------------------
  setLayer(group, on) { this.layer[group] = on; this.apply(); }
  setXray(on) { this.xray = on; this.apply(); }
  setFocus(ids, isolate = false) { this.focus = ids && ids.length ? new Set(ids) : null; this.isolate = isolate; this.apply(); }
  setExtras(ids, on) { for (const id of ids) on ? this.extraOn.add(id) : this.extraOn.delete(id); this.apply(); }
  setOverrides(map) { this.overrides = map || new Map(); this.apply(); }

  stateOf(part) {
    const ov = this.overrides.get(part.id) ?? this.overrides.get("@" + part.group) ?? (this.overrides.size ? this.overrides.get("*") : undefined);
    if (this.focus && this.focus.has(part.id)) return "focus";
    if (ov) return ov;
    if (this.section && part.hideInSection) return "hide";
    if (part.lumen) return this.section ? "show" : this.extraOn.has(part.id) ? "show" : "hide";
    const on = part.extra ? this.extraOn.has(part.id) || this.section && part.auto : this.layer[part.group];
    if (!on || this.filter && this.filter(part) === false) return "hide";
    if (this.focus && this.isolate) return part.group === "bone" ? "ghost" : "faint";
    if (part.group === "skin" || part.id === this.earId) return this.xray || this.focus && !this.section ? "glass" : "show";   // Auswahl unter der Haut sichtbar machen
    return "show";
  }

  apply(force = false) {
    // undurchsichtige Haut ohne Schnitt: alles darunter muss nicht gezeichnet werden (und kann nicht durchstechen)
    const skin = this.skinPart || (this.skinPart = [...this.parts.values()].find((p) => p.name === "Skin"));
    const skinShown = !!skin && this.stateOf(skin) === "show";
    const covered = skinShown && !this.section;
    for (const part of this.parts.values()) {
      let s = this.stateOf(part);
      if (covered && s === "show" && !part.always && !/^(skin|eye|ear)$/.test(part.group)) s = "hide";
      // im Schnitt bei geschlossener Haut: von Knochen, Muskeln und Gehirn zählt nur die Schnittfläche
      // (in Hohlräumen wären ihre Oberflächen sonst als Fremdkörper zu sehen)
      const flat = this.section && skinShown && !part.extra && FLAT_IN_SECTION.has(part.tissue);
      const key = s + (this.section ? "|s" : "") + (flat ? "|f" : "");
      if (!force && key === part.state) continue;
      part.state = key; part.st8 = s;
      const m = part.mat;
      part.mesh.visible = s !== "hide";
      m.emissive.setHex(0x000000);
      m.color.copy(part.base);
      part.mesh.renderOrder = 0;
      m.side = THREE.DoubleSide;
      const a = part.alpha ?? 1;
      let solid = false;
      if (s === "show" || s === "focus") {
        if (part.lumen) {
          // im Schnitt: nur die Innenwand; sonst: durchscheinender Raum
          if (this.section) { m.side = THREE.BackSide; m.transparent = false; m.opacity = 1; m.depthWrite = true; }
          else { m.transparent = true; m.opacity = 0.42; m.depthWrite = false; part.mesh.renderOrder = 4; m.color.setHex(0x9fd0ee); }
        } else {
          m.transparent = a < 1; m.opacity = a; m.depthWrite = a === 1; if (a < 1) part.mesh.renderOrder = 4;
          solid = a === 1;
        }
        if (s === "focus" && part.group !== "skin") { if (!part.extra) m.color.copy(HIGHLIGHT); m.emissive.setHex(part.extra ? 0x241406 : 0x4a2a00); }
      }
      else if (s === "glass") { m.transparent = true; m.opacity = 0.2; m.depthWrite = false; part.mesh.renderOrder = 6; }
      else if (s === "ghost") { m.transparent = true; m.opacity = 0.07; m.depthWrite = false; part.mesh.renderOrder = 1; }
      else if (s === "faint") { m.transparent = true; m.opacity = 0.025; m.depthWrite = false; part.mesh.renderOrder = 1; }
      else if (s === "soft") { m.transparent = true; m.opacity = 0.32; m.depthWrite = false; part.mesh.renderOrder = 3; }
      const capped = this.section && !part.open && !part.noClip && (part.lumen ? s === "show" || s === "focus" : solid);
      if (capped && !part.lumen) m.side = THREE.FrontSide;      // das Innere ist von der Schnittfläche verdeckt
      m.visible = !(flat || part.capOnly);
      m.needsUpdate = true;
      part.want = s !== "hide";
      // Haut, Lippen und Brauen sind dünne Schalen: ihre Schnittfläche liefert allein der Weichteilkörper
      this._setCap(part, capped && !(part.group === "skin" && !part.capOnly && !part.extra));
    }
    this._noClipVis();
  }
  // Teile ohne Schnitt (stehen plastisch vor der Schnittfläche) ausblenden, wenn sie ganz in der weggeschnittenen Hälfte liegen
  _noClipVis() {
    for (const part of this.parts.values()) {
      if (!part.noClip) continue;
      let vis = part.want !== false;
      if (vis && this.section) {
        const g = part.mesh.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        const c = part.mesh.localToWorld(g.boundingSphere.center.clone());
        vis = this.plane.distanceToPoint(c) > -Math.max(0.004, g.boundingSphere.radius * 0.9);
      }
      if (!part.manual) part.mesh.visible = vis;
    }
  }

  pickable(part) { return part.mesh.visible && (part.mat.visible || this.section) && !part.lumen && (!part.capOnly || this.section) && (part.st8 === "show" || part.st8 === "focus"); }

  // ---- Schnitt mit gefüllten Schnittflächen ---------------------------------
  // Jede Gewebeklasse zählt per Stencil, wo die Ebene im Inneren eines geschlossenen Netzes liegt, und füllt dort
  // eine Fläche in der Schnittfarbe. Hohlräume (lumen) setzen ein Masken-Bit, das die Füllung der äußeren Gewebe
  // ausspart: dort blickt man in den Hohlraum.
  _capClass(part) {
    const key = part.lumen ? "lumen" : (part.inner ? "i" : "o") + part.cutColor;
    let c = this.caps.get(key);
    if (c) return c;
    const n = this.caps.size;
    const order = part.lumen ? 10 : part.group === "skin" ? 20 : (part.inner ? 400 : 40) + n * 4;
    const st = (side, op) => new THREE.MeshBasicMaterial({
      colorWrite: false, depthWrite: false, depthTest: false, side, clippingPlanes: this.clipPlanes,
      stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilWriteMask: 0x7f, stencilFail: op, stencilZFail: op, stencilZPass: op,
    });
    c = { order, back: st(THREE.BackSide, THREE.IncrementWrapStencilOp), front: st(THREE.FrontSide, THREE.DecrementWrapStencilOp), count: 0 };
    const geo = new THREE.PlaneGeometry(0.7, 0.7);
    const quad = (mat, ro) => { mat.toneMapped = false; const q = new THREE.Mesh(geo, mat); q.renderOrder = ro; q.frustumCulled = false; this.capRoot.add(q); return q; };
    if (part.lumen) {
      // Zählung -> Masken-Bit 0x80
      c.quad = quad(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: 0x80, stencilFuncMask: 0x7f, stencilWriteMask: 0xff, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp }), order + 1);
    } else {
      if (!part.inner) {
        // in Hohlräumen die Zählung löschen
        c.erase = quad(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0x80, stencilFuncMask: 0x80, stencilWriteMask: 0x7f, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp }), order + 1);
      }
      c.quad = quad(new THREE.MeshBasicMaterial({ color: part.cutColor, side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: 0, stencilFuncMask: 0x7f, stencilWriteMask: 0x7f, stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp }), order + 2);
    }
    this.caps.set(key, c);
    this._placeCaps();
    return c;
  }
  _setCap(part, on) {
    if (!on) { if (part.capMeshes) for (const m of part.capMeshes) m.visible = false; return; }
    const c = this._capClass(part);
    if (!part.capMeshes || part.capClass !== c) {
      if (part.capMeshes) for (const m of part.capMeshes) m.removeFromParent();
      part.capMeshes = [c.back, c.front].map((mat) => { const m = new THREE.Mesh(part.mesh.geometry, mat); m.renderOrder = c.order; part.mesh.add(m); return m; });
      part.capClass = c;
    }
    for (const m of part.capMeshes) { m.visible = true; if (m.geometry !== part.mesh.geometry) m.geometry = part.mesh.geometry; }
  }
  _placeCaps() {
    const p = this.plane, o = p.projectPoint(this.center, new THREE.Vector3());
    this.capRoot.position.copy(o);
    this.capRoot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.normal);
    this.capRoot.visible = this.section;
  }
  // normal zeigt in die Hälfte, die stehen bleibt; point liegt auf der Ebene. null = Schnitt aus.
  setSection(normal, point) {
    const was = this.section;
    this.section = !!normal;
    if (normal) { this.plane.setFromNormalAndCoplanarPoint(normal.clone().normalize(), point); this.clipPlanes.length = 0; this.clipPlanes.push(this.plane); }
    else this.clipPlanes.length = 0;
    this._placeCaps();
    if (was !== this.section) this.apply(true); else this._noClipVis();
  }

  // ---- Beschriftungen -------------------------------------------------------
  // items: [{ at: Vector3 | () => Vector3, text, dx, dy }] ; dx/dy = Versatz des Textes in Pixeln
  setLabels(items) {
    const layer = this.labelLayer;
    if (!layer) return;
    layer.replaceChildren();
    this.labels = (items || []).map((it) => {
      const el = document.createElement("div"); el.className = "label" + (it.hot ? " hot" : "");
      const line = document.createElement("i"), dot = document.createElement("b"), box = document.createElement("span");
      box.textContent = it.text; el.append(line, dot, box); layer.append(el);
      return { ...it, el, line, dot, box };
    });
    this._placeLabels();
  }
  _placeLabels() {
    if (!this.labels.length) return;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const k = Math.min(1, Math.max(0.55, w / 1000));
    const v = new THREE.Vector3();
    for (const L of this.labels) {
      v.copy(typeof L.at === "function" ? L.at() : L.at).project(this.camera);
      const ax = (v.x * 0.5 + 0.5) * w, ay = (-v.y * 0.5 + 0.5) * h;
      const avoid = this.labelAvoid || [];
      // Punkte außerhalb des Bildes oder unter Bedienfeld/Karte bekommen keine Beschriftung
      const ok = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && !avoid.some((r) => ax > r.left && ax < r.right && ay > r.top && ay < r.bottom);
      L.el.style.display = ok ? "" : "none";
      if (!ok) continue;
      const bw = L.box.offsetWidth, bh = L.box.offsetHeight;
      let bx = ax + L.dx * k, by = ay + L.dy * k;
      bx = Math.max(8 + bw / 2, Math.min(w - 8 - bw / 2, bx)); by = Math.max(64 + bh / 2, Math.min(h - 10 - bh / 2, by));
      for (const r of avoid) {
        if (bx + bw / 2 < r.left || bx - bw / 2 > r.right || by + bh / 2 < r.top || by - bh / 2 > r.bottom) continue;
        const dxOut = (r.left + r.right) / 2 < w / 2 ? r.right + 8 + bw / 2 - bx : r.left - 8 - bw / 2 - bx;
        const dyOut = ay < (r.top + r.bottom) / 2 ? r.top - 8 - bh / 2 - by : r.bottom + 8 + bh / 2 - by;
        if (Math.abs(dyOut) < Math.abs(dxOut) && by + dyOut > 64 && by + dyOut < h - 10) by += dyOut; else bx += dxOut;
      }
      // Linie endet am Rand des Textfelds
      const ddx = bx - ax, ddy = by - ay;
      const tEdge = Math.min(Math.abs(ddx) > 1 ? (bw / 2) / Math.abs(ddx) : 9, Math.abs(ddy) > 1 ? (bh / 2) / Math.abs(ddy) : 9, 1);
      const ex = bx - ddx * tEdge, ey = by - ddy * tEdge;
      const len = Math.hypot(ex - ax, ey - ay);
      L.dot.style.transform = `translate(${ax}px, ${ay}px)`;
      L.line.style.width = len + "px";
      L.line.style.transform = `translate(${ax}px, ${ay}px) rotate(${Math.atan2(ey - ay, ex - ax)}rad)`;
      L.box.style.transform = `translate(${bx - bw / 2}px, ${by - bh / 2}px)`;
    }
  }

  // ---- Kamera -------------------------------------------------------------
  home(instant = false) {
    return this.flyTo({ target: this.center.clone(), dir: new THREE.Vector3(0.5, 0.1, 1), distance: this._fitDistance(0.2), instant });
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
    if (this.fly) { const f = this.fly; this.fly = null; f.resolve(); }
    const endPos = position ? position.clone() : target.clone().add(dir.clone().normalize().multiplyScalar(distance));
    if (instant) { this.camera.position.copy(endPos); this.controls.target.copy(target); this.controls.update(); return Promise.resolve(); }
    return new Promise((resolve) => {
      this.fly = { t: 0, duration, p0: this.camera.position.clone(), p1: endPos, t0: this.controls.target.clone(), t1: target.clone(), resolve };
    });
  }

  _frame() {
    const dt = Math.min(this.clock.getDelta(), this.maxDt || 0.05);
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
      if (f.t >= 1 && this.fly === f) { this.fly = null; f.resolve(); }
    }
    for (const fn of this.tickers) fn(dt);
    this.controls.update();
    const q = this.camera.quaternion;
    this.keyLight.position.copy(this.camera.position).add(new THREE.Vector3(0.35, 0.5, 0.1).applyQuaternion(q));
    this.keyLight.target.position.copy(this.controls.target);
    this.keyLight.target.updateMatrixWorld();
    this.fillLight.position.copy(this.camera.position).add(new THREE.Vector3(-0.6, -0.1, 0).applyQuaternion(q));
    this.fillLight.target.position.copy(this.controls.target);
    this.fillLight.target.updateMatrixWorld();
    const dist = this.camera.position.distanceTo(this.controls.target);
    this.camera.near = Math.max(0.0008, dist * 0.02);
    this.camera.far = dist + 2;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
    this._placeLabels();
  }

  // ---- Anklicken ----------------------------------------------------------
  pickAt(ndc) {
    const ray = this._ray || (this._ray = new THREE.Raycaster());
    ray.setFromCamera(ndc, this.camera);
    const meshes = [];
    for (const p of this.parts.values()) if (this.pickable(p)) meshes.push(p.mesh);
    let hits = ray.intersectObjects(meshes, false);
    if (!this.section) return hits[0] ? this.parts.get(hits[0].object.userData.partId) : null;
    // mit Schnitt: abgeschnittene Seite ignorieren; liegt der Klick auf einer Schnittfläche, gehört er dem Teil,
    // in dessen Innerem der Punkt auf der Ebene liegt (ungerade Zahl von Durchstößen dahinter)
    hits = hits.filter((h) => this.plane.distanceToPoint(h.point) >= 0);
    const tP = ray.ray.distanceToPlane(this.plane);
    if (tP != null && this.plane.distanceToPoint(ray.ray.origin) < 0) {
      const count = new Map();
      for (const h of hits) if (h.distance > tP) count.set(h.object.userData.partId, (count.get(h.object.userData.partId) || 0) + 1);
      let best = null;
      for (const [id, n] of count) {
        if (n % 2 === 0) continue;
        const p = this.parts.get(id);
        if (p.open || !p.capClass) continue;
        if (!best || p.capClass.order > best.capClass.order) best = p;
      }
      if (best) return best;
    }
    return hits[0] ? this.parts.get(hits[0].object.userData.partId) : null;
  }
  _bindPicking() {
    let down = null;
    this.canvas.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; if (this.fly) { const f = this.fly; this.fly = null; f.resolve(); } });
    this.canvas.addEventListener("pointerup", (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const quick = performance.now() - down.t < 600;
      down = null;
      if (moved > 6 || !quick) return;
      const r = this.canvas.getBoundingClientRect();
      this.onPick && this.onPick(this.pickAt(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)));
    });
  }
}
