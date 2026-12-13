/**
 * The Isles V1 · what is built under the streets (answer 3 of the "life" work of 13 December 2026: underground,
 * metro, sewers, basements). Data: app/game/data/islesBuiltSewersV1.json.
 *
 * The sewers follow the streets: a gallery under every road, a manhole at a steady step and at every junction, a branch
 * to every basement near enough, an outfall. `islesBuiltSewerNetworkV1` builds that network from the roads (any
 * direction); `islesBuiltSewerIssuesV1` checks it; `islesBuiltSewerPlaceV1` turns it into a place below, whose tiles
 * `islesBuiltSewersTileV1` gives (a generator of the shape of islesUndergroundV1.ts: a gallery with a channel in its
 * middle, shafts under the manholes, walls around). `islesBuiltMetroStationsV1` makes the places of the stations of a
 * metro line for the existing generator islesUndergroundMetroV1.ts. Basements themselves are the level −1 of
 * islesBuiltInteriorsV1.ts. Pure and deterministic.
 */
import type {IslesWorldTileV1} from "./islesArchipelagoFeaturesV1";
import type {IslesUndergroundPlaceV1} from "./islesUndergroundV1";
import {islesBuiltRoadLengthV1, islesBuiltRoadPointV1, type IslesBuiltPlacementV1, type IslesBuiltRoadV1} from "./islesBuiltRulebookV1";
import type {IslesBuiltBuildingV1} from "./islesBuiltVolumesV1";

/** The data file. */
export interface IslesBuiltSewerRulesV1 {
  tileMeters: number; manholeEvery: number; mergeMeters: number; collectorWidth: number;
  depthMeters: {collector: number; branch: number}; basementReach: number;
  /** Half widths in tiles of the galleries, of their channel and of a shaft; drop of the channel and rise of the walls in metres. */
  gallery: {collectorHalf: number; branchHalf: number; channelHalf: number; channelDrop: number; shaftHalf: number; wallRise: number};
  place: {maxTiles: number; marginTiles: number; entrances: number};
  metro: {platform: number; hall: number; extraTiles: number; depthTiles: number; spawnRow: number};
}

/** A point of the network: a manhole under a street, the basement of a building, the outfall. */
export interface IslesBuiltSewerNodeV1 { id: number; x: number; z: number; kind: "manhole" | "basement" | "outfall"; junction: boolean }
/** A gallery between two points: a collector under a wide street, a branch under a narrow one or to a basement. */
export interface IslesBuiltSewerPipeV1 { from: number; to: number; length: number; cls: "collector" | "branch"; road: string | null }
/** The sewers of a set of roads. */
export interface IslesBuiltSewerNetworkV1 { nodes: IslesBuiltSewerNodeV1[]; pipes: IslesBuiltSewerPipeV1[]; unlinkedBasements: number }

/** The sewer network under a set of roads. `outfall` is where it empties (the shore, a river); without it the network
 * empties at the end of its longest road. Buildings with a basement get a branch to the nearest manhole. */
export function islesBuiltSewerNetworkV1(rules: IslesBuiltSewerRulesV1, roads: IslesBuiltRoadV1[], options: {buildings?: IslesBuiltBuildingV1[]; outfall?: {x: number; z: number}} = {}): IslesBuiltSewerNetworkV1 {
  const nodes: IslesBuiltSewerNodeV1[] = [], pipes: IslesBuiltSewerPipeV1[] = [];
  const nodeAt = (x: number, z: number): IslesBuiltSewerNodeV1 => {
    const known = nodes.find(node => node.kind === "manhole" && Math.hypot(node.x - x, node.z - z) <= rules.mergeMeters);
    if (known) { known.junction = true; return known; }
    const node: IslesBuiltSewerNodeV1 = {id: nodes.length, x, z, kind: "manhole", junction: false};
    nodes.push(node);
    return node;
  };
  let longest: {length: number; end: IslesBuiltSewerNodeV1} | null = null;
  for (const road of roads) {
    const length = islesBuiltRoadLengthV1(road);
    if (road.points.length < 2 || length <= 0) continue;
    // A manhole at each bend of the road and at a steady step between two bends, so that the gallery follows the street.
    let before = 0, last = nodeAt(road.points[0][0], road.points[0][1]);
    for (let i = 1; i < road.points.length; i++) {
      const part = Math.hypot(road.points[i][0] - road.points[i - 1][0], road.points[i][1] - road.points[i - 1][1]), count = Math.max(1, Math.ceil(part / rules.manholeEvery));
      for (let k = 1; k <= count; k++) {
        const at = islesBuiltRoadPointV1(road, before + part * k / count), node = nodeAt(at.x, at.z);
        if (node !== last) pipes.push({from: last.id, to: node.id, length: Math.hypot(node.x - last.x, node.z - last.z), cls: road.width >= rules.collectorWidth ? "collector" : "branch", road: road.id});
        last = node;
      }
      before += part;
    }
    if (!longest || length > longest.length) longest = {length, end: last};
  }
  const manholes = nodes.slice();
  let unlinkedBasements = 0;
  for (const building of options.buildings ?? []) {
    if (!building.basement) continue;
    let best: IslesBuiltSewerNodeV1 | null = null, least = rules.basementReach;
    for (const node of manholes) { const d = Math.hypot(node.x - building.x, node.z - building.z); if (d <= least) { least = d; best = node; } }
    if (!best) { unlinkedBasements++; continue; }
    const node: IslesBuiltSewerNodeV1 = {id: nodes.length, x: building.x, z: building.z, kind: "basement", junction: false};
    nodes.push(node);
    pipes.push({from: best.id, to: node.id, length: least, cls: "branch", road: null});
  }
  if (manholes.length) {
    const target = options.outfall;
    const out = target ? manholes.reduce((a, b) => Math.hypot(a.x - target.x, a.z - target.z) <= Math.hypot(b.x - target.x, b.z - target.z) ? a : b) : longest!.end;
    out.kind = "outfall";
  }
  return {nodes, pipes, unlinkedBasements};
}

