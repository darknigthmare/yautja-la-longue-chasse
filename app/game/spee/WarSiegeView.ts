import * as T from 'three';
import {bend, poses, type Pose} from './ExoBannedView';
import {wristModel} from './ExoArsenalModels';
import {extend} from './yautjaMechanics';
import {launcherModel} from './ExoLauncherModels';
import {animateHunter} from './models';
import {Slim} from './Slim';
import {warArm} from './warArms';
import {WarField, warLight} from './WarField';
import {warBlocked, warTuning as tuning, type WarCue, type WarFigure, type WarLook, type WarSiegeSession} from './warSiege';
import {siegeScanFreshV1} from '../systems/clanWarSiegeV1';
import {hold, roar, yautja} from './yautjaHunter';

const looks: Record<WarLook, string> = {lancer: 'war-lancer', shield: 'war-shield', stick: 'war-stick', youth: 'war-youth', wave: 'war-rival', guard: 'war-warden', unarmed: 'war-unarmed'};
const pose = (p: Partial<Pose>): Pose => ({...poses.rest, ...p}), {damp, lerp, clamp} = T.MathUtils, turnTo = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** Gestures that belong to one weapon. */
const own = {
  spearUp: pose({rx: .5, rz: .3, re: 1.15}), spearGuard: pose({lean: -.18, twist: -.35, rx: .35, rz: .45, re: 1.2, lx: 1.15, lz: -.05, le: .7, hr: -.2, kr: -.35, hl: .6, kl: -.6}),
  spearBack: pose({lean: -.08, twist: -.7, rx: -.35, rz: .5, re: 1.5, lx: 1.2, le: .6, hr: -.35, kr: -.4, hl: .6, kl: -.65}), spearOut: pose({lean: -.45, twist: .35, rx: 1.35, rz: .15, re: .25, lx: .9, le: .9, hr: -.6, kr: -.2, hl: .95, kl: -.85}),
  wall: pose({lean: -.2, lx: .95, lz: -.25, le: 1.25, rx: .3, re: 1.1, hr: -.25, kr: -.35, hl: .55, kl: -.6}), bash: pose({lean: -.42, twist: -.45, lx: 1.3, lz: -.15, le: .75, rx: .2, re: 1.2, hr: -.6, kr: -.2, hl: .95, kl: -.85}),
  rifle: pose({lean: -.06, rx: .45, rz: .35, re: 1.35, lx: .95, ly: .3, lz: 0, le: .95}), rifleAim: pose({lean: -.14, twist: -.3, rx: .95, rz: .5, re: 1.5, lx: 1.35, ly: .35, lz: 0, le: .65, hr: -.25, kr: -.3, hl: .45, kl: -.5}),
  open: pose({rx: .5, rz: .75, re: 1.5, lx: .5, lz: -.75, le: 1.5, head: -.12}),
};
type Kit = {right?: T.Object3D; trunk?: T.Object3D; hang?: T.Object3D};
type Actor = {body: T.Group; kit: Kit; look: WarLook; id: string; now: Pose; gait: number; pace: number; heading: number; laid: number; until: number; ending?: 'fallen' | 'yield'; fresh: boolean; pitch: number};
const spark = 420;

/** Bodies, lights and smoke of the siege. The session says where everybody stands; nothing here decides anything. */
export class WarSiegeView {
  readonly scene = new T.Scene();
  readonly camera = new T.PerspectiveCamera(62, 1, .08, 900);
  private readonly field = new WarField();
  private readonly sun = new T.DirectionalLight(0xffcfa0, 4.2);
  private readonly actors = new Map<string, Actor>();
  private readonly spare = new Map<WarLook, Actor[]>();
  private readonly slim = new Slim();
  private readonly hero: Actor;
  private readonly caster: T.Object3D;
  private readonly rings: T.InstancedMesh;
  private readonly ghosts: T.InstancedMesh;
  private readonly heads: T.InstancedMesh;
  private readonly bolts: T.InstancedMesh;
  private readonly dots: T.Mesh[];
  private readonly points: T.Points;
  private readonly grains = Array.from({length: spark}, () => ({life: 0, span: 1, v: new T.Vector3(), fall: 0, grow: 0}));
  private next = 0;
  private shake = 0;
  private flash = 0;
  private spared = 0;
  private flown = 0;
  private before = 0;
  private readonly flare = new T.PointLight(0x9fe8ff, 0, 26, 1.8);
  private readonly eye = new T.Vector3();
  private settled = false;
  readonly stats = {bodies: 0};
  private glow?: T.WebGLRenderTarget;

