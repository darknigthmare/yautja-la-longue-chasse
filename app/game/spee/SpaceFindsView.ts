import * as T from 'three';
import {fleetShip, type FleetId} from './yautjaFleet';
import {pilotMouth} from './StarDuelView';
import {StarSparks} from './StarSparks';
import {ROCK_SHAPES as SHAPES, boulder, paintRock, rockSkin} from './StarRocks';
import {spatialHash} from './exoTerrain';
import {findTuning, type Find} from './spaceFinds';
import type {FindBolt, FindScene} from './spaceFindsSession';
import type {StarFlight} from './starflight';
import {Slim} from './Slim';

const MOST = 500, BOLTS = 24, NEAR = 900;
const scouts: FleetId[] = ['conque', 'carene', 'reserve', 'argent', 'ecu'];

/** Six-sided crystals that burst out of the stone. */
function shards() {
  const list: number[] = [], seed = 77;
  for (let i = 0; i < 26; i++) {
    const y = 1 - 2 * spatialHash(i, 1, 1, seed), a = 6.283 * spatialHash(i, 2, 1, seed), r = Math.sqrt(1 - y * y), way = new T.Vector3(r * Math.cos(a), y, r * Math.sin(a)), long = .28 + .42 * spatialHash(i, 3, 1, seed);
    const c = new T.CylinderGeometry(.034, .045, long, 6, 1, true), tip = new T.ConeGeometry(.034, .1, 6, 1, true).translate(0, long / 2 + .05, 0), turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way);
    for (const g of [c, tip]) {
      const flat = g.toNonIndexed(), s = .5 + spatialHash(i, 4, 1, seed);
      flat.scale(s, 1, s).translate(0, .5 + long / 2 - .12, 0).applyQuaternion(turn);
      list.push(...flat.getAttribute('position').array); g.dispose(); flat.dispose();
    }
  }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(list, 3));
  g.computeVertexNormals();
  return g;
}

