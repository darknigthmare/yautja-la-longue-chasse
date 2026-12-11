import manifest from "./data/officialArsenalReferenceLinksV265.json";
import { PRODUCED_ARSENAL, type ProducedArsenalEntry, type ProducedArsenalVisual } from "./producedArsenal";
import type { HunterOfficialArsenalReferenceV260 } from "./hunterOfficialArsenalReferencesV260";
import { hunterOfficialArsenalReferenceLinksV264 } from "./hunterOfficialArsenalReferencesV264";

/** Existing equipment or its documented cosmetic appearance. Neither creates
 * a new inventory item, art master, anatomical adapter or artistic approval. */
export interface HunterOfficialArsenalReferenceV265 extends HunterOfficialArsenalReferenceV260 {
  readonly identityKind: "existing-equipment" | "existing-appearance";
  readonly placement: Pick<ProducedArsenalVisual, "width" | "height" | "bounds" | "pivot" | "muzzle" | "registration">;
}

export const HUNTER_OFFICIAL_ARSENAL_REFERENCES_V265 =
  manifest.links as readonly HunterOfficialArsenalReferenceV265[];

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

/** Retain V260's exact model/state/SHA/source checks and V264's refusal of the
 * incomplete Exalted pair, then require the unchanged measured game placement. */
export function hunterOfficialArsenalReferenceLinksV265(
  entries: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
  specs: readonly HunterOfficialArsenalReferenceV265[] = HUNTER_OFFICIAL_ARSENAL_REFERENCES_V265,
) {
  return hunterOfficialArsenalReferenceLinksV264(entries, specs).filter(link => {
    const spec = link.sourceLinkV260 as HunterOfficialArsenalReferenceV265;
    return (spec.identityKind === "existing-equipment" || spec.identityKind === "existing-appearance")
      && preservesPlacement(link.visuals[0], spec);
  });
}
