import manifest from "./data/officialArsenalReferenceLinksV264.json";
import { HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263, hunterOfficialArsenalReferenceLinksV263,
  type HunterOfficialArsenalReferenceV263 } from "./hunterOfficialArsenalReferencesV263";
import { hunterOfficialArsenalReferenceLinksV260, type HunterOfficialArsenalReferenceV260 } from "./hunterOfficialArsenalReferencesV260";
import { CLAN_LEADER_TENTACLE_V264, clanLeaderRightWristVisualV264 } from "./hunterClanLeaderTentacleV264";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry } from "./producedArsenal";

const source = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263.find(spec =>
  spec.referenceId === CLAN_LEADER_TENTACLE_V264.leftReference)!;

/** Anubis/Ahab edition matches and the independently measured Clan Leader socket
 * share this version after integration. Each remains one exact reference. */
export const HUNTER_OFFICIAL_ARSENAL_REFERENCES_V264: readonly HunterOfficialArsenalReferenceV260[] = Object.freeze([
  Object.freeze({ ...source, referenceId: CLAN_LEADER_TENTACLE_V264.rightReference, slot: "bras-droit" as const,
    note: "Le même tentacule NECA peut être monté au poignet droit. Ce choix remplace son montage gauche ; les sept pièces, leur échelle et l’équipement acquis restent identiques. Les deux fixations d’épaule restent à produire. Adaptation de placement 2D, fidélité 1:1 non certifiée." }),
  ...manifest.links as readonly HunterOfficialArsenalReferenceV260[],
]);

export function hunterOfficialArsenalReferenceLinksV264(
  entries: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
  specs: readonly HunterOfficialArsenalReferenceV260[] = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V264,
) {
  return hunterOfficialArsenalReferenceLinksV260(entries, specs).flatMap(link => {
    // The doubled Exalted rendering is retained separately; the historical
    // source contract still does not establish a complete catalogue pair.
    if (link.referenceId === "official-v181-arme-exalted-dual-swords"
      || link.entry.id === "exalted-dual-swords-phg") return [];
    if (link.entry.id !== CLAN_LEADER_TENTACLE_V264.modelId) return [link];
    if (link.referenceId !== CLAN_LEADER_TENTACLE_V264.rightReference || link.sourceLinkV260.slot !== "bras-droit"
      || link.sourceLinkV260.referenceSourceUrl !== CLAN_LEADER_TENTACLE_V264.sourceUrl) return [];
    const checked = hunterOfficialArsenalReferenceLinksV263(entries, [link.sourceLinkV260 as HunterOfficialArsenalReferenceV263]);
    if (checked.length !== 1) return [];
    const right = clanLeaderRightWristVisualV264(link.visuals[0]);
    return right ? [{ ...link, visuals: Object.freeze([right]) }] : [];
  });
}
