import * as T from 'three';
import {bannedLaser, bannedTuning, type BannedFoe} from './exoBanned';
import {glyph, gauntletModel} from './ExoTechModels';
import {launcherModel} from './ExoLauncherModels';
import {warArm} from './warArms';
import {weaponModel, wristModel} from './ExoArsenalModels';
import {extend} from './yautjaMechanics';
import {ARENA_RIVALS} from './exoArena';
import {entryPoses} from './arenaGestures';
import {stand} from './ExoMountView';
import {animateHunter} from './models';
import {become, hold, masks, roar, unmask, yautja} from './yautjaHunter';
import type {BannedScene} from './exoBannedSession';
import type {ExoVision} from './exoVision';
import type {ExoPoint} from './exoTerrain';

const {end, care} = bannedTuning, {smoothstep, damp, lerp, clamp} = T.MathUtils;
const THIGH = .45, SHIN = .44, ANKLE = .075;
/** Weapons that go with each body. */
const poles = new Map(ARENA_RIVALS.flatMap(r => r.pole ? [[r.id, r.pole] as const] : []));
const arms: Record<string, [wrist: string, caster: string]> = {
  exile: ['exile', 'arena-caster'], berserker: ['scimitar', 'rail-caster'], falconer: ['tracker', 'forest-caster'], tracker: ['tracker', 'forest-caster'],
  ...Object.fromEntries(ARENA_RIVALS.map(r => [r.id, [r.wrist, 'arena-caster']])),
  war: ['serrated', 'jungle-caster'], scythes: ['exile', 'temple-caster'], brother: ['envoy', 'arena-caster'], fugitive: ['elder', 'round-caster'], castle: ['samurai', 'jungle-caster'],
};
/** Angles of the whole body: trunk, right arm, left arm, then thigh and knee of each side. */
const REST = {lean: 0, twist: 0, roll: 0, rx: 0, ry: 0, rz: .21, re: .22, lx: 0, ly: 0, lz: -.21, le: .22, hr: 0, kr: 0, hl: 0, kl: 0, head: 0};
export type Pose = typeof REST;
const pose = (p: Partial<Pose>): Pose => ({...REST, ...p});
const GUARD = pose({lean: -.2, rx: .95, rz: .35, re: 1.15, lx: 1.05, ly: -.25, lz: -.2, le: 1.2, hr: .1, kr: -.45, hl: .62, kl: -.62});
export const poses = {
  rest: REST, guard: GUARD,
  aim: pose({lean: -.1, twist: .22, rx: .25, re: .55, lx: .3, le: .7, hr: -.16, kr: -.2, hl: .42, kl: -.5}),
  back1: {...GUARD, lean: -.05, twist: -.55, rx: 1.75, ry: -.7, rz: .55, re: 1.35, hl: .85, kl: -.7, hr: -.25, kr: -.35},
  cut1: {...GUARD, lean: -.42, twist: .7, rx: 1.35, ry: .85, rz: .05, re: .12, hl: .2, kl: -.3, hr: .95, kr: -.8},
  back2: {...GUARD, lean: -.05, twist: .55, lx: 1.75, ly: .7, lz: -.55, le: 1.35, hr: .85, kr: -.7, hl: -.25, kl: -.35},
  cut2: {...GUARD, lean: -.42, twist: -.7, lx: 1.35, ly: -.85, lz: -.05, le: .12, hr: .2, kr: -.3, hl: .95, kl: -.8},
  spent: {...GUARD, lean: -.55, head: -.2, rx: .55, rz: .3, re: .35, lx: .6, lz: -.3, le: .5},
  reel: pose({lean: .3, head: .25, roll: .12, rx: .5, rz: 1.05, re: .7, lx: .35, lz: -1.1, le: .6, hr: -.35, kr: -.4, hl: .3, kl: -.2}),
  care: pose({lean: -.3, head: -.3, rx: 1.1, ry: -.45, rz: .1, re: 1.4, lx: 1.05, ly: .5, lz: -.2, le: 1.25, hr: 1.42, kr: -1.5, hl: -.05, kl: -1.5}),
  oath: pose({lean: .14, head: .3, rx: .35, rz: 1.15, re: .5, lx: .35, lz: -1.15, le: .5, hr: -.2, kr: -.15, hl: .22, kl: -.2}),
  /** On both knees, the lid of the bracelet up, the other hand at the keys. */
  count: pose({lean: -.28, head: -.35, rx: .95, ry: .65, rz: 0, re: 1.55, lx: .7, ly: -.65, lz: -.1, le: 1.5, hr: .12, kr: -1.62, hl: .12, kl: -1.62}),
  yield: pose({lean: .06, head: .34, rx: .1, rz: .32, re: .3, lx: .1, lz: -.32, le: .3, hr: .1, kr: -1.6, hl: .1, kl: -1.6}),
  fallen: pose({rx: .3, rz: 1.1, re: .5, lx: .1, lz: -.8, le: .3, hr: .35, kr: -.7, hl: .05, kl: -.15, head: .1}),
};
export function combatPose(s: BannedFoe): Pose {
  const second = s.blow % 2 === 1;
  switch (s.mode) {
    case 'aim': return poses.aim;
    case 'circle': case 'close': return poses.guard;
    case 'tell': return second ? poses.back2 : poses.back1;
    case 'strike': return second ? poses.cut2 : poses.cut1;
    case 'recover': return poses.spent;
    case 'reel': return poses.reel;
    case 'care': return s.tick - s.since < care.ticks * .55 ? poses.rest : poses.care;
    case 'swear': return s.gesture ? {...REST, ...entryPoses[s.gesture]} : poses.oath;
    case 'down': return s.torn ? poses.fallen : s.oath === 'sworn' || s.lawful ? poses.yield : poses.count;
    case 'dead': case 'spent': return s.freed ? poses.yield : poses.fallen;
    default: return poses.rest;
  }
}
const turn0 = new T.Quaternion(), turn1 = new T.Quaternion(), tilt0 = new T.Euler();
const glow = (color: number, opacity = 1) => new T.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false, blending: T.AdditiveBlending});
const free = (o: T.Object3D) => { o.removeFromParent(); o.traverse(m => { if (m instanceof T.Mesh) { if (!m.userData.shared) m.geometry.dispose(); (m.material as T.Material).dispose(); } }); };

