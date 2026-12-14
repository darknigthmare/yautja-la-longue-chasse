/**
 * The Isles · Bible suite 2, feel and accessibility of the image (ISLES-BIBLE-SUITE-2): the camera shake of the impacts and
 * explosions under the « Secousses » setting (0: nothing), and the colour-blind ramp of the thermal vision handed to the
 * scene's shaders, so that it recolours the thermal response only (not the whole canvas). Data: islesBibleSuiteFeelV1.json.
 * Design: docs/campagne/ISLES_SUITE_ONBOARDING_20261213.md (accessibility: « moins d'effets », colour-blind modes).
 *
 * Pure and deterministic: the offset is a sum of sines of the game clock, no random draw.
 */
import {ISLES_THERMAL_PALETTES_V1, type IslesColorModeV1} from "./islesBibleSuiteSettingsV1";

/** Tuning of the shake. */
export interface IslesSuiteShakeRulesV1 {
  maxMeters: number; decayPerSecond: number; impactPerHealth: number; impactMin: number;
  explosion: Record<string, number>; explosionReach: number; frequency: [number, number, number];
}

/** The trauma left (0..1). */
export interface IslesSuiteShakeV1 { trauma: number }

/** No shake. */
export function createIslesSuiteShakeV1(): IslesSuiteShakeV1 { return {trauma: 0}; }

/** A blow taken by the hunter: `damage` out of `maxHealth`. Ignored at a setting of 0. */
export function islesSuiteShakeImpactV1(state: IslesSuiteShakeV1, rules: IslesSuiteShakeRulesV1, damage: number, maxHealth: number, setting: number): IslesSuiteShakeV1 {
  if (!(setting > 0) || !(damage > 0) || !(maxHealth > 0)) return state;
  const add = Math.max(rules.impactMin, damage / maxHealth * rules.impactPerHealth);
  return {trauma: Math.min(1, state.trauma + add)};
}

/** An explosion of `kind` (lava, vehicle…) `distance` metres away. Ignored at a setting of 0 or beyond the reach. */
export function islesSuiteShakeExplosionV1(state: IslesSuiteShakeV1, rules: IslesSuiteShakeRulesV1, kind: string, distance: number, setting: number): IslesSuiteShakeV1 {
  if (!(setting > 0)) return state;
  const near = Math.max(0, 1 - Math.max(0, distance) / rules.explosionReach);
  if (near <= 0) return state;
  return {trauma: Math.min(1, state.trauma + (rules.explosion[kind] ?? rules.explosion.default ?? 0) * near)};
}

/** The trauma decays with the time. */
export function stepIslesSuiteShakeV1(state: IslesSuiteShakeV1, rules: IslesSuiteShakeRulesV1, dt: number): IslesSuiteShakeV1 {
  if (state.trauma <= 0) return state;
  const trauma = Math.max(0, state.trauma - rules.decayPerSecond * Math.max(0, dt));
  return trauma === state.trauma ? state : {trauma};
}

/** Offset of the eye in metres for this frame, or null when nothing shakes (setting 0 or no trauma). */
export function islesSuiteShakeOffsetV1(state: IslesSuiteShakeV1, rules: IslesSuiteShakeRulesV1, seconds: number, setting: number): {x: number; y: number; z: number} | null {
  const amp = rules.maxMeters * state.trauma * state.trauma * Math.max(0, Math.min(1, setting));
  if (!(amp > 1e-4)) return null;
  const [fx, fy, fz] = rules.frequency;
  return {x: amp * Math.sin(seconds * fx), y: amp * 0.6 * Math.sin(seconds * fy + 1.3), z: amp * Math.sin(seconds * fz + 2.1)};
}

/** The colour-blind ramp of the thermal vision as five RGB stops (0–1) flattened, or null for the standard colours. */
export function islesSuiteThermalRampV1(mode: IslesColorModeV1): number[] | null {
  if (mode === "standard") return null;
  const ramp = ISLES_THERMAL_PALETTES_V1[mode];
  if (!ramp || ramp.length < 5) return null;
  const stops = [0, 1, 2, 3, 4].map(i => ramp[Math.round(i * (ramp.length - 1) / 4)]);
  return stops.flatMap(hex => [1, 3, 5].map(o => parseInt(hex.slice(o, o + 2), 16) / 255));
}
