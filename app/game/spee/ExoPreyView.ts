import * as T from 'three';
import {bend, poses, type Pose} from './ExoBannedView';
import {animateHunter} from './models';
import {bear, human, muzzle, type HumanLook} from './humanPrey';
import {dressHuman, wearPose, type HumanSkin} from './humanSkin';
import {unmask, yautja} from './yautjaHunter';
import {descendingPrey} from './reserveFlight';
import {kinAt} from './exoReserveSession';
import {inPlay, preyOf, type Prey} from './reservePrey';
import type {ReserveScene} from './exoReserveSession';
import type {ExoPoint} from './exoTerrain';
import type {ExoVision} from './exoVision';

const {damp, lerp, clamp} = T.MathUtils, STEPS = 90, HEAT = new T.Color(1, .42, .1);
export type PreyFrame = {dt: number; time: number; at: (p: ExoPoint) => T.Vector3; yaw: (p: ExoPoint, heading: number) => number; feet: T.Vector3; camera: T.Camera; vision: ExoVision; places: Map<string, T.Vector3>};
type Body = {group: T.Group; mats: T.MeshStandardMaterial[]; now: Pose; spot?: T.Vector3; gait: number; aim: number; low: number; laid: number; kick: number; bonds: T.Object3D; round: number};
const glow = (color: number, opacity: number) => new T.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false, blending: T.AdditiveBlending});
/** On their back, arms open: what is left after a shock. */
const DOWN: Pose = {...poses.fallen, rx: .5, rz: .9, re: .8, lx: .3, lz: -.7, le: .9, hr: .5, kr: -.9, hl: .1, kl: -.3};
const CHUTE: Pose = {...poses.rest, lean:.04,rx:2.41,rz:.33,re:.68,lx:2.41,lz:-.33,le:.68,hr:.54,kr:-.71,hl:.61,kl:-.86};
/** On both knees, wrists behind the back. */
const BOUND: Pose = {...poses.yield, lean: -.16, head: -.3, rx: -.55, ry: .5, rz: .12, re: .9, lx: -.55, ly: -.5, lz: -.12, le: .9};
const SEARCH: Pose = {...poses.rest, lean: -.12, hr: .1, kr: -.24, hl: .28, kl: -.34};
/** One knee on the ground, at the beacon. */
const CALL: Pose = {...poses.care, lean: -.12, head: .1};

/** Hung forward from the post, both arms dragged back around it. */
const HUNG: Pose = {...poses.rest, lean: -.42, head: -.12, rx: -.75, ry: .1, rz: .95, re: .12, lx: -.7, ly: -.1, lz: -1.05, le: .1, hr: -.12, kr: -.42, hl: .1, kl: -.5};
/** Grass lies flat under who has fallen, so that nobody is lost in it. */
export const lying = ({hunt, country}: ReserveScene) => hunt.prey.filter(p => p.mode === 'stunned' || p.mode === 'taken' || p.mode === 'dead').map(p => ({...country.point(p.x, p.z), clear: 1.5}));
/** The people of a reserve: bodies, shots, footprints. */
export class ExoPreyView {
  readonly root = new T.Group();
  private readonly bodies = new Map<string, Body>();
  private readonly prints = new T.InstancedMesh(sole(), new T.MeshBasicMaterial({color: 0x0b0906, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}), STEPS);
  private readonly rounds = Array.from({length: 6}, () => new T.Mesh(new T.CylinderGeometry(.012, .02, 1, 5, 1, true).rotateX(Math.PI / 2), glow(0xffd9a0, .8)));
  private readonly flash = Array.from({length: 4}, () => { const g = new T.Group(); g.add(new T.Mesh(new T.ConeGeometry(.07, .34, 9, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -.17), glow(0xffb04a, .85)), new T.Mesh(new T.SphereGeometry(.055, 10, 8), glow(0xfff0c8, 1))); return g; });
  private kin?: {group: T.Group; bonds: T.Object3D; now: Pose};
  constructor() { this.prints.frustumCulled = false; this.prints.renderOrder = 1; this.root.add(this.prints, ...this.rounds, ...this.flash); this.root.visible = false; }

