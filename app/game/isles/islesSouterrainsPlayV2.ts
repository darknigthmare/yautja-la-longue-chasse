/**
 * The Isles V2 · souterrains in play (lot M, décision LD6; LD10 for the marks). The pure part of the wiring of
 * islesSouterrainsV2 into the game (IslesModeV1):
 *  - the ways in on the surface, shown as discreet marks only while the Bio-mask is worn (LD10: no permanent marker);
 *  - G at a way in: the walkable place of islesUndergroundV1 the network leads to when it is linked, otherwise a shortcut
 *    through the galleries to another way in (a teleport behind a fade whose length follows the way and the water);
 *  - below ground, in a place linked to a network: the sight to use, the water of the weather (it slows the pace or
 *    closes passages) and, from alert `alert.escapeMinLevel`, the escape route.
 *
 * Pure and deterministic: the networks, the rules (islesSouterrainsV2.json, its `play` block) and the zone centres are
 * parameters. Nothing here reads the clock or draws a random number.
 */
import {
  islesSouterrainEscapeV2, islesSouterrainFloodV2, islesSouterrainNodePositionV2, islesSouterrainPathV2, islesSouterrainVisionV2,
  type IslesSouterrainEscapeV2, type IslesSouterrainFloodV2, type IslesSouterrainNetworkV2, type IslesSouterrainNodeV2, type IslesSouterrainsRulesV2,
} from "./islesSouterrainsV2";

/** Tuning of the wiring (islesSouterrainsV2.json `play`). */
export interface IslesSouterrainPlayRulesV2 {
  /** Marks of the ways in are shown within this distance (metres) while the mask is worn. */
  markerMeters: number;
  /** G works within this distance of a way in. */
  reachMeters: number;
  /** Length of the fade of a shortcut: [min, max] seconds, plus `fadePerMeter` per metre of galleries. */
  fadeSeconds: [number, number]; fadePerMeter: number;
  /** A shortcut through water one must swim lasts this many times longer. */
  swimSlowdown: number;
  /** Pace factor below ground when the water at the hunter is to wade or to swim. */
  wadeMoveFactor: number; swimMoveFactor: number;
  markerColor: string; escapeColor: string;
}

type ZoneAt = (zone: string) => {x: number; z: number} | null;

/** A way in on the surface, in metres of the world. */
export interface IslesSouterrainAccessV2 { id: string; network: string; zone: string; x: number; z: number; label: string; access: string }

/** The rules of the wiring, read from the whole JSON. */
export function islesSouterrainPlayRulesV2(rules: IslesSouterrainsRulesV2 & {play?: Partial<IslesSouterrainPlayRulesV2>}): IslesSouterrainPlayRulesV2 {
  const p = rules.play ?? {};
  return {markerMeters: p.markerMeters ?? 120, reachMeters: p.reachMeters ?? 4, fadeSeconds: p.fadeSeconds ?? [0.8, 3], fadePerMeter: p.fadePerMeter ?? 0.002,
    swimSlowdown: p.swimSlowdown ?? 1.8, wadeMoveFactor: p.wadeMoveFactor ?? 0.75, swimMoveFactor: p.swimMoveFactor ?? 0.5,
    markerColor: p.markerColor ?? "#8fb8a8", escapeColor: p.escapeColor ?? "#ffb547"};
}

/** Every way in of the networks whose zone is known, placed on the surface. */
export function islesSouterrainAccessesV2(networks: IslesSouterrainNetworkV2[], zoneAt: ZoneAt): IslesSouterrainAccessV2[] {
  return networks.flatMap(network => network.nodes.filter(node => node.role === "acces" && zoneAt(node.zone)).map(node => {
    const at = islesSouterrainNodePositionV2(node, zoneAt);
    return {id: node.id, network: network.id, zone: node.zone, x: at.x, z: at.z, label: node.label, access: node.access ?? ""};
  }));
}

/** The nearest way in within `meters` of (x, z), or null. */
export function islesSouterrainNearAccessV2(accesses: IslesSouterrainAccessV2[], x: number, z: number, meters: number): IslesSouterrainAccessV2 | null {
  let best: IslesSouterrainAccessV2 | null = null, bestDistance = meters;
  for (const access of accesses) {
    const distance = Math.hypot(access.x - x, access.z - z);
    if (distance <= bestDistance) { best = access; bestDistance = distance; }
  }
  return best;
}

