import {
  SHIP_INTERIOR_25D_METRICS, isNearShipInterior25dStation,
  projectShipInterior25d, type ShipInterior25dActor, type ShipInterior25dPoint,
} from './shipInterior25d';

/** Original rescue blockout. The floor, solids and measured thresholds own
 * movement; illustrations never grant a passage or move the hunter. */
export type RescueWalkSpaceR1EE = 'transfer' | 'reception';
export type RescueWalkPointR1EE = ShipInterior25dPoint;
export type RescueWalkActorR1EE = ShipInterior25dActor;
export interface RescueWalkRectR1EE extends RescueWalkPointR1EE {
  width: number;
  depth: number;
}
export interface RescueWalkSolidR1EE extends RescueWalkRectR1EE {
  id: string;
  kind: 'wall' | 'fixture' | 'gate';
}
export interface RescueWalkLayoutR1EE {
  space: RescueWalkSpaceR1EE;
  width: number;
  depth: number;
  solids: readonly RescueWalkSolidR1EE[];
  checkpoints: readonly RescueWalkPointR1EE[];
}
export interface RescueTransferEntryObservationR1EE extends RescueWalkPointR1EE {
  roomId: 'launch-airlock';
}

export const RESCUE_WALK_METRICS_R1EE = Object.freeze({
  speed: SHIP_INTERIOR_25D_METRICS.speed,
  actorHalfWidth: SHIP_INTERIOR_25D_METRICS.actorHalfWidth,
  actorHalfDepth: SHIP_INTERIOR_25D_METRICS.actorHalfDepth,
  floorInset: SHIP_INTERIOR_25D_METRICS.floorInset,
  maxFrameSeconds: SHIP_INTERIOR_25D_METRICS.maxFrameSeconds,
  checkpointReachX: 16,
  checkpointReachY: 72,
});

export const RESCUE_TRANSFER_LAYOUT_R1EE: RescueWalkLayoutR1EE = Object.freeze<RescueWalkLayoutR1EE>({
  space: 'transfer', width: 1400, depth: 760,
  checkpoints: [160, 340, 520, 700, 880, 1060, 1240].map(x => ({ x, y: 500 })),
  solids: [
    { id: 'sleeve-rear', kind: 'wall', x: 380, y: 0, width: 640, depth: 410 },
    { id: 'sleeve-front', kind: 'wall', x: 380, y: 590, width: 640, depth: 170 },
    { id: 'personal-console', kind: 'fixture', x: 165, y: 270, width: 170, depth: 75 },
    { id: 'cutter-console', kind: 'fixture', x: 1120, y: 285, width: 180, depth: 80 },
    { id: 'cutter-berth', kind: 'fixture', x: 1130, y: 630, width: 160, depth: 65 },
  ],
});

export const RESCUE_RECEPTION_LAYOUT_R1EE: RescueWalkLayoutR1EE = Object.freeze<RescueWalkLayoutR1EE>({
  space: 'reception', width: 960, depth: 760,
  checkpoints: [160, 480, 800].map(x => ({ x, y: 500 })),
  solids: [
    { id: 'reception-rear', kind: 'wall', x: 0, y: 0, width: 960, depth: 410 },
    { id: 'reception-front', kind: 'wall', x: 0, y: 590, width: 960, depth: 170 },
  ],
});

/** Paired landing on the existing hangar's free arrival lane. This is not the
 * personal berth service point and never changes the abandoned hull's place. */
export const RESCUE_CLAN_ENTRY_R1EE: RescueWalkActorR1EE = Object.freeze({ x: 212, y: 635, facing: 1 });

export const rescueWalkLayoutR1EE = (space: RescueWalkSpaceR1EE): RescueWalkLayoutR1EE =>
  space === 'reception' ? RESCUE_RECEPTION_LAYOUT_R1EE : RESCUE_TRANSFER_LAYOUT_R1EE;
export const projectRescueWalkR1EE = projectShipInterior25d;

const finite = (point: RescueWalkPointR1EE): boolean =>
  !!point && Number.isFinite(point.x) && Number.isFinite(point.y);
const span = (a: RescueWalkPointR1EE, b: RescueWalkPointR1EE) => Math.hypot(a.x - b.x, a.y - b.y);
const expanded = (box: RescueWalkRectR1EE): RescueWalkRectR1EE => ({
  x: box.x - RESCUE_WALK_METRICS_R1EE.actorHalfWidth,
  y: box.y - RESCUE_WALK_METRICS_R1EE.actorHalfDepth,
  width: box.width + 2 * RESCUE_WALK_METRICS_R1EE.actorHalfWidth,
  depth: box.depth + 2 * RESCUE_WALK_METRICS_R1EE.actorHalfDepth,
});

export function isRescueWalkableR1EE(layout: RescueWalkLayoutR1EE, point: RescueWalkPointR1EE): boolean {
  if (!finite(point)) return false;
  const { floorInset, actorHalfWidth, actorHalfDepth } = RESCUE_WALK_METRICS_R1EE;
  if (point.x < floorInset + actorHalfWidth || point.x > layout.width - floorInset - actorHalfWidth ||
      point.y < floorInset + actorHalfDepth || point.y > layout.depth - floorInset - actorHalfDepth) return false;
  return !layout.solids.some(solid => {
    const box = expanded(solid);
    return point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.depth;
  });
}

