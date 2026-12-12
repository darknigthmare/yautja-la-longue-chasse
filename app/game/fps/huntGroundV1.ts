import type { HuntFpsCameraV1, HuntFpsFrameV1 } from "./huntFirstPersonV1.ts";

// One repeat in native passage coordinates. It shares the player's real X
// axis and height. There is no scrolling clock or independent travel speed.
const span = 420;
export function huntGroundRowV1(camera: HuntFpsCameraV1, floorY: number, screenY: number) {
  if (floorY <= camera.eyeY) return null;
  return huntSurfaceRowV1(camera, floorY, screenY);
}

/** The same projection also describes an overhead ledge viewed from below. */
export function huntSurfaceRowV1(camera: HuntFpsCameraV1, floorY: number, screenY: number) {
  const height = floorY - camera.eyeY, below = screenY - camera.horizon;
  const depth = camera.focal * height / below;
  if (!Number.isFinite(depth) || depth < camera.near || depth > camera.far) return null;
  // Inverse projection and its derivatives at the middle of a screen row.
  // Turning around reverses both axes. The same point still has the same UV.
  return {
    depth, v: -(camera.x + camera.facing * depth) / span,
    du: camera.facing * depth / (camera.focal * span),
    dv: camera.facing * depth / (below * span),
  };
}

interface FloorCache {
  layer: HTMLCanvasElement;
  image: HTMLImageElement;
  pattern: CanvasPattern;
  key?: string;
}
const floorLayers = new WeakMap<HTMLCanvasElement, FloorCache>();

/** Share one UV projection for the offscreen floor and clipped ledges.
 * The scan budget is independent of DPI. Sample at each band's centre. */
function drawBands(ctx: CanvasRenderingContext2D, c: HuntFpsCameraV1, cache: FloorCache,
  surfaceY: number, top: number, bottom: number, limit: number, offset: number) {
  const { naturalWidth, naturalHeight } = cache.image;
  const step = Math.max(1, Math.ceil((bottom - top) / limit));
  ctx.fillStyle = cache.pattern;
  for (let y = top; y < bottom; y += step) {
    const height = Math.min(step, bottom - y), mid = y + height / 2;
    const row = huntSurfaceRowV1(c, surfaceY, mid);
    if (!row) continue;
    const sx = 1 / (row.du * naturalWidth), sy = 1 / (row.dv * naturalHeight);
    const u = naturalWidth / 2, v = (row.v % 1) * naturalHeight;
    ctx.setTransform(sx, 0, 0, sy, c.width / 2 - u * sx, mid - offset - v * sy);
    ctx.fillRect(u - c.width / (2 * sx), v - height / (2 * sy), c.width / sx, height / sy);
  }
}

export function drawHuntLedgeGrainV1(ctx: CanvasRenderingContext2D, frame: HuntFpsFrameV1,
  surfaceY: number, top: number, bottom: number) {
  const cache = floorLayers.get(ctx.canvas);
  if (!cache || cache.image !== frame.groundTexture || bottom - top < 1) return;
  ctx.save();
  drawBands(ctx, frame.camera, cache, surfaceY, top, bottom, 40, 0);
  ctx.restore();
}

