import {tickService,validService,type Ward,type Yard} from './shipService';
import {clanDeck,clanRoom,type Hatch} from './clanDeck';
import type {SpeeState} from './simulation';
import type {SpaceLog} from './space';

export const fabricationSeconds=14;
export type ShipLife=Hatch&{
  // Pressure is relative to that of the deck. A job consumes its plate at
  // dispatch. Only completion increments the shelf, once per assignment.
  job:number|null; patches:number; seal:boolean; repairs:number;
  recovered?:number;flanks?:number;panels?:number;
  aligned?:number;gravity?:1|0.38|0;
  yard?:Yard;ward?:Ward;
  crew?:{enabled:boolean;started:number|null;deliveries:number;fatigue:number};
};
export function newLife():ShipLife{
  return {pressure:1,cycle:null,job:null,patches:0,seal:false,repairs:0};
}

// A tested pair of service sockets can feed an auxiliary bottle on the
// next exit. Never refill a suit by unclipping and reattaching its rail.
export function fullSuit(h:ShipLife){
  const mask=h.flanks??0;
  return 150+15*Number((mask&3)===3)+15*Number((mask&12)===12);
}
export function inChamber(s:SpeeState){
  const {x,z}=s.player,{plant,service,body}=clanDeck;
  return x>plant.divider+body+plant.seal&&x<plant.outer-body-plant.seal&&
    z>=service.front+body&&z<=service.back-body;
}
export function wingGravity(s:SpeeState){
  const {x,z}=s.player,{service}=clanDeck;
  return s.phase==='hangar'&&!s.hullWalk&&Math.abs(x)>service.entrance&&
    z>service.front&&z<service.back&&clanRoom(x,z)!=='vivarium'&&clanRoom(x,z)!=='lock'&&clanRoom(x,z)!=='caisson'?
    s.shipLife?.gravity:undefined;
}
export function deckHeightValid(s:SpeeState,floor:number){
  const y=s.player.y;
  if(wingGravity(s)===undefined)return Math.abs(floor-y)<=.01;
  return y>=0&&y<=1.35&&Math.abs(s.vertical)<=5.1;
}
export const jobDuration=(h:ShipLife)=>h.aligned===7?10:fabricationSeconds;
export const deliverySeconds=8;
export function dutyText(h:ShipLife,t:number){
  const c=h.crew;
  if(!c?.enabled)return 'Intendance manuelle';
  if(c.started!==null)return 'Transfert en cours · '+Math.ceil(deliverySeconds-(t-c.started))+' s';
  if(c.fatigue>0)return 'Repos · '+Math.ceil(c.fatigue)+' s';
  return 'Intendance en veille';
}
function tickDuty(s:SpeeState,h:ShipLife,dt:number){
  const c=h.crew,w=s.watch;
  if(!c||!w)return;
  c.fatigue=Math.max(0,c.fatigue-dt);
  if(!c.enabled||c.fatigue>0)return;
  const cargo=s.space?.charts?.exchange?.hold;
  // A transfer is committed only on delivery. The pilot can still use
  // the inventory while the quartermaster is walking.
  const item=cargo&&(['plate','aid','cell'] as const).find(k=>cargo[k]>0&&w.bins[k]<(k==='plate'?2:1));
  const manufacture=h.patches===0&&h.job===null&&w.bins.plate>1;
  if(c.started===null){
    if(item||manufacture)c.started=s.time;
    return;
  }
  if(s.time-c.started<deliverySeconds)return;
  c.started=null;
  if(item&&cargo){cargo[item]--;w.bins[item]++;}
  else if(manufacture){w.bins.plate--;h.job=s.time;}
  else return;
  c.deliveries++;
  c.fatigue=c.deliveries%3===0?36:4;
}
export function validLife(s:SpeeState){
  const h=s.shipLife;
  if(!h||typeof h!=='object'||Array.isArray(h)||Object.keys(h).some(k=>!['pressure','cycle','job','patches','seal','repairs','aligned','gravity','crew','recovered','flanks','panels','yard','ward'].includes(k))||
    !validService(h,s.time)||
    h.recovered!==undefined&&(!Number.isInteger(h.recovered)||h.recovered<1||h.recovered>3||!h.seal)||
    h.panels!==undefined&&(!Number.isInteger(h.panels)||h.panels<1||h.panels>127||!h.seal)||
    h.flanks!==undefined&&(!Number.isInteger(h.flanks)||h.flanks<1||h.flanks>15||!h.seal)||
    h.gravity!==undefined&&![0,.38,1].includes(h.gravity)||
    h.aligned!==undefined&&(!Number.isInteger(h.aligned)||h.aligned<0||h.aligned>7||!h.seal)||
    h.crew!==undefined&&(!s.watch||!h.crew||typeof h.crew!=='object'||Array.isArray(h.crew)||Object.keys(h.crew).length!==4||
      typeof h.crew.enabled!=='boolean'||!Number.isFinite(h.crew.fatigue)||h.crew.fatigue<0||h.crew.fatigue>36||
      !Number.isSafeInteger(h.crew.deliveries)||h.crew.deliveries<0||
      h.crew.started!==null&&(!h.crew.enabled||h.crew.fatigue!==0||!Number.isFinite(h.crew.started)||h.crew.started<0||h.crew.started>s.time||s.time-h.crew.started>=deliverySeconds))||
    !Number.isFinite(h.pressure)||h.pressure<0||h.pressure>1||
    !(h.cycle===null||h.cycle==='vent'||h.cycle==='fill')||
    !Number.isInteger(h.patches)||h.patches<0||h.patches>3||
    h.job!==null&&(!Number.isFinite(h.job)||h.job<0||h.job>s.time||s.time-h.job>=jobDuration(h)||h.patches>=3)||
    typeof h.seal!=='boolean'||!Number.isSafeInteger(h.repairs)||h.repairs<0)return false;
  const {x,z}=s.player,room=clanRoom(x,z);
  if(h.cycle)return s.phase==='hangar'&&inChamber(s)&&s.mask&&
    (h.cycle==='vent'?h.pressure>0:h.pressure<1);
  if(h.pressure===0)return s.phase==='hangar'&&s.mask&&(room==='lock'||room==='caisson');
  return h.pressure===1&&(s.phase!=='hangar'||room!=='caisson');
}
export function tickLife(s:SpeeState,dt:number){
  const h=s.shipLife;
  if(!h)return;
  tickDuty(s,h,dt);
  tickService(s,h,dt);
  if(h.job!==null&&s.time-h.job>=jobDuration(h)){
    h.job=null;h.patches++;
  }
  if(h.cycle){
    const target=h.cycle==='vent'?0:1;
    h.pressure=Math.max(0,Math.min(1,h.pressure+(target?dt:-dt)/(clanDeck.plant.cycle-(target&&h.seal?2:0))));
    if(Math.abs(target-h.pressure)<1e-8){h.pressure=target;h.cycle=null;}
  }
}

