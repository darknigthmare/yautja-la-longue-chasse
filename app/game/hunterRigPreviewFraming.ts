/** Presentation camera only. Never used by the actor rig, combat or projectile origins. */
import { transformPoint, type AffineMatrix } from "./hunterRig";

export interface HunterPreviewBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
export interface HunterPreviewViewport { readonly width: number; readonly height: number }
export const HUNTER_PREVIEW_FRAME_PADDING = 12;
export const HUNTER_PREVIEW_CANVAS_BOUNDS: HunterPreviewBounds = { x: 0, y: 0, width: 256, height: 384 };

/** Enclose every corner, including mirrored/rotated full native-image rectangles. */
export function transformHunterPreviewBounds(bounds: HunterPreviewBounds, matrix: AffineMatrix): HunterPreviewBounds {
  const points = [
    { x: bounds.x, y: bounds.y }, { x: bounds.x + bounds.width, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y + bounds.height }, { x: bounds.x, y: bounds.y + bounds.height },
  ].map(point => transformPoint(matrix, point));
  const x = Math.min(...points.map(point => point.x)), y = Math.min(...points.map(point => point.y));
  return { x, y, width: Math.max(...points.map(point => point.x)) - x,
    height: Math.max(...points.map(point => point.y)) - y };
}

export function unionHunterPreviewBounds(bounds: readonly HunterPreviewBounds[]): HunterPreviewBounds {
  const x = Math.min(...bounds.map(rect => rect.x)), y = Math.min(...bounds.map(rect => rect.y));
  return { x, y, width: Math.max(...bounds.map(rect => rect.x + rect.width)) - x,
    height: Math.max(...bounds.map(rect => rect.y + rect.height)) - y };
}

/** Uniform contain, centered horizontally and grounded inside the available preview. */
export function containHunterPreview(
  bounds: HunterPreviewBounds,
  viewport: HunterPreviewViewport | null,
  padding = HUNTER_PREVIEW_FRAME_PADDING,
): AffineMatrix | null {
  if (!viewport || ![bounds.x, bounds.y, bounds.width, bounds.height, viewport.width, viewport.height, padding].every(Number.isFinite)
    || bounds.width <= 0 || bounds.height <= 0 || padding < 0
    || viewport.width <= padding * 2 || viewport.height <= padding * 2) return null;
  const scale = Math.min((viewport.width - padding * 2) / bounds.width, (viewport.height - padding * 2) / bounds.height);
  return { a: scale, b: 0, c: 0, d: scale,
    e: (viewport.width - bounds.width * scale) / 2 - bounds.x * scale,
    f: viewport.height - padding - (bounds.y + bounds.height) * scale };
}
