import type {Controls} from './simulation';
import {flightFloor,helm,speed,stepSpace,type SpaceLog} from './space';
import {BODY,position} from './solar';
import {newStarflight,stepStarflight} from './starflight';
import {starSystem} from './starCatalog';
import {rememberSystem,sightBody} from './galaxyRoutes';
import {SOLID_IDS,profile} from './worlds';
import {stepSurvey} from './spaceSurvey';
import {bodyHelm,earthHelm,fromBody,setVoyageTarget,stepVoyage,voyageCommand,voyageInfo} from './voyage';

export type Drive='system'|'boost'|'jump'|'brake'|'local';
export function selectStar(log:SpaceLog,id:string){
  if(log.interstellar||!Object.hasOwn(BODY,id)||log.voyage&&!setVoyageTarget(log.voyage,id))return false;
  log.star=id;log.warning='';
  return true;
}
export function startVoyage(log:SpaceLog,jd:number){
  if(log.voyage)return log.voyage;
  const v=fromBody(helm(log),log.body??'earth',jd,!!log.skiff);
  v.charge=log.reserve??100;
  if(log.star)setVoyageTarget(v,log.star);
  log.voyage=v;log.order='manual';log.pulse=log.boost=false;log.warning='';
  delete log.survey;
  return v;
}
// Rebase in place, keeping the slip vector relative to the rotating surface.
// For the shuttle the carrier remains anchored in its own local frame.
export function localOrbit(log:SpaceLog,jd:number,id:string){
  const v=log.voyage;
  if(log.interstellar||!v||v.jump||id!=='earth'&&!SOLID_IDS.includes(id))return false;
  const h=id==='earth'?earthHelm(v,jd):bodyHelm(v,id,jd);
  if(!h||h.altitude>20000000||speed(h)>11500.001)return false;
  const body=id==='earth'?undefined:id;
  const floor=flightFloor(body,!!log.skiff);
  if(h.altitude<floor-.01)return false;
  h.altitude=Math.max(floor,h.altitude);
  if(body!==log.body)log.target=null;
  if(body)log.body=body;else delete log.body;
  if(log.skiff)log.skiff=h;
  else{log.carrier=h;if(body)log.carrierBody=body;else delete log.carrierBody;}
  log.reserve=v.charge;
  log.star=v.target===id?(id==='earth'?'moon':'earth'):v.target;
  log.warning=v.warning;delete log.voyage;
  return true;
}
export function drive(log:SpaceLog,action:Drive,jd:number){
  if(!log.free||log.order==='surface'||log.interstellar||log.berth)return;
  const v=log.voyage;
  if(action==='local'||action==='system'&&v){
    if(v&&!localOrbit(log,jd,voyageInfo(v,jd).nearest))
      v.warning=v.jump?'Interrompre le saut avant insertion':'Approchez un monde solide à moins de 20 000 km et freinez';
  }else if(action==='system')startVoyage(log,jd);
  else if(action==='jump'||v)voyageCommand(startVoyage(log,jd),action,jd);
  else if(action==='boost'&&!log.pulse&&(helm(log).pitch>.12||helm(log).altitude>4e6)){
    // Nose to the sky, the great drive leaves the world. Nose level, the local one runs around it.
    const v=startVoyage(log,jd);
    if(!voyageCommand(v,'boost',jd)){const refusal=v.warning;if(localOrbit(log,jd,voyageInfo(v,jd).nearest))log.warning=refusal;}
  }else if(action==='boost'){
    delete log.survey;
    log.pulse=!log.pulse;log.order='manual';log.warning='';
  }else{log.order='brake';log.boost=log.pulse=false;log.warning='';}
}
export function departSystem(log:SpaceLog,id:string,jd:number,elapsed=0){
  if(!log.free||log.berth||log.exo||log.interior||log.order==='surface'||log.voyage?.jump||!starSystem(id))return false;
  const previous=log.interstellar;
  if(previous){
    if(!log.voyage||!log.charts?.departure||previous.leg||previous.mode==='docked'||previous.systemId===id)return false;
    const next=newStarflight({...log.voyage,charge:previous.charge},id,previous.time);
    if(!next){previous.warning='Charge de saut insuffisante';return false;}
    // Keep just one reversible leg. The solar departure remains anchored
    // to the original voyage even after an arbitrary number of transfers.
    next.origin=previous;
    log.interstellar=next;
    rememberSystem(log.charts,previous.systemId);
    rememberSystem(log.charts,id);
    return true;
  }
  const local=!log.voyage;
  const v=log.voyage??fromBody(helm(log),log.body??'earth',jd,!!log.skiff);
  if(local)v.charge=log.reserve??100;
  const next=newStarflight(v,id,elapsed);
  if(!next){log.warning=v.warning||'Charge de saut insuffisante';return false;}
  const chart=log.charts??={observations:{},completed:[]};
  chart.departure={jd,local,reference:voyageInfo(v,jd).nearest};
  rememberSystem(chart,id);
  log.voyage=v;v.mode='coast';v.warning='';
  log.interstellar=next;log.order='manual';log.pulse=log.boost=false;log.warning='';
  delete log.survey;
  return true;
}
function returnToSol(log:SpaceLog,jd:number){
  const v=log.voyage!,d=log.charts?.departure;
  v.charge=log.interstellar!.charge;
  delete log.interstellar;
  if(log.charts)delete log.charts.departure;
  if(d?.local){
    log.reserve=v.charge;delete log.voyage;
    log.warning='Retour · '+BODY[log.body??'earth'].name;
  }else if(d){
    // Retain the departure offset from the world, not a stale inertial point
    // through which a planet may have travelled while the pilot was away.
    const a=position(d.reference,d.jd),b=position(d.reference,jd);
    for(const k of ['x','y','z'] as const)v.position[k]+=b[k]-a[k];
    v.warning='Retour au système solaire';
  }
}
export function navigate(log:SpaceLog,c:Controls,seconds:number,jd:number,crossed?:(remaining:number)=>void){
  const v=log.voyage;
  if(log.interstellar){
    const from=log.interstellar.anchor;
    if(stepStarflight(log.interstellar,c,seconds)==='solar')returnToSol(log,jd+seconds/86400);
    else if(log.interstellar.anchor!==from)sightBody(log,log.interstellar.anchor);
    return;
  }
  if(v){
    const jumping=!!v.jump;
    const event=stepVoyage(v,c,seconds,jd),end=jd+seconds/86400;
    if(event==='earth')localOrbit(log,end,'earth');
    else if(!v.jump){
      const {nearest,altitude}=voyageInfo(v,end);
      if(SOLID_IDS.includes(nearest)&&(jumping||altitude<=profile(nearest).orbit&&bodyHelm(v,nearest,end).up<-.1))
        localOrbit(log,end,nearest);
    }
    return;
  }
  if(log.reserve!==undefined&&!log.pulse)log.reserve=Math.min(100,log.reserve+seconds*(log.skiff?2:2.5));
  const event=stepSpace(log,c,seconds,crossed);
  if(event==='escape')startVoyage(log,jd+seconds/86400);
  if(event==='dock'||event==='surface')delete log.survey;
  else if(log.survey)stepSurvey(log,seconds);
  return event;
}
