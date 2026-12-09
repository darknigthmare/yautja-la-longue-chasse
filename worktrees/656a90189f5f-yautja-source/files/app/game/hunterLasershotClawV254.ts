import spec from "./data/lasershotClawV254.json";
import { invertAffine, multiplyAffine, transformPoint, type AffineMatrix, type HunterRigFrame, type HunterRigPose, type RigPoint } from "./hunterRig";
import { compileProducedArsenalCatalogue, PRODUCED_ARSENAL_ASSETS, type ProducedArsenalAsset, type ProducedArsenalBounds } from "./producedArsenal";
import type { HunterAppearance } from "./types";

export const LASERSHOT_CLAW_V254 = spec;
export type LasershotClawStateV254 = "open" | "grip";
type Appearance = Pick<HunterAppearance, "officialSelectionsV181">;
export interface LasershotClawUseV254 { mountedGrip?: boolean; leftHandOccupied?: boolean; pose?: HunterRigPose }
export interface LasershotClawLayerV254 {
  readonly id: "lasershot-claw-v254";
  readonly role: "hand-replacement";
  readonly state: LasershotClawStateV254;
  readonly referenceId: string;
  readonly visual: ProducedArsenalAsset;
  readonly ownerBone: "handBack";
  readonly anatomicalSide: "left";
  readonly replacesSlots: readonly ["hand-back", "glove-back"];
  readonly replacesNativeBodyPart: "hand-back";
  readonly replacesMountedGrip: true;
  readonly matrix: AffineMatrix;
  readonly placement: ProducedArsenalBounds;
  readonly sourceVisibleBounds: ProducedArsenalBounds;
  readonly clip: readonly RigPoint[];
  readonly attachment: RigPoint;
  readonly contact: RigPoint | null;
  readonly sourceScale: number;
  readonly z: number;
}

/** This generated pose is owned by the hand assembly, never a weapon entry. */
const GRIP_ASSETS = compileProducedArsenalCatalogue({ schemaVersion: 1, assets: [spec.gripAsset], entries: [] }).assets;
const SOURCES = [...PRODUCED_ARSENAL_ASSETS, ...GRIP_ASSETS];
export function lasershotClawSourcesV254(catalogue: readonly ProducedArsenalAsset[] = SOURCES):
  { open: ProducedArsenalAsset; grip: ProducedArsenalAsset } | null {
  const images: Partial<Record<LasershotClawStateV254, ProducedArsenalAsset>> = {};
  for (const state of ["open", "grip"] as const) {
    const source = spec.sources[state], matches = catalogue.filter(asset => asset.id === source.assetId), image = matches[0];
    if (matches.length !== 1 || image.src !== source.src || image.sha256 !== source.sha256
      || image.width !== source.width || image.height !== source.height || !image.referenceIds.includes(spec.referenceId)
      || image.artStatus !== spec.artStatus || image.canonicalFidelity !== spec.canonicalFidelity) return null;
    images[state] = image;
  }
  return images as { open: ProducedArsenalAsset; grip: ProducedArsenalAsset };
}
export const lasershotClawReferenceV254 = (referenceId: unknown): boolean => referenceId === spec.referenceId && !!lasershotClawSourcesV254();
export const lasershotClawSelectedV254 = (appearance: Appearance): boolean => lasershotClawReferenceV254(appearance.officialSelectionsV181?.trophee);

/** Preserve historical save key while correcting its runtime role to anatomy.
 * Previous selected hands/gloves remain owned by the body and reappear on removal. */
export function selectLasershotClawV254(appearance: HunterAppearance, referenceId: unknown): HunterAppearance {
  if (!lasershotClawReferenceV254(referenceId) || lasershotClawSelectedV254(appearance)) return appearance;
  return { ...appearance, presetId: "custom", officialSelectionsV181: { ...appearance.officialSelectionsV181, trophee: spec.referenceId } };
}
export function clearLasershotClawV254(appearance: HunterAppearance): HunterAppearance {
  if (!lasershotClawSelectedV254(appearance)) return appearance;
  const selections = { ...appearance.officialSelectionsV181 }; delete selections.trophee;
  return { ...appearance, presetId: "custom", officialSelectionsV181: selections };
}
export function lasershotClawAssetsV254(appearance: Appearance): readonly ProducedArsenalAsset[] {
  const sources = lasershotClawSelectedV254(appearance) && lasershotClawSourcesV254();
  return sources ? [sources.open, sources.grip] : [];
}
export const lasershotClawReplacesSlotV254 = (slot: string): boolean => slot === "hand-back" || slot === "glove-back";
export function lasershotClawStateV254(use: LasershotClawUseV254 = {}): LasershotClawStateV254 {
  return use.mountedGrip || use.leftHandOccupied || use.pose === "climb" || use.pose === "extract" ? "grip" : "open";
}

