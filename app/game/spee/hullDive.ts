import {Euler,Quaternion,Vector3} from 'three';
import {panels,panelChecked} from './hullPanels';
export {panels,panelChecked};
import {hullSurface} from './carrierContact';
import type {Controls,SpeeState} from './simulation';
import type {HullAction,HullWalk} from './hullWalk';
import type {ShipLife} from './shipLife';
import type {ShipPart} from './starDamage';

type Point=[number,number,number];
type XYZ={x:number;y:number;z:number};
type Pose=[number,number,number,number];
export type Dive={attitude:Pose;trail:Point[];target:number};
export const reelLimit=680,returnSpeed=12,suitSpeed=14,soles=1.16,serviceTime=3;
const maxBends=1152,stance=1.31,origin=new Vector3(0,stance,0);
const free=new Vector3(0,1,0);
const jets=new WeakMap<HullWalk,Vector3>();
/** Actual force in the carrier frame, including braking. A coasting
 * suit keeps its velocity but has no exhaust. Never saved as input. */
export const suitForce=(p:HullWalk)=>p.dive&&!p.reel&&!p.boots?jets.get(p):undefined;
export const panelPosition=(i:number)=>new Vector3().fromArray(panels[i].site)
  .addScaledVector(new Vector3().fromArray(panels[i].axis),soles);
export const diveHome=(p:HullWalk)=>origin.distanceTo(p)<1.9;
export function nearPanel(p:HullWalk){
  const pos=new Vector3().copy(p);
  return panels.findIndex((a,i)=>pos.distanceToSquared(panelPosition(i))<2.65**2);
}
export function linePoints(p:HullWalk){
  return [origin.toArray(),...p.dive!.trail,[p.x,p.y,p.z] as Point];
}
export function lineUsed(p:HullWalk){
  let x=0,y=stance,z=0,len=0;
  for(const a of p.dive!.trail){len+=Math.hypot(x-a[0],y-a[1],z-a[2]);[x,y,z]=a;}
  return len+Math.hypot(x-p.x,y-p.y,z-p.z);
}
export const diveReserve=(p:HullWalk)=>8+lineUsed(p)/returnSpeed;
export const suitAttitude=(p:HullWalk)=>new Quaternion().fromArray(p.dive!.attitude);
export function suitSight(s:SpeeState){
  return suitAttitude(s.hullWalk!).multiply(new Quaternion().setFromEuler(new Euler(s.pitch,-s.yaw,0,'YXZ')));
}
function feet(p:HullWalk,n:XYZ,amount:number){
  const q=suitAttitude(p);
  const local=free.clone().applyQuaternion(q);
  const turn=new Quaternion().setFromUnitVectors(local,new Vector3().copy(n)).multiply(q);
  p.dive!.attitude=q.slerp(turn,amount).normalize().toArray();
}
function cancel(p:HullWalk){p.check=null;p.progress=0;}
function brake(p:HullWalk){p.vx=p.vy=p.vz=0;jets.delete(p);}
function place(p:HullWalk,to:XYZ){p.x=to.x;p.y=to.y;p.z=to.z;}
function clampMotion(p:HullWalk,v:XYZ){p.vx=v.x;p.vy=v.y;p.vz=v.z;}
function recall(p:HullWalk){p.boots=false;p.reel=true;cancel(p);}
function speed(p:HullWalk){return Math.hypot(p.vx,p.vy,p.vz);}

