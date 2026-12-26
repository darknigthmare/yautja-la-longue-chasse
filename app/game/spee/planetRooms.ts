import type {City,GroundPoint} from './osm.ts';
import type {Volume} from './planetObstacles.ts';
import {surfaceHeight} from './planetSurface.ts';
import {ridge} from './planetRoofs.ts';

type House=City['buildings'][number];
export type Interior={
  door:number;front:GroundPoint;ux:number;uz:number;vx:number;vz:number;
  half:number;depth:number;base:number;floor:number;levels:number;
  count:number;start:number;end:number;divider?:number;
};
const layouts=new WeakMap<House,Interior>();
export const roomOf=(b:House)=>layouts.get(b);
export const halfDoor=1.48,lintel=2.65,halfStair=1.06,slab=.16,tread=.46;
export const lane=(floor:number)=>floor%2?2.45:0;
const len=(a:GroundPoint,b:GroundPoint)=>Math.hypot(b.x-a.x,b.z-a.z);

// Derive a fictional circulation core from the shell dimensions. No source
// layouts, addresses or household data. Leave courtyards, overhangs,
// truncated footprints and steep sites closed. Active Earth surveys only.
export function planInterior(b:House,outline:readonly number[][]){
  const r=b.ring;
  if(b.clipped||r.length!==4||b.holes.length||b.minHeight||b.roof-b.height-b.base>3.5)return;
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
  const wall=b.height-(ridge(b)?.rise??0);
  const levels=b.levels??Math.max(1,Math.round(wall/3.2));
  if(levels<2||levels>6||!Number.isInteger(levels))return;
  const floor=wall/levels;
  if(floor<2.88||floor>4.15)return;
  const count=Math.ceil(floor/.182);
  const start=(depth-count*tread)/2;
  if(start<2.16)return;
  const plan:Interior={
    door,front:{x:(a.x+c.x)/2,z:(a.z+c.z)/2},ux,uz,vx,vz,half:width/2,depth,
    base:b.roof-b.height+.058,floor,levels,count,start,end:depth-start,
    divider:width>=13?-width*.29:undefined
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

// This is the narrow phase for the same floor rectangles and treads as the
// mesh. A half-open interval assigns every point of the flight to one step.
export function roomVolumes(p:Interior,x:number,z:number,r:number,inside:boolean,roof:number,grade:number,visit:(v:Volume)=>void){
  const {u,v}=localAxes(p,x,z);
  const {base,depth,half,levels,floor,start,end,count,divider}=p;
  const solid=(low:number,high:number)=>visit({kind:'inside',base:low,top:high,inside:false,grade:Infinity});
  const gap=Math.abs(u)+r<halfDoor;
  if(Math.abs(v)<=r+.055)solid(gap?base+lintel:-Infinity,roof);
  if(Math.abs(v-depth)<=r+.085||Math.abs(u)>=half-r-.085)solid(-Infinity,roof);
  if(!inside)return;
  // A low ceiling protects the upper storey even underneath a gabled roof.
  visit({kind:'roof',base:base+floor*levels-slab,top:roof,inside:true,grade});
  if(divider!==undefined&&Math.abs(u-divider)<=r+.06&&Math.abs(v-depth/2)+r>=halfDoor)solid(base,roof);
  for(let i=0;i<levels;i++){
    const y=base+i*floor,stepZone=v>=start&&v<end;
    const opening=i>0&&stepZone&&Math.abs(u-lane(i-1))<halfStair;
    if(!opening)visit({kind:'inside',base:i?y-slab:y-.25,top:y,inside:true,grade:0});
    if(i===levels-1)continue;
    const edge=Math.abs(u-lane(i));
    if(edge>halfStair+r+.06||v<start-r||v>end+r)continue;
    const along=i%2?end-v:v-start;
    const at=Math.max(1,Math.min(count,Math.floor(along/tread)+1));
    const top=y+floor*at/count;
    if(stepZone&&edge<=halfStair)visit({kind:'steps',base:y,top,inside:true,grade:0});
    // Handrails beside both the flight and the hole on the next storey.
    if(Math.abs(edge-halfStair)<=r+.055){
      solid(y,top+.95);
      solid(y+floor-slab,y+floor+.95);
    }
  }
}

type Face=(a:GroundPoint,b:GroundPoint,c:GroundPoint,d:GroundPoint,low:number,high:number,tint:number,light?:boolean)=>void;
// Faces join the existing district batch, including lights and edge stripes.
export function roomFaces(p:Interior,emit:Face){
  const {half,depth,base,floor,levels,start,end,count,divider}=p;
  const point=(u:number,v:number)=>localPoint(p,u,v);
  const wall=(u:number,v:number,x:number,z:number,y:number,h:number,tint:number,light=false)=>{
    const a=point(u,v),b=point(x,z);
    emit(a,b,b,a,y,h,tint,light);
  };
  const panel=(u:number,v:number,x:number,z:number,y:number,tint:number,light=false)=>
    emit(point(u,v),point(x,v),point(x,z),point(u,z),y,y,tint,light);
  const brass=0xdfa751,stone=0x9b9586,iron=0x505c63,light=0xf9eac7;
  for(const s of [-1,1]){
    wall(s*halfDoor,-.09,s*halfDoor,.13,base,base+lintel,iron);
    wall(s*halfDoor,-.07,s*(halfDoor+.09),-.07,base+.04,base+lintel,0x68f9d1,true);
  }
  wall(-halfDoor,-.07,halfDoor,-.07,base+lintel,base+lintel+.07,0x68f9d1,true);
  for(let i=0;i<levels;i++){
    const y=base+i*floor,ceiling=y+floor-slab;
    const plate=(x:number,z:number,u:number,v:number)=>{
      panel(x,z,u,v,y,i%2?0x7d7770:0xa1a095);
      if(i)panel(x,z,u,v,y-slab,0xcac9b9);
    };
    if(!i)plate(-half,0,half,depth);
    else{
      const k=lane(i-1);
      plate(-half,0,half,start);plate(-half,end,half,depth);
      plate(-half,start,k-halfStair,end);plate(k+halfStair,start,half,end);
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
      panel(-half+.5,z,half-.5,z+.105,ceiling-.04,light,true);
      panel(-half+.4,z,half-.4,z+.08,y+.01,brass);
    }
    if(i===levels-1){
      panel(-half,0,half,depth,ceiling,0xd4cdb9);
      continue;
    }
    const dir=i%2?-1:1,from=dir>0?start:end;
    const k=lane(i),a=k-halfStair,b=k+halfStair;
    for(let j=0;j<count;j++){
      const v=from+dir*j*tread,z=v+dir*tread,top=y+floor*(j+1)/count;
      wall(a,v,b,v,top-floor/count,top,iron);
      panel(a,v,b,z,top,j%2?stone:0xc2bdb2);
      panel(a,v,b,v+dir*.035,top+.007,brass);
    }
    for(const x of [a,b]){
      emit(point(x,from),point(x,from+dir*.085),point(x,from+dir*count*tread),point(x,from+dir*(count*tread-.085)),y+.95,y+floor+.95,brass);
      for(let j=0;j<count;j+=4){
        const v=from+dir*j*tread;
        wall(x,v,x,v+dir*.046,y+floor*j/count,y+floor*j/count+.97,iron);
      }
    }
  }
}
