import type { SaveGame } from "../types";
import {
  HOUND_FORGE_HARNESS_BONUS_V18, HOUND_KENNEL_LOCATION_V147, HOUNDS_MAX_V147,
  isFutureHuntingHoundsV147, isResidentHoundIdV147,
  normalizeHuntingHoundsV147, type HuntingHoundsV147,
} from "./huntingHoundsV147";
import { normalizeHarvestInventoryV112 } from "./harvestInventoryV112";
import { EXCHANGE_MATERIAL_SPECIES_V147, TROPHY_EXCHANGE_CLANS_V147 } from "./trophyUsagesV147";

/** Original clan-forged, instance-bound equipment: never a breed, pigment or
 * cinematic asset. The native field simulation grants exactly +8 HP when an
 * owned, live hound enters a new hunt; no extra revive, BOND or hunt orders.
 */
export const HOUND_HARNESS_FORGE_V18 = {
  materialUnits: 2,
  allowedClanIds: ["CL7", "CL15"],
  requiredBond: 25,
  healthBonus: HOUND_FORGE_HARNESS_BONUS_V18,
  tier: 2,
  recommendedLevel: 11,
  targetLevelCap: 50,
  rarity: "inhabituel",
} as const;

export interface HoundHarnessForgeQuoteV18 {
  ok: boolean;
  reason: string;
  houndId: string;
  clanId: string;
  availableUnits: number;
  requiredUnits: number;
  currentBond: number | null;
  hasHarness: boolean;
}

const validHoundOwnerV18 = (save: SaveGame): HuntingHoundsV147 | null => {
  const raw=save.houndsV147;
  if (!raw || isFutureHuntingHoundsV147(raw) || raw.version!==1 ||
      !Array.isArray(raw.hounds) || raw.hounds.length>HOUNDS_MAX_V147) return null;
  const normalized=normalizeHuntingHoundsV147(raw);
  if (normalized.hounds.length!==raw.hounds.length ||
      new Set(raw.hounds.map(h=>h.id)).size!==raw.hounds.length ||
      raw.hounds.some(h=>!normalized.hounds.some(entry=>entry.id===h.id))) return null;
  return normalized;
};

export function houndHarnessForgeQuoteV18(
  save: SaveGame, houndId: string, clanId: string,
  context: { atKennel: boolean; residentAdmitted?: boolean },
): HoundHarnessForgeQuoteV18 {
  const hounds=validHoundOwnerV18(save);
  const animal=hounds?.hounds.find(h=>h.id===houndId);
  const materials=normalizeHarvestInventoryV112(save.inventory.harvestV112);
  const validClan=(HOUND_HARNESS_FORGE_V18.allowedClanIds as readonly string[]).includes(clanId) &&
    TROPHY_EXCHANGE_CLANS_V147.some(clan=>clan.id===clanId);
  const record=materials?.archive.find(entry=>entry.speciesId===EXCHANGE_MATERIAL_SPECIES_V147 &&
    entry.partId===clanId);
  const availableUnits=record?.count??0;
  const residentBlocked=!!animal && isResidentHoundIdV147(animal.catalogueId) &&
    context.residentAdmitted !== true;
  const reason=!context.atKennel?"Rejoins le Chenil des Pisteurs dans la cité CITY-28.":
    !hounds?"Registre canin ancien, illisible ou avec des identités répétées : aucune forge autorisée.":
    !animal?"Cet animal n'est pas enregistré dans ton chenil.":
    animal.condition==="dead"?"Ce compagnon est tombé ; son mémorial est conservé sans le ressusciter.":
    animal.condition==="wounded"?"Fais soigner le chien avant de mesurer et poser son harnais.":
    residentBlocked?"L'animal résident attend son habitat et l'accord de service de cette coque.":
    animal.forgeHarnessV18?"Un harnais de clan est déjà inscrit à cet individu, sans deuxième fabrication.":
    animal.bond<HOUND_HARNESS_FORGE_V18.requiredBond?
      "Lien BOND "+HOUND_HARNESS_FORGE_V18.requiredBond+" requis avant de lui ajuster ce harnais.":
    !materials?"Réserve de matériaux incompatible : aucun prélèvement.":
    !validClan?"Ce clan ne fournit pas de renforts pour ce harnais.":
    availableUnits<HOUND_HARNESS_FORGE_V18.materialUnits?
      "Échange un trophée préparé avec ce clan : deux unités réellement conservées sont nécessaires.":
      "Renfort prêt : deux unités seront consommées, +8 PV de base à la prochaine chasse.";
  return {
    ok:!!hounds&&!!animal&&animal.condition==="ready"&&!residentBlocked&&!animal.forgeHarnessV18 &&
      animal.bond>=HOUND_HARNESS_FORGE_V18.requiredBond&&!!materials&&validClan &&
      context.atKennel&&availableUnits>=HOUND_HARNESS_FORGE_V18.materialUnits,
    reason,houndId,clanId,availableUnits,requiredUnits:HOUND_HARNESS_FORGE_V18.materialUnits,
    currentBond:animal?.bond??null,hasHarness:!!animal?.forgeHarnessV18,
  };
}