// The helm can be vacated on a committed jump or during a quiet drift.
// A shuttle, a live survey, an approach or a sustained drive needs its pilot.
export function crewCanFly(log?:SpaceLog){
  return !!log?.free&&!log.skiff&&!log.voyage?.skiff&&!log.interstellar?.skiff&&!log.berth&&!log.survey&&!log.exo&&!log.interior&&!log.boarding&&
    !log.boost&&!log.pulse&&(log.order==='manual'||log.order==='brake')&&
    log.interstellar?.mode!=='docked'&&log.interstellar?.mode!=='boost'&&log.voyage?.mode!=='boost';
}
export const servicePower=(log:SpaceLog)=>log.interstellar??log.voyage;
export function availableCharge(log?:SpaceLog){
  return log?servicePower(log)?.charge??log.reserve??100:100;
}
export function addCharge(log:SpaceLog){
  const craft=servicePower(log);
  if(craft)craft.charge+=25;
  else log.reserve=(log.reserve??0)+25;
}
export function routing(s:SpeeState){
  if(!s.underway||!s.space)return;
  const {interstellar:f,voyage:v}=s.space;
  if(f?.leg)return 'Transit · '+Math.ceil(f.leg.duration-f.leg.elapsed)+' s';
  if(v?.jump)return 'Saut solaire en cours';
  return f?'Système atteint · veille de vol':v?'Trajectoire solaire · veille de vol':'Vol local · veille de vol';
}
