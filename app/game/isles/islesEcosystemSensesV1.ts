/** The Isles V1 · senses of the animals: sight, hearing and smell, with the wind.
 * An animal sees inside its field of view and its own light, hears a noise by its reach, and smells what the wind
 * carries to it: a hunter upwind of its prey is smelled from far away, a hunter downwind is not.
 * Conventions: north is −z and east is +x; an animal of yaw `a` faces (sin a, cos a).
 * Pure and deterministic. Numbers: `senses` in app/game/data/islesEcosystemV1.json and the guild of each species. */
import {islesLookHashV1} from "./islesLivingLookV1";
import type {IslesEcosystemRulesV1} from "./islesEcosystemV1";

/** Numbers of the senses (`senses` in the data). */
export interface IslesEcosystemSensesTuningV1 {
  sight: {restFactor: number; coverFactor: number; crouchFactor: number; cloakStill: number; cloakMoving: number};
  hearing: {still: number; crouch: number; walk: number; run: number; windMask: number};
  smell: {upwind: number; downwind: number; calm: number; calmFactor: number; cloaked: number; bloodFactor: number; restFactor: number; weather: Record<string, number>};
  wind: {blockHours: number; spread: number; prevailing: Record<string, number>; speed: Record<string, number[]>; labels: [number, string][]; compass: string[]};
}

/** The wind over an island. */
export interface IslesEcosystemWindV1 {
  /** Where it comes from, in degrees (0 = north, 90 = east). */
  fromDegrees: number;
  /** Unit vector of the direction it blows towards. */
  x: number; z: number;
  /** Metres per second. */
  speed: number;
  /** What the player reads: "vent modéré du nord-ouest". */
  label: string;
}

/** What an animal perceives of a target. */
export interface IslesEcosystemPerceptionV1 {
  distance: number;
  seen: boolean; heard: boolean; smelled: boolean;
  detected: boolean;
  /** The sense that reaches the farthest among those that perceive the target. */
  by: "vue" | "ouïe" | "odorat" | null;
  /** Reach of each sense towards this target, in metres (sight is 0 outside the field of view). */
  ranges: {sight: number; hearing: number; smell: number};
}

/** The one perceived: the hunter, a person or another animal. */
export interface IslesEcosystemScentTargetV1 {
  x: number; z: number;
  cloaked?: boolean; moving?: boolean; running?: boolean; crouched?: boolean;
  /** Standing in tall grass, reeds, bushes or crops. */
  inCover?: boolean;
  /** Reach in metres of a noise made now (a plasma shot); replaces the noise of the steps when larger. */
  noise?: number;
  /** Bleeding, or carrying a fresh trophy: smelled from farther. */
  bleeding?: boolean;
}

/** Where and when the perception happens. `weather` takes the fields of a weather type of the living-world data. */
export interface IslesEcosystemSenseEnvV1 { hour: number; wind?: IslesEcosystemWindV1 | null; weather?: {type?: string; humanSight?: number; noiseCover?: number} }

const tuningOf = (rules: IslesEcosystemRulesV1) => rules.data.senses as unknown as IslesEcosystemSensesTuningV1;
const isNight = (hour: number) => { const h = ((hour % 24) + 24) % 24; return h >= 20 || h < 5; };

/** Wind over an island at a game hour: it holds for a block of `wind.blockHours` hours, comes from the prevailing
 * direction of the climate ± `wind.spread` degrees, and blows as hard as the weather says. Drawn from the seed. */
export function islesEcosystemWindV1(rules: IslesEcosystemRulesV1, islandId: string, hours: number, seed: number, weatherType = "clair"): IslesEcosystemWindV1 {
  const wind = tuningOf(rules).wind, block = Math.floor(hours / Math.max(0.1, wind.blockHours)), key = islandId + "|" + block + "|" + seed;
  const prevailing = wind.prevailing[rules.islands[islandId]?.family ?? ""] ?? 270;
  const fromDegrees = (((prevailing + (islesLookHashV1(key, 41) * 2 - 1) * wind.spread) % 360) + 360) % 360, range = wind.speed[weatherType] ?? wind.speed.clair ?? [0, 0];
  const speed = range[0] + (range[1] - range[0]) * islesLookHashV1(key, 42), radians = fromDegrees * Math.PI / 180;
  const force = wind.labels.find(item => speed < item[0])?.[1] ?? "vent", sector = wind.compass[Math.round(fromDegrees / (360 / Math.max(1, wind.compass.length))) % Math.max(1, wind.compass.length)] ?? "";
  // It comes from (sin, −cos) and blows the other way.
  return {fromDegrees, x: -Math.sin(radians), z: Math.cos(radians), speed, label: speed < (wind.labels[0]?.[0] ?? 0) ? force : force + " du " + sector};
}

/** How well the wind carries the smell of `source` to `nose`: 1 when the nose is straight downwind of the source,
 * −1 when it is straight upwind, 0 across the wind or when the two stand at the same place. */
