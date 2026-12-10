/** Presentation helpers have no authority over collisions, damage or saves. */
export interface RtsScreenBoundsV239 { x: number; y: number; width: number; height: number }
export function rtsPlaneOpacityV239(level: number, activeLevel: number): number {
  return level === activeLevel ? 1 : level > activeLevel ? .18 : .58;
}
/** Fade only a prop painted in front of a selected actor whose body it covers.
 * Selection rings alone do not trigger it. This never changes the LOS mask. */
export function rtsOccludingPropOpacityV239(prop: RtsScreenBoundsV239, depth: number, selected: readonly (RtsScreenBoundsV239 & { depth: number })[]): number {
  return selected.some(actor => actor.depth < depth && actor.x < prop.x + prop.width && actor.x + actor.width > prop.x && actor.y < prop.y + prop.height && actor.y + actor.height > prop.y) ? .26 : 1;
}
export function rtsSpriteBoundsV239(art: { width: number; height: number; pivot: readonly number[]; referenceHeight?: number; visibleBounds?: readonly number[] }, x: number, y: number, height: number): RtsScreenBoundsV239 {
  const bounds = art.visibleBounds ?? [0, 0, art.width, art.height];
  const scale = height / Math.max(1, art.referenceHeight ?? bounds[3] - bounds[1]);
  return { x: x + (bounds[0] - art.pivot[0]) * scale, y: y + (bounds[1] - art.pivot[1]) * scale, width: (bounds[2] - bounds[0]) * scale, height: (bounds[3] - bounds[1]) * scale };
}
