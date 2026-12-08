/** Colour ownership follows the real inventory binding, never a filename guess. */
import { PRODUCED_ARSENAL, type ProducedArsenalVisual } from "./producedArsenal.ts";
import { pieceZoneColorsV148 } from "./hunterPieceZonesV148.ts";
import type { HunterPieceIdV146, PieceColorsV146 } from "./hunterPiecesV146.ts";

export type HunterEquipmentColorPiece = Extract<HunterPieceIdV146, "caster" | "wristblades" | "weapons" | "gear">;

const colorsByVisual = new Map<string, HunterEquipmentColorPiece>();
for (const entry of PRODUCED_ARSENAL) {
  const piece: HunterEquipmentColorPiece = entry.binding.kind === "gear" ? "gear"
    : entry.binding.id === "plasma-caster" ? "caster"
    : entry.binding.id === "wristblades" ? "wristblades" : "weapons";
  for (const visual of entry.visuals) if (visual.role !== "effect") colorsByVisual.set(visual.id, piece);
}

/** Monobloc casters accept their whole-piece pigment; joint-specific colours
 * remain confined to the separate native articulation sprites. */
export function producedArsenalColorPiece(visual: Pick<ProducedArsenalVisual, "id" | "role">): HunterEquipmentColorPiece | null {
  return visual.role === "effect" ? null : colorsByVisual.get(visual.id) ?? null;
}

export function producedArsenalZoneColors(
  appearance: { piecesV146?: unknown } | null | undefined,
  visual: Pick<ProducedArsenalVisual, "id" | "role">,
): PieceColorsV146 | null {
  return pieceZoneColorsV148(appearance, producedArsenalColorPiece(visual));
}
