import type {IslesBossAttackV1, IslesBossDefV1, IslesBossesRulesV1, IslesBossPhaseV1} from "./islesBossV1";

/** The Isles V1 · the player's own standing before the clan: faults of the code of honour, the status of Bad Blood of the Isles
 * and the hunt of redemption (app/game/data/islesHunterBadBloodStatusV1.json).
 * Sources: BIBLE_DE_CAMPAGNE.md, « Honneur, Bad Blood et Enforcer » (offences and their gravity; the status follows established
 * acts and a judgement, never a hidden gauge); MODE_THE_ISLES_20261121.md, sections 11.3 and 14.2 (a grave fault costs a level
 * of reputation, three make a Bad Blood of the Isles until a hunt of redemption); ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md,
 * sections 3.2 and 7 (the status is seen by all, the others earn a bounty by hunting him).
 * Pure and deterministic: the time and the random generator are given by the caller; nothing here reads a clock or a store.
 * The enemy Bad Blood (« Le Banni », islesArchipelagoHuntV1) is another matter: this module is the player's status only. */

/** How heavy an offence is: a loss of honour only, a blame, a judgement (grave fault), or the immediate exile. `loss` is the
 * first step of a graduated offence (lot I, decision GD2 of ISLES_DECISIONS_DESIGN_20261215.md); older data never names it. */
export type IslesHunterFaultGravityV1 = "loss" | "blame" | "judgement" | "exile";

/** One step of a graduated offence (GD2): the gravity of its n-th established repetition, the words the hunter reads, and
 * (exile only) the game seconds after which the Enforcer of the clan is sent. */
export interface IslesHunterFaultStepV1 { gravity: IslesHunterFaultGravityV1; text: string; enforcerAfterSeconds?: number }

/** One offence of the code. `repeatGravity` replaces `gravity` once it has been blamed `blameRepeatAt` times.
 * `ladder` (optional) grades the offence instead: its first established occurrence takes `ladder[0]`, the second `ladder[1]`,
 * and so on, the last step holding for the following ones; the occurrences are counted in `blames` of the state. */
export interface IslesHunterFaultSpecV1 { label: string; gravity: IslesHunterFaultGravityV1; repeatGravity?: IslesHunterFaultGravityV1; ladder?: IslesHunterFaultStepV1[] }

/** What a gravity costs: honour added (negative), levels of reputation lost, faults counted towards the status, and
 * whether the exile falls at once. */
export interface IslesHunterGravitySpecV1 { label: string; honor: number; reputationLevels: number; counts: number; immediate: boolean }

/** The data file. */
export interface IslesHunterBadBloodRulesV1 {
  faults: Record<string, IslesHunterFaultSpecV1>;
  gravity: Record<IslesHunterFaultGravityV1, IslesHunterGravitySpecV1>;
  /** Counted faults that make a Bad Blood of the Isles. */
  badBloodAt: number;
  blameRepeatAt: number;
  maxReputationPenalty: number;
  /** Most entries kept in the record (the oldest go first). */
  recordLimit: number;
  evidence: {required: boolean};
  effects: {
    mark: string; markLabel: string; honorGainFactor: number; altarContracts: boolean; reputationRewards: boolean; groupHunts: boolean; pvpTarget: boolean;
    bounty: {honor: number; killerShare: number; rangeMeters: number; cooldownSeconds: number};
    enforcer: IslesHunterEnforcerSpecV1;
  };
  redemption: {
    altarZone: string; judge: string; maxAlert: number;
    /** Least honour of the trophy asked for, by redemptions already granted (the last value holds for the following ones). */
    trophyMinHonor: number[];
    bladeOnly: boolean; restoresReputationLevels: number;
    /** Redemptions a hunter may be granted; null: no limit. */
    maxRedemptions: number | null;
    codex: string; achievement: string;
  };
}

/** An attack of the Enforcer: the boss attack of islesBossV1 without its damage, which is the `damage` of the Enforcer. */
export type IslesHunterEnforcerAttackV1 = Omit<IslesBossAttackV1, "damage">;

/** A phase of the Enforcer's fight: a phase of islesBossV1 whose attacks take the damage of the Enforcer. */
export type IslesHunterEnforcerPhaseV1 = Omit<IslesBossPhaseV1, "attacks"> & {attacks: IslesHunterEnforcerAttackV1[]};

