/**
 * The Isles V1 · what the profile keeps of the systems of the Bible (step B, 13 December 2026): the season under way, the
 * hunter's standing (Bad Blood, redemption), his reputation rewards, his trophy room, his ship, the scenes I-SC and the side
 * missions I-AN, the tribunal, the campaign of Grayhaven with its gauge of contamination and the sabotages of its cordon, the
 * heads of the bounties already paid, and the survivor's level of the reverse hunt.
 *
 * One optional sub-document of the profile (`bibleV1`): a profile written before it has none and reads as before. Every part
 * is read by the normaliser of its own module, so a damaged part gives the fresh state of that part and never throws.
 * Pure: no storage, no clock.
 */
import badBloodJson from "../data/islesHunterBadBloodStatusV1.json";
import reputationJson from "../data/islesHunterReputationV1.json";
import {createIslesGrayhavenV1, type IslesGrayhavenItemV1, type IslesGrayhavenStateV1} from "./islesGrayhavenCampaignV1";
import {createIslesGrayhavenContaminationV1, type IslesGrayhavenContaminationStateV1} from "./islesGrayhavenContaminationV1";
import {createIslesHunterBadBloodV1, normalizeIslesHunterBadBloodV1, type IslesHunterBadBloodRulesV1, type IslesHunterBadBloodStateV1} from "./islesHunterBadBloodStatusV1";
import {createIslesHunterReputationV1, normalizeIslesHunterReputationV1, type IslesHunterReputationRulesV1, type IslesHunterReputationSaveV1} from "./islesHunterReputationV1";
import {createIslesHunterTravelV1, normalizeIslesHunterTravelV1, type IslesHunterTravelStateV1} from "./islesHunterTravelV1";
import {createIslesHunterTrophyRoomV1, normalizeIslesHunterTrophyRoomV1, type IslesHunterTrophyRoomV1} from "./islesHunterTrophyRoomV1";
import {parseIslesSeasonProgressV1, type IslesSeasonProgressV1} from "./islesSeasonsV1";
import {createIslesStoryAnnexesStateV2, islesStoryAnnexesSaveV2, type IslesStoryAnnexesStateV2} from "./islesStoryAnnexesV2";
import {createIslesStoryScenesStateV2, islesStoryScenesSaveV2} from "./islesStoryScenesV2";
import {survivorProfileV1, type SurvivorProfileV1} from "./islesSurvivorV1";
import {createIslesStoryTribunalV2, type IslesStoryTribunalStateV2} from "./islesStoryTribunalV2";

const BAD_BLOOD = badBloodJson as unknown as IslesHunterBadBloodRulesV1;
const REPUTATION = reputationJson as unknown as IslesHunterReputationRulesV1;

/** What is kept of the campaign of Grayhaven: a mission under way is not (it starts again from the altar). */
export type IslesGrayhavenSaveV1 = Pick<IslesGrayhavenStateV1, "done" | "routes" | "flags" | "items" | "traces" | "sentence"> & {phase: "idle" | "judgement" | "closed"};


/** The sub-document `bibleV1` of the profile. Every part is optional; a part left out is the fresh state of its module. */
export interface IslesBibleSaveV1 {
  season?: IslesSeasonProgressV1;
  /** Cosmetics of the past seasons, kept when a new season opens. */
  cosmetics?: string[];
  badBlood?: IslesHunterBadBloodStateV1;
  reputation?: IslesHunterReputationSaveV1;
  trophyRoom?: IslesHunterTrophyRoomV1;
  travel?: IslesHunterTravelStateV1;
  scenes?: {done: string[]; flags: string[]; missionsDone: string[]};
  annexes?: Pick<IslesStoryAnnexesStateV2, "done" | "triggers" | "flags">;
  tribunal?: IslesStoryTribunalStateV2;
  grayhaven?: IslesGrayhavenSaveV1;
  contamination?: {gauge: number; waterDay: number | null};
  /** Ids of the entries of the cordon of Grayhaven done (islesGrayhavenCordonV1). */
  cordonDone?: string[];
  /** Heads already paid for each bounty of the Bible (islesStoryHuntV2). */
  bountyClaims?: Record<string, number>;
  /** People made Honoured by a side mission: never a prey again. */
  honored?: string[];
  /** The survivor of the reverse hunt: experience, matches, escapes (islesSurvivorV1). */
  survivor?: SurvivorProfileV1;
}

