/** The Isles V1 · Infestation · what the rite gives (answer 45 of the brief; docs/campagne/ISLES_INFESTATION_20261213.md):
 *  - honour by the deeds: queens, rare forms, hosts delivered, a hive destroyed early;
 *  - trophies: one skull per form, for the hall of the ship (they go through the trophies of the mode, islesTrophyV1);
 *  - cosmetics tied to the rite (blood marks, pieces of armour, masks), earned over the hunter's career;
 *  - the bestiary: what is known of a form grows by seeing it, tracking it, killing it, taking its skull.
 * Pure. The creatures are known here only by ids and labels the caller hands over: nothing imports their modules.
 * Every value comes from app/game/data/islesInfestationKitV1.json, key `rewards`. */
import kitJson from "../data/islesInfestationKitV1.json";

type Table = Record<string, number> & {default: number};
export type InfestationCosmeticSlotV1 = "blood-mark" | "armor" | "mask";
export type InfestationCareerStatV1 = "victories" | "queens" | "rareForms" | "hostsExtracted" | "hostsDelivered" | "hivesEarly" | "bornOfYautja" | "kills";
export interface InfestationCosmeticV1 { id: string; slot: InfestationCosmeticSlotV1; label: string; description: string;
  /** `difficulty`: only victories at that difficulty or a harder one count. */
  unlock: {stat: InfestationCareerStatV1; atLeast: number; difficulty?: string} }
export type InfestationBestiaryFactV1 = "seen" | "tracked" | "killed" | "trophy";
export type InfestationFormFieldV1 = "label" | "host" | "caste" | "movement" | "attacks" | "senses" | "group" | "weakness";
export interface InfestationRewardRulesV1 {
  honor: {
    kill: {caste: Table; rarity: Table};
    queen: number; queenDuringMoult: number; bornOfYautja: number; egg: number; nest: number;
    host: {mercy: number; extraction: Table};
    hive: {base: number; mother: number; earlyBonus: number; earlySeconds: number};
    victory: number; difficulty: Table;
  };
  difficultyOrder: string[];
  labels: Record<string, string>;
  trophy: {skull: string; queen: string; bornOfYautja: string; kindPrefix: string; hall: string; queenHonor: number; bornOfYautjaHonor: number};
  cosmetics: InfestationCosmeticV1[];
  bestiary: {points: Record<InfestationBestiaryFactV1, number>; caps: Record<InfestationBestiaryFactV1, number>;
    tiers: {id: string; label: string; at: number; reveals: InfestationFormFieldV1[]}[]; unknown: string;
    /** What the Bio-mask notes during a run: a form is seen within `seenMeters`, tracked (tracker on) within `trackedMeters`. */
    watch: {seenMeters: number; trackedMeters: number; everySeconds: number};
    fieldLabels: Record<InfestationFormFieldV1, string>;
    carnet: {title: string; empty: string; unknownText: string};
    /** The cosmetics in the armoury (lot I2): slot names, the deed each counts, the note of the panel. */
    parures: {slots: Record<InfestationCosmeticSlotV1, string>; stats: Record<InfestationCareerStatV1, string>; difficulty: string; note: string}};
}

/** The rules of the data file. */
export const ISLES_INFESTATION_REWARD_RULES_V1 = (kitJson as unknown as {rewards: InfestationRewardRulesV1}).rewards;

const lookup = (table: Table, id: string | null | undefined) => (id != null && Object.hasOwn(table, id) ? table[id] : table.default);
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const count = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 1e9;
const idText = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 96;

// ───────────────────────────── Honour by the deeds ─────────────────────────────

/** A deed of the hunter, as the simulation confirmed it. */
export type InfestationDeedV1 =
  /** A creature killed. `rarity`: common, rare, boss; `moulting`: a queen caught during her moult. */
  | {type: "kill"; formId: string; caste: string; rarity?: string; queen?: boolean; moulting?: boolean; bornOfYautja?: boolean}
  | {type: "egg"}
  | {type: "nest"}
  /** A taken host delivered: `mercy` (finished, no loss of honour) or `extraction` (saved with the medikit). */
  | {type: "host"; method: "mercy" | "extraction"; host: string}
  /** A hive destroyed, `ageSeconds` after it was founded. */
  | {type: "hive"; mother: boolean; ageSeconds: number};

