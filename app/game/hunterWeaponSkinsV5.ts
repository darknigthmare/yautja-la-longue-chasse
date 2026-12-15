/**
 * Cosmetic weapon finishes, independent of the model and its gameplay profile.
 * These first skins are original zone palettes for La Longue Chasse. They are
 * not imported PHG textures or certified replicas of its named shaders.
 */
import type { HunterAppearance, WeaponId } from "./types";
import { normalizePieceColorsV146, type PieceColorsV146 } from "./hunterPiecesV146";

/** Netgun is an inventory gear item but an authored weapon color surface. */
export type WeaponSkinEquipmentIdV5 = WeaponId | "netgun";
export type HunterWeaponSkinIdV5 = "field-patina" | "tempered-steel" | "clan-ochre";
/** Absent preserves legacy inheritance; null explicitly adds no skin. */
export type HunterWeaponSkinSelectionsV5 = Partial<Record<WeaponSkinEquipmentIdV5, HunterWeaponSkinIdV5 | null>>;
export type HunterWeaponSkinAppearanceV5 = {
  readonly weaponSkinsV5?: HunterWeaponSkinSelectionsV5;
  readonly piecesV146?: unknown;
};

export interface HunterWeaponSkinV5 {
  readonly id: HunterWeaponSkinIdV5;
  readonly label: string;
  readonly description: string;
  readonly provenance: "la-longue-chasse-original";
  readonly kind: "zone-palette";
  /** Existing isolated weapon surfaces own their alpha and geometry. */
  readonly surfaceContract: "existing-isolated-weapon-zones";
  readonly colors: Readonly<PieceColorsV146>;
}

export const HUNTER_WEAPON_SKINS_V5: readonly HunterWeaponSkinV5[] = Object.freeze([
  { id: "field-patina", label: "Patine de chasse", description: "Métal sombre et mat, creux assombris, arêtes grisées.",
    provenance: "la-longue-chasse-original", kind: "zone-palette", surfaceContract: "existing-isolated-weapon-zones",
    colors: Object.freeze({ primary: "#353e3b", secondary: "#171e1c", accent: "#8f9990", light: null, finish: "matte" }) },
  { id: "tempered-steel", label: "Acier poli", description: "Acier clair, détails sombres et reflets sobres.",
    provenance: "la-longue-chasse-original", kind: "zone-palette", surfaceContract: "existing-isolated-weapon-zones",
    colors: Object.freeze({ primary: "#8c979d", secondary: "#333d43", accent: "#c9d2d3", light: null, finish: "polished" }) },
  { id: "clan-ochre", label: "Pigments ocre", description: "Pigments ocre et gris sombre sur les zones déjà teintables.",
    provenance: "la-longue-chasse-original", kind: "zone-palette", surfaceContract: "existing-isolated-weapon-zones",
    colors: Object.freeze({ primary: "#a27643", secondary: "#303832", accent: "#d2b37b", light: null, finish: "matte" }) },
]);

const SUPPORTED_EQUIPMENT = {
  wristblades: true, combistick: true, "plasma-caster": true, "smart-disc": true,
  "yautja-bow": true, polearm: true, sword: true, "heavy-melee": true, rifle: true,
  "energy-rifle": true, "wrist-cannon": true, "spear-gun": true, shuriken: true,
  hook: true, "grappling-hook": true, whip: true, "wrist-gauntlet": true,
  "recon-drone": true, "laser-mine": true, "wrist-shield": true, "articulated-arm": true,
  netgun: true,
} as const satisfies Record<WeaponSkinEquipmentIdV5, true>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export function isWeaponSkinEquipmentIdV5(value: unknown): value is WeaponSkinEquipmentIdV5 {
  return typeof value === "string" && Object.hasOwn(SUPPORTED_EQUIPMENT, value);
}

export function hunterWeaponSkinV5(id: unknown): HunterWeaponSkinV5 | null {
  return typeof id === "string" ? HUNTER_WEAPON_SKINS_V5.find(skin => skin.id === id) ?? null : null;
}