export function islesEcosystemScentDriftV1(wind: {x: number; z: number}, source: {x: number; z: number}, nose: {x: number; z: number}): number {
  const dx = nose.x - source.x, dz = nose.z - source.z, length = Math.hypot(dx, dz);
  return length > 1e-6 ? (dx * wind.x + dz * wind.z) / length : 0;
}

/** Sight, hearing and smell of an animal of `species` towards a target.
 * Sight: the range of the species in its own light (multiplied by `dark` in the other one), by the weather, halved at
 * rest, cut by cover, a crouch and the cloak; nothing outside the field of view.
 * Hearing: the reach of the noise by the ear of the species, less what the weather and the wind drown.
 * Smell: the range of the species, longer when the wind carries the smell to it, much shorter against the wind, washed
 * by the rain. The cloak does not hide a smell. */
export function islesEcosystemPerceiveV1(rules: IslesEcosystemRulesV1, species: string, animal: {x: number; z: number; yaw: number; resting?: boolean},
  target: IslesEcosystemScentTargetV1, env: IslesEcosystemSenseEnvV1): IslesEcosystemPerceptionV1 {
  const t = tuningOf(rules), profile = rules.profiles[species], dx = target.x - animal.x, dz = target.z - animal.z, distance = Math.hypot(dx, dz);
  if (!profile) return {distance, seen: false, heard: false, smelled: false, detected: false, by: null, ranges: {sight: 0, hearing: 0, smell: 0}};
  const senses = profile.senses, weather = env.weather ?? {};
  // Sight.
  const ownLight = profile.active !== "nuit" && profile.active !== "jour" ? true : isNight(env.hour) === (profile.active === "nuit");
  let sight = senses.sight * (ownLight ? 1 : senses.dark) * (weather.humanSight ?? 1);
  if (animal.resting) sight *= t.sight.restFactor;
  if (target.inCover) sight *= t.sight.coverFactor;
  if (target.crouched) sight *= t.sight.crouchFactor;
  if (target.cloaked) sight *= target.moving ? t.sight.cloakMoving : t.sight.cloakStill;
  if (distance > 1e-6) {
    const facing = (Math.sin(animal.yaw) * dx + Math.cos(animal.yaw) * dz) / distance;
    if (Math.acos(Math.min(1, Math.max(-1, facing))) * 180 / Math.PI > senses.fov / 2) sight = 0;
  }
  // Hearing.
  const steps = target.running ? t.hearing.run : target.moving ? (target.crouched ? t.hearing.crouch : t.hearing.walk) : t.hearing.still;
  const hearing = Math.max(steps, target.noise ?? 0) * senses.hearing * (animal.resting ? t.sight.restFactor : 1) * (1 - Math.min(1, Math.max(0, weather.noiseCover ?? 0)))
    * (1 - Math.min(0.9, t.hearing.windMask * (env.wind?.speed ?? 0)));
  // Smell.
  let smell = senses.smell * (weather.type ? t.smell.weather[weather.type] ?? 1 : 1) * (target.bleeding ? t.smell.bloodFactor : 1) * (animal.resting ? t.smell.restFactor : 1) * (target.cloaked ? t.smell.cloaked : 1);
  if (!env.wind || env.wind.speed < t.smell.calm) smell *= t.smell.calmFactor;
  else { const drift = islesEcosystemScentDriftV1(env.wind, target, animal); smell *= drift >= 0 ? 1 + (t.smell.upwind - 1) * drift : 1 + (1 - t.smell.downwind) * drift; }
  const seen = distance <= sight, heard = distance <= hearing, smelled = distance <= smell;
  const by = [["vue", seen ? sight : -1], ["ouïe", heard ? hearing : -1], ["odorat", smelled ? smell : -1]].sort((a, b) => (b[1] as number) - (a[1] as number))[0];
  return {distance, seen, heard, smelled, detected: seen || heard || smelled, by: (by[1] as number) >= 0 ? by[0] as IslesEcosystemPerceptionV1["by"] : null, ranges: {sight, hearing, smell}};
}

/** What the hunter reads about the wind before an approach: whether its smell goes to the prey or away from it. */
export function islesEcosystemWindAdviceV1(rules: IslesEcosystemRulesV1, wind: IslesEcosystemWindV1, hunter: {x: number; z: number}, prey: {x: number; z: number}): {drift: number; safe: boolean; text: string} {
  const calm = wind.speed < tuningOf(rules).smell.calm, drift = calm ? 0 : islesEcosystemScentDriftV1(wind, hunter, prey);
  const text = calm ? "Air immobile : ton odeur se répand en rond, approche lentement."
    : drift > 0.35 ? "Le vent porte ton odeur vers la proie : contourne-la."
    : drift < -0.35 ? "Tu es sous le vent : la proie ne te sent pas." : "Vent de travers : ton odeur passe à côté de la proie.";
  return {drift, safe: drift <= 0.35, text};
}
