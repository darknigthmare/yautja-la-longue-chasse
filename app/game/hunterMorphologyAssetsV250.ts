import { userHunterVariantById, type UserHunterVariant } from "./userHunterVariants";
import { HUNTER_MORPHOLOGY_ASSETS_V250 } from "./hunterBodyIdentityV253";

/** Exact source-to-body associations. A missing export remains a reference;
 * no unrelated catalogue body is substituted by name or visual similarity. */
export { HUNTER_MORPHOLOGY_ASSETS_V250 } from "./hunterBodyIdentityV253";

export function hunterMorphologyVariantV250(profileId: unknown): UserHunterVariant | null {
  if (typeof profileId !== "string") return null;
  const variantId = HUNTER_MORPHOLOGY_ASSETS_V250[profileId];
  return variantId ? userHunterVariantById(variantId) : null;
}
