import {FIELD_TOOLS_V111} from '../systems/fieldToolsV111';
import {
  CONSERVATION_STEPS_V112, fieldLoadV112, flayingToolWorkMultiplierV112, harvestArchiveKeyV285,
  normalizeHarvestInventoryV112, toolConditionAfterUsesV112, tryCarrySpecimenV112,
  type FieldSpecimenV112, type HarvestInventoryV112,
} from '../systems/harvestInventoryV112';
import {specimenQualityV112, type AnatomyPartV112} from '../systems/anatomyHarvestV112';
import {
  HUNT_RITE_METHOD_TIME_V281, isHuntRiteMethodV281, selectHuntRiteTechniqueV281,
  type HuntRiteMethodV281,
} from '../systems/huntRiteMethodsV281';
import {exoHuntBody, exoSpecies} from './exoBestiary';
import {EXO_HUNT_KEY, type ExoHuntState} from './exoHuntState';
import {beastHorns} from './exoLineages';
import {qualityOf, RITES_KEY, ritesTuning, speciesKey, type Part, type Rite, type RitesRegister} from './exoRites';
import type {ExoTake} from './exoTrophies';
import type {SpeeState} from './simulation';

export const fieldTool=FIELD_TOOLS_V111[0];
export type Method=HuntRiteMethodV281;
export type Cutting='flay'|Part;
export const cutsWithTool=(r:Rite):r is Cutting=>r==='flay'||Object.hasOwn(ritesTuning.parts,r);
const sample=(r:Cutting)=>r==='hide'||r==='bone';
/** A take number addresses the append-only hunt register in this slot. A cut
 * remains spent even after its scene is out of the 48-body drawing window. */
export type Cut={take:number;part:Cutting;method:Method;where?:'bag'|'bench'|'depot'|'archive'};
export type FlayingKit={
  version:1;method:Method;cuts:Cut[];harvest:HarvestInventoryV112;
  sharpenedAt:number;reinforcedAt?:number;
};
const archivePrice=CONSERVATION_STEPS_V112.reduce((v,s)=>v+s.cost,0);
export const kitPrice=(k?:FlayingKit)=>k?fieldTool.clanMarkCost+
  k.harvest.jobs.reduce((n,j)=>n+j.costPaid,0)+k.cuts.reduce((n,c)=>n+(c.where==='archive'?archivePrice:0),0):0;
export function edgeBlock(k?:FlayingKit){
  if(!k)return 'Outil de dépouille requis · '+fieldTool.clanMarkCost+' marques au mur des trophées';
  const order=k.harvest.fieldToolServiceV1;
  return order&&order.status!=='received'?'Outil déposé · Retournez '+(order.postV2?.post.kind==='homeworld'&&
    order.postV2.post.buildingId==='market-armory'?'à l’armurerie du marché':'à la forge profonde'):null;
}
export function edgeTime(k:FlayingKit){
  return HUNT_RITE_METHOD_TIME_V281[k.method]*flayingToolWorkMultiplierV112(k.harvest.toolCondition);
}
export const cutGesture=(id:string,part:Cutting,method:Method)=>
  selectHuntRiteTechniqueV281(id,part==='flay'?'flay':'harvest-'+part,method)!;
export const pieceOf=(t:ExoTake,c:Cut)=>t.id+'/'+c.part;
const toolId=(c:Cut)=>'spee/'+c.take+'/'+c.part;
const health={flawless:100,elite:88,blooded:80,worthy:68};
/** The exoplanet register identifies hide and bone. They use the general
 * V112 measures. No human or campaign species anatomy is inferred. */
function material(part:'hide'|'bone'):AnatomyPartV112{
  const hide=part==='hide';
  return {partId:part,action:hide?'harvest-hide':'harvest-bone',label:hide?'Peau':'Os',
    massKg:hide?2.4:1.2,volumeUnits:hide?3:2,requiresFlay:hide,fragility:hide?1:.55,seconds:ritesTuning.rites[part].seconds};
}
export function kitSample(k:FlayingKit,c:Cut,t:ExoTake):FieldSpecimenV112{
  const p=material(c.part==='hide'?'hide':'bone');
  const prep=k.cuts.find(v=>v.take===c.take&&v.part==='flay');
  return {id:toolId(c),sourceId:t.id,speciesId:speciesKey(t),partId:p.partId,
    label:p.label+' · '+exoSpecies(t,t.niche)!.name,stage:'raw',massKg:p.massKg,volumeUnits:p.volumeUnits,
    quality:specimenQualityV112(health[qualityOf(t)],p,false,c.method,prep?.method)};
}
function inBag(k:FlayingKit,takes:readonly ExoTake[]){
  return k.cuts.filter(c=>c.where==='bag').map(c=>kitSample(k,c,takes[c.take]));
}
export const kitLoad=(k:FlayingKit,takes:readonly ExoTake[])=>fieldLoadV112(inBag(k,takes),'scout');
/** Returning to the craft frees the harness. A raw piece can then either
 * stay on the old trophy bench or be surrendered once to conservation. */
