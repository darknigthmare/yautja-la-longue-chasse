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
  closeInfestationRunV1, createInfestationBestiaryV1, createInfestationCareerV1, createInfestationLedgerV1, infestationBestiaryViewV1, infestationCosmeticsV1,
  normalizeInfestationBestiaryV1, normalizeInfestationCareerV1, recordInfestationBestiaryV1, ISLES_INFESTATION_REWARD_RULES_V1,
  type InfestationBestiaryV1, type InfestationCareerV1, type InfestationCosmeticSlotV1, type InfestationFormCardV1, type InfestationLedgerV1, type InfestationRewardRulesV1,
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
  /** The bestiary when the run began: the end screen lists every card that rose since (default: before the skulls). */
  bestiaryAtStart?: InfestationBestiaryV1;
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
    bestiary: options.catalog ? islesInfestationBestiaryRisenV1(rules, options.bestiaryAtStart ?? before, bestiary, options.catalog) : []}};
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

// ───────────────────────────── Bestiary during the run (lot I2) ─────────────────────────────

/** What the run already taught, so that the same creature is not counted twice (seen, tracked) and kills are read once. */
export interface IslesInfestationWatchMemoryV1 { seen: Set<string>; tracked: Set<string>; kills: Record<string, number>;
  /** The bestiary when the run began (for the end screen). */
  start?: InfestationBestiaryV1 }
/** A memory for a new run; `kills` starts from the forms the ledger already holds (a resumed run teaches no kill twice). */
export function createIslesInfestationWatchMemoryV1(ledgerForms: Readonly<Record<string, number>> = {}, start?: InfestationBestiaryV1): IslesInfestationWatchMemoryV1 {
  return {seen: new Set(), tracked: new Set(), kills: {...ledgerForms}, ...(start ? {start} : {})};
}

/** The Bio-mask notes what the hunter meets: a creature of a form within sight is seen, within the tracker's reach (tracker on)
 * tracked, each creature once per run; each new kill of the ledger teaches its form. The caps of the data file stop the counts:
 * seeing the same form again teaches nothing more. `memory` is updated in place; the bestiary returned is the same object
 * when nothing was learnt. */
export function observeIslesInfestationBestiaryV1(bestiary: InfestationBestiaryV1, memory: IslesInfestationWatchMemoryV1, input: {
  hunter: {x: number; z: number}; trackerOn: boolean; worldSeconds: number;
  creatures: readonly {id: string; formId: string | null; x: number; z: number}[];
  /** The forms killed by the local hunter (the ledger's `forms`); omitted in a room, where the ledger is the host's. */
  kills?: Readonly<Record<string, number>>;
}, rules: InfestationRewardRulesV1 = ISLES_INFESTATION_REWARD_RULES_V1): InfestationBestiaryV1 {
  const w = rules.bestiary.watch;
  let next = bestiary;
  for (const creature of input.creatures) {
    if (!creature.formId) continue;
    const distance = Math.hypot(creature.x - input.hunter.x, creature.z - input.hunter.z);
    if (distance <= w.seenMeters && !memory.seen.has(creature.id)) {
      memory.seen.add(creature.id); next = recordInfestationBestiaryV1(next, rules, creature.formId, "seen", input.worldSeconds);
    }
    if (input.trackerOn && distance <= w.trackedMeters && !memory.tracked.has(creature.id)) {
      memory.tracked.add(creature.id); next = recordInfestationBestiaryV1(next, rules, creature.formId, "tracked", input.worldSeconds);
    }
  }
  for (const [formId, killed] of Object.entries(input.kills ?? {})) {
    const known = Object.hasOwn(memory.kills, formId) ? memory.kills[formId] : 0;
    for (let i = known; i < killed; i++) next = recordInfestationBestiaryV1(next, rules, formId, "killed", input.worldSeconds);
    if (killed > known) memory.kills[formId] = killed;
  }
  return next;
}

