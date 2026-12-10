/** V242 · Ten late-game outdoor extensions, in separate local coordinates.
 * Original territories of this game's clans. No existing V231 ground is moved.
 * Geometry, encounters, routes and the renderer share these definitions.
 */
import { HOMEWORLD_REGION_IDS_V68, HOMEWORLD_REGIONS_V68, type HomeworldRegionIdV68 } from './homeworldRegionsV68';
import { OPEN_WORLD_V231, REGION_GATES_V231, regionDistrictsV231, terrainDistrictApproachV231 } from './homeworldTerrainV231';
import { roadNetworkCollisionV237, sampleRoadTerrainV237 } from './homeworldRoadNetworkV237';
import type { Vec } from './homeworldOpenWorldV225';
import type { InstanceEntranceV241, InstanceZoneV241 } from './homeworldInstancesV241';
import type { InstanceRouteV241, InstanceWaypointV241 } from './homeworldInstanceNavigationV241';

export type EliteRoadKindV242 = 'vehicle-road' | 'foot-trail' | 'mount-trail' | 'natural-corridor';
export interface EliteRoadV242 { id: string; label: string; kind: EliteRoadKindV242; width: number; points: readonly Vec[]; constructed: boolean; allowedModes: readonly ('foot' | 'mount' | 'vehicle')[] }
export interface EliteDistrictV242 extends Vec { id: string; label: string; radius: number; tier: 'elite' | 'boss' | 'giant' | 'world-boss' }
export interface EliteEncounterSiteV242 extends Vec { id: string; region: HomeworldRegionIdV68; label: string; kind: 'patrol' | 'boss' | 'giant' | 'world-boss'; radius: number }
export interface EliteHazardV242 extends Vec { id: string; width: number; height: number; kind: 'water' | 'lava' | 'crevasse' | 'spores' | 'steam'; blocked: boolean; damage: number; label: string }
export interface EliteDetailV242 extends Vec { id: string; radius: number; sprite: string; width: number }
export interface EliteZoneV242 extends Omit<InstanceZoneV241, 'kind' | 'layout' | 'region'> {
  kind: 'elite-wilds'; layout: 'elite'; region: HomeworldRegionIdV68;
  districts: readonly EliteDistrictV242[]; routes: readonly EliteRoadV242[]; hazards: readonly EliteHazardV242[];
  encounters: readonly EliteEncounterSiteV242[];
  originalRegionArea: number; minimumWalkableArea: number; groundAsset: string; detailAsset: string; waystationAsset: string;
}
const ROOT = '/game/homeworld/traversal-v231/';
const CELL = 1024, EDGE = 64, MAX_DETAIL_RADIUS = 74;
export const ELITE_DETAIL_CACHE_LIMIT_V242 = 384;
export const ELITE_CELL_SIZE_V242 = CELL;
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const hash = (x: number, y: number, salt: number) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt, 1274126177);
  n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const segmentDistance = (p: Vec, a: Vec, b: Vec) => {
  const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
};
const regionContent: Readonly<Record<HomeworldRegionIdV68, { label: string; sectors: readonly string[]; material: string; detail: string; hazard: EliteHazardV242['kind'] }>> = {
  'cold-crown': { label: 'Hautes Terres du Dernier Givre', sectors: ['Camp des souffles', 'Dents des anciens', 'Lac des crocs gelés', 'Faille du grand dos', 'Crêtes des veilleurs', 'Couronne du blanc éternel'], material: 'ground-frost', detail: 'ice-crevasse', hazard: 'crevasse' },
  'storm-chain': { label: 'Massif des Tonnerres Anciens', sectors: ['Relais des paratonnerres', 'Défilé des trois voix', 'Aiguilles de la foudre', 'Plateau du marche-orage', 'Cols des vigies', 'Caldeira du ciel brisé'], material: 'ground-basalt', detail: 'storm-basalt-ridge', hazard: 'steam' },
  'leviathan-coast': { label: 'Rivages des Léviathans Anciens', sectors: ['Grève des guetteurs', 'Arches de l’écume', 'Delta des fanons géants', 'Banc du grand dos', 'Lagune des chasseurs', 'Crique du premier léviathan'], material: 'ground-coast', detail: 'coast-tidal-rock', hazard: 'water' },
  'forbidden-reserve': { label: 'Enclos Sauvages du Confinement', sectors: ['Poste des balises', 'Vallée des spécimens', 'Ruisseaux du silence', 'Plateau de la rupture', 'Gorges des gardiens', 'Enclos du prédateur souverain'], material: 'ground-jungle', detail: 'reserve-stone-arch', hazard: 'spores' },
  'luminous-marshes': { label: 'Grandes Tourbières Luminescentes', sectors: ['Halte des lanternes', 'Vasques des voix basses', 'Îlots des racines hautes', 'Roselière des mille mâchoires', 'Confluence des veilleurs', 'Cœur de la mangrove ancienne'], material: 'ground-marsh', detail: 'marsh-root-island', hazard: 'water' },
  'pillar-jungle': { label: 'Canopée des Piliers Primordiaux', sectors: ['Relais des hautes branches', 'Ravin du chasseur couronné', 'Cascades du silence vert', 'Plateau du brise-pilier', 'Arches des lianes', 'Sanctuaire de la canopée'], material: 'ground-jungle', detail: 'jungle-pillar-tree', hazard: 'spores' },
  'glass-desert': { label: 'Mer de Verre des Anciens', sectors: ['Citerne des longues marches', 'Canyon des reflets noirs', 'Dunes du souffle sec', 'Fosse du dévoreur de mesas', 'Col des épaves scellées', 'Bassin du souverain des sables'], material: 'ground-glass-sand', detail: 'glass-spire-cluster', hazard: 'crevasse' },
  'thermal-caves': { label: 'Plateaux du Cœur Chaud', sectors: ['Forge de campagne', 'Gorge des fumerolles', 'Forêt des cheminées', 'Caldeira du porteur de braise', 'Sources des artisans', 'Bassin de la forge primitive'], material: 'ground-sulfur', detail: 'thermal-vent', hazard: 'steam' },
  'ash-marches': { label: 'Marches des Coulées Immémoriales', sectors: ['Halte des porte-cendres', 'Crête du croc de scorie', 'Delta des coulées', 'Plateau du titan de basalte', 'Chaussée des fourneaux', 'Lac du cœur incandescent'], material: 'ground-basalt', detail: 'ash-lava-fissure', hazard: 'lava' },
  'first-city-ruins': { label: 'Acropole des Premières Chasses', sectors: ['Camp des archives', 'Cour des masques brisés', 'Aqueduc des anciens', 'Terrasse du colosse gardien', 'Jardins des pierres muettes', 'Cœur de la Première Cité'], material: 'ground-ruins', detail: 'ancient-hunt-obelisk', hazard: 'crevasse' },
};

