/**
 * The Isles V2 · souterrains (lot M, décision LD6). A logical layer over the archipelago: for each island, networks
 * chosen by the biome and the stamp of its zones (sewers and car parks in town, galleries in industry, mines, karst caves
 * in the wild, bunkers under forbidden zones, service tunnels, lava tubes), joined to the surface by plausible ways in
 * (manholes, stairs, shafts, porches). The graph carries the gameplay: shortcuts between zones, lairs and caches for the
 * hunter, an escape route when the alert rises, fauna fitted to the place, darkness that makes thermal sight worth it,
 * and water that rises with rain (weather types of islesWeatherV1).
 *
 * Pure and deterministic: the data (app/game/data/islesSouterrainsV2.json) and the archipelago are parameters, every
 * draw is a hash of (seed, network, purpose); no Math.random, no clock. The walkable tile places (islesUndergroundV1)
 * stay as they are; `linkedPlaces` names those a network leads to.
 */

/** Rules of one kind of network. */
export interface IslesSouterrainKindRulesV2 {
  label: string;
  /** Ways in from the surface for this kind (one is drawn per access). */
  accessTypes: string[];
  /** Depth range of its galleries, metres below the surface. */
  depth: [number, number];
  /** Ambient light (0 black, 1 daylight) and ambient heat (0 cold, 1 hot enough to blind thermal sight). */
  light: number; ambientHeat: number;
  /** Share of the rain that reaches it (0 sealed) and water depth in its lowest gallery at full rain. */
  floodable: number; floodMaxMeters: number;
  /** Species of islesSouterrainsV2.json `fauna` that live there. */
  fauna: string[];
  /** Caches of the hunter in each network. */
  caches: number;
  /** Two zones farther apart than this are not on the same network. */
  maxLinkMeters: number;
  /** Watched by a garrison (bunkers). */
  guarded?: boolean;
}

/** One species of the underground fauna. `warm`: shows on thermal sight. */
export interface IslesSouterrainSpeciesV2 { label: string; warm: boolean; danger: number; group: [number, number] }

/** A walkable place of islesUndergroundV1 that a network leads to. */
export interface IslesSouterrainLinkV2 { place: string; island: string; kind: string; zone: string }

/** The whole of islesSouterrainsV2.json. */
export interface IslesSouterrainsRulesV2 {
  version: number;
  kinds: Record<string, IslesSouterrainKindRulesV2>;
  stamps: Record<string, string>;
  biomeKinds: Record<string, string>;
  karstBiomes: string[];
  noUndergroundBiomes: string[];
  isletBiomes: Record<string, string>;
  zoneOverrides: Record<string, string | null>;
  forbiddenStamps: string[];
  maxZonesPerNetwork: number;
  accessRadius: [number, number];
  accessesPerZone: [number, number];
  /** Ways in moved by hand onto walkable, flat ground of the surface: offset from the zone centre (metres), by node id.
   * It replaces the drawn offset; the other draws of the network do not change. */
  accessOffsets?: Record<string, [number, number]>;
  links: IslesSouterrainLinkV2[];
  shortcut: {maxRatio: number; minSurfaceMeters: number};
  alert: {escapeMinLevel: number; avoidMeters: number};
  vision: {thermalBelowLight: number; hotAbove: number; humanSightAtDark: number};
  flood: {weather: Record<string, number>; wadeMax: number; swimMax: number};
  fauna: Record<string, IslesSouterrainSpeciesV2>;
}

/** A zone of the archipelago as the generator needs it (`at` in plan units, metres = at × scale × 1000). */
export interface IslesSouterrainZoneSourceV2 { id: string; name?: string; at: number[]; stamp?: string }
/** The part of islesArchipelagoV1.json the generator reads; the whole JSON can be passed as is. */
export interface IslesSouterrainsSourceV2 {
  seed: number; scale: number;
  islands: {id: string; biome?: string; zones?: IslesSouterrainZoneSourceV2[]}[];
  chain?: {id: string; biome?: string; zones?: IslesSouterrainZoneSourceV2[]};
  islets?: {id: string; zones?: IslesSouterrainZoneSourceV2[]}[];
}

