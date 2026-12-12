import { environmentPropDrawPlan } from "../environmentPropDrawing.ts";
import type { EnvironmentPropRuntimeAsset } from "../environmentPropRuntimeData.ts";
import { HUNT_CUSTOM_MATERIAL_PALETTES_V1 } from "../huntCustomMaterialsV1.ts";
import { markVisionImageImmutable, registerVisionImage } from "../visionCanvas.ts";
import type { HuntCustomMaterialsV1 } from "../systems/huntCustomLevelV1.ts";
import type { HuntFpsFrameV1, HuntFpsPlatformFaceV1, HuntFpsPlatformV1, HuntFpsRectV1 } from "./huntFirstPersonV1.ts";
import { drawHuntLedgeGrainV1 } from "./huntGroundV1.ts";

type ReliefKind = "cover" | "rubble" | "climb" | "ledge" | "basaltLip" | "basaltPier";
export type HuntFpsReliefV1 = Partial<Record<ReliefKind, HTMLImageElement | null>>;
type Palette = HuntFpsFrameV1["palette"];

/** Resolve only the material families requested by this native level. The
 * caller owns the per-hunt bank, just as it owns the floor and panorama. */
export function loadHuntFpsReliefV1(materials: HuntCustomMaterialsV1 | undefined,
  catalogue: readonly EnvironmentPropRuntimeAsset[], load: (url: string) => Promise<HTMLImageElement | null>, volcanic = false): HuntFpsReliefV1 {
  const bank: HuntFpsReliefV1 = {};
  function request(kind: ReliefKind, id: string, biome = "desert") {
    const source = catalogue.find(a => a.id === "environment-prop-v19-" + biome + "-" + id);
    if (source) void load(source.runtimeUrl).then(image => { bank[kind] = image; });
  }
  if (volcanic || materials?.ledge === "ash-basalt" || materials?.ledge === "cave-basalt") {
    request("basaltLip", "plt-basalt-slab-01-low-wide", "volcano");
    request("basaltPier", "plt-basalt-slab-02-high-narrow", "volcano");
  }
  if (!materials) return bank;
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

export function drawHuntFpsMarginStoneV1(ctx: CanvasRenderingContext2D, image: HTMLImageElement, palette: Palette,
  width: number, height: number) {
  ctx.drawImage(litProp(ctx, image, palette), 24, 24, image.naturalWidth - 48, image.naturalHeight - 48, -width * .5, 0, width, height);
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
export function drawHuntFpsRockV1(ctx: CanvasRenderingContext2D, bounds: HuntFpsRectV1, kind: "cover" | "climb" | "rubble",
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
  if (face.kind !== "front" || platform.collision !== "one-way") return false;
  const bank = frame.scenery;
  const assigned = frame.relief?.basaltLip ?? (platform.id && bank?.platformImage?.(platform.id));
  const image = assigned || frame.relief?.ledge;
  const plate = platform.material === "root" ? bank?.root : platform.material === "metal" ? bank?.metal : bank?.stone;
  const c = frame.camera, scale = c.focal / face.near;
  const width = 2 * halfWidth * scale, height = platform.height * scale;
  const x = c.width / 2 - width / 2, y = c.horizon + (platform.y - c.eyeY) * scale;
  if (assigned || (!image && plate && !frame.materials)) {
    const source = assigned || plate!;
    const padding = assigned ? 24 : 0;
    const sw = source.naturalWidth - padding * 2, sh = source.naturalHeight - padding * 2;
    if (sw <= 0 || sh <= 0) return false;
    const lip = Math.min(sh, sw * height / width);
    ctx.drawImage(source, padding, padding + (assigned ? 0 : sh * .04), sw, lip, x, y, width, height);
    return true;
  }
  if (!image?.naturalWidth || !image.naturalHeight) return false;
  const plan = environmentPropDrawPlan(image.naturalWidth, image.naturalHeight, "platform", { x, y, width, height });
  if (!plan) return false;
  const { source } = plan, w = plan.clip?.width ?? width, h = w * source.height / source.width;
  if (h < height * .8 || h > height * 1.6) return false;
  drawStone(ctx, image, frame.palette, source, x + (width - w) / 2, y, w, h);
  return true;
}

/** Longitudinal joints are fixed to the real platform, including when a
 * camera is already underneath it. No groove is placed at a clip plane. */
function shadeSpan(ctx: CanvasRenderingContext2D, frame: HuntFpsFrameV1, platform: HuntFpsPlatformV1,
  face: HuntFpsPlatformFaceV1, lip: string) {
  const {camera: c} = frame;
  const half = platform.collision === "solid" && platform.height >= 96 ? 115 : 80;
  const horizontal = face.kind === "top" || face.kind === "underside";
  const ceiling = face.kind === "underside", side = face.kind === "left" ? -1 : 1;
  const base = platform.y + (ceiling ? platform.height : 0) - c.eyeY;
  if (face.kind === "front" || face.near > 1450) return;
  const pitch = platform.material === "root" ? 62 : 98;
  const from = c.x + c.facing * face.near, to = c.x + c.facing * Math.min(face.far, 1450);
  const first = Math.max(1, Math.ceil((Math.min(from, to) - platform.x) / pitch));
  const last = Math.min(first + 16, Math.floor((Math.max(from, to) - platform.x) / pitch));
  for (let i = first; i <= last; i++) {
    const depth = (platform.x + i * pitch - c.x) * c.facing;
    if (depth < face.near || depth >= face.far) continue;
    const k = c.focal / depth, x = c.width * .5, y = c.horizon + base * k;
    const breadth = Math.min(k * 12, Math.abs(horizontal ? base : half) * k * 13 / depth);
    if (breadth < .5) continue;
    ctx.fillStyle = "#0e0a09"; ctx.globalAlpha = ceiling ? .63 : .39;
    if (horizontal) ctx.fillRect(x - half * k, y - breadth * .5, 2 * half * k, breadth);
    else ctx.fillRect(x + side * half * k - breadth * .5, y, breadth, platform.height * k);
    ctx.fillStyle = lip; ctx.globalAlpha = .44;
    if (horizontal) ctx.fillRect(x - half * k, y + breadth * .31, 2 * half * k, breadth * .17);
    else ctx.fillRect(x + side * half * k + breadth * .31, y, breadth * .17, platform.height * k);
  }
  if (!ceiling) return;
  // Paired recessed edges on the underside, converging at the true horizon.
  for (const sign of [-1, 1]) {
    const near = c.focal / face.near, far = c.focal / face.far;
    const a = sign * half * .85, b = sign * half * .71;
    ctx.beginPath(); ctx.moveTo(c.width * .5 + near * a, c.horizon + near * base);
    ctx.lineTo(c.width * .5 + far * a, c.horizon + far * base);
    ctx.lineTo(c.width * .5 + far * b, c.horizon + far * base);
    ctx.lineTo(c.width * .5 + near * b, c.horizon + near * base);
    ctx.closePath(); ctx.fillStyle = "#100e0b"; ctx.globalAlpha = .49; ctx.fill();
  }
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
  if (frame.scenery && bottom - top >= 5 && right - left >= 5) shadeSpan(ctx, frame, platform, face, material?.lip ?? palette.haze);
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