export type InfestationHonorLineIdV1 = "kills" | "rare" | "queen" | "queen-moult" | "born-of-yautja" | "egg" | "nest" | "mercy" | "extraction" | "hive" | "hive-early";
const LINES: readonly InfestationHonorLineIdV1[] = ["kills", "rare", "queen", "queen-moult", "born-of-yautja", "egg", "nest", "mercy", "extraction", "hive", "hive-early"];

/** The trophy a form gives at the close of the rite: its skull, the crest of a queen, the skull of the twin blood. */
export type InfestationTrophyTemplateV1 = "skull" | "queen" | "born-of-yautja";
const TROPHY_RANK: Record<InfestationTrophyTemplateV1, number> = {skull: 0, queen: 1, "born-of-yautja": 2};
/** The deeds of one run, by line, and the forms killed. Saved with the run. `trophies`: the trophy each form killed gives
 * (the worthiest when the same form fell as a queen and as a common body); absent from older saves. */
export interface InfestationLedgerV1 { version: 1; lines: Partial<Record<InfestationHonorLineIdV1, {count: number; honor: number}>>; forms: Record<string, number>;
  trophies?: Record<string, InfestationTrophyTemplateV1> }

/** Honour of one deed and the line of the report it belongs to. */
export function infestationDeedHonorV1(rules: InfestationRewardRulesV1, deed: InfestationDeedV1): {line: InfestationHonorLineIdV1; honor: number} {
  const h = rules.honor;
  if (deed.type === "egg") return {line: "egg", honor: h.egg};
  if (deed.type === "nest") return {line: "nest", honor: h.nest};
  if (deed.type === "host") return deed.method === "mercy" ? {line: "mercy", honor: h.host.mercy} : {line: "extraction", honor: lookup(h.host.extraction, deed.host)};
  if (deed.type === "hive") {
    const age = Number.isFinite(deed.ageSeconds) ? Math.max(0, deed.ageSeconds) : Infinity;
    const early = h.hive.earlySeconds > 0 ? Math.max(0, 1 - age / h.hive.earlySeconds) : 0;
    return {line: early > 0 ? "hive-early" : "hive", honor: h.hive.base + (deed.mother ? h.hive.mother : 0) + h.hive.earlyBonus * early};
  }
  if (deed.bornOfYautja) return {line: "born-of-yautja", honor: h.bornOfYautja};
  if (deed.queen) return deed.moulting ? {line: "queen-moult", honor: h.queenDuringMoult} : {line: "queen", honor: h.queen};
  // A form is rare when its rarity is worth more than the common one.
  const rarity = lookup(h.kill.rarity, deed.rarity);
  return {line: rarity > lookup(h.kill.rarity, "common") ? "rare" : "kills", honor: lookup(h.kill.caste, deed.caste) * rarity};
}

/** An empty ledger. */
export function createInfestationLedgerV1(): InfestationLedgerV1 { return {version: 1, lines: {}, forms: {}}; }

/** Writes a deed in the ledger of the run. */
export function recordInfestationDeedV1(ledger: InfestationLedgerV1, rules: InfestationRewardRulesV1, deed: InfestationDeedV1): InfestationLedgerV1 {
  const {line, honor} = infestationDeedHonorV1(rules, deed), before = ledger.lines[line] ?? {count: 0, honor: 0};
  const next: InfestationLedgerV1 = {version: 1, lines: {...ledger.lines, [line]: {count: before.count + 1, honor: before.honor + honor}},
    forms: deed.type === "kill" ? {...ledger.forms, [deed.formId]: (Object.hasOwn(ledger.forms, deed.formId) ? ledger.forms[deed.formId] : 0) + 1} : ledger.forms};
  const trophies = ledger.trophies ?? {};
  if (deed.type === "kill" && idText(deed.formId)) {
    const template: InfestationTrophyTemplateV1 = deed.bornOfYautja ? "born-of-yautja" : deed.queen ? "queen" : "skull";
    const held = Object.hasOwn(trophies, deed.formId) ? trophies[deed.formId] : null;
    next.trophies = !held || TROPHY_RANK[template] > TROPHY_RANK[held] ? {...trophies, [deed.formId]: template} : trophies;
  } else if (ledger.trophies) next.trophies = ledger.trophies;
  return next;
}

