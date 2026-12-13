/** The Isles · the survivors of the Chasse inversée (decision of 13 December 2026, chantier 1, answer 25): the survivor level
 * a player earns match after match, the walkie-talkies of the team, and the radio the Yautja can listen to and jam.
 * Pure and deterministic: time is given in seconds of the match, randomness by an injected source in [0, 1).
 * Rules: app/game/data/islesSurvivorV1.json. Speech is a closed list of phrases, never free text (as in the rooms). */

/** One reward of a level. `talkieRange` and `battery` are factors (the highest one earned counts); `channels` adds up. */
export interface SurvivorUnlockV1 { level: number; id: string; label: string; talkieRange?: number; battery?: number; channels?: number }

/** Rules of islesSurvivorV1.json. */
export interface SurvivorRulesV1 {
  level: {
    max: number; base: number; power: number;
    xp: {match: number; perMinuteAlive: number; pieceFound: number; pieceDelivered: number; revive: number; hunterHit: number; hunterHitCap: number; call: number; escaped: number; held: number; teammateEscaped: number};
    unlocks: SurvivorUnlockV1[];
    titles: {level: number; title: string}[];
  };
  talkie: {rangeMeters: number; batterySeconds: number; transmitSeconds: number; minIntervalSeconds: number; channels: number;
    /** Fraction of the range inside which a phrase is heard whole. */
    clearFraction: number; keepSeconds: number; phrases: {id: string; text: string}[]};
  intercept: {rangeMeters: number; scanFactor: number; clearFraction: number; bearingErrorDegrees: number; revealSeconds: number};
  jam: {seconds: number; radiusMeters: number; cooldownSeconds: number; cloakEnergyCost: number};
}

/** What is kept of a survivor between matches (to store in the profile). */
export interface SurvivorProfileV1 { xp: number; matches: number; escapes: number }

/** A new survivor. */
export const SURVIVOR_NEW_PROFILE_V1: SurvivorProfileV1 = {xp: 0, matches: 0, escapes: 0};

