import * as T from 'three';
import {dress, shots, type LivingPools, type LivePose} from './ExoLife';
import {girth, knotAt, onTitan, sweepReach, titanOf, titanTuning, type TitanState} from './exoTitanRules';
import {titanBuild} from './exoTitans';
import {backOf} from './exoTitanRide';
import {travel, type ExoPoint} from './exoTerrain';
import type {TitanScene} from './exoTitanSession';
import type {ExoChart} from './ExoGround';
import type {Visibility} from './Visibility';

type Frame = {chart: ExoChart; visibility: Visibility; radius: number; time: number; reach: readonly number[]; relief: boolean; dust: number};
type Puff = {x: number; y: number; z: number; born: number; size: number; turn: number};
const smooth = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const o = new T.Object3D(), spot = new T.Vector3(), tone = new T.Color(), up = new T.Vector3(), along = new T.Vector3(), side = new T.Vector3(), basis = new T.Matrix4(), size3 = new T.Vector3();
const {attacks, fight} = titanTuning, earth = new T.Color(0x7d6a54);
/** A soft disc, ragged for dust, plain for a glow. */
export function disc(ragged: number) {
  const n = 64, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, a = Math.atan2(v, u), wave = Math.sin(a * 3 + 5 * u) * .5 + Math.sin(a * 7 - 4 * v) * .3 + Math.sin(9 * u + 7 * v) * .4;
    const k = Math.max(0, 1 - Math.hypot(u, v) * (1 + ragged * .16 * wave)), i = (y * n + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = Math.round(255 * k ** 1.6 * Math.min(1, 1 + ragged * .28 * wave)); data[i + 3] = 255;
  }
  const map = new T.DataTexture(data, n, n); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true; return map;
}
/** Cards turned to the eye. Their normals lean up, so that they take the light of the sky. */
export function card() { const g = new T.PlaneGeometry(2, 2), n = g.getAttribute('normal'); for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, .9, .44); return g; }

/** Draws the colossi: a body laid on the slope, its footfalls, and the ground it is about to strike. */
export class TitanView {
  readonly root = new T.Group();
  /** Shaking of the ground under the hunter, 0 to 1. */
  tremor = 0;
  private readonly dust = shots(card(), new T.MeshLambertMaterial({transparent: true, opacity: .55, alphaMap: disc(1), depthWrite: false}), 160);
  /** What a blade must reach: the light of each nerve knot. */
  private readonly glows = shots(card(), new T.MeshBasicMaterial({transparent: true, alphaMap: disc(0), depthWrite: false, blending: T.AdditiveBlending, fog: false}), 24);
  private readonly marks = shots(new T.CircleGeometry(.24, 8).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({transparent: true, opacity: .92, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8}), 220);
  private readonly rocks = shots(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial({color: 0x6a6157}), 40);
  private readonly all = [this.dust, this.glows, this.marks, this.rocks];
  private readonly steps = new Map<string, number[]>();
  private readonly landed = new Map<string, boolean>();
  private readonly puffs: Puff[] = [];
  private last = 0;
  /** The one that carries the hunter is always drawn, and shows its master knot. */
  private ridden = '';
  constructor(private readonly pools: LivingPools) { this.root.add(...this.all); }

