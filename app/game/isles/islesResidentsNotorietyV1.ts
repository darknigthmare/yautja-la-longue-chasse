/** The Isles V1 · what each island knows of the hunter (section `notoriety` of app/game/data/islesResidentsV1.json;
 * owner decision of 13 December 2026, answer 30). Every sighting, video, body and kill adds to the score of the island
 * where it happened; facts get established (it is tall, it can vanish, it takes skulls, it only fights the armed) and
 * rumours run, true or distorted. The score sets a tier, and the tier changes the island: alarms come faster, the alert
 * falls slower and never under a floor, services arrive sooner, streets empty at night, patrols appear. A famous hunter
 * also becomes known on the other islands. A child frightened, or an adult killed before a child, costs honour and
 * brings panic and the highest alert. Pure and deterministic; the state is plain data and can be saved as it is. */
import { islesResidentsHashV1, type IslesResidentsChildrenV1 } from "./islesResidentsScheduleV1";

/** What a tier changes on its island. */
export interface IslesNotorietyTierEffectsV1 {
  /** Factor on `perception.reportSeconds` of the people: under 1, alarms are given faster. */
  reportSecondsFactor: number;
  /** Factor on `alert.decaySeconds`: above 1, the alert falls slower. */
  alertDecayFactor: number;
  /** The alert of the island never rests under this level. */
  alertFloor: number;
  /** Factor on the delays of the emergency services. */
  serviceDelayFactor: number;
  /** Share of the usual night life that still goes out. */
  nightOutFactor: number;
  curfew: boolean;
  /** Factors by reaction, to pass as `stimulus.bias` to islesResidentReactionV1. */
  reactionBias: Record<string, number>;
  /** Extra people on patrol in the peopled zones, by type of the `people` section. */
  patrols: Record<string, number>;
}

export interface IslesNotorietyTierV1 { id: string; label: string; from: number; effects: IslesNotorietyTierEffectsV1 }

/** One kind of event. `fact`: what it establishes; `forget`: what it disproves; `counts`: the counter it feeds;
 * `evidence`: proofs it adds; `child`: its honour, alert and panic come from `children.consequences`. */
export interface IslesNotorietyEventRuleV1 { label: string; gain: number; fact?: string; forget?: string; counts?: "armedKills" | "civilKills"; evidence?: number; child?: boolean }

/** The `notoriety` and `children` sections of the data (pass the whole file). */
export interface IslesNotorietyRulesV1 {
  children: Pick<IslesResidentsChildrenV1, "consequences">;
  notoriety: {
    max: number; decayPerDay: number; evidenceFloor: number; childCooldownMinutes: number;
    spread: {fromTier: string; share: number; isolatedShare: number}; isolatedResponder: string;
    events: Record<string, IslesNotorietyEventRuleV1>;
    facts: Record<string, string>;
    tiers: IslesNotorietyTierV1[];
    codeKnown: {reactionBias: Record<string, number>};
    rumors: Record<string, {text: string; vrai: boolean; fact?: string}[] | string>;
  };
}

/** What one island knows. `score` 0..max; `evidence`: filmed proofs (they keep the score from fading away). */
export interface IslesIslandNotorietyV1 {
  score: number; peak: number; evidence: number; events: number; civilKills: number; armedKills: number; facts: string[];
  /** Game minute of the last honour lost for a frightened child; null when none. */
  lastChildMinute: number | null;
}

/** Everything the module remembers: one record per island that has seen something, and the day of the last decay. */
export interface IslesNotorietyStateV1 { islands: Record<string, IslesIslandNotorietyV1>; day: number }

/** What an event did, for the caller to apply: honour to add (negative), the alert level the island must reach at once
 * (0: none), panic around, and what was learnt. */
export interface IslesNotorietyOutcomeV1 {
  label: string; gain: number; score: number; tier: string; tierChanged: boolean; factLearned: string | null;
  honor: number; alertLevel: number; panic: boolean; panicMeters: number;
}

/** The effects of the tier of an island, with what the island knows. */
export interface IslesNotorietyEffectsV1 extends IslesNotorietyTierEffectsV1 { tier: string; label: string; score: number; facts: string[] }

const EMPTY: IslesIslandNotorietyV1 = {score: 0, peak: 0, evidence: 0, events: 0, civilKills: 0, armedKills: 0, facts: [], lastChildMinute: null};

/** Nobody knows anything yet. */
export function createIslesNotorietyV1(): IslesNotorietyStateV1 { return {islands: {}, day: 0}; }

