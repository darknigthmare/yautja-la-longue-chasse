#!/usr/bin/env node
/** Cuit les corps yautja des Îles (app/game/data/islesYautjaV1.json) avec la sculpture de SPEE : une articulation par nœud, trois
 * finesses qui partagent leurs points, aucune image (la peau et les plaques sont dessinées par les matières du jeu).
 * Usage : node scripts/make-isles-yautja-v1.mjs [sortie] [corps…] */
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';

const root = new URL('..', import.meta.url).pathname, [out = join(root, 'public/game/models/yautja'), ...only] = process.argv.slice(2);
const data = JSON.parse(readFileSync(join(root, 'app/game/data/islesYautjaV1.json'), 'utf8'));
const bundle = await build({stdin: {contents: 'export {yautja, KIN, hunterLook} from "./app/game/spee/yautjaHunter.ts"; export {coarser} from "./app/game/spee/sculpt.ts"; export {Forge} from "./app/game/spee/yautjaForge.ts"; export {wristModel} from "./app/game/spee/ExoArsenalModels.ts"; export * as T from "three";', resolveDir: root, loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error'});
const file = join(tmpdir(), `isles-yautja-${process.pid}.mjs`); writeFileSync(file, bundle.outputFiles[0].text);
const {T, yautja, KIN, hunterLook, coarser, Forge, wristModel} = await import(pathToFileURL(file).href);
/** Grain of the three finenesses, in metres: at arm's length, across a clearing, far away. */
const GRAIN = [0.0085, 0.026, 0.07], V = (x, y, z) => new T.Vector3(x, y, z);

/** The staff of the altar keeper: twisted wood cut with rings, a fork that holds a stone, cords and beads. Along z, its head at -z. */
function staff() {
  const f = new Forge({}), wood = ['#4a3a2b', 0.86, 0], pale = ['#7b6a50', 0.8, 0], stone = ['#8b8a84', 0.7, 0], hide = ['#33261d', 0.9, 0], ivory = ['#c4b48e', 0.6, 0];
  const line = t => V(0.012 * Math.sin(t * 9), 0.012 * Math.cos(t * 7), 0.98 - 2.02 * t), points = Array.from({length: 22}, (_, i) => line(i / 21));
  const g = new T.TubeGeometry(new T.CatmullRomCurve3(points), 150, 0.0185, 14), p = g.getAttribute('position'), c = V(0, 0, 0), v = V(0, 0, 0);
  // Carved: a spiral groove, and knots where branches were.
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const t = (0.98 - v.z) / 2.02; c.copy(line(t)); const a = Math.atan2(v.y - c.y, v.x - c.x), k = 1 + 0.1 * Math.sin(a * 2 + t * 70) + 0.22 * Math.exp(-((((t * 6.3) % 1 - 0.5) / 0.09) ** 2)) * (0.5 + 0.5 * Math.sin(a + t * 40)) - 0.12 * t; v.sub(c).multiplyScalar(k).add(c); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); f.add('elbow1', g, wood, q => 0.8 + 0.3 * Math.sin(q.z * 210) ** 2);
  for (const [z, n] of [[-0.86, 4], [-0.5, 3], [0.62, 3]]) for (let i = 0; i < n; i++) f.add('elbow1', new T.TorusGeometry(0.021, 0.0042, 8, 20).translate(line((0.98 - z) / 2.02).x, line((0.98 - z) / 2.02).y, z + i * 0.017), i % 2 ? ivory : hide);
  for (const s of [-1, 1]) { f.cord('elbow1', [V(0, 0, -1.0), V(s * 0.045, 0.01, -1.07), V(s * 0.062, 0.004, -1.15), V(s * 0.036, -0.012, -1.25)], 0.0105, pale, 22); f.spike('elbow1', V(s * 0.036, -0.012, -1.245), V(-s * 0.5, -0.1, -1), 0.0105, 0.07, ivory, 0.15); }
  const rock = new T.IcosahedronGeometry(0.036, 3), r = rock.getAttribute('position'); for (let i = 0; i < r.count; i++) { v.fromBufferAttribute(r, i); v.multiplyScalar(1 + 0.12 * Math.sin(v.x * 90) * Math.sin(v.y * 80 + 1) * Math.sin(v.z * 85)); r.setXYZ(i, v.x, v.y * 1.1, v.z * 1.25); }
  rock.computeVertexNormals(); f.add('elbow1', rock.translate(0, 0, -1.125), stone);
  for (const [i, a] of [0.4, 2.2, 3.9, 5.2].entries()) {
    const x = Math.cos(a) * 0.026, y = Math.sin(a) * 0.026, long = 0.15 + 0.05 * (i % 3); f.cord('elbow1', [V(x, y, -0.93), V(x * 1.5, y * 1.5, -0.93 + long * 0.5), V(x * 1.35, y * 1.35, -0.93 + long)], 0.0022, hide, 8);
    for (let k = 0; k < 3; k++) f.stud('elbow1', V(x * 1.4, y * 1.4, -0.93 + long * (0.62 + 0.17 * k)), 0.0085 - 0.001 * k, k === 1 ? ivory : stone);
  }
  return f.build().get('elbow1').translate(0, -0.352, -0.012);
}
/** Only the points a mesh still uses. */
function compact(g) {
  const seen = new Map(), index = []; for (let i = 0; i < g.index.count; i++) { const at = g.index.getX(i); if (!seen.has(at)) seen.set(at, seen.size); index.push(seen.get(at)); }
  const o = new T.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) { const n = a.itemSize, list = new a.array.constructor(seen.size * n); for (const [from, to] of seen) for (let k = 0; k < n; k++) list[to * n + k] = a.array[from * n + k]; o.setAttribute(name, new T.BufferAttribute(list, n, a.normalized)); }
  o.setIndex(index); return o;
}
const indexed = g => { if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]); return g; };

