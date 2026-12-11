/**
 * Shared colour compositor for cropped variant/arsenal sprites. Unlike the
 * legacy rig compositor, the result has the source bitmap's native rectangle:
 * crowns, tails and weapons are never clipped to the 256 × 384 body frame.
 */
import { getChromaticMaterialV113, normalizeHunterChromaticsV113,
  type ChromaticChannelV113, type ChromaticMaterialV113 } from "./hunterChromaticsV113.ts";
import { type PieceColorsV146 } from "./hunterPiecesV146.ts";
import { hasZoneColorsV148, recolorPlateAutoV148 } from "./hunterPieceZonesV148.ts";
import { HUNTER_SKIN_ZONE_STATS_V264 } from "./hunterSkinPigmentV264";

export interface NativeHunterColorOptions {
  readonly colors?: PieceColorsV146 | null;
  readonly chromatics?: unknown;
  readonly channel: ChromaticChannelV113;
  /** Source crop in rig pixels; keeps a shared skin material aligned across limbs. */
  readonly placement?: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
}

const FIELDS = {
  skin: ["skinHex", "skinMaterialId"], dreads: ["dreadHex", "dreadMaterialId"],
  outfit: ["outfitHex", "outfitMaterialId"], armor: ["armorHex", "armorMaterialId"],
  biomask: ["maskHex", "maskMaterialId"],
} as const;
const MATERIAL_STRENGTH = { skin: .58, dreads: .7, outfit: .78, armor: .78, biomask: .73 } as const;
type TextureRecord = { readonly image: HTMLImageElement; ready: boolean; readonly settled: Promise<void> };
const textures = new Map<string, TextureRecord>();
const MAX_TEXTURES = 12;
const sourceIds = new WeakMap<object, number>();
let nextSourceId = 0;
const cache = new Map<string, { canvas: HTMLCanvasElement; pixels: number }>();
let cachedPixels = 0;
// One UHD actor plus two produced weapons must fit together. A 4 MP cache
// evicted the first weapon before the next animation frame could reuse it.
const MAX_CANVASES = 128;
const MAX_CACHED_PIXELS = 16 * 1024 * 1024;

function descriptor({ chromatics, channel, colors }: NativeHunterColorOptions) {
  const safe = normalizeHunterChromaticsV113(chromatics);
  const [hex, material] = FIELDS[channel];
  return {
    material: getChromaticMaterialV113(channel, safe[material]),
    colors: { primary: colors?.primary ?? safe[hex], secondary: colors?.secondary ?? null,
      accent: colors?.accent ?? null, light: null, ...(colors?.finish ? { finish: colors.finish } : {}) } satisfies PieceColorsV146,
  };
}

function texture(src: string): TextureRecord | null {
  if (typeof Image === "undefined") return null;
  const previous = textures.get(src);
  if (previous) { textures.delete(src); textures.set(src, previous); return previous; }
  if (textures.size >= MAX_TEXTURES) textures.delete(textures.keys().next().value!);
  const image = new Image();
  let settle: () => void = () => {};
  const record: TextureRecord = { image, ready: false, settled: new Promise<void>(resolve => { settle = resolve; }) };
  textures.set(src, record);
  image.decoding = "async";
  image.onload = () => { record.ready = image.naturalWidth > 0 && image.naturalHeight > 0; settle(); };
  image.onerror = settle;
  image.src = src;
  return record;
}

/** DOM and Canvas share approved paths; rejected/absent materials never load. */
export function prepareNativeHunterColorMaterial(chromatics: unknown, channel: ChromaticChannelV113): Promise<void> {
  const selected = descriptor({ chromatics, channel }).material;
  return selected?.src ? texture(selected.src)?.settled ?? Promise.resolve() : Promise.resolve();
}

