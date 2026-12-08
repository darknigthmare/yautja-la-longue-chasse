import type { PlayerInventory, SaveGame } from "../types";
import { fieldToolWearPerUseV112, normalizeHarvestInventoryV112,
  type FieldToolForgeReceiptV1 } from "./harvestInventoryV112";
import { EXCHANGE_MATERIAL_SPECIES_V147, TROPHY_EXCHANGE_CLANS_V147 } from "./trophyUsagesV147";

/**
 * First real material-crafting route: sacrifice an actual prepared trophy in
 * the clan exchange first, then consume its counted V112 material reserve in
 * the physical armory. No extra permanent save owner or unbounded receipt:
 * the existing additive `reinforcedTool?: true` is the one-time entitlement.
 * This is ORIGINAL game balance, not a film/NECA recipe or model.
 */
export const FIELD_TOOL_FORGE_V1 = {
  materialSpecies: EXCHANGE_MATERIAL_SPECIES_V147,
  allowedClanIds: ["CL7", "CL15"],
  materialUnits: 2,
  toolId: "flaying-tool",
  tier: 2,
  rarity: "inhabituel",
  recommendedLevel: 11,
  targetLevelCap: 50,
  levelSource: "proposal",
  baseWear: fieldToolWearPerUseV112(false),
  reinforcedWear: fieldToolWearPerUseV112(true),
} as const;

export interface FieldToolForgeQuoteV1 {
  ok: boolean;
  reason: string;
  clanId: string;
  clanName: string;
  availableUnits: number;
  requiredUnits: number;
  atForge: boolean;
  alreadyReinforced: boolean;
}

export function fieldToolForgeQuoteV1(
  inventory: Pick<PlayerInventory, "harvestV112" | "fieldToolIds">,
  clanId: string,
  atForge: boolean,
): FieldToolForgeQuoteV1 {
  const clan = TROPHY_EXCHANGE_CLANS_V147.find(c => c.id === clanId);
  const known = clan && (FIELD_TOOL_FORGE_V1.allowedClanIds as readonly string[]).includes(clan.id);
  const state = normalizeHarvestInventoryV112(inventory.harvestV112);
  const found = state?.archive.find(a => a.speciesId === FIELD_TOOL_FORGE_V1.materialSpecies &&
    a.partId === clanId);
  const availableUnits = found?.count ?? 0;
  const alreadyReinforced = !!state?.reinforcedTool;
  const reason = !state ? "Réserve ancienne ou incohérente : aucune matière ne peut être consommée." :
    !known ? "Ce clan n'est pas un fournisseur de métal de forge reconnu pour cette recette." :
    !inventory.fieldToolIds.includes(FIELD_TOOL_FORGE_V1.toolId)
      ? "Acquiers d'abord le Flaying Tool à l'armurerie." :
    alreadyReinforced ? "Le Flaying Tool est déjà renforcé : pas de nouvelle pièce ni de second paiement." :
    !atForge ? "Rends-toi à l'armurerie réelle ; l'atelier des trophées ne peut installer ce renfort." :
    availableUnits < FIELD_TOOL_FORGE_V1.materialUnits
      ? "Échange un trophée préparé avec ce clan contre au moins deux unités de matériau."
      : "Deux matériaux réellement conservés seront consommés. Usure de 5 à 4 points par utilisation.";
  return {
    ok: !!state && !!known && inventory.fieldToolIds.includes(FIELD_TOOL_FORGE_V1.toolId) &&
      !alreadyReinforced && atForge && availableUnits >= FIELD_TOOL_FORGE_V1.materialUnits,
    reason, clanId,
    clanName: clan?.name ?? "Clan inconnu",
    availableUnits,
    requiredUnits: FIELD_TOOL_FORGE_V1.materialUnits,
    atForge, alreadyReinforced,
  };
}

export interface FieldToolForgeResultV1 {
  ok: boolean;
  save: SaveGame;
  message: string;
}

export function forgeReinforcedFieldToolV1(
  save: SaveGame, clanId: string, context: { atForge: boolean },
): FieldToolForgeResultV1 {
  const quote = fieldToolForgeQuoteV1(save.inventory, clanId, context.atForge);
  const refuse = (message: string): FieldToolForgeResultV1 => ({ ok: false, save, message });
  if (!quote.ok) return refuse(quote.reason);
  const current = normalizeHarvestInventoryV112(save.inventory.harvestV112);
  if (!current) return refuse("Réserve illisible : forge annulée sans toucher aux matériaux.");

  const source = current.archive.find(a => a.speciesId === FIELD_TOOL_FORGE_V1.materialSpecies &&
    a.partId === clanId);
  if (!source || source.count < FIELD_TOOL_FORGE_V1.materialUnits) return refuse("Les matériaux ne sont plus disponibles.");
  const consumed = FIELD_TOOL_FORGE_V1.materialUnits;
  const remaining = source.count - consumed;
  // Preserve the actual quality total proportionally. Never invent quality or
  // duplicate a deposited trophy while deducting from the clan's archive.
  const remainingQuality = remaining === 0 ? 0
    : source.qualityTotal - Math.floor(source.qualityTotal * consumed / source.count);
  const archive = current.archive.flatMap(entry =>
    entry.speciesId === source.speciesId && entry.partId === source.partId
      ? remaining > 0 ? [{ ...entry, count: remaining, qualityTotal: remainingQuality }] : []
      : [entry]);
  const proof: FieldToolForgeReceiptV1 = {
    version: 1, clanId: clanId as FieldToolForgeReceiptV1["clanId"],
    materialUnits: FIELD_TOOL_FORGE_V1.materialUnits,
  };
  const forged = normalizeHarvestInventoryV112({
    ...current, archive, reinforcedTool: true, forgedToolReceiptV1: proof,
  });
  if (!forged || !forged.reinforcedTool ||
      forged.forgedToolReceiptV1?.clanId !== clanId) return refuse(
        "Forge non validée : aucun matériau ni droit modifié.");

  return {
    ok: true,
    message: "Flaying Tool renforcé avec deux matériaux de " + quote.clanName +
      ". Usure : " + FIELD_TOOL_FORGE_V1.baseWear + " → " +
      FIELD_TOOL_FORGE_V1.reinforcedWear + " par utilisation. Aucune marque, récompense de rang ou deuxième outil accordé.",
    save: { ...save, inventory: { ...save.inventory, harvestV112: forged } },
  };
}
