/**
 * The Isles V2 · the judgment of the clan, raised by the flag `tribunal` (the end « L'achever » of I-MP-08; decision of
 * 13 December 2026: « drapeau tribunal : jugement du clan »). Bible: docs/campagne/ISLES_FICHES_MISSIONS_20261122.md,
 * I-MP-08 (« le conseil juge le geste (blâme, épreuve de réparation ou exil) ») and docs/campagne/MODE_THE_ISLES_20261121.md,
 * section 14.2 (three grave faults make a Bad Blood of the Isles until a hunt of redemption). Data:
 * app/game/data/islesStoryV2.json, `tribunal`.
 *
 * The campaign has its own tribunal (app/game/systems/honorTribunalV147.ts), with its trial, its evidence and its save. The
 * Isles keep a session profile of their own, so this module is a smaller sibling: one case, one hearing at the altar of
 * Verdant, one of three sentences. The Bad Blood status is never given outright: it is the sentence of exile only.
 *
 * A state machine with an explicit table (ISLES_STORY_TRIBUNAL_TRANSITIONS_V2), driven by the abstract events of
 * islesStoryEventsV2 and by the game day. Pure and deterministic.
 */
import {islesStoryFindV2, type IslesStoryAnchorV2, type IslesStoryEventV2, type IslesStoryPatternV2} from "./islesStoryEventsV2";
import type {IslesStoryEffectsV2} from "./islesStoryAnnexesV2";

export type IslesStoryVerdictV2 = "blame" | "reparation" | "exile";

export interface IslesStoryTribunalRulesV2 {
  flag: string; altar: IslesStoryAnchorV2; hearingMeters: number;
  /** Game days the hunter has to come to the altar; later, the severity grows by `lateWeight`. */
  summonsDays: number; lateWeight: number;
  charge: string;
  /** Flags that weigh on the severity (negative: in favour of the hunter). */
  circumstances: {flag: string; weight: number; text: string}[];
  /** In order: the first verdict whose `maxSeverity` is not exceeded (null: no limit). */
  verdicts: {id: IslesStoryVerdictV2; maxSeverity: number | null}[];
  hearing: {speaker: string; text: string; seconds: number}[];
  blame: {honor: number; altarClosedDays: number; text: string};
  reparation: {honor: number; days: number; restoreReputation: number; prey: IslesStoryPatternV2; text: string; doneText: string; failedText: string};
  exile: {flag: string; redemption: string; redeemedFlag: string; text: string};
}

export type IslesStoryTribunalStatusV2 = "none" | "summoned" | "hearing" | "blamed" | "reparation" | "exiled" | "closed";

/** The transitions of a case. `closed` is final: a new `tribunal` flag is ignored once the case is closed. */
export const ISLES_STORY_TRIBUNAL_TRANSITIONS_V2: Readonly<Record<IslesStoryTribunalStatusV2, readonly IslesStoryTribunalStatusV2[]>> = {
  none: ["summoned"], summoned: ["hearing"], hearing: ["blamed", "reparation", "exiled"],
  blamed: ["closed"], reparation: ["closed", "exiled"], exiled: ["closed"], closed: [],
};

/** The case. Kept whole in the profile. `day` is the game day the status began; `seconds` the time spent in the hearing. */
export interface IslesStoryTribunalStateV2 { status: IslesStoryTribunalStatusV2; day: number; seconds: number; line: number; severity: number; verdict: IslesStoryVerdictV2 | null }

/** What the mode tells the tribunal: the game day, the grave faults of the profile (this one included), the flags of the world. */
export interface IslesStoryTribunalContextV2 { day: number; faults: number; flags: readonly string[] }

export type IslesStoryTribunalEventV2 =
  | {type: "summoned"; text: string}
  | {type: "hearingOpened"; charge: string}
  | {type: "line"; speaker: string; text: string; seconds: number}
  | {type: "verdict"; verdict: IslesStoryVerdictV2; severity: number; text: string; circumstances: string[]}
  | {type: "effects"; effects: IslesStoryEffectsV2}
  | {type: "closed"; verdict: IslesStoryVerdictV2; text: string};

const STATUSES = Object.keys(ISLES_STORY_TRIBUNAL_TRANSITIONS_V2);

/** No case, or the one kept in a profile (anything that is not one gives none). Never throws. */
export function createIslesStoryTribunalV2(saved?: unknown): IslesStoryTribunalStateV2 {
  const value = saved && typeof saved === "object" && !Array.isArray(saved) ? saved as Record<string, unknown> : {};
  const whole = (item: unknown, max: number) => typeof item === "number" && Number.isFinite(item) ? Math.min(max, Math.max(0, Math.floor(item))) : 0;
  const status = typeof value.status === "string" && STATUSES.includes(value.status) ? value.status as IslesStoryTribunalStatusV2 : "none";
  const verdict = value.verdict === "blame" || value.verdict === "reparation" || value.verdict === "exile" ? value.verdict : null;
  // A hearing cut by the end of a session starts again from the summons.
  return {status: status === "hearing" ? "summoned" : status, day: whole(value.day, 1e7), seconds: 0, line: 0, severity: whole(value.severity, 99), verdict};
}

