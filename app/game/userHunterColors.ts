import { maskChromaticsForAppearanceV131, normalizeHunterChromaticsV113, type ChromaticChannelV113 } from "./hunterChromaticsV113.ts";
import { normalizePieceColorsV146, type HunterPieceIdV146, type PieceColorsV146 } from "./hunterPiecesV146.ts";
import { nativeHunterColorCanvasSource, type NativeHunterColorOptions } from "./hunterNativeColorCanvas.ts";
import { USER_HUNTER_BODY_SLOTS, normalizeUserHunterSlotColors, type UserHunterPart, type UserHunterSlot } from "./userHunterVariants";
import { producedArsenalById } from "./producedArsenal";
import { isWeaponSkinEquipmentIdV5, weaponSkinZoneColorsV5, type WeaponSkinEquipmentIdV5 } from "./hunterWeaponSkinsV5";
import type { HunterAppearance } from "./types";
import { HUNTER_SKIN_TONES } from "./hunterSkinTones";
import { hunterSkinPigmentZonesV264 } from "./hunterSkinPigmentV264";
import { HUNTER_DREAD_PIGMENTS_V264 } from "./hunterDreadPigmentsV264";

type Binding = { readonly piece: HunterPieceIdV146; readonly channel: ChromaticChannelV113 };
const skin = { piece: "skin", channel: "skin" } as const;
const cloth = { piece: "cape", channel: "outfit" } as const;
/** Exhaustive by slot, so newly added modular equipment cannot silently omit colours. */
export const USER_HUNTER_COLOR_BINDINGS: Readonly<Record<UserHunterSlot, Binding>> = Object.freeze({
  head: skin, torso: skin, pelvis: skin, "upper-arm-back": skin, "upper-arm-front": skin,
  "forearm-back": skin, "forearm-front": skin, "hand-back": skin, "hand-front": skin,
  "thigh-back": skin, "thigh-front": skin, "shin-back": skin, "shin-front": skin, "foot-back": skin, "foot-front": skin,
  mask: { piece: "biomask", channel: "biomask" }, dreads: { piece: "dreads", channel: "dreads" },
  "head-crown": { piece: "jewelry", channel: "armor" }, "facial-tendrils": { piece: "mandibles", channel: "skin" },
  "head-mark": { piece: "skin-pattern", channel: "skin" }, "face-cover": { piece: "cape", channel: "outfit" },
  "torso-net": { piece: "fishnet", channel: "outfit" },
  "upper-arm-net-back": { piece: "fishnet", channel: "outfit" }, "upper-arm-net-front": { piece: "fishnet", channel: "outfit" },
  "thigh-net-back": { piece: "fishnet", channel: "outfit" }, "thigh-net-front": { piece: "fishnet", channel: "outfit" },
  chest: { piece: "chest", channel: "armor" },
  "shoulder-back": { piece: "shoulder", channel: "armor" }, "shoulder-front": { piece: "shoulder", channel: "armor" },
  "upper-arm-armor-back": { piece: "bracer", channel: "armor" }, "upper-arm-armor-front": { piece: "bracer", channel: "armor" },
  "gauntlet-back": { piece: "gauntlet", channel: "armor" }, "gauntlet-front": { piece: "gauntlet", channel: "armor" },
  "glove-back": cloth, "glove-front": cloth,
  belt: { piece: "belt", channel: "armor" }, loincloth: cloth,
  "hip-clothing": cloth, "thigh-clothing-back": cloth, "thigh-clothing-front": cloth,
  "shin-clothing-back": cloth, "shin-clothing-front": cloth,
  "thigh-armor-back": { piece: "thigh", channel: "armor" }, "thigh-armor-front": { piece: "thigh", channel: "armor" },
  "knee-back": { piece: "knee", channel: "armor" }, "knee-front": { piece: "knee", channel: "armor" },
  "greave-back": { piece: "shin-far", channel: "armor" }, "greave-front": { piece: "shin", channel: "armor" },
  "foot-armor-back": { piece: "shin-far", channel: "armor" }, "foot-armor-front": { piece: "shin", channel: "armor" },
  backpack: { piece: "caster", channel: "armor" }, cape: cloth, "neck-wrap": cloth,
  "chest-accent": { piece: "chest", channel: "armor" }, cables: { piece: "caster", channel: "armor" },
  trophies: { piece: "trophies", channel: "armor" }, tail: skin,
  shield: { piece: "chest", channel: "armor" }, "held-trophy": { piece: "trophies", channel: "armor" },
});

/** Only an explicitly linked equipment cutout can inherit a weapon skin. */
function carriedWeaponEquipmentIdV5(part: Pick<UserHunterPart, "slot" | "carriedWeaponEntryId">): WeaponSkinEquipmentIdV5 | null {
  if (!part.carriedWeaponEntryId || USER_HUNTER_BODY_SLOTS.some(slot => slot === part.slot)) return null;
  const model = producedArsenalById(part.carriedWeaponEntryId);
  return model && isWeaponSkinEquipmentIdV5(model.binding.id) ? model.binding.id : null;
}

