import * as T from 'three';
import {contactModel} from './starModels';
import {exposed, lead, duelTuning} from './starDuel';
import {sub} from './starCatalog';
import type {DuelScene} from './starDuelSession';
import type {StarFlight} from './starflight';

const BOLTS = 48, SPARKS = 420;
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
  private readonly ship = contactModel({id: 'duel-foe', label: '', role: 'raider', state: 'patrol', position: {x: 0, y: 0, z: 0}, velocity: {x: 0, y: 0, z: 0}});
  private readonly skins: T.Material[] = [];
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
    this.scene.add(new T.HemisphereLight(0xb9dbff, 0x644940, 1.2), this.key, rim);
    this.ship.root.scale.setScalar(3.1);
    this.ship.root.traverse(n => {
      if (n instanceof T.Mesh) for (const m of [n.material].flat() as T.Material[]) { m.transparent = true; this.skins.push(m); }
    });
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
    this.scene.add(this.ship.root, this.glow, this.bolts, this.sparks);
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

  render(renderer: T.WebGLRenderer, cam: T.PerspectiveCamera, eye: T.Vector3, f: StarFlight, {duel: d, time, flashes}: DuelScene, sun: T.Vector3) {
    const local = (p: {x: number; y: number; z: number}) => this.v.set(p.x - eye.x, p.y - eye.y, p.z - eye.z);
    this.key.position.copy(sun);
    const seen = exposed(d), alive = d.over !== 'won', {root, lamp} = this.ship;
    // Its veil bends no light: only a ghost remains, for a pilot who looks well.
    const veil = seen ? 1 : .09;
    for (const m of this.skins) { m.opacity = veil; m.depthWrite = seen; }
    root.visible = lamp.visible = alive;
    root.position.copy(local(d.position));
    const heading = d.mode === 'tell' || d.mode === 'volley' ? sub(f.position, d.position) : sub(d.velocity, f.velocity);
    if (Math.hypot(heading.x, heading.y, heading.z) > 1) root.lookAt(root.position.x - heading.x, root.position.y - heading.y, root.position.z - heading.z);
    const charge = d.mode === 'tell' ? 1 - Math.max(0, d.until - d.time) : 0;
    this.glow.visible = alive && charge > 0;
    this.glow.position.copy(root.position); this.glow.scale.setScalar(16 + 44 * charge); this.glow.material.uniforms.power.value = .3 + .6 * charge;

    this.bolts.count = 0;
    for (const b of d.bolts.slice(0, BOLTS)) {
      const o = this.dummy, w = sub(b.velocity, f.velocity);
      o.position.copy(local(b.position));
      o.lookAt(o.position.x + w.x, o.position.y + w.y, o.position.z + w.z);
      o.scale.set(1.5, 1.5, 2.4); o.updateMatrix();
      this.bolts.setMatrixAt(this.bolts.count, o.matrix);
      this.bolts.setColorAt(this.bolts.count++, b.from === 'pilot' ? this.tint.setRGB(.16, .62, 1.1) : this.tint.setRGB(1.5, .3, .1));
    }
    this.bolts.instanceMatrix.needsUpdate = true;
    if (this.bolts.instanceColor) this.bolts.instanceColor.needsUpdate = true;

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
      if (n instanceof T.Mesh || n instanceof T.Points) { n.geometry.dispose(); for (const m of [n.material].flat() as T.Material[]) m.dispose(); }
      if (n instanceof T.InstancedMesh) n.dispose();
    });
  }
}
