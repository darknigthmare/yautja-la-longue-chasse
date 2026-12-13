/** The Isles · the three maps of the Chasse inversée added on 13 December 2026 — Frost Isle (the station), Gull Pier (by
 * night) and Ashgrove (the ruins) — and what makes each island play differently (ISLES_FICHES_MISSIONS section 5).
 * app/game/data/islesReverseHuntV2Maps.json has the format of islesReverseHuntMapsV1.json, so the engine
 * (islesReverseHuntV1) plays the maps as they are. Each entry may add `hazards`: the cold of Frost Isle, the house of mirrors
 * of Gull Pier, the contamination of Ashgrove. They are stepped here, after the engine, on the same match state; the engine
 * is not changed. Pure and deterministic: no clock, no random draw. */
import {markerV1, tileCenterV1, type IslesMapV1} from "./islesMapV1";
import type {ReverseHuntStateV1} from "./islesReverseHuntV1";
import type {ReverseMapDefV1, ReverseMapsFileV1} from "./islesReverseHuntMapsV1";

/** Cold: a warmth gauge for every human and for the hunter, refilled near the heated places of the map. */
export interface ReverseColdRulesV2 {
  /** Marker listing the heated places. */
  marker: string;
  warmRadius: number; max: number; lossPerSecond: number;
  /** Factor on the loss in a blizzard (the fog of the match) and for the hunter. */
  blizzardFactor: number; hunterLossFactor: number;
  gainPerSecond: number;
  /** At zero warmth: health lost per second, never below the floor (the cold weakens, it does not kill). */
  damagePerSecond: number; floorHealth: number; hunterFloorHealth: number;
  /** A warning is given once when the gauge falls under this value. */
  warnBelow: number;
}

/** House of mirrors: inside the rectangle of the marker `zone` (two corners), the cloak hides nothing. */
export interface ReverseMirrorRulesV2 { zone: string; revealSeconds: number }

/** Contamination: an exposure gauge for everyone around the marker, falling again away from it. */
export interface ReverseContaminationRulesV2 {
  marker: string; radius: number; coreRadius: number; gainPerSecond: number; coreFactor: number; decayPerSecond: number; max: number;
  damageFrom: number; damagePerSecond: number; floorHealth: number; hunterFloorHealth: number;
}

/** What an island adds over the rules of the engine. */
export interface ReverseHazardRulesV2 { cold?: ReverseColdRulesV2; mirrors?: ReverseMirrorRulesV2; contamination?: ReverseContaminationRulesV2 }

/** One map of the chooser, with its hazards. */
export interface ReverseMapDefV2 extends ReverseMapDefV1 { hazards?: ReverseHazardRulesV2 }

/** Shape of islesReverseHuntV2Maps.json. */
export interface ReverseMapsFileV2 { version: number; source: string; order: string[]; maps: Record<string, ReverseMapDefV2> }

/** The chooser of all the maps: those of the first file, then the new ones (an id already present keeps its first entry).
 * The result has the shape the functions of islesReverseHuntMapsV1 read. Neither input is changed. */
export function reverseMapsWithV2(first: ReverseMapsFileV1, added: ReverseMapsFileV2): ReverseMapsFileV2 {
  const order = [...first.order, ...added.order.filter(id => !first.order.includes(id))];
  return {version: added.version, source: first.source + " ; " + added.source, order, maps: {...added.maps, ...first.maps}};
}

/** Hazards of a map; an empty object for a map that has none (every map of the first file). */
export function reverseMapHazardsV2(def: ReverseMapDefV1 | ReverseMapDefV2): ReverseHazardRulesV2 {
  return (def as ReverseMapDefV2).hazards ?? {};
}

/** Key of the hunter in the gauges; a human is under its own id. */
export const REVERSE_HAZARD_HUNTER_V2 = "yautja";

