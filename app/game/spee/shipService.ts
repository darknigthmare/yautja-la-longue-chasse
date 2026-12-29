import {isFlagshipHullId} from '../systems/flagshipHulls';
import {CLAN_SHIP,damageTuning,isWhole,partName,shipParts,type ShipPart} from './starDamage';
import type {SpeeState} from './simulation';
import type {ShipLife} from './shipLife';
import {panelChecked,panels} from './hullPanels';

/** Only the local expedition owns these jobs. Durations use active game
 * time, including in the field. Closing the game never advances a watch. */
export type ServiceLevel='manual'|'urgent'|'all';
type Work={ship:string;part:ShipPart;before:number};
export type Yard={
  level:ServiceLevel;job:(Work&{elapsed:number})|null;rest:number;
  done:number;last:(Work&{after:number;at:number})|null;
};
export type Ward={fit:number;patient:null|{side:1|2;elapsed:number}};
export type YardCommand='commission'|'standDown'|'priority'|'nurse';
export const yardSeconds=32,wardSeconds=24;
export const yardModes={manual:'Sur ordre',urgent:'Avaries graves',all:'Toutes les pannes'};
const next:Record<ServiceLevel,ServiceLevel>={manual:'urgent',urgent:'all',all:'manual'};
export const newYard=():Yard=>({level:'manual',job:null,rest:0,done:0,last:null});
export const newWard=():Ward=>({fit:0,patient:null});
const strict=(value:unknown,n:number)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===n;
const integer=(k:number,n:number)=>Number.isInteger(k)&&k>=0&&k<=n;
const validWork=(w:Work)=>shipParts.includes(w.part)&&integer(w.before,99)&&(w.ship===CLAN_SHIP||isFlagshipHullId(w.ship));
export function validService(h:ShipLife,time:number){
  const y=h.yard,w=h.ward;
  if(y!==undefined){
    if(!strict(y,5)||typeof y.level!=='string'||!Object.hasOwn(next,y.level)||!Number.isFinite(y.rest)||y.rest<0||y.rest>35||
      !Number.isSafeInteger(y.done)||y.done<0||(y.done===0)!==(y.last===null)||y.done>h.repairs)return false;
    if(y.job!==null&&(!strict(y.job,4)||!validWork(y.job)||y.rest>0||!Number.isFinite(y.job.elapsed)||y.job.elapsed<0||y.job.elapsed>=yardSeconds))return false;
    if(y.last!==null&&(!strict(y.last,5)||!validWork(y.last)||!integer(y.last.after,100)||y.last.after<=y.last.before||
      !Number.isFinite(y.last.at)||y.last.at<0||y.last.at>time))return false;
  }
  if(w!==undefined){
    if(!strict(w,2)||!integer(w.fit,3)||(w.fit&~(h.recovered??0))!==0)return false;
    const p=w.patient;
    if(p!==null&&(!strict(p,2)||(p.side!==1&&p.side!==2)||!((h.recovered??0)&p.side)||w.fit&p.side||
      !Number.isFinite(p.elapsed)||p.elapsed<0||p.elapsed>=wardSeconds))return false;
  }
  return true;
}
export function readyPatient(h:ShipLife){
  const mask=(h.recovered??0)&~(h.ward?.fit??0);
  return h.ward?.patient?0:mask&1?1:mask&2?2:0;
}
export const crewName=(side:number)=>side===1?'Veilleuse bâbord':'Veilleur tribord';
export const canReachShip=(s:SpeeState,id:string)=>{
  if(id===CLAN_SHIP)return true;
  const log=s.space;
  return id===s.manifest.hull&&!log?.skiff&&!log?.interstellar?.skiff&&!log?.voyage?.skiff&&
    !log?.berth&&(s.phase==='hangar'||s.phase==='space'&&!!log?.free&&!log.exo);
};
const rank=(ship:string,part:ShipPart)=>ship+':'+part;
export function serviceTarget(h:ShipLife,ship:string,part:ShipPart,before:number){
  // Access to a surveyed coupling lets the crew finish severe internal
  // repairs from the engine room. Untested external lines need an EVA.
  if(ship!==CLAN_SHIP)return 100;
  const i=panels.findIndex(p=>p.part===part);
  if(panelChecked(h,i))return 100;
  const flank={gunPort:1,port:2,gunStarboard:4,starboard:8,keel:0,eyes:0,shield:0}[part];
  if((h.flanks??0)&flank)return 100;
  return Math.max(before,damageTuning.patch.to);
}
export function serviceList(s:SpeeState,h:ShipLife){
  const ships=s.shipDamage?.ships??{};
  return [CLAN_SHIP,s.manifest.hull].flatMap(ship=>{
    const row=ships[ship];
    if(!row)return [];
    return shipParts.flatMap(part=>{
      const before=row[part];
      if(before===100)return [];
      const after=serviceTarget(h,ship,part,before);
      const refused=!canReachShip(s,ship)?'Hors du hangar':after<=before?'Prise extérieure requise':
        h.yard?.job?'Poste occupé':h.yard?.rest?'Repos de la relève':h.job!==null?'Forge occupée':
        !h.patches?'Renfort requis':null;
      return [{ship,part,before,after,refused,id:rank(ship,part)}];
    });
  }).sort((a,b)=>a.before-b.before);
}
export function workName(job:Work){
  return (job.ship===CLAN_SHIP?'Clan':'Navette')+' · '+partName(job.part);
}
export function workStage(elapsed:number){
  return elapsed<6?'Vers la soute':elapsed<8?'Prélèvement':elapsed<12?'Vers la forge':elapsed<17?'Ajustage':
    elapsed<27?'Retour aux machines':'Pose et essais';
}
export function yardOrder(s:SpeeState,h:ShipLife,action:Exclude<YardCommand,'nurse'>,id?:string){
  const y=h.yard??newYard();
  if(action==='standDown'){
    if(!y.job)return;
    y.job=null;y.level='manual';return 'Équipe rappelée. Aucun renfort débité.';
  }
  if(action==='priority'){
    y.level=next[y.level];h.yard=y;
    return 'Consigne de réparation · '+yardModes[y.level];
  }
  const task=serviceList(s,h).find(q=>q.id===id&&!q.refused);
  if(!task)return;
  y.job={ship:task.ship,part:task.part,before:task.before,elapsed:0};
  h.yard=y;
  return 'Relève en route · '+workName(task);
}
export function admit(h:ShipLife){
  const side=readyPatient(h);
  if(!side)return;
  (h.ward??=newWard()).patient={side,elapsed:0};
  return crewName(side)+' · soins en cours';
}
/** A stale assignment (for example a manual repair or a second hit)
 * never spends a reinforcement on a different ship or a different part. */
