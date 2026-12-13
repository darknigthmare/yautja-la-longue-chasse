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

// V259: each 256×384 native front-hand plate also contains a detached leg island.
// These per-morph envelopes preserve every hand pixel with alpha > 0, including
// the Huntress thumb. Apply the same envelope to its net; do not alter source art.
const NATIVE_FRONT_HAND_CLIPS_V259 = {
  classic: [195, 210, 30, 32],
  young: [193, 210, 34, 33],
  huntress: [191, 211, 34, 27],
  elder: [194, 211, 33, 38],
  super: [202, 211, 35, 44],
  feral: [195, 210, 34, 33],
} as const satisfies Record<HunterBodyMorphId, readonly [number, number, number, number]>;

// V266: the Young forearm plates retain small pelvis/thigh islands; its rear
// hand also retains two lower-leg traces. Keep the original WEBP bytes and all
// limb pixels, including the two detached rear-thumb islands (54 pixels).
// The generous envelopes also preserve net pixels outside the measured faults.
// Source/alpha attribution: production/freeroam-continuation-v266/young-artifact.
const NATIVE_YOUNG_LIMB_CLIPS_V266 = {
  "lower-arm-front": {
    rectangles: [[0, 0, 256, 190], [175, 190, 81, 16], [186, 206, 70, 178]],
    boundary: [[0, 0], [256, 0], [256, 384], [186, 384], [186, 206], [175, 206], [175, 190], [0, 190]],
  },
  "lower-arm-back": {
    rectangles: [[0, 0, 87, 384]],
    boundary: [[0, 0], [87, 0], [87, 384], [0, 384]],
  },
  "hand-back": {
    rectangles: [[0, 0, 256, 268]],
    boundary: [[0, 0], [256, 0], [256, 268], [0, 268]],
  },
} as const;

function nativeYoungLimbClipV266(morphId: HunterBodyMorphId, partId: string) {
  if (morphId === "young" && (partId === "lower-arm-front" || partId === "lower-arm-back" || partId === "hand-back")) {
    return NATIVE_YOUNG_LIMB_CLIPS_V266[partId];
  }
}

// Measured detached island in the old Super upper-arm plate: 50 opaque pixels
// at (182..189,94..104) belonged to the former jaw, not to the arm.
export function hunterBodyPartClipV62(morphId: HunterBodyMorphId, partId: string) {
  const young = nativeYoungLimbClipV266(morphId, partId);
  if (young) return young.rectangles;
  if (partId === "hand-front" && NATIVE_FRONT_HAND_CLIPS_V259[morphId]) {
    return [NATIVE_FRONT_HAND_CLIPS_V259[morphId]] as const;
  }
  const notch = frontArmJawNotchV62(morphId, partId);
  return notch ? [[0, 0, notch.left, 384], [notch.right, 0, 256 - notch.right, 384],
    [notch.left, notch.bottom, notch.right - notch.left, 384 - notch.bottom]] as const : undefined;
}
export function hunterBodyPartClipCssV62(morphId: HunterBodyMorphId, partId: string): string | undefined {
  const young = nativeYoungLimbClipV266(morphId, partId);
  if (young) return `polygon(${young.boundary.map(([x, y]) => `${x / 256 * 100}% ${y / 384 * 100}%`).join(", ")})`;
  if (partId === "hand-front" && NATIVE_FRONT_HAND_CLIPS_V259[morphId]) {
    const [x, y, width, height] = NATIVE_FRONT_HAND_CLIPS_V259[morphId];
    const left = x / 256 * 100, right = (x + width) / 256 * 100;
    const top = y / 384 * 100, bottom = (y + height) / 384 * 100;
    return `polygon(${left}% ${top}%, ${right}% ${top}%, ${right}% ${bottom}%, ${left}% ${bottom}%)`;
  }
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
