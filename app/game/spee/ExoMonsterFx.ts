import * as T from 'three';
import {card, disc} from './ExoTitanView';
import {shots} from './ExoLife';
import type {BodyPose, MonsterCue} from './exoMonsters';
import type {ExoChart} from './ExoGround';

type Kind = 'puff' | 'breath' | 'clod' | 'drop' | 'slash';
type Bit = {kind: Kind; x: number; y: number; z: number; vx: number; vy: number; vz: number; born: number; life: number; size: number; turn: number; color: number; floor: number; yaw: number};
type Frame = {chart: ExoChart; camera: T.Camera; time: number; dust: number; frost: boolean};
const ROOM: Record<Kind, number> = {puff: 170, breath: 40, clod: 80, drop: 90, slash: 12};
const o = new T.Object3D(), tone = new T.Color(), soil = new T.Color(0x7d6a54), pale = new T.Color(0xf3e9da);
/** A claw mark in the air: a blade of light, widest at its middle. */
function crescent() {
  const g = new T.BufferGeometry(), v: number[] = [], index: number[] = [], n = 14;
  for (let i = 0; i <= n; i++) { const a = -1 + 2 * i / n, w = .15 * Math.cos(a * Math.PI / 2); for (const r of [1 - w, 1 + w * .35]) v.push(Math.sin(a) * r, Math.cos(a) * r - .75, 0); if (i < n) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(index); return g;
}
const fade = (map: T.Texture, opacity: number) => new T.MeshLambertMaterial({transparent: true, opacity, alphaMap: map, depthWrite: false});
const glow = () => new T.MeshBasicMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false});

const shift = new T.Matrix4();
/** The whole body of a beast: it rears on its hind feet, dips on its front ones, leaps and lunges. */
export function stance(m: T.Matrix4, {rear, lift, ahead}: BodyPose, {long, hip}: {long: number; hip: number}) {
  const pivot = (rear > 0 ? .62 : -.62) * long;
  return m.multiply(shift.makeTranslation(0, lift * hip, pivot - ahead * long)).multiply(shift.makeRotationX(rear)).multiply(shift.makeTranslation(0, 0, -pivot));
}
/** Dust under the feet, clods torn from the soil, breath, blood and the trace of a claw. */
export class MonsterFx {
  readonly root = new T.Group();
  private readonly meshes: Record<Kind, T.InstancedMesh> = {
    puff: shots(card(), fade(disc(1), .78), ROOM.puff), breath: shots(card(), fade(disc(1), .3), ROOM.breath),
    clod: shots(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial(), ROOM.clod), drop: shots(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial(), ROOM.drop),
    slash: shots(crescent(), glow(), ROOM.slash),
  };
  private bits: Bit[] = [];
  private count = 0;
  private last?: Frame;
  constructor() { this.root.add(...Object.values(this.meshes)); }
  /** Bits alive, for the tests of the scene. */
  get alive() { return this.bits.length; }