export function tickService(s:SpeeState,h:ShipLife,dt:number){
  const w=h.ward;
  if(w?.patient&&(w.patient.elapsed+=dt)>=wardSeconds-1e-8){
    w.fit|=w.patient.side;w.patient=null;
  }
  const y=h.yard;
  if(!y)return;
  y.rest=Math.max(0,y.rest-dt);
  if(y.rest>0||h.job!==null)return;
  if(!y.job){
    if(y.level!=='manual'&&h.patches&&(s.shipDamage?.ships[CLAN_SHIP]||s.shipDamage?.ships[s.manifest.hull])){
      const task=serviceList(s,h).find(q=>!q.refused&&(y.level==='all'||q.before<damageTuning.states.damaged));
      if(task)y.job={ship:task.ship,part:task.part,before:task.before,elapsed:0};
    }
    return;
  }
  const {ship,part,before}=y.job;
  const row=s.shipDamage?.ships[ship];
  if(!row||row[part]!==before){y.job=null;return;}
  if(!h.patches||!canReachShip(s,ship))return;
  if((y.job.elapsed+=dt)<yardSeconds-1e-8)return;
  const after=serviceTarget(h,ship,part,before);
  y.job=null;
  if(after<=before)return;
  const changed={...row,[part]:after},ships={...s.shipDamage!.ships};
  if(isWhole(changed))delete ships[ship];else ships[ship]=changed;
  s.shipDamage={version:1,ships};
  h.patches--;h.repairs++;y.done++;
  y.last={ship,part,before,after,at:s.time};
  y.rest=(y.done%3===0?35:6)*(w?.fit===3?.5:1);
}