export interface HoundHarnessForgeResultV18 {
  ok: boolean;
  message: string;
  save: SaveGame;
}

export function forgeHoundHarnessV18(
  save: SaveGame,houndId: string,clanId: string,
  context: { atKennel:boolean; residentAdmitted?:boolean },
): HoundHarnessForgeResultV18 {
  const refused=(message:string):HoundHarnessForgeResultV18=>({ok:false,save,message});
  const quote=houndHarnessForgeQuoteV18(save,houndId,clanId,context);
  if (!quote.ok) return refused(quote.reason);
  const hounds=validHoundOwnerV18(save);
  const materials=normalizeHarvestInventoryV112(save.inventory.harvestV112);
  const hound=hounds?.hounds.find(h=>h.id===houndId);
  const row=materials?.archive.find(x=>x.speciesId===EXCHANGE_MATERIAL_SPECIES_V147&&x.partId===clanId);
  if(!hounds||!materials||!hound||!row||row.count<HOUND_HARNESS_FORGE_V18.materialUnits)
    return refused("La forge n'a pas trouvé de preuve et de matériaux cohérents. Rien n'est dépensé.");

  const nextHounds: HuntingHoundsV147={
    ...hounds,hounds:hounds.hounds.map(h=>h.id!==houndId?h:{
      ...h,forgeHarnessV18:{
        version:1,clanId:clanId as "CL7"|"CL15",
        materialUnits:2,healthBonus:HOUND_FORGE_HARNESS_BONUS_V18,
      },
    }),
  };
  if(normalizeHuntingHoundsV147(nextHounds).hounds.find(h=>h.id===houndId)?.forgeHarnessV18?.clanId!==clanId)
    return refused("Le reçu de harnais ne peut pas être relu. Aucune matière dépensée.");

  const remaining=row.count-HOUND_HARNESS_FORGE_V18.materialUnits;
  const remainingQuality=remaining===0?0:
    row.qualityTotal-Math.floor(row.qualityTotal*HOUND_HARNESS_FORGE_V18.materialUnits/row.count);
  const archive=materials.archive.flatMap(entry=>
    entry.speciesId===row.speciesId&&entry.partId===row.partId
      ? remaining>0?[{...entry,count:remaining,qualityTotal:remainingQuality}]:[]
      :[entry]);
  const nextMaterials=normalizeHarvestInventoryV112({...materials,archive});
  if(!nextMaterials)return refused("Stock incohérent : aucune fabrication enregistrée.");

  return {ok:true,
    message:"Harnais renforcé de "+hound.name+" installé au chenil, origine "+clanId+
      " : +8 PV de base en chasse. Deux unités consommées, sans second chien, soin, BOND ni nouveau rang.",
    save:{...save,houndsV147:nextHounds,
      inventory:{...save.inventory,harvestV112:nextMaterials}},
  };
}