const record = (raw: unknown): Record<string, unknown> | null => raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : null;
const texts = (raw: unknown, limit: number, maxLength = 40): string[] =>
  Array.isArray(raw) ? [...new Set(raw.filter((item): item is string => typeof item === "string" && item.length > 0 && item.length <= maxLength))].slice(0, limit) : [];
const whole = (raw: unknown, max: number): number => typeof raw === "number" && Number.isFinite(raw) ? Math.min(max, Math.max(0, Math.floor(raw))) : 0;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Reads what was kept of Grayhaven; anything else gives a campaign not begun. */
export function normalizeIslesGrayhavenSaveV1(raw: unknown): IslesGrayhavenSaveV1 {
  const value = record(raw) ?? {};
  const done: Record<string, "done"> = {}, routes: Record<string, string> = {};
  for (const [id, state] of Object.entries(record(value.done) ?? {}).slice(0, 20)) if (state === "done" && id.length <= 40) done[id] = "done";
  for (const [id, route] of Object.entries(record(value.routes) ?? {}).slice(0, 20)) if (typeof route === "string" && id.length <= 40 && route.length <= 40) routes[id] = route;
  const items: IslesGrayhavenItemV1[] = [];
  if (Array.isArray(value.items)) for (const entry of value.items.slice(0, 40)) {
    const item = record(entry);
    if (item && typeof item.id === "string" && typeof item.label === "string" && typeof item.kind === "string" && item.id.length <= 40 && item.label.length <= 80
      && item.kind.length <= 40 && !items.some(had => had.id === item.id)) items.push({id: item.id, label: item.label, kind: item.kind});
  }
  const traces = Array.isArray(value.traces) ? [...new Set(value.traces.filter((n): n is number => Number.isSafeInteger(n) && n >= 1 && n <= 99))].slice(0, 40) : [];
  const sentence = value.sentence === "erase" || value.sentence === "keep" ? value.sentence : null;
  const phase = value.phase === "closed" || value.phase === "judgement" ? value.phase : "idle";
  return {phase, done, routes, flags: texts(value.flags, 80), items, traces, sentence};
}

/** The campaign as the game runs it, from what was kept: nothing under way, the judgement to be opened again if it was. */
export function islesGrayhavenFromSaveV1(saved: IslesGrayhavenSaveV1 | undefined): IslesGrayhavenStateV1 {
  const base = createIslesGrayhavenV1();
  if (!saved) return base;
  return {...base, ...saved, phase: saved.phase, judgement: saved.phase === "judgement" ? {beat: -1, seconds: 0, awaiting: false} : null};
}

/** What to keep of a campaign: a mission under way or failed is dropped (phase idle). */
export function islesGrayhavenToSaveV1(state: IslesGrayhavenStateV1): IslesGrayhavenSaveV1 {
  return normalizeIslesGrayhavenSaveV1({...state, phase: state.phase === "closed" || state.phase === "judgement" ? state.phase : "idle"});
}

/** The gauge as the game runs it, from what was kept. */
export function islesContaminationFromSaveV1(saved: IslesBibleSaveV1["contamination"]): IslesGrayhavenContaminationStateV1 {
  return {...createIslesGrayhavenContaminationV1(), ...(saved ? {gauge: saved.gauge, waterDay: saved.waterDay} : {})};
}

/**
 * Reads any stored value into a valid sub-document, or null when nothing of it differs from a profile that never met the
 * systems of the Bible (so an old profile is written back as it was). Never throws.
 */
