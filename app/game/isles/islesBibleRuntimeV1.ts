/**
 * The Isles V1 · the systems of the Bible played in the free hunt of the archipelago (step B, 13 December 2026, story
 * ISLES-BIBLE-B). One runtime gathers the modules written in step A and is driven once per frame by the mode:
 * - the scenes I-SC (islesStoryScenesV2) and the side missions I-AN (islesStoryAnnexesV2), fed with the abstract events of
 *   islesStoryEventsV2 built here from what the world tells (where the hunter is, who fell, who was hurt, G pressed);
 * - the judgement of the clan (islesStoryTribunalV2) and the hunter's own standing, Bad Blood and redemption
 *   (islesHunterBadBloodStatusV1);
 * - the reputation rewards (islesHunterReputationV1), the season of the real date (islesSeasonsV1), the hunter's ship and
 *   its fast travel (islesHunterTravelV1) and the trophy room aboard (islesHunterTrophyRoomV1).
 *
 * The runtime never touches the world: it returns notes, effects (honour, reputation, alert, codex, trophies) and the people
 * of a side mission to place, and the mode applies them. Pure and deterministic: time, date and positions are given.
 */
import annexesJson from "../data/islesStoryAnnexesV2.json";
import badBloodJson from "../data/islesHunterBadBloodStatusV1.json";
import reputationJson from "../data/islesHunterReputationV1.json";
import scenesJson from "../data/islesStoryScenesV2.json";
import scenesFinJson from "../data/islesStoryScenesFinV1.json";
import siegeSceneJson from "../data/islesGrayhavenSiegeV1.json";
import siegeIronhookJson from "../data/islesSiegeIronhookV1.json";
import {islesGrayhavenSiegeBeatsV1, type IslesGrayhavenSiegeSceneRulesV1} from "./islesGrayhavenSiegeV1";
import type {IslesSiegeRulesV1} from "./islesSiegeIronhookV1";
import seasonsJson from "../data/islesSeasonsV1.json";
import storyJson from "../data/islesStoryV2.json";
import travelJson from "../data/islesHunterTravelV1.json";
import trophyRoomJson from "../data/islesHunterTrophyRoomV1.json";
import {normalizeIslesBibleSaveV1, type IslesBibleSaveV1} from "./islesBibleSaveV1";
import {beginIslesHunterRedemptionV1, completeIslesHunterRedemptionV1, createIslesHunterBadBloodV1, islesHunterBadBloodEffectsV1, islesHunterHonorGainV1,
  noteIslesHunterRedemptionTrophyV1, normalizeIslesHunterBadBloodV1, recordIslesHunterFaultV1, type IslesHunterBadBloodRulesV1, type IslesHunterBadBloodStateV1} from "./islesHunterBadBloodStatusV1";
import {advanceIslesHunterReputationV1, createIslesHunterReputationV1, grantIslesHunterSpecialV1, islesHunterLairTierV1, islesHunterTrophySlotsV1, normalizeIslesHunterReputationV1,
  type IslesHunterReputationRulesV1, type IslesHunterReputationSaveV1} from "./islesHunterReputationV1";
import {boardIslesHunterShipV1, callIslesHunterShipV1, createIslesHunterTravelV1, islesHunterTravelDestinationsV1, normalizeIslesHunterTravelV1, stepIslesHunterTravelV1,
  type IslesHunterLairV1, type IslesHunterTravelRulesV1, type IslesHunterTravelStateV1} from "./islesHunterTravelV1";
import {arrangeIslesHunterTrophiesV1, createIslesHunterTrophyRoomV1, islesHunterTrophyRoomLayoutV1, islesHunterTrophyRoomSlotsV1, islesHunterTrophyRoomViewV1, normalizeIslesHunterTrophyRoomV1,
  type IslesHunterTrophyRoomRulesV1, type IslesHunterTrophyRoomV1, type IslesHunterTrophyShownV1, type IslesHunterTrophySlotV1} from "./islesHunterTrophyRoomV1";
import type {IslesTrophyV1} from "./islesSaveV1";
import {islesSeasonDateLabelV1, islesSeasonHonorV1, islesSeasonKillV1, islesSeasonOpenedV1, islesSeasonProgressAtV1, type IslesSeasonNowV1, type IslesSeasonProgressV1,
  type IslesSeasonsRulesV1} from "./islesSeasonsV1";
import {createIslesStoryAnnexesStateV2, islesStoryAnnexCastV2, islesStoryAnnexOpenV2, islesStoryAnnexViewV2, islesStoryCastOfIdV2, stepIslesStoryAnnexesV2, type IslesStoryAnnexesRulesV2,
  type IslesStoryAnnexesStateV2, type IslesStoryEffectsV2} from "./islesStoryAnnexesV2";
import {islesStoryAnchorPointV2, islesStoryAtEventsV2, type IslesStoryAnchorV2, type IslesStoryEventV2} from "./islesStoryEventsV2";
import {createIslesStoryScenesStateV2, islesStorySceneViewV2, stepIslesStoryScenesV2, type IslesStorySceneV2, type IslesStoryScenesRulesV2, type IslesStoryScenesStateV2} from "./islesStoryScenesV2";
import {createIslesStoryTribunalV2, islesStoryTribunalAltarClosedV2, islesStoryTribunalAnchorsV2, stepIslesStoryTribunalV2, type IslesStoryTribunalRulesV2,
  type IslesStoryTribunalStateV2} from "./islesStoryTribunalV2";