/** The Enforcer sent after a Bad Blood: when he comes, his strength, and (optional, older data has none) how he fights, by
 * the engine of the bosses. */
export interface IslesHunterEnforcerSpecV1 {
  label: string; firstAfterSeconds: [number, number]; everySeconds: [number, number]; health: number; damage: number;
  /** Metres behind the hunter where he appears; metres at which he loses the trail; radius of his pursuit around that point. */
  spawnMeters?: [number, number]; loseMeters?: number; leash?: number;
  /** Height he clears in one leap, to come and to pursue. */
  leapMeters?: number;
  color?: string; scale?: number;
  phases?: IslesHunterEnforcerPhaseV1[];
  defeatText?: string; lostText?: string;
}

/** Id of the Enforcer among the bosses (islesHunterEnforcerBossRulesV1). */
export const ISLES_HUNTER_ENFORCER_BOSS_V1 = "enforcer";

/** One offence as it was written down, with its witnesses and its traces. */
export interface IslesHunterFaultRecordV1 {
  kind: string; gravity: IslesHunterFaultGravityV1; atSeconds: number; place: string; witnesses: number; traces: boolean;
  /** Witnessed or traced: only an established fault is judged. */
  established: boolean;
}

/** The trophy that answers the imposed hunt. */
export interface IslesHunterRedemptionTrophyV1 { kind: string; label: string; honor: number; atSeconds: number }

/** A hunt of redemption under way: the honour asked of the prey, and the trophy once taken. */
export interface IslesHunterRedemptionV1 { minHonor: number; startedAtSeconds: number; trophy: IslesHunterRedemptionTrophyV1 | null }

/** What the profile keeps of the hunter's standing. */
export interface IslesHunterBadBloodStateV1 {
  status: "clan" | "bad-blood";
  /** Faults counted since the last redemption. */
  count: number;
  /** Blames received for each offence since the last redemption. */
  blames: Record<string, number>;
  record: IslesHunterFaultRecordV1[];
  /** Redemptions granted so far. */
  redemptions: number;
  redemption: IslesHunterRedemptionV1 | null;
  declaredAtSeconds: number | null;
  /** Game second from which the bounty on his head can be paid again. */
  bountyReadyAtSeconds: number;
  /** Game second of the next Enforcer, once drawn. */
  enforcerAtSeconds: number | null;
}

/** The judgement of one offence. `honor` and `reputationLevels` are what the profile must take (see `applyIslesHunterVerdictV1`). */
export interface IslesHunterVerdictV1 {
  kind: string; gravity: IslesHunterFaultGravityV1; established: boolean; honor: number; reputationLevels: number; counted: number;
  /** The hunter has just been declared Bad Blood of the Isles. */
  declared: boolean;
  /** The hunt of redemption under way is lost by this fault. */
  redemptionFailed: boolean;
  message: string;
  /** Step of the graduated offence (1 for the first), when the offence has a `ladder`; absent otherwise. */
  ladderStep?: number;
}

/** What the status changes in play. */
export interface IslesHunterBadBloodEffectsV1 {
  marked: boolean; mark: string | null; markLabel: string | null; honorGainFactor: number; altarContracts: boolean; reputationRewards: boolean;
  groupHunts: boolean; pvpTarget: boolean;
}

const GRAVITIES: readonly IslesHunterFaultGravityV1[] = ["loss", "blame", "judgement", "exile"];
const finite = (value: unknown, fallback = 0) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
const whole = (value: unknown, max: number) => Math.min(max, Math.max(0, Math.floor(finite(value))));
const between = (range: [number, number], random: () => number) => range[0] + (range[1] - range[0]) * Math.min(1, Math.max(0, random()));

/** A hunter of the clan, without fault. */
export function createIslesHunterBadBloodV1(): IslesHunterBadBloodStateV1 {
  return {status: "clan", count: 0, blames: {}, record: [], redemptions: 0, redemption: null, declaredAtSeconds: null, bountyReadyAtSeconds: 0, enforcerAtSeconds: null};
}

/** Reads any stored value (missing, older, damaged) into a valid standing; never throws. A profile written before this
 * module has none: the hunter starts in the clan, whatever faults the old profile counted (no status is given backwards). */
