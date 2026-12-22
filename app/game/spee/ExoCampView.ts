import * as T from 'three';
import type {ExoChart} from './ExoGround';
import {campLayout, campPoint, someone, type Fire, type Person} from './exoCamp';
import type {CampScene} from './exoCampSession';
import type {ExoPoint} from './exoTerrain';
import {animateHunter, createHunter} from './models';

const {shelterZ, seatX, seatZ} = campLayout;
const noise = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;
/** Turns around its foot to face the camera: a flame has no side. */
const upright = `varying vec2 at;uniform vec2 size;
void main(){at=uv;vec4 o=modelViewMatrix*vec4(0.,0.,0.,1.);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  vec3 side=normalize(cross(up,-normalize(o.xyz)));
  gl_Position=projectionMatrix*vec4(o.xyz+side*(uv.x-.5)*size.x+up*uv.y*size.y,1.);}`;

/** Collects coloured triangles so that a whole halt is one draw call. */
class Heap {
  private readonly at: number[] = [];
  private readonly tint: number[] = [];
  private readonly c = new T.Color();
  add(source: T.BufferGeometry, color: number, m: T.Matrix4, vary = .12) {
    const g = source.index ? source.toNonIndexed() : source, p = g.attributes.position, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); this.at.push(v.x, v.y, v.z);
      const k = 1 - vary + 2 * vary * ((Math.floor(i / 3) * .618 + this.at.length * .0001) % 1);
      this.c.set(color).multiplyScalar(k); this.tint.push(this.c.r, this.c.g, this.c.b);
    }
    if (g !== source) g.dispose();
    source.dispose();
  }
  build(material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.at, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.tint, 3));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}
const pose = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) =>
  new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s, s, s));

/** Hides stretched on three bent ribs, open towards the fire. */
function shelter(heap: Heap, hide: number, seed: number) {
  const R = 1.55, H = 1.72, spine = (a: number, t: number) => {
    // `a` goes from one foot to the other, `t` from the mouth to the back.
    const w = R * (1 - .42 * t * t), h = H * (1 - .55 * t * t), fold = .04 * Math.sin(a * 11 + t * 5 + seed);
    return new T.Vector3(-Math.cos(a) * (w + fold), Math.sin(a) * (h + fold), .95 - 2.1 * t);
  };
  const cloth: number[] = [], A = 14, D = 7;
  for (let i = 0; i < A; i++) for (let j = 0; j < D; j++) {
    const q = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(([a, t]) => spine(a / A * Math.PI, t / D));
    for (const k of [0, 2, 1, 1, 2, 3]) cloth.push(q[k].x, q[k].y, q[k].z);
  }
  const back: number[] = [], low = new T.Vector3(0, .25, -1.32);
  for (let i = 0; i < A; i++) for (const v of [spine(i / A * Math.PI, 1), spine((i + 1) / A * Math.PI, 1), low]) back.push(v.x, v.y, v.z);
  for (const list of [cloth, back]) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list, 3));
    heap.add(g, hide, pose(0, 0, shelterZ), .2);
  }
  for (const t of [0, .5, 1]) {
    const path = new T.CatmullRomCurve3(Array.from({length: 9}, (_, i) => spine(i / 8 * Math.PI, t).multiplyScalar(1.02)));
    heap.add(new T.TubeGeometry(path, 16, .045, 5), 0xb9ab8c, pose(0, 0, shelterZ), .1);
    for (const s of [-1, 1]) heap.add(new T.ConeGeometry(.05, .4, 5), 0xcfc3a4, pose(s * R * (1 - .42 * t * t), .1, shelterZ + .95 - 2.1 * t, 0, 0, s * .35), .1);
  }
  heap.add(new T.BoxGeometry(.8, .1, 1.5), 0x5a4231, pose(0, .06, shelterZ - .05), .2);
  heap.add(new T.CylinderGeometry(.12, .12, .72, 8), 0x7d5f43, pose(0, .18, shelterZ - .66, 0, 0, Math.PI / 2), .15);
  // A rack beside the mouth: a spear and a strap of dried meat.
  heap.add(new T.CylinderGeometry(.022, .03, 2.3, 5), 0x4b4f52, pose(1.72, 1.1, shelterZ + 1.25, .09, 0, -.12), .1);
  heap.add(new T.ConeGeometry(.055, .34, 4), 0xaab4b5, pose(1.86, 2.36, shelterZ + 1.35, .09, 0, -.12), .1);
}
function hearth(heap: Heap) {
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9;
    heap.add(new T.IcosahedronGeometry(.13 + .035 * ((i * 7) % 3), 0), 0x55534f, pose(Math.sin(a) * .5, .05, Math.cos(a) * .5, i, i * 2), .2);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + .3;
    heap.add(new T.CylinderGeometry(.045, .055, .62, 6), 0x2c201a, pose(Math.sin(a) * .15, .19, Math.cos(a) * .15, Math.cos(a) * -.95, 0, Math.sin(a) * .95), .2);
  }
}