/** Ways in to mark around the hunter: none without the mask (LD10), those within `markerMeters` with it. */
export function islesSouterrainMarkersV2(play: IslesSouterrainPlayRulesV2, accesses: IslesSouterrainAccessV2[], x: number, z: number, maskWorn: boolean): IslesSouterrainAccessV2[] {
  return maskWorn ? accesses.filter(access => Math.hypot(access.x - x, access.z - z) <= play.markerMeters) : [];
}

/** What G does at a way in. */
export type IslesSouterrainPassageV2 =
  | {kind: "lieu"; network: string; from: string; place: string; label: string}
  | {kind: "raccourci"; network: string; from: string; to: string; nodes: string[]; meters: number; swim: boolean; fadeSeconds: number; label: string}
  | {kind: "bloque"; network: string; from: string; label: string};

/** The way in a network reaches from `from` through the galleries, farthest on the surface (another zone first),
 * around the flooded nodes; null when none can be reached. */
function farthestAccess(network: IslesSouterrainNetworkV2, from: IslesSouterrainNodeV2, zoneAt: ZoneAt, blocked: ReadonlySet<string>) {
  const start = islesSouterrainNodePositionV2(from, zoneAt);
  let best: {node: IslesSouterrainNodeV2; path: {nodes: string[]; meters: number}; other: boolean; surface: number} | null = null;
  for (const node of network.nodes) {
    if (node.role !== "acces" || node.id === from.id || blocked.has(node.id)) continue;
    const path = islesSouterrainPathV2(network, from.id, node.id, blocked);
    if (!path) continue;
    const at = islesSouterrainNodePositionV2(node, zoneAt), surface = Math.hypot(at.x - start.x, at.z - start.z), other = node.zone !== from.zone;
    if (!best || (other && !best.other) || (other === best.other && surface > best.surface)) best = {node, path, other, surface};
  }
  return best;
}

/**
 * G at the way in `accessId` of `network`. A linked place (`links` of the rules with the zone of the way in first, then
 * any place of `linkedPlaces`) present in the game (`hasPlace`) is entered; otherwise the hunter runs the galleries to the
 * farthest way in he can reach. Water: a way in whose galleries are all closed by the flood is blocked; a shortcut
 * through water to swim lasts longer.
 */
export function islesSouterrainPassageV2(rules: IslesSouterrainsRulesV2, play: IslesSouterrainPlayRulesV2, network: IslesSouterrainNetworkV2, accessId: string,
  ctx: {zoneAt: ZoneAt; flood?: IslesSouterrainFloodV2 | null; hasPlace?: (placeId: string) => boolean}): IslesSouterrainPassageV2 | null {
  const from = network.nodes.find(node => node.id === accessId && node.role === "acces");
  if (!from) return null;
  const blocked = new Set(ctx.flood?.blocked ?? []), hasPlace = ctx.hasPlace ?? (() => true);
  // The way down: the first node below the way in must not be under water.
  const below = network.edges.filter(edge => edge.from === from.id || edge.to === from.id).map(edge => (edge.from === from.id ? edge.to : edge.from));
  if (below.length && below.every(id => blocked.has(id))) return {kind: "bloque", network: network.id, from: from.id, label: "galerie noyée par la crue"};
  const links = rules.links.filter(link => network.linkedPlaces.includes(link.place) && hasPlace(link.place));
  const linked = links.find(link => link.zone === from.zone) ?? links[0];
  if (linked) return {kind: "lieu", network: network.id, from: from.id, place: linked.place, label: "descendre : " + network.label};
  const best = farthestAccess(network, from, ctx.zoneAt, blocked);
  if (!best) return {kind: "bloque", network: network.id, from: from.id, label: "aucune issue praticable"};
  const swim = best.path.nodes.some(id => ctx.flood?.swim.includes(id));
  const [min, max] = play.fadeSeconds;
  const fadeSeconds = Math.round(Math.min(max, Math.max(min, min + best.path.meters * play.fadePerMeter * (swim ? play.swimSlowdown : 1))) * 100) / 100;
  return {kind: "raccourci", network: network.id, from: from.id, to: best.node.id, nodes: best.path.nodes, meters: best.path.meters, swim, fadeSeconds,
    label: "raccourci : " + network.label + " vers " + best.node.label + " · " + Math.round(best.path.meters) + " m" + (swim ? " à la nage" : "")};
}

