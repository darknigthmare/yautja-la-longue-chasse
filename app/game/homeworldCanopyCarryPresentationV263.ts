/** V263 opts into a compact, articulated native glider; V262 possession is unchanged. */
import { drawCanopyCarriedV262, solveCanopyCarryPoseV262, CANOPY_CARRY_REGISTRATION_V262,
  type CanopyCarryMotionV262 } from './homeworldCanopyCarryPresentationV262';
import { canopyCompactImageV263, canopyCompactSourcesReadyV263, CANOPY_COMPACT_RIG_V263 } from './canopyCompactRigV263';
import { drawTraversalAvatarV246, type TraversalPlayerVisualV246 } from './homeworldTraversalAvatarV246';
import type { CanopyCarryStateV262 } from './systems/homeworldCanopyCarryModelV262';
import type { RigPoint } from './hunterRig';

export { CANOPY_COMPACT_RIG_V263 };
export function canopyCarryCompactProgressV263(carry: CanopyCarryStateV262, phase: number, reducedMotion = false): number {
  if (!carry.gesture) return 1;
  const p = Math.min(1, Math.max(0, Number.isFinite(phase) ? phase : 0));
  // Reduced motion chooses the authoritative gesture endpoint without an extra clock.
  if (reducedMotion) return carry.gesture.kind === 'lift' ? 1 : 0;
  const t = Math.min(1, Math.max(0, (p - .16) / .62)), compact = t * t * (3 - 2 * t);
  return carry.gesture.kind === 'lift' ? compact : 1 - compact;
}
export function drawCanopyCarriedV263(g: CanvasRenderingContext2D, visual: TraversalPlayerVisualV246,
  motion: CanopyCarryMotionV262, carry: CanopyCarryStateV262, groundPoint: RigPoint,
  image: HTMLImageElement | null, auxiliary: HTMLImageElement | null) {
  const fallback = () => ({ ...drawCanopyCarriedV262(g, visual, motion, carry, groundPoint, image), compact: false, compactProgress: 0, auxiliaryReady: false });
  if (!canopyCompactSourcesReadyV263(image, auxiliary)) return fallback();
  const pose = solveCanopyCarryPoseV262(visual, motion, carry, groundPoint);
  const progress = canopyCarryCompactProgressV263(carry, pose.phase, motion.reducedMotion);
  const source = canopyCompactImageV263(g.canvas, image!, auxiliary!, progress, CANOPY_CARRY_REGISTRATION_V262.worldWidth * motion.zoom);
  if (!source) return fallback();
  const m = pose.matrix; g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  g.drawImage(source, 0, 0, CANOPY_COMPACT_RIG_V263.sourceSize[0], CANOPY_COMPACT_RIG_V263.sourceSize[1]); g.restore();
  if (!carry.gesture || pose.phase > .7 && carry.gesture.kind === 'lift' || pose.phase < .3 && carry.gesture.kind === 'place') {
    g.save(); g.strokeStyle = '#8f6242'; g.lineWidth = 2.4 * motion.zoom;
    const targets = [pose.frame.bones.armBackUpper, pose.frame.bones.pelvis];
    for (let i = 0; i < targets.length; i++) { g.beginPath(); g.moveTo(pose.contacts[i].x, pose.contacts[i].y);
      g.lineTo(targets[i].e, targets[i].f); g.stroke(); } g.restore();
  }
  return { ...drawTraversalAvatarV246(g, visual, pose.frame, pose.reach > .95), sourceReady: true,
    phase: pose.phase, contactError: pose.contactError, compact: true, compactProgress: progress, auxiliaryReady: true };
}