/** Same swept full-footprint collision used by the personal ship. A bounded
 * frame and its substeps cannot tunnel through a wall or cut a solid corner. */
export function isRescueWalkSegmentR1EE(layout: RescueWalkLayoutR1EE,
  from: RescueWalkPointR1EE, to: RescueWalkPointR1EE): boolean {
  if (!isRescueWalkableR1EE(layout, from) || !isRescueWalkableR1EE(layout, to)) return false;
  return !layout.solids.some(solid => {
    const box = expanded(solid);
    let enter = 0, leave = 1;
    for (const axis of ['x', 'y'] as const) {
      const low = box[axis], high = low + (axis === 'x' ? box.width : box.depth);
      const delta = to[axis] - from[axis];
      if (Math.abs(delta) < 1e-9) {
        if (from[axis] < low || from[axis] > high) return false;
      } else {
        const one = (low - from[axis]) / delta, two = (high - from[axis]) / delta;
        enter = Math.max(enter, Math.min(one, two)); leave = Math.min(leave, Math.max(one, two));
        if (enter > leave) return false;
      }
    }
    return true;
  });
}

export function stepRescueWalkR1EE(layout: RescueWalkLayoutR1EE, actor: RescueWalkActorR1EE,
  direction: RescueWalkPointR1EE, seconds: number, suspended = false): RescueWalkActorR1EE {
  if (suspended || !isRescueWalkableR1EE(layout, actor) || !finite(direction) ||
      !Number.isFinite(seconds) || seconds <= 0) return actor;
  const length = Math.hypot(direction.x, direction.y);
  if (!length) return actor;
  const scale = RESCUE_WALK_METRICS_R1EE.speed * Math.min(seconds, RESCUE_WALK_METRICS_R1EE.maxFrameSeconds) / Math.max(1, length);
  const dx = direction.x * scale, dy = direction.y * scale;
  const count = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (RESCUE_WALK_METRICS_R1EE.actorHalfDepth / 2)));
  let point = { x: actor.x, y: actor.y };
  for (let index = 0; index < count; index++) {
    const diagonal = { x: point.x + dx / count, y: point.y + dy / count };
    if (isRescueWalkSegmentR1EE(layout, point, diagonal)) point = diagonal;
    else {
      const horizontal = { x: point.x + dx / count, y: point.y };
      if (isRescueWalkSegmentR1EE(layout, point, horizontal)) point = horizontal;
      const vertical = { x: point.x, y: point.y + dy / count };
      if (isRescueWalkSegmentR1EE(layout, point, vertical)) point = vertical;
    }
  }
  if (span(actor, point) < 1e-8) return actor;
  return { ...point, facing: Math.abs(point.x - actor.x) > .001 ? point.x < actor.x ? -1 : 1 : actor.facing };
}

export function rescueWalkCheckpointR1EE(space: RescueWalkSpaceR1EE, checkpoint: number): RescueWalkActorR1EE | null {
  const layout = rescueWalkLayoutR1EE(space);
  const point = Number.isSafeInteger(checkpoint) ? layout.checkpoints[checkpoint] : undefined;
  return point ? { ...point, facing: 1 } : null;
}

/** Checkpoint observations are ground coordinates from the live controller.
 * They attest a reached threshold, not arbitrary progress or a target click. */
export function isRescueWalkObservationR1EE(space: RescueWalkSpaceR1EE, checkpoint: number,
  point: RescueWalkPointR1EE): boolean {
  if (space !== 'transfer' && space !== 'reception') return false;
  const anchor = rescueWalkCheckpointR1EE(space, checkpoint);
  return !!anchor && finite(point) && isRescueWalkableR1EE(rescueWalkLayoutR1EE(space), point) &&
    Math.abs(point.x - anchor.x) <= RESCUE_WALK_METRICS_R1EE.checkpointReachX &&
    Math.abs(point.y - anchor.y) <= RESCUE_WALK_METRICS_R1EE.checkpointReachY;
}

export function isRescueTransferEntryObservationR1EE(point: unknown): point is RescueTransferEntryObservationR1EE {
  if (!point || typeof point !== 'object') return false;
  const observed = point as RescueTransferEntryObservationR1EE;
  return observed.roomId === 'launch-airlock' && finite(observed) &&
    isNearShipInterior25dStation('launch-airlock', observed, 'launch-airlock');
}

/** Admit only the next physical threshold. Reaching it is checked after real
 * movement; accepting an action never interpolates or teleports the actor. */
export function reachedRescueWalkCheckpointR1EE(space: RescueWalkSpaceR1EE, checkpoint: number,
  from: RescueWalkPointR1EE, actor: RescueWalkPointR1EE, forwardOnly = false): number | null {
  const layout = rescueWalkLayoutR1EE(space);
  for (const direction of [1, -1] as const) {
    if (direction === -1 && (forwardOnly || space === 'reception')) continue;
    const next = checkpoint + direction, target = layout.checkpoints[next];
    if (!target || !isRescueWalkObservationR1EE(space, next, actor)) continue;
    if ((direction === 1 && from.x < target.x && actor.x >= target.x) ||
        (direction === -1 && from.x > target.x && actor.x <= target.x)) return next;
  }
  return null;
}
