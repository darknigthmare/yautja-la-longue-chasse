import type {SpaceLog} from './space';
import {STAR_SYSTEMS,starSystem,type StarNode} from './starCatalog';
import {starInfo} from './starflight';
import {frontierOwner,isFrontier} from './frontier';
import {BODY} from './solar';

export type StarCharts={
  observations:Record<string,number>;
  completed:string[];
  recent?:string[];
  departure?:{jd:number;local:boolean;reference:string};
  contract?:{system:string;station:string;object:string;sampled:boolean};
};
const objects=new Map(STAR_SYSTEMS.flatMap(s=>s.bodies.map(b=>[b.id,b] as const)));
export const RECENT_SYSTEM_LIMIT=8, FRONTIER_LOG_LIMIT=64;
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
  if(Object.keys(c).some(k=>!['observations','completed','contract','departure','recent'].includes(k))
    ||c.recent!==undefined&&(!Array.isArray(c.recent)||c.recent.length>RECENT_SYSTEM_LIMIT||
      !c.recent.every(isFrontier)||new Set(c.recent).size!==c.recent.length)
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
