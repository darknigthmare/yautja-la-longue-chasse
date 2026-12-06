/**
 * Registration of the remaining V3 armour plates on the six original bodies.
 *
 * The authored files and the skeleton do not change. These matrices are applied
 * in bind space, BEFORE the owning bone's pose, by both DOM and Canvas. The V186
 * build comparison then scales the complete assembly, including its equipment.
 *
 * Measurements: native 256 × 384 body cutouts, alpha >= 96. Torso and waist use
 * the median longest opaque row (y115..179 and y188..200). Limb sections are
 * sampled perpendicular to the existing joint axes, using the longest opaque
 * interval to exclude disconnected pixels. Their longitudinal scale stays 1.
 * Knee anchors are visual working landmarks on the outer patella, reviewed on
 * the full native body; they are not new anatomical or canonical measurements.
 */
import type { HunterBodyMorphId } from "./types";
import type { AffineMatrix } from "./hunterRig";

interface Section { readonly center: number; readonly width: number }
interface NativeEquipmentMeasurements {
  readonly torso: Section;
  readonly waist: Section;
  readonly thigh: Section;
  readonly forearm: Section;
  readonly knee: { readonly x: number; readonly y: number };
}

export const HUNTER_NATIVE_EQUIPMENT_MEASUREMENTS: Readonly<Record<HunterBodyMorphId, NativeEquipmentMeasurements>> = {
  classic: { torso: { center: 127.5, width: 58 }, waist: { center: 131, width: 70 },
    thigh: { center: -9.25, width: 33.875 }, forearm: { center: 1.25, width: 15.5 }, knee: { x: 191, y: 260.5 } },
  elder: { torso: { center: 127, width: 61 }, waist: { center: 128, width: 72 },
    thigh: { center: -8.5, width: 38.25 }, forearm: { center: .75, width: 19 }, knee: { x: 187, y: 260 } },
  super: { torso: { center: 127, width: 68 }, waist: { center: 127.5, width: 77 },
    thigh: { center: -9.875, width: 42.25 }, forearm: { center: -1.5, width: 23.5 }, knee: { x: 190, y: 261.5 } },
  feral: { torso: { center: 125.5, width: 60 }, waist: { center: 129, width: 76 },
    thigh: { center: -11.4375, width: 34.125 }, forearm: { center: -3.25, width: 16.75 }, knee: { x: 187, y: 252.5 } },
  huntress: { torso: { center: 126.5, width: 57 }, waist: { center: 130, width: 72 },
    thigh: { center: -9.6875, width: 34.375 }, forearm: { center: -.25, width: 17.75 }, knee: { x: 186, y: 255 } },
  young: { torso: { center: 127, width: 58 }, waist: { center: 129.5, width: 73 },
    thigh: { center: -11.125, width: 34.5 }, forearm: { center: -1.5, width: 16.75 }, knee: { x: 187, y: 254.5 } },
};

const IDENTITY: AffineMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const KNEE_PLATE_ANCHOR = { x: 174, y: 262 };

function horizontalFit(source: Section, target: Section): AffineMatrix {
  const scale = target.width / source.width;
  return { ...IDENTITY, a: scale, e: target.center - source.center * scale };
}

/** Preserve length and direction; only the cuff's thickness and seating change. */
function limbFit(source: Section, target: Section, x: number, y: number, dx: number, dy: number): AffineMatrix {
  const length = Math.hypot(dx, dy), nx = -dy / length, ny = dx / length;
  const scale = target.width / source.width;
  const a = 1 + (scale - 1) * nx * nx, b = (scale - 1) * nx * ny;
  const d = 1 + (scale - 1) * ny * ny;
  const shift = target.center - source.center * scale;
  return { a, b, c: b, d, e: x - a * x - b * y + nx * shift,
    f: y - b * x - d * y + ny * shift };
}

export type HunterNativePlateSlot = "chest" | "belt" | "thigh" | "knee" | "bracer";

/** Shoulder, greaves, biomasks and weapons retain their existing shared fits. */
export function hunterNativeEquipmentMatrix(morphId: HunterBodyMorphId, plateId: string): AffineMatrix | undefined {
  const source = HUNTER_NATIVE_EQUIPMENT_MEASUREMENTS.classic;
  const target = HUNTER_NATIVE_EQUIPMENT_MEASUREMENTS[morphId];
  const slot = plateId.startsWith("chest-") ? "chest" : plateId;
  switch (slot) {
    case "chest": return horizontalFit(source.torso, target.torso);
    case "belt": return horizontalFit(source.waist, target.waist);
    case "thigh": return limbFit(source.thigh, target.thigh, 153, 221, 16, 62);
    case "bracer": return limbFit(source.forearm, target.forearm, 185, 161, 27, 55);
    case "knee": return { ...IDENTITY, e: target.knee.x - KNEE_PLATE_ANCHOR.x, f: target.knee.y - KNEE_PLATE_ANCHOR.y };
    default: return undefined;
  }
}
