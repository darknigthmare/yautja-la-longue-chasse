import type { HunterAppearance, HunterOfficialSlotV181 } from "./types";
import exactAliases from "./data/hunterOfficialArsenalAliasesV257.json";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry, type ProducedArsenalVisual } from "./producedArsenal";
import { GOLDEN_ANGEL_SCABBARD_V252, goldenAngelScabbardReferenceV252,
  goldenAngelScabbardSourcesV252 } from "./hunterGoldenAngelScabbardV252";

export interface HunterOfficialArsenalLinkV251 {
  readonly referenceId: string;
  /** Reviewed same-edition catalogue alias; the art retains its original source ID. */
  readonly sourceReferenceId?: string;
  readonly entry: ProducedArsenalEntry;
  /** Source-matched equipment art; the measured Golden Angel sheath is explicit. */
  readonly visuals: readonly ProducedArsenalVisual[];
  readonly carriedAccessory?: "scabbard";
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
// Only explicit, unique aliases into original equipment records are accepted.
// Reject chains, existing IDs and carried accessories instead of guessing an edition.
const aliasIds = new Set(exactAliases.aliases.map(alias => alias.referenceId));
for (const alias of exactAliases.aliases) {
  if (byReference.has(alias.referenceId) || aliasIds.has(alias.sourceReferenceId)
    || exactAliases.aliases.filter(item => item.referenceId === alias.referenceId).length !== 1) continue;
  const targets = (byReference.get(alias.sourceReferenceId) ?? []).filter(link =>
    link.entry.id === alias.entryId && link.entry.binding.kind === "weapon" && !link.carriedAccessory);
  if (targets.length !== 1) continue;
  byReference.set(alias.referenceId, Object.freeze([Object.freeze({ ...targets[0],
    referenceId: alias.referenceId, sourceReferenceId: alias.sourceReferenceId })]));
}
const EMPTY: readonly HunterOfficialArsenalLinkV251[] = Object.freeze([]);

export function hunterOfficialArsenalLinksV251(referenceId: unknown): readonly HunterOfficialArsenalLinkV251[] {
  return typeof referenceId === "string" ? byReference.get(referenceId) ?? EMPTY : EMPTY;
}

/** Explicit selections only: a previously recorded source never masks a changed model. */
export function hunterOfficialArsenalSelectedV251(appearance: HunterAppearance, link: HunterOfficialArsenalLinkV251): boolean {
  return appearance.producedArsenalSelections?.[link.entry.binding.id] === link.entry.id;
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
  return {
    ...appearance,
    presetId: "custom",
    officialSelectionsV181: { ...appearance.officialSelectionsV181, [reference.slot]: reference.id },
    producedArsenalSelections: { ...appearance.producedArsenalSelections, [link.entry.binding.id]: link.entry.id },
  };
}
