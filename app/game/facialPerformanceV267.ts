import type { HunterBodyMorphId } from "./types";

/**
 * Cosmetic-only V267 facial performance. All channels are local to the existing
 * head-bone rectangle; no collision, equipment slot or save identifier changes.
 * The four source heads are NOT interchangeable silhouettes.
 */
export type YautjaFaceFamilyV267 = "classic" | "elder" | "super" | "feral";
export type YautjaFaceCueV267 = "idle" | "observe" | "click" | "growl" | "roar" | "pain" | "blink";
export const YAUTJA_FACE_FAMILIES_V267: readonly YautjaFaceFamilyV267[] = ["classic", "elder", "super", "feral"];
export const YAUTJA_FACE_CUES_V267: readonly YautjaFaceCueV267[] = ["idle", "observe", "click", "growl", "roar", "pain", "blink"];

/** Normalized anchors within the cropped head, not within the 256x384 rig. */
export const YAUTJA_FACE_REGISTRATION_V267 = {
  classic: { forehead: [0.50, 0.21], leftEye: [0.35, 0.41], rightEye: [0.64, 0.41],
    upperLeft: [0.32, 0.53], upperRight: [0.67, 0.53], lowerLeft: [0.27, 0.66],
    lowerRight: [0.73, 0.66], mouth: [0.50, 0.65], spread: 1 },
  elder: { forehead: [0.50, 0.22], leftEye: [0.34, 0.41], rightEye: [0.65, 0.41],
    upperLeft: [0.32, 0.55], upperRight: [0.68, 0.55], lowerLeft: [0.28, 0.67],
    lowerRight: [0.72, 0.67], mouth: [0.50, 0.67], spread: 0.84 },
  super: { forehead: [0.50, 0.20], leftEye: [0.33, 0.40], rightEye: [0.66, 0.40],
    upperLeft: [0.30, 0.53], upperRight: [0.70, 0.53], lowerLeft: [0.26, 0.65],
    lowerRight: [0.74, 0.65], mouth: [0.50, 0.65], spread: 1.17 },
  feral: { forehead: [0.50, 0.19], leftEye: [0.34, 0.39], rightEye: [0.64, 0.39],
    upperLeft: [0.32, 0.54], upperRight: [0.68, 0.54], lowerLeft: [0.29, 0.68],
    lowerRight: [0.70, 0.68], mouth: [0.50, 0.69], spread: 0.91 },
} as const;

export const YAUTJA_FACE_DURATIONS_V267 = {
  idle: 0, observe: 1.2, click: 0.48, growl: 1.05, roar: 1.48, pain: 0.62, blink: 0.22,
} as const;

export interface YautjaFaceSampleV267 {
  family: YautjaFaceFamilyV267;
  cue: YautjaFaceCueV267;
  /** 0..1. Separate eyelids; spontaneous blinking is kept subtle. */
  leftBlink: number; rightBlink: number;
  browLift: number; upperFaceTension: number;
  jawOpen: number; throatCompression: number;
  /** Radians, around four registered independent mandibular pivots. */
  mandibles: { upperLeft: number; upperRight: number; lowerLeft: number; lowerRight: number };
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
const smoothstep = (value: number) => { const x = clamp01(value); return x * x * (3 - 2 * x); };

export function yautjaFaceFamilyV267(morph: HunterBodyMorphId | YautjaFaceFamilyV267): YautjaFaceFamilyV267 {
  if (morph === "elder" || morph === "super" || morph === "feral") return morph;
  return "classic";
}

function spontaneousBlink(now: number): number {
  const phase = ((now % 4.7) + 4.7) % 4.7;
  if (phase > 0.18) return 0;
  const u = phase / 0.18;
  return Math.sin(Math.PI * u) ** 2;
}

export function sampleYautjaFaceV267(args: {
  morph: HunterBodyMorphId | YautjaFaceFamilyV267;
  cue?: YautjaFaceCueV267;
  cueAt?: number;
  now: number;
  maskWorn?: boolean;
  reduceMotion?: boolean;
}): YautjaFaceSampleV267 {
  const family = yautjaFaceFamilyV267(args.morph);
  const cue = args.cue ?? "idle";
  const now = Number.isFinite(args.now) ? args.now : 0;
  const elapsed = Math.max(0, now - (args.cueAt ?? now));
  const duration = YAUTJA_FACE_DURATIONS_V267[cue];
  const active = cue !== "idle" && elapsed < duration;
  const u = duration > 0 ? clamp01(elapsed / duration) : 0;
  const envelope = active ? Math.sin(Math.PI * u) ** 0.66 : 0;
  const speech = cue === "click" ? envelope * (0.66 + 0.34 * Math.cos(elapsed * 55)) : envelope;
  const quietBlink = args.reduceMotion ? 0 : spontaneousBlink(now);
  const deliberateBlink = cue === "blink" ? smoothstep(u * 3) * (1 - smoothstep((u - .55) * 3)) : 0;
  const blink = clamp01(Math.max(quietBlink, deliberateBlink));
  const growl = cue === "growl" ? speech * .62 : 0;
  const roar = cue === "roar" ? speech : 0;
  const pain = cue === "pain" ? envelope * .52 : 0;
  const click = cue === "click" ? speech * .33 : 0;
  const spread = YAUTJA_FACE_REGISTRATION_V267[family].spread;
  const jawOpen = args.maskWorn ? 0 : clamp01(growl + roar + pain + click);
  const tension = cue === "observe" ? envelope * .24 : clamp01(growl * .36 + roar * .92 + pain * .75);
  const amplitude = jawOpen * spread;
  return {
    family, cue,
    leftBlink: clamp01(blink + (pain * .17)),
    rightBlink: clamp01(blink + (pain * .2)),
    browLift: cue === "observe" ? envelope * .08 : -tension * .15,
    upperFaceTension: tension,
    jawOpen, throatCompression: jawOpen * .52,
    mandibles: {
      upperLeft: -0.17 * amplitude, upperRight: 0.17 * amplitude,
      lowerLeft: 0.29 * amplitude, lowerRight: -0.29 * amplitude,
    },
  };
}

/** The authored crop stays the source of truth; these four motions never alter the root rig. */
export function yautjaMandibleTransformsV267(sample: YautjaFaceSampleV267) {
  const anchors = YAUTJA_FACE_REGISTRATION_V267[sample.family];
  return (["upperLeft", "upperRight", "lowerLeft", "lowerRight"] as const).map(part => ({
    part, pivot: anchors[part], radians: sample.mandibles[part],
  }));
}
