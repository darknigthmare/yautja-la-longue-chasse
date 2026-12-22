/** Daylight of the 3D view (story ISLES-RENDU-A): where the sun stands at an hour, and what the weather does to
 * the light, the clouds, the haze and the ground. Pure and deterministic. Drawing only: no rule reads it. */
import data from "../data/islesDaylightV1.json" with {type: "json"};

/** What falls through the air at eye level: rain, snow, ash or sand (story ISLES-RENDU-B). */
export interface IslesDaylightFallV1 {amount: number; speed: number; drift: number; sway: number; length: number; width: number; color: string; alpha: number}

/** One weather type, as the light sees it (islesDaylightV1.json explains each value). */
export interface IslesDaylightWeatherV1 {cover: number; gloom: number; clear: number; wet: number; wind: number; tint: string; tintShare: number; fall?: IslesDaylightFallV1; lay?: {share: number; color: string}}

/** What the view is told: the hour, the weather type and the flash of a lightning (0 when flashes are reduced).
 * `still`: reduced motion, nothing sways and nothing falls. */
export interface IslesDaylightInputV1 {hour: number; weather: string; flash?: number; still?: boolean}

/** Hours of the clock that open and close the day. */
export interface IslesDaylightClockV1 {dawn: readonly number[]; dusk: readonly number[]}

export const ISLES_DAYLIGHT_V1 = data as Omit<typeof data, "weather"> & {weather: Record<string, IslesDaylightWeatherV1>};

/** Weather of the light; an unknown type is drawn as clear weather. */
export function islesDaylightWeatherV1(type: string): IslesDaylightWeatherV1 {
  return ISLES_DAYLIGHT_V1.weather[type] ?? ISLES_DAYLIGHT_V1.weather.clair;
}

/** Direction towards the sun (east +x, south +z), never under `lowest` degrees, and `low`: 0 at noon, 1 at the horizon.
 * By night the answer is the moon, which keeps the bearing the scene always had. */
export function islesSunV1(hour: number, clock: IslesDaylightClockV1, overview = false) {
  const h = ((hour % 24) + 24) % 24, rise = clock.dawn[0], set = clock.dusk[1];
  if (h <= rise || h >= set) return {x: -3 / 7, y: 6 / 7, z: 2 / 7, low: 1, up: false};
  const day = (h - rise) / (set - rise), {noonDegrees, lowestDegrees, lowestOverviewDegrees} = ISLES_DAYLIGHT_V1.sun;
  const degrees = noonDegrees * Math.sin(Math.PI * day);
  const lift = Math.max(degrees, overview ? lowestOverviewDegrees : lowestDegrees) * Math.PI / 180, turn = Math.PI * day;
  return {x: Math.cos(lift) * Math.cos(turn), y: Math.sin(lift), z: Math.cos(lift) * Math.sin(turn),
    low: 1 - Math.min(1, degrees / ISLES_DAYLIGHT_V1.sun.warmUnderDegrees), up: true};
}

/** Share of the way towards a new weather after `seconds`: the sky turns, it never jumps. */
export function islesDaylightEaseV1(seconds: number, perSecond = ISLES_DAYLIGHT_V1.easePerSecond): number {
  return 1 - Math.exp(-perSecond * Math.max(0, seconds));
}
