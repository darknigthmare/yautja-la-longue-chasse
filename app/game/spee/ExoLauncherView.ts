import * as T from 'three';
import {launcherModel, projectileModel} from './ExoLauncherModels';
import {flightTuning, launcherOf, stockLeft, swollen, type Launcher, type LauncherSlot} from './exoLaunchers';
import tuning from './data/exoHuntTuning.json';
import {bareOf, Reveal} from './yautjaVeil';
import type {ArmsKit} from './exoArsenal';
import {handheld, handling} from './exoHandling';
import {unfolded} from './ExoHandPoses';
import {extend} from './yautjaMechanics';
import type {HuntScene} from './exoHuntSession';
import type {ExoPoint} from './exoTerrain';

const {hz} = tuning.clock, {lerp, smoothstep} = T.MathUtils, {PI} = Math;
const FAR = 1.22, BOLTS = 10;
/** Metres per second in the air. What the rules decide at once still has to be seen leaving. */
const pace: Record<Launcher['shot'], number> = {bolt: 130, beam: 1e5, disc: 40, star: 40, bolas: 34, arrow: 88, net: 44, spear: 96, grenade: 20, missile: 48};
const thrown = (w: Launcher) => w.shot === 'disc' || w.shot === 'star' || w.shot === 'bolas' || w.shot === 'grenade' || w.id === 'net-ball';
/** How far a barrel has come down since its last shot. */
const rested = ({age, load}: {age: number; load: number}) => load ? 0 : smoothstep(age, 1, 1.5);
const several = (w: Launcher) => (w.carry ?? 1) > 1 && (w.mount === 'belt' || w.shot === 'bolas' || w.id === 'net-ball');
const shouldered = (w: Launcher) => w.mount === 'shoulder' || w.mount === 'twin';
export type Aim = {eye: T.Vector3; side: T.Vector3; axis: T.Vector3; first: boolean; pitch: number; dt: number; time: number; still: boolean; camera: T.PerspectiveCamera;
  places: ReadonlyMap<string, T.Vector3>; at: (p: ExoPoint) => T.Vector3};
type Sparks = (at: T.Vector3, count: number, color: number, speed: number, size?: number) => void;
type Shot = {w: Launcher; from: T.Vector3; to: T.Vector3; age: number; span: number; hit: boolean; weak: boolean; body?: T.Group; gain: number; done?: true};
/** One weapon as it is seen: on the body at rest, in the far fist, before the eye. */
type Worn = {w: Launcher; rest: T.Group[]; fist?: T.Group; near?: T.Group; loads: T.Group[]};

function discard(g: T.Object3D) { g.removeFromParent(); g.traverse(o => { if (o instanceof T.Mesh || o instanceof T.Line) { o.geometry.dispose(); (o.material as T.Material).dispose(); } }); }
const glow = (color: string | number, opacity = 1) => new T.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide});

/** Mesh thrown over a body: cords along and across half a sphere, then an edge that lies on the ground. */
function mesh() {
  const at: number[] = [], n = 14, m = 6, p = (i: number, j: number) => { const a = i / n * PI * 2, b = j / m * PI / 2, r = Math.sin(b) + (j === m ? .14 : 0); at.push(Math.cos(a) * r, Math.cos(b) + .03 * Math.sin(a * 5 + j), Math.sin(a) * r); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { p(i, j); p(i, j + 1); p(i, j + 1); p(i + 1, j + 1); }
  const lines = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)), new T.LineBasicMaterial({color: 0xb9c4c8, transparent: true, opacity: .9}));
  lines.name = 'cords'; return lines;
}

