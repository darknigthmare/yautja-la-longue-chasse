import {capacity,fieldKit,supplies,total,type Material} from './fieldKit';
import {openExchange,trade,type Trade} from './portMarket';
import {handleFreight,type FreightAction} from './freight';
import {seedOf} from './starCatalog';
import {starInfo,type StarFlight} from './starflight';
import type {SpaceLog} from './space';
import type {Controls} from './simulation';

type Point={x:number;z:number};
export const terminals=['market','cargo','scope','home'] as const;
export type Terminal=typeof terminals[number];
export const stops={market:'Comptoir',cargo:'Fret',scope:'Belvédère',home:'Cabine'};
export type StationAction=Terminal|FreightAction|Trade|'interact'|'back'|'guide'|'view'|'refine'|'cancel'|'collect'|
  `sell-${Material}`|`order-${Material}`;
export type StationInterior=Point&{
  version:1;system:string;station:string;yaw:number;pitch:number;third:boolean;
  time:number;motion:number;stride:number;gate:number;target:Terminal;guide:boolean;
  panel:Exclude<Terminal,'home'>|null;cart:number;direction:1|-1;
  order:Material|null;loading:number;
};
export type DeckBox=Point&{w:number;d:number;kind:'counter'|'rack'|'column'|'console'|'bench'};
export const doorZ=8.5,cartZ=4.75,cartLimit=10.4,cartStop=7.6,loadTime=2;
const width=12,end=13.45,lock=2.36,radius=.41,turn=Math.PI*2;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const finite=(v:number,lo:number,hi:number)=>Number.isFinite(v)&&v>=lo&&v<=hi;
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle));
const box=(x:number,z:number,w:number,d:number,kind:DeckBox['kind']):DeckBox=>({x,z,w,d,kind});
export const deckObjects:DeckBox[]=[box(0,-12.1,4.6,1.04,'console')];
for(const side of [-1,1]){
  deckObjects.push(box(7.6*side,-1.62,5.25,1.58,'counter'),box(side*10.86,-4.55,1.52,3.8,'rack'),
    box(4.5*side,-5.15,.85,.85,'column'),box(10.6*side,7,2.4,.95,'rack'),
    box(6.7*side,-10.65,4.42,.92,'bench'),box(4.54*side,7.36,.71,.71,'column'));
}
export const deckElevation=(z:number)=>clamp((-7-z)*.32,0,.8);
export const cargoSide=(s:StationInterior)=>seedOf(s.station)%2===0?1:-1;
export function stopPosition(s:StationInterior,key:Terminal):Point{
  switch(key){
    case 'market':return {x:-cargoSide(s)*7.6,z:.36};
    case 'cargo':return {x:cargoSide(s)*7.6,z:2.86};
    case 'scope':return {x:0,z:-10.46};
    case 'home':return {x:0,z:12.07};
  }
}
function nearestBox(x:number,z:number,b:Point&{w:number;d:number},r:number){
  const u=Math.max(0,Math.abs(b.x-x)-b.w/2),v=Math.max(0,Math.abs(b.z-z)-b.d/2);
  return u*u+v*v<r*r;
}
function fixed(x:number,z:number,r=radius){
  if(Math.abs(x)>width-r||Math.abs(z)>end-r)return true;
  if(Math.abs(x)>lock-r&&z>doorZ-.16-r)return true;
  return deckObjects.some(b=>nearestBox(x,z,b,r));
}
function cartHits(cart:number,x:number,z:number,r=radius){
  return nearestBox(x,z,{x:cart,z:cartZ,w:2.18,d:1.26},r);
}
function gateHits(gate:number,x:number,z:number,r=radius){
  return Math.abs(z-doorZ)<.16+r&&Math.abs(x)+r>gate*lock;
}
export function stationBlocked(s:StationInterior,x:number,z:number,r=radius){
  return fixed(x,z,r)||gateHits(s.gate,x,z,r)||cartHits(s.cart,x,z,r);
}
export function nearService(s:StationInterior):Terminal|null{
  if(Math.abs(s.z-cartZ)<1.2)return null;
  for(const key of terminals){
    const p=stopPosition(s,key);
    if(dist(s,p)<=(key==='home'?1.24:1.68)&&!blockedSegment(s,p,.1))return key;
  }
  return null;
}
export function cartPhase(s:StationInterior){
  if(!s.order)return 'traffic';
  if(s.loading<loadTime)return s.loading?'loading':'approach';
  return s.cart===cargoSide(s)*cartStop?'ready':'delivery';
}
const desk=(f:StarFlight|undefined,s:StationInterior)=>!!f&&f.mode==='docked'&&!f.leg&&
  f.systemId===s.system&&f.target===s.station&&f.target===f.anchor;
