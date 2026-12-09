import type { HunterAppearance, PlayerInventory, MissionId } from "../types";
import { EXCHANGE_MATERIAL_SPECIES_V147, TROPHY_EXCHANGE_CLANS_V147 } from "./trophyUsagesV147";
import { normalizeHarvestInventoryV112 } from "./harvestInventoryV112";
import { isOriginalYautjaWardrobeEligibleV21 } from "./companionWardrobeV21";

/** V24 original game component. Material-provenance equipment attached to a
 * single genuinely recruited Yautja, not a copy of a film weapon or a premium
 * mask. The source rig already contains a bracer shape; its separate 1:1 art
 * is still missing, so do not award any armor stat or invented hitbox here.
 */
export const ACOLYTE_FORGED_BRACER_V24 = {
  id: "acolyte-clan-bracer",
  label: "Brassard forgé de compagnon",
  materialSpecies: EXCHANGE_MATERIAL_SPECIES_V147,
  allowedClanIds: ["CL7", "CL15"],
  materialUnits: 3,
  tier: 3,
  recommendedLevel: 21,
  levelSource: "proposal",
} as const;

export type AcolyteBracerClanV24 = "CL7" | "CL15";
export interface AcolyteBracerV24 {
  id: string;
  memberId: string;
  clanId: AcolyteBracerClanV24;
  materialUnits: 3;
  worn: boolean;
  /** Optional V25: old V24 receipts remain pristine until a verified field sortie. */
  conditionV25?: number;
  lastWearV25?: AcolyteBracerWearReceiptV25;
}
export interface AcolyteBracerWearReceiptV25 {
  runId: string; missionId: MissionId; encounterRun: number; loss: 8 | 14;
}
export const ACOLYTE_BRACER_MAINTENANCE_V25 = {
  fullHealthWear: 8, woundedWear: 14, repairPoints: 25, repairUnits: 1,
} as const;
const MISSIONS_V25: readonly MissionId[] = [
  "jungle-vey", "ice-cryostalker", "volcano-bad-blood", "swamp-hydra",
  "desert-sandmaw", "ocean-leviathan", "fungal-hivemind", "ruins-ancient-guardian",
];
const isRecord=(value:unknown):value is Record<string,unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) &&
  [Object.prototype,null].includes(Object.getPrototypeOf(value)) &&
  Reflect.ownKeys(value).every(key=>typeof key==="string" &&
    Object.getOwnPropertyDescriptor(value,key)?.enumerable === true &&
    Object.hasOwn(Object.getOwnPropertyDescriptor(value,key)??{},"value"));

export const acolyteBracerIdV24 = (memberId:string):string =>
  "acolyte-bracer:"+memberId;

export function normalizeAcolyteBracerV24(value:unknown):AcolyteBracerV24|null {
  const hasCondition=isRecord(value) && Object.hasOwn(value,"conditionV25");
  const hasWear=isRecord(value) && Object.hasOwn(value,"lastWearV25");
  if(!isRecord(value) || Reflect.ownKeys(value).length!==5+(hasCondition?1:0)+(hasWear?1:0) ||
     !["id","memberId","clanId","materialUnits","worn"].every(key=>Object.hasOwn(value,key)) ||
     !isOriginalYautjaWardrobeEligibleV21(value.memberId) ||
     value.id!==acolyteBracerIdV24(value.memberId) ||
     !["CL7","CL15"].includes(String(value.clanId)) ||
     value.materialUnits!==ACOLYTE_FORGED_BRACER_V24.materialUnits ||
     typeof value.worn!=="boolean" ||
     (hasCondition && (!Number.isSafeInteger(value.conditionV25) ||
       Number(value.conditionV25)<0 || Number(value.conditionV25)>100)) ||
     (hasCondition && value.conditionV25===0 && value.worn===true) ||
     (hasWear && !hasCondition))return null;
  const receipt=value.lastWearV25;
  if(hasWear && (!isRecord(receipt) || Reflect.ownKeys(receipt).length!==4 ||
    !["runId","missionId","encounterRun","loss"].every(key=>Object.hasOwn(receipt,key)) ||
    typeof receipt.runId!=="string" || receipt.runId.length<1 || receipt.runId.length>160 ||
    /[\x00-\x1f\x7f]/.test(receipt.runId) ||
    !MISSIONS_V25.includes(receipt.missionId as MissionId) ||
    !Number.isSafeInteger(receipt.encounterRun) || Number(receipt.encounterRun)<0 ||
    ![ACOLYTE_BRACER_MAINTENANCE_V25.fullHealthWear,ACOLYTE_BRACER_MAINTENANCE_V25.woundedWear]
      .includes(receipt.loss as 8|14)))return null;
  return {id:value.id as string,memberId:value.memberId as string,
    clanId:value.clanId as AcolyteBracerClanV24,materialUnits:3,
    worn:value.worn,
    ...(hasCondition ? {conditionV25:value.conditionV25 as number} : {}),
    ...(hasWear && isRecord(receipt) ? {lastWearV25:{
      runId:receipt.runId as string,missionId:receipt.missionId as MissionId,
      encounterRun:receipt.encounterRun as number,loss:receipt.loss as 8|14,
    }} : {})};
}
export function acolyteBracerConditionV25(record:AcolyteBracerV24):number {
  return record.conditionV25 ?? 100;
}
/** Only the existing mission settlement can pass a genuine bound extraction.
 * Calling this helper does not grant an inventory right, and it refuses a
 * duplicate runId even if a stale API tries to settle the same sortie twice. */
