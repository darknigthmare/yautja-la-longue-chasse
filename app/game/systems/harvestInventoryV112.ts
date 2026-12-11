import { normalizeFieldToolPostReceiptV2, type FieldToolPostReceiptV2 } from "./fieldToolPostV2.ts";
import type { ArmorId, MissionId, PlayerInventory, SaveGame } from "../types";
import { anatomyPartsV112, isStrictAnatomyPartV281 } from "./anatomyHarvestV112.ts";
import {normalizeAnatomyClaimV282,anatomyItemsConflictV282,anatomyPartialMeasuresV282,anatomyFootprintV282,type AnatomyClaimV282} from "./anatomyProfilesV282.ts";
import { isHuntRiteMethodV281, validHuntRiteMethodRecordV281, type HuntRiteMethodV281, type HuntRiteTechniqueV281 } from "./huntRiteMethodsV281.ts";

export type SpecimenStageV112 = "raw" | "cleaned" | "treated" | "dried" | "mounted";
export interface FieldSpecimenV112 {
  id: string; sourceId: string; speciesId: string; partId: string; label: string;
  quality: number; massKg: number; volumeUnits: number; stage: SpecimenStageV112;
  /** Field handling persists through paid conservation. Absence is legacy. */
  methodV281?: HuntRiteMethodV281; techniqueV281?: HuntRiteTechniqueV281;
  flayMethodV281?: HuntRiteMethodV281;
  /** Exact remaining anatomy survives cleaning, storage and delivery. */
  anatomyV282?: AnatomyClaimV282;
}
export interface ConservationJobV112 {
  id: string; specimenId: string; fromStage: SpecimenStageV112; toStage: SpecimenStageV112;
  unitsDone: number; unitsRequired: number; costPaid: number; status: "active" | "paused" | "completed";
}
/** Additive proof of one physical forging from a trophy-trade material reserve.
 * Older V112 ledgers may have a reinforcedTool without this source receipt;
 * retain them with unknown provenance rather than deleting an earned upgrade.
 */
export interface FieldToolForgeReceiptV1 {
  version: 1;
  clanId: "CL7" | "CL15";
  materialUnits: 2;
}
/** One native reinforcement order; the owned tool remains deposited until reception.
 * Missing data is legacy: no order, material or upgrade is invented.
 */
export interface FieldToolServiceV1 {
  version: 1;
  id: "flaying-tool-reinforcement-v1";
  source: "bone" | "CL7" | "CL15";
  status: "working" | "paused" | "ready" | "received";
  workDone: number;
  revision: number;
  lastAction: "deposit" | "work" | "pause" | "resume" | "receive" | "take-charge";
  /** Missing means the historical post was not recorded; never infer its origin. */
  postV2?: FieldToolPostReceiptV2;
  materials: HarvestArchiveEntryV285[];
}
export interface HarvestArchiveEntryV285 {
  speciesId:string;partId:string;label:string;count:number;qualityTotal:number;
  /** Absent on historical counted lots: their anatomy was not recorded. */
  anatomyV282?:AnatomyClaimV282;
}
/** Counted lots share a key only when their recorded physical footprint agrees.
 * Keep the exact two-field historical key for lots without anatomy metadata. */
