import type {Controls} from './simulation';
import {flightFloor,helm,speed,stepSpace,type SpaceLog} from './space';
import {BODY} from './solar';
import {SOLID_IDS,profile} from './worlds';
import {stepSurvey} from './spaceSurvey';
import {bodyHelm,earthHelm,fromBody,setVoyageTarget,stepVoyage,voyageCommand,voyageInfo} from './voyage';

export type Drive='system'|'boost'|'jump'|'brake'|'local';
export function selectStar(log:SpaceLog,id:string){
  if(!Object.hasOwn(BODY,id)||log.voyage&&!setVoyageTarget(log.voyage,id))return false;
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
  if(!v||v.jump||id!=='earth'&&!SOLID_IDS.includes(id))return false;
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
  if(!log.free||log.order==='surface')return;
  const v=log.voyage;
  if(action==='local'||action==='system'&&v){
    if(v&&!localOrbit(log,jd,voyageInfo(v,jd).nearest))
      v.warning=v.jump?'Interrompre le saut avant insertion':'Approchez un monde solide à moins de 20 000 km et freinez';
  }else if(action==='system')startVoyage(log,jd);
  else if(action==='jump'||v)voyageCommand(startVoyage(log,jd),action,jd);
  else if(action==='boost'){
    delete log.survey;
    log.pulse=!log.pulse;log.order='manual';log.warning='';
  }else{log.order='brake';log.boost=log.pulse=false;log.warning='';}
}
export function navigate(log:SpaceLog,c:Controls,seconds:number,jd:number,crossed?:(remaining:number)=>void){
  const v=log.voyage;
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
