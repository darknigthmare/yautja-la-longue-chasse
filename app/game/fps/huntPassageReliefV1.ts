import { environmentPropDrawPlan } from "../environmentPropDrawing.ts";
import type { EnvironmentPropRuntimeAsset } from "../environmentPropRuntimeData.ts";
import { HUNT_CUSTOM_MATERIAL_PALETTES_V1 } from "../huntCustomMaterialsV1.ts";
import { markVisionImageImmutable, registerVisionImage } from "../visionCanvas.ts";
import type { HuntCustomMaterialsV1 } from "../systems/huntCustomLevelV1.ts";
import type { HuntFpsFrameV1, HuntFpsPlatformFaceV1, HuntFpsPlatformV1, HuntFpsRectV1 } from "./huntFirstPersonV1.ts";
import { drawHuntLedgeGrainV1 } from "./huntGroundV1.ts";

type ReliefKind = "cover" | "rubble" | "climb" | "ledge";
export type HuntFpsReliefV1 = Partial<Record<ReliefKind, HTMLImageElement | null>>;
type Palette = HuntFpsFrameV1["palette"];

/** Resolve only the material families requested by this native level. The
 * caller owns the per-hunt bank, just as it owns the floor and panorama. */
export function loadHuntFpsReliefV1(materials: HuntCustomMaterialsV1 | undefined,
  catalogue: readonly EnvironmentPropRuntimeAsset[], load: (url: string) => Promise<HTMLImageElement | null>): HuntFpsReliefV1 {
  const bank: HuntFpsReliefV1 = {};
  if (!materials) return bank;
  function request(kind: ReliefKind, id: string) {
    const source = catalogue.find(a => a.id === "environment-prop-v19-desert-" + id);
    if (source) void load(source.runtimeUrl).then(image => { bank[kind] = image; });
  }
  if ((materials.cover ?? materials.ledge) === "wet-rock") {
    request("cover", "cov-ruin-pillar-02-broad");
    request("rubble", "cov-ruin-pillar-04-fallen");
  }
  if (materials.ledge === "carved-stone" || materials.ledge === "sandstone") {
    request("climb", "clm-canyon-rock-face-01-straight");
    request("ledge", "plt-sandstone-ledge-01-low-wide");
  }
  return bank;
}

// Bake the mission light once on the alpha of the V19 sprite. Reuse this
// layer in both views and let the normal vision painter handle spectral modes.
const reliefLight = new WeakMap<HTMLImageElement, { palette: Palette; layer: HTMLCanvasElement }>();
function litProp(ctx: CanvasRenderingContext2D, image: HTMLImageElement, palette: Palette) {
  const cached = reliefLight.get(image);
  if (cached?.palette === palette) return cached.layer;
  const layer = ctx.canvas.ownerDocument.createElement("canvas");
  layer.width = image.naturalWidth;
  layer.height = image.naturalHeight;
  const light = layer.getContext("2d");
  if (!light) return image;
  light.filter = "grayscale(95%) brightness(82%)";
  light.drawImage(image, 0, 0);
  light.filter = "none";
  light.globalCompositeOperation = "source-atop";
  const tint = light.createLinearGradient(layer.width * .7, 0, layer.width * .4, layer.height);
  tint.addColorStop(0, palette.accent);
  tint.addColorStop(.24, palette.haze);
  tint.addColorStop(.65, palette.platform ?? palette.ground);
  tint.addColorStop(1, palette.ground);
  light.fillStyle = tint;
  light.globalAlpha = .38;
  light.fillRect(0, 0, layer.width, layer.height);
  registerVisionImage(layer, { material: "mineral" });
  markVisionImageImmutable(layer);
  reliefLight.set(image, { palette, layer });
  return layer;
}

function drawStone(ctx: CanvasRenderingContext2D, image: HTMLImageElement, palette: Palette,
  source: HuntFpsRectV1, x: number, y: number, width: number, height: number) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "medium";
  ctx.drawImage(litProp(ctx, image, palette), source.x, source.y, source.width, source.height, x, y, width, height);
  ctx.restore();
}

function castShadow(ctx: CanvasRenderingContext2D, x: number, y: number, radiusX: number, radiusY: number, strength: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radiusX, radiusY);
  const falloff = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  falloff.addColorStop(0, "rgba(10,9,7,.94)");
  falloff.addColorStop(.55, "rgba(10,9,7,.6)");
  falloff.addColorStop(1, "rgba(10,9,7,0)");
  ctx.globalAlpha = strength;
  ctx.fillStyle = falloff;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

/** The projection already places this native prop at the actor's true depth.
 * Keep the original bottom contact and the 38% broken-cover height. */
