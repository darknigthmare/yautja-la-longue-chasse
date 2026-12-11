import type { HunterBodyMorphId } from "./types";

export interface HunterLayerPlacement { x: number; y: number; width: number; height: number }

/** Move the existing strand root to the rear scalp, shared by both articulated renderers. */
export const HUNTER_HEAD_DREAD_OFFSET_V62 = { x: -33, y: 0 } as const;

// Detached remnants of the old jaw in the front upper-arm plates. These
// source-pixel notches remove only the isolated component, never the shoulder.
// Elder: 47 nonzero-alpha pixels at x176..183/y95..103; Feral: 16 at
// x181..185/y94..98. Super retains its existing x182..189/y94..104 cut.
const FRONT_ARM_JAW_NOTCH_V62 = {
  elder: { left: 176, right: 184, bottom: 104 },
  feral: { left: 181, right: 186, bottom: 99 },
  super: { left: 182, right: 190, bottom: 105 },
} as const;
const frontArmJawNotchV62 = (morphId: HunterBodyMorphId, partId: string) =>
  partId === "upper-arm-front" && morphId in FRONT_ARM_JAW_NOTCH_V62
    ? FRONT_ARM_JAW_NOTCH_V62[morphId as keyof typeof FRONT_ARM_JAW_NOTCH_V62] : undefined;

export function hunterBodyPartClipV62(morphId: HunterBodyMorphId, partId: string) {
  const notch = frontArmJawNotchV62(morphId, partId);
  return notch ? [[0, 0, notch.left, 384], [notch.right, 0, 256 - notch.right, 384],
    [notch.left, notch.bottom, notch.right - notch.left, 384 - notch.bottom]] as const : undefined;
}
export function hunterBodyPartClipCssV62(morphId: HunterBodyMorphId, partId: string): string | undefined {
  const notch = frontArmJawNotchV62(morphId, partId);
  if (!notch) return undefined;
  const left = notch.left / 256 * 100, right = notch.right / 256 * 100;
  const bottom = Number((notch.bottom / 384 * 100).toFixed(10));
  return `polygon(0% 0%, ${left}% 0%, ${left}% ${bottom}%, ${right}% ${bottom}%, ${right}% 0%, 100% 0%, 100% 100%, 0% 100%)`;
}

/** Old body plates had scarlet Super skin and bleached Feral skin. This shared
 * runtime grade brings them closer to the referenced heads without editing art. */
export function hunterBodyPartColorV62(morphId: HunterBodyMorphId, partId: string, skinFilter: string): string {
  const grade = partId === "head" ? "none" : morphId === "super"
    ? "grayscale(.9) sepia(.32) saturate(.65) brightness(.76)"
    : morphId === "feral" ? "sepia(.55) saturate(1.45) brightness(.80)" : "none";
  return [grade, skinFilter].filter(value => value !== "none").join(" ") || "none";
}

/** Native alpha cutouts: measured rectangles, never resized source files. */
export const HUNTER_HEAD_ART_V62 = {
  classic: { path: "/game/sprites/v62/heads/classic-head.png", placement: { x: 88.83758, y: 11.42584, width: 96.98817, height: 96.98817 } },
  elder: { path: "/game/sprites/v62/heads/elder-head.png", placement: { x: 89.98429, y: 12.35368, width: 95.68223, height: 95.68223 } },
  super: { path: "/game/sprites/v62/heads/super-head.png", placement: { x: 94.66194, y: 13.31720, width: 85.07095, height: 93.08848 } },
  feral: { path: "/game/sprites/v62/heads/feral-head.png", placement: { x: 96.29784, y: 11.91847, width: 79.34276, height: 99.14309 } },
  // Original project morphologies, generated separately in December 2026.
  // Neck tips share the measured bind point (137.3317,103); eye sockets and
  // face-animation landmarks are measured on these sources, not Classic.
  young: { path: "/game/sprites/v62/heads/young-head.png", placement: { x: 86.893929, y: 16.667925, width: 97.007547, height: 97.007547 } },
  huntress: { path: "/game/sprites/v62/heads/huntress-head.png", placement: { x: 85.982459, y: 10.857143, width: 99.523810, height: 99.523810 } },
} as const;

// Six distinct reference sources; these project morphologies are not named
// film portraits. Technical registration does not imply human art approval.
export const HUNTER_HEAD_FAMILY_V62 = {
  classic: "classic", elder: "elder", super: "super", feral: "feral", huntress: "huntress", young: "young",
} as const satisfies Record<HunterBodyMorphId, keyof typeof HUNTER_HEAD_ART_V62>;

export function hunterHeadArtV62(morphId: HunterBodyMorphId) {
  return HUNTER_HEAD_ART_V62[HUNTER_HEAD_FAMILY_V62[morphId]];
}