/** The network a walkable place belongs to (its `linkedPlaces`), or null. */
export function islesSouterrainNetworkOfPlaceV2(networks: IslesSouterrainNetworkV2[], placeId: string): IslesSouterrainNetworkV2 | null {
  return networks.find(network => network.linkedPlaces.includes(placeId)) ?? null;
}

/** What the hunter needs below ground. */
export interface IslesSouterrainHereV2 {
  network: string; kind: string; label: string;
  /** The node standing for the hunter: the junction nearest the way he came in by. */
  node: string;
  vision: ReturnType<typeof islesSouterrainVisionV2>;
  /** Water at the hunter (metres) and its effect: "sec", "gue" (wade), "nage" (swim). */
  water: number; wet: "sec" | "gue" | "nage";
  /** Pace factor from the water (1 when dry). */
  moveFactor: number;
  /** Nodes closed by the water in the network. */
  floodedNodes: number;
  /** The escape route from alert `alert.escapeMinLevel`, with the surface point of its end. */
  escape: (IslesSouterrainEscapeV2 & {x: number; z: number; label: string}) | null;
}

/**
 * The state below ground of a hunter inside the place `placeId`, come in by the surface point `entrance`. Null when the
 * place belongs to no network (the buildings one walks into): the game is then unchanged.
 */
export function islesSouterrainHereV2(rules: IslesSouterrainsRulesV2, play: IslesSouterrainPlayRulesV2, networks: IslesSouterrainNetworkV2[], ctx: {
  placeId: string; entrance: {x: number; z: number}; zoneAt: ZoneAt; weather: string | null; maskWorn: boolean;
  alert?: {level: number; x: number; z: number; searchRadius?: number} | null;
}): IslesSouterrainHereV2 | null {
  const network = islesSouterrainNetworkOfPlaceV2(networks, ctx.placeId);
  if (!network) return null;
  const hubs = network.nodes.filter(node => node.role === "carrefour");
  const distance = (node: IslesSouterrainNodeV2) => { const at = islesSouterrainNodePositionV2(node, ctx.zoneAt); return Math.hypot(at.x - ctx.entrance.x, at.z - ctx.entrance.z); };
  const node = hubs.reduce((best, hub) => (distance(hub) < distance(best) ? hub : best), hubs[0]);
  if (!node) return null;
  const flood = islesSouterrainFloodV2(rules, network, ctx.weather);
  const water = flood.water[node.id] ?? 0;
  const wet = water > rules.flood.wadeMax ? "nage" : water > 0 ? "gue" : "sec";
  const moveFactor = wet === "nage" ? play.swimMoveFactor : wet === "gue" ? play.wadeMoveFactor : 1;
  const escape = ctx.alert ? islesSouterrainEscapeV2(rules, network, {from: node.id, alert: ctx.alert, zoneAt: ctx.zoneAt, flood}) : null;
  const target = escape ? network.nodes.find(item => item.id === escape.target) : undefined;
  const at = target ? islesSouterrainNodePositionV2(target, ctx.zoneAt) : null;
  return {network: network.id, kind: network.kind, label: network.label, node: node.id, vision: islesSouterrainVisionV2(rules, network.kind, ctx.maskWorn),
    water, wet, moveFactor, floodedNodes: flood.blocked.length,
    escape: escape && target && at ? {...escape, x: at.x, z: at.z, label: target.label} : null};
}

/** Words of the HUD for a sight. */
export const ISLES_SOUTERRAIN_VISION_LABELS_V2: Record<IslesSouterrainHereV2["vision"]["recommended"], string> = {
  normal: "vision normale", thermal: "vision thermique", electro: "vision électromagnétique", "native-red": "vue native (sans masque)",
};

/** The line of the HUD below ground: network, advised sight, water, escape route. */
export function islesSouterrainHudLineV2(here: IslesSouterrainHereV2): string {
  const parts = [here.label, "conseil : " + ISLES_SOUTERRAIN_VISION_LABELS_V2[here.vision.recommended]];
  if (here.wet !== "sec") parts.push("eau " + here.water.toFixed(1) + " m" + (here.wet === "nage" ? " (à la nage)" : " (à gué)"));
  if (here.floodedNodes) parts.push(here.floodedNodes + " galerie(s) noyée(s)");
  if (here.escape) parts.push("fuite : " + (here.escape.kind === "sortie" ? here.escape.label : "repli au repaire") + " · " + Math.round(here.escape.meters) + " m");
  return parts.join(" · ");
}
