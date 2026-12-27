/** Contact sheets of the living catalogue: each lineage on neutral ground, one sun, real shaders. */
import * as T from 'three';
import {campaignBeasts, lineages, lineage, individual, type Lineage} from '../../app/game/spee/exoLineages';
import {lineageBody} from '../../app/game/spee/exoBodies';
import {peopleHome} from '../../app/game/spee/exoPeoples';
import {landmarkBody} from '../../app/game/spee/ExoLandmarkView';
import {reserveBody, type ReserveHues} from '../../app/game/spee/exoReserveBodies';
import {ARENA, RESERVES, workPath, type ReserveWork} from '../../app/game/spee/exoReserve';
import {warPiece, type WarPiece} from '../../app/game/spee/warPieces';
import {HOME} from '../../app/game/spee/exoHome';
import {landmarkTuning, type LandmarkKind} from '../../app/game/spee/exoLandmarks';
import {citizens, machines} from '../../app/game/spee/ExoCityView';
import type {CityStyle} from '../../app/game/spee/exoCityPlan';
import {beastBuild} from '../../app/game/spee/exoBeasts';
import {bodyPose, planOf, type MonsterCue, type Outcome} from '../../app/game/spee/exoMonsters';
import {MonsterFx, stance} from '../../app/game/spee/ExoMonsterFx';
import type {ExoChart} from '../../app/game/spee/ExoGround';
import {livingMaterial, livingShade, LIVE_SLOTS} from '../../app/game/spee/exoLiving';

