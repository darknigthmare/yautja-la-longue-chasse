/**
 * The Isles — lot AO (Story ISLES-LOT-AO): which action the G key goes to when several are within reach, and the ledger of
 * the damage the hunter receives by source (a measure for the recipes, it changes no rule).
 *
 * The rule before this lot (IslesModeV1.tsx, in this order): let go of a vehicle; a doorway; then a vehicle within reach
 * (unless a trial of the suite starts here, or the cue of a mission to find is at hand); a fragment of the altar; and only
 * then the « free » G, read by the final choice of a boss, the step of the mission, the hunt board, the Bible, the trials.
 * A vehicle parked by the point of a step (the snowmobile of the polar station, I-MP-08) therefore took the G of the step.
 *
 * The rule of this lot: when the mission under way has an action for G within reach (`islesInteractMissionClaimV1`), the
 * ambient actions listed in `ambientYields` give way. Doorways and letting go of a vehicle keep their rank. Values:
 * app/game/data/islesInteractPriorityV1.json. Pure: no clock, no random, no DOM.
 * Doc: docs/campagne/ISLES_LOT_AO_HALE_TOUCHES_20261220.md.
 */
import {islesMissionPointV1, type IslesMissionContextV1, type IslesMissionStateV1, type IslesMissionV1, type IslesMissionsRulesV1} from "./islesMissionsV1";

/** The rules of the priority of G (islesInteractPriorityV1.json). */
export interface IslesInteractPriorityRulesV1 {
  /** The action of the mission under way passes before the ambient actions of `ambientYields`. False: the rule before lot AO. */
  missionBeforeAmbient: boolean;
  /** The ambient actions that give way to the mission: clinging to a vehicle, starting a trial of the suite. */
  ambientYields: {vehicle: boolean; trial: boolean};
  /** Whether a trial of the suite may be offered and started while a boss of a mission fights or waits for its choice. */
  trialDuringBossFight: boolean;
  /** The sources the ledger of received damage tells apart; the last one takes whatever is not named. Lot AP: every loss
   * of health of the mode is recorded under one of them (beasts, people, other hunters, falls, water, infestation, events
   * of the archipelago, the Bible suite). */
  damageSources: string[];
}

/** What of the mission claims G: the final choice over a boss brought down, the step under way, or nothing. */
export type IslesInteractClaimV1 = "bossChoice" | "missionStep" | null;

/** What the world tells the priority of G. */
export interface IslesInteractClaimInputV1 {
  /** The hunter has fallen (game-over view): nothing of the mission can be done. */
  fallen: boolean;
  /** The boss of the moment: its status, and whether its final choice is made with G (Hale: yes; Mara has her own view).
   * `away`: the hunter rose far from the boss after a fall and has not come back; the choice is then not at hand. */
  boss: {status: string; choiceByInteract: boolean; away?: boolean} | null;
  /** The mission under way and its state (undefined: none). */
  mission: IslesMissionV1 | undefined;
  state: IslesMissionStateV1;
  /** The hunter as the mission sees him (the entrance of the place he is in, for a step on the surface). */
  hunter: {x: number; y: number; z: number};
  /** The place below or inside the hunter is in. */
  inside: string | null;
  zoneAt: IslesMissionContextV1["zoneAt"];
  placeAt?: IslesMissionContextV1["placeAt"];
  /** The named target of a `target` step, when it is near. */
  target?: {x: number; z: number; calm: boolean; dead: boolean} | null;
}

/** Whether the mission under way has an action for G within reach, by the same tests as `stepIslesMissionV1`: a `clue` read
 * with G inside its radius (or its place), a `target` that can be spared, a `hold` step (G held) at its point; and before
 * them the final choice over a boss brought down. Null when the hunter has fallen or nothing of the mission is at hand. */
