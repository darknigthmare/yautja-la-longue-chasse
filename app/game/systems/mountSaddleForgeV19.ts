import type { SaveGame } from "../types";
import {
  inspectMountsV153, MOUNT_FATIGUE_REFUSAL_V153, MOUNT_INJURY_REFUSAL_V153,
  type MountSaddleForgeV19,
} from "./mobility/mountsV153";
import { inspectMobilityLedger } from "./mobility/ledger";
import { normalizeHarvestInventoryV112 } from "./harvestInventoryV112";
import { EXCHANGE_MATERIAL_SPECIES_V147, TROPHY_EXCHANGE_CLANS_V147 } from "./trophyUsagesV147";

/** Original-game saddle, not a film/NECA-certified item.
 * Real result: -2 fatigue per successful native V153 trust exercise.
 * Does not cure fatigue, reduce panic injury or change mount BOND/race.
 */
export const MOUNT_SADDLE_FORGE_V19 = {
  materialUnits: 3,
  allowedClanIds: ["CL7", "CL15"],
  requiredBond: 50,
  fatigueReduction: 2,
  tier: 3,
  rarity: "rare",
  recommendedLevel: 21,
  levelCap: 50,
} as const;

export interface MountSaddleQuoteV19 {
  ok: boolean;
  reason: string;
  mountId: string;
  clanId: string;
  availableUnits: number;
  requiredUnits: number;
  bond: number | null;
  alreadySaddled: boolean;
}

export function mountSaddleQuoteV19(
  save: SaveGame, mountId: string, clanId: string,
  context: { atStable:boolean },
): MountSaddleQuoteV19 {
  const inspected=inspectMountsV153(save.mountsV153,save.createdAt);
  const animal=inspected.state?.mounts.find(m=>m.id===mountId);
  const materials=normalizeHarvestInventoryV112(save.inventory.harvestV112);
  const entry=materials?.archive.find(row=>row.speciesId===EXCHANGE_MATERIAL_SPECIES_V147&&
    row.partId===clanId);
  const availableUnits=entry?.count??0;
  const clanKnown=(MOUNT_SADDLE_FORGE_V19.allowedClanIds as readonly string[]).includes(clanId) &&
    TROPHY_EXCHANGE_CLANS_V147.some(clan=>clan.id===clanId);
  const mobility=inspectMobilityLedger(save.mobilityV1,save.createdAt);
  const busy=!!inspected.state?.session||!!save.mountRidesV156?.active||!!mobility.state?.active;
  const reason=!context.atStable?"Rejoins les Forges ou l'écurie au comptoir des montures.":
    inspected.status!=="valid"?"Registre des montures incompatible, absent ou appartenant à une autre campagne.":
    !animal?"La monture n'est pas recrutée : termine d'abord son rite, pas un achat à distance.":
    animal.saddleForgeV19?"Une selle de clan est déjà enregistrée sur cette monture.":
    animal.bond<MOUNT_SADDLE_FORGE_V19.requiredBond?
      "BOND "+MOUNT_SADDLE_FORGE_V19.requiredBond+" requis avant de lui ajuster une selle.":
    animal.injury>=MOUNT_INJURY_REFUSAL_V153?
      "Soigne la monture : ses blessures empêchent la mesure du harnais.":
    animal.fatigue>=MOUNT_FATIGUE_REFUSAL_V153?
      "La monture épuisée doit se reposer avant la fabrication.":
    busy?"Termine la séance, le véhicule ou la chevauchée avant d'équiper l'animal.":
    mobility.status==="invalid-save"||mobility.status==="future-version"?
      "Registre de garage illisible ou futur : aucune forge possible.":
    !materials?"Réserve de matériaux incompatible : aucune unité consommée.":
    !clanKnown?"Ce clan ne fournit pas de selle adaptée à cette monture.":
    availableUnits<MOUNT_SADDLE_FORGE_V19.materialUnits?
      "Trois matériaux du même clan, réellement obtenus par échange de trophée, sont nécessaires.":
    "Selle prête : 3 matériaux seront consommés, fatigue -2 par exercice terminé.";
  return {
    ok:context.atStable&&inspected.status==="valid"&&!!animal&&!animal.saddleForgeV19&&
      animal.bond>=MOUNT_SADDLE_FORGE_V19.requiredBond&&
      animal.injury<MOUNT_INJURY_REFUSAL_V153&&animal.fatigue<MOUNT_FATIGUE_REFUSAL_V153&&
      !busy&&["valid","absent"].includes(mobility.status)&&!!materials&&clanKnown&&
      availableUnits>=MOUNT_SADDLE_FORGE_V19.materialUnits,
    reason,mountId,clanId,availableUnits,requiredUnits:MOUNT_SADDLE_FORGE_V19.materialUnits,
    bond:animal?.bond??null,alreadySaddled:!!animal?.saddleForgeV19,
  };
}

export interface MountSaddleResultV19 {ok:boolean;message:string;save:SaveGame}

export function forgeMountSaddleV19(
  save:SaveGame,mountId:string,clanId:string,
  context:{atStable:boolean},
):MountSaddleResultV19 {
  const refuse=(message:string):MountSaddleResultV19=>({ok:false,message,save});
  const quote=mountSaddleQuoteV19(save,mountId,clanId,context);
  if(!quote.ok)return refuse(quote.reason);
  const inspected=inspectMountsV153(save.mountsV153,save.createdAt);
  const materials=normalizeHarvestInventoryV112(save.inventory.harvestV112);
  if(inspected.status!=="valid"||!inspected.state||!materials)
    return refuse("Archives de monture ou matériaux illisibles : aucune modification.");
  if(inspected.state.revision >= 999_999_999)return refuse("Révision de monture à sa limite : aucun reçu écrit.");
  const source=materials.archive.find(row=>row.speciesId===EXCHANGE_MATERIAL_SPECIES_V147&&row.partId===clanId);
  if(!source || source.count<MOUNT_SADDLE_FORGE_V19.materialUnits) return refuse("Stock devenu insuffisant.");
  const proof:MountSaddleForgeV19={
    version:1,clanId:clanId as MountSaddleForgeV19["clanId"],
    materialUnits:3,fatigueReduction:2,
  };
  const mounts={
    ...inspected.state,revision:inspected.state.revision+1,
    mounts:inspected.state.mounts.map(m=>m.id===mountId?{...m,saddleForgeV19:proof}:m),
  };
  if(inspectMountsV153(mounts,save.createdAt).status!=="valid")
    return refuse("Le reçu de selle ne correspond pas à la monture ; aucun matériau dépensé.");

  const remaining=source.count-MOUNT_SADDLE_FORGE_V19.materialUnits;
  const quality=remaining===0?0:
    source.qualityTotal-Math.floor(source.qualityTotal*MOUNT_SADDLE_FORGE_V19.materialUnits/source.count);
  const archive=materials.archive.flatMap(entry=>
    entry.speciesId===source.speciesId&&entry.partId===source.partId
      ? remaining>0?[{...entry,count:remaining,qualityTotal:quality}]:[]
      :[entry]);
  const next=normalizeHarvestInventoryV112({...materials,archive});
  if(!next)return refuse("Stock incomplet : aucune selle installée.");

  return {ok:true,message:"Selle de clan "+clanId+" ajustée à "+mountId+
    " : fatigue -2 par exercice de lien réussi. La panique, les blessures, le BOND et la monte réelle restent inchangés.",
    save:{...save,mountsV153:mounts,inventory:{...save.inventory,harvestV112:next}},
  };
}