export function harvestArchiveKeyV285(entry:Pick<HarvestArchiveEntryV285,'speciesId'|'partId'|'anatomyV282'>):string {
  const claim=entry.anatomyV282;
  return JSON.stringify(claim?[entry.speciesId,entry.partId,claim.anatomyId,claim.regionId,claim.slotId,
    [...claim.resourceIds].sort(),[...claim.excludedPartIds].sort()]:[entry.speciesId,entry.partId]);
}
export interface HarvestInventoryV112 {
  version: 1; specimens: FieldSpecimenV112[]; toolCondition: number;
  reinforcedTool?: true;
  forgedToolReceiptV1?: FieldToolForgeReceiptV1;
  fieldToolServiceV1?: FieldToolServiceV1;
  toolUseIds: string[]; jobs: ConservationJobV112[];
  settledEncounterRuns: Partial<Record<MissionId,number>>;
  archive: HarvestArchiveEntryV285[];
}
export const SPECIMEN_STAGE_LABELS_V112: Readonly<Record<SpecimenStageV112,string>> = Object.freeze({
  raw: "Brut", cleaned: "Nettoyé", treated: "Traité", dried: "Séché", mounted: "Monté",
});
export const CONSERVATION_STEPS_V112 = Object.freeze([
  Object.freeze({from:"raw",to:"cleaned",label:"Nettoyer",cost:2,units:3}),
  Object.freeze({from:"cleaned",to:"treated",label:"Traiter",cost:4,units:4}),
  Object.freeze({from:"treated",to:"dried",label:"Sécher",cost:3,units:5}),
  Object.freeze({from:"dried",to:"mounted",label:"Monter",cost:5,units:3}),
] as const);
export const TOOL_WEAR_PER_COMPLETION_V112 = 5;
export const HARVEST_DEPOT_LIMIT_V112 = 256;
const MISSION_IDS: MissionId[]=["jungle-vey","ice-cryostalker","volcano-bad-blood","swamp-hydra","desert-sandmaw","ocean-leviathan","fungal-hivemind","ruins-ancient-guardian"];
const MAX_TOOL_RECEIPTS = 256;
const RETURN_HONOR_PER_PREY_V169 = 3;
const RETURN_HONOR_CAP_V169 = 20;
const object = (x: unknown): x is Record<string,unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const id = (x: unknown): x is string => typeof x === "string" && x.length > 0 && x.length <= 192 && !/[\u0000-\u001f]/.test(x);
const bounded = (x:unknown,min:number,max:number): x is number => typeof x==="number" && Number.isFinite(x) && x>=min && x<=max;
const stages: SpecimenStageV112[] = ["raw","cleaned","treated","dried","mounted"];
export function emptyHarvestInventoryV112(): HarvestInventoryV112 {
  return {version:1,specimens:[],toolCondition:100,toolUseIds:[],jobs:[],settledEncounterRuns:{},archive:[]};
}
export function normalizeFieldSpecimenV112(raw:unknown): FieldSpecimenV112 | null {
  if (!object(raw) || !id(raw.id) || !id(raw.sourceId) || !id(raw.speciesId) || !id(raw.partId) ||
      !id(raw.label) || !Number.isInteger(raw.quality) || !bounded(raw.quality,0,100) ||
      !bounded(raw.massKg,.01,200) || !bounded(raw.volumeUnits,.01,100) ||
      !stages.includes(raw.stage as SpecimenStageV112)) return null;
  // Keep old generic materials compatible. Anatomical trophies and new method
  // records must match their explicit species, source, measures and gesture.
  const part=anatomyPartsV112(raw.speciesId).find(p=>p.partId===raw.partId);
  const anatomyV282=raw.anatomyV282===undefined?undefined:normalizeAnatomyClaimV282(raw.speciesId,raw.partId,raw.anatomyV282);
  if(raw.anatomyV282!==undefined&&!anatomyV282||part?.requiresAnatomyV282&&!anatomyV282)return null;
  const measures=part?anatomyPartialMeasuresV282(raw.speciesId,raw.partId,part,anatomyV282??undefined):null;
  if(isStrictAnatomyPartV281(raw.partId)||raw.methodV281!==undefined||raw.techniqueV281!==undefined||raw.flayMethodV281!==undefined||raw.anatomyV282!==undefined) {
    if(!part||raw.id!==raw.sourceId+":"+part.partId||raw.label!==part.label||
      raw.massKg!==measures?.massKg||raw.volumeUnits!==measures?.volumeUnits)return null;
  }
  if(!validHuntRiteMethodRecordV281(raw.sourceId,'harvest-'+raw.partId,raw.methodV281,raw.techniqueV281)||
    raw.flayMethodV281!==undefined&&(!part?.requiresFlay||!isHuntRiteMethodV281(raw.flayMethodV281)))return null;
  return {id:raw.id,sourceId:raw.sourceId,speciesId:raw.speciesId,partId:raw.partId,label:raw.label,
    quality:raw.quality,massKg:raw.massKg,volumeUnits:raw.volumeUnits,stage:raw.stage as SpecimenStageV112,
    ...(isHuntRiteMethodV281(raw.methodV281)?{methodV281:raw.methodV281,techniqueV281:raw.techniqueV281 as HuntRiteTechniqueV281}:{}),
    ...(isHuntRiteMethodV281(raw.flayMethodV281)?{flayMethodV281:raw.flayMethodV281}:{}),
    ...(anatomyV282?{anatomyV282}:{}),
  };
}
export function normalizeFieldToolServiceV1(raw:unknown):FieldToolServiceV1|null {
  if(!object(raw) || Object.keys(raw).length!==(raw.postV2===undefined?8:9) || raw.version!==1 || raw.id!=="flaying-tool-reinforcement-v1" ||
    !["bone","CL7","CL15"].includes(String(raw.source)) ||
    !["working","paused","ready","received"].includes(String(raw.status)) ||
    !["deposit","work","pause","resume","receive","take-charge"].includes(String(raw.lastAction)) ||
    !Number.isSafeInteger(raw.workDone) || !bounded(raw.workDone,0,3) ||
    !Number.isSafeInteger(raw.revision) || !bounded(raw.revision,0,Number.MAX_SAFE_INTEGER) ||
    !Array.isArray(raw.materials) || raw.materials.length<1 || raw.materials.length>2) return null;
  const postV2=raw.postV2===undefined?undefined:normalizeFieldToolPostReceiptV2(raw.postV2);
  if(raw.postV2!==undefined&&!postV2)return null;
  const source=raw.source as FieldToolServiceV1["source"];
  const status=raw.status as FieldToolServiceV1["status"];
  const lastAction=raw.lastAction as FieldToolServiceV1["lastAction"];
  if((status==="ready" || status==="received") !== (raw.workDone===3) ||
    (raw.revision===0)!==(lastAction==="deposit") ||
    raw.revision<raw.workDone ||
    (status==="received")!==(lastAction==="receive") ||
    (lastAction==="take-charge" && (!postV2||postV2.origin!=="unrecorded"||status==="received")) ||
    (status==="paused" && !["pause","take-charge"].includes(lastAction)) ||
    (status==="ready" && !["work","take-charge"].includes(lastAction)) ||
    (status==="working" && !["deposit","work","resume","take-charge"].includes(lastAction))) return null;
  const materials:FieldToolServiceV1["materials"]=[];
  for(const entry of raw.materials) {
    if(!object(entry) || Object.keys(entry).length!==(entry.anatomyV282===undefined?5:6) ||
      !id(entry.speciesId)||!id(entry.partId)||!id(entry.label) ||
      !Number.isSafeInteger(entry.count)||!bounded(entry.count,1,2) ||
      !Number.isSafeInteger(entry.qualityTotal)||!bounded(entry.qualityTotal,0,entry.count*100) ||
      (source==="bone" ? entry.partId!=="bone" :
        entry.speciesId!=="echange-clan-v147" || entry.partId!==source))return null;
    const anatomyV282=entry.anatomyV282===undefined?undefined:normalizeAnatomyClaimV282(entry.speciesId,entry.partId,entry.anatomyV282);
    if(entry.anatomyV282!==undefined&&!anatomyV282)return null;
    if(anatomyV282&&anatomyPartsV112(entry.speciesId).find(part=>part.partId===entry.partId)?.label!==entry.label)return null;
    const material:HarvestArchiveEntryV285={speciesId:entry.speciesId,partId:entry.partId,label:entry.label,
      count:entry.count,qualityTotal:entry.qualityTotal,...(anatomyV282?{anatomyV282}:{})};
    if(materials.some(row=>harvestArchiveKeyV285(row)===harvestArchiveKeyV285(material)))return null;
    materials.push(material);
  }
  if(materials.reduce((sum,row)=>sum+row.count,0)!==2)return null;
  return {version:1,id:"flaying-tool-reinforcement-v1",source,status,workDone:raw.workDone,revision:raw.revision,lastAction,materials,
    ...(postV2?{postV2}:{})};
}

