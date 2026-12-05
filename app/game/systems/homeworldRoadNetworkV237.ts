/**
 * V237 · Réseau de déplacement versionné du monde natal.
 * No runtime simulation/navigation dependency: geometry, terrain sampling and
 * physical access share this module. V231 remains immutable for old journeys.
 */
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import { explorationSitesV232 } from './homeworldExplorationV232';
import { LIFE_POIS_V227 } from './openWorldLifeV227';
import {
  OPEN_WORLD_V231, REGION_GATES_V231, regionDistrictsV231, terrainDistrictApproachV231,
  terrainRoutesV231, terrainRegionV231, sampleTerrainV231, terrainCollisionV231,
  terrainDetailsInCellV231, type TerrainPointV231, type TerrainSampleV231,
} from './homeworldTerrainV231';

export type RoadNetworkModeV237 = 'foot' | 'vehicle' | 'mount';
export type RoadNetworkKindV237 = 'vehicle-road' | 'foot-trail' | 'mount-pass' | 'unmarked';
export type RoadNetworkRoleV237 = 'radial' | 'frontier' | 'regional-loop' | 'sector-access' | 'site-access' | 'shortcut' | 'natural-corridor';
export interface RoadNetworkRouteV237 {
  id: string;
  label: string;
  kind: RoadNetworkKindV237;
  points: readonly TerrainPointV231[];
  width: number;
  allowedModes: readonly RoadNetworkModeV237[];
  regions: readonly HomeworldRegionIdV68[];
  role: RoadNetworkRoleV237;
  /** Only visible built corridors change the old terrain and remove props.
   * Natural corridors and surveyed site ramps retain the V231 physical ground. */
  constructed: boolean;
}
export const ROAD_NETWORK_STYLES_V237: Readonly<Record<RoadNetworkKindV237, { label: string; color: string }>> = Object.freeze({
  'vehicle-road': { label: 'Chaussée commune · véhicules', color: '#b8a47a' },
  'foot-trail': { label: 'Sentier · à pied uniquement', color: '#8fcba8' },
  'mount-pass': { label: 'Passage · montures uniquement', color: '#d3a6e3' },
  unmarked: { label: 'Corridor naturel · sans trace', color: '#c9bd91' },
});

const ALL_MODES: readonly RoadNetworkModeV237[] = Object.freeze(['foot', 'vehicle', 'mount']);
const REGION_LABELS: Readonly<Record<HomeworldRegionIdV68, string>> = {
  'cold-crown': 'Couronne Froide', 'storm-chain': 'Chaîne des Orages', 'leviathan-coast': 'Côte du Léviathan',
  'forbidden-reserve': 'Réserve Interdite', 'luminous-marshes': 'Marais Luminescents', 'pillar-jungle': 'Jungle des Piliers',
  'glass-desert': 'Désert de Verre', 'thermal-caves': 'Grottes Thermiques', 'ash-marches': 'Marches de Cendre', 'first-city-ruins': 'Première Cité',
};
const SHORTCUT_NAMES: Readonly<Record<HomeworldRegionIdV68, readonly [string, string]>> = {
  'cold-crown': ['Corniche du givre', 'Passe des neiges tassées'],
  'storm-chain': ['Sentier des crêtes', 'Col du basalte'],
  'leviathan-coast': ['Sentier des falaises', 'Passe des ossements'],
  'forbidden-reserve': ['Sentier des balises', 'Passe des gardiens'],
  'luminous-marshes': ['Sentier des îlots', 'Passe des racines'],
  'pillar-jungle': ['Sentier des piliers', 'Passe des troncs anciens'],
  'glass-desert': ['Sentier du verre noir', 'Passe des dunes fermes'],
  'thermal-caves': ['Corniche des fumerolles', 'Passe des cheminées'],
  'ash-marches': ['Sentier des scories', 'Traversée des cendres froides'],
  'first-city-ruins': ['Sentier des colonnes', 'Passage des terrasses'],
};
const REGION_IDS = Object.keys(REGION_GATES_V231) as HomeworldRegionIdV68[];
const EPS = 1e-7;
const INDEX_CELL = 2048;
const GRADE_SHOULDER = 180;
const PHYSICAL_SAMPLE_STEP = 4;
const MAX_PHYSICAL_SAMPLES = 1024;
const distance = (a: TerrainPointV231, b: TerrainPointV231) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const lerp = (a: TerrainPointV231, b: TerrainPointV231, t: number): TerrainPointV231 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
function projection(p: TerrainPointV231, a: TerrainPointV231, b: TerrainPointV231) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return { point: lerp(a, b, t), t };
}
const segmentDistance = (p: TerrainPointV231, a: TerrainPointV231, b: TerrainPointV231) => distance(p, projection(p, a, b).point);
const insideWorld = (p: TerrainPointV231, radius: number) => Number.isFinite(p.x) && Number.isFinite(p.y)
  && p.x >= radius && p.y >= radius && p.x <= OPEN_WORLD_V231.width - radius && p.y <= OPEN_WORLD_V231.height - radius;