/** Role of a node: a way in, a junction under a zone, a gallery between zones, the lair, a cache, a nest of fauna. */
export type IslesSouterrainRoleV2 = "acces" | "carrefour" | "galerie" | "repaire" | "cache" | "nid";

/** A node of a network, placed like the entrances of islesUndergroundV1: a zone and an offset from its centre (metres). */
export interface IslesSouterrainNodeV2 {
  id: string; role: IslesSouterrainRoleV2; label: string;
  zone: string; offset: [number, number];
  /** Metres below the surface (0 for a way in). */
  depth: number;
  /** Type of way in (role "acces"). */
  access?: string;
}

/** A passage between two nodes, its length in metres. */
export interface IslesSouterrainEdgeV2 { from: string; to: string; meters: number }

/** A group of animals living around a nest node. */
export interface IslesSouterrainFaunaV2 { species: string; label: string; count: number; node: string; warm: boolean; danger: number }

/** One network under an island. */
export interface IslesSouterrainNetworkV2 {
  id: string; island: string; kind: string; label: string;
  /** Zones it runs under, in the order of the galleries. */
  zones: string[];
  /** Runs under a forbidden zone (military, prison, quarantine). */
  forbidden: boolean; guarded: boolean;
  nodes: IslesSouterrainNodeV2[]; edges: IslesSouterrainEdgeV2[];
  fauna: IslesSouterrainFaunaV2[];
  /** Walkable places of islesUndergroundV1 reached from this network. */
  linkedPlaces: string[];
}

type ZoneAt = (zone: string) => {x: number; z: number} | null;

