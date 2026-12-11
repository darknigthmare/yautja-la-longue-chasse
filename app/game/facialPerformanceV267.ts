import type { HunterBodyMorphId, HunterFaceMandiblesIdV180, HunterFaceTusksIdV264 } from "./types";
import distinctHeadRegistrationV1 from "./data/hunterHeadDistinctRegistrationV1.json" with { type: "json" };

/** Seconds, radians and source-crop coordinates. Cosmetic state never changes the rig root. */
export type YautjaFaceFamilyV267 = "classic" | "elder" | "super" | "feral" | "young" | "huntress";
export type YautjaFaceCueV267 = "idle" | "observe" | "click" | "growl" | "roar" | "pain" | "blink";
export const YAUTJA_FACE_FAMILIES_V267: readonly YautjaFaceFamilyV267[] = ["classic", "elder", "super", "feral", "young", "huntress"];
export const YAUTJA_FACE_CUES_V267: readonly YautjaFaceCueV267[] = ["idle", "observe", "click", "growl", "roar", "pain", "blink"];

/** Native three-quarter source registrations; these are not frontal heads.
 * The four original V267 anchors remain intact. Young/Huntress use their own
 * generated source landmarks, with provenance in the adjacent registration file. */
export const YAUTJA_FACE_REGISTRATION_V267 = {
  classic: { forehead: [.66, .40], leftEye: [.596, .506], rightEye: [.785, .522], upperLeft: [.566, .604], upperRight: [.822, .605], lowerLeft: [.558, .720], lowerRight: [.835, .729], mouth: [.711, .665], spread: 1 },
  elder: { forehead: [.66, .40], leftEye: [.607, .511], rightEye: [.783, .527], upperLeft: [.584, .601], upperRight: [.824, .603], lowerLeft: [.584, .728], lowerRight: [.833, .733], mouth: [.719, .673], spread: .84 },
  super: { forehead: [.62, .35], leftEye: [.532, .474], rightEye: [.758, .473], upperLeft: [.462, .536], upperRight: [.848, .540], lowerLeft: [.474, .752], lowerRight: [.865, .751], mouth: [.663, .650], spread: 1.17 },
  feral: { forehead: [.66, .32], leftEye: [.589, .461], rightEye: [.839, .464], upperLeft: [.578, .565], upperRight: [.863, .565], lowerLeft: [.637, .733], lowerRight: [.861, .730], mouth: [.746, .662], spread: .91 },
  young: distinctHeadRegistrationV1.young.registration,
  huntress: distinctHeadRegistrationV1.huntress.registration,
} as const;