/** Gauges of a match. `warmth` exists on a cold map only, `exposure` on a contaminated one. */
export interface ReverseHazardStateV2 {
  warmth: Record<string, number>;
  exposure: Record<string, number>;
  /** Warnings already given, by `kind:id`. */
  warned: Record<string, boolean>;
  /** Whether the hunter stands in the house of mirrors now. */
  mirrored: boolean;
}

/** Something the player must be told: who, what, and the sentence written in the log of the match. */
export interface ReverseHazardEventV2 { kind: "cold" | "frozen" | "mirrors" | "contaminated"; id: string; text: string }

/** Gauges at the start of a match: everyone warm, no one exposed. */
export function createReverseHazardsV2(state: ReverseHuntStateV1, rules: ReverseHazardRulesV2): ReverseHazardStateV2 {
  const ids = [REVERSE_HAZARD_HUNTER_V2, ...state.humans.map(human => human.id)];
  return {
    warmth: rules.cold ? Object.fromEntries(ids.map(id => [id, rules.cold!.max])) : {},
    exposure: rules.contamination ? Object.fromEntries(ids.map(id => [id, 0])) : {},
    warned: {}, mirrored: false,
  };
}

const nearMarker = (map: IslesMapV1, name: string, at: {x: number; z: number}): number => {
  let best = Infinity;
  for (const [tx, tz] of map.markers[name] ?? []) { const p = tileCenterV1(map, tx, tz); best = Math.min(best, Math.hypot(p.x - at.x, p.z - at.z)); }
  return best;
};

/** Whether a point is inside the rectangle given by the two corners of a zone marker. */
export function reverseInZoneV2(map: IslesMapV1, zone: string, at: {x: number; z: number}): boolean {
  const corners = map.markers[zone];
  if (!corners || corners.length < 2) return false;
  const tx = Math.floor(at.x / map.tileMeters), tz = Math.floor(at.z / map.tileMeters);
  return tx >= Math.min(corners[0][0], corners[1][0]) && tx <= Math.max(corners[0][0], corners[1][0])
    && tz >= Math.min(corners[0][1], corners[1][1]) && tz <= Math.max(corners[0][1], corners[1][1]);
}

/** One step of the hazards of the island, to call after stepReverseHuntV1 with the same `dt`. Changes the gauges, and in
 * the match: the health of the living (never under the floors of the rules) and the reveal time of the hunter's cloak.
 * Does nothing once the match has an outcome. Returns what happened this step; each sentence is also added to the log. */
