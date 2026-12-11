import type { VisionSignature } from "./visionMaterials.ts";
import { currentCanvasVision, unwrapVisionCanvasContext, withVisionSignature } from "./visionCanvas.ts";

/** Authored game signatures, never temperatures inferred from a painted pigment. */
export type HunterVisionPartV269 = "skin" | "dreads" | "cloth" | "armor" | "blade" |
  "biomask" | "gauntlet" | "caster-support" | "caster" | "energy-weapon" | "device" | "trophy";
export interface HunterVisionSignalsV269 {
  mud?: number;
  alive?: boolean;
  deadFor?: number;
  activeWeaponId?: string;
  /** Actual shared weapon charge ratio and, where simulated, actual normalized heat. */
  charge?: number;
  weaponHeat?: number;
  /** Shoulder-caster heat persists while another slot is selected. */
  plasmaHeat?: number;
  energyLocked?: boolean;
}
const unit = (value: number | undefined, fallback = 0) => Number.isFinite(value)
  ? Math.max(0, Math.min(1, value!)) : fallback;

export function hunterPartVisionV269(part: HunterVisionPartV269, signals: HunterVisionSignalsV269 = {}): VisionSignature {
  const organic = { alive: signals.alive, deadFor: signals.deadFor, mud: unit(signals.mud) };
  // Biology and powered equipment are deliberately separate. A skin dye cannot
  // create a technology beacon; a metal plate cannot inherit body temperature.
  if (part === "skin") return { material: "yautja", heat: .73, electrical: .06, predtech: 0, ...organic };
  if (part === "dreads") return { material: "yautja", heat: .52, electrical: .03, predtech: 0, ...organic };
  if (part === "cloth") return { material: "metal", heat: .32, electrical: .01, predtech: 0, mud: unit(signals.mud) };
  if (part === "armor") return { material: "metal", heat: .26, electrical: .04, predtech: .28 };
  if (part === "blade") return { material: "metal", heat: .22, electrical: .04, predtech: .48 };
  if (part === "trophy") return { material: "corpse", heat: .15, electrical: 0, predtech: 0 };
  if (part === "biomask") return { material: "technology", heat: .31, electrical: .56, predtech: 1 };
  if (part === "gauntlet") return { material: "technology", heat: .35, electrical: .72, predtech: 1 };
  if (part === "caster-support") return { material: "metal", heat: .29, electrical: .15, predtech: .7 };
  if (part === "device") return { material: "technology", heat: .3, electrical: .55, predtech: .85 };
  const selected = part === "caster" ? signals.activeWeaponId === "plasma-caster"
    : signals.activeWeaponId === "wrist-cannon" || signals.activeWeaponId === "energy-rifle";
  const charge = selected && !signals.energyLocked ? unit(signals.charge) : 0;
  const heat = part === "caster" && signals.plasmaHeat !== undefined ? unit(signals.plasmaHeat)
    : selected ? unit(signals.weaponHeat) : 0;
  return { material: "technology", heat: .34 + Math.max(charge * .47, heat * .6),
    electrical: signals.energyLocked ? .12 : .52 + charge * .48, predtech: 1 };
}

/** Prefer authored slots/channels. Paths are only for legacy registered equipment. */
export function registeredHunterVisionPartV269(input: {
  part?: HunterVisionPartV269; channel?: string; piece?: string; bone?: string; path?: string;
}): HunterVisionPartV269 {
  if (input.part) return input.part;
  const { channel, piece, bone = "", path = "" } = input;
  if (channel === "skin" || piece === "skin") return "skin";
  if (channel === "dreads" || piece === "dreads") return "dreads";
  if (channel === "outfit" || piece === "fishnet") return "cloth";
  if (channel === "biomask" || piece === "biomask") return "biomask";
  if (piece === "gauntlet" || /gauntlet|wristcomp/.test(path)) return "gauntlet";
  if (piece === "caster" || bone.startsWith("caster")) {
    return /Cannon|Barrel|Muzzle/.test(bone) ? "caster" : "caster-support";
  }
  if (/wrist-cannon|energy-rifle/.test(path)) return "energy-weapon";
  if (/smart-disc|motion-sensor|audio-decoy/.test(path)) return "device";
  if (piece === "wristblades" || piece === "weapons" || /\/weapons\/|wristblade|combistick|shuriken/.test(path)) return "blade";
  if (piece === "gear") return "armor";
  if (piece === "trophies") return "trophy";
  if (channel === "armor" || piece) return "armor";
  if (/trophy|skull|spine/.test(path)) return "trophy";
  return "skin";
}

export function userHunterSlotVisionV269(slot: string): HunterVisionPartV269 {
  if (slot === "mask") return "biomask";
  if (slot === "dreads" || slot === "facial-tendrils") return "dreads";
  if (slot === "gauntlet-front") return "gauntlet";
  if (slot === "gauntlet-back") return "blade";
  if (slot === "trophies" || slot === "held-trophy") return "trophy";
  if (/clothing|loincloth|cape|neck-wrap|face-cover/.test(slot)) return "cloth";
  if (/armor|greave|knee|shoulder|glove|shield|chest|belt|head-crown/.test(slot)) return "armor";
  if (slot === "backpack" || slot === "cables") return "device";
  return "skin";
}

const contexts = new WeakMap<CanvasRenderingContext2D, HunterVisionSignalsV269>();
export function withHunterVisionSignalsV269<T>(context: CanvasRenderingContext2D,
  signals: HunterVisionSignalsV269, paint: () => T): T {
  if (currentCanvasVision(context) === "normal") return paint();
  const owner = unwrapVisionCanvasContext(context), previous = contexts.get(owner);
  contexts.set(owner, signals);
  try { return paint(); } finally { if (previous) contexts.set(owner, previous); else contexts.delete(owner); }
}
export function withHunterVisionPartV269<T>(context: CanvasRenderingContext2D,
  part: HunterVisionPartV269, paint: () => T): T {
  if (currentCanvasVision(context) === "normal") return paint();
  return withVisionSignature(context, hunterPartVisionV269(part, contexts.get(unwrapVisionCanvasContext(context))), paint);
}