/** A point at half the travelled polyline length, useful for an atlas landmark. */
export function roadNetworkMidpointV237(route: Pick<RoadNetworkRouteV237, 'points'>): TerrainPointV231 {
  const points = route.points;
  if (!points.length) return { x: 0, y: 0 };
  let remaining = points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0) / 2;
  for (let i = 1; i < points.length; i++) {
    const length = distance(points[i - 1], points[i]);
    if (remaining <= length) return lerp(points[i - 1], points[i], length ? remaining / length : 0);
    remaining -= length;
  }
  return { ...points[points.length - 1] };
}

function bowed(a: TerrainPointV231, b: TerrainPointV231, bend: number): TerrainPointV231[] {
  const length = distance(a, b) || 1, nx = -(b.y - a.y) / length, ny = (b.x - a.x) / length;
  return [a, ...[1 / 3, 2 / 3].map(t => {
    const p = lerp(a, b, t);
    return { x: clamp(p.x + nx * bend, 300, OPEN_WORLD_V231.width - 300), y: clamp(p.y + ny * bend, 300, OPEN_WORLD_V231.height - 300) };
  }), b];
}
function freezeRoute(route: RoadNetworkRouteV237): RoadNetworkRouteV237 {
  return Object.freeze({ ...route, points: Object.freeze(route.points.map(p => Object.freeze({ x: p.x, y: p.y }))),
    allowedModes: Object.freeze([...route.allowedModes]), regions: Object.freeze([...route.regions]) });
}
function buildNetwork(): readonly RoadNetworkRouteV237[] {
  const routes: RoadNetworkRouteV237[] = [];
  const add = (route: RoadNetworkRouteV237) => { routes.push(freezeRoute(route)); };
  for (const old of terrainRoutesV231()) {
    const poi = LIFE_POIS_V227.find(p => old.id === 'approach-' + p.id);
    const district = regionDistrictsV231().find(d => old.id === 'approach-' + d.id);
    const regions = poi ? [poi.region] : district ? [district.region] : REGION_IDS.filter(region => old.id.includes(region));
    if (!regions.length) {
      const endpointRegion = terrainRegionV231(old.points[old.points.length - 1]);
      if (!endpointRegion) throw new Error('Unassigned V237 route: ' + old.id);
      regions.push(endpointRegion);
    }
    const region = regions[0], natural = old.kind === 'approach' && (region === 'glass-desert'
      || old.id === 'approach-cold-crown-district-5' || old.id === 'approach-ash-marches-district-6');
    const destination = district?.name ?? poi?.label ?? REGION_LABELS[region];
    const role: RoadNetworkRoleV237 = old.kind === 'road' ? 'radial' : old.kind === 'trail' ? 'frontier' : natural ? 'natural-corridor' : 'sector-access';
    add({ id: 'v237-' + old.id, label: natural ? 'Sans trace · ' + destination
      : role === 'radial' ? 'Grande chaussée · ' + REGION_LABELS[region]
        : role === 'frontier' ? 'Liaison · ' + regions.map(r => REGION_LABELS[r]).join(' — ')
          : 'Accès · ' + destination,
      kind: natural ? 'unmarked' : 'vehicle-road', role, regions, points: old.points,
      width: natural ? 80 : role === 'radial' ? 280 : role === 'frontier' ? 240 : 180,
      allowedModes: ALL_MODES, constructed: !natural });
  }
  // The missing southern/central links close a lateral triangle. These do not
  // return to the capital, and their bends remain distinct from the old spokes.
  const laterals: readonly [HomeworldRegionIdV68, HomeworldRegionIdV68, number][] = [
    ['first-city-ruins', 'pillar-jungle', 950], ['first-city-ruins', 'glass-desert', -1100],
    ['pillar-jungle', 'glass-desert', 1400],
  ];
  for (const [a, b, bend] of laterals) add({ id: 'v237-lateral-' + a + '-' + b, label: 'Traverse · ' + REGION_LABELS[a] + ' — ' + REGION_LABELS[b],
    kind: 'vehicle-road', role: 'frontier', regions: [a, b], points: bowed(REGION_GATES_V231[a], REGION_GATES_V231[b], bend),
    width: 240, allowedModes: ALL_MODES, constructed: true });

  const rings = new Map<HomeworldRegionIdV68, TerrainPointV231[]>();
  for (const [ri, region] of REGION_IDS.entries()) {
    const gate = REGION_GATES_V231[region];
    const approaches = regionDistrictsV231(region).map(terrainDistrictApproachV231)
      .sort((a, b) => Math.atan2(a.y - gate.y, a.x - gate.x) - Math.atan2(b.y - gate.y, b.x - gate.x));
    rings.set(region, approaches);
    const points: TerrainPointV231[] = [];
    for (let i = 0; i < approaches.length; i++) {
      const a = approaches[i], b = approaches[(i + 1) % approaches.length];
      const bend = Math.min(240, distance(a, b) * .055) * (ri % 2 ? 1 : -1);
      points.push(...bowed(a, b, bend).slice(i ? 1 : 0));
    }
    add({ id: 'v237-loop-' + region, label: 'Boucle des six secteurs · ' + REGION_LABELS[region], kind: 'vehicle-road', role: 'regional-loop',
      regions: [region], points, width: 220, allowedModes: ALL_MODES, constructed: true });
  }

  // Preserve every surveyed ramp and the V232 detour. In the desert these are
  // navigable bearings, never an invisible constructed road through a hazard.
  for (const site of explorationSitesV232()) if (site.approach.length > 1) add({
    id: 'v237-site-' + site.id, label: 'Accès partagé · ' + site.label, kind: site.region === 'glass-desert' ? 'unmarked' : 'vehicle-road',
    role: 'site-access', regions: [site.region], points: site.approach, width: 80, allowedModes: ALL_MODES, constructed: false,
  });

  // Two non-adjacent chords per loop. Their middle is deliberately clear of all
  // shared corridors, so exclusive access is observable rather than hidden by
  // an old road. Slight symmetric bends keep the midpoint deterministic.
  for (const region of REGION_IDS) {
    const ring = rings.get(region)!;
    for (const [kind, start, end] of [['foot-trail', 0, 2], ['mount-pass', 3, 5]] as const) {
      const a = ring[start], b = ring[end], center = lerp(a, b, .5), length = distance(a, b) || 1;
      const nx = -(b.y - a.y) / length, ny = (b.x - a.x) / length;
      let midpoint: TerrainPointV231 | null = null;
      for (const offset of [0, 180, -180, 360, -360, 600, -600, 900, -900, 1300, -1300, 1700, -1700]) {
        const candidate = { x: center.x + nx * offset, y: center.y + ny * offset };
        if (!insideWorld(candidate, 300) || terrainRegionV231(candidate) !== region) continue;
        if (routes.some(route => route.points.slice(1).some((p, i) => segmentDistance(candidate, route.points[i], p) < route.width / 2 + 90))) continue;
        midpoint = candidate; break;
      }
      if (!midpoint) throw new Error('No independent V237 shortcut midpoint in ' + region + ' / ' + kind);
      add({ id: 'v237-' + kind + '-' + region, label: SHORTCUT_NAMES[region][kind === 'foot-trail' ? 0 : 1] + ' · ' + REGION_LABELS[region],
        kind, role: 'shortcut', regions: [region], points: [a, midpoint, b], width: kind === 'foot-trail' ? 52 : 88,
        allowedModes: kind === 'foot-trail' ? ['foot'] : ['mount'], constructed: true });
    }
  }
  return Object.freeze(routes);
}

