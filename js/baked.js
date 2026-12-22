// Modelle mit eingerechnetem Licht (models/<name>/model.json + JPGs): laden, Geometrie auspacken, Material.
import * as THREE from "three";
const cache = {};
const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;
export const modelReady = (name) => !!(cache[name] && cache[name].data);
export function loadModel(name, textures, url = "./models/") {
  const c = (cache[name] = cache[name] || {});
  if (c.pending) return c.pending;
  const tl = new THREE.TextureLoader(), base = `${url}${name}/`;
  const tex = (n) => tl.loadAsync(`${base}${n}.jpg`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return [n, t]; });
  c.pending = Promise.all([fetch(base + "model.json").then((r) => { if (!r.ok) throw new Error(name); return r.json(); }), ...textures.map(tex)])
    .then(([J, ...T]) => (c.data = { J, T: Object.fromEntries(T), G: {} }))
    .catch((e) => { c.pending = null; throw e; });
  return c.pending;
}
export const model = (name) => cache[name].data;
// Geometrie eines Teils; wird behalten und von allen Aufrufen geteilt
export function partGeo(name, k) {
  const d = cache[name].data;
  if (d.G[k]) return d.G[k];
  const p = d.J.parts[k], q = new Uint16Array(bytes(p.pos)), pos = new Float32Array(q.length), g = new THREE.BufferGeometry();
  for (let i = 0; i < q.length; i++) pos[i] = p.min[i % 3] + q[i] * p.scale[i % 3];
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(p.w === 4 ? new Uint32Array(bytes(p.idx)) : new Uint16Array(bytes(p.idx)), 1));
  if (p.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(bytes(p.uv)), 2, true));
  if (p.nrm) g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(bytes(p.nrm)), 3, true)); else g.computeVertexNormals();
  if (p.swell) g.setAttribute("swell", new THREE.BufferAttribute(new Uint8Array(bytes(p.swell)), 1, true));
  g.userData.shared = true;
  return (d.G[k] = g);
}
// Farbe und Licht kommen fertig aus dem Bild, dazu nur noch feuchter Glanz.
// o.ill: zweites Bild (gereizt), Überblendung über uniforms.uIll; Schwellung in mm über uniforms.uSwell.
export function bakedMat(map, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: map, roughness: o.rough ?? 0.5, clearcoat: o.coat ?? 0.35, clearcoatRoughness: 0.35, envMapIntensity: o.env ?? 0.3, toneMapped: false, side: o.side ?? THREE.FrontSide });
  if (o.vc) m.vertexColors = true;
  const u = (m.userData.u = { uIll: { value: 0 }, uSwell: { value: 0 }, tIll: { value: o.ill || map }, uSide: { value: 0 }, uGain: { value: 1 } });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nuniform float uSwell, uSide; varying float vSide;\n${o.swell ? "attribute float swell;" : "const float swell = 0.0;"}`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSide = uSide == 0.0 ? 1.0 : smoothstep(-1.0, 1.0, position.x * uSide); transformed += normal * swell * uSwell * vSide;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uIll, uGain; uniform sampler2D tIll; varying float vSide;")
      .replace("#include <emissivemap_fragment>", "vec4 eA = texture2D(emissiveMap, vEmissiveMapUv), eB = texture2D(tIll, vEmissiveMapUv);\ntotalEmissiveRadiance *= mix(eA.rgb, eB.rgb, uIll * vSide) * uGain;" + (o.vc ? "\ntotalEmissiveRadiance *= vColor;" : ""));
  };
  m.customProgramCacheKey = () => `baked${o.vc ? 1 : 0}${o.swell ? 1 : 0}`;
  return m;
}
// Flüssigkeit in einem Hohlraum: Rückwand und Vorderseite getrennt, oberhalb des Spiegels (y in mm) weggeschnitten
export function fluidIn(geo, c = {}) {
  const lv = { value: -99 }, tm = { value: 0 }, G = new THREE.Group(), col = new THREE.Color(c.color ?? 0xb9a63a), deep = new THREE.Color(c.deep ?? 0x6d6a1c), rim = new THREE.Color(c.rim ?? 0xf0e6a0);
  for (const [side, order, opacity] of [[THREE.BackSide, 2, 0.95], [THREE.FrontSide, 3, c.opacity ?? 0.72]]) {
    const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.7, transparent: true, opacity, side, depthWrite: side === THREE.FrontSide });
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { uLv: lv, uTm: tm, uDeep: { value: deep }, uRim: { value: rim } });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vB;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvB = position;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vB; uniform float uLv, uTm; uniform vec3 uDeep, uRim;")
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nfloat surf = uLv + 0.12 * sin(vB.x * 0.6 + uTm * 1.5) + 0.08 * sin(uTm * 1.1 + vB.x * 0.25); if (vB.y > surf) discard;")
        .replace("#include <color_fragment>", `#include <color_fragment>\n{ float d = surf - vB.y; diffuseColor.rgb = mix(diffuseColor.rgb, uDeep, clamp(d / 24.0, 0.0, 0.7)); diffuseColor.rgb = mix(diffuseColor.rgb, uRim, 0.75 * exp(-pow(d / 0.3, 2.0))); ${side === THREE.BackSide ? "diffuseColor.rgb = mix(diffuseColor.rgb, uRim, 0.5);" : ""} }`); };
    m.customProgramCacheKey = () => "level" + side;
    const h = new THREE.Mesh(geo, m); h.renderOrder = order; G.add(h);
  }
  return { group: G, set(level, time) { G.visible = level > -90; lv.value = level; tm.value = time; } };
}
export const disposeTree = (root) => root.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.isSpotLight) o.dispose(); });
