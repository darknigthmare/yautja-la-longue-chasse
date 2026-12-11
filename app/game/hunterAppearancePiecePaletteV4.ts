/**
 * Palette bridge only: the existing color owners resolve every priority.
 * No image is painted, no material mask or approved asset is manufactured,
 * and a camera never owns a second copy of the character's choices.
 */
import { USER_HUNTER_COLOR_BINDINGS, userHunterColorDescriptor, type UserHunterColorMode } from "./userHunterColors";
import { pieceZoneColorsV148, biomaskZoneColorsV148 } from "./hunterPieceZonesV148";
import { chromaticsForPieceV146, type HunterPieceIdV146, type PieceColorsV146 } from "./hunterPiecesV146";
import { maskChromaticsForAppearanceV131, normalizeHunterChromaticsV113, type ChromaticChannelV113 } from "./hunterChromaticsV113";
import { producedArsenalColorPiece, producedArsenalZoneColors } from "./hunterEquipmentColors";
import { selectedProducedArsenal, producedArsenalEntryVisual, type ProducedArsenalVisualState } from "./producedArsenal";
import { casterZoneColorsV188 } from "./hunterCasterColorsV188";
import { weaponSkinZoneColorsV5 } from "./hunterWeaponSkinsV5";
import { gauntletRigColorsV139 } from "./systems/gauntletRigSpritesV139";
import { gauntletByIdV132 } from "./systems/clanWarGauntletCatalogV132";
import type { UserHunterPart } from "./userHunterVariants";
import type { GearId, WeaponId } from "./types";
import type { HunterAnatomicalSideV3, HunterAppearanceChoicesV3, HunterAppearanceViewV3 } from "./hunterAppearanceViewsV3";

/** Native skin includes the head. The V139 gauntlet has a separate owner. */
export type HunterNativePalettePieceV4 = "skin" | "biomask" | "chest" | "wristblades" | "caster";

export type HunterAppearancePaletteOwnerV4 =
  | { readonly kind: "native-piece"; readonly piece: HunterNativePalettePieceV4 }
  | { readonly kind: "user-part"; readonly part: UserHunterPart }
  | { readonly kind: "native-caster"; readonly slotOrBone: string }
  | { readonly kind: "native-gauntlet" }
  | { readonly kind: "produced-arsenal"; readonly equipmentId: WeaponId | GearId;
      readonly state?: ProducedArsenalVisualState; readonly visualId?: string };

export interface HunterAppearancePieceBindingV4 {
  /** Existing logical selection/category ID, supplied by its owning renderer. */
  readonly logicalPieceId: string;
  /** Declared explicitly; front/back or near/far slots never determine this. */
  readonly anatomicalSide: HunterAnatomicalSideV3;
  readonly owner: HunterAppearancePaletteOwnerV4;
}

export interface HunterAppearancePiecePaletteV4 {
  /** Null for procedural V139 livery, which does not inherit a V113 channel. */
  readonly channel: ChromaticChannelV113 | null;
  readonly colors: PieceColorsV146 | null;
  /** Keep this with colors: the existing compositor owns their precedence. */
  readonly chromatics?: unknown;
  /** Only a user slot's explicit null means original, skipping pigment/material. */
  readonly mode: UserHunterColorMode;
  readonly placement?: UserHunterPart["placement"];
}

export interface HunterAppearancePaletteSourceV4 {
  readonly owner: HunterAppearancePaletteOwnerV4["kind"];
  /** Produced model / V139 model / donor user variant; null for a native color category. */
  readonly modelId: string | null;
  readonly visualId: string | null;
  readonly slot: string | null;
}

export interface HunterAppearancePiecePaletteResolutionV4 {
  readonly status: "resolved" | "unbound" | "incompatible";
  readonly reason: string;
  readonly logicalPieceId: string;
  readonly anatomicalSide: HunterAnatomicalSideV3;
  readonly colorPiece: HunterPieceIdV146 | null;
  readonly palette: HunterAppearancePiecePaletteV4 | null;
  readonly source: HunterAppearancePaletteSourceV4;
  /** Gate for NEW modular raster exports; not a claim about legacy SVG livery. */
  readonly requiresAuthoredMaterialMask: true;
}

const NATIVE_CHANNELS: Readonly<Record<HunterNativePalettePieceV4, ChromaticChannelV113>> = {
  skin: "skin", biomask: "biomask", chest: "armor", wristblades: "armor", caster: "armor",
};

/**
 * Caller supplies the real owner (already selected by the rendering path).
 * The owner never changes when the camera or the raster source changes.
 * Selection is not an art-ready status, nor permission to tint flattened art.
 */