/** What an island knows (zeros for an island that has seen nothing). */
export function islesNotorietyOfV1(state: IslesNotorietyStateV1, islandId: string): IslesIslandNotorietyV1 {
  return state.islands[islandId] ?? {...EMPTY, facts: []};
}

/** The tier of a score: the highest whose `from` is reached. */
export function islesNotorietyTierV1(rules: IslesNotorietyRulesV1, score: number): IslesNotorietyTierV1 {
  const tiers = rules.notoriety.tiers;
  let tier = tiers[0];
  for (const item of tiers) if (score >= item.from && item.from >= tier.from) tier = item;
  return tier;
}

function raise(rules: IslesNotorietyRulesV1, island: IslesIslandNotorietyV1, gain: number): IslesIslandNotorietyV1 {
  const score = Math.min(rules.notoriety.max, Math.max(0, island.score + gain));
  return {...island, score, peak: Math.max(island.peak, score)};
}

/** Something happened on an island: `event.kind` is an event of the data (`apercu`, `video`, `corps-trouve`, `arme-tue`,
 * `civil-tue`, `enfant-effraye`, `adulte-tue-devant-enfant`…), `event.minute` the game minute. The score of the island
 * rises, a fact may be established or disproved, and from the tier `spread.fromTier` on a share of the gain reaches the
 * other islands of `world.islands` (less on the islands without a service). For a child event the outcome carries the
 * honour lost and the alert to reach (`world.alertMax` when the data says "max"); the honour is lost once per
 * `childCooldownMinutes`, the alert and the panic every time. An unknown event changes nothing. Pure. */
export function islesNotorietyWitnessV1(state: IslesNotorietyStateV1, rules: IslesNotorietyRulesV1, islandId: string, event: {kind: string; minute?: number},
  world: {alertMax: number; islands?: Record<string, {responder: string}>}): {state: IslesNotorietyStateV1; outcome: IslesNotorietyOutcomeV1} {
  const data = rules.notoriety, rule = data.events[event.kind], before = islesNotorietyOfV1(state, islandId), tierBefore = islesNotorietyTierV1(rules, before.score);
  if (!rule) {
    return {state, outcome: {label: "", gain: 0, score: before.score, tier: tierBefore.id, tierChanged: false, factLearned: null, honor: 0, alertLevel: 0, panic: false, panicMeters: 0}};
  }
  let island = raise(rules, before, rule.gain);
  const gain = island.score - before.score;
  island = {...island, events: island.events + 1, evidence: island.evidence + (rule.evidence ?? 0), facts: [...island.facts]};
  if (rule.counts) island[rule.counts] += 1;
  let factLearned: string | null = null;
  if (rule.forget) island.facts = island.facts.filter(fact => fact !== rule.forget);
  // An island that has seen an unarmed person die does not believe in the code.
  if (rule.fact && !island.facts.includes(rule.fact) && !(rule.fact === "code" && island.civilKills > 0)) { island.facts.push(rule.fact); factLearned = rule.fact; }
  let honor = 0, alertLevel = 0, panic = false, panicMeters = 0;
  const consequence = rule.child ? rules.children.consequences[event.kind] : undefined;
  if (consequence) {
    const minute = event.minute ?? 0, last = island.lastChildMinute;
    if (last === null || minute - last >= data.childCooldownMinutes || minute < last) { honor = consequence.honor; island.lastChildMinute = minute; }
    alertLevel = consequence.alert === "max" ? world.alertMax : Math.min(world.alertMax, consequence.alert);
    panic = consequence.panic; panicMeters = consequence.panicMeters;
  }
  const tier = islesNotorietyTierV1(rules, island.score), islands = {...state.islands, [islandId]: island};
  const from = data.tiers.find(item => item.id === data.spread.fromTier);
  if (gain > 0 && from && tier.from >= from.from) {
    for (const [otherId, other] of Object.entries(world.islands ?? {})) {
      if (otherId === islandId) continue;
      const share = other.responder === data.isolatedResponder ? data.spread.isolatedShare : data.spread.share, known = islesNotorietyOfV1(state, otherId);
      // News never makes another island know more than the island where it happened.
      const carried = Math.min(gain * share, Math.max(0, island.score - known.score));
      if (carried > 0) islands[otherId] = raise(rules, known, carried);
    }
  }
  return {state: {...state, islands}, outcome: {label: rule.label, gain, score: island.score, tier: tier.id, tierChanged: tier.id !== tierBefore.id, factLearned,
    honor, alertLevel, panic, panicMeters}};
}

