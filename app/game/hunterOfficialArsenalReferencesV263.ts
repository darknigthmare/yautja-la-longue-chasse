import manifest from "./data/officialArsenalReferenceLinksV263.json";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry } from "./producedArsenal";
import { hunterOfficialArsenalReferenceLinksV260, type HunterOfficialArsenalReferenceV260 } from "./hunterOfficialArsenalReferencesV260";

/** Two exact edition links to installed art. No new equipment, anatomy, hidden
 * surface or artistic approval follows from a catalogue reference. */
export const HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263 =
  manifest.links as readonly HunterOfficialArsenalReferenceV260[];

export function hunterOfficialArsenalReferenceLinksV263(
  entries: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
  specs: readonly HunterOfficialArsenalReferenceV260[] = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263,
) {
  return hunterOfficialArsenalReferenceLinksV260(entries, specs);
}