export function normalizeIslesHunterBadBloodV1(raw: unknown, rules: IslesHunterBadBloodRulesV1): IslesHunterBadBloodStateV1 {
  const base = createIslesHunterBadBloodV1();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const value = raw as Record<string, unknown>;
  const text = (item: unknown, limit: number) => typeof item === "string" ? item.slice(0, limit) : "";
  const record: IslesHunterFaultRecordV1[] = [];
  if (Array.isArray(value.record)) for (const item of value.record.slice(-rules.recordLimit)) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Record<string, unknown>;
    if (typeof entry.kind !== "string" || !rules.faults[entry.kind] || !GRAVITIES.includes(entry.gravity as IslesHunterFaultGravityV1)) continue;
    record.push({kind: entry.kind, gravity: entry.gravity as IslesHunterFaultGravityV1, atSeconds: Math.max(0, finite(entry.atSeconds)), place: text(entry.place, 80),
      witnesses: whole(entry.witnesses, 99), traces: entry.traces === true, established: entry.established === true});
  }
  const blames: Record<string, number> = {};
  if (value.blames && typeof value.blames === "object" && !Array.isArray(value.blames)) {
    for (const [kind, amount] of Object.entries(value.blames as Record<string, unknown>)) if (rules.faults[kind] && whole(amount, 99) > 0) blames[kind] = whole(amount, 99);
  }
  const status = value.status === "bad-blood" ? "bad-blood" : "clan";
  let redemption: IslesHunterRedemptionV1 | null = null;
  if (status === "bad-blood" && value.redemption && typeof value.redemption === "object") {
    const hunt = value.redemption as Record<string, unknown>, trophy = hunt.trophy as Record<string, unknown> | null | undefined;
    redemption = {minHonor: Math.max(0, finite(hunt.minHonor)), startedAtSeconds: Math.max(0, finite(hunt.startedAtSeconds)),
      trophy: trophy && typeof trophy === "object" && typeof trophy.kind === "string" && typeof trophy.label === "string"
        ? {kind: trophy.kind.slice(0, 40), label: trophy.label.slice(0, 80), honor: Math.max(0, finite(trophy.honor)), atSeconds: Math.max(0, finite(trophy.atSeconds))} : null};
  }
  return {status, count: whole(value.count, 99), blames, record, redemptions: whole(value.redemptions, 999), redemption,
    declaredAtSeconds: status === "bad-blood" ? Math.max(0, finite(value.declaredAtSeconds)) : null,
    bountyReadyAtSeconds: Math.max(0, finite(value.bountyReadyAtSeconds)),
    enforcerAtSeconds: status === "bad-blood" && typeof value.enforcerAtSeconds === "number" && Number.isFinite(value.enforcerAtSeconds) ? Math.max(0, value.enforcerAtSeconds) : null};
}

/** Whether the hunter is a Bad Blood of the Isles. */
export function isIslesHunterBadBloodV1(state: IslesHunterBadBloodStateV1): boolean { return state.status === "bad-blood"; }

/** Writes an offence down and judges it. `witnesses`: living people or hunters who saw it; `traces`: something was left that
 * tells it (a body not cleaned, a weapon left): true when omitted, for a kill leaves a body. An offence nobody saw and nothing
 * tells is kept in the record, unestablished, and costs nothing. An unknown offence changes nothing.
 * A fault during a hunt of redemption loses that hunt. */
