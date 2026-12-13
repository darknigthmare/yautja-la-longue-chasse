import manifest from "./data/officialArsenalReferenceLinksV265.json";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry, type ProducedArsenalVisual } from "./producedArsenal";
import type { HunterOfficialArsenalReferenceV260 } from "./hunterOfficialArsenalReferencesV260";
import { HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263, hunterOfficialArsenalReferenceLinksV263 } from "./hunterOfficialArsenalReferencesV263";
import { CLAN_LEADER_TENTACLE_V265, clanLeaderShoulderSourceV265 } from "./hunterClanLeaderTentacleV265";

/** Existing equipment or its documented cosmetic appearance. Neither creates
 * a new inventory item, art master, anatomical adapter or artistic approval. */
export interface HunterOfficialArsenalReferenceV265 extends HunterOfficialArsenalReferenceV260 {
  readonly identityKind: "existing-equipment" | "existing-appearance";
  readonly placement: Pick<ProducedArsenalVisual, "width" | "height" | "bounds" | "pivot" | "muzzle" | "registration">;
}

const c = CLAN_LEADER_TENTACLE_V265;
const source = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263.find(spec => spec.referenceId === c.leftReference)!;
/** Keep the seven edition links and both independent shoulder sockets. */
export const HUNTER_OFFICIAL_ARSENAL_REFERENCES_V265: readonly HunterOfficialArsenalReferenceV265[] = Object.freeze([
  ...manifest.links as readonly HunterOfficialArsenalReferenceV265[],
  ...[
    [c.leftShoulderReference, "epaule-gauche", "gauche"], [c.rightShoulderReference, "epaule-droite", "droit"],
  ].map(([referenceId, slot, side]) => Object.freeze({ ...source, referenceId, slot: slot as "epaule-gauche" | "epaule-droite",
    note: `Le même tentacule NECA fixé au haut ${side} du plastron, suivant le torse. Ce choix remplace ses trois autres montages ; sept pièces et équipement acquis identiques. Le logement d’armure absent du master n’est pas reconstitué. Adaptation de placement 2D, fidélité 1:1 non certifiée.` })),
]);

const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const samePoint = (actual: { readonly x: number; readonly y: number } | undefined, expected: unknown) =>
  actual === undefined ? expected === undefined : object(expected)
    && actual.x === expected.x && actual.y === expected.y;

/** The installed source-pixel placement is part of the identity contract.
 * Missing/malformed pins fail closed. A left wrist never becomes a right wrist;
 * Clan Leader's one supported adapter does not imply the other three mounts. */
function preservesPlacement(visual: ProducedArsenalVisual, spec: HunterOfficialArsenalReferenceV265): boolean {
  const expected: unknown = spec.placement;
  if (!object(expected) || !object(expected.registration) || !object(expected.bounds)) return false;
  const registration = expected.registration, actual = visual.registration;
  return visual.width === expected.width && visual.height === expected.height
    && samePoint(visual.bounds, expected.bounds)
    && visual.bounds.width === expected.bounds.width && visual.bounds.height === expected.bounds.height
    && samePoint(visual.pivot, expected.pivot) && samePoint(visual.muzzle, expected.muzzle)
    && actual.anchor === registration.anchor && samePoint(actual.rigPivot, registration.rigPivot)
    && actual.longSideRigPx === registration.longSideRigPx && actual.rotationDegrees === registration.rotationDegrees
    && actual.status === registration.status && actual.wristSide === registration.wristSide
    && actual.flipX === registration.flipX && actual.shoulderBone === registration.shoulderBone;
}

/** Validate original sources before the optional torso mounting adapter. */
export function hunterOfficialArsenalReferenceLinksV265(
  entries: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
  specs: readonly HunterOfficialArsenalReferenceV265[] = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V265,
) {
  return hunterOfficialArsenalReferenceLinksV263(entries, specs).filter(link => {
    const spec = link.sourceLinkV260 as HunterOfficialArsenalReferenceV265;
    if (link.entry.id === c.modelId && spec.referenceId !== c.leftReference) {
      const expectedSlot = spec.referenceId === c.leftShoulderReference ? "epaule-gauche"
        : spec.referenceId === c.rightShoulderReference ? "epaule-droite" : null;
      if (!expectedSlot || spec.slot !== expectedSlot || spec.referenceSourceUrl !== c.sourceUrl
        || !clanLeaderShoulderSourceV265(link.visuals[0])) return false;
    } else if (link.entry.id === c.modelId && spec.slot !== "bras-gauche") return false;
    return (spec.identityKind === "existing-equipment" || spec.identityKind === "existing-appearance")
      && preservesPlacement(link.visuals[0], spec);
  });
}
