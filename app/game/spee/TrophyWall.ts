import * as T from 'three';
import {Panels} from './Panels';
import {spatialHash, wrap} from './exoTerrain';
import {seedOf} from './starCatalog';
import {exoSpecies} from './exoBestiary';
import type {ExoTake, ExoTrophy} from './exoTrophies';

const bone = 0xd8cba6, aged = 0xb39f78, ivory = 0xf0e8cd, hollow = 0x140f0d, horn = 0x4b3a2c, tip = 0x8d7a5c;
const bronze = 0xa97b59, iron = 0x1d2a35;
/** A line of light under each skull tells how it was won. */
const honours: Partial<Record<ExoTrophy['style'], number>> = {duel: 0xffb04a, stalk: 0x6de8ff};
const VARIANTS = 3, HANG = .75;

// Four bays between the ribs of the aft wall, 1.2 m from where a hunter can stand.
export const wallBays = [5.07, -5.07, 8.17, -8.17], columns = [0, -.91, .91], rows = [2.08, 1.08, 3.1, 4.14];
/** Best trophies first, at eye level of the two inner bays. */
export const trophySlots = [0, 2].flatMap(pair => rows.flatMap(y => columns.flatMap(c =>
  [wallBays[pair], wallBays[pair + 1]].map(x => ({x: x + c * Math.sign(x), y, z: 20.47})))));

/** Two additional banks of twelve fit above the first four, clear of the
 * clan passage and under the 8 m aft bulkhead. Never duplicate a trophy. */
export const extendedSlots=trophySlots.concat([5.748,6.891].flatMap(y=>
  [5.07,8.17].flatMap(mid=>columns.flatMap(offset=>[-1,1].map(s=>({x:(mid+offset)*s,y,z:20.47}))))));

/** Hung trophies in the order of the wall. Equal values keep the date of the hunt. */
export function wallOrder(takes: readonly ExoTake[],expanded=false) {
  return takes.filter((t): t is ExoTrophy => t.takenJd !== null && t.hungJd !== null).sort((a, b) => b.value - a.value || a.tick - b.tick).slice(0,expanded?extendedSlots.length:trophySlots.length);
}

type XYZ = [number, number, number];