  private body(p: Prey) {
    const had = this.bodies.get(p.id); if (had) return had;
    const who = preyOf(p.id), group = human(who.look as HumanLook, 1.7 + (p.id.length % 5) * .025), mats = new Set<T.MeshStandardMaterial>(), bonds = new T.Mesh(new T.TorusGeometry(.075, .012, 7, 18), new T.MeshStandardMaterial({color: 0x9c5a2c, metalness: .7, roughness: .4, emissive: 0xff3a10, emissiveIntensity: .8}));
    group.traverse(o => { if (o instanceof T.Mesh) mats.add(o.material as T.MeshStandardMaterial); }); bonds.position.set(0, .02, .2); bonds.rotation.x = 1.2; group.children[0].add(bonds);
    const b: Body = {group, mats: [...mats], now: {...poses.rest}, gait: p.n, aim: 0, low: 1, laid: 0, kick: 0, bonds, round: -1}; this.bodies.set(p.id, b); this.root.add(group);
    void dressHuman(group, p.id, skin => { b.mats.forEach(m => m.dispose()); b.mats = skin.mats; }); return b;
  }
  update(scene: ReserveScene | null | undefined, v: PreyFrame) {
    this.root.visible = !!scene;
    if (!scene) { if (this.bodies.size) { for (const [id, b] of this.bodies) { b.group.removeFromParent(); b.mats.forEach(m => m.dispose()); v.places.delete('proie/' + id); } this.bodies.clear(); } this.loose(); return; }
    const {hunt: h, country: k} = scene, here = (x: number, z: number) => v.at(k.point(x, z)), tick = h.tick + h.units; let fired = 0;
    for (const p of h.prey) {
      const b = this.body(p), at = k.point(p.x, p.z), to = v.at(at), {group} = b, trunk = group.children[0], near = !!b.spot && b.spot.distanceTo(to) < 6;
      const flight = scene.fall && descendingPrey(scene.fall.tick, p.n);
      const aloft = flight && flight.landed < 0;
      if (aloft) to.y += flight.high;
      group.visible = !(flight && flight.since < 0) && p.mode !== 'gone' && to.distanceTo(v.feet) < 420; if (!group.visible) { b.spot = undefined; v.places.delete('proie/' + p.id); continue; }
      if (near && !aloft) b.spot!.lerp(to, 1 - Math.exp(-v.dt * 20)); else b.spot = to.clone();
      const turned = -v.yaw(at, p.heading), was = near ? group.rotation.y : turned, down = p.mode === 'stunned' || p.mode === 'dead', moving = p.pace > .5 && (p.mode === 'run' || p.mode === 'hold');
      group.position.copy(b.spot!); group.rotation.set(0, was + Math.atan2(Math.sin(turned - was), Math.cos(turned - was)) * (1 - Math.exp(-v.dt * 10)), 0);
      b.gait += v.dt * clamp(p.pace / 4.2, .5, 1.55); animateHunter(group, moving ? b.gait : v.time + p.n, moving, false);
      const goal = aloft ? CHUTE : down ? DOWN : p.mode === 'taken' ? BOUND : p.mode === 'aim' ? poses.aim : p.mode === 'board' ? CALL : SEARCH, f = 1 - Math.exp(-v.dt * (down ? 9 : 7));
      for (const key of Object.keys(goal) as (keyof Pose)[]) b.now[key] = lerp(b.now[key], goal[key], f);
      if (!moving) bend(trunk, b.now, 0, v.time + p.n);
      const armed = !aloft && h.order.armed && !down && p.mode !== 'taken' && p.mode !== 'board', gun = group.userData.gun as T.Group; gun.visible = armed;
      b.aim = damp(b.aim, Number(p.mode === 'aim'), 8, v.dt); b.low = damp(b.low, Number(!moving), 5, v.dt); b.kick = damp(b.kick, 0, 14, v.dt);
      if (p.mode === 'aim' && p.round !== b.round) { if (p.round > 0) b.kick = 1; b.round = p.round; } else if (p.mode !== 'aim') b.round = 0;
      const skin = group.userData.skin as HumanSkin | undefined; if (armed) { if (!skin) bear(group, b.aim, b.low, b.kick); if (b.aim > .5) trunk.rotation.y = 0; }
      wearPose(group, v.camera.position.distanceTo(b.spot!), armed, b.aim, b.kick, v.time + p.n);
      b.laid = damp(b.laid, Number(down), 6, v.dt); if (b.laid > .01) { group.rotateX(b.laid * 1.5); group.position.y += .13 * b.laid; }
      b.bonds.visible = p.mode === 'taken'; group.updateWorldMatrix(true, true);
      // A warm body glows through the mask; the dead cool down.
      const warm = v.vision === 'heat' ? p.mode === 'dead' ? .25 : 1.15 : 0; for (const m of b.mats) { m.emissive.copy(HEAT); m.emissiveIntensity = warm; }
      const last = h.shots.filter(s => (s as {id?: string}).id === p.id && tick - s.since < 3).pop(), spark = this.flash[fired];
      if (last && spark) { b.kick = 1; fired++; spark.visible = true; if (skin) skin.muzzle.getWorldPosition(spark.position); else muzzle(group, spark.position); spark.quaternion.setFromUnitVectors(new T.Vector3(0, 0, -1), here(last.to.x, last.to.z).setY(b.spot!.y + 1.2).sub(spark.position).normalize()); spark.scale.setScalar(.7 + .6 * Math.abs(Math.sin(tick * 7.3))); }
      if (inPlay(p) || p.mode === 'dead') v.places.set('proie/' + p.id, b.spot!); else v.places.delete('proie/' + p.id);
    }
    this.flash.forEach((s, i) => { if (i >= fired) s.visible = false; });
    this.rounds.forEach((m, i) => {
      const s = h.shots[i]; m.visible = !!s; if (!s) return; const a = here(s.from.x, s.from.z), c = here(s.to.x, s.to.z); a.y += 1.42; c.y += 1.15; const t = clamp((tick - s.since) / Math.max(1, s.until - s.since), 0, 1), l = Math.min(5, a.distanceTo(c));
      m.position.lerpVectors(a, c, t); m.lookAt(c); m.scale.set(1, 1, l);
    });
    this.step(scene, v, here); this.captive(scene, v, here);
  }
  private loose() { this.kin?.group.removeFromParent(); this.kin = undefined; }
  /** The captive of the camp: bare-faced, wrists strapped behind the post; once free, on their feet, one arm towards the prey. */
  private captive({kin, country: k}: ReserveScene, v: PreyFrame, here: (x: number, z: number) => T.Vector3) {
    const spot = kin && kinAt(k), to = spot && here(spot.x, spot.z); if (!kin || !spot || !to || to.distanceTo(v.feet) > 260) { if (this.kin) this.kin.group.visible = false; return; }
    if (!this.kin) {
      const group = yautja('jungle'), leather = new T.MeshStandardMaterial({color: 0x5a2f1a, roughness: .92}), bonds: T.Object3D[] = []; unmask(group, 1);
      for (const s of [1, -1]) { const wrap = new T.Group(), arm = group.getObjectByName('elbow' + s)!; for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.TorusGeometry(.066 - .0016 * i, .0125, 6, 16).rotateX(Math.PI / 2 + .12 * Math.sin(i * 2.3)), leather); m.position.y = -.1 - i * .024; wrap.add(m); } const strap = new T.Mesh(new T.CylinderGeometry(.016, .02, .7, 6), leather); strap.position.set(-.14 * s, -.3, .28); strap.rotation.set(-1.15, 0, .5 * s); wrap.add(strap); arm.add(wrap); bonds.push(wrap); }
      group.userData.bonds = bonds; this.root.add(group); this.kin = {group, bonds: bonds[0], now: {...HUNG}};
    }
    const {group, now} = this.kin, free = kin.freed !== null, goal = !free ? HUNG : kin.freed! < 2 ? poses.spent : kin.freed! < 9 ? {...poses.rest, rx: 1.45, rz: .12, re: .08, head: .05} : poses.rest, f = 1 - Math.exp(-v.dt * 3.2);
    for (const key of Object.keys(goal) as (keyof Pose)[]) now[key] = lerp(now[key], goal[key], f);
    group.visible = true; group.position.copy(to); group.rotation.set(0, -v.yaw(k.point(spot.x, spot.z), spot.heading), 0); animateHunter(group, v.time, false, false); bend(group.children[0], now, 0, v.time * (free ? 1 : 1.7));
    for (const b of group.userData.bonds as T.Object3D[]) b.visible = !free;
  }
  /** Footprints near the hunter: dark hollows for the eye, warm ones for the mask while they are fresh. */
  private step({hunt: h, country: k}: ReserveScene, v: PreyFrame, here: (x: number, z: number) => T.Vector3) {
    let n = 0; const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), tint = new T.Color(), one = new T.Vector3(1, 1, 1), heat = v.vision === 'heat';
    for (let i = h.tracks.length - 1; i >= 0 && n < STEPS - 1; i--) {
      const t = h.tracks[i], p = here(t.x, t.z); if (p.distanceToSquared(v.feet) > 1600) continue; const yaw = -v.yaw(k.point(t.x, t.z), t.heading), age = (h.tick - t.tick) / 40;
      q.setFromAxisAngle(up, yaw); tint.setRGB(1, 1, 1); if (heat) tint.setRGB(60 * Math.exp(-age / 25), 22 * Math.exp(-age / 18), 3);
      for (const s of [-1, 1]) { const o = new T.Vector3(s * .13, .012, s * .36).applyQuaternion(q).add(p); this.prints.setMatrixAt(n, m.compose(o, q, one)); this.prints.setColorAt(n++, tint); }
    }
    this.prints.count = n; this.prints.instanceMatrix.needsUpdate = true; if (this.prints.instanceColor) this.prints.instanceColor.needsUpdate = true;
  }
  dispose() { for (const b of this.bodies.values()) b.mats.forEach(m => m.dispose()); this.root.traverse(o => { if (o instanceof T.Mesh && !o.userData.shared) { o.geometry.dispose(); (o.material as T.Material).dispose(); } }); this.root.removeFromParent(); }
}
/** A boot sole flat on the ground, heel and ball. */
function sole() {
  const s = new T.Shape(); s.moveTo(-.045, .14); s.bezierCurveTo(-.05, .2, .05, .2, .05, .12); s.bezierCurveTo(.05, .05, .034, .03, .034, .0); s.lineTo(.036, -.1); s.bezierCurveTo(.03, -.14, -.03, -.14, -.034, -.1); s.lineTo(-.032, 0); s.bezierCurveTo(-.034, .05, -.045, .08, -.045, .14);
  return new T.ShapeGeometry(s, 5).rotateX(-Math.PI / 2);
}
