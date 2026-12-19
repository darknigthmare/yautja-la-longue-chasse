/**
 * The Isles V1 · difficulty of the AI (lot J, decision IA9 of docs/ISLES_DECISIONS_DESIGN_20261215.md: « des préréglages sont
 * proposés, plus des curseurs détaillés (perception, agressivité, réaction) pour l'accessibilité »). Data: `difficulty` of
 * app/game/data/islesEchecDifficulteV1.json. The choice is kept in the settings of the Bible suite (`ai` of
 * IslesSuiteSettingsV1, saved in the islesV1 profile).
 *
 * This module is the single place where the multipliers are read ({@link islesAiMultipliersV1}) and applied to the rules the
 * senses and reactions of the AI read: {@link islesAiPeopleRulesV1} for the humans, {@link islesAiFaunaRulesV1} for the
 * fauna. Their modules are not touched: the mode hands them the scaled rules. Pure; the scaled rules are cached by identity.
 */
import echecJson from "../data/islesEchecDifficulteV1.json";
import {ISLES_FAUNA_TUNING_V1, type IslesFaunaRulesV1} from "./islesFaunaV1";
import {ISLES_PEOPLE_TUNING_V1, type IslesPeopleRulesV1} from "./islesPeopleV1";

/** The three presets. */
export type IslesAiPresetIdV1 = "initie" | "chasseur" | "aine";
/** The three sliders. */
export type IslesAiSliderV1 = "perception" | "aggression" | "reaction";

/** The multipliers. `reaction` multiplies a time: above 1 the AI reacts later. */
export interface IslesAiMultipliersV1 { perception: number; aggression: number; reaction: number }

/** What the settings keep: a preset, or `personnalise` once a slider was moved. */
export interface IslesAiDifficultyV1 extends IslesAiMultipliersV1 { preset: IslesAiPresetIdV1 | "personnalise" }

/** The data (`difficulty`). */
export interface IslesAiDifficultyRulesV1 {
  default: IslesAiPresetIdV1;
  presets: Record<IslesAiPresetIdV1, IslesAiMultipliersV1 & {label: string; text: string}>;
  sliders: Record<IslesAiSliderV1, {label: string; min: number; max: number; step: number}>;
  customLabel: string;
  /** The highest accuracy a scaled shooter may reach. */
  maxAccuracy: number;
}

/** The rules of the data file. */
export const ISLES_AI_DIFFICULTY_RULES_V1 = (echecJson as unknown as {difficulty: IslesAiDifficultyRulesV1}).difficulty;
const R = ISLES_AI_DIFFICULTY_RULES_V1;
const SLIDERS: readonly IslesAiSliderV1[] = ["perception", "aggression", "reaction"];
const PRESETS: readonly IslesAiPresetIdV1[] = ["initie", "chasseur", "aine"];

/** Whether `raw` names a preset. */
export function isIslesAiPresetV1(raw: unknown): raw is IslesAiPresetIdV1 { return PRESETS.includes(raw as IslesAiPresetIdV1); }

/** The settings of a preset. */
export function islesAiPresetV1(id: IslesAiPresetIdV1, rules: IslesAiDifficultyRulesV1 = R): IslesAiDifficultyV1 {
  const p = rules.presets[id] ?? rules.presets[rules.default];
  return {preset: id, perception: p.perception, aggression: p.aggression, reaction: p.reaction};
}

/** The default of a new hunter (and of a profile written before lot J). */
export function defaultIslesAiDifficultyV1(rules: IslesAiDifficultyRulesV1 = R): IslesAiDifficultyV1 { return islesAiPresetV1(rules.default, rules); }

/** A slider value kept inside its bounds, on its step. */
export function clampIslesAiSliderV1(slider: IslesAiSliderV1, value: unknown, rules: IslesAiDifficultyRulesV1 = R): number | null {
  const s = rules.sliders[slider];
  if (typeof value !== "number" || !Number.isFinite(value) || !s) return null;
  const stepped = Math.round(value / s.step) * s.step;
  return Math.round(Math.min(s.max, Math.max(s.min, stepped)) * 100) / 100;
}

/** Reads any stored value back (missing, older, damaged): the default preset; a known preset takes its own numbers. */
export function normalizeIslesAiDifficultyV1(raw: unknown, rules: IslesAiDifficultyRulesV1 = R): IslesAiDifficultyV1 {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return defaultIslesAiDifficultyV1(rules);
  const value = raw as Record<string, unknown>;
  if (isIslesAiPresetV1(value.preset)) return islesAiPresetV1(value.preset, rules);
  if (value.preset !== "personnalise") return defaultIslesAiDifficultyV1(rules);
  const base = defaultIslesAiDifficultyV1(rules);
  return {preset: "personnalise", perception: clampIslesAiSliderV1("perception", value.perception, rules) ?? base.perception,
    aggression: clampIslesAiSliderV1("aggression", value.aggression, rules) ?? base.aggression, reaction: clampIslesAiSliderV1("reaction", value.reaction, rules) ?? base.reaction};
}

/** Moves one slider: the choice becomes `personnalise` unless the values match a preset again. */
export function setIslesAiSliderV1(current: IslesAiDifficultyV1, slider: IslesAiSliderV1, value: number, rules: IslesAiDifficultyRulesV1 = R): IslesAiDifficultyV1 {
  const clamped = clampIslesAiSliderV1(slider, value, rules);
  if (clamped === null || !SLIDERS.includes(slider)) return current;
  const next = {perception: current.perception, aggression: current.aggression, reaction: current.reaction, [slider]: clamped};
  const match = PRESETS.find(id => SLIDERS.every(key => rules.presets[id][key] === next[key]));
  return {preset: match ?? "personnalise", ...next};
}

