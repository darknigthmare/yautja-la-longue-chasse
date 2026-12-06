/** The Isles V1 · the maps of the Chasse inversée (MODE_THE_ISLES section 13.3 and 15.2, step 5).
 * app/game/data/islesReverseHuntMapsV1.json lists the maps. Each one names its tile map and gives `overrides`: the rules of
 * islesReverseHuntV1.json (the match on Verdant) that the island changes — pieces, extraction, beasts, weather, cover, team.
 * Nothing here knows an island by name: a new map is a new entry in the data and a tile map. */
import {isWalkableV1, kindAtV1, tileAtV1, markerV1, type IslesMapV1} from "./islesMapV1";
import {findPathV1} from "./islesPathV1";
import type {ReverseHuntRulesV1} from "./islesReverseHuntV1";

/** A value of the rules, or any part of it. Arrays are replaced whole. */
export type ReverseOverridesV1<T> = T extends unknown[] ? T : T extends object ? {[K in keyof T]?: ReverseOverridesV1<T[K]>} : T;

/** How the extraction is drawn once it has arrived: the seaplane volume of Verdant, or a vehicle with a runtime model
 * (app/game/data/islesModelsV1.json) and the box of `size` (length, width, height) that stands in until the model loads. */
export interface ReverseExtractionViewV1 { kind: "plane" | "vehicle"; model?: string; scale?: number; size?: [number, number, number]; color?: string; y?: number; facing?: number }

/** How the beast of the island is drawn: the simple volume of Verdant, or an animal with a runtime model. */
export interface ReverseBeastViewV1 { kind: "prey" | "animal"; model?: string; color?: string; scale?: number }

/** One map of the Chasse inversée. */
export interface ReverseMapDefV1 {
  id: string;
  /** Island of the archipelago, as written in the documents. */
  island: string;
  /** Title of the card of the mission sheets (« Tallgrass — L’aérodrome »). */
  title: string;
  /** File name of the tile map in app/game/data, without `.json`. */
  mapData: string;
  /** Text of the map chooser: what the humans look for and how they leave. */
  summary: string;
  /** What makes the island play differently, in one sentence for the player. */
  particularity: string;
  /** Sections of the documents the entry follows. */
  source: string;
  view: {extraction: ReverseExtractionViewV1; beast: ReverseBeastViewV1; herd?: {model?: string; color?: string}};
  overrides: ReverseOverridesV1<ReverseHuntRulesV1>;
}

/** Shape of islesReverseHuntMapsV1.json. */
export interface ReverseMapsFileV1 { version: number; source: string; order: string[]; maps: Record<string, ReverseMapDefV1> }

function merge<T>(base: T, over: unknown): T {
  if (over === undefined) return structuredClone(base);
  if (over === null || typeof over !== "object" || Array.isArray(over) || base === null || typeof base !== "object" || Array.isArray(base)) return structuredClone(over) as T;
  const result: Record<string, unknown> = {};
  for (const key of new Set([...Object.keys(base as object), ...Object.keys(over as object)])) {
    result[key] = merge((base as Record<string, unknown>)[key], (over as Record<string, unknown>)[key]);
  }
  return result as T;
}

/** Rules of a match on a map: the rules of Verdant with the overrides of the map laid over them. Neither input is changed. */
export function reverseMapRulesV1(base: ReverseHuntRulesV1, def: Pick<ReverseMapDefV1, "overrides">): ReverseHuntRulesV1 {
  return merge(base, def.overrides);
}

/** The maps in the order of the chooser. */
export function reverseMapListV1(file: ReverseMapsFileV1): ReverseMapDefV1[] {
  return file.order.map(id => file.maps[id]).filter(Boolean);
}

/** A map by id, or the first of the chooser when the id is unknown. */
export function reverseMapDefV1(file: ReverseMapsFileV1, id: string | undefined): ReverseMapDefV1 {
  return (id && file.maps[id]) || file.maps[file.order[0]];
}

/** Problems that would break a match on this tile map with these rules; empty when the map is playable.
 * Checked: the markers of the match, three spots per piece, and a path on foot from the arrival to every spot,
 * to the call point and to the extraction. */
export function validateReverseMapV1(map: IslesMapV1, rules: ReverseHuntRulesV1): string[] {
  const problems: string[] = [];
  for (const name of ["humanArrival", "yautjaDrop", "radioMast", "extraction"]) if (!map.markers[name]?.length) problems.push("repère absent : " + name);
  for (const piece of rules.pieces) {
    const spots = map.markers[piece.marker];
    if (!spots) problems.push("repère absent : " + piece.marker);
    else if (spots.length !== 3) problems.push(piece.marker + " : " + spots.length + " positions au lieu de 3");
  }
  if (problems.length) return problems;
  // Every entry of the team (Calder and Dustwater have two) must reach every spot.
  map.markers.humanArrival.forEach((_, index) => {
    const at = markerV1(map, "humanArrival", index), arrival = tileAtV1(map, at.x, at.z);
    if (!isWalkableV1(map, arrival[0], arrival[1])) { problems.push("arrivée des humains sur une tuile fermée"); return; }
    for (const name of [...rules.pieces.map(piece => piece.marker), "radioMast", "extraction"]) {
      for (const point of map.markers[name]) {
        if (!isWalkableV1(map, point[0], point[1])) { if (!index) problems.push(name + " " + point + " : tuile fermée (" + kindAtV1(map, point[0], point[1]) + ")"); }
        else if (!findPathV1(map, arrival, point)) problems.push(name + " " + point + " : pas de chemin à pied depuis l’arrivée " + (index + 1));
      }
    }
  });
  const arrivals = rules.labels?.arrivals;
  if (arrivals && arrivals.length !== map.markers.humanArrival.length) problems.push("une phrase d’arrivée par entrée attendue");
  const required = rules.team?.required ?? [];
  for (const role of required) if (!rules.roleOrder.includes(role)) problems.push("rôle inconnu : " + role);
  if (required.length > rules.teamSizeRange[0]) problems.push("plus de rôles imposés que de places dans la plus petite équipe");
  return problems;
}