export function recordIslesHunterFaultV1(state: IslesHunterBadBloodStateV1, rules: IslesHunterBadBloodRulesV1,
  fault: {kind: string; atSeconds: number; place: string; witnesses: number; traces?: boolean}): {state: IslesHunterBadBloodStateV1; verdict: IslesHunterVerdictV1 | null} {
  const spec = rules.faults[fault.kind];
  if (!spec) return {state, verdict: null};
  const witnesses = whole(fault.witnesses, 99), traces = fault.traces !== false;
  const established = !rules.evidence.required || witnesses > 0 || traces;
  const blamed = state.blames[fault.kind] ?? 0;
  // A graduated offence (GD2): the step of its repetition; an unestablished one does not climb the ladder.
  const ladder = spec.ladder?.length ? spec.ladder : null;
  const step = ladder ? ladder[Math.min(blamed, ladder.length - 1)] : null;
  const gravity = step && rules.gravity[step.gravity] ? step.gravity
    : spec.gravity === "blame" && spec.repeatGravity && established && blamed + 1 >= rules.blameRepeatAt ? spec.repeatGravity : spec.gravity;
  const cost = rules.gravity[gravity];
  const entry: IslesHunterFaultRecordV1 = {kind: fault.kind, gravity, atSeconds: Math.max(0, finite(fault.atSeconds)), place: fault.place.slice(0, 80), witnesses, traces, established};
  const record = [...state.record, entry].slice(-rules.recordLimit);
  if (!established) {
    return {state: {...state, record}, verdict: {kind: fault.kind, gravity, established, honor: 0, reputationLevels: 0, counted: 0, declared: false, redemptionFailed: false,
      message: spec.label + " : ni témoin ni trace. Le clan ne peut rien établir, mais tu le sais."}};
  }
  const count = state.count + cost.counts;
  const wasBadBlood = state.status === "bad-blood";
  const becomes = !wasBadBlood && (cost.immediate || count >= rules.badBloodAt);
  const redemptionFailed = wasBadBlood && state.redemption !== null;
  // Declared by the last step of a ladder, the Enforcer is sent at once (after `enforcerAfterSeconds`), not at a drawn date.
  const sentAt = becomes && step && typeof step.enforcerAfterSeconds === "number" && Number.isFinite(step.enforcerAfterSeconds)
    ? entry.atSeconds + Math.max(0, step.enforcerAfterSeconds) : null;
  const next: IslesHunterBadBloodStateV1 = {...state, record, count,
    blames: spec.gravity === "blame" || ladder ? {...state.blames, [fault.kind]: blamed + 1} : state.blames,
    status: becomes ? "bad-blood" : state.status, declaredAtSeconds: becomes ? entry.atSeconds : state.declaredAtSeconds,
    redemption: redemptionFailed ? null : state.redemption, enforcerAtSeconds: becomes ? sentAt : state.enforcerAtSeconds};
  const lost = cost.reputationLevels > 0 ? ", réputation − " + cost.reputationLevels : "";
  const message = step && !redemptionFailed && (!wasBadBlood || becomes) ? spec.label + ". " + step.text
    + (cost.honor ? " Honneur " + cost.honor + lost + "." : lost ? " Réputation − " + cost.reputationLevels + "." : "")
    : becomes ? spec.label + ". " + rules.redemption.judge + " raye ton masque : tu es Bad Blood des Îles jusqu’à une chasse de rachat."
    : redemptionFailed ? spec.label + ". La chasse de rachat est perdue : il faudra se rendre de nouveau à l’autel."
      : spec.label + " : " + cost.label + ". Honneur " + cost.honor + lost + "."
        + (!wasBadBlood && cost.counts > 0 ? " Fautes : " + count + " sur " + rules.badBloodAt + "." : "");
  return {state: next, verdict: {kind: fault.kind, gravity, established, honor: cost.honor, reputationLevels: cost.reputationLevels, counted: cost.counts,
    declared: becomes, redemptionFailed, message, ...(ladder ? {ladderStep: Math.min(blamed, ladder.length - 1) + 1} : {})}};
}

/** Applies a verdict to the three numbers the profile keeps (`honor`, `reputationPenalty`, `faults` of IslesProfileV1). */
export function applyIslesHunterVerdictV1<P extends {honor: number; reputationPenalty: number; faults: number}>(profile: P, rules: IslesHunterBadBloodRulesV1, verdict: IslesHunterVerdictV1): P {
  if (!verdict.established) return profile;
  return {...profile, honor: Math.max(0, profile.honor + verdict.honor),
    reputationPenalty: Math.min(rules.maxReputationPenalty, profile.reputationPenalty + verdict.reputationLevels), faults: profile.faults + (verdict.counted > 0 ? 1 : 0)};
}

/** What the status changes: the mark all can see, honour no longer gained in the clan, the altar closed, and the hunt open on him. */
export function islesHunterBadBloodEffectsV1(state: IslesHunterBadBloodStateV1, rules: IslesHunterBadBloodRulesV1): IslesHunterBadBloodEffectsV1 {
  if (state.status !== "bad-blood") return {marked: false, mark: null, markLabel: null, honorGainFactor: 1, altarContracts: true, reputationRewards: true, groupHunts: true, pvpTarget: false};
  const e = rules.effects;
  return {marked: true, mark: e.mark, markLabel: e.markLabel, honorGainFactor: e.honorGainFactor, altarContracts: e.altarContracts, reputationRewards: e.reputationRewards,
    groupHunts: e.groupHunts, pvpTarget: e.pvpTarget};
}

