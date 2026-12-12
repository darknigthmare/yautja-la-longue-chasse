import { HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263, hunterOfficialArsenalReferenceLinksV263,
  type HunterOfficialArsenalReferenceV263 } from "./hunterOfficialArsenalReferencesV263";
import { CLAN_LEADER_TENTACLE_V265, clanLeaderShoulderSourceV265 } from "./hunterClanLeaderTentacleV265";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry } from "./producedArsenal";

const c = CLAN_LEADER_TENTACLE_V265;
const source = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263.find(spec => spec.referenceId === c.leftReference)!;
export const HUNTER_OFFICIAL_ARSENAL_REFERENCES_V265: readonly HunterOfficialArsenalReferenceV263[] = Object.freeze([
  [c.leftShoulderReference, "epaule-gauche", "gauche"], [c.rightShoulderReference, "epaule-droite", "droit"],
].map(([referenceId, slot, side]) => Object.freeze({ ...source, referenceId, slot: slot as "epaule-gauche" | "epaule-droite",
  note: `Le même tentacule NECA fixé au haut ${side} du plastron, suivant le torse. Ce choix remplace ses trois autres montages ; sept pièces et équipement acquis identiques. Le logement d’armure absent du master n’est pas reconstitué. Adaptation de placement 2D, fidélité 1:1 non certifiée.` })));

/** Validate the original master and registration before applying the separate torso fit. */
export function hunterOfficialArsenalReferenceLinksV265(entries: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
  specs: readonly HunterOfficialArsenalReferenceV263[] = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V265) {
  return hunterOfficialArsenalReferenceLinksV263(entries, specs).filter(link => {
    const expectedSlot = link.referenceId === c.leftShoulderReference ? "epaule-gauche"
      : link.referenceId === c.rightShoulderReference ? "epaule-droite" : null;
    return expectedSlot && link.sourceLinkV260.slot === expectedSlot
      && link.sourceLinkV260.referenceSourceUrl === c.sourceUrl && link.entry.id === c.modelId
      && clanLeaderShoulderSourceV265(link.visuals[0]);
  });
}
