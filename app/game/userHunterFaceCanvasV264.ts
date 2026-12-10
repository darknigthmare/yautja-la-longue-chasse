import type { HunterAppearance } from "./types";
import type { YautjaFaceSampleV267 } from "./facialPerformanceV267";
import type { UserHunterPart, UserHunterLayer } from "./userHunterVariants";
import { drawUserHunterVariantLayer } from "./userHunterVariants";
import { paintedUserHunterPartV251 } from "./userHunterPartCanvasV251";
import { decorateHunterFaceRaster } from "./hunterFaceDecorations";
import { composeYautjaFacialRasterV267 } from "./facialCanvasV267";
import { hunterFaceSampleV264 } from "./hunterFaceAnatomyV264";

// A modular head has its own crop. Facial UVs live inside it, independent of
// the rig rectangle: large crowns and heads placed beyond it must not be cut.
const localFace = { x: 0, y: 0, width: 256, height: 384 };
type FacePart = Pick<UserHunterPart,"slot"|"placement"|"carriedWeaponEntryId"> & Partial<Pick<UserHunterPart,"variantId">>;
export function paintedUserHunterFaceV264(image: HTMLImageElement, part: FacePart,
  appearance: HunterAppearance, sample: YautjaFaceSampleV267): HTMLImageElement | HTMLCanvasElement {
  const pigment = paintedUserHunterPartV251(image, part, appearance);
  // Pattern phase was painted in shared body coordinates on the native-size
  // cutout. Scars and eyes instead belong to the selected head's local UVs.
  const decorated = decorateHunterFaceRaster(pigment ?? image, localFace,
    { ...appearance, skinPatternIdV146: undefined }, false, "none", part.variantId);
  const articulated = composeYautjaFacialRasterV267(decorated ?? pigment ?? image, localFace,
    hunterFaceSampleV264(sample, appearance, part.variantId), !!decorated);
  return articulated ?? decorated ?? pigment ?? image;
}

export function drawUserHunterFaceV264(context: CanvasRenderingContext2D, image: HTMLImageElement,
  layer: UserHunterLayer, appearance: HunterAppearance, sample: YautjaFaceSampleV267): boolean {
  return drawUserHunterVariantLayer(context, paintedUserHunterFaceV264(image, layer.part, appearance, sample), layer);
}