/** Every rule the runtime reads, from the data files of the Bible. */
/** The scenes with the beats of a scene that names another file (`beatsFrom`) read from it: I-SC-12 has one source, the
 * scene of the siege (islesGrayhavenSiegeV1.json), played as for one hunter, with Vash'Tar's mark when `flags` hold it. */
export function islesBibleScenesV1(scenes: IslesStoryScenesRulesV2, flags: readonly string[] = [], hunters = 1): IslesStoryScenesRulesV2 {
  const siege = siegeSceneJson as unknown as IslesGrayhavenSiegeSceneRulesV1, ironhook = siegeIronhookJson as unknown as IslesSiegeRulesV1;
  return {...scenes, scenes: scenes.scenes.map(scene => (scene as {beatsFrom?: string}).beatsFrom === "islesGrayhavenSiegeV1.json"
    ? {...scene, beats: islesGrayhavenSiegeBeatsV1(siege, ironhook, hunters, flags) as IslesStorySceneV2["beats"]} : scene)};
}

export const ISLES_BIBLE_RULES_V1 = {
  // The thirteen scenes of the Bible, then the final scene of the campaign (I-SC-14, Story ISLES-LOT-S), kept in its own file.
  scenes: islesBibleScenesV1({...(scenesJson as unknown as IslesStoryScenesRulesV2),
    scenes: [...(scenesJson as unknown as IslesStoryScenesRulesV2).scenes, ...(scenesFinJson as unknown as IslesStoryScenesRulesV2).scenes]}),
  annexes: annexesJson as unknown as IslesStoryAnnexesRulesV2,
  tribunal: storyJson.tribunal as unknown as IslesStoryTribunalRulesV2,
  badBlood: badBloodJson as unknown as IslesHunterBadBloodRulesV1,
  reputation: reputationJson as unknown as IslesHunterReputationRulesV1,
  travel: travelJson as unknown as IslesHunterTravelRulesV1,
  trophyRoom: trophyRoomJson as unknown as IslesHunterTrophyRoomRulesV1,
  seasons: seasonsJson as unknown as IslesSeasonsRulesV1,
};
const R = ISLES_BIBLE_RULES_V1;

/** Every anchor of the scenes, of the side missions and of the tribunal (one name space). */
export const ISLES_BIBLE_ANCHORS_V1: Record<string, IslesStoryAnchorV2> = {...R.scenes.anchors, ...R.annexes.anchors, ...islesStoryTribunalAnchorsV2(R.tribunal)};

/** What the runtime keeps in a session (the session part is dropped when saved). */
export interface IslesBibleRuntimeV1 {
  scenes: IslesStoryScenesStateV2;
  annexes: IslesStoryAnnexesStateV2;
  tribunal: IslesStoryTribunalStateV2;
  badBlood: IslesHunterBadBloodStateV1;
  reputation: IslesHunterReputationSaveV1;
  trophyRoom: IslesHunterTrophyRoomV1;
  travel: IslesHunterTravelStateV1;
  season: IslesSeasonProgressV1 | null;
  cosmetics: string[];
  honored: string[];
  /** Parts of the sub-document this runtime does not play itself (Grayhaven, cordon, bounties, survivor): kept as they were. */
  kept: IslesBibleSaveV1;
  session: {
    started: boolean;
    /** Seconds spent on the island of each side mission opened by the radio, until its radio speaks. */
    radio: Record<string, number>;
    /** The choice a side mission waits for. */
    choice: {annex: string; title: string; options: {id: string; label: string; available: boolean}[]} | null;
    /** Ids of the people of side missions already placed. */
    placed: string[];
    alert: number;
    /** The island already refused by the cordon this session. */
    refused: string | null;
  };
}

/** One person, animal or thing the world must place for a side mission. */
export interface IslesBibleSpawnV1 { id: string; annex: string; tag: string; kind: "person" | "animal" | "prop" | "vehicle"; type: string; x: number; z: number }

/** A kill the world tells the runtime about. */
export interface IslesBibleKillV1 {
  id: string; kind: "person" | "animal";
  /** People type or species. */
  type: string; x: number; z: number; blade: boolean; armed: boolean; honor: number; label: string; fault: boolean; seen: boolean; legendary?: string;
  /** ISLES-LOT-AB: the beast the main mission under way asks for (its legendary, its prey): told to the side missions. */
  missionTarget?: boolean;
}

/** What the mode tells the runtime each frame. */
export interface IslesBibleStepInputV1 {
  dt: number;
  /** Real date (milliseconds since 1970): the seasons follow it. */
  nowMs: number;
  /** Game seconds of the world clock, and the game day. */
  worldSeconds: number; day: number; hour: number;
  hunter: {x: number; z: number};
  zoneAt: (zoneId: string) => {x: number; z: number} | null;
  placeAt?: (placeId: string, u: number, v: number) => {x: number; z: number} | null;
  inside: string | null;
  island: string | null;
  night: boolean; weather: string | null;
  /** Reputation level (1 to 10) and grave faults of the profile. */
  reputation: number; faults: number;
  missionsDone: Record<string, "done">;
  alert: number;
  /** Island closed by the cordon of ARGOS under the hunter, or null. */
  closedIsland?: string | null;
  /** The people of side missions still in the world. */
  cast?: {id: string; x: number; z: number; dead: boolean; fleeing: boolean}[];
  kills?: IslesBibleKillV1[];
  /** A non-combatant was wounded by the hunter. */
  civilHurt?: boolean;
  /** Faults of the code done this frame, with their witnesses (islesHunterBadBloodStatusV1 kinds). */
  faultsDone?: {kind: string; witnesses: number; place: string}[];
  /** G pressed (not used by another system). */
  interact?: boolean;
  /** A scene line skipped by the player. */
  skip?: boolean;
  /** A choice made for the side mission that waits for one. */
  choice?: {annex: string; choice: string} | null;
  /** Other events of the world (missions, the choice over Hale, flags, the siege). */
  events?: IslesStoryEventV2[];
  /** Lot AF: radio topics the world reports itself, with how many reports were told so far (islesBoucherV1). The timer of
   * the island radio leaves these topics alone: an open side mission of the island hears each report it still lacks, once. */
  radioReports?: Record<string, number>;
}

