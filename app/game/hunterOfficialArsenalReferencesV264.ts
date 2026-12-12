import { HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263, hunterOfficialArsenalReferenceLinksV263,
  type HunterOfficialArsenalReferenceV263 } from "./hunterOfficialArsenalReferencesV263";
import { CLAN_LEADER_TENTACLE_V264, clanLeaderRightWristVisualV264 } from "./hunterClanLeaderTentacleV264";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry } from "./producedArsenal";

const source = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263.find(spec =>
  spec.referenceId === CLAN_LEADER_TENTACLE_V264.leftReference)!;

/** This reference names a socket of the existing item, not a second weapon.
 * Placement below is the immutable SOURCE fit checked before rigid adaptation. */
export const HUNTER_OFFICIAL_ARSENAL_REFERENCES_V264: readonly HunterOfficialArsenalReferenceV263[] = Object.freeze([
  Object.freeze({ ...source, referenceId: CLAN_LEADER_TENTACLE_V264.rightReference, slot: "bras-droit" as const,
    note: "Le même tentacule NECA peut être monté au poignet droit. Ce choix remplace son montage gauche ; les sept pièces, leur échelle et l’équipement acquis restent identiques. Les deux fixations d’épaule restent à produire. Adaptation de placement 2D, fidélité 1:1 non certifiée." }),
]);

export function hunterOfficialArsenalReferenceLinksV264(entries: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
  specs: readonly HunterOfficialArsenalReferenceV263[] = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V264) {
  return hunterOfficialArsenalReferenceLinksV263(entries, specs).flatMap(link => {
    if (link.referenceId !== CLAN_LEADER_TENTACLE_V264.rightReference || link.sourceLinkV260.slot !== "bras-droit"
      || link.sourceLinkV260.referenceSourceUrl !== CLAN_LEADER_TENTACLE_V264.sourceUrl
      || link.entry.id !== CLAN_LEADER_TENTACLE_V264.modelId) return [];
    const right = clanLeaderRightWristVisualV264(link.visuals[0]);
    return right ? [{ ...link, visuals: Object.freeze([right]) }] : [];
  });
}
