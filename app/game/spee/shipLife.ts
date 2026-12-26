import {clanDeck,clanRoom,type Hatch} from './clanDeck';
import type {SpeeState} from './simulation';
import type {SpaceLog} from './space';

export const fabricationSeconds=14;
export type ShipLife=Hatch&{
  // Pressure is relative to that of the deck. A job consumes its plate at
  // dispatch. Only completion increments the shelf, once per assignment.
  job:number|null; patches:number; seal:boolean; repairs:number;
};
export function newLife():ShipLife{
  return {pressure:1,cycle:null,job:null,patches:0,seal:false,repairs:0};
}

export function inChamber(s:SpeeState){
  const {x,z}=s.player,{plant,service,body}=clanDeck;
  return x>plant.divider+body+plant.seal&&x<plant.outer-body-plant.seal&&
    z>=service.front+body&&z<=service.back-body;
}
export function validLife(s:SpeeState){
  const h=s.shipLife;
  if(!h||typeof h!=='object'||Array.isArray(h)||Object.keys(h).length!==6||
    !Number.isFinite(h.pressure)||h.pressure<0||h.pressure>1||
    !(h.cycle===null||h.cycle==='vent'||h.cycle==='fill')||
    !Number.isInteger(h.patches)||h.patches<0||h.patches>3||
    h.job!==null&&(!Number.isFinite(h.job)||h.job<0||h.job>s.time||s.time-h.job>=fabricationSeconds||h.patches>=3)||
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
  if(h.job!==null&&s.time-h.job>=fabricationSeconds){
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
  return !!log?.free&&!log.skiff&&!log.voyage?.skiff&&!log.interstellar?.skiff&&!log.berth&&!log.survey&&!log.exo&&!log.interior&&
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
