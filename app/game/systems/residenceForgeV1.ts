import type { PlayerInventory, SaveGame } from "../types";
import {
  houseV149, normalizeResidenceV149, residenceAccessV149,
  type ResidenceStateV149, type ResidenceContextV149,
} from "./residenceV149";
import { normalizeHarvestInventoryV112 } from "./harvestInventoryV112";
import { EXCHANGE_MATERIAL_SPECIES_V147, TROPHY_EXCHANGE_CLANS_V147 } from "./trophyUsagesV147";

/** Original-game object, not a 1:1 asset copied from a film or figure.
 * Each confirmed house gets at most one original clan-forged wall sconce.
 * The object starts carried. The native V149 room/slot transaction handles
 * physical placement, ownership, packing and relocation afterwards.
 */
export const RESIDENCE_FORGE_V1 = {
  recipeId: "clan-forged-memory-sconce-v1",
  materials: 2,
  allowedClanIds: ["CL7", "CL15"],
  label: "Applique mémorielle forgée",
  recommendedLevel: 11,
  tier: 2,
  rarity: "inhabituel",
} as const;

export const residenceForgeObjectIdV1 = (houseId:string) =>
  "house-forge:" + houseId + ":" + RESIDENCE_FORGE_V1.recipeId;

export interface ResidenceForgeQuoteV1 {
  ok: boolean;
  reason: string;
  houseId: string;
  clanId: string;
  availableUnits: number;
  requiredUnits: number;
  existingObjectId: string | null;
}

export function residenceForgeQuoteV1(
  save: SaveGame, houseId: string, clanId: string, context: ResidenceContextV149,
): ResidenceForgeQuoteV1 {
  const state = normalizeResidenceV149(save.residenceV149);
  const house=houseV149(houseId);
  const harvest=normalizeHarvestInventoryV112(save.inventory.harvestV112);
  const existingObjectId=residenceForgeObjectIdV1(houseId);
  const source=harvest?.archive.find(material=>material.speciesId===EXCHANGE_MATERIAL_SPECIES_V147 &&
    material.partId===clanId);
  const availableUnits=source?.count??0;
  const recognized=(RESIDENCE_FORGE_V1.allowedClanIds as readonly string[]).includes(clanId) &&
    TROPHY_EXCHANGE_CLANS_V147.some(c=>c.id===clanId);
  const already=state?.objects.some(object=>object.id===existingObjectId)??false;
  // V149 normalizes a malformed historical move to null for display. A new
  // physical craft must NOT treat that invalid move as "free to craft".
  const transferUncertain=!!save.residenceV149?.transfer && !state?.transfer;
  const access=house && state ? residenceAccessV149(state,house.id,context) : null;
  const reason=!house?"Maison inconnue.":
    !state?"Registre de résidence absent ou incompatible : aucun droit ni matériau attribué.":
    !harvest?"Matériaux d'une version inconnue : rien ne peut être consommé.":
    !recognized?"Ce clan ne fournit pas de métal adapté à cette applique.":
    already?"Une applique issue de cette demeure est déjà inscrite, même si elle a déménagé.":
    transferUncertain?"Déménagement incohérent : les droits et matières sont protégés, sans création d'objet.":
    state.transfer?"Déménagement en cours : aucun nouvel original n'est créé pendant le transport.":
    context.atHouseId!==house.id?"Rejoins réellement l'intérieur de cette demeure.":
    state.activeResidenceId!==house.id?"Cette maison n'est pas ta résidence active.":
    !access?.furnish?access?.missing.join(" ")||"Respect et droit d'aménager cette demeure requis.":
    availableUnits<RESIDENCE_FORGE_V1.materials?
      "Deux matériaux issus d'un échange de trophée avec ce clan sont requis.":
      "Deux matériaux seront consommés, puis l'applique sera portée dans l'inventaire de cette maison.";
  return {
    ok:!!house&&!!state&&!!harvest&&recognized&&!already&&!transferUncertain&&!state.transfer&&
      context.atHouseId===house.id&&state.activeResidenceId===house.id&&!!access?.furnish&&
      availableUnits>=RESIDENCE_FORGE_V1.materials,
    reason,houseId,clanId,availableUnits,requiredUnits:RESIDENCE_FORGE_V1.materials,
    existingObjectId:already?existingObjectId:null,
  };
}

export interface ResidenceForgeResultV1 {
  ok: boolean;
  message: string;
  save: SaveGame;
}

export function craftResidenceSconceV1(
  save: SaveGame, houseId: string, clanId: string, context: ResidenceContextV149,
): ResidenceForgeResultV1 {
  const denied=(message:string):ResidenceForgeResultV1=>({ok:false,message,save});
  const quote=residenceForgeQuoteV1(save,houseId,clanId,context);
  if(!quote.ok)return denied(quote.reason);
  const state=normalizeResidenceV149(save.residenceV149);
  const harvest=normalizeHarvestInventoryV112(save.inventory.harvestV112);
  if(!state||!harvest)return denied("Registre en conflit : fabrication annulée.");
  const found=harvest.archive.find(row=>row.speciesId===EXCHANGE_MATERIAL_SPECIES_V147&&row.partId===clanId);
  if(!found || found.count<RESIDENCE_FORGE_V1.materials)return denied("Stock devenu insuffisant.");
  const id=residenceForgeObjectIdV1(houseId);
  const nextObject={
    id,label:RESIDENCE_FORGE_V1.label,
    origin:"Forgé à "+houseV149(houseId)!.title+
      " · matériaux de clan "+clanId+" x"+RESIDENCE_FORGE_V1.materials,
    location:{kind:"carried" as const},
  };
  const residence=normalizeResidenceV149({...state,objects:[...state.objects,nextObject]});
  if(!residence||residence.objects.length!==state.objects.length+1||
    !residence.objects.some(object=>object.id===id))return denied(
      "La maison ne peut pas conserver un nouvel objet unique. Rien n'est dépensé.");

  const remaining=found.count-RESIDENCE_FORGE_V1.materials;
  const remainingQuality=remaining===0?0:
    found.qualityTotal-Math.floor(found.qualityTotal*RESIDENCE_FORGE_V1.materials/found.count);
  const archive=harvest.archive.flatMap(entry=>
    entry.speciesId===found.speciesId && entry.partId===found.partId
      ? remaining>0?[{...entry,count:remaining,qualityTotal:remainingQuality}]:[]
      :[entry]);
  const materials=normalizeHarvestInventoryV112({...harvest,archive});
  if(!materials)return denied("Réserve devenue incompatible : aucun matériau ni objet modifié.");

  return {ok:true,
    message:RESIDENCE_FORGE_V1.label+" fabriquée et inscrite comme objet unique. Place-la dans une pièce depuis les emplacements habituels.",
    save:{...save,inventory:{...save.inventory,harvestV112:materials},residenceV149:residence},
  };
}
