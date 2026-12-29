import * as T from 'three';
import {Deployment} from './Deployment';
import type {ExoChart} from './ExoGround';
import {Panels} from './Panels';
import {stepBack} from './roofView';
import {HZ} from './reservePrey';
import type {ReserveScene} from './exoReserveSession';
import {capsuleAt, descendingPrey, packageAt, type Approach} from './reserveFlight';

type Point = {x:number; z:number};
type XYZ = [number, number, number];
const {sin, cos, PI} = Math, {smoothstep} = T.MathUtils;
const brass = 0xc89255, iron = 0x253e43, gun = 0x42565b, edge = 0xa2bdad, signal = 0xd8ff88;

/** Sewn gores. A small opening at the crown vents the canopy. Each
 * suspension line runs from a seam to its own side of the harness. */
function silk(crew: boolean) {
  const pos: number[] = [], rgb: number[] = [], seams: number[] = [], cols: number[] = [];
  const count = 18, n = 6, rings = 10, step = 2 * PI / count;
  const point = (side: number, along: number, ring: number): XYZ => {
    const a = step * (side + along / n), t = ring / rings;
    const bulge = sin(PI * along/n) * sin(t * PI * .77);
    const r = .22 + 3.34 * sin(t * 1.48) + .126 * bulge;
    return [sin(a) * r, 4.68 + 1.69 * cos(t * PI / 2) + .097 * bulge, cos(a) * r];
  };
  const thread = (a: XYZ, b: XYZ, shade: number) => {
    seams.push(...a, ...b);
    const c = new T.Color(shade); cols.push(c.r,c.g,c.b,c.r,c.g,c.b);
  };
  for (let i=0;i<count;i++) {
    const f = point(i, 0, rings);
    const strap: XYZ = [f[0] < 0 ? -.38 : .38, 0, f[2] < 0 ? -.13 : .19];
    thread(f, strap, 0xedd3a0);
    for (let j=0;j<rings;j++) {
      thread(point(i,0,j), point(i,0,j+1), 0x262524);
      for (let l=0;l<n;l++) {
        const a = point(i,l,j), b = point(i,l+1,j), c = point(i,l+1,j+1), d = point(i,l,j+1);
        pos.push(...a,...d,...b,...b,...d,...c);
        const shade = j===0 || j===rings-1 ? iron : j===7 && i%3!==0 ? brass :
          i%6===0 || (i%6===1 && j>3) ? crew ? 0xf2bc59 : 0xe9a475 :
          crew ? i%2 ? 0x2d6055 : 0x386f5f : i%2 ? 0x91644c : 0x684039;
        const tint = new T.Color(shade).multiplyScalar(.96 + .04 * sin(j*12 + i*7));
        for (let m=0;m<6;m++) rgb.push(tint.r,tint.g,tint.b);
      }
    }
  }
  const geo = new T.BufferGeometry(), wire = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  wire.setAttribute('position',new T.Float32BufferAttribute(seams,3));
  wire.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  const fabric = new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide, vertexColors:true, roughness:.84}));
  fabric.castShadow=true;
  const g = new T.Group();
  g.name='voile';
  g.add(fabric,new T.LineSegments(wire,new T.LineBasicMaterial({vertexColors:true})));
  return g;
}

/** Reinforced edge rails, seal and tie-downs around the stowed equipment. */
function crate() {
  const b = new Panels();
  b.box(iron,0,.49,0,1.43,.95,.95);
  for (const s of [-1,1]) {
    b.box(gun,0,.48,.478*s,1.31,.64,.057);
    b.box(edge,.716*s,.53,0,.036,.69,.79);
    for (const z of [-1,1]) {
      b.box(brass,s*.571,.51,z*.497,.116,.978,.094);
      b.box(signal,s*.571,.68,z*.552,.061,.17,.025,true);
      b.box(iron,s*.5,.087,z*.413,.415,.175,.29);
    }
    b.box(brass,s*.571,.991,0,.116,.082,1.05);
    b.box(iron,0,.973,s*.28,1.47,.1,.132);
    b.box(iron,0,.525,s*.51,.22,.33,.083);
    for(let i=0;i<3;i++)b.box(signal,0,.424+i*.09,s*.552,.062+i*.036,.039,.018,true);
  }
  return b.build('paquetage');
}

function panniers() {
  const b = new Panels();
  for (const s of [-1,1]) {
    b.box(iron,s*1.61,1.64,0,.76,1.6,1.47);
    b.beam(edge,[s*.62,3.54,0],[s*1.81,2.28,0],.246);
    b.box(brass,s*1.74,2.36,0,.61,.163,1.56);
    for (let j=0;j<7;j++) b.box(gun,s*2,1.08+j*.17,0,.18,.09,1.32);
    for (const t of [-1,1]) {
      b.box(gun,s*1.67,1.63,t*.74,.72,1.71,.14);
      b.box(signal,s*1.67,1.83,t*.817,.092,.89,.06,true);
      b.beam(iron,[s*1.78,1.81,t*.49],[s*1.87,.11,t*.91],.16);
      b.box(brass,s*1.87,.095,t*.91,.49,.19,.53);
    }
  }
  return b.build('nacelle-lourde');
}

function inflate(m:T.Group,a:Approach,at:T.Vector3,height:number,yaw:number,drift:number,still:boolean) {
  const u = smoothstep(a.canopy,0,1), sway = still ? 0 : .033;
  m.visible = u > .005;
  if (!m.visible) return;
  m.position.copy(at); m.position.y += height;
  m.rotation.set(sway * sin(a.since*2.7), -yaw, sway * sin(a.since*2.12+.6) + drift, 'YXZ');
  m.scale.set(u, Math.sqrt(u), u);
}

