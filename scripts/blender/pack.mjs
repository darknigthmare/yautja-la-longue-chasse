#!/usr/bin/env node
/** Allège un GLB statique sorti de Blender : positions sur 16 bits (échelle portée par le nœud, commune aux niveaux d'un même
 * objet), normales sur 8, coordonnées et couleurs entières. Usage : node scripts/blender/pack.mjs <entrée.glb> <sortie.glb> */
import {readFileSync, writeFileSync} from 'node:fs';

const [input, output] = process.argv.slice(2), file = readFileSync(input), jsonLength = file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20, 20 + jsonLength)), bin = file.subarray(28 + jsonLength), chunks = [], views = [];
const SIZE = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4}, TYPES = {5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array};
let length = 0;
const store = (bytes, more = {}) => { const pad = -length & 3; if (pad) { chunks.push(Buffer.alloc(pad)); length += pad; } views.push({buffer: 0, byteOffset: length, byteLength: bytes.byteLength, ...more}); chunks.push(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)); length += bytes.byteLength; return views.length - 1; };
const read = index => {
  const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView], n = SIZE[a.type], T = TYPES[a.componentType], step = v.byteStride ?? n * T.BYTES_PER_ELEMENT, out = new Float64Array(a.count * n);
  const max = a.normalized ? {5121: 255, 5123: 65535, 5120: 127, 5122: 32767}[a.componentType] : 1;
  for (let i = 0; i < a.count; i++) { const at = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * step, row = new T(file.buffer.slice(at, at + n * T.BYTES_PER_ELEMENT)); for (let j = 0; j < n; j++) out[i * n + j] = row[j] / max; }
  return {data: out, n, count: a.count};
};
const accessors = [], push = (typed, count, type, componentType, extra) => accessors.push({bufferView: store(typed, extra.view), componentType, count, type, ...extra.accessor}) - 1;
const family = name => name.replace(/_\d$/, ''), reach = new Map();
for (const node of gltf.nodes) if (node.mesh !== undefined) for (const p of gltf.meshes[node.mesh].primitives) { const a = gltf.accessors[p.attributes.POSITION]; reach.set(family(node.name), Math.max(reach.get(family(node.name)) ?? 0, ...a.min.map(Math.abs), ...a.max.map(Math.abs))); }
for (const node of gltf.nodes) {
  if (node.mesh === undefined) continue;
  if (node.scale || node.rotation || node.translation) throw new Error(node.name + ' : transformation à appliquer avant');
  const scale = reach.get(family(node.name)); node.scale = [scale, scale, scale];
  for (const primitive of gltf.meshes[node.mesh].primitives) {
    const wide = (source, stride, T, k, fit) => { const out = new T(source.count * stride); for (let i = 0; i < source.count; i++) for (let j = 0; j < stride; j++) out[i * stride + j] = j < source.n ? Math.round(fit(source.data[i * source.n + j]) * k) : 0; return out; };
    const {POSITION, NORMAL, TEXCOORD_0, COLOR_0} = primitive.attributes, unit = v => Math.max(-1, Math.min(1, v)), view = byteStride => ({byteStride, target: 34962});
    const points = read(POSITION), a = wide(points, 4, Int16Array, 32767, v => unit(v / scale)), low = [0, 1, 2].map(j => { let m = 32767; for (let i = j; i < a.length; i += 4) m = Math.min(m, a[i]); return m; }), high = [0, 1, 2].map(j => { let m = -32767; for (let i = j; i < a.length; i += 4) m = Math.max(m, a[i]); return m; });
    const next = {POSITION: push(a, points.count, 'VEC3', 5122, {view: view(8), accessor: {normalized: true, min: low, max: high}})};
    next.NORMAL = push(wide(read(NORMAL), 4, Int8Array, 127, unit), points.count, 'VEC3', 5120, {view: view(4), accessor: {normalized: true}});
    next.TEXCOORD_0 = push(wide(read(TEXCOORD_0), 2, Uint16Array, 65535, v => Math.max(0, Math.min(1, v))), points.count, 'VEC2', 5123, {view: view(4), accessor: {normalized: true}});
    if (COLOR_0 !== undefined) next.COLOR_0 = push(wide(read(COLOR_0), 4, Uint8Array, 255, v => Math.max(0, Math.min(1, v))), points.count, 'VEC4', 5121, {view: view(4), accessor: {normalized: true}});
    primitive.attributes = next;
    const list = read(primitive.indices), short = points.count < 65536; primitive.indices = push((short ? Uint16Array : Uint32Array).from(list.data), list.count, 'SCALAR', short ? 5123 : 5125, {view: {target: 34963}, accessor: {}});
  }
}
for (const image of gltf.images ?? []) { const v = gltf.bufferViews[image.bufferView]; image.bufferView = store(new Uint8Array(file.buffer.slice(bin.byteOffset + (v.byteOffset ?? 0), bin.byteOffset + (v.byteOffset ?? 0) + v.byteLength))); }
Object.assign(gltf, {accessors, bufferViews: views}); for (const key of ['extensionsUsed', 'extensionsRequired']) gltf[key] = [...new Set([...gltf[key] ?? [], 'KHR_mesh_quantization'])];
let text = Buffer.from(JSON.stringify({...gltf, buffers: [{byteLength: length + (-length & 3)}]})); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]); const body = Buffer.concat([...chunks, Buffer.alloc(-length & 3)]);
const head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + body.length, 8); head.writeUInt32LE(text.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
const mid = Buffer.alloc(8); mid.writeUInt32LE(body.length); mid.writeUInt32LE(0x004e4942, 4); writeFileSync(output, Buffer.concat([head, text, mid, body]));
console.log(output, Math.round(file.length / 1024), '→', Math.round((28 + text.length + body.length) / 1024), 'Ko');
