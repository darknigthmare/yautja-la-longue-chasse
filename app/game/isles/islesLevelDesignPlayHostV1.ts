/**
 * The Isles · lot AE, host of the level-design grid in play (islesLevelDesignPlayV1) for IslesModeV1.
 *
 * Reads the data files once, places the grid on the generated world, keeps the memory of the play (ambush, alarms rung)
 * and binds each effect to the system that carries it: the corridor of islesTraverseeV1 (sight, noise, pace), the alert
 * of islesPeopleV1 (islesPeopleTrespassV1), the perch of islesVerticaliteV1, the ship and lairs of islesHunterTravelV1.
 * The mode calls it at a few points only; everything else lives here and in the pure module.
 */
import gridJson from "../data/islesLevelDesignV1.json";
import playJson from "../data/islesLevelDesignPlayV1.json";
import playMapJson from "../data/islesLevelDesignPlayMapV1.json";
import archipelagoJson from "../data/islesArchipelagoV1.json";
import bibleWorldJson from "../data/islesBibleWorldV1.json";
import travelJson from "../data/islesHunterTravelV1.json";
import livingJson from "../data/islesLivingWorldV1.json";
import natureJson from "../data/islesTerrainNatureV1.json";
import verticaliteJson from "../data/islesVerticaliteV1.json";
import traverseeJson from "../data/islesTraverseeV1.json";
import missionsJson from "../data/islesMissionsV1.json";
import missionsIlesJson from "../data/islesMissionsIlesV1.json";
import interiorsJson from "../data/islesUndergroundInteriorsV1.json";
import cavesJson from "../data/islesUndergroundCavesV1.json";
import metroJson from "../data/islesUndergroundMetroV1.json";
import {islesLevelDesignIslandsV1, islesLevelDesignZonesV1, type IslesLevelDesignInputsV1, type IslesLevelDesignRulesV1} from "./islesLevelDesignV1";
import {createIslesLevelDesignPlayV1, islesLevelDesignPlayAlarmV1, islesLevelDesignPlayCouloirV1, islesLevelDesignPlayHereV1, islesLevelDesignPlayLineV1, islesLevelDesignPlayMarksV1,
  islesLevelDesignPlayPointsV1, islesLevelDesignPlayReadingV1, islesLevelDesignPlayShipKeyV1, islesLevelDesignPlayStrikeReadyV1, islesLevelDesignPlayStrikeV1, stepIslesLevelDesignPlayV1,
  type IslesLevelDesignPlayHereV1, type IslesLevelDesignPlayPointV1, type IslesLevelDesignPlayRulesV1, type IslesLevelDesignPlayShipV1, type IslesLevelDesignPlaySiteV1, type IslesLevelDesignPlayWorldV1} from "./islesLevelDesignPlayV1";
import {islesLevelDesignPlayMapGroundV1, islesLevelDesignPlayMapKnownV1, islesLevelDesignPlayMapLandV1, islesLevelDesignPlayMapReadV1, islesLevelDesignPlayMapV1,
  type IslesLevelDesignPlayMapGroundV1, type IslesLevelDesignPlayMapLandV1, type IslesLevelDesignPlayMapPlanV1, type IslesLevelDesignPlayMapRulesV1} from "./islesLevelDesignPlayMapV1";
import type {IslesArchipelagoWorldV1} from "./islesArchipelagoGenV1";
import {islesPeopleAlertV1, islesPeopleTrespassV1, type IslesPeopleRulesV1, type IslesPeopleStateV1} from "./islesPeopleV1";
import {islesVerticaliteNearV1, islesVerticalitePercheV1, type IslesVerticaliteV1} from "./islesVerticaliteV1";
import type {IslesTraverseeHereV1} from "./islesTraverseeV1";

/** The tunables of the play (islesLevelDesignPlayV1.json). */
export const ISLES_LEVEL_DESIGN_PLAY_RULES_V1 = playJson as unknown as IslesLevelDesignPlayRulesV1;
/** Lot AM: the tunables of the plan of the island in the map (islesLevelDesignPlayMapV1.json). */
export const ISLES_LEVEL_DESIGN_PLAY_MAP_RULES_V1 = playMapJson as unknown as IslesLevelDesignPlayMapRulesV1;
const GRID = gridJson as unknown as IslesLevelDesignRulesV1, VERTICALITE = verticaliteJson as unknown as IslesVerticaliteV1;
const TRAVEL = travelJson as unknown as IslesLevelDesignPlayWorldV1["travel"];

