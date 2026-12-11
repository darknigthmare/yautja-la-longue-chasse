/** Seconds in the original synthetic click voice. Both the audible sources and
 * the native face read these accents; a loaded recording has no inferred markers.
 * These timings describe La Longue Chasse's synthesis, not a film performance. */
export const YAUTJA_SYNTH_CLICK_ACCENTS_V285 = Object.freeze(
  [0, .16, .37, .67].map((delay, index) => Object.freeze({
    delay, toneDuration: .10 + (index % 2) * .025, noiseDuration: .073,
  })),
);

/** A short eased closure belongs to each real accent, including the first one.
 * Its peak follows the tone's existing GameSceneAudio attack. Return exactly to
 * rest between accents instead of cycling the jaw through the whole receipt. */
export function sampleYautjaSynthClickV285(age: number): number {
  if (!Number.isFinite(age) || age < 0) return 0;
  for (const accent of YAUTJA_SYNTH_CLICK_ACCENTS_V285) {
    const elapsed = age - accent.delay;
    if (elapsed < 0 || elapsed >= accent.toneDuration) continue;
    const attack = Math.min(.018, accent.toneDuration * .15);
    const phase = elapsed < attack ? elapsed / attack :
      1 - (elapsed - attack) / (accent.toneDuration - attack);
    return phase * phase * (3 - 2 * phase);
  }
  return 0;
}
