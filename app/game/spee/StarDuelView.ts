import * as T from 'three';
import {fleetShip} from './yautjaFleet';
import {shipPoint,socketPoint} from './shotFrame';
import {primeSkin} from './shotSkin';
import {exposed, holds, intercept, duelTuning, boltRadius, type FoeShip} from './starDuel';
import {StarSparks} from './StarSparks';
import {sub} from './starCatalog';
import type {DuelScene} from './starDuelSession';
import type {StarFlight} from './starflight';
import {Slim} from './Slim';

const BOLTS = 48, CORD = 32;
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
/** Where the cannon of the pilot opens on that side, seen from the camera. */
export function pilotMouth(f: StarFlight, eye: T.Vector3, barrel: number, hull: string) {
  return new T.Vector3().copy(socketPoint(f,f.skiff?hull:'carrier',barrel)).sub(eye);
}

/** Rival ship, bolts, blasts and the two aiming marks. One scene centred on the camera. */
export class StarDuelView {
  private readonly slim = new Slim();
  private readonly scene = new T.Scene();
  private readonly key = new T.DirectionalLight(0xffedcd, 2.7);
  private ship?: {id: FoeShip; root: T.Object3D; skins: T.Material[]};
  private readonly web = webGeometry();
  private readonly nets: T.LineSegments<T.BufferGeometry, T.ShaderMaterial>[] = [];
  private readonly dart = new T.Mesh(dartGeometry(), new T.MeshStandardMaterial({color: 0x9aa3a8, metalness: .8, roughness: .35, emissive: 0x2a1408}));
  private readonly ropes: T.Line<T.BufferGeometry, T.LineBasicMaterial>[] = [];
  private readonly glow: T.Mesh<T.SphereGeometry, T.ShaderMaterial>;
  private readonly bolts: T.InstancedMesh;
  private readonly sparks = new StarSparks(420);
  private readonly nose = this.mark(0,0x89efdc);
  private readonly aim = this.mark(1,0xffb45e);
  private readonly frame = this.mark(2,0xff7a52);
  private readonly dummy = new T.Object3D();
  private readonly v = new T.Vector3();
  private readonly tint = new T.Color();
  private readonly shown = new WeakSet<object>();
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
    this.scene.add(this.glow, this.bolts, this.sparks.points);
  }
  /** The rival's own ship. Its rockets, plates and mouths are those of the film model. */
  private dress(id: FoeShip) {
    if (this.ship?.id === id) return this.ship;
    this.strip();
    const {root} = fleetShip(id), skins: T.Material[] = [];
    primeSkin(id,root);
    root.traverse(n => { if (n instanceof T.Mesh) for (const m of [n.material].flat() as T.Material[]) { m.transparent = true; skins.push(m); } });
    this.scene.add(root);
    return this.ship = {id, root, skins};
  }
  private strip() {
    const root = this.ship?.root;
    root?.removeFromParent();
    root?.traverse(n => { if (n instanceof T.Mesh) { n.geometry.dispose(); for (const m of [n.material].flat() as T.Material[]) m.dispose(); } });
    this.ship = undefined;
  }
  private string(rope: T.Line, a: T.Vector3, b: T.Vector3, slack: number, time: number) {
    const p = rope.geometry.getAttribute('position') as T.BufferAttribute;
    for (let i = 0; i <= CORD; i++) {
      const t = i / CORD, w = slack * Math.sin(Math.PI * t);
      p.setXYZ(i, a.x + (b.x - a.x) * t + w * Math.sin(t * 17 + time * 9), a.y + (b.y - a.y) * t + w * Math.cos(t * 13 + time * 7), a.z + (b.z - a.z) * t);
    }
    p.needsUpdate = true; rope.visible = true;
  }
  /** Fine illuminated marks with a charcoal keyline. The lines remain
   * readable both over a daylit cloud layer and against a dark horizon. */
  private mark(kind:number,color:number){
    const material=new T.ShaderMaterial({
      uniforms:{ink:{value:new T.Color(color)}},defines:{MARK:kind},
      transparent:true,depthTest:false,depthWrite:false,
      vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`
        varying vec2 p;uniform vec3 ink;
        void main(){
          vec2 a=abs(p);float big=max(a.x,a.y),small=min(a.x,a.y),px=fwidth(p.x);
          #if MARK==0
            float line=min(length(p),length(vec2(small,big-clamp(big,.46,.78))));
          #elif MARK==1
            float line=min(abs(length(a)-.49),length(vec2(small,big-clamp(big,.59,.79))));
          #else
            float line=length(vec2(big-.82,max(0.,.82-min(.35,11.*px)-small)));
          #endif
          float tint=1.-smoothstep(.34,1.32,line/px);
          gl_FragColor=vec4(mix(vec3(.006,.025,.031),ink,tint),1.-smoothstep(1.05,2.7,line/px));
          #include <colorspace_fragment>
        }`,
    });
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);
    mesh.renderOrder=7-kind;mesh.frustumCulled=false;
    this.scene.add(mesh);return mesh;
  }
  /** Constant size on the glass, whatever the distance. */
  private place(mesh: T.Mesh, at: T.Vector3, cam: T.PerspectiveCamera, size: number) {
    mesh.position.copy(at); mesh.quaternion.copy(cam.quaternion);
    mesh.scale.setScalar(at.length() * Math.tan(cam.fov * Math.PI / 360) * size);
  }
  render(renderer: T.WebGLRenderer, cam: T.PerspectiveCamera, eye: T.Vector3, f: StarFlight, {duel: d, time, flashes}: DuelScene, sun: T.Vector3) {
    const local = (p: Point) => this.v.set(p.x - eye.x, p.y - eye.y, p.z - eye.z);
    this.key.position.copy(sun);
    const seen = exposed(d), alive = d.over !== 'won', {root, skins} = this.dress(d.rival);
    // Its veil bends no light: only a ghost remains, for a pilot who looks well.
    const veil = seen ? 1 : .09;
    for (const m of skins) { m.opacity = veil; m.depthWrite = seen; }
    root.visible = alive;
    root.position.copy(local(d.position));
    root.up.copy(d.up);
    root.lookAt(root.position.x-d.forward.x,root.position.y-d.forward.y,root.position.z-d.forward.z);
    const charge = d.mode === 'tell' ? 1 - Math.max(0, d.until - d.time) : 0;
    this.glow.visible = alive && charge > 0;
    this.glow.position.copy(local(socketPoint(d,d.rival,-d.barrel))); this.glow.scale.setScalar(1.4+5.2*charge); this.glow.material.uniforms.power.value = .3 + .6 * charge;

    this.bolts.count = 0; this.dart.visible = false;
    for (const n of this.nets) n.visible = false;
    for (const r of this.ropes) r.visible = false;
    const [flying, onFoe, onPilot] = this.nets;
    for (const b of d.bolts.slice(0, BOLTS)) {
      const o = this.dummy, w = sub(b.velocity, f.velocity);
      o.position.copy(local(b.position));
      const age=Math.max(0,d.time-b.born);
      if (b.kind === 'net') {
        flying.visible = true; flying.position.copy(o.position);
        flying.lookAt(o.position.x + w.x, o.position.y + w.y, o.position.z + w.z); flying.rotateZ(age * 2.4);
        flying.scale.setScalar(boltRadius('net',age)); flying.material.uniforms.bag.value = 0;
        continue;
      }
      // Thin at the mouth, full once away: a bolt never fills the glass of the ship that fires it.
      const size = Math.min(1, Math.max(.1, o.position.length() / 24));
      if (b.kind === 'harpoon') {
        this.dart.visible = true; this.dart.position.copy(o.position);
        this.dart.lookAt(o.position.x - w.x, o.position.y - w.y, o.position.z - w.z); this.dart.scale.setScalar(6.7 * size);
        this.string(this.ropes[b.from === 'pilot' ? 0 : 1], local(socketPoint(b.from==='pilot'?f:d,b.from==='pilot'?d.ownShip:d.rival,b.barrel)), o.position, 3, time);
        continue;
      }
      o.lookAt(o.position.x + w.x, o.position.y + w.y, o.position.z + w.z);
      const radius=duelTuning.gun.radius*size;
      const trail=Math.min(age,.008)*Math.hypot(w.x,w.y,w.z);
      o.scale.set(radius,radius,Math.max(.02,trail/16)); o.translateZ(-trail*.5); o.updateMatrix();
      this.bolts.setMatrixAt(this.bolts.count, o.matrix);
      this.bolts.setColorAt(this.bolts.count++, b.from === 'pilot' ? this.tint.setRGB(.16, .62, 1.1) : this.tint.setRGB(1.5, .3, .1));
    }
    this.bolts.instanceMatrix.needsUpdate = true;
    if (this.bolts.instanceColor) this.bolts.instanceColor.needsUpdate = true;

    // Taut cable, and the mesh drawn tight around the ship that it stopped.
    if(alive)for(const who of ['pilot','foe'] as const){
      const cable=d.cables[who];
      if(cable&&holds(d,who,'harpoon')){
        const us=who==='pilot';
        const start=socketPoint(us?d:f,us?d.rival:d.ownShip,cable.barrel);
        const end=shipPoint(us?f:d,cable.local);
        this.string(this.ropes[us?1:0],local(start).clone(),local(end),1.2,time);
      }
    }
    for (const [net, who, size] of [[onFoe, 'foe', 34], [onPilot, 'pilot', f.skiff ? 14 : 54]] as const) {
      if (!holds(d, who, 'net') || (who === 'foe' && !alive)) continue;
      const left = d.held[who].net - d.time, whole = who === 'foe' ? duelTuning.net.hold : duelTuning.net.foeHold;
      net.visible = true; net.position.copy(who === 'foe' ? root.position : local(f.position));
      net.quaternion.copy(who === 'foe' ? root.quaternion : cam.quaternion);
      net.material.uniforms.bag.value = Math.min(1, .3 + (whole - left) * 3); net.material.uniforms.power.value = Math.min(.9, left * 2);
      net.scale.setScalar(size);
    }

    if (this.origin?.duel !== d) this.origin = {duel: d, at: new T.Vector3(f.position.x, f.position.y, f.position.z)};
    const {at} = this.origin;
    this.sparks.points.position.copy(at).sub(eye);
    this.sparks.tick(time, renderer, cam);
    for (const h of flashes) if (!this.shown.has(h)) {
      this.shown.add(h);
      if (time - h.time < .5) this.sparks.burst(this.v.set(h.at.x - at.x, h.at.y - at.y, h.at.z - at.z), h.kind === 'wreck' ? 380 : 26, h.kind === 'wreck' ? 300 : 90, h.kind === 'wreck' ? 3.4 : .7, time);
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
      const solution=intercept(d,f);
      const distance=seen?Math.min(3000,Math.max(120,solution.distance)):1400;
      const ahead=(v:Point,m:number)=>local({x:f.position.x+v.x*m,y:f.position.y+v.y*m,z:f.position.z+v.z*m});
      this.place(this.nose,ahead(f.forward,distance),cam,.031);
      if(seen){
        const aimDistance=solution.reachable?solution.seconds*duelTuning.gun.speed:distance;
        this.place(this.aim,ahead(solution.direction,aimDistance),cam,.042);
        this.aim.material.uniforms.ink.value.setHex(solution.locked?0x89efdc:0xffb45e);
        this.aim.visible=solution.reachable&&d.trim.assist;
        const extent=24/(root.position.length()*Math.tan(cam.fov*Math.PI/360));
        this.place(this.frame,local(d.position),cam,Math.max(.061,extent));
        this.frame.material.uniforms.ink.value.setHex(d.mode==='recover'?0xffd27a:0xff7959);
      }
    }
    this.slim.update(cam, renderer.domElement.height, [this.scene]);
    renderer.render(this.scene, cam);
  }
  dispose() {
    this.scene.traverse(n => {
      if (n instanceof T.Mesh || n instanceof T.Points || n instanceof T.Line) { n.geometry.dispose(); for (const m of [n.material].flat() as T.Material[]) m.dispose(); }
      if (n instanceof T.InstancedMesh) n.dispose();
    });
  }
}
