import type { HunterAppearance } from "../types";
import type { HunterPieceIdV146, HunterPieceColorsV146 } from "../hunterPiecesV146";

/**
 * V22: Colors for already rendered physical armor plates.
 * This module grants NO plate, armor slot, protection, mask, rank or equipment.
 * No material finish (gold/bone), weapon, skin or mandible can be dyed here.
 */
export const COMPANION_ARMOR_DYE_PIECES_V22 = [
  { id: "chest", label: "Plastron" },
  { id: "shoulder", label: "Épaulette" },
  { id: "belt", label: "Ceinture et pagne" },
  { id: "thigh", label: "Cuissard" },
  { id: "knee", label: "Genouillère" },
  { id: "shin", label: "Jambière proche" },
  { id: "shin-far", label: "Jambière opposée" },
  { id: "bracer", label: "Brassard" },
] as const satisfies readonly { id: HunterPieceIdV146; label: string }[];

export type CompanionArmorPlateIdV22 = typeof COMPANION_ARMOR_DYE_PIECES_V22[number]["id"];
export type CompanionArmorDyesV22 = Partial<Record<CompanionArmorPlateIdV22, string>>;

const isPlain = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v)) &&
  Reflect.ownKeys(v).every(key => typeof key === "string" &&
    Object.getOwnPropertyDescriptor(v,key)?.enumerable === true &&
    Object.hasOwn(Object.getOwnPropertyDescriptor(v,key) ?? {}, "value"));
const HEX = /^#[0-9A-Fa-f]{6}$/;

/** Strict bytes for save normalization: reject forged keys, 3-digit aliases,
 * effects, materials, arrays, getters and partial malformed payloads.
 */
export function normalizeCompanionArmorDyesV22(raw: unknown): CompanionArmorDyesV22 | null {
  if (!isPlain(raw) || Object.keys(raw).length > COMPANION_ARMOR_DYE_PIECES_V22.length) return null;
  const colors: CompanionArmorDyesV22 = {};
  for (const [id, value] of Object.entries(raw)) {
    if (!COMPANION_ARMOR_DYE_PIECES_V22.some(piece => piece.id === id) ||
        typeof value !== "string" || !HEX.test(value)) return null;
    colors[id as CompanionArmorPlateIdV22] = value.toUpperCase();
  }
  return colors;
}

export function sameCompanionArmorDyesV22(
  left: CompanionArmorDyesV22 | null | undefined,
  right: CompanionArmorDyesV22 | null | undefined,
): boolean {
  const a = left ?? {}, b = right ?? {};
  return COMPANION_ARMOR_DYE_PIECES_V22.every(({id}) =>
    (a[id]?.toUpperCase() ?? null) === (b[id]?.toUpperCase() ?? null));
}

/** Applies dyes only over plate COLOR zones of the existing HunterRig.
 * The plate model, assigned weapon and already owned material finish remain.
 */
export function applyCompanionArmorDyesV22(
  appearance: HunterAppearance, dyes: CompanionArmorDyesV22 | null | undefined,
): HunterAppearance {
  if (!dyes || Object.keys(dyes).length === 0) return appearance;
  const normalized=normalizeCompanionArmorDyesV22(dyes);
  if (!normalized || Object.keys(normalized).length === 0) return appearance;
  const pieceColors: HunterPieceColorsV146 = { ...appearance.piecesV146 };
  for (const {id} of COMPANION_ARMOR_DYE_PIECES_V22) {
    const color=normalized[id]; if(!color)continue;
    const current=pieceColors[id];
    pieceColors[id] = {
      primary:color,
      secondary:current?.secondary??null,
      accent:current?.accent??null,
      light:current?.light??null,
      ...(current?.finish ? {finish:current.finish} : {}),
    };
  }
  return { ...appearance, piecesV146:pieceColors };
}