/** What the mode applies after a step. */
export interface IslesBibleEffectsV1 {
  honor: number;
  /** Levels of reputation: negative lost, positive given back. */
  reputation: number;
  faults: number;
  /** Marks of alert added (negative: taken off), and the level it is raised to at least. */
  alert: number; alertAtLeast: number;
  codex: string[]; honored: string[];
  trophies: {kind: string; label: string; honor: number}[];
  /** The ship arrived at a lair: set the hunter there. */
  arrived: IslesHunterLairV1 | null;
  /** Rewards of the side missions (Bible I-AN): fragments of the altar and components gained, lairs opened (ids of
   * islesHunterTravelV1.json), trials unlocked, and the islands whose map a mission revealed. The mode hands them to
   * applyIslesSuiteRewardV1 (islesBibleSuiteRewardsV1). */
  fragments: number; components: number; lairs: string[]; trials: string[]; revealMap: string[];
}

/** What plays on screen. */
export interface IslesBibleViewV1 {
  scene: {id: string; title: string; speaker: string | null; text: string; wait: boolean; progress: number} | null;
  annexes: {id: string; title: string; text: string; progress: string; objective: string; kept: boolean}[];
  choice: IslesBibleRuntimeV1["session"]["choice"];
  tribunal: string | null;
  standing: {badBlood: boolean; label: string; count: number; max: number; redemption: string | null;
    /** The graduated offences of a hunter still of the clan (lot I): the blame received and what the next repetition costs; null when none. */
    blame?: string | null};
  season: {title: string; place: string; event: string; dates: string; honor: number; done: number; total: number} | null;
  ship: {phase: IslesHunterTravelStateV1["phase"]; seconds: number; pad: {x: number; z: number} | null; to: string | null};
}

/** Builds the runtime from what the profile kept (absent: a hunter who never met the Bible). */
export function createIslesBibleRuntimeV1(saved?: IslesBibleSaveV1 | null): IslesBibleRuntimeV1 {
  const s = normalizeIslesBibleSaveV1(saved ?? null) ?? {};
  const {scenes, annexes, tribunal, badBlood, reputation, trophyRoom, travel, season, cosmetics, honored, ...kept} = s;
  return {
    scenes: createIslesStoryScenesStateV2(scenes), annexes: createIslesStoryAnnexesStateV2(annexes), tribunal: createIslesStoryTribunalV2(tribunal),
    badBlood: badBlood ? normalizeIslesHunterBadBloodV1(badBlood, R.badBlood) : createIslesHunterBadBloodV1(),
    reputation: reputation ? normalizeIslesHunterReputationV1(reputation, R.reputation) : createIslesHunterReputationV1(),
    trophyRoom: trophyRoom ? normalizeIslesHunterTrophyRoomV1(trophyRoom) : createIslesHunterTrophyRoomV1(),
    travel: travel ? normalizeIslesHunterTravelV1(travel) : createIslesHunterTravelV1(),
    season: season ?? null, cosmetics: cosmetics ?? [], honored: honored ?? [], kept,
    session: {started: false, radio: {}, choice: null, placed: [], alert: 0, refused: null},
  };
}

/** What the profile keeps of the runtime (`bibleV1`), or null when nothing differs from a fresh hunter. */
export function islesBibleRuntimeSaveV1(rt: IslesBibleRuntimeV1): IslesBibleSaveV1 | null {
  return normalizeIslesBibleSaveV1({
    ...rt.kept,
    scenes: {done: rt.scenes.done, flags: rt.scenes.flags, missionsDone: rt.scenes.missionsDone},
    annexes: {done: rt.annexes.done, triggers: rt.annexes.triggers, flags: rt.annexes.flags},
    tribunal: rt.tribunal, badBlood: rt.badBlood, reputation: rt.reputation, trophyRoom: rt.trophyRoom, travel: rt.travel,
    ...(rt.season ? {season: rt.season} : {}), cosmetics: rt.cosmetics, honored: rt.honored,
  });
}

/** Every flag the story knows (scenes and side missions). */
export function islesBibleFlagsV1(rt: IslesBibleRuntimeV1): string[] {
  return [...new Set([...rt.scenes.flags, ...rt.annexes.flags])];
}

/** Honour a gain gives in the hunter's present standing (a Bad Blood earns less for the clan). */
export function islesBibleHonorGainV1(rt: IslesBibleRuntimeV1, honor: number): number {
  return islesHunterHonorGainV1(rt.badBlood, R.badBlood, honor);
}

