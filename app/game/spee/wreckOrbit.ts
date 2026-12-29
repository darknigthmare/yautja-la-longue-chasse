import {V,add,sub,cross,dot,norm,mul,unit,seedOf,starSystem,clamp} from './starCatalog';
import {snapshot,shipPoint,shipLocal,type ShotFrame} from './shipBasis';
import {fits,stationFor,type DeckPoint,type Appliance} from './boardingPlan';
import type {Vec3} from './solar';
import type {SpaceLog} from './space';
import type {StarFlight} from './starflight';

export type Guard=DeckPoint&{yaw:number;hp:number;leg:number;charge:number;cool:number;stun:number};
export type Survivor=DeckPoint&{yaw:number;stay:boolean};
export type Courier=ShotFrame&{
  system:string;body:string;open:boolean;on:Appliance[];
  crew:Survivor|null;guards:Guard[];
  settled:boolean;reward:number;tender:number;since:number|null;
};
export type Boarding=DeckPoint&{
  phase:'clamp'|'deck'|'release';progress:number;start:ShotFrame;
  first:boolean;time:number;stride:number;motion:number;yaw:number;pitch:number;
  air:number;integrity:number;energy:number;cloak:boolean;scan:number;cool:number;
  pain:number;recall:number;forced:boolean;
  notice:string;until:number;
  beam:{x:number;z:number;toX:number;toZ:number;until:number;kind:'defence'|'pulse'|'blade'}|null;
};
export const maxAir=210,towTime=32;
export const fragments:readonly Appliance[]=['radio','charts','seal'];
export const countEvidence=(w:Courier)=>fragments.filter(k=>w.on.includes(k)).length;
export const docket=(w:Pick<Courier,'system'|'body'>)=>seedOf('courrier/'+w.system+'/'+w.body);
export const courierName=(w:Pick<Courier,'system'|'body'>)=>['Cendre','Silex','Nacre','Sillage','Aube','Cuivre'][docket(w)%6]+' · '+(100+docket(w)%900);
export const towing=(w:Courier)=>w.settled&&w.on.includes('tow');
export const towDistance=(w:Courier)=>towing(w)?Math.max(0,w.tender-8)**2*2.4:0;
export const paidTow=(w:Courier)=>w.settled&&w.tender===towTime;
export const dockSeconds=3.45;
export const howMany=(w:Pick<Courier,'system'|'body'>)=>2+docket(w)%2;
export function courier(log:SpaceLog){
  const f=log.interstellar;
  return f&&!f.leg?log.derelicts?.find(w=>w.system===f.systemId&&w.body===f.anchor):undefined;
}
export function readyOrbit(log:SpaceLog){
  const f=log.interstellar;
  return !!f&&!f.leg&&!log.exo&&!log.interior&&!log.boarding&&
    (f.mode==='brake'||f.mode==='coast')&&!!starSystem(f.systemId)?.bodies.some(b=>b.id===f.anchor);
}
/** A sector has one rescue, pinned to its anchor on the first triangulation.
 * Keep enough clearance for the whole carrier even in a station approach.
 * The player still closes the distance, brakes and faces the stern. */