export function enterStation(log:SpaceLog){
  const f=log.interstellar;
  if(log.interior||!f||f.mode!=='docked'||f.leg||f.target!==f.anchor||!starInfo(f).station)return false;
  log.interior={version:1,station:f.target,system:f.systemId,x:0,z:12.07,yaw:0,pitch:-.075,
    time:0,third:false,stride:0,motion:0,gate:0,target:'market',panel:null,guide:false,
    cart:-9.2,direction:1,order:null,loading:0};
  return true;
}
const fields=['x','z','version','station','system','yaw','pitch','time','third','stride','motion','gate',
  'target','panel','guide','cart','direction','order','loading'];
export function validStationInterior(value:unknown,flight?:StarFlight):value is StationInterior{
  const s=value as StationInterior;
  if(!s||typeof s!=='object'||Array.isArray(s)||Object.keys(s).length!==fields.length||
     !fields.every(k=>Object.hasOwn(s,k))||s.version!==1||!desk(flight,s)||
     typeof s.guide!=='boolean'||typeof s.third!=='boolean'||!terminals.includes(s.target)||
     !finite(s.time,0,1e10)||!finite(s.stride,0,turn)||!finite(s.motion,0,7)||
     !finite(s.yaw,-Math.PI,Math.PI)||!finite(s.pitch,-1.3,1.3)||!finite(s.gate,0,1)||
     !finite(s.x,-width,width)||!finite(s.z,-end,end)||!finite(s.cart,-cartLimit,cartLimit)||
     ![1,-1].includes(s.direction)||!finite(s.loading,0,loadTime)||
     s.order===null&&s.loading!==0||s.order!==null&&!supplies.includes(s.order)||
     s.panel!==null&&(s.guide||s.panel!==nearService(s)||!['market','cargo','scope'].includes(s.panel))||
     stationBlocked(s,s.x,s.z))return false;
  const x=s.cart*cargoSide(s);
  if(s.loading>0&&(s.loading<loadTime?x!==cartLimit:x<cartStop))return false;
  try{return !!starInfo(flight!).station;}catch{return false;}
}