const NETWORK = buildNetwork();
export const roadNetworkRoutesV237 = (): readonly RoadNetworkRouteV237[] => NETWORK;
export const roadNetworkActiveV237 = (context?: { worldVersion?: number; roadNetworkVersion?: number }): boolean =>
  context?.worldVersion === 231 && context.roadNetworkVersion === 237;

interface RoadSegment { route: RoadNetworkRouteV237; a: TerrainPointV231; b: TerrainPointV231 }
const SEGMENTS: readonly RoadSegment[] = NETWORK.flatMap(route => route.points.slice(1).map((b, i) => ({ route, a: route.points[i], b })));
const segmentIndex = new Map<string, number[]>();
for (let id = 0; id < SEGMENTS.length; id++) {
  const s = SEGMENTS[id], pad = s.route.width / 2 + GRADE_SHOULDER + 128;
  for (let x = Math.floor((Math.min(s.a.x, s.b.x) - pad) / INDEX_CELL); x <= Math.floor((Math.max(s.a.x, s.b.x) + pad) / INDEX_CELL); x++)
    for (let y = Math.floor((Math.min(s.a.y, s.b.y) - pad) / INDEX_CELL); y <= Math.floor((Math.max(s.a.y, s.b.y) + pad) / INDEX_CELL); y++) {
      const key = x + ':' + y, ids = segmentIndex.get(key) ?? []; ids.push(id); segmentIndex.set(key, ids);
    }
}
function nearbySegments(p: TerrainPointV231): readonly number[] {
  return segmentIndex.get(Math.floor(p.x / INDEX_CELL) + ':' + Math.floor(p.y / INDEX_CELL)) ?? [];
}
function sweptSegments(a: TerrainPointV231, b: TerrainPointV231): readonly number[] {
  if (Math.floor(a.x / INDEX_CELL) === Math.floor(b.x / INDEX_CELL) && Math.floor(a.y / INDEX_CELL) === Math.floor(b.y / INDEX_CELL)) return nearbySegments(a);
  const ids = new Set<number>();
  for (let x = Math.floor(Math.min(a.x, b.x) / INDEX_CELL); x <= Math.floor(Math.max(a.x, b.x) / INDEX_CELL); x++)
    for (let y = Math.floor(Math.min(a.y, b.y) / INDEX_CELL); y <= Math.floor(Math.max(a.y, b.y) / INDEX_CELL); y++)
      for (const id of segmentIndex.get(x + ':' + y) ?? []) ids.add(id);
  return [...ids];
}
/** Shared roads take precedence at genuine overlapping junctions. */
export function roadNetworkAtV237(p: TerrainPointV231, margin = 0): RoadNetworkRouteV237 | null {
  let nearest: RoadNetworkRouteV237 | null = null, best = Infinity;
  for (const id of nearbySegments(p)) {
    const s = SEGMENTS[id], d = segmentDistance(p, s.a, s.b);
    if (d > s.route.width / 2 + margin) continue;
    const score = (s.route.allowedModes.length === 3 ? 0 : 10000) + d / s.route.width;
    if (score < best) { nearest = s.route; best = score; }
  }
  return nearest;
}

