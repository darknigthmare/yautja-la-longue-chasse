import { userHunterVariantById, type UserHunterVariant } from "./userHunterVariants";

/** Exact source-to-body associations. A missing export remains a reference;
 * no unrelated catalogue body is substituted by name or visual similarity. */
export const HUNTER_MORPHOLOGY_ASSETS_V250: Readonly<Record<string, string>> = Object.freeze({
  "spiked-tail-kenner": "observations-spiked-tail",
  "hornhead-life-and-death": "observations-hornhead",
  "bone-crown-user-reference": "observations-bone-crown",
});

export function hunterMorphologyVariantV250(profileId: unknown): UserHunterVariant | null {
  if (typeof profileId !== "string") return null;
  const variantId = HUNTER_MORPHOLOGY_ASSETS_V250[profileId];
  return variantId ? userHunterVariantById(variantId) : null;
}
