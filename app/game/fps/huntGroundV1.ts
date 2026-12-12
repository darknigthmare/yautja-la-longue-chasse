import type { HuntFpsCameraV1, HuntFpsFrameV1 } from "./huntFirstPersonV1.ts";

// One repeat in native passage coordinates. It shares the player's real X
// axis and height. There is no scrolling clock or independent travel speed.
const span = 420;
export function huntGroundRowV1(camera: HuntFpsCameraV1, floorY: number, screenY: number) {
  const height = floorY - camera.eyeY, below = screenY - camera.horizon;
  if (height <= 0 || below <= 0) return null;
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
  const { layer, pattern } = cache;
  const key = [width, height, horizon, focal, c.x, c.facing, floorY - eyeY, c.near, c.far, palette.ground].join("/");
  if (cache.key === key) return layer;
  if (layer.width !== width) layer.width = width;
  if (layer.height !== height - top) layer.height = height - top;
  const paint = layer.getContext("2d")!;
  paint.save();
  paint.fillStyle = palette.ground;
  paint.fillRect(0, 0, width, layer.height);
  paint.fillStyle = pattern;
  // Bound the number of scan bands even on a high-DPI canvas. Subpixel
  // sampling follows the inverse-perspective gradient at each band's centre.
  const step = Math.max(1, Math.ceil(layer.height / 300));
  for (let y = 0; y < layer.height; y += step) {
    const mid = y + step / 2;
    const row = huntGroundRowV1(c, floorY, top + mid);
    if (!row) continue;
    const sx = 1 / (row.du * tile.naturalWidth), sy = 1 / (row.dv * tile.naturalHeight);
    const u = tile.naturalWidth / 2, v = (row.v % 1) * tile.naturalHeight;
    paint.setTransform(sx, 0, 0, sy, width / 2 - u * sx, mid - v * sy);
    paint.fillRect(u - width / (2 * sx), v - step / (2 * sy), width / sx, step / sy);
  }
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
  const fade = paint.createLinearGradient(0, 0, 0, layer.height);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(.24, "rgba(0,0,0,.07)");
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
      const fit = Math.max(width / w, height / h) * (c.zoom ?? 1);
      ctx.globalAlpha = .78;
      ctx.drawImage(backdrop, (width - w * fit) * .5, (height - h * fit) * horizon / height, w * fit, h * fit);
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
