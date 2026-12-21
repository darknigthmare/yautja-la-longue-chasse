/** Shared painted native cutouts for hunting and traversal; source files remain intact. */
import { nativeHunterColorCanvasSource } from './hunterNativeColorCanvas';
import { SKIN_PATTERN_OPACITY, SKIN_PATTERN_TILE_SIZE, skinPatternPaint } from './hunterSkinPatterns';
import { userHunterColorDescriptor, userHunterHasColors, type UserHunterColorDescriptor } from './userHunterColors';
import { drawUserHunterVariantLayer, USER_HUNTER_BODY_SLOTS, type UserHunterLayer, type UserHunterPart } from './userHunterVariants';
import { markVisionImageImmutable } from './visionCanvas';
import type { HunterAppearance } from './types';
import { userHunterSourceBitmapV1 } from './userHunterSourceRectV1';

const patterned = new WeakMap<HTMLImageElement | HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
const tiles = new Map<string, HTMLCanvasElement>();
const patternSlots = new Set<UserHunterPart['slot']>(USER_HUNTER_BODY_SLOTS);
const rigPlacement = { x: 0, y: 0, width: 256, height: 384 };
export type UserHunterPaintPartV251 = Pick<UserHunterPart, 'slot' | 'placement' | 'sourceRect' | 'carriedWeaponEntryId'>;
export type UserHunterPaintAppearanceV251 = Pick<HunterAppearance,
  'presetId' | 'biomaskId' | 'chromaticsV113' | 'piecesV146' | 'skinPatternIdV146' | 'userVariant' | 'weaponSkinsV5'>
  & Partial<Pick<HunterAppearance,'skinId'|'dreadTintId'>>;

/** A local original selection retains the exact authored anatomy, including its markings. */
export function userHunterPartSkinPatternV251(part: UserHunterPaintPartV251,
  appearance: UserHunterPaintAppearanceV251, descriptor = userHunterColorDescriptor(appearance, part)) {
  return descriptor.mode !== 'original' && !part.carriedWeaponEntryId && patternSlots.has(part.slot)
    ? appearance.skinPatternIdV146 ?? null : null;
}

/** Accept the full part for carried weapons; the old slot-only call remains supported. */
export function userHunterPartNeedsComposedSurfaceV251(partOrSlot: UserHunterPaintPartV251 | UserHunterPart['slot'],
  appearance: UserHunterPaintAppearanceV251): boolean {
  const part = typeof partOrSlot === 'string' ? { slot: partOrSlot, placement: rigPlacement } : partOrSlot;
  const descriptor = userHunterColorDescriptor(appearance, part);
  return userHunterHasColors(descriptor) || !!userHunterPartSkinPatternV251(part, appearance, descriptor);
}