/** Missing additive data migrates empty; present malformed/future data is refused. */
export function normalizeHarvestInventoryV112(raw:unknown): HarvestInventoryV112 | null {
  if (raw===undefined) return emptyHarvestInventoryV112();
  if (!object(raw) || raw.version!==1 || !Array.isArray(raw.specimens) || raw.specimens.length>HARVEST_DEPOT_LIMIT_V112 ||
      !Number.isInteger(raw.toolCondition) || !bounded(raw.toolCondition,0,100) ||
      (raw.reinforcedTool!==undefined && raw.reinforcedTool!==true) || !Array.isArray(raw.toolUseIds) ||
      raw.toolUseIds.length>MAX_TOOL_RECEIPTS || raw.toolUseIds.some(x=>!id(x)) ||
      new Set(raw.toolUseIds).size!==raw.toolUseIds.length || !Array.isArray(raw.jobs) || raw.jobs.length>HARVEST_DEPOT_LIMIT_V112*4) return null;
  if(!object(raw.settledEncounterRuns)||Object.entries(raw.settledEncounterRuns).some(([key,value])=>
    !MISSION_IDS.includes(key as MissionId)||!Number.isSafeInteger(value)||(value as number)<0)||
    !Array.isArray(raw.archive)||raw.archive.length>512)return null;
  const service=raw.fieldToolServiceV1===undefined?undefined:normalizeFieldToolServiceV1(raw.fieldToolServiceV1);
  if(raw.fieldToolServiceV1!==undefined && !service)return null;
  if(service && ((service.status==="received")!==(raw.reinforcedTool===true) ||
    (service.source!=="bone" && service.status==="received" &&
      (!object(raw.forgedToolReceiptV1) || raw.forgedToolReceiptV1.clanId!==service.source))))return null;
  const receipt = raw.forgedToolReceiptV1;
  if (receipt !== undefined &&
      (!object(receipt) || Object.keys(receipt).length !== 3 ||
       receipt.version !== 1 || !["CL7","CL15"].includes(String(receipt.clanId)) ||
       receipt.materialUnits !== 2 || raw.reinforcedTool !== true)) return null;
  const archive:HarvestInventoryV112["archive"]=[];
  for(const entry of raw.archive) {
    if(!object(entry)||!id(entry.speciesId)||!id(entry.partId)||!id(entry.label)||
      !Number.isSafeInteger(entry.count)||!bounded(entry.count,1,Number.MAX_SAFE_INTEGER/100)||
      !Number.isSafeInteger(entry.qualityTotal)||!bounded(entry.qualityTotal,0,entry.count*100))return null;
    const anatomyV282=entry.anatomyV282===undefined?undefined:normalizeAnatomyClaimV282(entry.speciesId,entry.partId,entry.anatomyV282);
    if(entry.anatomyV282!==undefined&&!anatomyV282)return null;
    if(isStrictAnatomyPartV281(entry.partId)||anatomyV282) {
      const part=anatomyPartsV112(entry.speciesId).find(p=>p.partId===entry.partId);
      if(!part||entry.label!==part.label)return null;
    }
    const normalized:HarvestArchiveEntryV285={speciesId:entry.speciesId,partId:entry.partId,label:entry.label,
      count:entry.count,qualityTotal:entry.qualityTotal,...(anatomyV282?{anatomyV282}:{})};
    if(archive.some(previous=>harvestArchiveKeyV285(previous)===harvestArchiveKeyV285(normalized)))return null;
    archive.push(normalized);
  }
  const specimens = raw.specimens.map(normalizeFieldSpecimenV112);
  if(specimens.some(x=>!x) || new Set(specimens.map(x=>x!.id)).size!==specimens.length ||
      new Set(specimens.map(x=>x!.sourceId+":"+x!.partId)).size!==specimens.length) return null;
  const typed = specimens as FieldSpecimenV112[];
  if(typed.some((item,index)=>typed.slice(0,index).some(other=>other.sourceId===item.sourceId&&
    anatomyItemsConflictV282(other,item))))return null;
  const jobs:ConservationJobV112[]=[];
  for(const j of raw.jobs) {
    if(!object(j) || !id(j.id) || !id(j.specimenId)) return null;
    const step=CONSERVATION_STEPS_V112.find(s=>s.from===j.fromStage&&s.to===j.toStage);
    const item=typed.find(s=>s.id===j.specimenId);
    if(!step||!item||j.id!==item.id+":"+step.to||j.unitsRequired!==step.units||j.costPaid!==step.cost||
      !Number.isInteger(j.unitsDone)||!bounded(j.unitsDone,0,step.units)||!["active","paused","completed"].includes(j.status as string)||
      ((j.status==="active"||j.status==="paused")&&(j.unitsDone===step.units||item.stage!==step.from))||
      (j.status==="completed"&&(j.unitsDone!==step.units||stages.indexOf(item.stage)<stages.indexOf(step.to)))) return null;
    jobs.push({id:j.id,specimenId:j.specimenId,fromStage:step.from,toStage:step.to,unitsDone:j.unitsDone,
      unitsRequired:step.units,costPaid:step.cost,status:j.status as ConservationJobV112["status"]});
  }
  if(new Set(jobs.map(j=>j.id)).size!==jobs.length ||
    new Set(jobs.filter(j=>j.status!=="completed").map(j=>j.specimenId)).size!==jobs.filter(j=>j.status!=="completed").length ||
    jobs.filter(j=>j.status==="active").length>16) return null;
  for(const item of typed) {
    const completed = jobs.filter(j=>j.specimenId===item.id&&j.status==="completed");
    // Every processing stage requires its real, paid predecessor receipt.
    if(completed.length!==stages.indexOf(item.stage) ||
      completed.some(j=>!CONSERVATION_STEPS_V112.slice(0,stages.indexOf(item.stage)).some(s=>s.to===j.toStage))) return null;
  }
  return {version:1,specimens:typed,toolCondition:raw.toolCondition,
    ...(service?{fieldToolServiceV1:service}:{}),
    ...(raw.reinforcedTool===true?{reinforcedTool:true}:{}),
    ...(receipt && object(receipt) ? {forgedToolReceiptV1:{
      version:1 as const, clanId:receipt.clanId as FieldToolForgeReceiptV1["clanId"],
      materialUnits:2 as const,
    }} : {}),
    toolUseIds:[...raw.toolUseIds] as string[],jobs,settledEncounterRuns:{...raw.settledEncounterRuns} as Partial<Record<MissionId,number>>,archive};
}
export function harvestInventoryForV112(inventory: Pick<PlayerInventory,"harvestV112">):HarvestInventoryV112 {
  return normalizeHarvestInventoryV112(inventory.harvestV112) ?? emptyHarvestInventoryV112();
}
export function capacityForArmorV112(armorId:ArmorId):{massKg:number;volumeUnits:number} {
  return armorId==="scout"?{massKg:24,volumeUnits:18}:armorId==="berserker"?{massKg:52,volumeUnits:30}:{massKg:36,volumeUnits:24};
}
export function fieldLoadV112(items:readonly FieldSpecimenV112[],armorId:ArmorId,carcassMassKg=0) {
  const capacity=capacityForArmorV112(armorId);
  const massKg=items.reduce((sum,item)=>sum+Math.max(0,item.massKg),0)+Math.max(0,Number.isFinite(carcassMassKg)?carcassMassKg:0);
  const volumeUnits=items.reduce((sum,item)=>sum+Math.max(0,item.volumeUnits),0);
  const ratio=Math.max(massKg/capacity.massKg,volumeUnits/capacity.volumeUnits);
  const effort=Math.min(1,Math.max(0,ratio));
  return {massKg,volumeUnits,capacityMassKg:capacity.massKg,capacityVolumeUnits:capacity.volumeUnits,ratio,
    overloaded:ratio>1+1e-9,movementMultiplier:1-.32*effort,jumpMultiplier:1-.16*effort,
    climbStaminaMultiplier:1+.6*effort,noiseMultiplier:1+.8*effort};
}
export function tryCarrySpecimenV112(items:readonly FieldSpecimenV112[],item:FieldSpecimenV112,armorId:ArmorId):
  {ok:boolean;items:FieldSpecimenV112[];reason:string} {
  const valid=normalizeFieldSpecimenV112(item);
  if(!valid||valid.stage!=="raw") return {ok:false,items:[...items],reason:"Prélèvement invalide."};
  if(items.some(s=>s.id===valid.id||s.sourceId===valid.sourceId&&anatomyItemsConflictV282(s,valid)))
    return {ok:false,items:[...items],reason:"Cette partie a déjà été prélevée."};
  if(fieldLoadV112([...items,valid],armorId).overloaded)
    return {ok:false,items:[...items],reason:"Emport plein : la partie reste sur la proie. Déposez une prise avant de réessayer."};
  return {ok:true,items:[...items,valid],reason:"Prise rangée."};
}
export function flayingToolWorkMultiplierV112(condition:number):number {
  return 1+.65*(1-Math.min(100,Math.max(0,Number.isFinite(condition)?condition:100))/100);
}
export function fieldToolWearPerUseV112(reinforced = false): number {
  return reinforced ? 4 : TOOL_WEAR_PER_COMPLETION_V112;
}
export function toolConditionAfterUsesV112(condition:number,completedUses:number,reinforced=false):number {
  return Math.max(0,Math.min(100,condition)-Math.max(0,Math.floor(completedUses))*fieldToolWearPerUseV112(reinforced));
}
/** Each real, returned field extraction can credit its prey once. */
function returnedRiteHonorV169(items: readonly FieldSpecimenV112[], toolUseIds: readonly string[], prefix: string): number {
  const uses = new Set(toolUseIds);
  const prey = new Set<string>();
  for (const item of items) {
    const corpseId = item.sourceId.slice(prefix.length);
    const part = anatomyPartsV112(item.speciesId).find(entry => entry.partId === item.partId);
    const measures=part?anatomyPartialMeasuresV282(item.speciesId,item.partId,part,item.anatomyV282):null;
    if (!corpseId || !part || item.label !== part.label ||
        item.massKg !== measures?.massKg || item.volumeUnits !== measures?.volumeUnits ||
        !uses.has(prefix + part.action + ":" + corpseId) ||
        (part.requiresFlay && !uses.has(prefix + "flay:" + corpseId))) continue;
    prey.add(item.sourceId);
  }
  return Math.min(RETURN_HONOR_CAP_V169, prey.size * RETURN_HONOR_PER_PREY_V169);
}
/** A dropped child still has its earlier tool receipt. Reconstruct the parent
 * at its completion, not after later cuts, and never accept invented holes. */