/** Reads a saved ledger; null when it cannot be trusted. */
export function normalizeInfestationLedgerV1(value: unknown): InfestationLedgerV1 | null {
  if (!record(value) || value.version !== 1 || !record(value.lines) || !record(value.forms)) return null;
  const lines: InfestationLedgerV1["lines"] = {}, forms: Record<string, number> = {};
  for (const [id, line] of Object.entries(value.lines)) {
    if (!LINES.includes(id as InfestationHonorLineIdV1) || !record(line) || !count(line.count) || typeof line.honor !== "number" || !Number.isFinite(line.honor) || line.honor < 0) return null;
    lines[id as InfestationHonorLineIdV1] = {count: line.count, honor: line.honor};
  }
  const entries = Object.entries(value.forms);
  if (entries.length > 512) return null;
  for (const [id, kills] of entries) { if (!idText(id) || !count(kills)) return null; forms[id] = kills; }
  if (value.trophies === undefined) return {version: 1, lines, forms};
  if (!record(value.trophies) || Object.keys(value.trophies).length > 512) return null;
  const trophies: Record<string, InfestationTrophyTemplateV1> = {};
  for (const [id, template] of Object.entries(value.trophies)) {
    if (!idText(id) || typeof template !== "string" || !Object.hasOwn(TROPHY_RANK, template)) return null;
    trophies[id] = template as InfestationTrophyTemplateV1;
  }
  return {version: 1, lines, forms, trophies};
}

export interface InfestationOutcomeV1 { victory: boolean; difficulty: string }
export interface InfestationHonorReportV1 {
  lines: {id: string; label: string; count: number; honor: number}[];
  /** Sum of the deeds and of the victory, before the difficulty. */
  subtotal: number; multiplier: number;
  /** Honour given to the profile (rounded). */
  total: number;
}

/** The report of the end of a run: the deeds line by line, the victory, the difficulty, the honour given. */
export function infestationHonorReportV1(rules: InfestationRewardRulesV1, ledger: InfestationLedgerV1, outcome: InfestationOutcomeV1): InfestationHonorReportV1 {
  const lines: InfestationHonorReportV1["lines"] = [];
  for (const id of LINES) {
    const line = ledger.lines[id];
    if (line && line.count > 0) lines.push({id, label: rules.labels[id] ?? id, count: line.count, honor: Math.round(line.honor)});
  }
  if (outcome.victory) lines.push({id: "victory", label: rules.labels.victory ?? "victory", count: 1, honor: rules.honor.victory});
  const subtotal = lines.reduce((sum, line) => sum + line.honor, 0), multiplier = lookup(rules.honor.difficulty, outcome.difficulty);
  return {lines, subtotal, multiplier, total: Math.max(0, Math.round(subtotal * multiplier))};
}

// ───────────────────────────── Trophies ─────────────────────────────

/** What the trophies of the mode keep of a kill (same fields as islesTrophyV1 IslesKillV1). */
export interface InfestationTrophyKillV1 { kind: string; label: string; honor: number; place: string }

/** The trophy a killed creature may give: the skull of its form (a crest for a queen), to record with
 * recordIslesKillV1(state, bodyId, …). `formLabel` is the name of the form; `place` where it fell. */
