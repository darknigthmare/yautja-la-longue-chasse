import spec from "./data/boarChestV258.json";
import archive from "./data/archiveRecoveredSprites20261204.json";
import type { HunterAppearance } from "./types";
import { multiplyAffine, transformPoint, type AffineMatrix, type HunterRigFrame, type RigPoint } from "./hunterRig";

export const BOAR_CHEST_V258 = spec;
type Appearance = Pick<HunterAppearance, "officialSelectionsV181">;
const retainedSource = archive.assets.find(asset => asset.id === spec.source.id);
export function boarChestSourceV258() {
  return retainedSource?.src === spec.source.src && retainedSource.width === spec.source.width
    && retainedSource.height === spec.source.height && retainedSource.sha256 === spec.source.sha256
    && retainedSource.producerStatus === spec.artStatus ? spec.source : null;
}
export function boarChestReferenceV258(referenceId: unknown): boolean {
  return referenceId === spec.referenceId && !!boarChestSourceV258();
}
export function boarChestSelectedV258(appearance: Appearance): boolean {
  return boarChestReferenceV258(appearance.officialSelectionsV181?.["armure-piece"]);
}
export function selectBoarChestV258(appearance: HunterAppearance, referenceId: unknown): HunterAppearance {
  if (!boarChestReferenceV258(referenceId) || boarChestSelectedV258(appearance)) return appearance;
  return { ...appearance, presetId: "custom", officialSelectionsV181: {
    ...appearance.officialSelectionsV181, "armure-piece": spec.referenceId,
  } };
}
export function clearBoarChestV258(appearance: HunterAppearance): HunterAppearance {
  if (!boarChestSelectedV258(appearance)) return appearance;
  const selections = { ...appearance.officialSelectionsV181 };
  delete selections["armure-piece"];
  return { ...appearance, presetId: "custom", officialSelectionsV181: selections };
}
export function boarChestAssetsV258(appearance: Appearance) {
  const source = boarChestSourceV258();
  return source && boarChestSelectedV258(appearance) ? [source] : [];
}
export interface BoarChestLayerV258 {
  readonly id: "boar-chest-v258";
  readonly ownerBone: "torso";
  readonly z: number;
  readonly visual: typeof spec.source;
  readonly matrix: AffineMatrix;
  readonly sourceVisibleBounds: typeof spec.source.opaqueBounds;
  readonly attachment: RigPoint;
  readonly sourceScale: number;
}
/** Use the final anatomy once. Arm rotations do not tow a chest plate, and a
 * wide body never stretches the source or pushes its lower tip past the belt. */
export function boarChestV258(appearance: Appearance, frame: HunterRigFrame): BoarChestLayerV258 | null {
  if (!boarChestSelectedV258(appearance)) return null;
  const visual = boarChestSourceV258();
  if (!visual) return null;
  const back = frame.localMatrices.armBackUpper, front = frame.localMatrices.armFrontUpper;
  const span = Math.abs(front.e - back.e), height = Math.abs((front.f + back.f) / 2);
  if (![span, height, ...Object.values(frame.bones.torso)].every(Number.isFinite) || span <= 0 || height <= 0) return null;
  const sourceScale = Math.min(span * spec.mount.widthPerShoulderSpan / visual.opaqueBounds.width,
    height * spec.mount.heightPerShoulderToPelvis / visual.opaqueBounds.height);
  const local = { x: (front.e + back.e) / 2,
    y: (front.f + back.f) / 2 + height * spec.mount.registrationBelowShouldersRatio };
  const registration = { a: sourceScale, b: 0, c: 0, d: sourceScale,
    e: local.x - visual.registrationPoint.x * sourceScale,
    f: local.y - visual.registrationPoint.y * sourceScale };
  return { id: "boar-chest-v258", ownerBone: "torso", visual, z: spec.mount.z,
    matrix: multiplyAffine(frame.bones.torso, registration), sourceScale,
    sourceVisibleBounds: visual.opaqueBounds, attachment: transformPoint(frame.bones.torso, local) };
}
export function drawBoarChestV258(context: CanvasRenderingContext2D, layer: BoarChestLayerV258,
  image: CanvasImageSource | null | undefined): boolean {
  if (!image) return false;
  const source = image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  if ((source.naturalWidth ?? source.width) !== layer.visual.width || (source.naturalHeight ?? source.height) !== layer.visual.height) return false;
  const m = layer.matrix;
  context.save();
  try {
    context.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    context.drawImage(image, 0, 0, layer.visual.width, layer.visual.height);
  } finally { context.restore(); }
  return true;
}