function returnedAnatomyMatchesV282(item:FieldSpecimenV112,uses:readonly string[],prefix:string):boolean {
  if(!item.anatomyV282&&!isStrictAnatomyPartV281(item.partId))return true;
  const corpseId=item.sourceId.slice(prefix.length),at=uses.indexOf(prefix+'harvest-'+item.partId+':'+corpseId);
  if(at<0)return false;
  const before=uses.slice(0,at),prior=anatomyPartsV112(item.speciesId).filter(part=>before.includes(prefix+part.action+':'+corpseId))
    .map(part=>({speciesId:item.speciesId,partId:part.partId}));
  const expected=anatomyFootprintV282(item.speciesId,item.partId,prior);
  return item.anatomyV282?JSON.stringify(item.anatomyV282)===JSON.stringify(expected):!!expected&&expected.excludedPartIds.length===0;
}

/** One terminal write atomically records the monotone mission encounter.
 * A per-mission watermark retains idempotence without an ever-growing ID list.
 * Existing GameClient session checks also reject stale terminal callbacks. */
export function deliverHarvestV112(save:SaveGame,rawItems:unknown,rawUseIds:unknown,success:boolean,
  missionId?:MissionId,encounterRun?:number):{ok:boolean;inventory:PlayerInventory;reason:string;returnedRiteHonor?:number} {
  const refuse=(reason:string)=>({ok:false,inventory:save.inventory,reason});
  const ledger=normalizeHarvestInventoryV112(save.inventory.harvestV112);
  if(!ledger)return refuse("Registre de conservation incompatible.");
  if(rawItems!==undefined&&!Array.isArray(rawItems)||rawUseIds!==undefined&&!Array.isArray(rawUseIds))return refuse("Prélèvements de mission invalides.");
  const items=Array.isArray(rawItems)?rawItems.map(normalizeFieldSpecimenV112):[];
  if(items.some(x=>!x||x.stage!=="raw")||items.length>64)return refuse("Prélèvements de mission invalides.");
  const uses=Array.isArray(rawUseIds)?rawUseIds:[];
  if(uses.length>MAX_TOOL_RECEIPTS||uses.some(x=>!id(x))||new Set(uses).size!==uses.length)
    return refuse("Usages d'outil invalides.");
  if(encounterRun===undefined&&items.length===0&&uses.length===0)return {ok:true,inventory:save.inventory,reason:""};
  if(!missionId||!MISSION_IDS.includes(missionId)||typeof encounterRun!=="number"||!Number.isSafeInteger(encounterRun)||encounterRun<0)
    return refuse("Identité de rencontre manquante.");
  const run=encounterRun as number,watermark=ledger.settledEncounterRuns[missionId]??-1;
  if(run<=watermark)return {ok:true,inventory:save.inventory,reason:"Rencontre déjà enregistrée."};
  if(run!==save.missionProgress[missionId].attempts)return refuse("Cette rencontre ne correspond plus à la campagne.");
  const prefix=missionId+":"+run+":";
  if((items as FieldSpecimenV112[]).some(s=>!s.sourceId.startsWith(prefix)||s.id!==s.sourceId+":"+s.partId)||
    (uses as string[]).some(x=>!x.startsWith(prefix)))return refuse("Prélèvement d'une autre rencontre.");
  if((items as FieldSpecimenV112[]).some((s,index)=>
    (isStrictAnatomyPartV281(s.partId)||s.methodV281!==undefined||s.flayMethodV281!==undefined||s.anatomyV282!==undefined)&&
    (!s.sourceId.slice(prefix.length)||!uses.includes(prefix+"harvest-"+s.partId+":"+s.sourceId.slice(prefix.length))||
      s.flayMethodV281!==undefined&&!uses.includes(prefix+"flay:"+s.sourceId.slice(prefix.length)))||!returnedAnatomyMatchesV282(s,uses,prefix)||
    (items as FieldSpecimenV112[]).slice(0,index).some(other=>other.sourceId===s.sourceId&&anatomyItemsConflictV282(other,s))))
    return refuse("Le trophée demande un reçu de prélèvement unique sur les parties encore présentes de cette proie.");
  if(uses.length&&!save.inventory.fieldToolIds.includes("flaying-tool"))return refuse("Aucun outil acquis pour ces opérations.");
  if(uses.length&&ledger.fieldToolServiceV1&&ledger.fieldToolServiceV1.status!=="received")
    return refuse("Outil absent du portage : aucun prélèvement attribué pendant son dépôt à la forge.");
  const next=[...ledger.specimens];
  if(success)for(const value of items as FieldSpecimenV112[]) {
    const previous=next.find(x=>x.id===value.id||x.sourceId===value.sourceId&&anatomyItemsConflictV282(x,value));
    if(previous) return refuse("Prélèvement déjà enregistré dans une autre rencontre.");
    next.push(value);
  }
  if(next.length>HARVEST_DEPOT_LIMIT_V112)return refuse("Dépôt plein : archivez des prises montées avant une nouvelle chasse.");
  const awarded = success ? returnedRiteHonorV169(items as FieldSpecimenV112[], uses as string[], prefix) : 0;
  return {ok:true,reason:"",...(awarded > 0 ? {returnedRiteHonor:awarded} : {}),inventory:{...save.inventory,harvestV112:{...ledger,specimens:next,
    toolCondition:toolConditionAfterUsesV112(ledger.toolCondition,uses.length,ledger.reinforcedTool),
    toolUseIds:[...uses] as string[],settledEncounterRuns:{...ledger.settledEncounterRuns,[missionId]:run}}}};
}
export interface ConservationActionResultV112 {ok:boolean;save:SaveGame;message:string}
export function startConservationV112(save:SaveGame,specimenId:string):ConservationActionResultV112 {
  const ledger=normalizeHarvestInventoryV112(save.inventory.harvestV112);
  const item=ledger?.specimens.find(s=>s.id===specimenId),step=item&&CONSERVATION_STEPS_V112.find(s=>s.from===item.stage);
  const refuse=(message:string)=>({ok:false,save,message});
  if(!ledger||!item||!step)return refuse("Cette prise ne demande plus de travail ou n'existe pas.");
  if(ledger.jobs.some(j=>j.specimenId===item.id&&j.status!=="completed"))return refuse("Une opération existe déjà sur cette prise. Reprenez-la sans payer de nouveau.");
  if(ledger.jobs.filter(j=>j.status==="active").length>=16)return refuse("Les 16 postes de travail sont occupés.");
  if(!Number.isSafeInteger(save.profile.clanMarks)||save.profile.clanMarks<step.cost)return refuse("Marques insuffisantes ; aucun travail engagé.");
  const job:ConservationJobV112={id:item.id+":"+step.to,specimenId:item.id,fromStage:step.from,toStage:step.to,
    unitsDone:0,unitsRequired:step.units,costPaid:step.cost,status:"active"};
  return {ok:true,message:step.label+" engagé : "+step.cost+" marques confirmées ; "+step.units+" gestes manuels.",
    save:{...save,profile:{...save.profile,clanMarks:save.profile.clanMarks-step.cost},
      inventory:{...save.inventory,harvestV112:{...ledger,jobs:[...ledger.jobs,job]}}}};
}
export function workConservationV112(save:SaveGame,jobId:string):ConservationActionResultV112 {
  const ledger=normalizeHarvestInventoryV112(save.inventory.harvestV112),job=ledger?.jobs.find(j=>j.id===jobId&&j.status==="active");
  if(!ledger||!job)return {ok:false,save,message:"Ce travail est terminé ou indisponible."};
  const done=job.unitsDone+1,complete=done===job.unitsRequired;
  return {ok:true,message:complete?"Étape terminée et enregistrée.":"Geste enregistré "+done+"/"+job.unitsRequired+".",
    save:{...save,inventory:{...save.inventory,harvestV112:{...ledger,
      specimens:ledger.specimens.map(s=>s.id===job.specimenId&&complete?{...s,stage:job.toStage}:s),
      jobs:ledger.jobs.map(j=>j.id===job.id?{...j,unitsDone:done,status:complete?"completed":"active"}:j)}}}};
}
/** Suspending releases a workbench slot without consuming a specimen, paid marks
 * or confirmed gestures. Resuming claims an active slot and never charges again. */