const rectangle = ({ x, y, width, height }: ProducedArsenalBounds): readonly RigPoint[] => [
  { x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height },
];
const CLIPS = { open: rectangle(spec.sources.open.clipBounds), grip: rectangle(spec.sources.grip.clipBounds) };

/** Both poses use the same measured wrist width, anatomical side and hand joint.
 * Source pixels are scaled uniformly; the toy peg is clipped only in the open
 * original. Its mechanical palm remains distinct from the generated grip pose. */
function registration(frame: HunterRigFrame, state: LasershotClawStateV254): { matrix: AffineMatrix; sourceScale: number } | null {
  const wrist = frame.localMatrices.handBack, owner = frame.bones.handBack;
  if (![wrist.e, wrist.f, ...Object.values(owner)].every(Number.isFinite)) return null;
  const length = Math.hypot(wrist.e, wrist.f); if (length <= Number.EPSILON) return null;
  const source = spec.sources[state], sourceScale = length * spec.mount.wristWidthPerForearm / source.wristWidth;
  const angle = Math.atan2(wrist.f, wrist.e) - Math.atan2(source.axisPoint.y - source.wristPoint.y, source.axisPoint.x - source.wristPoint.x);
  const a = Math.cos(angle) * sourceScale, b = Math.sin(angle) * sourceScale, c = -b, d = a;
  return { sourceScale, matrix: { a, b, c, d,
    e: -a * source.wristPoint.x - c * source.wristPoint.y,
    f: -b * source.wristPoint.x - d * source.wristPoint.y } };
}

/** Feed this local contact to the EXISTING mounted IK, in place of its left
 * organic-hand offset. Compute from an already retargeted neutral frame before
 * solving the mounted frame; upper-body profile changes preserve limb lengths. */
export function lasershotClawGripContactOffsetV254(appearance: Appearance, frame: HunterRigFrame): RigPoint | null {
  if (!lasershotClawSelectedV254(appearance)) return null;
  const fit = registration(frame, "grip");
  return fit ? transformPoint(fit.matrix, spec.sources.grip.contactPoint) : null;
}

export interface LasershotClawContactFitV254 {
  readonly applied: boolean;
  readonly reason: "fitted" | "not-selected" | "mounted-owner" | "shield-parry-owner" | "invalid-target" | "unreachable";
  readonly target: RigPoint;
  readonly contact: RigPoint | null;
  readonly errorPx: number | null;
}

/** Adjust only this owned frame's left-arm rotations AFTER anatomy retargeting.
 * A caller supplies the prior hand's measured contact or a real held support.
 * No implicit generic hand socket, limb stretching or second mounted solver.
 * In-place updates deliberately preserve the frame's existing retarget marker. */