/** What one survivor did in a match. */
export interface SurvivorMatchV1 {
  secondsAlive: number; piecesFound: number; piecesDelivered: number; revives: number; hunterHits: number; calledExtraction: boolean;
  /** How the match ended for this survivor. */
  result: "escaped" | "held" | "dead";
  teammatesEscaped: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const whole = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;

/** A profile read from a save: wrong or missing numbers become zero. */
export function survivorProfileV1(value: unknown): SurvivorProfileV1 {
  const v = (value !== null && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return {xp: whole(v.xp), matches: whole(v.matches), escapes: whole(v.escapes)};
}

/** Experience needed to reach a level (level 1 needs none). */
export function survivorLevelXpV1(level: number, rules: SurvivorRulesV1): number {
  const L = rules.level, n = clamp(Math.floor(level), 1, L.max);
  return Math.round(L.base * Math.pow(n - 1, L.power));
}

/** Level of an amount of experience, with the way to the next one. At the last level `next` is null and `progress` is 1. */
export function survivorLevelV1(xp: number, rules: SurvivorRulesV1): {level: number; title: string; into: number; next: number | null; progress: number} {
  let level = 1;
  while (level < rules.level.max && xp >= survivorLevelXpV1(level + 1, rules)) level++;
  const floor = survivorLevelXpV1(level, rules), next = level < rules.level.max ? survivorLevelXpV1(level + 1, rules) : null;
  const title = [...rules.level.titles].sort((a, b) => b.level - a.level).find(item => item.level <= level)?.title ?? "";
  return {level, title, into: xp - floor, next, progress: next === null ? 1 : clamp((xp - floor) / (next - floor), 0, 1)};
}

/** Experience of one match, line by line (labels in French for the end screen) and in total. */
export function survivorMatchXpV1(match: SurvivorMatchV1, rules: SurvivorRulesV1): {total: number; lines: {label: string; xp: number}[]} {
  const X = rules.level.xp, lines: {label: string; xp: number}[] = [];
  const add = (label: string, xp: number) => { if (xp > 0) lines.push({label, xp: Math.round(xp)}); };
  add("Partie jouée", X.match);
  add("Temps en vie", Math.floor(Math.max(0, match.secondsAlive) / 60) * X.perMinuteAlive);
  add("Pièces trouvées", whole(match.piecesFound) * X.pieceFound);
  add("Pièces rapportées", whole(match.piecesDelivered) * X.pieceDelivered);
  add("Équipiers relevés", whole(match.revives) * X.revive);
  add("Tirs au but sur le chasseur", Math.min(X.hunterHitCap, whole(match.hunterHits) * X.hunterHit));
  add("Appel de l’extraction", match.calledExtraction ? X.call : 0);
  add(match.result === "escaped" ? "Évadé" : "A tenu jusqu’au bout", match.result === "escaped" ? X.escaped : match.result === "held" ? X.held : 0);
  add("Équipiers évadés", whole(match.teammatesEscaped) * X.teammateEscaped);
  return {total: lines.reduce((sum, line) => sum + line.xp, 0), lines};
}

/** Adds a match to a profile. Returns the new profile, what was earned, the levels before and after and the rewards unlocked. */
export function survivorApplyMatchV1(profile: SurvivorProfileV1, match: SurvivorMatchV1, rules: SurvivorRulesV1):
  {profile: SurvivorProfileV1; gained: number; lines: {label: string; xp: number}[]; from: number; to: number; unlocked: SurvivorUnlockV1[]} {
  const earned = survivorMatchXpV1(match, rules), from = survivorLevelV1(profile.xp, rules).level;
  const next: SurvivorProfileV1 = {xp: Math.min(profile.xp + earned.total, survivorLevelXpV1(rules.level.max, rules)), matches: profile.matches + 1, escapes: profile.escapes + (match.result === "escaped" ? 1 : 0)};
  const to = survivorLevelV1(next.xp, rules).level;
  return {profile: next, gained: next.xp - profile.xp, lines: earned.lines, from, to, unlocked: rules.level.unlocks.filter(item => item.level > from && item.level <= to)};
}

/** What a level gives to the talkie of a survivor: range and battery factors, channels it can tune. */
export function survivorPerksV1(level: number, rules: SurvivorRulesV1): {talkieRange: number; battery: number; channels: number; unlocked: string[]} {
  const earned = rules.level.unlocks.filter(item => item.level <= level);
  return {talkieRange: Math.max(1, ...earned.map(item => item.talkieRange ?? 1)), battery: Math.max(1, ...earned.map(item => item.battery ?? 1)),
    channels: rules.talkie.channels + earned.reduce((sum, item) => sum + (item.channels ?? 0), 0), unlocked: earned.map(item => item.id)};
}

/** The walkie-talkie of one survivor. */
export interface SurvivorTalkieV1 { id: string; on: boolean; channel: number; channels: number; rangeMeters: number; battery: number; lastSentAt: number }

/** A phrase on the air. */
export interface SurvivorTransmissionV1 { from: string; channel: number; phrase: string; x: number; z: number; at: number; rangeMeters: number }

/** The radio of a match: the talkies of the team, what was said lately, and the jamming of the hunter. */
export interface SurvivorRadioV1 {
  talkies: Record<string, SurvivorTalkieV1>;
  air: SurvivorTransmissionV1[];
  jam: {x: number; z: number; until: number} | null;
  jamReadyAt: number;
}

/** Radio at the start of a match: one talkie per survivor, on, channel 1, with the range and the battery of its level. */
export function createSurvivorRadioV1(survivors: readonly {id: string; level?: number}[], rules: SurvivorRulesV1): SurvivorRadioV1 {
  const talkies: Record<string, SurvivorTalkieV1> = {};
  for (const survivor of survivors) {
    const perks = survivorPerksV1(survivor.level ?? 1, rules);
    talkies[survivor.id] = {id: survivor.id, on: true, channel: 1, channels: perks.channels, rangeMeters: rules.talkie.rangeMeters * perks.talkieRange,
      battery: rules.talkie.batterySeconds * perks.battery, lastSentAt: -Infinity};
  }
  return {talkies, air: [], jam: null, jamReadyAt: 0};
}

/** Turns a talkie on or off, or tunes it (a channel it does not have is refused). True when something changed. */
export function survivorTalkieSetV1(radio: SurvivorRadioV1, id: string, change: {on?: boolean; channel?: number}): boolean {
  const talkie = radio.talkies[id];
  if (!talkie) return false;
  const channel = change.channel !== undefined && Number.isInteger(change.channel) && change.channel >= 1 && change.channel <= talkie.channels ? change.channel : talkie.channel;
  const on = change.on ?? talkie.on, changed = on !== talkie.on || channel !== talkie.channel;
  talkie.on = on; talkie.channel = channel;
  return changed;
}

/** Whether a point is inside the jamming of the hunter at a time. */
export function survivorJammedV1(radio: SurvivorRadioV1, at: {x: number; z: number}, now: number, rules: SurvivorRulesV1): boolean {
  return !!radio.jam && now < radio.jam.until && Math.hypot(at.x - radio.jam.x, at.z - radio.jam.z) <= rules.jam.radiusMeters;
}

/** Why a phrase did not go out, for the head-up display. */
export type SurvivorRadioRefusalV1 = "inconnu" | "éteint" | "batterie vide" | "trop tôt" | "brouillé";

/** A survivor speaks: a phrase of the closed list from where it stands. Costs battery. Refused when the talkie is off or
 * empty, too soon after the last phrase, or inside the jamming. */
export function survivorTransmitV1(radio: SurvivorRadioV1, from: string, phrase: string, at: {x: number; z: number}, now: number, rules: SurvivorRulesV1):
  {ok: true; transmission: SurvivorTransmissionV1} | {ok: false; reason: SurvivorRadioRefusalV1} {
  const talkie = radio.talkies[from], T = rules.talkie;
  if (!talkie || !T.phrases.some(item => item.id === phrase)) return {ok: false, reason: "inconnu"};
  if (!talkie.on) return {ok: false, reason: "éteint"};
  if (talkie.battery <= 0) return {ok: false, reason: "batterie vide"};
  if (now - talkie.lastSentAt < T.minIntervalSeconds) return {ok: false, reason: "trop tôt"};
  if (survivorJammedV1(radio, at, now, rules)) return {ok: false, reason: "brouillé"};
  talkie.battery = Math.max(0, talkie.battery - T.transmitSeconds); talkie.lastSentAt = now;
  const transmission: SurvivorTransmissionV1 = {from, channel: talkie.channel, phrase, x: at.x, z: at.z, at: now, rangeMeters: talkie.rangeMeters};
  radio.air = [...radio.air.filter(item => now - item.at <= T.keepSeconds), transmission];
  return {ok: true, transmission};
}

/** Clarity from 1 (whole) to 0 (nothing) at a distance: whole inside `clearFraction` of the range, then fading to its edge. */
export function survivorClarityV1(meters: number, rangeMeters: number, clearFraction: number): number {
  if (!(rangeMeters > 0) || meters > rangeMeters) return 0;
  const clear = rangeMeters * clamp(clearFraction, 0, 1);
  return meters <= clear ? 1 : clamp(1 - (meters - clear) / (rangeMeters - clear), 0, 1);
}

/** A text with part of its letters lost: each letter is kept with the probability `clarity`. Spaces stay. */
export function survivorGarbleV1(text: string, clarity: number, random: () => number): string {
  if (clarity >= 1) return text;
  return [...text].map(char => char === " " || random() < clarity ? char : "·").join("");
}

/** What a teammate receives of a phrase: nothing when its talkie is off, on another channel, out of range or jammed. */
export function survivorHearV1(radio: SurvivorRadioV1, transmission: SurvivorTransmissionV1, listener: {id: string; x: number; z: number}, now: number,
  rules: SurvivorRulesV1, random: () => number): {clarity: number; text: string} | null {
  const talkie = radio.talkies[listener.id];
  if (!talkie || !talkie.on || listener.id === transmission.from || talkie.channel !== transmission.channel || survivorJammedV1(radio, listener, now, rules)) return null;
  const clarity = survivorClarityV1(Math.hypot(listener.x - transmission.x, listener.z - transmission.z), transmission.rangeMeters, rules.talkie.clearFraction);
  if (clarity <= 0) return null;
  const phrase = rules.talkie.phrases.find(item => item.id === transmission.phrase);
  return phrase ? {clarity, text: survivorGarbleV1(phrase.text, clarity, random)} : null;
}

/** What the mask of the hunter picks up. */
export interface SurvivorInterceptV1 {
  clarity: number;
  /** The phrase as heard, letters lost with the distance. */
  text: string;
  /** Direction of the speaker from the hunter in radians (atan2(dx, dz), as the facings of the game), off by more as the signal weakens. */
  bearing: number;
  /** Seconds the direction stays shown on the mask. */
  seconds: number;
  /** The signal is clear enough to give the place itself, not only the direction. */
  located: {x: number; z: number} | null;
}

/** The Yautja listens: its mask picks up a phrase within the intercept range, twice as far when it scans the channel in use
 * (`scanning`: the channel it listens to, or null for a passive mask). Nothing during its own jamming. The direction is
 * exact when the signal is clear and wanders as it weakens. */
export function survivorInterceptV1(radio: SurvivorRadioV1, transmission: SurvivorTransmissionV1, hunter: {x: number; z: number; scanning: number | null}, now: number,
  rules: SurvivorRulesV1, random: () => number): SurvivorInterceptV1 | null {
  const I = rules.intercept;
  if (radio.jam && now < radio.jam.until) return null;
  const dx = transmission.x - hunter.x, dz = transmission.z - hunter.z;
  const range = I.rangeMeters * (hunter.scanning === transmission.channel ? I.scanFactor : 1);
  const clarity = survivorClarityV1(Math.hypot(dx, dz), range, I.clearFraction);
  if (clarity <= 0) return null;
  const phrase = rules.talkie.phrases.find(item => item.id === transmission.phrase);
  if (!phrase) return null;
  const error = (random() * 2 - 1) * (1 - clarity) * I.bearingErrorDegrees * Math.PI / 180;
  return {clarity, text: survivorGarbleV1(phrase.text, clarity, random), bearing: Math.atan2(dx, dz) + error, seconds: I.revealSeconds,
    located: clarity >= 1 ? {x: transmission.x, z: transmission.z} : null};
}

/** The Yautja jams the radio around itself. Refused while the last jamming recharges or when the cloak has not enough
 * energy; `cloakEnergy` is what the hunter has, and the result says what is left. */
export function survivorJamV1(radio: SurvivorRadioV1, hunter: {x: number; z: number; cloakEnergy: number}, now: number, rules: SurvivorRulesV1):
  {ok: boolean; cloakEnergy: number; readyIn: number} {
  const J = rules.jam, readyIn = Math.max(0, radio.jamReadyAt - now);
  if (readyIn > 0 || hunter.cloakEnergy < J.cloakEnergyCost) return {ok: false, cloakEnergy: hunter.cloakEnergy, readyIn};
  radio.jam = {x: hunter.x, z: hunter.z, until: now + J.seconds};
  radio.jamReadyAt = now + J.seconds + J.cooldownSeconds;
  return {ok: true, cloakEnergy: hunter.cloakEnergy - J.cloakEnergyCost, readyIn: J.seconds + J.cooldownSeconds};
}

/** Housekeeping at a time of the match: forgets old phrases and a jamming that ended. */
export function stepSurvivorRadioV1(radio: SurvivorRadioV1, now: number, rules: SurvivorRulesV1): void {
  if (radio.air.some(item => now - item.at > rules.talkie.keepSeconds)) radio.air = radio.air.filter(item => now - item.at <= rules.talkie.keepSeconds);
  if (radio.jam && now >= radio.jam.until) radio.jam = null;
}

/** The talkie of a survivor for the head-up display. */
export function survivorTalkieViewV1(radio: SurvivorRadioV1, id: string, at: {x: number; z: number}, now: number, rules: SurvivorRulesV1):
  {on: boolean; channel: number; channels: number; battery: number; jammed: boolean; label: string} | null {
  const talkie = radio.talkies[id];
  if (!talkie) return null;
  const jammed = survivorJammedV1(radio, at, now, rules), battery = clamp(talkie.battery / rules.talkie.batterySeconds, 0, 1);
  const label = !talkie.on ? "Talkie éteint" : talkie.battery <= 0 ? "Batterie vide" : jammed ? "Canal " + talkie.channel + " · brouillé" : "Canal " + talkie.channel;
  return {on: talkie.on, channel: talkie.channel, channels: talkie.channels, battery, jammed, label};
}