type Halt = {root: T.Group; flame: T.Mesh; smoke: T.Mesh; embers: T.Mesh; site?: ExoPoint; chart?: ExoChart; guest?: T.Group; who?: Person};

/** The hunter's own shelter and up to two fires of others: each a few draw calls. */
export class ExoCampView {
  readonly root = new T.Group();
  /** Always in the scene: switching a light on would rebuild every shader. */
  readonly light = new T.PointLight(0xff8a3c, 0, 19, 1.7);
  private readonly time = {value: 0};
  private readonly solid = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide});
  private readonly fire = new T.ShaderMaterial({
    uniforms: {time: this.time, size: {value: new T.Vector2(.95, 1.25)}}, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: upright, fragmentShader: `varying vec2 at;uniform float time;${noise}
      void main(){float y=at.y,x=(at.x-.5)*2.;x+=(soft(vec2(y*2.6-time*1.7,time*.6))-.5)*y*1.1;
        float n=soft(vec2(x*3.,y*3.4-time*2.6))*.65+soft(vec2(x*7.,y*7.-time*4.3))*.35;
        float body=1.-smoothstep(.12,.72,abs(x)/(1.05-y)+y*.55-n*.42);
        float k=clamp(body*(1.25-y)*1.5,0.,1.);
        gl_FragColor=vec4(mix(vec3(1.,.2,.02),vec3(1.,.8,.36),smoothstep(.45,1.,k))*k*1.35,k);}`,
  });
  private readonly haze = new T.ShaderMaterial({
    uniforms: {time: this.time, size: {value: new T.Vector2(5, 30)}, tint: {value: new T.Color(.5, .5, .5)}, power: {value: .4}}, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: upright, fragmentShader: `varying vec2 at;uniform float time,power;uniform vec3 tint;${noise}
      void main(){float y=at.y,x=(at.x-.5)*2.;x+=(soft(vec2(y*2.2-time*.09,3.))-.5)*1.1*y;
        float wide=.07+.62*pow(y,.8),n=soft(vec2(x*2.2/wide*.3,y*9.-time*.5))*.6+soft(vec2(x*5.,y*19.-time*.9))*.4;
        float k=(1.-smoothstep(.15,1.,abs(x)/wide))*smoothstep(.2,.75,n+.12)*smoothstep(0.,.05,y)*pow(1.-y,1.2);
        gl_FragColor=vec4(tint,k*power);}`,
  });
  private readonly glow = new T.MeshBasicMaterial({color: 0xff5a1c});
  private readonly quad = new T.PlaneGeometry(1, 1);
  private readonly halts: Halt[];

  constructor() {
    this.halts = [0x74583f, 0x5c5a4a, 0x6b4a3a].map((hide, i) => {
      const heap = new Heap(); shelter(heap, hide, i * 2.1); hearth(heap);
      // Their seat: a flat stone, only where someone sits.
      if (i) heap.add(new T.CylinderGeometry(.33, .4, .42, 7), 0x5b5853, pose(seatX, .19, seatZ), .15);
      const root = new T.Group(), flame = new T.Mesh(this.quad, this.fire), smoke = new T.Mesh(this.quad, this.haze), embers = new T.Mesh(new T.IcosahedronGeometry(.2, 1), this.glow);
      embers.scale.y = .35; embers.position.y = .07; flame.position.y = .08; smoke.position.y = .9;
      for (const m of [flame, smoke]) m.frustumCulled = false;
      flame.renderOrder = 3; smoke.renderOrder = 2;
      root.add(heap.build(this.solid), embers, flame, smoke); root.visible = false;
      this.root.add(root);
      return {root, flame, smoke, embers};
    });
    this.root.add(this.light);
  }

  private set(h: Halt, site: (ExoPoint & {heading: number}) | undefined, chart: ExoChart) {
    h.root.visible = !!site;
    if (!site || h.site === site && h.chart === chart) return;
    h.site = site; h.chart = chart;
    h.root.position.copy(chart.position(site)); h.root.rotation.set(0, -chart.yaw(site, site.heading), 0);
  }
  /** A seated body around the fire, or on its feet when something unseen walks up. */
  private host(h: Halt, fire: Fire, chart: ExoChart, radius: number, time: number, wary: boolean, talking: boolean) {
    const {tint, size} = someone(fire.who), actor = h.guest ??= h.root.add(createHunter()).children.at(-1) as T.Group;
    if (h.who !== fire.who) {
      h.who = fire.who; actor.name = 'halte-hote'; actor.scale.setScalar(size);
      actor.traverse(o => { if (o instanceof T.Mesh) { o.castShadow = true; const m = o.material as T.MeshLambertMaterial; if (m.color) m.color.set(tint); } });
    }
    animateHunter(actor, time, false, false);
    // The ground may slope between the fire and the seat.
    actor.position.set(seatX, chart.position(campPoint(fire, seatX, seatZ, radius)).y - h.root.position.y, seatZ);
    actor.rotation.y = -Math.atan2(-seatX, seatZ) + (talking || wary ? -.45 : .1 * Math.sin(time * .31));
    if (wary) return;
    const body = actor.children[0], breath = Math.sin(time * 1.5);
    body.position.y = .52 + .006 * breath; body.rotation.x = talking ? -.06 : -.2 + .012 * breath;
    for (const s of [-1, 1]) {
      body.getObjectByName('hip' + s)!.rotation.set(1.46 - body.rotation.x, 0, s * .16);
      body.getObjectByName('knee' + s)!.rotation.x = -1.42 - .1 * s;
      body.getObjectByName('ankle' + s)!.rotation.x = -.04 + .1 * s;
      body.getObjectByName('shoulder' + s)!.rotation.set(.62 + (talking && s > 0 ? .18 * Math.sin(time * 2.1) : 0), 0, s * .1);
      body.getObjectByName('elbow' + s)!.rotation.x = .72;
    }
  }

  update(scene: CampScene | undefined, chart: ExoChart, o: {time: number; feet: T.Vector3; radius: number; veiled: boolean; sun: T.Color}) {
    this.time.value = o.time % 4096;
    const list = scene?.fires ?? [];
    this.set(this.halts[0], scene?.camp ?? undefined, chart);
    list.forEach(({fire, talking}, i) => {
      const h = this.halts[i + 1];
      this.set(h, fire, chart);
      const far = h.root.position.distanceTo(o.feet);
      if (far < 160) this.host(h, fire, chart, o.radius, o.time, o.veiled && far < 9, talking);
      if (h.guest) h.guest.visible = far < 160;
    });
    for (let i = list.length + 1; i < this.halts.length; i++) this.halts[i].root.visible = false;
    // Smoke takes the light of the day: pale at noon, nearly gone at night.
    (this.haze.uniforms.tint.value as T.Color).copy(o.sun).lerp(new T.Color(.55, .5, .47), .35);
    const lit = this.halts.filter(h => h.root.visible).sort((a, b) => a.root.position.distanceToSquared(o.feet) - b.root.position.distanceToSquared(o.feet))[0];
    const flicker = .84 + .1 * Math.sin(o.time * 11.3) + .06 * Math.sin(o.time * 23.7 + 1);
    this.light.intensity = lit && lit.root.position.distanceTo(o.feet) < 120 ? 26 * flicker : 0;
    if (lit) this.light.position.copy(lit.root.position).add(new T.Vector3(.05 * Math.sin(o.time * 9), .95, 0));
    this.root.visible = true;
  }
  hide() { for (const h of this.halts) h.root.visible = false; this.light.intensity = 0; }

  dispose() {
    this.root.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose(); } });
    this.light.dispose();
  }
}
