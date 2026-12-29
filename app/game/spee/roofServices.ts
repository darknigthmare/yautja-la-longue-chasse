import type {City,GroundPoint} from './osm.ts';
import {halfStair,lane,localAxes,roomOf} from './planetRooms.ts';

type House=City['buildings'][number];
export type Appliance={
  x:number;z:number;ux:number;uz:number;w:number;d:number;height:number;
  kind:'tank'|'solar'|'vent'|'plant';colour:number;
};
const kits=new WeakMap<House,Appliance[]>();
const blank:Appliance[]=[];

// Where a roof was inferred, small services may stand in it. A circle
// containing every corner must clear the whole perimeter, including
// re-entrant edges. Never bridge two wings with one machine.
function setback(ring:GroundPoint[],x:number,z:number,r:number){
  let inside=false;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],u=b.x-a.x,v=b.z-a.z;
    if(a.z>z!==b.z>z&&x<a.x+u*(z-a.z)/v)inside=!inside;
    const dx=x-a.x,dz=z-a.z;
    const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(u*u+v*v||1)));
    if((dx-t*u)**2+(dz-t*v)**2<r*r)return false;
  }
  return inside;
}

export function appliances(house:House):readonly Appliance[]{
  if(!house.estimated||house.clipped||house.sacred||house.closed||house.ruin||house.hidden||house.mouth||
    house.roofShape&&house.roofShape!=='flat'||house.minHeight||house.holes.length||house.height<6||
    house.ring.length<3||house.ring.length>40)return blank;
  const cached=kits.get(house);
  if(cached)return cached;
  const room=roomOf(house),{ring}=house;
  let seed=1;
  for(const c of String(house.id))seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
  const pick=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const items:Appliance[]=[];
  kits.set(house,items);
  const count=pick()<.18?0:pick()<.53?1:2;
  if(!count)return items;
  let area=0,long=0;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],p=ring[long],q=ring[(long+1)%ring.length];
    area+=(a.x-ring[0].x)*(b.z-ring[0].z)-(a.z-ring[0].z)*(b.x-ring[0].x);
    if((b.x-a.x)**2+(b.z-a.z)**2>(q.x-p.x)**2+(q.z-p.z)**2)long=i;
  }
  if(Math.abs(area)<64)return items;
  const sign=Math.sign(area);
  for(let i=0;i<Math.min(6,ring.length)&&items.length<count;i++){
    const a=ring[(long+i)%ring.length],b=ring[(long+i+1)%ring.length];
    const l=Math.hypot(b.x-a.x,b.z-a.z);
    if(l<4.2)continue;
    const ux=(b.x-a.x)/l,uz=(b.z-a.z)/l;
    const k=pick();
    const kind=k<.2?'solar':k<.42?'tank':k<.73?'vent':'plant';
    const [w,d,height,colour]=kind==='solar'?[2.36,1.14,.86,0x243b59]:kind==='tank'?[.83,.83,2.1,pick()<.5?0x386077:0x373936]:
      kind==='plant'?[1.86,1.5,2.32,0xc0ad95]:[1.4,.74,1.16,0xb7b5ab];
    const radius=kind==='tank'?w:Math.hypot(w,d);
    if(l<2*radius+.94)continue;
    const at=radius+.44+(l-2*radius-.88)*pick(),inset=(radius+.48+pick()*1.45)*sign;
    const x=a.x+ux*at-uz*inset,z=a.z+uz*at+ux*inset;
    if(!setback(ring,x,z,radius+.32))continue;
    if(room?.terrace!==undefined){
      const {u,v}=localAxes(room,x,z);
      if(u+radius>=-2.2&&u-radius<=4.74&&v+radius>=room.start-2&&v-radius<=room.end+2)continue;
    }
    if(items.some(h=>Math.hypot(x-h.x,z-h.z)<radius+Math.hypot(h.w,h.d)+.95))continue;
    items.push({x,z,ux,uz,w,d,height,kind,colour});
  }
  return items;
}