/** The manholes of a network as placements of the rulebook (kind "manhole", on the carriageway). */
export function islesBuiltSewerManholesV1(network: IslesBuiltSewerNetworkV1): IslesBuiltPlacementV1[] {
  return network.nodes.filter(node => node.kind !== "basement").map(node => ({kind: "manhole", x: node.x, z: node.z, yaw: 0, support: "carriageway"}));
}

/** What is wrong with a network, in French: no outfall, a point that does not drain to it, a gallery with no manhole
 * for too long, a basement left without a branch. Empty when all is well. */
export function islesBuiltSewerIssuesV1(rules: IslesBuiltSewerRulesV1, network: IslesBuiltSewerNetworkV1): string[] {
  const issues: string[] = [], outfall = network.nodes.find(node => node.kind === "outfall");
  if (!network.nodes.length) return issues;
  if (!outfall) return ["le réseau n'a pas d'exutoire"];
  const reached = new Set<number>([outfall.id]), queue = [outfall.id];
  for (let i = 0; i < queue.length; i++) for (const pipe of network.pipes) {
    const next = pipe.from === queue[i] ? pipe.to : pipe.to === queue[i] ? pipe.from : -1;
    if (next >= 0 && !reached.has(next)) { reached.add(next); queue.push(next); }
  }
  const lost = network.nodes.filter(node => !reached.has(node.id)).length;
  if (lost) issues.push(lost + " point(s) du réseau ne rejoignent pas l'exutoire");
  const long = network.pipes.filter(pipe => pipe.road !== null && pipe.length > rules.manholeEvery + rules.mergeMeters).length;
  if (long) issues.push(long + " galerie(s) sans regard sur plus de " + rules.manholeEvery + " m");
  if (network.unlinkedBasements) issues.push(network.unlinkedBasements + " sous-sol(s) sans branchement à moins de " + rules.basementReach + " m");
  return issues;
}

/** The sewers as a place below (kind "interior", `layout.type` "sewer"): the network drawn in tiles, shrunk if it must
 * to fit its slot. Its entrances are its first manholes, as offsets in metres from the centre of the zone. */
export function islesBuiltSewerPlaceV1(rules: IslesBuiltSewerRulesV1, network: IslesBuiltSewerNetworkV1,
  site: {id: string; label: string; island: string; zone: string; zoneCentre: {x: number; z: number}}): IslesUndergroundPlaceV1 {
  const xs = network.nodes.map(node => node.x), zs = network.nodes.map(node => node.z), m = rules.place.marginTiles;
  const minX = Math.min(...xs), minZ = Math.min(...zs), spanX = Math.max(...xs) - minX, spanZ = Math.max(...zs) - minZ;
  const scale = Math.min(1 / rules.tileMeters, (rules.place.maxTiles - 2 * m) / Math.max(spanX, spanZ, 1));
  const tile = (node: IslesBuiltSewerNodeV1): [number, number] => [Math.round(m + (node.x - minX) * scale), Math.round(m + (node.z - minZ) * scale)];
  const segments = network.pipes.map(pipe => [...tile(network.nodes[pipe.from]), ...tile(network.nodes[pipe.to]), pipe.cls === "collector" ? 1 : 0]);
  const manholes = network.nodes.filter(node => node.kind !== "basement");
  const size: [number, number] = [Math.ceil(spanX * scale) + 2 * m + 1, Math.ceil(spanZ * scale) + 2 * m + 1];
  return {id: site.id, kind: "interior", label: site.label, island: site.island, zone: site.zone, size, spawn: manholes.length ? tile(manholes[0]) : [m, m],
    entrances: manholes.slice(0, rules.place.entrances).map(node => ({zone: site.zone, offset: [Math.round(node.x - site.zoneCentre.x), Math.round(node.z - site.zoneCentre.z)] as [number, number], label: "Plaque d'égout"})),
    layout: {type: "sewer", segments, shafts: network.nodes.map(tile), cellars: network.nodes.filter(node => node.kind === "basement").map(tile),
      depth: rules.depthMeters, gallery: rules.gallery}};
}