/** Sutherland–Hodgman clipping against the exact nearest-gate half planes. */
export function originalRegionPolygonV242(region: HomeworldRegionIdV68): readonly Vec[] {
  let polygon: Vec[] = [{ x: 0, y: 0 }, { x: OPEN_WORLD_V231.width, y: 0 }, { x: OPEN_WORLD_V231.width, y: OPEN_WORLD_V231.height }, { x: 0, y: OPEN_WORLD_V231.height }];
  const own = REGION_GATES_V231[region];
  for (const otherId of HOMEWORLD_REGION_IDS_V68) {
    if (otherId === region) continue;
    const other = REGION_GATES_V231[otherId], nx = 2 * (other.x - own.x), ny = 2 * (other.y - own.y);
    const boundary = other.x * other.x + other.y * other.y - own.x * own.x - own.y * own.y;
    const next: Vec[] = [];
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], b = polygon[(i + 1) % polygon.length], da = nx * a.x + ny * a.y - boundary, db = nx * b.x + ny * b.y - boundary;
      if (da <= 1e-7) next.push(a);
      if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); next.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); }
    }
    polygon = next;
  }
  return Object.freeze(polygon.map(point => Object.freeze(point)));
}
const cross = (a: Vec, b: Vec) => a.x * b.y - a.y * b.x;
/** Exact circle/polygon area, including curved capital boundary, with double precision. */
function circlePolygonArea(polygon: readonly Vec[], center: Vec, radius: number): number {
  let area = 0;
  for (let i = 0; i < polygon.length; i++) {
    const a = { x: polygon[i].x - center.x, y: polygon[i].y - center.y }, next = polygon[(i + 1) % polygon.length];
    const b = { x: next.x - center.x, y: next.y - center.y }, dx = b.x - a.x, dy = b.y - a.y;
    const A = dx * dx + dy * dy, B = 2 * (a.x * dx + a.y * dy), C = a.x * a.x + a.y * a.y - radius * radius;
    const cuts = [0, 1], discriminant = B * B - 4 * A * C;
    if (A && discriminant > 0) for (const t of [(-B - Math.sqrt(discriminant)) / (2 * A), (-B + Math.sqrt(discriminant)) / (2 * A)]) if (t > 0 && t < 1) cuts.push(t);
    cuts.sort((x, y) => x - y);
    for (let k = 1; k < cuts.length; k++) {
      const p = { x: a.x + dx * cuts[k - 1], y: a.y + dy * cuts[k - 1] }, q = { x: a.x + dx * cuts[k], y: a.y + dy * cuts[k] };
      const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
      area += mid.x * mid.x + mid.y * mid.y <= radius * radius + 1e-7 ? cross(p, q) / 2 : radius * radius * Math.atan2(cross(p, q), p.x * q.x + p.y * q.y) / 2;
    }
  }
  return Math.abs(area);
}
const areas = new Map<HomeworldRegionIdV68, number>();
export function originalRegionAreaV242(region: HomeworldRegionIdV68): number {
  const cached = areas.get(region); if (cached !== undefined) return cached;
  const polygon = originalRegionPolygonV242(region);
  const area = Math.abs(polygon.reduce((sum, p, i) => sum + cross(p, polygon[(i + 1) % polygon.length]), 0)) / 2
    - circlePolygonArea(polygon, OPEN_WORLD_V231.capital, OPEN_WORLD_V231.capital.radius);
  areas.set(region, area); return area;
}
const zones = new Map<HomeworldRegionIdV68, EliteZoneV242>();
function regionOf(id: string): HomeworldRegionIdV68 | null {
  const region = id.startsWith('elite-') ? id.slice(6) : id;
  return HOMEWORLD_REGION_IDS_V68.includes(region as HomeworldRegionIdV68) ? region as HomeworldRegionIdV68 : null;
}
function makeZone(region: HomeworldRegionIdV68): EliteZoneV242 {
  const content = regionContent[region], source = HOMEWORLD_REGIONS_V68[region], area = originalRegionAreaV242(region);
  const width = Math.ceil(Math.sqrt(area * 1.9 * 1.35) / CELL) * CELL, height = Math.ceil(Math.sqrt(area * 1.9 / 1.35) / CELL) * CELL;
  const id = 'elite-' + region, spawn = Object.freeze({ x: 650, y: 900 });
  const centers = [{ x: 2500, y: 2100 }, { x: width * .38, y: height * .18 }, { x: width * .76, y: height * .17 },
    { x: width * .78, y: height * .53 }, { x: width * .39, y: height * .65 }, { x: width * .82, y: height * .86 }];
  const tiers = ['elite', 'boss', 'elite', 'giant', 'elite', 'world-boss'] as const;
  const districts = centers.map((point, index) => Object.freeze({ ...point, id: `${id}-district-${index + 1}`, label: content.sectors[index], radius: index === 5 ? 2100 : 1350, tier: tiers[index] }));
  const edges: readonly [number, number, EliteRoadKindV242][] = [[-1, 0, 'vehicle-road'], [0, 1, 'vehicle-road'], [1, 2, 'vehicle-road'], [2, 3, 'vehicle-road'],
    [3, 4, 'vehicle-road'], [4, 0, 'natural-corridor'], [4, 5, 'vehicle-road'], [3, 5, 'mount-trail'], [1, 4, 'foot-trail'], [0, 2, 'natural-corridor']];
  const routes = edges.map(([a, b, kind], index) => {
    const from = a < 0 ? spawn : centers[a], to = centers[b];
    // Wide road bends establish a connected circuit; unmarked corridors never draw a painted stripe.
    const mid = { x: from.x + (to.x - from.x) * .5, y: from.y + (to.y - from.y) * .5 + (a < 0 ? 0 : (index % 2 ? 1 : -1) * 350) };
    return Object.freeze({ id: `${id}-route-${index + 1}`, label: kind === 'vehicle-road' ? 'Piste des convois de chasse' : kind === 'foot-trail' ? 'Sentier des éclaireurs' : kind === 'mount-trail' ? 'Passage des pisteurs montés' : 'Corridor naturel praticable',
      kind, constructed: kind !== 'natural-corridor', width: kind === 'vehicle-road' ? 280 : kind === 'foot-trail' ? 76 : kind === 'mount-trail' ? 150 : 220,
      allowedModes: Object.freeze(kind === 'foot-trail' ? ['foot'] as const : kind === 'mount-trail' ? ['mount'] as const : ['foot', 'mount', 'vehicle'] as const),
      points: Object.freeze([Object.freeze({ ...from }), Object.freeze(mid), Object.freeze({ ...to })]) });
  });
  const hazardPositions = [[.24, .33, .10, .05], [.56, .28, .07, .16], [.52, .82, .12, .055], [.78, .68, .06, .07]];
  const hazards = hazardPositions.map(([x, y, w, h], index) => Object.freeze({ id: `${id}-hazard-${index + 1}`, x: width * x, y: height * y, width: width * w, height: height * h,
    kind: content.hazard, blocked: content.hazard === 'water' || content.hazard === 'lava' || content.hazard === 'crevasse', damage: content.hazard === 'lava' ? 18 : content.hazard === 'steam' ? 9 : content.hazard === 'spores' ? 5 : 0,
    label: content.hazard === 'water' ? 'Eaux profondes · passages surélevés' : content.hazard === 'lava' ? 'Coulée active · chaussées de basalte' : content.hazard === 'crevasse' ? 'Faille · passages étroits' : content.hazard === 'steam' ? 'Fumerolles · danger intermittent' : 'Nuage de spores · danger intermittent' }));
  const encounters: EliteEncounterSiteV242[] = districts.map((d, index) => ({ x: d.x, y: d.y, id: `${id}-encounter-${index + 1}`, region, label: d.label,
    kind: d.tier === 'elite' ? 'patrol' : d.tier, radius: d.tier === 'world-boss' ? 1700 : d.tier === 'giant' ? 1000 : 680 }));
  // Four additional patrol sites occupy route junctions, all with deterministic clear ground.
  for (const [index, routeIndex] of [1, 2, 4, 6].entries()) { const point = routes[routeIndex].points[1]; encounters.push({ ...point,
    id: `${id}-patrol-${index + 1}`, region, label: 'Territoire de chasse · ' + content.sectors[index + 1], kind: 'patrol', radius: 600 }); }
  // Entry patrol is close enough to establish the danger without attacking the return point.
  encounters.push({ x: 1800, y: 1600, id: `${id}-approach-patrol`, region, label: 'Sentinelles de la lisière', kind: 'patrol', radius: 500 });
  const features = [
    { x: 920, y: 750, id: id + '-base-rest', kind: 'rest' as const, label: 'Camp de retour', text: 'Le camp garde le passage vers la région. Les prises ne sont consignées qu’au retour.' },
    ...districts.map((d, i) => ({ x: d.x - 240, y: d.y + 250, id: id + '-record-' + (i + 1), kind: 'record' as const, label: 'Relever · ' + d.label,
      text: `Tu consignes ${d.label.toLocaleLowerCase('fr-FR')}, les voies d’approche et les traces des grandes proies de ${source.name}.` })),
    { x: districts[4].x - 420, y: districts[4].y - 320, id: id + '-forward-rest', kind: 'rest' as const, label: 'Bivouac avancé', text: 'Une halte protégée sur la boucle des chasseurs. Le repos reste limité pendant cette sortie.' },
  ];
  // A deliberately pessimistic bound: all cells filled with three maximum-size obstacles,
  // all hazards removed, including overlapping portions and bridge clearances twice.
  const maxObstacles = Math.ceil(width / CELL) * Math.ceil(height / CELL) * 3;
  const mountOnlyArea = routes.filter(route => route.kind === 'mount-trail').reduce((sum, route) => sum
    + route.points.slice(1).reduce((length, p, i) => length + distance(p, route.points[i]), 0) * (route.width + 24) + Math.PI * (route.width / 2 + 12) ** 2, 0);
  const minimumWalkableArea = (width - 2 * (EDGE + 12)) * (height - 2 * (EDGE + 12)) - maxObstacles * Math.PI * (MAX_DETAIL_RADIUS + 12) ** 2
    - hazards.reduce((sum, h) => sum + (h.width + 24) * (h.height + 24), 0) - mountOnlyArea;
  const zone: EliteZoneV242 = Object.freeze({ id, complexId: id, label: content.label, kind: 'elite-wilds', region, level: 0, layout: 'elite', width, height, spawn,
    floors: Object.freeze([{ x: EDGE, y: EDGE, width: width - 2 * EDGE, height: height - 2 * EDGE, kind: 'room' as const }]), obstacles: Object.freeze([]),
    portals: Object.freeze([{ id: id + '-return', label: 'Revenir dans ' + source.name, kind: 'exit' as const, x: 420, y: 900, targetZoneId: null, spawn }]),
    features: Object.freeze(features.map(f => Object.freeze(f))), palette: Object.freeze({ ground: source.groundColor, wall: '#19241f', accent: source.accent }),
    districts: Object.freeze(districts), routes: Object.freeze(routes), hazards: Object.freeze(hazards), encounters: Object.freeze(encounters.map(e => Object.freeze(e))),
    originalRegionArea: area, minimumWalkableArea, groundAsset: ROOT + content.material + '.webp', detailAsset: ROOT + content.detail + '.webp',
    waystationAsset: '/game/homeworld/traversal-v232/' + region + '-waystation.webp' });
  return zone;
}
export function eliteZoneV242(id: string): EliteZoneV242 | null {
  const region = regionOf(id); if (!region) return null;
  let zone = zones.get(region); if (!zone) { zone = makeZone(region); zones.set(region, zone); } return zone;
}
export const eliteZonesV242 = (): readonly EliteZoneV242[] => HOMEWORLD_REGION_IDS_V68.map(region => eliteZoneV242('elite-' + region)!);
export const eliteZoneMetadataV242 = () => eliteZonesV242().map(({ id, complexId, label, kind, region, level }) => ({ id, complexId, label, kind, region, level }));
export const eliteEncounterSitesV242 = (zoneId: string): readonly EliteEncounterSiteV242[] => eliteZoneV242(zoneId)?.encounters ?? [];
export const eliteRoutesV242 = (zone: EliteZoneV242): readonly EliteRoadV242[] => zone.routes;
export function eliteAssetSourcesV242(zoneId: string): readonly string[] {
  const zone = eliteZoneV242(zoneId); return zone ? [zone.groundAsset, zone.detailAsset, zone.waystationAsset, ROOT + 'basalt-bridge.webp',
    ROOT + 'ceremonial-waystone.webp', ROOT + 'surface-water.webp', ROOT + 'surface-lava.webp', '/game/homeworld/instances-v241/memory-stele.webp', '/game/homeworld/instances-v241/brazier.webp'] : [];
}
let entrances: readonly InstanceEntranceV241[] | null = null;
export function eliteEntrancesV242(): readonly InstanceEntranceV241[] {
  if (entrances) return entrances;
  entrances = Object.freeze(HOMEWORLD_REGION_IDS_V68.map(region => {
    const district = regionDistrictsV231(region)[5], approach = terrainDistrictApproachV231(district), zone = eliteZoneV242('elite-' + region)!;
    let point: Vec | null = null;
    for (const r of [0, 50, 100, 160, 240]) { for (let k = 0; k < (r ? 16 : 1); k++) {
      const p = { x: approach.x + Math.cos(k * Math.PI / 8) * r, y: approach.y + Math.sin(k * Math.PI / 8) * r };
      if (!roadNetworkCollisionV237(p, 22, 'foot', approach) && sampleRoadTerrainV237(p).damage === 0) { point = p; break; }
    } if (point) break; }
    if (!point) throw new Error('V242: no traversable elite approach for ' + region);
    return Object.freeze({ ...point, id: zone.id, label: zone.label, kind: 'elite-wilds' as const, region, zoneId: zone.id, sourceId: district.id,
      clan: HOMEWORLD_REGIONS_V68[region].clan, approach: Object.freeze({ ...approach }) });
  }));
  return entrances;
}
export const eliteEntranceV242 = (id: string): InstanceEntranceV241 | null => eliteEntrancesV242().find(e => e.id === id) ?? null;
export function eliteRoadAtV242(zone: EliteZoneV242, point: Vec, margin = 0): EliteRoadV242 | null {
  for (const road of zone.routes) for (let i = 1; i < road.points.length; i++) if (segmentDistance(point, road.points[i - 1], road.points[i]) <= road.width / 2 - margin) return road;
  return null;
}
/** Modes differ on the actual optional shortcut, not on all terrain in its region.
 * Wide routes take precedence where a shortcut joins their junction. */