/** Whether the altar of Verdant gives contracts: closed while the clan judges the hunter, and to a Bad Blood. */
export function islesBibleAltarOpenV1(rt: IslesBibleRuntimeV1): boolean {
  return !islesStoryTribunalAltarClosedV2(rt.tribunal) && islesHunterBadBloodEffectsV1(rt.badBlood, R.badBlood).altarContracts;
}

/** The highest alert an island allows now (an Honoured sheriff keeps Dustwater at one mark), or null. */
export function islesBibleAlertCeilingV1(rt: IslesBibleRuntimeV1, island: string | null): number | null {
  if (!island) return null;
  const flags = islesBibleFlagsV1(rt);
  let ceiling: number | null = null;
  const visit = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === "object") for (const [key, item] of Object.entries(value)) {
      if (key === "alertCeiling" && item && typeof item === "object") {
        const c = item as {island: string; level: number; while: string};
        if (c.island === island && flags.includes(c.while)) ceiling = ceiling === null ? c.level : Math.min(ceiling, c.level);
      } else visit(item);
    }
  };
  visit(R.annexes.annexes);
  return ceiling;
}

const ALTAR_ANCHOR = "autel";
/** Reach of a hand on the altar (metres), as the scene that waits for it asks to stand within 20 m (Story ISLES-LOT-S). */
const ALTAR_INTERACT_METERS = 20;
const RADIO_SECONDS = 40;
const CAST_NEAR_METERS = 300;
const CAST_RING = 7;

function emptyEffects(): IslesBibleEffectsV1 {
  return {honor: 0, reputation: 0, faults: 0, alert: 0, alertAtLeast: 0, codex: [], honored: [], trophies: [], arrived: null,
    fragments: 0, components: 0, lairs: [], trials: [], revealMap: []};
}

/** Adds effects; `island` is the island of the side mission that gave them (where `revealMap` reveals the map). */
function addEffects(into: IslesBibleEffectsV1, e: IslesStoryEffectsV2, island?: string | null) {
  into.fragments += Math.max(0, e.fragments ?? 0);
  into.components += Math.max(0, e.components ?? 0);
  if (e.lair && !into.lairs.includes(e.lair)) into.lairs.push(e.lair);
  if (e.trial && !into.trials.includes(e.trial)) into.trials.push(e.trial);
  if (e.revealMap && island && !into.revealMap.includes(island)) into.revealMap.push(island);
  into.honor += e.honor ?? 0;
  into.reputation += e.reputation ?? 0;
  if (e.fault) into.faults += 1;
  into.alert += e.alert ?? 0;
  into.alertAtLeast = Math.max(into.alertAtLeast, e.alertAtLeast ?? 0);
  for (const entry of e.codex ?? []) if (!into.codex.includes(entry)) into.codex.push(entry);
  for (const id of e.honored ?? []) if (!into.honored.includes(id)) into.honored.push(id);
  into.trophies.push(...(e.trophies ?? []));
}

/** The point of a cast member around its anchor: a small ring, the same for the same index. */
export function islesBibleCastPointV1(anchor: {x: number; z: number}, n: number): {x: number; z: number} {
  if (n === 0) return anchor;
  const angle = n * 2.399963;
  return {x: anchor.x + Math.cos(angle) * CAST_RING * Math.sqrt(n), z: anchor.z + Math.sin(angle) * CAST_RING * Math.sqrt(n)};
}

/**
 * The abstract events of a frame, from what the world told: the anchors (`at`), the people of the side missions (`near`,
 * `escaped`), the kills (`killed`, named by the tag of a cast when the body was one, or when its type matches a cast of a
 * side mission under way near its anchor), a wounded civilian (`hurt`), G near a thing of a cast (`interact`, `destroyed`),
 * the radio of an island (`radio`), the alert, the cordon, the first session.
 */
