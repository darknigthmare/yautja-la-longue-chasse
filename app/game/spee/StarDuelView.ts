import * as T from 'three';
import {fleetShip} from './yautjaFleet';
import {cannonMouths} from './flagshipFlight';
import {exposed, foeShip, holds, lead, duelTuning, type Bolt, type FoeShip} from './starDuel';
import {sub} from './starCatalog';
import type {DuelScene} from './starDuelSession';
import type {StarFlight} from './starflight';

const BOLTS = 48, SPARKS = 420, CORD = 32;
/** Drawn larger than life, or a 33 m ship would be a speck at the range of a duel. */
const LARGE = 3.3;
type Point = {x: number; y: number; z: number};

/** Mesh of the net: rings and spokes that close from a flat disc into a bag. */
function webGeometry() {
  const at = (ring: number, spoke: number) => { const r = ring / 5, a = spoke * Math.PI / 8; return [r * Math.cos(a), r * Math.sin(a), 0]; }, p: number[] = [];
  for (let ring = 1; ring <= 5; ring++) for (let i = 0; i < 16; i++) p.push(...at(ring, i), ...at(ring, i + 1), ...at(ring - 1, i), ...at(ring, i));
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3));
}
/** Barbed head on a steel shaft, nose −Z, one unit long. */
function dartGeometry() {
  const line: [number, number][] = [[0, -.5], [.05, -.36], [.018, -.33], [.018, .5]];
  const shaft = new T.LatheGeometry(line.map(([x, y]) => new T.Vector2(x, y)), 7).rotateX(Math.PI / 2);
  return shaft;
}
const spark = /* glsl */`
  attribute vec3 heading;attribute float born,life,speed;
  uniform float now,scale;varying float fade;varying float heat;
  void main(){
    float age=(now-born)/life;
    fade=age<0.||age>1.?0.:(1.-age)*(1.-age);heat=1.-age;
    vec4 p=modelViewMatrix*vec4(position+heading*speed*(1.-exp(-age*2.2)),1.);
    gl_Position=projectionMatrix*p;
    gl_PointSize=fade>0.?clamp(scale*(speed*.03+3.)/max(1.,-p.z),1.5,60.):0.;
  }`;

/** Rival ship, bolts, blasts and the two aiming marks. One scene centred on the camera. */
export class StarDuelView {
  private readonly scene = new T.Scene();
  private readonly key = new T.DirectionalLight(0xffedcd, 2.7);
  private ship?: {id: FoeShip; root: T.Object3D; muzzles: T.Vector3[]; skins: T.Material[]};
  private readonly web = webGeometry();
  private readonly nets: T.LineSegments<T.BufferGeometry, T.ShaderMaterial>[] = [];
  private readonly dart = new T.Mesh(dartGeometry(), new T.MeshStandardMaterial({color: 0x9aa3a8, metalness: .8, roughness: .35, emissive: 0x2a1408}));
  private readonly ropes: T.Line<T.BufferGeometry, T.LineBasicMaterial>[] = [];
  /** From the straight course of a bolt to the mouth that fired it, forgotten in a moment. */
  private readonly origins = new WeakMap<Bolt, {born: number; gap: T.Vector3}>();
  private readonly glow: T.Mesh<T.SphereGeometry, T.ShaderMaterial>;
  private readonly bolts: T.InstancedMesh;
  private readonly sparks: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  private readonly nose = this.mark(.8, .92, 4, 0x89efdc);
  private readonly aim = this.mark(.55, 1, 24, 0xffb45e);
  private readonly frame = this.mark(.96, 1, 4, 0xff7a52);
  private readonly dummy = new T.Object3D();
  private readonly v = new T.Vector3();
  private readonly tint = new T.Color();
  private readonly shown = new WeakSet<object>();
  private next = 0;
  /** Blasts stay where they happened: their origin is fixed for a whole duel. */
  private origin?: {duel: object; at: T.Vector3};