/** The inputs of the grid, each from its own data file (the same the tests of lot AC read). */
export function islesLevelDesignPlayInputsV1(): IslesLevelDesignInputsV1 {
  return {source: archipelagoJson, bible: bibleWorldJson, travel: travelJson, living: livingJson, nature: natureJson, verticalite: verticaliteJson, traversee: traverseeJson,
    missions: [missionsJson, missionsIlesJson], underground: [interiorsJson, cavesJson, metroJson]} as unknown as IslesLevelDesignInputsV1;
}

/**
 * ISLES-LOT-AP: the land of every zone whose grid is placed in play. The fifteen islands, then every other land a point of
 * the grid stands on (the islets lot AN adds to `points` through `ilots` of islesLevelDesignPlayV1.json), each with all
 * its zones (islesLevelDesignZonesV1). Before this lot the fifteen islands only were listed: on an islet the map had no
 * plan and no marks, though its perches were points of the grid. A land without any point keeps no plan.
 */
export function islesLevelDesignPlayLandOfZoneV1(inputs: IslesLevelDesignInputsV1, points: readonly Pick<IslesLevelDesignPlayPointV1, "island">[]): Map<string, string> {
  const lands = islesLevelDesignIslandsV1(inputs.source).map(island => island.id), out = new Map<string, string>();
  for (const point of points) if (!lands.includes(point.island)) lands.push(point.island);
  for (const land of lands) for (const zone of islesLevelDesignZonesV1(inputs, land)) if (!out.has(zone.id)) out.set(zone.id, land);
  return out;
}

/** ISLES-LOT-AP: the land under a point of the world: the land (`lands`, islesLevelDesignPlayLandOfZoneV1) of the zone whose
 * anchor is nearest. Null when that zone belongs to no land of the grid, or when the world has no anchor. */
export function islesLevelDesignPlayLandAtV1(sites: readonly IslesLevelDesignPlaySiteV1[], lands: ReadonlyMap<string, string>, x: number, z: number): string | null {
  let best = Infinity, zone: string | null = null;
  for (const site of sites) { const d = Math.hypot(site.x - x, site.z - z); if (d < best) { best = d; zone = site.id; } }
  return zone === null ? null : lands.get(zone) ?? null;
}

/** What the mode gives at each step. `heightAt` and `propAt` read a tile (tile coordinates). */
export interface IslesLevelDesignPlayHostStepV1 {
  actor: {x: number; y: number; z: number; grounded: boolean; swimming: boolean};
  seconds: number;
  /** Inside a place or underground. */
  inside: boolean; nuit: boolean;
  heightAt: (tx: number, tz: number) => number;
  propAt: ((tx: number, tz: number) => string | undefined) | null;
  /** The corridor the terrain gives here (islesTraverseeCouloirV1), or null. */
  couloir: IslesTraverseeHereV1 | null;
  /** Sabotages of the cordon already done. */
  sabotages?: readonly string[];
}

/** The host: see each method. */
export interface IslesLevelDesignPlayHostV1 {
  /** Every entry of the grid placed in the world. */
  points: readonly IslesLevelDesignPlayPointV1[];
  /** One step of the hunter: reads the grid where he stands and returns the corridor the senses and the pace must use. */
  step(input: IslesLevelDesignPlayHostStepV1): IslesTraverseeHereV1 | null;
  /** After the people's step: an alarm point rings when the hunter is seen within it. Returns the people (alert raised
   * through islesPeopleTrespassV1) and the line to log, if any. */
  alarm(people: IslesPeopleStateV1, rules: IslesPeopleRulesV1, seconds: number): {people: IslesPeopleStateV1; text: string | null};
  /** A blow lands on a person: damage factor and `unseen` of the first strike of an ambush (1 and undefined otherwise).
   * Lot AI, `perchoir.frappe.vueAuDepart`: with `victimId`, once the perch is left, the victim counts as seeing the hunter
   * only if it saw him at the last step he spent on the perch (a blade lands within the distance where everybody sees). */
  frappe(seconds: number, victimSeeing: boolean, byHunter: boolean, victimId?: string): {degats: number; unseen: true | undefined; text: string | null};
  /** Range of the Bio-mask reading of states (undefined: the ordinary one). */
  lecture(): number | undefined;
  /** The contextual line of the HUD, or null. Lot AK, `vaisseau`: the ship when the mode knows it, so that the extraction
   * line follows its phase (called, landed, flying) instead of offering the call again. */
  ligne(maskWorn: boolean, seconds: number, vaisseau?: Omit<IslesLevelDesignPlayShipV1, "aPorteeMetres">): string | null;
  /** Lot AK: what the ship key does now (islesLevelDesignPlayShipKeyV1): the command to push, or a line to log. */
  toucheVaisseau(vaisseau?: Omit<IslesLevelDesignPlayShipV1, "aPorteeMetres">): ReturnType<typeof islesLevelDesignPlayShipKeyV1>;
  /** Marks of the map for the island under the point. */
  marques(x: number, z: number): {x: number; z: number; label: string; tone: "site" | "lair"}[];
  /** Lot AM: the plan of the island under the hunter for the map (islesLevelDesignPlayMapV1): the marks he knows, laid out.
   * `maskWorn`: the worn Bio-mask reads the alarm it announces and the traversal he is on; they then stay on the plan
   * (`connaissance.memoire`). Null inside a place or underground, and away from every land of the grid (lot AP: the islets
   * whose grid is placed are such lands). The same object is returned
   * while nothing changed (island, readings, sabotages, night, hunter within `cadre.pasChasseurMetres`). ISLES-LOT-AS: on a small land
   * and with the world given, the frame holds the whole land (`terre`) and the plan carries its land and sea (`sol`). */
  carte(maskWorn: boolean): IslesLevelDesignPlayMapPlanV1 | null;
  /** What the grid reads here and the memory (QA and tests). */
  etat(): {here: IslesLevelDesignPlayHereV1; embuscade: string | null; alert: number};
}

