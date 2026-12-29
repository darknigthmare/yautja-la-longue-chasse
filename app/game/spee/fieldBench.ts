import type {SaveGame} from '../types';
import {fieldToolAvailableV111,purchaseFieldToolV111} from '../systems/fieldToolsV111';
import {
  archiveMountedSpecimenV112,emptyHarvestInventoryV112,HARVEST_DEPOT_LIMIT_V112,
  pauseConservationV112,repairFieldToolV112,resumeConservationV112,startConservationV112,
  workConservationV112,type ConservationActionResultV112,
} from '../systems/harvestInventoryV112';
import {isHuntRiteMethodV281} from '../systems/huntRiteMethodsV281';
import {
  applyHunterForgeToolReinforcementV146,FORGE_COMBINED_LOTS_V146,planForgeToolReinforcementV146,
} from '../systems/hunterCustomizationPersistenceV146';
import {actFieldToolServiceV1,type FieldToolServiceActionV1} from '../systems/fieldToolServiceV1';
import type {FieldToolPostV2} from '../systems/fieldToolPostV2';
import {atTrophyWall,type ExoTake} from './exoTrophies';
import {clanPlace} from './clanDeck';
import {pointHere} from './civicInquiry';
import {byDoor} from './civicDoors';
import {walkable} from './civicWalk';
import {clanMarks,homeGround,travelBook} from './regionalTravels';
import {fieldTool,kitSample,pieceOf,type FlayingKit,type Method} from './flayingKit';
import type {RitesRegister} from './exoRites';
import type {SpeeState} from './simulation';

type Post=Extract<FieldToolPostV2,{kind:'homeworld'}>;
export type ToolSite='wall'|Post;
/** The same inventory travels. The tool itself stays at the accepting
 * counter while the smith works. A book alone never creates a counter. */
export function toolSite(s:SpeeState):ToolSite|undefined{
  if(s.survivor?.mask.unit?.operation)return;
  if(s.phase==='hangar'&&(atTrophyWall(s.player)||clanPlace(s.player)==='Salle des trophées'))return 'wall';
  const p=s.civic?.inside;
  if(!p||s.phase!=='space'||s.provinces?.inside||!homeGround(s.space))return;
  const room=byDoor.get(p.room),q=pointHere(s.civic);
  if(!room||!walkable(room.room,p.x,p.z))return;
  if(p.room==='deep-forge'&&q==='forge-service')return {kind:'homeworld',buildingId:p.room,pointId:q};
  if(p.room==='market-armory'&&q==='market-service')return {kind:'homeworld',buildingId:p.room,pointId:q};
}
function game(k:FlayingKit|undefined,marks:number){
  // The six native recipe functions read only these wallet and stock fields.
  return {profile:{clanMarks:marks},inventory:{fieldToolIds:k?[fieldTool.id]:[],
    harvestV112:k?.harvest??emptyHarvestInventoryV112()}} as unknown as SaveGame;
}
export type ToolCall={op:'buy'|'sharpen'}|{op:'method';method:Method}|
  {op:'transfer'|'archive';id:string}|{op:'start'|'work'|'pause'|'resume';id:string;stage:string;done:number}|
  {op:'deposit';key:string;quote:string}|{op:'service';action:FieldToolServiceActionV1;request:string};
export type ToolAction=(call:ToolCall)=>void;
export function toolDesk(s:SpeeState,r:RitesRegister,takes:readonly ExoTake[],notice:string,call:ToolAction){
  const site=toolSite(s);
  if(!site)return;
  const k=s.provinces?.tool,marks=s.provinces?clanMarks(s.provinces):0;
  const transfers=k?k.cuts.flatMap(c=>{
    if(c.where!=='bench')return [];
    const t=takes[c.take],id=pieceOf(t,c),p=r.pieces.find(v=>v.id===id);
    return p?.state==='raw'?[{id,sample:kitSample(k,c,t),method:c.method}]:[];
  }):[];
  const proposals=k&&!k.harvest.fieldToolServiceV1&&site!=='wall'?
    [FORGE_COMBINED_LOTS_V146,...k.harvest.archive.filter(v=>v.partId==='bone'&&v.count>=2).map(v=>JSON.stringify([v.speciesId,v.partId]))]
    .flatMap(key=>{
      const q=planForgeToolReinforcementV146(game(k,marks),key)?.quote;
      return q?[{key,quote:JSON.stringify(q),lots:q.units.map(u=>u.consumed+' × '+u.label).join(' · ')}]:[];
    }):[];
  return {site,k,marks,transfers,proposals,notice,call};
}
export type ToolDesk=NonNullable<ReturnType<typeof toolDesk>>;
const refuse=(message:string)=>({ok:false,message});
const accept=(message:string)=>({ok:true,message});
/** Run against the live slot, never against a stale panel. A repeated click
 * may not work the next stage or pay for it. */
