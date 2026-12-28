import {extend} from './yautjaMechanics';
import * as T from 'three';
import {techTuning, type RelicKind} from './exoTech';
import {beaconModel, chainsModel, dartModel, flayerModel, keelModel, nooseModel, pearlModel, samplerModel, shardModel, shrineModel, snareModel} from './ExoTechRelics';
import type {ExoCombatView} from './ExoCombatView';
import type {ExoPoint} from './exoTerrain';
import type {HuntScene} from './exoHuntSession';

type View = {at: (p: ExoPoint) => T.Vector3; feet: T.Vector3; eye: T.Vector3; ahead: T.Vector3; side: T.Vector3; camera: T.PerspectiveCamera; combat: ExoCombatView; first: boolean; yaw: number; dt: number; time: number; places: ReadonlyMap<string, T.Vector3>; hoist: T.Vector3; still: boolean};
const {noose, beacon, shrine, snare} = techTuning;
/** From the frame of a device (fingers -z, back of the arm +y) to the far left forearm. */
const outward = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(-1, 0, 0), new T.Vector3(0, 1, 0)));
const UP = new T.Vector3(0, 1, 0);
/** How each hand-held piece lies before the eye: place, then turn. */
const HELD: Partial<Record<RelicKind, {at: [number, number, number]; turn: [number, number, number]; size: number}>> = {
  shard: {at: [.02, -.05, -.56], turn: [0, 0, 0], size: 1}, sampler: {at: [-.12, -.2, -.52], turn: [.12, -.35, 0], size: 1},
  pearl: {at: [-.02, -.09, -.34], turn: [.3, .4, 0], size: 1.25}, flayer: {at: [-.13, -.19, -.5], turn: [.05, -.5, .12], size: 1},
};
const rod = (color: number, lit: boolean, r: number) => {
  const m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 6).translate(0, .5, 0), lit ? new T.MeshBasicMaterial({color, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false}) : new T.MeshStandardMaterial({color, roughness: .4, metalness: .4}));
  m.frustumCulled = false; m.visible = false; return m;
};
const stretch = (m: T.Object3D, from: T.Vector3, to: T.Vector3) => { const v = to.clone().sub(from), l = v.length(); m.position.copy(from); m.quaternion.setFromUnitVectors(UP, v.divideScalar(Math.max(.001, l))); m.scale.set(1, Math.max(.001, l), 1); };
const smooth = (k: number) => { const u = Math.min(1, Math.max(0, k)); return u * u * (3 - 2 * u); };

/** The second page of the bracelet as it is seen: in the hand, on the arm, in the air, on the ground. */
export class ExoRelicView {
  readonly root = new T.Group();
  private readonly nooses = Array.from({length: techTuning.devices.noose.carry}, nooseModel);
  private readonly beacons = Array.from({length: techTuning.devices.beacon.carry}, beaconModel);
  private readonly shrine = shrineModel();
  private readonly bolt = snareModel();
  private readonly chains = chainsModel();
  private readonly dart = dartModel();
  private readonly ray = rod(0xff3a20, true, .012);
  private readonly mast = [rod(0x7d868e, false, .022), rod(0x7d868e, false, .022), rod(0xaeb8bf, false, .006)];
  private readonly held: Partial<Record<RelicKind, T.Group>> = {shard: shardModel(), sampler: samplerModel(), pearl: pearlModel(), flayer: flayerModel()};
  private readonly keel = {near: keelModel(), far: keelModel()};
  private near?: T.Object3D;
  private far?: T.Object3D;
  private blade = 0;

  constructor() {
    this.root.add(...this.nooses, ...this.beacons, this.shrine, this.bolt, this.chains, this.dart, this.ray, ...this.mast, ...Object.values(this.held));
    this.dart.scale.setScalar(2); this.hide();
  }
  hide() { for (const m of this.root.children) m.visible = false; this.keel.near.visible = this.keel.far.visible = false; }

  private wear({near, far}: ExoCombatView['wrist']) {
    if (this.near !== near) { this.near = near; near.add(this.keel.near); this.keel.near.position.set(0, .085, .08); }
    if (far && this.far !== far) { this.far = far; far.add(this.keel.far); this.keel.far.quaternion.copy(outward); this.keel.far.position.set(-.085, -.2, 0); this.keel.far.scale.setScalar(1.15); }
  }