/** Builds the host on the anchors of the generated world (`sites` of the archipelago). ISLES-LOT-AS: `monde`, the generated world, gives
 * the plan of a small land its whole extent and its coast (`cadre.terre` of islesLevelDesignPlayMapV1.json); without it, the plan of lot AQ. */
export function createIslesLevelDesignPlayHostV1(sites: readonly IslesLevelDesignPlaySiteV1[], monde?: Pick<IslesArchipelagoWorldV1, "placeAt">): IslesLevelDesignPlayHostV1 {
  const rules = ISLES_LEVEL_DESIGN_PLAY_RULES_V1, inputs = islesLevelDesignPlayInputsV1();
  const points = islesLevelDesignPlayPointsV1(rules, GRID, inputs, {sites, places: (bibleWorldJson as unknown as {zones: IslesLevelDesignPlayWorldV1["places"]}).zones, travel: TRAVEL});
  // ISLES-LOT-AP: the islets whose grid is placed (lot AN) are lands of the plan and of the marks like the fifteen islands.
  const islandOfZone = islesLevelDesignPlayLandOfZoneV1(inputs, points);
  const lairNames = new Map(TRAVEL.lairs.map(lair => [lair.id, lair.name]));
  const none: IslesLevelDesignPlayHereV1 = {perchoir: null, traversee: null, alarme: null, extraction: null};
  let state = createIslesLevelDesignPlayV1(), here = none, alert = 0, at = {x: 0, z: 0};
  /** Lot AI: the people who saw the hunter at the last step he spent on a perch (ids). */
  let seeingOnPerch = new Set<string>();
  let marksIsland: string | null | undefined, marks: ReturnType<typeof islesLevelDesignPlayMarksV1> = [];
  /** Lot AM: what the worn Bio-mask has read (ids of alarms and traversals), what silences an alarm now, and the last plan. */
  const mapRules = ISLES_LEVEL_DESIGN_PLAY_MAP_RULES_V1;
  let lues: ReadonlySet<string> = new Set<string>(), inside = false, nuit = false, sabotages: readonly string[] = [];
  let planKey = "", plan: IslesLevelDesignPlayMapPlanV1 | null = null;
  /** ISLES-LOT-AS: the extent of each land, read once in the world (null: a large land, framed as in lot AQ), and the last ground drawn. */
  const lands = new Map<string, IslesLevelDesignPlayMapLandV1 | null>();
  let groundKey = "", ground: IslesLevelDesignPlayMapGroundV1 | null = null;
  const landOf = (island: string, ancres: readonly IslesLevelDesignPlaySiteV1[]): IslesLevelDesignPlayMapLandV1 | null => {
    if (!monde || !mapRules.cadre.terre) return null;
    if (!lands.has(island)) lands.set(island, islesLevelDesignPlayMapLandV1(mapRules, ancres, (x, z) => monde.placeAt(x, z)?.islandId === island));
    return lands.get(island) ?? null;
  };
  const islandAt = (x: number, z: number): string | null => islesLevelDesignPlayLandAtV1(sites, islandOfZone, x, z);
  return {
    points,
    step(input) {
      const {actor, heightAt, propAt} = input;
      at = {x: actor.x, z: actor.z}; inside = input.inside; nuit = input.nuit; sabotages = input.sabotages ?? [];
      here = islesLevelDesignPlayHereV1(rules, GRID, points, {x: actor.x, y: actor.y, z: actor.z, grounded: actor.grounded, swimming: actor.swimming, sousTerre: input.inside, nuit: input.nuit,
        perche: !input.inside && islesVerticalitePercheV1(VERTICALITE, heightAt, actor).perche, heightAt, sabotages: input.sabotages ?? [],
        structureAt: propAt ? (x, z) => { const near = islesVerticaliteNearV1(VERTICALITE, propAt, heightAt, x, z);
          return near && Math.abs(near.top - actor.y) <= 0.6 ? {id: near.id, label: near.spec.label, hauteur: near.spec.hauteur} : null; } : undefined});
      state = stepIslesLevelDesignPlayV1(rules, state, here, input.seconds);
      return islesLevelDesignPlayCouloirV1(rules, input.couloir, here);
    },
    alarm(people, peopleRules, seconds) {
      alert = islesPeopleAlertV1(people).level;
      if (here.perchoir) seeingOnPerch = new Set(people.people.filter(person => !person.dead && person.seeing).map(person => person.id));
      if (!here.alarme?.dedans) return {people, text: null};
      const rung = islesLevelDesignPlayAlarmV1(rules, state, here, {seconds, detected: people.people.some(person => !person.dead && person.seeing), level: alert, max: peopleRules.alert.max});
      state = rung.state;
      if (rung.level === null) return {people, text: null};
      const raised = islesPeopleTrespassV1(people, peopleRules, rung.level, at.x, at.z);
      alert = islesPeopleAlertV1(raised).level;
      return {people: raised, text: rung.text};
    },
    frappe(seconds, victimSeeing, byHunter, victimId) {
      const seeing = rules.perchoir.frappe.vueAuDepart && victimId !== undefined && !here.perchoir && state.embuscade ? seeingOnPerch.has(victimId) : victimSeeing;
      const blow = islesLevelDesignPlayStrikeV1(rules, state, {seconds, victimSeeing: seeing, byHunter});
      state = blow.state;
      const perch = blow.perchoir ? points.find(point => point.id === blow.perchoir)?.label ?? null : null;
      return {degats: blow.degats, unseen: blow.unseen, text: blow.perchoir ? "Embuscade d’en haut" + (perch ? " · " + perch : "") : null};
    },
    lecture: () => islesLevelDesignPlayReadingV1(rules, here),
    ligne: (maskWorn, seconds, vaisseau) => islesLevelDesignPlayLineV1(rules, here, {maskWorn, alert, maxAlert: TRAVEL.call.maxAlert, strikeReady: islesLevelDesignPlayStrikeReadyV1(state, seconds),
      lairName: id => lairNames.get(id) ?? id, vaisseau: vaisseau && {...vaisseau, aPorteeMetres: TRAVEL.call.boardMeters}}),
    toucheVaisseau: vaisseau => islesLevelDesignPlayShipKeyV1(rules, vaisseau && {...vaisseau, aPorteeMetres: TRAVEL.call.boardMeters}),
    marques(x, z) {
      const island = islandAt(x, z);
      if (island !== marksIsland) { marksIsland = island; marks = islesLevelDesignPlayMarksV1(points, island); }
      return marks;
    },
    carte(maskWorn) {
      lues = islesLevelDesignPlayMapReadV1(mapRules, here, maskWorn, lues);
      if (inside) return null;
      const island = islandAt(at.x, at.z), pas = Math.max(0.5, mapRules.cadre.pasChasseurMetres);
      const key = [island, [...lues].join(","), sabotages.join(","), nuit, Math.round(at.x / pas), Math.round(at.z / pas)].join("|");
      if (key !== planKey) {
        planKey = key;
        const ancres = sites.filter(site => islandOfZone.get(site.id) === island), terre = island === null ? null : landOf(island, ancres);
        plan = islesLevelDesignPlayMapV1(mapRules, islesLevelDesignPlayMapKnownV1(mapRules, points, island, lues), {island, ancres, chasseur: at, sabotages, nuit, terre});
        // ISLES-LOT-AS: the land and sea of a framed land, sampled again only when its frame moves.
        if (plan?.terre && monde) {
          const frameKey = [plan.cadre.x, plan.cadre.z, plan.cadre.cote].join(",");
          if (frameKey !== groundKey) { groundKey = frameKey; ground = islesLevelDesignPlayMapGroundV1(mapRules, plan.cadre, (x, z) => monde.placeAt(x, z) !== null); }
          if (ground) plan = {...plan, sol: ground};
        }
      }
      return plan;
    },
    etat: () => ({here, embuscade: state.embuscade?.perchoir ?? null, alert}),
  };
}
