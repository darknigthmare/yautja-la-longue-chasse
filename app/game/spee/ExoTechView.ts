import * as T from 'three';
import tuning from './data/exoHuntTuning.json';
import {falconPath, plantedReady, techTuning, type PlantedKind} from './exoTech';
import {careModel, falconModel, gauntletModel, glow, glyph, hookModel, laserModel, mineModel, shieldModel, shockModel, siftModel} from './ExoTechModels';
import {sameExoWorld, type ExoWorld} from './exoBestiary';
import {ExoRelicView} from './ExoRelicView';
import type {ExoCombatView} from './ExoCombatView';
import type {ExoPoint} from './exoTerrain';
import type {HuntScene} from './exoHuntSession';

type Chart = {position(p: ExoPoint): T.Vector3};
type View = {
  chart: Chart; surface: (x: number, z: number) => number; feet: T.Vector3; camera: T.PerspectiveCamera; hunter: T.Group; combat: ExoCombatView; first: boolean; yaw: number; dt: number; time: number;
  places: ReadonlyMap<string, T.Vector3>; hoist: T.Vector3; ship?: T.Vector3; world: ExoWorld; still: boolean;
};
type Machine = Exclude<PlantedKind, 'noose' | 'beacon' | 'shrine'>;
const {hz} = tuning.clock, GRID = 26, PIPS = 24, DROPS = 40;
/** From the frame of a device (fingers -z, back of the arm +y) to the far left forearm. */
const outward = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(-1, 0, 0), new T.Vector3(0, 1, 0)));
/** Blue liquid with a burning rim, its outline broken into tongues. */
function puddle() {
  const RINGS = 12, TURN = 48, at: number[] = [], tint: number[] = [], index: number[] = [];
  for (let r = 0; r <= RINGS; r++) for (let a = 0; a < TURN; a++) {
    const w = a / TURN * Math.PI * 2, k = r / RINGS, edge = 1.15 + .2 * Math.sin(w * 3 + 1) + .13 * Math.sin(w * 7 + 2) + .07 * Math.sin(w * 13), d = k * edge;
    const foam = .5 + .5 * Math.sin(d * 17 + Math.sin(w * 5) * 2) * Math.sin(w * 9 + d * 6), rim = Math.exp(-(((k - .86) / .09) ** 2));
    at.push(Math.cos(w) * d, 0, Math.sin(w) * d); tint.push(.02 + .2 * rim + .06 * foam, .12 + .55 * rim + .22 * foam, .7 + .3 * rim, k > .99 ? 0 : (.72 + .2 * foam) * (1 - rim) + rim);
    if (r < RINGS) { const n = r * TURN + a, m = r * TURN + (a + 1) % TURN; index.push(n, m, n + TURN, m, m + TURN, n + TURN); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('color', new T.Float32BufferAttribute(tint, 4)); g.setIndex(index);
  return g;
}
const discard = (root: T.Object3D) => { root.removeFromParent(); root.traverse(o => { if (o instanceof T.Mesh || o instanceof T.Line) { if (!o.userData.shared) o.geometry.dispose(); (o.material as T.Material).dispose(); } }); };

/** Everything that leaves the bracelet, and what it shows above the wrist. Reads the rules, never drives them. */
export class ExoTechView {
  readonly root = new T.Group();
  private readonly relics = new ExoRelicView();
  private readonly pools: Record<Machine, T.Group[]>;
  private readonly falcon = falconModel();
  private readonly shield = {near: shieldModel(), far: shieldModel()};
  private readonly lid = {near: gauntletModel(), far: gauntletModel()};
  private readonly care = careModel();
  private readonly needle: T.Object3D;
  private readonly hook = hookModel();
  private readonly cable: T.Mesh;
  private readonly map = new T.Group();
  private readonly relief: T.LineSegments;
  private readonly heights = new Float32Array(GRID * GRID);
  private readonly pips: T.InstancedMesh;
  private row = 0;
  private readonly blast = [glow(0x7fc4ff, 1), glow(0xbfe6ff, 1, true)];
  private readonly wave: T.Mesh;
  private readonly drops: T.InstancedMesh;
  private readonly stain: T.Mesh;
  private boom?: {at: T.Vector3; age: number; kind: 'mine' | 'shock' | 'destruct'};
  private melt?: {at: T.Vector3; age: number};
  private open = 0;
  private fan = 0;
  private near?: T.Object3D;
  private far?: T.Object3D;
  private readonly o = new T.Object3D();
  private readonly tint = new T.Color();

  constructor() {
    const {mine, laser, shock} = techTuning.devices, many = (n: number, make: () => T.Object3D) => Array.from({length: n}, make) as T.Group[];
    this.pools = {mine: many(mine.carry, mineModel), laser: many(laser.carry, () => laserModel(techTuning.laser.reachM)), shock: many(shock.carry, shockModel), sift: [siftModel()], destruct: [gauntletModel()]};
    for (const g of [this.lid.near, this.lid.far, this.pools.destruct[0]]) for (const s of g.userData.signs as T.Mesh[]) s.userData.shared = true;
    this.needle = this.care.userData.syringe as T.Object3D;
    this.cable = new T.Mesh(new T.CylinderGeometry(.006, .006, 1, 5).translate(0, .5, 0).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: 0x15181b, roughness: .5, metalness: .4}));
    const lines: number[] = []; for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) { const i = z * GRID + x; if (x < GRID - 1) lines.push(i, i + 1); if (z < GRID - 1) lines.push(i, i + GRID); }
    const skin = {transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, toneMapped: false} as const;
    this.relief = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(GRID * GRID * 3), 3)), new T.LineBasicMaterial({color: 0xff2a1c, opacity: .9, ...skin, blending: T.NormalBlending}));
    this.relief.geometry.setIndex(lines);
    this.pips = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({fog: false, toneMapped: false}), PIPS); this.pips.setColorAt(0, this.tint);
    // The light that carries the picture up from the wrist.
    const beam = new T.Mesh(new T.ConeGeometry(.17, .15, 4, 1, true).rotateX(Math.PI).rotateY(Math.PI / 4), new T.MeshBasicMaterial({color: 0xff2a20, opacity: .1, side: T.DoubleSide, ...skin})); beam.position.y = -.1;
    this.map.add(this.relief, this.pips, beam);
    this.wave = new T.Mesh(new T.RingGeometry(.86, 1, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: 0x9fe6ff, side: T.DoubleSide, ...skin}));
    this.drops = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({color: 0x4aa8ff, fog: false, toneMapped: false}), DROPS);
    this.stain = new T.Mesh(puddle(), new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide, ...skin, blending: T.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2}));
    for (const m of [this.relief, this.pips, this.drops, this.cable]) m.frustumCulled = false;
    this.root.add(...Object.values(this.pools).flat(), this.falcon, this.care, this.needle, this.hook, this.cable, this.map, ...this.blast, this.wave, this.drops, this.stain, this.relics.root);
    this.hide();
  }

  /** Worn once on each arm: before the eye, and on the far body. */
  private wear({near, far}: ExoCombatView['wrist']) {
    if (this.near !== near) {
      this.near = near; near.add(this.shield.near, this.lid.near);
      this.shield.near.position.set(0, .1, .12); this.lid.near.position.set(0, .083, .13);
    }
    if (far && this.far !== far) {
      this.far = far; far.add(this.shield.far, this.lid.far);
      this.shield.far.quaternion.copy(outward); this.shield.far.position.set(-.12, -.2, 0); this.shield.far.scale.setScalar(1.12);
      this.lid.far.quaternion.copy(outward); this.lid.far.position.set(-.075, -.2, 0); this.lid.far.scale.setScalar(1.15);
    }
  }

  hide() {
    this.root.visible = false; this.relics.hide();
    for (const g of [this.shield.near, this.shield.far, this.lid.near, this.lid.far]) g.visible = false;
  }

  update(scene: HuntScene, v: View) {
    const {session} = scene, {hunt, now} = session, {tech} = hunt, {dt, still} = v;
    this.wear(v.combat.wrist); this.root.visible = true;
    const ease = (k: number) => 1 - Math.exp(-dt * k), at = (p: ExoPoint) => { const q = v.chart.position(p); return q.setY(v.surface(q.x, q.z)); };
    const eye = v.feet.clone().setY(v.feet.y + tuning.aim.eyeM), ahead = new T.Vector3(Math.sin(v.yaw), 0, -Math.cos(v.yaw)), side = new T.Vector3(Math.cos(v.yaw), 0, Math.sin(v.yaw));
    this.planted(tech, now, v, at, eye);

    // The fan of blades and the lid of the bracelet.
    this.fan += (Number(tech.shield !== null) - this.fan) * ease(tech.shield === null ? 14 : 20);
    const reading = (!!scene.wrist || tech.map) && !hunt.healUntil; this.open += (Number(reading) - this.open) * ease(10);
    for (const [fan, lid, own] of [[this.shield.near, this.lid.near, v.first], [this.shield.far, this.lid.far, !v.first]] as const) {
      fan.visible = own && this.fan > .03; if (fan.visible) (fan.userData.open as (k: number) => void)(this.fan);
      lid.visible = own && !tech.lost && this.open > .03 && this.fan < .2; if (lid.visible) this.read(lid, this.open, now * .06);
    }
    this.flight(tech.falcon, now, v, at, eye, side);
    const {far} = v.combat.wrist, hand = eye.clone().addScaledVector(side, -.2).addScaledVector(ahead, .75).setY(eye.y - .14);
    if (!v.first && far && tech.line) { far.updateWorldMatrix(true, false); far.localToWorld(hand.set(0, -.42, 0)); }
    this.haul(tech.line, now, v, at, hand);
    this.treat(hunt.healUntil ? 1 - (hunt.healUntil - now) / tuning.hunter.healTicks : 0, v, ahead, side);
    this.picture(tech.map && !hunt.healUntil && tech.shield === null, scene, v, eye, ahead, side);

    this.relics.update(scene, {at, feet: v.feet, eye, ahead, side, camera: v.camera, combat: v.combat, first: v.first, yaw: v.yaw, dt, time: v.time, places: v.places, hoist: v.hoist, still}, this.open > .3);

    for (const e of scene.events) {
      if (e.type === 'burst') { this.boom = {at: at(e.at), age: 0, kind: e.kind}; const far = this.boom.at.distanceTo(v.feet); v.combat.feel(e.kind === 'destruct' ? 1 : Math.max(0, 1 - far / 26)); }
      if (e.type === 'melt') { this.melt = {at: at(e.at), age: 0}; this.spill(this.melt.at, v.surface); }
    }
    this.explode(dt, still); this.dissolve(dt);
  }

  private read(g: T.Group, k: number, step: number, code?: number) {
    (g.userData.lid as T.Group).rotation.z = 2.05 * k;
    (g.userData.signs as T.Mesh[]).forEach((m, i) => { m.geometry = glyph(code === undefined ? Math.floor(step + i * .37) * (i + 3) + i * 2 : Math.floor(code / 4 ** i) * 3 + i); });
  }

  private planted(tech: HuntScene['session']['hunt']['tech'], now: number, v: View, at: (p: ExoPoint) => T.Vector3, eye: T.Vector3) {
    for (const kind of Object.keys(this.pools) as Machine[]) {
      const mine = tech.out.filter(p => p.kind === kind);
      this.pools[kind].forEach((g, i) => {
        const p = mine[i]; g.visible = !!p;
        if (!p) return;
        const age = now - p.from, ready = plantedReady(p, now), to = at(p), d = g.userData as {lamp: T.MeshBasicMaterial; rotor: T.Group; web: T.Mesh; spin: T.Object3D; light: T.Mesh; rays: T.Mesh; claws: T.Group[]};
        if (kind === 'sift' || kind === 'destruct') g.position.copy(to);
        else {
          // A mine flies on its own blades and settles slowly; the others are thrown.
          const span = kind === 'mine' ? techTuning.mine.armTicks : 12, u = Math.min(1, age / span), k = kind === 'mine' ? u * u * (3 - 2 * u) : u;
          g.position.lerpVectors(eye.clone().setY(eye.y - .5), to, Math.min(1, k * (kind === 'mine' ? 1.5 : 1)));
          g.position.y = kind === 'mine' ? to.y + (eye.y - .3 - to.y) * (1 - k) ** 1.5 + .02 : g.position.y + 2.2 * k * (1 - k);
        }
        if (kind === 'mine') {
          // Lit while it seeks its place; then the blades bite the ground and the light dies.
          const down = Math.min(1, age / techTuning.mine.armTicks); d.lamp.color.setScalar(ready ? .06 : 1.3); d.rotor.rotation.y = down < 1 ? age * 1.7 : .6; d.rotor.position.y = .052 - .035 * Number(ready);
          for (const h of d.rotor.children) (h.children[0] as T.Object3D).rotation.z = ready ? -.32 : 0;
        } else if (kind === 'laser') { d.web.visible = ready; if (ready) { const k = Math.min(1, (age - techTuning.laser.armTicks) / 8); d.web.scale.setScalar(k); (d.web.material as T.MeshBasicMaterial).opacity = v.still ? .8 : .62 + .3 * Math.sin(v.time * 31 + i) * Math.sin(v.time * 7); } }
        else if (kind === 'shock') d.lamp.color.setRGB(1, 1, 1).multiplyScalar(age > 12 ? .5 + 1.6 * (age / techTuning.shock.armTicks) ** 3 : .4);
        else if (kind === 'sift') {
          const k = Math.min(1, age / techTuning.sift.warmTicks), pulse = v.still ? 1 : .85 + .15 * Math.sin(v.time * 19);
          for (const c of d.claws) c.rotation.x = 0; d.claws.forEach(c => { c.children[0].rotation.z = -.5 * (1 - k); }); d.spin.rotation.y = v.time * 14 * k; d.light.scale.setScalar(.2 + 1.15 * k * pulse); d.rays.scale.setScalar(k * (1.2 + .5 * pulse)); d.rays.rotation.y = v.time * 1.1; d.rays.visible = ready;
        } else { g.rotation.set(-.12, .7, 0); g.scale.setScalar(1.25); g.position.y += .03; const left = (p.from + techTuning.destruct.countTicks - now) / hz; this.read(g, 1, 0, Math.floor(left * 3)); }
      });
    }
  }

  private flight(f: HuntScene['session']['hunt']['tech']['falcon'], now: number, v: View, at: (p: ExoPoint) => T.Vector3, eye: T.Vector3, side: T.Vector3) {
    this.falcon.visible = !!f; if (!f) return;
    const path = falconPath(f, now), c = at(f), home = eye.clone().addScaledVector(side, .3).setY(eye.y + .1), k = path.out;
    const ring = (turn: number) => new T.Vector3(c.x + Math.sin(turn) * path.radius, 0, c.z - Math.cos(turn) * path.radius);
    const q = ring(path.turn), next = ring(path.turn + .05); q.y = v.surface(q.x, q.z) + path.high;
    this.falcon.position.lerpVectors(home, q, k); const dir = k > .98 ? next.sub(ring(path.turn)) : q.clone().sub(home).setY(0).multiplyScalar(now > f.until - techTuning.drone.riseTicks ? -1 : 1);
    this.falcon.rotation.set(0, Math.atan2(-dir.x, -dir.z), v.still ? 0 : -.35 * k + .06 * Math.sin(v.time * 2.3), 'YXZ'); this.falcon.scale.setScalar(.7 + .9 * k);
  }

  private haul(line: HuntScene['session']['hunt']['tech']['line'], now: number, v: View, at: (p: ExoPoint) => T.Vector3, hand: T.Vector3) {
    this.hook.visible = this.cable.visible = !!line; if (!line) return;
    const end = at(line.to), prey = line.prey && v.places.get(line.prey); if (prey) end.copy(prey).setY(prey.y + 1); else end.y += line.rise + .05;
    const far = hand.distanceTo(end), tip = hand.clone().lerp(end, Math.min(1, (now - line.from) / hz * techTuning.hook.flyMps / Math.max(1, far)));
    this.hook.position.copy(tip); this.hook.lookAt(hand); this.cable.position.copy(hand); this.cable.lookAt(tip.clone().multiplyScalar(-1).addScaledVector(hand, 2)); this.cable.scale.z = hand.distanceTo(tip);
  }

  /** The case on the ground before the knee, and the needle that goes in and lights the wound. */
  private treat(k: number, v: View, ahead: T.Vector3, side: T.Vector3) {
    const on = k > 0; this.care.visible = this.needle.visible = on; if (!on) return;
    const put = v.feet.clone().addScaledVector(ahead, .72).addScaledVector(side, .26); put.y = v.surface(put.x, put.z) + .02;
    this.care.position.copy(put); this.care.rotation.y = -v.yaw + .3; (this.care.userData.lid as T.Group).rotation.x = -2 * Math.min(1, k * 6, (1 - k) * 8);
    const press = k > .3 && k < .8 ? Math.sin((k - .3) / .5 * Math.PI) : 0, {far} = v.combat.wrist;
    if (v.first) {
      const q = v.camera.quaternion; this.needle.position.set(.0 - .03 * press, -.13 - .05 * press, -.44).applyQuaternion(q).add(v.camera.position);
      this.needle.quaternion.copy(q).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.7, .75, 0))); this.needle.scale.setScalar(.9);
    } else if (far) { far.updateWorldMatrix(true, false); this.needle.position.set(-.05, -.16, -.12 + .04 * press); far.localToWorld(this.needle.position); this.needle.rotation.set(-.9, -v.yaw, 0, 'YXZ'); this.needle.scale.setScalar(1.3); }
  }

  /** A small red country above the wrist, the right way round: what lies north in it lies north outside. */
  private picture(on: boolean, scene: HuntScene, v: View, eye: T.Vector3, ahead: T.Vector3, side: T.Vector3) {
    this.map.visible = on; if (!on) { this.row = 0; return; }
    const {spanM} = techTuning.map, size = .3, k = size / spanM, {feet} = v, p = this.relief.geometry.attributes.position as T.BufferAttribute;
    // A few rows a frame: the picture is swept, as a sweep would draw it.
    for (let n = 0; n < (this.row < GRID ? 5 : 1); n++, this.row++) { const z = this.row % GRID; for (let x = 0; x < GRID; x++) this.heights[z * GRID + x] = v.surface(feet.x + (x / (GRID - 1) - .5) * spanM, feet.z + (z / (GRID - 1) - .5) * spanM) - feet.y; }
    const lift = (h: number) => Math.max(-.07, Math.min(.12, h * k * 1.6));
    for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) { const i = z * GRID + x; p.setXYZ(i, (x / (GRID - 1) - .5) * size, z >= this.row ? 0 : lift(this.heights[i]), (z / (GRID - 1) - .5) * size); }
    p.needsUpdate = true;
    if (v.first) { this.map.position.set(-.27, -.055, -.62).applyQuaternion(v.camera.quaternion).add(v.camera.position); this.map.scale.setScalar(.8); }
    else { this.map.position.copy(eye).addScaledVector(ahead, .5).addScaledVector(side, -.62); this.map.position.y -= .05; this.map.scale.setScalar(1.9); }
    (this.relief.material as T.LineBasicMaterial).opacity = v.first ? .9 : .42;
    // Leaned towards the reader.
    this.map.quaternion.setFromAxisAngle(side, v.first ? .55 : .4);
    let n = 0; const mark = (q: T.Vector3, color: number, s: number) => {
      const x = (q.x - feet.x) * k, z = (q.z - feet.z) * k; if (Math.max(Math.abs(x), Math.abs(z)) > size / 2 || n >= PIPS) return;
      this.o.position.set(x, lift(q.y - feet.y) + .008, z); this.o.scale.set(s, s * 1.7, s); this.o.updateMatrix(); this.pips.setMatrixAt(n, this.o.matrix); this.pips.setColorAt(n++, this.tint.setHex(color));
    };
    mark(feet, 0xffffff, .0035); if (v.ship) mark(v.ship, 0x89efdc, .006);
    const {hunt} = scene.session, marks = hunt.tech.falcon?.marks ?? {};
    for (const t of hunt.save.takes) if (t.value > 0 && t.takenJd === null && sameExoWorld(t, v.world)) mark(v.chart.position(t), 0x9dff6a, .0045);
    // Only what the hunter or a device already knows of.
    for (const [id, q] of v.places) if (hunt.actors[id] || marks[id] || hunt.gadgets.some(g => g.marks[id])) mark(q, 0xffb03a, .0045);
    for (const p of hunt.tech.out) if (p.kind === 'beacon') mark(v.chart.position(p), 0x7dff5a, .006);
    this.pips.count = n; this.pips.instanceMatrix.needsUpdate = true; if (this.pips.instanceColor) this.pips.instanceColor.needsUpdate = true;
  }

  private explode(dt: number, still: boolean) {
    const b = this.boom, [ball, shell] = this.blast; for (const m of [ball, shell, this.wave]) m.visible = !!b;
    if (!b) return;
    b.age += dt; const big = b.kind === 'destruct', span = big ? 3.4 : b.kind === 'shock' ? .75 : .55, u = b.age / span; if (u >= 1) { this.boom = undefined; return; }
    const reach = big ? techTuning.destruct.reachM : b.kind === 'shock' ? techTuning.shock.reachM : techTuning.mine.reachM, grow = 1 - (1 - Math.min(1, u * (big ? 1.7 : 1.4))) ** 3, fade = 1 - u;
    ball.position.copy(b.at).y += big ? reach * .16 * u : .3; shell.position.copy(b.at); this.wave.position.copy(b.at).y += .25;
    ball.scale.setScalar(Math.max(.01, reach * (big ? .82 : b.kind === 'shock' ? .35 : .8) * grow)); shell.scale.setScalar(Math.max(.01, reach * grow)); this.wave.scale.setScalar(reach * grow * (big ? 1.25 : 1));
    const tint = b.kind === 'mine' ? 0xff7a30 : 0x7fc4ff; for (const m of [ball, shell]) { const {uTint, uPower} = (m.material as T.ShaderMaterial).uniforms; uTint.value.setHex(tint); uPower.value = (m === ball ? 1.5 : 1.1) * fade * (still ? .5 : 1); }
    const ring = this.wave.material as T.MeshBasicMaterial; ring.color.setHex(b.kind === 'mine' ? 0xffb070 : 0x9fe6ff); ring.opacity = .7 * fade ** 2;
  }

  /** The puddle lies on the ground as it is, slope and hollows. */
  private spill(c: T.Vector3, surface: View['surface']) {
    const p = this.stain.geometry.attributes.position as T.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, surface(c.x + p.getX(i), c.z + p.getZ(i)) - c.y + .04);
    p.needsUpdate = true; this.stain.geometry.computeBoundingSphere(); this.stain.position.copy(c);
  }
  /** Blue drops, then a blue fire that eats what it touches and leaves nothing. */
  private dissolve(dt: number) {
    const m = this.melt; this.drops.visible = this.stain.visible = !!m; if (!m) return;
    m.age += dt; const span = techTuning.solvent.meltTicks / hz, u = m.age / span; if (u >= 1) { this.melt = undefined; return; }
    for (let i = 0; i < DROPS; i++) {
      const s = i * .618 % 1, a = i * 2.4, r = 1.3 * Math.sqrt((i + .5) / DROPS), t = (m.age * (.7 + s) + s * 3) % 1;
      this.o.position.set(m.at.x + Math.cos(a) * r, m.at.y + .05 + t * (.5 + .6 * s), m.at.z + Math.sin(a) * r); this.o.scale.setScalar(.035 * (1 - t) * (1 - u) * (.5 + s)); this.o.updateMatrix(); this.drops.setMatrixAt(i, this.o.matrix);
    }
    this.drops.instanceMatrix.needsUpdate = true; const far = Math.min(1, .3 + u * 5); this.stain.scale.set(far, 1, far); (this.stain.material as T.MeshBasicMaterial).opacity = (1 - u) * (.85 + .15 * Math.sin(m.age * 23));
  }

  dispose() { this.relics.dispose(); for (const g of [this.root, this.shield.near, this.shield.far, this.lid.near, this.lid.far]) discard(g); this.pips.dispose(); this.drops.dispose(); }
}
