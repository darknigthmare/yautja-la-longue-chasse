import type { GalaxySystemRegistryEntry } from '../galaxyRegistry';
import type { PlanetaryOrbitalMotionV1 } from './planetaryOrbitV1';

/** Authored parentage in this original game's chart, never a franchise claim.
 * Periods are readable game time and distances are chart units, not astronomy. */
export const PLANETARY_SATELLITE_PARENTS_V1: Readonly<Record<string, string>> = Object.freeze({
  'moon-khepri': 'planet-oseris-iv',
  'moon-saal-ridge': 'planet-oseris-vi',
  'moon-kite': 'giant-boreal',
  'moon-pyre': 'planet-cinder-12',
  'moon-ferrum-shard': 'planet-ferrum-6',
  'moon-blackwater': 'planet-naraka-delta',
  'moon-ossuary': 'planet-serekh-9',
  'moon-serekh-dusk': 'planet-serekh-prime',
  'moon-thalassa-shell': 'planet-thalassa-8',
  'moon-quarantine': 'planet-mycora-nox',
  'moon-obsidian': 'planet-acheron-sigma',
  'moon-kaail-watch': 'planet-kaail-prime',
  'moon-vardos-foundation': 'planet-vardos-iii',
  'moon-umbra-occulter': 'planet-umbra-terminus',
  'moon-eryndor-cairn': 'planet-eryndor-v',
  'moon-sequoia-bark': 'planet-sequoia-ix',
  'moon-khar-sul-echo': 'planet-khar-sul',
  'moon-aruun-vel': 'giant-aruun-nacre',
  'moon-velsith-lacuna': 'planet-velsith-iv',
  'moon-thren-palisade': 'planet-thren-ii',
});

const hour = 3_600_000;
/** Stable identity-based parameters: appending a body never changes its neighbours. */
const hash = (id: string) => [...id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 0);

export function enrichPlanetaryOrbitsV1(systems: readonly GalaxySystemRegistryEntry[]): readonly GalaxySystemRegistryEntry[] {
  return Object.freeze(systems.map(system => {
    const ids = new Set(system.bodies.map(body => body.id));
    return Object.freeze({ ...system, bodies: Object.freeze(system.bodies.map(body => {
      const seed = hash(body.id), parentBodyId = PLANETARY_SATELLITE_PARENTS_V1[body.id];
      if (body.type === 'moon' && !parentBodyId) throw new Error(`Lune sans parent : ${body.id}`);
      if (parentBodyId && !ids.has(parentBodyId)) throw new Error(`Parent hors système : ${body.id}`);
      const orbitalMotion: Readonly<PlanetaryOrbitalMotionV1> = Object.freeze({
        periodGameMs: parentBodyId ? (3 + seed % 9) * hour : (12 + seed % 61) * hour,
        ...(parentBodyId ? { parentBodyId, satelliteRadius: .065 + (seed % 4) * .012 } : {}),
        direction: body.id === 'moon-umbra-occulter' ? -1 : 1,
        dayLengthGameMs: (45 + seed % 106) * 60_000,
        dayPhaseDegrees: seed % 360,
        seasonPhaseDegrees: (seed >>> 4) % 360,
        axialTiltDegrees: body.type === 'station' ? 0 : 4 + seed % 29,
      });
      return Object.freeze({ ...body, orbitalMotion });
    })) });
  }));
}