/** Cannons, discs, nets and guns: how they are carried, how they fire, what stays behind. Reads the rules, never drives them. */
export class ExoLauncherView {
  readonly root = new T.Group();
  private kit?: Pick<ArmsKit, 'caster' | 'ranged'>;
  private worn: Partial<Record<LauncherSlot, Worn>> = {};
  private body?: T.Group;
  private shots: Shot[] = [];
  private blasts: {at: T.Vector3; radius: number; age: number; color: T.Color}[] = [];
  private wake = 0;
  private kick = 0;
  private spin = 0;
  private turn = 0;
  /** Who is under a mesh, cords or ice. */
  private caught = new Map<string, string>();
  private readonly flown = new T.Vector3();
  private readonly bolts = Array.from({length: BOLTS}, () => {
    const core = new T.Mesh(new T.OctahedronGeometry(1, 1), new T.MeshBasicMaterial({fog: false, toneMapped: false})), halo = new T.Mesh(new T.SphereGeometry(1, 10, 8), glow(0xffffff, .4));
    const trail = new T.Mesh(new T.CylinderGeometry(.5, .12, 1, 8, 1, true).rotateX(PI / 2).translate(0, 0, -.5), glow(0xffffff, .8));
    core.add(halo); halo.scale.set(2.1, 2.1, 1.5); return {core, halo, trail};
  });
  private readonly spheres = [0, 1, 2].map(() => new T.Mesh(new T.SphereGeometry(1, 24, 16), glow(0xffffff, .5)));
  private readonly dots = [0, 1, 2].map(() => new T.Mesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({color: 0xff1f14, fog: false, toneMapped: false})));
  private readonly charge = new T.Mesh(new T.SphereGeometry(1, 16, 12), glow(0xffffff, .85));
  private readonly nets = [0, 1, 2, 3].map(mesh);
  /** What leaves a hidden hand takes shape on its way. */
  readonly reveal = new Reveal();
  /** The caster of the shoulder has left its bed. */
  awake = false;
  /** Asked by the hunter's light. */
  readonly light = {at: new T.Vector3(), power: 0, color: new T.Color(0x9beaff)};

  constructor(private readonly right: T.Group, private readonly left: T.Group, private readonly sparks: Sparks, private readonly shake: (k: number) => void) {
    for (const b of this.bolts) { b.core.visible = b.trail.visible = false; this.root.add(b.core, b.trail); }
    for (const o of [...this.spheres, ...this.dots, this.charge, ...this.nets]) { o.visible = false; this.root.add(o); }
  }
  /** Changes both weapons for good. True when something new must take the veil. */
  wear(kit: Pick<ArmsKit, 'caster' | 'ranged'>) {
    if (this.kit?.caster === kit.caster && this.kit.ranged === kit.ranged) return false;
    this.kit = kit;
    for (const slot of ['caster', 'ranged'] as const) {
      const w = kit[slot], old = this.worn[slot];
      if (old?.w === w) continue;
      if (old) { for (const g of [...old.rest, ...old.loads, ...old.fist ? [old.fist] : [], ...old.near ? [old.near] : []]) discard(g); this.shots = this.shots.filter(s => s.w !== old.w); }
      const model = launcherModel(w.id), copy = () => model.userData.extend ? launcherModel(w.id) : model.clone(true), next: Worn = {w, rest: [model], loads: []};
      if (w.mount === 'twin') next.rest.push(model.clone(true));
      // What is carried by several is seen by several.
      if (several(w)) for (let i = 1; i < w.carry!; i++) next.rest.push(copy());
      if (!shouldered(w) && w.mount !== 'helmet') {
        next.fist = copy(); next.near = copy(); next.rest.forEach(g => extend(g, 0));
        const wrist = w.mount === 'wrist' && w.shot !== 'star';
        (wrist || w.shot === 'arrow' ? this.left : this.right).add(next.near); next.near.position.set(0, wrist ? -.004 : -.012, wrist ? .02 : -.15);
      }
      if (w.shot !== 'bolt' && w.shot !== 'beam' && w.shot !== 'net') for (let i = 0; i < Math.max(w.carry ?? 1, 1); i++) { const g = i ? next.loads[0].clone(true) : projectileModel(w.id); g.visible = false; next.loads.push(g); this.root.add(g); }
      this.worn[slot] = next;
    }
    this.mount();
    return true;
  }
  equip(hunter: T.Group) { this.body = hunter; this.mount(); }
  private mount() {
    if (!this.body) return;
    const trunk = this.body.children[0], elbow = trunk.getObjectByName('elbow-1')!;
    for (const slot of ['caster', 'ranged'] as const) {
      const v = this.worn[slot]; if (!v) continue;
      const {w, rest: [a, b], fist} = v;
      const put = (g: T.Group, x: number, y: number, z: number, scale: number, rx = 0, ry = 0, rz = 0) => { g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(scale); };
      if (shouldered(w)) { put(a, -.25, .7, .06, 1.15); if (b) { put(b, .25, .7, .06, 1.15); trunk.add(b); } }
      else if (w.mount === 'helmet') put(a, -.14, 1.06, 0, 1.05, 0, 0, .35);
      else if (w.mount === 'wrist' && w.shot !== 'star') { put(a, 0, -.27, -.01, 1.3, -PI / 2); elbow.add(a); fist!.visible = false; continue; }
      else if (w.mount === 'wrist') { put(a, -.105, -.16, 0, 1, 0, 0, 0); a.rotation.set(-PI / 2, 0, 0); elbow.add(a); }
      else if (w.mount === 'back') {
        a.updateMatrixWorld(true); const box = new T.Box3().setFromObject(a.clone(true)), mid = box.getCenter(new T.Vector3());
        put(a, 0, 0, 0, w.id === 'great-bow' ? 1 : 1.1, PI / 2, .6, PI / 2); if (w.shot === 'missile') a.rotation.set(-.12, 0, 0);
        mid.multiplyScalar(a.scale.x).applyEuler(a.rotation); a.position.set(w.shot === 'missile' ? 0 : -.04, .46, w.shot === 'missile' ? .4 : .45).sub(mid);
      }
      else if (thrown(w)) put(a, w.mount === 'belt' ? .15 : slot === 'ranged' && w.mount === 'thigh' ? -.29 : .29, w.mount === 'belt' ? .02 : w.mount === 'thigh' ? -.26 : -.1, w.mount === 'belt' ? .26 : w.mount === 'thigh' ? 0 : .2, w.id === 'six-shuriken' ? .85 : w.id === 'bolas' ? .75 : 1.15, 0, w.mount === 'belt' ? PI / 2 : w.mount === 'thigh' ? 0 : -.8, 0);
      // Barrel down along the thigh.
      else put(a, slot === 'caster' ? -.33 : .33, .03, .16, 1.15, -PI / 2 + .3, slot === 'caster' ? .25 : -.25, 0);
      trunk.add(a);
      if (several(w)) v.rest.forEach((g, i) => { if (!i) return; g.rotation.copy(a.rotation); g.scale.copy(a.scale); g.position.copy(a.position).add(w.mount === 'belt' ? new T.Vector3(-.13 * i, 0, .012 * (i % 2)) : new T.Vector3(-.015 * i, .015 * i, -.15 * i)); trunk.add(g); });
      if (fist) { fist.scale.setScalar(FAR); fist.visible = false; trunk.add(fist); }
    }
    this.body.userData.cloaked = undefined;
  }

  /** The weapon in the fist or on the forearm right now, and how far its gesture went. */
  held({session}: HuntScene): {w: Launcher; age: number; load: number; slot: LauncherSlot; arm: 'left' | 'right' | 'bow'; /** 0 at rest, 1 in guard. */ out: number; /** Used as a blade right now. */ cut: boolean} | undefined {
    const {hunt, now, hands, kit} = session, drawn = (['ranged', 'caster'] as const).find(s => handheld(kit, s) && hands.out[s] > 0), last = hunt.swell?.slot ?? (hunt.fired && now - hunt.fired.tick < flightTuning.drawnTicks ? hunt.fired.slot : undefined), slot = drawn ?? last, v = slot && this.worn[slot];
    if (!slot || !v?.fist) return;
    const {w} = v, shot = hunt.fired?.id === w.id; if (!drawn && !hunt.swell && !shot) return;
    return {w, slot, out: drawn ? hands.out[slot] : 1, cut: hunt.blade?.arm === slot, age: hunt.swell ? 0 : shot ? (now - hunt.fired!.tick) / hz : 99, load: hunt.swell ? swollen(w, now - hunt.swell.from) : 0, arm: w.shot === 'arrow' ? 'bow' : w.mount === 'wrist' && w.shot !== 'star' ? 'left' : 'right'};
  }
  private muzzle(w: Launcher, a: Aim) {
    const out = a.eye.clone(), {side, axis, first} = a, arm = w.mount === 'wrist' && w.shot !== 'star';
    if (w.mount === 'helmet') { out.addScaledVector(side, -.16).addScaledVector(axis, .25); out.y += .16; return out; }
    if (shouldered(w)) { const s = w.mount === 'twin' && this.turn++ % 2 ? 1 : -1; out.addScaledVector(side, s * (first ? .34 : .37)).addScaledVector(axis, first ? .62 : .4); out.y += .08; return out; }
    if (w.mount === 'back' && w.shot === 'missile') { out.addScaledVector(side, (this.turn++ % 3 - 1) * .12).addScaledVector(axis, first ? .3 : -.3); out.y += .25; return out; }
    out.addScaledVector(side, arm ? -.24 : first ? .2 : .32).addScaledVector(axis, first ? 1 : .85); out.y -= first ? .13 : .1; return out;
  }
  private leave(w: Launcher, a: Aim, aim: string | undefined, gain: number) {
    if (w.chain) { this.flown.copy(this.muzzle(w, a)); return; }
    const from = this.muzzle(w, a), prey = aim ? a.places.get(aim) : undefined, to = prey ? prey.clone().setY(prey.y + 1) : a.eye.clone().addScaledVector(a.axis, w.range);
    const v = Object.values(this.worn).find(o => o.w === w), body = w.blast ? undefined : v?.loads.find(g => !this.shots.some(s => s.body === g));
    if (this.shots.length < 24) this.shots.push({w, from, to, age: 0, span: Math.max(.06, from.distanceTo(to) / pace[w.shot]), hit: !!prey, weak: false, body, gain});
    this.light.color.set(w.tint);
    if (w.charge !== undefined) this.sparks(from, w.volley ? 3 : 7, this.light.color.getHex(), 2.4, .03);
  }
  private events(scene: HuntScene, a: Aim) {
    const unseen = scene.events.some(e => e.type === 'cloak' && !e.on);
    for (const e of scene.events) {
      if ((e.type === 'plasma' || e.type === 'launch') && e.by) { const w = launcherOf(e.by)!; this.kick = 1; const old = this.shots.length; this.leave(w, a, e.aim, (e.blow?.damage ?? w.damage) / w.damage);
        if (unseen) for (const body of new Set([...this.shots.slice(old).flatMap(s => s.body ?? []), ...scene.session.hunt.flight?.id === w.id ? Object.values(this.worn).find(v => v.w === w)?.loads.slice(0, 1) ?? [] : []])) this.reveal.start(body, .24); }
      if (e.type === 'wound' && e.by) for (const s of this.shots) if (s.w.id === e.by && !s.age) s.weak ||= e.weak;
      if (e.type === 'wound' && e.by && launcherOf(e.by)?.chain) { const p = a.places.get(e.id); if (p) { this.sparks(p.clone().setY(p.y + 1), e.weak ? 24 : 14, e.weak ? 0xffc36b : 0x9c1a26, 4.6); this.sparks(p.clone().setY(p.y + 1), 8, 0xdff4ff, 5, .03); } }
      if (e.type === 'netted' && launcherOf(e.by)) this.caught.set(e.id, e.by); // A wave or a wire holds without a net.
      if (e.type === 'caught') this.sparks(this.muzzle(launcherOf(e.by)!, a), 6, 0xdff4ff, 1.6, .025);
      if (e.type === 'stuck') this.sparks(this.flown, 10, 0x8d7f66, 2.6);
      if (e.type === 'blast') {
        const w = launcherOf(e.by)!, at = a.at(e.at), color = new T.Color(w.tint); at.y += .3;
        this.blasts.push({at, radius: w.blast![0], age: 0, color}); this.sparks(at, 60, color.getHex(), 9, .07); this.sparks(at, 20, 0x5b5148, 6, .09); this.shake(Math.max(0, 1 - at.distanceTo(a.eye) / 30));
      }
    }
  }

  update(scene: HuntScene, a: Aim, shown: boolean, busy: boolean) {
    const {hunt, now} = scene.session, {dt, still} = a, caster = this.worn.caster, sight = scene.session.sight;
    this.light.power = 0;
    if (!shown) { this.shots = []; this.blasts = []; this.caught.clear(); for (const v of Object.values(this.worn)) for (const g of v.loads) g.visible = false; return; }
    this.events(scene, a);
    this.kick = Math.max(0, this.kick - dt * 5);
    const held = busy ? undefined : this.held(scene), loading = hunt.swell?.slot === 'caster', recent = hunt.fired?.slot === 'caster' && now - hunt.fired.tick < flightTuning.drawnTicks * 2;
    const alert = loading || recent || !!sight && !!caster && sight.distance <= caster.w.range;
    this.awake = !!caster && alert; this.wake = lerp(this.wake, alert ? 1 : 0, 1 - Math.exp(-dt * 7)); this.spin += dt * (hunt.volley && caster?.w.turns ? 34 : loading ? 8 : 0);
    // Folded against the back until the mask finds someone, then up on its arm and along the gaze.
    if (caster && (shouldered(caster.w) || caster.w.mount === 'helmet')) for (const g of caster.rest) {
      const gun = g.getObjectByName('gun')!, helmet = caster.w.mount === 'helmet', asleep = 1 - this.wake;
      g.visible = true; g.rotation.x = helmet ? 0 : 1.05 * asleep;
      gun.rotation.x = helmet ? a.pitch * this.wake : a.pitch * this.wake + .75 * asleep; gun.position.z = .05 * this.kick * this.wake;
      const crown = g.getObjectByName('crown'); if (crown) crown.rotation.z = this.spin;
    }
    for (const slot of ['caster', 'ranged'] as const) {
      const v = this.worn[slot]; if (!v?.fist) continue;
      const mine = held?.slot === slot && (held.out > handling.swap || v.w.mount === 'wrist' && v.w.shot !== 'star'), gone = thrown(v.w) && stockLeft(hunt.stock, v.w) < 1, wrist = v.w.mount === 'wrist' && v.w.shot !== 'star';
      const flying = thrown(v.w) && mine && held.age < .45;
      // Two gauntlets for one arm: the last one used stays on.
      const covered = wrist && slot === 'caster' && this.worn.ranged?.w.mount === 'wrist' && this.worn.ranged.w.shot !== 'star' && hunt.fired?.slot === 'ranged' || wrist && slot === 'ranged' && this.worn.caster?.w.mount === 'wrist' && hunt.fired?.slot !== 'ranged';
      if (several(v.w)) { const left = stockLeft(hunt.stock, v.w) - Number(mine && !flying); v.rest.forEach((g, i) => { g.visible = i < left; }); }
      else v.rest[0].visible = !gone && !covered && (wrist || !mine);
      v.fist.visible = !wrist && mine && !flying && !gone; v.near!.visible = wrist ? !covered : mine && !flying && !gone;
      if (held?.slot === slot) { const k = unfolded(held.out); extend(v.fist, k); extend(v.near, k); }
      if (v.w.shot === 'arrow') for (const g of [v.near!, v.fist]) this.string(g, held?.load ?? 0, v.loads.length > 0 && stockLeft(hunt.stock, v.w) > 0 && !!hunt.swell);
      const loaded = v.w.id === 'fork-gun' ? stockLeft(hunt.stock, v.w) > 0 && (!mine || held.age > .5 || !!hunt.swell) : true;
      if (v.w.id === 'fork-gun') for (const g of [...v.rest, v.fist, v.near!]) { const f = g.getObjectByName('loaded'); if (f) f.visible = loaded; }
      if (mine && !wrist) for (const g of [v.near!]) g.position.z = -.15 + .06 * this.kick * (v.w.charge === undefined ? .7 : 1);
    }
    this.travel(a); this.chain(scene, a); this.ground(scene, a); this.hold(scene, a, now);
    this.blasts = this.blasts.filter(b => (b.age += dt) < .55);
    this.spheres.forEach((m, i) => {
      const b = this.blasts[i]; m.visible = !!b; if (!b) return;
      const k = b.age / .55; m.position.copy(b.at); m.scale.setScalar(b.radius * (still ? .7 : .25 + .75 * Math.sqrt(k))); m.material.color.copy(b.color); m.material.opacity = (still ? .25 : .6) * (1 - k) ** 1.6;
      this.light.at.copy(b.at); this.light.color.copy(b.color); this.light.power = still ? 6 : 60 * (1 - k);
    });
    // Three red dots in a triangle on whoever the mask holds.
    const slotLaser = this.worn.ranged?.w.laser && (hunt.swell?.slot === 'ranged' || held?.slot === 'ranged'), guided = slotLaser ? this.worn.ranged!.w : caster?.w;
    const spot = sight && guided && (slotLaser || !guided.bare && guided.mount !== 'hand' && guided.mount !== 'wrist') && sight.distance <= guided.range && this.wake > .3 ? a.places.get(sight.id) : undefined;
    this.dots.forEach((m, i) => {
      m.visible = !!spot; if (!spot) return;
      const to = a.camera.position.clone().sub(spot).normalize(), far = a.camera.position.distanceTo(spot), r = Math.max(.07, far * .0052) * (1 + .1 * Math.sin(a.time * 7)), t = PI / 2 + i / 3 * PI * 2;
      const across = new T.Vector3(to.z, 0, -to.x).normalize(); m.position.copy(spot).addScaledVector(to, .75).addScaledVector(across, Math.cos(t) * r); m.position.y += 1 + Math.sin(t) * r; m.scale.setScalar(Math.max(.018, far * .0018));
    });
    // Light gathers at the mouth while the trigger is held.
    const swell = hunt.swell && this.worn[hunt.swell.slot], load = swell ? swollen(swell.w, now - hunt.swell!.from) : 0;
    this.charge.visible = !!swell && swell.w.charge !== undefined;
    if (this.charge.visible) {
      const turn = this.turn; this.charge.position.copy(this.muzzle(swell!.w, a)); this.turn = turn; this.charge.scale.setScalar((.015 + .06 * load) * (still ? 1 : 1 + .12 * Math.sin(a.time * 40))); this.charge.material.color.set(swell!.w.tint);
      this.light.at.copy(this.charge.position); this.light.color.set(swell!.w.tint); this.light.power = still ? 3 : 3 + 14 * load;
    }
  }
  private string(g: T.Group, load: number, nocked: boolean) {
    const line = g.getObjectByName('string') as T.Line | undefined; if (!line) return;
    const at = line.geometry.attributes.position as T.BufferAttribute; if (at.getZ(1) !== .2 + .42 * load) { at.setZ(1, .2 + .42 * load); at.needsUpdate = true; }
    let arrow = g.getObjectByName('nocked'); if (!arrow && nocked) { arrow = Object.values(this.worn).find(v => v.w.shot === 'arrow')!.loads[0].clone(true); bareOf(arrow); arrow.name = 'nocked'; arrow.rotation.set(0, 0, 0); g.add(arrow); }
    if (arrow) { arrow.visible = nocked; arrow.position.set(0, 0, -.22 + .42 * load); arrow.scale.setScalar(1); }
  }
  /** Bolts, beams and everything a barrel sends straight ahead. */
  private travel(a: Aim) {
    let i = 0; for (const b of this.bolts) b.core.visible = b.trail.visible = false;
    for (const s of this.shots) {
      s.age += a.dt; const {w} = s, k = Math.min(1, s.age / s.span), beam = w.shot === 'beam', b = w.shot === 'bolt' || beam || w.shot === 'net' ? this.bolts[i] : undefined, at = s.from.clone().lerp(s.to, k);
      if (b) {
        i++; const girth = Math.max(.07, at.distanceTo(a.camera.position) * .01) * (w.volley ? .62 : 1) * Math.sqrt(s.gain) * (w.id === 'round-caster' ? 1.5 : 1);
        b.core.position.copy(at); b.core.lookAt(s.to.x * 2 - s.from.x, s.to.y * 2 - s.from.y, s.to.z * 2 - s.from.z); b.trail.position.copy(at); b.trail.quaternion.copy(b.core.quaternion);
        b.halo.material.color.set(w.tint); b.trail.material.color.set(w.tint); b.core.material.color.set(w.tint).lerp(new T.Color(0xffffff), w.id === 'omni-dark' ? 0 : .55);
        if (w.shot === 'net') { b.core.visible = false; const net = this.nets.find(n => !n.userData.on); if (net && k < 1) { net.userData.on = true; net.visible = true; net.position.copy(at); net.quaternion.copy(b.core.quaternion); net.rotateX(PI / 2); net.scale.set(.25 + 1.1 * k, .35, .25 + 1.1 * k); } }
        else if (beam) { const fade = Math.max(0, 1 - s.age / (w.volley ? .11 : .26)); b.trail.visible = fade > 0; b.trail.position.copy(s.to); b.trail.scale.set(girth * 1.1 * fade, girth * 1.1 * fade, s.from.distanceTo(s.to)); }
        else { b.core.visible = b.trail.visible = k < 1; b.core.scale.set(girth, girth, w.volley ? .4 : .6); const tail = Math.min(w.volley ? 4 : 9, s.from.distanceTo(at)); b.trail.scale.set(girth * 1.7, girth * 1.7, Math.max(.01, tail)); }
        if (k < 1 || beam) { this.light.at.copy(beam ? s.to : at); this.light.color.set(w.tint); this.light.power = a.still ? 0 : beam ? 16 : 22; }
      } else if (s.body) {
        s.body.visible = k < 1; s.body.position.copy(at); if (w.shot === 'arrow' || w.shot === 'bolas') s.body.position.y += Math.sin(k * PI) * s.from.distanceTo(s.to) * .02; s.body.lookAt(s.from); s.body.scale.setScalar(1.3); if (w.shot === 'bolas') s.body.rotateX(s.age * 24); else s.body.rotateZ(s.age * 12);
        if (k < 1 && this.reveal.showing(s.body)) this.sparks(at, 2, 0xcfeaff, 1.4, .045);
        if (w.shot === 'missile' && k < 1) { this.sparks(at, 1, 0xffb066, .8, .05); this.light.at.copy(at); this.light.color.set(0xffb066); this.light.power = a.still ? 0 : 10; }
      }
      if (k === 1 && !s.done) {
        s.done = true; if (s.body) s.body.visible = false; const energy = w.charge !== undefined || w.shot === 'missile', hue = new T.Color(w.tint).getHex();
        if (s.hit) { if (energy) this.sparks(s.to, w.volley ? 7 : 20, hue, 5.5, .05); this.sparks(s.to, s.weak ? 18 : w.shot === 'net' ? 0 : 9, s.weak ? 0xffc36b : 0x9c1a26, 4.2); if (w.splash) this.blasts.push({at: s.to.clone(), radius: w.splash[0] * .45, age: .2, color: new T.Color(w.tint)}); }
      }
    }
    this.shots = this.shots.filter(s => !s.done || s.w.shot === 'beam' && s.age < .26);
  }
  /** The disc between two bodies, then back towards the hand. */
  private chain({session: {hunt, now}}: HuntScene, a: Aim) {
    const f = hunt.flight; if (!f) return;
    const v = Object.values(this.worn).find(o => o.w.id === f.id), body = v?.loads[0]; if (!v || !body) return;
    const from = f.hits.length || f.home ? a.at(f.at) : a.at(f.at).setY(a.eye.y - .2), prey = f.prey ? a.places.get(f.prey) : undefined, to = f.home ? a.eye.clone().addScaledVector(a.side, .3) : (prey ?? a.at(f.to)).clone();
    if (f.hits.length || f.home) from.y += 1; if (!f.home) to.y += 1;
    const k = T.MathUtils.clamp((now - f.since) / Math.max(1, f.next - f.since), 0, 1), bow = Math.sin(k * PI) * from.distanceTo(to) * (f.home ? .12 : .05), at = from.lerp(to, k);
    at.addScaledVector(a.side, f.home ? bow : -bow * .5); at.y += bow * .3; this.flown.lerp(at, 1 - Math.exp(-a.dt * 26));
    // Flat like a wheel lying down, a little banked, and turning fast.
    body.visible = true; body.position.copy(this.flown); body.rotation.set(0, 0, PI / 2 + (f.home ? -.3 : .22), 'ZYX'); body.rotateX(a.time * (a.still ? 6 : 38)); body.scale.setScalar(Math.max(1.25, this.flown.distanceTo(a.camera.position) * .05));
    if (this.reveal.showing(body)) this.sparks(this.flown, 2, 0xcfeaff, 1.4, .045);
    if (v.w.shot === 'disc') { this.light.at.copy(this.flown); this.light.color.set(v.w.tint); this.light.power = a.still ? 1 : 3; }
  }
  /** Shafts to take back and charges about to burst. */
  private ground({session: {hunt, now}}: HuntScene, a: Aim) {
    for (const v of Object.values(this.worn)) {
      if (!v.loads.length) continue;
      const free = v.loads.filter(g => !this.shots.some(s => s.body === g) && !(hunt.flight?.id === v.w.id && g === v.loads[0])); let i = 0;
      const busy = this.shots.filter(s => s.w === v.w).length;
      const stuck = hunt.shafts.filter(p => p.id === v.w.id); for (const p of stuck.slice(0, stuck.length - busy)) { const g = free[i++]; if (!g) break; g.visible = true; g.position.copy(a.at(p)); g.scale.setScalar(1.35); const star = v.w.shot === 'star'; g.position.y += star ? .12 : .34; g.rotation.set(star ? .3 : -PI / 2 + .32, .5 + p.tick % 7, star ? .25 : 0, 'YXZ'); }
      for (const f of hunt.fuses) if (f.id === v.w.id) {
        const g = free[i++]; if (!g) break; const t = Math.min(1, (now - f.from) / Math.max(1, (f.at - f.from) * .62)), end = a.at(f), from = a.eye.clone().addScaledVector(a.side, .3);
        end.y += .06; g.visible = true; g.position.lerpVectors(from, end, t); g.position.y += 3 * t * (1 - t); g.rotation.set(t * 8, 0, t * 5); g.scale.setScalar(1.5);
        if (t === 1 && Math.sin((now - f.from) * 1.1) > 0) { this.light.at.copy(end).setY(end.y + .4); this.light.color.set(v.w.tint); this.light.power = a.still ? 3 : 14; }
      }
      for (; i < free.length; i++) free[i].visible = false;
    }
  }
  private hold({session: {hunt}}: HuntScene, a: Aim, now: number) {
    const flying = this.nets.filter(n => n.userData.on); let i = 0; const rest = this.nets.filter(n => !n.userData.on);
    for (const [id, by] of this.caught) {
      const actor = hunt.actors[id], at = a.places.get(id), net = rest[i], w = launcherOf(by)!;
      if (actor?.mode !== 'held' || !at) { this.caught.delete(id); continue; }
      if (!net) continue; i++;
      const ice = w.shot === 'grenade', cords = w.shot === 'bolas', pull = a.still ? 0 : .04 * Math.sin(now * .8 + i); net.visible = true; net.position.copy(at); net.rotation.set(0, i, 0); net.scale.set(cords ? .85 : 1.6 + pull, cords ? 1.1 : 2.1 - pull, cords ? .85 : 1.6 + pull);
      net.material.color.set(ice ? 0x9fe9ff : cords ? 0xff5a3a : 0xb9c4c8).multiplyScalar(cords && !a.still ? .7 + .5 * Math.abs(Math.sin(now * .9)) : 1);
      if ((ice || cords) && !a.still && now % 9 === 0) this.sparks(at.clone().setY(at.y + 1), 1, ice ? 0xcdf4ff : 0xff9a7a, 1.2, .03);
    }
    for (; i < rest.length; i++) rest[i].visible = false;
    for (const n of flying) n.userData.on = false;
  }

  /** Arms before the eye while a launcher speaks. */
  near(h: NonNullable<ReturnType<ExoLauncherView['held']>>, narrow: number, bob: number) {
    const {right, left} = this, kick = this.kick, {w, load, age} = h;
    const v = this.worn[h.slot]!;
    if (h.arm === 'bow') { left.position.set(-.05 * narrow, -.16 + bob, -.62); left.rotation.set(.05, .06, -.35); right.position.set((.1 + .04 * load) * narrow, -.17 + bob, -.42 + .22 * load - .1 * (1 - Math.min(1, age * 3))); right.rotation.set(.1, .25, .3); v.near!.rotation.set(-.05, -.06, .15); return; }
    if (h.arm === 'left') { left.position.set(-.17 * narrow, -.2 + bob + .03 * kick, -.5 + .07 * kick); left.rotation.set(.06 + .1 * kick, -.08, -.08); return; }
    if (thrown(w)) { const k = 1 - smoothstep(age, 0, .45); right.position.set((.3 - .24 * k) * narrow, -.28 + .2 * k, -.48 - .22 * k); right.rotation.set(.1 - .3 * k, .35 * k, .2); v.near!.rotation.set(0, 0, PI / 2 - .3); return; }
    const long = w.mount === 'back', low = rested(h);
    right.position.set((long ? .19 : .21) * narrow, -.24 + bob + .02 * kick, -.44 + .06 * kick); right.rotation.set(.04 + .14 * kick, .05, 0); v.near!.rotation.set(-.02, -.03, 0);
    if (long) { left.position.set((-.02) * narrow, -.3 + bob, -.66); left.rotation.set(.2, -.55, .3); }
    for (const g of long ? [right, left] : [right]) { g.position.y -= .07 * low; g.rotation.x -= .22 * low; }
  }
  /** The same on the whole body; the weapon follows the fist and keeps the bearing of the gaze. */
  far(h: NonNullable<ReturnType<ExoLauncherView['held']>>, hunter: T.Group, pitch: number) {
    const part = (n: string) => hunter.getObjectByName(n)!, trunk = hunter.children[0], a = part('shoulder1').rotation, e = part('elbow1'), b = part('shoulder-1').rotation, f = part('elbow-1'), up = PI / 2 + pitch, {w} = h;
    if (h.arm === 'bow') { b.set(up, .1, 0); f.rotation.x = 0; a.set(up - .1, -.5, .5 + .25 * h.load); e.rotation.x = .7 + 1.1 * h.load; trunk.rotation.y -= .35; }
    else if (h.arm === 'left') { b.set(up - .15 + .1 * this.kick, .15, 0); f.rotation.x = .15; trunk.rotation.y += .1; }
    else if (thrown(w)) { const k = 1 - smoothstep(h.age, 0, .5), rest = 1 - smoothstep(h.age, .5, .9), low = 1 - rest; a.set(lerp(1.1 + .55 * k, .45, low), lerp(-.75 + 1.1 * (1 - k), 0, low), lerp(.3, .16, low)); e.rotation.x = .9 - .7 * k; trunk.rotation.y += .35 * k; trunk.rotation.x -= .14 * k; }
    else if (w.mount === 'back') { a.set(up - .55 + .1 * this.kick, .2, .1); e.rotation.x = .75; b.set(up - .25, -.5, 0); f.rotation.x = .3; }
    else { a.set(up - .12 + .12 * this.kick, .1, 0); e.rotation.x = .12; }
    // Carried low when nobody is in front of it.
    const low = thrown(w) || h.arm === 'left' ? 0 : rested(h); if (!low) return;
    const bow = h.arm === 'bow', pair = bow || w.mount === 'back'; a.set(lerp(a.x, .5, low), lerp(a.y, bow ? 0 : -.15, low), lerp(a.z, .16, low)); e.rotation.x = lerp(e.rotation.x, bow ? .3 : .8, low);
    if (pair) { b.set(lerp(b.x, bow ? .45 : .75, low), lerp(b.y, bow ? 0 : -.75, low), lerp(b.z, -.16, low)); f.rotation.x = lerp(f.rotation.x, bow ? .5 : .95, low); } if (bow) trunk.rotation.y += .35 * low;
  }
  /** Once the arms are where they will be drawn: the weapon follows the fist. */
  grip(h: NonNullable<ReturnType<ExoLauncherView['held']>>, hunter: T.Group, pitch: number, turn?: (r: T.Euler) => void, time = 0) {
    const v = this.worn[h.slot]!, trunk = hunter.children[0], fist = hunter.getObjectByName(h.arm === 'bow' ? 'elbow-1' : 'elbow1')!, {w} = h;
    const flail = h.cut && w.shot === 'bolas';
    if (v.near) { if (turn) turn(v.near.rotation); if (flail) v.near.rotateX(time * 22); }
    if (v.fist && v.fist.visible) { fist.updateWorldMatrix(true, false); trunk.worldToLocal(fist.localToWorld(v.fist.position.set(0, -.37, -.02))); const low = rested(h); v.fist.rotation.set(pitch * (1 - low) - trunk.rotation.x - .45 * low, -trunk.rotation.y, 0, 'YXZ'); if (thrown(w)) { v.fist.rotation.z = 1.2; /* Seen from behind, a flat thing shows a little of its face. */ v.fist.rotation.y += .85; } if (turn) turn(v.fist.rotation); if (flail) v.fist.rotateX(time * 22); }
  }
  dispose() { for (const v of Object.values(this.worn)) for (const g of [...v.rest, ...v.loads, ...v.fist ? [v.fist] : [], ...v.near ? [v.near] : []]) discard(g); this.root.traverse(o => { if (o instanceof T.Mesh || o instanceof T.Line) { o.geometry.dispose(); (o.material as T.Material).dispose(); } }); }
}
