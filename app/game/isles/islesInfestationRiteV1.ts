/** The Isles V1 · Infestation · the close of the rite (lots I1 + I2, Story ISLES-INFESTATION-I1-I2;
 * docs/campagne/ISLES_INFESTATION_20261213.md, section 6).
 *
 * What a finished run leaves to the hunter, written to the profile of The Isles (`yautja.isles.profile.v1`, additive fields):
 * - the honour of the deeds (islesInfestationRewardsV1 `closeInfestationRunV1`), credited to `profile.honor`;
 * - the career of the rite (`infestationCareerV1`) and the cosmetics it gives (kept in the career, each once);
 * - one trophy per form killed (a crest for a queen, the skull of the twin blood for the form born of a Yautja), added to
 *   `profile.trophies`, the store the ship's trophy room arranges (islesHunterTrophyRoomV1): its place is where it was taken;
 * - the skull taken teaches the bestiary (`infestationBestiaryV1`, fact `trophy`).
 * A run is closed once: its id joins `infestationRitesClosedV1`; closing it again gives nothing. A run without an outcome
 * (abandoned, still under way) gives nothing. In a room only the deeds of the local hunter count (`infestationRoomLedgerV1`).
 * Pure and deterministic: the caller gives the clock, the place and the names of the forms. Values: islesInfestationKitV1.json. */
import {
  closeInfestationRunV1, createInfestationBestiaryV1, createInfestationCareerV1, createInfestationLedgerV1, infestationBestiaryViewV1,
  normalizeInfestationBestiaryV1, normalizeInfestationCareerV1, recordInfestationBestiaryV1, ISLES_INFESTATION_REWARD_RULES_V1,
  type InfestationBestiaryV1, type InfestationCosmeticSlotV1, type InfestationFormCardV1, type InfestationLedgerV1, type InfestationRewardRulesV1,
  type InfestationTrophyTemplateV1,
} from "./islesInfestationRewardsV1";
import type {IslesProfileV1, IslesTrophyV1} from "./islesSaveV1";

/** How many closed runs the profile remembers (enough to refuse a run closed twice in a row of sessions). */
export const ISLES_INFESTATION_RITES_REMEMBERED_V1 = 32;
/** The longest trophy kind the profile keeps (islesSaveV1 cuts longer kinds). */
const KIND_MAX = 40;

/** A finished run, as the mode hands it over. */
export interface IslesInfestationRiteRunV1 {
  /** Id of the run (kept by its save). Empty: the run cannot be closed. */
  runId: string;
  /** The deeds of the local hunter. */
  ledger: InfestationLedgerV1;
  /** Null while the run is under way or when it was abandoned: nothing is credited. */
  outcome: {result: "victoire" | "defaite"} | null;
  difficulty: string;
  /** Where the trophies were taken (the island of the rite). */
  place: string;
  /** Seconds of the world when the run closes (date of the trophies). */
  worldSeconds: number;
}

/** What the end screen shows. */
export interface IslesInfestationRiteSummaryV1 {
  result: "victoire" | "defaite";
  /** False when this run had already been closed: nothing was given this time. */
  credited: boolean;
  lines: {id: string; label: string; count: number; honor: number}[];
  subtotal: number; multiplier: number;
  /** Honour credited to the profile. */
  honor: number;
  trophies: {kind: string; label: string; place: string; honor: number}[];
  cosmetics: {id: string; slot: InfestationCosmeticSlotV1; label: string; description: string}[];
  /** Cards of the bestiary whose tier rose during the run. */
  bestiary: {formId: string; label: string; tierLabel: string}[];
  /** Where the trophies go. */
  hall: string;
}

/** The fields of the profile this module reads and writes. */
export type IslesInfestationRiteProfileV1 = Pick<IslesProfileV1, "honor" | "trophies" | "infestationCareerV1" | "infestationBestiaryV1" | "infestationRitesClosedV1">;

/** The career kept by the profile, or a new one. */
export function islesInfestationCareerOfV1(profile: Pick<IslesProfileV1, "infestationCareerV1">) {
  return normalizeInfestationCareerV1(profile.infestationCareerV1) ?? createInfestationCareerV1();
}
/** The bestiary kept by the profile, or an empty one. */
export function islesInfestationBestiaryOfV1(profile: Pick<IslesProfileV1, "infestationBestiaryV1">): InfestationBestiaryV1 {
  return normalizeInfestationBestiaryV1(profile.infestationBestiaryV1) ?? createInfestationBestiaryV1();
}

/** The trophy a form gives (the template of the data file, the honour shown on its plaque). */
export function islesInfestationRiteTrophyV1(rules: InfestationRewardRulesV1, formId: string, template: InfestationTrophyTemplateV1, formLabel: string,
  place: string, worldSeconds: number, runId: string, index: number): IslesTrophyV1 {
  const t = rules.trophy, text = template === "born-of-yautja" ? t.bornOfYautja : template === "queen" ? t.queen : t.skull;
  const honor = template === "born-of-yautja" ? t.bornOfYautjaHonor : template === "queen" ? t.queenHonor : Math.round(rules.honor.kill.caste.default);
  return {id: ("inf-" + runId + "-" + index).slice(0, 80), kind: (t.kindPrefix + formId).slice(0, KIND_MAX), label: text.replace("{form}", formLabel).slice(0, 80),
    honor, takenAtSeconds: Number.isFinite(worldSeconds) ? Math.max(0, worldSeconds) : 0, place: place.slice(0, 80)};
}

