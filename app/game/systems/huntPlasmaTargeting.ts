interface PlasmaPoint {
  x: number;
  y: number;
}

interface PlasmaTarget extends PlasmaPoint {
  id: string;
  width: number;
  height: number;
  active: boolean;
  alive: boolean;
}

export interface HuntPlasmaLock {
  targetId: string;
  point: PlasmaPoint;
  progress: number;
}

interface HuntPlasmaTargetingInput {
  origin: PlasmaPoint;
  aimPoint: PlasmaPoint | null;
  maximumRange: number;
  targets: readonly PlasmaTarget[];
  deltaSeconds: number;
  isBlocked: (origin: PlasmaPoint, point: PlasmaPoint) => boolean;
}

const ACQUISITION_SECONDS = 0.38;
const ACQUISITION_MARGIN_PX = 16;
const MAINTENANCE_MARGIN_PX = 34;

export function stepHuntPlasmaLock(
  previous: HuntPlasmaLock | null,
  input: HuntPlasmaTargetingInput,
): HuntPlasmaLock | null {
  const { origin, aimPoint, maximumRange, targets, deltaSeconds, isBlocked } = input;
  let best: { targetId: string; point: PlasmaPoint; offset: number; distance: number } | null = null;

  for (const target of targets) {
    if (!target.alive || !target.active) continue;
    const point = { x: target.x + target.width / 2, y: target.y + target.height * 0.42 };
    const distance = Math.hypot(point.x - origin.x, point.y - origin.y);
    if (distance > maximumRange) continue;

    const retained = previous?.targetId === target.id;
    const margin = retained && previous.progress === 1
      ? MAINTENANCE_MARGIN_PX
      : ACQUISITION_MARGIN_PX;
    const offset = aimPoint ? Math.hypot(aimPoint.x - point.x, aimPoint.y - point.y) : 0;
    const outsideAim = aimPoint && (
      aimPoint.x < target.x - margin || aimPoint.x > target.x + target.width + margin ||
      aimPoint.y < target.y - margin || aimPoint.y > target.y + target.height + margin
    );
    if (outsideAim || isBlocked(origin, point)) continue;

    // Keep tracking the same silhouette while it stays in the reticle.
    if (retained) {
      return {
        targetId: target.id,
        point,
        progress: Math.min(1, previous.progress + Math.max(0, deltaSeconds) / ACQUISITION_SECONDS),
      };
    }
    if (
      !best || offset < best.offset ||
      (offset === best.offset && distance < best.distance) ||
      (offset === best.offset && distance === best.distance && target.id < best.targetId)
    ) {
      best = { targetId: target.id, point, offset, distance };
    }
  }

  return best ? {
    targetId: best.targetId,
    point: best.point,
    progress: Math.min(1, Math.max(0, deltaSeconds) / ACQUISITION_SECONDS),
  } : null;
}
