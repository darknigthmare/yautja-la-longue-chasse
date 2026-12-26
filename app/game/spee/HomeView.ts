import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {alignFrame, type ExoChart} from './ExoGround';
import {fire} from './ArenaView';
import {upright} from './ExoCampView';
import {PLINTH} from './cityBodies';
import {HOME, RESIDENTS, residentAt} from './exoHome';
import {clad} from './matter';
import {animateHunter} from './models';
import {coarser} from './sculpt';
import {fleetShip, type FleetId} from './yautjaFleet';
import {hold, yautja} from './yautjaHunter';
import type {HomeScene} from './exoHomeSession';
import type {ExoPoint} from './exoTerrain';

const bone = new T.Matrix4(), rest = new T.Vector3();
/** Where a skinned point stands in the world. The locks have no bones, only their matrices. */
function bent(m: T.SkinnedMesh, i: number, out: T.Vector3) {
  const {position, skinIndex, skinWeight} = m.geometry.attributes; rest.fromBufferAttribute(position, i).applyMatrix4(m.bindMatrix); let x = 0, y = 0, z = 0;
  for (let k = 0; k < 4; k++) { const w = skinWeight.getComponent(i, k); if (!w) continue; out.copy(rest).applyMatrix4(bone.fromArray(m.skeleton.boneMatrices!, skinIndex.getComponent(i, k) * 16)); x += out.x * w; y += out.y * w; z += out.z * w; }
  return out.set(x, y, z);
}
/** The whole body of a hunter, hide, mask, locks and gear, frozen into one mesh: what the sculptors of the city copied. */
function cast(look: string, spear: boolean) {
  const group = yautja(look); animateHunter(group, 0, false, false); if (spear) hold(group, 1, true); group.updateMatrixWorld(true);
  const parts: T.BufferGeometry[] = [], p = new T.Vector3(), tone = new T.Color();
  group.traverse(o => {
    if (!(o instanceof T.Mesh) || o.userData.bare || o instanceof T.InstancedMesh) return;
    for (let q: T.Object3D | null = o; q; q = q.parent) if (!q.visible) return;
    const from = o.geometry as T.BufferGeometry, n = from.getAttribute('position').count, at = new Float32Array(n * 3), hue = new Float32Array(n * 3), dye = from.getAttribute('color'), m = o.material as T.MeshStandardMaterial, skin = o instanceof T.SkinnedMesh ? o : null; skin?.skeleton.update();
    for (let i = 0; i < n; i++) { (skin ? bent(skin, i, p) : o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld)).toArray(at, i * 3); tone.copy(m.color ?? tone.set(0x6b5a48)); if (dye) tone.multiply(new T.Color(dye.getX(i), dye.getY(i), dye.getZ(i))); tone.toArray(hue, i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('color', new T.BufferAttribute(hue, 3)); g.setIndex(from.index ? Array.from(from.index.array) : Array.from({length: n}, (_, i) => i)); g.computeVertexNormals(); parts.push(g);
  });
  const whole = mergeGeometries(parts)!; for (const g of parts) g.dispose();
  group.traverse(o => { if (o instanceof T.Mesh) { if (o.userData.own || o.parent?.userData.own) o.geometry.dispose(); (o.material as T.Material).dispose(); } });
  return whole;
}
/** What is left of a colossus: everything under a ragged line. */
function broken(g: T.BufferGeometry, side: number) {
  const p = g.getAttribute('position'), index = g.index!, keep: number[] = [];
  for (let i = 0; i < index.count; i += 3) { const v = [0, 1, 2].map(k => index.getX(i + k)); if (v.every(j => p.getX(j) * side > .012 && p.getY(j) < .74 + .06 * Math.sin(p.getX(j) * 60) + .05 * Math.sin(p.getZ(j) * 47))) keep.push(...v); }
  // What no longer holds to the leg has fallen long ago: belts, plates and hands do not hang in the air.
  const key = (j: number) => Math.round(p.getX(j) * 500) + ',' + Math.round(p.getY(j) * 500) + ',' + Math.round(p.getZ(j) * 500), up = new Map<string, string>(), low = new Map<string, number>();
  const root = (k: string) => { let q = k; while (up.get(q)! !== q) q = up.get(q)!; up.set(k, q); return q; }, names = keep.map(key);
  for (const k of names) up.set(k, k);
  for (let i = 0; i < names.length; i += 3) { const r = root(names[i]); up.set(root(names[i + 1]), r); up.set(root(names[i + 2]), root(r)); }
  keep.forEach((j, i) => { const r = root(names[i]); low.set(r, Math.min(low.get(r) ?? 9, p.getY(j))); });
  const held = keep.filter((_, i) => low.get(root(names[i]))! < .5);
  const out = new T.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, a); out.setIndex(held); return out;
}
const BRAZIERS = HOME.works.filter(w => w.kind === 'brazier').map(w => ({at: w.at!, up: 1.5, wide: 1.5, high: 2.3})), GREAT = HOME.works.find(w => w.kind === 'ziggurat')!;
const FIRES = [...BRAZIERS, {at: GREAT.at!, up: GREAT.h! + 2.3, wide: 5, high: 7.5}];
/** Columns of light that rise from the city, as on the poster of the 2007 film. */
const BEAMS: readonly [number, number][] = [[-452, 118], [-150, -230], [214, -40], [40, 250]];
const FLIGHTS: readonly {ship: FleetId; r: number; y: number; pace: number; at: [number, number]; turn: number}[] = [{ship: 'conque', r: 330, y: 118, pace: 24, at: [-40, 60], turn: 0}, {ship: 'argent', r: 470, y: 176, pace: -31, at: [30, -60], turn: 2}, {ship: 'harponneur', r: 250, y: 150, pace: 21, at: [240, 160], turn: 4}];
const MOORED: readonly FleetId[] = ['conque', 'reserve', 'harponneur'];
export const homeCrowd = {/** Whole bodies at most, and the distance where they take over from the light ones. */ near: 9, fromM: 42, untilM: 52, farM: 340} as const;
type Frame = {dt: number; time: number; at: (p: ExoPoint) => T.Vector3; yaw: (p: ExoPoint, heading: number) => number; camera: T.PerspectiveCamera};
const o = new T.Object3D(), frame = new T.Matrix4(), spot = new T.Vector3();
/** Seen from afar, five silhouettes stand for all: the ones most worn in these streets, and the nearest build for the rest. */
const SHAPES = ['war-youth', 'tarno', 'campaign-nathi', 'war-lancer', 'war-shield'], shapeOf = new Map(RESIDENTS.map(r => [r.id, Math.max(0, SHAPES.indexOf(r.look)) || (r.look === SHAPES[0] ? 0 : 1 + r.look.length % (SHAPES.length - 1))]));
/** Cell of the light bodies, in metres, and how far each kind is drawn. */
const LIGHT = [{cell: .1, toM: 95}, {cell: .2, toM: homeCrowd.farM}];

