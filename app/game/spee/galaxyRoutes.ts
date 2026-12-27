import {validExchange,type Exchange} from './portMarket';
import {validFreight,type Freight} from './freight';
import type {SpaceLog} from './space';
import {RESERVE_SYSTEM,STAR_SYSTEMS,starSystem,type StarNode} from './starCatalog';
import {starInfo,starScene} from './starflight';
import {driveTuning} from './spaceDrive';
import {frontierOwner,isFrontier} from './frontier';
import {BODY} from './solar';

export type StarCharts={
  observations:Record<string,number>;
  completed:string[];
  recent?:string[];
  freight?:Freight;
  exchange?:Exchange;
  /** Bodies named by the ship's scanner, without a close record. */
  sighted?:string[];
  departure?:{jd:number;local:boolean;reference:string};
  contract?:{system:string;station:string;object:string;sampled:boolean};
};
const objects=new Map([...STAR_SYSTEMS,RESERVE_SYSTEM].flatMap(s=>s.bodies.map(b=>[b.id,b] as const)));
export const RECENT_SYSTEM_LIMIT=8, FRONTIER_LOG_LIMIT=64, SIGHT_LIMIT=256;
export function chartObject(id:string){
  const owner=frontierOwner(id);
  return owner?starSystem(owner)?.bodies.find(b=>b.id===id):objects.get(id);
}
const station=(id:string)=>chartObject(id)?.kind==='station';
export function rememberSystem(chart:StarCharts,id:string){
  if(isFrontier(id))chart.recent=[id,...(chart.recent??[]).filter(old=>old!==id)].slice(0,RECENT_SYSTEM_LIMIT);
}
// Catalogue landmarks are permanent. Expedition notes have a FIFO window,
// except for the sample currently needed to close an outstanding contract.
function oldest(ids:string[],protectedId?:string){
  const procedural=ids.filter(frontierOwner);
  if(procedural.length>FRONTIER_LOG_LIMIT)return procedural.find(id=>id!==protectedId);
}
export function validCharts(value:unknown):value is StarCharts{
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const c=value as StarCharts;
  if(Object.keys(c).some(k=>!['observations','completed','contract','departure','recent','sighted','freight','exchange'].includes(k))
    ||c.exchange!==undefined&&!validExchange(c.exchange)
    ||c.freight!==undefined&&!validFreight(c.freight)
    ||c.recent!==undefined&&(!Array.isArray(c.recent)||c.recent.length>RECENT_SYSTEM_LIMIT||
      !c.recent.every(isFrontier)||new Set(c.recent).size!==c.recent.length)
    ||c.sighted!==undefined&&(!Array.isArray(c.sighted)||c.sighted.length>objects.size+SIGHT_LIMIT||
      new Set(c.sighted).size!==c.sighted.length||!c.sighted.every(id=>chartObject(id)))
    ||!c.observations||typeof c.observations!=='object'||Array.isArray(c.observations)
    ||Object.keys(c.observations).length>objects.size+FRONTIER_LOG_LIMIT||oldest(Object.keys(c.observations))
    ||!Object.entries(c.observations).every(([id,jd])=>Number.isFinite(jd)&&jd>0&&jd<1e8&&chartObject(id))
    ||!Array.isArray(c.completed)||c.completed.length>objects.size+FRONTIER_LOG_LIMIT||oldest(c.completed)
    ||new Set(c.completed).size!==c.completed.length
    ||!c.completed.every(station))return false;
  const d=c.departure;
  if(d!==undefined&&(!d||Object.keys(d).length!==3||!Number.isFinite(d.jd)||d.jd<2300000||d.jd>1e8||
    typeof d.local!=='boolean'||typeof d.reference!=='string'||!Object.hasOwn(BODY,d.reference)))return false;
  if(c.contract===undefined)return true;
  const t=c.contract,s=t&&starSystem(t.system);
  return !!s&&Object.keys(t).length===4&&typeof t.sampled==='boolean'&&station(t.station)&&!station(t.object)
    &&!c.completed.includes(t.station)&&s.bodies.some(b=>b.id===t.station)&&s.bodies.some(b=>b.id===t.object)
    &&(!t.sampled||Object.hasOwn(c.observations,t.object));
}
/** A port broadcasts its name. Any other body keeps it until a scan, a record or a visit. */
export function identified(log:SpaceLog,id:string){
  const c=log.charts;
  return !!c&&(Object.hasOwn(c.observations,id)||!!c.sighted?.includes(id))||log.interstellar?.anchor===id||station(id);
}
export function sightBody(log:SpaceLog,id:string){
  if(!log.charts||identified(log,id)&&log.interstellar?.anchor!==id||log.charts.sighted?.includes(id)||station(id)||!chartObject(id))return false;
  const list=log.charts.sighted=[...(log.charts.sighted??[]),id],far=list.filter(frontierOwner);
  if(far.length>SIGHT_LIMIT)list.splice(list.indexOf(far[0]),1);
  return true;
}
/** The wide scan: names every body the wave reaches. Returns how many were unknown, or null when it could not start. */
export function sweepSystem(log:SpaceLog):number|null{
  const f=log.interstellar;
  if(!f||f.mode==='docked'||f.mode==='transit'||f.mode==='jump')return null;
  if(f.charge<driveTuning.scan.cost){f.warning='Balayage · '+driveTuning.scan.cost+' unités nécessaires';return null;}
  f.charge-=driveTuning.scan.cost;
  log.charts??={observations:{},completed:[]};
  const {system,relative}=starScene(f);
  let found=0;
  for(const b of system.bodies){
    const p=relative(b.id);
    if(Math.hypot(p.x-f.position.x,p.y-f.position.y,p.z-f.position.z)<=driveTuning.scan.rangeM&&sightBody(log,b.id))found++;
  }
  f.warning=found?'Balayage · '+found+(found>1?' astres identifiés':' astre identifié'):'Balayage · Rien de nouveau';
  return found;
}
export const surveyRange=(node:StarNode)=>node.kind==='station'?150000:Math.max(node.radius*3,5000000);
export function stationJob(log:SpaceLog){
  const f=log.interstellar;
  if(!f||f.mode!=='docked')return;
  const s=starSystem(f.systemId)!;
  if(!station(f.target)||log.charts?.completed.includes(f.target))return;
  const list=s.bodies.filter(b=>b.kind!=='station');
  if(!list.length)return;
  return list.find(b=>!Object.hasOwn(log.charts?.observations??{},b.id))??list[0];
}
/** Observations and jobs belong to the same save as the ship. A recording only
 * counts after the job is accepted, even when the object was inspected before. */
