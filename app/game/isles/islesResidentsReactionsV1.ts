/** The Isles V1 · how each resident reacts to the hunter (section `reactions` of app/game/data/islesResidentsV1.json;
 * owner decisions of 13 December 2026, answers 12 and 29). Not everybody runs: according to their character, what they
 * perceive, the distance, the hour, the crowd and what the island already knows, people flee, hide, freeze, film, call
 * for help, shout, surrender, faint, refuse to believe, come closer, shield their own, help a victim or take up a weapon.
 * A child never fights and can never be hurt; a child frightened, or an adult killed before a child, costs honour and
 * brings panic and the highest alert (`islesResidentsChildWitnessV1`).
 * Pure and deterministic: the pick comes from the resident's own seed and a salt given by the caller. */
import type { IslesPeopleMoodV1 } from "./islesPeopleV1";
import { islesResidentsTextHashV1, islesResidentsUnitV1, type IslesResidentsChildrenV1, type IslesResidentV1 } from "./islesResidentsScheduleV1";

/** One reaction of the data. `needs`: `arme` (only who carries or keeps a weapon), `proche` (only with a child or kin nearby). */
export interface IslesReactionKindV1 {
  label: string; mood: IslesPeopleMoodV1; speedFactor: number; seconds: [number, number];
  report?: {chance: number; delay: [number, number]};
  needs?: "arme" | "proche"; hide?: boolean; films?: boolean; shoutMeters?: number; then: string;
}

/** The `reactions` and `children` sections of the data (pass the whole file). */
export interface IslesResidentsReactionRulesV1 {
  children: IslesResidentsChildrenV1;
  reactions: {
    kinds: Record<string, IslesReactionKindV1>;
    after: Record<string, {label: string; shelterMinutes: number; testimony?: boolean}>;
    temperaments: Record<string, {label: string; weights: Record<string, number>}>;
    stimuli: Record<string, {label: string; bias: Record<string, number>}>;
    modifiers: {night: Record<string, number>; crowd: {from: number; bias: Record<string, number>}; near: {meters: number; bias: Record<string, number>};
      far: {meters: number; bias: Record<string, number>}; childNear: {bias: Record<string, number>}; armedNear: {bias: Record<string, number>}};
    filming: {evidenceSeconds: number; uploadSeconds: number; minMeters: number};
  };
}

/** Who reacts: a resident, plus whether its type carries or keeps a weapon (`islesResidentCanFightV1`). */
export type IslesReactionSubjectV1 = Pick<IslesResidentV1, "id" | "seed" | "temperament" | "minor" | "ageGroup"> & {canFight?: boolean};

/** What is perceived. `kind` is a stimulus of the data; `distance` in metres; `crowd`: people around; `bias`: factors by
 * reaction from the notoriety of the island (`islesNotorietyEffectsV1(...).reactionBias`); `salt`: a number that differs
 * from one event to the next (the serial of the event), so the same person does not always react the same way. */
export interface IslesReactionStimulusV1 {
  kind: string; distance: number; night?: boolean; crowd?: number; childNear?: boolean; kinNear?: boolean; armedNear?: boolean;
  bias?: Record<string, number>; salt?: number;
}

/** What the resident does. `mood` is the matching state of islesPeopleV1; `reportSeconds` is null when no alarm is given;
 * `childConsequence` names the consequence to apply when the one who reacts is a frightened minor. */
export interface IslesResidentReactionV1 {
  reaction: string; label: string; mood: IslesPeopleMoodV1; speedFactor: number; seconds: number;
  hide: boolean; films: boolean; shoutMeters: number; reportSeconds: number | null;
  then: string; thenLabel: string; shelterMinutes: number; testimony: boolean;
  childConsequence: string | null;
}

/** What a child's fright costs, ready to apply: honour, the alert level to reach at once, and the panic around. */
export interface IslesChildConsequenceV1 { kind: string; label: string; honor: number; alertLevel: number; panic: boolean; panicMeters: number; witnesses: number }

/** Whether a type of the `people` section may fight: armed, or keeping a weapon it does not use (`provoked`). */
export function islesResidentCanFightV1(types: Record<string, {armed?: boolean; provoked?: boolean} | undefined>, peopleType: string): boolean {
  const type = types[peopleType];
  return !!type && (!!type.armed || !!type.provoked);
}

/** Weight of every reaction for this resident and this stimulus (0: never). The character gives the base, then the stimulus,
 * the night, the crowd, the distance, who stands nearby and the notoriety multiply it. A young child only has the reactions
 * of `children.reactions`; no minor ever gets a reaction that fights or needs a weapon, whatever the data says. */
