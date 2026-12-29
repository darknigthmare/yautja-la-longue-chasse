import {arcFrame,carryLook,arcPosition,ARC_COST,arcSeconds,synchronousStep,zenith} from './orbitalArc';
import type {ExoPoint} from './bodyFrame';
import type {Vec3} from './solar';
import type {Controls} from './simulation';
import type {Voyage} from './voyage';
import {V,add,sub,mul,unit,norm,cross,dot,clamp,stellarPositions,starSystem,STAR_MODEL,
  type StarNode,type StarSystem} from './starCatalog';
import {cruiseVelocity,driveTuning,homing,pulseSpeed} from './spaceDrive';
import {localTraffic,stepTraffic,shipRadius,type StarContact} from './starTraffic';

export {STAR_SYSTEMS,STAR_MODEL,starSystem,type StarNode,type StarSystem} from './starCatalog';
export type {StarContact} from './starTraffic';

export type StarAction='jump'|'return'|'boost'|'brake'|'dock';
type Bridge={source:string;origin:Vec3;side:Vec3;arrival:Vec3};
type Leg={arc?:Vec3;bridge:Bridge|null;from:Vec3;to:Vec3;offset:Vec3;elapsed:number;duration:number;back:boolean;cost:number};
export type StarFlight={
  version:string;systemId:string;skiff:boolean;time:number;anchor:string;target:string;
  mode:'transit'|'jump'|'coast'|'boost'|'brake'|'docked';
  position:Vec3;velocity:Vec3;forward:Vec3;up:Vec3;gate:Vec3;hold:number;
  leg:Leg|null;charge:number;warning:string;contacts:StarContact[];
  origin?:StarFlight;synchronous?:true;
};
const up=V(0,1,0),zero=V();
const limit=(v:Vec3,max:number)=>norm(v)>max?mul(unit(v),max):v;
const rotate=(a:Vec3,b:Vec3,r:number)=>add(mul(a,Math.cos(r)),b,Math.sin(r));
const aim=(forward:Vec3,top:Vec3)=>{
  const right=cross(forward,top);
  return unit(cross(norm(right)>.00001?right:cross(forward,Math.abs(forward.y)<.9?up:V(1)),forward));
};
const node=(s:StarSystem,id:string)=>s.bodies.find(b=>b.id===id)!;
const gateDistance=(b:StarNode,skiff:boolean)=>b.kind==='station'?(skiff?875:1310):
  b.kind==='asteroid-belt'||b.kind==='anomaly'?b.radius*2.9:b.radius*1.72;
const berth=(skiff:boolean)=>skiff?435:705;
const closeEnough=(skiff:boolean)=>skiff?1250:1880;
const guard=(skiff:boolean,radius:number)=>radius+(skiff?27:270);
export const STAR_RETURN_COST=14;
export const starEntryCost=(skiff:boolean)=>skiff?28:22;

