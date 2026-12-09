import spec from "./data/feralBackpackV253.json";
import { multiplyAffine, transformPoint, type AffineMatrix, type HunterRigFrame, type RigPoint } from "./hunterRig";
import { PRODUCED_ARSENAL_ASSETS, type ProducedArsenalAsset, type ProducedArsenalBounds } from "./producedArsenal";
import type { HunterAppearance } from "./types";

export const FERAL_BACKPACK_V253 = spec;
type Appearance = Pick<HunterAppearance, "officialSelectionsV181">;

export interface FeralBackpackLayerV253 {
  readonly id: "feral-backpack-v253";
  readonly role: "backpack";
  readonly referenceId: string;
  readonly visual: ProducedArsenalAsset;
  readonly ownerBone: "torso";
  readonly replacesUserSlot: "backpack";
  readonly matrix: AffineMatrix;
  readonly placement: ProducedArsenalBounds;
  readonly sourceVisibleBounds: ProducedArsenalBounds;
  readonly clip: readonly RigPoint[];
  readonly attachment: RigPoint;
  readonly sourceScale: number;
  readonly z: number;
}

/** Identity and original source bytes are mandatory. An unowned accessory never
 * becomes a weapon model merely because it has an image in the arsenal manifest. */
export function feralBackpackSourceV253(catalogue: readonly ProducedArsenalAsset[] = PRODUCED_ARSENAL_ASSETS): ProducedArsenalAsset | null {
  const matches = catalogue.filter(asset => asset.id === spec.source.assetId);
  if (matches.length !== 1) return null;
  const image = matches[0];
  return image.src === spec.source.src && image.sha256 === spec.source.sha256
    && image.width === spec.source.width && image.height === spec.source.height
    && image.referenceIds.includes(spec.referenceId)
    && image.artStatus === spec.artStatus && image.canonicalFidelity === spec.canonicalFidelity ? image : null;
}

export function feralBackpackReferenceV253(referenceId: unknown): boolean {
  return referenceId === spec.referenceId && !!feralBackpackSourceV253();
}

export function feralBackpackSelectedV253(appearance: Appearance): boolean {
  return appearance.officialSelectionsV181?.dos === spec.referenceId && !!feralBackpackSourceV253();
}

/** The existing cosmetic slot owns persistence; no inventory, unlock, stat or
 * anatomy field is added, and cancelling a workshop draft restores its old value. */
export function selectFeralBackpackV253(appearance: HunterAppearance, referenceId: unknown): HunterAppearance {
  if (!feralBackpackReferenceV253(referenceId)) return appearance;
  if (feralBackpackSelectedV253(appearance)) return appearance;
  return { ...appearance, presetId: "custom",
    officialSelectionsV181: { ...appearance.officialSelectionsV181, dos: spec.referenceId } };
}

export function clearFeralBackpackV253(appearance: HunterAppearance): HunterAppearance {
  if (appearance.officialSelectionsV181?.dos !== spec.referenceId) return appearance;
  const selections = { ...appearance.officialSelectionsV181 };
  delete selections.dos;
  return { ...appearance, presetId: "custom", officialSelectionsV181: selections };
}

export function feralBackpackAssetsV253(appearance: Appearance): readonly ProducedArsenalAsset[] {
  if (!feralBackpackSelectedV253(appearance)) return [];
  const image = feralBackpackSourceV253();
  return image ? [image] : [];
}

const rectangle = ({ x, y, width, height }: ProducedArsenalBounds): readonly RigPoint[] => [
  { x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height },
];
const CLIP = rectangle(spec.source.clipBounds);

/** Consume an already retargeted frame. The rear shoulder's position belongs to
 * the torso; its animated rotation is intentionally ignored so the arm cannot
 * tow the backpack. Only uniform source scaling is used. The existing torso
 * matrix owns world scale, reflection, breathing, leaning and mounted movement. */
export function feralBackpackV253(appearance: Appearance, frame: HunterRigFrame): FeralBackpackLayerV253 | null {
  if (!feralBackpackSelectedV253(appearance)) return null;
  const visual = feralBackpackSourceV253();
  if (!visual) return null;
  const rear = frame.localMatrices.armBackUpper, front = frame.localMatrices.armFrontUpper;
  if (![rear.e, rear.f, front.e, front.f, ...Object.values(frame.bones.torso)].every(Number.isFinite)) return null;
  const torsoHeight = Math.max(spec.mount.minimumShoulderToPelvis, Math.abs((rear.f + front.f) / 2));
  const shoulderSpan = Math.abs(front.e - rear.e);
  const localAttachment = { x: rear.e + shoulderSpan * spec.mount.shoulderOffsetXRatio,
    y: rear.f + torsoHeight * spec.mount.shoulderOffsetYRatio };
  const sourceScale = torsoHeight * spec.mount.heightPerShoulderToPelvis / spec.source.opaqueBounds.height;
  const registration: AffineMatrix = { a: sourceScale, b: 0, c: 0, d: sourceScale,
    e: localAttachment.x - spec.source.registrationPoint.x * sourceScale,
    f: localAttachment.y - spec.source.registrationPoint.y * sourceScale };
  return { id: "feral-backpack-v253", role: "backpack", referenceId: spec.referenceId, visual,
    ownerBone: "torso", replacesUserSlot: "backpack", matrix: multiplyAffine(frame.bones.torso, registration),
    placement: { x: 0, y: 0, width: visual.width, height: visual.height },
    sourceVisibleBounds: spec.source.clipBounds, clip: CLIP,
    attachment: transformPoint(frame.bones.torso, localAttachment), sourceScale, z: spec.mount.z };
}

/** Caller schedules this behind anatomy/dreads and shares its existing cloak
 * alpha. This adapter cannot grant camouflage or override the owner's opacity. */
export function drawFeralBackpackLayerV253(context: CanvasRenderingContext2D,
  layer: FeralBackpackLayerV253, image: CanvasImageSource | null | undefined): boolean {
  if (!image) return false;
  const source = image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  if ((source.naturalWidth ?? source.width) !== layer.visual.width || (source.naturalHeight ?? source.height) !== layer.visual.height) return false;
  const m = layer.matrix;
  context.save();
  try {
    context.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    context.beginPath(); layer.clip.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.closePath(); context.clip();
    context.drawImage(image, 0, 0, layer.visual.width, layer.visual.height);
  } finally { context.restore(); }
  return true;
}
