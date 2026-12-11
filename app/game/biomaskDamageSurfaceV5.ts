import { HUNTER_MASK_EYE_SOCKETS, type HunterEyePoint } from './hunterMaskEyes.ts';
import { markVisionImageImmutable } from './visionCanvas.ts';

export interface BiomaskDamageCropV5 { x: number; y: number; width: number; height: number }
export interface BiomaskDamageSourceV5 {
  image: HTMLImageElement | HTMLCanvasElement;
  /** Source pixels mapped to the entire caller placement, as in drawImage's crop overload. */
  crop?: BiomaskDamageCropV5;
  /** Required for a mutable canvas. Change this value after every pixel change. */
  revision?: string;
}
export type BiomaskDamageStageV5 = 1 | 2 | 3;
export type BiomaskDamagePolygonV5 = readonly HunterEyePoint[];
export const BIOMASK_DAMAGE_CACHE_V5 = Object.freeze({ maxSide: 512, maxEntries: 32, maxPixels: 8_388_608 });
const cracks: readonly (readonly HunterEyePoint[])[] = [
  [[.55, .28], [.60, .40], [.56, .48], [.64, .58]],
  [[.56, .48], [.43, .52], [.38, .67]],
  [[.60, .40], [.73, .37], [.80, .48]],
];

export function biomaskDamageStageV5(condition: number): BiomaskDamageStageV5 | null {
  if (!Number.isFinite(condition) || condition >= 75) return null;
  const severity = Math.min(1, Math.max(0, (75 - condition) / 75));
  return severity > .8 ? 3 : severity > .4 ? 2 : 1;
}

/** Bounds in the measured raster, never the old classic full-atlas rectangle. */
export function measureBiomaskDamageAlphaV5(alpha: Uint8Array, width: number, height: number): BiomaskDamageCropV5 | null {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 ||
    width > BIOMASK_DAMAGE_CACHE_V5.maxSide || height > BIOMASK_DAMAGE_CACHE_V5.maxSide || alpha.length !== width * height) return null;
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (alpha[y * width + x] < 16) continue;
    left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
  }
  return right < left ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

function insidePolygon(x: number, y: number, polygon: BiomaskDamagePolygonV5): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** The real renderer uses these pixels. Source alpha and exclusions only remove
 * overlay ink; they never alter the source art, its lenses or its brightness. */
export function buildBiomaskDamagePixelsV5(
  alpha: Uint8Array, width: number, height: number, stage: BiomaskDamageStageV5,
  exclusions: readonly BiomaskDamagePolygonV5[] = [],
): Uint8ClampedArray | null {
  const bounds = measureBiomaskDamageAlphaV5(alpha, width, height);
  if (!bounds || ![1, 2, 3].includes(stage)) return null;
  const segments = cracks.slice(0, stage).flatMap(points => points.slice(1).map((end, i) => {
    const start = points[i];
    const x = bounds.x + start[0] * bounds.width, y = bounds.y + start[1] * bounds.height;
    const dx = (end[0] - start[0]) * bounds.width, dy = (end[1] - start[1]) * bounds.height;
    return { x, y, dx, dy, lengthSq: dx * dx + dy * dy };
  }));
  const radius = Math.max(.7, bounds.width * .014) / 2;
  const pixels = new Uint8ClampedArray(width * height * 4);
  let ink = false;
  // Only the small crack envelope needs distance evaluation. Rounded segment
  // ends preserve the previous three connected polylines without random seeds.
  const left = Math.max(0, Math.floor(bounds.x + bounds.width * .38 - radius - 1));
  const right = Math.min(width - 1, Math.ceil(bounds.x + bounds.width * .80 + radius + 1));
  const top = Math.max(0, Math.floor(bounds.y + bounds.height * .28 - radius - 1));
  const bottom = Math.min(height - 1, Math.ceil(bounds.y + bounds.height * .67 + radius + 1));
  for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
    const sourceAlpha = alpha[y * width + x];
    if (!sourceAlpha || exclusions.some(polygon => insidePolygon(x + .5, y + .5, polygon))) continue;
    let coverage = 0;
    for (const segment of segments) {
      const t = Math.max(0, Math.min(1, ((x + .5 - segment.x) * segment.dx + (y + .5 - segment.y) * segment.dy) / segment.lengthSq));
      const distance = Math.hypot(x + .5 - segment.x - t * segment.dx, y + .5 - segment.y - t * segment.dy);
      coverage = Math.max(coverage, Math.min(1, Math.max(0, radius + .5 - distance)));
    }
    const opacity = Math.round(sourceAlpha * coverage);
    if (!opacity) continue;
    const offset = (y * width + x) * 4;
    pixels[offset] = 24; pixels[offset + 1] = 26; pixels[offset + 2] = 22; pixels[offset + 3] = opacity;
    ink = true;
  }
  return ink ? pixels : null;
}

/** Only this project's exact registered URL can supply an opaque-lens contour.
 * An unrelated host, transformed URL or unknown mask receives no guessed eyes. */
export function biomaskDamageLensContoursV5(sourceUrl: string, baseUrl?: string): readonly BiomaskDamagePolygonV5[] {
  let path = sourceUrl;
  if (!sourceUrl.startsWith('/game/')) {
    try {
      if (!baseUrl) return [];
      const base = new URL(baseUrl), url = new URL(sourceUrl, base);
      if (url.origin !== base.origin || url.search || url.hash) return [];
      path = url.pathname;
    } catch { return []; }
  }
  return Object.values(HUNTER_MASK_EYE_SOCKETS).find(registration => registration.source === path)?.lenses ?? [];
}

