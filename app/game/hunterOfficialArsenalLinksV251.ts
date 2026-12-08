import type { HunterAppearance, HunterOfficialSlotV181 } from "./types";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry, type ProducedArsenalVisual } from "./producedArsenal";

export interface HunterOfficialArsenalLinkV251 {
  readonly referenceId: string;
  readonly entry: ProducedArsenalEntry;
  /** Only source-matched main/paired art, never a support, effect or alternate view. */
  readonly visuals: readonly ProducedArsenalVisual[];
}

/** Both the durable model and a real main asset must name the exact source ID.
 * A sheath, effect or alternate photograph alone cannot make a reference playable.
 * Two models in one source (Warrior's axe and flail) remain two explicit choices. */
const byReference = new Map<string, readonly HunterOfficialArsenalLinkV251[]>();
for (const entry of PRODUCED_ARSENAL) {
  for (const referenceId of entry.referenceIds) {
    if (!entry.visuals.some(visual => visual.role === "main" && visual.referenceIds.includes(referenceId))) continue;
    const visuals = Object.freeze(entry.visuals.filter(visual =>
      (visual.role === "main" || visual.role === "paired") && visual.referenceIds.includes(referenceId)));
    byReference.set(referenceId, Object.freeze([...(byReference.get(referenceId) ?? []),
      Object.freeze({ referenceId, entry, visuals })]));
  }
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