export function infestationTrophyKillV1(rules: InfestationRewardRulesV1, deed: Extract<InfestationDeedV1, {type: "kill"}>, formLabel: string, place: string): InfestationTrophyKillV1 {
  const t = rules.trophy, template = deed.bornOfYautja ? t.bornOfYautja : deed.queen ? t.queen : t.skull;
  const honor = deed.bornOfYautja ? t.bornOfYautjaHonor : deed.queen ? t.queenHonor : Math.round(infestationDeedHonorV1(rules, deed).honor);
  return {kind: t.kindPrefix + deed.formId, label: template.replace("{form}", formLabel), honor, place};
}

export interface InfestationHallEntryV1 { formId: string; label: string; count: number; honor: number; firstTakenAtSeconds: number }

/** The hall of the ship: one skull shown per form, with how many were brought back; the worthiest first. Trophies that
 * are not of the infestation are left out. */
export function infestationTrophyHallV1(rules: InfestationRewardRulesV1, trophies: readonly {kind: string; label: string; honor: number; takenAtSeconds: number}[]): InfestationHallEntryV1[] {
  const prefix = rules.trophy.kindPrefix, hall = new Map<string, InfestationHallEntryV1>();
  for (const trophy of trophies) {
    if (typeof trophy.kind !== "string" || !trophy.kind.startsWith(prefix) || trophy.kind.length === prefix.length) continue;
    const formId = trophy.kind.slice(prefix.length), entry = hall.get(formId);
    if (!entry) hall.set(formId, {formId, label: trophy.label, count: 1, honor: trophy.honor, firstTakenAtSeconds: trophy.takenAtSeconds});
    else {
      entry.count++;
      if (trophy.takenAtSeconds < entry.firstTakenAtSeconds) { entry.firstTakenAtSeconds = trophy.takenAtSeconds; entry.label = trophy.label; }
      entry.honor = Math.max(entry.honor, trophy.honor);
    }
  }
  return [...hall.values()].sort((a, b) => b.honor - a.honor || (a.formId < b.formId ? -1 : 1));
}

// ───────────────────────────── Career and cosmetics ─────────────────────────────

/** What the hunter did over all his runs of the rite. Saved with the profile. */
export interface InfestationCareerV1 {
  version: 1; runs: number;
  /** Victories by difficulty id. */
  victories: Record<string, number>;
  queens: number; rareForms: number; hostsExtracted: number; hostsDelivered: number; hivesEarly: number; bornOfYautja: number; kills: number;
  /** Cosmetics already given, in the order they were earned. */
  cosmetics: string[];
}

/** A career that has not begun. */
export function createInfestationCareerV1(): InfestationCareerV1 {
  return {version: 1, runs: 0, victories: {}, queens: 0, rareForms: 0, hostsExtracted: 0, hostsDelivered: 0, hivesEarly: 0, bornOfYautja: 0, kills: 0, cosmetics: []};
}

/** Reads a saved career; null when it cannot be trusted. */
export function normalizeInfestationCareerV1(value: unknown): InfestationCareerV1 | null {
  if (!record(value) || value.version !== 1 || !record(value.victories) || !Array.isArray(value.cosmetics) || value.cosmetics.length > 256) return null;
  const numbers = ["runs", "queens", "rareForms", "hostsExtracted", "hostsDelivered", "hivesEarly", "bornOfYautja", "kills"] as const;
  if (numbers.some(key => !count(value[key]))) return null;
  const victories: Record<string, number> = {};
  for (const [id, wins] of Object.entries(value.victories)) { if (!idText(id) || !count(wins)) return null; victories[id] = wins; }
  if (value.cosmetics.some(id => !idText(id)) || new Set(value.cosmetics).size !== value.cosmetics.length) return null;
  return {version: 1, victories, cosmetics: [...value.cosmetics as string[]], ...Object.fromEntries(numbers.map(key => [key, value[key]])) as Pick<InfestationCareerV1, typeof numbers[number]>};
}

