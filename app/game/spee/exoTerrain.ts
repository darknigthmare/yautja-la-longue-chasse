import {V,add,mul,sub,norm,dot,cross,unit,clamp,seedOf,type StarNode} from './starCatalog';
import type {Vec3} from './solar';

export type ExoPoint={lat:number;lon:number};
export type ExoDig=ExoPoint&{system:string;body:string;depth:number};
export const CUT_RADIUS=4.2;
const rad=Math.PI/180;
export const wrap=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));

/** Body-fixed east, outward normal and north. All distances are metres. */
export function surfaceFrame(p:ExoPoint){
  const a=p.lat*rad,b=p.lon*rad;
  const up=V(Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b));
  const east=V(Math.cos(b),0,-Math.sin(b));
  return {east,up,north:cross(up,east)};
}
export const surfacePoint=(d:Vec3)=>({
  lat:Math.atan2(d.y,Math.hypot(d.x,d.z))/rad,lon:Math.atan2(d.x,d.z)/rad,
});

/** Parallel transport avoids switching the pilot's left and right at a pole. */
export function travel(p:ExoPoint,bearing:number,metres:number,radius:number){
  const {up,north,east}=surfaceFrame(p),a=metres/radius;
  const along=add(mul(north,Math.cos(bearing)),east,Math.sin(bearing));
  const next=surfacePoint(add(mul(up,Math.cos(a)),along,Math.sin(a)));
  const f=surfaceFrame(next),dir=add(mul(along,Math.cos(a)),up,-Math.sin(a));
  return {...next,turn:wrap(Math.atan2(dot(dir,f.east),dot(dir,f.north))-bearing)};
}
export function rangeTo(origin:ExoPoint,target:ExoPoint,radius:number){
  const frame=surfaceFrame(origin),v=surfaceFrame(target).up;
  const d=sub(v,frame.up);
  return {distance:2*radius*Math.asin(Math.min(1,norm(d)/2)),
    bearing:Math.atan2(dot(d,frame.east),dot(d,frame.north))};
}

/** Rotate around the axis and tilt in the same order as the orbital globe (ZXY). */
export function rotateBody(v:Vec3,b:StarNode,time:number,inverse=false){
  const t=b.tilt,w=time*2*Math.PI/b.spin;
  const x=(p:Vec3,a:number)=>V(p.x,p.y*Math.cos(a)-p.z*Math.sin(a),p.y*Math.sin(a)+p.z*Math.cos(a));
  const y=(p:Vec3,a:number)=>V(p.x*Math.cos(a)+p.z*Math.sin(a),p.y,p.z*Math.cos(a)-p.x*Math.sin(a));
  return inverse?y(x(v,-t),-w):x(y(v,w),t);
}

export function spatialHash(x:number,y:number,z:number,seed:number){
  let h=seed^Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return ((h^(h>>>16))>>>0)/4294967296;
}

const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const smooth=(n:number)=>n*n*(3-2*n);
function noise(x:number,y:number,z:number,seed:number,scale:number){
  x/=scale;y/=scale;z/=scale;
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
  const a=smooth(x-i),b=smooth(y-j),c=smooth(z-k);
  const line=(u:number,v:number)=>mix(spatialHash(i,u,v,seed),spatialHash(i+1,u,v,seed),a);
  return mix(mix(line(j,k),line(j+1,k),b),mix(line(j,k+1),line(j+1,k+1),b),c)-.5;
}

/** One continuous 3D field sampled on a sphere. No UV seam, polar cap or
 * world-size height map. Digs use short chords to retain centimetre precision. */
export function makeTerrain(body:StarNode,digs:readonly ExoDig[]=[],system?:string){
  const seed=seedOf(body.id),radius=body.radius;
  const rugged=body.biome==='volcano'?1.5:body.biome==='ice'||body.biome==='desert'?.75:1;
  const holes=digs.filter(d=>d.body===body.id&&(!system||d.system===system))
    .map(d=>({...mul(surfaceFrame(d).up,radius),depth:d.depth}));
  function cut(x:number,y:number,z:number){
    let depth=0;
    for(const h of holes){
      const dx=x-h.x;
      if(Math.abs(dx)>=CUT_RADIUS)continue;
      const r2=(dx*dx+(y-h.y)**2+(z-h.z)**2)/CUT_RADIUS**2;
      if(r2<1)depth=Math.max(depth,h.depth*(1-r2)**2);
    }
    return depth;
  }
  function base(x:number,y:number,z:number){
    return rugged*(noise(x,y,z,seed,7300)*940+noise(x,y,z,seed+1,720)*125+
      noise(x,y,z,seed+2,91)*16+noise(x,y,z,seed+3,17)*1.8+noise(x,y,z,seed+4,3.8)*.21);
  }
  const sample=(p:ExoPoint)=>{
    const {x,y,z}=mul(surfaceFrame(p).up,radius);
    return base(x,y,z)-cut(x,y,z);
  };
  return {radius,seed,base,cut,sample};
}
export type ExoTerrain=ReturnType<typeof makeTerrain>;
export function plantSite(x:number,y:number,z:number,radius:number){
  return mul(unit(V(x,y,z)),radius);
}
export const shadeSoil=(height:number)=>clamp(.45+height/790,.03,1);
