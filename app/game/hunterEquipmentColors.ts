/** Colour ownership follows the real inventory binding, never a filename guess. */
import { PRODUCED_ARSENAL, type ProducedArsenalVisual } from "./producedArsenal.ts";
import { pieceZoneColorsV148 } from "./hunterPieceZonesV148.ts";
import type { HunterPieceIdV146, PieceColorsV146 } from "./hunterPiecesV146.ts";
import { casterPartZoneColorsV1, casterZoneColorsV188, type CasterColorAppearanceV188 } from "./hunterCasterColorsV188";
import { modularWeaponKit, type ModularWeaponPart } from "./modularWeapons";

export type HunterEquipmentColorPiece = Extract<HunterPieceIdV146, "caster" | "wristblades" | "weapons" | "gear">;

const colorsByVisual = new Map<string, HunterEquipmentColorPiece>();
for (const entry of PRODUCED_ARSENAL) {
  const piece: HunterEquipmentColorPiece = entry.binding.kind === "gear" ? "gear"
    : entry.binding.id === "plasma-caster" ? "caster"
    : entry.binding.id === "wristblades" ? "wristblades" : "weapons";
  for (const visual of entry.visuals) if (visual.role !== "effect") colorsByVisual.set(visual.id, piece);
}

/** Monobloc casters accept their whole-piece pigment. Actual separated kits
 * may additionally colour each registered component without modifying art. */
export function producedArsenalColorPiece(visual: Pick<ProducedArsenalVisual, "id" | "role">): HunterEquipmentColorPiece | null {
  return visual.role === "effect" ? null : colorsByVisual.get(visual.id) ?? null;
}

export function producedArsenalZoneColors(
  appearance: CasterColorAppearanceV188 | null | undefined,
  visual: Pick<ProducedArsenalVisual, "id" | "role">,
  part?: ModularWeaponPart,
): PieceColorsV146 | null {
  const piece = producedArsenalColorPiece(visual);
  const registered = part && piece === "caster" ? modularWeaponKit(visual.id)?.parts.find(candidate =>
    candidate.id === part.id && candidate.src === part.src) : null;
  if (registered) return casterPartZoneColorsV1(appearance, registered);
  // A monobloc accepts only the general cannon pigment. Base/joint controls
  // cannot colour an inseparable portion of that image independently.
  if (piece === "caster" && !modularWeaponKit(visual.id)) return casterZoneColorsV188(appearance, "caster-cannon");
  return pieceZoneColorsV148(appearance, piece);
}