export function unloadKit(k:FlayingKit){
  for(const c of k.cuts)if(c.where==='bag')c.where='bench';
}
export function prepareCut(k:FlayingKit|undefined,takes:readonly ExoTake[],t:ExoTake,part:Cutting):Cut|string{
  const block=edgeBlock(k);
  if(!k||block)return block!;
  const take=takes.indexOf(t);
  if(take<0||t.value<=0)return 'Aucune prise digne à portée';
  if(k.cuts.some(c=>c.take===take&&c.part===part))return 'Partie déjà prélevée';
  const cut:Cut={take,part,method:k.method};
  if(sample(part)){
    cut.where='bag';
    const trial=tryCarrySpecimenV112(inBag(k,takes),kitSample(k,cut,t),'scout');
    if(!trial.ok)return trial.reason;
  }
  return cut;
}
/** Called only when performRite changed the register. */
export function recordCut(k:FlayingKit,c:Cut){
  const h=k.harvest;
  h.toolCondition=toolConditionAfterUsesV112(h.toolCondition,1,h.reinforcedTool);
  h.toolUseIds=[...h.toolUseIds,toolId(c)].slice(-256);
  k.cuts.push(c);
}

const fields=(x:unknown,keys:string[])=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(a=>keys.includes(a));
const bounded=(n:number,cap:number)=>Number.isInteger(n)&&n>=0&&n<=cap;
type Compare=(a:unknown,b:unknown)=>boolean;
/** The price, sharpness, identities and quantities come from physical
 * receipts. Never accept a balance, a bonus or a lot by itself. */
export function validKit(s:SpeeState,k:FlayingKit,same:Compare){
  if(!fields(k,['version','method','sharpenedAt','reinforcedAt','cuts','harvest'])||k.version!==1||
    !isHuntRiteMethodV281(k.method)||!Array.isArray(k.cuts)||k.cuts.length>512*7||
    !bounded(k.sharpenedAt,k.cuts.length)||!k.harvest)return false;
  const h=normalizeHarvestInventoryV112(k.harvest);
  if(!h||!same(h,k.harvest)||Object.keys(h.settledEncounterRuns).length||h.forgedToolReceiptV1)return false;
  const order=h.fieldToolServiceV1;
  if(order&&(order.source!=='bone'||order.postV2?.post.kind!=='homeworld'||order.postV2.origin!=='deposit'))return false;
  if(!!h.reinforcedTool!==(order?.status==='received')||!!h.reinforcedTool!==(k.reinforcedAt!==undefined)||
     k.reinforcedAt!==undefined&&!bounded(k.reinforcedAt,k.cuts.length))return false;
  const end=k.cuts.length,start=k.sharpenedAt,up=k.reinforcedAt??end;
  const plain=toolConditionAfterUsesV112(100,Math.max(0,up-start),false);
  if(h.toolCondition!==toolConditionAfterUsesV112(plain,end-Math.max(up,start),true))return false;
  const log=s.records?.entries?.[EXO_HUNT_KEY] as ExoHuntState|undefined;
  const rites=s.records?.entries?.[RITES_KEY] as RitesRegister|undefined;
  if(end&&(!Array.isArray(log?.takes)||!Array.isArray(rites?.pieces)||!Array.isArray(rites?.bodies)))return false;
  const takes=log?.takes??[],items=new Map(h.specimens.map(v=>[v.id,v]));
  const archive=new Map<string,{label:string;count:number;qualityTotal:number}>();
  const seen=new Set<string>();
  for(const c of k.cuts){
    if(!fields(c,['take','part','method','where'])||!bounded(c.take,takes.length-1)||
       !isHuntRiteMethodV281(c.method)||!cutsWithTool(c.part)||typeof c.part!=='string'||
       (sample(c.part)?!['bag','bench','depot','archive'].includes(c.where!):c.where!==undefined))return false;
    const t=takes[c.take],id=toolId(c);
    if(!t||!(t.value>0)||seen.has(id))return false;
    seen.add(id);
    const world=exoHuntBody(t);
    if(!world||!exoSpecies(t,t.niche)||c.part==='horn'&&!beastHorns(t,world.biome,t.niche))return false;
    const body=rites!.bodies.find(b=>b?.id===t.id);
    if(body&&(!Array.isArray(body.done)||!body.done.includes(c.part)))return false;
    if(!c.where)continue;
    const piece=rites!.pieces.find(v=>v?.id===pieceOf(t,c));
    if(c.where==='bag'||c.where==='bench'){
      if(c.where==='bag'&&piece?.state!=='raw'||piece&&(piece.part!==c.part||speciesKey(piece)!==speciesKey(t)))return false;
      continue;
    }
    if(piece)return false;
    const original=kitSample(k,c,t);
    if(c.where==='depot'){
      const stored=items.get(id);
      if(!stored||!same(stored,{...original,stage:stored.stage}))return false;
      items.delete(id);
    }else{
      const key=harvestArchiveKeyV285(original);
      const lot=archive.get(key)??{label:original.label,count:0,qualityTotal:0};
      lot.count++;lot.qualityTotal+=original.quality;
      archive.set(key,lot);
    }
  }
  if(items.size||!same(h.toolUseIds,k.cuts.slice(-256).map(toolId))||kitLoad(k,takes).overloaded)return false;
  for(const row of [...h.archive,...order?.materials??[]]){
    const a=archive.get(harvestArchiveKeyV285(row));
    if(!a||row.label!==a.label)return false;
    a.count-=row.count;a.qualityTotal-=row.qualityTotal;
  }
  return Array.from(archive.values()).every(a=>!a.count&&!a.qualityTotal);
}
