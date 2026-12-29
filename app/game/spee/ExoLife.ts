import * as T from 'three';
import {MeshStream} from './meshStream';
import type {MeshDraft} from './meshDraft';
import {lineageBody} from './exoBodies';
import {LIVE_SLOTS, livingHeat, livingMaterial, livingShade} from './exoLiving';
import {peopleHome} from './exoPeoples';
import {hamletPlan, naturalistTuning, attackOf, type SnareState} from './exoNaturalist';
import {localPoint, type WildScene} from './exoWildSession';
import {individual, lineage, type Lineage, type People, type Snare} from './exoLineages';
import type {FloraUniforms} from './exoFlora';
import {livingTone} from './exoVision';
import visionTuning from './data/exoVisionTuning.json';
import type {ExoChart} from './ExoGround';
import type {Visibility} from './Visibility';

const calm = livingTone(undefined, false), charged = Number.parseInt(visionTuning.tones.current.slice(1), 16);
/** Fineness of a body by distance, and how many of each may be drawn at once. */
const GRAIN = [1, .42, .16], ROOM = {plant: [110, 320, 900], beast: [40, 70, 90], people: [24, 32, 32], snare: [28, 40, 60], titan: [4, 6, 8]};
export type LivePose = {stride?: number; walk?: number; pitch?: number; gape?: number; stir?: number; crouch?: number; seed?: number; warn?: number; /** Code of the scars of a named beast. */ scars?: number; /** Share of the hide already open, from the neck to the tail. */ flayed?: number};
type Pool = {draw: T.InstancedMesh; lit: T.Material; slots: T.InstancedBufferAttribute[]};
const SLOTS = Object.entries(LIVE_SLOTS);

const bodySize=new T.Vector3(),fit=new T.Matrix4(),restMatrix=new T.Matrix4();
/** Mission envelopes describe the forward axis (−Z) and the height.
 * Derive a separate fit for each LOD, feet on the authored support. */
export function fitLineage(g:T.BufferGeometry,frame:T.Matrix4,envelope:{height:number;width:number},out:T.Matrix4){
  if(!g.boundingBox)g.computeBoundingBox();
  const box=g.boundingBox!;
  box.getSize(bodySize);
  if(bodySize.z<1e-6||bodySize.y<1e-6)return out.copy(frame);
  const h=envelope.height/bodySize.y,d=envelope.width/bodySize.z,w=Math.min(h*1.35,d);
  fit.makeScale(w,h,d).setPosition(-.5*w*(box.min.x+box.max.x),-h*box.min.y,-.5*d*(box.min.z+box.max.z));
  return out.multiplyMatrices(frame,fit);
}

