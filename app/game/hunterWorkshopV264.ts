import type { HunterAppearance, HunterBodyMorphId, HunterMorphologyProfileIdV185 } from "./types";
import { applyHunterLookChoice } from "./hunterLookAppearance";
import { selectUserHunterSlotColors, USER_HUNTER_BODY_SLOTS, type UserHunterSlot } from "./userHunterVariants";
import type { HunterPigments } from "./hunterColorCatalog";

type Family = { id: string; label: string } & (
  { field: "bodyMorphId"; value: HunterBodyMorphId } |
  { field: "morphologyProfileIdV185"; value: HunterMorphologyProfileIdV185 });

/** A direct entry chooses the existing identity and its real modular kit.
 * Individual references do not manufacture new biological species. */
export const HUNTER_WORKSHOP_FAMILIES_V264: readonly Family[] = [
  { id: "classic", label: "Classique", field: "bodyMorphId", value: "classic" },
  { id: "super", label: "Super Predator", field: "bodyMorphId", value: "super" },
  { id: "feral", label: "Feral", field: "bodyMorphId", value: "feral" },
  { id: "hornhead", label: "Hornhead · morphologie à cornes", field: "morphologyProfileIdV185", value: "hornhead-life-and-death" },
  { id: "spiked", label: "Spiked Tail · crâne à pointes", field: "morphologyProfileIdV185", value: "spiked-tail-kenner" },
  { id: "upgraded", label: "Upgraded / Assassin · anatomie augmentée", field: "morphologyProfileIdV185", value: "assassin-upgrade-screen" },
  { id: "huntress", label: "Chasseuse", field: "bodyMorphId", value: "huntress" },
  { id: "young", label: "Jeune sang", field: "bodyMorphId", value: "young" },
  { id: "elder", label: "Ancien", field: "bodyMorphId", value: "elder" },
];

export function hunterWorkshopFamilyV264(appearance: HunterAppearance): string {
  const profile = HUNTER_WORKSHOP_FAMILIES_V264.find(row => row.field === "morphologyProfileIdV185"
    && appearance.morphologyProfileIdV185 === row.value);
  if (profile) return profile.id;
  return appearance.userVariant ? "modular" : appearance.bodyMorphId;
}

export function applyHunterWorkshopFamilyV264(appearance: HunterAppearance, familyId: string): HunterAppearance {
  const family = HUNTER_WORKSHOP_FAMILIES_V264.find(row => row.id === familyId);
  if (!family) return appearance;
  return family.field === "bodyMorphId" ? applyHunterLookChoice(appearance, family.field, family.value)
    : applyHunterLookChoice(appearance, family.field, family.value);
}

/** A group colour is intentionally applied to all visible organic pieces,
 * including borrowed heads. Local equipment pigments remain untouched. */
export function applyHunterWorkshopPigmentsV264(appearance: HunterAppearance,
  channel: "skin" | "dreads", colors: HunterPigments): HunterAppearance {
  if (appearance.userVariant) {
    const slots: readonly UserHunterSlot[] = channel === "skin" ? [...USER_HUNTER_BODY_SLOTS, "tail", "facial-tendrils"] : ["dreads"];
    return slots.reduce((next, slot) => selectUserHunterSlotColors(next, slot, colors), appearance);
  }
  return { ...appearance, presetId: "custom", piecesV146: { ...appearance.piecesV146,
    [channel]: { ...appearance.piecesV146?.[channel], ...colors } } };
}
