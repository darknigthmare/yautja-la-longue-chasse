import type { HunterAppearance, HunterOfficialSlotV181 } from "./types";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry, type ProducedArsenalVisual } from "./producedArsenal";
import { GOLDEN_ANGEL_SCABBARD_V252, goldenAngelScabbardReferenceV252,
  goldenAngelScabbardSourcesV252 } from "./hunterGoldenAngelScabbardV252";
import { hunterOfficialEquipmentArsenalLinksV258, type HunterOfficialEquipmentSourceBridgeV258 } from "./hunterOfficialEquipmentArsenalV258";
import { hunterOfficialArsenalReferenceLinksV260, type HunterOfficialArsenalReferenceV260 } from "./hunterOfficialArsenalReferencesV260";
import { hunterOfficialArsenalReferenceLinksV263 } from "./hunterOfficialArsenalReferencesV263";
import { hunterOfficialArsenalReferenceLinksV264 } from "./hunterOfficialArsenalReferencesV264";
import { hunterOfficialArsenalReferenceLinksV265 } from "./hunterOfficialArsenalReferencesV265";
import { hunterOfficialArsenalReferenceLinksV266 } from "./hunterOfficialArsenalReferencesV266";
import { CLAN_LEADER_TENTACLE_V264, applyClanLeaderTentacleSelectionV264,
  normalizeClanLeaderTentacleMountV264 } from "./hunterClanLeaderTentacleV266";

export interface HunterOfficialArsenalLinkV251 {
  readonly referenceId: string;
  readonly entry: ProducedArsenalEntry;
  /** Source-matched equipment art; the measured Golden Angel sheath is explicit. */
  readonly visuals: readonly ProducedArsenalVisual[];
  readonly carriedAccessory?: "scabbard";
  readonly sourceLinkV258?: HunterOfficialEquipmentSourceBridgeV258;
  readonly sourceLinkV260?: HunterOfficialArsenalReferenceV260;
}

/** Both the durable model and a registered asset must name the exact source ID.
 * An accessory needs its own measured runtime adapter; a role alone is insufficient.
 * Two models in one source (Warrior's axe and flail) remain two explicit choices. */
const byReference = new Map<string, readonly HunterOfficialArsenalLinkV251[]>();
for (const entry of PRODUCED_ARSENAL) {
  for (const referenceId of entry.referenceIds) {
    const sheath = entry.id === GOLDEN_ANGEL_SCABBARD_V252.entryId && goldenAngelScabbardReferenceV252(referenceId)
      ? goldenAngelScabbardSourcesV252()?.sheath : null;
    if (!sheath && !entry.visuals.some(visual => visual.role === "main" && visual.referenceIds.includes(referenceId))) continue;
    const visuals = Object.freeze(sheath ? [sheath] : entry.visuals.filter(visual =>
      (visual.role === "main" || visual.role === "paired") && visual.referenceIds.includes(referenceId)));
    byReference.set(referenceId, Object.freeze([...(byReference.get(referenceId) ?? []),
      Object.freeze({ referenceId, entry, visuals, ...(sheath ? { carriedAccessory: "scabbard" as const } : {}) })]));
  }
}
for (const link of hunterOfficialEquipmentArsenalLinksV258()) {
  byReference.set(link.referenceId, Object.freeze([...(byReference.get(link.referenceId) ?? []), Object.freeze(link)]));
}
for (const link of [...hunterOfficialArsenalReferenceLinksV260(), ...hunterOfficialArsenalReferenceLinksV263(), ...hunterOfficialArsenalReferenceLinksV264(), ...hunterOfficialArsenalReferenceLinksV265(), ...hunterOfficialArsenalReferenceLinksV266()]) {
  // An exact source link owns the reference if a future catalogue adds it.
  if (!byReference.has(link.referenceId)) byReference.set(link.referenceId, Object.freeze([Object.freeze(link)]));
}
const EMPTY: readonly HunterOfficialArsenalLinkV251[] = Object.freeze([]);

export function hunterOfficialArsenalLinksV251(referenceId: unknown): readonly HunterOfficialArsenalLinkV251[] {
  return typeof referenceId === "string" ? byReference.get(referenceId) ?? EMPTY : EMPTY;
}

/** Explicit selections only: a previously recorded source never masks a changed model. */
export function hunterOfficialArsenalSelectedV251(appearance: HunterAppearance, link: HunterOfficialArsenalLinkV251): boolean {
  if (appearance.producedArsenalSelections?.[link.entry.binding.id] !== link.entry.id) return false;
  if (link.entry.id !== CLAN_LEADER_TENTACLE_V264.modelId) return true;
  const right = normalizeClanLeaderTentacleMountV264(appearance.clanLeaderTentacleMountV264, appearance) === "right";
  return link.referenceId === CLAN_LEADER_TENTACLE_V264.rightReference ? right : !right;
}

/** Cosmetic draft selection only. Equipping, unlocks, capacity and inventory stay
 * with the existing arsenal reducer. The reference pose is not a forced game state. */
export function applyHunterOfficialArsenalV251(
  appearance: HunterAppearance,
  reference: { readonly id: string; readonly slot: HunterOfficialSlotV181 },
  modelId: string,
): HunterAppearance {
  const link = hunterOfficialArsenalLinksV251(reference.id).find(item => item.entry.id === modelId);
  if (!link) return appearance;
  return applyClanLeaderTentacleSelectionV264({
    ...appearance,
    presetId: "custom",
    officialSelectionsV181: { ...appearance.officialSelectionsV181, [reference.slot]: reference.id },
    producedArsenalSelections: { ...appearance.producedArsenalSelections, [link.entry.binding.id]: link.entry.id },
  }, reference.id, modelId);
}
