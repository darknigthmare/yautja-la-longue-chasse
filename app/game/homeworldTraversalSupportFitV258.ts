/** Original adjustable rests, explicitly separate from the observed transport pixels. */
import { mountedHunterContactOffsets } from './hunterMountedPose';
import { solveHunterRig } from './hunterRig';
import { retargetUserHunterRigFrame } from './userHunterVariants';
import type { HunterAppearance } from './types';

type Point = { x: number; y: number };
export interface TraversalSupportFitV258 {
  readonly sourceFootrests: readonly Point[];
  readonly requestedFootrests: readonly Point[];
  readonly fittedFootrests: readonly Point[];
  /** World-pixel distance at the current zoom. The source markers are never overwritten. */
  readonly maximumDisplacement: number;
}

/**
 * Fit the end of each adjustable rest to its leg's actual two-segment reach.
 * Both the outer and inner radii matter: a large asymmetric leg cannot fold
 * all the way to its hip. Only the support moves; the pelvis, bones and body
 * width keep the transforms already selected by the player.
 */
export function fitTraversalFootrestsV258(appearance: HunterAppearance, saddle: Point,
  feet: readonly Point[], scale: number, widthRatio: number, facing: -1 | 1,
  sourceFootrests: readonly Point[] = feet): TraversalSupportFitV258 {
  const bind = retargetUserHunterRigFrame(appearance, solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
  const offsets = mountedHunterContactOffsets(appearance, true);
  const fitted = feet.map((source, index) => {
    const [upper, lower, end, angle] = index === 0
      ? ['legBackUpper', 'legBackLower', 'footBack', -.04] as const
      : ['legFrontUpper', 'legFrontLower', 'footFront', .06] as const;
    const first = bind.localMatrices[lower], second = bind.localMatrices[end], contact = offsets[end];
    const l1 = Math.hypot(first.e, first.f) * scale, l2 = Math.hypot(second.e, second.f) * scale;
    const sole = {
      x: (Math.cos(angle) * contact.x - Math.sin(angle) * contact.y) * scale,
      y: (Math.sin(angle) * contact.x + Math.cos(angle) * contact.y) * scale,
    };
    const hip = {
      x: (bind.bones[upper].e - bind.bones.pelvis.e - offsets.saddle.x) * scale,
      y: (bind.bones[upper].f - bind.bones.pelvis.f - offsets.saddle.y) * scale,
    };
    const dx = (source.x - saddle.x) * facing / widthRatio - sole.x - hip.x;
    const dy = source.y - saddle.y - sole.y - hip.y;
    const distance = Math.hypot(dx, dy);
    // Keep inside the IK solver's .001 world-pixel radial guard at both ends.
    const lowerReach = Math.abs(l1 - l2) + .002;
    const upperReach = l1 + l2 - .002;
    const reach = Math.max(lowerReach, Math.min(upperReach, distance));
    if (distance === reach) return { ...source };
    const direction = distance > 1e-10 ? { x: dx / distance, y: dy / distance } : { x: 0, y: 1 };
    return {
      x: saddle.x + (hip.x + direction.x * reach + sole.x) * facing * widthRatio,
      y: saddle.y + hip.y + direction.y * reach + sole.y,
    };
  });
  return {
    sourceFootrests: sourceFootrests.map(point => ({ ...point })),
    requestedFootrests: feet.map(point => ({ ...point })), fittedFootrests: fitted,
    maximumDisplacement: Math.max(0, ...fitted.map((point, index) =>
      Math.hypot(point.x - sourceFootrests[index].x, point.y - sourceFootrests[index].y))),
  };
}