/** The carnet of the mask: every form of the catalogue with what its tier reveals, the facts noted, and the tiers to come. */
export interface IslesInfestationCarnetV1 {
  title: string; empty: string; known: number; total: number; completion: number;
  tiers: {label: string; at: number}[];
  entries: {formId: string; label: string; tier: number; tierLabel: string; points: number; next: number | null; text: string;
    fields: {id: string; label: string; value: string}[]; facts: {seen: number; tracked: number; killed: number; trophy: number}}[];
}

/** The carnet as the Bio-mask shows it (known forms first, then the unknown silhouettes). */
export function islesInfestationCarnetV1(bestiary: InfestationBestiaryV1, catalog: readonly InfestationFormCardV1[],
  rules: InfestationRewardRulesV1 = ISLES_INFESTATION_REWARD_RULES_V1): IslesInfestationCarnetV1 {
  const view = infestationBestiaryViewV1(rules, bestiary, catalog), b = rules.bestiary;
  const entries = view.entries.map(entry => {
    const facts = Object.hasOwn(bestiary.forms, entry.formId) ? bestiary.forms[entry.formId] : {seen: 0, tracked: 0, killed: 0, trophy: 0};
    return {formId: entry.formId, label: entry.label, tier: entry.tier, tierLabel: entry.tierLabel, points: entry.points, next: entry.next,
      text: entry.tier < 0 ? b.carnet.unknownText : "",
      fields: (Object.keys(entry.fields) as (keyof typeof entry.fields)[]).filter(id => id !== "label")
        .map(id => ({id, label: b.fieldLabels[id] ?? id, value: entry.fields[id] ?? ""})),
      facts: {seen: facts.seen, tracked: facts.tracked, killed: facts.killed, trophy: facts.trophy}};
  }).sort((a, z) => z.tier - a.tier || (a.formId < z.formId ? -1 : 1));
  return {title: b.carnet.title, empty: b.carnet.empty, known: view.known, total: catalog.length, completion: view.completion,
    tiers: b.tiers.map(tier => ({label: tier.label, at: tier.at})), entries};
}

// ───────────────────────────── Cosmetics in the armoury (lot I2) ─────────────────────────────

/** The cosmetics worn (slot → id), as the profile keeps them (`infestationWornV1`). */
export type IslesInfestationWornV1 = Partial<Record<InfestationCosmeticSlotV1, string>>;

/** A cosmetic of the rite as the armoury shows it: the deed that gives it, how far the hunter stands, whether it is worn. */
export interface IslesInfestationParureVueV1 {
  id: string; slot: InfestationCosmeticSlotV1; slotLabel: string; label: string; description: string;
  /** The deed that gives it, with the count: « Reines abattues : 1 / 7 ». */
  fact: string; unlocked: boolean; worn: boolean;
}

/** Every cosmetic of the rite for the armoury panel (locked ones say what gives them). */
export function islesInfestationParuresVueV1(career: InfestationCareerV1, worn: IslesInfestationWornV1 | undefined,
  options: {difficultyLabel?: (id: string) => string; rules?: InfestationRewardRulesV1} = {}): IslesInfestationParureVueV1[] {
  const rules = options.rules ?? ISLES_INFESTATION_REWARD_RULES_V1, p = rules.bestiary.parures;
  return infestationCosmeticsV1(rules, career).map(view => {
    const level = view.unlock.difficulty, stat = p.stats[view.unlock.stat] ?? view.unlock.stat;
    const where = level ? " " + p.difficulty.replace("{difficulty}", options.difficultyLabel?.(level) ?? level) : "";
    return {id: view.id, slot: view.slot, slotLabel: p.slots[view.slot] ?? view.slot, label: view.label, description: view.description,
      fact: stat + where + " : " + view.have + " / " + view.need, unlocked: view.unlocked, worn: worn?.[view.slot] === view.id};
  });
}