export function normalizeIslesBibleSaveV1(raw: unknown): IslesBibleSaveV1 | null {
  const value = record(raw);
  if (!value) return null;
  const out: IslesBibleSaveV1 = {};
  const season = parseIslesSeasonProgressV1(value.season);
  if (season && season.key.length <= 80) out.season = {...season, done: season.done.slice(0, 200), cosmetics: season.cosmetics.slice(0, 400)};
  const cosmetics = texts(value.cosmetics, 400, 80);
  if (cosmetics.length) out.cosmetics = cosmetics;
  if (value.badBlood !== undefined) {
    const badBlood = normalizeIslesHunterBadBloodV1(value.badBlood, BAD_BLOOD);
    if (!same(badBlood, createIslesHunterBadBloodV1())) out.badBlood = badBlood;
  }
  if (value.reputation !== undefined) {
    const reputation = normalizeIslesHunterReputationV1(value.reputation, REPUTATION);
    if (!same(reputation, createIslesHunterReputationV1())) out.reputation = reputation;
  }
  if (value.trophyRoom !== undefined) {
    const room = normalizeIslesHunterTrophyRoomV1(value.trophyRoom);
    if (!same(room, createIslesHunterTrophyRoomV1())) out.trophyRoom = room;
  }
  if (value.travel !== undefined) {
    const travel = normalizeIslesHunterTravelV1(value.travel);
    if (!same(travel, createIslesHunterTravelV1())) out.travel = travel;
  }
  if (value.scenes !== undefined) {
    const scenes = islesStoryScenesSaveV2(createIslesStoryScenesStateV2(value.scenes));
    if (scenes.done.length || scenes.flags.length || scenes.missionsDone.length) out.scenes = scenes;
  }
  if (value.annexes !== undefined) {
    const annexes = islesStoryAnnexesSaveV2(createIslesStoryAnnexesStateV2(value.annexes));
    if (Object.keys(annexes.done).length || Object.keys(annexes.triggers).length || annexes.flags.length) out.annexes = {done: annexes.done, triggers: annexes.triggers, flags: annexes.flags};
  }
  if (value.tribunal !== undefined) {
    const tribunal = createIslesStoryTribunalV2(value.tribunal);
    if (tribunal.status !== "none") out.tribunal = tribunal;
  }
  if (value.grayhaven !== undefined) {
    const grayhaven = normalizeIslesGrayhavenSaveV1(value.grayhaven);
    if (!same(grayhaven, normalizeIslesGrayhavenSaveV1(null))) out.grayhaven = grayhaven;
  }
  const contamination = record(value.contamination);
  if (contamination) {
    const gauge = typeof contamination.gauge === "number" && Number.isFinite(contamination.gauge) ? Math.min(1, Math.max(0, contamination.gauge)) : 0;
    const waterDay = Number.isSafeInteger(contamination.waterDay) && (contamination.waterDay as number) >= 0 ? contamination.waterDay as number : null;
    if (gauge > 0 || waterDay !== null) out.contamination = {gauge, waterDay};
  }
  const cordonDone = texts(value.cordonDone, 20);
  if (cordonDone.length) out.cordonDone = cordonDone;
  const claims: Record<string, number> = {};
  for (const [id, amount] of Object.entries(record(value.bountyClaims) ?? {}).slice(0, 60)) if (id.length <= 80 && whole(amount, 1000) > 0) claims[id] = whole(amount, 1000);
  if (Object.keys(claims).length) out.bountyClaims = claims;
  const honored = texts(value.honored, 60, 80);
  if (honored.length) out.honored = honored;
  if (record(value.survivor)) {
    const survivor = survivorProfileV1(value.survivor);
    if (survivor.xp || survivor.matches || survivor.escapes) out.survivor = survivor;
  }
  return Object.keys(out).length ? out : null;
}