export function islesBibleWorldEventsV1(rt: IslesBibleRuntimeV1, input: IslesBibleStepInputV1): {events: IslesStoryEventV2[]; radio: Record<string, number>} {
  const events: IslesStoryEventV2[] = [...(input.events ?? [])];
  const where = {hunter: input.hunter, zoneAt: input.zoneAt, placeAt: input.placeAt, inside: input.inside, night: input.night, weather: input.weather};
  events.push(...islesStoryAtEventsV2(ISLES_BIBLE_ANCHORS_V1, where));
  const point = (anchorId: string) => { const anchor = ISLES_BIBLE_ANCHORS_V1[anchorId]; return anchor ? islesStoryAnchorPointV2(anchor, where) : null; };
  for (const person of input.cast ?? []) {
    const of = islesStoryCastOfIdV2(person.id);
    if (!of || person.dead) continue;
    events.push({type: "near", tag: of.tag, annex: of.annex, meters: Math.hypot(person.x - input.hunter.x, person.z - input.hunter.z)});
    if (person.fleeing && Math.hypot(person.x - input.hunter.x, person.z - input.hunter.z) > 120) events.push({type: "escaped", tag: of.tag, annex: of.annex});
  }
  for (const kill of input.kills ?? []) {
    const of = islesStoryCastOfIdV2(kill.id);
    const base = {type: "killed", kind: kill.kind, by: "hunter", weapon: kill.blade ? "blade" : "plasma", armed: kill.armed, ...(kill.missionTarget ? {missionTarget: true} : {})};
    if (of) { events.push({...base, tag: of.tag, annex: of.annex}); continue; }
    let tagged = false;
    for (const annexId of Object.keys(rt.annexes.active)) for (const cast of R.annexes.annexes.find(item => item.id === annexId)?.cast ?? []) {
      if (tagged || cast.character || cast.kind !== kill.kind || cast.type !== kill.type) continue;
      const at = point(cast.anchor);
      if (at && Math.hypot(at.x - kill.x, at.z - kill.z) <= CAST_NEAR_METERS) { events.push({...base, tag: cast.tag, annex: annexId}); tagged = true; }
    }
    if (!tagged) events.push(base);
  }
  // G within reach of the altar: the scenes that wait for a hand on it (I-SC-11, I-SC-14) hear `interact` with the tag `autel`.
  if (input.interact) { const altarAt = point(ALTAR_ANCHOR);
    if (altarAt && Math.hypot(altarAt.x - input.hunter.x, altarAt.z - input.hunter.z) <= ALTAR_INTERACT_METERS) events.push({type: "interact", tag: ALTAR_ANCHOR}); }
  if (input.civilHurt) events.push({type: "hurt", role: "civil"});
  if (input.interact) for (const annexId of Object.keys(rt.annexes.active)) for (const cast of R.annexes.annexes.find(item => item.id === annexId)?.cast ?? []) {
    if (cast.kind !== "prop" && cast.kind !== "vehicle") continue;
    const at = point(cast.anchor);
    if (at && Math.hypot(at.x - input.hunter.x, at.z - input.hunter.z) <= 25) {
      events.push({type: "interact", tag: cast.tag, annex: annexId}, {type: "destroyed", tag: cast.tag, annex: annexId});
    }
  }
  const radio = {...rt.session.radio};
  for (const annex of R.annexes.annexes) {
    const topic = annex.trigger.until.type === "radio" ? annex.trigger.until.topic : undefined;
    if (typeof topic !== "string" || annex.island !== input.island || rt.annexes.done[annex.id] || rt.annexes.active[annex.id]) continue;
    const told = input.radioReports?.[topic];
    if (told !== undefined) {
      if (!islesStoryAnnexOpenV2(annex, rt.annexes, {reputation: input.reputation, missionsDone: input.missionsDone})) continue;
      for (let owed = Math.min(told, annex.trigger.count ?? 1) - (rt.annexes.triggers[annex.id] ?? 0); owed > 0; owed--) events.push({type: "radio", topic});
      continue;
    }
    const before = radio[annex.id] ?? 0, after = before + Math.max(0, input.dt);
    radio[annex.id] = after;
    if (before < RADIO_SECONDS && after >= RADIO_SECONDS) events.push({type: "radio", topic});
  }
  if (input.alert !== rt.session.alert) events.push({type: "alert", level: input.alert});
  if (!rt.session.started) events.push({type: "session", first: !rt.scenes.done.includes("I-SC-01")});
  if (input.closedIsland && input.closedIsland !== rt.session.refused) events.push({type: "cordon", status: "refused", island: input.closedIsland});
  if (input.skip) events.push({type: "skip"});
  if (input.choice) events.push({type: "choice", annex: input.choice.annex, choice: input.choice.choice});
  return {events, radio};
}

/** The trophies of the room, by the reputation level of the hunter (arranged by the hunter, or by honour when he never did). */
export function islesBibleTrophyRoomV1(rt: IslesBibleRuntimeV1, trophies: readonly IslesTrophyV1[], level: number, dayOf: (seconds: number) => number):
  {slots: IslesHunterTrophySlotV1[]; shown: IslesHunterTrophyShownV1[]; size: {length: number; width: number}} {
  const count = islesHunterTrophyRoomSlotsV1(R.trophyRoom, islesHunterTrophySlotsV1(R.reputation, level));
  // A room never arranged by hand shows the best trophies, the named ones on the pedestals.
  const room = Object.keys(rt.trophyRoom.placed).length ? rt.trophyRoom : arrangeIslesHunterTrophiesV1(R.trophyRoom, trophies, count);
  return {slots: islesHunterTrophyRoomLayoutV1(R.trophyRoom, count), shown: islesHunterTrophyRoomViewV1(room, R.trophyRoom, trophies, count, dayOf),
    size: {length: R.trophyRoom.room.lengthMeters, width: R.trophyRoom.room.widthMeters}};
}

/** The lairs the ship may fly to, among those discovered. */
export function islesBibleShipDestinationsV1(discovered: readonly string[]): IslesHunterLairV1[] {
  return islesHunterTravelDestinationsV1(R.travel, discovered);
}

/** The lair of the ship data whose zone the hunter stands in (within `radius` metres of its centre), to discover it. */
export function islesBibleLairAtV1(at: {x: number; z: number}, zoneAt: (zoneId: string) => {x: number; z: number} | null, radius: number): IslesHunterLairV1 | null {
  for (const lair of R.travel.lairs) {
    const centre = zoneAt(lair.zone);
    if (centre && Math.hypot(centre.x - at.x, centre.z - at.z) <= radius) return lair;
  }
  return null;
}

/** The hunter calls his ship where he stands. */
export function islesBibleCallShipV1(rt: IslesBibleRuntimeV1, context: {worldSeconds: number; x: number; z: number; island: string | null; openSky: boolean; alert: number; busy: boolean; level: number},
  discovered: readonly string[]): {runtime: IslesBibleRuntimeV1; message: string} {
  const lairTier = islesHunterLairTierV1(R.reputation, context.level);
  const called = callIslesHunterShipV1(rt.travel, R.travel, {timeSeconds: context.worldSeconds, x: context.x, z: context.z, island: context.island, openSky: context.openSky,
    alert: context.alert, busy: context.busy, lairTier}, discovered);
  return {runtime: called.accepted ? {...rt, travel: called.state} : rt, message: called.message};
}

