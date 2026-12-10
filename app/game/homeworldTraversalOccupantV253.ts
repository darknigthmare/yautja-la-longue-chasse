/** Presentation-only layers for the three observed V253 stations. No mobility eligibility changes. */
import source from './data/homeworldTraversalProfilesV253.json';
import passengerSeats from './data/homeworldTraversalProfilesV258.json';

type Point = { x: number; y: number };
export interface TraversalOccupantLayersV253 {
  readonly role: 'pilot' | 'occupant' | 'authority';
  /** These open seats need both sides of the body in front of their existing backrest. */
  readonly farPass: 'after-transport';
  readonly interiorClip: readonly Point[];
  /** Reuse only the observed highlight/crack patches; a second whole seat is never composited. */
  readonly reflections: readonly { readonly opacity: number; readonly polygon: readonly Point[] }[];
}

const layers = new Map<string, TraversalOccupantLayersV253>();
for (const profile of [...source.profiles, ...passengerSeats.profiles]) {
  const point = ([x, y]: readonly number[]): Point => ({ x: x / profile.sourceDimensions[0], y: y / profile.sourceDimensions[1] });
  layers.set(`${profile.kind}:${profile.id}`, {
    role: profile.role === 'authority' ? 'authority' : profile.role === 'occupant' ? 'occupant' : 'pilot',
    farPass: 'after-transport',
    interiorClip: profile.interiorClip.map(point),
    reflections: profile.reflections.map(layer => ({ opacity: layer.opacity, polygon: layer.polygon.map(point) })),
  });
}

/** A role describes a source composition, not a new pilot, passenger, ownership or NPC state. */
export function traversalOccupantLayersV253(modelId: string, mode: 'vehicle' | 'mount'): TraversalOccupantLayersV253 | null {
  return layers.get(`${mode}:${modelId}`) ?? null;
}
