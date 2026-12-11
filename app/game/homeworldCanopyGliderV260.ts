/** Presentation of the recovered suspended harness. No simulation or save fields. */
import source from './data/canopyGliderV260.json';
import type { TraversalTransportArtV246 } from './homeworldTraversalRiderV246';

export const CANOPY_GLIDER_FRAMES_V260 = source.frames;
export const CANOPY_GLIDER_TRANSITION_TICKS_V260 = source.transitionTicks;
export interface CanopyGliderPresentationV260 {
  readonly modelId: string;
  readonly tick: number;
  readonly mounted: boolean;
  readonly progress: number;
  readonly from: number;
  readonly changedAt: number;
}
const clamp = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
const ease = (value: number) => value * value * (3 - 2 * value);

/** Freeze on the simulation tick, snap on resume/rewind, and reverse without a pop.
 * An idle pilot keeps deployed wings: speed is deliberately not an input. */
export function stepCanopyGliderPresentationV260(previous: CanopyGliderPresentationV260 | undefined,
  input: { modelId: string; mounted: boolean; tick: number; reducedMotion?: boolean }): CanopyGliderPresentationV260 {
  const tick = Number.isFinite(input.tick) ? Math.max(0, input.tick) : 0;
  const target = input.mounted ? 1 : 0;
  if (!previous || previous.modelId !== input.modelId || tick < previous.tick || input.reducedMotion)
    return { modelId: input.modelId, tick, mounted: input.mounted, progress: target, from: target, changedAt: tick };
  // First advance the previous transition to this tick before changing its goal.
  const oldTarget = previous.mounted ? 1 : 0;
  const elapsed = clamp((tick - previous.changedAt) / CANOPY_GLIDER_TRANSITION_TICKS_V260);
  const atTick = clamp(previous.from + (oldTarget - previous.from) * ease(elapsed));
  if (previous.mounted !== input.mounted)
    return { modelId: input.modelId, tick, mounted: input.mounted, progress: atTick, from: atTick, changedAt: tick };
  return { ...previous, tick, progress: atTick };
}

export function canopyGliderBlendV260(progress: number): readonly { index: number; opacity: number }[] {
  const value = clamp(progress), frames = CANOPY_GLIDER_FRAMES_V260;
  if (value <= frames[0].progress) return [{ index: 0, opacity: 1 }];
  for (let index = 1; index < frames.length; index++) {
    if (value > frames[index].progress) continue;
    const mix = (value - frames[index - 1].progress) / (frames[index].progress - frames[index - 1].progress);
    if (mix >= 1) return [{ index, opacity: 1 }];
    if (mix <= 0) return [{ index: index - 1, opacity: 1 }];
    return [{ index: index - 1, opacity: 1 - mix }, { index, opacity: mix }];
  }
  return [{ index: frames.length - 1, opacity: 1 }];
}

const registration = source.registration;
const point = ([x, y]: readonly number[]) => ({ x: x / registration.sourceDimensions[0], y: y / registration.sourceDimensions[1] });
/** These measured supports belong to the illustrated harness, not the old gondola. */
export const CANOPY_GLIDER_ART_V260: TraversalTransportArtV246 & { width: number } = {
  src: CANOPY_GLIDER_FRAMES_V260[3].src, mode: 'profile', width: registration.width, height: 110,
  saddle: point(registration.station), hands: [point(registration.hands[0]), point(registration.hands[1])],
  feet: [point(registration.feet[0]), point(registration.feet[1])],
  posture: 'seated', adjustableFootrests: true, adjustableHandgrips: true,
  footY: registration.footY, facesRight: registration.facesRight,
  foreground: registration.foreground.map(polygon => polygon.map(point)), calibration: 'profile-sockets',
};

/** Never combine the new station with old pixels or a partially loaded wing family. */
export function canopyGliderFamilyReadyV260(images: readonly (Pick<HTMLImageElement, 'complete' | 'naturalWidth' | 'naturalHeight'> | null)[]): boolean {
  return images.length === CANOPY_GLIDER_FRAMES_V260.length && images.every((image, index) => !!image
    && image.complete && image.naturalWidth === CANOPY_GLIDER_FRAMES_V260[index].width
    && image.naturalHeight === CANOPY_GLIDER_FRAMES_V260[index].height);
}

const composites = new WeakMap<object, { canvas: HTMLCanvasElement; key: string }>();
/** Premultiplied additive blending keeps the shared harness opaque. Only one
 * reusable surface is retained per visible canvas; no frame atlas is allocated. */
export function canopyGliderImageV260(owner: object, images: readonly HTMLImageElement[], progress: number): CanvasImageSource {
  const blend = canopyGliderBlendV260(progress);
  if (blend.length === 1) return images[blend[0].index];
  const key = blend.map(frame => `${frame.index}:${frame.opacity}`).join('|');
  let cached = composites.get(owner);
  if (!cached) {
    const canvas = document.createElement('canvas');
    canvas.width = CANOPY_GLIDER_FRAMES_V260[0].width; canvas.height = CANOPY_GLIDER_FRAMES_V260[0].height;
    cached = { canvas, key: '' }; composites.set(owner, cached);
  }
  if (cached.key !== key) {
    const g = cached.canvas.getContext('2d');
    if (!g) return images[blend[blend.length - 1].index];
    g.clearRect(0, 0, cached.canvas.width, cached.canvas.height);
    g.globalCompositeOperation = 'lighter';
    for (const frame of blend) { g.globalAlpha = frame.opacity; g.drawImage(images[frame.index], 0, 0); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; cached.key = key;
  }
  return cached.canvas;
}