function gateFor(system:StarSystem,b:StarNode,time:number){
  const at=stellarPositions(system,time);
  const primary=b.parentId?at.get(b.parentId)!:zero;
  const radial=unit(sub(at.get(b.id)!,primary));
  const tangent=unit(cross(up,radial));
  return unit(add(add(radial,tangent,.82),up,.11));
}
export function newStarflight(v:Voyage,systemId:string,elapsedSeconds=0):StarFlight|null{
  const s=starSystem(systemId),cost=starEntryCost(v.skiff);
  if(!s||v.jump||!Number.isFinite(v.charge)||v.charge<cost||v.charge>100||
    !Number.isFinite(elapsedSeconds)||elapsedSeconds<0||elapsedSeconds>1e11)return null;
  const entry=node(s,s.entry),gate=gateFor(s,entry,elapsedSeconds);
  const approach=gateDistance(entry,v.skiff),forward=mul(gate,-1);
  const to=mul(gate,approach),from=add(to,gate,Math.max(80000,entry.radius*4));
  const f:StarFlight={version:STAR_MODEL,systemId,skiff:v.skiff,time:elapsedSeconds,anchor:s.entry,target:s.entry,
    mode:'transit',gate,hold:entry.kind==='station'?0:approach,position:from,velocity:V(),forward,up:aim(forward,up),
    charge:v.charge-cost,warning:'',contacts:[],
    leg:{bridge:null,from,to,offset:V(),cost,back:false,elapsed:0,duration:v.skiff?7:6}};
  f.contacts=localTraffic(f,s);
  return f;
}
export function starLook(f:StarFlight,yaw:number,pitch:number,roll=0){
  if(f.mode==='docked'||!(yaw||pitch||roll)||![yaw,pitch,roll].every(Number.isFinite))return;
  const right=unit(cross(f.forward,f.up));
  const nose=rotate(f.forward,right,yaw),top=rotate(f.up,nose,-pitch);
  f.forward=unit(rotate(nose,f.up,pitch));
  f.up=unit(rotate(top,unit(cross(f.forward,top)),roll));
}
export function starTarget(f:StarFlight,id:string){
  if(f.leg||f.mode==='docked'||!node(starSystem(f.systemId)!,id))return false;
  if(id!==f.target)delete f.synchronous;
  f.target=id;f.warning='';
  return true;
}
export function starScene(f:StarFlight,time=f.time){
  const system=starSystem(f.systemId)!;
  const map=stellarPositions(system,time),origin=map.get(f.anchor)!;
  const relative=(id:string)=>sub(map.get(id)!,origin);
  return {system,relative};
}
function jumpPlan(distance:number,skiff:boolean){
  const factor=Math.log1p(distance/1e9);
  return {duration:Math.min(11,2.7+.7*factor),cost:Math.ceil(7+factor*1.45+(skiff?3:0))};
}
export function starInfo(f:StarFlight){
  const {system,relative}=starScene(f);
  const target=node(system,f.target);
  const delta=sub(relative(target.id),f.position);
  const range=norm(delta),along=dot(delta,f.forward),across=dot(delta,cross(f.forward,f.up));
  const station=target.kind==='station'?target:null;
  const leg=f.leg,t=leg?leg.elapsed/leg.duration:0;
  const plan=jumpPlan(range,f.skiff);
  const next=leg&&course(f,leg,Math.min(1,t+.0001),f.time+.0001*leg.duration);
  const relativeVelocity=leg&&next?mul(sub(next,course(f,leg,t,f.time)),(leg.back?-1:1)/(.0001*leg.duration)):f.velocity;
  const speed=norm(relativeVelocity);
  const canDock=!!station&&!leg&&f.mode!=='docked'&&range<=closeEnough(f.skiff)&&
    f.anchor===target.id&&speed<=35&&along>range*.46;
  const traffic=f.contacts.map(ship=>({...ship,range:norm(sub(ship.position,f.position))})).sort((a,b)=>a.range-b.range);
  // The pilot reads the way left to the ground, never to the core of the world.
  return {system,target,station,traffic,range,surface:Math.max(0,range-(station?0:target.radius)),speed,relativeVelocity,canDock,
    bearing:Math.atan2(across,along),pitch:Math.atan2(dot(delta,f.up),Math.hypot(across,along)),
    progress:leg?.back?1-t:t,cost:leg?.cost??plan.cost,eta:leg?(leg.back?leg.elapsed:leg.duration-leg.elapsed):plan.duration,
    returning:leg?.back??false};
}

