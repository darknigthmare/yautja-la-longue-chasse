import { invertAffine, multiplyAffine, relativeBoneMatrix, solveHunterRig, transformPoint,
  type AffineMatrix, type HunterRigFrame, type RigPoint } from "./hunterRig";
import { FERAL_MEDICAL_V257 as spec, feralMedicalHandV257, feralMedicalSelectedV257, feralMedicalSourceV257,
  type FeralMedicalUseV257 } from "./hunterFeralMedicalV257";
import { userHunterVariantLayers, type UserHunterLayer } from "./userHunterVariants";
import type { MountedGripHandSelection } from "./mountedGripHands";
import type { ProducedArsenalAsset } from "./producedArsenal";
import type { HunterAppearance } from "./types";

const BIND = solveHunterRig({ pose: "idle", phase: 0, facing: 1 });
const ARM = ["armFrontUpper", "armFrontLower", "handFront"] as const;
const finite = (matrix: AffineMatrix) => Object.values(matrix).every(Number.isFinite) && Math.abs(matrix.a * matrix.d - matrix.b * matrix.c) > 1e-10;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const angle = (m: AffineMatrix) => Math.atan2(m.b, m.a);
const shortest = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));

export interface FeralMedicalAssemblyV257 {
  readonly visual: ProducedArsenalAsset;
  readonly hand: MountedGripHandSelection;
  readonly handLayer: UserHunterLayer | null;
  readonly toolMatrix: AffineMatrix;
  readonly handMatrix: AffineMatrix;
  readonly contact: RigPoint;
  readonly application: RigPoint;
  readonly target: RigPoint;
  readonly visibility: number;
  readonly reach: number;
}

function handLayer(appearance: HunterAppearance, frame: HunterRigFrame, hand: MountedGripHandSelection): UserHunterLayer | null {
  if (!hand.asset.sourcePartId) return null;
  const layer = userHunterVariantLayers(appearance, frame).find(item => item.part.id === hand.asset.sourcePartId);
  return layer ? { ...layer, part: { ...layer.part, placement: hand.asset.placement } } : null;
}
function handMatrix(appearance: HunterAppearance, frame: HunterRigFrame, hand: MountedGripHandSelection): AffineMatrix | null {
  return hand.asset.sourcePartId ? handLayer(appearance, frame, hand)?.matrix ?? null : relativeBoneMatrix(frame, BIND, "handFront");
}
function sourceContact(hand: MountedGripHandSelection): RigPoint {
  const a = hand.asset;
  return { x: a.placement.x + a.contactSource.x * a.placement.width / a.width,
    y: a.placement.y + a.contactSource.y * a.placement.height / a.height };
}
function localGrip(appearance: HunterAppearance, frame: HunterRigFrame, hand: MountedGripHandSelection): RigPoint | null {
  const matrix = handMatrix(appearance, frame, hand);
  return matrix && finite(frame.bones.handFront) ? transformPoint(invertAffine(frame.bones.handFront), transformPoint(matrix, sourceContact(hand))) : null;
}

/** Rotate only the three front-arm joints of the actual Medicomp frame. The
 * crouch, rear kit grip, feet, pain, face and retarget marker remain intact. */
