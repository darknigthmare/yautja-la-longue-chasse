/** The Isles V1 · the mix of the mode's sounds, pure (decision of 6 December 2026: existing files of public/audio,
 * WebAudio synthesis where nothing exists; rules in app/game/data/islesAmbientV1.json, section `audio`).
 * The browser side (islesAudioEngineV1.ts) samples the tiles around the hunter and calls these each quarter second. */

export interface IslesAudioBedRuleV1 {
  base?: number; perAltitude?: number; perWater?: number; perForest?: number; perBuilt?: number;
  weather?: Record<string, number>; night?: number; max: number;
  /** Biomes where this bed plays (and the jungle bed is silenced): the pine forest bed. */
  biomes?: string[];
}

export interface IslesAudioRulesV1 {
  ambienceByBiome: Record<string, string>;
  ambienceDefault: string;
  ambienceUnderground: string;
  beds: {wind: IslesAudioBedRuleV1; surf: IslesAudioBedRuleV1; jungle: IslesAudioBedRuleV1; city: IslesAudioBedRuleV1; rain: IslesAudioBedRuleV1; pines: IslesAudioBedRuleV1};
  /** Loop gains are rounded to this many steps (a step change cross-fades the loop). */
  steps: number;
  loops: Record<"vehicle" | "helicopter", {near: number; far: number; gain: number}>;
  music: {calm: string; alert: string; boss: string; alertFrom: number; calmBelow: number};
  /** Synthesized music layer by context: pad frequencies (Hz) and gain, pulse tempo (0: none) and gain. */
  musicSynth: Record<string, IslesAudioMusicLayerV1 | string>;
  gunfire: {fromAlert: number; everySeconds: [number, number]};
  footstepMeters: number;
}

/** Shares 0..1 of the tiles sampled around the hunter. */
export interface IslesAudioSurroundV1 { water: number; forest: number; built: number }

export interface IslesAudioBedsV1 { wind: number; surf: number; jungle: number; city: number; rain: number; pines: number }

const clamp01 = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));

/** The recorded ambience (public/audio/ambience/<id>) of a biome of the archipelago; below or inside, the cave one. */
export function islesAudioAmbienceV1(rules: IslesAudioRulesV1, biome: string, underground: boolean): string {
  if (underground) return rules.ambienceUnderground;
  return rules.ambienceByBiome[biome] ?? rules.ambienceDefault;
}

/** Gains of the synthesized beds: wind by altitude and weather, surf by water nearby, jungle by forest (louder at night),
 * city by buildings (quieter at night), rain by weather; in a pine biome (beds.pines.biomes) the forest share feeds the
 * pines bed (wind in needles) instead of the jungle one. Below or inside: silence. */
export function islesAudioBedsV1(rules: IslesAudioRulesV1, at: {surround: IslesAudioSurroundV1; weather: string; night: number; altitude: number; underground: boolean; biome?: string}): IslesAudioBedsV1 {
  if (at.underground) return {wind: 0, surf: 0, jungle: 0, city: 0, rain: 0, pines: 0};
  const b = rules.beds, s = at.surround, night = clamp01(at.night);
  const cap = (rule: IslesAudioBedRuleV1, value: number) => Math.max(0, Math.min(rule.max, value));
  const wind = cap(b.wind, (b.wind.base ?? 0) + (b.wind.perAltitude ?? 0) * Math.max(0, at.altitude) + (b.wind.weather?.[at.weather] ?? 0));
  const surf = cap(b.surf, (b.surf.perWater ?? 0) * clamp01(s.water));
  const piny = !!at.biome && !!b.pines?.biomes?.includes(at.biome);
  const jungle = piny ? 0 : cap(b.jungle, (b.jungle.perForest ?? 0) * clamp01(s.forest) * (1 + ((b.jungle.night ?? 1) - 1) * night));
  const pines = piny ? cap(b.pines, (b.pines.base ?? 0) + (b.pines.perForest ?? 0) * clamp01(s.forest) * (1 + ((b.pines.night ?? 1) - 1) * night)) : 0;
  const city = cap(b.city, (b.city.perBuilt ?? 0) * clamp01(s.built) * (1 + ((b.city.night ?? 1) - 1) * night));
  const rain = cap(b.rain, b.rain.weather?.[at.weather] ?? 0);
  return {wind, surf, jungle, city, rain, pines};
}

/** Gain of a loop at a distance: full under `near`, linear down to zero at `far`. */
export function islesAudioLoopGainV1(rule: {near: number; far: number; gain: number}, distance: number): number {
  if (!(distance < rule.far)) return 0;
  if (distance <= rule.near) return rule.gain;
  return rule.gain * (rule.far - distance) / (rule.far - rule.near);
}

/** A gain rounded to the steps of the rules (0 stays 0), so a loop is rebuilt only when it crosses a step. */
export function islesAudioStepV1(rules: Pick<IslesAudioRulesV1, "steps">, gain: number, max: number): number {
  if (!(gain > 0) || !(max > 0)) return 0;
  const steps = Math.max(1, rules.steps);
  return Math.max(1, Math.round(Math.min(1, gain / max) * steps)) / steps * max;
}

/** Left/right pan −1..1 of a source seen from the hunter, for a camera turned by `yaw`. */
export function islesAudioPanV1(dx: number, dz: number, yaw: number): number {
  const distance = Math.hypot(dx, dz);
  if (distance < 1e-6) return 0;
  const right = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  return Math.max(-1, Math.min(1, right / distance));
}

/** The music context of the moment: a boss fight or the siege, the alert from `alertFrom`, calm again under `calmBelow`
 * (between the two the current context stays: no flapping at the edge of a level). */
export function islesAudioMusicV1(rules: IslesAudioRulesV1, at: {alert: number; boss: boolean; current: string | null}): string {
  const m = rules.music;
  if (at.boss) return m.boss;
  if (at.alert >= m.alertFrom) return m.alert;
  if (at.alert < m.calmBelow) return m.calm;
  return at.current === m.boss || at.current === null ? m.calm : at.current;
}

export interface IslesAudioMusicLayerV1 { pad: number[]; padGain: number; bpm: number; pulseGain: number }

/** The synthesized music layer of a context (null for an unknown one). */
export function islesAudioMusicLayerV1(rules: IslesAudioRulesV1, context: string): IslesAudioMusicLayerV1 | null {
  const layer = rules.musicSynth[context];
  return layer && typeof layer === "object" ? layer : null;
}

/** Seconds until the next distant burst of gunfire at an alert level (null: none at this level). `roll` is 0..1. */
export function islesAudioGunfireDelayV1(rules: IslesAudioRulesV1, alert: number, roll: number): number | null {
  if (alert < rules.gunfire.fromAlert) return null;
  const [low, high] = rules.gunfire.everySeconds;
  return low + (high - low) * clamp01(roll);
}