/** Snout towards -z, mounting point at the origin, about 70 cm long. */
function skull(alpha: boolean, variant: number) {
  const b = new Panels();
  const spike = (color: number, a: XYZ, c: XYZ, from: number, to: number) => {
    const start = new T.Vector3(...a), axis = new T.Vector3(...c).sub(start);
    const g = new T.CylinderGeometry(to, from, axis.length(), 7);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize()));
    start.addScaledVector(axis, .5);
    b.add(g, color, start.x, start.y, start.z);
  };
  const curve = (points: XYZ[], from: number, to: number) => points.slice(1).forEach((p, i) => {
    const n = points.length - 1, r = (k: number) => T.MathUtils.lerp(from, to, k / n);
    spike(i < n - 1 ? horn : tip, points[i], p, r(i), r(i + 1));
  });
  const w = alpha ? 1.16 : 1, long = [0, .07, -.06][variant];
  b.shell(bone, [
    [-.66 - long, 0, -.075, .055 * w, .042], [-.6 - long, 0, -.06, .098 * w, .07], [-.42, 0, -.02, .108 * w, .088],
    [-.31, 0, .035, .15 * w, .118], [-.2, 0, .075, .215 * w, .15], [-.07, 0, .085, .2 * w, .155], [.02, 0, .06, .12 * w, .11],
  ]);
  // Nasal ridge, open nostrils, and the seam across the brow.
  b.beam(aged, [0, .035, -.6 - long], [0, .19, -.24], .036);
  b.beam(aged, [-.13 * w, .205, -.17], [.13 * w, .205, -.17], .03);
  for (const s of [-1, 1]) {
    const eye = new T.IcosahedronGeometry(1, 1).scale(.066, .056, .078);
    b.add(eye, hollow, s * .146 * w, .075, -.3);
    b.add(new T.IcosahedronGeometry(1, 0).scale(.026, .02, .05), hollow, s * .046, -.012, -.62 - long);
    b.beam(bone, [s * .065, .158, -.37], [s * .218 * w, .137, -.235], .052);
    b.beam(aged, [s * .222 * w, .115, -.23], [s * .236 * w, -.045, -.15], .05);
    b.beam(aged, [s * .236 * w, -.035, -.15], [s * .115 * w, -.055, -.42], .042);
    // Hollow temple behind the cheek arch.
    b.add(new T.IcosahedronGeometry(1, 0).scale(.03, .058, .062), hollow, s * .196 * w, .035, -.15);
    for (let i = 0; i < 5; i++) {
      const z = -.62 - long + i * .068, fang = i === (variant === 2 ? 0 : 1);
      spike(ivory, [s * (.062 + i * .011) * w, -.085, z], [s * (.066 + i * .011) * w, fang ? -.245 : -.135 - .012 * (i % 2), z + (fang ? .035 : .008)], fang ? .024 : .014, .002);
    }
    // Dropped jaw, wired open the way hunters show it.
    b.beam(bone, [s * .19 * w, -.05, -.12], [s * .165 * w, -.215, -.2], .058);
    b.beam(bone, [s * .165 * w, -.22, -.19], [s * .055, -.335, -.56 - long], .052);
    for (let i = 0; i < 4; i++) {
      const k = .3 + i * .22, x = s * T.MathUtils.lerp(.165 * w, .055, k), y = T.MathUtils.lerp(-.2, -.315, k), z = T.MathUtils.lerp(-.19, -.56 - long, k);
      spike(ivory, [x, y, z], [x, y + (i === 3 ? .115 : .055), z + .006], i === 3 ? .019 : .013, .002);
    }
    if (alpha) curve([
      [[s * .17, .17, -.12], [s * .34, .26, -.1], [s * .44, .4, -.16], [s * .4, .56, -.25]],
      [[s * .17, .17, -.12], [s * .36, .2, -.08], [s * .47, .1, -.16], [s * .45, -.05, -.3], [s * .39, -.1, -.4]],
      [[s * .13, .2, -.1], [s * .22, .38, -.02], [s * .25, .54, -.03], [s * .17, .68, -.12]],
    ][variant] as XYZ[], .06, .008);
    else if (variant) curve([[s * .15, .17, -.1], [s * .23, .28, -.02 - .03 * variant], [s * .24, .37, .02 - .08 * variant]], .034, .005);
  }
  b.beam(bone, [-.065, -.335, -.55 - long], [.065, -.335, -.55 - long], .05);
  // A crest of plates on the low skulls, a central boss on the horned ones.
  for (let i = 0; i < (alpha ? 1 : 4 - variant); i++) {
    spike(alpha ? horn : aged, [0, .2 - i * .012, -.24 + i * .085], [0, (alpha ? .31 : .35) - i * .03, -.2 + i * .1], .032, .005);
  }
  const model = b.build('skull'), mesh = model.children[0] as T.Mesh<T.BufferGeometry, T.Material>;
  mesh.material.dispose();
  return mesh.geometry;
}

function skullVariant(t: ExoTrophy) {
  return Math.floor(spatialHash(seedOf(t.system),seedOf(t.body),seedOf(t.niche),seedOf('spee-skull-v1'))*VARIANTS);
}
/** The consignment on the dock never receives a personal trophy identity. */
export const convoyCast=()=>skull(true,1);
/** Same casting on the ship, in the city and in a personal residence. */
export function trophyCast(t:ExoTrophy){return skull(t.niche==='alpha',skullVariant(t));}

function plate() {
  const b = new Panels();
  b.add(new T.CylinderGeometry(.37, .4, .05, 6).rotateX(Math.PI / 2), iron, 0, .02, .07);
  b.add(new T.TorusGeometry(.375, .017, 5, 6).rotateZ(Math.PI / 6), bronze, 0, .02, .045);
  b.add(new T.CylinderGeometry(.045, .06, .1, 8).rotateX(Math.PI / 2), bronze, 0, .02, .03);
  const model = b.build('plate'), mesh = model.children[0] as T.Mesh<T.BufferGeometry, T.Material>;
  mesh.material.dispose();
  return mesh.geometry;
}

