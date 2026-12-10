/**
 * Runtime skinning layer for the ACTUAL hunting canvas.
 * Uses existing RGBA cutout as the source of the silhouette; textures tint
 * its pixels only. Source artwork, rig bones and body pivots are never changed.
 */
import { getChromaticMaterialV113, normalizeHunterChromaticsV113,
  CHROMATIC_PIGMENT_OVER_TEXTURE_V117,
  type HunterChromaticsV113, type ChromaticChannelV113,
  type ChromaticAtlasV125 } from "./hunterChromaticsV113.ts";
import type { PieceColorsV146 } from "./hunterPiecesV146.ts";
import { hasZoneColorsV148, pieceCanvasSourceV148 } from "./hunterPieceZonesV148.ts";

type Placement = { x: number; y: number; width: number; height: number };
const CANVAS_W = 256;
const CANVAS_H = 384;
const RIG_FRAME = { x: 0, y: 0, width: CANVAS_W, height: CANVAS_H };
const CHANNEL_FIELDS = {
  skin: {color:"skinHex",material:"skinMaterialId"},
  dreads: {color:"dreadHex",material:"dreadMaterialId"},
  outfit: {color:"outfitHex",material:"outfitMaterialId"},
  armor: {color:"armorHex",material:"armorMaterialId"},
  biomask: {color:"maskHex",material:"maskMaterialId"},
} as const satisfies Record<ChromaticChannelV113, {color:keyof HunterChromaticsV113;material:keyof HunterChromaticsV113}>;

type TextureLoad = { image: HTMLImageElement; status:"loading" | "ready" | "failed"; settled: Promise<void> };
const textures = new Map<string, TextureLoad>();
const MAX_RESIDENT_CHROMATIC_TEXTURES_V114 = 8;
const composed = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>();

export function chromaticCanvasDescriptorV113(
  raw: unknown, channel: ChromaticChannelV113,
): { color: string | null; texturePath: string | null; opacity: number } {
  const value = normalizeHunterChromaticsV113(raw);
  const fields = CHANNEL_FIELDS[channel];
  const texturePath = getChromaticMaterialV113(channel, value[fields.material])?.src ?? null;
  return {color:value[fields.color],texturePath,opacity:channel==="skin"?.58:channel==="dreads"?.7:channel==="biomask"?.73:.78};
}
function loadTextureV113(src: string): TextureLoad {
  const existing = textures.get(src);
  if (existing) {
    // A small LRU avoids pinning every 1254px source in long customization sessions.
    textures.delete(src);
    textures.set(src, existing);
    return existing;
  }
  if (textures.size >= MAX_RESIDENT_CHROMATIC_TEXTURES_V114) {
    const oldest = textures.keys().next().value;
    if (oldest !== undefined) textures.delete(oldest);
  }
  const image = new Image();
  const value: TextureLoad = { image, status: "loading", settled: Promise.resolve() };
  value.settled = new Promise(resolve => {
    image.onload = () => {
      value.status = image.naturalWidth > 0 && image.naturalHeight > 0 ? "ready" : "failed";
      resolve();
    };
    image.onerror = () => { value.status = "failed"; resolve(); };
  });
  textures.set(src,value);
  image.decoding="async";
  image.src=src;
  return value;
}

export function prepareChromaticMaterialV113(chromatics: unknown, channel: ChromaticChannelV113): Promise<void> {
  const { texturePath } = chromaticCanvasDescriptorV113(chromatics, channel);
  return texturePath ? loadTextureV113(texturePath).settled : Promise.resolve();
}

/** DOM rigs wait on the same approved texture records used by the hunt loop. */
export function prepareBiomaskTextureV113(chromatics: unknown): Promise<void> {
  return prepareChromaticMaterialV113(chromatics, "biomask");
}

export function prepareDreadMaterialV113(chromatics: unknown): Promise<void> {
  return prepareChromaticMaterialV113(chromatics, "dreads");
}

