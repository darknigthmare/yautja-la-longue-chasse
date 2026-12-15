/**
 * The Isles · mode « Infestation » · the forms born of a host, one per host species (decisions of the owner, 13 December 2026,
 * chantier 3, answers 1, 15, 20 to 23 and 40). A parasite that takes a living host gives a creature that keeps the build of the
 * host (legs, tail, horns, fins, wings…) merged with the traits of the creature of the game, and that inherits how the host
 * moves (run, swim, fly, climb, leap), attacks (the charge of a boar, the bite of a shark, the dive of a raptor, the weapons
 * of a Yautja), senses and keeps its hours, and how it lives with its kind (pack, alone, shoal).
 *
 * Nothing here is a table by species: the rules of app/game/data/islesInfestationDnaV1.json read the data of the host
 * (class, temper, habitat, silhouette, model, words of its id and label), so a species added later to
 * app/game/data/islesLivingWorldV1.json gets its form without a line of code. Pure and deterministic: the same host always
 * gives the same form, on every client. Original creation of the project (docs/campagne/xeno-prime/README.md, section 2).
 *
 * Never a host: insects, bodies twice smaller than the parasite, children and minors.
 */
import livingJson from "../data/islesLivingWorldV1.json";
import lookJson from "../data/islesLivingLookV1.json";
import rulesJson from "../data/islesInfestationDnaV1.json";
import {islesFaunaProfileV1, type IslesFaunaSpeciesV1} from "./islesFaunaV1";
import {islesLookHashV1, type IslesLivingLookRulesV1} from "./islesLivingLookV1";

/** What a host is: an animal of the archipelago, a person, or a Yautja (the hunter or a Bad Blood). */
export type IslesInfestationDnaHostKindV1 = "animal" | "person" | "yautja";

/** Why a living thing is never a host. */
export type IslesInfestationDnaRefusalV1 = "inconnu" | "insecte" | "enfant" | "trop-petit" | string;

/** A condition of a rule on the host. Every key given must hold; a list holds when one of its values does. */
export interface IslesInfestationDnaWhenV1 {
  kind?: string[]; plan?: string[]; shape?: string[]; model?: string[]; class?: string[]; habitat?: string[]; temper?: string[];
  active?: string[]; detail?: string[];
  /** Words of the id and of the label of the host, without accents; a plural in -s or -x also matches. */
  words?: string[];
  /** Words of the note of the host (« venin », « dard »). */
  noteWords?: string[];
  /** Fields of the host data that are set and not false (`dog`, `thermal`, `specialist`, `scent`…). */
  flags?: string[];
  features?: string[]; notFeatures?: string[];
  /** Ways of moving the form already has (`escalade`, `vol`…): for the rules read after the traits. */
  moves?: string[];
  swims?: boolean; flies?: boolean; waterOnly?: boolean; ranged?: boolean; melee?: boolean;
  minHealth?: number; maxHealth?: number; minDamage?: number; minGroup?: number; maxGroup?: number; minLength?: number; maxLength?: number; minSpeed?: number;
}

/** Proportions of a body plan, as fractions of the length of the form (a biped: of its height). */
export type IslesInfestationDnaBodyV1 = Record<string, number>;

/** One body plan: which builder draws it, its proportions and what every form of this plan can do. */
export interface IslesInfestationDnaPlanV1 {
  builder: string; noun: string; skull: string; body: IslesInfestationDnaBodyV1;
  features?: string[]; moves: string[]; moveFactors?: Record<string, number>; attacks: string[]; senses: string[]; text: string;
}

/** A way of moving in the data: a speed factor on the speed of the form, or a leap in metres from its length. */
export interface IslesInfestationDnaMoveRuleV1 { label: string; factor?: number; waterOnlyFactor?: number; perLength?: number; min?: number; max?: number }

/** An attack in the data: damage factor, reach (a factor of the length, at least `min`), fixed `range`, or a part of the range of the host. */
export interface IslesInfestationDnaAttackRuleV1 { label: string; damage: number; reach?: number; min?: number; range?: number; hostRange?: number; cooldown: number; effect?: string }

/** A sense in the data: range in metres, or a field of the host times a factor (the nose of a dog). */
export interface IslesInfestationDnaSenseRuleV1 { label: string; range: number; hostField?: string; hostFactor?: number }

/** A linear rule of combat: base + host value × `hostFactor`, kept between `min` and `max`. */
export interface IslesInfestationDnaScaleV1 { base?: number; hostFactor: number; min: number; max: number; minMove?: number }

/** A surcharge for one host, as a last resort. */
export interface IslesInfestationDnaOverrideV1 {
  exclude?: string; plan?: string; name?: string; epithet?: string; lengthMeters?: number;
  features?: string[]; moves?: string[]; attacks?: string[]; senses?: string[]; health?: number; damage?: number; speed?: number;
}

