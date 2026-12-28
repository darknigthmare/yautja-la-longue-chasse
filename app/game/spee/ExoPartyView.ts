import * as T from 'three';
import {weaponModel, wristModel} from './ExoArsenalModels';
import {extend} from './yautjaMechanics';
import {bend, poses, type BannedFrame, type Pose} from './ExoBannedView';
import {stand} from './ExoMountView';
import type {PartnerId} from './exoParty';
import type {PartnerPose, PartyMood} from './exoPartySession';
import {animateHunter} from './models';
import {hold, roar, yautja} from './yautjaHunter';

const {damp, lerp, clamp} = T.MathUtils;
/** Vek reads the ground, one hand towards what he found. */
const POINT: Pose = {...poses.rest, lean: -.34, head: .1, rx: 1.42, ry: .12, rz: .12, re: .12, lx: .5, lz: -.3, le: .9, hr: .15, kr: -.95, hl: .95, kl: -1.05};
/** Saar holds the bolt: wide on his legs, the shaft across. */
const BOLT: Pose = {...poses.guard, lean: -.24, rx: 1.15, ry: .5, rz: .1, re: 1.0, lx: 1.2, ly: -.35, lz: -.15, le: .9, hr: -.28, kr: -.5, hl: .8, kl: -.8};
const arms: Record<PartnerId, {wrist: string; pole?: string}> = {saar: {wrist: 'elder', pole: 'bronze-spear'}, vek: {wrist: 'tracker'}};
const still: Partial<Record<PartyMood, Pose>> = {guard: poses.guard, point: POINT, face: BOLT, down: poses.fallen, care: poses.care};
const free = (o: T.Object3D) => { o.removeFromParent(); o.traverse(m => { if (m instanceof T.Mesh) { if (!m.userData.shared) m.geometry.dispose(); (m.material as T.Material).dispose(); } }); };
type Actor = {body: T.Group; gear: T.Object3D[]; now: Pose; spot?: T.Vector3; gait: number; laid: number; edge: number; mood: PartyMood};

/** Saar and Vek on foot: the bodies of the clan, in the clothes of their plate, with the blades of a hunter. */
export class ExoPartyView {
  readonly root = new T.Group();
  private readonly actors = new Map<PartnerId, Actor>();
  private dress(id: PartnerId): Actor {
    const body = yautja(id), trunk = body.children[0], gear: T.Object3D[] = [], {wrist, pole} = arms[id];
    for (const s of [1, -1]) { const m = wristModel(wrist); m.position.set(.06 * s, -.13, -.1); m.rotation.set(-Math.PI / 2, 0, 0); m.scale.set(1.5 * s, 1.35, 1.22); trunk.getObjectByName('elbow' + s)!.add(m); gear.push(m); }
    if (pole) { const m = weaponModel(pole); m.position.set(0, -.36, -.03); m.rotation.set(-.62, 0, 0); m.scale.setScalar(1.15); trunk.getObjectByName('elbow1')!.add(m); gear.push(m); }
    this.root.add(body); return {body, gear, now: {...poses.rest}, gait: 0, laid: 0, edge: 0, mood: 'stand'};
  }
  update(party: readonly PartnerPose[] | undefined, v: Omit<BannedFrame, 'feet' | 'camera' | 'first'> & {eye: T.Vector3}) {
    this.root.visible = !!party?.length;
    for (const [id, a] of this.actors) if (!party?.some(p => p.id === id)) { a.body.visible = false; a.spot = undefined; v.places.delete(id); }
    let dressed = false;
    for (const p of party ?? []) {
      let a = this.actors.get(p.id);
      // One body a frame: two at once would hold the picture.
      if (!a) { if (dressed) continue; dressed = true; a = this.dress(p.id); this.actors.set(p.id, a); }
      this.pose(a, p, v);
      // Whoever stands against the lens is not drawn: he would hide the hunt.
      const {x, y, z} = a.spot!, dy = v.eye.y - y; if (dy > -.3 && dy < 2.8 && Math.hypot(v.eye.x - x, v.eye.z - z) < 1.7) a.body.visible = false;
    }
  }
  private pose(a: Actor, p: PartnerPose, v: Omit<BannedFrame, 'feet' | 'camera' | 'first'>) {
    const {body} = a, trunk = body.children[0] as T.Group, {dt} = v, to = v.at(p.at), near = !!a.spot && a.spot.distanceTo(to) < 6;
    // The rules move in steps: the body glides between them.
    if (near) a.spot!.lerp(to, 1 - Math.exp(-dt * 20)); else a.spot = to.clone();
    body.visible = true; body.position.copy(a.spot!); const turned = -v.yaw(p.at, p.heading), was = near ? body.rotation.y : turned;
    body.rotation.set(0, was + Math.atan2(Math.sin(turned - was), Math.cos(turned - was)) * (1 - Math.exp(-dt * 10)), 0);
    if (a.mood !== p.mood) { if (p.mood === 'face') roar(body); a.mood = p.mood; }
    const moving = p.pace > .35, veiled = p.veiled && v.vision !== 'current', blow = p.mood === 'blow'; a.gait += dt * clamp(p.pace / 4.4, .42, 1.8);
    animateHunter(body, moving ? a.gait : v.time, moving, veiled, p.pace);
    // Between the wind-up and the cut there is a tenth of a second.
    const wanted = blow ? p.blow < .1 ? p.hand ? poses.back2 : poses.back1 : p.hand ? poses.cut2 : poses.cut1 : still[p.mood], down = p.mood === 'down', set = !!wanted && !moving;
    stand(body);
    if (set) { const k = 1 - Math.exp(-dt * (blow ? 30 : 9)); for (const key of Object.keys(a.now) as (keyof Pose)[]) a.now[key] = lerp(a.now[key], wanted[key], k); bend(trunk, a.now, 0, v.time); }
    else for (const key of Object.keys(a.now) as (keyof Pose)[]) a.now[key] = lerp(a.now[key], poses.rest[key], 1 - Math.exp(-dt * 9));
    a.laid = damp(a.laid, Number(down), 5, dt); if (a.laid > .01) { body.rotateX(a.laid * 1.5); body.position.y += .16 * a.laid; }
    for (const s of [1, -1] as const) hold(body, s, blow || p.mood === 'face' || p.mood === 'guard' || s === 1 && a.gear.length > 2 && !down && p.mood !== 'care');
    a.edge = clamp(a.edge + dt * (blow || p.mood === 'guard' || p.mood === 'face' ? 5.9 : -3.8), 0, 1);
    a.gear.forEach((g, i) => { extend(g, i < 2 ? a.edge : clamp(a.edge + Number(moving && p.pace > 4), 0, 1)); g.visible = !veiled && !down && !(i > 1 && p.mood === 'care'); });
    body.updateWorldMatrix(true, true); v.places.set(p.id, a.spot!);
  }
  dispose() { for (const {body, gear} of this.actors.values()) { gear.forEach(free); free(body); } this.actors.clear(); free(this.root); }
}