  /** Feet that push off, or land: `k` from 0 to 1 and beyond. */
  thump(p: T.Vector3, k: number) {
    const f = this.last; if (!f || k <= 0) return;
    const dust = tone.setHex(f.dust).lerp(soil, f.frost ? .1 : .5).lerp(pale, .34).getHex(), dirt = tone.setHex(f.dust).lerp(soil, .7).multiplyScalar(.55).getHex(), n = Math.round(5 + 11 * k);
    for (let i = 0; i < n; i++) {
      const a = (i + .4 * Math.sin(i * 7.1 + this.count)) / n * 6.283, x = Math.sin(a), z = Math.cos(a), v = (.7 + 1.9 * k) * (.75 + .25 * Math.sin(i * 3.7));
      this.add('puff', new T.Vector3(p.x + x * .35, p.y, p.z + z * .35), [x * v, .25 + .5 * k, z * v], .6 + .6 * k, .2 + .42 * k, dust, f.time);
      if (i % 2 && k > .3) this.add('clod', p, [x * v * .8, 1.2 + 1.8 * k, z * v * .8], .8, .03 + .035 * k, dirt, f.time);
    }
  }
  /** One footfall among many. */
  puff(p: T.Vector3, size: number, hue?: number, push = .3) {
    const f = this.last; if (!f) return;
    this.add('puff', p, [push * Math.sin(p.x * 9), push, push * Math.cos(p.z * 9)], 1.1, size, hue ?? tone.setHex(f.dust).lerp(soil, f.frost ? .1 : .5).lerp(pale, .34).getHex(), f.time);
  }
  update(cues: readonly MonsterCue[], f: Frame) {
    this.last = f;
    this.bits = this.bits.filter(b => f.time >= b.born && f.time - b.born < b.life);
    for (const c of cues) this.show(c, f);
    for (const m of Object.values(this.meshes)) m.count = 0;
    for (const b of this.bits) this.draw(b, f);
    for (const m of Object.values(this.meshes)) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
  }
  /** The chart moved with the hunter: old bits would jump. */
  clear() { this.bits = []; }
  private add(kind: Kind, at: T.Vector3, v: number[], life: number, size: number, color: number, time: number, yaw = 0) {
    if (this.bits.reduce((n, b) => n + Number(b.kind === kind), 0) >= ROOM[kind]) return;
    this.bits.push({kind, x: at.x, y: at.y, z: at.z, vx: v[0], vy: v[1], vz: v[2], born: time, life, size, turn: ++this.count * 2.399, color, floor: at.y, yaw});
  }
  private show(c: MonsterCue, f: Frame) {
    if (c.kind === 'call') return;
    const p = f.chart.position(c.at), {time} = f, big = Math.cbrt(c.weight), yaw = f.chart.yaw(c.at, c.heading), fx = Math.sin(yaw), fz = -Math.cos(yaw), k = (i: number) => (this.count * .754 + i * .618) % 1;
    const dust = tone.setHex(f.dust).lerp(soil, f.frost ? .1 : .5).lerp(pale, .34).getHex(), dirt = tone.setHex(f.dust).lerp(soil, .7).multiplyScalar(.55).getHex();
    // Born at the rim of the body: under the belly nobody would see it.
    const rim = (a: number) => new T.Vector3(p.x + Math.sin(a) * .62 * big, p.y, p.z + Math.cos(a) * .62 * big);
    const burst = (n: number, size: number, speed: number, up = .5) => { for (let i = 0; i < n; i++) { const a = (i + k(i)) / n * 6.283; this.add('puff', rim(a), [Math.sin(a) * speed, up * (.6 + k(i)), Math.cos(a) * speed], .8 + .5 * k(i), size * (.7 + .6 * k(i)), dust, time); } };
    const clods = (n: number, speed: number, back = 0) => { for (let i = 0; i < n; i++) { const a = k(i) * 6.283, v = speed * (.4 + .6 * k(i + 3)); this.add('clod', p, [Math.sin(a) * v * .6 - fx * back, 1.4 + 1.9 * k(i + 5), Math.cos(a) * v * .6 - fz * back], .75, .028 * big * (.6 + k(i)), dirt, time); } };
    const mouth = p.clone().add(new T.Vector3(fx * 1.25 * c.size, 1.05 * c.size, fz * 1.25 * c.size));
    if (c.kind === 'step') {
      if (c.weight < .25 || c.distance > 38) return;
      this.add('puff', p, [-fx * .3, .22, -fz * .3], .8, .36 * big, dust, time);
      if (c.fast) { this.add('puff', p, [-fx * 1.3, .5, -fz * 1.3], 1, .58 * big, dust, time); clods(2, 1.2, 1.7); }
    } else if (c.kind === 'tell') {
      // It scrapes the ground and breathes out.
      burst(7, .42 * big, .5, .3); clods(4, .8, 1.4);
      for (let i = 0; i < 4; i++) this.add('breath', mouth, [fx * (.8 + .4 * i) + .25 * Math.sin(i * 2), .25, fz * (.8 + .4 * i) + .25 * Math.cos(i * 2)], .9, .3 * big, 0xf2f4f2, time);
    } else if (c.kind === 'charge') { burst(12, .7 * big, 1.2); clods(9, 1.6, 2.6); }
    else if (c.kind === 'blow') {
      if (c.attack === 'claw' || c.attack === 'stab' || c.attack === 'bite') for (let i = 0; i < 3; i++)
        this.add('slash', mouth.clone().add(new T.Vector3(-fz * .16 * (i - 1), .13 * (1 - i), fx * .16 * (i - 1))), [fx * .8, 0, fz * .8], .2 + .03 * i, (c.attack === 'claw' ? .95 : .55) * c.size, 0xfff0d8, time, yaw);
      burst(12, .66 * big, 1.6); clods(10, 1.9);
      for (let i = 0; i < 4; i++) this.add('drop', mouth, [fx * 1.5 + k(i) - .5, 1 + k(i + 2), fz * 1.5 + k(i + 4) - .5], .6, .016 * big, 0xdfe6df, time);
    } else if (c.kind === 'parried') { burst(9, .55 * big, 1.1); clods(6, 1.2, 2); for (let i = 0; i < 7; i++) this.add('drop', mouth, [k(i) * 3 - 1.5, 1.4 + k(i + 1), k(i + 2) * 3 - 1.5], .6, .017 * big, 0xdfe6df, time); }
    else if (c.kind === 'pain') { const flank = p.clone().setY(p.y + .8 * c.size); for (let i = 0; i < 12; i++) this.add('drop', flank, [k(i) * 3.4 - 1.7, .8 + 2 * k(i + 1), k(i + 2) * 3.4 - 1.7], .7, (.018 + .022 * k(i + 3)) * big, 0x6b0d14, time); }
    else if (c.kind === 'pant') this.add('breath', mouth, [fx * .7, .3, fz * .7], 1, .26 * big, 0xf2f4f2, time);
    else if (c.kind === 'fall') { burst(16, .75 * big, 1.9, .4); clods(8, 1.7); }
  }
  private draw(b: Bit, {camera, time}: Frame) {
    const m = this.meshes[b.kind], age = time - b.born, k = age / b.life; if (m.count >= m.instanceMatrix.count) return;
    const soft = b.kind === 'puff' || b.kind === 'breath', slow = soft ? (1 - Math.exp(-3 * age)) / 3 : age;
    const y = b.y + b.vy * slow - (b.kind === 'clod' || b.kind === 'drop' ? 4.9 * age * age : 0);
    o.position.set(b.x + b.vx * slow, Math.max(b.kind === 'clod' ? b.floor + .02 : -1e9, y) + (soft ? b.size * (.42 + .55 * Math.sqrt(k)) : 0), b.z + b.vz * slow); tone.setHex(b.color);
    if (soft) { o.quaternion.copy(camera.quaternion); o.scale.set((b.turn % 2 > 1 ? -1 : 1), 1, 1).multiplyScalar(b.size * (.45 + 1.15 * Math.sqrt(k)) * Math.min(1, (1 - k) * 2.4)); }
    else if (b.kind === 'slash') { const open = Math.min(1, k * 2.6); o.rotation.set(0, -b.yaw + .35, .75, 'YXZ'); o.scale.set(b.size * open, b.size * open, b.size); tone.multiplyScalar((1 - k) ** 1.3); }
    else { o.rotation.set(b.turn + age * 6, b.turn * 2, age * 4); const s = b.size * Math.min(1, (1 - k) * 4); if (b.kind === 'drop') { o.rotation.set(0, 0, 0); o.scale.set(s, s * 1.5, s); } else o.scale.setScalar(s); }
    o.updateMatrix(); m.setMatrixAt(m.count, o.matrix); m.setColorAt(m.count++, tone);
  }
  dispose() { for (const m of Object.values(this.meshes)) { m.geometry.dispose(); const own = m.material as T.MeshLambertMaterial; own.alphaMap?.dispose(); own.dispose(); m.dispose(); } }
}