type Interval = [number, number];
function intersect(a: Interval | null, b: Interval | null): Interval | null {
  if (!a || !b) return null;
  const low = Math.max(a[0], b[0]), high = Math.min(a[1], b[1]);
  return low <= high + EPS ? [low, high] : null;
}
function linearInterval(start: number, delta: number, low: number, high: number): Interval | null {
  if (Math.abs(delta) < EPS) return start >= low - EPS && start <= high + EPS ? [0, 1] : null;
  const a = (low - start) / delta, b = (high - start) / delta;
  return intersect([Math.min(a, b), Math.max(a, b)], [0, 1]);
}
function circleInterval(from: TerrainPointV231, to: TerrainPointV231, center: TerrainPointV231, radius: number): Interval | null {
  const dx = to.x - from.x, dy = to.y - from.y, px = from.x - center.x, py = from.y - center.y;
  const aa = dx * dx + dy * dy, bb = 2 * (px * dx + py * dy), cc = px * px + py * py - radius * radius;
  if (aa < EPS) return cc <= EPS ? [0, 1] : null;
  const discriminant = bb * bb - 4 * aa * cc;
  if (discriminant < -EPS) return null;
  const root = Math.sqrt(Math.max(0, discriminant));
  return intersect([(-bb - root) / (2 * aa), (-bb + root) / (2 * aa)], [0, 1]);
}
function mergeIntervals(intervals: Interval[]): Interval[] {
  const merged: Interval[] = [];
  for (const next of intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    const last = merged[merged.length - 1];
    if (last && next[0] <= last[1] + EPS) last[1] = Math.max(last[1], next[1]); else merged.push([...next]);
  }
  return merged;
}
/** Exact intervals occupied by a moving circle around a line segment. This
 * prevents a fast actor crossing a restricted strip between two free endpoints. */