/** The whole data of the forms (app/game/data/islesInfestationDnaV1.json). */
export interface IslesInfestationDnaRulesV1 {
  parasite: {lengthMeters: number; smallerFactor: number};
  exclusions: {classes: string[]; words: Record<string, string[]>; flags: string[]; hosts: Record<string, string>; labels: Record<string, string>};
  size: {formFactor: number; minFormMeters: number; modelLength: Record<string, number>; wingspanToBody: number; personHeight: number; fallback: {coef: number; power: number}};
  vary: {proportion: number; crown: number[]; ridges: number[]; hostTint: number};
  palette: Record<string, string | string[]>;
  planRules: {plan: string; when?: IslesInfestationDnaWhenV1}[];
  plans: Record<string, IslesInfestationDnaPlanV1>;
  featureRules: {add: string[]; when?: IslesInfestationDnaWhenV1}[];
  traitRules: {when?: IslesInfestationDnaWhenV1; moves?: string[]; attacks?: string[]; senses?: string[]}[];
  /** Words the castes of the hive read to choose a caste for a form (`affinity` of app/game/data/islesInfestationHiveV1.json). */
  casteTraitRules: {trait: string; when?: IslesInfestationDnaWhenV1}[];
  rarity: {common: string; rare: string; boss: string; rareMinHostHonor: number};
  moves: Record<string, IslesInfestationDnaMoveRuleV1>;
  attacks: Record<string, IslesInfestationDnaAttackRuleV1>;
  senses: Record<string, IslesInfestationDnaSenseRuleV1>;
  baseSenses: string[];
  activity: {byHost: Record<string, string>; personDefault: string; fallback: string; restFactor: number; kinds: Record<string, {label: string; hours: number[][]}>};
  groupRules: {group: string; when?: IslesInfestationDnaWhenV1; size?: number[]}[];
  groups: Record<string, {label: string; sizeFactor: number; maxSize: number}>;
  behaviors: {byTemper: Record<string, string>; personRanged: string; person: string; boss: string; fallback: string; kinds: Record<string, {label: string}>};
  combat: {health: IslesInfestationDnaScaleV1; damage: IslesInfestationDnaScaleV1; speed: IslesInfestationDnaScaleV1;
    honor: {base: number; hostFactor: number; perHealth: number}; boss: {health: number; damage: number; honor: number; maxHealth: number; maxDamage: number}};
  yautja: {id: string; aliases: string[]; label: string; name: string; epithet: string; lengthMeters: number; speed: number; active: string; temper: string;
    honorHost: number; maxAlive: number; chance: number; fallbackCaste: string};
  people: {rangedMinMeters: number; group: number[]};
  names: {pattern: string; skull: string};
  bestiary: {intro: string; lockedName: string; lockedText: string; traitLabels: Record<string, string>; features: Record<string, string>;
    weakness: {byActivity: Record<string, string>; waterOnly: string; boss: string}};
  skull: {headFactor: number; features: string[]; ranks: {id: string; label: string; minHonor: number}[]};
  standard: Record<string, {label: string; role: string; meters: number; text: string}>;
  mesh: {maxTriangles: number; serpentLinkMeters: number; maxLinks: number};
  overrides: Record<string, IslesInfestationDnaOverrideV1>;
}

/** One type of person as the living world writes it (only what the forms read; any other field is a `flag`). */
export interface IslesInfestationDnaPersonV1 {
  label: string; armed?: boolean; health: number; damage?: number; range?: number; speed: number; honor?: number; melee?: boolean; model?: string;
  [flag: string]: unknown;
}

/** The part of app/game/data/islesLivingWorldV1.json the forms read. */
export interface IslesInfestationDnaLivingV1 {
  species: Record<string, IslesFaunaSpeciesV1>;
  speciesModels?: {models?: Record<string, string>; tints?: Record<string, string>};
  people?: {types?: Record<string, IslesInfestationDnaPersonV1>};
  hunter?: {health: number; strikeDamage: number; plasmaRange: number};
}

/** Everything a form is derived from: the rules, the living world, and the looks (sizes and coats) when they are known. */
export interface IslesInfestationDnaContextV1 { rules: IslesInfestationDnaRulesV1; living: IslesInfestationDnaLivingV1; look?: IslesLivingLookRulesV1 }

