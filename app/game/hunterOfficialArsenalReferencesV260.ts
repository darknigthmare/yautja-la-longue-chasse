import manifest from "./data/officialArsenalReferenceLinksV260.json";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry, type ProducedArsenalVisual,
  type ProducedArsenalVisualState } from "./producedArsenal";
import type { HunterOfficialSlotV181, WeaponId } from "./types";

/** A second catalogue reference to documented equipment already represented by
 * an arsenal model. The historical source IDs and image bytes remain intact. */
export interface HunterOfficialArsenalReferenceV260 {
  readonly referenceId: string;
  readonly slot: HunterOfficialSlotV181;
  readonly modelId: string;
  readonly assetId: string;
  readonly assetSha256: string;
  readonly sourceReferenceId: string;
  readonly referenceSourceUrl: string;
  readonly assetSourceUrl: string;
  readonly primaryEvidenceUrl: string;
  readonly weaponId: WeaponId;
  readonly state: ProducedArsenalVisualState;
  readonly note: string;
}

export const HUNTER_OFFICIAL_ARSENAL_REFERENCES_V260 =
  manifest.links as readonly HunterOfficialArsenalReferenceV260[];

/** No matching by character name, slot, family or URL fragment. Each bridge
 * requires its exact pre-existing model, main source, state and fingerprint.
 * It selects an appearance through the existing V251 action and grants nothing. */
export function hunterOfficialArsenalReferenceLinksV260(
  entries: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
  specs: readonly HunterOfficialArsenalReferenceV260[] = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V260,
): readonly { readonly referenceId: string; readonly entry: ProducedArsenalEntry;
  readonly visuals: readonly ProducedArsenalVisual[];
  readonly sourceLinkV260: HunterOfficialArsenalReferenceV260 }[] {
  return specs.flatMap(spec => {
    if (specs.filter(candidate => candidate.referenceId === spec.referenceId).length !== 1) return [];
    const models = entries.filter(entry => entry.id === spec.modelId);
    if (models.length !== 1) return [];
    const entry = models[0];
    if (entry.binding.kind !== "weapon" || entry.binding.id !== spec.weaponId
      || entry.defaultAssetId !== spec.assetId || !entry.referenceIds.includes(spec.sourceReferenceId)
      || entry.artStatus !== "generated-unvalidated" || entry.canonicalFidelity !== "not-certified-1-to-1") return [];
    const visuals = entry.visuals.filter(visual => visual.id === spec.assetId
      && visual.role === "main" && visual.state === spec.state);
    if (visuals.length !== 1) return [];
    const visual = visuals[0];
    if (visual.sha256 !== spec.assetSha256 || !visual.referenceIds.includes(spec.sourceReferenceId)
      || !visual.sourceUrls.includes(spec.assetSourceUrl)
      || visual.artStatus !== "generated-unvalidated" || visual.canonicalFidelity !== "not-certified-1-to-1") return [];
    return [{ referenceId: spec.referenceId, entry, visuals: Object.freeze(visuals), sourceLinkV260: spec }];
  });
}