export function normalizeHunterWeaponSkinsV5(raw: unknown): HunterWeaponSkinSelectionsV5 | undefined {
  if (!isRecord(raw)) return undefined;
  const selections: HunterWeaponSkinSelectionsV5 = {};
  for (const [equipmentId, value] of Object.entries(raw)) {
    if (!isWeaponSkinEquipmentIdV5(equipmentId)) continue;
    if (value === null) selections[equipmentId] = null;
    else {
      const skin = hunterWeaponSkinV5(value);
      if (skin) selections[equipmentId] = skin.id;
    }
  }
  return Object.keys(selections).length ? selections : undefined;
}

export interface HunterWeaponSkinResolutionV5 {
  readonly equipmentId: WeaponSkinEquipmentIdV5;
  readonly mode: "inherited" | "original" | "skin";
  readonly skinId: HunterWeaponSkinIdV5 | null;
  readonly skin: HunterWeaponSkinV5 | null;
}

export function resolveHunterWeaponSkinV5(
  appearance: HunterWeaponSkinAppearanceV5 | null | undefined,
  equipmentId: WeaponSkinEquipmentIdV5,
): HunterWeaponSkinResolutionV5 {
  const selected = appearance?.weaponSkinsV5?.[equipmentId];
  const skin = hunterWeaponSkinV5(selected);
  return { equipmentId, mode: selected === null ? "original" : skin ? "skin" : "inherited", skinId: skin?.id ?? null, skin };
}

/** Pure selection update: never equips, grants or replaces an inventory model. */
export function selectHunterWeaponSkinV5(
  appearance: HunterAppearance, equipmentId: WeaponSkinEquipmentIdV5, skinId: HunterWeaponSkinIdV5 | null,
): HunterAppearance {
  if (!isWeaponSkinEquipmentIdV5(equipmentId) || skinId !== null && !hunterWeaponSkinV5(skinId)) return appearance;
  return { ...appearance, ...(skinId !== null ? { presetId: "custom" as const } : {}), weaponSkinsV5: {
    ...normalizeHunterWeaponSkinsV5(appearance.weaponSkinsV5), [equipmentId]: skinId,
  } };
}

/** Remove the override entirely; explicit original remains a distinct choice. */
export function inheritHunterWeaponSkinV5(
  appearance: HunterAppearance, equipmentId: WeaponSkinEquipmentIdV5,
): HunterAppearance {
  const selections = { ...normalizeHunterWeaponSkinsV5(appearance.weaponSkinsV5) };
  delete selections[equipmentId];
  const next = { ...appearance };
  if (Object.keys(selections).length) next.weaponSkinsV5 = selections;
  else delete next.weaponSkinsV5;
  return next;
}

/**
 * Existing local/piece zone colors win over skin defaults. The original skin
 * removes only this extra finish, not deliberate player dyes. Light colors,
 * geometry, pivots, UVs, animations and combat data are never synthesized here.
 * Call only for a weapon's existing isolated drawable, never full character art.
 */
export function weaponSkinZoneColorsV5(
  appearance: HunterWeaponSkinAppearanceV5 | null | undefined,
  equipmentId: WeaponSkinEquipmentIdV5 | null | undefined,
  manualColors: PieceColorsV146 | null | undefined,
): PieceColorsV146 | null {
  const skin = isWeaponSkinEquipmentIdV5(equipmentId) ? resolveHunterWeaponSkinV5(appearance, equipmentId).skin : null;
  if (!skin) return manualColors ?? null;
  // V148 drops a finish-only palette when it has no pigment. Once a skin
  // supplies pigment, that deliberate finish (and any light) still wins.
  const piece = equipmentId === "plasma-caster" ? "caster" : equipmentId === "wristblades" ? "wristblades"
    : equipmentId === "netgun" ? "gear" : "weapons";
  const own = normalizePieceColorsV146(appearance?.piecesV146)[piece];
  const finish = manualColors?.finish ?? own?.finish ?? skin.colors.finish;
  return {
    primary: manualColors?.primary ?? skin.colors.primary,
    secondary: manualColors?.secondary ?? skin.colors.secondary,
    accent: manualColors?.accent ?? skin.colors.accent,
    light: manualColors?.light ?? own?.light ?? null,
    ...(finish ? { finish } : {}),
  };
}