/** Tears a hull open: this half keeps one side of a ragged line, burnt along the edge. */
export function torn(m: T.MeshStandardMaterial, side: 1 | -1, cut: number, heat = .4) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? '';
  m.side = T.DoubleSide;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vTorn;\nvoid main() {vTorn=position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vTorn;
      float shred(vec3 p){vec3 q=floor(p*vec3(.9,.9,.45));float a=fract(sin(dot(q,vec3(12.98,78.2,37.7)))*43758.5);return 3.4*(a-.5)+1.3*sin(p.x*2.7+p.y*3.1);}
      void main() {float edge=(vTorn.z-(${cut.toFixed(2)}))*${side.toFixed(1)}+shred(vTorn);if(edge<0.)discard;
        if(edge>5.&&fract(sin(dot(floor(vTorn*vec3(.6,.6,.35)),vec3(41.3,17.9,63.1)))*9137.3)>.93)discard;`)
      .replace('#include <opaque_fragment>', `float burn=exp(-edge*.42);outgoingLight*=(gl_FrontFacing?1.05:.3)*(1.-.8*burn);outgoingLight+=vec3(1.,.2,.03)*exp(-edge*4.5)*${heat.toFixed(2)};
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => key + '|torn' + side + cut + '/' + heat;
}
const skins = (o: T.Object3D) => { const list: T.Material[] = []; o.traverse(n => { if (n instanceof T.Mesh) list.push(...[n.material].flat() as T.Material[]); }); return list; };

/** Rocks, wrecks and strangers near the ship. One scene centred on the camera, made only once something drifts there. */
export class SpaceFindsView {
  private readonly slim = new Slim();
  private readonly scene = new T.Scene();
  private readonly key = new T.DirectionalLight(0xffedcd, 3);
  private readonly rocks: {fine: boolean; mesh: T.InstancedMesh; glow: T.InstancedBufferAttribute}[] = [];
  private readonly crystals: T.InstancedMesh;
  private readonly plates: T.InstancedMesh;
  private readonly bolts: T.InstancedMesh;
  private readonly sparks = new StarSparks(700);
  private readonly frame: T.Mesh<T.RingGeometry, T.MeshBasicMaterial>;
  private readonly lamp: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  private readonly flash: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  private model?: {key: string; root: T.Group; parts: T.Object3D[]; left?: number; ship: string};
  private readonly shown = new WeakSet<object>();
  private readonly mouths = new WeakMap<FindBolt, T.Vector3>();
  private origin?: T.Vector3;
  private anchor = '';
  private readonly o = new T.Object3D();
  private readonly v = new T.Vector3();

  constructor(noise: T.Texture) {
    const rim = new T.DirectionalLight(0x81dafa, 1.7), skin = rockSkin(noise);
    rim.position.set(1, 1, -1);
    this.scene.add(new T.HemisphereLight(0xb9dbff, 0x5c4a3c, 1.25), this.key, rim);
    for (let s = 0; s < SHAPES; s++) for (const fine of [true, false]) {
      const mesh = new T.InstancedMesh(boulder(300 + s * 17, fine ? 20 : 5), skin, MOST), glow = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
      mesh.geometry.setAttribute('glow', glow); mesh.frustumCulled = false; mesh.count = 0;
      this.rocks.push({fine, mesh, glow}); this.scene.add(mesh);
    }
    this.crystals = new T.InstancedMesh(shards(), new T.MeshStandardMaterial({color: 0x7fc4d4, emissive: 0x0f5a72, emissiveIntensity: .5, roughness: .22, metalness: .1, flatShading: true, side: T.DoubleSide}), MOST);
    this.plates = new T.InstancedMesh(new T.BoxGeometry(1, .06, .7), new T.MeshStandardMaterial({color: 0x4c4a45, roughness: .55, metalness: .6}), 46);
    this.bolts = new T.InstancedMesh(new T.CapsuleGeometry(1, 16, 3, 8).rotateX(Math.PI / 2), new T.MeshBasicMaterial({color: new T.Color(.16, .62, 1.1), transparent: true, blending: T.AdditiveBlending, depthWrite: false}), BOLTS);
    this.frame = new T.Mesh(new T.RingGeometry(.955, 1, 4, 1, Math.PI / 4), new T.MeshBasicMaterial({color: 0x89efdc, transparent: true, opacity: .8, depthTest: false, depthWrite: false}));
    this.frame.renderOrder = 5;
    const light = (color: string) => {
      const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3));
      const p = new T.Points(g, new T.ShaderMaterial({uniforms: {size: {value: 20}, power: {value: 1}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
        vertexShader: 'uniform float size;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size;}',
        fragmentShader: 'uniform float power;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),3.);gl_FragColor=vec4(mix(' + color + ',vec3(1.),g*g)*1.4,g*power);}'}));
      p.frustumCulled = false; this.scene.add(p); return p;
    };
    this.lamp = light('vec3(1.,.22,.1)'); this.flash = light('vec3(1.,.55,.2)');
    for (const m of [this.crystals, this.plates, this.bolts]) { m.frustumCulled = false; m.count = 0; }
    this.scene.add(this.crystals, this.plates, this.bolts, this.frame, this.sparks.points);
  }
  private strip() {
    const root = this.model?.root;
    root?.removeFromParent();
    root?.traverse(n => { if (n instanceof T.Mesh) { n.geometry.dispose(); for (const m of [n.material].flat() as T.Material[]) m.dispose(); } });
    this.model = undefined;
  }
  private dress(find: Find) {
    if (this.model?.key === find.key) return this.model;
    this.strip();
    const root = new T.Group(), parts: T.Object3D[] = [], ship = find.kind === 'capsule' ? 'capsule' : scouts[find.ship % scouts.length];
    if (find.kind === 'wreck') for (const side of [1, -1] as const) {
      const half = fleetShip(ship).root;
      half.traverse(n => {
        if (!(n instanceof T.Mesh)) return;
        // No light is left aboard.
        if (n.material instanceof T.MeshStandardMaterial) torn(n.material, side, -1.5); else n.visible = false;
      });
      parts.push(half); root.add(half);
    } else {
      const hull = fleetShip(ship).root;
      if (find.kind === 'kin') for (const m of skins(hull)) m.transparent = true;
      parts.push(hull); root.add(hull);
    }
    // Drawn larger than life, as in a duel: at its true size a scout is a speck beside the mother ship.
    if (find.kind !== 'lode') root.scale.setScalar(findTuning.kinds[find.kind].scale);
    this.scene.add(root);
    return this.model = {key: find.key, root, parts, ship};
  }

  render(renderer: T.WebGLRenderer, cam: T.PerspectiveCamera, eye: T.Vector3, f: StarFlight, scene: FindScene, sun: T.Vector3, hull: string) {
    const {time, rocks, find} = scene, local = (p: {x: number; y: number; z: number}) => this.v.set(p.x - eye.x, p.y - eye.y, p.z - eye.z), o = this.o;
    this.key.position.copy(sun);
    for (const r of this.rocks) r.mesh.count = 0;
    this.crystals.count = 0;
    let ring = 0;
    for (const r of rocks) {
      const at = local(r.at), d = at.length();
      if (d > 7000) continue;
      const shape = r.seed % SHAPES, slot = this.rocks[shape * 2 + (d < NEAR + r.radius * 6 ? 0 : 1)], i = slot.mesh.count++, spin = .02 + (r.seed % 97) / 97 * .11;
      o.position.copy(at); o.rotation.set(r.seed % 6.283, r.seed * .7 % 6.283 + time * spin, time * spin * .4); o.scale.setScalar(r.radius); o.updateMatrix();
      slot.mesh.setMatrixAt(i, o.matrix); paintRock(slot.mesh, slot.glow, i, r.material);
      if (r.material === 1) this.crystals.setMatrixAt(this.crystals.count++, o.matrix);
      if (r.id === scene.aimed) { ring = r.radius * 1.5; this.frame.position.copy(at); }
    }
    for (const r of this.rocks) { r.mesh.visible = r.mesh.count > 0; r.mesh.instanceMatrix.needsUpdate = true; r.glow.needsUpdate = true; if (r.mesh.instanceColor) r.mesh.instanceColor.needsUpdate = true; }
    this.crystals.instanceMatrix.needsUpdate = true;

    this.lamp.visible = false; this.plates.count = 0;
    if (!find || find.kind === 'lode') this.strip();
    else {
      const m = this.dress(find), at = local(find.at).clone(), h = (n: number) => spatialHash(n, 2, 6, find.seed), pixel = renderer.getPixelRatio();
      m.root.position.copy(at); m.root.visible = !find.erased || find.kind === 'kin';
      if (find.kind === 'wreck') {
        m.parts.forEach((p, i) => {
          const s = i ? -1 : 1;
          p.position.set(s * 1.5, i * 2.5, s * (4.5 + Math.sin(time * .05)));
          p.rotation.set(.13 * s + time * .006 * s, .24 * s, .34 * s + time * .011 * s);
        });
        m.root.rotation.set(h(1) * 6, h(2) * 6, h(3) * 6);
        if (find.erased) m.root.visible = false;
        this.plates.count = 46;
        for (let i = 0; i < 46; i++) {
          const a = (n: number) => spatialHash(i, n, 8, find.seed), y = 1 - 2 * a(1), w = 6.283 * a(2), far = (16 + 92 * a(3) ** 2) * (find.erased ? 3.2 : 1), t = Math.sqrt(1 - y * y);
          o.position.set(at.x + far * t * Math.cos(w), at.y + far * y, at.z + far * t * Math.sin(w)); o.rotation.set(a(4) * 6 + time * .2 * a(5), a(6) * 6 + time * .13, a(7) * 6); o.scale.setScalar(.7 + 4.6 * a(8) ** 3); o.updateMatrix();
          this.plates.setMatrixAt(i, o.matrix);
        }
        this.plates.instanceMatrix.needsUpdate = true;
      } else if (find.kind === 'capsule') m.root.rotation.set(time * .16, h(2) * 6, time * .09);
      else {
        // It drops its veil for the one who comes, then leaves.
        const seen = find.done ? 1 : T.MathUtils.clamp(1.25 - at.length() / 2400, .07, 1);
        if (find.done) m.left ??= time;
        const gone = m.left === undefined ? 0 : time - m.left, way = new T.Vector3(Math.cos(h(1) * 6.28), .16, Math.sin(h(1) * 6.28)).normalize();
        for (const s of skins(m.root)) { s.opacity = seen * (find.done ? T.MathUtils.clamp(1 - (gone - 5) / 4, 0, 1) : 1); s.depthWrite = seen > .6; }
        m.root.position.addScaledVector(way, gone * gone * 26);
        m.root.lookAt(m.root.position.clone().sub(way)); m.root.visible = gone < 9;
      }
      if (!find.done) {
        this.lamp.visible = true; this.lamp.position.copy(at);
        this.lamp.material.uniforms.power.value = find.kind === 'kin' ? .35 : Math.sin(time * 3.2) > .3 ? 1 : .12;
        this.lamp.material.uniforms.size.value = pixel * T.MathUtils.clamp(15000 / at.length(), 22, 64);
      }
      if (scene.aimed === find.key) { ring = findTuning.kinds.wreck.radiusM * 1.3; this.frame.position.copy(at); }
    }
    this.frame.visible = ring > 0;
    if (ring) { this.frame.quaternion.copy(cam.quaternion); this.frame.scale.setScalar(Math.max(ring, this.frame.position.length() * Math.tan(cam.fov * Math.PI / 360) * .03)); }

    this.bolts.count = 0;
    for (const b of scene.bolts.slice(-BOLTS)) {
      const to = local(b.to).clone();
      let gap = this.mouths.get(b);
      // The mouth moves with the ship: only its place on the hull is kept.
      if (!gap) this.mouths.set(b, gap = pilotMouth(f, eye, b.side, hull));
      const t = T.MathUtils.clamp((time - b.born) / b.left, 0, 1);
      o.position.lerpVectors(gap, to, t);
      const size = Math.min(1, Math.max(.06, o.position.length() / 160));
      o.lookAt(to); o.scale.set(1.5 * size, 1.5 * size, 2.4 * size); o.updateMatrix();
      this.bolts.setMatrixAt(this.bolts.count++, o.matrix);
    }
    this.bolts.instanceMatrix.needsUpdate = true;

    if (this.anchor !== f.anchor || !this.origin || this.origin.distanceToSquared(eye) > 1e10) { this.anchor = f.anchor; this.origin = eye.clone(); }
    this.sparks.points.position.copy(this.origin).sub(eye); this.sparks.tick(time, renderer, cam);
    this.flash.visible = false;
    for (const b of scene.bursts) {
      if (time < b.time) continue;
      const age = time - b.time;
      if (!this.shown.has(b)) {
        this.shown.add(b);
        if (age < .5) this.sparks.burst(this.v.set(b.at.x, b.at.y, b.at.z).sub(this.origin), b.kind === 'chip' ? 14 : b.kind === 'rock' ? 60 : 260, b.kind === 'chip' ? 26 : b.size * 2.4, b.kind === 'chip' ? .5 : 1.8, time);
      }
      if (b.kind !== 'chip' && age < .6) {
        const at = local(b.at);
        this.flash.visible = true; this.flash.position.copy(at); this.flash.material.uniforms.power.value = (1 - age / .6) ** 2;
        this.flash.material.uniforms.size.value = Math.min(700, renderer.domElement.height * b.size * 5 / Math.max(b.size, at.length()));
      }
    }
    this.slim.update(cam, renderer.domElement.height, [this.scene]);
    renderer.render(this.scene, cam);
  }
  dispose() {
    this.strip();
    this.scene.traverse(n => {
      if (n instanceof T.Mesh || n instanceof T.Points) { n.geometry.dispose(); for (const m of [n.material].flat() as T.Material[]) m.dispose(); }
      if (n instanceof T.InstancedMesh) n.dispose();
    });
  }
}
