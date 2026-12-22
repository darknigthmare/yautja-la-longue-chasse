import * as T from 'three';
import tuning from './data/exoHuntTuning.json';
import {Panels} from './Panels';
import {animateHunter} from './models';
import {decoyCase} from './ExoGadgetView';
import {weaponModel, wristModel} from './ExoArsenalModels';
import {armProfile, kitOf, newLoadout, type ArmsKit, type SwingStyle} from './exoArsenal';
import type {HuntScene} from './exoHuntSession';
import type {ExoSurface} from './exoSurface';

const {plasma, parry, hunter: body} = tuning;
const steel = 0x617584, bronze = 0xbb8153, dark = 0x233440, hide = 0x6b6a45, spot = 0x37382a, claw = 0x1b1713;
const red = 0xff4a35, mint = 0x89efdc;
const SPARKS = 140;
const {smoothstep, lerp} = T.MathUtils;

/** Far bodies carry the same weapons a little larger, or thin shafts would vanish. */
const FAR = 1.22;
/** The main weapon stays in the hand this long after a blow. */
const DRAWN = 4 * tuning.clock.hz;
type Hold = {model: T.Group; box: T.Box3};
const lash = (g: T.Object3D | undefined, k: number, time: number) => { (g?.userData.lash as ((k: number, time: number) => void) | undefined)?.(k, time); };
function discard(g: T.Object3D) { g.removeFromParent(); g.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.Material).dispose(); if (o instanceof T.InstancedMesh) o.dispose(); } }); }
function hold(id: string, scale = 1): Hold {
  const model = weaponModel(id); lash(model, 0, 0); model.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(model); model.scale.setScalar(scale); model.visible = false;
  return {model, box};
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

type Ring = [z: number, x: number, y: number, rx: number, ry: number];
/** Round limb with continuous normals; flat facets would fill the view this close. */
function limb(rings: Ring[], sides = 18) {
  const curve = new T.CatmullRomCurve3(rings.map(([z, x, y]) => new T.Vector3(x, y, z)), false, 'catmullrom', .3);
  const girth = new T.CatmullRomCurve3(rings.map(([, , , rx, ry]) => new T.Vector3(rx, ry, 0)), false, 'catmullrom', .3);
  const steps = (rings.length - 1) * 4, at: number[] = [], index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const c = curve.getPoint(i / steps), r = girth.getPoint(i / steps);
    for (let k = 0; k <= sides; k++) {
      const a = k / sides * Math.PI * 2;
      at.push(c.x + Math.cos(a) * r.x, c.y + Math.sin(a) * r.y, c.z);
      if (i < steps && k < sides) {
        const p = i * (sides + 1) + k, q = p + sides + 1;
        index.push(p, p + 1, q + 1, p, q + 1, q);
      }
    }
  }
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3));
  geo.setIndex(index); geo.computeVertexNormals();
  return geo;
}