function write(look, path) {
  if (!KIN.some(k => k.id === look.id)) KIN.push({...hunterLook(look.of), mask: undefined, ...look});
  const body = yautja(look.id), nodes = [], meshes = [], accessors = [], views = [], chunks = [], skins = []; let length = 0, triangles = [0, 0, 0]; const tally = {};
  body.scale.setScalar(1);
  const node = name => body.getObjectByName(name);
  if (look.staff) { const m = new T.Mesh(staff()); m.name = 'gear'; node('elbow1').add(m); for (const c of node('elbow1').children) if (c.name.startsWith('hand-')) c.visible = c.name === 'hand-grip'; }
  if (look.wrist) for (const s of [1, -1]) {
    const m = wristModel(look.wrist); m.position.set(0.06 * s, -0.13, -0.1); m.rotation.set(-Math.PI / 2, 0, 0); m.scale.set(1.5 * s, 1.35, 1.22); m.updateMatrixWorld(true);
    m.traverse(o => { if (!o.isMesh) return; const g = indexed(o.geometry.clone().applyMatrix4(o.matrixWorld)), n = g.getAttribute('position').count, list = g.index.array;
      if (s < 0) { for (let i = 0; i < list.length; i += 3) [list[i], list[i + 1]] = [list[i + 1], list[i]]; }
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(name)) g.deleteAttribute(name);
      if (!g.getAttribute('color')) g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(0.5), 3));
      const coat = new Float32Array(n * 2); for (let i = 0; i < n; i++) { coat[i * 2] = o.material.roughness; coat[i * 2 + 1] = o.material.metalness; }
      g.setAttribute('coat', new T.BufferAttribute(coat, 2)); g.setAttribute('shade', new T.BufferAttribute(new Uint8Array(n).fill(255), 1, true));
      const blade = new T.Mesh(g); blade.name = 'blades'; node('elbow' + s).add(blade); });
  }
  const store = (typed, stride) => { const pad = -length & 3; if (pad) { chunks.push(Buffer.alloc(pad)); length += pad; } views.push({buffer: 0, byteOffset: length, byteLength: typed.byteLength, ...(stride ? {byteStride: stride, target: 34962} : {})}); chunks.push(Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength)); length += typed.byteLength; return views.length - 1; };
  const push = (typed, stride, more) => accessors.push({bufferView: store(typed, stride), ...more}) - 1;
  const small = (a, n, to, signed) => { const T8 = signed ? Int8Array : Uint8Array, k = signed ? 127 : 255, list = new T8(a.count * 4), was = a.normalized ? 255 : 1; for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) list[i * 4 + j] = Math.round(Math.max(signed ? -1 : 0, Math.min(1, a.array[i * a.itemSize + j] / was)) * k); return push(list, 4, {componentType: signed ? 5120 : 5121, count: a.count, type: to, normalized: true}); };
  const wide = (a, type, extra) => push(new Float32Array(a.array), a.itemSize * 4, {componentType: 5126, count: a.count, type, ...extra});
  const matter = o => o.name === 'planet-faceplate' ? 'gear' : o.name === 'blades' ? 'gear' : o.name === 'locks' ? 'locks' : o.name === 'lock-bands' ? 'bands' : o.name === 'eyes' ? 'eyes' : o.name === 'claw' ? 'claw' : o.geometry.getAttribute('coat') ? 'gear' : o.geometry.getAttribute('limb') ? 'hide' : 'horn';
  let bones = null;
  const visit = (o, used) => {
    if (o.name === 'stare' || !o.visible) return null;
    const at = nodes.push({name: used, translation: o.position.toArray(), rotation: o.quaternion.toArray(), scale: o.scale.toArray(), children: []}) - 1, self = nodes[at];
    if (o.isMesh) {
      const kind = matter(o), skinned = o.isSkinnedMesh && o.name === 'hide', full = indexed(o.geometry), many = full.index.count / 3 > 160, grain = kind === 'locks' || kind === 'bands' ? 0.62 : kind === 'hide' ? 1 : 0.8;
      const near = compact(many ? coarser(full, GRAIN[0] * grain) : full), list = [near.index, ...(many ? GRAIN.slice(1).map(c => coarser(near, c * grain).index) : [near.index, near.index])], a = near.attributes, box = new T.Box3().setFromBufferAttribute(a.position);
      const attributes = {POSITION: wide(a.position, 'VEC3', {min: box.min.toArray(), max: box.max.toArray()}), NORMAL: small(a.normal, 3, 'VEC3', true)};
      if (kind !== 'hide' && a.color) attributes.COLOR_0 = small(a.color, 3, 'VEC3');
      if (kind === 'hide') { attributes._LIMB = wide(a.limb, 'VEC3'); attributes._WEAR = small(a.wear, 3, 'VEC3'); attributes._SHADE = small(a.shade, 1, 'SCALAR'); }
      if (kind === 'gear') { attributes._COAT = wide(a.coat, 'VEC2'); attributes._SHADE = small(a.shade, 1, 'SCALAR'); }
      if (skinned) { const n = a.position.count, joints = new Uint8Array(n * 4), weights = new Uint8Array(n * 4); for (let i = 0; i < n * 4; i++) { joints[i] = a.skinIndex.array[i]; weights[i] = Math.round(a.skinWeight.array[i] * 255); } attributes.JOINTS_0 = push(joints, 4, {componentType: 5121, count: n, type: 'VEC4'}); attributes.WEIGHTS_0 = push(weights, 4, {componentType: 5121, count: n, type: 'VEC4', normalized: true}); bones = {at: [], skeleton: o.skeleton}; }
      const kept = many ? [0, 1, 2] : [0], short = a.position.count < 65536;
      kept.forEach(level => {
        const index = list[level]; (tally[kind] ??= [0, 0, 0])[level] += Math.round(index.count / 3); triangles[level] += index.count / 3; if (!many) { triangles[1] += index.count / 3; triangles[2] += index.count / 3; }
        const mesh = meshes.push({primitives: [{attributes, indices: push((short ? Uint16Array : Uint32Array).from(index.array), 0, {componentType: short ? 5123 : 5125, count: index.count, type: 'SCALAR'})}]}) - 1;
        const leaf = nodes.push({name: `${used}~${level}`, mesh, extras: {matter: kind, level: many ? level : -1}}) - 1; if (skinned) bones.at.push(leaf); self.children.push(leaf);
      });
    }
    o.children.forEach((c, i) => { const joint = c.isBone || c.isGroup && c.name; const child = visit(c, joint && !nodes.some(n => n.name === c.name) ? c.name : `${used}.${i}`); if (child !== null) self.children.push(child); });
    if (!self.children.length) delete self.children;
    return at;
  };
  const top = visit(body, 'corps');
  if (bones) {
    const joints = bones.skeleton.bones.map(b => nodes.findIndex(n => n.name === b.name)); if (joints.includes(-1)) throw Error('os perdu : ' + look.id);
    const inverse = new Float32Array(bones.skeleton.boneInverses.flatMap(m => m.toArray()));
    skins.push({joints, inverseBindMatrices: push(inverse, 0, {componentType: 5126, count: joints.length, type: 'MAT4'})}); for (const at of bones.at) nodes[at].skin = 0;
  }
  const gltf = {asset: {version: '2.0', generator: 'make-isles-yautja-v1'}, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{nodes: [top]}], nodes, meshes, skins, accessors, bufferViews: views, buffers: [{byteLength: length + (-length & 3)}]};
  let text = Buffer.from(JSON.stringify(gltf, (k, v) => typeof v === 'number' && !Number.isInteger(v) ? Math.fround(v) : v)); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]);
  const bin = Buffer.concat([...chunks, Buffer.alloc(-length & 3)]), head = Buffer.alloc(20), mid = Buffer.alloc(8);
  head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + bin.length, 8); head.writeUInt32LE(text.length, 12); head.writeUInt32LE(0x4e4f534a, 16); mid.writeUInt32LE(bin.length); mid.writeUInt32LE(0x004e4942, 4);
  writeFileSync(path, Buffer.concat([head, text, mid, bin])); if (process.env.DETAIL) console.log(tally); console.log(look.id, triangles.map(Math.round).join(' / '), 'triangles', Math.round((28 + text.length + bin.length) / 1024), 'Ko', meshes.length, 'maillages');
}
mkdirSync(out, {recursive: true});
for (const look of data.looks) if (!only.length || only.includes(look.id)) write(look, join(out, look.id + '.glb'));