  constructor() {
    const rim = new T.DirectionalLight(0x81dafa, 2.2);
    rim.position.set(1, 1, -1);
    this.scene.add(new T.HemisphereLight(0xb9dbff, 0x644940, 2), this.key, rim);
    for (let i = 0; i < 3; i++) {
      const net = new T.LineSegments(this.web, new T.ShaderMaterial({
        uniforms: {bag: {value: 0}, power: {value: 1}}, transparent: true, depthWrite: false,
        // Flat in flight, then the rim folds back around what it caught.
        vertexShader: 'uniform float bag;varying float edge;void main(){edge=length(position.xy);float a=edge*bag*2.7;vec2 d=edge>0.?position.xy/edge:vec2(0.);vec3 p=mix(position,vec3(d*sin(a)*.62,cos(a)*.62),step(.01,bag));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        fragmentShader: 'varying float edge;uniform float power;void main(){gl_FragColor=vec4(mix(vec3(.62,.66,.66),vec3(1.,.55,.25),edge*edge),power);}',
      }));
      net.frustumCulled = false; this.nets.push(net); this.scene.add(net);
    }
    for (let i = 0; i < 2; i++) {
      const rope = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array((CORD + 1) * 3), 3)),
        new T.LineBasicMaterial({color: 0xd8c4a2, transparent: true, opacity: .9}));
      rope.frustumCulled = false; this.ropes.push(rope); this.scene.add(rope);
    }
    this.dart.visible = false; this.scene.add(this.dart);
    this.glow = new T.Mesh(new T.SphereGeometry(1, 16, 10), new T.ShaderMaterial({
      uniforms: {power: {value: 0}}, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
      vertexShader: 'varying vec3 n,eye;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;eye=-p.xyz;gl_Position=projectionMatrix*p;}',
      // Bright at the heart, nothing at the rim: a volume of light, not a ball.
      fragmentShader: 'varying vec3 n,eye;uniform float power;void main(){float d=max(0.,dot(normalize(n),normalize(eye)));gl_FragColor=vec4(mix(vec3(1.,.2,.05),vec3(1.,.86,.62),pow(d,9.)*power),pow(d,3.)*power);}',
    }));
    this.bolts = new T.InstancedMesh(new T.CapsuleGeometry(1, 16, 3, 8).rotateX(Math.PI / 2), new T.MeshBasicMaterial({transparent: true, blending: T.AdditiveBlending, depthWrite: false}), BOLTS);
    this.bolts.frustumCulled = false; this.bolts.count = 0;
    const geometry = new T.BufferGeometry();
    for (const [name, size] of [['position', 3], ['heading', 3], ['born', 1], ['life', 1], ['speed', 1]] as const)
      geometry.setAttribute(name, new T.BufferAttribute(new Float32Array(SPARKS * size).fill(name === 'born' ? -1e4 : name === 'life' ? 1 : 0), size));
    this.sparks = new T.Points(geometry, new T.ShaderMaterial({
      uniforms: {now: {value: 0}, scale: {value: 800}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: spark,
      fragmentShader: `varying float fade,heat;void main(){float d=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(mix(vec3(1.,.2,.04),vec3(1.,.72,.36),heat*heat*heat)*1.3,fade*smoothstep(1.,0.,d));}`,
    }));
    this.sparks.frustumCulled = false;
    this.scene.add(this.glow, this.bolts, this.sparks);
  }
  /** The rival's own ship. Its rockets, plates and mouths are those of the film model. */
  private dress(id: FoeShip) {
    if (this.ship?.id === id) return this.ship;
    this.strip();
    const {root, muzzles} = fleetShip(id), skins: T.Material[] = [];
    root.scale.setScalar(LARGE);
    root.traverse(n => { if (n instanceof T.Mesh) for (const m of [n.material].flat() as T.Material[]) { m.transparent = true; skins.push(m); } });
    this.scene.add(root);
    return this.ship = {id, root, muzzles, skins};
  }
  private strip() {
    const root = this.ship?.root;
    root?.removeFromParent();
    root?.traverse(n => { if (n instanceof T.Mesh) { n.geometry.dispose(); for (const m of [n.material].flat() as T.Material[]) m.dispose(); } });
    this.ship = undefined;
  }
  /** Where the cannon of that side opens, in the camera frame of this scene. */
  private mouth(from: Bolt['from'], barrel: number, f: StarFlight, eye: T.Vector3, hull: string) {
    if (from === 'foe') {
      const {root, muzzles} = this.ship!;
      root.updateMatrixWorld(true);
      return (muzzles.find(m => m.x * barrel > 0) ?? muzzles[0]).clone().applyMatrix4(root.matrixWorld);
    }
    const n = new T.Vector3(f.forward.x, f.forward.y, f.forward.z), up = new T.Vector3(f.up.x, f.up.y, f.up.z), right = n.clone().cross(up);
    const [x, y, z] = f.skiff ? cannonMouths[hull] ?? [1, 1, -5] : [14, 4, -60];
    return new T.Vector3(f.position.x, f.position.y, f.position.z).sub(eye).addScaledVector(right, x * barrel).addScaledVector(up, y).addScaledVector(n, -z);
  }
  private string(rope: T.Line, a: T.Vector3, b: T.Vector3, slack: number, time: number) {
    const p = rope.geometry.getAttribute('position') as T.BufferAttribute;
    for (let i = 0; i <= CORD; i++) {
      const t = i / CORD, w = slack * Math.sin(Math.PI * t);
      p.setXYZ(i, a.x + (b.x - a.x) * t + w * Math.sin(t * 17 + time * 9), a.y + (b.y - a.y) * t + w * Math.cos(t * 13 + time * 7), a.z + (b.z - a.z) * t);
    }
    p.needsUpdate = true; rope.visible = true;
  }
  private mark(inner: number, outer: number, sides: number, color: number) {
    const mesh = new T.Mesh(new T.RingGeometry(inner, outer, sides, 1, sides === 4 ? Math.PI / 4 : 0),
      new T.MeshBasicMaterial({color, transparent: true, opacity: .85, depthTest: false, depthWrite: false}));
    mesh.renderOrder = 5; mesh.frustumCulled = false;
    this.scene.add(mesh);
    return mesh;
  }
  /** Constant size on the glass, whatever the distance. */
  private place(mesh: T.Mesh, at: T.Vector3, cam: T.PerspectiveCamera, size: number) {
    mesh.position.copy(at); mesh.quaternion.copy(cam.quaternion);
    mesh.scale.setScalar(at.length() * Math.tan(cam.fov * Math.PI / 360) * size);
  }
  private burst(at: T.Vector3, count: number, speed: number, life: number, now: number) {
    const g = this.sparks.geometry, a = (n: string) => g.getAttribute(n) as T.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const k = this.next = (this.next + 1) % SPARKS, y = 1 - 2 * (i + .5) / count, r = Math.sqrt(1 - y * y), t = i * 2.39996 + k;
      const s = .35 + .65 * ((i * 7919 % 101) / 101);
      a('position').setXYZ(k, at.x, at.y, at.z); a('heading').setXYZ(k, r * Math.cos(t), y, r * Math.sin(t));
      a('born').setX(k, now); a('life').setX(k, life * (.5 + s / 2)); a('speed').setX(k, speed * s);
    }
    for (const n of ['position', 'heading', 'born', 'life', 'speed']) a(n).needsUpdate = true;
  }

  render(renderer: T.WebGLRenderer, cam: T.PerspectiveCamera, eye: T.Vector3, f: StarFlight, {duel: d, time, flashes}: DuelScene, sun: T.Vector3, hull: string) {
    const local = (p: Point) => this.v.set(p.x - eye.x, p.y - eye.y, p.z - eye.z);
    this.key.position.copy(sun);
    const seen = exposed(d), alive = d.over !== 'won', {root, skins} = this.dress(foeShip(d.foe));
    // Its veil bends no light: only a ghost remains, for a pilot who looks well.
    const veil = seen ? 1 : .09;
    for (const m of skins) { m.opacity = veil; m.depthWrite = seen; }
    root.visible = alive;
    root.position.copy(local(d.position));
    const heading = d.mode === 'tell' || d.mode === 'volley' ? sub(f.position, d.position) : sub(d.velocity, f.velocity);
    if (Math.hypot(heading.x, heading.y, heading.z) > 1) root.lookAt(root.position.x - heading.x, root.position.y - heading.y, root.position.z - heading.z);
    const charge = d.mode === 'tell' ? 1 - Math.max(0, d.until - d.time) : 0;
    this.glow.visible = alive && charge > 0;
    this.glow.position.copy(root.position); this.glow.scale.setScalar(16 + 44 * charge); this.glow.material.uniforms.power.value = .3 + .6 * charge;

    this.bolts.count = 0; this.dart.visible = false;
    for (const n of this.nets) n.visible = false;
    for (const r of this.ropes) r.visible = false;
    const [flying, onFoe, onPilot] = this.nets;
    for (const b of d.bolts.slice(0, BOLTS)) {
      const o = this.dummy, w = sub(b.velocity, f.velocity);
      o.position.copy(local(b.position));
      let start = this.origins.get(b);
      if (!start) this.origins.set(b, start = {born: time, gap: this.mouth(b.from, b.barrel, f, eye, hull).sub(o.position)});
      const age = time - start.born;
      o.position.addScaledVector(start.gap, Math.exp(-age * 9));
      if (b.kind === 'net') {
        flying.visible = true; flying.position.copy(o.position);
        flying.lookAt(o.position.x + w.x, o.position.y + w.y, o.position.z + w.z); flying.rotateZ(age * 2.4);
        flying.scale.setScalar(4 + 66 * (1 - Math.exp(-age * 3))); flying.material.uniforms.bag.value = 0;
        continue;
      }
      // Thin at the mouth, full once away: a bolt never fills the glass of the ship that fires it.
      const size = Math.min(1, Math.max(.06, o.position.length() / 160));
      if (b.kind === 'harpoon') {
        this.dart.visible = true; this.dart.position.copy(o.position);
        this.dart.lookAt(o.position.x - w.x, o.position.y - w.y, o.position.z - w.z); this.dart.scale.setScalar(34 * size);
        this.string(this.ropes[b.from === 'pilot' ? 0 : 1], this.mouth(b.from, b.barrel, f, eye, hull), o.position, 3, time);
        continue;
      }
      o.lookAt(o.position.x + w.x, o.position.y + w.y, o.position.z + w.z);
      o.scale.set(1.5 * size, 1.5 * size, 2.4 * size); o.updateMatrix();
      this.bolts.setMatrixAt(this.bolts.count, o.matrix);
      this.bolts.setColorAt(this.bolts.count++, b.from === 'pilot' ? this.tint.setRGB(.16, .62, 1.1) : this.tint.setRGB(1.5, .3, .1));
    }
    this.bolts.instanceMatrix.needsUpdate = true;
    if (this.bolts.instanceColor) this.bolts.instanceColor.needsUpdate = true;

    // Taut cable, and the mesh drawn tight around the ship that it stopped.
    if (alive && holds(d, 'foe', 'harpoon')) this.string(this.ropes[0], this.mouth('pilot', 1, f, eye, hull), root.position, 1.2, time);
    if (alive && holds(d, 'pilot', 'harpoon')) this.string(this.ropes[1], this.mouth('foe', 1, f, eye, hull), this.mouth('pilot', -1, f, eye, hull), 1.2, time);
    for (const [net, who, size] of [[onFoe, 'foe', 92], [onPilot, 'pilot', f.skiff ? 14 : 190]] as const) {
      if (!holds(d, who, 'net') || (who === 'foe' && !alive)) continue;
      const left = d.held[who].net - d.time, whole = who === 'foe' ? duelTuning.net.hold : duelTuning.net.foeHold;
      net.visible = true; net.position.copy(who === 'foe' ? root.position : local(f.position));
      net.quaternion.copy(who === 'foe' ? root.quaternion : cam.quaternion);
      net.material.uniforms.bag.value = Math.min(1, .3 + (whole - left) * 3); net.material.uniforms.power.value = Math.min(.9, left * 2);
      net.scale.setScalar(size);
    }

    if (this.origin?.duel !== d) this.origin = {duel: d, at: new T.Vector3(f.position.x, f.position.y, f.position.z)};
    const {at} = this.origin;
    this.sparks.position.copy(at).sub(eye);
    const u = this.sparks.material.uniforms;
    u.now.value = time; u.scale.value = renderer.domElement.height * cam.projectionMatrix.elements[5] * .5;
    for (const h of flashes) if (!this.shown.has(h)) {
      this.shown.add(h);
      if (time - h.time < .5) this.burst(this.v.set(h.at.x - at.x, h.at.y - at.y, h.at.z - at.z), h.kind === 'wreck' ? 380 : 26, h.kind === 'wreck' ? 300 : 90, h.kind === 'wreck' ? 3.4 : .7, time);
    }

    // The reactor goes first: one flash that opens and dies, then the shards.
    const wreck = flashes.find(h => h.kind === 'wreck'), age = wreck ? (time - wreck.time) / 1.1 : 1;
    if (wreck && age < 1) {
      this.glow.visible = true; this.glow.position.copy(local(wreck.at));
      this.glow.scale.setScalar(40 + 190 * (1 - (1 - age) ** 3)); this.glow.material.uniforms.power.value = (1 - age) ** 1.4;
    }
    const fighting = !d.over;
    this.nose.visible = fighting; this.aim.visible = this.frame.visible = fighting && seen;
    if (fighting) {
      const g = duelTuning.gun, ahead = (v: {x: number; y: number; z: number}) =>
        local({x: f.position.x + v.x * 1400, y: f.position.y + v.y * 1400, z: f.position.z + v.z * 1400});
      this.place(this.nose, ahead(f.forward), cam, .016);
      if (seen) {
        this.place(this.aim, ahead(lead(f.position, d.position, sub(d.velocity, f.velocity), g.speed)), cam, .012);
        this.place(this.frame, local(d.position), cam, .12);
        this.frame.material.color.setHex(d.mode === 'recover' ? 0xffd27a : 0xff6a45);
      }
    }
    renderer.render(this.scene, cam);
  }
  dispose() {
    this.scene.traverse(n => {
      if (n instanceof T.Mesh || n instanceof T.Points || n instanceof T.Line) { n.geometry.dispose(); for (const m of [n.material].flat() as T.Material[]) m.dispose(); }
      if (n instanceof T.InstancedMesh) n.dispose();
    });
  }
}