interface SourceDescription {
  key: string; width: number; height: number; crop: BiomaskDamageCropV5; url: string;
}
interface SurfaceEntry {
  width: number; height: number; alpha: Uint8Array | null;
  exclusions: readonly BiomaskDamagePolygonV5[];
  surfaces: Map<BiomaskDamageStageV5, HTMLCanvasElement | null>;
  pixels: number;
}
const ids = new WeakMap<object, number>();
let nextId = 1, cachedPixels = 0;
const entries = new Map<string, SurfaceEntry>();

function describeSource(source: BiomaskDamageSourceV5): SourceDescription | null {
  const image = source.image;
  if (!image || typeof image !== 'object') return null;
  const isImage = 'naturalWidth' in image;
  if (isImage && !image.complete) return null;
  if (!isImage && (typeof image.getContext !== 'function' || typeof source.revision !== 'string' || source.revision.length === 0)) return null;
  const width = isImage ? image.naturalWidth : image.width, height = isImage ? image.naturalHeight : image.height;
  const url = isImage ? image.currentSrc || image.src : '';
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 || (isImage && !url)) return null;
  const crop = source.crop ?? { x: 0, y: 0, width, height };
  if (!Object.values(crop).every(Number.isFinite) || crop.x < 0 || crop.y < 0 || crop.width <= 0 || crop.height <= 0 ||
    crop.x + crop.width > width || crop.y + crop.height > height) return null;
  let id = ids.get(image);
  if (id == null) { id = nextId++; ids.set(image, id); }
  // Both readiness and currentSrc are read on every use. A source swap cannot
  // silently reuse the previous silhouette, even on the same DOM image object.
  return { key: JSON.stringify([id, url, width, height, crop.x, crop.y, crop.width, crop.height, source.revision ?? '']), width, height, crop, url };
}

function trimCache(): void {
  while (entries.size > BIOMASK_DAMAGE_CACHE_V5.maxEntries || cachedPixels > BIOMASK_DAMAGE_CACHE_V5.maxPixels) {
    const first = entries.keys().next().value;
    if (first === undefined) break;
    const entry = entries.get(first)!;
    cachedPixels -= entry.pixels; entries.delete(first);
    // Do not resize or reuse an evicted surface: vision caches may still hold
    // its immutable identity, or a previously copied frame may reference it.
  }
}

function measureSource(source: BiomaskDamageSourceV5, description: SourceDescription): SurfaceEntry {
  const { crop } = description;
  const scale = Math.min(1, BIOMASK_DAMAGE_CACHE_V5.maxSide / Math.max(crop.width, crop.height));
  const width = Math.max(1, Math.round(crop.width * scale)), height = Math.max(1, Math.round(crop.height * scale));
  const entry: SurfaceEntry = { width, height, alpha: null, exclusions: [], surfaces: new Map(), pixels: 0 };
  try {
    const raster = document.createElement('canvas'); raster.width = width; raster.height = height;
    const context = raster.getContext('2d', { willReadFrequently: true });
    if (!context) return entry;
    context.drawImage(source.image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
    const rgba = context.getImageData(0, 0, width, height).data;
    if (rgba.length !== width * height * 4) return entry;
    const alpha = new Uint8Array(width * height);
    for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[i * 4 + 3];
    if (!measureBiomaskDamageAlphaV5(alpha, width, height)) return entry;
    entry.alpha = alpha; entry.pixels = width * height;
    entry.exclusions = biomaskDamageLensContoursV5(description.url, document.baseURI).map(polygon =>
      polygon.map(([x, y]) => [
        (x * description.width - crop.x) * width / crop.width,
        (y * description.height - crop.y) * height / crop.height,
      ] as const));
  } catch { /* Missing, tainted or unreadable art never becomes a floating crack. */ }
  return entry;
}

/** Lazily builds an immutable, alpha-clipped shell overlay. Rendering at a new
 * position or opacity does not read pixels or progress any simulation clock. */
export function biomaskDamageSurfaceV5(source: BiomaskDamageSourceV5 | null, condition: number): HTMLCanvasElement | null {
  const stage = biomaskDamageStageV5(condition);
  if (!stage || !source || typeof document === 'undefined') return null;
  const description = describeSource(source);
  if (!description) return null;
  let entry = entries.get(description.key);
  if (!entry) {
    entry = measureSource(source, description); entries.set(description.key, entry); cachedPixels += entry.pixels;
  } else { entries.delete(description.key); entries.set(description.key, entry); }
  if (!entry.alpha) { trimCache(); return null; }
  if (entry.surfaces.has(stage)) return entry.surfaces.get(stage) ?? null;
  let surface: HTMLCanvasElement | null = null;
  try {
    const pixels = buildBiomaskDamagePixelsV5(entry.alpha, entry.width, entry.height, stage, entry.exclusions);
    if (pixels) {
      const canvas = document.createElement('canvas'); canvas.width = entry.width; canvas.height = entry.height;
      const context = canvas.getContext('2d');
      if (context) {
        const imageData = context.createImageData(entry.width, entry.height); imageData.data.set(pixels);
        context.putImageData(imageData, 0, 0);
        markVisionImageImmutable(canvas); surface = canvas;
        entry.pixels += entry.width * entry.height; cachedPixels += entry.width * entry.height;
      }
    }
  } catch { /* Preserve the scene and caller state if a canvas cannot be built. */ }
  entry.surfaces.set(stage, surface); trimCache();
  return surface;
}