/** Wears a cosmetic the career gave, in its slot (it replaces the one worn there). */
export function porterIslesInfestationParureV1(worn: IslesInfestationWornV1 | undefined, career: InfestationCareerV1, id: string,
  rules: InfestationRewardRulesV1 = ISLES_INFESTATION_REWARD_RULES_V1): {worn: IslesInfestationWornV1; ok: boolean; message: string} {
  const current = worn ?? {}, cosmetic = rules.cosmetics.find(item => item.id === id);
  if (!cosmetic) return {worn: current, ok: false, message: "Parure inconnue."};
  if (!career.cosmetics.includes(cosmetic.id)) return {worn: current, ok: false, message: cosmetic.label + " n’est pas encore gagnée."};
  return {worn: {...current, [cosmetic.slot]: cosmetic.id}, ok: true, message: "Porté : " + cosmetic.label + "."};
}

/** Takes off the cosmetic of a slot. */
export function retirerIslesInfestationParureV1(worn: IslesInfestationWornV1 | undefined, slot: string,
  rules: InfestationRewardRulesV1 = ISLES_INFESTATION_REWARD_RULES_V1): {worn: IslesInfestationWornV1; ok: boolean; message: string} {
  const current = worn ?? {};
  if (!Object.hasOwn(current, slot)) return {worn: current, ok: false, message: "Rien à retirer."};
  const next = {...current}; delete next[slot as InfestationCosmeticSlotV1];
  return {worn: next, ok: true, message: (rules.bestiary.parures.slots[slot as InfestationCosmeticSlotV1] ?? slot) + " retiré(e)."};
}

/** The labels of the cosmetics worn, for the HUD of every mode of The Isles. */
export function islesInfestationWornLabelsV1(worn: IslesInfestationWornV1 | undefined, rules: InfestationRewardRulesV1 = ISLES_INFESTATION_REWARD_RULES_V1): string[] {
  return (["blood-mark", "armor", "mask"] as const).flatMap(slot => {
    const cosmetic = worn?.[slot] ? rules.cosmetics.find(item => item.id === worn[slot]) : undefined;
    return cosmetic ? [cosmetic.label] : [];
  });
}

/** Lot V (Story ISLES-LOT-V; docs/campagne/ISLES_LOT_V_INFESTATION_DUEL_20261216.md): the spoils of a nest of the free hunt
 * that the hunter purged. Its honour is credited as before by the mode; this adds what the rite of the menu already gave and
 * the nest did not: one trophy per form killed, for the ship's trophy room (`profile.trophies`, its place the island of the
 * nest), and the skull taken in the bestiary of the mask. Nothing for a nest lost or gone at dawn, nothing twice for one run
 * (`infestationRitesClosedV1`). No career, no cosmetics: those stay the rite's (the nest is not the rite). */
export function islesInfestationOutbreakSpoilsV1<P extends IslesInfestationRiteProfileV1>(profile: P, run: {runId: string; ledger: InfestationLedgerV1; purged: boolean;
  place: string; worldSeconds: number}, options: {labelOf: (formId: string) => string; rules?: InfestationRewardRulesV1}): {profile: P; trophies: IslesTrophyV1[]} {
  const rules = options.rules ?? ISLES_INFESTATION_REWARD_RULES_V1;
  const closed = Array.isArray(profile.infestationRitesClosedV1) ? profile.infestationRitesClosedV1 : [];
  if (!run.purged || !run.runId || closed.includes(run.runId)) return {profile, trophies: []};
  const forms = Object.entries(run.ledger.trophies ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const trophies = forms.map(([formId, template], index) => islesInfestationRiteTrophyV1(rules, formId, template, options.labelOf(formId), run.place, run.worldSeconds, run.runId, index));
  const before = islesInfestationBestiaryOfV1(profile);
  let bestiary = before;
  for (const [formId] of forms) bestiary = recordInfestationBestiaryV1(bestiary, rules, formId, "trophy", run.worldSeconds);
  return {trophies, profile: {...profile, trophies: [...profile.trophies, ...trophies], infestationRitesClosedV1: [...closed, run.runId].slice(-ISLES_INFESTATION_RITES_REMEMBERED_V1),
    ...(bestiary !== before || profile.infestationBestiaryV1 !== undefined ? {infestationBestiaryV1: bestiary} : {})}};
}
