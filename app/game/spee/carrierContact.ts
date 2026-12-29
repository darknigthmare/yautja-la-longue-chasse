import * as T from 'three';
import {Carrier} from './Carrier';
import {platform,ways} from './serviceDeck';
import {dorsalHeight} from './hullRail';

/** The survey frame is rigidly attached to the lift, in metres. Only the
 * static carrier skin, apron and maintenance strips are physical. Strobes,
 * living crew, plumes, flares and markers never become invisible walls. */
const size=6;
const cell=(x:number,y:number,z:number)=>x+512*y+262144*z;
const field=(v:number)=>Math.floor(v/size);
type XYZ=Pick<T.Vector3,'x'|'y'|'z'>;
export type HullHit={distance:number;point:T.Vector3;normal:T.Vector3};
const triangle=new T.Triangle();
const hit=new T.Vector3(),probe=new T.Vector3();

class ContactGrid{
  private readonly vertices:Float32Array;
  private readonly cells=new Map<number,number[]>();
  private readonly stamps:Uint32Array;
  private clock=0;
  readonly triangles:number;
  constructor(ship:T.Object3D,deck:T.Object3D,rails:T.Object3D){
    const faces:{src:Float32Array;offset:boolean}[]=[];
    for(const group of [ship,deck,rails]){
      // The first two merged meshes carry metal and inlaid lamps. Children
      // added by the renderer afterwards (sleds etc.) are not static faces.
      for(const mesh of group.children.slice(0,2))if(mesh instanceof T.Mesh){
        const attr=mesh.geometry.getAttribute('position');
        faces.push({src:attr.array as Float32Array,offset:group===ship});
      }
    }
    const length=faces.reduce((n,f)=>n+f.src.length,0);
    this.vertices=new Float32Array(length+18);
    let at=0;
    for(const {src,offset} of faces){
      this.vertices.set(src,at);
      if(offset)for(let k=at;k<at+src.length;k+=3){this.vertices[k+1]-=dorsalHeight;this.vertices[k+2]-=120;}
      at+=src.length;
    }
    // A pressure curtain seals the forward door only during a suit walk.
    // The flown shuttle retains its clear approach and physical bulkhead.
    const z=-132.35,b=-1.2-dorsalHeight,t=14.4-dorsalHeight;
    this.vertices.set([-15,b,z,15,b,z,15,t,z,-15,b,z,15,t,z,-15,t,z],at);
    this.triangles=this.vertices.length/9;
    this.stamps=new Uint32Array(this.triangles);
    const v=this.vertices;
    for(let i=0;i<v.length;i+=9){
      const x0=field(Math.min(v[i],v[i+3],v[i+6])),x1=field(Math.max(v[i],v[i+3],v[i+6]));
      const y0=field(Math.min(v[i+1],v[i+4],v[i+7])),y1=field(Math.max(v[i+1],v[i+4],v[i+7]));
      const z0=field(Math.min(v[i+2],v[i+5],v[i+8])),z1=field(Math.max(v[i+2],v[i+5],v[i+8]));
      for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){
        const key=cell(x,y,z),list=this.cells.get(key);
        if(list)list.push(i);
        else this.cells.set(key,[i]);
      }
    }
  }
  closest(p:XYZ,max=2):HullHit|undefined{
    if(++this.clock>0xffffffff){this.clock=1;this.stamps.fill(0);}
    const x0=field(p.x-max),x1=field(p.x+max),y0=field(p.y-max),y1=field(p.y+max),z0=field(p.z-max),z1=field(p.z+max);
    const v=this.vertices,at=probe.copy(p);
    let dist=max*max,px=0,py=0,pz=0,found=false;
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){
      const list=this.cells.get(cell(x,y,z));
      if(!list)continue;
      for(let j=0;j<list.length;j++){
        const i=list[j],n=i/9;
        if(this.stamps[n]===this.clock)continue;
        this.stamps[n]=this.clock;
        triangle.a.fromArray(v,i);triangle.b.fromArray(v,i+3);triangle.c.fromArray(v,i+6);
        triangle.closestPointToPoint(at,hit);
        const d=hit.distanceToSquared(at);
        if(d<dist){
          dist=d;px=hit.x;py=hit.y;pz=hit.z;
          if(dist<1e-14)return {point:at.clone(),normal:triangle.getNormal(hit).clone(),distance:0};
          found=true;
        }
      }
    }
    if(!found)return;
    const point=new T.Vector3(px,py,pz);
    return {point,distance:Math.sqrt(dist),normal:at.clone().sub(point).normalize()};
  }
  /** Conservative advancement across empty cells. Used for the camera,
   * beacons and cable shortcuts. A rejected shortcut retains the old path. */
  clear(a:XYZ,b:XYZ,radius:number,steps=96){
    const from=new T.Vector3().copy(a),dir=new T.Vector3().subVectors(b,a),distance=dir.length();
    if(distance<1e-6)return true;
    dir.multiplyScalar(1/distance);
    for(let d=0;d<distance&&steps>0;steps--){
      const contact=this.closest(from,4+radius),gap=contact?contact.distance-radius:4;
      if(gap<.001)return false;
      d+=gap;
      if(d>=distance)return true;
      from.addScaledVector(dir,gap);
    }
    return false;
  }
}
let cached:ContactGrid|undefined;
export function primeHull(ship:T.Object3D,deck:T.Object3D,rails:T.Object3D){
  return cached??=new ContactGrid(ship,deck,rails);
}
/** Imports and CPU-only simulations can arrive before the first frame. */
export function hullSurface(){
  if(cached)return cached;
  const carrier=new Carrier(),a=platform(),b=ways();
  const grid=primeHull(carrier.root.getObjectByName('carrier-hull')!,a,b);
  carrier.dispose();
  for(const g of [a,b])g.traverse(m=>{
    if(m instanceof T.Mesh){m.geometry.dispose();for(const mat of [m.material].flat())mat.dispose();}
  });
  return grid;
}