/** A carried cannon keeps its weapon pigment even when it occupies a decorative slot. */
export function userHunterColorBinding(part: Pick<UserHunterPart, "slot" | "carriedWeaponEntryId">): Binding {
  const equipmentId = carriedWeaponEquipmentIdV5(part);
  if (equipmentId) return { piece: equipmentId === "plasma-caster" ? "caster" : equipmentId === "wristblades" ? "wristblades"
    : equipmentId === "netgun" ? "gear" : "weapons", channel: "armor" };
  return part.carriedWeaponEntryId ? { piece: "caster", channel: "armor" } : USER_HUNTER_COLOR_BINDINGS[part.slot];
}

const COLOR_FIELD = { skin: "skinHex", dreads: "dreadHex", outfit: "outfitHex", armor: "armorHex", biomask: "maskHex" } as const;
const MATERIAL_FIELD = { skin: "skinMaterialId", dreads: "dreadMaterialId", outfit: "outfitMaterialId", armor: "armorMaterialId", biomask: "maskMaterialId" } as const;
export type UserHunterColorMode = "inherited" | "custom" | "original";
export interface UserHunterColorDescriptor extends NativeHunterColorOptions {
  readonly mode: UserHunterColorMode;
  readonly piece: HunterPieceIdV146;
  readonly colors: PieceColorsV146 | null;
}
export type UserHunterColorAppearance = Pick<HunterAppearance, "userVariant" | "piecesV146" | "chromaticsV113" | "weaponSkinsV5">
  & Partial<Pick<HunterAppearance, "presetId" | "biomaskId" | "skinId" | "dreadTintId">>;

/** Local piece > common piece > common channel. Original mode skips both pigment and material. */
export function userHunterColorDescriptor(appearance: UserHunterColorAppearance,
  part: Pick<UserHunterPart, "slot" | "placement" | "carriedWeaponEntryId">): UserHunterColorDescriptor {
  const binding = userHunterColorBinding(part);
  const { channel } = binding;
  const pieces = normalizePieceColorsV146(appearance.piecesV146);
  const piece = binding.piece === "shin-far" && !pieces["shin-far"] ? "shin" : binding.piece;
  const local = normalizeUserHunterSlotColors(appearance.userVariant?.slotColors)[part.slot];
  const chromatics = channel === "biomask" ? maskChromaticsForAppearanceV131(appearance)
    : normalizeHunterChromaticsV113(appearance.chromaticsV113);
  const placement = channel === "skin" || channel === "outfit" ? part.placement : undefined;
  if (local === null) return { piece, channel, mode: "original", colors: null, placement, chromatics: undefined };
  if (local !== undefined) return { piece, channel, mode: "custom", colors: { ...local, light: null }, placement,
    chromatics: { ...chromatics, [COLOR_FIELD[channel]]: null } };
  const common = pieces[piece];
  const skinTone = channel === "skin" ? HUNTER_SKIN_TONES.find(tone=>tone.id===appearance.skinId)?.swatch : undefined;
  const dreadTone = channel === "dreads" && appearance.dreadTintId ? HUNTER_DREAD_PIGMENTS_V264[appearance.dreadTintId] : undefined;
  const inherited = weaponSkinZoneColorsV5(appearance, carriedWeaponEquipmentIdV5(part), common);
  const primary = inherited?.primary ?? chromatics[COLOR_FIELD[channel]] ?? skinTone ?? dreadTone ?? null;
  const continuity = channel === "skin" && primary ? hunterSkinPigmentZonesV264(primary) : null;
  const colors = { primary, secondary: inherited?.secondary ?? continuity?.secondary ?? null,
    accent: inherited?.accent ?? continuity?.accent ?? null, light: null, ...(inherited?.finish ? { finish: inherited.finish } : {}) };
  return { piece, channel, mode: "inherited", colors, chromatics, placement };
}

export function userHunterHasColors(descriptor: UserHunterColorDescriptor): boolean {
  if (descriptor.mode === "original") return false;
  const colors = descriptor.colors;
  const chromatics = normalizeHunterChromaticsV113(descriptor.chromatics);
  return !!(colors?.primary || colors?.secondary || colors?.accent || colors?.finish
    || chromatics[MATERIAL_FIELD[descriptor.channel]]);
}

export function userHunterColorCanvasSource(original: HTMLImageElement | HTMLCanvasElement,
  appearance: UserHunterColorAppearance,
  part: Pick<UserHunterPart, "slot" | "placement" | "carriedWeaponEntryId">): HTMLCanvasElement | null {
  const descriptor = userHunterColorDescriptor(appearance, part);
  return userHunterHasColors(descriptor) ? nativeHunterColorCanvasSource(original, descriptor) : null;
}
