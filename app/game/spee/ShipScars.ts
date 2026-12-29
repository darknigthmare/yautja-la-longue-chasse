import * as T from 'three';
import {cannonMouths} from './flagshipFlight';
import {StarSparks} from './StarSparks';
import {partState, shipParts, type ShipPart, type ShipParts} from './starDamage';

const N = shipParts.length;
const reach: Record<string, number> = {port: 1.7, starboard: 1.7, keel: 1.5, gunPort: 1.25, gunStarboard: 1.25, shield: 1.5, eyes: 1.2};
/** Soot and open metal in the frame of the ship: the marks follow the plates, whatever their shape. */
const burnt = /* glsl */`
  varying vec3 vScar;uniform vec4 scars[${N}];uniform float reaches[${N}];uniform float scarTime;
  float scarHash(vec3 p){p=fract(p*vec3(.1031,.1099,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
  float scarNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(scarHash(i),scarHash(i+vec3(1,0,0)),f.x),mix(scarHash(i+vec3(0,1,0)),scarHash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(scarHash(i+vec3(0,0,1)),scarHash(i+vec3(1,0,1)),f.x),mix(scarHash(i+vec3(0,1,1)),scarHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  /** Soot, then bare torn metal, then heat. */
  vec3 scarAt(){
    vec3 r=vec3(0.);float n=scarNoise(vScar*2.3)*.6+scarNoise(vScar*7.1)*.4,fine=scarNoise(vScar*19.);
    for(int i=0;i<${N};i++){
      if(scars[i].w<=0.)continue;
      float d=length(vScar-scars[i].xyz)/reaches[i]+(n-.5)*1.1,k=scars[i].w;
      r.x=max(r.x,(1.-smoothstep(.25*k,.35+.75*k,d))*(.45+.55*k));
      r.y=max(r.y,(1.-smoothstep(.1,.32,d))*step(.4,k)*step(.42,fine));
      float seam=1.-smoothstep(.002,.026,abs(n-.5));
      float exposed=smoothstep(.43,.64,fine)*.6+.4;
      r.z=max(r.z,seam*exposed*(1.-smoothstep(.12,.62,d))*smoothstep(.55,1.,k));
    }
    return r;
  }
`;
export type ScarSource = {parts: ShipParts; mending: boolean;clan?:ShipParts};
export type ScarLocation={part:ShipPart;point:T.Vector3;radius:number;normal:T.Vector3};

/** Marks of the fights on the hull of the pilot: burnt plates, embers, sparks, and a dead drive without its flame. */
export class ShipScars {
  private readonly uniforms = {
    scars: {value: Array.from({length: N}, () => new T.Vector4())}, reaches: {value: shipParts.map(p => reach[p])},
    scarTime: {value: 0}, shipInverse: {value: new T.Matrix4()},
  };
  private readonly sparks = new StarSparks(240, .022);
  private readonly next = shipParts.map((_, i) => i * .37);
  private readonly at = new T.Vector3();