export function logAction(log:SpaceLog,action:'scan'|'job'|'abandon',jd:number){
  const f=log.interstellar;
  if(!f)return;
  const chart:StarCharts=log.charts??={observations:{},completed:[]};
  const contract=chart.contract;
  if(action==='abandon'){
    if(f.mode==='docked'&&contract){delete chart.contract;f.warning='Commande annulée';}
    return;
  }
  if(action==='job'){
    if(f.mode!=='docked')return;
    if(contract){
      if(!contract.sampled||f.target!==contract.station)return;
      f.charge=Math.min(100,f.charge+35);
      chart.completed.push(contract.station);delete chart.contract;
      const expired=oldest(chart.completed);
      if(expired)chart.completed.splice(chart.completed.indexOf(expired),1);
      f.warning='Rapport livré · Énergie restaurée';
      return;
    }
    const job=stationJob(log);
    if(!job)return;
    chart.contract={system:f.systemId,station:f.target,object:job.id,sampled:false};
    f.warning='Relevé demandé · '+job.name;
    return;
  }
  if(f.mode==='transit'||f.mode==='jump')return;
  const {target,range}=starInfo(f);
  if(range>surveyRange(target)){f.warning='Hors portée du relevé · Approchez la cible';return;}
  if(f.charge<2){f.warning='Relevé · 2 unités nécessaires';return;}
  f.charge-=2;
  // Repeated visits refresh the retention window.
  delete chart.observations[target.id];chart.observations[target.id]=jd;
  const expired=oldest(Object.keys(chart.observations),contract?.object);
  if(expired)delete chart.observations[expired];
  if(contract?.object===target.id){
    contract.sampled=true;f.warning='Échantillon reçu · Rapport attendu à la station';
  }else f.warning='Relevé enregistré · '+target.name;
}