export function islesResidentReactionWeightsV1(rules: IslesResidentsReactionRulesV1, subject: IslesReactionSubjectV1, stimulus: IslesReactionStimulusV1): Record<string, number> {
  const data = rules.reactions, mods = data.modifiers, child = subject.ageGroup === "enfant";
  const base = child ? rules.children.reactions : data.temperaments[subject.temperament]?.weights ?? {};
  const factors: (Record<string, number> | undefined)[] = [data.stimuli[stimulus.kind]?.bias, stimulus.bias];
  if (stimulus.night) factors.push(mods.night);
  if ((stimulus.crowd ?? 0) >= mods.crowd.from) factors.push(mods.crowd.bias);
  if (stimulus.distance <= mods.near.meters) factors.push(mods.near.bias);
  if (stimulus.distance >= mods.far.meters) factors.push(mods.far.bias);
  if (stimulus.childNear) factors.push(mods.childNear.bias);
  if (stimulus.armedNear) factors.push(mods.armedNear.bias);
  const weights: Record<string, number> = {};
  for (const [id, kind] of Object.entries(data.kinds)) {
    let weight = base[id] ?? 0;
    // A child keeps a child's reactions: the stimulus does not make it bold.
    if (!child) for (const factor of factors) weight *= factor?.[id] ?? 1;
    if (kind.needs === "arme" && !subject.canFight) weight = 0;
    if (kind.needs === "proche" && !stimulus.childNear && !stimulus.kinNear) weight = 0;
    if (subject.minor && (kind.mood === "combat" || kind.needs === "arme")) weight = 0;
    if (kind.films && stimulus.distance < data.filming.minMeters) weight = 0;
    weights[id] = Number.isFinite(weight) && weight > 0 ? weight : 0;
  }
  return weights;
}

/** The reaction of a resident to a stimulus: one weighted pick among the reactions open to it, its duration, whether and
 * when the alarm is given, and what follows. When nothing is open, the resident flees. Same resident, same stimulus and
 * same salt: same reaction. */
export function islesResidentReactionV1(rules: IslesResidentsReactionRulesV1, subject: IslesReactionSubjectV1, stimulus: IslesReactionStimulusV1): IslesResidentReactionV1 {
  const data = rules.reactions, weights = islesResidentReactionWeightsV1(rules, subject, stimulus);
  const salt = (stimulus.salt ?? 0) * 8 + islesResidentsTextHashV1(stimulus.kind) % 1024 * 8192;
  const ids = Object.keys(weights).filter(id => weights[id] > 0), total = ids.reduce((sum, id) => sum + weights[id], 0);
  let reaction = data.kinds.fuir ? "fuir" : Object.keys(data.kinds)[0];
  if (ids.length) {
    let roll = islesResidentsUnitV1(subject.seed, salt) * total, pick = 0;
    while (pick < ids.length - 1 && (roll -= weights[ids[pick]]) >= 0) pick++;
    reaction = ids[pick];
  }
  const kind = data.kinds[reaction], after = data.after[kind.then];
  const span = (range: [number, number], unit: number) => range[0] + (range[1] - range[0]) * unit;
  const reports = !!kind.report && islesResidentsUnitV1(subject.seed, salt + 2) < kind.report.chance;
  const frightened = subject.minor && rules.children.frightStimuli.includes(stimulus.kind);
  return {reaction, label: kind.label, mood: kind.mood, speedFactor: kind.speedFactor, seconds: span(kind.seconds, islesResidentsUnitV1(subject.seed, salt + 1)),
    hide: !!kind.hide, films: !!kind.films, shoutMeters: kind.shoutMeters ?? 0,
    reportSeconds: reports && kind.report ? span(kind.report.delay, islesResidentsUnitV1(subject.seed, salt + 3)) : null,
    then: kind.then, thenLabel: after?.label ?? "", shelterMinutes: after?.shelterMinutes ?? 0, testimony: !!after?.testimony,
    childConsequence: frightened ? (stimulus.kind === "tue-devant" ? "adulte-tue-devant-enfant" : "enfant-effraye") : null};
}

/** Whether a video becomes a proof the island will see: the one who films held long enough, then kept the phone long enough. */
export function islesResidentFilmIsEvidenceV1(rules: IslesResidentsReactionRulesV1, filmedSeconds: number, keptSeconds: number): boolean {
  const filming = rules.reactions.filming;
  return filmedSeconds >= filming.evidenceSeconds && keptSeconds >= filming.uploadSeconds;
}

/** What happens when something frightening takes place where children can see it. `witnesses`: who stands around (only
 * minors outdoors within `children.sightMeters` count); `event.kind`: a stimulus (`tue-devant` for a kill). Returns the
 * consequence to apply (honour lost, alert to reach: `alertMax` when the data says "max", panic and its radius), or null
 * when no child saw anything. This is the only thing that ever happens to a child: nothing here hurts one. */
export function islesResidentsChildWitnessV1(rules: Pick<IslesResidentsReactionRulesV1, "children">,
  witnesses: readonly {minor: boolean; x: number; z: number; interior?: boolean}[], event: {kind: string; x: number; z: number}, alertMax: number): IslesChildConsequenceV1 | null {
  const children = rules.children;
  if (!children.frightStimuli.includes(event.kind)) return null;
  const seen = witnesses.filter(witness => witness.minor && !witness.interior && Math.hypot(witness.x - event.x, witness.z - event.z) <= children.sightMeters).length;
  if (!seen) return null;
  const kind = event.kind === "tue-devant" ? "adulte-tue-devant-enfant" : "enfant-effraye", consequence = children.consequences[kind];
  if (!consequence) return null;
  return {kind, label: consequence.label, honor: consequence.honor, alertLevel: consequence.alert === "max" ? alertMax : Math.min(alertMax, consequence.alert),
    panic: consequence.panic, panicMeters: consequence.panicMeters, witnesses: seen};
}
