import type { FpsGripRoleV1 } from "./fpsGripProfilesV1";
import { FPS_GRIP_HAND_ART_V1 } from "./fpsGripHandArtRegistrationsV1";

/** Closed original-art registry for the new first-person arm rig.
 * No image path or cosmetic choice grants gameplay equipment.
 */
export type FpsHandFamilyV1 = "classic" | "avp" | "feral";
export type FpsHandSideV1 = "left" | "right";
export type FpsHandPoseV1 = "grip" | "open" | "fist" | "pinch";
export type FpsHandUvV1 = readonly [number, number];

export interface FpsHandBladeSlotV1 {
  readonly mouth: readonly [FpsHandUvV1, FpsHandUvV1];
  readonly back: FpsHandUvV1;
}

export interface FpsHandArtV1 {
  readonly family: FpsHandFamilyV1;
  readonly side: FpsHandSideV1;
  readonly pose: FpsHandPoseV1;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  /** Source pixels: x, y, width, height. All UV metadata is local to this crop. */
  readonly crop: readonly [number, number, number, number];
  readonly grip: FpsHandUvV1;
  readonly wrist: FpsHandUvV1;
  /** Extremes of the complete visible source-edge forearm cut, to place wholly
   * outside the viewport. A long arm may leave through adjacent crop edges. */
  readonly exit: readonly [FpsHandUvV1, FpsHandUvV1];
  /** Actual visible corner between adjacent source-edge cuts. Test it with
   * exit after every transform; the endpoint chord alone omits this vertex. */
  readonly cutCorners?: readonly FpsHandUvV1[];
  /** Redraw the same source cell above a held object, never a separate hand. */
  readonly foregroundPolygons?: readonly (readonly FpsHandUvV1[])[];
  readonly bladeSlots?: readonly FpsHandBladeSlotV1[];
  /** A control fingertip is not the palm anchor used to fit the forearm. */
  readonly interactionTip?: FpsHandUvV1;
  /** Working handle corridor; the palm may be opaque beneath the weapon. */
  readonly gripChannel?: {readonly axis:readonly[FpsHandUvV1,FpsHandUvV1];readonly widthPx:number;readonly uncertaintyPx:number};
  /** Opaque witness inside the folded knuckle mass, only for the true fist pose. */
  readonly fistCore?: FpsHandUvV1;
  readonly status: "generated-unvalidated";
  readonly depiction: "original-study-not-certified-1to1";
}

type Pixels = readonly [number, number];
interface PixelArm {
  side: FpsHandSideV1;
  pose: FpsHandPoseV1;
  crop: readonly [number, number, number, number];
  grip: Pixels;
  wrist: Pixels;
  exit: readonly [Pixels, Pixels];
  foreground?: readonly (readonly Pixels[])[];
}

const arm = (
  side: FpsHandSideV1, pose: FpsHandPoseV1, y: number, height: number,
  grip: Pixels, wrist: Pixels, exit: readonly [Pixels, Pixels],
  foreground?: readonly (readonly Pixels[])[],
): PixelArm => ({ side, pose, crop: [side === "left" ? 0 : 512, y, 512, height], grip, wrist, exit, foreground });

