/** Presentation-only adjustment of explicitly registered telescopic controls. */
import type { MountedHunterPose } from './hunterMountedPose';

type Point = { x: number; y: number };
type HandPair = readonly [Point, Point];
const HANDS = ['handFront', 'handBack'] as const;
const SHOULDERS = ['armBackUpper', 'armFrontUpper'] as const;
const CONTACT_TOLERANCE = .00002;
const REACH_RESERVE = .03;

export interface TraversalGripFitV260 {
  readonly sourceHandgrips: HandPair;
  readonly requestedHandgrips: HandPair;
  readonly fittedHandgrips: HandPair;
  /** The old unreachable request remains measurable, even when the new grip is reached. */
  readonly originalContactError: number;
  readonly remainingContactError: number;
  readonly maximumDisplacement: number;
  readonly maximumAdjustment: number;
  readonly passes: number;
  readonly converged: boolean;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const copy = (points: HandPair): [Point, Point] => [{ ...points[0] }, { ...points[1] }];
const handError = (pose: MountedHunterPose) => Math.max(pose.contactError.handFront, pose.contactError.handBack);

/**
 * Fit only an unreachable control endpoint, then run the real pose solver again.
 * Its actual shoulder and hand establish an attainable endpoint. A small inward
 * reserve lets the elbow bend; an inner-radius failure instead moves outward.
 * The solver owns every reported contact/error. Nothing relabels a missed target
 * as reached, modifies limb lengths or moves the seat and foot supports.
 */
export function fitTraversalHandgripsV260(
  sourceHandgrips: HandPair, requestedHandgrips: HandPair, initialPose: MountedHunterPose,
  solveAtHandgrips: (hands: HandPair) => MountedHunterPose,
): { pose: MountedHunterPose; gripFitV260: TraversalGripFitV260 } {
  let pose = initialPose, fitted = copy(requestedHandgrips), passes = 0;
  const originalContactError = handError(initialPose);
  for (; passes < 8 && handError(pose) > CONTACT_TOLERANCE; passes++) {
    fitted = fitted.map((target, index) => {
      if (pose.contactError[HANDS[index]] <= CONTACT_TOLERANCE) return { ...target };
      const shoulderMatrix = pose.frame.bones[SHOULDERS[index]];
      const shoulder = { x: shoulderMatrix.e, y: shoulderMatrix.f };
      const contact = pose.contacts[HANDS[index]];
      const inward = distance(target, shoulder) >= distance(contact, shoulder);
      // Fade the reserve with the miss distance. Crossing the tolerance must
      // not suddenly retract an otherwise nearly reachable control by 3%.
      const reserveAmount = Math.min(REACH_RESERVE,
        pose.contactError[HANDS[index]] / Math.max(distance(contact, shoulder), .001) * .5);
      const reserve = inward ? reserveAmount : -reserveAmount;
      return { x: contact.x + (shoulder.x - contact.x) * reserve,
        y: contact.y + (shoulder.y - contact.y) * reserve };
    }) as [Point, Point];
    pose = solveAtHandgrips(fitted);
  }
  const remainingContactError = handError(pose);
  return { pose, gripFitV260: {
    sourceHandgrips: copy(sourceHandgrips), requestedHandgrips: copy(requestedHandgrips),
    fittedHandgrips: copy(fitted), originalContactError, remainingContactError,
    maximumDisplacement: Math.max(...fitted.map((point, index) => distance(point, sourceHandgrips[index]))),
    maximumAdjustment: Math.max(...fitted.map((point, index) => distance(point, requestedHandgrips[index]))),
    passes, converged: remainingContactError <= CONTACT_TOLERANCE,
  } };
}