/** What lives in the first city: its people, its fires, the ships over it and the colossi it raised. */
export class HomeView {
  readonly root = new T.Group();
  private readonly still = new T.Group();
  private readonly time = {value: 0};
  private readonly quad = new T.PlaneGeometry(1, 1);
  private readonly bodies = new Map<string, {group: T.Group; walk: number; turn?: number}>();
  private readonly crowd: T.InstancedMesh[][] = [];
  /** What is still to be made. One piece at a time: arriving never stops the game. */
  private jobs: (() => void)[] = [];
  private flames: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>[] = [];
  private flying: T.Object3D[] = [];
  private wait = 0;
  /** Height of the drawn earth, from the middle of the city. */
  private ground: (x: number, z: number) => number = () => 0;
  constructor() { this.root.add(this.still); this.root.visible = false; }
  private build() {
    const low = (x: number, z: number) => this.ground(x, z), put = (m: T.Object3D, x: number, z: number, y: number) => { m.position.set(x, low(x, z) + y, z); this.still.add(m); return m; };
    this.flames = FIRES.map((f, i) => { const m = new T.Mesh(this.quad, fire(this.time)); m.material.uniforms.size.value.set(f.wide, f.high); m.material.uniforms.seed.value = i * 1.7; m.frustumCulled = false; m.renderOrder = 3; put(m, f.at[0], f.at[1], f.up); return m; });
    const beam = new T.ShaderMaterial({uniforms: {time: this.time, size: {value: new T.Vector2(5, 420)}}, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: upright, fragmentShader: 'varying vec2 at;uniform float time;void main(){float x=abs(at.x-.5)*2.,y=at.y,k=(exp(-x*x*26.)+.22*exp(-x*x*4.))*pow(1.-y,1.6)*(.85+.15*sin(time*1.7+y*40.));gl_FragColor=vec4(vec3(1.,.47,.1)*k*.8,1.);}'});
    for (const [x, z] of BEAMS) { const m = new T.Mesh(this.quad, beam); m.frustumCulled = false; m.renderOrder = 3; put(m, x, z, 0); }
    const size = (g: T.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox!; };
    // The grain of the stone keeps its size whatever the size of the figure.
    const stone = (scale: number) => clad(new T.MeshStandardMaterial({color: 0x54473c, roughness: .92}), 'pebble', .85 * scale, .5);
    const raise = (g: T.BufferGeometry, x: number, z: number, y: number, scale: number, turn: number) => { const m = new T.Mesh(g, stone(scale)); m.scale.setScalar(scale); m.rotation.y = -turn; m.castShadow = m.receiveShadow = true; put(m, x, z, y); return m; };
    let statue!: T.BufferGeometry, helm!: T.BufferGeometry, tall = 0, helmed = 0, leg = 0, berth = 0; const legs: T.BufferGeometry[] = [];
    this.jobs.push(() => { statue = coarser(cast('city', true), .012); tall = size(statue).max.y; legs.push(broken(statue, 1), broken(statue, -1)); }, () => { helm = coarser(cast('cleaner', false), .009); helmed = size(helm).max.y; });
    for (const w of HOME.works) if (['guard', 'bust', 'leg', 'berth'].includes(w.kind)) this.jobs.push(() => {
      const [x, z] = w.at ?? [0, 0], turn = (w.turn ?? 0) * Math.PI / 180;
      if (w.kind === 'guard') {
        const scale = (w.h! - PLINTH.guard) / tall; raise(statue, x, z, PLINTH.guard - .1, scale, turn);
        const pole = new T.Mesh(this.spear(), stone(scale)), side = .47 * scale; pole.scale.setScalar(scale); pole.castShadow = true; put(pole, x + Math.cos(turn) * side, z + Math.sin(turn) * side, PLINTH.guard); pole.rotation.y = -turn;
      } else if (w.kind === 'bust') { const scale = (w.h! - PLINTH.bust) / (helmed * .36); raise(helm, x, z, PLINTH.bust - helmed * .64 * scale, scale, turn); }
      else if (w.kind === 'leg') raise(legs[leg++ % 2], x, z, -.8, w.h! / .8, turn);
      else if (w.kind === 'berth') { const m = fleetShip(MOORED[berth++ % 3]).root, box = new T.Box3().setFromObject(m), scale = 17 / Math.max(box.max.z - box.min.z, box.max.x - box.min.x); m.scale.setScalar(scale); m.rotation.y = -turn; m.traverse(n => { if (n instanceof T.Mesh) n.castShadow = n.receiveShadow = true; }); put(m, x, z, .5 - box.min.y * scale); }
    });
    for (const f of FLIGHTS) this.jobs.push(() => { const m = fleetShip(f.ship).root, box = new T.Box3().setFromObject(m); m.scale.setScalar(26 / Math.max(box.max.z - box.min.z, box.max.x - box.min.x)); this.still.add(m); this.flying.push(m); });
    const flesh = new T.MeshStandardMaterial({vertexColors: true, roughness: .8});
    SHAPES.forEach((look, i) => this.jobs.push(() => { const body = cast(look, false); this.crowd[i] = LIGHT.map(l => { const m = new T.InstancedMesh(coarser(body, l.cell), flesh, RESIDENTS.length); m.frustumCulled = false; m.count = 0; m.name = 'foule'; this.still.add(m); return m; }); }));
  }
  private pole?: T.BufferGeometry;
  /** The lance of the guards: a long shaft and a blade at each end. */
  private spear() {
    if (this.pole) return this.pole;
    const shaft = new T.CylinderGeometry(.022, .022, 2.2, 10).translate(0, 1.15, 0), blade = (y: number, l: number) => { const g = new T.ConeGeometry(.07, l, 4).scale(1, 1, .35); if (l < 0) g.rotateX(Math.PI); return g.translate(0, y, 0); };
    return this.pole = mergeGeometries([shaft, blade(2.55, .62), blade(.02, .3), new T.CylinderGeometry(.045, .045, .12, 10).translate(0, 2.2, 0)])!;
  }
  update(s: HomeScene | null | undefined, chart: ExoChart, v: Frame, still: boolean) {
    this.root.visible = !!s; if (!s) { for (const [id, b] of this.bodies) this.drop(id, b.group); return; }
    const middle = v.at(s.country.point(0, 0)).y; this.ground = (x, z) => v.at(s.country.point(x, z)).y - middle;
    if (!this.flames.length) this.build(); else if (this.wait <= 0 && this.jobs.length) { this.jobs.shift()!(); this.wait = .1; }
    this.wait -= v.dt; this.time.value = still ? 3 : v.time;
    const k = s.country; alignFrame(k.point(0, 0), chart, frame); frame.decompose(this.still.position, this.still.quaternion, this.still.scale); this.still.position.y = v.at(k.point(0, 0)).y;
    this.flying.forEach((m, i) => { const f = FLIGHTS[i], a = f.turn + (still ? 0 : v.time) * f.pace / f.r; m.position.set(f.at[0] + Math.sin(a) * f.r, f.y + 9 * Math.sin(a * 3), f.at[1] - Math.cos(a) * f.r); m.rotation.set(0, -(a + (f.pace > 0 ? Math.PI / 2 : -Math.PI / 2)), f.pace > 0 ? .22 : -.22); });
    // The nearest are whole bodies; the others keep their place in the street with a light one.
    const eye = v.camera.position, list = RESIDENTS.map(r => { const now = residentAt(r, s.time), p = k.point(now.x, now.z); return {r, now, p, at: v.at(p).clone(), far: 0}; });
    for (const l of list) l.far = l.at.distanceTo(eye); list.sort((a, b) => a.far - b.far);
    const whole = new Set(list.filter((l, i) => i < homeCrowd.near && l.far < (this.bodies.has(l.r.id) ? homeCrowd.untilM : homeCrowd.fromM)).map(l => l.r.id));
    for (const [id, b] of this.bodies) if (!whole.has(id)) this.drop(id, b.group);
    const lights = this.crowd.flat(); for (const m of lights) m.count = 0; this.still.updateMatrixWorld(true); const back = frame.copy(this.still.matrixWorld).invert();
    for (const {r, now, p, at, far} of list) {
      let b = this.bodies.get(r.id);
      if (!b && whole.has(r.id) && this.wait <= 0) { b = {group: yautja(r.look), walk: r.shift}; this.bodies.set(r.id, b); this.root.add(b.group); this.wait = .12; }
      const heading = v.yaw(p, s.talking === r.id ? s.facing : now.heading), pace = s.talking === r.id ? 0 : now.pace;
      if (b) { b.turn = b.turn === undefined ? heading : b.turn + Math.atan2(Math.sin(heading - b.turn), Math.cos(heading - b.turn)) * (1 - Math.exp(-v.dt * 5)); b.walk += v.dt * (pace ? pace / 1.55 : 1); b.group.position.copy(at); b.group.rotation.y = b.turn; animateHunter(b.group, pace ? b.walk : v.time + r.shift, pace > 0, false, pace || undefined); }
      else if (far < homeCrowd.farM) { const m = this.crowd[shapeOf.get(r.id)!]?.[far < LIGHT[0].toM ? 0 : 1]; if (!m) continue; o.position.copy(spot.copy(at)).y += pace ? .03 * Math.abs(Math.sin(v.time * 5 + r.shift)) : 0; o.rotation.set(0, heading, 0); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix.premultiply(back)); }
    }
    for (const m of lights) m.instanceMatrix.needsUpdate = true;
  }
  private drop(id: string, group: T.Group) { group.removeFromParent(); group.traverse(n => { if (n instanceof T.Mesh) (n.material as T.Material).dispose(); }); this.bodies.delete(id); }
  dispose() {
    for (const [id, b] of this.bodies) this.drop(id, b.group);
    this.still.traverse(m => { if (m instanceof T.Mesh) { m.geometry.dispose(); (m.material as T.Material).dispose(); } }); this.pole?.dispose(); this.quad.dispose(); this.root.removeFromParent();
  }
}