export function stepReverseHazardsV2(hazards: ReverseHazardStateV2, state: ReverseHuntStateV1, map: IslesMapV1, rules: ReverseHazardRulesV2, dt: number): ReverseHazardEventV2[] {
  const events: ReverseHazardEventV2[] = [];
  if (state.outcome || !(dt > 0)) return events;
  const tell = (kind: ReverseHazardEventV2["kind"], id: string, text: string) => {
    events.push({kind, id, text}); state.log.push({at: state.time, text}); if (state.log.length > 60) state.log.shift();
  };
  const once = (kind: ReverseHazardEventV2["kind"], id: string, active: boolean, text: string) => {
    const key = kind + ":" + id;
    if (active && !hazards.warned[key]) { hazards.warned[key] = true; tell(kind, id, text); }
    else if (!active) hazards.warned[key] = false;
  };
  const hunter = state.yautja.actor;
  const bodies: {id: string; name: string; x: number; z: number; hunter: boolean}[] = [];
  if (state.yautja.health > 0) bodies.push({id: REVERSE_HAZARD_HUNTER_V2, name: "", x: hunter.x, z: hunter.z, hunter: true});
  for (const human of state.humans) if (human.status === "active") bodies.push({id: human.id, name: human.name, x: human.x, z: human.z, hunter: false});
  /** Takes health away, never under the floor; a body already under it is left alone. */
  const wear = (body: (typeof bodies)[number], amount: number, floor: number) => {
    if (body.hunter) { if (state.yautja.health > floor) state.yautja.health = Math.max(floor, state.yautja.health - amount); return; }
    const human = state.humans.find(h => h.id === body.id);
    if (human && human.health > floor) human.health = Math.max(floor, human.health - amount);
  };

  const cold = rules.cold;
  if (cold) for (const body of bodies) {
    const sheltered = nearMarker(map, cold.marker, body) <= cold.warmRadius;
    const loss = cold.lossPerSecond * (state.fog ? cold.blizzardFactor : 1) * (body.hunter ? cold.hunterLossFactor : 1);
    const before = hazards.warmth[body.id] ?? cold.max;
    const warmth = Math.min(cold.max, Math.max(0, before + (sheltered ? cold.gainPerSecond : -loss) * dt));
    hazards.warmth[body.id] = warmth;
    once("cold", body.id, warmth < cold.warnBelow, body.hunter ? "Le froid vous gagne : trouvez un abri chauffé." : body.name + " grelotte : il lui faut un abri.");
    once("frozen", body.id, warmth <= 0, body.hunter ? "Vous gelez : le froid entame votre vie." : body.name + " gèle sur place.");
    if (warmth <= 0) wear(body, cold.damagePerSecond * dt, body.hunter ? cold.hunterFloorHealth : cold.floorHealth);
  }

  const mirrors = rules.mirrors;
  if (mirrors) {
    const inside = state.yautja.health > 0 && reverseInZoneV2(map, mirrors.zone, hunter);
    hazards.mirrored = inside;
    if (inside) hunter.revealSeconds = Math.max(hunter.revealSeconds, mirrors.revealSeconds);
    once("mirrors", REVERSE_HAZARD_HUNTER_V2, inside && hunter.cloaked, "Les miroirs renvoient votre camouflage partout : il ne vous cache plus.");
  }

  const dirt = rules.contamination;
  if (dirt && map.markers[dirt.marker]?.length) {
    const centre = markerV1(map, dirt.marker);
    for (const body of bodies) {
      const d = Math.hypot(body.x - centre.x, body.z - centre.z);
      const change = d <= dirt.coreRadius ? dirt.gainPerSecond * dirt.coreFactor : d <= dirt.radius ? dirt.gainPerSecond : -dirt.decayPerSecond;
      const exposure = Math.min(dirt.max, Math.max(0, (hazards.exposure[body.id] ?? 0) + change * dt));
      hazards.exposure[body.id] = exposure;
      once("contaminated", body.id, exposure >= dirt.damageFrom, body.hunter ? "Contamination : éloignez-vous du point zéro." : body.name + " est contaminé.");
      if (exposure >= dirt.damageFrom) wear(body, dirt.damagePerSecond * dt, body.hunter ? dirt.hunterFloorHealth : dirt.floorHealth);
    }
  }
  return events;
}

/** A gauge of the head-up display: its name and how full it is, from 0 to 1. `alert`: the gauge is hurting now. */
export interface ReverseHazardGaugeV2 { id: "warmth" | "exposure" | "mirrors"; label: string; value: number; alert: boolean }

/** Gauges of one body (the hunter by default) for the head-up display; empty on a map without hazards. */
export function reverseHazardGaugesV2(hazards: ReverseHazardStateV2, rules: ReverseHazardRulesV2, id: string = REVERSE_HAZARD_HUNTER_V2): ReverseHazardGaugeV2[] {
  const gauges: ReverseHazardGaugeV2[] = [];
  if (rules.cold) { const v = hazards.warmth[id] ?? rules.cold.max; gauges.push({id: "warmth", label: "Chaleur", value: v / rules.cold.max, alert: v <= 0}); }
  if (rules.contamination) { const v = hazards.exposure[id] ?? 0; gauges.push({id: "exposure", label: "Contamination", value: v / rules.contamination.max, alert: v >= rules.contamination.damageFrom}); }
  if (rules.mirrors && id === REVERSE_HAZARD_HUNTER_V2) gauges.push({id: "mirrors", label: "Miroirs", value: hazards.mirrored ? 1 : 0, alert: hazards.mirrored});
  return gauges;
}
