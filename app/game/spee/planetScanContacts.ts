import type {GeoPoint} from './geo.ts';
import {groundECEF,groundFrame,geoid} from './earthDatum.ts';

// Keep only triangle offsets and a hierarchy of packed bounds. The index
// borrows the exact east/up/south arrays submitted to the GPU.
const leaf=16;
const pause=()=>new Promise<void>(resolve=>setTimeout(resolve,0));
const spread=(v:number)=>{
  let n=Math.min(63,Math.max(0,Math.floor(v/16+32)));
  n=(n|n<<4)&0x0f0f;n=(n|n<<2)&0x3333;
  return (n|n<<1)&0x5555;
};
export async function buildScanContacts(anchor:GeoPoint,p:Float32Array,tri:Uint16Array,stale:()=>boolean){
  const count=tri.length/3,order=new Uint32Array(count);
  const bins=new Uint32Array(4096);
  function key(i:number){
    const a=3*tri[i],b=3*tri[i+1],c=3*tri[i+2];
    return spread((p[a]+p[b]+p[c])/3)|(spread((p[a+2]+p[b+2]+p[c+2])/3)<<1);
  }
  // Morton order by triangle centre in the validated 1024 m cube.
  // Sort by counting, never by duplicating large faces in every cell.
  for(let i=0;i<tri.length;i+=3){
    if(i%12288===0){if(i)await pause();if(stale())return;}
    bins[key(i)]++;
  }
  let offset=0;
  for(let i=0;i<bins.length;i++){const n=bins[i];bins[i]=offset;offset+=n;}
  for(let i=0;i<tri.length;i+=3){
    if(i&&i%24576===0){await pause();if(stale())return;}
    order[bins[key(i)]++]=i;
  }
  const base=2**Math.ceil(Math.log2(Math.ceil(count/leaf)));
  const bounds=new Float32Array(base*12);
  for(let node=base*2-1;node>0;node--){
    if(node%256===0){await pause();if(stale())return;}
    const j=node*6;
    if(node<base){
      for(let d=0;d<3;d++){
        bounds[j+d]=Math.min(bounds[2*j+d],bounds[2*j+6+d]);
        bounds[j+3+d]=Math.max(bounds[2*j+3+d],bounds[2*j+9+d]);
      }
      continue;
    }
    bounds[j]=bounds[j+1]=bounds[j+2]=Infinity;
    bounds[j+3]=bounds[j+4]=bounds[j+5]=-Infinity;
    for(let i=(node-base)*leaf;i<Math.min(count,(node-base+1)*leaf);i++){
      for(let v=0;v<3;v++){
        const a=tri[order[i]+v]*3;
        for(let d=0;d<3;d++){
          bounds[j+d]=Math.min(bounds[j+d],p[a+d]);
          bounds[j+d+3]=Math.max(bounds[j+d+3],p[a+d]);
        }
      }
    }
  }
  const origin={lat:anchor.lat,lon:anchor.lon,altitude:anchor.altitude};
  return {origin,vertical:geoid.revision(),frame:groundFrame(origin),p,tri,base,bounds,order,count,bytes:order.byteLength+bounds.byteLength};
}
type Contacts=NonNullable<Awaited<ReturnType<typeof buildScanContacts>>>;
const live=new Map<object,Contacts[]>();
let revision=0;
export const scanRevision=()=>revision;
export function publishContacts(owner:object,next:Contacts[]){
  const previous=live.get(owner);
  if((previous?.length??0)===next.length&&next.every(c=>previous?.includes(c)))return;
  if(next.length)live.set(owner,next);
  else live.delete(owner);
  revision++;
}
export function clearContacts(){
  if(live.size){live.clear();revision++;}
}

