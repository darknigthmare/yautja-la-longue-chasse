/** Colour ownership follows the real inventory binding, never a filename guess. */
import { PRODUCED_ARSENAL, type ProducedArsenalVisual } from "./producedArsenal.ts";
import { pieceZoneColorsV148 } from "./hunterPieceZonesV148.ts";
import type { HunterPieceIdV146, PieceColorsV146 } from "./hunterPiecesV146.ts";
import { isWeaponSkinEquipmentIdV5, weaponSkinZoneColorsV5,
  type HunterWeaponSkinAppearanceV5, type WeaponSkinEquipmentIdV5 } from "./hunterWeaponSkinsV5";

export type HunterEquipmentColorPiece = Extract<HunterPieceIdV146, "caster" | "wristblades" | "weapons" | "gear">;

const colorsByVisual = new Map<string, HunterEquipmentColorPiece>();
const skinEquipmentByVisual = new Map<string, WeaponSkinEquipmentIdV5>();
for (const entry of PRODUCED_ARSENAL) {
  const piece: HunterEquipmentColorPiece = entry.binding.kind === "gear" ? "gear"
    : entry.binding.id === "plasma-caster" ? "caster"
    : entry.binding.id === "wristblades" ? "wristblades" : "weapons";
  for (const visual of entry.visuals) if (visual.role !== "effect") {
    colorsByVisual.set(visual.id, piece);
    if (isWeaponSkinEquipmentIdV5(entry.binding.id)) skinEquipmentByVisual.set(visual.id, entry.binding.id);
  }
}

/** Monobloc casters accept their whole-piece pigment; joint-specific colours
 * remain confined to the separate native articulation sprites. */
export function producedArsenalColorPiece(visual: Pick<ProducedArsenalVisual, "id" | "role">): HunterEquipmentColorPiece | null {
  return visual.role === "effect" ? null : colorsByVisual.get(visual.id) ?? null;
}

export function producedArsenalZoneColors(
  appearance: ({ piecesV146?: unknown } & HunterWeaponSkinAppearanceV5) | null | undefined,
  visual: Pick<ProducedArsenalVisual, "id" | "role">,
): PieceColorsV146 | null {
  const manual = pieceZoneColorsV148(appearance, producedArsenalColorPiece(visual));
  return weaponSkinZoneColorsV5(appearance,
    visual.role === "effect" ? null : skinEquipmentByVisual.get(visual.id), manual);
}
