/** Shared colour resolution for the existing native caster layers, without changing their geometry. */
import { isHexColorV188, type HunterAssembliesV188 } from "./hunterAssembliesV188";
import { hasZoneColorsV148 } from "./hunterPieceZonesV148";
import { normalizePieceColorsV146, type PieceColorsV146 } from "./hunterPiecesV146";
import { weaponSkinZoneColorsV5, type HunterWeaponSkinAppearanceV5 } from "./hunterWeaponSkinsV5";

/** DOM slots and Canvas bones identify the same authored layers. Produced monoblocs are excluded. */
const CASTER_COLOR_PARTS_V188 = {
  "caster-mount": "base", casterShoulderMount: "base",
  "caster-upper-arm": "articulation", casterUpperArm: "articulation",
  "caster-lower-arm": "articulation", casterLowerArm: "articulation",
  "caster-yoke": "articulation", casterYoke: "articulation",
  "caster-cannon": "cannon", casterCannon: "cannon",
  "caster-barrel": "cannon", casterBarrel: "cannon",
  "caster-muzzle": "cannon", casterMuzzle: "cannon",
} as const;

type CasterColorAppearanceV188 = HunterWeaponSkinAppearanceV5 & {
  readonly piecesV146?: unknown;
  readonly assembliesV188?: Pick<HunterAssembliesV188, "caster">;
};

/** Specific assembly pigment replaces only primary; secondary, accent, light and finish stay authored. */
export function casterZoneColorsV188(
  appearance: CasterColorAppearanceV188 | null | undefined,
  slotOrBone: string,
): PieceColorsV146 | null {
  const inherited = weaponSkinZoneColorsV5(appearance, "plasma-caster", normalizePieceColorsV146(appearance?.piecesV146).caster);
  const group = Object.prototype.hasOwnProperty.call(CASTER_COLOR_PARTS_V188, slotOrBone)
    ? CASTER_COLOR_PARTS_V188[slotOrBone as keyof typeof CASTER_COLOR_PARTS_V188] : null;
  const primary = group ? appearance?.assembliesV188?.caster?.colors?.[group] : undefined;
  if (!isHexColorV188(primary)) return hasZoneColorsV148(inherited) ? inherited! : null;
  return { secondary: null, accent: null, light: null, ...inherited, primary };
}