/** Honour a kill or a contract gives the hunter in his present standing (a loss is never softened). */
export function islesHunterHonorGainV1(state: IslesHunterBadBloodStateV1, rules: IslesHunterBadBloodRulesV1, honor: number): number {
  return honor <= 0 ? honor : Math.round(honor * islesHunterBadBloodEffectsV1(state, rules).honorGainFactor);
}

/** The Bad Blood was brought down by hunters of the clan. The bounty is paid once per `cooldownSeconds`: the one who felled him
 * keeps `killerShare`, the companions within `rangeMeters` share the rest equally (alone, the killer keeps all).
 * Returns the honour of each hunter (empty when no bounty is due) and the state with the next date of the bounty. */
export function fellIslesHunterBadBloodV1(state: IslesHunterBadBloodStateV1, rules: IslesHunterBadBloodRulesV1,
  input: {atSeconds: number; killerId: string; companions: {id: string; distance: number}[]}): {state: IslesHunterBadBloodStateV1; honor: Record<string, number>} {
  if (state.status !== "bad-blood" || input.atSeconds < state.bountyReadyAtSeconds) return {state, honor: {}};
  const bounty = rules.effects.bounty;
  const near = input.companions.filter(item => item.id !== input.killerId && item.distance <= bounty.rangeMeters);
  const honor: Record<string, number> = {};
  const share = near.length ? Math.floor(bounty.honor * (1 - bounty.killerShare) / near.length) : 0;
  for (const companion of near) honor[companion.id] = share;
  honor[input.killerId] = bounty.honor - share * near.length;
  return {state: {...state, bountyReadyAtSeconds: input.atSeconds + bounty.cooldownSeconds}, honor};
}

/** Whether an Enforcer of the clan comes for the Bad Blood at this step. `calm`: the hunter is at a lair, inside, or dead; no
 * Enforcer comes then, nor during a hunt of redemption (he surrendered to the judge). The first delay and the following
 * ones are drawn with `random` between the two bounds of the data. */
export function stepIslesHunterEnforcerV1(state: IslesHunterBadBloodStateV1, rules: IslesHunterBadBloodRulesV1,
  input: {worldSeconds: number; calm: boolean; random: () => number}): {state: IslesHunterBadBloodStateV1; spawn: boolean} {
  if (state.status !== "bad-blood") return {state: state.enforcerAtSeconds === null ? state : {...state, enforcerAtSeconds: null}, spawn: false};
  const spec = rules.effects.enforcer;
  if (state.enforcerAtSeconds === null) return {state: {...state, enforcerAtSeconds: input.worldSeconds + between(spec.firstAfterSeconds, input.random)}, spawn: false};
  if (input.worldSeconds < state.enforcerAtSeconds || input.calm || state.redemption) return {state, spawn: false};
  return {state: {...state, enforcerAtSeconds: input.worldSeconds + between(spec.everySeconds, input.random)}, spawn: true};
}

/** Honour the trophy of the next hunt of redemption must be worth. */
export function islesHunterRedemptionMinHonorV1(state: IslesHunterBadBloodStateV1, rules: IslesHunterBadBloodRulesV1): number {
  const tiers = rules.redemption.trophyMinHonor;
  return tiers[Math.min(state.redemptions, tiers.length - 1)] ?? 0;
}

/** The Bad Blood surrenders at the altar of Verdant: weapons laid down before the judge, who names the hunt.
 * Refused when he is not a Bad Blood, not at the altar, hunted by the humans (alert above `maxAlert`), already on that hunt,
 * or out of redemptions. */