/** The hunter boards his landed ship for a discovered lair. */
export function islesBibleBoardShipV1(rt: IslesBibleRuntimeV1, input: {worldSeconds: number; x: number; z: number; to: string; discovered: readonly string[];
  zoneAt: (zoneId: string) => {x: number; z: number} | null}): {runtime: IslesBibleRuntimeV1; message: string} {
  const lair = R.travel.lairs.find(item => item.id === input.to), centre = lair ? input.zoneAt(lair.zone) : null;
  const km = centre ? Math.hypot(centre.x - input.x, centre.z - input.z) / 1000 : 0;
  const boarded = boardIslesHunterShipV1(rt.travel, R.travel, {timeSeconds: input.worldSeconds, x: input.x, z: input.z, to: input.to, km, discovered: input.discovered});
  return {runtime: boarded.accepted ? {...rt, travel: boarded.state} : rt, message: boarded.message};
}

/**
 * One frame of the Bible. Order: the events of the frame; the season of the real date (its opening is a scene); the scenes;
 * the side missions (their people to place, their choices, their effects); the tribunal; the hunter's faults and his hunt of
 * redemption (G at the altar); the reputation rewards; the kills of the season; the ship. Returns the new runtime, what to
 * apply, what to place, the notes for the log and the view.
 */