export function eliteRouteAccessV242(zone: EliteZoneV242, point: Vec, mode: 'foot' | 'mount' | 'vehicle', radius = 10, from?: Vec): { blocked: boolean; reason: string | null } {
  if (![point.x, point.y, radius, from?.x ?? 0, from?.y ?? 0].every(Number.isFinite) || radius < 0) return { blocked: true, reason: 'Position de traversée invalide.' };
  if (from && zone.routes.some(road => road.kind === 'vehicle-road' && road.points.slice(1).some((b, i) =>
    segmentDistance(point, road.points[i], b) <= road.width / 2 - radius - 8 && segmentDistance(from, road.points[i], b) <= road.width / 2 - radius - 8))) return { blocked: false, reason: null };
  const count = from ? Math.max(1, Math.ceil(distance(from, point) / 24)) : 1;
  if (count > 20000) return { blocked: true, reason: 'Ce passage doit être parcouru progressivement.' };
  for (let i = 1; i <= count; i++) {
    const p = from ? { x: from.x + (point.x - from.x) * i / count, y: from.y + (point.y - from.y) * i / count } : point;
    const road = eliteRoadAtV242(zone, p, -radius);
    if (road && !road.allowedModes.includes(mode)) return { blocked: true, reason: road.kind === 'foot-trail'
      ? 'Corniche étroite : laisse ton transport et poursuis à pied.' : 'Franchissement bondissant : une monture est nécessaire ; les autres voyageurs suivent la grande piste.' };
  }
  return { blocked: false, reason: null };
}
const details = new Map<string, readonly EliteDetailV242[]>();
const protectedPoint = (zone: EliteZoneV242, p: Vec, radius: number) => distance(p, zone.spawn) < 400 + radius
  || zone.portals.some(q => distance(p, q) < 240 + radius) || zone.features.some(q => distance(p, q) < 190 + radius)
  || zone.encounters.some(q => distance(p, q) < q.radius + radius) || eliteRoadAtV242(zone, p, -radius - 40) !== null;
