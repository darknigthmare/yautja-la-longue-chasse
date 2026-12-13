import { reserveHuntArtFallbackPresentationV5, reserveHuntArtSourceFrameV5,
  resolveReserveHuntArtPresentationV5, reserveHuntArtPresentationSourcesV5,
  type ReserveHuntArtPresentationInputV5 } from './reserveHuntArtPresentationV5';
import { reserveCaptivityCueV6, type ReserveCaptivityCueOptionsV6 } from './reserveCaptivityCueV6';

export interface ReserveCanvasBodyV5 {
  x: number; y: number; width: number; height: number; alpha?: number;
}
export type ReserveCanvasImageBankV5 = Readonly<Partial<Record<string, HTMLImageElement | null>>>;
const ready = (image: HTMLImageElement | null | undefined): image is HTMLImageElement =>
  !!image && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0;

/** Only the registered original is required to begin/resume the expedition.
 * Slow optional clips keep loading while the renderer holds that exact body.
 * The caller owns unmount cancellation through its publish callback. */
export function preloadReserveHuntArtV5(
  input: Pick<ReserveHuntArtPresentationInputV5, 'art' | 'definitionId' | 'profileSource' | 'sourceDefinitionId' | 'poseOverrides'>,
  load: (src: string) => Promise<HTMLImageElement | null>,
  publish: (src: string, image: HTMLImageElement | null) => void,
): Promise<void> {
  const pending = reserveHuntArtPresentationSourcesV5(input).map(src => Promise.resolve().then(() => load(src))
    .then(image => { publish(src, image); }, () => { publish(src, null); }));
  return pending[0] ?? Promise.resolve();
}

/** The source expedition and the Reserve use the same pose selection. The
 * body stays anchored to its physical feet; changing art never changes its
 * collision rectangle, health, capture witness or simulation clock. */
export function drawReserveHuntArtV5(context: CanvasRenderingContext2D,
  input: ReserveHuntArtPresentationInputV5 & ReserveCaptivityCueOptionsV6, images: ReserveCanvasImageBankV5,
  body: ReserveCanvasBodyV5, originalImage?: HTMLImageElement | null) {
  if (![body.x, body.y, body.width, body.height].every(Number.isFinite) || body.width <= 0 || body.height <= 0) return null;
  let presentation = resolveReserveHuntArtPresentationV5(input);
  let image = images[presentation.art.src];
  if (!ready(image)) {
    presentation = reserveHuntArtFallbackPresentationV5(input);
    // originalImage belongs to input.art.src. It cannot stand in for the
    // separately registered procedural source of an optional native model.
    image = images[presentation.art.src] ?? (presentation.art.src === input.art.src ? originalImage : undefined);
  }
  if (!ready(image)) return null;
  const frame = reserveHuntArtSourceFrameV5(presentation.art, presentation.frameIndex);
  const sourceWidth = frame?.sourceWidth ?? image.naturalWidth;
  const sourceHeight = frame?.sourceHeight ?? image.naturalHeight;
  const [x, y, width, height] = frame?.rect ?? [0, 0, sourceWidth, sourceHeight];
  if (![sourceWidth, sourceHeight, x, y, width, height].every(Number.isFinite)
    || sourceWidth <= 0 || sourceHeight <= 0 || x < 0 || y < 0 || width <= 0 || height <= 0
    || x + width > sourceWidth || y + height > sourceHeight) return null;
  // Match the native body height, not the transparent margins' aspect ratio to
  // the collision box. One uniform scale preserves heads, weapons and limbs.
  const referenceHeight = presentation.referenceHeight ?? height;
  if (!Number.isFinite(referenceHeight) || referenceHeight <= 0) return null;
  // Native Isles models use world metres. The retained physical rectangle is
  // the source engine's historical combat proxy, not the animal's art size.
  const scale = presentation.nativeWorldUnitsPerPixel ?? body.height / referenceHeight;
  if (!Number.isFinite(scale) || scale <= 0) return null;
  const pivot = presentation.pivot ?? [width / 2, height];
  const source = [x * image.naturalWidth / sourceWidth, y * image.naturalHeight / sourceHeight,
    width * image.naturalWidth / sourceWidth, height * image.naturalHeight / sourceHeight] as const;
  const destination = [-pivot[0] * scale, -pivot[1] * scale, width * scale, height * scale] as const;
  const cue = reserveCaptivityCueV6(presentation.pose, input.captivityCue);
  context.save();
  context.globalAlpha *= Math.max(0, Math.min(1, body.alpha ?? 1));
  context.translate(body.x + body.width / 2, body.y + body.height);
  context.scale(presentation.flipX, 1);
  if (cue) {
    // Canvas shadowBlur uses twice CSS drop-shadow's standard deviation.
    // It is not transformed by the CTM, so retain the caller's pixel scale.
    // The existing clip, alpha, composite operation and draw order are kept.
    const transform = context.getTransform?.();
    const pixelScale = transform ? Math.max(Math.hypot(transform.a, transform.b), Math.hypot(transform.c, transform.d)) : 1;
    context.shadowColor = cue.color;
    context.shadowBlur = cue.radius * 2 * pixelScale;
    context.shadowOffsetX = 0; context.shadowOffsetY = 0;
  }
  context.drawImage(image, ...source, ...destination);
  context.restore();
  return { src: presentation.art.src, pose: presentation.pose, frameIndex: presentation.frameIndex,
    clipId: presentation.clipId, fallback: presentation.fallback, animated: presentation.animated,
    origin: presentation.origin, artisticStatus: presentation.artisticStatus,
    flipX: presentation.flipX, source, destination, scale, captivityCue: cue?.state ?? null };
}