export type BannedFrame = {
  dt: number; time: number; at: (p: ExoPoint) => T.Vector3; yaw: (p: ExoPoint, heading: number) => number; feet: T.Vector3; camera: T.PerspectiveCamera; first: boolean; vision: ExoVision;
  /** Receives where they stand, so that blood and sparks find them. */
  places: Map<string, T.Vector3>;
};

/** Sets the whole body. Bent legs lower it: the lowest boot or knee stays on the ground. */
export function bend(trunk: T.Object3D, p: Pose, step: number, time: number) {
  const part = (n: string) => trunk.getObjectByName(n)!, breath = .02 * Math.sin(time * 2.4);
  let high = 0;
  for (const [side, h, k] of [['1', p.hr + step, p.kr], ['-1', p.hl - step, p.kl]] as const) {
    part('hip' + side).rotation.x = h - p.lean; part('knee' + side).rotation.x = k; part('ankle' + side).rotation.x = h + k < -1.2 ? -1.3 : Math.max(-1, -(h + k)); // on the knees the toes trail behind
    const knee = THIGH * Math.cos(h); high = Math.max(high, knee + Math.max(0, SHIN * Math.cos(h + k)) + ANKLE, knee + .07);
  }
  trunk.position.y = high; trunk.rotation.set(p.lean + breath, p.twist, p.roll);
  part('shoulder1').rotation.set(p.rx + breath, p.ry, p.rz); part('elbow1').rotation.x = p.re; part('shoulder-1').rotation.set(p.lx + breath, p.ly, p.lz); part('elbow-1').rotation.x = p.le;
  part('planet-neck').rotation.set(p.head - p.lean * .6, -p.twist * .7, 0);
}

