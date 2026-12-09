/** Revised station art only. Original catalogue identities and mobility state remain authoritative. */
import data from './data/homeworldTraversalProfilesV254.json';
import type { TraversalProfileArtV252 } from './homeworldTraversalProfilesV252';
import type { TraversalOccupantLayersV253 } from './homeworldTraversalOccupantV253';

type SourcePoint = readonly [number, number];
interface StationSourceV254 {
  readonly id: string;
  readonly kind: 'vehicle';
  readonly role: 'pilot';
  readonly src: string;
  readonly sourceDimensions: SourcePoint;
  readonly width: number;
  readonly posture: 'seated' | 'standing';
  readonly station: SourcePoint;
  readonly hands: readonly [SourcePoint, SourcePoint];
  readonly feet: readonly [SourcePoint, SourcePoint];
  readonly foreground: readonly (readonly SourcePoint[])[];
  readonly footY: number;
  readonly facesRight: boolean;
  readonly interiorClip: readonly SourcePoint[];
  readonly reflections: readonly { readonly opacity: number; readonly polygon: readonly SourcePoint[] }[];
}

const profiles = new Map<string, TraversalProfileArtV252>();
const layers = new Map<string, TraversalOccupantLayersV253>();
for (const source of data.profiles as unknown as readonly StationSourceV254[]) {
  const point = ([x, y]: SourcePoint) => ({ x: x / source.sourceDimensions[0], y: y / source.sourceDimensions[1] });
  const key = `${source.kind}:${source.id}`;
  profiles.set(key, {
    src: source.src, mode: 'profile', width: source.width, height: 110,
    saddle: point(source.station), hands: [point(source.hands[0]), point(source.hands[1])],
    feet: [point(source.feet[0]), point(source.feet[1])], posture: source.posture,
    foreground: source.foreground.map(polygon => polygon.map(point)),
    footY: source.footY, facesRight: source.facesRight, calibration: 'profile-sockets',
  });
  layers.set(key, {
    role: 'pilot', farPass: 'after-transport',
    interiorClip: source.interiorClip.map(point),
    reflections: source.reflections.map(layer => ({ opacity: layer.opacity, polygon: layer.polygon.map(point) })),
  });
}

/** A new art path never changes the model ID saved by the simulation. */
export function traversalStationProfileV254(modelId: string, mode: 'vehicle' | 'mount'): TraversalProfileArtV252 | null {
  return profiles.get(`${mode}:${modelId}`) ?? null;
}

/** Open helms and the suspended harness have their authored supports behind both sides of the body. */
export function traversalStationLayersV254(modelId: string, mode: 'vehicle' | 'mount'): TraversalOccupantLayersV253 | null {
  return layers.get(`${mode}:${modelId}`) ?? null;
}
