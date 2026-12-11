import type { HunterAppearance } from "./types";
import type { YautjaFaceSampleV267 } from "./facialPerformanceV267";
import type { UserHunterPart, UserHunterLayer } from "./userHunterVariants";
import { drawUserHunterVariantLayer } from "./userHunterVariants";
import { paintedUserHunterPartV251 } from "./userHunterPartCanvasV251";
import { decorateHunterFaceRaster } from "./hunterFaceDecorations";
import { composeYautjaFacialRasterV267 } from "./facialCanvasV267";
import { hunterFaceSampleV264 } from "./hunterFaceAnatomyV264";
import { userHunterSourceBitmapV1 } from "./userHunterSourceRectV1";

// A modular head has its own crop. Facial UVs live inside it, independent of
// the rig rectangle: large crowns and heads placed beyond it must not be cut.
const localFace = { x: 0, y: 0, width: 256, height: 384 };
type FacePart = Pick<UserHunterPart,"slot"|"placement"|"carriedWeaponEntryId"|"sourceRect"> & Partial<Pick<UserHunterPart,"variantId">>;
export function paintedUserHunterFaceV264(image: HTMLImageElement, part: FacePart,
  appearance: HunterAppearance, sample: YautjaFaceSampleV267): HTMLImageElement | HTMLCanvasElement | null {
  // Facial UVs belong to this one head, including when its unchanged source
  // lives beside other pieces in an atlas. Invalid dimensions never draw the atlas.
  const viewport = part.sourceRect ? userHunterSourceBitmapV1(image, part.sourceRect) : image;
  if (!viewport) return null;
  const pigment = paintedUserHunterPartV251(image, part, appearance);
  // Pattern phase was painted in shared body coordinates on the native-size
  // cutout. Scars and eyes instead belong to the selected head's local UVs.
  const decorated = decorateHunterFaceRaster(pigment ?? viewport, localFace,
    { ...appearance, skinPatternIdV146: undefined }, false, "none", part.variantId);
  const articulated = composeYautjaFacialRasterV267(decorated ?? pigment ?? viewport, localFace,
    hunterFaceSampleV264(sample, appearance, part.variantId), !!decorated);
  return articulated ?? decorated ?? pigment ?? viewport;
}

export function drawUserHunterFaceV264(context: CanvasRenderingContext2D, image: HTMLImageElement,
  layer: UserHunterLayer, appearance: HunterAppearance, sample: YautjaFaceSampleV267): boolean {
  const surface = paintedUserHunterFaceV264(image, layer.part, appearance, sample);
  if (!surface) return false;
  // The composed surface already owns one viewport. Cropping it with the
  // original atlas coordinates a second time would hide or truncate the head.
  return drawUserHunterVariantLayer(context, surface, layer.part.sourceRect
    ? { ...layer, part: { ...layer.part, sourceRect: undefined } } : layer);
}