function paintMaterial(context: CanvasRenderingContext2D, image: HTMLImageElement, material: ChromaticMaterialV113,
  width: number, height: number, placement: NativeHunterColorOptions["placement"]) {
  const atlas = material.atlas;
  const sw = image.naturalWidth / (atlas?.columns ?? 1), sh = image.naturalHeight / (atlas?.rows ?? 1);
  const sx = sw * (atlas?.column ?? 0), sy = sh * (atlas?.row ?? 0);
  // Body/outfit crops share the same 256×384 material coordinate space.
  // A mask or independent weapon instead uses its own authored rectangle.
  const target = placement ? { x: -placement.x * width / placement.width, y: -placement.y * height / placement.height,
    width: 256 * width / placement.width, height: 384 * height / placement.height } : { x: 0, y: 0, width, height };
  const scale = Math.max(target.width / sw, target.height / sh);
  const w = sw * scale, h = sh * scale;
  context.drawImage(image, sx, sy, sw, sh, target.x + (target.width - w) / 2,
    target.y + (target.height - h) / 2, w, h);
}

/** Preserve authored alpha exactly, and keep source shading under the material. */
export function blendNativeHunterMaterialPixels(authored: Uint8ClampedArray, material: Uint8ClampedArray,
  strength: number): Uint8ClampedArray {
  const result = new Uint8ClampedArray(authored);
  if (material.length !== authored.length) return result;
  const amount = Math.max(0, Math.min(1, strength));
  for (let i = 0; i < authored.length; i += 4) {
    if (!authored[i + 3] || !material[i + 3]) continue;
    const luminance = (.299 * authored[i] + .587 * authored[i + 1] + .114 * authored[i + 2]) / 255;
    const mix = amount * material[i + 3] / 255;
    for (let channel = 0; channel < 3; channel++) {
      const pigment = material[i + channel];
      const shaded = luminance <= .5 ? pigment * luminance * 2
        : pigment + (255 - pigment) * (luminance - .5) * 2;
      result[i + channel] = authored[i + channel] * (1 - mix) + shaded * mix;
    }
  }
  return result;
}

/** Null means the caller should draw its exact unmodified source/fallback. */
export function nativeHunterColorCanvasSource(original: HTMLImageElement | HTMLCanvasElement,
  options: NativeHunterColorOptions): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const resolved = descriptor(options);
  const loaded = resolved.material?.src ? texture(resolved.material.src) : null;
  const material = loaded?.ready ? resolved.material : null;
  if (!material && !hasZoneColorsV148(resolved.colors)) return null;
  const width = "naturalWidth" in original ? original.naturalWidth : original.width;
  const height = "naturalHeight" in original ? original.naturalHeight : original.height;
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) return null;
  let sourceId = sourceIds.get(original);
  if (sourceId === undefined) { sourceId = ++nextSourceId; sourceIds.set(original, sourceId); }
  const p = options.placement;
  const key = JSON.stringify([sourceId, width, height, options.channel, resolved.colors, material?.id,
    p?.x, p?.y, p?.width, p?.height]);
  const hit = cache.get(key);
  if (hit) { cache.delete(key); cache.set(key, hit); return hit.canvas; }
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  try {
    context.drawImage(original, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height);
    if (!pixels?.data || pixels.data.length !== width * height * 4) return null;
    let composed: Uint8ClampedArray = pixels.data;
    if (material && loaded) {
      context.clearRect(0, 0, width, height);
      paintMaterial(context, loaded.image, material, width, height, options.placement);
      const materialPixels = context.getImageData(0, 0, width, height);
      composed = blendNativeHunterMaterialPixels(pixels.data, materialPixels.data, MATERIAL_STRENGTH[options.channel]);
    }
    // Applying pigment last keeps both a selected material and custom colour visible.
    pixels.data.set(recolorPlateAutoV148(composed, resolved.colors,
      options.channel === "skin" ? HUNTER_SKIN_ZONE_STATS_V264 : undefined));
    context.putImageData(pixels, 0, 0);
  } catch { return null; }
  const pixels = width * height;
  while (cache.size && (cache.size >= MAX_CANVASES || cachedPixels + pixels > MAX_CACHED_PIXELS)) {
    const oldest = cache.keys().next().value!;
    cachedPixels -= cache.get(oldest)!.pixels;
    cache.delete(oldest);
  }
  if (pixels <= MAX_CACHED_PIXELS) { cache.set(key, { canvas, pixels }); cachedPixels += pixels; }
  return canvas;
}