// Find both vertical extrema of a triangle clipped by a cylinder. These
// are on an edge or on the circle along the slope of the triangle plane.
// Edge intervals also handle vertical walls, blades and tangent contacts.
function triangle(p:Float64Array,r:number,low:number,high:number,grade:number){
  const ax=p[0],ay=p[1],az=p[2];
  const bx=p[3]-ax,by=p[4]-ay,bz=p[5]-az;
  const cx=p[6]-ax,cy=p[7]-ay,cz=p[8]-az;
  const det=bx*cz-bz*cx;
  // A floor is an actual vertical intersection, never the top of a
  // cylinder clipped by the step limit. PLY windings can be inconsistent.
  if(grade!==Infinity){
    if(Math.abs(det)<1e-12)return -Infinity;
    const u=(az*cx-ax*cz)/det,v=(ax*bz-az*bx)/det;
    if(u< -1e-8||v< -1e-8||u+v>1+1e-8)return -Infinity;
    const y=ay+u*by+v*cy;
    if(y<low||y>high||Math.hypot(by*cz-cy*bz,bx*cy-cx*by)>grade*Math.abs(det))return -Infinity;
    return y;
  }
  if(det===0&&bx*cy-by*cx===0&&by*cz-bz*cy===0)return -Infinity;
  let min=Infinity,max=-Infinity;
  for(let a=0;a<9;a+=3){
    const b=(a+3)%9,x=p[a],z=p[a+2],dx=p[b]-x,dz=p[b+2]-z;
    const length=dx*dx+dz*dz,c=x*x+z*z-r*r;
    let start=0,end=1;
    if(length){
      const u=x*dx+z*dz,d=u*u-length*c;
      if(d<0)continue;
      const t=Math.sqrt(d);
      start=Math.max(0,(-u-t)/length);end=Math.min(1,(-u+t)/length);
      if(start>end)continue;
    }else if(c>0)continue;
    const y=p[a+1],dy=p[b+1]-y;
    min=Math.min(min,y+start*dy,y+end*dy);
    max=Math.max(max,y+start*dy,y+end*dy);
  }
  if(Math.abs(det)>1e-14){
    const gx=(by*cz-cy*bz)/det,gz=(bx*cy-cx*by)/det;
    const reach=r/(Math.sqrt(gx*gx+gz*gz)||1);
    for(let side=-1;side<=1;side+=2){
      const x=side*reach*gx-ax,z=side*reach*gz-az;
      const u=(x*cz-z*cx)/det,v=(z*bx-x*bz)/det;
      if(u>=0&&v>=0&&u+v<=1){
        const y=ay+u*by+v*cy;
        min=Math.min(min,y);max=Math.max(max,y);
      }
    }
  }
  return min<=high&&max>=low?Math.min(high,max):-Infinity;
}

const vertices=new Float64Array(9);
function probe(index:Contacts,origin:GeoPoint,r:number,low:number,high:number,grade:number){
  if(index.vertical!==geoid.revision()){
    index.frame=groundFrame(index.origin);
    index.vertical=geoid.revision();
  }
  const {frame,p,tri,order,bounds,base}=index;
  const at=frame.toENU(groundECEF(origin));
  if(Math.abs(at.up)>20000||Math.abs(at.east)>513+r||Math.abs(at.north)>513+r)return -Infinity;
  // Transform to the probe's own up axis, including for tiles at the
  // antimeridian. Pad only the broad phase for the two different normals.
  const here=groundFrame(origin);
  const centre=here.toENU(frame.toECEF({east:0,up:0,north:0}));
  const col=(east:number,up:number,north:number)=>{
    const q=here.toENU(frame.toECEF({east,up,north}));
    return {x:q.east-centre.east,y:q.up-centre.up,z:centre.north-q.north};
  };
  const x=col(1,0,0),y=col(0,1,0),z=col(0,0,-1);
  let best=-Infinity;
  function visit(node:number){
    if(best>=high)return;
    const j=node*6;
    if(bounds[j]>at.east+r+1||bounds[j+3]<at.east-r-1||
       bounds[j+2]>-at.north+r+1||bounds[j+5]<-at.north-r-1||
       bounds[j+4]<at.up+Math.max(low,best)-1||bounds[j+1]>at.up+high+1)return;
    // Bound up in the exact probe frame once a nearer hit is known.
    // Avoid visiting every leaf on flat or overlapping storeys.
    if(best!==-Infinity){
      const top=centre.up+x.y*bounds[j+(x.y>0?3:0)]+y.y*bounds[j+4]+z.y*bounds[j+(z.y>0?5:2)];
      if(top<=best+1e-8)return;
    }
    if(node<base){
      const a=node*2,b=a+1;
      if(bounds[a*6+4]>bounds[b*6+4]){visit(a);visit(b);}
      else{visit(b);visit(a);}
      return;
    }
    const end=Math.min(order.length,(node-base+1)*leaf);
    for(let i=(node-base)*leaf;i<end;i++){
      for(let v=0;v<3;v++){
        const a=3*tri[order[i]+v],u=p[a],h=p[a+1],w=p[a+2];
        vertices[3*v]=centre.east+u*x.x+h*y.x+w*z.x;
        vertices[3*v+1]=centre.up+u*x.y+h*y.y+w*z.y;
        vertices[3*v+2]=-centre.north+u*x.z+h*y.z+w*z.z;
      }
      best=Math.max(best,triangle(vertices,r,low,high,grade));
      if(best>=high)return;
    }
  }
  visit(1);
  return best;
}
export function scanTop(origin:GeoPoint,radius:number,low=.28,high=Infinity,grade=Infinity){
  let top=-Infinity;
  for(const set of live.values())for(const index of set)
    top=Math.max(top,probe(index,origin,radius,low,high,grade));
  return top===-Infinity?null:top+origin.altitude;
}
export const scansActive=()=>live.size>0;