/** Closes a finished run on the profile. Returns the new profile fields (the others are kept) and what the end screen shows;
 * `summary` is null when nothing can be closed (no outcome: abandoned or under way; no id). */
export function closeIslesInfestationRiteV1<P extends IslesInfestationRiteProfileV1>(profile: P, run: IslesInfestationRiteRunV1, options: {
  labelOf: (formId: string) => string;
  /** The cards of the bestiary (to tell which tier rose). */
  catalog?: readonly InfestationFormCardV1[];
  rules?: InfestationRewardRulesV1;
}): {profile: P; summary: IslesInfestationRiteSummaryV1 | null} {
  const rules = options.rules ?? ISLES_INFESTATION_REWARD_RULES_V1;
  if (!run.outcome || !run.runId) return {profile, summary: null};
  const outcome = {victory: run.outcome.result === "victoire", difficulty: run.difficulty};
  const closed = Array.isArray(profile.infestationRitesClosedV1) ? profile.infestationRitesClosedV1 : [];
  const career = islesInfestationCareerOfV1(profile), done = closeInfestationRunV1(career, rules, run.ledger, outcome);
  const base: IslesInfestationRiteSummaryV1 = {result: run.outcome.result, credited: false, lines: done.report.lines, subtotal: done.report.subtotal,
    multiplier: done.report.multiplier, honor: 0, trophies: [], cosmetics: [], bestiary: [], hall: rules.trophy.hall};
  if (closed.includes(run.runId)) return {profile, summary: base};

  const forms = Object.entries(run.ledger.trophies ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const trophies = forms.map(([formId, template], index) => islesInfestationRiteTrophyV1(rules, formId, template, options.labelOf(formId), run.place, run.worldSeconds, run.runId, index));
  const before = islesInfestationBestiaryOfV1(profile);
  let bestiary = before;
  for (const [formId] of forms) bestiary = recordInfestationBestiaryV1(bestiary, rules, formId, "trophy", run.worldSeconds);
  const next: P = {...profile, honor: profile.honor + done.report.total, trophies: [...profile.trophies, ...trophies], infestationCareerV1: done.career,
    infestationRitesClosedV1: [...closed, run.runId].slice(-ISLES_INFESTATION_RITES_REMEMBERED_V1),
    ...(bestiary !== before || profile.infestationBestiaryV1 !== undefined ? {infestationBestiaryV1: bestiary} : {})};
  return {profile: next, summary: {...base, credited: true, honor: done.report.total,
    trophies: trophies.map(item => ({kind: item.kind, label: item.label, place: item.place, honor: item.honor})),
    cosmetics: done.unlocked.map(item => ({id: item.id, slot: item.slot, label: item.label, description: item.description})),
    bestiary: options.catalog ? islesInfestationBestiaryRisenV1(rules, before, bestiary, options.catalog) : []}};
}

/** The cards whose tier rose between two states of the bestiary (the new cards of the end screen). */
export function islesInfestationBestiaryRisenV1(rules: InfestationRewardRulesV1, before: InfestationBestiaryV1, after: InfestationBestiaryV1,
  catalog: readonly InfestationFormCardV1[]): {formId: string; label: string; tierLabel: string}[] {
  if (before === after) return [];
  const old = new Map(infestationBestiaryViewV1(rules, before, catalog).entries.map(entry => [entry.formId, entry.tier]));
  return infestationBestiaryViewV1(rules, after, catalog).entries.filter(entry => entry.tier > (old.get(entry.formId) ?? -1))
    .map(entry => ({formId: entry.formId, label: entry.label, tierLabel: entry.tierLabel}));
}

/** The deeds of the local hunter in a room, from his row of the room's board (each deed is attributed once by the host):
 * creatures killed (queens apart) and hosts delivered. The board does not name the forms: no trophy comes of a room. */
export function infestationRoomLedgerV1(rules: InfestationRewardRulesV1, row: {kills: number; queens: number; hosts: number} | null): InfestationLedgerV1 {
  const ledger = createInfestationLedgerV1();
  if (!row) return ledger;
  const n = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0);
  const queens = n(row.queens), kills = Math.max(0, n(row.kills) - queens), hosts = n(row.hosts), h = rules.honor;
  const perKill = h.kill.caste.default * (Object.hasOwn(h.kill.rarity, "common") ? h.kill.rarity.common : h.kill.rarity.default);
  if (kills) ledger.lines.kills = {count: kills, honor: kills * perKill};
  if (queens) ledger.lines.queen = {count: queens, honor: queens * h.queen};
  if (hosts) ledger.lines.mercy = {count: hosts, honor: hosts * h.host.mercy};
  return ledger;
}