function setConservationPausedV112(save:SaveGame,jobId:string,paused:boolean):ConservationActionResultV112 {
  const ledger=normalizeHarvestInventoryV112(save.inventory.harvestV112);
  const expected=paused?"active":"paused";
  const job=ledger?.jobs.find(j=>j.id===jobId&&j.status===expected);
  if(!ledger||!job)return {ok:false,save,message:"Cette opération ne peut pas être "+(paused?"suspendue":"reprise")+"."};
  if(!paused&&ledger.jobs.filter(j=>j.status==="active").length>=16)
    return {ok:false,save,message:"Les 16 postes sont occupés. Le travail reste suspendu sans perte."};
  return {ok:true,message:paused
    ?"Opération suspendue. La prise, les "+job.unitsDone+"/"+job.unitsRequired+" gestes et les "+job.costPaid+" marques déjà payées sont conservés. Reprise sans frais."
    :"Opération reprise sans frais. Les gestes déjà enregistrés sont conservés.",
    save:{...save,inventory:{...save.inventory,harvestV112:{...ledger,
      jobs:ledger.jobs.map(j=>j.id===job.id?{...j,status:paused?"paused":"active"}:j)}}}};
}
export function pauseConservationV112(save:SaveGame,jobId:string):ConservationActionResultV112 {
  return setConservationPausedV112(save,jobId,true);
}
export function resumeConservationV112(save:SaveGame,jobId:string):ConservationActionResultV112 {
  return setConservationPausedV112(save,jobId,false);
}
export function repairFieldToolV112(save:SaveGame):ConservationActionResultV112 {
  const ledger=normalizeHarvestInventoryV112(save.inventory.harvestV112);
  if(!ledger||!save.inventory.fieldToolIds.includes("flaying-tool"))return {ok:false,save,message:"Acquérez d'abord l'outil de dépeçage."};
  if(ledger.fieldToolServiceV1 && ledger.fieldToolServiceV1.status!=="received")
    return {ok:false,save,message:"Le Flaying Tool est déposé à la forge. Reprenez-le après le travail."};
  if(ledger.toolCondition===100)return {ok:false,save,message:"L'outil est déjà affûté."};
  return {ok:true,message:"Outil affûté gratuitement. Les reçus d'usure restent conservés.",
    save:{...save,inventory:{...save.inventory,harvestV112:{...ledger,toolCondition:100}}}};
}

