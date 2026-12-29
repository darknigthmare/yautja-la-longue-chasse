import * as T from 'three';
import {dress, type LivingPools} from './ExoLife';
import {stance} from './ExoMonsterFx';
import {SteedModel, beastTack} from './ExoSteedModel';
import type {ExoChart} from './ExoGround';
import {beastBuild} from './exoBeasts';
import {bodyPose, planOf} from './exoMonsters';
import {STEED, mountLineage, mountStats} from './exoMounts';
import type {MountPose, MountScene} from './exoMountSession';
import type {Visibility} from './Visibility';

type Place = {chart: ExoChart; surface: (x: number, z: number) => number; /** Feet of whoever rides, with the height of a leap. */ feet: T.Vector3; time: number; dt: number; veiled: boolean; thermal: boolean; airborne: boolean; /** Seen through the eyes of the rider. */ inside: boolean};
export type Seat = {at: T.Vector3; turn: T.Quaternion; /** Height of the seat over the ground: what the view follows, without the shaking. */ high: number; rider: NonNullable<MountScene['rider']>; pose: MountPose; /** Half width of the back under the thighs, in metres. */ girth: number};
type Seen = {stride: number; heading: number; turn: number; slope: number; graze: number; alive: boolean};
type Drawn = {pose: MountPose; at: T.Vector3; yaw: number; seen: Seen};
const clamp = T.MathUtils.clamp, turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Horses are articulated models of their own; every other mount keeps the body of its species, under a saddle. */
export class MountView {
  readonly root = new T.Group();
  private readonly steeds = new Map<string, SteedModel>();
  private readonly spare: SteedModel[] = [];
  private readonly saddles = new Map<string, T.Group>();
  private readonly seen = new Map<string, Seen>();
  private readonly leather = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: .82});
  private readonly bronze = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: .46, metalness: .35});
  private drawn: Drawn[] = [];
  private readonly matrix = new T.Matrix4();
  private readonly object = new T.Object3D();

  /** Places every mount and says where the hunter sits. Called before the hunter is posed. */
  update(scene: MountScene | undefined, p: Place): Seat | undefined {
    this.drawn = [];
    for (const s of this.seen.values()) s.alive = false;
    let seat: Seat | undefined;
    for (const b of scene?.beasts ?? []) {
      const at = b.ridden ? p.feet.clone() : p.chart.position(b.at), yaw = p.chart.yaw(b.at, b.heading), half = Math.min(1.1, (mountStats(b.kind)?.half ?? 1) * .7);
      if (!b.ridden) at.y = p.surface(at.x, at.z);
      const ahead = p.surface(at.x + Math.sin(yaw) * half, at.z - Math.cos(yaw) * half), back = p.surface(at.x - Math.sin(yaw) * half, at.z + Math.cos(yaw) * half);
      const old = this.seen.get(b.id), slope = b.ridden && p.airborne ? 0 : clamp((ahead - back) / (2 * half), -1, 1);
      const seen: Seen = {stride: b.stride, heading: b.heading, slope: old ? old.slope + (slope - old.slope) * (1 - Math.exp(-p.dt * 9)) : slope, turn: old && p.dt ? turned(b.heading - old.heading) / p.dt : 0, graze: b.wild && !b.ridden && b.gait === 'stand' && !b.look ? Number(Math.sin(p.time * .21 + b.seed * 40) > -.35) : 0, alive: true};
      const metres = old ? Math.max(0, (b.stride - old.stride) / 1.55) : 0;
      this.seen.set(b.id, seen);
      if (b.kind === STEED) {
        let m = this.steeds.get(b.id);
        if (!m) { m = this.spare.pop() ?? new SteedModel(b.seed); this.steeds.set(b.id, m); this.root.add(m.root); }
        m.root.position.copy(at); m.root.rotation.set(0, -yaw, 0);
        m.pose({metres: Math.min(3, metres), pace: b.pace, gait: b.gait, time: p.time, dt: p.dt, seed: b.seed, tack: b.tack, down: b.down, kick: b.kick, heave: b.heave, look: b.look, turn: seen.turn, slope: seen.slope, graze: seen.graze, ridden: b.ridden, airborne: b.ridden && p.airborne, bowed: b.ridden && p.inside});
        m.champion(b.tack&&!!scene?.winners?.includes(b.id));
        m.dress(b.ridden && p.veiled, p.thermal);
        if (b.ridden && scene?.rider) seat = {at: m.seat(scene.rider.saddle, scene.rider.seatZ), turn: m.turnOf(), high: scene.rider.saddle, rider: scene.rider, pose: b, girth: .3};
      } else {
        const d = {pose: b, at, yaw, seen}; this.drawn.push(d);
        if (b.ridden && scene?.rider) { const {o, scale, build} = this.stand(d, p.time); const s = scene.rider; seat = {at: new T.Vector3(0, build.hip + build.tall * 1.03, s.seatZ / scale.plain).applyMatrix4(o), turn: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(o)), high: s.saddle * scale.own, rider: s, pose: b, girth: build.wide * scale.all}; }
      }
    }
    for (const [id, s] of this.seen) if (!s.alive) this.seen.delete(id);
    for (const [id, m] of this.steeds) if (!this.seen.has(id)) { this.steeds.delete(id); this.root.remove(m.root); if (this.spare.length < 2) this.spare.push(m); else m.dispose(); }
    return seat;
  }
  /** The matrix of a species under its rider, with its own gait. */
  private stand({pose: b, at, yaw, seen}: Drawn, time: number) {
    const l = mountLineage(b)!, build = beastBuild(l), {me} = dress(l, b.seed), own = me.size * 1.06, scale = l.size * own, plan = planOf(l), run = b.gait === 'gallop' || b.gait === 'trot';
    const body = bodyPose(plan, {mode: run ? 'charge' : undefined, age: 0, niche: 'grazer', outcome: null, fled: false, activity: b.pace > .3 ? 'migrate' : b.kick ? 'rest' : seen.graze ? 'graze' : 'rest', moving: b.pace > .3, stride: b.stride, lean: clamp(-seen.turn * b.pace * .03, -.3, .3), flinch: 0, time, seed: b.seed});
    const jolt = Math.sin(time * 13), side = b.kick === 'left' ? 1 : b.kick === 'right' ? -1 : 0;
    if (b.kick === 'rear') body.rear += .75 * b.heave; else if (side) { body.rear -= (.16 + .16 * jolt) * b.heave; body.roll += side * .24 * b.heave; body.yaw += side * .2 * jolt * b.heave; body.lift += .2 * b.heave * Math.max(0, jolt); }
    if (b.down) { body.crouch = .72; body.roll += .2; body.head = -.4; body.walk = 0; }
    if (!b.kick) body.rear += Math.atan(seen.slope) * .8;
    const o = this.object, crouch = body.crouch * build.hip * scale;
    o.position.copy(at); o.rotation.set(0, -yaw - body.yaw, -body.roll, 'YXZ'); o.scale.set(scale * me.girth, scale, scale); o.updateMatrix(); stance(o.matrix, body, build);
    return {o: o.matrix.clone(), l, build, body, crouch, scale: {plain: l.size, own, all: scale}};
  }
  /** Species mounts join the pools of the living world, between their begin and their finish. */
  draw(pools: LivingPools, visibility: Visibility, time: number, warm: number | undefined) {
    const used = new Set<string>();
    for (const d of this.drawn) {
      if (!visibility.sphereVisible(d.at.x, d.at.y + 1, d.at.z, 4)) continue;
      const {o, l, build, body, crouch, scale} = this.stand(d, time), {tint, me} = dress(l, d.pose.seed), far = visibility.camera.position.distanceTo(d.at), b = d.pose;
      pools.add(l, b.ridden || far < 26 ? 0 : far < 80 ? 1 : 2, o, tint, {stride: b.stride, walk: body.walk, crouch, seed: b.seed, pitch: body.head, gape: b.kick ? .5 : body.gape, stir: body.stir, warn: b.kick ? .9 : .1}, me.mark, scale.all, warm);
      if (!b.tack || far > 120) continue;
      let s = this.saddles.get(l.id);
      if (!s) { const g = beastTack(build); s = new T.Group(); s.matrixAutoUpdate = false; s.add(new T.Mesh(g.cloth, this.leather), new T.Mesh(g.metal, this.bronze)); this.saddles.set(l.id, s); this.root.add(s); }
      s.matrix.copy(o).multiply(this.matrix.makeTranslation(0, -crouch / scale.all, 0)); s.matrixWorldNeedsUpdate = true; s.visible = true; used.add(l.id);
    }
    for (const [id, s] of this.saddles) if (!used.has(id)) s.visible = false;
  }
  dispose() {
    for (const m of [...this.steeds.values(), ...this.spare]) m.dispose();
    for (const s of this.saddles.values()) for (const m of s.children as T.Mesh[]) m.geometry.dispose();
    this.leather.dispose(); this.bronze.dispose(); this.root.clear();
  }
}

