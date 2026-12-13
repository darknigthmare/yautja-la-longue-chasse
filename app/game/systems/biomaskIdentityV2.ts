import type { HunterAppearance } from "../types";
import { hunterAppearanceHasMask, normalizeUserHunterVariant, userHunterVariantParts } from "../userHunterVariants";

/** Use the equipped modular part, including a borrowed mask, rather than its preset label. */
export function hunterBiomaskIdentityV2(appearance: HunterAppearance): string | null {
  if (!hunterAppearanceHasMask(appearance)) return null;
  return normalizeUserHunterVariant(appearance.userVariant)
    ? userHunterVariantParts(appearance).find(part => part.slot === "mask")?.id ?? appearance.biomaskId
    : appearance.biomaskId;
}