export function beginIslesHunterRedemptionV1(state: IslesHunterBadBloodStateV1, rules: IslesHunterBadBloodRulesV1,
  input: {atAltar: boolean; alert: number; atSeconds: number}): {state: IslesHunterBadBloodStateV1; accepted: boolean; message: string} {
  const r = rules.redemption, refuse = (message: string) => ({state, accepted: false, message});
  if (state.status !== "bad-blood") return refuse("Tu es du clan : il n’y a rien à racheter.");
  if (state.redemption) return refuse("La chasse de rachat est déjà nommée.");
  if (r.maxRedemptions !== null && state.redemptions >= r.maxRedemptions) return refuse(r.judge + " ne grave plus ton nom : l’exil est définitif.");
  if (!input.atAltar) return refuse("Rends-toi à l’autel de Verdant, devant " + r.judge + ".");
  if (input.alert > r.maxAlert) return refuse("Les humains te cherchent : perds l’alerte avant de te présenter à l’autel.");
  const minHonor = islesHunterRedemptionMinHonorV1(state, rules);
  return {state: {...state, redemption: {minHonor, startedAtSeconds: input.atSeconds, trophy: null}}, accepted: true,
    message: "Tu poses tes armes devant " + r.judge + ". Elle nomme la chasse : une proie digne (honneur " + minHonor + " au moins)"
      + (r.bladeOnly ? ", prise à la lame" : "") + ", et son trophée rendu à l’autel."};
}

/** A trophy taken during the hunt of redemption. It answers the hunt when it was taken after the surrender, is worth the honour
 * asked, and (when the data asks) was a kill by the blade. Only the first that answers is kept. */
export function noteIslesHunterRedemptionTrophyV1(state: IslesHunterBadBloodStateV1, rules: IslesHunterBadBloodRulesV1,
  trophy: {kind: string; label: string; honor: number; atSeconds: number; byBlade: boolean}): {state: IslesHunterBadBloodStateV1; answers: boolean; message: string | null} {
  const hunt = state.redemption;
  if (!hunt || hunt.trophy) return {state, answers: false, message: null};
  if (trophy.atSeconds < hunt.startedAtSeconds) return {state, answers: false, message: null};
  if (trophy.honor < hunt.minHonor) return {state, answers: false, message: "Cette proie ne suffit pas au rachat (honneur " + hunt.minHonor + " au moins)."};
  if (rules.redemption.bladeOnly && !trophy.byBlade) return {state, answers: false, message: "Le rachat demande une proie prise à la lame."};
  return {state: {...state, redemption: {...hunt, trophy: {kind: trophy.kind, label: trophy.label, honor: trophy.honor, atSeconds: trophy.atSeconds}}}, answers: true,
    message: "La proie du rachat est prise : " + trophy.label + ". Rapporte son trophée à l’autel de Verdant."};
}

/** The trophy of the redemption was lost (the hunter fell and nobody brought it back): the hunt goes on, another prey is needed. */
export function loseIslesHunterRedemptionTrophyV1(state: IslesHunterBadBloodStateV1): IslesHunterBadBloodStateV1 {
  return state.redemption?.trophy ? {...state, redemption: {...state.redemption, trophy: null}} : state;
}

/** The hunter brings the trophy back to the altar, alive: the judge takes it (it gives no honour and is not exposed), the mark
 * is lifted, the count of faults starts again and `restoresReputationLevels` levels come back.
 * `reputationLevels` is to be taken off `reputationPenalty`; `codex` and `achievement` are to be written to the profile. */
export function completeIslesHunterRedemptionV1(state: IslesHunterBadBloodStateV1, rules: IslesHunterBadBloodRulesV1, input: {atAltar: boolean; alert: number}):
  {state: IslesHunterBadBloodStateV1; redeemed: boolean; reputationLevels: number; codex: string | null; achievement: string | null; message: string} {
  const r = rules.redemption, refuse = (message: string) => ({state, redeemed: false, reputationLevels: 0, codex: null, achievement: null, message});
  if (state.status !== "bad-blood" || !state.redemption) return refuse("Aucune chasse de rachat n’est nommée.");
  if (!state.redemption.trophy) return refuse("La proie du rachat n’est pas encore prise.");
  if (!input.atAltar) return refuse("Rapporte le trophée à l’autel de Verdant.");
  if (input.alert > r.maxAlert) return refuse("Les humains te cherchent : perds l’alerte avant de revenir à l’autel.");
  return {state: {...state, status: "clan", count: 0, blames: {}, redemptions: state.redemptions + 1, redemption: null, declaredAtSeconds: null, enforcerAtSeconds: null},
    redeemed: true, reputationLevels: r.restoresReputationLevels, codex: r.codex, achievement: r.achievement,
    message: r.judge + " prend le trophée et grave par-dessus la rayure de ton masque. Tu chasses de nouveau pour le clan."};
}