/** A host as the rules see it. */
export interface IslesInfestationDnaHostV1 {
  /** Id the form is filed under: the species, the type of person, or the id of the Yautja (a Bad Blood resolves to it). */
  id: string; kind: IslesInfestationDnaHostKindV1; label: string;
  class: string; temper: string; active: string; habitat: string;
  swims: boolean; flies: boolean; waterOnly: boolean;
  health: number; damage: number; speed: number; honor: number; range: number; ranged: boolean; melee: boolean;
  group: [number, number];
  /** Body length in metres (a person or a Yautja: height). */
  length: number;
  shape?: string; model?: string; detail?: string; color?: string; note: string;
  /** The raw data of the host, for the `flags` of the rules. */
  raw: Record<string, unknown>;
}

/** Whether a living thing can be a host, and why not. */
export interface IslesInfestationDnaEligibilityV1 { eligible: boolean; reason?: IslesInfestationDnaRefusalV1; label?: string }

/** One way of moving of a form: a speed in metres per second, or a leap in metres. */
export interface IslesInfestationDnaMoveV1 { id: string; label: string; speed?: number; distance?: number }
/** One attack of a form. */
export interface IslesInfestationDnaAttackV1 { id: string; label: string; damage: number; range: number; cooldown: number; effect?: string }
/** One sense of a form, with its range in metres. */
export interface IslesInfestationDnaSenseV1 { id: string; label: string; range: number }

/** The form born of one host species. */
export interface IslesInfestationDnaFormV1 {
  /** `adn-` + the id of the host. */
  id: string; hostId: string; hostKind: IslesInfestationDnaHostKindV1; hostLabel: string;
  /** The host named in the singular (« loup », « chien errant »). */
  epithet: string;
  /** French name shown to the player. */
  name: string;
  plan: string; builder: string;
  /** Length in metres (a biped: height). */
  length: number;
  /** Proportions of the plan with the small differences of this form. */
  body: IslesInfestationDnaBodyV1;
  /** Parts of the body inherited from the host (horns, fins, wings…) and of the creature. */
  features: string[];
  /** Spikes of the open crown, plates of the back: they differ from one form to the next. */
  crown: number; ridges: number;
  palette: {chitin: string; copper: string; cyan: string; amber: string; bone: string};
  health: number; damage: number;
  /** Speed of its main way of moving, in metres per second. */
  speed: number; honor: number;
  moves: IslesInfestationDnaMoveV1[]; attacks: IslesInfestationDnaAttackV1[]; senses: IslesInfestationDnaSenseV1[];
  activity: {id: string; label: string; hours: number[][]};
  group: {id: string; label: string; size: [number, number]};
  behavior: {id: string; label: string};
  /** Words for the castes of the hive (`fort`, `grand`, `petit`, `grimpeur`, `volant`, `rapide`, `marin`, `nocturne`…). */
  traits: string[];
  /** `common`, `rare` or `boss`: the keys of the honour of a kill. */
  rarity: string;
  /** Whether the host lives in open water only: ashore, the form drags itself. */
  waterOnly: boolean;
  /** The form born of a Yautja: a boss, one alive at a time. */
  boss: boolean; maxAlive: number | null;
  /** Everything that tells this form from another, in one string. */
  signature: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number, digits = 2) => { const k = 10 ** digits; return Math.round(v * k) / k; };
/** Lower case, without accents nor ligatures. */
const plain = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae");
const tokens = (text: string) => plain(text).split(/[^a-z0-9]+/).filter(Boolean);
const uniq = <T,>(list: readonly T[]) => [...new Set(list)];

/** `#rrggbb` between two colours. */
function mix(a: string, b: string, t: number): string {
  const parse = (hex: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim()); return m ? parseInt(m[1], 16) : null; };
  const x = parse(a), y = parse(b);
  if (x === null || y === null) return a;
  const channel = (shift: number) => Math.round(((x >> shift) & 255) + (((y >> shift) & 255) - ((x >> shift) & 255)) * clamp(t, 0, 1));
  return "#" + ((channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).padStart(6, "0");
}

/** The context of the game: the data files of the repository. */
export const ISLES_INFESTATION_DNA_CONTEXT_V1: IslesInfestationDnaContextV1 = {
  rules: rulesJson as unknown as IslesInfestationDnaRulesV1,
  living: livingJson as unknown as IslesInfestationDnaLivingV1,
  look: lookJson as unknown as IslesLivingLookRulesV1,
};

/** The id a host is filed under: a prefix `animal:` or `person:` is dropped, a Bad Blood or the hunter becomes the Yautja. */
export function islesInfestationDnaHostIdV1(hostId: string, context: IslesInfestationDnaContextV1 = ISLES_INFESTATION_DNA_CONTEXT_V1): string {
  const id = hostId.replace(/^(animal|person|personne|yautja):/, ""), y = context.rules.yautja;
  return id === y.id || y.aliases.includes(id) || /^yautja:/.test(hostId) ? y.id : id;
}

