import type { GalaxyBodyOrbit, GalaxyRegistryPosition } from '../galaxyRegistry';
import { PLANETARY_CLOCK_MAX_GAME_MS_V1 } from './planetaryClockV1';

/** Authored game-time cycles, in milliseconds. These chart units are not an
 * astronomical simulation or a claim about a franchise world's real orbit. */
export interface PlanetaryOrbitalMotionV1 {
  periodGameMs: number;
  direction: 1 | -1;
  parentBodyId?: string;
  satelliteRadius?: number;
  dayLengthGameMs: number;
  dayPhaseDegrees: number;
  seasonPhaseDegrees: number;
  axialTiltDegrees: number;
}

export interface PlanetaryOrbitBodyV1 {
  id: string;
  orbit: Readonly<GalaxyBodyOrbit>;
  orbitalMotion?: Readonly<PlanetaryOrbitalMotionV1>;
  /** Retain the immutable origin when an already projected tree is sampled. */
  authoredOrbit?: Readonly<GalaxyBodyOrbit>;
}

export interface PlanetaryOrbitalProjectionV1 {
  position: Readonly<GalaxyRegistryPosition>;
  orbit: Readonly<GalaxyBodyOrbit>;
  authoredOrbit: Readonly<GalaxyBodyOrbit>;
  orbitCenter: Readonly<GalaxyRegistryPosition>;
  parentBodyId: string | null;
  localSolarPhase: number;
  seasonPhase: number;
  axialTiltDegrees: number;
}

export interface PlanetarySurfaceConditionsV1 {
  localSolarPhase: number;
  seasonPhase: number;
  solarDeclinationDegrees: number;
  solarAltitudeDegrees: number;
  daylightFraction: number;
  illumination: number;
  period: 'day' | 'twilight' | 'night';
  exposureFactor: number;
}

const radians = Math.PI / 180;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const phase = (value: number) => ((value % 1) + 1) % 1;
const angle = (value: number) => phase(value / 360) * 360;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
export const validPlanetaryGameTimeV1 = (value: unknown): value is number =>
  finite(value) && value >= 0 && value <= PLANETARY_CLOCK_MAX_GAME_MS_V1;

function validateMotion(motion: Readonly<PlanetaryOrbitalMotionV1>, id: string): void {
  if (!finite(motion.periodGameMs) || motion.periodGameMs <= 0 ||
      !finite(motion.dayLengthGameMs) || motion.dayLengthGameMs <= 0 ||
      (motion.direction !== 1 && motion.direction !== -1) ||
      !finite(motion.dayPhaseDegrees) || !finite(motion.seasonPhaseDegrees) ||
      !finite(motion.axialTiltDegrees) || Math.abs(motion.axialTiltDegrees) > 45 ||
      (motion.parentBodyId !== undefined && (typeof motion.parentBodyId !== 'string' ||
        !motion.parentBodyId || !finite(motion.satelliteRadius) ||
        motion.satelliteRadius <= 0 || motion.satelliteRadius > 1))) {
    throw new RangeError(`Paramètres orbitaux invalides : ${id}`);
  }
}

/** Absolute projection from saved active time. No integration, wall clock,
 * random draw or mutation: a moon follows its parent's current position,
 * including when the parent occurs later in the catalogue. */