function projectedFloor(ctx: CanvasRenderingContext2D, frame: HuntFpsFrameV1, tile: HTMLImageElement, top: number) {
  const { camera: c, floorY, palette } = frame;
  const { width, height, horizon, focal, eyeY } = c;
  const owner = ctx.canvas;
  let cache = floorLayers.get(owner);
  if (!cache || cache.image !== tile) {
    const layer = owner.ownerDocument.createElement("canvas");
    const pattern = layer.getContext("2d")?.createPattern(tile, "repeat");
    if (!pattern) return null;
    cache = { layer, image: tile, pattern };
    floorLayers.set(owner, cache);
  }
  const { layer } = cache;
  const key = [width, height, horizon, focal, c.x, c.facing, floorY - eyeY, c.near, c.far, palette.ground].join("/");
  if (cache.key === key) return layer;
  if (layer.width !== width) layer.width = width;
  if (layer.height !== height - top) layer.height = height - top;
  const paint = layer.getContext("2d")!;
  paint.save();
  paint.fillStyle = palette.ground;
  paint.fillRect(0, 0, width, layer.height);
  drawBands(paint, c, cache, floorY, top, height, 300, top);
  paint.resetTransform();
  // Colour the grain once per camera change with the actual mission palette.
  paint.fillStyle = palette.ground;
  paint.globalCompositeOperation = "multiply";
  paint.globalAlpha = .55;
  paint.fillRect(0, 0, width, layer.height);
  paint.globalCompositeOperation = "source-over";
  paint.globalAlpha = .16;
  paint.fillRect(0, 0, width, layer.height);
  paint.globalCompositeOperation = "destination-in";
  paint.globalAlpha = 1;
  // Limit the dissolve to distant ground. A long dissolve all the way
  // to the feet makes objects at 200–600 units float over the panorama.
  const blend = Math.min(layer.height, Math.max(12, (floorY - eyeY) * focal / 540));
  const fade = paint.createLinearGradient(0, 0, 0, blend);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(.24, "rgba(0,0,0,.31)");
  fade.addColorStop(.65, "rgba(0,0,0,.83)");
  fade.addColorStop(1, "rgba(0,0,0,.99)");
  paint.fillStyle = fade;
  paint.fillRect(0, 0, width, layer.height);
  paint.restore();
  cache.key = key;
  return layer;
}

/** Preserve the scene's aspect ratio and zoom about the native horizon.
 * The far ground fades into the image instead of ending on a hard seam. */
export function drawHuntGroundV1(ctx: CanvasRenderingContext2D, frame: HuntFpsFrameV1) {
  const { camera: c, backdrop, groundTexture } = frame;
  const { width, height, horizon } = c;
  ctx.save();
  if (backdrop) {
    const w = "naturalWidth" in backdrop ? backdrop.naturalWidth : "displayWidth" in backdrop ? backdrop.displayWidth : Number(backdrop.width);
    const h = "naturalHeight" in backdrop ? backdrop.naturalHeight : "displayHeight" in backdrop ? backdrop.displayHeight : Number(backdrop.height);
    if (w > 0 && h > 0) {
      // Forward motion expands the panorama around the horizon. Use the
      // authored travel fraction so a stationary watch post never scrolls.
      const progress = frame.passageWidth && frame.passageWidth > 0
        ? Math.min(1, Math.max(0, c.x / frame.passageWidth)) : 0;
      const travel = c.facing > 0 ? progress : 1 - progress;
      const band = frame.scenery?.backdropBand;
      const sourceY = band ? h * band.y / band.sourceHeight : 0;
      const sourceH = band ? h * band.height / band.sourceHeight : h;
      const fit = Math.max(width / w, height / sourceH) * (c.zoom ?? 1) *
        (1 + travel * Math.max(0, frame.backdropParallax ?? 0));
      ctx.globalAlpha = .78;
      const x = (width - w * fit) * .5, y = (height - sourceH * fit) * horizon / height;
      if (band) ctx.drawImage(backdrop, 0, sourceY, w, sourceH, x, y, w * fit, sourceH * fit);
      else ctx.drawImage(backdrop, x, y, w * fit, h * fit);
    }
  }
  const top = Math.ceil(horizon + (frame.floorY - c.eyeY) * c.focal / c.far);
  if (frame.floorY > c.eyeY && top < height) {
    const floor = groundTexture?.complete && groundTexture.naturalWidth && groundTexture.naturalHeight
      ? projectedFloor(ctx, frame, groundTexture, top) : null;
    if (floor) {
      ctx.globalAlpha = 1;
      ctx.drawImage(floor, 0, top);
    } else {
      ctx.globalAlpha = .13;
      ctx.fillStyle = frame.palette.ground;
      ctx.fillRect(0, top, width, height - top);
    }
  }
  ctx.restore();
}