export function fitLasershotClawContactV254(appearance: Appearance, frame: HunterRigFrame, target: RigPoint,
  options: { mounted?: boolean; shieldParry?: boolean } = {}): LasershotClawContactFitV254 {
  const offset = lasershotClawGripContactOffsetV254(appearance, frame);
  const originalContact = offset ? transformPoint(frame.bones.handBack, offset) : null;
  const result = (reason: LasershotClawContactFitV254["reason"], contact = originalContact): LasershotClawContactFitV254 => ({
    applied: reason === "fitted", reason, target, contact,
    errorPx: contact && [target.x, target.y, contact.x, contact.y].every(Number.isFinite)
      ? Math.hypot(contact.x - target.x, contact.y - target.y) : null,
  });
  if (!offset) return result("not-selected");
  if (options.mounted) return result("mounted-owner");
  if (options.shieldParry) return result("shield-parry-owner");
  const upper = frame.localMatrices.armBackUpper, lower = frame.localMatrices.armBackLower, hand = frame.localMatrices.handBack;
  if (![target.x, target.y, ...Object.values(frame.bones.torso), ...Object.values(upper), ...Object.values(lower),
    ...Object.values(hand)].every(Number.isFinite)
    || Math.abs(frame.bones.torso.a * frame.bones.torso.d - frame.bones.torso.b * frame.bones.torso.c) < 1e-12) return result("invalid-target");
  const localTarget = transformPoint(invertAffine(frame.bones.torso), target);
  const dx = localTarget.x - upper.e, dy = localTarget.y - upper.f;
  const wristAngle = Math.atan2(hand.b, hand.a), oldUpper = Math.atan2(upper.b, upper.a), oldLower = Math.atan2(lower.b, lower.a);
  const first = { x: lower.e, y: lower.f }, second = {
    x: hand.e + Math.cos(wristAngle) * offset.x - Math.sin(wristAngle) * offset.y,
    y: hand.f + Math.sin(wristAngle) * offset.x + Math.cos(wristAngle) * offset.y,
  };
  const firstLength = Math.hypot(first.x, first.y), secondLength = Math.hypot(second.x, second.y), reach = Math.hypot(dx, dy);
  if (firstLength < 1e-8 || secondLength < 1e-8 || reach < Math.abs(firstLength - secondLength) + 1e-6
    || reach > firstLength + secondLength - 1e-6) return result("unreachable");
  const elbow = Math.acos(Math.max(-1, Math.min(1,
    (reach * reach - firstLength * firstLength - secondLength * secondLength) / (2 * firstLength * secondLength))));
  const angleDifference = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const candidates = [elbow, -elbow].map(bend => {
    const upperAngle = Math.atan2(dy, dx) - Math.atan2(secondLength * Math.sin(bend), firstLength + secondLength * Math.cos(bend))
      - Math.atan2(first.y, first.x);
    const lowerAngle = bend + Math.atan2(first.y, first.x) - Math.atan2(second.y, second.x);
    return { upperAngle, lowerAngle, change: angleDifference(upperAngle, oldUpper) ** 2 + angleDifference(lowerAngle, oldLower) ** 2 };
  });
  const choice = candidates.sort((a, b) => a.change - b.change)[0];
  const rotate = (matrix: AffineMatrix, angle: number): AffineMatrix => ({ ...matrix,
    a: Math.cos(angle), b: Math.sin(angle), c: -Math.sin(angle), d: Math.cos(angle) });
  frame.localMatrices.armBackUpper = rotate(upper, choice.upperAngle);
  frame.localMatrices.armBackLower = rotate(lower, choice.lowerAngle);
  frame.bones.armBackUpper = multiplyAffine(frame.bones.torso, frame.localMatrices.armBackUpper);
  frame.bones.armBackLower = multiplyAffine(frame.bones.armBackUpper, frame.localMatrices.armBackLower);
  frame.bones.handBack = multiplyAffine(frame.bones.armBackLower, hand);
  return result("fitted", transformPoint(frame.bones.handBack, offset));
}

export function lasershotClawV254(appearance: Appearance, frame: HunterRigFrame,
  use: LasershotClawUseV254 = {}): LasershotClawLayerV254 | null {
  const sources = lasershotClawSelectedV254(appearance) && lasershotClawSourcesV254();
  if (!sources) return null;
  const state = lasershotClawStateV254({ ...use, pose: use.pose ?? frame.pose }), source = spec.sources[state], fit = registration(frame, state);
  if (!fit) return null;
  const matrix = multiplyAffine(frame.bones.handBack, fit.matrix);
  return { id: "lasershot-claw-v254", role: "hand-replacement", state, referenceId: spec.referenceId, visual: sources[state],
    ownerBone: "handBack", anatomicalSide: "left", replacesSlots: ["hand-back", "glove-back"], replacesNativeBodyPart: "hand-back",
    replacesMountedGrip: true, matrix, placement: { x: 0, y: 0, width: source.width, height: source.height },
    sourceVisibleBounds: source.clipBounds, clip: CLIPS[state], attachment: transformPoint(frame.bones.handBack, { x: 0, y: 0 }),
    contact: state === "grip" ? transformPoint(matrix, spec.sources.grip.contactPoint) : null,
    sourceScale: fit.sourceScale, z: spec.mount.z };
}

/** The owner supplies loading and draw order. No independent transparency or
 * fallback hand is introduced here, including when a source fails to decode. */
export function drawLasershotClawLayerV254(context: CanvasRenderingContext2D, layer: LasershotClawLayerV254,
  image: CanvasImageSource | null | undefined): boolean {
  if (!image) return false;
  const source = image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  if ((source.naturalWidth ?? source.width) !== layer.visual.width || (source.naturalHeight ?? source.height) !== layer.visual.height) return false;
  const m = layer.matrix; context.save();
  try {
    context.transform(m.a, m.b, m.c, m.d, m.e, m.f); context.beginPath();
    layer.clip.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.closePath(); context.clip(); context.drawImage(image, 0, 0, layer.visual.width, layer.visual.height);
  } finally { context.restore(); }
  return true;
}
