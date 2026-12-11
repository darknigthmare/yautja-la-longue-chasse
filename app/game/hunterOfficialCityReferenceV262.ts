import { PRODUCED_ARSENAL, type ProducedArsenalEntry } from "./producedArsenal";
import { hunterOfficialArsenalReferenceLinksV260, type HunterOfficialArsenalReferenceV260 } from "./hunterOfficialArsenalReferencesV260";

/** V262 uses the existing strict source-link contract. This is one additional
 * reference to an installed master, not a new model, articulated kit or unlock. */
export const HUNTER_OFFICIAL_CITY_REFERENCE_V262: readonly HunterOfficialArsenalReferenceV260[] = Object.freeze([
  {
    referenceId: "v182-illfonic-gauntlet-city-hunter-97-wrist-launcher",
    slot: "gauntlet",
    modelId: "city-wrist-launcher-phg",
    assetId: "city-wrist-launcher-phg",
    assetSha256: "5d56fa4c9cc5bd23be4cddaaac1f7a8b343515edfbd041ac322d6444e05f6a55",
    sourceReferenceId: "v275-city-wrist-launcher-phg-reference",
    referenceSourceUrl: "https://predator.illfonic.com/",
    assetSourceUrl: "https://forum.predator.illfonic.com/uploads/default/original/2X/f/f357dab2e35247f0b5984b675ccb8939436bab0b.png",
    primaryEvidenceUrl: "https://blog.playstation.com/2020/07/17/july-free-update-comes-to-predator-hunting-grounds/",
    weaponId: "wrist-cannon",
    state: "default",
    note: "Wrist Launcher PHG du City Hunter, raccordé à l’illustration existante. Il se porte au poignet et conserve le tir thermique du jeu. Une seule vue est disponible ; aucune articulation ni nouvelle forme fermée n’est ajoutée. Distinct du lance-filet NECA, du plasmacaster HCG et du canon de poignet de l’Assassin ; fidélité 1:1 à valider.",
  },
]);

export function hunterOfficialCityReferenceLinksV262(
  entries: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
  specs: readonly HunterOfficialArsenalReferenceV260[] = HUNTER_OFFICIAL_CITY_REFERENCE_V262,
) {
  return hunterOfficialArsenalReferenceLinksV260(entries, specs);
}