/** Tangent-plane circle vs oriented rectangle, or the cylindrical tank. */
export function roofContact(house:House,x:number,z:number,r:number,includeRail=true){
  let rise=0;
  for(const h of appliances(house)){
    const dx=x-h.x,dz=z-h.z;
    if(h.kind==='tank'?(dx*dx+dz*dz)<=(h.w+r)**2:
      Math.hypot(Math.max(0,Math.abs(dx*h.ux+dz*h.uz)-h.w),Math.max(0,Math.abs(dz*h.ux-dx*h.uz)-h.d))<=r)
      rise=Math.max(rise,h.height);
  }
  const room=includeRail?roomOf(house):undefined;
  if(room?.terrace!==undefined){
    const {u,v}=localAxes(room,x,z);
    if(Math.abs(u-lane(room.levels-1))<=halfStair+.06+r&&v>=room.start-r-.06&&v<=room.end+r+.06)
      rise=Math.max(rise,1.04);
  }
  return rise;
}

type Face=(a:GroundPoint,b:GroundPoint,c:GroundPoint,d:GroundPoint,y:number,h:number,tint:number,style:number)=>void;
// Facade shader ids 18 to 20 are reserved for cells, fans, louvres.
export function serviceFaces(h:Appliance,roof:number,fine:boolean,draw:Face){
  const {w,d,colour:paint,height:top}=h;
  const point=(u:number,v:number)=>({x:h.x+h.ux*u-h.uz*v,z:h.z+h.uz*u+h.ux*v});
  const band=(a:GroundPoint,b:GroundPoint,lo:number,hi:number,c:number,style=5)=>draw(a,b,b,a,roof+lo,roof+hi,c,style);
  const plate=(w:number,d:number,lo:number,hi:number,c:number,style=5)=>{
    // The local axes are a right-handed pair in x,z. Reverse the winding for a sky-facing normal.
    draw(point(w,-d),point(-w,-d),point(-w,d),point(w,d),roof+lo,roof+hi,c,style);
  };
  const walls=(w:number,d:number,lo:number,hi:number,c:number,style=5)=>{
    const a=point(-w,-d),b=point(w,-d),e=point(w,d),f=point(-w,d);
    band(b,a,lo,hi,c,style);band(e,b,lo,hi,c);band(f,e,lo,hi,c,style);band(a,f,lo,hi,c);
  };
  const steel=0x5c6468;
  if(h.kind==='tank'){
    const n=fine?12:6,centre=point(0,0);
    const rim=(i:number,r:number)=>point(Math.cos(i*2*Math.PI/n)*r,Math.sin(i*2*Math.PI/n)*r);
    for(let i=0;i<n;i++){
      const a=rim(i,w),b=rim(i+1,w);
      band(b,a,0,top,paint);draw(b,a,centre,centre,roof+top,roof+top,paint,5);
      if(fine){
        const c=rim(i,w+.009),d=rim(i+1,w+.009);
        for(const y of [.15,1.82])band(d,c,y,y+.07,steel);
      }
    }
    return;
  }
  if(h.kind==='solar'){
    const low=.26;
    plate(w,d,low,top,paint,18);
    if(fine){
      for(const s of [-1,1]){
        const v=d*s*.78,y=low+(top-low)*(.5+s*.39);
        band(point(-w*.8,v),point(w*.8,v),0,y,steel);
      }
    }
    return;
  }
  const vent=h.kind==='vent';
  walls(w,d,0,top,paint,vent?20:5);
  plate(w,d,top,top,vent?steel:0x998e7c,vent?19:5);
  if(!fine)return;
  walls(w+.028,d+.028,top-.12,top,vent?steel:0x988b78);
  if(!vent){
    band(point(w*.64,-d-.02),point(w*.09,-d-.02),0,1.97,steel);
    band(point(-w*.25,-d-.02),point(-w*.75,-d-.02),1.04,1.79,0x5f686a,20);
  }
}
