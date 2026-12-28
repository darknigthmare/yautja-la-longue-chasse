/** Relief of the view from above on a machine that cannot follow: half the pixels, a plainer ground without its blades of grass and coarser furniture, the same world. */
export interface IslesReliefV1 { last: number; slow: number; on: boolean }
/** Milliseconds: an image slower than `slow` counts; a pause longer than `pause` (hidden tab, loading) is not an image. `pixels`: share of the resolution kept on each side. */
export const ISLES_RELIEF_V1 = {slow: 125, pause: 5000, images: 12, pixels: .7};

/** To call at each image seen from above, at time `now`. The relief comes after `images` slow ones in a row and then stays: the ground never flickers. The high setting refuses it. */
export function islesReliefV1(state: IslesReliefV1, now: number, quality: "low" | "medium" | "high" = "medium"): boolean {
  const gap = now - state.last; state.last = now;
  if (quality === "high") { state.on = false; state.slow = 0; return false; }
  if (gap > 0 && gap < ISLES_RELIEF_V1.pause) state.slow = gap > ISLES_RELIEF_V1.slow ? state.slow + 1 : 0;
  if (state.slow >= ISLES_RELIEF_V1.images) state.on = true;
  return state.on;
}
