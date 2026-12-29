import type {City,GroundPoint} from './osm.ts';
import type {Volume} from './planetObstacles.ts';
import {surfaceHeight} from './planetSurface.ts';
import {ridge} from './planetRoofs.ts';

type House=City['buildings'][number];
export type Interior={
  door:number;front:GroundPoint;ux:number;uz:number;vx:number;vz:number;
  half:number;depth:number;base:number;floor:number;levels:number;
  count:number;start:number;end:number;divider?:number;
  // Irregular plans use the shell itself for floors and wall contacts.
  outline?:GroundPoint[];publicDoor?:number;
  /** A stairwell cut into the same flat slab used for contact. */
  terrace?:number;
};
const layouts=new WeakMap<House,Interior>();
export const roomOf=(b:House)=>layouts.get(b);
export const halfDoor=1.48,lintel=2.65,halfStair=1.06,slab=.16,tread=.46;
export const lane=(floor:number)=>floor%2?2.45:0;
const len=(a:GroundPoint,b:GroundPoint)=>Math.hypot(b.x-a.x,b.z-a.z);

// The depth of the free aisle is the first wall in the whole strip, not
// just the intersection with its centre line. This rejects a re-entrant
// corner cutting even a small part of a stair or its two landings.
function clearAisle(p:Interior){
  const ring=p.outline!;
  const points=ring.map(q=>localAxes(p,q.x,q.z));
  const low=-2.3,high=p.levels>2?4.5:2.3;
  let depth=Infinity;
  for(let i=0;i<points.length;i++){
    if(i===p.door||i===p.publicDoor)continue;
    let a=points[i],b=points[(i+1)%points.length];
    if(a.u>b.u)[a,b]=[b,a];
    if(b.u<low||a.u>high)continue;
    const at=(u:number)=>a.v+(u-a.u)/(b.u-a.u)*(b.v-a.v);
    const v=a.u<low?at(low):a.v,w=b.u>high?at(high):b.v;
    if(Math.max(v,w)<-.2)continue;
    depth=Math.min(depth,v,w);
  }
  return depth;
}

function irregular(b:House,outline:readonly number[][],floor:number,levels:number,count:number){
  const ring=b.ring,n=ring.length,node=b.publicDoor;
  if(n<4||n>18||node!==undefined&&(!Number.isInteger(node)||node<0||node>=n))return;
  const area=ring.reduce((sum,p,i)=>{const q=ring[(i+1)%n];return sum+(p.x-ring[0].x)*(q.z-ring[0].z)-(p.z-ring[0].z)*(q.x-ring[0].x);},0);
  if(Math.abs(area)<155||Math.abs(area)>7500)return;
  const sign=Math.sign(area);
  const base=b.roof-b.height+.058;
  // A mapped public entrance is authoritative. Never substitute another
  // facade if the entry is too close to a corner or the aisle is blocked.
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    if(node!==undefined&&node!==j)continue;
    const k=node===undefined?j:(j+1)%n;
    const a=ring[i],c=ring[k],width=len(a,c);
    if(width<(node===undefined?9.5:6.9)||width>75)continue;
    const ux=(c.x-a.x)/width,uz=(c.z-a.z)/width;
    const front=node===undefined?{x:(a.x+c.x)/2,z:(a.z+c.z)/2}:ring[node];
    if(node!==undefined&&(len(a,front)<2.4||len(front,c)<(levels>2?4.6:2.4)||
      len(a,front)>width||len(front,c)>width||
      Math.abs((front.x-a.x)*uz-(front.z-a.z)*ux)>.045))continue;
    const half=Math.min(len(a,front),len(front,c));
    const p:Interior={door:i,front,ux,uz,vx:-uz*sign,vz:ux*sign,half,depth:0,
      base,floor,levels,count,start:0,end:0,outline:ring,publicDoor:node};
    const depth=clearAisle(p);
    if(!Number.isFinite(depth)||depth>80||depth-count*tread<4.4)continue;
    const [lon,lat]=node===undefined?[(outline[i][0]+outline[j][0])/2,(outline[i][1]+outline[j][1])/2]:outline[node];
    if(Math.abs(surfaceHeight(lat,lon)-base)>=.224)continue;
    p.depth=depth;p.start=(depth-count*tread)/2;p.end=depth-p.start;
    return p;
  }
}