function reject(f:StarFlight,msg:string){f.warning=msg;return false;}
function cancel(f:StarFlight){
  f.mode='coast';f.leg=null;f.warning='Saut interrompu';
}
function anchorAt(f:StarFlight,s:StarSystem,target:StarNode){
  if(f.anchor===target.id)return;
  f.position=sub(f.position,starScene(f).relative(target.id));
  f.anchor=target.id;
  f.gate=gateFor(s,target,f.time);
  f.hold=target.kind==='station'?0:gateDistance(target,f.skiff);
  f.contacts=localTraffic(f,s);
}
// A moon and its station can line up behind a planet. Before spending a leg
// on a blocked chord, try a bounded set of alternative departure directions.
// The swept in-flight guard still has final authority after steering or drift.
function clearBridge(f:StarFlight,k:Bridge,end:Vec3,duration:number){
  const {system,relative}=starScene(f),later=starScene(f,f.time+duration);
  const obstacles=[...system.suns,...system.bodies.filter(b=>b.kind!=='asteroid-belt'&&b.kind!=='anomaly')]
    .map(b=>{
      const p=relative(b.id),drift=b.id===k.source?0:norm(sub(later.relative(b.id),p));
      const radius=guard(f.skiff,b.radius*('color' in b?1.21:1))+drift;
      return {p,r2:radius*radius};
    });
  function clear(a:Vec3,b:Vec3){
    const ab=sub(b,a),d=dot(ab,ab);
    for(const {p,r2} of obstacles){
      const delta=sub(p,a);
      const closest=add(delta,ab,-clamp(dot(delta,ab)/(d||1),0,1));
      if(dot(closest,closest)<r2)return false;
    }
    return true;
  }
  function passes(side:Vec3,arrival:Vec3){
    const lift=add(f.position,side),turn=add(end,arrival);
    return clear(f.position,lift)&&clear(lift,turn)&&clear(turn,end);
  }
  if(passes(k.side,k.arrival))return;
  const axis=unit(f.position),side=unit(k.side),normal=unit(cross(axis,side));
  const span=norm(k.side),arrival=norm(k.arrival);
  const expanded=clamp(norm(f.position)*.1,span,1.8e10);
  for(const length of [span,expanded]){
    for(let i=0;i<16;i++){
      const v=rotate(side,normal,(i+1)*Math.PI/8);
      const lift=mul(v,length);
      for(const approach of [k.arrival,mul(v,arrival)]){
        if(passes(lift,approach)){
          k.side=lift;k.arrival=approach;
          return;
        }
      }
    }
  }
}
const {pulse:drive}=driveTuning;
/** Where the great drive lets go: far enough out to see the whole world, near enough to fly down to it. */
const exitDistance=(b:StarNode,skiff:boolean)=>gateDistance(b,skiff)*drive.exit;
/** The body that stops the drive: close, and ahead of the course. */
function massAhead(f:StarFlight,course:Vec3){
  const {system,relative}=starScene(f);
  for(const b of system.bodies){
    const p=sub(relative(b.id),f.position),d=norm(p);
    if(d<exitDistance(b,f.skiff)&&dot(p,course)>d*Math.sqrt(Math.max(0,1-(1.25*b.radius/d)**2)))return b;
  }
  return null;
}
/** Leaves the great drive at the speed of a cruise, in the frame of the world that is near. */
function dropOut(f:StarFlight,to:StarNode|null){
  f.mode='coast';f.velocity=mul(f.forward,driveTuning.cruise);
  if(!to)return;
  const {system}=starScene(f);
  f.target=to.id;anchorAt(f,system,to);
  f.velocity=mul(f.forward,driveTuning.cruise);
  if(f.hold>0&&norm(f.position)>1){f.gate=unit(f.position);f.contacts=localTraffic(f,system);}
  f.warning='Approche · '+to.name;
}
/** Off by default. A pilot requests a local jump and still chooses when
 * to descend. Braking or a second tap interrupts the jump at the real
 * position above the body. Manual thrust releases synchronous flight. */
export function zenithJump(f:StarFlight,site:ExoPoint,heading:number){
  const b=starLanding(f);
  if(!b||f.mode==='boost'||!finite(site.lat,-90,90)||!finite(site.lon,-180,180)||
    !Number.isFinite(heading)||norm(f.position)<guard(f.skiff,b.radius))return false;
  if(f.charge<ARC_COST)return reject(f,'Survol · '+ARC_COST+' % requis');
  const duration=arcSeconds(f.skiff);
  const {normal,toward}=zenith(b,site,f.time+duration,heading);
  const leg={bridge:null,from:f.position,to:mul(normal,f.hold),offset:V(),arc:toward,
    elapsed:0,duration,back:false,cost:ARC_COST};
  const {forward,up}=arcFrame(leg,0);
  delete f.synchronous;
  f.charge-=ARC_COST;f.mode='jump';f.leg=leg;f.velocity=V();
  f.forward=forward;f.up=up;f.warning='';
  return true;
}

