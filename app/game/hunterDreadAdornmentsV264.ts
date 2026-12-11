import type { HunterAppearance } from "./types";
import { solveHunterDreadsV63, solveHunterSideDreadsV145 } from "./hunterDreadsV63";
import type { AffineMatrix, HunterRigFrame } from "./hunterRig";
import { userHunterVariantLayers } from "./userHunterVariants";
import profiles from "./data/hunterDreadProfilesV63.json";
import { hunterDreadTextureV264 } from "./hunterDreadStylesV264";

export const HUNTER_DREAD_ADORNMENT_ART_V264 = {
  "bronze-rings": "/assets/workshop-v264/ring-bronze.png",
  "bone-bands": "/assets/workshop-v264/ring-bone.png",
  "trophy-ties": "/assets/workshop-v264/tooth-charm.png",
  "clan-wraps": "/assets/workshop-v264/clan-wrap.png",
} as const;
export interface HunterDreadAdornmentLayerV264 {
  readonly id: string; readonly src: string; readonly matrix: AffineMatrix;
  readonly x: number; readonly y: number; readonly width: number; readonly height: number; readonly z: number;
}

/** Canvas scenes reuse the same cutout bounds and posed matrices as the editor. */
export function drawHunterDreadAdornmentV264(context: CanvasRenderingContext2D,
  image: CanvasImageSource | null | undefined, layer: HunterDreadAdornmentLayerV264): void {
  if (!image) return;
  const m = layer.matrix;
  context.save();
  context.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  context.drawImage(image, layer.x, layer.y, layer.width, layer.height);
  context.restore();
}

/** Native roots use measured strand samples and the actual collision-resolved
 * matrices. Modular hair owns its whole authored plate, so its ornaments follow
 * that part's retargeted transform rather than a native head approximation. */
export function hunterDreadAdornmentLayersV264(appearance: HunterAppearance, frame: HunterRigFrame,
  angles: readonly number[] = []): readonly HunterDreadAdornmentLayerV264[] {
  const id = appearance.dreadAdornmentIdV180;
  if (!id || id === "none") return [];
  const src = HUNTER_DREAD_ADORNMENT_ART_V264[id];
  const pendant = id === "trophy-ties";
  if (appearance.userVariant) {
    const layer = userHunterVariantLayers(appearance, frame).find(row => row.part.slot === "dreads");
    if (!layer) return [];
    const p = layer.part.placement;
    return [.25, .43, .62, .79].map((fraction, index) => {
      const width = Math.min(9, p.width * .13), height = width * (pendant ? 1.6 : .58);
      return { id: `modular-${index}`, src, matrix: layer.matrix, x: p.x + p.width * fraction - width / 2,
        y: p.y + p.height * (.57 + index % 2 * .12), width, height, z: layer.part.z + 1 };
    });
  }
  const samples = profiles[hunterDreadTextureV264(appearance.dreadStyleId)].samples;
  return [
    ...solveHunterDreadsV63(frame, appearance.bodyMorphId, appearance.dreadStyleId, appearance.headStyleId, angles)
      .map((strand, index) => ({ strand, index, z: 4 + index, side: false })),
    ...solveHunterSideDreadsV145(frame, appearance.bodyMorphId, appearance.dreadStyleId, appearance.headStyleId, angles)
      .map((strand, index) => ({ strand, index, z: 66, side: true })),
  ].filter(row => row.side || row.index % 2 === 0).map(({ strand, index, z, side }) => {
    const targetY = 90 + (index % 3) * 20;
    const sample = samples.reduce((best, item) => Math.abs(item.y - targetY) < Math.abs(best.y - targetY) ? item : best);
    const width = Math.max(9, sample.radius * 1.65), height = width * (pendant ? 1.6 : .58);
    return { id: `${side ? "side" : "rear"}-${index}`, src, matrix: strand.matrix,
      x: sample.x - width / 2, y: sample.y - height * .3, width, height, z: z + .5 };
  });
}