// Derive a fictional circulation core from the shell dimensions. No source
// layouts, addresses or household data. Leave courtyards, overhangs,
// truncated footprints and steep sites closed. Active Earth surveys only.
export function planInterior(b:House,outline:readonly number[][]){
  const r=b.ring;
  if(b.clipped||b.closed||b.holes.length||b.minHeight||b.roof-b.height-b.base>3.5)return;
  const wall=b.height-(ridge(b)?.rise??0);
  const terrace=(!b.roofShape||b.roofShape==='flat')&&(b.estimated||b.roofShape==='flat')?b.roof:undefined;
  const levels=b.levels??Math.max(1,Math.round(wall/3.2));
  if(levels<2||levels>6||!Number.isInteger(levels))return;
  const floor=wall/levels;
  if(floor<2.88||floor>4.15)return;
  const count=Math.ceil(floor/.182);
  // Oblique four-sided plots have the same clearance constraints as
  // larger polygons. A rectangular stairwell would escape the building.
  const skew=r.length===4&&(()=>{
    const [a,c,d,e]=r,u=c.x-a.x,v=c.z-a.z;
    return Math.abs(u*(e.x-a.x)+v*(e.z-a.z))>.13*Math.hypot(u,v)||
      Math.hypot(d.x-e.x-u,d.z-e.z-v)>.13;
  })();
  if(r.length!==4||b.publicDoor!==undefined||skew){
    const plan=irregular(b,outline,floor,levels,count);
    if(plan){
      // A two-storey irregular house only guarantees one clear lane.
      if(levels>=3&&terrace!==undefined)plan.terrace=terrace;
      layouts.set(b,plan);
    }
    return plan;
  }
  let door=len(r[0],r[1])<=len(r[1],r[2])?0:1;
  const nearGrade=(i:number)=>{
    const a=outline[i],b1=outline[(i+1)%4];
    const y=surfaceHeight((a[1]+b1[1])/2,(a[0]+b1[0])/2);
    return Math.abs(y-(b.roof-b.height+.058))<.224;
  };
  if(!nearGrade(door)){
    door+=2;
    if(!nearGrade(door))return;
  }
  const a=r[door],c=r[(door+1)%4],d=r[(door+2)%4],e=r[(door+3)%4];
  const width=len(a,c),depth=len(a,e);
  if(width<9.5||depth>75||width>62)return;
  const ux=(c.x-a.x)/width,uz=(c.z-a.z)/width;
  const sign=(e.z-a.z)*ux>(e.x-a.x)*uz?1:-1;
  const vx=-uz*sign,vz=ux*sign;
  if(Math.hypot(e.x-a.x-vx*depth,e.z-a.z-vz*depth)>.14||
    Math.hypot(d.x-c.x-vx*depth,d.z-c.z-vz*depth)>.14)return;
  const start=(depth-count*tread)/2;
  if(start<2.16)return;
  const plan:Interior={
    door,front:{x:(a.x+c.x)/2,z:(a.z+c.z)/2},ux,uz,vx,vz,half:width/2,depth,
    base:b.roof-b.height+.058,floor,levels,count,start,end:depth-start,
    divider:width>=13?-width*.29:undefined,terrace
  };
  layouts.set(b,plan);
  return plan;
}

export function localPoint(p:Interior,u:number,v:number){
  return {x:p.front.x+p.ux*u+p.vx*v,z:p.front.z+p.uz*u+p.vz*v};
}
export function localAxes(p:Interior,x:number,z:number){
  const dx=x-p.front.x,dz=z-p.front.z;
  return {u:dx*p.ux+dz*p.uz,v:dx*p.vx+dz*p.vz};
}

