/** Same V261 texture/geometry, with a cached stationary body and a display-sized raster. */
import { CANOPY_WING_RIG_V261 as source, canopyWingLayersV261, canopyWingMeshV261,
  canopyWingSourceReadyV261, clipCanopyMovingWingV261, drawCanopyWingTriangleV261 } from './canopyWingRigV261';

export type CanopyRasterScaleV262 = .25 | .5 | 1;

/** Use the smallest power-of-two surface which covers the actual canvas pixels.
 * Never request a larger texture than the untouched original image. */
export function canopyWingRasterScaleV262(displayWidth = 768): CanopyRasterScaleV262 {
  const width = Number.isFinite(displayWidth) && displayWidth > 0 ? displayWidth : 768;
  return width <= 384 ? .25 : width <= 768 ? .5 : 1;
}

const fixedBodies = new WeakMap<HTMLImageElement, Map<CanopyRasterScaleV262, HTMLCanvasElement>>();
function fixedBody(image: HTMLImageElement, scale: CanopyRasterScaleV262): HTMLCanvasElement | null {
  let family = fixedBodies.get(image);
  const existing = family?.get(scale); if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = source.sourceSize[0] * scale; canvas.height = source.sourceSize[1] * scale;
  const g = canvas.getContext('2d'); if (!g) return null;
  g.scale(scale, scale); g.drawImage(image, 0, 0);
  for (const wing of source.wings) {
    g.save(); clipCanopyMovingWingV261(g, wing);
    g.clearRect(0, 0, source.sourceSize[0], source.sourceSize[1]); g.restore();
  }
  if (!family) { family = new Map(); fixedBodies.set(image, family); }
  family.set(scale, canvas); return canvas;
}

type Composite = { canvas: HTMLCanvasElement; image: HTMLImageElement; progress: number; scale: CanopyRasterScaleV262 };
const composites = new WeakMap<object, Composite>();

/** One reusable composition per owner; static layers are shared by decoded image.
 * Changing a zoom bucket or replacing an image invalidates even a paused pose. */
export function canopyWingImageV262(owner: object, image: HTMLImageElement, progress: number,
  displayWidth = 768): CanvasImageSource {
  const opening = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  if (opening === 1 || typeof document === 'undefined' || !canopyWingSourceReadyV261(image)) return image;
  const scale = canopyWingRasterScaleV262(displayWidth);
  let cached = composites.get(owner);
  if (!cached) {
    const canvas = document.createElement('canvas');
    cached = { canvas, image, progress: -1, scale }; composites.set(owner, cached);
  }
  const width = source.sourceSize[0] * scale, height = source.sourceSize[1] * scale;
  if (cached.canvas.width !== width || cached.canvas.height !== height) {
    cached.canvas.width = width; cached.canvas.height = height; cached.progress = -1;
  }
  if (cached.image === image && cached.progress === opening && cached.scale === scale) return cached.canvas;
  const body = fixedBody(image, scale), wings = canopyWingLayersV261(image), g = cached.canvas.getContext('2d');
  if (!body || !wings || !g) return image;
  g.clearRect(0, 0, width, height); g.drawImage(body, 0, 0);
  g.save(); g.scale(scale, scale);
  for (let index = 0; index < source.wings.length; index++) {
    for (const triangle of canopyWingMeshV261(index, opening)) drawCanopyWingTriangleV261(g, wings[index], triangle, scale);
  }
  // Keep the V261 clear-and-copy operation at each collar, including transparent
  // pixels inside its mask. An alpha overlay alone would leave moving ribs behind it.
  for (const wing of source.wings) {
    g.save(); g.beginPath();
    for (const polygon of wing.fixed) {
      polygon.forEach(([x, y], index) => index ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
    }
    g.clip(); g.clearRect(0, 0, source.sourceSize[0], source.sourceSize[1]); g.drawImage(image, 0, 0); g.restore();
    g.save(); g.beginPath(); g.arc(wing.hinge[0], wing.hinge[1], wing.jointRadius, 0, Math.PI * 2); g.clip();
    g.clearRect(0, 0, source.sourceSize[0], source.sourceSize[1]); g.drawImage(image, 0, 0); g.restore();
  }
  g.restore(); cached.image = image; cached.progress = opening; cached.scale = scale;
  return cached.canvas;
}
