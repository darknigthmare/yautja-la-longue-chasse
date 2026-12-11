/** A read-only viewport into an authored atlas. No derivative bitmap is stored. */
export interface UserHunterSourceRectV1 {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly imageWidth: number;
  readonly imageHeight: number;
}

export function validUserHunterSourceRectV1(value: unknown): value is UserHunterSourceRectV1 {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const rect = value as Record<string, unknown>;
  if (!['x', 'y', 'width', 'height', 'imageWidth', 'imageHeight']
    .every(key => typeof rect[key] === 'number' && Number.isSafeInteger(rect[key]))) return false;
  const { x, y, width, height, imageWidth, imageHeight } = rect as unknown as UserHunterSourceRectV1;
  return x >= 0 && y >= 0 && width > 0 && height > 0 && imageWidth > 0 && imageHeight > 0
    && imageWidth <= 16384 && imageHeight <= 16384 && x + width <= imageWidth && y + height <= imageHeight;
}

/** Fail closed if a file is replaced with an incompatible atlas. */
export function userHunterSourceRectMatchesImageV1(rect: UserHunterSourceRectV1, image: CanvasImageSource): boolean {
  const width = 'naturalWidth' in image ? image.naturalWidth : 'videoWidth' in image ? image.videoWidth
    : 'width' in image ? image.width : 0;
  const height = 'naturalHeight' in image ? image.naturalHeight : 'videoHeight' in image ? image.videoHeight
    : 'height' in image ? image.height : 0;
  return validUserHunterSourceRectV1(rect) && width === rect.imageWidth && height === rect.imageHeight;
}

const viewports = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>();
/** Runtime-only view for pigment passes; never persisted as a derivative asset. */
export function userHunterSourceBitmapV1(image: HTMLImageElement, rect: UserHunterSourceRectV1): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || !userHunterSourceRectMatchesImageV1(rect, image)) return null;
  const key = `${rect.x},${rect.y},${rect.width},${rect.height}`;
  const hit = viewports.get(image)?.get(key); if (hit) return hit;
  const canvas = document.createElement('canvas'); canvas.width = rect.width; canvas.height = rect.height;
  const context = canvas.getContext('2d'); if (!context) return null;
  context.drawImage(image, rect.x, rect.y, rect.width, rect.height, 0, 0, rect.width, rect.height);
  let family = viewports.get(image); if (!family) { family = new Map(); viewports.set(image, family); }
  family.set(key, canvas); return canvas;
}