// Native pixel measurements on the untouched ImageGen sources. The grip-pose
// recess is shaded palm, so only the folded fingers/thumb redraw over a handle.
// Pinch has an actual alpha opening. Mounted devices render above the sober cuff.
// These base arms do not contain a blade housing: bladeSlots intentionally absent.
const PIXEL_ARMS: Readonly<Record<FpsHandFamilyV1, readonly PixelArm[]>> = {
  classic: [
    arm("left", "grip", 0, 383, [368, 87], [253, 168], [[80, 381], [251, 381]], [
      [[223, 27], [375, 22], [392, 70], [343, 78], [222, 113]],
      [[354, 96], [407, 88], [411, 118], [365, 143], [333, 139]],
    ]),
    arm("right", "grip", 0, 383, [655, 88], [771, 168], [[767, 381], [941, 381]], [
      [[632, 23], [799, 25], [803, 113], [679, 78], [631, 70]],
      [[617, 90], [670, 97], [690, 139], [657, 143], [613, 118]],
    ]),
    arm("left", "open", 383, 385, [289, 510], [247, 580], [[99, 765], [257, 765]]),
    arm("right", "open", 383, 385, [736, 511], [774, 579], [[763, 765], [924, 765]]),
    arm("left", "fist", 768, 383, [301, 835], [250, 929], [[80, 1148], [257, 1148]]),
    arm("right", "fist", 768, 383, [722, 835], [775, 931], [[766, 1148], [942, 1148]]),
    arm("left", "pinch", 1151, 385, [347, 1207], [251, 1328], [[80, 1534], [255, 1534]], [
      [[206, 1172], [396, 1159], [405, 1241], [327, 1309], [208, 1273]],
    ]),
    arm("right", "pinch", 1151, 385, [672, 1207], [775, 1328], [[770, 1534], [945, 1534]], [
      [[625, 1159], [817, 1172], [815, 1273], [697, 1309], [617, 1241]],
    ]),
  ],
  avp: [
    arm("left", "grip", 0, 383, [366, 84], [252, 166], [[72, 380], [251, 380]], [
      [[213, 18], [373, 13], [390, 68], [343, 75], [214, 109]],
      [[352, 94], [403, 85], [409, 117], [361, 140], [330, 136]],
    ]),
    arm("right", "grip", 0, 383, [652, 85], [770, 168], [[768, 380], [949, 380]], [
      [[628, 14], [802, 18], [808, 109], [679, 75], [630, 67]],
      [[611, 86], [665, 95], [690, 136], [657, 140], [608, 117]],
    ]),
    arm("left", "open", 383, 385, [288, 515], [247, 579], [[74, 765], [253, 765]]),
    arm("right", "open", 383, 385, [738, 515], [776, 579], [[766, 765], [946, 765]]),
    arm("left", "fist", 768, 383, [300, 829], [252, 927], [[69, 1148], [251, 1148]]),
    arm("right", "fist", 768, 383, [721, 832], [774, 929], [[769, 1148], [955, 1148]]),
    arm("left", "pinch", 1151, 385, [353, 1206], [248, 1326], [[68, 1531], [251, 1531]], [
      [[204, 1160], [411, 1152], [414, 1237], [325, 1306], [203, 1269]],
    ]),
    arm("right", "pinch", 1151, 385, [667, 1205], [776, 1326], [[770, 1531], [956, 1531]], [
      [[619, 1153], [819, 1161], [822, 1271], [698, 1307], [615, 1237]],
    ]),
  ],
  feral: [
    arm("left", "grip", 0, 384, [358, 84], [248, 163], [[86, 369], [237, 369]], [
      [[207, 22], [366, 15], [383, 68], [336, 75], [208, 108]],
      [[345, 95], [393, 86], [402, 116], [355, 140], [323, 135]],
    ]),
    arm("right", "grip", 0, 384, [663, 85], [776, 162], [[788, 369], [939, 369]], [
      [[640, 15], [809, 22], [813, 108], [684, 75], [637, 68]],
      [[620, 86], [674, 95], [699, 135], [668, 140], [619, 116]],
    ]),
    arm("left", "open", 384, 384, [284, 520], [248, 587], [[90, 752], [240, 752]]),
    arm("right", "open", 384, 384, [741, 521], [777, 587], [[785, 752], [933, 752]]),
    arm("left", "fist", 768, 384, [289, 835], [246, 936], [[88, 1136], [240, 1136]]),
    arm("right", "fist", 768, 384, [734, 836], [779, 938], [[785, 1136], [937, 1136]]),
    arm("left", "pinch", 1152, 384, [344, 1209], [247, 1331], [[92, 1520], [248, 1520]], [
      [[195, 1173], [394, 1163], [402, 1240], [324, 1310], [196, 1274]],
    ]),
    arm("right", "pinch", 1152, 384, [676, 1209], [780, 1331], [[780, 1520], [934, 1520]], [
      [[630, 1163], [828, 1173], [831, 1274], [703, 1310], [624, 1240]],
    ]),
  ],
};

function normalized(p: Pixels, crop: PixelArm["crop"]): FpsHandUvV1 {
  return [(p[0] - crop[0]) / crop[2], (p[1] - crop[1]) / crop[3]];
}

export const FPS_HAND_ART_V1: readonly FpsHandArtV1[] = Object.entries(PIXEL_ARMS).flatMap(([family, arms]) => arms.map((spec) => ({
  family: family as FpsHandFamilyV1,
  side: spec.side,
  pose: spec.pose,
  src: `/game/assets/fps/hands-v1/${family}-arms.png`,
  width: 1024,
  height: 1536,
  crop: spec.crop,
  grip: normalized(spec.grip, spec.crop),
  wrist: normalized(spec.wrist, spec.crop),
  exit: [normalized(spec.exit[0], spec.crop), normalized(spec.exit[1], spec.crop)] as const,
  ...(spec.foreground ? { foregroundPolygons: spec.foreground.map((poly) => poly.map((p) => normalized(p, spec.crop))) } : {}),
  ...(spec.pose === "fist" ? { fistCore: normalized(spec.grip, spec.crop) } : {}),
  status: "generated-unvalidated" as const,
  depiction: "original-study-not-certified-1to1" as const,
})));

export function fpsHandArtV1(
  family: FpsHandFamilyV1,
  side: FpsHandSideV1,
  pose: FpsHandPoseV1,
): FpsHandArtV1 | null {
  return FPS_HAND_ART_V1.find((entry) => entry.family === family && entry.side === side && entry.pose === pose) ?? null;
}

export function fpsHandArtPathsV1(family?: FpsHandFamilyV1): readonly string[] {
  return [...new Set(FPS_HAND_ART_V1.filter((entry) => !family || entry.family === family).map((entry) => entry.src))];
}

/** Weapon-contact art is a separate registry. A legacy grip fallback is never
 * reported as a newly authored pistol/shaft/disc pose.
 */
export interface FpsGripHandArtV1 extends FpsHandArtV1 {
  readonly role: FpsGripRoleV1;
  readonly sourceCellId: string;
  readonly sourceSha256: string;
  /** Optional exact-profile binding; unbound cells can serve the measured role. */
  readonly profileIds?: readonly string[];
}
export function fpsGripHandArtV1(family: FpsHandFamilyV1, side: FpsHandSideV1,
  role: FpsGripRoleV1, profileId?: string): FpsGripHandArtV1 | null {
  const entries = FPS_GRIP_HAND_ART_V1.filter(entry => entry.family === family && entry.side === side && entry.role === role);
  return entries.find(entry => profileId !== undefined && entry.profileIds?.includes(profileId)) ??
    entries.find(entry => !entry.profileIds?.length) ?? null;
}
export function fpsGripHandArtPathsV1(family?: FpsHandFamilyV1, roles?: readonly FpsGripRoleV1[]): readonly string[] {
  return [...new Set(FPS_GRIP_HAND_ART_V1.filter(entry => (!family || entry.family === family) &&
    (!roles || roles.includes(entry.role))).map(entry => entry.src))];
}
