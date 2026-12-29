import {
  explorationCacheLootV232 as loot,explorationInteractionV232,emptyExplorationV232,interactExplorationV232,
  type ExplorationWorldV232,
} from '../systems/homeworldExplorationV232';
import {explorationKnowledgeV240} from '../systems/homeworldExplorationKnowledgeV240';
import {byStation,stations,nearStation} from './regionalStations';
import {U,oldPoint,type XZ} from './regionalLand';
import type {Travels} from './regionalTravels';

/** Each landing has a field notebook. On return its findings go to the
 * expedition's archive. Materials can only come from unique cache IDs. */
export type Survey={filed:string[];current:string[]};
export type Vitals={health:number;stamina:number};
export function validSurvey(v:Survey){
  const valid=(a:string[])=>Array.isArray(a)&&a.length<=stations.length&&
    new Set(a).size===a.length&&a.every(id=>byStation.has(id));
  return !!v&&Object.keys(v).length===2&&valid(v.filed)&&valid(v.current);
}
export function archiveSurvey(b?:Travels){
  const v=b?.survey;
  if(!v?.current.length)return;
  v.filed=Array.from(new Set([...v.filed,...v.current]));
  v.current=[];
}
export function knownSurvey(b?:Travels){
  const v=b?.survey;
  const visited=v?.current??[];
  const exploration=emptyExplorationV232();
  const charted=new Set(visited.map(id=>byStation.get(id)!.site).filter(q=>q.kind==='vista').map(q=>q.region));
  exploration.surveyedDistricts=stations.filter(n=>charted.has(n.site.region)).map(n=>n.site.districtId);
  exploration.restedSites=visited.filter(id=>byStation.get(id)!.site.kind==='camp');
  exploration.visitedSites=visited.slice();
  return {worldVersion:231,explorationVersion:232,exploration,discovered:visited.slice()} as const;
}
export function knowledgeOf(b?:Travels){
  return explorationKnowledgeV240(knownSurvey(b),b?.survey?.filed)!;
}
export function cacheMaterial(v?:Survey){
  const goods:Record<string,number>={};
  if(v)for(const id of new Set([...v.filed,...v.current])){
    const found=loot(id);
    if(found)for(const [k,n] of Object.entries(found))goods[k]=(goods[k]??0)+n;
  }
  return goods;
}
export const contents=(c:Readonly<Record<string,number>>)=>Object.entries(c).map(([k,n])=>n+' × '+k).join(' · ');
function reading(p:XZ,speed:number,b?:Travels,v?:Vitals){
  const site=nearStation(p.x,p.z,300*U);if(!site)return;
  const w:ExplorationWorldV232={...knownSurvey(b),...oldPoint(p.x,p.z),mode:'foot',speed:speed/U,
    health:v?.health??100,energy:v?.stamina??100,heat:0,condition:100,
    prayed:[],looted:[],hitCooldownLife:0,enemies:{},log:''};
  const query=explorationInteractionV232(w);
  if(!query||query.site.id!==site.site.id)return;
  const d=(p.z-site.at.z)*site.a-(p.x-site.at.x)*site.b;
  // Do not let the activation radius reach through the rear wall.
  if(d<-.4&&query.ready){query.ready=false;query.reason='Rejoins la face ouverte du poste.';}
  return {w,query};
}
export function postAt(p:XZ,speed:number,b?:Travels){
  if(b?.inside)return;
  return reading(p,speed,b)?.query;
}
export function visitStation(b:Travels,p:XZ,speed:number,vitals:Vitals){
  if(b.inside||!Number.isFinite(speed)||!Number.isFinite(vitals.health)||!Number.isFinite(vitals.stamina))return;
  const a=reading(p,speed,b,vitals);
  if(!a?.query.ready)return;
  const {w,query:{site}}=a;
  const first=!b.survey?.current.includes(site.id),fresh=first&&!b.survey?.filed.includes(site.id);
  if(!interactExplorationV232(w,true,[]))return;
  const survey=b.survey??={filed:[],current:[]};
  const hp=w.health-vitals.health,energy=w.energy-vitals.stamina;
  survey.current=w.discovered;
  const goods=fresh?loot(site.id):null;
  const result=goods?contents(goods):site.kind==='camp'&&first?
    'Santé +'+Math.round(hp)+' · Souffle +'+Math.round(energy):site.kind==='vista'&&fresh?
    'Les six secteurs figurent sur ton plan.':fresh?'Relevé inscrit au carnet.':
    site.kind==='cache'?'Matériel déjà prélevé.':site.kind==='camp'?'Halte déjà utilisée pendant cette sortie.':'Relevé déjà inscrit.';
  return {id:site.id,region:site.region,title:result,name:site.label,text:site.line,health:w.health,stamina:w.energy};
}