/** The Enforcer as a boss of islesBossV1: his health, his phases, every attack at his `damage`; no trophy (one does not take
 * the skull of a brother of the clan). Without phases in the data, a single phase of plasma and blades. */
export function islesHunterEnforcerBossV1(rules: IslesHunterBadBloodRulesV1): IslesBossDefV1 {
  const spec = rules.effects.enforcer;
  const phases: IslesHunterEnforcerPhaseV1[] = spec.phases?.length ? spec.phases : [{id: "traque", label: spec.label, until: {}, sight: {range: 70, cloakedRange: 24, cloakedMovingRange: 36},
    speed: 4.5, keepRange: 12, damageTaken: {blade: 1, plasma: 1}, attacks: [{id: "plasma", label: "canon plasma", range: 50, cadence: 2.4, accuracy: 0.5, cloakedFactor: 0.7, movingFactor: 0.7}]}];
  return {id: ISLES_HUNTER_ENFORCER_BOSS_V1, label: spec.label, mission: "bad-blood", health: spec.health, leash: spec.leash ?? 320, parts: [],
    phases: phases.map(phase => ({...phase, attacks: phase.attacks.map(attack => ({...attack, damage: spec.damage}))})),
    defeat: {honor: 0, trophy: {kind: "none", label: "aucun trophée", honor: 0}, text: spec.defeatText ?? spec.label + " tombe."}};
}

/** The bosses with the Enforcer among them. */
export function islesHunterEnforcerBossRulesV1(bosses: IslesBossesRulesV1, rules: IslesHunterBadBloodRulesV1): IslesBossesRulesV1 {
  return {...bosses, bosses: {...bosses.bosses, [ISLES_HUNTER_ENFORCER_BOSS_V1]: islesHunterEnforcerBossV1(rules)}};
}

/** Where the Enforcer comes from: behind the hunter (opposite `facing`, radians, 0 towards +z), between the two distances of
 * the data, on the first ground `canStand` accepts among a fan of directions, nearer (three quarters, half) when none is;
 * null when no ground is. Deterministic for a `random`. */
export function islesHunterEnforcerSpawnPointV1(rules: IslesHunterBadBloodRulesV1, hunter: {x: number; z: number; facing: number}, random: () => number,
  canStand: (x: number, z: number) => boolean): {x: number; z: number} | null {
  const drawn = between(rules.effects.enforcer.spawnMeters ?? [45, 70], random);
  for (const meters of [drawn, drawn * 0.75, drawn * 0.5]) for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, Math.PI]) {
    const angle = hunter.facing + Math.PI + turn, x = hunter.x + Math.sin(angle) * meters, z = hunter.z + Math.cos(angle) * meters;
    if (canStand(x, z)) return {x, z};
  }
  return null;
}

/** Whether the Enforcer on the hunter's trail goes away: the hunter is no longer a Bad Blood, or is further than `loseMeters`. */
export function islesHunterEnforcerGoesV1(state: IslesHunterBadBloodStateV1, rules: IslesHunterBadBloodRulesV1, distance: number): boolean {
  return state.status !== "bad-blood" || distance > (rules.effects.enforcer.loseMeters ?? 360);
}

/** The Enforcer follows the trail of the Bad Blood he does not see (the engine of the bosses stands still then): a step of
 * `speed` metres a second towards the hunter, stopping at `keepRange`, only onto ground `canStand` accepts. He shoots only
 * once he sees him again. */
export function islesHunterEnforcerTrailV1(at: {x: number; z: number}, hunter: {x: number; z: number}, input: {speed: number; keepRange: number; dt: number},
  canStand: (x: number, z: number) => boolean): {x: number; z: number} {
  const dx = hunter.x - at.x, dz = hunter.z - at.z, distance = Math.hypot(dx, dz);
  const move = Math.min(Math.max(0, input.speed) * Math.max(0, input.dt), Math.max(0, distance - input.keepRange));
  if (move <= 0) return {x: at.x, z: at.z};
  const x = at.x + dx / distance * move, z = at.z + dz / distance * move;
  return canStand(x, z) ? {x, z} : {x: at.x, z: at.z};
}
