import type { HunterLayerPlacement } from "./hunterHeadArtV62";
import { multiplyAffine, type AffineMatrix } from "./hunterRig";
import { MODULAR_FACE_REGISTRATION_V264 } from "./hunterFaceAnatomyV264";

interface Head { readonly variantId: string; readonly placement: HunterLayerPlacement }
interface Mask { readonly id: string; readonly placement: HunterLayerPlacement }
const IDENTITY: AffineMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Inspected attachment points in the mask pixels. A mask's original rectangle
 * is not itself a facial socket: Hornhead's red lenses were above its own eyes.
 * Register that source first, then transfer the corrected socket to another head. */
export function modularBiomaskSourceRegistrationV264(mask: Mask, head: Head): AffineMatrix {
  const reg = MODULAR_FACE_REGISTRATION_V264[head.variantId];
  if (!reg) return IDENTITY;
  const p = mask.placement, h = head.placement;
  if (mask.id === "observations-hornhead-mask") {
    // Red-lens centroids measured on the installed 163 × 200 PNG.
    const left = .3533, right = .7124, eyeY = .592;
    const sx = h.width * (reg.rightEye[0] - reg.leftEye[0]) / (p.width * (right - left));
    const targetEyeY = h.y + h.height * (reg.leftEye[1] + reg.rightEye[1]) / 2;
    const chinY = h.y + h.height * (Math.max(reg.lowerLeft[1], reg.lowerRight[1]) + .10);
    const sy = (chinY - targetEyeY) / (p.height * (.985 - eyeY));
    return { a: sx, b: 0, c: 0, d: sy,
      e: h.x + h.width * (reg.leftEye[0] + reg.rightEye[0]) / 2 - sx * (p.x + p.width * (left + right) / 2),
      f: targetEyeY - sy * (p.y + p.height * eyeY) };
  }
  if (mask.id === "observations-spiked-tail-mask") {
    // This lower respirator has no lenses. Its ribbed centre covers the mouth
    // while leaving both eyes and the ornamental crown exposed.
    return { ...IDENTITY, e: h.x + h.width * reg.mouth[0] - (p.x + p.width * .50),
      f: h.y + h.height * reg.mouth[1] - (p.y + p.height * .52) };
  }
  return IDENTITY;
}

/** Face socket excludes ornamental crowns and the neck. Installed frontal
 * Hornhead/Spiked sources use inspected landmarks; other cutouts retain a
 * conservative inner-face box until their individual landmarks are supplied. */
export function modularBiomaskFaceBoxV264(head: Head): HunterLayerPlacement {
  const p = head.placement, reg = MODULAR_FACE_REGISTRATION_V264[head.variantId];
  const left = reg ? Math.min(reg.leftEye[0], reg.upperLeft[0]) - .10 : .15;
  const right = reg ? Math.max(reg.rightEye[0], reg.upperRight[0]) + .10 : .85;
  const top = reg ? Math.min(reg.leftEye[1], reg.rightEye[1]) - .15 : .18;
  const bottom = reg ? Math.max(reg.lowerLeft[1], reg.lowerRight[1]) + .10 : .87;
  return { x: p.x + left * p.width, y: p.y + top * p.height,
    width: (right - left) * p.width, height: (bottom - top) * p.height };
}

/** Map the mask's own head socket to the actually selected head, then apply
 * the latter's pose/reflection. Do not fit to the whole body's dimensions. */
export function fitModularBiomaskAnatomyV264(sourceHead: Head, targetHead: Head,
  targetHeadMatrix: AffineMatrix): AffineMatrix {
  const from = modularBiomaskFaceBoxV264(sourceHead), to = modularBiomaskFaceBoxV264(targetHead);
  if (![from.x,from.y,from.width,from.height,to.x,to.y,to.width,to.height].every(Number.isFinite)
    || from.width <= 0 || from.height <= 0 || to.width <= 0 || to.height <= 0) return targetHeadMatrix;
  const sx = to.width / from.width, sy = to.height / from.height;
  return multiplyAffine(targetHeadMatrix, { a: sx, b: 0, c: 0, d: sy,
    e: to.x - from.x * sx, f: to.y - from.y * sy });
}
