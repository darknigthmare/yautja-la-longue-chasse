/** Existing cosmetic patterns, marks and decals, clipped to their actual Pit source layer. */
import type { HunterAppearance } from "./types";
import type { PitPersonalArtLayer } from "./pitPersonalFighterArt";
import { markColorV146, markLayerV146, markStrokesV146 } from "./hunterMarksArtV146";
import { SKIN_PATTERN_OPACITY, SKIN_PATTERN_TILE_SIZE, skinPatternPaint } from "./hunterSkinPatterns";
import { DECAL_ANCHORS_V133, DECAL_ATLAS_PATH_V133, decalOfPaletteV133 } from "./yautjaDecalsV133";
import { hunterMaskRigPlacement } from "./hunterVisuals";
import type { HunterMarkIdV146 } from "./systems/hunterCustomizationV146";

const cache = new Map<string, HTMLCanvasElement>();
const sourceIds = new WeakMap<object, number>();
let lastId = 0;
const FRAME = { x: 0, y: 0, width: 256, height: 384 };
const rigSources = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>();

/** The neutral and painted native plates use the same registration sampling.
 * Otherwise toggling a pigment changes translucent edges after bone rotation. */
export function pitPersonalRigSource(image: HTMLImageElement, layer: PitPersonalArtLayer): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const p = layer.placement ?? FRAME, key = JSON.stringify([p, layer.filter]);
  const hit = rigSources.get(image)?.get(key); if (hit) return hit;
  const canvas = document.createElement("canvas"); canvas.width = 256; canvas.height = 384;
  const context = canvas.getContext("2d"); if (!context) return null;
  context.filter = layer.filter || "none"; context.drawImage(image, p.x, p.y, p.width, p.height);
  let entries = rigSources.get(image); if (!entries) { entries = new Map(); rigSources.set(image, entries); }
  if (entries.size >= 8) entries.clear(); entries.set(key, canvas);
  return canvas;
}

/** Full-rig native overlays keep their original UVs. Modular references have
 * no certified mark/decal UVs, so this adapter never guesses them onto armor. */
export function pitPersonalDecoratedSource(source: HTMLImageElement | HTMLCanvasElement, original: HTMLImageElement,
  layer: PitPersonalArtLayer, appearance: HunterAppearance, images: ReadonlyMap<string, HTMLImageElement>): CanvasImageSource | null {
  if (layer.part || layer.produced || typeof document === "undefined") return null;
  const pattern = layer.body ? appearance.skinPatternIdV146 : null;
  const decal = layer.decalZone ? decalOfPaletteV133(layer.decalZone, appearance.chromaticsV113) : null;
  const atlas = decal ? images.get(DECAL_ATLAS_PATH_V133) : null;
  const marksLayer = layer.id === "mask" ? "biomask" : layer.id === "body-head" ? "skin" : null;
  const marks = Object.entries(appearance.marksV146 ?? {}).filter(([id]) => marksLayer && markLayerV146(id as HunterMarkIdV146) === marksLayer);
  if ((!pattern || typeof Path2D === "undefined") && !atlas && (!marks.length || typeof Path2D === "undefined") && !layer.wrapMask) return null;
  let sourceId = sourceIds.get(source);
  if (!sourceId) { sourceId = ++lastId; sourceIds.set(source, sourceId); }
  const key = JSON.stringify([sourceId, layer.id, pattern, appearance.piecesV146?.["skin-pattern"], decal?.id, marks]);
  const hit = cache.get(key);
  if (hit) { cache.delete(key); cache.set(key, hit); return hit; }
  const canvas = document.createElement("canvas"); canvas.width = 256; canvas.height = 384;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  const p = layer.placement ?? FRAME;
  if (source === original) {
    context.filter = layer.filter || "none";
    context.drawImage(source, p.x, p.y, p.width, p.height);
    context.filter = "none";
  } else context.drawImage(source, 0, 0, 256, 384);
  // Every overlay is source-atop; restore source alpha after GPU rounding.
  let authored: ImageData;
  try { authored = context.getImageData(0, 0, 256, 384); }
  catch { return null; }
  if (!authored?.data || authored.data.length !== 256 * 384 * 4) return null;
  context.globalCompositeOperation = "source-atop";
  if (pattern && typeof Path2D !== "undefined") {
    const tile = document.createElement("canvas"); tile.width = tile.height = SKIN_PATTERN_TILE_SIZE;
    const local = tile.getContext("2d");
    if (local) {
      for (const paint of skinPatternPaint(pattern, appearance.piecesV146?.["skin-pattern"])) {
        const path = new Path2D(paint.path);
        if (paint.strokeWidth) { local.lineWidth = paint.strokeWidth; local.strokeStyle = paint.color; local.stroke(path); }
        else { local.fillStyle = paint.color; local.fill(path); }
      }
      // Shade through multiply in a separate layer, keeping only the owner alpha.
      const shaded = document.createElement("canvas"); shaded.width = 256; shaded.height = 384;
      const shade = shaded.getContext("2d");
      if (shade) {
        shade.drawImage(canvas, 0, 0); shade.globalCompositeOperation = "multiply";
        shade.globalAlpha = SKIN_PATTERN_OPACITY;
        const fill = shade.createPattern(tile, "repeat");
        if (fill) { shade.fillStyle = fill; shade.fillRect(0, 0, 256, 384); }
        context.drawImage(shaded, 0, 0);
      }
    }
  }
  if (decal && atlas && layer.decalZone) {
    const anchor = DECAL_ANCHORS_V133[layer.decalZone], a = decal.atlas;
    const width = atlas.naturalWidth / a.columns, height = atlas.naturalHeight / a.rows;
    context.globalAlpha = .82;
    context.drawImage(atlas, a.column * width, a.row * height, width, height, anchor.x, anchor.y, anchor.width, anchor.height);
  }
  if (marks.length && typeof Path2D !== "undefined") {
    const anchor = hunterMaskRigPlacement(appearance.biomaskId ?? "jungle", appearance.bodyMorphId, appearance.headStyleId);
    context.globalAlpha = .9; context.lineCap = "round"; context.lineJoin = "round";
    for (const [id, value] of marks) for (const stroke of markStrokesV146(id as HunterMarkIdV146, anchor)) {
      const color = markColorV146(id as HunterMarkIdV146, value.color), path = new Path2D(stroke.d);
      if (stroke.fill) { context.fillStyle = color; context.fill(path); }
      else { context.strokeStyle = color; context.lineWidth = stroke.width; context.stroke(path); }
    }
  }
  context.globalCompositeOperation = "source-over"; context.globalAlpha = 1;
  const painted = context.getImageData(0, 0, 256, 384);
  for (let i = 3; i < painted.data.length; i += 4) painted.data[i] = authored.data[i];
  context.putImageData(painted, 0, 0);
  if (layer.wrapMask) {
    const mask = images.get(layer.wrapMask);
    if (mask) { context.globalCompositeOperation = "destination-in"; context.drawImage(mask, 0, 0, 256, 384); }
  }
  if (cache.size >= 96) cache.delete(cache.keys().next().value!);
  cache.set(key, canvas);
  return canvas;
}