/** Explicit storage action: the mounted physical collection remains owned in
 * counted reserve; detail cards and finished work receipts leave the workbench. */
export function archiveMountedSpecimenV112(save:SaveGame,specimenId:string):ConservationActionResultV112 {
  const ledger=normalizeHarvestInventoryV112(save.inventory.harvestV112),item=ledger?.specimens.find(s=>s.id===specimenId);
  if(!ledger||!item||item.stage!=="mounted")return {ok:false,save,message:"Seule une prise entièrement montée peut rejoindre la réserve."};
  const existing=ledger.archive.find(a=>harvestArchiveKeyV285(a)===harvestArchiveKeyV285(item));
  if(!existing&&ledger.archive.length>=512)return {ok:false,save,message:"Le catalogue de réserve est plein ; la prise reste exposée."};
  if(existing&&existing.count>=Math.floor(Number.MAX_SAFE_INTEGER/100))return {ok:false,save,message:"Comptage de réserve maximal ; la prise reste exposée."};
  const archive=existing?ledger.archive.map(a=>a===existing?{...a,count:a.count+1,qualityTotal:a.qualityTotal+item.quality}:a):
    [...ledger.archive,{speciesId:item.speciesId,partId:item.partId,label:item.label,count:1,qualityTotal:item.quality,
      ...(item.anatomyV282?{anatomyV282:item.anatomyV282}:{})}];
  return {ok:true,message:"Prise rangée dans la réserve permanente ; sa possession et sa qualité restent comptées.",
    save:{...save,inventory:{...save.inventory,harvestV112:{...ledger,archive,
      specimens:ledger.specimens.filter(s=>s.id!==item.id),jobs:ledger.jobs.filter(j=>j.specimenId!==item.id)}}}};
}