/** A ledge and a low ember line under each bank. */
function ledges(count: number) {
  const b = new Panels();
  for (const x of wallBays.slice(0, count)) {
    b.box(iron, x, .43, 20.42, 2.76, .16, .42);
    b.box(bronze, x, .53, 20.33, 2.76, .04, .3);
    b.box(0xff9a42, x, .43, 20.19, 2.6, .035, .02, true);
    for (const s of [-1, 1]) b.beam(bronze, [x + s * 1.37, .5, 20.52], [x + s * 1.37, 4.75, 20.52], .05);
    b.beam(bronze, [x - 1.37, 4.75, 20.52], [x, 4.98, 20.5], .06);
    b.beam(bronze, [x + 1.37, 4.75, 20.52], [x, 4.98, 20.5], .06);
  }
  if(count===6)for(const s of [-1,1]){
    const x=6.62*s;
    b.box(iron,x,5.138,20.42,5.82,.094,.36);
    b.box(0x87e9ca,x,5.136,20.204,5.6,.044,.032,true);
    for(const k of [-1,1]){
      const u=x+k*2.9;
      b.beam(bronze,[u,5.138,20.52],[u,7.36,20.52],.075);
      b.beam(bronze,[u,7.36,20.52],[x,7.71,20.52],.084);
    }
    for(let i=0;i<5;i++)b.box(i===2?0xffbe6c:bronze,x+(i-2)*.24,7.45,20.414,.138,.26-.075*Math.abs(i-2),.107,i===2);
  }
  return b.build('trophy-ledges');
}

const ease = (t: number) => 1 - (1 - t) ** 3;

/** The hunt made visible aboard: one mounted skull per trophy, drawn from the
 * register alone. At most eight draw calls, whatever the size of the collection. */
export class TrophyWall {
  readonly root = new T.Group();
  /** Trophy under the hunter's gaze, if any. */
  sight?: ExoTrophy;
  private readonly material = new T.MeshStandardMaterial({
    color: new T.Color(1.7, 1.45, 1.12), vertexColors: true, roughness: .74, metalness: .04,
  });
  private readonly metal = new T.MeshStandardMaterial({vertexColors: true, roughness: .44, metalness: .4});
  private readonly plates = new T.InstancedMesh(plate(), this.metal, extendedSlots.length);
  private readonly marks = new T.InstancedMesh(new T.BoxGeometry(.5, .022, .03),
    new T.MeshBasicMaterial({toneMapped: false}), extendedSlots.length);
  private readonly skulls = new Map<string, T.InstancedMesh>();
  private bank?: {count: number; root: T.Group};
  private expanded=false;
  private source?: readonly ExoTake[];
  private shown: ExoTrophy[] = [];
  private known?: Set<string>;
  private arriving = new Map<string, number>();
  private readonly dummy = new T.Object3D();
  private readonly ray = new T.Ray();
  private readonly spot = new T.Vector3();
  private readonly tint = new T.Color();

  constructor(parent: T.Object3D) {
    this.root.name = 'trophy-wall';
    this.root.add(this.plates, this.marks);
    parent.add(this.root);
  }

  private shape(t: ExoTrophy) {
    const alpha = t.niche === 'alpha';
    const variant = skullVariant(t), key = t.niche + variant;
    let mesh = this.skulls.get(key);
    if (!mesh) {
      mesh = new T.InstancedMesh(skull(alpha, variant), this.material, extendedSlots.length);
      mesh.count = 0; mesh.frustumCulled = false;
      this.skulls.set(key, mesh); this.root.add(mesh);
    }
    return mesh;
  }