function biomaskTextureFrame(
  context: CanvasRenderingContext2D,
  fallback: Placement,
): Placement {
  try {
    const { data } = context.getImageData(0, 0, CANVAS_W, CANVAS_H);
    let left = CANVAS_W, right = -1, top = CANVAS_H, bottom = -1;
    for (let y = 0; y < CANVAS_H; y += 1) {
      for (let x = 0; x < CANVAS_W; x += 1) {
        if (data[(y * CANVAS_W + x) * 4 + 3] < 16) continue;
        left = Math.min(left, x); right = Math.max(right, x);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
    }
    if (right >= left && bottom >= top) {
      return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
    }
  } catch {
    // Keep the authored placement when the source pixels cannot be sampled.
  }
  return fallback;
}

function paintAtlasTileV125(
  ctx: CanvasRenderingContext2D, image: HTMLImageElement, atlas: ChromaticAtlasV125, target: Placement,
) {
  const sw=image.naturalWidth/atlas.columns, sh=image.naturalHeight/atlas.rows;
  const sx=sw*atlas.column, sy=sh*atlas.row;
  const scale = Math.max(target.width / sw, target.height / sh);
  const w = sw * scale, h = sh * scale;
  ctx.drawImage(image, sx, sy, sw, sh, target.x + (target.width - w) / 2, target.y + (target.height - h) / 2, w, h);
}
function paintCover(ctx: CanvasRenderingContext2D, image: HTMLImageElement, target: Placement) {
  const scale = Math.max(target.width / image.naturalWidth, target.height / image.naturalHeight);
  const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
  ctx.drawImage(image, target.x + (target.width - w) / 2, target.y + (target.height - h) / 2, w, h);
}

/**
 * Maps one authored bitmap into the canonical 256x384 rig frame, recolors under
 * its source alpha, then caches the result. Only called for player rig assets.
 */
export function chromaticCanvasSourceV113(
  original:HTMLImageElement,
  chromatics:unknown,
  channel:ChromaticChannelV113,
  placement?:Placement,
  baseFilter = "none",
  pieceZones: PieceColorsV146 | null = null,
): HTMLCanvasElement | null {
  const material=chromaticCanvasDescriptorV113(chromatics,channel);
  const safe=normalizeHunterChromaticsV113(chromatics);
  const selected=getChromaticMaterialV113(channel,safe[CHANNEL_FIELDS[channel].material]);
  const atlas=selected?.atlas;
  const requested = material.texturePath ? textures.has(material.texturePath) : false;
  const load = material.texturePath ? loadTextureV113(material.texturePath) : null;
  const texture = requested && load?.status === "ready" ? load.image : null;
  const zones = hasZoneColorsV148(pieceZones) ? pieceZones : null;
  // The legacy channel colour is also stored as the piece's primary colour
  // during save migration. Painting it twice would flatten the selected zones.
  // Biomasks already remove their inherited primary in biomaskZoneColorsV148.
  let color = channel !== "biomask" && zones?.primary === material.color ? null : material.color;
  if (!color && !texture) {
    const zoned = zones ? pieceCanvasSourceV148(original, zones, placement, baseFilter, { skinContinuous: channel === "skin" }) : null;
    if (zoned) return zoned;
    // Pixel access can be unavailable (privacy settings, tainted canvas). The
    // existing single-channel pigment still works in that case.
    color = material.color;
    if (!color) return null;
  }

  const key=[
    channel, color ?? "", baseFilter,
    zones ? [zones.primary, zones.secondary, zones.accent, zones.finish].join(":") : "",
    material.texturePath ?? "", texture?"ready":"pending",
    // All 12 studies share one image path; the tile must remain part of the
    // composition cache key or switching skins reuses the previous appearance.
    atlas ? [atlas.column,atlas.row,atlas.columns,atlas.rows].join(":") : "source",
    placement ? [placement.x,placement.y,placement.width,placement.height].join(":") : "full",
  ].join("|");
  let cache=composed.get(original);
  const hit=cache?.get(key);
  if(hit)return hit;
  const canvas=document.createElement("canvas");
  canvas.width=CANVAS_W;canvas.height=CANVAS_H;
  const ctx = canvas.getContext("2d", { willReadFrequently: Boolean(zones) || channel === "biomask" && Boolean(texture) });
  if(!ctx)return null;
  // Grade the original morphology before laying down custom paint. Previously
  // selecting any tint silently disabled the Super/Feral skin correction and
  // the existing armor filter in the active hunting Canvas.
  ctx.filter=baseFilter || "none";
  ctx.drawImage(original,placement?.x??0,placement?.y??0,placement?.width??CANVAS_W,placement?.height??CANVAS_H);
  ctx.filter="none";
  // Successive source-atop operations can round very translucent edge pixels
  // differently on the GPU. Keep the original alpha rather than accumulating
  // those rounding errors when material and zone overlays are combined.
  let authoredPixels: ImageData | null = null;
  if (typeof ctx.getImageData === "function") {
    try { authoredPixels = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H); } catch { /* Keep the browser's compositing fallback. */ }
  }
  ctx.globalCompositeOperation="source-atop";
  ctx.globalAlpha=material.opacity;
  // Material first, then the user pigment. The old order painted an opaque
  // material over the tint, making custom swatches ineffective in live hunts.
  // source-atop is essential: neither pass may escape the original sprite alpha.
  if(texture) {
    const frame = channel === "biomask" ? biomaskTextureFrame(ctx, placement ?? RIG_FRAME) : RIG_FRAME;
    if (atlas) paintAtlasTileV125(ctx, texture, atlas, frame);
    else paintCover(ctx, texture, frame);
  }
  if(color){
    ctx.globalAlpha=texture
      ? material.opacity * CHROMATIC_PIGMENT_OVER_TEXTURE_V117
      : material.opacity;
    ctx.fillStyle=color;
    ctx.fillRect(0,0,CANVAS_W,CANVAS_H);
  }
  if (zones) {
    const overlay = pieceCanvasSourceV148(original, zones, placement, baseFilter, { untintedTransparent: true, skinContinuous: channel === "skin" });
    if (overlay) {
      // Keep the material's grain visible inside pigments and leave the
      // unpainted zones available for the shell finish.
      ctx.globalAlpha = texture ? 0.58 : 1;
      ctx.drawImage(overlay, 0, 0);
    }
  }
  ctx.globalCompositeOperation="source-over";
  ctx.globalAlpha=1;
  if (authoredPixels && authoredPixels.data?.length === CANVAS_W * CANVAS_H * 4) {
    const painted = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    for (let i = 3; i < painted.data.length; i += 4) painted.data[i] = authoredPixels.data[i];
    ctx.putImageData(painted, 0, 0);
  }
  if(!cache){cache=new Map();composed.set(original,cache);}
  // Avoid unbounded user-driven color variations occupying GPU memory.
  if(cache.size>=16)cache.clear();
  cache.set(key,canvas);
  return canvas;
}