export class ReserveRig {
  readonly root = new T.Group();
  private readonly equipment = crate();
  private readonly heavy = panniers();
  private readonly fabric = silk(true);
  private readonly free = silk(false);
  private readonly packs = this.fabric.clone();
  private readonly crews = [this.free, this.free.clone(), this.free.clone(), this.free.clone()];
  private readonly anchor = new T.Mesh(new T.RingGeometry(1.95,2.045,48).rotateX(-PI/2),
    new T.MeshBasicMaterial({color:signal,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide}));
  private shell?: Deployment;
  private reach=Infinity;
  private readonly head=new T.Vector3(0,1.88,0);
  private readonly dock=new T.Vector3();
  private anchored=false;
  private bearing=0;
  /** During the last half second the camera moves around the starboard
   * side. Once on foot, the regular boom retracts before the rear wall. */
  turn=0;
  clearEye(cam:T.Vector3,at:T.Vector3,dt:number,still:boolean) {
    if(!this.anchored||this.dock.distanceToSquared(at)>225){this.reach=Infinity;return false;}
    const u=at.x-this.dock.x,v=at.z-this.dock.z,dy=at.y-this.dock.y;
    const c=cos(this.bearing),s=sin(this.bearing);
    const available=stepBack(this.head,cam,(x,y,z)=>{
      const h=y+dy;if(h>3.97||h<-.17)return false;
      const a=u+x,b=v+z;
      return a*a+b*b<2.58 || this.heavy.visible && h<2.96 && Math.abs(a*c-b*s)<2.33 && Math.abs(a*s+b*c)<1.17;
    });
    const length=cam.distanceTo(this.head),limit=length*available;
    if(still||limit<this.reach)this.reach=limit;
    else this.reach+=(limit-this.reach)*(1-Math.exp(-dt*13));
    if(this.reach<.86){cam.copy(this.head);return true;}
    if(length>this.reach)cam.lerp(this.head,1-this.reach/length);
    return false;
  }
  constructor(private readonly scene:T.Scene) {
    this.root.add(this.equipment, this.heavy, this.fabric, this.packs, this.anchor, ...this.crews);
    this.root.name='largage-réserve';
    scene.add(this.root);
  }
  /** Return the point under the camera, in the same tangent chart as the
   * people, works, sky and ship. The last three metres use the opening ramp. */
  update(r:ReserveScene|null|undefined, chart:ExoChart|undefined, yaw:number, heading:number, time:number, still:boolean) {
    this.root.visible=false;this.turn=0;this.anchored=false;
    if (!r?.hunt.order.transport || !chart) {this.shell?.hide(); return;}
    this.root.visible=true;
    const {country:k,hunt:h,fall:d} = r;
    const at = (p:Point) => {
      const q = k.point(p.x,p.z), v = chart.position(q);
      v.y += chart.terrain.footing(q)-chart.terrain.sample(q);
      return v;
    };
    const pack = d?.pack ?? packageAt(k,h.order);
    this.equipment.visible = !d?.early;
    this.equipment.position.copy(at(pack)); this.equipment.position.y+=d?.pack.high??0;
    this.packs.visible=this.fabric.visible=this.heavy.visible=this.anchor.visible=false;
    for(const m of this.crews)m.visible=false;
    if(d){
      inflate(this.packs,d.pack,this.equipment.position,.83,0,0,still);
      for (const p of h.prey) {
        const a=descendingPrey(d.tick,p.n);
        if(!a.canopy)continue;
        const v=at(p); v.y+=a.high;
        inflate(this.crews[p.n],a,v,1.42,p.heading,0,still);
      }
      this.anchor.visible=!d.freight && d.rider.high>2;
      if(this.anchor.visible){
        this.anchor.position.copy(at(d.aim)); this.anchor.position.y+=.21;
        this.anchor.material.color.setHex(d.blocked?0xff8760:signal);
      }
    }
    const focus = d && at(d.focus);
    if(focus && d)focus.y+=d.focus.high;
    if(d?.freight){this.shell?.hide();return focus;}
    if(h.order.transport==='parachute'){
      this.shell?.hide();
      if(d && focus) inflate(this.fabric,d.rider,focus,1.66,yaw,
        -.018*(d.rider.landed<0 ? d.speed : 0),still);
      return focus;
    }
    const pod = r.pod ?? (d && capsuleAt(d.focus,heading));
    if(!pod)return focus;
    const base=at(pod), dock=base.clone(), height=d?.rider.high??0;
    dock.y+=height;
    const rotation=PI-chart.yaw(k.point(pod.x,pod.z),pod.heading);
    const landed=d?.rider.landed??((h.tick+h.units)/HZ-h.order.headStart-7);
    this.turn=1.98*smoothstep(landed,-.67,.43)*(1-smoothstep(landed,1.18,2.38));
    this.dock.copy(base);this.bearing=rotation;
    this.anchored=landed>=1.12;
    this.shell??=new Deployment(this.scene);
    this.shell.update({time,pod:{position:dock,open:d?smoothstep(d.rider.landed,0,.36):1,clearance:height,
      thrust:d?.rider.braking?.27+.66*smoothstep(height,1,23):0,yaw:rotation},dust:base});
    if(h.order.transport==='heavy'){
      this.heavy.visible=true; this.heavy.position.copy(dock); this.heavy.rotation.y=rotation;
    }
    if(d && focus) {
      const out=smoothstep(d.rider.landed,.29,1.16);
      dock.y+=.23;
      return dock.lerp(focus,out);
    }
  }
  dispose(){this.shell?.dispose();}
}
