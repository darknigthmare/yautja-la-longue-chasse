import {bodyTuning} from './exoBody';
import {swingTicks} from './exoHunt';
import * as T from 'three';
import tuning from './data/exoHuntTuning.json';
import {animateHunter} from './models';
import {hold as close, veilOf} from './yautjaHunter';
import {hunterLook} from './yautjaRoster';
import {Reveal, Veil} from './yautjaVeil';
import {decoyCase} from './ExoGadgetView';
import {weaponModel, wristModel} from './ExoArsenalModels';
import {armProfile, kitOf, newLoadout, type ArmsKit, type SwingStyle} from './exoArsenal';
import {ExoLauncherView} from './ExoLauncherView';
import type {ExoPoint} from './exoTerrain';
import {swingOf} from './exoSecond';
import {handling, restOf} from './exoHandling';
import {RiteHands} from './ExoRiteHands';
import {careFar, careNear, catchFar, catchNear, drawFar, drawNear, gesture, idleFar, idleKind, idleNear, idleWeapon, limbsOf, still, unfolded} from './ExoHandPoses';
import type {HuntScene} from './exoHuntSession';
import {extend} from './yautjaMechanics';
import type {ExoSurface} from './exoSurface';

const {plasma, parry, hunter: body} = tuning;
const red = 0xff4a35, mint = 0x89efdc;
const SPARKS = 140;
const {smoothstep, lerp} = T.MathUtils;

const across = (x: number[], y: number[], z: number[]) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(...x), new T.Vector3(...y), new T.Vector3(...z)));
/** The forearm across the chest: its back to the eye to be read, its back to the enemy to hold the fan. */
const level = new T.Quaternion();
const reading = across([0, -.66, .75], [0, .75, .66], [-1, 0, 0]), warding = across([0, 1, 0], [0, 0, -1], [-1, 0, 0]);
/** Far bodies carry the same weapons a little larger, or thin shafts would vanish. */
const FAR = 1.22;
type Hold = {model: T.Group; box: T.Box3};
const lash = (g: T.Object3D | undefined, k: number, time: number) => { (g?.userData.lash as ((k: number, time: number) => void) | undefined)?.(k, time); };
function discard(g: T.Object3D) { g.removeFromParent(); g.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.Material).dispose(); if (o instanceof T.InstancedMesh) o.dispose(); } }); }
function hold(id: string, scale = 1): Hold {
  const model = weaponModel(id); lash(model, 0, 0); model.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(model); model.scale.setScalar(scale); model.visible = false;
  return {model, box};
}
/** Seconds the blades of the wrist take to come out, then to go home. */
const slide = {out: .17, home: .26};
/** The room a shut weapon takes: only what is drawn counts. */
function shutBox(g: T.Object3D, box: T.Box3) {
  const p = new T.Vector3(); box.makeEmpty();
  g.traverse(o => { if (!(o instanceof T.Mesh) || !o.visible) return; const at = o.geometry.getAttribute('position') as T.BufferAttribute, n = Math.min(at.count, o.geometry.drawRange.count); for (let i = 0; i < n; i++) box.expandByPoint(p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld)); });
}
/** How the weapon turns in the fist: up or down, across, then edge first, for each kind of blow. */
function turn(style: SwingStyle, back: number, across: number, u: number, active: boolean, first: boolean, out: T.Euler) {
  const {PI} = Math;
  switch (style) {
    case 'thrust': return out.set(.04, 0, 0, 'ZYX');
    // The shaft turns like a wheel in front of the hunter, one turn and a half.
    case 'spin': return out.set(PI / 2 * (1 - .12 * back), PI / 2, active ? -PI * 3 * u : .5 * back, 'ZYX');
    case 'sweep': return out.set(.95 - .1 * back - .62 * across, first ? 0 : -1.15 * back + 1.25 * across, -1.1 - .3 * across, 'YXZ');
    case 'chop': return out.set(first ? 1 - .7 * across : 1.15 + .95 * back - 1.25 * across, 0, first ? -.4 : 0, 'YXZ');
    case 'lash': return out.set(.4 + .8 * back - (first ? .36 : .2) * across, 0, 0, 'YXZ');
    case 'stab': return out.set(first ? .5 - .2 * across : .2 - .15 * across, first ? .5 : 0, -.9, 'YXZ');
    default: return out.set(0, 0, 0, 'YXZ');
  }
}