export function stepIslesBibleRuntimeV1(rt: IslesBibleRuntimeV1, input: IslesBibleStepInputV1):
  {runtime: IslesBibleRuntimeV1; effects: IslesBibleEffectsV1; spawns: IslesBibleSpawnV1[]; notes: string[]} {
  const notes: string[] = [], effects = emptyEffects(), spawns: IslesBibleSpawnV1[] = [];
  const {events, radio} = islesBibleWorldEventsV1(rt, input);
  let season = rt.season, seasonNow: IslesSeasonNowV1 | null = null;
  {
    const at = islesSeasonProgressAtV1(season, R.seasons, input.nowMs);
    seasonNow = at.now; season = at.progress;
    if (!season.opened) { events.push({type: "season", season: at.now.season.id}); season = islesSeasonOpenedV1(season); notes.push("Saison : " + at.now.season.title + " (" + at.now.season.place + ")."); }
  }
  const session = {...rt.session, started: true, radio, alert: input.alert, refused: input.closedIsland ?? rt.session.refused};

  // Scenes.
  const scened = stepIslesStoryScenesV2(R.scenes, rt.scenes, events, input.dt);
  let scenes = scened.state;
  for (const event of scened.events) {
    if (event.type === "sceneStarted") notes.push("Scène " + event.scene + " · " + event.title);
    else if (event.type === "sceneEnded") for (const entry of event.codex) if (!effects.codex.includes(entry)) effects.codex.push(entry);
  }

  // Side missions: the flags of the scenes count for them too.
  const annexEvents = [...events, ...scenes.flags.filter(flag => !rt.annexes.flags.includes(flag)).map(flag => ({type: "flag", flag}))];
  const stepped = stepIslesStoryAnnexesV2(R.annexes, rt.annexes, {reputation: input.reputation, missionsDone: input.missionsDone}, annexEvents, input.dt);
  const annexes = stepped.state;
  const placed = [...session.placed];
  const where = {zoneAt: input.zoneAt, placeAt: input.placeAt};
  for (const event of stepped.events) {
    const title = R.annexes.annexes.find(item => item.id === event.annex)?.title ?? event.annex;
    if (event.type === "started") {
      notes.push("Mission annexe · " + event.text);
      for (const cast of islesStoryAnnexCastV2(R.annexes, event.annex)) {
        const anchor = ISLES_BIBLE_ANCHORS_V1[cast.anchor], at = anchor ? islesStoryAnchorPointV2(anchor, where) : null;
        if (!at || placed.includes(cast.id)) continue;
        const n = Number(cast.id.split(":")[3]) || 0;
        spawns.push({id: cast.id, annex: event.annex, tag: cast.tag, kind: cast.kind, type: cast.type, ...islesBibleCastPointV1(at, n)});
        placed.push(cast.id);
      }
    } else if (event.type === "step") notes.push(title + " · " + event.text);
    else if (event.type === "highlight" || event.type === "objectiveLost" || event.type === "failed") notes.push(title + " · " + event.text);
    else if (event.type === "choiceAwaited") session.choice = {annex: event.annex, title, options: event.options};
    else if (event.type === "chosen") { session.choice = null; if (event.text) notes.push(title + " · " + event.text); }
    else if (event.type === "effects") addEffects(effects, event.effects, R.annexes.annexes.find(item => item.id === event.annex)?.island ?? null);
    else if (event.type === "done") { if (session.choice?.annex === event.annex) session.choice = null; notes.push("Mission annexe accomplie : " + title + (event.kept ? " (objectif tenu)" : "") + "."); }
  }
  if (session.choice && !annexes.active[session.choice.annex]) session.choice = null;
  // The flags raised by the side missions are the scenes' too.
  scenes = {...scenes, flags: [...new Set([...scenes.flags, ...annexes.flags])]};
  const flags = [...new Set([...scenes.flags, ...annexes.flags])];

  // The judgement of the clan.
  const judged = stepIslesStoryTribunalV2(R.tribunal, rt.tribunal, {day: input.day, faults: input.faults, flags}, events, input.dt);
  let badBlood = rt.badBlood;
  for (const event of judged.events) {
    if (event.type === "summoned" || event.type === "closed") notes.push("Jugement du clan · " + event.text);
    else if (event.type === "hearingOpened") notes.push("Jugement du clan · " + event.charge);
    else if (event.type === "line") notes.push(event.speaker + " : « " + event.text + " »");
    else if (event.type === "verdict") {
      notes.push("Verdict : " + event.text + (event.circumstances.length ? " (" + event.circumstances.join(" ") + ")" : ""));
      if (event.verdict === "exile" && badBlood.status !== "bad-blood") badBlood = {...badBlood, status: "bad-blood", declaredAtSeconds: input.worldSeconds, enforcerAtSeconds: null};
    } else if (event.type === "effects") addEffects(effects, event.effects);
  }

  // The hunter's own faults: an established one counts towards the status (the profile already paid its honour).
  for (const fault of input.faultsDone ?? []) {
    const recorded = recordIslesHunterFaultV1(badBlood, R.badBlood, {kind: fault.kind, atSeconds: input.worldSeconds, place: fault.place, witnesses: fault.witnesses});
    badBlood = recorded.state;
    if (recorded.verdict) notes.push(recorded.verdict.message);
    // A graduated offence (GD2, lot I): the profile paid the loss of honour at the blow; the blame and the exile that follow
    // cost what their gravity says, here.
    const v = recorded.verdict;
    if (v && v.established && v.ladderStep !== undefined) {
      effects.honor += v.honor; effects.reputation -= v.reputationLevels; effects.faults += v.counted > 0 ? 1 : 0;
    }
  }
  const altar = ISLES_BIBLE_ANCHORS_V1[ALTAR_ANCHOR], altarAt = altar ? islesStoryAnchorPointV2(altar, where) : null;
  const atAltar = !input.inside && !!altarAt && Math.hypot(altarAt.x - input.hunter.x, altarAt.z - input.hunter.z) <= R.tribunal.hearingMeters;
  for (const kill of input.kills ?? []) {
    if (kill.fault || !badBlood.redemption) continue;
    const noted = noteIslesHunterRedemptionTrophyV1(badBlood, R.badBlood, {kind: kill.type, label: kill.label, honor: kill.honor, atSeconds: input.worldSeconds, byBlade: kill.blade});
    badBlood = noted.state;
    if (noted.message) notes.push(noted.message);
  }
  let reputation = rt.reputation, cosmetics = rt.cosmetics;
  if (input.interact && atAltar && badBlood.status === "bad-blood") {
    if (!badBlood.redemption) {
      const begun = beginIslesHunterRedemptionV1(badBlood, R.badBlood, {atAltar, alert: input.alert, atSeconds: input.worldSeconds});
      badBlood = begun.state; notes.push(begun.message);
    } else {
      const done = completeIslesHunterRedemptionV1(badBlood, R.badBlood, {atAltar, alert: input.alert});
      badBlood = done.state; notes.push(done.message);
      if (done.redeemed) {
        effects.reputation += done.reputationLevels;
        if (done.codex && !effects.codex.includes(done.codex)) effects.codex.push(done.codex);
        const special = grantIslesHunterSpecialV1(R.reputation, reputation, "redemption");
        reputation = special.save;
        for (const item of special.unlocked) { notes.push("Gagné : " + item.label + "."); cosmetics = [...new Set([...cosmetics, item.id])]; }
        // The clan takes the hunter back: an exile of the tribunal is closed.
        events.push({type: "flag", flag: R.tribunal.exile.redeemedFlag});
        scenes = {...scenes, flags: [...new Set([...scenes.flags, R.tribunal.exile.redeemedFlag])]};
      }
    }
  }
  let tribunal = judged.state;
  if (tribunal.status === "exiled" && badBlood.status === "clan" && rt.badBlood.status === "bad-blood") {
    const closed = stepIslesStoryTribunalV2(R.tribunal, tribunal, {day: input.day, faults: input.faults, flags: [...flags, R.tribunal.exile.redeemedFlag]}, [], 0);
    tribunal = closed.state;
    for (const event of closed.events) if (event.type === "closed") notes.push("Jugement du clan · " + event.text);
  }

  // Reputation rewards.
  const advanced = advanceIslesHunterReputationV1(R.reputation, reputation, {level: input.reputation, badBlood: badBlood.status === "bad-blood"});
  reputation = advanced.save; notes.push(...advanced.messages);
  if (advanced.unlocked.length) cosmetics = [...new Set([...cosmetics, ...advanced.unlocked.map(item => item.id)])];

  // The season: kills of its contracts, and the honour gained.
  if (season && seasonNow) {
    for (const kill of input.kills ?? []) {
      if (kill.fault) continue;
      const counted = islesSeasonKillV1(season, R.seasons, seasonNow.season, {target: kill.type, legendary: kill.legendary, island: input.island ?? "", blade: kill.blade,
        night: input.night, dawnDusk: (input.hour >= 5 && input.hour < 7) || (input.hour >= 18 && input.hour < 20), seen: kill.seen}, flags);
      season = counted.progress;
      for (const contract of counted.completed) notes.push("Contrat de saison rempli : " + contract.text + " (honneur de saison + " + contract.reward + ").");
    }
  }

  // The ship.
  const flown = stepIslesHunterTravelV1(rt.travel, R.travel, {timeSeconds: input.worldSeconds, alert: input.alert});
  for (const event of flown.events) {
    if (event.type === "landed") notes.push("Le vaisseau est posé : Y pour monter à bord.");
    else if (event.type === "left") notes.push(event.why === "alert" ? "Le vaisseau repart : les humains te cherchent." : "Le vaisseau a attendu et repart.");
    else if (event.type === "arrived") { effects.arrived = event.lair; notes.push("Arrivée : " + event.lair.name + "."); }
  }
  const honored = [...new Set([...rt.honored, ...effects.honored])];
  return {runtime: {...rt, scenes, annexes, tribunal, badBlood, reputation, cosmetics, honored, season, travel: flown.state, session: {...session, placed}},
    effects, spawns, notes};
}

