/** Shared painted cutouts for hunting and traversal; source files remain intact. */
import { chromaticCanvasDescriptorV113, chromaticCanvasSourceV113 } from './hunterChromaticCanvasV113';
import { maskChromaticsForAppearanceV131 } from './hunterChromaticsV113';
import { chromaticsForPieceV146 } from './hunterPiecesV146';
import { biomaskZoneColorsV148, pieceCanvasSourceV148, pieceZoneColorsV148 } from './hunterPieceZonesV148';
import { SKIN_PATTERN_OPACITY, SKIN_PATTERN_TILE_SIZE, skinPatternPaint } from './hunterSkinPatterns';
import { userHunterPartChromaticsV250 } from './userHunterPartChromaticsV250';
import { drawUserHunterVariantLayer, type UserHunterLayer, type UserHunterPart } from './userHunterVariants';
import type { HunterAppearance } from './types';

const patterned = new WeakMap<HTMLImageElement | HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
const tiles = new Map<string, HTMLCanvasElement>();
type PaintedPart = Pick<UserHunterPart, 'slot' | 'placement'>;
export type UserHunterPaintAppearanceV251 = Pick<HunterAppearance,
  'presetId' | 'biomaskId' | 'chromaticsV113' | 'piecesV146' | 'skinPatternIdV146'>;
const CHANNEL_COLOUR = { skin: 'skinHex', dreads: 'dreadHex', armor: 'armorHex', outfit: 'outfitHex', biomask: 'maskHex' } as const;

/** Use one source surface whenever a motif or texture must share the source alpha. */
export function userHunterPartNeedsComposedSurfaceV251(slot: UserHunterPart['slot'], appearance: UserHunterPaintAppearanceV251): boolean {
  const tint = userHunterPartChromaticsV250(slot, appearance);
  if (!tint) return false;
  if (tint.channel === 'skin' && appearance.skinPatternIdV146) return true;
  const chromatics = tint.channel === 'biomask' ? maskChromaticsForAppearanceV131(appearance)
    : chromaticsForPieceV146(appearance, tint.piece);
  return !!chromaticCanvasDescriptorV113(chromatics, tint.channel).texturePath;
}

function skinPatternSource(image: HTMLImageElement | HTMLCanvasElement, part: PaintedPart,
  appearance: UserHunterPaintAppearanceV251, fullFrame: boolean): HTMLCanvasElement | null {
  const pattern = appearance.skinPatternIdV146;
  if (!pattern || typeof document === 'undefined' || typeof Path2D === 'undefined') return null;
  const colors = appearance.piecesV146?.['skin-pattern'];
  const tileKey = JSON.stringify([pattern, colors?.primary, colors?.secondary]);
  const key = JSON.stringify([tileKey, part.placement, fullFrame]);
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
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 384;
  const context = canvas.getContext('2d', { willReadFrequently: true }); if (!context) return null;
  const p = fullFrame ? undefined : part.placement;
  context.drawImage(image, p?.x ?? 0, p?.y ?? 0, p?.width ?? 256, p?.height ?? 384);
  const fill = context.createPattern(tile, 'repeat'); if (!fill) return null;
  // Multiply on opaque source RGB, then restore its exact alpha. Drawing a
  // translucent masked pattern with source-over would thicken the cutout edge.
  const source = context.getImageData(0, 0, 256, 384), alpha = new Uint8Array(256 * 384);
  for (let pixel = 0; pixel < alpha.length; pixel++) {
    const index = pixel * 4 + 3; alpha[pixel] = source.data[index];
    if (alpha[pixel]) source.data[index] = 255;
  }
  context.putImageData(source, 0, 0);
  context.globalCompositeOperation = 'multiply'; context.globalAlpha = SKIN_PATTERN_OPACITY;
  context.fillStyle = fill; context.fillRect(0, 0, 256, 384);
  const result = context.getImageData(0, 0, 256, 384);
  for (let pixel = 0; pixel < alpha.length; pixel++) result.data[pixel * 4 + 3] = alpha[pixel];
  context.putImageData(result, 0, 0);
  let family = patterned.get(image);
  if (!family) { family = new Map(); patterned.set(image, family); }
  if (family.size >= 8) family.clear();
  family.set(key, canvas);
  return canvas;
}

/** Native preset filters never recolour an untouched reference kit. */
export function paintedUserHunterPartV251(image: HTMLImageElement, part: PaintedPart,
  appearance: UserHunterPaintAppearanceV251): HTMLCanvasElement | null {
  const tint = userHunterPartChromaticsV250(part.slot, appearance);
  if (!tint) return null;
  const chromatics = tint.channel === 'biomask' ? maskChromaticsForAppearanceV131(appearance)
    : chromaticsForPieceV146(appearance, tint.piece);
  const colors = tint.channel === 'biomask' ? biomaskZoneColorsV148(appearance, chromatics?.maskHex ?? null)
    : pieceZoneColorsV148(appearance, tint.piece);
  // An explicit zone pigment must not discard a chosen skin/outfit material.
  // Texture first, then grade its pixels by the requested zones. An untouched
  // or colour-only kit retains the previous V250 composition byte for byte.
  const material = tint.channel !== 'biomask' && colors && chromaticCanvasDescriptorV113(chromatics, tint.channel).texturePath
    ? chromaticCanvasSourceV113(image, { ...chromatics, [CHANNEL_COLOUR[tint.channel]]: null }, tint.channel, part.placement)
    : null;
  const zones = tint.channel === 'biomask' ? null : pieceCanvasSourceV148(material ?? image, colors,
    material ? undefined : part.placement);
  const painted = zones ?? chromaticCanvasSourceV113(image, chromatics, tint.channel, part.placement,
    undefined, tint.channel === 'biomask' ? colors : null);
  return tint.channel === 'skin'
    ? skinPatternSource(painted ?? image, part, appearance, !!painted) ?? painted
    : painted;
}

export function drawPaintedUserHunterLayerV251(context: CanvasRenderingContext2D,
  image: HTMLImageElement | null | undefined, layer: UserHunterLayer, appearance: UserHunterPaintAppearanceV251): boolean {
  if (!image) return false;
  const painted = paintedUserHunterPartV251(image, layer.part, appearance);
  if (!painted) return drawUserHunterVariantLayer(context, image, layer);
  const { a, b, c, d, e, f } = layer.matrix;
  context.save(); context.transform(a, b, c, d, e, f); context.drawImage(painted, 0, 0, 256, 384); context.restore();
  return true;
}