  /** `read`: the lid of the bracelet is up and hides the arm. */
  update(scene: HuntScene, v: View, read: boolean) {
    const {session} = scene, {hunt, now} = session, t = hunt.tech, masked = session.vision !== 'bare';
    this.wear(v.combat.wrist);
    const of = (kind: string) => t.out.filter(p => p.kind === kind);
    // A noose is a thread on the ground: a glint, and nothing more.
    const loops = of('noose');
    this.nooses.forEach((g, i) => { const p = loops[i]; g.visible = !!p; if (!p) return; g.position.copy(v.at(p)); g.rotation.y = i * 1.3; const k = smooth((now - p.from) / noose.armTicks); g.scale.set(.3 + .7 * k, 1, .3 + .7 * k); ((g.userData.wire as T.Mesh).material as T.MeshStandardMaterial).opacity = masked ? .9 : .34 + .3 * Math.max(0, Math.sin(v.time * 1.7 + i)) ** 6; });
    const flags = of('beacon');
    this.beacons.forEach((g, i) => { const p = flags[i]; g.visible = !!p; if (!p) return; g.position.copy(v.at(p)); g.position.y -= .1 * (1 - smooth((now - p.from) / beacon.armTicks)); g.scale.setScalar(1.35); const flag = g.userData.flag as T.Group; flag.visible = masked; if (masked && !v.still) (g.userData.wave as (n: number) => void)(v.time + i); if (masked) { const far = g.position.distanceTo(v.camera.position); flag.scale.setScalar(1 + Math.min(9, far / 34)); flag.position.y = .5 * (1 - flag.scale.x); flag.rotation.y = -v.yaw; } });
    this.altar(of('shrine')[0], t, now, v);
    this.bonds(t, now, v);
    this.shot(t, now, v);
    this.hands(scene, v, now, read);
  }

  private altar(p: HuntScene['session']['hunt']['tech']['out'][number] | undefined, t: HuntScene['session']['hunt']['tech'], now: number, v: View) {
    const g = this.shrine; g.visible = !!p; this.ray.visible = false; if (!p) return;
    const age = now - p.from, end = p.from + shrine.lifeTicks - now, k = Math.min(smooth(age / shrine.armTicks), smooth(end / 24)), to = v.at(p);
    g.position.copy(to).y += .15 + .5 * k + (v.still ? 0 : .06 * Math.sin(v.time * 1.3)); g.scale.setScalar(.2 + .95 * k);
    const prey = t.ray && v.places.get(t.ray.to), turn = prey ? Math.atan2(prey.x - g.position.x, prey.z - g.position.z) : Math.atan2(v.feet.x - g.position.x, v.feet.z - g.position.z);
    g.rotation.y += Math.atan2(Math.sin(turn - g.rotation.y), Math.cos(turn - g.rotation.y)) * (1 - Math.exp(-v.dt * 5));
    ((g.userData.lift as T.Mesh).material as T.MeshBasicMaterial).opacity = k * (.1 + .05 * Math.sin(v.time * 9));
    const since = t.ray ? now - t.ray.tick : 99; this.ray.visible = !!prey && since < 7;
    if (prey && this.ray.visible) { g.updateMatrixWorld(); stretch(this.ray, g.localToWorld(new T.Vector3(0, .48, .7)), prey.clone().setY(prey.y + .9)); this.ray.scale.x = this.ray.scale.z = 1.4 - since / 7; }
  }

  /** The red cage round the body, and the mast that lifts another by the legs. */
  private bonds(t: HuntScene['session']['hunt']['tech'], now: number, v: View) {
    const b = t.bound, body = b && v.places.get(b.id), age = b ? now - b.from : 0, FLY = 7;
    this.bolt.visible = !!body && age < FLY; this.chains.visible = !!body && age >= FLY - 1;
    if (b && body) {
      const u = Math.min(1, age / FLY); this.bolt.position.lerpVectors(v.eye.clone().setY(v.eye.y - .4), body.clone().setY(body.y + 1), u); this.bolt.rotation.set(.5, age * 1.4, 0);
      const k = smooth((age - FLY + 1) / 6), out = smooth((b.until - now) / 10); this.chains.position.copy(body); this.chains.scale.set((3.4 - 1.5 * k), 1.9 * k * out + .01, (3.4 - 1.5 * k)); this.chains.rotation.y = v.still ? 0 : v.time * .5;
      const beat = (b.next - now) / snare.everyTicks; (this.chains.userData.fire as T.MeshBasicMaterial).opacity = out * (.6 + .4 * Math.max(0, beat)); (this.chains.userData.fire as T.MeshBasicMaterial).color.setRGB(1.5 + 1.6 * Math.max(0, beat - .6), .16, .08);
    }
    const h = t.hung, up = h && v.places.get(h.id); for (const m of this.mast) m.visible = !!up;
    if (h && up) {
      const foot = v.at(h.at), k = smooth((now - h.from) / 9), top = foot.clone().setY(foot.y + (v.hoist.y - foot.y + 1.1) * k + .1);
      [-.9, .9].forEach((s, i) => stretch(this.mast[i], new T.Vector3(foot.x + 1.5 * s, foot.y - .05, foot.z + s * .6), top)); stretch(this.mast[2], v.hoist, top);
    }
  }