export function starCommand(f:StarFlight,action:StarAction):boolean{
  f.warning='';
  if(f.mode==='docked'){
    if(action!=='dock')return reject(f,'Libérez les attaches du quai');
    f.mode='coast';f.velocity=mul(unit(f.position),15);
    return true;
  }
  if(f.leg&&f.mode==='transit'){
    if(action!=='return'&&action!=='brake'&&action!=='jump')return reject(f,'Transit en cours');
    f.leg.back=!f.leg.back;
    return true;
  }
  if(f.leg){
    if(action==='dock')return reject(f,'Saut en cours');
    cancel(f);
    if(action==='jump')return true;
  }
  if(action==='boost'){
    if(f.mode==='boost'){dropOut(f,null);return true;}
    if(f.charge<drive.least)return reject(f,'Recharge requise');
    if(massAhead(f,f.forward))return reject(f,'Masse trop proche · Écartez le nez');
    delete f.synchronous;
    f.mode='boost';return true;
  }
  if(f.mode==='boost')dropOut(f,null);
  if(action==='brake'){delete f.synchronous;f.mode='brake';return true;}
  if(action==='return'){
    if(f.charge<STAR_RETURN_COST)return reject(f,'Retour · 14 % requis');
    delete f.synchronous;
    f.charge-=STAR_RETURN_COST;f.mode='transit';
    const duration=f.skiff?7:6;
    // The solar point is kept by the caller. The local departure corridor
    // starts in place and leaves on the outward side of the current anchor.
    const exit=norm(f.position)>0?unit(f.position):f.gate;
    f.leg={bridge:null,from:add(f.position,exit,80000),to:f.position,offset:V(),elapsed:duration,duration,
      back:true,cost:STAR_RETURN_COST};
    return true;
  }
  const info=starInfo(f),{target,system}=info;
  if(action==='dock'){
    if(!info.canDock)return reject(f,'Visez la station à moins de '+closeEnough(f.skiff)+' m · 35 m/s maximum');
    f.velocity=V();f.mode='docked';f.warning='Arrimé · '+target.name;
    return true;
  }
  if(action!=='jump')return false;
  const distance=gateDistance(target,f.skiff);
  if(info.range<distance+100)return reject(f,'À proximité · utilisez la poussée locale');
  if(f.charge<info.cost)return reject(f,'Saut · '+info.cost+' % requis');
  delete f.synchronous;
  const source=f.anchor,start=f.position;
  anchorAt(f,system,target);
  let bridge:Bridge|null=null;
  if(source!==target.id){
    const from=node(system,source);
    const origin=starScene(f).relative(source);
    // Leave the moving departure sphere on its open side before making
    // the long crossing. Lift normal to the line of flight so the path
    // cannot skim back through a port on the far side of the hull.
    const axis=unit(f.position);
    let tangent=cross(axis,cross(start,axis));
    if(norm(tangent)<.001)tangent=aim(axis,up);
    const span=Math.max(from.radius*3.1,Math.min(info.range*.08,8e8));
    let arrival=V();
    if(target.parentId){
      const host=node(system,target.parentId);
      const parent=starScene(f).relative(host.id);
      const normal=cross(axis,cross(parent,axis));
      arrival=mul(norm(normal)<.01?aim(axis,up):unit(normal),-3.1*host.radius);
    }
    bridge={source,origin,side:mul(unit(tangent),span),arrival};
  }
  const to=mul(unit(f.position),distance);
  if(bridge)clearBridge(f,bridge,to,info.eta);
  if(f.hold>0){
    // Patrols follow the actual approach hemisphere, not the default gate.
    f.gate=unit(to);
    f.contacts=localTraffic(f,system);
  }
  f.forward=mul(unit(f.position),-1);f.up=aim(f.forward,f.up);
  f.charge-=info.cost;f.mode='jump';
  f.leg={bridge,from:f.position,to,offset:V(),elapsed:0,duration:info.eta,back:false,cost:info.cost};
  return true;
}

