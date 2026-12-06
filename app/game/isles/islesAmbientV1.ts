/** The Isles V1 · ambient rules, pure (decisions of 6 December 2026, app/game/data/islesAmbientV1.json):
 * - which helicopter model a wave or a line draws (military variants for the army and ARGOS, civilian for traffic);
 * - how dark it is at an hour (0 day … 1 night) and whether the lights of the towns are on;
 * - the share of the road traffic on the roads at an hour, and which vehicle is shown at that share;
 * - the level of detail of a streamed zone by its distance to the camera, with hysteresis.
 * No browser object here: tests/isles-ambient-v1.test.mjs runs it in Node. */

export interface IslesHelicopterRulesV1 {
  civilian: string;
  /** Model id by service of a wave (`militaire`, `argos`). */
  variants: Record<string, string>;
  /** When a wave carries several services, the first of this list that it carries picks the model. */
  priority: string[];
  /** Model service of a wave whose services name no variant. */
  waveDefault: string;
  /** Transport lines drawn with a variant (empty: every line stays civilian). */
  militaryLines: string[];
}

export interface IslesTrafficRulesV1 {
  /** Transport kinds of the road traffic thinned by the hour (scheduled buses, trains and ferries stay). */
  kinds: string[];
  /** [hour, share 0..1], hours ascending from 0 to 24. */
  curve: [number, number][];
  minimum: number;
}

export interface IslesLodRulesV1 {
  /** Zones within this Chebyshev ring of the camera's zone are built in full. */
  fullRing: number;
  /** A full zone falls back to far only this many rings further (no rebuild at every step across a border). */
  hysteresis: number;
  /** Tiles merged per side in the terrain of a far zone. */
  terrainStep: number;
  crownDetail: number;
}

export interface IslesClockLikeV1 { nightFrom: number; nightTo: number; dawn: [number, number]; dusk: [number, number] }

/** The model a helicopter draws: a wave of the siege by the services it drops, a line of traffic by its id. */
export function islesHelicopterModelV1(rules: IslesHelicopterRulesV1, of: {wave?: {services: readonly string[]}; line?: string}): string {
  if (of.wave) {
    for (const service of rules.priority) if (of.wave.services.includes(service) && rules.variants[service]) return rules.variants[service];
    return rules.variants[rules.waveDefault] ?? rules.civilian;
  }
  if (of.line && rules.militaryLines.includes(of.line)) return rules.variants[rules.waveDefault] ?? rules.civilian;
  return rules.civilian;
}

/** 0 by day, 1 by night, a linear twilight across `dusk` and `dawn` (hours of the clock of the free hunt). */
export function islesNightFactorV1(hour: number, clock: IslesClockLikeV1): number {
  const h = ((hour % 24) + 24) % 24;
  const [duskFrom, duskTo] = clock.dusk, [dawnFrom, dawnTo] = clock.dawn;
  if (h >= duskFrom && h < duskTo) return (h - duskFrom) / (duskTo - duskFrom);
  if (h >= dawnFrom && h < dawnTo) return 1 - (h - dawnFrom) / (dawnTo - dawnFrom);
  if (h >= duskTo || h < dawnFrom) return 1;
  return 0;
}

/** Share 0..1 of the road traffic at an hour: the curve, read linearly, never under `minimum`. */
export function islesTrafficDensityV1(hour: number, rules: IslesTrafficRulesV1): number {
  const h = ((hour % 24) + 24) % 24, curve = rules.curve;
  let share = curve.length ? curve[curve.length - 1][1] : 1;
  for (let i = 1; i < curve.length; i++) {
    const [h0, s0] = curve[i - 1], [h1, s1] = curve[i];
    if (h >= h0 && h <= h1) { share = h1 > h0 ? s0 + (s1 - s0) * (h - h0) / (h1 - h0) : s1; break; }
  }
  return Math.max(rules.minimum, Math.min(1, share));
}

/** A stable value 0..1 of an id (FNV-1a): the same vehicle is kept or left out at the same share. */
export function islesIdShareV1(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h / 0x100000000;
}

/** Whether a vehicle shows at this hour: lines of other kinds always, the vehicle ridden always, road traffic by its share. */
export function islesTrafficShowsV1(vehicle: {id: string; kind: string}, hour: number, rules: IslesTrafficRulesV1, riding?: string | null): boolean {
  if (!rules.kinds.includes(vehicle.kind) || vehicle.id === riding) return true;
  return islesIdShareV1(vehicle.id) < islesTrafficDensityV1(hour, rules);
}

/** Level of detail of a zone at `ring` (Chebyshev distance in zones to the camera's zone): 0 full, 1 far.
 * `current` is the level it was built at (null: not built yet); a full zone stays full up to fullRing + hysteresis. */
export function islesZoneLodV1(ring: number, current: 0 | 1 | null, rules: IslesLodRulesV1): 0 | 1 {
  if (ring <= rules.fullRing) return 0;
  if (current === 0 && ring <= rules.fullRing + rules.hysteresis) return 0;
  return 1;
}