function capsuleIntervals(from: TerrainPointV231, to: TerrainPointV231, segment: RoadSegment, radius: number): Interval[] {
  if (radius < 0) return [];
  const dx = segment.b.x - segment.a.x, dy = segment.b.y - segment.a.y, length = Math.hypot(dx, dy);
  if (length < EPS) { const only = circleInterval(from, to, segment.a, radius); return only ? [only] : []; }
  const tx = dx / length, ty = dy / length, px = from.x - segment.a.x, py = from.y - segment.a.y, vx = to.x - from.x, vy = to.y - from.y;
  const strip = intersect(linearInterval(px * tx + py * ty, vx * tx + vy * ty, 0, length),
    linearInterval(-px * ty + py * tx, -vx * ty + vy * tx, -radius, radius));
  return mergeIntervals([strip, circleInterval(from, to, segment.a, radius), circleInterval(from, to, segment.b, radius)].filter((i): i is Interval => !!i));
}
function fullyCovered(interval: Interval, covers: readonly Interval[]): boolean {
  let position = interval[0];
  for (const cover of covers) {
    if (cover[1] < position - EPS) continue;
    if (cover[0] > position + EPS) return false;
    position = Math.max(position, cover[1]);
    if (position >= interval[1] - EPS) return true;
  }
  return position >= interval[1] - EPS;
}
export interface RoadNetworkAccessV237 { blocked: boolean; route: RoadNetworkRouteV237 | null; reason: string | null }
export function roadNetworkAccessV237(p: TerrainPointV231, mode: RoadNetworkModeV237, radius = 20, from: TerrainPointV231 = p): RoadNetworkAccessV237 {
  if (!insideWorld(p, radius) || !insideWorld(from, radius)) return { blocked: true, route: null, reason: 'Ce passage sort de la zone praticable.' };
  const candidates = sweptSegments(from, p);
  const forbidden = candidates.filter(id => !SEGMENTS[id].route.allowedModes.includes(mode));
  if (!forbidden.length) return { blocked: false, route: roadNetworkAtV237(p), reason: null };
  const shared = mergeIntervals(candidates.filter(id => SEGMENTS[id].route.allowedModes.length === 3)
    .flatMap(id => capsuleIntervals(from, p, SEGMENTS[id], SEGMENTS[id].route.width / 2 - radius)));
  for (const id of forbidden) {
    const segment = SEGMENTS[id];
    if (capsuleIntervals(from, p, segment, segment.route.width / 2 + radius).some(interval => !fullyCovered(interval, shared))) return {
      blocked: true, route: segment.route, reason: segment.route.kind === 'foot-trail'
        ? 'Passage réservé aux chasseurs à pied.' : 'Passage réservé aux montures.',
    };
  }
  return { blocked: false, route: roadNetworkAtV237(p), reason: null };
}