export function resolveHunterAppearancePiecePaletteV4(
  choices: HunterAppearanceChoicesV3,
  binding: HunterAppearancePieceBindingV4,
): HunterAppearancePiecePaletteResolutionV4 {
  const { appearance } = choices;
  const { owner } = binding;
  const source: HunterAppearancePaletteSourceV4 = { owner: owner.kind, modelId: null, visualId: null, slot: null };
  const result = (
    status: HunterAppearancePiecePaletteResolutionV4["status"], reason: string,
    colorPiece: HunterPieceIdV146 | null = null, palette: HunterAppearancePiecePaletteV4 | null = null,
    selectedSource: HunterAppearancePaletteSourceV4 = source,
  ): HunterAppearancePiecePaletteResolutionV4 => ({
    status, reason, logicalPieceId: binding.logicalPieceId, anatomicalSide: binding.anatomicalSide,
    colorPiece, palette: palette ? structuredClone(palette) : null, source: selectedSource,
    requiresAuthoredMaterialMask: true,
  });
  if (!binding.logicalPieceId) return result("unbound", "logical-piece-id-required");
  if (!["left", "right", "center", "bilateral", "unspecified"].includes(binding.anatomicalSide)) {
    return result("incompatible", "anatomical-side-must-be-declared");
  }

  if (owner.kind === "user-part") {
    if (!Object.hasOwn(USER_HUNTER_COLOR_BINDINGS, owner.part.slot)) return result("unbound", "user-part-slot-not-supported");
    const descriptor = userHunterColorDescriptor(appearance, owner.part);
    return result("resolved", "existing-user-part-descriptor", descriptor.piece, descriptor, {
      owner: owner.kind, modelId: owner.part.variantId, visualId: owner.part.id, slot: owner.part.slot,
    });
  }

  if (owner.kind === "native-piece") {
    const piece = owner.piece;
    const channel = Object.hasOwn(NATIVE_CHANNELS, piece) ? NATIVE_CHANNELS[piece] : undefined;
    if (!channel) return result("unbound", "native-color-piece-not-supported");
    // Same inputs as ChromaticSurfaceV113 / HunterFaceLayer. The mask helper
    // avoids applying the inherited shell pigment twice and retains its gates.
    const chromatics = piece === "biomask" ? maskChromaticsForAppearanceV131(appearance)
      : chromaticsForPieceV146(appearance, piece);
    const manual = piece === "biomask" ? biomaskZoneColorsV148(appearance, chromatics.maskHex)
      : pieceZoneColorsV148(appearance, piece);
    const colors = piece === "caster" || piece === "wristblades"
      ? weaponSkinZoneColorsV5(appearance, piece === "caster" ? "plasma-caster" : "wristblades", manual) : manual;
    return result("resolved", "existing-native-piece-palette", piece,
      { channel, colors, chromatics, mode: "inherited" }, { ...source, slot: piece });
  }

  if (owner.kind === "native-caster") {
    return result("resolved", "existing-native-caster-layer-palette", "caster", {
      channel: "armor", colors: casterZoneColorsV188(appearance, owner.slotOrBone),
      chromatics: normalizeHunterChromaticsV113(appearance.chromaticsV113), mode: "inherited",
    }, { ...source, slot: owner.slotOrBone });
  }

  if (owner.kind === "native-gauntlet") {
    const model = gauntletByIdV132(choices.gauntletVariantId ?? "jungle-hunter") ?? gauntletByIdV132("jungle-hunter");
    if (!model) return result("unbound", "native-gauntlet-model-missing");
    return result("resolved", "existing-native-gauntlet-livery", "gauntlet", {
      channel: null, colors: gauntletRigColorsV139(appearance) ?? null, mode: "inherited",
    }, { ...source, modelId: model.id, slot: "gauntlet" });
  }

  // The actual inventory binding, never a camera, filename or native-caster
  // articulation, decides the color family of a produced model.
  if (owner.kind !== "produced-arsenal") return result("unbound", "color-owner-not-supported");
  const model = selectedProducedArsenal(appearance, owner.equipmentId);
  if (!model) return result("unbound", "no-produced-model-selected");
  const visual = owner.visualId ? model.visuals.find(candidate => candidate.id === owner.visualId)
    : producedArsenalEntryVisual(model, owner.state);
  const selectedSource = { ...source, modelId: model.id, slot: model.binding.id };
  if (!visual) return result("incompatible", "visual-does-not-belong-to-selected-model", null, null, selectedSource);
  const colorPiece = producedArsenalColorPiece(visual);
  if (!colorPiece) return result("unbound", "visual-has-no-equipment-pigment-owner", null, null,
    { ...selectedSource, visualId: visual.id });
  return result("resolved", "existing-produced-arsenal-palette", colorPiece, {
    channel: "armor", colors: producedArsenalZoneColors(appearance, visual),
    chromatics: normalizeHunterChromaticsV113(appearance.chromaticsV113), mode: "inherited",
  }, { ...selectedSource, visualId: visual.id });
}

export interface HunterAppearancePiecePaletteProjectionV4 {
  readonly view: HunterAppearanceViewV3;
  readonly choices: HunterAppearanceChoicesV3;
  readonly resolution: HunterAppearancePiecePaletteResolutionV4;
}

/** A camera is projection metadata; it never changes IDs, slots or palettes. */
export function projectHunterAppearancePiecePaletteV4(
  choices: HunterAppearanceChoicesV3, binding: HunterAppearancePieceBindingV4, view: HunterAppearanceViewV3,
): HunterAppearancePiecePaletteProjectionV4 {
  return { view, choices, resolution: resolveHunterAppearancePiecePaletteV4(choices, binding) };
}