/** THE place the multipliers are read: the settings (or none: the default), as numbers the AI rules take. */
export function islesAiMultipliersV1(settings: IslesAiDifficultyV1 | null | undefined): IslesAiMultipliersV1 {
  const s = normalizeIslesAiDifficultyV1(settings ?? null);
  return {perception: s.perception, aggression: s.aggression, reaction: s.reaction};
}

const neutral = (m: IslesAiMultipliersV1) => m.perception === 1 && m.aggression === 1 && m.reaction === 1;
const keyOf = (m: IslesAiMultipliersV1) => m.perception + "|" + m.aggression + "|" + m.reaction;
const peopleCache = new WeakMap<object, {key: string; rules: unknown}>();
const faunaCache = new WeakMap<object, {key: string; rules: unknown}>();

/**
 * The people rules seen through the difficulty. Perception: the ranges of sight (day, night, cloaked, thermal), of hearing, the
 * radius of panic and the scent of dogs. Reaction: the seconds of attention before the alarm, and before each shot. Aggression:
 * the accuracy (capped by `maxAccuracy`), the seconds a lost trail is held and searched. Neutral multipliers give the rules
 * themselves; the same rules and multipliers give the same object.
 */
export function islesAiPeopleRulesV1<T extends IslesPeopleRulesV1>(rules: T, m: IslesAiMultipliersV1): T {
  if (neutral(m)) return rules;
  const key = keyOf(m), cached = peopleCache.get(rules);
  if (cached && cached.key === key) return cached.rules as T;
  const p = rules.perception, t = {...ISLES_PEOPLE_TUNING_V1, ...rules.tuning}, cap = R.maxAccuracy;
  const types: Record<string, IslesPeopleRulesV1["types"][string]> = {};
  for (const [id, type] of Object.entries(rules.types)) {
    // A child keeps exactly its rules: never a target, never armed, never changed by the difficulty.
    if (type.child || type.minor) { types[id] = type; continue; }
    types[id] = {...type,
      ...(typeof type.accuracy === "number" ? {accuracy: Math.min(cap, type.accuracy * m.aggression)} : {}),
      ...(typeof type.fireSeconds === "number" ? {fireSeconds: type.fireSeconds * m.reaction} : {}),
      ...(typeof type.scent === "number" ? {scent: type.scent * m.perception} : {})};
  }
  const scaled: T = {...rules, types,
    perception: {...p, dayRange: p.dayRange * m.perception, nightRange: p.nightRange * m.perception, cloakedStill: p.cloakedStill * m.perception,
      cloakedMoving: p.cloakedMoving * m.perception, thermalCloaked: p.thermalCloaked * m.perception, hearPlasma: p.hearPlasma * m.perception,
      civilianPanicRange: p.civilianPanicRange * m.perception, reportSeconds: p.reportSeconds * m.reaction},
    tuning: {...rules.tuning, defaultAccuracy: Math.min(cap, t.defaultAccuracy * m.aggression), defaultFireSeconds: t.defaultFireSeconds * m.reaction,
      loseSeconds: t.loseSeconds * m.aggression, searchSeconds: t.searchSeconds * m.aggression}};
  peopleCache.set(rules, {key, rules: scaled});
  return scaled;
}

/** The fauna rules seen through the difficulty: sight by day and night and the trail of a tracker (perception), the delay of
 * an attack (reaction), how long and how far an animal keeps the hunter in mind and chases him (aggression). */
export function islesAiFaunaRulesV1<T extends IslesFaunaRulesV1>(rules: T, m: IslesAiMultipliersV1): T {
  if (neutral(m)) return rules;
  const key = keyOf(m), cached = faunaCache.get(rules);
  if (cached && cached.key === key) return cached.rules as T;
  const t = {...ISLES_FAUNA_TUNING_V1, ...rules.faunaTuning};
  const scaled: T = {...rules, faunaTuning: {...rules.faunaTuning, sightDay: t.sightDay * m.perception, sightNight: t.sightNight * m.perception,
    trackerCloakMeters: t.trackerCloakMeters * m.perception, attackSeconds: t.attackSeconds * m.reaction,
    forgetSeconds: t.forgetSeconds * m.aggression, alarmSeconds: t.alarmSeconds * m.aggression, chaseMeters: t.chaseMeters * m.aggression}};
  faunaCache.set(rules, {key, rules: scaled});
  return scaled;
}

/** What the difficulty panel shows: the presets, the sliders with their values, and the preset under way. */
export function islesAiDifficultyPanelV1(settings: IslesAiDifficultyV1 | null | undefined, rules: IslesAiDifficultyRulesV1 = R):
  {preset: IslesAiDifficultyV1["preset"]; presetLabel: string; presets: {id: IslesAiPresetIdV1; label: string; text: string}[];
    sliders: {id: IslesAiSliderV1; label: string; min: number; max: number; step: number; value: number}[]} {
  const s = normalizeIslesAiDifficultyV1(settings ?? null, rules);
  return {preset: s.preset, presetLabel: s.preset === "personnalise" ? rules.customLabel : rules.presets[s.preset].label,
    presets: PRESETS.map(id => ({id, label: rules.presets[id].label, text: rules.presets[id].text})),
    sliders: SLIDERS.map(id => ({id, ...rules.sliders[id], value: s[id]}))};
}