/** Authored timing, not a claim of frame-exact reproduction of a film shot. */
export const YAUTJA_FACE_DURATIONS_V267 = { idle: 0, observe: 4.2, click: 1.1, growl: 1.6, roar: 2.1, pain: .75, blink: .24 } as const;
export interface YautjaFaceRegistrationV264 {
  readonly forehead: readonly number[]; readonly leftEye: readonly number[]; readonly rightEye: readonly number[];
  readonly upperLeft: readonly number[]; readonly upperRight: readonly number[];
  readonly lowerLeft: readonly number[]; readonly lowerRight: readonly number[];
  readonly mouth: readonly number[]; readonly spread: number;
}
export interface YautjaFaceSampleV267 {
  family: YautjaFaceFamilyV267; cue: YautjaFaceCueV267;
  leftBlink: number; rightBlink: number; browLift: number; upperFaceTension: number;
  jawOpen: number; throatCompression: number;
  gazeX: number; gazeY: number;
  mandibles: { upperLeft: number; upperRight: number; lowerLeft: number; lowerRight: number };
  /** Registration belongs to the selected bitmap, independently of the native body rig. */
  registration?: YautjaFaceRegistrationV264;
  anatomy?: { mandibles?: HunterFaceMandiblesIdV180; tusks?: HunterFaceTusksIdV264 };
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const pulse = (t: number, attack: number, release: number, duration: number) => smooth(t / attack) * (1 - smooth((t - (duration - release)) / release));
export function yautjaFaceFamilyV267(morph: HunterBodyMorphId | YautjaFaceFamilyV267): YautjaFaceFamilyV267 {
  return morph === "elder" || morph === "super" || morph === "feral" || morph === "young" || morph === "huntress" ? morph : "classic";
}
function spontaneousBlink(now: number): number {
  const phase = ((now % 4.7) + 4.7) % 4.7;
  return phase < .18 ? Math.sin(Math.PI * phase / .18) ** 2 : 0;
}
export function sampleYautjaFaceV267(args: {
  morph: HunterBodyMorphId | YautjaFaceFamilyV267; cue?: YautjaFaceCueV267; cueAt?: number; now: number;
  /** Closed opaque mask only. Feral bone masks leave the lower face free. */
  maskWorn?: boolean; reduceMotion?: boolean;
}): YautjaFaceSampleV267 {
  const family = yautjaFaceFamilyV267(args.morph), cue = args.cue ?? "idle";
  const now = Number.isFinite(args.now) ? args.now : 0;
  const at = Number.isFinite(args.cueAt) ? args.cueAt! : now;
  const age = now - at, duration = YAUTJA_FACE_DURATIONS_V267[cue];
  const active = cue !== "idle" && age >= 0 && age < duration;
  const envelope = active ? pulse(age, Math.min(.25, duration * .23), Math.min(.52, duration * .35), duration) : 0;
  // Four asymmetrical articulations follow the same voiced envelope without moving as one jaw.
  const clickPulse = cue === "click" ? envelope * (.23 + .77 * Math.max(0, Math.sin(age * 37 + .3)) ** 4) : 0;
  const roar = cue === "roar" ? envelope : 0;
  const growl = cue === "growl" ? envelope * (.48 + .08 * Math.sin(age * 27)) : 0;
  const pain = cue === "pain" ? envelope * .68 : 0;
  const jawOpen = args.maskWorn ? 0 : clamp01(growl + roar + pain + clickPulse * .38);
  const tension = clamp01(growl * .5 + roar * .92 + pain * .8 + (cue === "observe" ? envelope * .18 : 0));
  const blink = Math.max(args.reduceMotion ? 0 : spontaneousBlink(now), cue === "blink" ? envelope : 0);
  const amount = jawOpen * YAUTJA_FACE_REGISTRATION_V267[family].spread;
  const asymmetry = active ? Math.sin(age * 8) * .09 : 0;
  const gaze = cue === "observe" && active ? envelope : 0;
  return {
    family, cue, leftBlink: clamp01(blink + pain * .24), rightBlink: clamp01(blink + pain * .19),
    browLift: cue === "observe" ? envelope * .15 : -tension * .14,
    upperFaceTension: tension, jawOpen, throatCompression: jawOpen * .52,
    gazeX: gaze * Math.sin(age * 1.7) * .8, gazeY: gaze * Math.sin(age * .8) * .3,
    mandibles: { upperLeft: -.21 * amount * (1 + asymmetry), upperRight: .19 * amount * (1 - asymmetry),
      lowerLeft: .30 * amount * (1 - asymmetry), lowerRight: -.27 * amount * (1 + asymmetry) },
  };
}
export function yautjaMandibleTransformsV267(sample: YautjaFaceSampleV267) {
  const anchors = sample.registration ?? YAUTJA_FACE_REGISTRATION_V267[sample.family];
  return (["upperLeft", "upperRight", "lowerLeft", "lowerRight"] as const).map(part => ({ part, pivot: anchors[part], radians: sample.mandibles[part] }));
}

/** Smooth displacement field used by Canvas and by mesh QA; no disconnected cut-out islands. */
export function deformYautjaFacePointV267(x: number, y: number, sample: YautjaFaceSampleV267): { x: number; y: number } {
  const reg = sample.registration ?? YAUTJA_FACE_REGISTRATION_V267[sample.family];
  // Compose a static anatomical warp before expression. Adding both fields
  // displaced the same edge twice and could fold a long tusk during a roar.
  if (sample.anatomy) {
    const shape = deformYautjaAnatomyPointV264(x, y, sample.anatomy, reg);
    return deformYautjaFacePointV267(shape.x, shape.y, { ...sample, anatomy: undefined });
  }
  let dx = 0, dy = 0;
  const weight = (cx: number, cy: number, rx: number, ry: number) => {
    const r = Math.hypot((x - cx) / rx, (y - cy) / ry);
    return r < 1 ? (1 - r * r) ** 2 : 0;
  };
  for (const part of ["upperLeft", "upperRight", "lowerLeft", "lowerRight"] as const) {
    const p = reg[part], upper = part.startsWith("upper"), left = part.endsWith("Left");
    const cx = p[0] + (left ? -.012 : .012), cy = p[1] + (upper ? .026 : .055);
    const w = weight(cx, cy, upper ? .105 : .095, upper ? .092 : .13);
    const a = sample.mandibles[part], px = x - p[0], py = y - p[1];
    dx += w * (px * Math.cos(a) - py * Math.sin(a) - px + (left ? -.024 : .024) * sample.jawOpen);
    dy += w * (px * Math.sin(a) + py * Math.cos(a) - py + (upper ? -.008 : .022) * sample.jawOpen);
  }
  const jaw = weight(reg.mouth[0], reg.mouth[1] + .075, .13, .14);
  dy += jaw * sample.jawOpen * .032;
  // Reuse the registered lower-mouth field for soft compression, without a new anatomical anchor.
  dx += (reg.mouth[0] - x) * sample.throatCompression * .10 * jaw;
  for (const [eye, blink] of [[reg.leftEye, sample.leftBlink], [reg.rightEye, sample.rightBlink]] as const) {
    const w = weight(eye[0], eye[1], .072, .065);
    dy += (eye[1] - y) * blink * .86 * w;
    dx += sample.gazeX * .004 * w;
    dy += sample.gazeY * .003 * w;
    const brow = weight(eye[0] - .015, eye[1] - .055, .105, .055);
    dy -= sample.browLift * .07 * brow;
    dx += sample.upperFaceTension * .006 * brow;
  }
  const forehead = weight(reg.forehead[0], reg.forehead[1], .19, .12);
  dy += sample.upperFaceTension * .009 * forehead;
  return { x: x + dx, y: y + dy };
}

/** Reuse the actual painted teeth. These conservative sculpt variations keep
 * the skin connected and do not insert a generic tooth above the source. */
function deformYautjaAnatomyPointV264(x: number, y: number,
  anatomy: NonNullable<YautjaFaceSampleV267["anatomy"]>, reg: YautjaFaceRegistrationV264) {
  let dx = 0, dy = 0;
  const weight = (cx: number, cy: number, rx: number, ry: number) => {
    const r = Math.hypot((x - cx) / rx, (y - cy) / ry);
    return r < 1 ? (1 - r * r) ** 2 : 0;
  };
  for (const part of ["upperLeft", "upperRight", "lowerLeft", "lowerRight"] as const) {
    const p = reg[part], upper = part.startsWith("upper"), left = part.endsWith("Left");
    const w = weight(p[0] + (left ? -.012 : .012), p[1] + (upper ? .026 : .055), upper ? .105 : .095, upper ? .092 : .13);
    if (anatomy.mandibles === "asymmetric" && left) { dx -= w * .018; dy += w * (upper ? -.012 : .024); }
    const tusks = anatomy.tusks ?? (anatomy.mandibles === "broken-tusk" ? "broken-left" : "natural");
    const tip = weight(p[0] + (left ? .018 : -.018), p[1] + (upper ? .035 : -.025), .055, .075);
    if (tusks === "long") { dy += tip * (upper ? .014 : -.018); dx += tip * (left ? .006 : -.006); }
    if (tusks === "hooked") { dx += tip * (left ? .014 : -.014); dy += tip * (upper ? .010 : -.014); }
    if (!upper && (tusks === "broken-left" && left || tusks === "broken-right" && !left)) dy += tip * .024;
  }
  return { x: x + dx, y: y + dy };
}