export function eliteDetailsInCellV242(zone: EliteZoneV242, cx: number, cy: number): readonly EliteDetailV242[] {
  if (cx < 0 || cy < 0 || cx * CELL >= zone.width || cy * CELL >= zone.height) return [];
  const key = zone.id + ':' + cx + ':' + cy, cached = details.get(key); if (cached) return cached;
  const out: EliteDetailV242[] = [], seed = HOMEWORLD_REGION_IDS_V68.indexOf(zone.region) + 242;
  for (let k = 0; k < 3; k++) {
    if (hash(cx + k * 31, cy - k * 19, seed) > .72) continue;
    const radius = 30 + hash(cx + k * 9, cy + k * 11, seed + 5) * 44;
    const point = { x: cx * CELL + 120 + hash(cx + k * 13, cy, seed + 1) * (CELL - 240), y: cy * CELL + 120 + hash(cx, cy + k * 17, seed + 2) * (CELL - 240) };
    if (point.x < EDGE + radius || point.y < EDGE + radius || point.x > zone.width - EDGE - radius || point.y > zone.height - EDGE - radius || protectedPoint(zone, point, radius)) continue;
    if (zone.hazards.some(h => point.x > h.x - radius && point.y > h.y - radius && point.x < h.x + h.width + radius && point.y < h.y + h.height + radius)) continue;
    out.push(Object.freeze({ ...point, id: key + ':' + k, radius, sprite: zone.detailAsset, width: radius * 2.7 }));
  }
  const result = Object.freeze(out); details.set(key, result);
  while (details.size > ELITE_DETAIL_CACHE_LIMIT_V242) details.delete(details.keys().next().value!);
  return result;
}
export const eliteDetailCacheSizeV242 = () => details.size;
export function eliteDetailsInBoundsV242(zone: EliteZoneV242, bounds: Vec & { width: number; height: number }): readonly EliteDetailV242[] {
  const out: EliteDetailV242[] = [];
  const x0 = Math.max(0, Math.floor((bounds.x - 250) / CELL)), x1 = Math.min(Math.ceil(zone.width / CELL) - 1, Math.floor((bounds.x + bounds.width + 250) / CELL));
  const y0 = Math.max(0, Math.floor((bounds.y - 250) / CELL)), y1 = Math.min(Math.ceil(zone.height / CELL) - 1, Math.floor((bounds.y + bounds.height + 250) / CELL));
  // A caller cannot turn a minimap into an allocation of the complete wilderness.
  if ((x1 - x0 + 1) * (y1 - y0 + 1) > 400) return out;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push(...eliteDetailsInCellV242(zone, x, y));
  return out;
}
function solidAt(zone: EliteZoneV242, point: Vec, radius: number): boolean {
  if (point.x < EDGE + radius || point.y < EDGE + radius || point.x > zone.width - EDGE - radius || point.y > zone.height - EDGE - radius) return true;
  const route = eliteRoadAtV242(zone, point, radius + 8);
  if (!route && zone.hazards.some(h => h.blocked && point.x > h.x - radius && point.y > h.y - radius && point.x < h.x + h.width + radius && point.y < h.y + h.height + radius)) return true;
  if (route || protectedPoint(zone, point, -radius)) return false;
  const cx = Math.floor(point.x / CELL), cy = Math.floor(point.y / CELL);
  for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (eliteDetailsInCellV242(zone, x, y).some(d => distance(d, point) < radius + d.radius)) return true;
  return false;
}
export function eliteCollisionV242(zone: EliteZoneV242, point: Vec, radius = 10, from?: Vec): boolean {
  if (![point.x, point.y, radius, from?.x ?? 0, from?.y ?? 0].every(Number.isFinite) || radius < 0 || radius > 400) return true;
  if (solidAt(zone, point, radius) || from && solidAt(zone, from, radius)) return true;
  if (from && zone.routes.some(road => road.points.slice(1).some((b, i) => segmentDistance(point, road.points[i], b) <= road.width / 2 - radius - 8
    && segmentDistance(from, road.points[i], b) <= road.width / 2 - radius - 8))) return false;
  const steps = from ? Math.max(1, Math.ceil(distance(from, point) / Math.max(8, Math.min(24, radius || 8)))) : 1;
  if (steps > 20000) return true;
  for (let i = 1; i <= steps; i++) if (solidAt(zone, from ? { x: from.x + (point.x - from.x) * i / steps, y: from.y + (point.y - from.y) * i / steps } : point, radius)) return true;
  return false;
}
export function eliteTerrainAtV242(zone: EliteZoneV242, point: Vec, tick = 0) {
  const road = eliteRoadAtV242(zone, point), hazard = road ? null : zone.hazards.find(h => point.x >= h.x && point.x <= h.x + h.width && point.y >= h.y && point.y <= h.y + h.height) ?? null;
  const active = !hazard || hazard.blocked || (tick + zone.region.length * 31) % 720 < 210;
  const elevation = Math.max(0, Math.sin(point.x / 3900) * Math.cos(point.y / 4300) * 45);
  return { elevation, traction: road?.kind === 'vehicle-road' ? 1 : zone.region === 'luminous-marshes' ? .68 : zone.region === 'glass-desert' ? .78 : .9,
    damage: active ? hazard?.damage ?? 0 : 0, hazard, hazardActive: !!hazard && active, road };
}