/** A figure of the career. For victories, `difficulty` keeps those won at that difficulty or a harder one. */
export function infestationCareerStatV1(rules: InfestationRewardRulesV1, career: InfestationCareerV1, stat: InfestationCareerStatV1, difficulty?: string): number {
  if (stat !== "victories") return career[stat] ?? 0;
  const from = difficulty === undefined ? -1 : rules.difficultyOrder.indexOf(difficulty);
  return Object.entries(career.victories).reduce((sum, [id, wins]) => {
    const rank = rules.difficultyOrder.indexOf(id);
    return sum + (difficulty === undefined || id === difficulty || from >= 0 && rank >= from ? wins : 0);
  }, 0);
}

export interface InfestationCosmeticViewV1 extends InfestationCosmeticV1 { unlocked: boolean; have: number; need: number }

/** Every cosmetic of the rite with where the hunter stands: given, or how far. One that was given stays given. */
export function infestationCosmeticsV1(rules: InfestationRewardRulesV1, career: InfestationCareerV1): InfestationCosmeticViewV1[] {
  return rules.cosmetics.map(cosmetic => {
    const have = infestationCareerStatV1(rules, career, cosmetic.unlock.stat, cosmetic.unlock.difficulty), need = cosmetic.unlock.atLeast;
    return {...cosmetic, unlocked: career.cosmetics.includes(cosmetic.id) || have >= need, have: Math.min(have, need), need};
  });
}

/** The end of a run: its deeds join the career, and the cosmetics it earned are given (each once). */
export function closeInfestationRunV1(career: InfestationCareerV1, rules: InfestationRewardRulesV1, ledger: InfestationLedgerV1, outcome: InfestationOutcomeV1):
  {career: InfestationCareerV1; unlocked: InfestationCosmeticV1[]; report: InfestationHonorReportV1} {
  const line = (id: InfestationHonorLineIdV1) => ledger.lines[id]?.count ?? 0;
  const next: InfestationCareerV1 = {
    ...career, runs: career.runs + 1,
    victories: outcome.victory ? {...career.victories, [outcome.difficulty]: (Object.hasOwn(career.victories, outcome.difficulty) ? career.victories[outcome.difficulty] : 0) + 1} : career.victories,
    queens: career.queens + line("queen") + line("queen-moult"), rareForms: career.rareForms + line("rare"),
    hostsExtracted: career.hostsExtracted + line("extraction"), hostsDelivered: career.hostsDelivered + line("extraction") + line("mercy"),
    hivesEarly: career.hivesEarly + line("hive-early"), bornOfYautja: career.bornOfYautja + line("born-of-yautja"),
    kills: career.kills + line("kills") + line("rare") + line("queen") + line("queen-moult") + line("born-of-yautja"),
  };
  const unlocked = infestationCosmeticsV1(rules, next).filter(view => view.unlocked && !career.cosmetics.includes(view.id))
    .map(view => rules.cosmetics.find(cosmetic => cosmetic.id === view.id)!);
  next.cosmetics = [...career.cosmetics, ...unlocked.map(cosmetic => cosmetic.id)];
  return {career: next, unlocked, report: infestationHonorReportV1(rules, ledger, outcome)};
}

// ───────────────────────────── Bestiary ─────────────────────────────

/** What the hunter met of each form. Saved with the profile. */
export interface InfestationBestiaryV1 { version: 1; forms: Record<string, Record<InfestationBestiaryFactV1, number> & {firstAt: number}> }
const FACTS: readonly InfestationBestiaryFactV1[] = ["seen", "tracked", "killed", "trophy"];

/** An empty bestiary. */
export function createInfestationBestiaryV1(): InfestationBestiaryV1 { return {version: 1, forms: {}}; }

/** Reads a saved bestiary; null when it cannot be trusted. */
export function normalizeInfestationBestiaryV1(value: unknown): InfestationBestiaryV1 | null {
  if (!record(value) || value.version !== 1 || !record(value.forms)) return null;
  const forms: InfestationBestiaryV1["forms"] = {}, entries = Object.entries(value.forms);
  if (entries.length > 512) return null;
  for (const [id, entry] of entries) {
    if (!idText(id) || !record(entry) || FACTS.some(fact => !count(entry[fact])) || typeof entry.firstAt !== "number" || !Number.isFinite(entry.firstAt)) return null;
    forms[id] = {seen: entry.seen as number, tracked: entry.tracked as number, killed: entry.killed as number, trophy: entry.trophy as number, firstAt: entry.firstAt};
  }
  return {version: 1, forms};
}