/** One batch per species and per distance. A body is sculpted once, when it first comes into sight. */
export class LivingPools {
  readonly root = new T.Group();
  readonly stream=new MeshStream();
  private readonly pools = new Map<string, Pool>();
  private readonly closed: T.Material;
  private readonly open: T.Material;
  private readonly shade: T.Material;
  private readonly films: Record<'heat' | 'current' | 'living', T.Material>;
  /** The mask reads temperature: warm bodies change material, plants keep theirs. */
  film: 'heat' | 'current' | 'living' | null = null;
  constructor(uniforms: FloraUniforms) {
    this.closed = livingMaterial(uniforms); this.open = livingMaterial(uniforms, true); this.shade = livingShade(uniforms); this.films = {heat: livingHeat(uniforms), current: livingHeat(uniforms, 'current'), living: livingHeat(uniforms, 'living')};
  }
  private pool(key: string, room: number, open: boolean, sculpt: () => T.BufferGeometry) {
    let p = this.pools.get(key);
    if (!p) {
      const g = sculpt(), lit = open ? this.open : this.closed, draw = new T.InstancedMesh(g, lit, room);
      const slots = SLOTS.map(([name, n]) => { const a = new T.InstancedBufferAttribute(new Float32Array(room * n), n); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; });
      draw.instanceMatrix.setUsage(T.DynamicDrawUsage); draw.setColorAt(0, new T.Color(1, 1, 1));
      draw.customDepthMaterial = this.shade; draw.frustumCulled = false; draw.count = 0; draw.visible=false; draw.name = key;
      this.root.add(draw); this.pools.set(key, p = {draw, lit, slots});
    }
    return p;
  }
  begin() { this.stream.begin(); for (const {draw} of this.pools.values()) draw.count = 0; }
  /** Keep the coarse mesh on screen until every buffer of the replacement
   * is available. A shared key is built once, including for whole herds. */
  private renderLevel(name:string,lod:number,room:number,open:boolean,draft:MeshDraft|undefined,priority:number){
    const key=name+'/'+lod;
    if(lod===2||!draft||this.pools.has(key))return lod;
    const queued=this.stream.request(key,draft,GRAIN[lod],priority,mesh=>this.pool(key,room,open,()=>mesh));
    if(!queued)return lod;
    return lod===0&&this.pools.has(name+'/1')?1:2;
  }
  prime(name:string,lod:number,room:number,draft:MeshDraft,priority:number){
    const key=name+'/'+lod;
    if(!this.pools.has(key))this.stream.request(key,draft,GRAIN[lod],priority,mesh=>this.pool(key,room,true,()=>mesh));
  }
  private put(p: Pool, o: T.Matrix4, tint: T.Color, l: Lineage, pose: LivePose, mark: number, scale: number) {
    const {draw, slots: [gait, mood, pattern, tone]} = p, i = draw.count;
    if (i >= draw.instanceMatrix.count) return;
    draw.setMatrixAt(i, o); draw.setColorAt(i, tint); draw.count++;
    gait.setXYZW(i, pose.stride ?? 0, pose.walk ?? 0, pose.pitch ?? 0, pose.gape ?? 0);
    mood.setXYZW(i, pose.stir ?? 0, (pose.crouch ?? 0) / scale, pose.seed ?? .5, pose.warn ?? 0);
    pattern.setXYZW(i, l.pattern, Math.min(3, .8 / scale + .3), Math.min(1, .8 * mark), l.kingdom === 'beast' || l.kingdom === 'titan' ? pose.flayed ? 2 + pose.flayed : (pose.scars ?? 0) / 130 : 1);
    second.set(l.hues[1]); tone.setXYZW(i, second.r, second.g, second.b, l.kingdom === 'titan' ? scale * .62 : 1);
  }
  /** Draws one individual. `heat` is the colour of its warmth when the mask reads it; `mind` what the lens of the living finds. */
  add(l: Lineage, lod: number, o: T.Matrix4, tint: T.Color, pose: LivePose, mark = 1, scale = 1, heat?: number, mind = calm, variant = l.id, envelope?:{height:number;width:number}) {
    const capacity=ROOM[l.kingdom],both=l.kingdom==='plant'||l.kingdom==='snare'||l.kingdom==='titan';
    lod=this.renderLevel(variant,lod,capacity[lod],both,{kind:'life',lineage:l},(l.kingdom==='plant'?25:1)+lod*12);
    const p = this.pool(variant + '/' + lod, lod===2?capacity[0]+capacity[1]+capacity[2]:capacity[lod], both, () => lineageBody(l, GRAIN[lod]));
    const {film} = this, hot = film !== null && heat !== undefined;
    p.draw.material = hot ? this.films[film] : p.lit;
    const frame=envelope?fitLineage(p.draw.geometry,o,envelope,restMatrix):o;
    this.put(p, frame, hot ? warmth.setHex(film === 'heat' ? heat : film === 'current' ? charged : mind) : tint, l, pose, mark, scale);
  }
  home(l: People, lod: number, o: T.Matrix4) {
    lod=this.renderLevel('home/'+l.id,lod,24,true,{kind:'home',people:l},20+lod*20);
    this.put(this.pool('home/' + l.id + '/' + lod, 24, true, () => peopleHome(l, GRAIN[lod])), o, warmth.setRGB(1, 1, 1), l, {}, 0, 1);
  }
  /** What neither walks nor grows: same light, same weather. */
  thing(name: string, lod: number, room: number, sculpt: (detail: number) => T.BufferGeometry, o: T.Matrix4, color: T.Color, hue: string, grain: number, seed: number, draft?: MeshDraft, distance=35) {
    lod=this.renderLevel(name,lod,room,true,draft,distance+lod*12);
    const {draw, slots: [gait, mood, pattern, tone]} = this.pool(name + '/' + lod, room, true, () => sculpt(GRAIN[lod])), i = draw.count;
    if (i >= room) return;
    draw.setMatrixAt(i, o); draw.setColorAt(i, color); draw.count++;
    gait.setXYZW(i, 0, 0, 0, 0); mood.setXYZW(i, 0, 0, seed, 0); pattern.setXYZW(i, 0, .3, 0, 1); second.set(hue); tone.setXYZW(i, second.r, second.g, second.b, grain);
  }
  finish() {
    this.stream.finish();
    for (const {draw, slots} of this.pools.values()) {
      draw.visible = draw.count > 0;
      if (!draw.count) continue;
      for (const a of [draw.instanceMatrix, draw.instanceColor!, ...slots]) { a.clearUpdateRanges(); a.addUpdateRange(0, draw.count * a.itemSize); a.needsUpdate = true; }
    }
  }
  /** Another world, other species: the bodies of the last one leave the card. */
  clear() {
    this.stream.clear();
    for (const {draw} of this.pools.values()) { this.root.remove(draw); draw.geometry.dispose(); draw.dispose(); }
    this.pools.clear();
  }
  dispose() { this.clear(); for (const m of [this.closed, this.open, this.shade, ...Object.values(this.films)]) m.dispose(); }
}
const second = new T.Color(), warmth = new T.Color(), tint = new T.Color(), o = new T.Object3D(), spot = new T.Vector3(), goal = new T.Vector3();
/** Each individual keeps its own build and shade. The tint never leaves its species. */
export function dress(l: Lineage, seed: number, hurt = false) {
  const me = individual(seed);
  tint.setRGB(me.light * (1 + .07 * me.tint), me.light, me.light * (1 - .09 * me.tint));
  if (l.kingdom === 'plant') tint.multiplyScalar(1.06).offsetHSL(.02 * me.tint, 0, 0);
  if (hurt) tint.setRGB(3.2, 2.6, 2.3);
  return {me, tint};
}
const smooth = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const {snares} = naturalistTuning;
type Frame = {chart: ExoChart; visibility: Visibility; radius: number; time: number; reach: readonly number[]; relief: boolean};