export function wearAcolyteBracerV25(record:AcolyteBracerV24,
  outcome:{runId:string;missionId:MissionId;encounterRun:number;health:number;maxHealth:number}):AcolyteBracerV24 {
  if(!record.worn || record.lastWearV25?.runId===outcome.runId ||
    !normalizeAcolyteBracerV24(record) || !outcome.runId || outcome.runId.length>160 ||
    /[\x00-\x1f\x7f]/.test(outcome.runId) ||
    !MISSIONS_V25.includes(outcome.missionId) ||
    !Number.isSafeInteger(outcome.encounterRun) || outcome.encounterRun<0 ||
    !Number.isFinite(outcome.health) || !Number.isFinite(outcome.maxHealth) ||
    outcome.health<=0 || outcome.maxHealth<=0 || outcome.health>outcome.maxHealth) return record;
  const loss=outcome.health<outcome.maxHealth
    ? ACOLYTE_BRACER_MAINTENANCE_V25.woundedWear
    : ACOLYTE_BRACER_MAINTENANCE_V25.fullHealthWear;
  const conditionV25=Math.max(0,acolyteBracerConditionV25(record)-loss);
  return {...record,conditionV25,worn:conditionV25>0,
    lastWearV25:{runId:outcome.runId,missionId:outcome.missionId,encounterRun:outcome.encounterRun,loss}};
}

export const acolyteBracerForV24 = (
  state:{bracersV24?:readonly AcolyteBracerV24[]}|null|undefined, id:string,
):AcolyteBracerV24|null => state?.bracersV24?.find(item=>item.memberId===id)??null;

export function acolyteBracerMaterialQuoteV24(inventory:PlayerInventory|undefined,
  clanId:string):{eligible:boolean;available:number;required:number;reason:string} {
  const validClan=(ACOLYTE_FORGED_BRACER_V24.allowedClanIds as readonly string[]).includes(clanId) &&
    TROPHY_EXCHANGE_CLANS_V147.some(x=>x.id===clanId);
  const items=inventory ? normalizeHarvestInventoryV112(inventory.harvestV112) : null;
  const entry=items?.archive.find(x=>x.speciesId===ACOLYTE_FORGED_BRACER_V24.materialSpecies && x.partId===clanId);
  const available=entry?.count??0;
  return {eligible:!!items&&validClan&&available>=3,available,required:3,
    reason:!validClan?"Ce clan ne fournit pas le métal de cette pièce.":
      !items?"Réserve de trophées incompatible, aucune pièce ne peut être forgée.":
      available<3?"Trois unités issues de trophées réellement échangés avec ce clan sont nécessaires.":
      "Stock authentifié. La fabrication consomme trois unités et inscrit un unique brassard pour cet Acolyte."};
}

export function acolyteBracerRepairQuoteV25(inventory:PlayerInventory|undefined,
  record:AcolyteBracerV24|null|undefined):{
    eligible:boolean;available:number;required:number;current:number;restored:number;reason:string
  } {
  const valid=record ? normalizeAcolyteBracerV24(record) : null;
  const harvest=inventory ? normalizeHarvestInventoryV112(inventory.harvestV112) : null;
  const item=valid && harvest?.archive.find(row=>
    row.speciesId===ACOLYTE_FORGED_BRACER_V24.materialSpecies&&row.partId===valid.clanId);
  const current=valid ? acolyteBracerConditionV25(valid) : 0;
  const restored=Math.min(100,current+ACOLYTE_BRACER_MAINTENANCE_V25.repairPoints);
  const available=item?.count??0;
  const required=ACOLYTE_BRACER_MAINTENANCE_V25.repairUnits;
  const reason=!valid?"Brassard individuel manquant ou illisible.":
    !harvest?"Réserve de matériaux incompatible : les fournitures restent protégées.":
    current>=100?"Brassard déjà en parfait état, aucune matière à dépenser.":
    available<required?"Un matériau du même clan que ce brassard est requis pour la réparation.":
    "Réparer ce brassard de "+(restored-current)+" points en consommant "+
      required+" matériau "+valid.clanId+" réellement échangé.";
  return {eligible:!!valid&&!!harvest&&current<100&&available>=required,
    available,required,current,restored,reason};
}

/** Applies a visual source mark to the existing modular bracer only when
 * worn. Recoloring the plate itself remains the independent V22/V23 choice.
 * No new model, hitbox, armor rating, mask or loadout is created.
 */
export function acolyteBracerAppearanceV24(
  appearance:HunterAppearance, record:AcolyteBracerV24|null|undefined,
):HunterAppearance {
  if(!record?.worn || !normalizeAcolyteBracerV24(record) ||
      acolyteBracerConditionV25(record)===0)return appearance;
  const wornMetal=acolyteBracerConditionV25(record)<=25;
  const plates={...appearance.piecesV146};
  const base=plates.bracer;
  plates.bracer={
    primary:base?.primary??null,
    secondary:base?.secondary??null,
    accent:wornMetal
      ? record.clanId==="CL7"?"#816B57":"#6B7582"
      : record.clanId==="CL7"?"#D6A272":"#A4B5CB",
    light:base?.light??null,
    finish:wornMetal?"matte":"polished",
  };
  return {...appearance,piecesV146:plates};
}