/** Notes a meeting with a form: seen, tracked (its trail followed with the tracker), killed, or its skull taken. Counts
 * stop at the cap of the fact: past it, nothing more is learnt and the same bestiary is returned. */
export function recordInfestationBestiaryV1(bestiary: InfestationBestiaryV1, rules: InfestationRewardRulesV1, formId: string, fact: InfestationBestiaryFactV1, worldSeconds: number): InfestationBestiaryV1 {
  if (!idText(formId) || !FACTS.includes(fact)) return bestiary;
  const before = Object.hasOwn(bestiary.forms, formId) ? bestiary.forms[formId] : null;
  if (before && before[fact] >= rules.bestiary.caps[fact]) return bestiary;
  const entry = before ? {...before} : {seen: 0, tracked: 0, killed: 0, trophy: 0, firstAt: Number.isFinite(worldSeconds) ? worldSeconds : 0};
  entry[fact]++;
  // What is killed or tracked has been met.
  if (fact !== "seen" && entry.seen === 0) entry.seen = 1;
  return {version: 1, forms: {...bestiary.forms, [formId]: entry}};
}

/** Points of knowledge of a form. */
export function infestationBestiaryPointsV1(rules: InfestationRewardRulesV1, bestiary: InfestationBestiaryV1, formId: string): number {
  const entry = Object.hasOwn(bestiary.forms, formId) ? bestiary.forms[formId] : null;
  return entry ? FACTS.reduce((sum, fact) => sum + rules.bestiary.points[fact] * Math.min(entry[fact], rules.bestiary.caps[fact]), 0) : 0;
}

/** The card of a form as its module describes it (texts for the player). */
export type InfestationFormCardV1 = {formId: string} & Partial<Record<InfestationFormFieldV1, string>>;
export interface InfestationBestiaryEntryV1 {
  formId: string;
  /** Index of the tier reached, −1 when the form was never met. */
  tier: number; tierLabel: string; points: number;
  /** Points missing for the next tier, null at the last. */
  next: number | null;
  /** The name of the form, or the text of an unknown form. */
  label: string;
  /** What the tiers reached reveal of the card. */
  fields: Partial<Record<InfestationFormFieldV1, string>>;
}

/** The bestiary as the hunter reads it: each form of the catalogue with what its tier reveals; `completion` 0..1 over all tiers. */
export function infestationBestiaryViewV1(rules: InfestationRewardRulesV1, bestiary: InfestationBestiaryV1, catalog: readonly InfestationFormCardV1[]): {entries: InfestationBestiaryEntryV1[]; known: number; completion: number} {
  const tiers = rules.bestiary.tiers;
  let reached = 0, known = 0;
  const entries = catalog.map(card => {
    const points = infestationBestiaryPointsV1(rules, bestiary, card.formId);
    let tier = -1;
    for (let i = 0; i < tiers.length; i++) if (points >= tiers[i].at) tier = i;
    const fields: Partial<Record<InfestationFormFieldV1, string>> = {};
    for (let i = 0; i <= tier; i++) for (const field of tiers[i].reveals) { const text = card[field]; if (text !== undefined) fields[field] = text; }
    reached += tier + 1; if (tier >= 0) known++;
    return {formId: card.formId, tier, tierLabel: tier >= 0 ? tiers[tier].label : "", points, next: tier + 1 < tiers.length ? tiers[tier + 1].at - points : null,
      label: fields.label ?? rules.bestiary.unknown, fields};
  });
  return {entries, known, completion: catalog.length && tiers.length ? reached / (catalog.length * tiers.length) : 0};
}
