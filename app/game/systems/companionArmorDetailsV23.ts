import type { HunterAppearance } from "../types";
import { hunterPieceV146, PIECE_FINISHES_V148, type HunterPieceColorsV146 } from "../hunterPiecesV146";
import { COMPANION_ARMOR_DYE_PIECES_V22, type CompanionArmorPlateIdV22 } from "./companionArmorDyesV22";

/**
 * V23 finishes and independent strapping/engraving colors on existing V146
 * armor plates. No new armor meshes, armor ratings, status, material, biomask,
 * weapon or rank is granted. Bone and gold continue to require actual
 * earnable V146 cosmetics and therefore are NOT selectable here.
 */
export const COMPANION_PLATE_FINISHES_V23 = ["matte", "polished"] as const;
export type CompanionPlateFinishV23 = typeof COMPANION_PLATE_FINISHES_V23[number];

export interface CompanionArmorDetailV23 {
  secondary?: string;
  accent?: string;
  finish?: CompanionPlateFinishV23;
}
export type CompanionArmorDetailsV23 = Partial<Record<CompanionArmorPlateIdV22, CompanionArmorDetailV23>>;
const HEX = /^#[0-9a-f]{6}$/i;

const plain = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value)) &&
  Reflect.ownKeys(value).every(key => {
    if (typeof key !== "string") return false;
    const desc=Object.getOwnPropertyDescriptor(value,key);
    return !!desc && desc.enumerable && Object.hasOwn(desc,"value");
  });

/** Strict save validation: do not normalize bogus masks, texture names,
 * duplicate/extraneous zones, getters or unearned bone/gold into an unlock.
 */
export function normalizeCompanionArmorDetailsV23(raw: unknown): CompanionArmorDetailsV23 | null {
  if (!plain(raw) || Object.keys(raw).length > COMPANION_ARMOR_DYE_PIECES_V22.length) return null;
  const normalized: CompanionArmorDetailsV23 = {};
  for (const [id, source] of Object.entries(raw)) {
    if (!COMPANION_ARMOR_DYE_PIECES_V22.some(piece => piece.id === id) || !plain(source)) return null;
    const pieceId=id as CompanionArmorPlateIdV22;
    const definition=hunterPieceV146(pieceId);
    const entries=Object.entries(source);
    if (!entries.length || entries.length > 3) return null;
    const next: CompanionArmorDetailV23 = {};
    for (const [zone, value] of entries) {
      if (zone === "secondary" || zone === "accent") {
        if (!definition.zones[zone] || typeof value !== "string" || !HEX.test(value)) return null;
        next[zone]=value.toUpperCase();
      } else if (zone === "finish") {
        if (typeof value !== "string" ||
            !(COMPANION_PLATE_FINISHES_V23 as readonly string[]).includes(value) ||
            !Object.hasOwn(PIECE_FINISHES_V148,value)) return null;
        next.finish=value as CompanionPlateFinishV23;
      } else return null;
    }
    normalized[pieceId]=next;
  }
  return normalized;
}

export function sameCompanionArmorDetailsV23(
  first: CompanionArmorDetailsV23 | null | undefined,
  second: CompanionArmorDetailsV23 | null | undefined,
): boolean {
  const a=normalizeCompanionArmorDetailsV23(first ?? {});
  const b=normalizeCompanionArmorDetailsV23(second ?? {});
  if (!a || !b) return false;
  return COMPANION_ARMOR_DYE_PIECES_V22.every(({id}) => {
    const left=a[id]??{},right=b[id]??{};
    return (left.secondary??null)===(right.secondary??null) &&
      (left.accent??null)===(right.accent??null) &&
      (left.finish??null)===(right.finish??null);
  });
}

/** V23 is layered AFTER the existing V22 primary dye. Each field is an overlay
 * on real plates; native base colors/material remain if a field is unset.
 */
export function applyCompanionArmorDetailsV23(
  appearance: HunterAppearance, details: CompanionArmorDetailsV23 | null | undefined,
): HunterAppearance {
  if (!details || !Object.keys(details).length) return appearance;
  const valid=normalizeCompanionArmorDetailsV23(details);
  if (!valid || !Object.keys(valid).length) return appearance;
  const pieces: HunterPieceColorsV146 = { ...appearance.piecesV146 };
  for (const {id} of COMPANION_ARMOR_DYE_PIECES_V22) {
    const detail=valid[id];
    if (!detail) continue;
    const original=pieces[id];
    pieces[id] = {
      primary:original?.primary??null,
      secondary:detail.secondary??original?.secondary??null,
      accent:detail.accent??original?.accent??null,
      light:original?.light??null,
      ...(detail.finish || original?.finish ? {finish:detail.finish??original!.finish} : {}),
    };
  }
  return { ...appearance, piecesV146:pieces };
}
