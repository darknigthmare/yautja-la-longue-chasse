/** Explicitly illustrated utility driver stations. No acquisition or simulation changes. */
import source from './data/homeworldUtilityStationsV261.json';
import type { TraversalTransportArtV246 } from './homeworldTraversalRiderV246';
import type { TraversalOccupantLayersV253 } from './homeworldTraversalOccupantV253';

export interface TraversalUtilityStationV261 {
  readonly modelId: string;
  readonly sourceDimensions: readonly [number, number];
  readonly art: TraversalTransportArtV246;
  readonly occupantLayers: TraversalOccupantLayersV253;
}

const stations = new Map<string, TraversalUtilityStationV261>();
for (const registration of source.profiles) {
  const point = ([x, y]: readonly number[]) => ({ x: x / registration.sourceDimensions[0], y: y / registration.sourceDimensions[1] });
  stations.set(registration.id, {
    modelId: registration.id,
    sourceDimensions: [registration.sourceDimensions[0], registration.sourceDimensions[1]],
    art: {
      src: registration.src, mode: 'profile', width: registration.width, height: 110,
      saddle: point(registration.station), hands: [point(registration.hands[0]), point(registration.hands[1])],
      feet: [point(registration.feet[0]), point(registration.feet[1])], posture: 'seated',
      adjustableFootrests: true, adjustableHandgrips: true,
      footY: registration.footY, facesRight: registration.facesRight,
      foreground: registration.foreground.map(polygon => polygon.map(point)), calibration: 'profile-sockets',
    },
    occupantLayers: { role: 'pilot', farPass: 'after-transport', interiorClip: [], reflections: [] },
  });
}

/** This opt-in never changes the legacy profile or grants a place to a passenger. */
export function traversalUtilityStationV261(modelId: string, mode: 'vehicle' | 'mount'): TraversalUtilityStationV261 | null {
  return mode === 'vehicle' ? stations.get(modelId) ?? null : null;
}

/** The new contacts are inseparable from their exact source canvas. */
export function traversalUtilityImageReadyV261(station: TraversalUtilityStationV261 | null,
  image: Pick<HTMLImageElement, 'complete' | 'naturalWidth' | 'naturalHeight'> | null): boolean {
  return !!station && !!image && image.complete
    && image.naturalWidth === station.sourceDimensions[0] && image.naturalHeight === station.sourceDimensions[1];
}
