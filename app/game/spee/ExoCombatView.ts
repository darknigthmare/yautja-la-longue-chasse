import * as T from 'three';
import tuning from './data/exoHuntTuning.json';
import {Panels} from './Panels';
import {animateHunter} from './models';
import type {ExoArm} from './exoHunt';
import type {HuntScene} from './exoHuntSession';
import type {ExoSurface} from './exoSurface';

const {blade, plasma, parry, hunter: body} = tuning;
const steel = 0x617584, bronze = 0xbb8153, dark = 0x233440, hide = 0x6b6a45, spot = 0x37382a, claw = 0x1b1713;
const edge = 0xc9dbe2, red = 0xff4a35, mint = 0x89efdc;
const SPARKS = 140;
const {smoothstep, lerp} = T.MathUtils;

/** Twin forearm blades, from the wrist towards -z. Rear edge serrated. */
function twinBlades(length: number, spread = 1) {
  const p = new Panels();
  for (const s of [-1, 1]) {
    const x = s * .023 * spread, half = .0024 * spread, tall = spread;
    p.loft(edge, [[0, .012, .014], [-.3, .013, .013], [-.68, .017, .009], [-.9, .023, .005], [-1, .029, .0008]].map(([z, y, h]) =>
      [[x - half, (y - h) * tall, z * length], [x + half, (y - h) * tall, z * length], [x + half * .3, (y + h) * tall, z * length], [x - half * .3, (y + h) * tall, z * length]]));
    for (let i = 1; i < 6; i++) p.beam(steel, [x, .003 * tall, -i * .13 * length], [x, -.013 * tall, (-i * .13 + .03) * length], .0045 * spread);
  }
  return p.build('hunt-blades', {roughness: .3, metalness: .55});
}