/** Time passes: for each whole day since the last call the islands forget `decayPerDay` points, never under
 * `evidenceFloor` points per filmed proof. Going back in time changes nothing. Pure. */
export function stepIslesNotorietyV1(state: IslesNotorietyStateV1, rules: IslesNotorietyRulesV1, day: number): IslesNotorietyStateV1 {
  const days = Math.floor(day) - state.day;
  if (!(days > 0)) return state;
  const islands: Record<string, IslesIslandNotorietyV1> = {};
  for (const [id, island] of Object.entries(state.islands)) {
    const floor = Math.min(rules.notoriety.max, island.evidence * rules.notoriety.evidenceFloor);
    islands[id] = {...island, score: Math.max(Math.min(island.score, floor), island.score - days * rules.notoriety.decayPerDay)};
  }
  return {islands, day: Math.floor(day)};
}

/** What the notoriety of an island changes there right now: the effects of its tier; once the island has understood the
 * code, the reactions of `codeKnown` multiply those of the tier. */
export function islesNotorietyEffectsV1(state: IslesNotorietyStateV1, rules: IslesNotorietyRulesV1, islandId: string): IslesNotorietyEffectsV1 {
  const island = islesNotorietyOfV1(state, islandId), tier = islesNotorietyTierV1(rules, island.score), reactionBias = {...tier.effects.reactionBias};
  if (island.facts.includes("code")) for (const [id, factor] of Object.entries(rules.notoriety.codeKnown.reactionBias)) reactionBias[id] = (reactionBias[id] ?? 1) * factor;
  return {...tier.effects, reactionBias, patrols: {...tier.effects.patrols}, tier: tier.id, label: tier.label, score: island.score, facts: [...island.facts]};
}

/** The rules of the people (section `people` of the living world) as the notoriety of an island bends them: a copy with
 * `perception.reportSeconds` and `alert.decaySeconds` scaled. The original is not changed; pass the copy to stepIslesPeopleV1. */
export function islesNotorietyPeopleRulesV1<T extends {perception: {reportSeconds: number}; alert: {decaySeconds: number}}>(peopleRules: T,
  effects: Pick<IslesNotorietyTierEffectsV1, "reportSecondsFactor" | "alertDecayFactor">): T {
  return {...peopleRules, perception: {...peopleRules.perception, reportSeconds: peopleRules.perception.reportSeconds * effects.reportSecondsFactor},
    alert: {...peopleRules.alert, decaySeconds: peopleRules.alert.decaySeconds * effects.alertDecayFactor}};
}

/** What the island holds for true, in French, one line per established fact. */
export function islesNotorietyKnowledgeV1(state: IslesNotorietyStateV1, rules: IslesNotorietyRulesV1, islandId: string): string[] {
  return islesNotorietyOfV1(state, islandId).facts.map(fact => rules.notoriety.facts[fact]).filter((line): line is string => typeof line === "string");
}

/** Up to `count` rumours running on an island, in French: those of its tier first, then those of the tiers below. A rumour
 * tied to a fact only runs once the island knows that fact. `salt` (the day, for instance) changes which ones are heard;
 * `vrai` is false for a distortion. Deterministic. */
export function islesNotorietyRumorsV1(state: IslesNotorietyStateV1, rules: IslesNotorietyRulesV1, islandId: string, islandName: string, count: number, salt = 0):
  {text: string; vrai: boolean}[] {
  const island = islesNotorietyOfV1(state, islandId), tier = islesNotorietyTierV1(rules, island.score);
  const tiers = rules.notoriety.tiers.filter(item => item.from <= tier.from).sort((a, b) => b.from - a.from);
  const heard: {text: string; vrai: boolean}[] = [];
  for (const item of tiers) {
    const list = rules.notoriety.rumors[item.id];
    if (!Array.isArray(list)) continue;
    const open = list.map((rumor, index) => ({rumor, order: islesResidentsHashV1(salt, index, item.from, 613)}))
      .filter(entry => !entry.rumor.fact || island.facts.includes(entry.rumor.fact)).sort((a, b) => a.order - b.order);
    for (const entry of open) {
      if (heard.length >= count) return heard;
      heard.push({text: entry.rumor.text.split("{ile}").join(islandName), vrai: entry.rumor.vrai});
    }
  }
  return heard;
}