export function hatch(p:Interior){
  if(p.terrace===undefined)return [];
  const x=lane(p.levels-1),a=x-halfStair,b=x+halfStair;
  return [localPoint(p,a,p.start),localPoint(p,b,p.start),localPoint(p,b,p.end),localPoint(p,a,p.end)];
}

type Article={u:number;v:number;w:number;d:number;height:number;kind:'seat'|'shelf'|'desk'};
// Fictional public lobby and landings. Keep both stair lanes, the door,
// the other end of the flights and the transverse corridor clear.
export function furnishings(p:Interior,i:number):Article[]{
  if(p.outline||p.half<6.2||p.depth<12)return [];
  const a=p.start+1.5,b=p.end-1.5;
  const items:Article[]=[
    {u:p.half-.49,v:a,w:.39,d:1.28,height:.96,kind:'seat'},
    {u:p.half-.41,v:b,w:.31,d:1.2,height:2.24,kind:'shelf'},
  ];
  if(p.divider!==undefined&&p.half>7.5)items.push({u:-p.half+1.37,v:i%2?a:b,w:.55,d:1.48,height:.9,kind:'desk'});
  return items;
}

// This is the narrow phase for the same floor rectangles and treads as the
// mesh. A half-open interval assigns every point of the flight to one step.
export function roomVolumes(p:Interior,x:number,z:number,r:number,inside:boolean,roof:number,grade:number,visit:(v:Volume)=>void){
  const {u,v}=localAxes(p,x,z);
  const {base,depth,half,levels,floor,start,end,count,divider}=p;
  const solid=(low:number,high:number)=>visit({kind:'inside',base:low,top:high,inside:false,grade:Infinity});
  const gap=Math.abs(u)+r<halfDoor;
  if(p.outline){
    for(let i=0;i<p.outline.length;i++){
      const a=p.outline[i],b=p.outline[(i+1)%p.outline.length];
      const dx=b.x-a.x,dz=b.z-a.z;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
      if((x-a.x-t*dx)**2+(z-a.z-t*dz)**2<=(r+.085)**2)
        solid(gap&&(i===p.door||i===p.publicDoor)?base+lintel:-Infinity,roof);
    }
  }else{
    if(Math.abs(v)<=r+.055)solid(gap?base+lintel:-Infinity,roof);
    if(Math.abs(v-depth)<=r+.085||Math.abs(u)>=half-r-.085)solid(-Infinity,roof);
  }
  if(!inside)return;
  // A low ceiling protects the upper storey even underneath a gabled roof.
  const k=lane(levels-1);
  const stairTop=p.terrace!==undefined&&v>=start&&v<end&&Math.abs(u-k)<halfStair;
  if(!stairTop)visit({kind:'roof',base:(p.terrace??base+floor*levels)-slab,top:roof,inside:true,grade});
  if(p.terrace!==undefined&&Math.abs(u-k)<=halfStair+r&&Math.abs(v-((levels-1)%2?end:start))<r+.055)
    solid(roof,roof+1.04);
  if(divider!==undefined&&Math.abs(u-divider)<=r+.06&&Math.abs(v-depth/2)+r>=halfDoor)solid(base,roof);
  for(let i=0;i<levels;i++){
    const y=base+i*floor,stepZone=v>=start&&v<end;
    const opening=i>0&&stepZone&&Math.abs(u-lane(i-1))<halfStair;
    if(!opening)visit({kind:'inside',base:i?y-slab:y-.25,top:y,inside:true,grade:0});
    for(const a of furnishings(p,i))if(Math.hypot(Math.max(0,Math.abs(u-a.u)-a.w),Math.max(0,Math.abs(v-a.v)-a.d))<=r)
      solid(y,y+a.height);
    if(i===levels-1&&p.terrace===undefined)continue;
    const rise=i===levels-1?p.terrace!-y:floor;
    const edge=Math.abs(u-lane(i));
    if(edge>halfStair+r+.06||v<start-r||v>end+r)continue;
    const along=i%2?end-v:v-start;
    const at=Math.max(1,Math.min(count,Math.floor(along/tread)+1));
    const top=y+rise*at/count;
    if(stepZone&&edge<=halfStair)visit({kind:'steps',base:y,top,inside:true,grade:0});
    // Handrails beside both the flight and the hole on the next storey.
    if(Math.abs(edge-halfStair)<=r+.055){
      solid(y,top+.95);
      solid(y+rise-slab,y+rise+.95);
    }
  }
}