// Earliest relative contact including moving orbits. A fraction is compared
// along the step, never only at its endpoints, even at interplanetary speeds.
function contact(f:StarFlight,p:Vec3,dt:number){
  const a=starScene(f),b=starScene(f,f.time+dt);
  let first=Infinity,impact:Vec3|undefined,label='';
  function test(origin:Vec3,end:Vec3,r:number,name:string){
    const from=sub(f.position,origin),to=sub(p,end),delta=sub(to,from);
    const square=dot(delta,delta);
    if(!square)return;
    const projection=-dot(from,delta)/square;
    if(projection<=0)return;
    const tangent=add(from,delta,projection),gap=r*r-dot(tangent,tangent);
    if(gap<0)return;
    const fraction=Math.max(0,projection-Math.sqrt(gap/square));
    if(fraction>1||fraction>=first)return;
    const hit=add(from,delta,fraction);
    impact=add(end,norm(hit)>0?unit(hit):f.gate,r+1);first=fraction;label=name;
  }
  for(const body of a.system.bodies){
    if(body.kind==='anomaly'||body.kind==='asteroid-belt')continue;
    test(a.relative(body.id),b.relative(body.id),guard(f.skiff,body.radius),body.name);
  }
  for(const star of a.system.suns)
    test(a.relative(star.id),b.relative(star.id),star.radius*1.2,star.name);
  if(!f.leg&&norm(sub(f.position,p))>.0001){
    for(const ship of f.contacts)test(ship.position,add(ship.position,ship.velocity,dt),
      shipRadius(ship.role)+(f.skiff?20:230),ship.label);
  }
  if(impact){
    delete f.origin;delete f.synchronous;
    f.leg=null;f.mode='coast';f.velocity=V();f.warning='Garde de sécurité · '+label;
    return impact;
  }
  return p;
}
function fly(f:StarFlight,c:Controls,dt:number){
  const before=f.velocity;
  if(f.synchronous){
    if(c.forward||c.right||c.lift||c.sprint||c.duel)delete f.synchronous;
    else{
      f.charge=Math.min(100,f.charge+dt*2.5);
      return synchronousStep(f,node(starSystem(f.systemId)!,f.anchor),dt);
    }
  }
  if(f.mode==='boost'){
    const {system,relative}=starScene(f);
    // A small body left astern does not hold the drive back.
    const nearest=Math.min(...system.bodies.map(b=>{
      const p=sub(relative(b.id),f.position);
      return b.radius<2e5&&dot(p,f.forward)<0?Infinity:norm(p)-b.radius;
    }),
      ...system.suns.map(s=>norm(sub(f.position,relative(s.id)))-s.radius*1.6));
    f.velocity=mul(f.forward,pulseSpeed(dot(before,f.forward),nearest,dt));
    f.charge=Math.max(0,f.charge-dt*drive.cost);
    const mass=massAhead(f,f.forward);
    if(mass){dropOut(f,mass);return add(f.position,f.velocity,dt);}
    if(!f.charge||nearest<=0){dropOut(f,null);f.warning=f.charge?'Étoile trop proche':'Énergie épuisée · Recharge';}
  }else{
    f.charge=Math.min(100,f.charge+dt*(f.mode==='docked'?10:2.5));
    if(f.mode==='docked'){
      const direction=unit(f.position);
      const n=berth(f.skiff)+(norm(f.position)-berth(f.skiff))*Math.exp(-1.25*dt);
      return mul(direction,n);
    }
    if(f.mode==='brake'){
      f.velocity=mul(before,Math.exp(-dt*3));
      if(norm(f.velocity)<.15){f.velocity=V();f.mode='coast';}
    }else if(!c.duel)f.velocity=cruiseVelocity(before,f.forward,f.up,c,dt);
    else{
      const demand=add(add(mul(f.forward,c.forward),cross(f.forward,f.up),c.right),f.up,c.lift);
      f.velocity=limit(add(before,limit(demand,1),dt*(f.skiff?65:32)*(c.sprint?9:1)),40000000);
    }
  }
  return add(f.position,add(before,f.velocity),dt*.5);
}
function course(f:StarFlight,L:Leg,t:number,time:number){
  const u=t*t*(3-2*t);
  if(L.arc)return arcPosition({from:L.from,to:L.to,arc:L.arc},t);
  if(!L.bridge)return add(L.from,sub(L.to,L.from),u);
  const {source,origin,side,arrival}=L.bridge;
  const drift=sub(starScene(f,time).relative(source),origin);
  const start=add(L.from,drift);
  if(t<.16){
    const w=t/.16;
    return add(start,side,w*w*(3-2*w));
  }
  const approach=norm(arrival)>0?.84:1;
  if(t>approach){
    const w=(1-t)/.16;
    return add(L.to,arrival,w*w*(3-2*w));
  }
  const w=(t-.16)/(approach-.16),across=w*w*(3-2*w),end=add(L.to,arrival);
  return add(end,sub(add(start,side),end),1-across);
}
function capture(f:StarFlight){
  // A hand-flown approach must be able to dock as well. Near its goal the ship joins the frame that
  // moves with it: a speed already matched is kept as it is, otherwise the pilot keeps the helm speed.
  const {system,relative}=starScene(f),target=node(system,f.target);
  const offset=relative(target.id);
  if(norm(sub(f.position,offset))>=gateDistance(target,f.skiff)*1.45)return;
  const matched=sub(f.velocity,sub(starScene(f,f.time+1).relative(target.id),offset));
  if(norm(matched)<norm(f.velocity))f.velocity=limit(matched,40000000);
  anchorAt(f,system,target);
  if(f.hold>0&&norm(f.position)>1){
    f.gate=unit(f.position);f.contacts=localTraffic(f,system);
  }
}
function tick(f:StarFlight,c:Controls,dt:number){
  if(!f.leg&&f.mode!=='boost'&&f.target!==f.anchor)capture(f);
  const steer=f.skiff?.86:.6,L=f.leg;
  starLook(f,c.yaw*steer*dt,c.pitch*steer*dt,(c.roll??0)*steer*dt);
  if(f.mode==='boost'){
    const turn=homing(f.forward,f.up,sub(starScene(f).relative(f.target),f.position),c,dt);
    if(turn)starLook(f,turn.yaw,turn.pitch);
  }
  let p:Vec3;
  if(L){
    const smooth=(t:number)=>t*t*(3-2*t);
    const previous=L.elapsed/L.duration,old=smooth(previous);
    L.elapsed=clamp(L.elapsed+(L.back?-dt:dt),0,L.duration);
    if(L.duration-L.elapsed<1e-9)L.elapsed=L.duration;
    if(L.elapsed<1e-9)L.elapsed=0;
    const u=smooth(L.elapsed/L.duration),axis=sub(L.to,L.from);
    const trim=add(add(mul(cross(f.forward,f.up),c.right),f.up,c.lift),f.forward,c.forward);
    L.offset=add(L.offset,limit(trim,1),dt*(c.sprint?145:62));
    if(L.arc)carryLook(f,{from:L.from,to:L.to,arc:L.arc},previous,L.elapsed/L.duration);
    else if(f.mode==='jump')L.offset=add(L.offset,sub(f.forward,unit(axis)),norm(axis)*(u-old));
    p=add(course(f,L,L.elapsed/L.duration,f.time+dt),L.offset);
  }else p=fly(f,c,dt);
  f.position=f.mode==='docked'||L?.back?p:contact(f,p,dt);
  f.time+=dt;
  stepTraffic(f,dt);
  if(f.leg&&L){
    if(L.back&&!L.elapsed){
      if(!f.origin)return 'solar';
      // Re-enter the moving frame at the original offset. Neither active
      // time nor energy is rewound when the pilot reverses a crossing.
      const {origin,time,charge}=f;
      delete f.origin;
      Object.assign(f,origin,{time,charge,warning:'Retour · '+starSystem(origin.systemId)!.name});
      return;
    }
    if(!L.back&&L.elapsed===L.duration){
      delete f.origin;
      f.mode='coast';f.leg=null;f.velocity=V();
      if(L.arc){
        f.synchronous=true;
        f.warning='Survol synchrone · N pour descendre';
        return;
      }
      const info=starInfo(f);
      f.warning=info.range<gateDistance(info.target,f.skiff)*1.5?'Arrivée · '+info.target.name:'Sortie hors trajectoire';
    }
  }
}
export function stepStarflight(f:StarFlight,c:Controls,seconds:number):'solar'|undefined{
  if(!Number.isFinite(seconds)||seconds<=0)return;
  for(let elapsed=0;elapsed<seconds-1e-9;){
    const L=f.leg;
    const dt=Math.min(.05,seconds-elapsed,L?(L.back?L.elapsed:L.duration-L.elapsed):Infinity);
    if(tick(f,c,dt)==='solar')return 'solar';
    elapsed+=dt;
  }
}

