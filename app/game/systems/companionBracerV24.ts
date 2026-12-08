import type { HunterAppearance, PlayerInventory } from "../types";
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
}
const isRecord=(value:unknown):value is Record<string,unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) &&
  [Object.prototype,null].includes(Object.getPrototypeOf(value)) &&
  Reflect.ownKeys(value).every(key=>typeof key==="string" &&
    Object.getOwnPropertyDescriptor(value,key)?.enumerable === true &&
    Object.hasOwn(Object.getOwnPropertyDescriptor(value,key)??{},"value"));

export const acolyteBracerIdV24 = (memberId:string):string =>
  "acolyte-bracer:"+memberId;

export function normalizeAcolyteBracerV24(value:unknown):AcolyteBracerV24|null {
  if(!isRecord(value) || Reflect.ownKeys(value).length!==5 ||
     !["id","memberId","clanId","materialUnits","worn"].every(key=>Object.hasOwn(value,key)) ||
     !isOriginalYautjaWardrobeEligibleV21(value.memberId) ||
     value.id!==acolyteBracerIdV24(value.memberId) ||
     !["CL7","CL15"].includes(String(value.clanId)) ||
     value.materialUnits!==ACOLYTE_FORGED_BRACER_V24.materialUnits ||
     typeof value.worn!=="boolean") return null;
  return {id:value.id as string,memberId:value.memberId as string,
    clanId:value.clanId as AcolyteBracerClanV24,materialUnits:3,
    worn:value.worn};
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

/** Applies a visual source mark to the existing modular bracer only when
 * worn. Recoloring the plate itself remains the independent V22/V23 choice.
 * No new model, hitbox, armor rating, mask or loadout is created.
 */
export function acolyteBracerAppearanceV24(
  appearance:HunterAppearance, record:AcolyteBracerV24|null|undefined,
):HunterAppearance {
  if(!record?.worn || !normalizeAcolyteBracerV24(record))return appearance;
  const plates={...appearance.piecesV146};
  const base=plates.bracer;
  plates.bracer={
    primary:base?.primary??null,
    secondary:base?.secondary??null,
    accent:record.clanId==="CL7"?"#D6A272":"#A4B5CB",
    light:base?.light??null,
    finish:"polished",
  };
  return {...appearance,piecesV146:plates};
}