/** The banished hunter: the same bodies as the player, with a will of their own. */
export class ExoBannedView {
  readonly root = new T.Group();
  private body?: T.Group;
  private gear: T.Object3D[] = [];
  private readonly beams = [0, 1, 2].map(() => new T.Mesh(new T.CylinderGeometry(3.2, 1, 1, 5, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2), glow(0xff1608, .62)));
  private readonly dots = [0, 1, 2].map(() => new T.Mesh(new T.SphereGeometry(.022, 8, 6), glow(0xff3a20)));
  private readonly bolts = [0, 1].map(() => { const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(.13, 14, 10), glow(0xe8fbff)), new T.Mesh(new T.SphereGeometry(.3, 14, 10).scale(1, 1, 2.6), glow(0x3f9dff, .5))); return g; });
  private readonly lid = gauntletModel();
  private now: Pose = {...REST};
  private spot?: T.Vector3;
  private bare = 0;
  private laid = 0;
  private gait = 0;
  private edge = 0;
  private shaft = 0;
  private mode = '';
  private pitch = 1.45;

  /** `key`: the name under which blood and sparks find this one. */
  constructor(private readonly key = 'banni') { this.root.add(...this.beams, ...this.dots, ...this.bolts); this.root.visible = false; }

  private wear(look: string) {
    const [wrist, caster] = arms[look] ?? arms[look.startsWith('war-') ? 'war' : 'exile'];
    if (!this.body) { this.body = yautja(look); this.root.add(this.body); }
    else if (!become(this.body, look)) return;
    this.gear.forEach(free); this.gear = [];
    const trunk = this.body.children[0], put = (to: string | null, m: T.Object3D) => { (to ? trunk.getObjectByName(to)! : trunk).add(m); this.gear.push(m); };
    for (const s of [1, -1]) { const m = wristModel(wrist); m.position.set(.06 * s, -.13, -.1); m.rotation.set(-Math.PI / 2, 0, 0); m.scale.set(1.5 * s, 1.35, 1.22); m.name = 'blades'; put('elbow' + s, m); }
    const pole = poles.get(look); if (pole) { const m = weaponModel(pole); m.position.set(0, -.36, -.03); m.rotation.set(-.62, 0, 0); m.scale.setScalar(1.15); m.name = 'pole'; put('elbow1', m); }
    // Those of the war parties carry what they carry at the siege.
    const war = look === 'war-lancer' ? 'lance' : look === 'war-stick' ? 'stick' : look === 'war-shield' ? 'shield' : null;
    if (war) { const m = warArm(war); m.name = 'war-' + war; m.position.set(0, war === 'shield' ? -.2 : -.41, war === 'shield' ? -.1 : -.03); put(war === 'shield' ? 'elbow-1' : 'elbow1', m); }
    const gun = launcherModel(caster); gun.name = 'gun'; gun.position.set(-.25, .7, .06); gun.scale.setScalar(1.15); put(null, gun);
    trunk.getObjectByName('elbow-1')!.add(this.lid); this.lid.position.set(-.02, -.25, -.085); this.lid.rotation.set(-Math.PI / 2, 0, 0); this.lid.scale.setScalar(1.25);
    this.body.userData.cloaked = undefined; this.bare = 0;
  }

  update(scene: BannedScene | null | undefined, v: BannedFrame) {
    this.root.visible = !!scene; if (!scene) { this.spot = undefined; this.mode = ''; v.places.delete(this.key); return; }
    const {foe: s} = scene, {dt} = v;
    this.wear(s.look); const body = this.body!, trunk = body.children[0] as T.Group, to = v.at(s.at), near = !!this.spot && this.spot.distanceTo(to) < 6;
    // The rules move in steps: the body glides between them.
    if (near) this.spot!.lerp(to, 1 - Math.exp(-dt * 22)); else this.spot = to.clone();
    const spot = this.spot!, turned = v.yaw(s.at, s.heading);
    body.position.copy(spot); const was = near ? body.rotation.y : -turned; body.rotation.set(0, was + Math.atan2(Math.sin(-turned - was), Math.cos(-turned - was)) * (1 - Math.exp(-dt * 12)), 0);
    if (this.mode !== s.mode) { if (s.mode === 'swear' && (!s.gesture || s.gesture === 'roar') || s.mode === 'down' && s.oath !== 'sworn' && !s.lawful) roar(body); this.mode = s.mode; }

    const strolling = s.pace > .3 && (!!s.leaving || s.mode === 'close'), running = s.pace > 1.2 || strolling, steps = s.mode === 'shadow' || s.mode === 'close' || s.mode === 'care', moving = running && steps;
    this.gait += dt * clamp(s.pace / 4.4, .5, 1.7);
    // Their own mask reads the same veil: only the sight of currents undoes it.
    const veiled = s.veiled && v.vision !== 'current';
    animateHunter(body, moving || running ? this.gait : v.time, moving, veiled, s.pace); stand(body);
    const goal = combatPose(s), quick = s.mode === 'strike' ? 34 : s.mode === 'reel' ? 20 : 11, k = 1 - Math.exp(-dt * quick);
    for (const key of Object.keys(REST) as (keyof Pose)[]) this.now[key] = lerp(this.now[key], goal[key], k);
    if (!moving) bend(trunk, this.now, running ? Math.sin(this.gait * 9) * .22 : 0, v.time);
    else if (s.mode === 'close' && s.leaving === undefined && s.since) for (const [side, x, e] of [['1', this.now.rx, this.now.re], ['-1', this.now.lx, this.now.le]] as const) { trunk.getObjectByName('shoulder' + side)!.rotation.x += x * .55; trunk.getObjectByName('elbow' + side)!.rotation.x = e; }
    const down = s.mode === 'dead' && !s.freed || s.mode === 'spent' || s.mode === 'down' && s.torn;
    this.laid = damp(this.laid, Number(down), 5, dt);
    if (this.laid > .01) { body.rotateX(this.laid * 1.5); body.position.y += .16 * this.laid; }
    // Under oath the mask leaves the face; after the duel it goes with the winner.
    const off = s.oath === 'sworn' && s.mode !== 'dead' && !s.masked; this.bare = damp(this.bare, Number(off), s.mode === 'swear' ? 2.6 : 6, dt);
    if (masks(body)) unmask(body, this.bare);
    const plate = trunk.getObjectByName('planet-faceplate'); if (plate) plate.visible = s.mode !== 'dead';
    for (const side of [1, -1] as const) hold(body, side, s.mode !== 'down' && s.mode !== 'dead' && s.mode !== 'swear');
    const gun = this.gear.find(g => g.name === 'gun'); if (gun) { gun.visible = !s.wrecked && s.oath !== 'sworn'; gun.rotation.x = damp(gun.rotation.x, s.mode === 'aim' ? .02 * Math.sin(v.time * 9) : 1.05, 7, dt); }
    // Steel comes out for a fight and goes home after it.
    const armed = s.mode === 'tell' || s.mode === 'strike' || s.mode === 'circle' || s.mode === 'reel' || s.mode === 'aim' || s.mode === 'close' && s.leaving === undefined, home = s.mode === 'shadow' || !!s.leaving || s.mode === 'swear' || s.mode === 'care';
    this.edge = clamp(this.edge + dt * (armed ? 5.9 : home ? -3.8 : 0), 0, 1); this.shaft = clamp(this.shaft + dt * (armed || s.mode === 'close' ? 2.6 : home ? -2.2 : 0), 0, 1);
    for (const g of this.gear) if (g.name === 'blades') extend(g, this.edge); else if (g.name === 'pole') extend(g, this.shaft);
    this.gear.forEach(g => { if (g.name !== 'gun') g.visible = !veiled && s.mode !== 'down' && s.mode !== 'dead' && s.mode !== 'spent'; });
    this.count(s);
    body.updateWorldMatrix(true, true);
    // A shaft stands at rest and lies flat in a fight; a shield faces ahead whatever the arm does.
    const kept = this.gear.find(g => g.name.startsWith('war-')); if (kept) {
      const shield = kept.name === 'war-shield', out = s.mode === 'tell' || s.mode === 'strike' || s.mode === 'circle' || s.mode === 'aim'; this.pitch = damp(this.pitch, shield ? 0 : out ? .06 : 1.45, 12, dt);
      kept.parent!.getWorldQuaternion(turn0); kept.quaternion.copy(turn0.invert()).multiply(turn1.setFromEuler(tilt0.set(this.pitch, body.rotation.y, 0, 'YXZ'))); kept.updateMatrixWorld(true);
    }
    this.light(s, scene.tick, v, body);
    v.places.set(this.key, spot);
  }
  /** Four windows of signs that go out one after the other. */
  private count(s: BannedFoe) {
    const on = s.mode === 'down' && s.oath !== 'sworn' && !s.lawful && !s.torn; this.lid.visible = on; if (!on) return;
    const {lid, signs} = this.lid.userData as {lid: T.Group; signs: T.Mesh[]}, left = (s.until - s.tick) / end.countTicks;
    lid.rotation.z = 1.9; signs.forEach((m, i) => { m.userData.shared = true; m.geometry = glyph(Math.floor((s.until - s.tick) / (6 + i * 9)) + i * 3); m.visible = left > i / 4; });
  }
  private light(s: BannedFoe, tick: number, v: BannedFrame, body: T.Group) {
    const aimed = bannedLaser(s), eye = body.localToWorld(new T.Vector3(-.12, 1.86, -.16)), chest = v.feet.clone().setY(v.feet.y + (v.first ? 1.28 : 1.3)), way = chest.clone().sub(eye).normalize(), side = new T.Vector3(way.z, 0, -way.x).normalize(), settle = 1 - smoothstep(tick - s.since, 8, 34);
    for (let i = 0; i < 3; i++) {
      const beam = this.beams[i], dot = this.dots[i], a = i * Math.PI * 2 / 3 + Math.PI / 2 + settle * 2; beam.visible = dot.visible = aimed; if (!aimed) continue;
      const to = chest.clone().addScaledVector(side, Math.cos(a) * (.045 + settle * .5)).setY(chest.y + Math.sin(a) * (.045 + settle * .3)).addScaledVector(way, v.first ? -.35 : -.24), from = eye.clone().addScaledVector(side, (i - 1) * .02);
      beam.position.copy(from); beam.lookAt(to); beam.scale.set(.004, .004, from.distanceTo(to)); dot.position.copy(to);
    }
    this.bolts.forEach((g, i) => {
      const b = s.bolts[i]; g.visible = !!b; if (!b) return;
      const from = v.at(b.from), to = v.at(b.to), k = clamp((tick - b.since) / Math.max(1, b.until - b.since), 0, 1); from.y += 1.75 * body.scale.y; to.y += 1.1;
      g.position.lerpVectors(from, to, k); g.lookAt(to); g.scale.setScalar(.9 + .2 * Math.sin(v.time * 60));
    });
  }
  dispose() { this.gear.forEach(free); free(this.lid); if (this.body) free(this.body); free(this.root); }
}