export function drawHuntFpsRockV1(ctx: CanvasRenderingContext2D, bounds: HuntFpsRectV1, kind: Exclude<ReliefKind, "ledge">,
  image: HTMLImageElement | null | undefined, palette: Palette): boolean {
  if (!image?.naturalWidth || !image.naturalHeight) return false;
  const height = bounds.height * (kind === "rubble" ? .38 : 1);
  const bottom = bounds.y + bounds.height;
  const plan = environmentPropDrawPlan(image.naturalWidth, image.naturalHeight, kind === "climb" ? "climbable" : "cover",
    { ...bounds, y: bottom - height, height });
  if (!plan) return false;
  const { source } = plan, x = bounds.x + bounds.width / 2;
  const h = Math.min(height, plan.tiles[0].height), w = h * source.width / source.height;
  castShadow(ctx, x - h * .16, bottom + 1, w * .78, h * .15, .55);
  castShadow(ctx, x, bottom - 1, w * .58, h * .057, .92);
  drawStone(ctx, image, palette, source, x - w / 2, bottom - h, w, h);
  return true;
}

/** A physical near edge can carry an authored stone lip. The clip plane
 * itself must never acquire a decorative end. */
export function drawHuntFpsLedgeV1(ctx: CanvasRenderingContext2D, frame: HuntFpsFrameV1,
  platform: HuntFpsPlatformV1, face: HuntFpsPlatformFaceV1, halfWidth: number): boolean {
  const image = frame.relief?.ledge;
  if (face.kind !== "front" || platform.collision !== "one-way" || !image?.naturalWidth || !image.naturalHeight) return false;
  const c = frame.camera, scale = c.focal / face.near;
  const width = 2 * halfWidth * scale, height = platform.height * scale;
  const x = c.width / 2 - width / 2, y = c.horizon + (platform.y - c.eyeY) * scale;
  const plan = environmentPropDrawPlan(image.naturalWidth, image.naturalHeight, "platform", { x, y, width, height });
  if (!plan) return false;
  const { source } = plan, w = plan.clip?.width ?? width, h = w * source.height / source.width;
  if (h < height * .8 || h > height * 1.6) return false;
  drawStone(ctx, image, frame.palette, source, x + (width - w) / 2, y, w, h);
  return true;
}

export function shadeHuntFpsPlatformV1(ctx: CanvasRenderingContext2D, frame: HuntFpsFrameV1,
  platform: HuntFpsPlatformV1, face: HuntFpsPlatformFaceV1) {
  const { palette, materials, camera: c } = frame;
  const theme = platform.collision === "solid" ? materials?.roof ?? materials?.ledge : materials?.ledge;
  const material = theme && HUNT_CUSTOM_MATERIAL_PALETTES_V1[theme];
  const horizontal = face.kind === "top" || face.kind === "underside";
  const top = Math.min(...face.points.map(p => p.y)), bottom = Math.max(...face.points.map(p => p.y));
  const left = Math.min(...face.points.map(p => p.x)), right = Math.max(...face.points.map(p => p.x));
  ctx.save();
  // Clip to the physical projected face before painting its grain. A near or
  // viewport cut is not a bevel and never gets a highlight.
  ctx.beginPath();
  ctx.moveTo(face.points[0].x, face.points[0].y);
  for (let i = 1; i < face.points.length; i++) ctx.lineTo(face.points[i].x, face.points[i].y);
  ctx.closePath();
  ctx.clip();
  const wash = ctx.createLinearGradient(0, top, 0, bottom);
  wash.addColorStop(0, material?.lip ?? palette.haze);
  wash.addColorStop(.18, material?.body ?? palette.platform ?? palette.ground);
  wash.addColorStop(1, material?.deep ?? palette.ground);
  ctx.fillStyle = wash;
  ctx.globalAlpha = face.kind === "underside" ? .29 : .72;
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.globalAlpha = face.kind === "underside" ? .18 : .35;
  if (horizontal) {
    drawHuntLedgeGrainV1(ctx, frame, face.kind === "top" ? platform.y : platform.y + platform.height, top, bottom);
  } else if (frame.groundTexture?.naturalWidth) {
    const span = 400 * c.focal / face.depth;
    const y = c.horizon + (platform.y - c.eyeY) * c.focal / face.depth;
    ctx.drawImage(frame.groundTexture, c.width / 2 - span / 2, y, span, span);
  }
  ctx.globalAlpha = Math.min(.42, face.depth / c.far * .6);
  ctx.fillStyle = palette.haze;
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.restore();
}

export function drawHuntFpsPlatformShadowV1(ctx: CanvasRenderingContext2D, frame: HuntFpsFrameV1,
  platform: HuntFpsPlatformV1, halfWidth: number) {
  const { camera: c, floorY } = frame;
  const drop = floorY - platform.y - platform.height;
  if (drop < 0 || floorY <= c.eyeY || !(platform.width > 0) || !(platform.height > 0)) return;
  const center = (platform.x + platform.width / 2 - c.x) * c.facing;
  const near = Math.max(c.near, center - platform.width / 2), far = Math.min(c.far, center + platform.width / 2);
  if (!(far > near) || !Number.isFinite(drop)) return;
  const scale = 2 * c.focal / (near + far);
  const y = c.horizon + (floorY - c.eyeY) * scale;
  const radius = (far - near) * (floorY - c.eyeY) * scale / (near + far);
  castShadow(ctx, c.width / 2 - drop * .14 * scale, y, (halfWidth + drop * .32) * scale,
    radius + scale * 8, .52 / (1 + drop / 220));
}
