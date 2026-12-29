import type {Vec3} from './solar';
import {V,add,mul,sub,norm,dot,cross,type StarNode} from './starCatalog';
export type ExoPoint={lat:number;lon:number};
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
