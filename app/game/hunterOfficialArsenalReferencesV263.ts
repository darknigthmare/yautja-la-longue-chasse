import manifest from "./data/officialArsenalReferenceLinksV263.json";
import { hunterOfficialArsenalReferenceLinksV260, type HunterOfficialArsenalReferenceV260 } from "./hunterOfficialArsenalReferencesV260";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry, type ProducedArsenalVisual } from "./producedArsenal";

/** Catalogue coverage of existing art, never a count of newly produced models.
 * A source may describe a cosmetic appearance or a different mounting side. */
export interface HunterOfficialArsenalReferenceV263 extends HunterOfficialArsenalReferenceV260 {
  readonly identityKind: "existing-equipment" | "existing-appearance";
  readonly placement: Pick<ProducedArsenalVisual, "width" | "height" | "pivot" | "muzzle" | "registration">;
}

export const HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263 =
  manifest.links as readonly HunterOfficialArsenalReferenceV263[];

const samePoint = (a: { readonly x: number; readonly y: number } | undefined,
  b: { readonly x: number; readonly y: number } | undefined) =>
  a === undefined ? b === undefined : b !== undefined && a.x === b.x && a.y === b.y;

/** Keep the already inspected placement as part of the exact source contract.
 * In particular, a Viper left reference cannot silently acquire a right mount,
 * and Clan Leader's single working wrist adapter cannot imply four mounts. */
function preservesPlacement(visual: ProducedArsenalVisual, spec: HunterOfficialArsenalReferenceV263): boolean {
  const expected = spec.placement, actual = visual.registration, registration = expected.registration;
  return visual.width === expected.width && visual.height === expected.height
    && samePoint(visual.pivot, expected.pivot) && samePoint(visual.muzzle, expected.muzzle)
    && actual.anchor === registration.anchor && samePoint(actual.rigPivot, registration.rigPivot)
    && actual.longSideRigPx === registration.longSideRigPx && actual.rotationDegrees === registration.rotationDegrees
    && actual.status === registration.status && actual.wristSide === registration.wristSide
    && actual.flipX === registration.flipX && actual.shoulderBone === registration.shoulderBone;
}

/** Reuses the V260 source/SHA/edition checks and adds explicit placement and
 * appearance semantics. Selection still follows V251; this grants no items. */
export function hunterOfficialArsenalReferenceLinksV263(
  entries: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
  specs: readonly HunterOfficialArsenalReferenceV263[] = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263,
) {
  return hunterOfficialArsenalReferenceLinksV260(entries, specs).filter(link => {
    const spec = link.sourceLinkV260 as HunterOfficialArsenalReferenceV263;
    return (spec.identityKind === "existing-equipment" || spec.identityKind === "existing-appearance")
      && preservesPlacement(link.visuals[0], spec);
  });
}