function skinPatternSource(image: HTMLImageElement | HTMLCanvasElement, part: UserHunterPaintPartV251,
  appearance: UserHunterPaintAppearanceV251, descriptor: UserHunterColorDescriptor): HTMLCanvasElement | null {
  const pattern = userHunterPartSkinPatternV251(part, appearance, descriptor);
  if (!pattern || typeof document === 'undefined' || typeof Path2D === 'undefined') return null;
  const width = 'naturalWidth' in image ? image.naturalWidth : image.width;
  const height = 'naturalHeight' in image ? image.naturalHeight : image.height;
  const p = part.placement;
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0
    || ![p.x, p.y, p.width, p.height].every(Number.isFinite) || p.width <= 0 || p.height <= 0) return null;
  const colors = appearance.piecesV146?.['skin-pattern'];
  const tileKey = JSON.stringify([pattern, colors?.primary, colors?.secondary]);
  const key = JSON.stringify([tileKey, width, height, p.x, p.y, p.width, p.height]);
  const cached = patterned.get(image)?.get(key);
  if (cached) return cached;
  let tile = tiles.get(tileKey);
  if (!tile) {
    tile = document.createElement('canvas'); tile.width = tile.height = SKIN_PATTERN_TILE_SIZE;
    const paint = tile.getContext('2d'); if (!paint) return null;
    for (const layer of skinPatternPaint(pattern, colors)) {
      const path = new Path2D(layer.path);
      if (layer.strokeWidth) { paint.lineWidth = layer.strokeWidth; paint.strokeStyle = layer.color; paint.stroke(path); }
      else { paint.fillStyle = layer.color; paint.fill(path); }
    }
    if (tiles.size >= 24) tiles.clear();
    tiles.set(tileKey, tile);
  }
  // Keep the native source rectangle. A tail/crown or an off-frame body crop
  // must never be flattened into (and clipped by) the 256x384 rig rectangle.
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true }); if (!context) return null;
  try {
    context.drawImage(image, 0, 0, width, height);
    const fill = context.createPattern(tile, 'repeat'); if (!fill) return null;
    // Multiply opaque source RGB and restore its authored alpha exactly.
    // A separate translucent overlay would thicken the cutout's soft edges.
    const source = context.getImageData(0, 0, width, height), alpha = new Uint8Array(width * height);
    for (let pixel = 0; pixel < alpha.length; pixel++) {
      const index = pixel * 4 + 3; alpha[pixel] = source.data[index];
      if (alpha[pixel]) source.data[index] = 255;
    }
    context.putImageData(source, 0, 0);
    context.save();
    context.globalCompositeOperation = 'multiply'; context.globalAlpha = SKIN_PATTERN_OPACITY;
    // Tile phase is shared in rig coordinates, even when native crops differ
    // in resolution or extend outside that rig. Animation changes no pixels.
    const sx = width / p.width, sy = height / p.height;
    context.setTransform(sx, 0, 0, sy, -p.x * sx, -p.y * sy);
    context.fillStyle = fill; context.fillRect(p.x, p.y, p.width, p.height);
    context.restore();
    const result = context.getImageData(0, 0, width, height);
    for (let pixel = 0; pixel < alpha.length; pixel++) result.data[pixel * 4 + 3] = alpha[pixel];
    context.putImageData(result, 0, 0);
  } catch { return null; }
  let family = patterned.get(image);
  if (!family) { family = new Map(); patterned.set(image, family); }
  if (family.size >= 8) family.clear();
  family.set(key, canvas);
  return canvas;
}

/** Null retains the exact original source. Non-null is an immutable bitmap of
 * this part's viewport: callers draw it in placement without cropping again. */
export function paintedUserHunterPartV251(image: HTMLImageElement, part: UserHunterPaintPartV251,
  appearance: UserHunterPaintAppearanceV251): HTMLCanvasElement | null {
  const descriptor = userHunterColorDescriptor(appearance, part);
  if (descriptor.mode === 'original') return null;
  const hasColors = userHunterHasColors(descriptor);
  if (!hasColors && !userHunterPartSkinPatternV251(part, appearance, descriptor)) return null;
  const source = part.sourceRect ? userHunterSourceBitmapV1(image, part.sourceRect) : image;
  if (!source) return null;
  const painted = hasColors ? nativeHunterColorCanvasSource(source, descriptor) : null;
  const result = skinPatternSource(painted ?? source, part, appearance, descriptor) ?? painted;
  // These cache entries are never mutated after publication, so spectral
  // vision may cache them too instead of resampling every animation frame.
  if (result) markVisionImageImmutable(result);
  return result;
}

export function drawPaintedUserHunterLayerV251(context: CanvasRenderingContext2D,
  image: HTMLImageElement | null | undefined, layer: UserHunterLayer, appearance: UserHunterPaintAppearanceV251): boolean {
  if (!image) return false;
  const painted = paintedUserHunterPartV251(image, layer.part, appearance);
  // The composed canvas already contains precisely one atlas viewport.
  return drawUserHunterVariantLayer(context, painted ?? image, painted && layer.part.sourceRect
    ? { ...layer, part: { ...layer.part, sourceRect: undefined } } : layer);
}