export function triangulate(log:SpaceLog){
  const f=log.interstellar;
  if(!f||!readyOrbit(log))return;
  const found=courier(log);
  if(found)return found;
  const body=starSystem(f.systemId)!.bodies.find(b=>b.id===f.anchor)!;
  const system=f.systemId,sector={system,body:body.id},seed=docket(sector);
  const out=norm(f.position)>.001?unit(f.position):f.gate;
  const solid=!['anomaly','asteroid-belt'].includes(body.kind);
  const least=solid?body.radius+540:0;
  let forward=f.forward;
  const metres=1380+seed%380;
  if(norm(add(f.position,forward,metres))<least||dot(f.position,forward)<0&&
    norm(add(f.position,forward,clamp(-dot(f.position,forward),0,metres)))<least){
    const tangent=add(forward,out,-dot(forward,out));
    forward=unit(add(norm(tangent)>.01?unit(tangent):unit(cross(out,Math.abs(out.y)>.9?V(1):V(0,1))),out,.63));
  }
  const position=add(f.position,forward,metres);
  if(norm(position)<least)return;
  const right=cross(forward,f.up);
  const up=unit(cross(norm(right)>.01?right:cross(forward,Math.abs(forward.y)>.9?V(1):V(0,1)),forward));
  const guards=Array.from({length:howMany(sector)},(_,i):Guard=>({
    ...[{x:0,z:6},{x:0,z:-5},{x:-3.86,z:4}][i],yaw:Math.PI,hp:3,leg:i*2,charge:0,cool:1+i*.7,stun:0,
  }));
  const w:Courier={...sector,position,forward:{...forward},up,open:false,on:[],crew:null,guards,settled:false,reward:0,tender:0,since:null};
  (log.derelicts??=[]).push(w);return w;
}
/** Aim at the collar on the aft end rather than the centre of mass. */
export const collar=(w:Courier)=>shipPoint(w,V(0,1.58,20.2));
export function socket(w:Courier,skiff:boolean):ShotFrame{
  return {position:shipPoint(w,skiff?V(0,.1,31.9):V(0,-5,37)),forward:w.forward,up:w.up};
}
export function approach(w:Courier,f:ShotFrame&Pick<StarFlight,'velocity'|'skiff'>){
  const delta=sub(collar(w),f.position),local=shipLocal(w,f.position);
  const range=norm(delta),speed=norm(f.velocity),side=Math.hypot(local.x,local.y);
  const alignment=dot(f.forward,w.forward),centre=dot(unit(delta),f.forward);
  const reach=range<=(f.skiff?91:123);
  const reason=paidTow(w)?'Remorque arrivée':towing(w)?'Remorquage en cours':
    !reach?'Approchez du sas':local.z<29||side>Math.max(14,(local.z-20)*.5)?'Rejoignez le cône arrière':
    speed>16?'Freinez sous 16 m/s':centre<.89||alignment<.77?'Orientez la proue vers le sas':null;
  return {range,delta,speed,side,reach,reason,clear:!reason};
}
export function tether(log:SpaceLog){
  const f=log.interstellar,w=courier(log);
  if(!f||!w||!readyOrbit(log))return false;
  const a=approach(w,f);
  if(!a.clear){f.warning=a.reason!;return false;}
  const start=snapshot(f);
  f.mode='coast';f.velocity=V();f.warning='';
  log.boarding={phase:'clamp',progress:0,start,...stationFor('airlock'),first:true,
    time:0,stride:0,motion:0,yaw:0,pitch:0,air:maxAir,integrity:100,energy:100,
    cloak:false,scan:0,cool:0,pain:0,recall:0,forced:false,notice:'',until:0,beam:null};
  return true;
}
const mix=(a:Vec3,b:Vec3,t:number)=>add(a,sub(b,a),t);
/** Short magnetic collar manoeuvre only. Never steer the incoming ship.
 * A disengagement retraces the same path, including an aborted latch. */
export function mooring(w:Courier,b:Boarding,skiff:boolean):ShotFrame{
  const {start}=b,end=socket(w,skiff),u=b.progress,t=u*u*(3-2*u);
  const forward=unit(mix(start.forward,end.forward,t));
  const right0=unit(cross(forward,start.up)),right1=unit(cross(forward,end.up));
  const a=Math.atan2(dot(cross(right0,right1),forward),dot(right0,right1))*t;
  const right=add(mul(right0,Math.cos(a)),cross(forward,right0),Math.sin(a));
  return {position:mix(start.position,end.position,t),forward,up:unit(cross(right,forward))};
}
export const stillOnBoard=(w:Courier,p:DeckPoint)=>fits(w,p.x,p.z);
