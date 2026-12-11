import spec from './data/feralMedicompV258.json';
import { PRODUCED_ARSENAL_ASSETS, type ProducedArsenalAsset } from './producedArsenal';
import { transformPoint, type AffineMatrix, type HunterRigFrame, type RigPoint } from './hunterRig';
import { medicompWoundAnchorV270, type MedicompPresentationV270 } from './systems/medicompPresentationV270';
import type { HunterAppearance } from './types';

export const FERAL_MEDICOMP_V258 = spec;
type Appearance = Pick<HunterAppearance, 'officialSelectionsV181'>;

/** An exact source link does not promote the image to a new medicine, inventory
 * item, ability or approved anatomical/canonical representation. */
export function feralMedicompSourceV258(catalogue: readonly ProducedArsenalAsset[] = PRODUCED_ARSENAL_ASSETS): ProducedArsenalAsset | null {
  const found = catalogue.filter(asset => asset.id === spec.source.assetId);
  if (found.length !== 1) return null;
  const image = found[0];
  return image.src === spec.source.src && image.sha256 === spec.source.sha256 &&
    image.width === spec.source.width && image.height === spec.source.height &&
    image.referenceIds.includes(spec.referenceId) && image.artStatus === spec.artStatus &&
    image.canonicalFidelity === spec.canonicalFidelity ? image : null;
}

export function feralMedicompReferenceV258(id: unknown): boolean {
  return id === spec.referenceId && !!feralMedicompSourceV258();
}

export function feralMedicompSelectedV258(appearance: Appearance): boolean {
  return appearance.officialSelectionsV181?.gadget === spec.referenceId && !!feralMedicompSourceV258();
}

export function selectFeralMedicompV258(appearance: HunterAppearance, referenceId: unknown): HunterAppearance {
  if (!feralMedicompReferenceV258(referenceId) || feralMedicompSelectedV258(appearance)) return appearance;
  return { ...appearance, presetId: 'custom', officialSelectionsV181: {
    ...appearance.officialSelectionsV181, gadget: spec.referenceId,
  } };
}

export function clearFeralMedicompV258(appearance: HunterAppearance): HunterAppearance {
  if (appearance.officialSelectionsV181?.gadget !== spec.referenceId) return appearance;
  const officialSelectionsV181 = { ...appearance.officialSelectionsV181 };
  delete officialSelectionsV181.gadget;
  return { ...appearance, presetId: 'custom', officialSelectionsV181 };
}

export function feralMedicompAssetsV258(appearance: Appearance): readonly ProducedArsenalAsset[] {
  const image = feralMedicompSelectedV258(appearance) ? feralMedicompSourceV258() : null;
  return image ? [image] : [];
}

export interface FeralMedicompLayerV258 {
  readonly visual: ProducedArsenalAsset;
  readonly matrix: AffineMatrix;
  readonly grip: RigPoint;
  readonly contact: RigPoint;
  readonly opacity: number;
}

/** Keep the existing solved palm. A fixed-length rigid instrument follows the
 * actual hand and faces the wound; neither anatomy nor artwork is stretched to
 * cover an unreachable contact. Treatment pause/reload owns the entire pose. */
export function feralMedicompLayerV258(appearance: Appearance, treatment: MedicompPresentationV270,
  frame: HunterRigFrame): FeralMedicompLayerV258 | null {
  if (!feralMedicompSelectedV258(appearance)) return null;
  const visual = feralMedicompSourceV258();
  if (!visual) return null;
  const grip = frame.anchors.handGrip, wound = medicompWoundAnchorV270(frame);
  const rootScale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  const opacity = treatment.settle * treatment.toolVisibility;
  if (![grip.x, grip.y, wound.x, wound.y, rootScale, opacity].every(Number.isFinite) || rootScale <= 0) return null;
  const dx = spec.source.contact.x - spec.source.grip.x, dy = spec.source.contact.y - spec.source.grip.y;
  const sourceScale = rootScale * spec.mount.gripToContactRigPx / Math.hypot(dx, dy);
  const angle = Math.atan2(wound.y - grip.y, wound.x - grip.x) - Math.atan2(dy, dx * frame.facing);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const a = cos * sourceScale * frame.facing, b = sin * sourceScale * frame.facing;
  const c = -sin * sourceScale, d = cos * sourceScale;
  const matrix = { a, b, c, d,
    e: grip.x - a * spec.source.grip.x - c * spec.source.grip.y,
    f: grip.y - b * spec.source.grip.x - d * spec.source.grip.y };
  return { visual, matrix, grip, contact: transformPoint(matrix, spec.source.contact), opacity: Math.max(0, Math.min(1, opacity)) };
}

/** Called inside the medical tool's existing metal/vision scope. A failed or
 * undecoded image returns false so the original visible tool remains available. */
export function drawFeralMedicompV258(context: CanvasRenderingContext2D, appearance: Appearance,
  treatment: MedicompPresentationV270, frame: HunterRigFrame, image: CanvasImageSource | null | undefined): boolean {
  const layer = feralMedicompLayerV258(appearance, treatment, frame);
  if (!layer || !image) return false;
  const source = image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  if ((source.naturalWidth ?? source.width) !== layer.visual.width || (source.naturalHeight ?? source.height) !== layer.visual.height) return false;
  if (!layer.opacity) return true;
  context.save();
  try {
    context.globalAlpha *= layer.opacity;
    const m = layer.matrix;
    context.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    context.drawImage(image, 0, 0, layer.visual.width, layer.visual.height);
  } finally { context.restore(); }
  return true;
}
