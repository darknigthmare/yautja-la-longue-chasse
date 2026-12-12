import { maskOriginForCustomizationV135, normalizeHunterChromaticsV113 } from "./hunterChromaticsV113.ts";
import type { HunterAppearance } from "./types";

/** Base grades for the authored anatomical layers, independent of materials and marks. */
export const HUNTER_SKIN_TONES = [
  {
    id: "ochre-mottle", label: "Ocre moucheté", detail: "Pigmentation chaude de jungle",
    swatch: "#9b7247", filter: "none",
  },
  {
    id: "ashen-mottle", label: "Cendre froide", detail: "Pigmentation pâle des mondes gelés",
    swatch: "#7d8580", filter: "grayscale(.42) sepia(.12) hue-rotate(155deg) brightness(.96)",
  },
  {
    id: "dark-mottle", label: "Ombre profonde", detail: "Pigmentation sombre de traque nocturne",
    swatch: "#403a31", filter: "saturate(.78) brightness(.72) contrast(1.12)",
  },
  {
    id: "moss-mottle", label: "Mousse sombre", detail: "Pigmentation olive sur fond moucheté",
    swatch: "#7a7a48", filter: "sepia(.38) saturate(1.1) hue-rotate(64deg) brightness(.88)",
  },
  {
    id: "copper-mottle", label: "Cuivre chaud", detail: "Pigmentation aux reflets cuivrés",
    swatch: "#a76c4b", filter: "sepia(.67) saturate(1.28) hue-rotate(330deg) brightness(.95)",
  },
  {
    id: "sand-mottle", label: "Sable clair", detail: "Pigmentation dorée des terres sèches",
    swatch: "#bb9e70", filter: "sepia(.48) saturate(.82) brightness(1.09)",
  },
  {
    id: "storm-mottle", label: "Gris d’orage", detail: "Pigmentation grise aux reflets froids",
    swatch: "#586d70", filter: "grayscale(.33) sepia(.17) hue-rotate(174deg) brightness(.77) contrast(1.14)",
  },
  {
    id: "ivory-mottle", label: "Ivoire pâle", detail: "Pigmentation claire aux taches douces",
    swatch: "#c3b6a4", filter: "grayscale(.72) sepia(.13) brightness(1.26) contrast(.92)",
  },
  { id: "jade-mottle", label: "Jade végétal", detail: "Base végétale froide du clan, inspirée des palettes de Hunting Grounds",
    swatch: "#667b61", filter: "sepia(.72) hue-rotate(65deg) saturate(.75) brightness(.82)" },
  { id: "rust-mottle", label: "Rouille profonde", detail: "Pigmentation rouge terreuse ; variation du jeu",
    swatch: "#8d503d", filter: "sepia(.8) hue-rotate(320deg) saturate(1.4) brightness(.77)" },
  { id: "clay-mottle", label: "Argile rose", detail: "Base claire aux tons d'argile ; variation du jeu",
    swatch: "#bd8c78", filter: "sepia(.5) hue-rotate(329deg) saturate(.72) brightness(1.11)" },
  { id: "slate-mottle", label: "Ardoise bleue", detail: "Pigmentation bleue grisée de la collection du clan",
    swatch: "#566879", filter: "grayscale(.6) sepia(.3) hue-rotate(165deg) saturate(.8) brightness(.79)" },
  { id: "umber-mottle", label: "Terre brûlée", detail: "Base brune profonde conservant les détails de peau",
    swatch: "#69513e", filter: "sepia(.62) saturate(.8) brightness(.72) contrast(1.08)" },
  { id: "gold-mottle", label: "Ambre solaire", detail: "Pigmentation ambrée naturelle ; aucun métal appliqué à la peau",
    swatch: "#c39a4e", filter: "sepia(.72) saturate(1.15) hue-rotate(5deg) brightness(1.06)" },
  { id: "violet-mottle", label: "Violet des ombres", detail: "Palette mauve inspirée de la diversité de Hunting Grounds, non mesurée sur un modèle officiel",
    swatch: "#766078", filter: "grayscale(.4) sepia(.4) hue-rotate(235deg) saturate(.8) brightness(.87)" },
  { id: "pale-sage-mottle", label: "Sauge pâle", detail: "Peau claire à nuance verte, distincte d'un effet de camouflage",
    swatch: "#a6ae8c", filter: "grayscale(.5) sepia(.26) hue-rotate(32deg) brightness(1.18) contrast(.94)" },
] as const;

export type HunterSkinToneId = (typeof HUNTER_SKIN_TONES)[number]["id"];

export function appearanceWithSkinTone(appearance: HunterAppearance, skinId: HunterSkinToneId): HunterAppearance {
  const pieces = appearance.piecesV146;
  return {
    ...appearance,
    presetId: "custom",
    skinId,
    chromaticsV113: {
      ...normalizeHunterChromaticsV113(appearance.chromaticsV113),
      maskOriginId: maskOriginForCustomizationV135(appearance),
      skinHex: null,
      skinMaterialId: null,
    },
    ...(pieces?.skin ? { piecesV146: { ...pieces, skin: { ...pieces.skin, primary: null } } } : {}),
  };
}