/** The host singular, with its accents, from its id and its label: « meute de chiens errants » (`chien-errant`) → « chien errant ».
 * When the id is not written in the label (« bête de la quarantaine », `mutant`), the label is kept. */
export function islesInfestationDnaEpithetV1(id: string, label: string): string {
  const pieces = label.split(/([\s\-’']+)/), out: string[] = [];
  for (const token of id.split("-").map(plain).filter(Boolean)) {
    let found = "";
    for (let i = 0; i < pieces.length && !found; i += 2) {
      const word = pieces[i], bare = plain(word), glue = (pieces[i + 1] ?? "").includes("-") ? "-" : " ";
      if (bare === token) found = word + glue;
      else if (bare === token + "s" || bare === token + "x") found = word.slice(0, -1) + glue;
      else if (token.endsWith("al") && bare === token.slice(0, -2) + "aux") found = word.slice(0, -3) + "al" + glue;
    }
    if (!found) return label;
    out.push(found);
  }
  return out.length ? out.join("").slice(0, -1) : label;
}

/** The host `hostId` as the rules see it, or null when nothing of that name lives in the archipelago. */
export function islesInfestationDnaHostV1(hostId: string, context: IslesInfestationDnaContextV1 = ISLES_INFESTATION_DNA_CONTEXT_V1): IslesInfestationDnaHostV1 | null {
  const {rules, living, look} = context, id = islesInfestationDnaHostIdV1(hostId, context), size = rules.size;
  const guess = (health: number) => size.fallback.coef * Math.max(1, health) ** size.fallback.power;
  if (id === rules.yautja.id) {
    const y = rules.yautja, hunter = living.hunter ?? {health: 240, strikeDamage: 45, plasmaRange: 34};
    return {id, kind: "yautja", label: y.label, class: "yautja", temper: y.temper, active: y.active, habitat: "land", swims: false, flies: false, waterOnly: false,
      health: hunter.health, damage: hunter.strikeDamage, speed: y.speed, honor: y.honorHost, range: hunter.plasmaRange, ranged: true, melee: true,
      group: [1, 1], length: y.lengthMeters, note: "", raw: {thermal: true}};
  }
  const species = living.species[id];
  if (species) {
    const profile = islesFaunaProfileV1(id, species), spec = look?.animals.species[id], model = living.speciesModels?.models?.[id];
    const length = spec?.shape && spec.length ? spec.length * (spec.shape === "bird" ? size.wingspanToBody : 1)
      : model && size.modelLength[model] ? size.modelLength[model] * (spec?.scale ?? 1) : guess(species.health);
    const color = spec?.color ?? spec?.colors?.[0] ?? spec?.tint ?? spec?.tints?.[0] ?? living.speciesModels?.tints?.[id];
    return {id, kind: "animal", label: species.label, class: species.class, temper: species.temper, active: species.active, habitat: profile.habitat,
      swims: profile.swims, flies: profile.flies, waterOnly: profile.waterOnly, health: species.health, damage: species.damage, speed: species.speed,
      honor: species.honor, range: 0, ranged: false, melee: species.damage > 0, group: [species.group[0] ?? 1, species.group[1] ?? species.group[0] ?? 1],
      length, ...(spec?.shape ? {shape: spec.shape} : {}), ...(model ? {model} : {}), ...(spec?.detail ? {detail: spec.detail} : {}), ...(color ? {color} : {}),
      note: species.note ?? "", raw: species as unknown as Record<string, unknown>};
  }
  const person = living.people?.types?.[id];
  if (!person) return null;
  const damage = person.damage ?? 0, range = person.range ?? 0, melee = person.melee === true, dog = !!person.dog;
  const spec = look?.people.types[id], heights = spec?.height ?? look?.people.height, tall = heights && heights.length >= 2 ? (heights[0] + heights[1]) / 2 : 1;
  const model = person.model, color = spec?.coats?.[0];
  return {id, kind: dog ? "animal" : "person", label: person.label, class: dog ? "dressé" : "personne", temper: dog ? "tracker" : "",
    active: dog ? "jour et nuit" : rules.activity.personDefault, habitat: "settled", swims: false, flies: false, waterOnly: false,
    health: person.health, damage, speed: person.speed, honor: person.honor ?? 0, range, ranged: !dog && !melee && damage > 0 && range >= rules.people.rangedMinMeters,
    melee, group: [rules.people.group[0], rules.people.group[1]], length: dog ? (model && size.modelLength[model]) || guess(person.health) : size.personHeight * tall,
    ...(model ? {model} : {}), ...(color ? {color} : {}), note: "", raw: person};
}

/** State of the derivation a rule may read. */
interface Facts { host: IslesInfestationDnaHostV1; words: Set<string>; noteWords: Set<string>; plan: string; features: Set<string>; moves: Set<string> }

const any = (list: string[] | undefined, test: (value: string) => boolean) => list === undefined || list.some(test);
function holds(when: IslesInfestationDnaWhenV1 | undefined, f: Facts): boolean {
  if (!when) return true;
  const h = f.host, has = (set: Set<string>) => (word: string) => { const w = plain(word); return set.has(w) || set.has(w + "s") || set.has(w + "x"); };
  const flag = (name: string) => { const v = h.raw[name]; return v !== undefined && v !== null && v !== false && v !== 0 && v !== ""; };
  return any(when.kind, v => v === h.kind) && any(when.plan, v => v === f.plan) && any(when.shape, v => v === h.shape) && any(when.model, v => v === h.model)
    && any(when.class, v => v === h.class) && any(when.habitat, v => v === h.habitat) && any(when.temper, v => v === h.temper) && any(when.active, v => v === h.active)
    && any(when.detail, v => v === h.detail) && any(when.words, has(f.words)) && any(when.noteWords, has(f.noteWords)) && any(when.flags, flag)
    && any(when.features, v => f.features.has(v)) && any(when.moves, v => f.moves.has(v)) && (when.notFeatures === undefined || !when.notFeatures.some(v => f.features.has(v)))
    && (when.swims === undefined || when.swims === h.swims) && (when.flies === undefined || when.flies === h.flies)
    && (when.waterOnly === undefined || when.waterOnly === h.waterOnly) && (when.ranged === undefined || when.ranged === h.ranged)
    && (when.melee === undefined || when.melee === h.melee)
    && (when.minHealth === undefined || h.health >= when.minHealth) && (when.maxHealth === undefined || h.health <= when.maxHealth)
    && (when.minDamage === undefined || h.damage >= when.minDamage) && (when.minGroup === undefined || h.group[1] >= when.minGroup)
    && (when.maxGroup === undefined || h.group[1] <= when.maxGroup) && (when.minLength === undefined || h.length >= when.minLength)
    && (when.maxLength === undefined || h.length <= when.maxLength) && (when.minSpeed === undefined || h.speed >= when.minSpeed);
}

const factsOf = (host: IslesInfestationDnaHostV1): Facts =>
  ({host, words: new Set([...tokens(host.id), ...tokens(host.label)]), noteWords: new Set(tokens(host.note)), plan: "", features: new Set(), moves: new Set()});

/** The words that name a child: the one list of the mode (`exclusions.words.enfant` of islesInfestationDnaV1.json), read by
 * the eligibility of a host here and by the scene (islesInfestationPlayV1, `islesInfestationChildTypeV1`). */
export function islesInfestationChildWordsV1(context: IslesInfestationDnaContextV1 = ISLES_INFESTATION_DNA_CONTEXT_V1): readonly string[] {
  return context.rules.exclusions.words.enfant ?? [];
}

/** True for a type of person that is a child: its name holds a word of the list, or its entry in the living world carries a
 * flag of `exclusions.flags` (`child`, `minor`…). Never a host, never a target, never hurt. */
export function islesInfestationChildV1(type: string, context: IslesInfestationDnaContextV1 = ISLES_INFESTATION_DNA_CONTEXT_V1): boolean {
  const words = plain(type), entry = (context.living as unknown as {people?: {types?: Record<string, Record<string, unknown>>}}).people?.types?.[type];
  if (entry && context.rules.exclusions.flags.some(name => { const v = entry[name]; return v !== undefined && v !== null && v !== false; })) return true;
  return islesInfestationChildWordsV1(context).some(word => words.includes(plain(word)));
}

/** Whether `hostId` can be taken by a parasite. Never: an unknown thing, an insect, a child or a minor, a body twice smaller than the
 * parasite. The Yautja (the hunter, a Bad Blood) always can. */
export function islesInfestationDnaEligibilityV1(hostId: string, context: IslesInfestationDnaContextV1 = ISLES_INFESTATION_DNA_CONTEXT_V1): IslesInfestationDnaEligibilityV1 {
  const {rules} = context, ex = rules.exclusions, no = (reason: string): IslesInfestationDnaEligibilityV1 => ({eligible: false, reason, label: ex.labels[reason] ?? reason});
  const raw = hostId.replace(/^(animal|person|personne|yautja):/, "");
  // A minor stays one whatever the id resolves to.
  if (ex.hosts[raw]) return no(ex.hosts[raw]);
  const host = islesInfestationDnaHostV1(hostId, context);
  if (!host) return no("inconnu");
  const over = rules.overrides[host.id];
  if (over?.exclude) return no(over.exclude);
  if (ex.hosts[host.id]) return no(ex.hosts[host.id]);
  if (host.kind === "yautja") return {eligible: true};
  const facts = factsOf(host);
  if (ex.flags.some(name => { const v = host.raw[name]; return v !== undefined && v !== null && v !== false; })) return no("enfant");
  for (const [reason, words] of Object.entries(ex.words)) if (holds({words}, facts)) return no(reason);
  if (ex.classes.includes(plain(host.class))) return no("insecte");
  if ((over?.lengthMeters ?? host.length) * rules.parasite.smallerFactor < rules.parasite.lengthMeters) return no("trop-petit");
  return {eligible: true};
}

const memo = new WeakMap<IslesInfestationDnaContextV1, Map<string, IslesInfestationDnaFormV1 | null>>();

function derive(host: IslesInfestationDnaHostV1, context: IslesInfestationDnaContextV1): IslesInfestationDnaFormV1 | null {
  const {rules} = context, over = rules.overrides[host.id] ?? {}, facts = factsOf(host), id = "adn-" + host.id, boss = host.kind === "yautja";
  const planId = over.plan ?? rules.planRules.find(rule => rules.plans[rule.plan] && holds(rule.when, facts))?.plan;
  const plan = planId ? rules.plans[planId] : undefined;
  if (!planId || !plan) return null;
  facts.plan = planId;
  for (const feature of plan.features ?? []) facts.features.add(feature);
  for (const rule of rules.featureRules) if (holds(rule.when, facts)) for (const feature of rule.add) facts.features.add(feature);
  for (const feature of over.features ?? []) facts.features.add(feature);
  const moveIds = [...plan.moves], attackIds = [...plan.attacks], senseIds = [...rules.baseSenses, ...plan.senses];
  for (const rule of rules.traitRules) {
    if (!holds(rule.when, facts)) continue;
    moveIds.push(...rule.moves ?? []); attackIds.push(...rule.attacks ?? []); senseIds.push(...rule.senses ?? []);
  }
  moveIds.push(...over.moves ?? []); attackIds.push(...over.attacks ?? []); senseIds.push(...over.senses ?? []);
  // A body of the open sea has no legs to run on: ashore, its form drags itself.
  if (host.waterOnly) for (let i = 0; i < moveIds.length; i++) if (moveIds[i] === "course") moveIds[i] = "reptation";

  const hash = (channel: number) => islesLookHashV1(id, channel), vary = rules.vary, c = rules.combat;
  const hostLength = over.lengthMeters ?? host.length;
  const length = round(Math.max(rules.size.minFormMeters, hostLength * rules.size.formFactor));
  const body: IslesInfestationDnaBodyV1 = {};
  Object.keys(plan.body).forEach((key, i) => { body[key] = round(plan.body[key] * (key === "splay" ? 1 : 1 + (hash(10 + i) * 2 - 1) * vary.proportion), 3); });
  const between = (range: number[], channel: number) => range[0] + Math.min(range[1] - range[0], Math.floor(hash(channel) * (range[1] - range[0] + 1)));
  const scale = (rule: IslesInfestationDnaScaleV1, value: number) => clamp((rule.base ?? 0) + value * rule.hostFactor, rule.min, rule.max);
  const health = over.health ?? Math.round(boss ? Math.min(c.boss.maxHealth, scale(c.health, host.health) * c.boss.health) : scale(c.health, host.health));
  const damage = over.damage ?? Math.round(boss ? Math.min(c.boss.maxDamage, scale(c.damage, host.damage) * c.boss.damage) : scale(c.damage, host.damage));
  const pace = over.speed ?? scale(c.speed, host.speed);
  const honor = Math.round((c.honor.base + host.honor * c.honor.hostFactor + health * c.honor.perHealth) * (boss ? c.boss.honor : 1));

  const moves: IslesInfestationDnaMoveV1[] = [];
  for (const moveId of uniq(moveIds)) {
    const rule = rules.moves[moveId];
    if (!rule) continue;
    if (rule.perLength !== undefined) moves.push({id: moveId, label: rule.label, distance: round(clamp(length * rule.perLength, rule.min ?? 0, rule.max ?? Infinity), 1)});
    else {
      const factor = (host.waterOnly && rule.waterOnlyFactor !== undefined ? rule.waterOnlyFactor : rule.factor ?? 1) * (plan.moveFactors?.[moveId] ?? 1);
      moves.push({id: moveId, label: rule.label, speed: round(Math.max(c.speed.minMove ?? 0, pace * factor))});
    }
  }
  const attacks: IslesInfestationDnaAttackV1[] = [];
  for (const attackId of uniq(attackIds)) {
    const rule = rules.attacks[attackId];
    if (!rule) continue;
    const range = rule.range ?? (rule.hostRange !== undefined ? Math.max(rule.min ?? 0, host.range * rule.hostRange) : Math.max(rule.min ?? 0, length * (rule.reach ?? 0.5)));
    attacks.push({id: attackId, label: rule.label, damage: Math.max(1, Math.round(damage * rule.damage)), range: round(range, 1), cooldown: rule.cooldown,
      ...(rule.effect ? {effect: rule.effect} : {})});
  }
  const senses: IslesInfestationDnaSenseV1[] = [];
  for (const senseId of uniq(senseIds)) {
    const rule = rules.senses[senseId];
    if (!rule) continue;
    const own = rule.hostField ? host.raw[rule.hostField] : undefined;
    senses.push({id: senseId, label: rule.label, range: round(typeof own === "number" && own > 0 ? Math.max(rule.range, own * (rule.hostFactor ?? 1)) : rule.range, 1)});
  }

  const activityId = rules.activity.byHost[host.active] ?? rules.activity.fallback, activity = rules.activity.kinds[activityId] ?? rules.activity.kinds[rules.activity.fallback];
  const groupRule = rules.groupRules.find(rule => rules.groups[rule.group] && holds(rule.when, facts)), groupId = groupRule?.group ?? "solitaire";
  const kin = rules.groups[groupId] ?? {label: groupId, sizeFactor: 1, maxSize: 1};
  const most = groupRule?.size ? groupRule.size[1] : clamp(Math.round(host.group[1] * kin.sizeFactor), 1, kin.maxSize);
  const least = Math.min(most, groupRule?.size ? groupRule.size[0] : Math.max(1, Math.round(host.group[0] * kin.sizeFactor)));
  const b = rules.behaviors, behaviorId = boss ? b.boss : host.kind === "person" ? (host.ranged ? b.personRanged : b.person) : b.byTemper[host.temper] ?? b.fallback;

  const tone = (key: string, fallback: string) => { const v = rules.palette[key]; return typeof v === "string" ? v : fallback; };
  const blacks = rules.palette.chitin, chitin = Array.isArray(blacks) && blacks.length ? blacks[Math.min(blacks.length - 1, Math.floor(hash(30) * blacks.length))] : tone("chitin", "#15161a");
  const copper = host.color ? mix(tone("copper", "#8a4f2e"), host.color, vary.hostTint) : tone("copper", "#8a4f2e");
  // A type of person is already written in the singular; an animal label is often a plural or a group (« meute de chiens errants »).
  const epithet = over.epithet ?? (boss ? rules.yautja.epithet : host.kind === "person" ? host.label : islesInfestationDnaEpithetV1(host.id, host.label));
  const name = over.name ?? (boss ? rules.yautja.name : rules.names.pattern.replace("{noun}", plan.noun).replace("{epithet}", epithet));
  for (const move of moves) facts.moves.add(move.id);
  const traits = uniq((rules.casteTraitRules ?? []).filter(rule => holds(rule.when, facts)).map(rule => rule.trait));
  const rarity = boss ? rules.rarity.boss : host.honor >= rules.rarity.rareMinHostHonor ? rules.rarity.rare : rules.rarity.common;
  const features = [...facts.features], primary = moves.find(move => move.speed !== undefined)?.speed ?? round(pace);
  const form: IslesInfestationDnaFormV1 = {
    id, hostId: host.id, hostKind: host.kind, hostLabel: host.label, epithet, name, plan: planId, builder: plan.builder, length, body, features,
    crown: between(vary.crown, 20), ridges: between(vary.ridges, 21), palette: {chitin, copper, cyan: tone("cyan", "#3fb7c4"), amber: tone("amber", "#d99a2b"), bone: tone("bone", "#cfc6ad")},
    health, damage, speed: primary, honor, moves, attacks, senses,
    activity: {id: activityId, label: activity.label, hours: activity.hours},
    group: {id: groupId, label: kin.label, size: [least, most]},
    behavior: {id: behaviorId, label: b.kinds[behaviorId]?.label ?? behaviorId},
    traits, rarity, waterOnly: host.waterOnly, boss, maxAlive: boss ? rules.yautja.maxAlive : null, signature: "",
  };
  form.signature = [planId, length, features.join("+"), form.crown, form.ridges, chitin, copper, health, damage, primary, moves.map(m => m.id).join("+"),
    attacks.map(a => a.id + ":" + a.damage).join("+"), senses.map(s => s.id).join("+"), activityId, groupId + least + "-" + most, behaviorId,
    Object.values(body).join("/")].join("|");
  return form;
}

/** The form born of the host `hostId` (a species, a type of person, the Yautja), or null when it is never a host. Remembered by context. */
export function islesInfestationDnaFormV1(hostId: string, context: IslesInfestationDnaContextV1 = ISLES_INFESTATION_DNA_CONTEXT_V1): IslesInfestationDnaFormV1 | null {
  let known = memo.get(context);
  if (!known) { known = new Map(); memo.set(context, known); }
  if (known.has(hostId)) return known.get(hostId) ?? null;
  const host = islesInfestationDnaEligibilityV1(hostId, context).eligible ? islesInfestationDnaHostV1(hostId, context) : null;
  const form = host ? derive(host, context) : null;
  known.set(hostId, form);
  return form;
}

/** The form born of a host species of the game data: `dnaFormOf("loup")`, `dnaFormOf("policier")`, `dnaFormOf("yautja")`.
 * Null for what is never a host (an insect, a child, a body twice smaller than the parasite, an unknown id). */
export function dnaFormOf(hostSpecies: string): IslesInfestationDnaFormV1 | null {
  return islesInfestationDnaFormV1(hostSpecies, ISLES_INFESTATION_DNA_CONTEXT_V1);
}

/** Every id that may be asked: the species, the types of people, the Yautja. */
export function islesInfestationDnaHostIdsV1(context: IslesInfestationDnaContextV1 = ISLES_INFESTATION_DNA_CONTEXT_V1): string[] {
  return uniq([...Object.keys(context.living.species), ...Object.keys(context.living.people?.types ?? {}), context.rules.yautja.id]);
}

/** Every form of the archipelago, one per eligible host, in the order of the data (animals, people, then the Yautja). */
export function islesInfestationDnaFormsV1(context: IslesInfestationDnaContextV1 = ISLES_INFESTATION_DNA_CONTEXT_V1): IslesInfestationDnaFormV1[] {
  const seen = new Set<string>(), forms: IslesInfestationDnaFormV1[] = [];
  for (const hostId of islesInfestationDnaHostIdsV1(context)) {
    const form = islesInfestationDnaFormV1(hostId, context);
    if (form && !seen.has(form.id)) { seen.add(form.id); forms.push(form); }
  }
  return forms;
}

/** Whether the form is in its hours at `hour` (hour of the game, any real number; it wraps at 24). */
export function islesInfestationDnaAwakeV1(form: Pick<IslesInfestationDnaFormV1, "activity">, hour: number): boolean {
  const h = ((hour % 24) + 24) % 24;
  return form.activity.hours.some(([from, to]) => (h >= from && h < to) || (h + 24 >= from && h + 24 < to));
}

/** Factor on the speeds and the ranges of the senses of a form at `hour`: 1 in its hours, `activity.restFactor` out of them. */
export function islesInfestationDnaRhythmV1(form: Pick<IslesInfestationDnaFormV1, "activity">, hour: number, rules: IslesInfestationDnaRulesV1 = ISLES_INFESTATION_DNA_CONTEXT_V1.rules): number {
  return islesInfestationDnaAwakeV1(form, hour) ? 1 : rules.activity.restFactor;
}

/** What comes out of a host at the end of a gestation. */
export interface IslesInfestationDnaBirthV1 {
  /** The form born of the host; null when the host gives a standard caste instead, or is never a host. */
  form: IslesInfestationDnaFormV1 | null;
  /** The standard caste born instead of the form (a Yautja host while the boss already lives, or by the roll). */
  caste?: string;
  /** Why no form: a refusal of the host, `boss-en-vie` or `tirage`. */
  reason?: string;
}

/** The birth out of the host `hostId`. The form born of a Yautja is a rare boss, one alive at a time: while `aliveFormIds` already holds it
 * (`yautja.maxAlive`), or when `roll` (a draw in [0, 1) of the seeded generator of the mode) is not under `yautja.chance`, the host gives the
 * caste `yautja.fallbackCaste` instead. */
export function islesInfestationDnaBirthV1(hostId: string, aliveFormIds: readonly string[], roll: number,
  context: IslesInfestationDnaContextV1 = ISLES_INFESTATION_DNA_CONTEXT_V1): IslesInfestationDnaBirthV1 {
  const eligibility = islesInfestationDnaEligibilityV1(hostId, context);
  if (!eligibility.eligible) return {form: null, reason: eligibility.reason};
  const form = islesInfestationDnaFormV1(hostId, context), y = context.rules.yautja;
  if (!form) return {form: null, reason: "inconnu"};
  if (!form.boss) return {form};
  if (aliveFormIds.filter(alive => alive === form.id).length >= y.maxAlive) return {form: null, caste: y.fallbackCaste, reason: "boss-en-vie"};
  if (!(roll < y.chance)) return {form: null, caste: y.fallbackCaste, reason: "tirage"};
  return {form};
}