/** The plants that hunt and the hamlets: same pools, their own gestures. */
export class WildLife {
  readonly root = new T.Group();
  /** Spores, acid and quills in flight. */
  private readonly puffs = shots(new T.IcosahedronGeometry(1, 2), new T.MeshLambertMaterial({transparent: true, opacity: .34, depthWrite: false}), 220);
  private readonly drops = shots(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial(), 90);
  private readonly quills = shots(new T.ConeGeometry(.02, .5, 4).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({color: 0xd8caa4}), 90);
  private readonly rings = shots(new T.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -80}), 8);
  /** The hearth of a hamlet, seen from afar by its glow. */
  private readonly embers = shots(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), 60);
  private readonly stones = shots(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({color: 0x5d564d}), 60);
  private readonly all = [this.puffs, this.drops, this.quills, this.rings, this.embers, this.stones];
  constructor(private readonly pools: LivingPools) { this.root.add(...this.all); }
  update(scene: WildScene | undefined, f: Frame) {
    for (const m of this.all) m.count = 0;
    if (scene) { for (const s of scene.snares) this.snare(s, scene.tick, f); for (const h of scene.hamlets) this.hamlet(h, f); }
    for (const m of this.all) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  private shot(m: T.InstancedMesh, p: T.Vector3, size: number | [number, number, number], color?: T.ColorRepresentation, yaw = 0, pitch = 0) {
    if (m.count >= m.instanceMatrix.count) return;
    o.position.copy(p); o.rotation.set(pitch, yaw, 0, 'YXZ'); if (typeof size === 'number') o.scale.setScalar(size); else o.scale.set(...size); o.updateMatrix();
    m.setMatrixAt(m.count, o.matrix); m.setColorAt(m.count++, warmth.set(color ?? 0xffffff));
  }
  private snare(s: SnareState, tick: number, {chart, visibility, time, reach, relief}: Frame) {
    const l = lineage(s.site.lineage) as Snare, p = spot.copy(chart.position(s.at)), size = s.site.size, far = p.distanceTo(visibility.camera.position);
    if (far > snares.drawM || !visibility.sphereVisible(p.x, p.y + size, p.z, 3 * size)) return;
    const lod = Math.min(2, visibility.lod(s.site, far, reach)), a = attackOf(l), yaw = chart.yaw(s.at, s.heading), age = tick - s.since, dead = s.mode === 'dead';
    // Calm, the mouth breathes; it gapes to warn and shuts to strike.
    const calm = l.plan === 'leurre' ? .62 : l.plan === 'gueule' || l.plan === 'marcheuse' ? .4 : .22, breath = .05 * Math.sin(time * .9 + s.site.seed * 20);
    let gape = calm + breath, stir = 0, lunge = 0, crouch = 0, warn = .35 + .3 * Math.sin(time * 1.3 + s.site.seed * 9), walk = 0;
    if (s.mode === 'tell') { const k = smooth(age / a.tell); gape = calm + (1.05 - calm) * k; stir = .1 * k; crouch = .16 * k * size; warn = 1.6 + Math.sin(time * 26); lunge = -.18 * k; }
    if (s.mode === 'strike') { const k = Math.min(1, age / Math.min(a.strike, 9)); gape = 1.05 * (1 - smooth(k)); lunge = .85 * Math.sin(Math.PI * Math.min(1, k * .8)); stir = l.attack === 'lash' ? .8 : l.attack === 'grab' ? .25 : .06; warn = 2; }
    if (s.mode === 'recover') { const k = smooth(age / 30); gape = calm * k; stir = .06 * (1 - k); crouch = .12 * (1 - k) * size; warn = .1; }
    if (l.plan === 'marcheuse' && s.mode === 'still') walk = .16 + .3 * Math.min(1, Math.abs(Math.sin(time * .7)));
    if (dead) { gape = 1.15; warn = -.6; }
    const fallen = dead ? smooth(age / 26) : 0, {tint: c, me} = dress(l, s.site.seed, tick - s.hurt < 5);
    if (dead) c.lerp(warmth.setRGB(.42, .34, .27), .75 * fallen);
    if (relief && !dead) c.lerp(warmth.setRGB(.6, 2.2, 1.6), .5);
    o.position.copy(p); o.rotation.set(.55 * fallen, -yaw, .12 * fallen, 'YXZ'); o.scale.set(size * me.girth * (1 + .16 * fallen), size * (1 - .52 * fallen), size * me.girth * (1 + .16 * fallen)); o.updateMatrix();
    this.pools.add(l, lod, o.matrix, c, {stride: time * 2.4, walk, pitch: lunge, gape, stir, crouch, seed: s.site.seed, warn}, me.mark, size, undefined);
    if (s.mode !== 'strike' || dead) return;
    const lure = l.hues[2], face = {x: Math.sin(yaw), z: -Math.cos(yaw)};
    if (l.attack === 'cloud') for (let i = 0; i < 26; i++) {
      const born = i * 2.1, k = (age - born) / 46; if (k < 0 || k > 1) continue;
      const b = i * 2.4 + s.site.seed * 9, d = a.reach * size ** .5 * Math.sqrt(k) * (.45 + .55 * ((i * .618) % 1));
      this.shot(this.puffs, goal.set(p.x + face.x * .4 + Math.sin(b) * d, p.y + 1.1 * size + .5 * k + .35 * Math.sin(i), p.z + face.z * .4 + Math.cos(b) * d), (.3 + .85 * k) * Math.min(1, (1 - k) * 3), warmth.set(lure).lerp(second.setRGB(.8, .8, .7), .45).getHex());
    }
    if (l.attack === 'spit' && s.goal) {
      goal.copy(chart.position(s.goal)); this.shot(this.rings, goal.clone().setY(goal.y + .09), a.splash!, lure);
      const from = new T.Vector3(p.x + face.x * .3, p.y + 1.3 * size, p.z + face.z * .3), k = Math.min(1, age / a.strike);
      for (let i = 0; i < 9; i++) { const t = k - i * .035; if (t > 0) this.shot(this.drops, new T.Vector3().lerpVectors(from, goal, t).setY(from.y + (goal.y - from.y) * t + 2.4 * 4 * t * (1 - t) * .5), .13 - .011 * i, warmth.set(lure).multiplyScalar(1.5).getHex()); }
    }
    if (l.attack === 'volley') for (let i = 0; i < 26; i++) {
      const b = yaw + (i / 25 - .5) * 1.9, d = .6 + age / a.strike * a.reach * (.8 + .4 * ((i * .618) % 1));
      this.shot(this.quills, goal.set(p.x + Math.sin(b) * d, p.y + .75 * size + .4 * Math.sin(i * 1.7) - .05 * d, p.z - Math.cos(b) * d), 1, 0xffffff, -b);
    }
  }
  private hamlet({site, people, folk}: WildScene['hamlets'][number], {chart, visibility, radius, time, reach}: Frame) {
    const p = spot.copy(chart.position(site)), far = p.distanceTo(visibility.camera.position);
    if (!visibility.sphereVisible(p.x, p.y + 2, p.z, 17)) return;
    const near = far < 90, eye = visibility.camera.position;
    for (let i = 0; i < 9; i++) { const a = i * .698; this.shot(this.stones, goal.set(p.x + Math.sin(a) * .8, p.y + .06, p.z + Math.cos(a) * .8), [.2, .15, .17], undefined, a); }
    for (let i = 0; i < 9; i++) { const k = (time * .75 + i * .37) % 1, a = i * 2.4 + time * .6; this.shot(this.embers, goal.set(p.x + Math.sin(a) * .24 * (1 - k), p.y + .12 + k * .95, p.z + Math.cos(a) * .24 * (1 - k)), [.13 * (1 - k) + .02, .27 * (1 - k) + .02, .13 * (1 - k) + .02], warmth.setRGB(2.4, 1.05 - .5 * k, .22)); }
    for (const {x, z, yaw} of hamletPlan(site)) {
      const at = localPoint(site, x, z, radius), q = goal.copy(chart.position(at));
      o.position.set(q.x, q.y - .12, q.z); o.rotation.set(0, -chart.yaw(at, site.heading + yaw), 0); o.scale.setScalar(1.08); o.updateMatrix();
      this.pools.home(people, near ? 0 : far < 170 ? 1 : 2, o.matrix);
    }
    folk.forEach((f, i) => {
      if (f.inside >= .98) return;
      const at = localPoint(site, f.x, f.z, radius), q = goal.copy(chart.position(at)), d = q.distanceTo(eye), seed = (site.seed * 13.7 + i * .6180339) % 1, {me, tint: c} = dress(people, seed), s = people.size * me.size;
      if (!visibility.sphereVisible(q.x, q.y + 1, q.z, 1.4)) return;
      o.position.copy(q); o.rotation.set(0, -chart.yaw(at, site.heading + f.yaw), 0); o.scale.set(s * me.girth, s * (1 - f.inside), s * me.girth); o.updateMatrix();
      this.pools.add(people, d < reach[0] * .6 ? 0 : d < reach[1] ? 1 : 2, o.matrix, c, {stride: f.stride, walk: f.walk, pitch: -.1 * f.watch + .05 * Math.sin(time * .7 + i * 2), seed, warn: .4}, me.mark, s, 0xff9a4a);
    });
  }
  dispose() { for (const m of this.all) { m.geometry.dispose(); (m.material as T.Material).dispose(); m.dispose(); } }
}
export function shots(g: T.BufferGeometry, material: T.Material, room: number) {
  const m = new T.InstancedMesh(g, material, room); m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, new T.Color(1, 1, 1)); m.castShadow = false;
  return m;
}
