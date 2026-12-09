/** Transient scout-point editor. It contains no scene actors, order dispatcher,
 * battery debit or checkpoint representation. The native order preview/command
 * remains authoritative for range, obstacles, reserves and the actual flight. */
import { HUNT_SCOUT_PROFILES_V1, isHuntScoutKindV1,
  type HuntScoutKindV1, type HuntScoutPointV1, type HuntScoutWorldV1 } from "./huntScoutV1";

export type HuntScoutTargetOrderV4 = "scout" | "patrol";
export interface HuntScoutTargetStateV4 {
  kind: HuntScoutKindV1;
  order: HuntScoutTargetOrderV4;
  point: HuntScoutPointV1;
  selecting: boolean;
}
export interface HuntScoutTargetViewportV4 { x: number; y: number; width: number; height: number }
export interface HuntScoutTargetBoundsV4 { minX: number; maxX: number; minY: number; maxY: number }
export type HuntScoutTargetWorldV4 = Pick<HuntScoutWorldV1, "bounds">;

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= 1e7;
const point = (value: HuntScoutPointV1): boolean => !!value && finite(value.x) && finite(value.y);
const order = (value: unknown): value is HuntScoutTargetOrderV4 => value === "scout" || value === "patrol";
const validBounds = (bounds: HuntScoutTargetBoundsV4 | undefined): bounds is HuntScoutTargetBoundsV4 => !!bounds &&
  [bounds.minX, bounds.maxX, bounds.minY, bounds.maxY].every(finite) && bounds.maxX >= bounds.minX && bounds.maxY >= bounds.minY;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Same radius margin as the native scout order planner. Selection deliberately
 * does not push a requested point away from an obstacle: preview explains it. */
export function huntScoutTargetBoundsV4(kind: HuntScoutKindV1, world: HuntScoutTargetWorldV4): HuntScoutTargetBoundsV4 | null {
  if (!isHuntScoutKindV1(kind) || !validBounds(world.bounds) ||
      world.bounds.maxX - world.bounds.minX < 30 || world.bounds.maxY - world.bounds.minY < 30) return null;
  const radius = HUNT_SCOUT_PROFILES_V1[kind].radius, bounds = world.bounds;
  return { minX: bounds.minX + radius, maxX: bounds.maxX - radius, minY: bounds.minY + radius, maxY: bounds.maxY - radius };
}

export function clampHuntScoutTargetPointV4(value: HuntScoutPointV1, bounds: HuntScoutTargetBoundsV4): HuntScoutPointV1 | null {
  return point(value) && validBounds(bounds) ? { x: clamp(value.x, bounds.minX, bounds.maxX), y: clamp(value.y, bounds.minY, bounds.maxY) } : null;
}

/** Start inside the currently visible, reachable world rectangle. The viewport
 * is supplied in world coordinates by the live scene camera, not CSS pixels. */
export function beginHuntScoutTargetV4(kind: HuntScoutKindV1, requestedOrder: HuntScoutTargetOrderV4,
  world: HuntScoutTargetWorldV4, viewport: HuntScoutTargetViewportV4): HuntScoutTargetStateV4 | null {
  const bounds = huntScoutTargetBoundsV4(kind, world);
  if (!bounds || !order(requestedOrder) || !viewport || !point(viewport) || !finite(viewport.width) || !finite(viewport.height) ||
      viewport.width <= 0 || viewport.height <= 0 || !finite(viewport.x + viewport.width) || !finite(viewport.y + viewport.height)) return null;
  const visible = { minX: Math.max(bounds.minX, viewport.x), maxX: Math.min(bounds.maxX, viewport.x + viewport.width),
    minY: Math.max(bounds.minY, viewport.y), maxY: Math.min(bounds.maxY, viewport.y + viewport.height) };
  if (!validBounds(visible)) return null;
  return { kind, order: requestedOrder, point: { x: (visible.minX + visible.maxX) / 2, y: (visible.minY + visible.maxY) / 2 }, selecting: true };
}

/** Picking a point only edits intent; issuing the order is a separate button. */
export function setHuntScoutTargetPointV4(state: HuntScoutTargetStateV4, value: HuntScoutPointV1,
  world: HuntScoutTargetWorldV4): HuntScoutTargetStateV4 {
  const bounds = huntScoutTargetBoundsV4(state.kind, world);
  const selected = bounds && clampHuntScoutTargetPointV4(value, bounds);
  return selected && order(state.order) ? { kind: state.kind, order: state.order, point: selected, selecting: false } : state;
}

/** Keyboard/touch nudges use the same clamp as canvas and numeric selection. */
export function nudgeHuntScoutTargetV4(state: HuntScoutTargetStateV4, delta: HuntScoutPointV1,
  world: HuntScoutTargetWorldV4): HuntScoutTargetStateV4 {
  return point(delta) && point(state.point) ? setHuntScoutTargetPointV4(state,
    { x: state.point.x + delta.x, y: state.point.y + delta.y }, world) : state;
}

export function reselectHuntScoutTargetV4(state: HuntScoutTargetStateV4): HuntScoutTargetStateV4 {
  return { kind: state.kind, order: state.order, point: { x: state.point.x, y: state.point.y }, selecting: true };
}