export function projectPlanetarySystemV1<T extends PlanetaryOrbitBodyV1>(
  bodies: readonly T[], elapsedGameMs = 0,
): readonly (T & PlanetaryOrbitalProjectionV1)[] {
  if (!validPlanetaryGameTimeV1(elapsedGameMs)) throw new RangeError('Temps orbital invalide.');
  const indexed = new Map<string, T>();
  for (const body of bodies) {
    if (!body.id || indexed.has(body.id)) throw new RangeError(`Identité orbitale dupliquée : ${body.id}`);
    indexed.set(body.id, body);
  }
  const projected = new Map<string, T & PlanetaryOrbitalProjectionV1>();
  const visiting = new Set<string>();
  const sample = (body: T): T & PlanetaryOrbitalProjectionV1 => {
    const previous = projected.get(body.id);
    if (previous) return previous;
    if (visiting.has(body.id)) throw new RangeError(`Cycle de parents orbitaux : ${body.id}`);
    visiting.add(body.id);
    const authoredOrbit = body.authoredOrbit ?? body.orbit;
    if (!finite(authoredOrbit.radius) || authoredOrbit.radius < 0 || authoredOrbit.radius > 1 ||
        !finite(authoredOrbit.angleDegrees) || !finite(authoredOrbit.inclinationDegrees) ||
        Math.abs(authoredOrbit.inclinationDegrees) > 90) throw new RangeError(`Orbite invalide : ${body.id}`);
    const motion = body.orbitalMotion;
    if (motion) validateMotion(motion, body.id);
    const parentBodyId = motion?.parentBodyId ?? null;
    const parent = parentBodyId ? indexed.get(parentBodyId) : null;
    if (parentBodyId && !parent) throw new RangeError(`Parent orbital absent : ${body.id}`);
    const parentProjection = parent ? sample(parent) : null;
    const orbitCenter = parentProjection?.position ?? { x: 40, y: 50 };
    const cycle = motion ? (elapsedGameMs % motion.periodGameMs) / motion.periodGameMs : 0;
    const orbit = {
      radius: parent ? motion!.satelliteRadius! : authoredOrbit.radius,
      angleDegrees: angle(authoredOrbit.angleDegrees + cycle * 360 * (motion?.direction ?? 1)),
      inclinationDegrees: authoredOrbit.inclinationDegrees,
    };
    const orbitalAngle = orbit.angleDegrees * radians;
    const result = {
      ...body, authoredOrbit, orbit, orbitCenter, parentBodyId,
      position: {
        x: orbitCenter.x + Math.cos(orbitalAngle) * 36 * orbit.radius,
        y: orbitCenter.y + Math.sin(orbitalAngle) * 31 * orbit.radius * Math.cos(orbit.inclinationDegrees * radians),
      },
      localSolarPhase: motion ? phase((elapsedGameMs % motion.dayLengthGameMs) / motion.dayLengthGameMs + motion.dayPhaseDegrees / 360) : .5,
      // A satellite shares its parent's year around the star. Its short
      // relative orbit must not create a new summer every few game hours.
      seasonPhase: parentProjection?.seasonPhase ?? (motion ? phase(cycle + motion.seasonPhaseDegrees / 360) : 0),
      axialTiltDegrees: motion?.axialTiltDegrees ?? 0,
    };
    visiting.delete(body.id);
    projected.set(body.id, result);
    return result;
  };
  return bodies.map(sample);
}

export function planetaryPositionForBodyV1(
  bodies: readonly PlanetaryOrbitBodyV1[], bodyId: string, elapsedGameMs = 0,
): Readonly<GalaxyRegistryPosition> | null {
  return projectPlanetarySystemV1(bodies, elapsedGameMs).find(body => body.id === bodyId)?.position ?? null;
}

/** Local day/night and seasons from one orbital sample. Latitude/longitude
 * are site coordinates; no weather, resource or campaign reward is invented. */
export function planetarySurfaceConditionsV1(
  body: Pick<PlanetaryOrbitalProjectionV1, 'localSolarPhase' | 'seasonPhase' | 'axialTiltDegrees'>,
  latitudeDegrees = 0, longitudeDegrees = 0,
): PlanetarySurfaceConditionsV1 {
  if (!finite(latitudeDegrees) || Math.abs(latitudeDegrees) > 90 || !finite(longitudeDegrees) ||
      !finite(body.localSolarPhase) || !finite(body.seasonPhase) || !finite(body.axialTiltDegrees) ||
      Math.abs(body.axialTiltDegrees) > 45) throw new RangeError('Coordonnées de surface invalides.');
  const localSolarPhase = phase(body.localSolarPhase + longitudeDegrees / 360);
  const seasonPhase = phase(body.seasonPhase);
  const solarDeclinationDegrees = Math.sin(seasonPhase * 2 * Math.PI) * body.axialTiltDegrees;
  const latitude = latitudeDegrees * radians, declination = solarDeclinationDegrees * radians;
  const center = Math.sin(latitude) * Math.sin(declination);
  const amplitude = Math.cos(latitude) * Math.cos(declination);
  const altitudeSine = clamp(center + amplitude * Math.cos((localSolarPhase - .5) * 2 * Math.PI), -1, 1);
  const solarAltitudeDegrees = Math.asin(altitudeSine) / radians;
  const daylightFraction = amplitude < 1e-12 ? (center > 1e-12 ? 1 : center < -1e-12 ? 0 : .5)
    : Math.acos(clamp(-center / amplitude, -1, 1)) / Math.PI;
  const twilightSine = Math.sin(6 * radians);
  const illumination = clamp((altitudeSine + twilightSine) / (1 + twilightSine), 0, 1);
  return { localSolarPhase, seasonPhase, solarDeclinationDegrees, solarAltitudeDegrees,
    daylightFraction, illumination,
    period: solarAltitudeDegrees > 6 ? 'day' : solarAltitudeDegrees >= -6 ? 'twilight' : 'night',
    exposureFactor: .25 + .75 * illumination };
}