const GRIDS = new WeakMap<IslesUndergroundPlaceV1, (IslesWorldTileV1 | null)[]>();
const g = (kind: IslesWorldTileV1["kind"], height: number): IslesWorldTileV1 => ({kind, height, base: height, ground: kind});

function compile(place: IslesUndergroundPlaceV1): (IslesWorldTileV1 | null)[] {
  const layout = place.layout ?? {}, [w, h] = place.size, tiles: (IslesWorldTileV1 | null)[] = new Array(w * h).fill(null);
  const segments = (layout.segments ?? []) as number[][], shafts = (layout.shafts ?? []) as number[][], cellars = (layout.cellars ?? []) as number[][];
  const depth = layout.depth as IslesBuiltSewerRulesV1["depthMeters"], gallery = layout.gallery as IslesBuiltSewerRulesV1["gallery"];
  if (!depth || !gallery) return tiles;
  // One depth for the whole network (the collector's), so that every gallery joins the others without a step.
  const floor = -depth.collector;
  const paint = (u: number, v: number, tile: IslesWorldTileV1) => { if (u >= 1 && v >= 1 && u < w - 1 && v < h - 1) tiles[v * w + u] = tile; };
  for (const pass of ["walk", "channel"] as const) for (const [u0, v0, u1, v1, cls] of segments) {
    const half = pass === "channel" ? gallery.channelHalf : cls ? gallery.collectorHalf : gallery.branchHalf, reach = Math.ceil(half);
    const du = u1 - u0, dv = v1 - v0, len = du * du + dv * dv;
    for (let v = Math.min(v0, v1) - reach; v <= Math.max(v0, v1) + reach; v++) for (let u = Math.min(u0, u1) - reach; u <= Math.max(u0, u1) + reach; u++) {
      const t = len ? Math.max(0, Math.min(1, ((u - u0) * du + (v - v0) * dv) / len)) : 0;
      if (Math.hypot(u - u0 - du * t, v - v0 - dv * t) <= half) paint(u, v, pass === "channel" ? g("ford", floor - gallery.channelDrop) : g("road", floor));
    }
  }
  // Under a manhole and at a cellar: a dry landing across the channel.
  const reach = Math.ceil(gallery.shaftHalf);
  for (const [list, kind] of [[shafts, "mud"], [cellars, "road"]] as const) for (const [cu, cv] of list) {
    for (let v = cv - reach; v <= cv + reach; v++) for (let u = cu - reach; u <= cu + reach; u++) if (Math.hypot(u - cu, v - cv) <= gallery.shaftHalf) paint(u, v, g(kind, floor));
  }
  const closed = tiles.slice(), wall = g("wall", floor + gallery.wallRise);
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    if (tiles[v * w + u]) continue;
    let touches = false;
    for (let dv = -1; dv <= 1 && !touches; dv++) for (let du = -1; du <= 1 && !touches; du++) {
      const nu = u + du, nv = v + dv;
      touches = nu >= 0 && nv >= 0 && nu < w && nv < h && tiles[nv * w + nu] !== null;
    }
    if (touches) closed[v * w + u] = wall;
  }
  return closed;
}

/** Tile of a sewer place at (u, v), or null for solid ground: the walkway of a gallery, its channel (a ford), the
 * landing under a manhole, the wall around. Same shape as the generators of islesUndergroundV1.ts. */
export function islesBuiltSewersTileV1(place: IslesUndergroundPlaceV1, u: number, v: number, seed: number): IslesWorldTileV1 | null {
  void seed;
  const [w, h] = place.size;
  if (u < 0 || v < 0 || u >= w || v >= h) return null;
  let grid = GRIDS.get(place);
  if (!grid) { grid = compile(place); GRIDS.set(place, grid); }
  return grid[v * w + u];
}

/** The stations of a metro line as places of kind "metro" (layout "station"), for the existing generator
 * islesUndergroundMetroV1.ts: one per stop, entered by a metro entrance at `offset` metres of the centre of its zone. */
export function islesBuiltMetroStationsV1(rules: IslesBuiltSewerRulesV1, line: string,
  stops: {id: string; label: string; island: string; zone: string; offset: [number, number]; platform?: number; hall?: number}[]): IslesUndergroundPlaceV1[] {
  return stops.map(stop => {
    const platform = stop.platform ?? rules.metro.platform, width = platform + rules.metro.extraTiles;
    return {id: stop.id, kind: "metro", label: "Station " + stop.label, island: stop.island, zone: stop.zone, size: [width, rules.metro.depthTiles], spawn: [width >> 1, rules.metro.spawnRow],
      entrances: [{zone: stop.zone, offset: stop.offset, label: "Bouche de métro, " + stop.label}], layout: {type: "station", lines: [line], platform, hall: stop.hall ?? rules.metro.hall}};
  });
}
