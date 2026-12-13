import type { HunterAppearance } from "./types";
import { HUNTER_HEAD_FAMILY_V62 } from "./hunterHeadArtV62";
import { USER_HUNTER_BODY_SLOTS, userHunterVariantParts, type UserHunterSlot } from "./userHunterVariants";

/** Observations already documented in the source catalogue, not inferred from a
 * character's name or from a missing file in a sparse checkout. These notices
 * follow the selected parts, including parts borrowed from another body. */
export const HUNTER_EMBEDDED_ANATOMY_NOTICES_V1 = [
  {
    id: "ref02-open-helmet", variantId: "ref02-heavy-twin-cannon", slots: ["head"],
    message: "Le casque ouvert fait partie de l’image de tête et reste visible sans masque.",
    catalogueEvidence: "La tête isolée contient visage et casque ouvert",
  },
  {
    id: "ref12-robotic-underlayer", variantId: "ref12-crowned-cyber-hunter", slots: USER_HUNTER_BODY_SLOTS,
    message: "Ces pièces conservent leur sous-couche robotique ; une anatomie organique séparée n’est pas fournie.",
    catalogueEvidence: "sous-couche robotique opaque",
  },
  {
    id: "blue-horns-mechanical-underlayer", variantId: "series02-blue-horns", slots: USER_HUNTER_BODY_SLOTS,
    message: "Ces pièces utilisent une armature mécanique sombre, intégrée à leur image.",
    catalogueEvidence: "armature mécanique sombre couvrante",
  },
  {
    id: "crescent-permanent-clothing", variantId: "series03-crescent-crown-turquoise",
    slots: ["torso", "pelvis", "thigh-back", "thigh-front"],
    message: "Ces pièces anatomiques contiennent le bustier ou le short permanent.",
    catalogueEvidence: "bustier et short opaques permanents",
  },
  {
    id: "ivory-permanent-clothing", variantId: "series03-spotted-ivory-gold-statue",
    slots: ["torso", "pelvis", "thigh-back", "thigh-front"],
    message: "Ces pièces anatomiques contiennent le bustier ivoire ou le short brun permanent.",
    catalogueEvidence: "bustier ivoire et short brun opaques permanents",
  },
  {
    id: "red-streaks-permanent-suit", variantId: "series03-white-mask-red-streaks",
    slots: ["torso", "pelvis", "upper-arm-back", "upper-arm-front", "forearm-back", "forearm-front",
      "thigh-back", "thigh-front", "shin-back", "shin-front", "foot-back", "foot-front"],
    message: "La sous-combinaison ou les bottes sont intégrées à ces pièces et restent visibles sans équipement.",
    catalogueEvidence: "Sous-combinaison noire opaque et bottes simples permanentes",
  },
  {
    id: "green-axe-permanent-clothing", variantId: "series03-green-axe-warrior",
    slots: ["torso", "pelvis", "thigh-back", "thigh-front"],
    message: "Le vêtement permanent fait partie de ces images anatomiques.",
    catalogueEvidence: "La base corporelle garde son vêtement opaque permanent",
  },
] as const satisfies readonly {
  id: string; variantId: string; slots: readonly UserHunterSlot[]; message: string; catalogueEvidence: string;
}[];

export interface HunterAnatomyReadinessV1 {
  sharedNativeHead: { morphId: string; familyId: string } | null;
  notices: { id: string; message: string; partIds: string[] }[];
}

/** Inspection hides removable layers. It never silently substitutes bare art
 * for a selected head/body, and these observations do not certify other parts. */
export function hunterAnatomyReadinessV1(
  appearance: Pick<HunterAppearance, "bodyMorphId" | "headStyleId" | "userVariant">,
): HunterAnatomyReadinessV1 {
  const selected = userHunterVariantParts(appearance, false);
  if (!selected.length) {
    const familyId = HUNTER_HEAD_FAMILY_V62[appearance.bodyMorphId];
    const shared = appearance.headStyleId !== "legacy-clan" && familyId !== appearance.bodyMorphId;
    return {
      sharedNativeHead: shared ? { morphId: appearance.bodyMorphId, familyId } : null,
      notices: shared ? [{ id: "shared-native-head", partIds: [],
        message: "Ce gabarit partage encore son dessin de tête avec un autre gabarit." }] : [],
    };
  }
  return {
    sharedNativeHead: null,
    notices: HUNTER_EMBEDDED_ANATOMY_NOTICES_V1.flatMap(notice => {
      const slots: readonly UserHunterSlot[] = notice.slots;
      const partIds = selected.filter(part => part.variantId === notice.variantId && slots.includes(part.slot))
        .map(part => part.id);
      return partIds.length ? [{ id: notice.id, message: notice.message, partIds }] : [];
    }),
  };
}