export function clipDive(s:SpeeState,fault?:ShipPart){
  const p=s.hullWalk!;
  if(p.dive||p.rail||!p.boots||Math.hypot(p.x,p.z)>=1.6)return 'Rejoins la trappe avec les semelles verrouillées';
  if(p.air<30)return 'Refais le plein au caisson';
  const i=panels.findIndex((a,i)=>fault?a.part===fault:!panelChecked(s.shipLife!,i));
  p.dive={attitude:[0,0,0,1],trail:[],target:Math.max(0,i)};
  p.boots=false;p.y=stance;cancel(p);brake(p);
  return 'Grande longe · Espace pour monter, H pour stabiliser';
}
export function diveAction(s:SpeeState,action:HullAction,repair?:(part?:ShipPart)=>string|undefined){
  const p=s.hullWalk!,d=p.dive!,h=s.shipLife!;
  if(action==='steady'){brake(p);return 'Dérive annulée';}
  if(action==='port'||action==='starboard'){
    d.target=(d.target+(action==='port'?-1:1)+panels.length)%panels.length;
    return panels[d.target].name;
  }
  if(action==='boots'){
    cancel(p);
    if(p.boots){p.boots=false;return 'Propulseurs libres';}
    const at=hullSurface().closest(p,soles+.65);
    if(!at)return 'Descends à moins de 65 cm du blindage';
    if(speed(p)>2)return 'Stabilise la combinaison avec H';
    p.boots=true;brake(p);
    return 'Semelles couplées à la coque';
  }
  if(action!=='use')return;
  if(diveHome(p)){
    if(speed(p)>1)return 'Stabilise la combinaison avec H';
    delete p.dive;
    p.y=0;p.boots=true;cancel(p);brake(p);
    return 'Longe centrale verrouillée';
  }
  const i=nearPanel(p);
  if(i<0)return 'Approche-toi de la prise de service';
  if(!p.boots)return 'Verrouille les semelles avec B';
  if(speed(p)>.35)return 'Immobilise-toi sur la prise';
  d.target=i;
  if(!panelChecked(h,i)){
    if(p.check===null){p.check=i;p.progress=0;}
    return 'Diagnostic · '+panels[i].name;
  }
  if(!h.patches)return 'Fabrique un renfort aux machines';
  const fixed=repair?.(panels[i].part);
  if(!fixed)return 'Aucune intervention disponible';
  h.patches--;h.repairs++;
  return fixed+' · restauré à 100 %';
}

/** A flight line follows the real route. Straight runs are folded only
 * after checking the new chord against the skin. Reeling unwinds these
 * same bends in reverse, never the straight line through the keel. */
