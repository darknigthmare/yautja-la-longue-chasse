import manifest from "./data/officialArsenalReferenceLinksV264.json";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry } from "./producedArsenal";
import { hunterOfficialArsenalReferenceLinksV260, type HunterOfficialArsenalReferenceV260 } from "./hunterOfficialArsenalReferencesV260";

/** Three exact edition links to installed art. No new equipment, anatomy, hidden
 * surface or artistic approval follows from a catalogue reference. */
export const HUNTER_OFFICIAL_ARSENAL_REFERENCES_V264 =
  manifest.links as readonly HunterOfficialArsenalReferenceV260[];

export function hunterOfficialArsenalReferenceLinksV264(
  entries: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
  specs: readonly HunterOfficialArsenalReferenceV260[] = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V264,
) {
  return hunterOfficialArsenalReferenceLinksV260(entries, specs);
}