/** Telescopic spear, held a third from the rear, head towards -z. */
function warSpear(thick = 1) {
  const p = new Panels();
  const tube = (z0: number, z1: number, r: number, tone: number) =>
    p.add(new T.CylinderGeometry(r * thick, r * thick, z0 - z1, 10).rotateX(Math.PI / 2), tone, 0, 0, (z0 + z1) / 2);
  tube(.72, .28, .012, steel); tube(.28, -.32, .0175, dark); tube(-.32, -.86, .0125, steel); tube(-.86, -1.12, .0095, steel);
  for (const z of [.72, .28, .02, -.32, -.86]) p.add(new T.TorusGeometry(.0165 * thick, .0045 * thick, 6, 16), bronze, 0, 0, z);
  for (let i = 0; i < 9; i++) p.add(new T.TorusGeometry(.0182 * thick, .0022 * thick, 5, 14), hide, 0, 0, .22 - i * .045);
  const head = (z: number, way: number, long: number) => {
    p.loft(edge, [[0, .012, .008], [.2, .034, .009], [.55, .024, .006], [1, .0012, .001]].map(([t, x, y]) => [
      [-x * thick, 0, z + way * t * long], [0, y * thick, z + way * t * long], [x * thick, 0, z + way * t * long], [0, -y * thick, z + way * t * long]]));
    for (const s of [-1, 1]) p.beam(bronze, [s * .012 * thick, 0, z], [s * .05 * thick, 0, z + way * long * .3], .006 * thick);
  };
  head(-1.12, -1, .42); head(.72, 1, .2);
  return p.build('hunt-spear', {roughness: .32, metalness: .55});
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
  private readonly near = twinBlades(.5);
  private readonly far = twinBlades(.62, 1.9);
  private readonly worn = caster();
  private readonly lance = warSpear(1.55);
  private readonly farLance = warSpear(3);
  /** The one that was thrown, in the air then in the ground. */
  private readonly flown = warSpear(3.4);
  /** Folded between the shoulders while it waits. */
  private readonly slung = warSpear(1.7);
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
  private readonly tint = new T.Color();

  /** A thrown device: three feet, a throat that glows, and the call spreading over the ground. */
  private readonly decoy = new T.Group();
  private readonly throat = new T.Mesh(new T.IcosahedronGeometry(.085, 1), new T.MeshBasicMaterial({color: 0xffb060, toneMapped: false, fog: false}));
  private readonly waves = [0, 1, 2].map(() => new T.Mesh(new T.RingGeometry(.93, 1, 48).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({color: 0xffc98a, fog: false, transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, blending: T.AdditiveBlending})));

  constructor() {
    this.right.add(forearm(1), this.near, this.lance);
    this.lance.position.set(.004, -.05, -.17); this.lance.visible = false;
    this.near.position.set(0, .052, .075);
    this.left.add(forearm(-1));
    this.rig.add(this.right, this.left);
    this.sparks.count = 0; this.sparks.frustumCulled = false;
    this.root.add(this.rig, this.aim, this.bolt, this.trail, this.sparks, this.arc, this.flown);
    this.flown.visible = this.arc.visible = false;
    this.bolt.visible = this.trail.visible = false;
    const shell = new Panels();
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3, x = Math.cos(a), z = Math.sin(a);
      shell.beam(bronze, [x * .05, .2, z * .05], [x * .24, 0, z * .24], .016);
      shell.beam(dark, [x * .1, .24, z * .1], [x * .06, .42, z * .06], .02);
    }
    this.throat.position.y = .3;
    this.decoy.add(shell.build('hunt-decoy', {roughness: .4, metalness: .5}), this.throat, ...this.waves);
    // The mask outlines the call through the grass, as it does a trophy left behind.
    this.throat.material.depthTest = false; this.throat.material.transparent = true;
    this.decoy.scale.setScalar(1.5); this.decoy.visible = false; this.root.add(this.decoy);
  }

  /** `from` 0 to 1 along the throw, then it stands and calls. */
  private call(scene: HuntScene, at: T.Vector3 | undefined, feet: T.Vector3) {
    const {decoy} = scene.session.hunt;
    this.decoy.visible = !!decoy && !!at;
    if (!decoy || !at) return;
    const age = (scene.session.now - decoy.from) / tuning.clock.hz, fly = Math.min(1, age / .55), beat = age * .75;
    this.decoy.position.lerpVectors(feet, at, fly); this.decoy.position.y += (1 - fly) * 1.4 + 3.2 * fly * (1 - fly);
    this.decoy.rotation.y = fly * 9;
    this.throat.scale.setScalar(1 + .45 * Math.max(0, Math.sin(beat * Math.PI * 2)));
    this.waves.forEach((wave, i) => {
      const t = (beat + i / 3) % 1;
      wave.visible = fly === 1 && !this.motion?.matches;
      wave.position.y = .5; wave.scale.setScalar(.4 + 5.2 * t);
      wave.material.opacity = .55 * (1 - t) ** 2;
    });
  }

  /** The far body wears the same weapons as the near arm. */
  equip(hunter: T.Group) {
    this.far.position.set(.06, -.13, -.09); this.far.rotation.set(-Math.PI / 2, 0, 0);
    this.farLance.position.set(0, -.36, -.03); this.farLance.rotation.set(-Math.PI / 2, 0, 0); this.farLance.visible = false;
    hunter.getObjectByName('elbow1')!.add(this.far, this.farLance);
    this.slung.position.set(.03, .5, .37); this.slung.rotation.set(Math.PI / 2, -.62, 0); this.slung.scale.set(1.15, 1.15, .62);
    hunter.children[0].add(this.slung);
    this.worn.position.set(-.3, .86, .02); this.worn.scale.setScalar(1.25);
    hunter.children[0].add(this.worn);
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
    this.root.visible = shown;
    if (!shown) this.flash.intensity = 0;
    this.worn.visible = shown;
    this.slung.visible = shown && !hunt.spear && hunt.blade?.arm !== 'lance';
    if (!shown) this.far.visible = this.farLance.visible = false;
    this.jolt = Math.max(0, this.jolt - dt * 2.7);
    this.scan = Math.max(0, this.scan - dt * 1.3);
    if (!shown) { this.shot = undefined; this.cast = undefined; this.pool = []; return; }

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
    const swing = hunt.blade, length = swing ? tuning[swing.arm][swing.phase] : 1;
    const u = swing ? T.MathUtils.clamp(1 - (swing.until - now) / length, 0, 1) : 0;
    const back = swing?.phase === 'startup' ? smoothstep(u, 0, 1) : swing ? 1 - (swing.phase === 'active' ? u : 1) : 0;
    const across = swing?.phase === 'active' ? smoothstep(u, 0, 1) : swing?.phase === 'recovery' ? 1 - smoothstep(u, 0, 1) : 0;
    const threatened = Object.values(hunt.actors).some(a => a.mode === 'circle' || a.mode === 'tell' || a.mode === 'charge' || a.mode === 'recover');
    const thrust = swing?.arm === 'lance', heavy = swing?.arm === 'heavy', guard = hunt.guard ? now < hunt.guard.until ? 1 : Math.max(0, (hunt.guard.free - now) / parry.recovery) : 0;
    this.leap = Math.max(0, this.leap - dt * 3.4); this.ring = Math.max(0, this.ring - dt * 3.2);
    const ready = thrust ? 0 : guard || now < hunt.riposteUntil || swing || hunt.taking || threatened ? 1 : 0;
    this.reach = lerp(this.reach, ready, 1 - Math.exp(-dt * 16));
    this.near.scale.z = this.far.scale.z = Math.max(.02, this.reach);
    this.near.visible = this.far.visible = this.reach > .04;

    this.lance.visible = this.farLance.visible = thrust;
    this.sweep(eye, side, axis, camera, first, swing?.arm, swing?.phase, u);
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
      } else if (thrust) {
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
      if (thrust) { this.left.position.set((-.02 - .1 * across) * narrow, -.33, -.62 + .1 * back - .1 * across); this.left.rotation.set(.16, -.6, .3); }
      if (guard) { this.left.position.lerp(new T.Vector3(-.13 * narrow, -.17, -.42), guard); this.left.rotation.set(.75 * guard, -.5 * guard, -.85 * guard); }
    } else {
      const arm = hunter.getObjectByName('shoulder1')!, elbow = hunter.getObjectByName('elbow1')!;
      const other = hunter.getObjectByName('shoulder-1')!, bend = hunter.getObjectByName('elbow-1')!;
      if (heavy) {
        for (const [a, b, s] of [[arm, elbow, 1], [other, bend, -1]] as const) { a.rotation.set(1.1 + 1.75 * back - .35 * across, -.25 * s, .1 * s); b.rotation.x = .35 + .8 * back; }
        hunter.children[0].rotation.x += .16 * back - .3 * across; hunter.children[0].position.y -= .12 * across;
      } else if (thrust) {
        // Overarm, so that the shaft shows beside the head from behind.
        arm.rotation.set(1.95 + .55 * back - .2 * across, -.1, .2); elbow.rotation.x = .5 + .95 * back - .45 * across; elbow.rotation.z = 0;
        // The shaft stays level whatever the arm does.
        this.farLance.rotation.x = -Math.PI / 2 - (arm.rotation.x + elbow.rotation.x) + Math.PI / 2 + .1;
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
      else if (hunt.taking) { arm.rotation.x = 1.05; elbow.rotation.x = .5; }
      if (hunt.taking || hunt.healUntil) { hunter.children[0].rotation.x -= .24; hunter.children[0].position.y -= .05; }
      if (now < hunt.dodgeUntil) hunter.children[0].rotation.x -= .34 * Math.sin(Math.PI * (1 - (hunt.dodgeUntil - now) / body.dodgeTicks));
    }

    const target = session.sight, distance = target ? Math.max(2, target.distance) : 34;
    this.aim.position.copy(eye).addScaledVector(axis, distance);
    this.aim.quaternion.copy(camera.quaternion);
    this.aim.scale.setScalar(this.aim.position.distanceTo(camera.position) * (target ? .021 : .017));
    this.aim.material.color.setHex(!target ? mint : target.protection !== 'worthy' ? 0xf4f1df : target.distance <= blade.range ? red : target.distance <= tuning.lance.range ? 0xff8a4a : 0xffc36b);

    this.bolt.visible = this.trail.visible = false; this.flash.intensity = 0;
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
  private sweep(eye: T.Vector3, side: T.Vector3, axis: T.Vector3, camera: T.PerspectiveCamera, first: boolean, arm?: ExoArm, phase?: string, u = 0) {
    const {arc} = this, {uSpan, uHead, uGlow, uTint} = arc.material.uniforms, live = phase === 'active' ? u : phase === 'recovery' ? 1 : 0;
    const glow = phase === 'active' ? .9 : phase === 'recovery' ? Math.max(0, 1 - u * 2.6) * .9 : 0, ring = this.ring;
    arc.visible = (ring > 0 || glow > 0 && arm !== 'lance') && !this.motion?.matches;
    if (!arc.visible) return;
    arc.quaternion.copy(camera.quaternion);
    if (ring > 0) {
      // A turned blow rings outwards.
      arc.position.copy(eye).addScaledVector(axis, first ? 1.3 : .8); arc.position.y -= .1;
      arc.scale.setScalar(.25 + 1.15 * (1 - ring)); uSpan.value = Math.PI * 2; uHead.value = 9 * ring; uGlow.value = ring * 1.5; uTint.value.setHex(0xffd894);
      return;
    }
    const heavy = arm === 'heavy';
    arc.position.copy(eye).addScaledVector(axis, first ? 1.15 : .75); arc.position.y -= heavy ? .2 : .32;
    if (!first) arc.position.addScaledVector(side, heavy ? .1 : 0);
    // Seen from the mask the plane of the blow leans away; the crescent keeps its thickness.
    arc.rotateX(heavy ? 0 : first ? -.95 : -1.1); if (heavy) arc.rotateY(first ? .95 : .75);
    arc.scale.setScalar(heavy ? 1.15 : 1);
    uSpan.value = (heavy ? 2.1 : 2) * live; uHead.value = heavy ? 2.1 - 2.6 * live : .2 + 2.6 * live; uGlow.value = glow * (heavy ? 1 : .7);
    uTint.value.setHex(heavy ? 0xffe0b8 : 0xcfe9f2);
    if (heavy) uSpan.value *= -1;
  }

  /** Straight out of the hand, a shallow drop, then upright in the ground until someone pulls it out. */
  private fly(dt: number, rest?: T.Vector3) {
    const {flown, cast} = this;
    if (cast) {
      const span = Math.max(.08, cast.from.distanceTo(cast.to) / 46);
      cast.age += dt;
      const k = Math.min(1, cast.age / span);
      flown.visible = true;
      flown.position.lerpVectors(cast.from, cast.to, k); flown.position.y += Math.sin(k * Math.PI) * cast.from.distanceTo(cast.to) * .035;
      flown.lookAt(this.object.position.copy(cast.from).multiplyScalar(2).sub(cast.to)); flown.rotateZ(cast.age * 14);
      if (k < 1) return;
      if (cast.hit) { this.burst(cast.to, 18, 0x9c1a26, 4.8); this.jolt = Math.max(this.jolt, .3); } else this.burst(cast.to, 10, 0x8d7f66, 2.6);
      this.cast = undefined;
    }
    flown.visible = !!rest;
    if (rest) { flown.position.copy(rest); flown.position.y += 1.2; flown.rotation.set(-Math.PI / 2 + .3, .35, 0); }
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
  dispose() { this.sparks.dispose(); }
}
