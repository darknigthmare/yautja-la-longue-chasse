import type { HunterAppearance } from "./types";

/** Exact source-to-body associations, shared without importing the catalogue.
 * A labelled body reference is retained only for its own installed anatomy.
 * This does not certify the artwork or identify an unrelated body by name. */
export const HUNTER_MORPHOLOGY_ASSETS_V250: Readonly<Record<string, string>> = Object.freeze({
  "spiked-tail-kenner": "observations-spiked-tail",
  "hornhead-life-and-death": "observations-hornhead",
  "assassin-upgrade-screen": "observations-upgraded",
  "bone-crown-user-reference": "observations-bone-crown",
});

export function hunterMorphologyMatchesModularBodyV253(profileId: unknown, variantId: unknown): boolean {
  return typeof profileId === "string" && typeof variantId === "string"
    && Object.hasOwn(HUNTER_MORPHOLOGY_ASSETS_V250, profileId)
    && HUNTER_MORPHOLOGY_ASSETS_V250[profileId] === variantId;
}

/** Call only after validating an installed whole-body variant. `null` is the
 * explicit action returning to a native body, not an invalid-catalogue fallback.
 * Historical bodyMorphId/build controls, grafts, paint and equipment stay owned
 * by their existing systems. PHG references describe native rigs, not these kits. */
export function reconcileHunterBodyIdentityV253(
  appearance: HunterAppearance, installedVariantId: string | null,
): HunterAppearance {
  const profile = appearance.morphologyProfileIdV185;
  const removeProfile = installedVariantId === null
    ? typeof profile === "string" && Object.hasOwn(HUNTER_MORPHOLOGY_ASSETS_V250, profile)
    : profile !== undefined && !hunterMorphologyMatchesModularBodyV253(profile, installedVariantId);
  const removePhg = installedVariantId !== null && appearance.phgBodyReferenceIdV177 !== undefined;
  if (!removeProfile && !removePhg) return appearance;
  const next = { ...appearance };
  if (removeProfile) delete next.morphologyProfileIdV185;
  if (removePhg) delete next.phgBodyReferenceIdV177;
  return next;
}