function record(p:HullWalk,before:Vector3){
  const trail=p.dive!.trail,a=trail.length?new Vector3().fromArray(trail[trail.length-1]):origin;
  if(a.distanceToSquared(p)<.77**2)return;
  if(trail.length){
    const b=trail.length===1?origin:new Vector3().fromArray(trail[trail.length-2]);
    if(b.distanceToSquared(p)<.35**2){trail.pop();return;}
    const span=a.clone().sub(b),v=before.clone().sub(a);
    if(before.distanceToSquared(b)<12**2&&span.dot(v)>.997*span.length()*v.length()&&hullSurface().clear(b,before,.95,24)){
      trail[trail.length-1]=before.toArray();
      return;
    }
  }
  if(trail.length>=maxBends){place(p,before);recall(p);return;}
  trail.push(before.toArray());
}
function unwind(p:HullWalk,dt:number){
  const trail=p.dive!.trail,aim=new Vector3();
  let step=returnSpeed*dt;
  while(step>0){
    if(trail.length)aim.fromArray(trail[trail.length-1]);else aim.copy(origin);
    const v=aim.clone().sub(p),length=v.length();
    if(length<=step){
      place(p,aim);step-=length;
      if(!trail.length)return true;
      trail.pop();
    }else{
      v.multiplyScalar(1/length);
      place(p,aim.addScaledVector(v,step-length));
      clampMotion(p,v.multiplyScalar(returnSpeed));
      break;
    }
  }
  return false;
}
function advance(p:HullWalk,s:SpeeState,c:Controls,dt:number){
  const grid=hullSurface(),at=new Vector3().copy(p),next=at.clone();
  const v=new Vector3(p.vx,p.vy,p.vz),body=suitAttitude(p);
  if(p.boots){
    v.set(c.right,0,-c.forward).clampLength(0,1).multiplyScalar(c.sprint?4.7:2.9)
      .applyAxisAngle(free,-s.yaw).applyQuaternion(body);
  }else{
    const thrust=new Vector3(c.right,c.lift,-c.forward).clampLength(0,1).applyQuaternion(suitSight(s));
    v.addScaledVector(thrust,9.5*dt).clampLength(0,suitSpeed);
    if(c.sprint)v.multiplyScalar(Math.exp(-7*dt));
    if(c.roll){
      const look=new Vector3(0,0,-1).applyQuaternion(suitSight(s));
      p.dive!.attitude=body.premultiply(new Quaternion().setFromAxisAngle(look,c.roll*1.6*dt)).normalize().toArray();
    }
  }
  if(!p.boots){
    const force=jets.get(p)??new Vector3();
    force.set(v.x-p.vx,v.y-p.vy,v.z-p.vz).multiplyScalar(1/(9.5*dt||1)).clampLength(0,1);
    jets.set(p,force);
  }
  // With fixed simulation ticks a 14 m/s jet travels under 24 cm.
  // Subdivide longer test or catch-up steps as well. The suit is a
  // conservative sphere centred at the harness, not a ray at the feet.
  next.addScaledVector(v,dt);
  for(let i=0;i<5;i++){
    const hit=grid.closest(next,p.boots?soles+.72:soles);
    if(!hit){
      if(p.boots){p.boots=false;cancel(p);}
      break;
    }
    const gap=soles-hit.distance;
    if(p.boots&&i===0)feet(p,hit.normal,1-Math.exp(-11*dt));
    if(gap<=0){
      if(p.boots&&i===0)next.addScaledVector(hit.normal,Math.max(-2.9*dt,gap));
      break;
    }
    next.addScaledVector(hit.normal,gap+.00001);
    v.addScaledVector(hit.normal,-Math.min(0,v.dot(hit.normal)));
    if(i===4&&grid.closest(next,soles-.001)){next.copy(at);v.set(0,0,0);}
  }
  clampMotion(p,v);place(p,next);
  record(p,at);
  if(lineUsed(p)>=reelLimit-.5)recall(p);
}
export function stepDive(s:SpeeState,c:Controls,dt:number){
  const p=s.hullWalk!;
  if(p.reel)return unwind(p,dt);
  const slices=Math.max(1,Math.ceil(dt*60));
  for(let i=0;i<slices&&!p.reel;i++)advance(p,s,c,dt/slices);
  if(p.air<=diveReserve(p))recall(p);
  if(p.check!==null){
    if(!p.boots||nearPanel(p)!==p.check||speed(p)>.35)cancel(p);
    else if((p.progress+=dt)>=serviceTime-1e-8){
      const h=s.shipLife!;
      h.panels=(h.panels??0)|(1<<p.check);cancel(p);
    }
  }
  return false;
}
function vector(a:unknown):a is Point{
  return Array.isArray(a)&&a.length===3&&a.every(k=>Number.isFinite(k)&&Math.abs(k)<=reelLimit);
}
export function validDive(p:HullWalk,h:ShipLife){
  const d=p.dive;
  if(!d||p.rail!==undefined||typeof d!=='object'||Array.isArray(d)||Object.keys(d).length!==3||
    !Number.isInteger(d.target)||d.target<0||d.target>=panels.length||
    !Array.isArray(d.attitude)||d.attitude.length!==4||!d.attitude.every(Number.isFinite)||
    Math.abs(Math.hypot(...d.attitude)-1)>.00001||!Array.isArray(d.trail)||
    d.trail.length>maxBends||!d.trail.every(vector)||lineUsed(p)>reelLimit+.01||
    speed(p)>suitSpeed+.001||(!p.reel&&p.air<=diveReserve(p)))return false;
  if(p.check!==null?(!p.boots||nearPanel(p)!==p.check||panelChecked(h,p.check)||p.progress<0||
    p.progress>=serviceTime||speed(p)>.35):p.progress!==0)return false;
  const grid=hullSurface();
  if(p.boots&&!grid.closest(p,soles+.73))return false;
  // Bound both the length and cost of validating a foreign route. The
  // cable has to lead from the exterior hatch without crossing any panels.
  let previous=origin;
  for(let i=0;i<=d.trail.length;i++){
    const q=i===d.trail.length?new Vector3().copy(p):new Vector3().fromArray(d.trail[i]);
    const length=q.distanceTo(previous);
    if(length>12.01||i<d.trail.length&&length<.2||grid.closest(q,.82)||
      length>.78&&!grid.clear(previous,q,.79,64))return false;
    previous=q;
  }
  return true;
}

/** Visual bearings only. Select the last service waypoint in line of
 * sight. The suit never burns a jet or turns itself towards this cue. */
export function diveBearing(p:HullWalk,index:number){
  const goal=panelPosition(index),lane:Point[]=[];
  if(index===0)lane.push([0,13,137],[0,-155,137],[0,-155,19]);
  else if(index===1)lane.push([0,13,81]);
  else if(index===2)lane.push([0,13,-154],[0,-57,-154]);
  else if(index===3||index===4)lane.push([goal.x,13,-75]);
  else{
    const out=Math.sign(goal.x)*320;
    lane.push([0,17,0],[out,17,-31],[out,-131,-31],[goal.x,-131,-31]);
  }
  const grid=hullSurface(),choices=lane.map(a=>new Vector3().fromArray(a));
  for(let i=choices.length;i>=0;i--){
    const dest=choices[i]??goal;
    if(dest.distanceTo(p)<2.7&&i!==choices.length)continue;
    if(grid.clear(p,dest,.85,192))return {dest,direct:i===choices.length,blocked:false};
  }
  return {dest:goal,direct:true,blocked:true};
}