  update(scene: TitanScene | undefined, f: Frame) {
    const dt = Math.min(.1, Math.max(0, f.time - this.last)); this.last = f.time;
    this.tremor *= Math.exp(-dt * 5);
    for (const m of this.all) m.count = 0;
    for (const s of scene?.states ?? []) this.titan(s, scene!.tick, f);
    while (this.puffs.length && (f.time - this.puffs[0].born > 2.4 || f.time < this.puffs[0].born)) this.puffs.shift();
    tone.setHex(f.dust).lerp(earth, .72);
    const eye = f.visibility.camera;
    for (const p of this.puffs) {
      const k = (f.time - p.born) / 2.4, r = p.size * (.35 + .9 * Math.sqrt(k));
      spot.set(p.x + Math.sin(p.turn) * p.size * 1.6 * Math.sqrt(k), p.y + r * .3 + p.size * .4 * k, p.z + Math.cos(p.turn) * p.size * 1.6 * Math.sqrt(k));
      // Never a card across the eye itself.
      if (spot.distanceTo(eye.position) > r + .6) this.face(this.dust, spot, r * 1.5 * Math.min(1, (1 - k) * 2.2), eye, p.turn);
    }
    for (const m of this.all) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
  }
  /** Where the hunter hangs, in the scene: the very pose the body will be drawn with. */
  hang(scene: TitanScene | undefined, feet: ExoPoint, {chart, radius, time}: Pick<Frame, 'chart' | 'radius' | 'time'>) {
    const seat = scene?.seat, s = seat && scene.states.find(n => n.site.id === seat.id);
    this.ridden = seat && !seat.drop ? seat.id : '';
    if (!seat) return undefined;
    if (seat.drop || !s) { const p = chart.position(feet); p.y += seat.high; return {seat, p, out: undefined, up: undefined, size: 1}; }
    const {crouch} = this.lay(s, scene.tick, {chart, radius, time}, chart.position(s.at));
    const p = new T.Vector3(seat.at[0], seat.at[1] - crouch, seat.at[2]).applyMatrix4(basis);
    return {seat, p, out: new T.Vector3(...seat.out).transformDirection(basis), up: new T.Vector3(...seat.up).transformDirection(basis), size: s.site.size};
  }
  private put(m: T.InstancedMesh, p: T.Vector3, scale: number, color = tone, turn = 0) {
    if (m.count >= m.instanceMatrix.count) return;
    o.position.copy(p); o.rotation.set(turn, turn * 1.7, 0); o.scale.setScalar(scale); o.updateMatrix(); m.setMatrixAt(m.count, o.matrix); m.setColorAt(m.count++, color);
  }
  private face(m: T.InstancedMesh, p: T.Vector3, scale: number, eye: T.Camera, turn = 0) {
    if (m.count >= m.instanceMatrix.count) return;
    o.position.copy(p); o.quaternion.copy(eye.quaternion); o.scale.set(scale * (Math.sin(turn * 3) < 0 ? -1 : 1), scale, scale); o.updateMatrix(); m.setMatrixAt(m.count, o.matrix); m.setColorAt(m.count++, tone);
  }
  private burst(p: T.Vector3, size: number, count: number, time: number) {
    for (let i = 0; i < count && this.puffs.length < 150; i++) this.puffs.push({x: p.x, y: p.y, z: p.z, born: time, size: size * (.7 + .5 * ((i * .618) % 1)), turn: i / count * 2 * Math.PI + p.x});
  }
  /** Dots laid on the relief, one by one: a slope never hides the edge. */
  private ring(at: ExoPoint, reach: number, color: number, {chart, radius, visibility}: Frame) {
    const n = Math.min(72, Math.max(20, Math.round(reach * 2.6)));
    for (let i = 0; i < n; i++) {
      const p = chart.position(travel(at, i / n * 2 * Math.PI, reach, radius)), far = p.distanceTo(visibility.camera.position);
      this.put(this.marks, spot.copy(p).setY(p.y + .14), 1 + far * .02, tone.setHex(color));
    }
  }
  private titan(s: TitanState, tick: number, f: Frame) {
    const l = titanOf(s.site), b = titanBuild(l), {size} = s.site, {chart, visibility, time} = f, p = chart.position(s.at), eye = visibility.camera.position, far = p.distanceTo(eye), flies = !!s.site.aloft;
    const age = tick - s.since, fallen = s.mode === 'dead' ? smooth(age / 90) : 0, seed = s.site.seed;
    if (flies) p.y += s.site.aloft + 2.4 * Math.sin(time * .23 + seed * 9);
    this.footfalls(s, f, far);
    const tall = b.tall * size;
    if (this.ridden !== s.site.id && !visibility.sphereVisible(p.x, p.y + (flies ? 0 : tall * .45), p.z, Math.max(tall, b.radius * size * 1.6) * (flies ? 2.6 : 1.05))) { this.threat(s, tick, f, p); return; }
    const {pitch, gape, stir, crouch, warn} = this.lay(s, tick, f, p);
    const {me, tint} = dress(l, seed, tick - s.hurt < 5 && s.mode !== 'dead');
    if (fallen) tint.lerp(tone.setRGB(.5, .44, .38), .6 * fallen);
    if (f.relief && !fallen) tint.lerp(tone.setRGB(.6, 2, 1.5), .4);
    const pose: LivePose = {stride: s.site.roam && !titanBuild(l).limbs.length ? time * (flies ? .55 : .9) : s.stride, walk: flies ? .75 : s.mode === 'dead' ? 0 : s.walk, pitch, gape, stir, crouch: crouch * size, seed, warn};
    // A colossus fills the view from ten times further than a beast.
    this.pools.add(l, Math.min(2, visibility.lod(s.site, far / (size * .8), f.reach)), basis, tint, pose, me.mark, size, 0xff8a3c);
    this.threat(s, tick, f, p);
    if (s.mode !== 'dead' && s.mode !== 'down' && far < 90) this.lights(s, f);
    if (this.ridden === s.site.id && s.mode !== 'dead' && s.master > 0) {
      const q = backOf(l).spot; spot.set(q[0], q[1] + .12 - crouch, q[2]).applyMatrix4(basis);
      tone.setRGB(1, .35 + .3 * s.master / titanTuning.ride.masterHp, .16).multiplyScalar(.8 + .3 * Math.sin(time * 6)); this.face(this.glows, spot, 1.5, visibility.camera);
    }
  }
  /** Lays the body on its slope and strikes its pose. Fills `basis`, moves `p` onto the ground. */
  private lay(s: TitanState, tick: number, {chart, radius, time}: Pick<Frame, 'chart' | 'radius' | 'time'>, p: T.Vector3) {
    const b = titanBuild(titanOf(s.site)), {size} = s.site, flies = !!s.site.aloft, seed = s.site.seed, age = tick - s.since, fallen = s.mode === 'dead' ? smooth(age / 90) : 0;
    // The body lies on the ground under its own feet, not on the point under its belly.
    const yaw = chart.yaw(s.at, s.heading), half = b.radius * .62;
    if (flies) up.set(0, 1, 0);
    else {
      const [front, rear, right, left] = [[0, -half], [0, half], [half, 0], [-half, 0]].map(([x, z]) => chart.position(onTitan(s, x, z, radius)));
      p.y = (front.y + rear.y + right.y + left.y) / 4;
      up.crossVectors(right.sub(left), front.sub(rear)).normalize(); if (up.y < 0) up.negate();
      up.lerp(side.set(0, 1, 0), .35).normalize();
    }
    let pitch = .03 * Math.sin(time * .31 + seed * 9), gape = .1 + .06 * Math.sin(time * .5 + seed), stir = 0, crouch = 0, turn = 0, warn = .3 + .25 * Math.sin(time * .8 + seed * 7), roll = 0;
    if (s.mode === 'warn') { pitch = -.16; gape = .3; warn = 1.2; }
    if (s.mode === 'hunt') { gape = .3; warn = 1; }
    if (s.mode === 'tell') { const k = smooth(age / attacks[s.attack].tell); crouch = s.attack === 'stomp' ? -.09 * b.hip * k : .08 * b.hip * k; pitch = (s.attack === 'sweep' ? .2 : -.38) * k; gape = .2 + .6 * k; turn = s.attack === 'sweep' ? -.5 * k : 0; warn = 1.6 + .6 * Math.sin(time * 22); }
    if (s.mode === 'strike') { const k = Math.min(1, age / (attacks[s.attack].strike * .5)); crouch = s.attack === 'stomp' ? (-.09 + .24 * k) * b.hip : .08 * b.hip; pitch = s.attack === 'sweep' ? .2 : -.38 + .74 * k; gape = .8; turn = s.attack === 'sweep' ? -.5 + 1.15 * k : 0; stir = s.attack === 'sweep' ? .7 : 0; warn = 2; }
    // Thrown from side to side: the whole body, not the head alone.
    if (s.mode === 'strike' && s.attack === 'shake') { const k = Math.sin(Math.PI * Math.min(1, age / attacks.shake.strike)) ** .5; roll = .17 * k * Math.sin(tick * .27); turn = .2 * k * Math.sin(tick * .19 + 1); pitch = -.2 + .5 * k * Math.sin(tick * .33); crouch = .1 * b.hip * k * Math.sin(tick * .41); stir = .9 * k; }
    if (s.mode === 'recover') { const k = 1 - smooth(age / 40); crouch = .14 * b.hip * k * (s.attack === 'stomp' ? 1 : .4); pitch = .3 * k; turn = s.attack === 'sweep' && s.landed ? .65 * k : 0; warn = .2; }
    if (s.mode === 'down') { const k = smooth(age / fight.settleTicks) * (1 - smooth((age - fight.downTicks + 50) / 50)); crouch = b.kneel * k; pitch = .42 * k; gape = .5 + .2 * Math.sin(time * 3); warn = 1.7 + .7 * Math.sin(time * 9); }
    if (fallen) { crouch = b.kneel * (.98 + .12 * fallen); pitch = .5; gape = .8 * fallen; warn = -.7; }
    along.set(Math.sin(yaw + turn), 0, -Math.cos(yaw + turn)).addScaledVector(up, -along.dot(up)).normalize(); side.crossVectors(along, up).normalize();
    if (roll) { up.applyAxisAngle(along, roll); side.applyAxisAngle(along, roll); }
    basis.makeBasis(side, up, along.negate()); basis.scale(size3.setScalar(size)); basis.setPosition(p);
    return {pitch, gape, stir, crouch, warn};
  }
  private lights(s: TitanState, {chart, radius, visibility: {camera}, time}: Frame) {
    s.knots.forEach((hp, i) => {
      if (!hp) return;
      const k = knotAt(s, i, radius), p = chart.position(k); p.y += k.high;
      // In front of the hide that carries it, whatever the side it is seen from.
      side.subVectors(camera.position, p); const d = side.length(); p.addScaledVector(side, Math.min(.7, fight.nodeM * titanBuild(titanOf(s.site)).nodes[i].r * s.site.size / Math.max(1, d) + .5 / Math.max(1, d)));
      const beat = .75 + .25 * Math.sin(time * (s.angry ? 7 : 2.2) + i * 1.7);
      tone.setRGB(1, .42 + .2 * hp / fight.nodeHp, .16).multiplyScalar((s.angry ? 1 : .45) * beat);
      this.face(this.glows, p, fight.nodeM * (s.angry ? 1 : .75), camera);
    });
  }
  private footfalls(s: TitanState, {chart, radius, time}: Frame, far: number) {
    const b = titanBuild(titanOf(s.site)), {id, size} = s.site, old = this.steps.get(id), now = b.limbs.map(m => Math.floor((s.stride + m.phase - Math.PI / 2) / (2 * Math.PI)));
    this.steps.set(id, now);
    if (old && s.walk > .3 && far < 320) now.forEach((n, i) => {
      if (n === old[i]) return;
      const p = chart.position(onTitan(s, b.limbs[i].sole[0], b.limbs[i].sole[2], radius));
      this.burst(p, b.limbs[i].r * size * .7, 6, time); this.shake(.55 * size / 5, far);
    });
    const {landed} = this, was = landed.get(id), hit = s.landed && s.attack !== 'shake' && (s.mode === 'strike' || s.mode === 'recover');
    landed.set(id, hit);
    if (hit && was === false) { this.burst(chart.position(s.goal ?? s.at), s.attack === 'hurl' ? 1.5 : 2.6, 14, time); this.shake(s.attack === 'hurl' ? .6 : 1.1, far); }
    if (s.mode === 'down' && this.landed.get(id + '/down') !== true) { this.burst(chart.position(s.at), girth(s) * .3, 18, time); this.shake(1.2, far); }
    landed.set(id + '/down', s.mode === 'down');
    if (landed.size > 60) { landed.clear(); this.steps.clear(); }
  }
  private shake(power: number, far: number) { this.tremor = Math.min(1, Math.max(this.tremor, power * Math.exp(-far / 70))); }
  private threat(s: TitanState, tick: number, f: Frame, body: T.Vector3) {
    if (s.mode !== 'tell' && s.mode !== 'strike' || !s.goal) return;
    const a = attacks[s.attack], k = s.mode === 'tell' ? (tick - s.since) / a.tell : 1, hot = k > .45 ? 0xff5a2c : 0xffb060;
    if (s.attack === 'shake') return;
    if (s.attack === 'sweep') { this.ring(s.at, sweepReach(s), hot, f); return; }
    if (s.landed) return;
    this.ring(s.goal, a.splash, hot, f); this.ring(s.goal, Math.max(.4, a.splash * Math.min(1, k)), hot, f);
    if (s.attack !== 'hurl' || s.mode !== 'strike') return;
    const t = Math.min(1, (tick - s.since) / a.strike), to = f.chart.position(s.goal), from = up.set(body.x, body.y + titanBuild(titanOf(s.site)).hip * s.site.size * 1.3, body.z);
    for (let i = 0; i < 5; i++) { const u = Math.max(0, t - i * .02); this.put(this.rocks, spot.lerpVectors(from, to, u).add(side.set(Math.sin(i * 2.4) * i * .5, 26 * u * (1 - u), Math.cos(i * 2.4) * i * .5)), i ? .45 : 1.3, tone.setHex(0xffffff), t * 9 + i); }
  }
  dispose() { for (const m of this.all) { m.geometry.dispose(); (m.material as T.MeshLambertMaterial).alphaMap?.dispose(); (m.material as T.Material).dispose(); m.dispose(); } }
}