  constructor(private readonly ship:T.Object3D,hull:string,private readonly stations?:readonly ScarLocation[]){
    this.uniforms.scars.value.forEach((v,i)=>{
      const station=this.stations?.find(q=>q.part===shipParts[i]);
      const at=station?.point??this.place(shipParts[i],hull);
      v.set(at.x,at.y,at.z,0);
      if(station)this.uniforms.reaches.value[i]=station.radius;
    });
    ship.traverse(n => {
      if (!(n instanceof T.Mesh)) return;
      for (const m of [n.material].flat() as T.Material[]) if (m instanceof T.MeshStandardMaterial || m instanceof T.MeshBasicMaterial || m instanceof T.MeshPhongMaterial) this.mark(m);
    });
    this.sparks.points.visible = false;
    ship.add(this.sparks.points);
  }
  /** Where each part sits on this hull: drives and cannons are read on the model, the rest on its skin. */
  private place(part: ShipPart, hull: string) {
    const ship = this.ship, fans = ship.getObjectByName('in-flight')?.children ?? [], side = part === 'port' || part === 'gunPort' ? -1 : 1;
    ship.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(ship), mid = box.getCenter(new T.Vector3()), at = new T.Vector3();
    if (part === 'gunPort' || part === 'gunStarboard') {
      const [x, y, z] = cannonMouths[hull] ?? [1, 1, -4];
      return at.set(side * x, y, z + .5);
    }
    if (part === 'port' || part === 'starboard') {
      const fan = fans.find(f => f.position.x * side > .2 && !f.userData.lift);
      return fan ? at.copy(fan.position) : at.set(side * 1.1, mid.y, box.max.z - 1.2);
    }
    const middle = fans.filter(f => Math.abs(f.position.x) < .2)[0];
    if (part === 'keel' && middle) return at.copy(middle.position);
    const z = part === 'eyes' ? T.MathUtils.lerp(box.min.z, box.max.z, .16) : part === 'shield' ? T.MathUtils.lerp(box.min.z, box.max.z, .56) : box.max.z - 1.6;
    // An open fork has nothing on its axis: the first plate beside it takes the mark.
    for (const x of [0, .6, 1.2, 1.9, 2.6, 3.3]) {
      const hit = new T.Raycaster(at.set(x, box.max.y + 2, z).clone(), new T.Vector3(0, -1, 0)).intersectObject(ship, true).find(h => h.object instanceof T.Mesh);
      if (hit) return hit.point;
    }
    return at.set(0, mid.y, z);
  }
  private mark(m: T.MeshStandardMaterial | T.MeshBasicMaterial | T.MeshPhongMaterial) {
    const lamp = m instanceof T.MeshBasicMaterial;
    const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (shader, renderer) => {
      before.call(m, shader, renderer);
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = 'varying vec3 vScar;uniform mat4 shipInverse;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vScar=(shipInverse*modelMatrix*vec4(transformed,1.)).xyz;`);
      shader.fragmentShader = burnt + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 scar=scarAt();${lamp ? 'diffuseColor.rgb*=1.-.97*smoothstep(.2,.75,scar.x)*(.8+.2*step(.3,fract(scarTime*.31))*sin(scarTime*31.));' : 'diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.94*scar.x),vec3(.36,.35,.33),scar.y*.55);'}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.96,scar.x*(1.-scar.y));`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.7,.34,.05)*scar.z*(.55+.45*sin(scarTime*2.6+vScar.x*5.+vScar.z*3.));`);
    };
    m.customProgramCacheKey = () => (lamp ? 'scar-lamp|' : 'scar|') + key;
    m.needsUpdate = true;
  }
  private clock = 0;
  private last = 0;
  update({parts, mending}: ScarSource, now: number, renderer: T.WebGLRenderer, cam: T.PerspectiveCamera) {
    // The time of an expedition is too large for the shards: they count their own seconds.
    this.clock += Math.min(.1, Math.max(0, now - this.last)); this.last = now;
    const time = this.clock, u = this.uniforms, states = shipParts.map(p => partState(parts[p]));
    this.ship.updateWorldMatrix(true,false);
    u.shipInverse.value.copy(this.ship.matrixWorld).invert();
    u.scarTime.value = time;
    shipParts.forEach((p, i) => { u.scars.value[i].w = states[i] === 'whole' ? 0 : .25 + .75 * (1 - parts[p] / 100); });
    // One drive may stand for several parts, on a hull with fewer flames than drives.
    const lost = (p: ShipPart) => ({whole: 0, marked: 0, damaged: .45, out: 1})[partState(parts[p])];
    for (const fan of this.ship.getObjectByName('in-flight')?.children ?? []) {
      const x = fan.position.x;
      fan.userData.loss = Math.abs(x) < .2 ? (lost('port') + lost('starboard') + lost('keel')) / 3 : fan.userData.lift ? lost('keel') : lost(x < 0 ? 'port' : 'starboard');
    }
    const hot = states.some(s => s === 'damaged' || s === 'out');
    this.sparks.points.visible = hot || mending;
    if (!this.sparks.points.visible) return;
    shipParts.forEach((p, i) => {
      if (states[i] !== 'damaged' && states[i] !== 'out' || time < this.next[i]) return;
      // Short circuits spit at uneven intervals, faster while someone works on them.
      const roll = Math.abs(Math.sin(time * 91.7 + i * 13.1));
      this.next[i] = time + (states[i] === 'out' ? .35 : 1.1) * (.4 + 1.6 * roll) * (mending ? .3 : 1);
      const {x, y, z} = u.scars.value[i];
      const socket=this.stations?.find(q=>q.part===p);
      if(socket)this.at.copy(socket.point).addScaledVector(socket.normal,.31);
      else this.at.set(x,y+.1,z);
      this.sparks.burst(this.at, states[i] === 'out' ? 16 : 9, states[i] === 'out' ? 2.6 : 1.7, .7, time);
    });
    this.sparks.tick(time, renderer, cam);
  }
  dispose() { this.sparks.points.geometry.dispose(); this.sparks.points.material.dispose(); }
}