// Build a route from walkable line segments. The closed lock and the moving
// loader are handled in real time. Routes are disposable, even across a save.
function blockedSegment(a:Point,b:Point,r=radius+.02){
  const length=dist(a,b),steps=Math.ceil(length/.16);
  for(let i=1;i<=steps;i++){
    const margin=Math.min(.012,i/steps*length*.05);
    if(fixed(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps,r+margin))return true;
  }
  return false;
}
const junctions:Point[]=[{x:0,z:7},{x:0,z:9.55},{x:0,z:3},{x:0,z:-7}];
for(const side of [-1,1])for(const x of [3.2,7.6,11.06]){
  for(const z of [-12.24,-9.25,-7.2,-3.36,.5,2.95,6.12,7.5]){
    if(!fixed(x*side,z,.47))junctions.push({x:x*side,z});
  }
}
const routes=new WeakMap<StationInterior,Point[]>();
function walk(start:Point,end:Point){
  const open=[{p:start,path:[] as Point[]}],seen=new Set<Point>();
  for(const node of open){
    if(!blockedSegment(node.p,end,radius))return [...node.path,end];
    const next=junctions.filter(p=>!seen.has(p)&&(p.z-cartZ)*(end.z-cartZ)>0&&
      !blockedSegment(node.p,p,radius));
    next.sort((a,b)=>dist(a,end)-dist(b,end));
    for(const p of next){seen.add(p);open.push({p,path:[...node.path,p]});}
  }
  return [];
}
// Cross the freight lane perpendicularly so a yielding cart can never pin
// the guide against a wall. A pedestrian already on the tracks exits first.
function path(s:StationInterior){
  const end=stopPosition(s,s.target);
  const midCrossing=Math.abs(s.x)<.01&&Math.abs(s.z-cartZ)<1.17&&Math.abs(s.x-s.cart)>1.52;
  const side=(midCrossing?end.z:s.z)>cartZ?1:-1;
  const start=Math.abs(s.z-cartZ)<1.24?{x:s.x,z:cartZ+side*1.24}:s;
  const exit:Point[]=start===s?[]:[start];
  if(side*(end.z-cartZ)>0)return [...exit,...walk(start,end)];
  const wait={x:0,z:cartZ+side*1.24},cross={x:0,z:cartZ-side*1.24};
  return [...exit,...walk(start,wait),cross,...walk(cross,end)];
}
export function stationLook(s:StationInterior,yaw:number,pitch:number){
  if(s.panel||!Number.isFinite(yaw)||!Number.isFinite(pitch))return;
  s.yaw=wrap(s.yaw+yaw);s.pitch=clamp(s.pitch+pitch,-1.3,1.3);
}
function guide(s:StationInterior,target:Terminal){
  s.panel=null;s.target=target;s.guide=true;routes.delete(s);
}
export function stationAction(log:SpaceLog,action:StationAction,time=0){
  const s=log.interior;
  if(!s||!desk(log.interstellar,s))return false;
  if(action==='view'){s.third=!s.third;return true;}
  if(action==='back'){s.guide=false;s.panel=null;return true;}
  if(action==='guide'){
    if(s.guide)s.guide=false;
    else guide(s,nearService(s)===s.target?terminals[(terminals.indexOf(s.target)+1)%terminals.length]:s.target);
    return true;
  }
  if(terminals.includes(action as Terminal)){guide(s,action as Terminal);return true;}
  const near=nearService(s);
  if(action==='interact'){
    if(s.panel){s.panel=null;return true;}
    if(!near)return false;
    if(near==='home'){
      // Pending freight is a reservation only. No material is paid out or
      // debited until collected beside the loader.
      delete log.interior;
      return true;
    }
    if(near==='market')openExchange(log,time);
    s.panel=near;s.guide=false;s.motion=0;
    return true;
  }
  if(!near||near!==s.panel)return false;
  const kit=fieldKit(),state=kit.snapshot();
  if(near==='market'){
    if(action.startsWith('acquire-')||action.startsWith('deliver-'))return trade(log,action as Trade,time);
    if(action==='refine')return kit.run(undefined,{type:'refine'},state.revision).ok;
    const item=supplies.find(k=>action==='sell-'+k);
    if(item)return kit.run(undefined,{type:'sell',item},state.revision).ok;
  }
  if(near==='cargo'){
    if(action==='seal'||action==='unload'||action==='return-load')
      return !s.order&&handleFreight(log,action,time);
    if(action==='cancel'&&s.order){s.order=null;s.loading=0;return true;}
    if(action==='collect'&&s.order&&cartPhase(s)==='ready'){
      if(!kit.run(undefined,{type:'buy',item:s.order},state.revision).ok)return false;
      s.order=null;s.loading=0;return true;
    }
    const item=supplies.find(k=>action==='order-'+k);
    if(!s.order&&item&&state.ore&&state.market[item]&&total(state.bag)<capacity(state)){
      s.order=item;s.direction=cargoSide(s);return true;
    }
  }
  return false;
}
function traffic(s:StationInterior,dt:number){
  const gate=Math.abs(s.z-doorZ)<3.15&&Math.abs(s.x)<4?1:0;
  const open=clamp(gate-s.gate,-dt*1.35,dt*1.9)+s.gate;
  if(!gateHits(open,s.x,s.z))s.gate=open;
  const end=s.order?cargoSide(s)*(s.loading===loadTime?cartStop:cartLimit):s.direction*cartLimit;
  if(s.cart===end){
    if(s.order)s.loading=Math.min(loadTime,s.loading+dt);
    else s.direction=s.direction===1?-1:1;
    return;
  }
  const span=end-s.cart,limit=(s.order?3.7:2.4)*dt;
  const next=Math.abs(span)<=limit?end:s.cart+Math.sign(span)*limit;
  if(s.guide&&Math.abs(s.z-cartZ)<1.16&&Math.abs(next-s.x)<1.60&&Math.abs(next-s.x)<Math.abs(s.cart-s.x))return;
  if(!cartHits(next,s.x,s.z,.5))s.cart=next;
}
function move(s:StationInterior,c:Controls,dt:number){
  traffic(s,dt);
  s.time+=dt;
  const beforeX=s.x,beforeZ=s.z;
  if(s.panel){s.motion=0;return;}
  stationLook(s,c.yaw*dt,c.pitch*dt);
  const input=Math.hypot(c.right,c.forward);
  if(input>.01)s.guide=false;
  let angle=s.yaw+Math.atan2(c.right,c.forward);
  let length=(c.sprint?6.6:3.72)*dt*Math.min(1,input);
  if(s.guide){
    let route=routes.get(s);
    if(!route){route=path(s);routes.set(s,route);}
    while(route.length&&dist(s,route[0])<.001)route.shift();
    const p=route[0];
    if(!p){
      s.motion=0;
      const facing=s.target==='cargo'||s.target==='home'?Math.PI:0;
      const delta=wrap(facing-s.yaw);
      s.yaw=wrap(s.yaw+clamp(delta,-4.5*dt,4.5*dt));
      s.pitch+=(-.11-s.pitch)*dt*8;
      if(Math.abs(delta)<.035)s.guide=false;
      return;
    }
    angle=Math.atan2(p.x-s.x,s.z-p.z);
    const delta=wrap(angle-s.yaw);
    s.yaw=wrap(s.yaw+clamp(delta,-4.5*dt,4.5*dt));
    s.pitch+=(Math.abs(s.pitch)>.2?-.08-s.pitch:0)*dt*4;
    length=Math.abs(delta)>.72?0:Math.min(dist(s,p),4.6*dt);
  }
  const x=s.x+Math.sin(angle)*length,z=s.z-Math.cos(angle)*length;
  if(s.guide&&Math.abs(z-cartZ)<1.16&&Math.abs(s.z-cartZ)>=1.16&&Math.abs(x-s.cart)<1.61){
    s.motion=0;return;
  }
  if(!stationBlocked(s,x,z)){s.x=x;s.z=z;}
  else if(!s.guide){
    if(!stationBlocked(s,x,s.z))s.x=x;
    if(!stationBlocked(s,s.x,z))s.z=z;
  }
  const distance=Math.hypot(s.x-beforeX,s.z-beforeZ);
  s.motion=Math.min(7,distance/dt);
  s.stride=(s.stride+distance*2.15)%turn;
}
export function stepStation(log:SpaceLog,c:Controls,seconds:number){
  const s=log.interior;
  if(!s||!desk(log.interstellar,s)||!Number.isFinite(seconds)||seconds<=0||
     ![c.right,c.forward,c.yaw,c.pitch].every(Number.isFinite))return;
  const dt=Math.min(1,seconds),n=Math.ceil(dt*60);
  for(let i=0;i<n;i++)move(s,c,dt/n);
}