/** Small authored road graph with swept connectors. No million-cell world A*. */
export function eliteNavigationV242(zone: EliteZoneV242, from: Vec, target: InstanceWaypointV241, mode: 'foot' | 'mount' | 'vehicle' | 'fauna' = 'foot', radius = 12): InstanceRouteV241 {
  const result: InstanceRouteV241 = { zoneId: zone.id, target: { ...target }, status: 'blocked', points: [], distance: 0, message: 'Aucun passage praticable vers ce repère.' };
  if (![from.x, from.y, target.x, target.y, radius].every(Number.isFinite) || radius < 0 || radius > 400 || eliteCollisionV242(zone, from, radius) || eliteCollisionV242(zone, target, radius)) return result;
  const clear = (a: Vec, b: Vec) => (mode === 'fauna' || !eliteRouteAccessV242(zone, b, mode, radius, a).blocked) && !eliteCollisionV242(zone, b, radius, a);
  const length = (points: readonly Vec[]) => points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0);
  let path: Vec[];
  if (clear(from, target)) path = [{ ...from }, { x: target.x, y: target.y }];
  else {
    const points: Vec[] = [{ ...from }, { x: target.x, y: target.y }], edges: { a: number; b: number; length: number }[] = [];
    const add = (point: Vec) => { let id = points.findIndex(p => distance(p, point) < 1); if (id < 0) { id = points.length; points.push({ ...point }); } return id; };
    const link = (a: number, b: number) => { if (a !== b) edges.push({ a, b, length: distance(points[a], points[b]) }); };
    for (const road of zone.routes.filter(r => (mode === 'fauna' || r.allowedModes.includes(mode)) && r.width >= 2 * (radius + 8)))
      for (let i = 1; i < road.points.length; i++) link(add(road.points[i - 1]), add(road.points[i]));
    for (const endpoint of [0, 1]) {
      const candidates = points.map((p, index) => ({ index, gap: distance(points[endpoint], p) })).filter(c => c.index > 1).sort((a, b) => a.gap - b.gap);
      let linked = 0; for (const candidate of candidates) if (clear(points[endpoint], points[candidate.index])) { link(endpoint, candidate.index); if (++linked === 5) break; }
    }
    const costs = points.map(() => Infinity), previous = points.map(() => -1), done = new Set<number>(); costs[0] = 0;
    for (let step = 0; step < points.length; step++) {
      let current = -1; for (let i = 0; i < points.length; i++) if (!done.has(i) && (current < 0 || costs[i] < costs[current])) current = i;
      if (current < 0 || !Number.isFinite(costs[current])) break; if (current === 1) break; done.add(current);
      for (const edge of edges) { const other = edge.a === current ? edge.b : edge.b === current ? edge.a : -1;
        if (other >= 0 && costs[current] + edge.length < costs[other]) { costs[other] = costs[current] + edge.length; previous[other] = current; } }
    }
    if (!Number.isFinite(costs[1])) return result;
    path = []; for (let id = 1; id >= 0; id = previous[id]) path.push(points[id]); path.reverse();
    // Every authored edge remains checked by the actual terrain contract, including bridge widths.
    if (path.some((p, i) => i > 0 && !clear(path[i - 1], p))) return result;
  }
  const travelled = length(path), arrived = travelled <= 100;
  return { ...result, points: path, distance: travelled, status: arrived ? 'arrived' : 'ready', message: arrived ? 'Approche le repère et utilise E.' : 'Suis les pistes et les passages dégagés de ce territoire.' };
}