/** A number in [0, 1) from the seed and the parts, the same on every client. */
function draw(seed: number, ...parts: (string | number)[]): number {
  let h = (seed ^ 0x811c9dc5) >>> 0;
  for (const part of parts) {
    const text = String(part);
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    h ^= 0xff; h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0;
  h ^= h >>> 12; h = Math.imul(h, 0x297a2d39) >>> 0;
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Zone centres of the archipelago in metres (islands, the chain and the islets). */
export function islesSouterrainZoneCentresV2(source: IslesSouterrainsSourceV2): ZoneAt {
  const centres = new Map<string, {x: number; z: number}>(), perUnit = source.scale * 1000;
  const zones = [...source.islands.flatMap(island => island.zones ?? []), ...(source.chain?.zones ?? []), ...(source.islets ?? []).flatMap(islet => islet.zones ?? [])];
  for (const zone of zones) centres.set(zone.id, {x: zone.at[0] * perUnit, z: zone.at[1] * perUnit});
  return zone => centres.get(zone) ?? null;
}

/** The kind of network under a zone, or null where there is none (waterlogged biomes, open country, villages). */
export function islesSouterrainKindOfZoneV2(rules: IslesSouterrainsRulesV2, biome: string, zone: IslesSouterrainZoneSourceV2): string | null {
  if (rules.noUndergroundBiomes.includes(biome)) return null;
  if (Object.prototype.hasOwnProperty.call(rules.zoneOverrides, zone.id)) return rules.zoneOverrides[zone.id] ?? null;
  const stamp = zone.stamp ?? "none";
  if (rules.stamps[stamp]) return rules.stamps[stamp];
  if (stamp === "none") {
    if (rules.biomeKinds[biome]) return rules.biomeKinds[biome];
    if (rules.karstBiomes.includes(biome)) return "karst";
  }
  return null;
}

/** Position of a node on the surface plane, in metres. */
export function islesSouterrainNodePositionV2(node: Pick<IslesSouterrainNodeV2, "zone" | "offset">, zoneAt: ZoneAt): {x: number; z: number} {
  const centre = zoneAt(node.zone) ?? {x: 0, z: 0};
  return {x: centre.x + node.offset[0], z: centre.z + node.offset[1]};
}

/** Zones in a walking order: from the first, always the nearest one left. */
function chainOrder(zones: IslesSouterrainZoneSourceV2[], zoneAt: ZoneAt): IslesSouterrainZoneSourceV2[] {
  const rest = [...zones], out = rest.length ? [rest.shift() as IslesSouterrainZoneSourceV2] : [];
  while (rest.length) {
    const last = zoneAt(out[out.length - 1].id) ?? {x: 0, z: 0};
    let best = 0, bestDistance = Infinity;
    rest.forEach((zone, index) => {
      const at = zoneAt(zone.id) ?? {x: 0, z: 0}, distance = Math.hypot(at.x - last.x, at.z - last.z);
      if (distance < bestDistance) { bestDistance = distance; best = index; }
    });
    out.push(rest.splice(best, 1)[0]);
  }
  return out;
}

const polar = (angle: number, radius: number): [number, number] => [round1(Math.cos(angle) * radius), round1(Math.sin(angle) * radius)];

/** One network: a junction under each zone with its ways in, galleries between neighbouring zones, a loop when it is
 * long enough, the lair under the deepest junction, the caches and the nests of fauna. */
function buildNetwork(rules: IslesSouterrainsRulesV2, seed: number, id: string, island: string, kind: string,
  zones: IslesSouterrainZoneSourceV2[], zoneAt: ZoneAt, forbidden: boolean): IslesSouterrainNetworkV2 {
  const k = rules.kinds[kind], r = (...parts: (string | number)[]) => draw(seed, id, ...parts);
  const nodes: IslesSouterrainNodeV2[] = [], edges: IslesSouterrainEdgeV2[] = [];
  const pos = (node: IslesSouterrainNodeV2) => islesSouterrainNodePositionV2(node, zoneAt);
  const add = (node: IslesSouterrainNodeV2) => { nodes.push(node); return node; };
  const link = (a: IslesSouterrainNodeV2, b: IslesSouterrainNodeV2) => {
    const pa = pos(a), pb = pos(b);
    edges.push({from: a.id, to: b.id, meters: Math.max(1, round1(Math.hypot(pa.x - pb.x, pa.z - pb.z, a.depth - b.depth)))});
  };
  const depthAt = (...parts: (string | number)[]) => round1(k.depth[0] + (k.depth[1] - k.depth[0]) * r("depth", ...parts));
  const hubs: IslesSouterrainNodeV2[] = [];
  zones.forEach((zone, zi) => {
    const name = zone.name ?? zone.id;
    const hub = add({id: `${id}:carrefour-${zi + 1}`, role: "carrefour", label: `${k.label} — sous ${name}`, zone: zone.id,
      offset: polar(r("hub-angle", zi) * Math.PI * 2, 10 + 30 * r("hub-radius", zi)), depth: depthAt("hub", zi)});
    const [low, high] = rules.accessesPerZone;
    const count = zones.length === 1 ? Math.max(2, high) : low + Math.floor(r("accesses", zi) * (high - low + 1));
    for (let a = 0; a < count; a++) {
      const type = k.accessTypes[Math.floor(r("access-type", zi, a) * k.accessTypes.length)];
      const radius = rules.accessRadius[0] + (rules.accessRadius[1] - rules.accessRadius[0]) * r("access-radius", zi, a);
      const accessId = `${id}:acces-${zi + 1}-${a + 1}`, fixed = rules.accessOffsets?.[accessId];
      const access = add({id: accessId, role: "acces", label: `${type} — ${name}`, zone: zone.id,
        offset: fixed ? [fixed[0], fixed[1]] : polar(((a + r("access-angle", zi, a) * 0.5) / count) * Math.PI * 2, radius), depth: 0, access: type});
      link(access, hub);
    }
    if (zi > 0) {
      const previous = hubs[zi - 1], a = pos(previous), b = pos(hub), centre = zoneAt(zone.id) ?? {x: 0, z: 0};
      const jitter = polar(r("gallery-angle", zi) * Math.PI * 2, 20 * r("gallery-radius", zi));
      const gallery = add({id: `${id}:galerie-${zi}`, role: "galerie", label: `${k.label} — galerie vers ${name}`, zone: zone.id,
        offset: [round1((a.x + b.x) / 2 - centre.x + jitter[0]), round1((a.z + b.z) / 2 - centre.z + jitter[1])],
        depth: round1(Math.max(previous.depth, hub.depth) + 3 * r("gallery-depth", zi))});
      link(previous, gallery);
      link(gallery, hub);
    }
    hubs.push(hub);
  });
  if (hubs.length >= 3) link(hubs[0], hubs[hubs.length - 1]);
  // The lair, a dead end off the deepest junction: far from the ways in, where the hunter rests and keeps his trophies.
  const deepest = hubs.reduce((best, hub) => (hub.depth > best.depth ? hub : best), hubs[0]);
  const lairOffset = polar(r("lair-angle") * Math.PI * 2, 25 + 20 * r("lair-radius"));
  const lair = add({id: `${id}:repaire`, role: "repaire", label: `Repaire — ${k.label}`, zone: deepest.zone,
    offset: [round1(deepest.offset[0] + lairOffset[0]), round1(deepest.offset[1] + lairOffset[1])], depth: round1(deepest.depth + 2 + 3 * r("lair-depth"))});
  link(deepest, lair);
  for (let c = 0; c < k.caches; c++) {
    const host = hubs[Math.floor(r("cache-host", c) * hubs.length)], off = polar(r("cache-angle", c) * Math.PI * 2, 15 + 15 * r("cache-radius", c));
    const cache = add({id: `${id}:cache-${c + 1}`, role: "cache", label: `Cache — ${k.label}`, zone: host.zone,
      offset: [round1(host.offset[0] + off[0]), round1(host.offset[1] + off[1])], depth: round1(host.depth + 1)});
    link(host, cache);
  }
  // Fauna: up to two species of the kind, each around a nest off a gallery (or a junction when there is none).
  const order = k.fauna.map((species, index) => ({species, key: r("fauna-order", species, index)})).sort((a, b) => a.key - b.key);
  const hosts = nodes.filter(node => node.role === "galerie").concat(hubs);
  const fauna: IslesSouterrainFaunaV2[] = order.slice(0, Math.min(2, order.length)).map(({species}, index) => {
    const rule = rules.fauna[species], host = hosts[Math.floor(r("nest-host", species) * hosts.length)];
    const off = polar(r("nest-angle", species) * Math.PI * 2, 8 + 12 * r("nest-radius", species));
    const nest = add({id: `${id}:nid-${index + 1}`, role: "nid", label: `Nid — ${rule.label}`, zone: host.zone,
      offset: [round1(host.offset[0] + off[0]), round1(host.offset[1] + off[1])], depth: round1(host.depth + 1)});
    link(host, nest);
    const count = rule.group[0] + Math.floor(r("fauna-count", species) * (rule.group[1] - rule.group[0] + 1));
    return {species, label: rule.label, count, node: nest.id, warm: rule.warm, danger: rule.danger};
  });
  return {id, island, kind, label: k.label, zones: zones.map(zone => zone.id), forbidden, guarded: !!k.guarded, nodes, edges, fauna, linkedPlaces: []};
}

/** Every network of the archipelago, in a fixed order (islands, the chain, the islets; kinds by first zone; then groups). */
export function islesSouterrainsBuildV2(rules: IslesSouterrainsRulesV2, source: IslesSouterrainsSourceV2, seed = source.seed): IslesSouterrainNetworkV2[] {
  const zoneAt = islesSouterrainZoneCentresV2(source);
  const lands = [
    ...source.islands.map(island => ({id: island.id, biome: island.biome ?? "", zones: island.zones ?? []})),
    ...(source.chain ? [{id: source.chain.id, biome: source.chain.biome ?? "", zones: source.chain.zones ?? []}] : []),
    ...(source.islets ?? []).map(islet => ({id: islet.id, biome: rules.isletBiomes[islet.id] ?? "", zones: islet.zones ?? []})),
  ];
  const networks: IslesSouterrainNetworkV2[] = [];
  for (const land of lands) {
    const byKind = new Map<string, IslesSouterrainZoneSourceV2[]>();
    for (const zone of land.zones) {
      const kind = islesSouterrainKindOfZoneV2(rules, land.biome, zone);
      if (!kind || !rules.kinds[kind]) continue;
      byKind.set(kind, [...(byKind.get(kind) ?? []), zone]);
    }
    for (const [kind, zones] of byKind) {
      const groups: IslesSouterrainZoneSourceV2[][] = [];
      for (const zone of chainOrder(zones, zoneAt)) {
        const group = groups.length ? groups[groups.length - 1] : null, last = group ? group[group.length - 1] : null;
        const a = last ? zoneAt(last.id) : null, b = zoneAt(zone.id);
        const far = !a || !b || Math.hypot(a.x - b.x, a.z - b.z) > rules.kinds[kind].maxLinkMeters;
        if (!group || group.length >= rules.maxZonesPerNetwork || far) groups.push([zone]);
        else group.push(zone);
      }
      groups.forEach((group, index) => {
        const forbidden = group.some(zone => rules.forbiddenStamps.includes(zone.stamp ?? ""));
        networks.push(buildNetwork(rules, seed, `${land.id}-${kind}-${index + 1}`, land.id, kind, group, zoneAt, forbidden));
      });
    }
  }
  for (const link of rules.links) {
    const candidates = networks.filter(network => network.island === link.island && network.kind === link.kind);
    const target = candidates.find(network => network.zones.includes(link.zone)) ?? candidates[0];
    if (target && !target.linkedPlaces.includes(link.place)) target.linkedPlaces.push(link.place);
  }
  return networks;
}

/** Neighbours of every node, skipping the blocked ones (except `keep`, where one stands). */
function adjacency(network: IslesSouterrainNetworkV2, blocked: ReadonlySet<string>, keep?: string): Map<string, {id: string; meters: number}[]> {
  const out = new Map<string, {id: string; meters: number}[]>(network.nodes.map(node => [node.id, []]));
  const open = (id: string) => id === keep || !blocked.has(id);
  for (const edge of network.edges) {
    if (!open(edge.from) || !open(edge.to)) continue;
    out.get(edge.from)?.push({id: edge.to, meters: edge.meters});
    out.get(edge.to)?.push({id: edge.from, meters: edge.meters});
  }
  return out;
}

/** Nodes reachable from `from` (the blocked ones are walls). */
export function islesSouterrainReachV2(network: IslesSouterrainNetworkV2, from: string, blocked: ReadonlySet<string> = new Set()): Set<string> {
  const graph = adjacency(network, blocked, from), seen = new Set([from]), queue = [from];
  while (queue.length) for (const next of graph.get(queue.pop() as string) ?? []) if (!seen.has(next.id)) { seen.add(next.id); queue.push(next.id); }
  return seen;
}

/** Shortest way from `from` to `to` (Dijkstra), or null. */
export function islesSouterrainPathV2(network: IslesSouterrainNetworkV2, from: string, to: string, blocked: ReadonlySet<string> = new Set()):
  {nodes: string[]; meters: number} | null {
  if (blocked.has(to) && to !== from) return null;
  const graph = adjacency(network, blocked, from), distance = new Map([[from, 0]]), previous = new Map<string, string>(), done = new Set<string>();
  for (;;) {
    let current: string | null = null, best = Infinity;
    for (const [id, meters] of distance) if (!done.has(id) && meters < best) { best = meters; current = id; }
    if (current === null) return null;
    if (current === to) break;
    done.add(current);
    for (const next of graph.get(current) ?? []) {
      const meters = best + next.meters;
      if (meters < (distance.get(next.id) ?? Infinity)) { distance.set(next.id, meters); previous.set(next.id, current); }
    }
  }
  const nodes = [to];
  while (nodes[0] !== from) nodes.unshift(previous.get(nodes[0]) as string);
  return {nodes, meters: round1(distance.get(to) ?? 0)};
}

/** A way under the ground from one zone to another, worth taking: not much longer than the straight line above. */
export interface IslesSouterrainShortcutV2 {
  network: string; fromZone: string; toZone: string; from: string; to: string;
  nodes: string[]; undergroundMeters: number; surfaceMeters: number; ratio: number;
}

/** Shortcuts of a network: for each pair of its zones, the shortest way between their accesses, kept when the ratio to
 * the straight surface distance stays under `shortcut.maxRatio` (on the surface, roads, walls and guards lengthen it). */
export function islesSouterrainShortcutsV2(rules: IslesSouterrainsRulesV2, network: IslesSouterrainNetworkV2, zoneAt: ZoneAt): IslesSouterrainShortcutV2[] {
  const out: IslesSouterrainShortcutV2[] = [];
  const accesses = (zone: string) => network.nodes.filter(node => node.role === "acces" && node.zone === zone);
  for (let i = 0; i < network.zones.length; i++) for (let j = i + 1; j < network.zones.length; j++) {
    let best: IslesSouterrainShortcutV2 | null = null;
    for (const a of accesses(network.zones[i])) for (const b of accesses(network.zones[j])) {
      const path = islesSouterrainPathV2(network, a.id, b.id);
      if (!path) continue;
      const pa = islesSouterrainNodePositionV2(a, zoneAt), pb = islesSouterrainNodePositionV2(b, zoneAt);
      const surface = round1(Math.hypot(pa.x - pb.x, pa.z - pb.z));
      if (surface <= 0) continue;
      if (!best || path.meters < best.undergroundMeters) best = {network: network.id, fromZone: a.zone, toZone: b.zone, from: a.id, to: b.id,
        nodes: path.nodes, undergroundMeters: path.meters, surfaceMeters: surface, ratio: round2(path.meters / surface)};
    }
    if (best && best.surfaceMeters >= rules.shortcut.minSurfaceMeters && best.ratio <= rules.shortcut.maxRatio) out.push(best);
  }
  return out;
}

/** Lairs of the networks, with the caches of the same network. */
export function islesSouterrainLairsV2(networks: IslesSouterrainNetworkV2[]): {network: string; island: string; node: string; label: string; depth: number; caches: number}[] {
  return networks.flatMap(network => network.nodes.filter(node => node.role === "repaire").map(node => ({network: network.id, island: network.island,
    node: node.id, label: node.label, depth: node.depth, caches: network.nodes.filter(item => item.role === "cache").length})));
}

/** Water in each node for a weather type, and the nodes one must swim through or cannot pass. */
export interface IslesSouterrainFloodV2 { weather: string; water: Record<string, number>; swim: string[]; blocked: string[] }

/** Rain reaches a network by its ways in and pools in its lowest galleries: water grows with the rain of the weather
 * type (`flood.weather`), the share the kind lets in and the depth of the node within the network. */
export function islesSouterrainFloodV2(rules: IslesSouterrainsRulesV2, network: IslesSouterrainNetworkV2, weatherType: string | null): IslesSouterrainFloodV2 {
  const k = rules.kinds[network.kind], intensity = rules.flood.weather[weatherType ?? ""] ?? 0;
  const below = network.nodes.filter(node => node.role !== "acces"), depths = below.map(node => node.depth);
  const min = Math.min(...depths), max = Math.max(...depths);
  const water: Record<string, number> = {}, swim: string[] = [], blocked: string[] = [];
  for (const node of network.nodes) {
    const low = node.role === "acces" ? 0 : max === min ? 1 : (node.depth - min) / (max - min);
    const level = round2(intensity * k.floodable * k.floodMaxMeters * low);
    water[node.id] = level;
    if (level > rules.flood.swimMax) blocked.push(node.id);
    else if (level > rules.flood.wadeMax) swim.push(node.id);
  }
  return {weather: weatherType ?? "", water, swim, blocked};
}

/** Where to run when the alert rises: a way out far from the alert, or the lair when none can be reached. */
export interface IslesSouterrainEscapeV2 { kind: "sortie" | "repaire"; target: string; nodes: string[]; meters: number; distanceFromAlert: number }

/** The escape route from a node. Below `alert.escapeMinLevel`, null (no need to run). Above it, the way in reachable
 * (around flooded nodes) farthest from the alert, at least `alert.avoidMeters` (or the search radius) away; failing
 * that, the lair of the network. */
export function islesSouterrainEscapeV2(rules: IslesSouterrainsRulesV2, network: IslesSouterrainNetworkV2, ctx: {
  from: string; alert: {level: number; x: number; z: number; searchRadius?: number}; zoneAt: ZoneAt; flood?: IslesSouterrainFloodV2 | null;
}): IslesSouterrainEscapeV2 | null {
  if (ctx.alert.level < rules.alert.escapeMinLevel) return null;
  const blocked = new Set(ctx.flood?.blocked ?? []), avoid = Math.max(rules.alert.avoidMeters, ctx.alert.searchRadius ?? 0);
  const away = (node: IslesSouterrainNodeV2) => { const at = islesSouterrainNodePositionV2(node, ctx.zoneAt); return round1(Math.hypot(at.x - ctx.alert.x, at.z - ctx.alert.z)); };
  let best: IslesSouterrainEscapeV2 | null = null;
  for (const node of network.nodes) {
    if (node.role !== "acces" || node.id === ctx.from) continue;
    const distance = away(node);
    if (distance < avoid) continue;
    const path = islesSouterrainPathV2(network, ctx.from, node.id, blocked);
    if (!path) continue;
    if (!best || distance > best.distanceFromAlert || (distance === best.distanceFromAlert && path.meters < best.meters))
      best = {kind: "sortie", target: node.id, nodes: path.nodes, meters: path.meters, distanceFromAlert: distance};
  }
  if (best) return best;
  const lair = network.nodes.find(node => node.role === "repaire");
  const path = lair ? islesSouterrainPathV2(network, ctx.from, lair.id, blocked) : null;
  return lair && path ? {kind: "repaire", target: lair.id, nodes: path.nodes, meters: path.meters, distanceFromAlert: away(lair)} : null;
}

/** What one sees in a kind of network: the light, the sight left to humans (a factor of their sight), whether thermal
 * sight stands out, and the sight the Bio-mask should use (`native-red` without the mask). */
export function islesSouterrainVisionV2(rules: IslesSouterrainsRulesV2, kind: string, maskWorn: boolean):
  {light: number; humanSight: number; thermalUseful: boolean; recommended: "normal" | "thermal" | "electro" | "native-red"} {
  const k = rules.kinds[kind], light = k?.light ?? 1, heat = k?.ambientHeat ?? 0;
  const dark = light < rules.vision.thermalBelowLight, hot = heat >= rules.vision.hotAbove;
  const humanSight = round2(rules.vision.humanSightAtDark + (1 - rules.vision.humanSightAtDark) * light);
  return {light, humanSight, thermalUseful: dark && !hot, recommended: !maskWorn ? "native-red" : hot ? "electro" : dark ? "thermal" : "normal"};
}
