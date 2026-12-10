/** Shared presentation timing for the already admitted hang. The rite remains
 * the owner of the duration, cancellation, support and completed receipt. */
export const HUNT_SUSPENSION_TIMING_V279 = Object.freeze({
  takeLineUntil: .12,
  haulUntil: .86,
  releaseFrom: .90,
});

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };

/** The two native hand pulls occupy one shared interval of the rite clock. */
export function huntSuspensionHaulProgressV279(progress: number): number {
  if (!Number.isFinite(progress)) return 0;
  const { takeLineUntil, haulUntil } = HUNT_SUSPENSION_TIMING_V279;
  return clamp((progress - takeLineUntil) / (haulUntil - takeLineUntil));
}

/** Lift during each downward hand stroke, then hold the load while the hands
 * return up the free strand. The second lift is complete before locking, so
 * releasing the hands cannot keep raising the body. The primary translation
 * is identical in reduced motion: changing a preference cannot teleport a
 * load or change its visibility/cable. Only secondary sway is damped. */
export function huntSuspensionLiftProgressV279(progress: number): number {
  const haul = huntSuspensionHaulProgressV279(progress);
  return .5 * smooth(haul * 4) + .5 * smooth(haul * 4 - 2);
}

/** One accent in the middle of each downward stroke, never while the hands
 * return. A long simulation step is coalesced to one quiet cue by the caller;
 * equal, backwards or invalid clocks cannot replay a crossed marker. */
export function huntSuspensionStrokeCrossedV279(previousProgress: number, progress: number): boolean {
  if (!Number.isFinite(previousProgress) || !Number.isFinite(progress) || progress <= previousProgress) return false;
  const before = huntSuspensionHaulProgressV279(previousProgress), after = huntSuspensionHaulProgressV279(progress);
  return [.125, .625].some(marker => before < marker && after >= marker);
}