/** The trace of an edge in the air: a crescent that opens with the blow and thins out behind it. */
function crescent() {
  const at: number[] = [], fade: number[] = [], index: number[] = [], n = 36;
  for (let i = 0; i <= n; i++) for (const [r, k] of [[.62, 0], [.9, .55], [1, 1]]) {
    const a = i / n * Math.PI * 2;
    at.push(Math.cos(a) * r, Math.sin(a) * r, 0); fade.push(i / n, k);
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const p = i * 3 + k, q = p + 3; index.push(p, q, p + 1, p + 1, q, q + 1); }
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)).setAttribute('along', new T.Float32BufferAttribute(fade, 2));
  geo.setIndex(index);
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({
    uniforms: {uSpan: {value: 0}, uHead: {value: 0}, uGlow: {value: 0}, uTint: {value: new T.Color(0xcfe9f2)}},
    vertexShader: `attribute vec2 along; uniform float uSpan,uHead; varying vec2 vAlong;
      void main(){ vAlong=along; float a=uHead-(1.-along.x)*uSpan, r=length(position.xy);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(cos(a)*r,sin(a)*r,0.,1.); }`,
    fragmentShader: `uniform float uGlow; uniform vec3 uTint; varying vec2 vAlong;
      void main(){ float k=vAlong.y*vAlong.y*pow(vAlong.x,1.7)*smoothstep(1.,.96,vAlong.x); gl_FragColor=vec4(uTint*k*uGlow,1.); }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 6;
  return mesh;
}

/** The forearm of the hunter seen from the mask: the same hide, the same gauntlet, the same claws as the body.
 * In the space of the arm the fingers point ahead and the wrist lies at the origin. */
function forearm(hunter: T.Object3D, s: -1 | 1) {
  const arm = new T.Group(), out = new T.Vector3(0, s, 0), up = new T.Vector3(0, 0, 1);
  for (const c of hunter.getObjectByName('elbow' + s)!.children) if (c.userData.own) arm.add(c.clone(true));
  arm.name = 'hunt-arm' + s; arm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(out, up, new T.Vector3().crossVectors(out, up)));
  arm.position.set(0, -.012, .3); return arm;
}

function reticle() {
  const v: number[] = [];
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + Math.PI / 2, at = (r: number, d: number) => [Math.cos(a + d) * r, Math.sin(a + d) * r, 0];
    const tip = at(.55, 0), l = at(1.05, .24), r = at(1.05, -.24);
    v.push(...tip, ...l, ...l, ...r, ...r, ...tip);
  }
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3));
  const lines = new T.LineSegments(geo, new T.LineBasicMaterial({color: mint, transparent: true, opacity: .9, depthTest: false, depthWrite: false, fog: false}));
  lines.renderOrder = 20; lines.frustumCulled = false;
  return lines;
}

type Spark = {p: T.Vector3; v: T.Vector3; life: number; span: number; size: number; color: number};

/** Everything the hunter carries and every contact. Reads the rules, never drives them. */
export class ExoCombatView {
  readonly root = new T.Group();
  private readonly rig = new T.Group();
  /** The veil over the arms seen from inside, and what shows through on a weapon that leaves the hand. */
  private readonly cloth = new Veil(this.rig, new T.Vector3(0, -.2, -.35), .9);
  private readonly reveal = new Reveal();
  private veiledAt = 0;
  private readonly right = new T.Group();
  private readonly left = new T.Group();
  private kit: ArmsKit = kitOf(newLoadout());
  private made = '';
  private body?: T.Group;
  private near = new T.Group();
  private far = new T.Group();
  /** Everything that strikes from afar, on the body and in the air. */
  private readonly rites = new RiteHands();
  private readonly launchers = new ExoLauncherView(this.right, this.left, (at, count, color, speed, size) => this.burst(at, count, color, speed, size), k => { this.jolt = Math.max(this.jolt, k); });
  /** Main weapon: before the eye, in the fist of the far body, in the air or the ground, at rest on the back. */
  private held!: Hold;
  private farHeld!: Hold;
  /** The second blade of a pair, in the other hand, near and far. */
  private wanted = 0; private alert = false;
  /** Mechanisms that moved since the last look: blades, then the arm of the caster. */
  noises: ('out' | 'home' | 'wake' | 'sleep')[] = [];
  private twin?: Hold; private farTwin?: Hold;
  /** From the grip to the butt of the weapon in the hand. */
  private butt = 0;
  private flown!: Hold;
  private slung!: Hold;
  private readonly arc = crescent();
  private cast?: {from: T.Vector3; to: T.Vector3; age: number; hit: boolean};
  private leap = 0;
  private ring = 0;
  private readonly aim = reticle();
  /** Lives in the scene for good: a light that comes and goes rebuilds every shader. */
  readonly flash = new T.PointLight(0x9beaff, 0, 16, 1.6);
  private readonly sparks = new T.InstancedMesh(new T.TetrahedronGeometry(1), new T.MeshBasicMaterial(), SPARKS);
  private pool: Spark[] = [];
  private readonly motion = typeof matchMedia === 'undefined' ? undefined : matchMedia('(prefers-reduced-motion: reduce)');
  private jolt = 0;
  /** How far the left arm is busy with the bracelet, then with the shield, eased. */
  private read = 0;
  private fan = 0;
  private brace = 0;
  private hook = 0;
  /** Where the devices of the bracelet are worn: the arm before the eye, and the far forearm. */
  get wrist() { return {near: this.left, far: this.body?.getObjectByName('elbow-1')}; }
  /** A blow or a blast felt by the whole body. */
  feel(k: number) { this.jolt = Math.max(this.jolt, k); }
  private scan = 0;
  private reach = 0;
  private readonly object = new T.Object3D();
  private readonly euler = new T.Euler();
  private readonly tint = new T.Color();

  /** A thrown case that speaks: its glyphs beat with the call, which spreads over the ground. */
  private readonly decoy = decoyCase();
  private readonly waves = [0, 1, 2].map(() => new T.Mesh(new T.RingGeometry(.93, 1, 48).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({color: 0xff8a6a, fog: false, transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, blending: T.AdditiveBlending})));

  constructor() {
    this.rig.add(this.right, this.left);
    this.sparks.count = 0; this.sparks.frustumCulled = false;
    this.root.add(this.rig, this.aim, this.launchers.root, this.sparks, this.arc, this.rites.root);
    this.arc.visible = false;
    this.decoy.add(...this.waves);
    this.decoy.scale.setScalar(1.35); this.decoy.visible = false; this.root.add(this.decoy);
    this.wear(this.kit);
  }

  /** `from` 0 to 1 along the throw, then it stands and calls. */
  private call(scene: HuntScene, at: T.Vector3 | undefined, feet: T.Vector3) {
    const {decoy} = scene.session.hunt;
    this.decoy.visible = !!decoy && !!at;
    if (!decoy || !at) return;
    // A stolen voice has no body: only its waves are drawn.
    for (const m of this.decoy.children) if (!this.waves.includes(m as never)) m.visible = !decoy.voice;
    const age = (scene.session.now - decoy.from) / tuning.clock.hz, fly = Math.min(1, age / .55), beat = age * .75;
    this.decoy.position.lerpVectors(feet, at, fly); this.decoy.position.y += (1 - fly) * 1.4 + 3.2 * fly * (1 - fly);
    this.decoy.rotation.y = fly * 9;
    this.decoy.userData.glyphs.color.setScalar(.65 + 1.1 * Math.max(0, Math.sin(beat * Math.PI * 2)));
    this.waves.forEach((wave, i) => {
      const t = (beat + i / 3) % 1;
      wave.visible = fly === 1 && !this.motion?.matches;
      wave.position.y = .5; wave.scale.setScalar(.4 + 5.2 * t);
      wave.material.opacity = .55 * (1 - t) ** 2;
    });
  }

  /** The far body wears the same weapons as the near arm. */
  equip(hunter: T.Group) {
    this.body = hunter; this.dress(hunter);
    this.launchers.equip(hunter);
    this.mount();
  }

  /** The arms before the eye are those of the hunter: called again when another one takes the hunt over. */
  dress(hunter: T.Group) {
    for (const [arm, s] of [[this.right, 1], [this.left, -1]] as const) { arm.getObjectByName('hunt-arm' + s)?.removeFromParent(); arm.add(forearm(hunter, s)); }
    this.rig.userData.cloaked = undefined;
  }

  /** Changes the weapons for good: the old ones leave the memory of the card. */
  private wear(kit: ArmsKit) {
    if (this.launchers.wear(kit)) this.rig.userData.cloaked = undefined;
    const made = kit.main.id + '/' + kit.wrist.id;
    if (made === this.made) return;
    const [main, wrist] = this.made.split('/');
    this.kit = kit; this.made = made; this.rig.userData.cloaked = undefined;
    if (wrist !== kit.wrist.id) {
      discard(this.near); discard(this.far);
      this.near = wristModel(kit.wrist.id); this.far = wristModel(kit.wrist.id);
      this.near.position.set(0, .056, .075); this.right.add(this.near);
      this.far.position.set(.06, -.13, -.1); this.far.rotation.set(-Math.PI / 2, 0, 0); this.far.scale.set(1.5, 1.35, FAR);
    }
    if (main !== kit.main.id) {
      if (main) for (const h of [this.held, this.farHeld, this.flown, this.slung, this.twin, this.farTwin]) if (h) discard(h.model);
      this.twin = this.farTwin = undefined;
      this.held = hold(kit.main.id); this.farHeld = hold(kit.main.id, FAR); this.flown = hold(kit.main.id, 1.4); this.slung = hold(kit.main.id, 1.1); this.butt = new T.Box3().setFromObject(this.farHeld.model).max.z;
      this.root.add(this.flown.model);
      if (kit.main.arm) { this.left.add(this.held.model); this.held.model.position.set(0, .012, -.07); this.held.model.visible = true; }
      else { this.right.add(this.held.model); this.held.model.position.set(.004, -.05, -.17); }
      if (kit.main.pair) {
        this.twin = hold(kit.main.id); this.farTwin = hold(kit.main.id, FAR); this.left.add(this.twin.model); this.twin.model.position.set(-.004, -.05, -.17);
        // Crossed on the back.
        const other = weaponModel(kit.main.id); other.position.x = .035; other.rotation.x = -.9; this.slung.model.add(other);
      }
      this.stow(kit);
    }
    this.mount();
  }
  /** Where the main weapon rests on the far body: across the back, blades down, or coiled at the hip. */
  private stow({main}: ArmsKit) {
    const {model, box} = this.slung; extend(model, 0); if (main.folds) { model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); model.scale.setScalar(1); model.updateMatrixWorld(true); shutBox(model, box); }
    const mid = box.getCenter(new T.Vector3());
    model.scale.setScalar(1.1);
    if (main.style === 'lash') { model.scale.setScalar(.8); model.rotation.set(0, 0, .12); mid.multiply(model.scale); model.position.set(.27, -.02 - mid.y, .02 - mid.z); return; }
    const up = main.style === 'sweep' || main.style === 'stab' ? -1 : 1;
    model.rotation.set(up * Math.PI / 2, -.62 * up, Math.PI / 2); // Flat against the back.
    if (main.style === 'stab') { model.rotation.set(-1.4, 0, 0); model.position.set(.24, .1, -.03); return; }
    mid.multiply(model.scale).applyEuler(model.rotation); model.position.set(.03, .5, .37).sub(mid);
  }
  private mount() {
    if (!this.body) return;
    const trunk = this.body.children[0];
    trunk.getObjectByName('elbow1')!.add(this.far); trunk.add(this.slung.model);
    if (this.kit.main.arm) { const {model} = this.farHeld; trunk.getObjectByName('elbow-1')!.add(model); model.position.set(0, -.27, -.02); model.rotation.set(-Math.PI / 2, 0, 0); }
    else trunk.add(this.farHeld.model);
    if (this.farTwin) trunk.add(this.farTwin.model);
    this.body.userData.cloaked = undefined;
  }

  /** Displacement of the eye after a blow, zero when motion must stay reduced. */
  shake(time: number, out: T.Vector3) {
    if (!this.jolt || this.motion?.matches) return out.set(0, 0, 0);
    return out.set(Math.sin(time * 71), Math.sin(time * 93 + 1), Math.sin(time * 57 + 2)).multiplyScalar(this.jolt * this.jolt * .11);
  }

  private burst(at: T.Vector3, count: number, color: number, speed: number, size = .045) {
    if (this.motion?.matches) count = Math.ceil(count / 3);
    for (let i = 0; i < count && this.pool.length < SPARKS; i++) {
      const a = i * 2.4, up = .25 + (i * .618 % 1);
      const v = new T.Vector3(Math.cos(a), up, Math.sin(a)).multiplyScalar(speed * (.45 + (i * .37 % 1)));
      const span = .28 + .4 * (i * .73 % 1);
      this.pool.push({p: at.clone(), v, life: span, span, size: size * (.6 + (i * .51 % 1)), color});
    }
  }

  private contacts(scene: HuntScene, places: ReadonlyMap<string, T.Vector3>, away: T.Vector3, hand: T.Vector3, spear?: T.Vector3) {
    const unseen = scene.events.some(e => e.type === 'cloak' && !e.on);
    for (const event of scene.events) {
      if (event.type === 'bleeding') { const at = places.get(event.id); if (at) this.burst(at.clone().setY(at.y + .8), 12, 0x7c0f1c, 2.2, .06); }
      if (event.type === 'throw') { const down = scene.session.hunt.spear && spear; this.cast = {from: hand.clone(), to: (down || away).clone(), age: 0, hit: false}; this.leap = 1;
        // Seen whole halfway to the mark.
        if (unseen) this.reveal.start(this.flown.model, Math.max(.14, this.cast.from.distanceTo(this.cast.to) / 46 * .55)); }
      if (event.type === 'parried') { this.ring = 1; this.jolt = Math.max(this.jolt, .5); this.burst(hand, 30, 0xffe2a4, 6.5, .035); }
      if (event.type === 'stagger') this.jolt = Math.max(this.jolt, .6);
      if (event.type === 'scan') this.scan = 1;
      if (event.type === 'hurt') { this.jolt = 1; if (event.damage >= bodyTuning.wound.light && this.body) this.burst(this.body.position.clone().setY(this.body.position.y + 1.2), 18, 0x5fe000, 2.6, .05); this.cloth.strike(); if (this.body) veilOf(this.body).strike(); }
      if (event.type === 'charge') this.jolt = Math.max(this.jolt, .4);
      if (event.type === 'wound') {
        const at = places.get(event.id);
        if (!at) continue;
        const strike = at.clone(); strike.y += 1;
        if (event.by || event.weapon === 'plasma') continue;
        if (event.weapon === 'lance' && this.cast?.age === 0) { this.cast.to.copy(strike); this.cast.hit = true; continue; }
        if (event.riposte) this.burst(strike, 16, 0xffe2a4, 5.5, .035);
        this.burst(strike, event.weak ? 26 : 14, event.weak ? 0xffc36b : 0x9c1a26, 4.2);
        this.jolt = Math.max(this.jolt, .45);
      }
    }
  }

  private drawSparks(dt: number) {
    const {object: o, sparks} = this;
    this.pool = this.pool.filter(s => (s.life -= dt) > 0);
    sparks.count = this.pool.length;
    this.pool.forEach((s, i) => {
      s.v.y -= 9 * dt; s.p.addScaledVector(s.v, dt);
      o.position.copy(s.p); o.rotation.set(s.life * 9, i, s.life * 5);
      o.scale.setScalar(s.size * Math.min(1, s.life / s.span * 1.6)); o.updateMatrix();
      sparks.setMatrixAt(i, o.matrix); sparks.setColorAt(i, this.tint.setHex(s.color));
    });
    sparks.visible = sparks.count > 0;
    sparks.instanceMatrix.needsUpdate = true;
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
  }

  update(e: ExoSurface, scene: HuntScene, camera: T.PerspectiveCamera, view: {
    dt: number; time: number; first: boolean; yaw: number; feet: T.Vector3; hunter: T.Group;
    places: ReadonlyMap<string, T.Vector3>; decoy?: T.Vector3; spear?: T.Vector3; at: (p: ExoPoint) => T.Vector3; /** The place of the body under the hands, and its thickness. */ work?: T.Vector3; bulk?: number;
  }) {
    const {dt, time, first, yaw, feet, hunter, places} = view, {session} = scene, {hunt} = session;
    const shown = e.onFoot && !e.underground;
    this.wear(session.kit);
    const {main} = this.kit;
    this.root.visible = shown;
    if (!shown) this.flash.intensity = 0;
    if (!shown && this.farTwin) this.farTwin.model.visible = false;
    if (!shown) this.far.visible = this.farHeld.model.visible = this.slung.model.visible = false;
    this.jolt = Math.max(0, this.jolt - dt * 2.7);
    this.scan = Math.max(0, this.scan - dt * 1.3);
    if (!shown) { this.launchers.root.visible = false; this.cast = undefined; this.pool = []; return; }

    const now = session.now, cos = Math.cos(e.pitch);
    const axis = new T.Vector3(Math.sin(yaw) * cos, Math.sin(e.pitch), -Math.cos(yaw) * cos);
    const eye = feet.clone().setY(feet.y + tuning.aim.eyeM);
    const side = new T.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
    this.call(scene, view.decoy, feet);
    this.contacts(scene, places, eye.clone().addScaledVector(axis, plasma.range),
      eye.clone().addScaledVector(side, first ? .16 : .3).addScaledVector(axis, first ? .95 : .7).add(new T.Vector3(0, -.12, 0)), view.spear);

    // One swing: drawn back, slashed across the view, returned to guard.
    const swing = hunt.blade, length = swing ? swingTicks(swing, session.kit) : 1, {hands} = session, taking = !!hunt.taking || !!session.rites?.busy, link = swing?.link ?? 0;
    const u = swing ? T.MathUtils.clamp(1 - (swing.until - now) / length, 0, 1) : 0;
    let back = swing?.phase === 'startup' ? smoothstep(u, 0, 1) : swing ? 1 - (swing.phase === 'active' ? u : 1) : 0;
    let across = swing?.phase === 'active' ? smoothstep(u, 0, 1) : swing?.phase === 'recovery' ? 1 - smoothstep(u, 0, 1) : 0;
    // The second cut of the chain comes back the other way.
    if (swing && link === 1) { const s = smoothstep(u, 0, 1); across = swing.phase === 'startup' ? s : swing.phase === 'active' ? 1 - s : 0; back = swing.phase === 'startup' ? 0 : swing.phase === 'active' ? .7 * s : .7 * (1 - s); }
    const threatened = Object.values(hunt.actors).some(a => a.mode === 'circle' || a.mode === 'tell' || a.mode === 'charge' || a.mode === 'recover');
    const own = swing?.arm === 'lance' || swing?.arm === 'second', cut = swing?.arm === 'caster' || swing?.arm === 'ranged', style = own || cut ? swingOf(swing!.arm, session.kit).style : undefined, thrust = !!style, heavy = swing?.arm === 'heavy' || link === 2 || !!swing?.finish, guard = hunt.guard ? now < hunt.guard.until ? 1 : Math.max(0, (hunt.guard.free - now) / parry.recovery) : 0;
    this.leap = Math.max(0, this.leap - dt * 3.4); this.ring = Math.max(0, this.ring - dt * 3.2);
    // A posture owns the body: no idle gesture on top of it.
    const stance = session.presence.posture?.id, pose = stance || !hands.idle ? undefined : gesture(hands.idle.slot === null ? 'bare' : hands.idle.slot === 'main' ? main.style : idleKind(this.kit[hands.idle.slot]), !!hands.idle.turn, hands.idle.k);
    const work = session.rites?.gesture(), craft = this.rites.begin(work, dt);
    if (craft.hit && view.work) this.burst(view.work.clone().add(new T.Vector3((craft.move!.stroke % 3 - 1) * .16, work!.rite === 'mark' || work!.rite === 'erase' ? .06 : Math.max(.34, 1.3 * (view.bulk ?? 0)), 0)), work!.rite === 'hang' ? 0 : work!.rite === 'erase' ? 9 : work!.rite === 'spine' ? 16 : 11, work!.rite === 'erase' ? 0x6a5a48 : 0x7c0f16, 1.9, .034);
    const ready = craft.move ? craft.move.blade : stance === 'blades' || stance === 'raise' || stance === 'roar' ? 1 : thrust ? 0 : pose?.blades ? pose.blades : guard || now < hunt.riposteUntil || swing || taking || threatened ? 1 : 0;
    const busy = !!swing && !cut || !!guard || taking || !!hunt.healUntil;
    this.launchers.root.visible = true;
    this.launchers.update(scene, {eye, side, axis, first, pitch: e.pitch, dt, time, still: !!this.motion?.matches, camera, places, at: view.at}, true, busy);
    const gun = busy ? undefined : this.launchers.held(scene);
    const out = main.arm ? 0 : hands.out.main, grab = out > 0, fist = out > handling.swap, idle = grab && !own;
    if (main.folds) { const k = unfolded(out); extend(this.held.model, k); extend(this.farHeld.model, k); }
    // The blades run out in a sixth of a second and go home a little slower: a hand that takes a weapon sends them back.
    const wanted = fist || gun ? 0 : ready; if (wanted !== this.wanted) { this.wanted = wanted; this.noises.push(wanted > this.reach ? 'out' : 'home'); }
    if (this.launchers.awake !== this.alert) { this.alert = this.launchers.awake; this.noises.push(this.alert ? 'wake' : 'sleep'); }
    this.reach = wanted > this.reach ? Math.min(wanted, this.reach + dt / slide.out) : Math.max(wanted, this.reach - dt / slide.home);
    extend(this.near, this.reach); extend(this.far, this.reach); this.near.visible = this.far.visible = true;
    this.held.model.visible = main.arm ? true : fist; this.farHeld.model.visible = main.arm ? !first : fist;
    this.slung.model.visible = !main.arm && !fist && !hunt.spear;
    // A fist closes on what it holds.
    const right = fist || !!gun && gun.arm === 'right', left = !!gun && (gun.arm === 'bow' || gun.w.mount === 'back') || fist && (!!main.two && own || !!main.pair);
    close(hunter, 1, right); close(hunter, -1, left); close(this.rig, 1, right); close(this.rig, -1, left);
    const mine = own && style || main.style, euler = turn(mine, back, across, u, swing?.phase === 'active', first, this.euler);
    if (idle) euler.set(main.style === 'thrust' || main.style === 'spin' && !!main.two ? first ? .16 : 1.2 : main.style === 'lash' ? .3 : .9, 0, first ? -1 : 0, 'YXZ');
    if (idle && stance === 'raise') euler.set(first ? .5 : 1.45, 0, 0, 'YXZ');
    if (idle && pose && hands.idle!.slot === 'main') idleWeapon(euler, pose);
    if (!main.arm) { this.held.model.rotation.copy(euler); this.farHeld.model.rotation.copy(euler); }
    for (const t of [this.twin, this.farTwin]) if (t) { t.model.visible = fist; t.model.rotation.set(euler.x, -euler.y, -euler.z, euler.order); }
    const whip = main.style === 'lash' ? idle && pose?.whip ? pose.whip : own ? swing!.phase === 'active' ? smoothstep(u, 0, .5) : swing!.phase === 'startup' ? .22 * back : 1 - smoothstep(u, .25, .85) : 0 : 0;
    if (main.style === 'lash') { lash(this.held.model, whip, time); lash(this.farHeld.model, whip, time); }
    for (const h of [this.held, this.farHeld]) { const ram = h.model.getObjectByName('ram'); if (ram) ram.position.z = own ? .07 * back - .15 * across : 0; }
    this.sweep(eye, side, axis, camera, first, thrust ? style : swing?.arm, swing?.phase, u, cut ? undefined : main.glow ? main.family === 'plasma' ? 0x7f9dff : main.style === 'lash' ? 0xb4ff70 : main.style === 'sweep' ? 0xff4a2c : 0x9fe6ff : undefined);
    const home = hunt.spear?.home;
    this.fly(dt, hunt.spear ? view.spear : undefined, home === undefined ? undefined : {k: T.MathUtils.clamp((now - hunt.spear!.called!) / (home - hunt.spear!.called!), 0, 1), to: eye.clone().addScaledVector(side, .3).add(new T.Vector3(0, -.3, 0))});
    const {tech} = hunt;
    this.read += (Number((!!scene.wrist || tech.map) && !busy && tech.shield === null) - this.read) * (1 - Math.exp(-dt * 11));
    this.hook += (Number(!!tech.line) - this.hook) * (1 - Math.exp(-dt * (tech.line ? 30 : 9)));
    this.fan += (Number(tech.shield !== null) - this.fan) * (1 - Math.exp(-dt * 13));
    this.brace = Math.max(scene.events.some(v => v.type === 'blocked') ? 1 : 0, Object.values(hunt.actors).some(a => a.mode === 'tell' || a.mode === 'charge') ? .55 : 0, this.brace - dt * 2.4);
    if (scene.events.some(v => v.type === 'blocked')) { this.jolt = Math.max(this.jolt, .7); this.burst(eye.clone().addScaledVector(axis, .9), 26, 0xffd9a0, 6, .03); }
    this.rig.visible = first;
    if (first) {
      const narrow = Math.min(1, camera.aspect / 1.15), bob = e.motion > .05 ? Math.sin(time * 9) * .012 : Math.sin(time * 1.6) * .004;
      const heal = hunt.healUntil ? 1 : 0, take = taking ? 1 : 0;
      const dodge = now < hunt.dodgeUntil ? 1 : 0;
      this.rig.position.copy(camera.position); this.rig.quaternion.copy(camera.quaternion);
      this.right.position.set(lerp(.24, .3, back) * narrow - .42 * across + take * -.12, -.235 + bob + .1 * back - .06 * across - dodge * .09,
        -.47 + .13 * back - .16 * across - take * .1);
      this.right.rotation.set(.2 + .32 * back - .2 * across - take * .35, .2 - .5 * back + 1.05 * across, .16 - .7 * back + .5 * across);
      if (heavy) {
        // Both arms go up, then the whole weight falls.
        this.right.position.set((.17 - .05 * across) * narrow, -.23 + bob + .3 * back - .2 * across, -.46 + .1 * back - .2 * across);
        this.right.rotation.set(.2 + 1.05 * back - .55 * across, .12, -.12);
      } else if (style && style !== 'thrust' && (cut || !main.arm)) this.near1(style, back, across, narrow, bob);
      else if (style === 'thrust' || idle && (main.style === 'thrust' || main.style === 'spin' && !!main.two)) {
        // Held low and wide: the whole shaft crosses the view instead of hiding behind the fist.
        this.right.position.set((.46 - .12 * across) * narrow, -.33 + bob + .05 * back + .07 * across, -.3 + .22 * back - .42 * across);
        this.right.rotation.set(.2 + .06 * back - .02 * across, .4 - .04 * across, .1);
      }
      if (guard) {
        this.right.position.lerp(new T.Vector3(.13 * narrow, -.12, -.44), guard); this.right.rotation.set(.75 * guard + .2 * (1 - guard), .5 * guard, .85 * guard);
      }
      if (this.ring && !guard) { const k = this.ring; this.right.position.set((.13 + .2 * k) * narrow, -.12 - .1 * (1 - k), -.44 - .1 * k); this.right.rotation.set(.75, .5 - .9 * k, .85 - 1.3 * k); }
      if (this.leap) { const k = this.leap; this.right.position.set((.3 - .22 * k) * narrow, -.3 + .22 * k, -.5 - .22 * k); this.right.rotation.set(-.3 * k, .3 * k, 0); }
      const raised = Math.max(heal, take, Math.min(1, this.scan * 2.4));
      this.left.position.set(-.25 * narrow + .12 * raised * narrow, -.3 - bob + .13 * raised, -.52);
      this.left.rotation.set(.12 + .2 * raised, -.24 - .75 * raised, -.12 - .3 * raised);
      if (heavy) { this.left.position.set((-.15 + .05 * across) * narrow, -.27 + .28 * back - .2 * across, -.5 - .14 * across); this.left.rotation.set(.2 + .95 * back - .5 * across, -.12, .12); }
      if (own && main.arm) { this.left.position.set((-.27 + .1 * across) * narrow, -.27 + .03 * back + .03 * across, -.5 + .14 * back - .26 * across); this.left.rotation.set(.12 + .3 * back + .22 * across, -.2 - .2 * back - .12 * across, -.1); }
      else if (style === 'spin') { this.left.position.set((-.2 + .06 * across) * narrow, -.24, -.7); this.left.rotation.set(.35, -.45, .2); }
      else if (main.two && own && style !== 'thrust') { this.left.position.set((-.02 - .3 * across) * narrow, -.3 + .26 * back - .16 * across, -.5 - .12 * across); this.left.rotation.set(.2 + .9 * back - .5 * across, -.12, .2); }
      else if (style === 'thrust') { this.left.position.set((-.02 - .1 * across) * narrow, -.33, -.62 + .1 * back - .1 * across); this.left.rotation.set(.16, -.6, .3); }
      this.rites.near(this.right, this.left, craft.move, narrow, camera);
      if (gun && !gun.cut) this.launchers.near(gun, narrow, bob);
      if (gun && !gun.cut && hands.care) careNear(this.right, this.left, hands.care.kind, hands.care.k, narrow);
      if (gun && hands.caught) catchNear(this.right, hands.caught, narrow);
      if (pose && !busy) idleNear(this.right, this.left, pose, narrow);
      if (gun) { if (!own) drawNear(gun.arm === 'bow' ? this.left : this.right, restOf(this.kit, gun.slot), gun.out, narrow, gun.arm === 'bow' ? -1 : 1); this.launchers.grip(gun, hunter, e.pitch, pose && hands.idle!.slot === gun.slot ? r => idleWeapon(r, pose) : undefined, time); }
      else if (grab) drawNear(this.right, restOf(this.kit, 'main'), out, narrow);
      // The other blade answers the first: both arms open, then cross.
      if (main.pair && fist && !busy || main.pair && own) { const {position: p, rotation: r} = this.right; this.left.position.set(-p.x, p.y - .035 * across, p.z + .05 * across); this.left.rotation.set(r.x, -r.y, -r.z); }
      if (guard) { this.left.position.lerp(new T.Vector3(-.13 * narrow, -.17, -.42), guard); this.left.rotation.set(.75 * guard, -.5 * guard, -.85 * guard); }
      // The lid is read like a watch: the forearm lies across the chest, its back to the eye.
      if (this.read > .01) { this.left.position.lerp(new T.Vector3(-.2 * narrow, -.2 - bob, -.52), this.read); this.left.quaternion.slerp(reading, this.read); }
      if (this.fan > .01) { const b = this.brace; this.left.position.lerp(new T.Vector3((-.02 + .06 * b) * narrow, -.6 + .16 * b - bob, -.72), this.fan); this.left.quaternion.slerp(warding, this.fan); }
      if (this.hook > .01) { this.left.position.lerp(new T.Vector3(-.2 * narrow, -.17 - bob, -.52), this.hook); this.left.quaternion.slerp(level, this.hook); }
    } else {
      const arm = hunter.getObjectByName('shoulder1')!, elbow = hunter.getObjectByName('elbow1')!;
      const other = hunter.getObjectByName('shoulder-1')!, bend = hunter.getObjectByName('elbow-1')!, limbs = limbsOf(hunter), was = still(limbs);
      if (heavy) {
        for (const [a, b, s] of [[arm, elbow, 1], [other, bend, -1]] as const) { a.rotation.set(1.1 + 1.75 * back - .35 * across, -.25 * s, .1 * s); b.rotation.x = .35 + .8 * back; }
        hunter.children[0].rotation.x += .16 * back - .3 * across; hunter.children[0].position.y -= .12 * across;
      } else if (own && main.arm) {
        other.rotation.set(1.05 + .35 * across, .5 * back - .15 * across, -.15); bend.rotation.x = .3 + 1.3 * back - .15 * across; hunter.children[0].rotation.y += .3 * across - .25 * back; hunter.children[0].rotation.x -= .16 * across;
        arm.rotation.x = -.35 * across;
      } else if (style && style !== 'thrust') this.far1(style, back, across, own && !!main.two, hunter);
      else if (thrust) {
        // Overarm, so that the shaft shows beside the head from behind.
        arm.rotation.set(1.95 + .55 * back - .2 * across, -.1, .2); elbow.rotation.x = .5 + .95 * back - .45 * across; elbow.rotation.z = 0;
        other.rotation.set(1.05 + .2 * across, -.5, -.1); bend.rotation.x = .5;
        hunter.children[0].rotation.x -= .22 * across;
      } else if (guard) {
        for (const [a, b, s] of [[arm, elbow, 1], [other, bend, -1]] as const) { a.rotation.set(1.15 * guard, 0, (.124 - .65 * guard) * s); b.rotation.x = .22 + 1.35 * guard; }
        hunter.children[0].rotation.x -= .1 * guard;
      } else if (this.ring) {
        // Thrown outwards by the turned blow, blades still high.
        arm.rotation.set(1.25, -.2, .1 + .75 * this.ring); elbow.rotation.x = .5; other.rotation.set(.95, 0, -.2 * this.ring); bend.rotation.x = 1.1;
      } else if (this.leap) { arm.rotation.set(1.5 * this.leap, -.4, .1); elbow.rotation.x = .15; hunter.children[0].rotation.x -= .2 * this.leap; }
      else if (swing) { arm.rotation.set(1.05 + .75 * back - .1 * across, -.6 * back + .9 * across, .25 + .5 * back); elbow.rotation.x = .45 + .75 * back; }
      else if (idle && !stance) { arm.rotation.set(.42 + arm.rotation.x * .3, 0, .16); elbow.rotation.x = .75; }
      else if (hunt.taking) { arm.rotation.x = 1.05; elbow.rotation.x = .5; }
      if (gun && !gun.cut) this.launchers.far(gun, hunter, e.pitch);
      if (gun && !gun.cut && hands.care) careFar(limbs, hands.care.kind, hands.care.k);
      if (gun && hands.caught) catchFar(limbs, hands.caught);
      if (pose && !busy) { idleFar(limbs, pose); if (pose.lean) hunter.children[0].rotation.x -= pose.lean * pose.e; }
      if (gun) drawFar(limbs, was, restOf(this.kit, gun.slot), gun.out, gun.arm === 'bow');
      else if (grab) drawFar(limbs, was, restOf(this.kit, 'main'), out);
      if (this.read > .01) { other.rotation.set(lerp(other.rotation.x, .62, this.read), lerp(other.rotation.y, -.75, this.read), lerp(other.rotation.z, -.1, this.read)); bend.rotation.x = lerp(bend.rotation.x, 1.55, this.read); }
      if (this.fan > .01) { const b = this.brace; other.rotation.set(lerp(other.rotation.x, .8 + .35 * b, this.fan), lerp(other.rotation.y, -1.15, this.fan), lerp(other.rotation.z, -.2, this.fan)); bend.rotation.x = lerp(bend.rotation.x, 1.5, this.fan); if (b) hunter.children[0].rotation.x -= .12 * b; }
      if (this.hook > .01) { other.rotation.set(lerp(other.rotation.x, 1.5 + e.pitch, this.hook), lerp(other.rotation.y, -.1, this.hook), lerp(other.rotation.z, 0, this.hook)); bend.rotation.x = lerp(bend.rotation.x, .05, this.hook); }
      this.rites.far(hunter, craft.move, view.work, time, view.bulk);
      if (hunt.taking) { hunter.children[0].rotation.x -= .24; hunter.children[0].position.y -= .05; }
      if (now < hunt.dodgeUntil) hunter.children[0].rotation.x -= .34 * Math.sin(Math.PI * (1 - (hunt.dodgeUntil - now) / body.dodgeTicks));
      if (gun) this.launchers.grip(gun, hunter, e.pitch, pose && hands.idle!.slot === gun.slot ? r => idleWeapon(r, pose) : undefined, time);
      if (main.pair && fist && (own || !busy)) { other.rotation.set(arm.rotation.x, -arm.rotation.y, -arm.rotation.z); bend.rotation.set(elbow.rotation.x, -elbow.rotation.y, -elbow.rotation.z); }
      if (this.farTwin && fist) { bend.updateWorldMatrix(true, false); hunter.children[0].worldToLocal(bend.localToWorld(this.farTwin.model.position.set(0, -.36, -.03))); }
      // The weapon follows the fist and keeps its own bearing, whatever the arm does.
      if (fist) { elbow.updateWorldMatrix(true, false); hunter.children[0].worldToLocal(elbow.localToWorld(this.farHeld.model.position.set(0, -.36, -.03)));
        if (pose?.plant && idle && hands.idle!.slot === 'main') { const p = this.farHeld.model.position, gap = hunter.children[0].position.y + p.y - this.butt; p.y -= Math.max(0, gap) * pose.e; } }
    }

    const target = session.sight, distance = target ? Math.max(2, target.distance) : 34;
    this.aim.position.copy(eye).addScaledVector(axis, distance);
    this.aim.quaternion.copy(camera.quaternion);
    this.aim.scale.setScalar(this.aim.position.distanceTo(camera.position) * (target ? .021 : .017));
    this.aim.material.color.setHex(!target ? mint : target.protection !== 'worthy' ? 0xf4f1df : target.distance <= armProfile('blade', session.kit).range ? red : target.distance <= main.range ? 0xff8a4a : 0xffc36b);

    this.flash.intensity = 0;
    if (main.glow && this.held.model.visible) { this.flash.position.copy(eye).addScaledVector(side, .3).addScaledVector(axis, first ? .9 : .6); this.flash.intensity = this.motion?.matches ? 2 : style ? 9 : 4; }
    const {light} = this.launchers;
    if (light.power) { this.flash.position.copy(light.at); this.flash.color.copy(light.color); this.flash.intensity = light.power; } else this.flash.color.setHex(main.glow && main.style === 'sweep' ? 0xff5236 : 0x9beaff);
    this.drawSparks(dt);
  }

  /** Trace of the edge, in front of the eye or around the body. */
  private sweep(eye: T.Vector3, side: T.Vector3, axis: T.Vector3, camera: T.PerspectiveCamera, first: boolean, arm?: string, phase?: string, u = 0, tint?: number) {
    const {arc} = this, {uSpan, uHead, uGlow, uTint} = arc.material.uniforms, live = phase === 'active' ? u : phase === 'recovery' ? 1 : 0;
    const glow = phase === 'active' ? .9 : phase === 'recovery' ? Math.max(0, 1 - u * 2.6) * .9 : 0, ring = this.ring;
    arc.visible = (ring > 0 || glow > 0 && arm !== 'thrust' && arm !== 'lash' && arm !== 'stab' && arm !== 'punch') && !this.motion?.matches;
    if (!arc.visible) return;
    arc.quaternion.copy(camera.quaternion);
    if (ring > 0) {
      // A turned blow rings outwards.
      arc.position.copy(eye).addScaledVector(axis, first ? 1.3 : .8); arc.position.y -= .1;
      arc.scale.setScalar(.25 + 1.15 * (1 - ring)); uSpan.value = Math.PI * 2; uHead.value = 9 * ring; uGlow.value = ring * 1.5; uTint.value.setHex(0xffd894);
      return;
    }
    if (arm === 'spin') {
      arc.position.copy(eye).addScaledVector(axis, first ? 1 : .9); arc.position.y -= first ? .2 : .45;
      arc.scale.setScalar(first ? .85 : 1.25); uSpan.value = 2.6 * live; uHead.value = Math.PI / 2 - Math.PI * 3 * live; uSpan.value *= -1; uGlow.value = glow * .7; uTint.value.setHex(tint ?? 0xcfe9f2);
      return;
    }
    const heavy = arm === 'heavy' || arm === 'chop';
    arc.position.copy(eye).addScaledVector(axis, first ? 1.15 : .75); arc.position.y -= heavy ? .2 : .32;
    if (!first) arc.position.addScaledVector(side, heavy ? .1 : 0);
    // Seen from the mask the plane of the blow leans away; the crescent keeps its thickness.
    arc.rotateX(heavy ? 0 : first ? -.95 : -1.1); if (heavy) arc.rotateY(first ? .95 : .75);
    arc.scale.setScalar(heavy ? 1.15 : 1);
    uSpan.value = (heavy ? 2.1 : 2) * live; uHead.value = heavy ? 2.1 - 2.6 * live : .2 + 2.6 * live; uGlow.value = glow * (heavy ? 1 : .7);
    uTint.value.setHex(tint ?? (heavy ? 0xffe0b8 : 0xcfe9f2));
    if (heavy) uSpan.value *= -1;
  }

  /** Straight out of the hand, a shallow drop, then upright in the ground until someone pulls it out. */
  private fly(dt: number, rest?: T.Vector3, home?: {k: number; to: T.Vector3}) {
    const {cast} = this, flown = this.flown.model, coil = this.kit.main.style === 'lash';
    if (cast) {
      const span = Math.max(.08, cast.from.distanceTo(cast.to) / 46);
      cast.age += dt;
      const k = Math.min(1, cast.age / span);
      flown.visible = true;
      flown.position.lerpVectors(cast.from, cast.to, k); flown.position.y += Math.sin(k * Math.PI) * cast.from.distanceTo(cast.to) * .035;
      flown.lookAt(this.object.position.copy(cast.from).multiplyScalar(2).sub(cast.to)); if (coil) flown.rotateX(cast.age * 26); else flown.rotateZ(cast.age * 14);
      if (this.reveal.showing(flown)) this.burst(flown.position, 3, 0xcfeaff, 1.5, .05);
      if (k < 1) return;
      if (cast.hit) { this.burst(cast.to, 18, 0x9c1a26, 4.8); this.jolt = Math.max(this.jolt, .3); } else this.burst(cast.to, 10, 0x8d7f66, 2.6);
      this.cast = undefined;
    }
    flown.visible = !!rest;
    if (rest && home) {
      // Torn loose, then butt first towards the hand that calls it.
      const {k, to} = home, at = this.object.position; flown.position.lerpVectors(rest, to, k * k * (1.6 - .6 * k)); flown.position.y += Math.sin(k * Math.PI) * 1.2 + .4 * (1 - k);
      flown.lookAt(at.copy(rest).multiplyScalar(2).sub(to)); if (coil) flown.rotateX(k * 30); else flown.rotateZ(k * 20); return;
    }
    if (rest) { flown.position.copy(rest); if (coil) { flown.position.y += .25; flown.rotation.set(0, .35, Math.PI / 2); } else { flown.position.y += -this.flown.box.min.z * flown.scale.z * .955 - .28; flown.rotation.set(-Math.PI / 2 + .3, .35, 0); } }
  }

  /** Arm of the hunter, seen from the mask, for every blow that is not a thrust. */
  private near1(style: SwingStyle, back: number, across: number, narrow: number, bob: number) {
    const {position: p, rotation: r} = this.right;
    if (style === 'spin') { p.set((.12 - .04 * across) * narrow, -.2 + bob, -.66 - .08 * across); r.set(.12, .1, 0); }
    else if (style === 'chop') { p.set((.2 - .12 * across) * narrow, -.26 + bob + .3 * back - .1 * across, -.52 + .1 * back - .2 * across); r.set(.15 + .85 * back - .5 * across, .1 + .12 * across, -.1); }
    else if (style === 'sweep') { p.set((.27 + .06 * back - .5 * across) * narrow, -.24 + bob + .13 * back - .02 * across, -.55 + .1 * back - .12 * across); r.set(.1 + .15 * back - .15 * across, .1 - .75 * back + 1.15 * across, -.25 * back + .75 * across); }
    else if (style === 'lash') { p.set((.27 - .14 * across) * narrow, -.24 + bob + .26 * back - .06 * across, -.5 + .16 * back - .2 * across); r.set(.1 + .6 * back - .1 * across, .12 + .1 * across, 0); }
    else { p.set((.27 - .1 * across) * narrow, -.25 + bob + .06 * back + .09 * across, -.45 + .16 * back - .36 * across); r.set(.15 + .2 * back, .25 * back + .08, -.2 * back); }
  }
  /** The same blow, on the whole body. */
  private far1(style: SwingStyle, back: number, across: number, two: boolean, hunter: T.Group) {
    const part = (name: string) => hunter.getObjectByName(name)!.rotation, trunk = hunter.children[0];
    const a = part('shoulder1'), e = part('elbow1'), b = part('shoulder-1'), f = part('elbow-1');
    if (style === 'chop') {
      a.set(1.1 + 1.6 * back - .25 * across, -.25, .1); e.x = .35 + .8 * back;
      if (two) { b.set(1.1 + 1.6 * back - .25 * across, .35, -.05); f.x = .5 + .8 * back; } else b.set(-.3 * across + .3 * back, 0, -.3);
      trunk.rotation.x += .16 * back - .32 * across; trunk.position.y -= .1 * across;
    } else if (style === 'sweep') {
      a.set(1.15 + .3 * back, -.9 * back + .85 * across, .35 * back + .1); e.x = .35 + .7 * back; trunk.rotation.y += -.4 * back + .5 * across;
      if (two) { b.set(1.15, .5 - .5 * back, -.1); f.x = .7; } else b.set(-.25 * across, 0, -.35);
    } else if (style === 'spin') {
      a.set(1.35, .15, -.05); e.x = .45; b.set(1.3, -.15, .05); f.x = .55; trunk.rotation.y += .35 * back - .3 * across; trunk.rotation.x -= .1 * across;
    } else if (style === 'lash') {
      a.set(1.1 + 1.35 * back + .3 * across, -.45, .25 + .15 * back); e.x = .3 + 1.1 * back; b.set(-.4 * across, 0, -.3); trunk.rotation.y += -.3 * back + .3 * across; trunk.rotation.x -= .12 * across;
    } else { a.set(.9 + .55 * across, -.35 - .15 * back, .25); e.x = .5 + 1.25 * back - .35 * across; b.set(.55, 0, -.2); f.x = .9; trunk.rotation.y += -.25 * back + .4 * across; trunk.rotation.x -= .16 * across; }
  }

  /** Same veil on the arms as on the body. */
  veil(hunter: T.Group, time: number, moving: boolean, cloaked: boolean) {
    animateHunter(hunter, time, moving, cloaked);
    const kind = hunterLook(hunter.userData.look).veil ?? 'liquid', dt = T.MathUtils.clamp(time - this.veiledAt, 0, .1), fresh = this.rig.userData.cloaked === undefined, still = !!this.motion?.matches;
    this.veiledAt = time; this.rig.userData.cloaked = cloaked; this.reveal.update(dt, time, kind, still); this.launchers.reveal.update(dt, time, kind, still);
    this.cloth.update(Number(cloaked), fresh ? 9 : dt, time, kind, 1.1, still);
  }
  dispose() { this.rites.dispose(); this.sparks.dispose(); this.launchers.dispose(); for (const g of [this.near, this.far, this.held.model, this.farHeld.model, this.flown.model, this.slung.model, this.twin?.model, this.farTwin?.model]) if (g) discard(g); }
}