const up = new T.Vector3();
/** In the saddle: hips open around the back, knees bent, one hand on the rein, the chest turned towards the aim. */
export function sit(hunter: T.Group, {at, turn, rider, pose, girth}: Seat, yaw: number, yawMount: number, time: number) {
  const body = hunter.children[0], g = (n: string) => body.getObjectByName(n)!, run = rider.gait === 'gallop' ? 1 : rider.gait === 'trot' ? .5 : 0, wild = rider.buck, heave = pose.heave;
  hunter.quaternion.copy(turn); up.set(0, 1, 0).applyQuaternion(turn);
  // The pelvis rests on the leather; the feet of the figure hang below it.
  hunter.position.copy(at).addScaledVector(up, (.085 - .965) * hunter.scale.y);
  const spread = clamp((girth - .3) * 1.5, 0, .7);
  const post = rider.gait === 'trot' ? .045 * Math.abs(Math.sin(time * 9)) : run * .03 * (1 + Math.sin(time * 11)), twist = wild ? 0 : clamp(Math.atan2(Math.sin(yaw - yawMount), Math.cos(yaw - yawMount)), -1.15, 1.15);
  const side = pose.kick === 'left' ? 1 : pose.kick === 'right' ? -1 : 0, back = pose.kick === 'rear' ? heave : 0;
  body.position.y = .965 + post; body.rotation.set(-.1 - .3 * run - (wild ? .32 : 0) - .45 * back, -twist, side * .3 * heave);
  for (const s of [-1, 1]) {
    const hip = g('hip' + s); hip.rotation.order = 'YXZ';
    hip.rotation.set(.98 + .1 * run + (wild ? .12 : 0) - body.rotation.x * .8, twist, s * (.52 + spread));
    g('knee' + s).rotation.x = -1.22 - .16 * run - (wild ? .2 : 0); g('ankle' + s).rotation.x = .28;
    g('shoulder' + s).rotation.set(wild ? 1.0 : s < 0 ? .62 + .12 * run : .16 + .1 * run, 0, s * (wild ? -.1 : s < 0 ? -.12 : .2));
    g('elbow' + s).rotation.x = wild ? .55 : s < 0 ? .95 : .5;
  }
}
/** An open hand held out low, the head bowed: the slowest gesture that a hunter knows. */
export function offer(hunter: T.Group, k: number) {
  const body = hunter.children[0], arm = body.getObjectByName('shoulder-1')!, fore = body.getObjectByName('elbow-1')!;
  arm.rotation.x += (1.28 - arm.rotation.x) * k; arm.rotation.z += (.05 - arm.rotation.z) * k; fore.rotation.x += (.18 - fore.rotation.x) * k; body.rotation.x -= .13 * k;
}
/** Back on their feet, the hips turn in their usual order. */
export function stand(hunter: T.Group) { for (const s of [-1, 1]) { const hip = hunter.children[0].getObjectByName('hip' + s)!; if (hip.rotation.order !== 'XYZ') { hip.rotation.order = 'XYZ'; hip.rotation.y = 0; hip.rotation.z = 0; } } }
