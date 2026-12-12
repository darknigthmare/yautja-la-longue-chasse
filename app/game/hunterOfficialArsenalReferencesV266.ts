import { HUNTER_OFFICIAL_ARSENAL_REFERENCES_V265,
  type HunterOfficialArsenalReferenceV265 } from "./hunterOfficialArsenalReferencesV265";
import { hunterOfficialArsenalReferenceLinksV263 } from "./hunterOfficialArsenalReferencesV263";
import { CLAN_LEADER_TENTACLE_V264, clanLeaderRightWristVisualV264 } from "./hunterClanLeaderTentacleV266";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry } from "./producedArsenal";

const source = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V265.find(spec =>
  spec.referenceId === CLAN_LEADER_TENTACLE_V264.leftReference)!;

/** A second socket of the same item. The V265 source pins the unchanged master;
 * the shared V263 validator checks its measured LEFT placement before this rigid
 * right adapter. V265 also owns shoulder sockets after branch integration. */
export const HUNTER_OFFICIAL_ARSENAL_REFERENCES_V266: readonly HunterOfficialArsenalReferenceV265[] = Object.freeze([
  Object.freeze({ ...source, referenceId: CLAN_LEADER_TENTACLE_V264.rightReference, slot: "bras-droit" as const,
    note: "Le même tentacule NECA peut être monté au poignet droit. Ce choix remplace son montage gauche ; les sept pièces, leur échelle et l’équipement acquis restent identiques. Les deux fixations d’épaule restent à produire. Adaptation de placement 2D, fidélité 1:1 non certifiée." }),
]);

export function hunterOfficialArsenalReferenceLinksV266(entries: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
  specs: readonly HunterOfficialArsenalReferenceV265[] = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V266) {
  return hunterOfficialArsenalReferenceLinksV263(entries, specs).flatMap(link => {
    if (link.referenceId !== CLAN_LEADER_TENTACLE_V264.rightReference || link.sourceLinkV260.slot !== "bras-droit"
      || link.sourceLinkV260.referenceSourceUrl !== CLAN_LEADER_TENTACLE_V264.sourceUrl
      || link.entry.id !== CLAN_LEADER_TENTACLE_V264.modelId) return [];
    const right = clanLeaderRightWristVisualV264(link.visuals[0]);
    return right ? [{ ...link, visuals: Object.freeze([right]) }] : [];
  });
}
