import type { HunterAppearance, HunterMorphologyProfileIdV185, HunterOfficialSlotV181 } from "./types";
import { applyHunterMorphologyProfileV185 } from "./hunterMorphologyProfilesV185";
import { hunterMorphologyVariantV250 } from "./hunterMorphologyAssetsV250";
import { USER_HUNTER_PARTS, selectUserHunterPart, userHunterVariantParts,
  type UserHunterPart, type UserHunterSlot, type UserHunterVariant } from "./userHunterVariants";

export interface HunterOfficialModularPartLinkV250 {
  readonly referenceId: string;
  readonly officialSlot: HunterOfficialSlotV181;
  readonly profileId: HunterMorphologyProfileIdV185;
  readonly variantId: string;
  readonly bindings: readonly { readonly slot: UserHunterSlot; readonly partId: string }[];
}

/** Exact reviewed source IDs; a shared slot or similar name never establishes a link.
 * Historical V185 records stay intact. The absent large braid and spiked biomask have no binding. */
export const HUNTER_OFFICIAL_MODULAR_PART_LINKS_V250: readonly HunterOfficialModularPartLinkV250[] = Object.freeze([
  {
    referenceId: "v185-spiked-tail-kenner-tete-alternative-spiked-tail-crete-et-pointes-craniennes",
    officialSlot: "tete-alternative", profileId: "spiked-tail-kenner", variantId: "observations-spiked-tail",
    bindings: [{ slot: "head", partId: "observations-spiked-tail-head" }],
  },
  {
    referenceId: "v185-spiked-tail-kenner-visage-spiked-tail-masque-respiratoire-inferieur",
    officialSlot: "visage", profileId: "spiked-tail-kenner", variantId: "observations-spiked-tail",
    bindings: [{ slot: "mask", partId: "observations-spiked-tail-mask" }],
  },
  {
    referenceId: "v185-spiked-tail-kenner-armure-piece-spiked-tail-armure-de-jambe-a-pistons",
    officialSlot: "armure-piece", profileId: "spiked-tail-kenner", variantId: "observations-spiked-tail",
    bindings: [
      { slot: "thigh-armor-back", partId: "observations-spiked-tail-thigh-armor-back" },
      { slot: "thigh-armor-front", partId: "observations-spiked-tail-thigh-armor-front" },
      { slot: "knee-back", partId: "observations-spiked-tail-knee-back" },
      { slot: "knee-front", partId: "observations-spiked-tail-knee-front" },
      { slot: "greave-back", partId: "observations-spiked-tail-greave-back" },
      { slot: "greave-front", partId: "observations-spiked-tail-greave-front" },
      { slot: "foot-armor-back", partId: "observations-spiked-tail-foot-armor-back" },
      { slot: "foot-armor-front", partId: "observations-spiked-tail-foot-armor-front" },
    ],
  },
  {
    referenceId: "v185-hornhead-life-and-death-tete-alternative-hornhead-tete-demasquee-de-figurine",
    officialSlot: "tete-alternative", profileId: "hornhead-life-and-death", variantId: "observations-hornhead",
    bindings: [{ slot: "head", partId: "observations-hornhead-head" }],
  },
  {
    referenceId: "v185-hornhead-life-and-death-masque-accessoire-hornhead-biomask-amovible",
    officialSlot: "masque-accessoire", profileId: "hornhead-life-and-death", variantId: "observations-hornhead",
    bindings: [{ slot: "mask", partId: "observations-hornhead-mask" }],
  },
  {
    referenceId: "v185-hornhead-life-and-death-dos-ornement-hornhead-fourreau-dorsal-de-l-epee",
    officialSlot: "dos-ornement", profileId: "hornhead-life-and-death", variantId: "observations-hornhead",
    bindings: [{ slot: "backpack", partId: "observations-hornhead-backpack" }],
  },
]);

export interface HunterOfficialModularPartV250 extends HunterOfficialModularPartLinkV250 {
  readonly variant: UserHunterVariant;
  readonly parts: readonly UserHunterPart[];
}

/** Missing/invalid body or component stays unavailable; no identity substitution. */
export function hunterOfficialModularPartV250(referenceId: unknown): HunterOfficialModularPartV250 | null {
  const link = HUNTER_OFFICIAL_MODULAR_PART_LINKS_V250.find(item => item.referenceId === referenceId);
  if (!link) return null;
  const variant = hunterMorphologyVariantV250(link.profileId);
  if (variant?.id !== link.variantId) return null;
  const parts: UserHunterPart[] = [];
  for (const binding of link.bindings) {
    const part = USER_HUNTER_PARTS.find(item => item.id === binding.partId && item.slot === binding.slot
      && item.variantId === link.variantId && variant.defaultPartIds.includes(item.id));
    if (!part) return null;
    parts.push(part);
  }
  return { ...link, variant, parts };
}

/** Button state follows rendered selections, not a previously saved reference ID. */
export function hunterOfficialModularPartAppliedV250(appearance: HunterAppearance, referenceId: string): boolean {
  const link = hunterOfficialModularPartV250(referenceId);
  if (!link || appearance.userVariant?.variantId !== link.variantId) return false;
  const actual = userHunterVariantParts(appearance);
  return link.parts.every(part => actual.some(selected => selected.id === part.id && selected.slot === part.slot));
}

/** Explicit UI action: restore only these slots on the same body, or load its source profile.
 * Appearance-only API: inventory, earned equipment and loadout are untouched. */
export function applyHunterOfficialModularPartV250(appearance: HunterAppearance, referenceId: string): HunterAppearance {
  const link = hunterOfficialModularPartV250(referenceId);
  if (!link) return appearance;
  let next = appearance.userVariant?.variantId === link.variantId
    ? appearance : applyHunterMorphologyProfileV185(appearance, link.profileId);
  if (next.userVariant?.variantId !== link.variantId) return appearance;
  for (const part of link.parts) next = selectUserHunterPart(next, part.slot, part.id);
  return { ...next, presetId: "custom", officialSelectionsV181: {
    ...(next.officialSelectionsV181 ?? {}), [link.officialSlot]: link.referenceId,
  } };
}