/** Right or left forearm seen from the mask: mottled skin, gauntlet, knuckles and claws. */
function forearm(side: number) {
  const p = new Panels();
  p.add(limb([[-.17, 0, 0, .042, .02], [-.12, 0, .003, .05, .029], [-.05, 0, .002, .045, .033], [0, 0, 0, .035, .031], [.12, 0, -.004, .043, .04],
    [.34, 0, -.02, .061, .057], [.62, 0, -.045, .073, .068], [.8, 0, -.06, .077, .072]]), hide, 0, 0, 0);
  // Scales gather on the back of the hand and the outer forearm.
  for (let i = 0; i < 26; i++) {
    const z = i < 8 ? -.14 + i * .017 : .37 + (i - 8) * .024, a = Math.PI * (.28 + .44 * (i * .618 % 1)), r = i < 8 ? .03 : .064;
    const scale = new T.SphereGeometry(1, 7, 5).scale(.009 + .005 * (i % 3), .004, .012);
    p.add(scale, i % 3 ? spot : 0x8b8455, Math.cos(a) * r * (i < 8 ? 1.4 : 1.05), Math.sin(a) * r * (i < 8 ? .9 : 1) - (i < 8 ? 0 : (z - .3) * .1), z);
  }
  p.add(limb([[.035, 0, .002, .047, .041], [.05, 0, .003, .055, .049], [.17, 0, 0, .063, .058], [.3, 0, -.012, .072, .067], [.325, 0, -.014, .066, .06]]), dark, 0, 0, 0);
  for (const [z, r] of [[.05, .056], [.31, .073]]) p.add(new T.TorusGeometry(r, .0065, 8, 28), bronze, 0, -.004, z);
  // Raised dorsal plate, bevelled, with the wrist read-out.
  p.shell(steel, [[.068, 0, .05, .026, .009], [.085, 0, .055, .036, .017], [.26, 0, .058, .043, .019], [.29, 0, .053, .03, .01]]);
  p.box(0x12100f, 0, .076, .17, .05, .004, .11);
  for (let i = 0; i < 4; i++) p.box(i === 1 ? 0xffa35a : red, 0, .0785, .134 + i * .024, .034 - (i * 7 % 3) * .007, .002, .009, true);
  for (let i = 0; i < 3; i++) p.beam(bronze, [side * .05, .025, .09 + i * .07], [side * .066, -.018, .12 + i * .07], .008);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .0245, long = i === 1 || i === 2 ? 1.08 : .96;
    p.add(limb([[-.15, x, .003, .0125, .0125], [-.19 * long, x * 1.08, .004, .0118, .0115], [-.222 * long, x * 1.1, -.012, .0125, .012]], 10), hide, 0, 0, 0);
    p.add(limb([[-.224 * long, x * 1.1, -.012, .0115, .0115], [-.23 * long, x * 1.06, -.034, .0105, .012], [-.214 * long, x, -.054, .009, .009]], 10), hide, 0, 0, 0);
    p.add(new T.ConeGeometry(.0068, .036, 7).rotateX(Math.PI * .82), claw, x, -.066, -.205 * long);
  }
  p.add(limb([[-.06, -side * .038, -.008, .016, .015], [-.11, -side * .055, -.022, .014, .014], [-.155, -side * .048, -.04, .0115, .011]], 10), hide, 0, 0, 0);
  p.add(new T.ConeGeometry(.007, .034, 7).rotateX(-Math.PI * .56), claw, -side * .045, -.046, -.17);
  return p.build('hunt-arm' + side, {roughness: .55, metalness: .12});
}