const size = 256, noise = new Uint8Array(size * size * 4);
for (let i = 0, s = 7; i < size * size; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; noise.fill(s >> 16 & 255, 4 * i, 4 * i + 4); }
const grain = new T.DataTexture(noise, size, size); grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.minFilter = grain.magFilter = T.LinearFilter; grain.needsUpdate = true;
const uniforms = {grainMap: {value: grain}, wet: {value: 0}, loose: {value: 0}, looseTint: {value: new T.Color(0xffffff)}, exoClock: {value: 3}, exoGust: {value: 4}};
function lit(open: boolean) {
  const m = livingMaterial(uniforms, open), before = m.onBeforeCompile;
  m.onBeforeCompile = (shader, r) => { before.call(m, shader, r); shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', 'float exoSunShade=1.;\n#include <lights_fragment_begin>'); };
  return m;
}
const closed = lit(false), open = lit(true), shade = livingShade(uniforms);
const canvas = document.body.appendChild(document.createElement('canvas')), renderer = new T.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
renderer.shadowMap.enabled = true; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setScissorTest(true);

const marks = Object.keys(landmarkTuning.kinds).flatMap(kind => [0, 1, 2].map(form => 'repere/' + kind + '/' + form));
/** A landmark takes the shape of a catalogue entry for the sheet. */
function landmark(id: string) {
  const [, kind, form] = id.split('/'), biome = landmarkTuning.biomes[kind === 'lanternes' || kind === 'ronces' || kind === 'ilots' ? 'jungle' : kind === 'geode' ? 'ice' : 'desert'];
  return {id, name: kind, note: form, kingdom: 'plant', pattern: 0, hues: [biome.rock, biome.live, biome.glow], sculpt: (d: number) => landmarkBody(kind as LandmarkKind, +form, biome, d)} as unknown as Lineage & {sculpt(d: number): T.BufferGeometry};
}
/** One of each kind of work in every reserve, the arena and the high city: `ouvrage/<world>/<index>`. */
const lands = [...RESERVES, ARENA, HOME], works = lands.flatMap(w => { const seen = new Set<string>(); return w.works.flatMap((g, i) => { const key = g.kind + (g.form ?? ''); if (seen.has(key)) return []; seen.add(key); return ['ouvrage/' + w.id + '/' + i]; }); });
function work(id: string) {
  const [, land, i] = id.split('/'), w = lands.find(l => l.id === land)!, g = w.works[+i] as ReserveWork, h: ReserveHues = {rock: '#7d6a55', live: '#4f6b35', soil: '#6a5a44', glow: '#ff8a3a', biome: w.biome}, path = g.at ? [] : workPath(g), [x, z] = path.length ? [0, 1].map(k => path.reduce((s, p) => s + p[k], 0) / path.length) : [0, 0];
  return {id, name: g.kind, note: land, kingdom: 'plant', pattern: 0, hues: [h.rock, h.live, h.glow], sculpt: (d: number) => reserveBody(g.kind === 'block' ? {...g, r: 1, h: 1} : g, path.map(p => [p[0] - x, p[1] - z, p[2]]), () => 0, h, d, +i + 1)} as unknown as ReturnType<typeof landmark>;
}
/** The law of a city and its passers-by: `cite/<style>/<seed>/<role>`. */
function townsman(id: string) {
  const [, style, seed, role] = id.split('/');
  if (role in machines) return {id, name: role, note: style, kingdom: 'plant', pattern: 0, hues: ['#6d7078', '#6d7078', '#ff3a22'], sculpt: machines[role as keyof typeof machines]} as unknown as Lineage;
  return {...citizens({style: style as CityStyle, seed: +seed})[role], id, name: role, note: style};
}
const town = ['neon/11', 'ivoire/42', 'forge/7'].flatMap(c => ['c0', 'c1', 'c2', 'garde', 'lame', 'tireur', 'cuirasse', 'drone', 'trunk', 'shank'].map(r => 'cite/' + c + '/' + r));
/** The works of a battlefield: `guerre/<form>`. */
const war = ['barrier', 'broken', 'core', 'tower', 'relay', 'supply', 'crate', 'bench', 'shelter', 'medical', 'beacon', 'arch', 'banner', 'sled'].map(f => 'guerre/' + f);
const warWork = (id: string) => ({id, name: id.slice(7), note: '', kingdom: 'plant', pattern: 0, hues: ['#33464a', '#8a6a44', '#ff9a2a'], sculpt: (d: number) => warPiece(id.slice(7) as WarPiece, {detail: d})} as unknown as ReturnType<typeof landmark>);
type Pose = {gait?: number[]; mood?: number[]; yaw?: number; detail?: number; zoom?: number; high?: number; home?: boolean; scars?: number; act?: Act};
/** One instant of a fight: what the rules say, and the sign they gave `since` seconds ago. */
type Act = {mode?: string; age: number; outcome?: Outcome; stride?: number; cue?: MonsterCue['kind'][]; since?: number; fast?: boolean};
function draw(l: Lineage, [x, y, w, h]: number[], {gait = [1.1, .5, .05, .1], mood = [0, 0, .3, .6], yaw = .72, detail = 1, zoom = 1, high = .3, home, scars = 0, act}: Pose) {
  const started = performance.now(), g = home && l.kingdom === 'people' ? peopleHome(l, detail) : 'sculpt' in l ? (l as ReturnType<typeof landmark>).sculpt(detail) : lineageBody(l, detail), took = performance.now() - started, mesh = new T.InstancedMesh(g, !home && (l.kingdom === 'beast' || l.kingdom === 'people') ? closed : open, 1);
  const values = {gait, mood, mark: [l.pattern, 1, .85, l.kingdom === 'beast' || l.kingdom === 'titan' ? scars / 130 : 1], tone: [...new T.Color(l.hues[1]).toArray(), l.kingdom === 'titan' ? 3 : 1]};
  for (const [name, n] of Object.entries(LIVE_SLOTS)) g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(values[name as keyof typeof values]), n));
  mesh.setMatrixAt(0, new T.Matrix4()); mesh.setColorAt(0, new T.Color(1, 1, 1)); mesh.customDepthMaterial = shade; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  g.computeBoundingBox(); const box = g.boundingBox!, mid = box.getCenter(new T.Vector3()), r = box.getSize(new T.Vector3()).length() / 2;
  const scene = new T.Scene(), fx = new MonsterFx();
  const camera = new T.PerspectiveCamera(30, w / h, .05, 400), d = r / Math.sin(15 * Math.PI / 180) * .92 / zoom;
  camera.position.set(mid.x - Math.sin(yaw) * d * Math.cos(high), mid.y + Math.sin(high) * d, mid.z - Math.cos(yaw) * d * Math.cos(high)); camera.lookAt(mid); camera.updateMatrixWorld();
  if (act && l.kingdom === 'beast') {
    const plan = planOf(l), b = beastBuild(l), p = bodyPose(plan, {mode: act.mode, age: act.age, niche: 'stalker', outcome: act.outcome ?? null, activity: 'hunt', moving: act.mode === 'circle', stride: act.stride ?? 1, lean: 0, flinch: 0, time: 3, seed: .3});
    g.getAttribute('gait').array.set([act.stride ?? 1, p.walk, p.head, p.gape]); g.getAttribute('mood').array.set([p.stir, p.crouch * b.hip, .3, p.warn]);
    mesh.setMatrixAt(0, stance(new T.Matrix4().makeRotationFromEuler(new T.Euler(0, -p.yaw, -p.roll, 'YXZ')), p, b));
    const chart = {position: () => new T.Vector3(), yaw: () => 0} as unknown as ExoChart, frame = {chart, camera, dust: 0x9a7a5a, frost: false};
    if (act.cue) fx.update(act.cue.map(kind => ({kind, id: 'x', at: {lat: 0, lon: 0}, heading: 0, weight: l.size ** 3, size: 1, attack: plan.attack, timbre: plan.timbre, seed: .4, distance: 5, bearing: 0, fast: !!act.fast})), {...frame, time: 1});
    fx.update([], {...frame, time: 1 + (act.since ?? .15)}); scene.add(fx.root);
  } scene.background = new T.Color(0x8a9399);
  const floor = new T.Mesh(new T.CircleGeometry(r * 9, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({color: 0x77726a})); floor.receiveShadow = true;
  if (box.min.y > -.4) floor.position.y = 0; else floor.position.y = box.min.y - .6;
  const sun = new T.DirectionalLight(0xfff0dc, 3.1); sun.position.copy(mid).add(new T.Vector3(-2, 3.2, -1.8).multiplyScalar(r)); sun.target.position.copy(mid); sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left: -r * 1.3, right: r * 1.3, top: r * 1.3, bottom: -r * 1.3, near: .1, far: r * 9}); sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = .02;
  scene.add(mesh, floor, sun, sun.target, new T.HemisphereLight(0xc4d6e6, 0x5b5145, 1.5));
  renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.render(scene, camera);
  const triangles = g.index!.count / 3; g.dispose(); mesh.dispose(); floor.geometry.dispose(); sun.dispose(); fx.dispose();
  return {id: l.id, name: l.name, note: l.note, triangles, took: Math.round(took * 10) / 10};
}
Object.assign(window, {
  ids: (k: keyof ReturnType<typeof lineages> | 'landmark' | 'city' | 'work' | 'campagne' | 'guerre') => k === 'guerre' ? war : k === 'campagne' ? campaignBeasts.map(l => l.id) : k === 'work' ? works : k === 'landmark' ? marks : k === 'city' ? town : lineages()[k].map(l => l.id), individual,
  /** A row per beast, a column per instant of its attack. */
  film(ids: string[], cell: number, pose: Pose) {
    const T0: Act[] = [{mode: 'circle', age: 0}, {mode: 'tell', age: 26, cue: ['tell'], since: .3}, {mode: 'charge', age: 6, stride: .6, cue: ['charge', 'step'], since: .22, fast: true}, {mode: 'recover', age: 3, outcome: 'hit', cue: ['blow'], since: .07},
      {mode: 'recover', age: 9, outcome: 'hit', cue: ['blow'], since: .22}, {mode: 'recover', age: 7, outcome: 'stun', cue: ['parried'], since: .18}, {mode: 'recover', age: 34, outcome: 'miss', cue: ['pant'], since: .3}];
    const ch = Math.round(cell * .8), h = ids.length * ch; renderer.setPixelRatio(1); renderer.setSize(cell * T0.length, h); document.body.style.margin = '0';
    return ids.flatMap((id, i) => T0.map((act, j) => draw(lineage(id)!, [j * cell, h - (i + 1) * ch, cell, ch], {...pose, act})));
  },
  sheet(ids: string[], columns: number, cell: number, pose: Pose = {}) {
    const rows = Math.ceil(ids.length / columns), w = columns * cell, h = rows * Math.round(cell * .8), ch = Math.round(cell * .8);
    renderer.setPixelRatio(1); renderer.setSize(w, h); document.body.style.margin = '0';
    return ids.map((id, i) => draw(id.startsWith('guerre/') ? warWork(id) : id.startsWith('ouvrage/') ? work(id) : id.startsWith('repere/') ? landmark(id) : id.startsWith('cite/') ? townsman(id) : lineage(id)!, [i % columns * cell, h - (Math.floor(i / columns) + 1) * ch, cell, ch], pose));
  },
});