const finite=(v:number,lo:number,hi:number)=>Number.isFinite(v)&&v>=lo&&v<=hi;
const keys=(obj:unknown,n:number)=>!!obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===n;
function vector(v:Vec3,max=2e16){
  return keys(v,3)&&[v.x,v.y,v.z].every(Number.isFinite)&&norm(v)<=max;
}
const versor=(v:Vec3)=>vector(v,1.000001)&&norm(v)>.999999;
export function validStarFlight(value:unknown):value is StarFlight{
  const f=value as StarFlight;
  if(!keys(f,(f?.origin===undefined?17:18)+(f?.synchronous===undefined?0:1))||f.version!==STAR_MODEL||!finite(f.time,0,1.01e11)||
    typeof f.skiff!=='boolean'||typeof f.warning!=='string'||f.warning.length>=100||
    !finite(f.charge,0,100)||!vector(f.position)||!vector(f.velocity,f.mode==='boost'?drive.cap*1.001:40000001)||
    !versor(f.gate)||!versor(f.forward)||!versor(f.up)||Math.abs(dot(f.forward,f.up))>1e-6)return false;
  const s=starSystem(f.systemId);
  if(!s||!node(s,f.anchor)||!node(s,f.target))return false;
  if(f.origin!==undefined){
    const source=f.origin;
    if(!source||source.origin!==undefined||f.mode!=='transit'||!validStarFlight(source)||
      source.leg||source.mode==='docked'||source.skiff!==f.skiff||source.systemId===f.systemId||
      f.time<source.time||f.anchor!==s.entry||f.target!==s.entry||f.leg?.cost!==starEntryCost(f.skiff)||
      Math.abs(f.charge+f.leg.cost-source.charge)>1e-6)return false;
  }
  const base=node(s,f.anchor);
  if(f.hold!==(base.kind==='station'?0:gateDistance(base,f.skiff)))return false;
  if(f.synchronous!==undefined&&(f.synchronous!==true||f.mode!=='coast'||!starLanding(f)||
    norm(f.velocity)>0||Math.abs(norm(f.position)-f.hold)>1800))return false;
  if(!Array.isArray(f.contacts)||f.contacts.length!==s.pilots.length||
    !f.contacts.every((c,i)=>{
      const p=s.pilots[i];
      return keys(c,6)&&c.id===p.id&&c.label===p.label&&c.role===p.role&&
        ['patrol','yield','escort','depart'].includes(c.state)&&vector(c.position,3e8)&&vector(c.velocity,160);
    }))return false;
  if(f.mode==='docked')return f.leg===null&&f.target===base.id&&base.kind==='station'&&
    norm(f.position)<=closeEnough(f.skiff)+.001&&norm(f.position)>guard(f.skiff,base.radius)&&norm(f.velocity)===0;
  if(f.mode!=='jump'&&f.mode!=='transit')return f.leg===null&&['coast','brake','boost'].includes(f.mode);
  const L=f.leg;
  if(!L||!keys(L,L.arc===undefined?8:9)||!finite(L.duration,2.7,11)||!finite(L.elapsed,0,L.duration)||
     typeof L.back!=='boolean'||!Number.isInteger(L.cost)||!finite(L.cost,7,60)||f.charge+L.cost>100.0001||
     !vector(L.from)||!vector(L.to)||!vector(L.offset,4e16))return false;
  if(f.mode==='jump'&&(L.back||f.anchor!==f.target))return false;
  if(f.mode==='transit'&&(L.duration!==(f.skiff?7:6)||
    (L.cost!==starEntryCost(f.skiff)&&L.cost!==STAR_RETURN_COST)))return false;
  if(L.arc!==undefined&&(!versor(L.arc)||L.bridge!==null||f.mode!=='jump'||L.duration!==arcSeconds(f.skiff)||
    (base.kind!=='planet'&&base.kind!=='moon')||L.cost!==ARC_COST||norm(f.velocity)!==0||
    norm(L.from)<guard(f.skiff,base.radius)||norm(L.from)>base.radius*3||
    Math.abs(norm(L.to)-f.hold)>.001||Math.abs(dot(unit(L.to),L.arc))>1e-8||norm(L.offset)>146*L.elapsed+.001))return false;
  const k=L.bridge;
  if(k!==null&&(!k||!keys(k,4)||f.mode!=='jump'||!node(s,k.source)||
    !vector(k.origin,5e12)||!vector(k.side,1.81e10)||!vector(k.arrival,1e9)))return false;
  const expected=add(course(f,L,L.elapsed/L.duration,f.time),L.offset);
  return norm(sub(expected,f.position))<.1;
}

/** In the co-moving orbital frame, radius is measured from the centre.
 * The surface pilot owns the final approach and its vehicle restrictions. */
export function starLanding(f:StarFlight):StarNode|null{
  if(f.leg||f.mode==='docked'||f.anchor!==f.target)return null;
  const s=starSystem(f.systemId),b=s&&node(s,f.anchor);
  if(!b||(b.kind!=='planet'&&b.kind!=='moon'))return null;
  const range=norm(f.position);
  return range>=b.radius&&range<=b.radius*3?b:null;
}
