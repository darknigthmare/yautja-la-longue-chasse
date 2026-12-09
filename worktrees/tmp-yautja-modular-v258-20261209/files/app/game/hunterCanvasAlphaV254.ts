import { createVisionCanvasContext, currentCanvasVision, markVisionProcessed } from "./visionCanvas";

type Surface = HTMLCanvasElement | OffscreenCanvas;
const surfaces = new WeakMap<object, Surface>();

/** Composite one complete hunter before applying camouflage/companion alpha.
 * The destination viewport is the exact clip bound, so a long weapon, shield
 * or rotated fallen companion cannot be cropped by an estimated body box.
 * One surface per destination context is reused across actors and frames. */
export function drawHunterCompositeV254(context: CanvasRenderingContext2D, alpha: number,
  drawOpaque: (target: CanvasRenderingContext2D) => void): boolean {
  if (!Number.isFinite(alpha) || alpha >= 1) return false;
  if (alpha <= 0) return true;
  const { width, height } = context.canvas ?? {};
  if (!width || !height || typeof context.getTransform !== "function") return false;
  let surface = surfaces.get(context);
  if (!surface) {
    if (typeof OffscreenCanvas !== "undefined") surface = new OffscreenCanvas(width, height);
    else if (typeof document !== "undefined") surface = document.createElement("canvas");
    else return false;
    surfaces.set(context, surface);
  }
  if (surface.width !== width) surface.width = width;
  if (surface.height !== height) surface.height = height;
  const drawing = surface.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!drawing) return false;
  const transform = context.getTransform();
  drawing.setTransform(1, 0, 0, 1, 0, 0);
  drawing.clearRect(0, 0, width, height);
  drawing.globalAlpha = 1;
  drawing.globalCompositeOperation = "source-over";
  drawing.filter = "none";
  drawing.setTransform(transform.a, transform.b, transform.c, transform.d, transform.e, transform.f);
  const vision = currentCanvasVision(context);
  drawOpaque(createVisionCanvasContext(drawing as CanvasRenderingContext2D, vision));
  // The actor's per-part materials have already been projected. A second
  // spectral pass would flatten skin, metal and plasma into one signature.
  markVisionProcessed(surface, vision);
  context.save();
  try {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = alpha;
    context.drawImage(surface, 0, 0);
  } finally { context.restore(); }
  return true;
}