  /** Redraws only when the register, the gaze or an arrival changes. */
  update(takes: readonly ExoTake[], time: number, eye: T.Camera, near: boolean, still = false, expanded=false) {
    const changed = takes !== this.source||expanded!==this.expanded;
    this.expanded=expanded;
    if (changed) {
      this.source = takes;
      this.shown = wallOrder(takes,expanded);
      const here = new Set(this.shown.map(t => t.id));
      for(const id of this.arriving.keys())if(!here.has(id))this.arriving.delete(id);
      const fresh = this.shown.filter(t => this.known && !this.known.has(t.id));
      if (!still) fresh.forEach((t, i) => this.arriving.set(t.id, time + .16 * i));
      this.known = here;
    }
    const finish = still && this.arriving.size>0;
    if(finish)this.arriving.clear();
    const before = this.sight;
    this.sight = near ? this.aim(eye) : undefined;
    if (!changed && !finish && before === this.sight && !this.arriving.size) return;
    this.lay(time);
  }

  private aim(eye: T.Camera) {
    eye.updateMatrixWorld();
    this.ray.origin.setFromMatrixPosition(eye.matrixWorld);
    this.ray.direction.set(0, 0, -1).transformDirection(eye.matrixWorld);
    let best: ExoTrophy | undefined, gap = .5;
    this.shown.forEach((t, i) => {
      const {x, y, z} = extendedSlots[i];
      const d = this.ray.distanceToPoint(this.root.localToWorld(this.spot.set(x, y, z - .3)));
      if (d < gap) { gap = d; best = t; }
    });
    return best;
  }

  private lay(time: number) {
    const d = this.dummy;
    for (const mesh of this.skulls.values()) mesh.count = 0;
    // Bare mounts show what is still to be won, without lining an empty ship with them.
    const banks = this.expanded?6:this.shown.length>21?4:2;
    const mounts=banks*12;
    if (this.bank?.count !== banks) {
      this.strip();
      this.bank = {count: banks, root: ledges(banks)};
      this.root.add(this.bank.root);
    }
    for (let i = 0; i < mounts; i++) {
      const {x, y, z} = extendedSlots[i], t = this.shown[i];
      d.position.set(x, y, z); d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.updateMatrix();
      this.plates.setMatrixAt(i, d.matrix);
      d.position.set(x, y - .43, z + .03); d.updateMatrix();
      this.marks.setMatrixAt(i, d.matrix);
      if (!t) { this.marks.setColorAt(i, this.tint.set(0x16262f)); continue; }
      this.marks.setColorAt(i, this.tint.set(t === this.sight ? 0xffffff : honours[t.style] ?? 0x8ba3a4));
      const mesh = this.shape(t), length = exoSpecies(t, t.niche)?.lengthCm ?? 240;
      const start = this.arriving.get(t.id), k = start === undefined ? 1 : T.MathUtils.clamp((time - start) / HANG, 0, 1);
      if (k === 1) this.arriving.delete(t.id);
      const lift = 1 - ease(k);
      d.position.set(x, y + .06 - .35 * lift, z - 1.05 * lift);
      // Seen from below, the upper rows lean towards the hunter.
      d.rotation.set(-.1 - .1 * Math.max(0, y - 2), wrap(-Math.sign(x) * .07), 0);
      d.scale.setScalar((t.niche === 'alpha' ? .8 : .86) * T.MathUtils.clamp(length / (t.niche === 'alpha' ? 330 : 240), .85, 1.12) * (k ? 1 : 0));
      d.updateMatrix();
      mesh.setMatrixAt(mesh.count, d.matrix);
      const age = .86 + .14 * spatialHash(seedOf(t.id), 0, 0, seedOf('spee-patina-v1'));
      mesh.setColorAt(mesh.count++, this.tint.setRGB(age, age * .98, age * .94));
    }
    this.plates.count = this.marks.count = mounts;
    for (const mesh of [this.plates, this.marks, ...this.skulls.values()]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  private strip() {
    for (const o of this.bank?.root.children ?? []) if (o instanceof T.Mesh) { o.geometry.dispose(); o.material.dispose(); }
    this.bank?.root.removeFromParent(); this.bank = undefined;
  }

  dispose() {
    this.strip();
    this.root.removeFromParent();
    for (const mesh of [this.plates, this.marks, ...this.skulls.values()]) { mesh.geometry.dispose(); mesh.dispose(); }
    this.material.dispose(); this.metal.dispose(); (this.marks.material as T.Material).dispose();
    this.root.clear(); this.skulls.clear();
  }
}
