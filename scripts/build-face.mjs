// Hautansicht: gescannter Kopf „Infinite, 3D Head Scan“ von Lee Perry-Smith (CC BY 3.0), aus den three.js-Beispielen.
// Aufruf: node scripts/build-face.mjs <Ordner mit LeePerrySmith.glb, Map-COL.jpg, Infinite-Level_02_Tangent_SmoothUV.jpg>
// Schreibt models/face.json (Netz und beide Texturen in einer Datei).
import fs from "node:fs";
import path from "node:path";
const dir = process.argv[2], glb = fs.readFileSync(path.join(dir, "LeePerrySmith.glb"));
const jl = glb.readUInt32LE(12), json = JSON.parse(glb.subarray(20, 20 + jl).toString("utf8")), bin = glb.subarray(20 + jl + 8);
const view = (a) => { const acc = json.accessors[a], bv = json.bufferViews[acc.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[acc.type], w = acc.componentType === 5126 ? 4 : 2;
  return bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + acc.count * n * w).toString("base64"); };
const pr = json.meshes[0].primitives[0];
const img = (f) => "data:image/jpeg;base64," + fs.readFileSync(path.join(dir, f)).toString("base64");
const out = { source: "Infinite, 3D Head Scan by Lee Perry-Smith, CC BY 3.0 (www.triplegangers.com)", pos: view(pr.attributes.POSITION), nrm: view(pr.attributes.NORMAL), uv: view(pr.attributes.TEXCOORD_0), idx: view(pr.indices),
  color: img("Map-COL.jpg"), normal: img("Infinite-Level_02_Tangent_SmoothUV.jpg") };
fs.writeFileSync("models/face.json", JSON.stringify(out));
console.log("models/face.json", Math.round(fs.statSync("models/face.json").size / 1024), "kB");