/** How grave the act is: the grave faults of the profile plus the weight of each circumstance (and of a late hearing), at least 1. */
export function islesStoryTribunalSeverityV2(rules: IslesStoryTribunalRulesV2, ctx: Pick<IslesStoryTribunalContextV2, "faults" | "flags">, late = false): number {
  const weight = rules.circumstances.reduce((sum, item) => sum + (ctx.flags.includes(item.flag) ? item.weight : 0), 0);
  return Math.max(1, Math.max(0, Math.floor(ctx.faults)) + weight + (late ? rules.lateWeight : 0));
}

/** The verdict of a severity: the first one of the data it does not exceed. */
export function islesStoryTribunalVerdictV2(rules: IslesStoryTribunalRulesV2, severity: number): IslesStoryVerdictV2 {
  return (rules.verdicts.find(item => item.maxSeverity === null || severity <= item.maxSeverity) ?? rules.verdicts[rules.verdicts.length - 1]).id;
}

/** While a case is open, the altar gives no contract. */
export function islesStoryTribunalAltarClosedV2(state: IslesStoryTribunalStateV2): boolean {
  return state.status !== "none" && state.status !== "closed";
}

/** Whether the hunter is a Bad Blood of the Isles by sentence of the clan. */
export function islesStoryTribunalExiledV2(state: IslesStoryTribunalStateV2): boolean {
  return state.status === "exiled";
}

/**
 * One step of the case. The flag opens it (summons); at the altar the hearing plays its lines, then the verdict falls:
 * blame (honour lost, the altar closed some days), ordeal of reparation (honour lost; a designated prey before a number of
 * days gives back a rank, else exile), or exile (Bad Blood of the Isles until the hunt of redemption is done). The `effects`
 * events are for the mode to apply.
 */
export function stepIslesStoryTribunalV2(rules: IslesStoryTribunalRulesV2, state: IslesStoryTribunalStateV2, ctx: IslesStoryTribunalContextV2,
  events: readonly IslesStoryEventV2[], dt: number): {state: IslesStoryTribunalStateV2; events: IslesStoryTribunalEventV2[]} {
  const out: IslesStoryTribunalEventV2[] = [];
  let s = {...state};
  const go = (status: IslesStoryTribunalStatusV2) => { s = {...s, status, day: ctx.day, seconds: 0, line: 0}; };
  const close = (text: string) => { out.push({type: "closed", verdict: s.verdict ?? "blame", text}); go("closed"); };
  const exile = (text: string) => {
    s.verdict = "exile"; go("exiled");
    out.push({type: "effects", effects: {flags: [rules.exile.flag]}});
    out.push({type: "verdict", verdict: "exile", severity: s.severity, text, circumstances: []});
  };
  switch (s.status) {
    case "none":
      if (ctx.flags.includes(rules.flag) || events.some(event => event.type === "flag" && event.flag === rules.flag)) {
        go("summoned");
        out.push({type: "summoned", text: "Le conseil vous attend à l'autel de Verdant. " + rules.charge});
      }
      break;
    case "summoned":
      if (islesStoryFindV2({type: "at", anchor: "tribunal-autel", withinMeters: rules.hearingMeters}, events)) {
        const late = ctx.day - s.day > rules.summonsDays;
        s.severity = islesStoryTribunalSeverityV2(rules, ctx, late);
        go("hearing");
        out.push({type: "hearingOpened", charge: rules.charge});
        if (rules.hearing[0]) out.push({type: "line", ...rules.hearing[0]});
      }
      break;
    case "hearing": {
      s.seconds += Math.max(0, dt);
      while (s.line < rules.hearing.length && s.seconds >= rules.hearing[s.line].seconds) {
        s.seconds -= rules.hearing[s.line].seconds; s.line += 1;
        if (rules.hearing[s.line]) out.push({type: "line", ...rules.hearing[s.line]});
      }
      if (s.line < rules.hearing.length) break;
      const verdict = islesStoryTribunalVerdictV2(rules, s.severity), circumstances = rules.circumstances.filter(item => ctx.flags.includes(item.flag)).map(item => item.text);
      if (verdict === "exile") { exile(rules.exile.text); break; }
      s.verdict = verdict; go(verdict === "blame" ? "blamed" : "reparation");
      out.push({type: "verdict", verdict, severity: s.severity, text: rules[verdict].text, circumstances});
      out.push({type: "effects", effects: {honor: rules[verdict].honor}});
      break;
    }
    case "blamed":
      if (ctx.day - s.day >= rules.blame.altarClosedDays) close("Le blâme est purgé. L'autel vous parle de nouveau.");
      break;
    case "reparation":
      if (islesStoryFindV2(rules.reparation.prey, events)) {
        out.push({type: "effects", effects: {reputation: rules.reparation.restoreReputation}});
        close(rules.reparation.doneText);
      } else if (ctx.day - s.day > rules.reparation.days) exile(rules.reparation.failedText);
      break;
    case "exiled":
      if (ctx.flags.includes(rules.exile.redeemedFlag) || events.some(event => event.type === "flag" && event.flag === rules.exile.redeemedFlag)) {
        close("La chasse de rachat est tenue. Le clan vous reprend.");
      }
      break;
    case "closed": break;
  }
  return {state: s, events: out};
}

/** The anchors the tribunal is played at, for islesStoryAtEventsV2: the altar, under the name `tribunal-autel`. */
export function islesStoryTribunalAnchorsV2(rules: IslesStoryTribunalRulesV2): Record<string, IslesStoryAnchorV2> {
  return {"tribunal-autel": rules.altar};
}