export function islesInteractMissionClaimV1(rules: Pick<IslesMissionsRulesV1, "interactRadius" | "spareRadius">, input: IslesInteractClaimInputV1): IslesInteractClaimV1 {
  if (input.fallen) return null;
  if (input.boss?.status === "awaitingChoice" && input.boss.choiceByInteract && !input.boss.away) return "bossChoice";
  const step = input.mission?.steps[input.state.step];
  if (!input.mission || !step || input.state.id !== input.mission.id) return null;
  const point = islesMissionPointV1(step, input.state, input.zoneAt, input.placeAt);
  const away = point ? Math.hypot(input.hunter.x - point.x, input.hunter.z - point.z) : Infinity;
  if (step.kind === "clue") {
    const radius = Math.max(step.radius, rules.interactRadius);
    const here = step.place !== undefined ? input.inside === step.place && (step.tile === undefined || away <= radius) : away <= radius;
    return here ? "missionStep" : null;
  }
  if (step.kind === "hold") return away <= step.radius ? "missionStep" : null;
  if (step.kind === "target" && step.spare && input.target && input.target.calm && !input.target.dead
    && Math.hypot(input.hunter.x - input.target.x, input.hunter.z - input.target.z) <= rules.spareRadius) return "missionStep";
  return null;
}

/** Which ambient actions G may still go to: a vehicle to cling to, a trial of the suite to start. `bossFight`: a boss of a
 * mission fights or waits for its choice. With `missionBeforeAmbient` false, everything is allowed (the rule before lot AO). */
export function islesInteractAmbientV1(rules: IslesInteractPriorityRulesV1, claim: IslesInteractClaimV1, bossFight: boolean): {vehicle: boolean; trial: boolean} {
  if (!rules.missionBeforeAmbient) return {vehicle: true, trial: true};
  return {
    vehicle: !(claim && rules.ambientYields.vehicle),
    trial: !(claim && rules.ambientYields.trial) && (rules.trialDuringBossFight || !bossFight),
  };
}

/** Whether the hunter is still « carried away » from a boss that waits for its final choice: he fell and rose elsewhere
 * (`carried` set by the mode at the rising), and stays so until he has come back within `leaveMeters` of the boss. From
 * then on, walking away again is his own choice (the cold). */
export function islesBossChoiceCarriedAwayV1(carried: boolean, away: number, leaveMeters: number): boolean {
  return carried && away >= leaveMeters;
}

/** The damage the hunter received, by source, since the ledger was made. `detail` (lot AP): under « source:who » (the
 * species of a beast, the type of a person, the id of a boss…), the health lost to it and the number of blows. */
export interface IslesDamageLedgerV1 { total: number; by: Record<string, number>; detail: Record<string, {amount: number; hits: number}>; }

/** An empty ledger with the sources of the rules. */
export function createIslesDamageLedgerV1(rules: Pick<IslesInteractPriorityRulesV1, "damageSources">): IslesDamageLedgerV1 {
  return {total: 0, by: Object.fromEntries(rules.damageSources.map(source => [source, 0])), detail: {}};
}

/** Adds `amount` (health really lost) to `source`; an unknown source goes to the last one of the rules. Mutates the ledger
 * (it is a counter of the mode, read by the recipes) and returns `amount` unchanged so that the call can wrap a value.
 * `who` (lot AP): who of that source struck (a species, a type of person, a boss); kept under `detail`. */
export function recordIslesDamageV1(ledger: IslesDamageLedgerV1, source: string, amount: number, who?: string): number {
  if (!(amount > 0)) return amount;
  const names = Object.keys(ledger.by), key = source in ledger.by ? source : names[names.length - 1] ?? source;
  ledger.by[key] = (ledger.by[key] ?? 0) + amount; ledger.total += amount;
  if (who) { const line = ledger.detail[key + ":" + who] ??= {amount: 0, hits: 0}; line.amount += amount; line.hits += 1; }
  return amount;
}

/** The share of each source in `lost` (the health the recipe saw lost): what the ledger names, and under the last source of
 * the ledger whatever it did not see (beasts, falls…). Shares in [0, 1], zero when nothing was lost. */
export function islesDamageSharesV1(ledger: IslesDamageLedgerV1, lost: number): Record<string, {amount: number; share: number}> {
  const names = Object.keys(ledger.by), rest = names[names.length - 1], whole = Math.max(lost, ledger.total);
  return Object.fromEntries(names.map(name => {
    const amount = ledger.by[name] + (name === rest ? Math.max(0, lost - ledger.total) : 0);
    return [name, {amount, share: whole > 0 ? amount / whole : 0}];
  }));
}