export function poseFeralMedicalV257(appearance: HunterAppearance, frame: HunterRigFrame,
  use: FeralMedicalUseV257 | null): FeralMedicalAssemblyV257 | null {
  if (!use || !feralMedicalSelectedV257(appearance) || frame.pose !== "idle" ||
    ![use.progress, use.reach, use.visibility].every(Number.isFinite) || use.progress < 0 || use.progress > 1 ||
    use.reach < 0 || use.reach > 1 || use.visibility <= 0 || use.visibility > 1 || !finite(frame.bones.torso)) return null;
  const hand = feralMedicalHandV257(appearance), visual = feralMedicalSourceV257();
  if (!hand || !visual || ARM.some(bone => !finite(frame.localMatrices[bone]))) return null;
  const grip = localGrip(appearance, frame, hand);
  if (!grip) return null;
  const shoulder = frame.localMatrices.armFrontUpper, first = frame.localMatrices.armFrontLower, second = frame.localMatrices.handFront;
  const a = Math.hypot(first.e, first.f), b = Math.hypot(second.e, second.f);
  if (!(a > 0 && b > 0)) return null;
  const sourceScale = spec.mount.heightRig / spec.source.opaqueBounds.height * b /
    Math.hypot(BIND.localMatrices.handFront.e, BIND.localMatrices.handFront.f);
  const theta = spec.mount.handAngleRadians, cos = Math.cos(theta), sin = Math.sin(theta);
  const targetLocal = { x: shoulder.e * spec.mount.torsoTargetFromShoulder.xRatio,
    y: shoulder.f * spec.mount.torsoTargetFromShoulder.yRatio };
  // The tool stays upright relative to the torso at full contact. Its exact
  // source application edge is 173 pixels to the right of the silver grip rail.
  const application = { x: (spec.source.application.x - spec.source.grip.x) * sourceScale,
    y: (spec.source.application.y - spec.source.grip.y) * sourceScale };
  const wrist = { x: targetLocal.x - cos * grip.x + sin * grip.y - application.x,
    y: targetLocal.y - sin * grip.x - cos * grip.y - application.y };
  const dx = wrist.x - shoulder.e, dy = wrist.y - shoulder.f, distance = Math.hypot(dx, dy);
  if (distance > a + b + 1e-7 || distance < Math.abs(a - b) - 1e-7) return null;
  const elbow = -Math.acos(clamp((distance * distance - a * a - b * b) / (2 * a * b), -1, 1));
  const upper = Math.atan2(dy, dx) - Math.atan2(b * Math.sin(elbow), a + b * Math.cos(elbow)) - Math.atan2(first.f, first.e);
  const lower = elbow + Math.atan2(first.f, first.e) - Math.atan2(second.f, second.e);
  const wanted = [upper, lower, theta - upper - lower];
  for (let index = 0; index < ARM.length; index += 1) {
    const bone = ARM[index], original = frame.localMatrices[bone];
    const rotation = angle(original) + shortest(wanted[index] - angle(original)) * use.reach;
    // No stretching, translation correction or cloned frame: retargeting is
    // already complete and its WeakMap identity must survive the render pass.
    frame.localMatrices[bone] = { ...original, a: Math.cos(rotation), b: Math.sin(rotation), c: -Math.sin(rotation), d: Math.cos(rotation) };
    frame.bones[bone] = multiplyAffine(index ? frame.bones[ARM[index - 1]] : frame.bones.torso, frame.localMatrices[bone]);
  }
  const matrix = handMatrix(appearance, frame, hand);
  if (!matrix) return null;
  const contact = transformPoint(matrix, sourceContact(hand));
  frame.anchors.handGrip = contact;
  frame.anchors.trophyCarry = contact;
  const rotation = -theta, rc = Math.cos(rotation) * sourceScale, rs = Math.sin(rotation) * sourceScale;
  const local: AffineMatrix = { a: rc, b: rs, c: -rs, d: rc,
    e: grip.x - rc * spec.source.grip.x + rs * spec.source.grip.y,
    f: grip.y - rs * spec.source.grip.x - rc * spec.source.grip.y };
  const toolMatrix = multiplyAffine(frame.bones.handFront, local);
  return { visual, hand, handLayer: handLayer(appearance, frame, hand), handMatrix: matrix, toolMatrix, contact,
    application: transformPoint(toolMatrix, spec.source.application), target: transformPoint(frame.bones.torso, targetLocal),
    visibility: use.visibility, reach: use.reach };
}

export function drawFeralMedicalToolV257(context: CanvasRenderingContext2D, assembly: FeralMedicalAssemblyV257,
  image: CanvasImageSource | null | undefined): boolean {
  if (!image) return false;
  const dimensions = image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  if ((dimensions.naturalWidth ?? dimensions.width) !== assembly.visual.width ||
    (dimensions.naturalHeight ?? dimensions.height) !== assembly.visual.height) return false;
  const m = assembly.toolMatrix;
  context.save();
  try {
    context.globalAlpha *= assembly.visibility;
    context.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    context.drawImage(image, 0, 0, assembly.visual.width, assembly.visual.height);
  } finally { context.restore(); }
  return true;
}