type Face=(a:GroundPoint,b:GroundPoint,c:GroundPoint,d:GroundPoint,low:number,high:number,tint:number,light?:boolean,finish?:'tile'|'ceiling')=>void;
// Faces join the existing district batch, including lights and edge stripes.
type Deck=(ring:GroundPoint[],hole:GroundPoint[],y:number,tint:number,ceiling?:boolean)=>void;
export function roomFaces(p:Interior,emit:Face,deck:Deck){
  const {half,depth,base,floor,levels,start,end,count,divider}=p;
  const point=(u:number,v:number)=>localPoint(p,u,v);
  const wall=(u:number,v:number,x:number,z:number,y:number,h:number,tint:number,light=false)=>{
    const a=point(u,v),b=point(x,z);
    emit(a,b,b,a,y,h,tint,light);
  };
  const panel=(u:number,v:number,x:number,z:number,y:number,tint:number,light=false,finish?:'tile'|'ceiling')=>
    emit(point(u,v),point(x,v),point(x,z),point(u,z),y,y,tint,light,finish);
  const brass=0xdfa751,stone=0x9b9586,iron=0x505c63,light=0xf9eac7;
  for(const s of [-1,1]){
    wall(s*halfDoor,-.09,s*halfDoor,.13,base,base+lintel,iron);
    wall(s*halfDoor,-.07,s*(halfDoor+.09),-.07,base+.04,base+lintel,0x68f9d1,true);
  }
  wall(-halfDoor,-.07,halfDoor,-.07,base+lintel,base+lintel+.07,0x68f9d1,true);
  for(let i=0;i<levels;i++){
    const y=base+i*floor,topFlight=i===levels-1&&p.terrace!==undefined;
    const rise=topFlight?p.terrace!-y:floor,ceiling=y+rise-slab;
    const plate=(x:number,z:number,u:number,v:number)=>{
      panel(x,z,u,v,y,i%2?0x7d7770:0xa1a095,false,'tile');
      if(i)panel(x,z,u,v,y-slab,0xcac9b9,false,'ceiling');
    };
    if(!i){
      if(p.outline)deck(p.outline,[],y,0xa1a095);
      else plate(-half,0,half,depth);
    }else{
      const k=lane(i-1);
      if(p.outline){
        const hole=[point(k-halfStair,start),point(k+halfStair,start),point(k+halfStair,end),point(k-halfStair,end)];
        deck(p.outline,hole,y,i%2?0x7d7770:0xa1a095);
        deck(p.outline,hole,y-slab,0xcac9b9,true);
      }else{
        plate(-half,0,half,start);plate(-half,end,half,depth);
        plate(-half,start,k-halfStair,end);plate(k+halfStair,start,half,end);
      }
      for(const s of [-1,1]){
        const x=k+s*halfStair;
        wall(x,start,x,end,y-slab,y+.14,iron);
        wall(x,start,x,end,y+.86,y+.95,brass);
        for(let j=0;j<=4;j++){
          const v=start+(end-start)*j/4;
          wall(x,v,x,v+.055,y,y+.92,iron);
        }
      }
    }
    if(divider!==undefined){
      wall(divider,0,divider,depth/2-halfDoor,y,ceiling,stone);
      wall(divider,depth/2+halfDoor,divider,depth,y,ceiling,stone);
      wall(divider,depth/2-halfDoor,divider,depth/2+halfDoor,y+lintel,ceiling,stone);
    }
    for(const z of [start/2,depth-start/2]){
      const left=p.outline?-2.25:-half,right=p.outline?(levels>2?4.42:2.25):half;
      panel(left+.5,z,right-.5,z+.105,ceiling-.04,light,true);
      panel(left+.4,z,right-.4,z+.08,y+.01,brass);
    }
    for(const a of furnishings(p,i)){
      const l=a.u-a.w,r=a.u+a.w,f=a.v-a.d,b=a.v+a.d,h=a.height;
      const timber=i%2?0x89654b:0xab7955,format=a.kind==='shelf';
      const box=(x:number,z:number,u:number,v:number,lo:number,hi:number,c:number)=>{
        wall(x,z,u,z,y+lo,y+hi,c);wall(u,z,u,v,y+lo,y+hi,c);
        wall(u,v,x,v,y+lo,y+hi,c);wall(x,v,x,z,y+lo,y+hi,c);
        panel(x,z,u,v,y+hi,c);
      };
      if(a.kind==='seat'){
        box(l+.05,f+.12,r-.05,b-.12,0,.33,iron);
        box(l,f,r,b,.33,.48,timber);box(r-.11,f,r,b,.48,h,timber);
        for(const z of [f+.09,b-.16])box(l,z,r,z+.07,.48,.68,iron);
      }else if(format){
        box(l,f,r,b,0,h,i%2?0x365353:0x57595c);
        for(let j=0;j<4;j++){
          const z=f+(b-f)*j/4;
          wall(l-.012,z+.013,l-.012,z+.58,y+.1,y+h-.04,i%2?0x739185:0x8e999b);
          wall(l-.017,z+.1,l-.017,z+.23,y+1.08,y+1.18,iron);
          for(let m=0;m<3;m++)wall(l-.017,z+.14,l-.017,z+.46,y+1.86+m*.06,y+1.88+m*.06,iron);
        }
      }else{
        box(l,f,r,b,h-.108,h,timber);
        for(const z of [f+.14,b-.22])box(l+.1,z,r-.1,z+.08,0,h-.108,iron);
      }
    }
    if(topFlight){
      deck(p.outline??[point(-half,0),point(half,0),point(half,depth),point(-half,depth)],hatch(p),ceiling,0xd4cdb9,true);
      const q=lane(i),l=q-halfStair,r=q+halfStair,z=i%2?end:start,top=y+rise;
      for(const x of [l,r]){
        wall(x,start,x,end,ceiling,top+.13,iron);wall(x,start,x,end,top+.85,top+.95,brass);
        for(let j=0;j<=4;j++){
          const v=start+(end-start)*j/4;
          wall(x,v,x,v+.055,top,top+.92,iron);
        }
      }
      wall(l,z,r,z,ceiling,top+.13,iron);wall(l,z,r,z,top+.91,top+1.04,brass);
      for(const x of [l,q,r])wall(x,z,x+.055,z,top,top+1,iron);
    }else if(i===levels-1){
      if(p.outline)deck(p.outline,[],ceiling,0xd4cdb9,true);
      else panel(-half,0,half,depth,ceiling,0xd4cdb9,false,'ceiling');
      continue;
    }
    const dir=i%2?-1:1,from=dir>0?start:end;
    const k=lane(i),a=k-halfStair,b=k+halfStair;
    for(let j=0;j<count;j++){
      const v=from+dir*j*tread,z=v+dir*tread,top=y+rise*(j+1)/count;
      wall(a,v,b,v,top-rise/count,top,iron);
      panel(a,v,b,z,top,j%2?stone:0xc2bdb2);
      panel(a,v,b,v+dir*.035,top+.007,brass);
    }
    for(const x of [a,b]){
      emit(point(x,from),point(x,from+dir*.085),point(x,from+dir*count*tread),point(x,from+dir*(count*tread-.085)),y+.95,y+rise+.95,brass);
      for(let j=0;j<count;j+=4){
        const v=from+dir*j*tread;
        wall(x,v,x,v+dir*.046,y+rise*j/count,y+rise*j/count+.97,iron);
      }
    }
  }
}