/** Honour of the season after a gain or a loss of honour in the world. */
export function islesBibleSeasonHonorV1(rt: IslesBibleRuntimeV1, amount: number): IslesBibleRuntimeV1 {
  return rt.season && amount ? {...rt, season: islesSeasonHonorV1(rt.season, R.seasons, amount)} : rt;
}

/** The rung a hunter of the clan stands on, for each graduated offence he has done (GD2, lot I): « Blâmé par le clan » once a
 * step `blame` is reached, else the loss of honour; with what the next repetition would bring. Null when he stands on none. */
export function islesBibleLadderStandingV1(state: IslesHunterBadBloodStateV1): string | null {
  const lines: string[] = [];
  for (const [kind, done] of Object.entries(state.blames)) {
    const spec = R.badBlood.faults[kind], ladder = spec?.ladder;
    if (!ladder?.length || done <= 0) continue;
    const reached = ladder[Math.min(done, ladder.length) - 1], next = done < ladder.length ? ladder[done] : null;
    const head = reached.gravity === "blame" ? "Blâmé par le clan" : reached.gravity === "loss" ? "Honneur entamé" : R.badBlood.gravity[reached.gravity]?.label ?? reached.gravity;
    lines.push(head + " (" + spec.label.toLowerCase() + " : " + done + "/" + ladder.length + ")"
      + (next ? " · la prochaine fois : " + (next.gravity === "exile" ? "Bad Blood et Enforcer" : R.badBlood.gravity[next.gravity]?.label ?? next.gravity) : ""));
  }
  return lines.length ? lines.join(" · ") : null;
}

/** What plays on screen now. */
export function islesBibleViewV1(rt: IslesBibleRuntimeV1, input: {nowMs: number; worldSeconds: number}): IslesBibleViewV1 {
  const sceneView = islesStorySceneViewV2(R.scenes, rt.scenes);
  const scene = sceneView ? {id: sceneView.scene, title: sceneView.title, speaker: sceneView.beat.kind === "line" ? sceneView.beat.speaker : null, text: sceneView.beat.text,
    wait: sceneView.beat.kind === "await", progress: sceneView.progress} : null;
  const annexes = Object.keys(rt.annexes.active).flatMap(id => { const view = islesStoryAnnexViewV2(R.annexes, rt.annexes, id); return view ? [{id, ...view}] : []; });
  const t = rt.tribunal;
  const tribunal = t.status === "summoned" ? "Convoqué à l’autel de Verdant (" + R.tribunal.charge + ")" : t.status === "hearing" ? "Audience à l’autel"
    : t.status === "blamed" ? "Blâmé : l’autel est fermé " + R.tribunal.blame.altarClosedDays + (R.tribunal.blame.altarClosedDays > 1 ? " jours" : " jour") : t.status === "reparation" ? "Épreuve de réparation en cours"
      : t.status === "exiled" ? "Exilé par le clan" : null;
  const b = rt.badBlood, effects = islesHunterBadBloodEffectsV1(b, R.badBlood);
  const redemption = b.redemption ? (b.redemption.trophy ? "Rapporte " + b.redemption.trophy.label + " à l’autel (G)." : "Chasse de rachat : une proie d’honneur " + b.redemption.minHonor + " au moins, à la lame.")
    : b.status === "bad-blood" ? "Pose tes armes à l’autel de Verdant (G) pour demander la chasse de rachat." : null;
  const standing = {badBlood: effects.marked, label: effects.marked ? effects.markLabel ?? "Bad Blood" : "Du clan", count: b.count, max: R.badBlood.badBloodAt, redemption,
    blame: effects.marked ? null : islesBibleLadderStandingV1(b)};
  let season: IslesBibleViewV1["season"] = null;
  if (rt.season) {
    const now = islesSeasonProgressAtV1(rt.season, R.seasons, input.nowMs).now;
    season = {title: now.season.title, place: now.season.place, event: now.season.worldEvent, dates: islesSeasonDateLabelV1(now.startsAt) + " – " + islesSeasonDateLabelV1(now.endsAt),
      honor: rt.season.honor, done: rt.season.done.length, total: now.season.contracts.length};
  }
  const tr = rt.travel;
  return {scene, annexes, choice: rt.session.choice, tribunal, standing, season,
    ship: {phase: tr.phase, seconds: Math.max(0, tr.untilSeconds - input.worldSeconds), pad: tr.pad, to: tr.to}};
}
