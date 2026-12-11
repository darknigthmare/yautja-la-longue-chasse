/** Source-pixel driver stations. Does not change catalogue eligibility or ownership. */
import previous from './data/homeworldTraversalProfilesV251.json';
import additions from './data/homeworldTraversalProfilesV252.json';
import occupiedSeats from './data/homeworldTraversalProfilesV253.json';
import passengerSeats from './data/homeworldTraversalProfilesV258.json';

type Point = { x: number; y: number };
export interface TraversalProfileArtV252 {
  readonly src: string;
  readonly mode: 'profile';
  readonly width: number;
  readonly height: number;
  readonly saddle: Point;
  readonly hands: readonly [Point, Point];
  readonly feet: readonly [Point, Point];
  readonly posture: 'seated' | 'standing';
  readonly adjustableFootrests?: boolean;
  /** Original adjustable command extensions; never inferred for a seat or a rail. */
  readonly adjustableHandgrips?: boolean;
  readonly foreground: readonly (readonly Point[])[];
  readonly footY: number;
  readonly facesRight: boolean;
  readonly calibration: 'profile-sockets';
}

const profiles = new Map<string, TraversalProfileArtV252>();
for (const source of [...previous.profiles, ...additions.profiles, ...occupiedSeats.profiles, ...passengerSeats.profiles]) {
  const point = ([x, y]: readonly number[]): Point => ({ x: x / source.sourceDimensions[0], y: y / source.sourceDimensions[1] });
  profiles.set(`${source.kind}:${source.id}`, {
    src: source.src, mode: 'profile', width: source.width, height: 110,
    saddle: point(source.station), hands: [point(source.hands[0]), point(source.hands[1])],
    feet: [point(source.feet[0]), point(source.feet[1])],
    posture: source.posture === 'standing' ? 'standing' : 'seated',
    ...('adjustableFootrests' in source && source.adjustableFootrests === true ? { adjustableFootrests: true } : {}),
    ...('adjustableHandgrips' in source && source.adjustableHandgrips === true ? { adjustableHandgrips: true } : {}),
    foreground: source.foreground.map(polygon => polygon.map(point)),
    footY: source.footY, facesRight: source.facesRight, calibration: 'profile-sockets',
  });
}

/** Parked and ridden views share normalization; previous V251 values are unchanged. */
export function traversalTransportProfileV252(modelId: string, mode: 'vehicle' | 'mount'): TraversalProfileArtV252 | null {
  return profiles.get(`${mode}:${modelId}`) ?? null;
}

export type TraversalPilotVisibilityV252 = 'visible' | 'occluded-interior' | 'uncrewed' | 'unresolved-station';
const pilotVisibility = new Map<string, TraversalPilotVisibilityV252>(additions.vehicleSourceReview.map(source =>
  [source.id, source.pilotVisibility === 'occluded-interior' ? 'occluded-interior'
    : source.pilotVisibility === 'uncrewed' ? 'uncrewed' : 'visible']));
for (const source of passengerSeats.remainingUncalibrated) pilotVisibility.set(source.id, 'unresolved-station');

/** An absent driving station never puts its occupant on a roof, in a forge or inside a cargo cage. */
export function traversalTransportPilotVisibilityV252(modelId: string, mode: 'vehicle' | 'mount'): TraversalPilotVisibilityV252 {
  return mode === 'vehicle' ? pilotVisibility.get(modelId) ?? 'visible' : 'visible';
}