export function atToolBench(s:SpeeState,r:RitesRegister,takes:readonly ExoTake[],a:ToolCall){
  const site=toolSite(s);
  if(!site)return refuse('Rapprochez-vous du poste de travail.');
  const book=s.provinces,k=book?.tool,save=game(k,book?clanMarks(book):0);
  if(a.op==='buy'){
    const purchase=purchaseFieldToolV111(save,fieldTool.id);
    if(!purchase.ok)return refuse(k?'Cet outil vous appartient déjà.':'Il faut '+fieldTool.clanMarkCost+' marques de clan.');
    travelBook(s).tool={version:1,method:'careful',sharpenedAt:0,cuts:[],harvest:emptyHarvestInventoryV112()};
    return accept('Outil acquis · '+purchase.spentClanMarks+' marques versées');
  }
  if(!k)return refuse('Acquérez d’abord l’outil.');
  const h=k.harvest;
  if(a.op==='method'){
    if(!isHuntRiteMethodV281(a.method)||!fieldToolAvailableV111(save.inventory,fieldTool.id))return refuse('Outil indisponible.');
    k.method=a.method;
    return accept(a.method==='quick'?'Prélèvement rapide':'Prélèvement soigneux');
  }
  if(a.op==='transfer'){
    const c=k.cuts.find(c=>c.where==='bench'&&pieceOf(takes[c.take],c)===a.id);
    const index=r.pieces.findIndex(p=>p.id===a.id&&p.state==='raw');
    if(!c||index<0||h.specimens.length>=HARVEST_DEPOT_LIMIT_V112)return refuse('Pièce absente ou dépôt plein.');
    const item=kitSample(k,c,takes[c.take]);
    h.specimens.push(item);
    c.where='depot';
    r.pieces.splice(index,1);
    return accept(item.label+' confié à la conservation');
  }
  if(a.op==='deposit'||a.op==='service'){
    if(site==='wall')return refuse('Rejoignez une forge de la cité.');
    const context={atForge:true,post:site};
    if(a.op==='deposit'){
      const plan=planForgeToolReinforcementV146(save,a.key);
      const paid=plan&&JSON.stringify(plan.quote)===a.quote&&applyHunterForgeToolReinforcementV146(save,plan.quote,context);
      if(!paid||!paid.inventory.harvestV112)return refuse('Devis expiré · Vérifiez vos lots.');
      k.harvest=paid.inventory.harvestV112;
      return accept('Deux os réservés · Outil laissé au poste pour trois gestes de forge');
    }
    const result=actFieldToolServiceV1(save,a.action,a.request,context);
    if(result.ok){
      k.harvest=result.save.inventory.harvestV112!;
      if(k.harvest.reinforcedTool&&k.reinforcedAt===undefined)k.reinforcedAt=k.cuts.length;
    }
    return {ok:result.ok,message:result.message};
  }
  let result:ConservationActionResultV112;
  if(a.op==='sharpen'){
    result=repairFieldToolV112(save);
    if(result.ok)k.sharpenedAt=k.cuts.length;
  }else if(a.op==='archive'){
    const c=k.cuts.find(c=>c.where==='depot'&&kitSample(k,c,takes[c.take]).id===a.id);
    if(!c)return refuse('Cette pièce a quitté le dépôt.');
    result=archiveMountedSpecimenV112(save,a.id);
    if(result.ok)c.where='archive';
  }else{
    if(!('stage' in a))return refuse('Commande inconnue.');
    const item=h.specimens.find(v=>v.id===a.id),job=h.jobs.find(v=>v.specimenId===a.id&&v.status!=='completed');
    if(!item||item.stage!==a.stage||(job?.unitsDone??-1)!==a.done||
       (a.op==='start'?!!job:!job))return refuse('Geste déjà enregistré ou étape modifiée.');
    if(a.op==='start')result=startConservationV112(save,item.id);
    else if(a.op==='work')result=workConservationV112(save,job!.id);
    else if(a.op==='pause')result=pauseConservationV112(save,job!.id);
    else if(a.op==='resume')result=resumeConservationV112(save,job!.id);
    else return refuse('Commande inconnue.');
  }
  if(result.ok)k.harvest=result.save.inventory.harvestV112!;
  return {ok:result.ok,message:result.message};
}