  constructor(private readonly hunter?: string, private readonly still = false) {
    const {scene} = this; scene.fog = new T.FogExp2(0x3d2c22, .0048); scene.add(this.field.root, new T.HemisphereLight(0xb9a596, 0x4a382c, 1.5), this.sun, this.sun.target, this.flare);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); Object.assign(this.sun.shadow.camera, {left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 190}); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .05;
    this.hero = this.make('lancer', hunter ?? 'jungle'); for (const o of [this.hero.kit.right!]) o.removeFromParent(); this.hero.kit = {};
    for (const s of [1, -1]) { const m = wristModel('serrated'); m.position.set(.06 * s, -.13, -.1); m.rotation.set(-Math.PI / 2, 0, 0); m.scale.set(1.5 * s, 1.35, 1.22); m.name = 'war-blade'; this.hero.body.getObjectByName('elbow' + s)!.add(m); }
    this.caster = launcherModel('jungle-caster'); this.caster.position.set(-.25, .7, .06); this.caster.scale.setScalar(1.15); this.hero.body.children[0].add(this.caster); scene.add(this.hero.body);
    const flat = (color: number, opacity: number) => new T.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false});
    this.rings = new T.InstancedMesh(new T.RingGeometry(.56, .66, 32).rotateX(-Math.PI / 2), Object.assign(flat(0xffffff, .75), {toneMapped: false}), 72);
    const cold = {color: 0x9fd3f0, transparent: true, opacity: .75, depthTest: false, depthWrite: false, fog: false, toneMapped: false};
    this.ghosts = new T.InstancedMesh(new T.CapsuleGeometry(.26, 1.05, 4, 10).translate(0, .8, 0), new T.MeshBasicMaterial(cold), 8); this.heads = new T.InstancedMesh(new T.SphereGeometry(.2, 12, 8).translate(0, 1.86, 0), new T.MeshBasicMaterial(cold), 8); this.ghosts.renderOrder = this.heads.renderOrder = 6;
    this.bolts = new T.InstancedMesh(new T.SphereGeometry(.15, 12, 8).scale(1, 1, 3.4), new T.MeshBasicMaterial({color: 0xffffff, toneMapped: false, fog: false, blending: T.AdditiveBlending, transparent: true, depthWrite: false}), 24);
    for (const m of [this.rings, this.ghosts, this.heads, this.bolts]) { m.frustumCulled = false; m.count = 0; scene.add(m); }
    this.dots = [0, 1, 2].map(() => { const m = new T.Mesh(new T.SphereGeometry(.035, 8, 6), new T.MeshBasicMaterial({color: 0xff3018, fog: false, toneMapped: false, depthTest: false, transparent: true})); m.renderOrder = 7; m.visible = false; scene.add(m); return m; });
    const g = new T.BufferGeometry(); for (const [n, k] of [['position', 3], ['color', 3], ['grain', 2]] as const) g.setAttribute(n, new T.BufferAttribute(new Float32Array(spark * k), k).setUsage(T.DynamicDrawUsage));
    this.points = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, vertexColors: true, uniforms: {tall: {value: 720}},
      vertexShader: 'attribute vec2 grain;varying vec4 k;uniform float tall;void main(){k=vec4(color,grain.y);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(grain.x*tall/max(.1,-p.z),tall*.7);}',
      fragmentShader: 'varying vec4 k;void main(){float r=length(gl_PointCoord-.5)*2.;float a=k.a*smoothstep(1.,.15,r);if(a<.004)discard;gl_FragColor=vec4(k.rgb,a);\n#include <colorspace_fragment>\n}'}));
    this.points.frustumCulled = false; scene.add(this.points);
  }

  private make(look: WarLook, id = looks[look]): Actor {
    const body = yautja(id), kit: Kit = {}, right = body.getObjectByName('elbow1')!, trunk = body.children[0];
    if (look === 'lancer' || look === 'stick') { kit.right = warArm(look === 'stick' ? 'stick' : 'lance'); kit.right.position.set(0, -.41, -.03); right.add(kit.right); }
    if (look === 'shield') { kit.trunk = warArm('shield'); kit.trunk.position.set(-.27, .3, -.6); trunk.add(kit.trunk); }
    if (look === 'youth') { kit.trunk = warArm('rifle'); trunk.add(kit.trunk); }
    if (look === 'wave') { kit.hang = warArm('disc'); kit.hang.position.set(0, -.44, -.03); right.add(kit.hang); }
    if (look === 'guard') { const m = warArm('claws'); m.position.set(0, 0, -.075); right.add(m); }
    if (look !== 'unarmed') { hold(body, 1, true); if (look === 'shield' || look === 'youth') hold(body, -1, true); }
    body.traverse(o => { if (o instanceof T.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
    return {body, kit, look, id: '', now: {...poses.rest}, gait: 0, pace: 0, heading: 0, laid: 0, until: 0, fresh: true, pitch: 1.5};
  }
  /** Bodies made ahead, so that a wave leaving the keep costs nothing. */
  ready(n: number) { for (const [look, many] of [['lancer', 4], ['shield', 4], ['stick', 3], ['youth', 4], ['wave', 9], ['guard', 3], ['unarmed', 5]] as const) while ((this.spare.get(look)?.length ?? 0) + [...this.actors.values()].filter(a => a.look === look).length < many) { if (!n--) return false; const a = this.make(look); this.spare.set(look, [...this.spare.get(look) ?? [], a]); } return true; }

  private goal(f: WarFigure | null, a: Actor, time: number): Pose {
    if (a.ending) return a.ending === 'yield' ? poses.yield : poses.fallen;
    if (!f) return poses.rest;
    const beat = (time * .9 + f.seed * .37) % 1, blow = beat < .38 ? 0 : beat < .58 ? 1 : 2, odd = Math.floor(time * .9 + f.seed * .37) % 2 === 1;
    const fight = f.mood === 'fight' || f.mood === 'sap', act = f.mood === 'tell' ? 0 : f.mood === 'strike' ? 1 : fight ? blow : -1;
    switch (f.look) {
      case 'unarmed': return own.open;
      case 'lancer': case 'stick': return act === 0 ? own.spearBack : act === 1 ? own.spearOut : act === 2 || f.mood === 'hold' ? own.spearGuard : own.spearUp;
      case 'shield': return act === 1 ? own.bash : act >= 0 || f.mood === 'hold' ? own.wall : own.wall;
      case 'youth': return act >= 0 || f.mood === 'shoot' ? own.rifleAim : own.rifle;
      default: return f.mood === 'shoot' ? poses.aim : act === 0 ? odd && f.look === 'guard' ? poses.back2 : poses.back1 : act === 1 ? odd && f.look === 'guard' ? poses.cut2 : poses.cut1 : act === 2 || f.mood === 'hold' ? poses.guard : poses.rest;
    }
  }
  private move(a: Actor, x: number, y: number, z: number, heading: number, cloaked: boolean, goal: Pose, dt: number, time: number, quick = 13) {
    const {body} = a, p = body.position;
    if (a.fresh || Math.hypot(p.x - x, p.z - z) > 9) { p.set(x, y, z); a.heading = heading; a.fresh = false; a.pace = 0; }
    const k = 1 - Math.exp(-dt * 9), px = p.x, pz = p.z; p.x += (x - p.x) * k; p.z += (z - p.z) * k; p.y = y;
    const step = dt > 0 ? Math.hypot(p.x - px, p.z - pz) / dt : 0; a.pace = damp(a.pace, step, 9, dt);
    const going = a.pace > .7, faced = going && !a.ending && a.pace > 1.6 && Math.hypot(x - p.x, z - p.z) > .25 && goal !== poses.back1 && a !== this.hero ? Math.atan2(x - p.x, -(z - p.z)) : heading;
    a.heading = turnTo(a.heading, faced, 1 - Math.exp(-dt * 10)); body.rotation.set(0, -a.heading, 0); a.gait += dt * clamp(a.pace / 5, .45, 1.5);
    animateHunter(body, going ? a.gait : time + a.heading, going, cloaked, a.pace);
    const g = 1 - Math.exp(-dt * quick); for (const n of Object.keys(goal) as (keyof Pose)[]) a.now[n] = lerp(a.now[n], goal[n], g);
    const trunk = body.children[0];
    if (!going) bend(trunk, a.now, 0, time + a.gait);
    else { // The legs run, the arms keep what they hold.
      const part = (n: string) => trunk.getObjectByName(n)!; part('shoulder1').rotation.set(a.now.rx, a.now.ry, a.now.rz); part('elbow1').rotation.x = a.now.re; part('shoulder-1').rotation.set(a.now.lx, a.now.ly, a.now.lz); part('elbow-1').rotation.x = a.now.le; }
    const {right, trunk: carried} = a.kit, wide = goal === own.spearOut || goal === own.spearBack || goal === own.spearGuard; a.pitch = damp(a.pitch, wide ? .06 : 1.45, 12, dt);
    if (right) { right.visible = !cloaked; body.updateWorldMatrix(true, true); right.parent!.getWorldQuaternion(q); right.quaternion.copy(q.invert()).multiply(q1.setFromEuler(e.set(a.pitch, -a.heading, 0, 'YXZ'))); }
    if (carried) { carried.visible = !cloaked && !a.ending; if (a.look === 'youth') { const up = goal === own.rifleAim; carried.position.set(lerp(carried.position.x, up ? .12 : .06, g), lerp(carried.position.y, up ? .56 : .3, g), lerp(carried.position.z, up ? -.34 : -.36, g)); carried.rotation.set(lerp(carried.rotation.x, up ? .14 : -.25, g), lerp(carried.rotation.y, up ? .3 : .75, g), 0); } else { const out = goal === own.bash ? -.8 : -.6; carried.position.z = lerp(carried.position.z, out, g); } }
    if (a.kit.hang) a.kit.hang.visible = !a.ending;
  }
  private crowd(w: WarSiegeSession, figures: WarFigure[], dt: number, time: number) {
    const here = new Set(figures.map(f => f.id));
    let mercy = w.state.honour.spared - this.spared; this.spared = w.state.honour.spared;
    for (const [id, a] of this.actors) if (!here.has(id) && !a.ending) {
      if (a.look === 'unarmed') { this.free(id, a); continue; }
      const foe = a.look === 'wave' || a.look === 'guard'; a.ending = foe && mercy-- > 0 ? 'yield' : 'fallen'; a.until = time + (a.ending === 'yield' ? 6 : 14); if (a.ending === 'yield') roar(a.body);
      // The name is free again for the next one.
      this.actors.delete(id); this.actors.set(id + '~' + time, a);
    }
    for (const f of figures) {
      let a = this.actors.get(f.id);
      if (!a) { a = this.spare.get(f.look)?.pop() ?? this.make(f.look); Object.assign(a, {id: f.id, ending: undefined, laid: 0, fresh: true}); a.body.rotation.x = 0; this.actors.set(f.id, a); this.scene.add(a.body); }
      this.move(a, f.x, f.y, f.z, f.heading, f.cloaked, this.goal(f, a, time), dt, time, f.mood === 'strike' || f.mood === 'fight' ? 20 : 12);
    }
    for (const [id, a] of this.actors) if (a.ending) {
      const p = a.body.position; this.move(a, p.x, p.y > 1 ? p.y : 0, p.z, a.heading, false, this.goal(null, a, time), dt, time, 7);
      if (a.ending === 'fallen') { a.laid = damp(a.laid, 1, 5, dt); a.body.rotateX(a.laid * 1.5); a.body.position.y += .16 * a.laid; }
      if (time > a.until) this.free(id, a);
    }
    this.stats.bodies = this.actors.size;
  }
  private free(id: string, a: Actor) { this.actors.delete(id); a.body.removeFromParent(); a.ending = undefined; const l = this.spare.get(a.look) ?? []; l.push(a); this.spare.set(a.look, l); }

  /** Dust, sparks and light. `heat` above 1 shines. */
  private puff(x: number, y: number, z: number, n: number, color: number, o: {speed?: number; size?: number; grow?: number; life?: number; fall?: number; up?: number; heat?: number; wide?: number}) {
    const g = this.points.geometry, at = g.getAttribute('position'), col = g.getAttribute('color'), gr = g.getAttribute('grain'), {speed = 2, size = .2, grow = 0, life = .6, fall = 0, up = .4, heat = 1, wide = .1} = o; k0.set(color).multiplyScalar(heat);
    for (let i = 0; i < n; i++) { const j = this.next = (this.next + 1) % spark, s = this.grains[j], a = Math.random() * 6.283, b = Math.random() * 2 - 1, r = Math.sqrt(1 - b * b);
      s.life = s.span = life * (.6 + .7 * Math.random()); s.fall = fall; s.grow = grow; s.v.set(r * Math.cos(a), b + up, r * Math.sin(a)).multiplyScalar(speed * (.3 + .9 * Math.random()));
      at.setXYZ(j, x + (Math.random() - .5) * wide, y + (Math.random() - .5) * wide * .7, z + (Math.random() - .5) * wide); col.setXYZ(j, k0.r, k0.g, k0.b); gr.setX(j, size * (.6 + .8 * Math.random())); }
  }
  private motes(dt: number) {
    const g = this.points.geometry, at = g.getAttribute('position'), gr = g.getAttribute('grain');
    this.grains.forEach((s, i) => { if (s.life <= 0) { gr.setY(i, 0); return; } s.life -= dt; s.v.y -= s.fall * dt; s.v.multiplyScalar(1 - Math.min(.9, dt * (s.grow ? 1.6 : .8))); at.setXYZ(i, at.getX(i) + s.v.x * dt, Math.max(.05, at.getY(i) + s.v.y * dt), at.getZ(i) + s.v.z * dt); gr.setX(i, gr.getX(i) + s.grow * dt); gr.setY(i, Math.max(0, s.life / s.span) * (s.grow ? .42 : 1)); });
    for (const n of ['position', 'color', 'grain']) g.getAttribute(n).needsUpdate = true;
  }
  cues(list: readonly WarCue[]) {
    for (const {type, x, y, z} of list) switch (type) {
      case 'hit': this.puff(x, y, z, 12, 0x9dff3a, {speed: 2.6, size: .06, life: .5, fall: 7, heat: 1.6}); this.puff(x, y, z, 5, 0xffd9a0, {speed: 4, size: .04, life: .22, heat: 2}); break;
      case 'barrier': this.puff(x, y, z, 14, 0xffb060, {speed: 4, size: .05, life: .3, fall: 6, heat: 2}); this.puff(x, y, z, 5, 0x6a5444, {speed: 1.2, size: .5, grow: .9, life: 1.1}); this.shake = Math.max(this.shake, .12); break;
      case 'breach': this.puff(x, 3, z, 46, 0x7a6452, {speed: 5, size: 1.7, grow: 2.6, life: 3.4, wide: 7}); this.puff(x, 3, z, 40, 0xffa050, {speed: 9, size: .1, life: .8, fall: 9, heat: 2, wide: 6}); this.shake = 1; break;
      case 'barrage': for (const s of [-2, 0, 2]) this.puff(x + s, 2 + Math.abs(s), z + 2.6, 26, 0x9fe8ff, {speed: 7, size: .3, life: .5, heat: 2.4}); this.puff(x, 3, z + 3, 26, 0x7a6452, {speed: 4, size: 1.4, grow: 2.2, life: 2.4, wide: 5}); this.flash = 1; this.flare.position.set(x, 5, z + 6); this.shake = Math.max(this.shake, .7); break;
      case 'plasma': this.flash = .5; this.flare.position.set(x, 2.4, z); break;
      case 'shot': this.puff(x, y, z, 6, 0xff8a40, {speed: 1.6, size: .16, life: .2, heat: 2}); break;
      case 'hurt': this.shake = Math.max(this.shake, .32); break;
      case 'guarded': this.shake = Math.max(this.shake, .08); break;
    }
  }
  private mark(w: WarSiegeSession, figures: WarFigure[]) {
    const picked = w.state.squads[w.picked].id; let n = 0, g = 0, b = 0; const {rings, ghosts, bolts, time} = {...this, time: w.time};
    // Green under the squad that listens, rust under the other clan: the two rings of the 2D siege.
    for (const f of figures) if (n < 72 && !f.y && (f.group === picked || f.side === 'foe')) { rings.setMatrixAt(n, m.makeTranslation(f.x, .05, f.z)); rings.setColorAt(n++, k0.set(f.side === 'foe' ? 0xd4613a : 0xc9eb93)); }
    for (const l of w.state.lanes) { const fresh = siegeScanFreshV1(w.state, l.id); this.field.scan(l.id, fresh); if (fresh) for (const f of figures) if (g < 8 && f.id.startsWith('sans-arme-' + l.id)) { ghosts.setMatrixAt(g, m.makeTranslation(f.x, 0, f.z)); this.heads.setMatrixAt(g++, m); } }
    for (const s of w.shots) if (b < 24) { const t = clamp((time - s.born) / Math.max(.01, s.land - s.born), 0, 1); v0.fromArray(s.from); v1.fromArray(s.to); q.setFromUnitVectors(ahead, v2.subVectors(v1, v0).normalize()); v0.lerp(v1, t); bolts.setMatrixAt(b, m.compose(v0, q, one)); bolts.setColorAt(b++, k0.set(s.mine ? 0xbdf4ff : 0xff9a50).multiplyScalar(1.8)); if (s.mine) { this.flare.position.copy(v0); this.flash = Math.max(this.flash, .35); } }
    rings.count = n; ghosts.count = this.heads.count = g; bolts.count = b; for (const i of [rings, ghosts, this.heads, bolts]) { i.instanceMatrix.needsUpdate = true; if (i.instanceColor) i.instanceColor.needsUpdate = true; }
    const aim = w.target(figures); this.dots.forEach((d, i) => { d.visible = !!aim && !w.me.down; if (aim) { const a = i * 2.094 + w.time * .7; d.position.set(aim.x + .13 * Math.cos(w.me.yaw) * Math.sin(a), aim.y + 1.42 + .13 * Math.cos(a), aim.z + .13 * Math.sin(w.me.yaw) * Math.sin(a)); d.scale.setScalar(Math.max(1, d.position.distanceTo(this.camera.position) * .05)); } });
  }
  private follow(w: WarSiegeSession, dt: number) {
    const {me} = w, c = this.camera, sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), flat = Math.cos(me.pitch), base = me.down ? 1 : 1.95; let arm = 0;
    const at = (d: number): [number, number] => [me.x + .62 * cos * Math.min(1, d) - sin * flat * d, me.z + .62 * sin * Math.min(1, d) + cos * flat * d];
    for (let d = .4; d <= 3.7; d += .3) { if (warBlocked(w.state, ...at(d), .22)) break; arm = d; }
    const [x, z] = at(arm); v0.set(x, Math.max(.35, base + .25 - Math.sin(me.pitch) * arm), z);
    if (!this.settled) { this.eye.copy(v0); this.settled = true; } this.eye.lerp(v0, 1 - Math.exp(-dt * 16)); c.position.copy(this.eye);
    if (!this.still) { this.shake = Math.max(0, this.shake - dt * 1.7); const s = this.shake ** 2 * .22; c.position.x += s * Math.sin(w.time * 47); c.position.y += s * Math.sin(w.time * 53 + 1); }
    c.rotation.set(me.pitch, -me.yaw, 0, 'YXZ'); this.hero.body.visible = arm > .9;
  }
  /** `waiting`: the council is still speaking, bodies breathe but nothing moves on. */
  update(w: WarSiegeSession, dt: number, waiting = false) {
    if (waiting) this.before += dt;
    const figures = w.figures(), {me, time} = w, clock = time + this.before; this.ready(1); this.crowd(w, figures, dt, clock);
    const since = time - me.swing, goal = me.down ? poses.fallen : since < .12 ? me.blow % 2 ? poses.back1 : poses.back2 : since < .34 ? me.blow % 2 ? poses.cut1 : poses.cut2 : time - me.guard < tuning.player.guard.seconds ? pose({lean: -.2, rx: 1.5, ry: .7, rz: .1, re: 1.6, lx: 1.5, ly: -.7, lz: -.1, le: 1.6, hr: -.2, kr: -.4, hl: .55, kl: -.6}) : since < 4 || time - me.shot < 2 ? poses.guard : poses.rest;
    this.move(this.hero, me.x, 0, me.z, me.yaw, me.cloaked, goal, dt, clock, since < .4 ? 30 : 12);
    this.hero.laid = damp(this.hero.laid, Number(me.down > 0), 5, dt); if (this.hero.laid > .01) { this.hero.body.rotateX(this.hero.laid * 1.5); this.hero.body.position.y += .16 * this.hero.laid; }
    this.hero.body.traverse(o => { if (o.name === 'war-blade') { extend(o, waiting || me.down ? 0 : 1); o.visible = !me.cloaked && !me.down; } }); this.caster.visible = !me.cloaked; const gun = this.caster.getObjectByName('gun'); if (gun) gun.rotation.x = me.pitch;
    this.field.update(w.state, clock, dt, this.still); this.follow(w, dt); this.mark(w, figures); this.motes(dt);
    this.flash = Math.max(0, this.flash - dt * 2.4); this.flare.intensity = 380 * this.flash;
    // The barrage of the ship above is light first, then dust.
    this.flown += dt; if (this.flown > .5) { this.flown = 0; this.puff(me.x + (Math.random() - .5) * 30, .4, me.z - Math.random() * 26, 1, 0x4a3728, {speed: .7, size: 1.6, grow: 1.1, life: 5, up: .2}); const b = tuning.brazier; this.puff(b.x, 5, -184 - b.ahead, 2, w.state.outcome === 'victory' ? 0x9dff5a : 0xff8a3a, {speed: 1.2, size: .08, life: 3, up: 2.4, heat: 2, wide: 2}); }
    const f = v1.set(me.x + 9 * Math.sin(me.yaw), 0, me.z - 9 * Math.cos(me.yaw)), cell = 68 / 2048 * 8; f.x = Math.round(f.x / cell) * cell; f.z = Math.round(f.z / cell) * cell; this.sun.target.position.copy(f); this.sun.position.copy(warLight.sun).multiplyScalar(90).add(f); this.sun.target.updateMatrixWorld();
  }
  /** Metres to the brazier, for the ear. */
  fireRange(w: WarSiegeSession) { return Math.hypot(w.me.x - tuning.brazier.x, w.me.z + 184 + tuning.brazier.ahead); }
  render(renderer: T.WebGLRenderer) {
    const size = renderer.getSize(s0), before = {tone: renderer.toneMapping, exposure: renderer.toneMappingExposure, shadows: renderer.shadowMap.enabled, type: renderer.shadowMap.type}; this.camera.aspect = size.x / Math.max(1, size.y); this.camera.fov = this.camera.aspect < 1 ? 74 : 62; this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld();
    const tall = size.y * renderer.getPixelRatio(); (this.points.material as T.ShaderMaterial).uniforms.tall.value = tall; this.slim.update(this.camera, tall, [this.hero.body, ...[...this.actors.values()].map(a => a.body)]);
    if (!this.glow) { const p = new T.PMREMGenerator(renderer); this.glow = p.fromScene(this.field.around(), .04); p.dispose(); this.scene.environment = this.glow.texture; this.scene.environmentIntensity = 1.1; }
    try { renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setRenderTarget(null); renderer.autoClear = true; renderer.render(this.scene, this.camera); }
    finally { renderer.toneMapping = before.tone; renderer.toneMappingExposure = before.exposure; renderer.shadowMap.enabled = before.shadows; renderer.shadowMap.type = before.type; }
  }
  dispose() {
    for (const l of this.spare.values()) for (const a of l) this.scene.add(a.body);
    this.scene.traverse(o => { const m = o as T.Mesh; if (m.geometry) m.geometry.dispose(); if (m.material) for (const x of [m.material].flat()) x.dispose(); if (o instanceof T.InstancedMesh) o.dispose(); if (o instanceof T.SkinnedMesh) o.skeleton.dispose(); }); this.sun.shadow.map?.dispose(); this.glow?.dispose(); this.scene.clear();
  }
}
const q = new T.Quaternion(), q1 = new T.Quaternion(), e = new T.Euler(), m = new T.Matrix4(), v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), one = new T.Vector3(1, 1, 1), ahead = new T.Vector3(0, 0, 1), k0 = new T.Color(), s0 = new T.Vector2();
