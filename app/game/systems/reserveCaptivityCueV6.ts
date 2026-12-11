/** Presentation-only edge for a living captive's already-visible pixels.
 * This never establishes perception, creates a body or advances a clock.
 * Callers rendering a sensor outline rather than a visible body must opt out. */
export interface ReserveCaptivityCueOptionsV6 { captivityCue?: boolean }

const restrained = Object.freeze({ state: 'restrained' as const,
  color: 'rgba(221, 225, 188, 0.94)', radius: 1.25 });
const stasis = Object.freeze({ state: 'stasis' as const,
  color: 'rgba(199, 230, 215, 0.94)', radius: 1.25 });

export function reserveCaptivityCueV6(pose: string, enabled = true) {
  if (!enabled) return null;
  return pose === 'restrained' ? restrained : pose === 'stasis' ? stasis : null;
}