/** Same corridor used by rendering and collision; a prop touching a constructed
 * road is removed in both. Unmarked bearings never remove terrain or props. */
export function roadNetworkClearsObstacleV237(center: TerrainPointV231, radius = 0): boolean {
  return nearbySegments(center).some(id => {
    const segment = SEGMENTS[id];
    return segment.route.constructed && segmentDistance(center, segment.a, segment.b) <= segment.route.width / 2 + radius;
  });
}
export function sampleRoadTerrainV237(p: TerrainPointV231): TerrainSampleV231 {
  const sample = sampleTerrainV231(p);
  let heightFactor = 1;
  for (const id of nearbySegments(p)) {
    const segment = SEGMENTS[id]; if (!segment.route.constructed) continue;
    const d = segmentDistance(p, segment.a, segment.b), half = segment.route.width / 2;
    if (d <= half) return { ...sample, elevation: 0, traction: 1, damage: 0, blocked: false, surface: 'ground', featureId: segment.route.id };
    heightFactor = Math.min(heightFactor, clamp((d - half) / GRADE_SHOULDER, 0, 1));
  }
  return heightFactor < 1 ? { ...sample, elevation: sample.elevation * heightFactor } : sample;
}
function pointCollision(p: TerrainPointV231, radius: number, mode: RoadNetworkModeV237): boolean {
  const constructed = nearbySegments(p).some(id => {
    const s = SEGMENTS[id]; return s.route.constructed && s.route.allowedModes.includes(mode) && segmentDistance(p, s.a, s.b) <= s.route.width / 2 - radius + EPS;
  });
  if (constructed) return false;
  if (terrainCollisionV231(p, radius)) return true;
  const cell = OPEN_WORLD_V231.cell, cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell);
  for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) {
    for (const obstacle of terrainDetailsInCellV231(x, y)) {
      if (roadNetworkClearsObstacleV237(obstacle, obstacle.radius)) continue;
      if (distance(p, obstacle) < radius + obstacle.radius) return true;
    }
  }
  return false;
}
/** Static movement collision, including continuous access gating. Long arbitrary
 * moves outside one constructed corridor are conservatively refused once the
 * bounded four-unit sweep would be exceeded; normal fixed-tick movement is tiny.
 */
export function roadNetworkCollisionV237(p: TerrainPointV231, radius = 20, mode: RoadNetworkModeV237 = 'vehicle', from: TerrainPointV231 = p): boolean {
  if (roadNetworkAccessV237(p, mode, radius, from).blocked) return true;
  const candidates = sweptSegments(from, p);
  if (candidates.some(id => {
    const s = SEGMENTS[id], half = s.route.width / 2 - radius;
    return s.route.constructed && s.route.allowedModes.includes(mode) && half >= 0
      && segmentDistance(from, s.a, s.b) <= half + EPS && segmentDistance(p, s.a, s.b) <= half + EPS;
  })) return false; // A capsule is convex: every intermediate point is covered.
  const count = Math.max(1, Math.ceil(distance(from, p) / PHYSICAL_SAMPLE_STEP));
  if (count > MAX_PHYSICAL_SAMPLES) return true;
  let previousHeight = sampleRoadTerrainV237(from).elevation;
  for (let i = 0; i <= count; i++) {
    const point = lerp(from, p, i / count), height = sampleRoadTerrainV237(point).elevation;
    if (pointCollision(point, radius, mode) || Math.abs(height - previousHeight) > 18) return true;
    previousHeight = height;
  }
  return false;
}