  private shot(t: HuntScene['session']['hunt']['tech'], now: number, v: View) {
    const d = t.dart; this.dart.visible = !!d && now < d.until; if (!d || !this.dart.visible) return;
    const from = v.eye.clone().addScaledVector(v.side, -.22).setY(v.eye.y - .2), to = v.at(d.to); to.y = v.feet.y + d.rise; const prey = d.prey && v.places.get(d.prey); if (prey) to.y = prey.y + .9;
    this.dart.position.lerpVectors(from, to, (now - d.from + .5) / (d.until - d.from)); this.dart.rotation.set(.12, v.time * 60, 0);
  }

  /** Taken from the belt, used, put back. The arm that fires wears its blade a moment longer. */
  private hands(scene: HuntScene, v: View, now: number, read: boolean) {
    const {hunt} = scene.session, t = hunt.tech, s = t.shown, age = s ? now - s.tick : 999, {far} = v.combat.wrist, q = v.camera.quaternion;
    this.blade += (Number(!!s && s.kind === 'keel' && age < 70 && !read && t.shield === null) - this.blade) * (1 - Math.exp(-v.dt * 14));
    this.keel.near.visible = v.first && this.blade > .03; this.keel.far.visible = !v.first && this.blade > .03;
    extend(this.keel.near, this.blade); extend(this.keel.far, this.blade);
    for (const [kind, g] of Object.entries(this.held) as [RelicKind, T.Group][]) {
      const span = kind === 'shard' ? techTuning.shard.showTicks : kind === 'sampler' ? techTuning.sampler.showTicks : 34;
      const cutting = kind === 'flayer' && t.flay && !!hunt.taking, on = cutting || s?.kind === kind && age < span; g.visible = on && !read; if (!g.visible) continue;
      const u = cutting ? .5 : age / span, rise = cutting ? 1 : smooth(u * 5) * smooth((1 - u) * 5), pose = HELD[kind]!;
      let push = 0;
      if (kind === 'shard') { const k = smooth(u * 3.2); (g.userData.apart as (k: number) => void)(k * (1 - .55 * smooth((u - .4) * 5))); push = .16 * smooth((u - .4) * 5); }
      if (kind === 'sampler') push = -.12 * Math.sin(Math.min(1, u * 1.4) * Math.PI);
      if (kind === 'flayer') { (g.userData.beam as T.Mesh).scale.z = cutting && !v.still ? 1.1 + .25 * Math.sin(v.time * 40) : 1; push = cutting && !v.still ? .025 * Math.sin(v.time * 5) : 0; }
      if (v.first) {
        g.position.set(pose.at[0], pose.at[1] - .34 * (1 - rise), pose.at[2] + push).applyQuaternion(q).add(v.camera.position);
        g.quaternion.copy(q).multiply(new T.Quaternion().setFromEuler(new T.Euler(...pose.turn))); g.scale.setScalar(pose.size);
      } else if (far) { far.updateWorldMatrix(true, false); far.localToWorld(g.position.set(-.02, -.44, -.04)); g.rotation.set(pose.turn[0], Math.PI - v.yaw + Math.PI, 0, 'YXZ'); g.scale.setScalar((kind === 'pearl' ? 1.6 : 1.15) * Math.max(.01, rise)); }
    }
  }

  dispose() {
    for (const g of [this.root, this.keel.near, this.keel.far]) { g.removeFromParent(); g.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.Material).dispose(); if (o instanceof T.InstancedMesh) o.dispose(); } }); }
  }
}
