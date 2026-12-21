import { maskOriginForCustomizationV135, normalizeHunterChromaticsV113 } from "./hunterChromaticsV113";
import { HUNTER_PIECES_V146 } from "./hunterPiecesV146";
import type { HunterAppearance } from "./types";
import { selectHunterBodyV178 } from "./hunterAppearanceControlsV178";
import { applyHunterMorphologyProfileV185 } from "./hunterMorphologyProfilesV185";

export type HunterLookField =
  | "userVariant"
  | "bodyMorphId"
  | "headStyleId"
  | "morphologyProfileIdV185"
  | "bodyBuildIdV180"
  | "dreadAdornmentIdV180"
  | "faceMandiblesIdV180"
  | "faceTusksIdV264"
  | "piecesV146"
  | "faceEyesIdV180"
  | "backpackIdV180"
  | "backArmorIdV180"
  | "cyberneticsV180"
  | "assembliesV188"
  | "producedArsenalSelections"
  | "dreadStyleId"
  | "dreadTintId"
  | "skinId"
  | "biomaskId"
  | "biomaskFitsV1"
  | "armorStyleId"
  | "armorTintId";

const TONES = {
  skinId: { color: "skinHex", material: "skinMaterialId", channel: "skin" },
  dreadTintId: { color: "dreadHex", material: "dreadMaterialId", channel: "dreads" },
  armorTintId: { color: "armorHex", material: "armorMaterialId", channel: "armor" },
} as const;

export function hunterLookToneOverridden(appearance: HunterAppearance, field: keyof typeof TONES): boolean {
  const tone = TONES[field];
  return Boolean(
    appearance.chromaticsV113?.[tone.color] ||
    appearance.chromaticsV113?.[tone.material] ||
    HUNTER_PIECES_V146.some(piece => piece.channel === tone.channel && appearance.piecesV146?.[piece.id]?.primary),
  );
}

function toneForLookField(field: HunterLookField) {
  if (field === "skinId" || field === "dreadTintId" || field === "armorTintId") return TONES[field];
  return null;
}

export function applyHunterLookChoice<Key extends HunterLookField>(
  appearance: HunterAppearance,
  field: Key,
  value: HunterAppearance[Key],
): HunterAppearance {
  const chromatics = normalizeHunterChromaticsV113(appearance.chromaticsV113);
  chromatics.maskOriginId = maskOriginForCustomizationV135(appearance);
  if (field === "bodyMorphId") {
    return { ...selectHunterBodyV178(appearance, value), chromaticsV113: chromatics };
  }
  const next = { ...appearance, [field]: value, presetId: "custom" as const, chromaticsV113: chromatics };
  if (field === "morphologyProfileIdV185") {
    return applyHunterMorphologyProfileV185(next, value as HunterAppearance["morphologyProfileIdV185"]);
  }
  const tone = toneForLookField(field);
  if (!tone) return next;

  chromatics[tone.color] = null;
  chromatics[tone.material] = null;
  if (!appearance.piecesV146) return next;

  const pieces = { ...appearance.piecesV146 };
  for (const piece of HUNTER_PIECES_V146) {
    if (piece.channel !== tone.channel) continue;
    const colors = pieces[piece.id];
    if (!colors?.primary) continue;
    if (colors.secondary || colors.accent || colors.light || colors.finish) {
      pieces[piece.id] = { ...colors, primary: null };
    } else {
      delete pieces[piece.id];
    }
  }
  return { ...next, piecesV146: pieces };
}