function caster() {
  const p = new Panels();
  p.shell(dark, [[-.21, 0, 0, .032, .032], [-.19, 0, 0, .042, .042], [.02, 0, 0, .05, .055], [.16, 0, -.01, .038, .044]]);
  p.shell(bronze, [[-.05, 0, .012, .056, .052], [.05, 0, .012, .06, .058]]);
  p.beam(steel, [0, -.03, .04], [0, -.16, .1], .036);
  p.box(mint, 0, 0, -.213, .026, .026, .008, true);
  return p.build('hunt-caster');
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
  private readonly right = new T.Group();
  private readonly left = new T.Group();
  private kit: ArmsKit = kitOf(newLoadout());
  private made = '';
  private body?: T.Group;
  private near = new T.Group();
  private far = new T.Group();
  private readonly worn = caster();
  /** Main weapon: before the eye, in the fist of the far body, in the air or the ground, at rest on the back. */
  private held!: Hold;
  private farHeld!: Hold;
  private flown!: Hold;
  private slung!: Hold;
  /** Until when the main weapon stays in the hand. */
  private drawn = 0;
  private readonly arc = crescent();
  private cast?: {from: T.Vector3; to: T.Vector3; age: number; hit: boolean};
  private leap = 0;
  private ring = 0;
  private readonly aim = reticle();
  private readonly bolt = new T.Mesh(new T.OctahedronGeometry(1, 1), new T.MeshBasicMaterial({color: 0xbdf6ff, fog: false, toneMapped: false}));
  private readonly trail = new T.Mesh(new T.CylinderGeometry(.5, .12, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, -.5),
    new T.MeshBasicMaterial({color: 0x58d8ff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false}));
  /** Lives in the scene for good: a light that comes and goes rebuilds every shader. */
  readonly flash = new T.PointLight(0x9beaff, 0, 16, 1.6);
  private readonly sparks = new T.InstancedMesh(new T.TetrahedronGeometry(1), new T.MeshBasicMaterial(), SPARKS);
  private pool: Spark[] = [];
  private shot?: {from: T.Vector3; to: T.Vector3; age: number; hit: boolean; weak?: boolean};
  private readonly motion = typeof matchMedia === 'undefined' ? undefined : matchMedia('(prefers-reduced-motion: reduce)');
  private jolt = 0;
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
    this.right.add(forearm(1));
    this.left.add(forearm(-1));
    this.rig.add(this.right, this.left);
    this.sparks.count = 0; this.sparks.frustumCulled = false;
    this.root.add(this.rig, this.aim, this.bolt, this.trail, this.sparks, this.arc);
    this.arc.visible = false;
    this.bolt.visible = this.trail.visible = false;
    this.decoy.add(...this.waves);
    this.decoy.scale.setScalar(1.35); this.decoy.visible = false; this.root.add(this.decoy);
    this.wear(this.kit);
  }

  /** `from` 0 to 1 along the throw, then it stands and calls. */
  private call(scene: HuntScene, at: T.Vector3 | undefined, feet: T.Vector3) {
    const {decoy} = scene.session.hunt;
    this.decoy.visible = !!decoy && !!at;
    if (!decoy || !at) return;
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
    this.body = hunter;
    this.worn.position.set(-.3, .86, .02); this.worn.scale.setScalar(1.25);
    hunter.children[0].add(this.worn);
    this.mount();
  }

  /** Changes the weapons for good: the old ones leave the memory of the card. */
  private wear(kit: ArmsKit) {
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
      if (main) for (const h of [this.held, this.farHeld, this.flown, this.slung]) discard(h.model);
      this.held = hold(kit.main.id); this.farHeld = hold(kit.main.id, FAR); this.flown = hold(kit.main.id, 1.4); this.slung = hold(kit.main.id, 1.1);
      this.root.add(this.flown.model); this.drawn = 0;
      if (kit.main.arm) { this.left.add(this.held.model); this.held.model.position.set(0, .012, -.07); this.held.model.visible = true; }
      else { this.right.add(this.held.model); this.held.model.position.set(.004, -.05, -.17); }
      this.stow(kit);
    }
    this.mount();
  }
  /** Where the main weapon rests on the far body: across the back, blades down, or coiled at the hip. */
  private stow({main}: ArmsKit) {
    const {model, box} = this.slung, mid = box.getCenter(new T.Vector3()), long = box.max.z - box.min.z;
    model.scale.set(1.1, 1.1, main.folds && long > 1.2 ? .6 : 1.1);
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

  private contacts(scene: HuntScene, places: ReadonlyMap<string, T.Vector3>, muzzle: T.Vector3, away: T.Vector3, hand: T.Vector3, spear?: T.Vector3) {
    for (const event of scene.events) {
      if (event.type === 'plasma') this.shot = {from: muzzle.clone(), to: away.clone(), age: 0, hit: false};
      if (event.type === 'bleeding') { const at = places.get(event.id); if (at) this.burst(at.clone().setY(at.y + .8), 12, 0x7c0f1c, 2.2, .06); }
      if (event.type === 'throw') { const down = scene.session.hunt.spear && spear; this.cast = {from: hand.clone(), to: (down || away).clone(), age: 0, hit: false}; this.leap = 1; }
      if (event.type === 'parried') { this.ring = 1; this.jolt = Math.max(this.jolt, .5); this.burst(hand, 30, 0xffe2a4, 6.5, .035); }
      if (event.type === 'stagger') this.jolt = Math.max(this.jolt, .6);
      if (event.type === 'scan') this.scan = 1;
      if (event.type === 'hurt') this.jolt = 1;
      if (event.type === 'charge') this.jolt = Math.max(this.jolt, .4);
      if (event.type === 'wound') {
        const at = places.get(event.id);
        if (!at) continue;
        const strike = at.clone(); strike.y += 1;
        if (event.weapon === 'plasma' && this.shot) { this.shot.to.copy(strike); this.shot.hit = true; this.shot.weak = event.weak; }
        if (event.weapon === 'plasma') continue;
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
    places: ReadonlyMap<string, T.Vector3>; decoy?: T.Vector3; spear?: T.Vector3;
  }) {
    const {dt, time, first, yaw, feet, hunter, places} = view, {session} = scene, {hunt} = session;
    const shown = e.onFoot && !e.underground;
    this.wear(session.kit);
    const {main} = this.kit;
    this.root.visible = shown;
    if (!shown) this.flash.intensity = 0;
    this.worn.visible = shown;
    if (!shown) this.far.visible = this.farHeld.model.visible = this.slung.model.visible = false;
    this.jolt = Math.max(0, this.jolt - dt * 2.7);
    this.scan = Math.max(0, this.scan - dt * 1.3);
    if (!shown) { this.shot = undefined; this.cast = undefined; this.pool = []; this.drawn = 0; return; }

    const now = session.now, cos = Math.cos(e.pitch);
    const axis = new T.Vector3(Math.sin(yaw) * cos, Math.sin(e.pitch), -Math.cos(yaw) * cos);
    const eye = feet.clone().setY(feet.y + tuning.aim.eyeM);
    const side = new T.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
    const muzzle = eye.clone().addScaledVector(side, first ? -.34 : -.4).addScaledVector(axis, first ? .62 : .3);
    muzzle.y += .08;
    this.call(scene, view.decoy, feet);
    this.contacts(scene, places, muzzle, eye.clone().addScaledVector(axis, plasma.range),
      eye.clone().addScaledVector(side, first ? .16 : .3).addScaledVector(axis, first ? .95 : .7).add(new T.Vector3(0, -.12, 0)), view.spear);

    // One swing: drawn back, slashed across the view, returned to guard.
    const swing = hunt.blade, length = swing ? armProfile(swing.arm, session.kit)[swing.phase] : 1;
    const u = swing ? T.MathUtils.clamp(1 - (swing.until - now) / length, 0, 1) : 0;
    const back = swing?.phase === 'startup' ? smoothstep(u, 0, 1) : swing ? 1 - (swing.phase === 'active' ? u : 1) : 0;
    const across = swing?.phase === 'active' ? smoothstep(u, 0, 1) : swing?.phase === 'recovery' ? 1 - smoothstep(u, 0, 1) : 0;
    const threatened = Object.values(hunt.actors).some(a => a.mode === 'circle' || a.mode === 'tell' || a.mode === 'charge' || a.mode === 'recover');
    const style = swing?.arm === 'lance' ? main.style : undefined, thrust = !!style, heavy = swing?.arm === 'heavy', guard = hunt.guard ? now < hunt.guard.until ? 1 : Math.max(0, (hunt.guard.free - now) / parry.recovery) : 0;
    this.leap = Math.max(0, this.leap - dt * 3.4); this.ring = Math.max(0, this.ring - dt * 3.2);
    const ready = thrust ? 0 : guard || now < hunt.riposteUntil || swing || hunt.taking || threatened ? 1 : 0;
    this.reach = lerp(this.reach, ready, 1 - Math.exp(-dt * 16));
    this.near.scale.z = this.far.scale.z = Math.max(.02, this.reach);
    this.near.visible = this.far.visible = this.reach > .04;

    // A blow keeps the weapon in hand for a while. Blades, guard or knife work put it away.
    if (thrust) this.drawn = now + DRAWN;
    else if (swing || guard || hunt.taking || hunt.healUntil || hunt.spear) this.drawn = 0;
    const fist = !main.arm && (thrust || now < this.drawn), idle = fist && !thrust;
    if (fist) { this.reach = 0; this.near.visible = this.far.visible = false; }
    this.held.model.visible = main.arm ? true : fist; this.farHeld.model.visible = main.arm ? !first : fist;
    this.slung.model.visible = !main.arm && !fist && !hunt.spear;
    const euler = turn(main.style, back, across, u, swing?.phase === 'active', first, this.euler);
    if (idle) euler.set(main.style === 'thrust' || main.style === 'spin' && !!main.two ? first ? .16 : 1.2 : main.style === 'lash' ? .3 : .9, 0, first ? -1 : 0, 'YXZ');
    if (!main.arm) { this.held.model.rotation.copy(euler); this.farHeld.model.rotation.copy(euler); }
    const whip = main.style === 'lash' ? style ? swing!.phase === 'active' ? smoothstep(u, 0, .5) : swing!.phase === 'startup' ? .22 * back : 1 - smoothstep(u, .25, .85) : 0 : 0;
    if (main.style === 'lash') { lash(this.held.model, whip, time); lash(this.farHeld.model, whip, time); }
    for (const h of [this.held, this.farHeld]) { const ram = h.model.getObjectByName('ram'); if (ram) ram.position.z = style ? .07 * back - .15 * across : 0; }
    this.sweep(eye, side, axis, camera, first, thrust ? style : swing?.arm, swing?.phase, u, main.glow ? main.family === 'plasma' ? 0x7f9dff : main.style === 'lash' ? 0xb4ff70 : 0x9fe6ff : undefined);
    this.fly(dt, hunt.spear ? view.spear : undefined);
    this.rig.visible = first;
    if (first) {
      const narrow = Math.min(1, camera.aspect / 1.15), bob = e.motion > .05 ? Math.sin(time * 9) * .012 : Math.sin(time * 1.6) * .004;
      const heal = hunt.healUntil ? 1 : 0, take = hunt.taking ? 1 : 0;
      const dodge = now < hunt.dodgeUntil ? 1 : 0;
      this.rig.position.copy(camera.position); this.rig.quaternion.copy(camera.quaternion);
      this.right.position.set(lerp(.24, .3, back) * narrow - .42 * across + take * -.12, -.235 + bob + .1 * back - .06 * across - dodge * .09,
        -.47 + .13 * back - .16 * across - take * .1);
      this.right.rotation.set(.2 + .32 * back - .2 * across - take * .35, .2 - .5 * back + 1.05 * across, .16 - .7 * back + .5 * across);
      if (heavy) {
        // Both arms go up, then the whole weight falls.
        this.right.position.set((.17 - .05 * across) * narrow, -.23 + bob + .3 * back - .2 * across, -.46 + .1 * back - .2 * across);
        this.right.rotation.set(.2 + 1.05 * back - .55 * across, .12, -.12);
      } else if (style && style !== 'thrust' && !main.arm) this.near1(style, back, across, narrow, bob);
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
      if (style && main.arm) { this.left.position.set((-.27 + .1 * across) * narrow, -.27 + .03 * back + .03 * across, -.5 + .14 * back - .26 * across); this.left.rotation.set(.12 + .3 * back + .22 * across, -.2 - .2 * back - .12 * across, -.1); }
      else if (style === 'spin') { this.left.position.set((-.2 + .06 * across) * narrow, -.24, -.7); this.left.rotation.set(.35, -.45, .2); }
      else if (main.two && style) { this.left.position.set((-.02 - .3 * across) * narrow, -.3 + .26 * back - .16 * across, -.5 - .12 * across); this.left.rotation.set(.2 + .9 * back - .5 * across, -.12, .2); }
      else if (style === 'thrust') { this.left.position.set((-.02 - .1 * across) * narrow, -.33, -.62 + .1 * back - .1 * across); this.left.rotation.set(.16, -.6, .3); }
      if (guard) { this.left.position.lerp(new T.Vector3(-.13 * narrow, -.17, -.42), guard); this.left.rotation.set(.75 * guard, -.5 * guard, -.85 * guard); }
    } else {
      const arm = hunter.getObjectByName('shoulder1')!, elbow = hunter.getObjectByName('elbow1')!;
      const other = hunter.getObjectByName('shoulder-1')!, bend = hunter.getObjectByName('elbow-1')!;
      if (heavy) {
        for (const [a, b, s] of [[arm, elbow, 1], [other, bend, -1]] as const) { a.rotation.set(1.1 + 1.75 * back - .35 * across, -.25 * s, .1 * s); b.rotation.x = .35 + .8 * back; }
        hunter.children[0].rotation.x += .16 * back - .3 * across; hunter.children[0].position.y -= .12 * across;
      } else if (style && main.arm) {
        other.rotation.set(1.05 + .35 * across, .5 * back - .15 * across, -.15); bend.rotation.x = .3 + 1.3 * back - .15 * across; hunter.children[0].rotation.y += .3 * across - .25 * back; hunter.children[0].rotation.x -= .16 * across;
        arm.rotation.x = -.35 * across;
      } else if (style && style !== 'thrust') this.far1(style, back, across, !!main.two, hunter);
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
      else if (idle) { arm.rotation.set(.42 + arm.rotation.x * .3, 0, .16); elbow.rotation.x = .75; }
      else if (hunt.taking) { arm.rotation.x = 1.05; elbow.rotation.x = .5; }
      if (hunt.taking || hunt.healUntil) { hunter.children[0].rotation.x -= .24; hunter.children[0].position.y -= .05; }
      if (now < hunt.dodgeUntil) hunter.children[0].rotation.x -= .34 * Math.sin(Math.PI * (1 - (hunt.dodgeUntil - now) / body.dodgeTicks));
      // The weapon follows the fist and keeps its own bearing, whatever the arm does.
      if (fist) { elbow.updateWorldMatrix(true, false); hunter.children[0].worldToLocal(elbow.localToWorld(this.farHeld.model.position.set(0, -.36, -.03))); }
    }

    const target = session.sight, distance = target ? Math.max(2, target.distance) : 34;
    this.aim.position.copy(eye).addScaledVector(axis, distance);
    this.aim.quaternion.copy(camera.quaternion);
    this.aim.scale.setScalar(this.aim.position.distanceTo(camera.position) * (target ? .021 : .017));
    this.aim.material.color.setHex(!target ? mint : target.protection !== 'worthy' ? 0xf4f1df : target.distance <= armProfile('blade', session.kit).range ? red : target.distance <= main.range ? 0xff8a4a : 0xffc36b);

    this.bolt.visible = this.trail.visible = false; this.flash.intensity = 0;
    if (main.glow && this.held.model.visible && !this.shot) { this.flash.position.copy(eye).addScaledVector(side, .3).addScaledVector(axis, first ? .9 : .6); this.flash.intensity = this.motion?.matches ? 2 : style ? 9 : 4; }
    if (this.shot) {
      const s = this.shot, span = Math.max(.05, s.from.distanceTo(s.to) / 130);
      s.age += dt;
      const k = Math.min(1, s.age / span);
      this.bolt.visible = k < 1;
      this.bolt.position.lerpVectors(s.from, s.to, k); this.bolt.lookAt(s.to); // Thickness grows with range so the bolt stays readable on a small screen.
      const girth = Math.max(.1, this.bolt.position.distanceTo(camera.position) * .011);
      this.bolt.scale.set(girth, girth, .6);
      const tail = Math.min(9, s.from.distanceTo(this.bolt.position));
      this.trail.visible = k < 1 && tail > .2;
      this.trail.position.copy(this.bolt.position); this.trail.lookAt(s.to); this.trail.scale.set(girth * 1.7, girth * 1.7, tail);
      this.flash.position.copy(k < 1 ? this.bolt.position : s.to);
      this.flash.intensity = this.motion?.matches ? 0 : k < 1 ? 22 : Math.max(0, 30 * (1 - (s.age - span) * 7));
      if (k === 1 && s.hit) {
        this.burst(s.to, 20, 0xa8f3ff, 5.5, .05);
        this.burst(s.to, s.weak ? 18 : 9, s.weak ? 0xffc36b : 0x9c1a26, 4.2);
        s.hit = false;
      }
      if (s.age > span + .3) this.shot = undefined;
    }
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
  private fly(dt: number, rest?: T.Vector3) {
    const {cast} = this, flown = this.flown.model, coil = this.kit.main.style === 'lash';
    if (cast) {
      const span = Math.max(.08, cast.from.distanceTo(cast.to) / 46);
      cast.age += dt;
      const k = Math.min(1, cast.age / span);
      flown.visible = true;
      flown.position.lerpVectors(cast.from, cast.to, k); flown.position.y += Math.sin(k * Math.PI) * cast.from.distanceTo(cast.to) * .035;
      flown.lookAt(this.object.position.copy(cast.from).multiplyScalar(2).sub(cast.to)); if (coil) flown.rotateX(cast.age * 26); else flown.rotateZ(cast.age * 14);
      if (k < 1) return;
      if (cast.hit) { this.burst(cast.to, 18, 0x9c1a26, 4.8); this.jolt = Math.max(this.jolt, .3); } else this.burst(cast.to, 10, 0x8d7f66, 2.6);
      this.cast = undefined;
    }
    flown.visible = !!rest;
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
    if (this.rig.userData.cloaked === cloaked) return;
    this.rig.userData.cloaked = cloaked;
    this.rig.traverse(o => {
      if (!(o instanceof T.Mesh)) return;
      const m = o.material as T.MeshStandardMaterial;
      m.transparent = cloaked; m.opacity = cloaked ? .22 : 1; m.depthWrite = !cloaked; m.needsUpdate = true;
    });
  }
  dispose() { this.sparks.dispose(); for (const g of [this.near, this.far, this.held.model, this.farHeld.model, this.flown.model, this.slung.model]) discard(g); }
}
