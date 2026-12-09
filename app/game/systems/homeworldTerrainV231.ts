/**
 * V231 · Géographie de la Traversée libre.
 * Les dix régions sont des créations du jeu, pas des lieux certifiés par un film.
 * Une unité conserve l'échelle physique V225 ; seul le territoire s'agrandit.
 * Le même relief sert au rendu, à la collision, aux rampes et aux dangers.
 */
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import { LIFE_POIS_V227 } from './openWorldLifeV227';

export type OpenWorldVersionV231 = 225 | 231;
export interface TerrainPointV231 { x: number; y: number }
export interface TerrainBoundsV231 extends TerrainPointV231 { width: number; height: number }
export const OPEN_WORLD_V231 = Object.freeze({ width: 96000, height: 72000, step: 1 / 60,
  capital: { x: 48000, y: 31200, radius: 1400 }, cell: 512 });
export const REGION_GATES_V231: Readonly<Record<HomeworldRegionIdV68, TerrainPointV231>> = Object.freeze({
  'cold-crown': { x: 24000, y: 7200 }, 'storm-chain': { x: 72000, y: 7200 },
  'leviathan-coast': { x: 7200, y: 31200 }, 'forbidden-reserve': { x: 88800, y: 31200 },
  'luminous-marshes': { x: 9600, y: 52800 }, 'pillar-jungle': { x: 34400, y: 54400 },
  'glass-desert': { x: 69600, y: 54400 }, 'thermal-caves': { x: 25600, y: 66400 },
  'ash-marches': { x: 70400, y: 66400 }, 'first-city-ruins': { x: 48000, y: 44800 },
});
const REGION_IDS = Object.keys(REGION_GATES_V231) as HomeworldRegionIdV68[];
const dist = (a: TerrainPointV231, b: TerrainPointV231) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const hash = (x: number, y: number) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function terrainRegionV231(p: TerrainPointV231): HomeworldRegionIdV68 | null {
  if (dist(p, OPEN_WORLD_V231.capital) < OPEN_WORLD_V231.capital.radius) return null;
  let best = REGION_IDS[0], d = Infinity;
  for (const id of REGION_IDS) { const n = dist(p, REGION_GATES_V231[id]); if (n < d) { d = n; best = id; } }
  return best;
}
/** Authored lateral placements spread across the larger regions; approach radii remain actor sized. */
export function terrainAnchorV231(region: HomeworldRegionIdV68, at: { f: number; side: number }): TerrainPointV231 {
  const g = REGION_GATES_V231[region], c = OPEN_WORLD_V231.capital, dx = c.x - g.x, dy = c.y - g.y, len = Math.hypot(dx, dy) || 1;
  return { x: g.x + dx * at.f - dy / len * at.side * 4, y: g.y + dy * at.f + dx / len * at.side * 4 };
}
export interface TerrainDistrictV231 {
  id: string; region: HomeworldRegionIdV68; name: string; center: TerrainPointV231; radius: number; elevation: number; landmark: string;
}
const DISTRICT_NAMES: Readonly<Record<HomeworldRegionIdV68, readonly string[]>> = {
  'cold-crown': ['Dents du glacier', 'Vallée des souffles blancs', 'Crêtes des feux bas', 'Lac sous la glace', 'Faille des anciens', 'Plateau du dernier givre'],
  'storm-chain': ['Col des trois tonnerres', 'Aiguilles de basalte', 'Ravin des échos', 'Terrasses des paratonnerres', 'Sources du ciel noir', 'Sommet des vigies'],
  'leviathan-coast': ['Arches de la marée', 'Delta des fanons', 'Falaises du grand dos', 'Lagune des ossements', 'Estuaire des récifs', 'Promontoire des chasseurs'],
  'forbidden-reserve': ['Lisière des balises', 'Vallée du confinement', 'Plateau des gardiens', 'Gorges des spécimens', 'Ruisseaux du silence', 'Arche du seuil interdit'],
  'luminous-marshes': ['Confluence des lanternes', 'Îlots des racines hautes', 'Tourbières bleues', 'Roselière des veilleurs', 'Vasques de la brume', 'Terrasse des feux couverts'],
  'pillar-jungle': ['Piliers des hautes branches', 'Ravin des lianes', 'Cascade des chasseurs', 'Canopée des vigies', 'Forêt des racines creuses', 'Plateau du silence vert'],
  'glass-desert': ['Dunes vitrifiées', 'Canyon des miroirs', 'Mer des éclats', 'Mesa des citernes', 'Fissures du verre noir', 'Col des épaves'],
  'thermal-caves': ['Palier des sources', 'Gorge des fumerolles', 'Forêt de cheminées', 'Galerie des artisans', 'Bassins de soufre', 'Terrasse du cœur chaud'],
  'ash-marches': ['Delta des coulées', 'Crête des scories', 'Ravin des braises', 'Plateau des fourneaux', 'Lac de basalte', 'Chaussée des cendres'],
  'first-city-ruins': ['Terrasses de la première chasse', 'Aqueduc brisé', 'Ravin des colonnes', 'Cour des masques anciens', 'Jardins de pierre', 'Acropole des cartographes'],
};
export const TERRAIN_SPRITES_V231: Readonly<Record<HomeworldRegionIdV68, string>> = {
  'cold-crown': 'ice-crevasse', 'storm-chain': 'storm-basalt-ridge', 'leviathan-coast': 'coast-tidal-rock',
  'forbidden-reserve': 'reserve-stone-arch', 'luminous-marshes': 'marsh-root-island', 'pillar-jungle': 'jungle-pillar-tree',
  'glass-desert': 'glass-spire-cluster', 'thermal-caves': 'thermal-vent', 'ash-marches': 'ash-lava-fissure', 'first-city-ruins': 'ancient-hunt-obelisk',
};
const DISTRICT_PLACEMENTS = [{ f: .06, side: -700 }, { f: .16, side: 750 }, { f: .32, side: -600 },
  { f: .43, side: 650 }, { f: -.12, side: -500 }, { f: -.20, side: 550 }] as const;
const districts: readonly TerrainDistrictV231[] = REGION_IDS.flatMap((region, ri) => DISTRICT_NAMES[region].map((name, i) => {
  const at = DISTRICT_PLACEMENTS[i]; let center = terrainAnchorV231(region, at);
  // Keep the entire district's approaches inside the playable rectangle and its named region.
  placement: for (const f of [at.f, at.f / 2, .02]) for (const factor of [1, .8, .6, .4, .25]) {
    const candidate = terrainAnchorV231(region, { f, side: at.side * factor });
    if (terrainRegionV231(candidate) === region && candidate.x > 2200 && candidate.x < OPEN_WORLD_V231.width - 2200 &&
      candidate.y > 2200 && candidate.y < OPEN_WORLD_V231.height - 2200) { center = candidate; break placement; }
  }
  return { id: region + '-district-' + (i + 1), region, name, center, radius: 2100, elevation: 64 + i * 18 + (ri % 3) * 12,
    landmark: TERRAIN_SPRITES_V231[region] };
}));
export const regionDistrictsV231 = (region?: HomeworldRegionIdV68): readonly TerrainDistrictV231[] => region ? districts.filter(d => d.region === region) : districts;

export type TerrainKindV231 = 'terrace' | 'ramp' | 'ravine' | 'crevasse' | 'stream' | 'lava' | 'pool' | 'marsh' | 'bridge' | 'ridge' | 'ruins' | 'geyser';
export interface TerrainFeatureV231 {
  id: string; region: HomeworldRegionIdV68; label: string; kind: TerrainKindV231; shape: 'polygon' | 'polyline';
  points: readonly TerrainPointV231[]; width: number; bounds: TerrainBoundsV231; elevation: number; baseElevation: number; spriteId: string; blocks: boolean;
}
function districtBasisV231(d: TerrainDistrictV231) {
  const g = REGION_GATES_V231[d.region], c = OPEN_WORLD_V231.capital;
  const i = districts.indexOf(d), angle = Math.atan2(g.y - c.y, g.x - c.x) + ((i % 5) - 2) * .075;
  return { tx: Math.cos(angle), ty: Math.sin(angle) };
}
export function terrainDistrictApproachV231(d: TerrainDistrictV231): TerrainPointV231 {
  const { tx, ty } = districtBasisV231(d);
  return { x: d.center.x - tx * 200, y: d.center.y - ty * 200 };
}
export interface TerrainRouteV231 { id: string; kind: 'road' | 'trail' | 'approach'; points: readonly TerrainPointV231[]; width: number }
const FRONTIERS: readonly [HomeworldRegionIdV68, HomeworldRegionIdV68][] = [
  ['cold-crown', 'storm-chain'], ['storm-chain', 'forbidden-reserve'], ['forbidden-reserve', 'glass-desert'], ['glass-desert', 'ash-marches'],
  ['ash-marches', 'thermal-caves'], ['thermal-caves', 'luminous-marshes'], ['luminous-marshes', 'leviathan-coast'], ['leviathan-coast', 'cold-crown'],
  ['pillar-jungle', 'luminous-marshes'], ['pillar-jungle', 'thermal-caves'],
];
const projection = (p: TerrainPointV231, a: TerrainPointV231, b: TerrainPointV231): TerrainPointV231 => {
  const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return { x: a.x + dx * t, y: a.y + dy * t };
};
const segmentDistance = (p: TerrainPointV231, a: TerrainPointV231, b: TerrainPointV231) => dist(p, projection(p, a, b));
const routes: readonly TerrainRouteV231[] = [
  ...REGION_IDS.map(id => ({ id: 'road-' + id, kind: 'road' as const, points: [OPEN_WORLD_V231.capital, REGION_GATES_V231[id]], width: 180 })),
  ...FRONTIERS.map(([a, b]) => ({ id: 'trail-' + a + '-' + b, kind: 'trail' as const, points: [REGION_GATES_V231[a], REGION_GATES_V231[b]], width: 120 })),
  ...LIFE_POIS_V227.map(p => { const end = terrainAnchorV231(p.region, p.at); return { id: 'approach-' + p.id, kind: 'approach' as const,
    points: [projection(end, OPEN_WORLD_V231.capital, REGION_GATES_V231[p.region]), end], width: 120 }; }),
  ...districts.map(d => ({ id: 'approach-' + d.id, kind: 'approach' as const,
    points: [projection(terrainDistrictApproachV231(d), OPEN_WORLD_V231.capital, REGION_GATES_V231[d.region]), terrainDistrictApproachV231(d)], width: 120 })),
];
export const terrainRoutesV231 = (): readonly TerrainRouteV231[] => routes;
const INDEX_CELL = 2048;
const indexFor = <T>(items: readonly T[], bounds: (item: T) => TerrainBoundsV231): Map<string, T[]> => {
  const index = new Map<string, T[]>();
  for (const item of items) { const b = bounds(item);
    for (let x = Math.floor(b.x / INDEX_CELL); x <= Math.floor((b.x + b.width) / INDEX_CELL); x++)
      for (let y = Math.floor(b.y / INDEX_CELL); y <= Math.floor((b.y + b.height) / INDEX_CELL); y++) {
        const key = x + ':' + y, cell = index.get(key) ?? []; cell.push(item); index.set(key, cell);
      }
  }
  return index;
};
const boundsFor = (points: readonly TerrainPointV231[], pad = 0): TerrainBoundsV231 => {
  const x = Math.min(...points.map(p => p.x)) - pad, y = Math.min(...points.map(p => p.y)) - pad;
  return { x, y, width: Math.max(...points.map(p => p.x)) + pad - x, height: Math.max(...points.map(p => p.y)) + pad - y };
};
const routeIndex = indexFor(routes, r => boundsFor(r.points, r.width / 2 + 120));
/** Roads and authored approaches are cuttings/causeways, painted above terrain by the renderer. */
export function terrainRouteAtV231(p: TerrainPointV231, margin = 0): TerrainRouteV231 | null {
  for (const r of routeIndex.get(Math.floor(p.x / INDEX_CELL) + ':' + Math.floor(p.y / INDEX_CELL)) ?? [])
    for (let i = 1; i < r.points.length; i++) if (segmentDistance(p, r.points[i - 1], r.points[i]) <= r.width / 2 + margin) return r;
  return null;
}
const districtFeatures: readonly TerrainFeatureV231[] = districts.flatMap((d, di) => {
  const { tx, ty } = districtBasisV231(d);
  const pt = (u: number, v: number) => ({ x: d.center.x - ty * u + tx * v, y: d.center.y + tx * u + ty * v });
  const rect = (u: number, v: number, w: number, h: number) => [pt(u - w / 2, v - h / 2), pt(u + w / 2, v - h / 2), pt(u + w / 2, v + h / 2), pt(u - w / 2, v + h / 2)];
  const feature = (suffix: string, kind: TerrainKindV231, shape: TerrainFeatureV231['shape'], points: TerrainPointV231[], width: number,
    elevation = 0, spriteId = TERRAIN_SPRITES_V231[d.region], blocks = false): TerrainFeatureV231 => ({ id: d.id + '-' + suffix, region: d.region,
      label: d.name + ' · ' + suffix, kind, shape, points, width, bounds: boundsFor(points, width / 2), elevation, baseElevation: 0, spriteId, blocks });
  const channel: TerrainKindV231 = d.region === 'cold-crown' || d.region === 'glass-desert' ? 'crevasse' :
    d.region === 'ash-marches' || d.region === 'thermal-caves' ? 'lava' :
      d.region === 'leviathan-coast' || d.region === 'luminous-marshes' || (d.region === 'pillar-jungle' && di % 2 === 0) ? 'stream' : 'ravine';
  const channelWidth = channel === 'stream' ? 210 : channel === 'lava' ? 170 : 190;
  const w = 1550 + di % 3 * 140, reach = 1100 + di % 4 * 120;
  const terrace = [pt(-w * .5, 350), pt(-w * .22, 200), pt(w * .16, 200), pt(w * .55, 340),
    pt(w * .48, reach + 250), pt(w * .13, reach + 370), pt(-w * .45, reach + 170)];
  const extra: TerrainFeatureV231[] = [];
  if (di % 2 === 0) {
  if (d.region === 'leviathan-coast' || d.region === 'luminous-marshes') {
    extra.push(feature('delta', 'stream', 'polyline', [pt(780, -520), pt(1060, -1170), pt(1640, -1530)], 100 + di % 3 * 35, 0, 'alien-stream-bend'));
    extra.push(feature('gué', 'bridge', 'polygon', rect(1120, -1200, 520, 200), 0, 0, 'stream-ford'));
  } else if (d.region === 'cold-crown') {
    extra.push(feature('faille haute', 'crevasse', 'polyline', [pt(600, 2040), pt(1200, 1830), pt(1890, 2080)], 90, 0, 'ice-crevasse', true));
  } else if (d.region === 'storm-chain' || d.region === 'glass-desert') {
    extra.push(feature('aiguilles', 'ridge', 'polyline', [pt(1840, -250), pt(2060, 300), pt(1840, 1320)], 170, d.elevation + 90, TERRAIN_SPRITES_V231[d.region], true));
  } else if (d.region === 'pillar-jungle') {
    extra.push(feature('ruisseau haut', 'stream', 'polyline', [pt(-470, 560), pt(-360, 800), pt(-560, 1100)], 75, d.elevation, 'basalt-waterfall'));
  } else if (d.region === 'thermal-caves') {
    for (let k = 0; k < 2; k++) extra.push(feature('cheminée ' + (k + 1), 'geyser', 'polygon', rect(-1760 + k * 340, -1350, 150, 200), 0, 0, 'thermal-vent'));
  } else if (d.region === 'ash-marches') {
    extra.push(feature('bras de lave', 'lava', 'polyline', [pt(800, -500), pt(1250, -1400), pt(1970, -1780)], 130, 0, 'ash-lava-fissure'));
    extra.push(feature('îlot de croûte', 'bridge', 'polygon', rect(1260, -1400, 540, 300), 0, 0, 'lava-crust-island'));
  } else if (d.region === 'first-city-ruins') {
    extra.push(feature('cour effondrée', 'ruins', 'polyline', [pt(1700, -1500), pt(1960, -900), pt(1700, -300)], 110, 75, 'ancient-hunt-obelisk', true));
  } else {
    extra.push(feature('arche de confinement', 'ridge', 'polyline', [pt(1740, -1600), pt(2100, -1200), pt(1740, -800)], 120, 110, 'reserve-stone-arch', true));
  }
  }
  return [
    feature('terrasse', 'terrace', 'polygon', terrace, 0, d.elevation),
    feature('rampe', 'ramp', 'polygon', rect(0, 175, 260, 550), 0, d.elevation, 'mountain-ramp'),
    feature('traversée', channel, 'polyline', [pt(-1650, -690), pt(-900, -820), pt(0, -650), pt(820, -510), pt(1620, -740)], channelWidth,
      0, channel === 'stream' ? 'alien-stream-bend' : TERRAIN_SPRITES_V231[d.region], channel === 'ravine' || channel === 'crevasse'),
    feature('pont', 'bridge', 'polygon', rect(0, -650, 310, 700), 0, 0, channel === 'stream' && di % 2 === 0 ? 'stream-ford' : 'basalt-bridge'),
    feature('crête', d.region === 'first-city-ruins' ? 'ruins' : 'ridge', 'polyline', [pt(-1320, 400), pt(-1510, 920), pt(-1120, 1530)], 230,
      d.elevation + 60, TERRAIN_SPRITES_V231[d.region], true),
    feature('vasque', d.region === 'thermal-caves' || d.region === 'ash-marches' ? 'geyser' : d.region === 'luminous-marshes' ? 'marsh' : 'pool',
      'polygon', [pt(1060, 150), pt(1520, 250), pt(1670, 700), pt(1380, 1050), pt(1030, 750)], 0, 0,
      TERRAIN_SPRITES_V231[d.region], d.region !== 'thermal-caves' && d.region !== 'ash-marches' && d.region !== 'luminous-marshes'),
    ...extra,
  ];
});
/** Long watershed/ridge spines join the composed districts across each region. */
const macroFeatures: readonly TerrainFeatureV231[] = REGION_IDS.flatMap((region, ri) => {
  const gate = REGION_GATES_V231[region];
  const anchor = (f: number, side: number) => {
    let p = terrainAnchorV231(region, { f, side });
    p = { x: clamp(p.x, 1200, OPEN_WORLD_V231.width - 1200), y: clamp(p.y, 1200, OPEN_WORLD_V231.height - 1200) };
    for (let k = 0; k < 8 && terrainRegionV231(p) !== region; k++) p = { x: (p.x + gate.x) / 2, y: (p.y + gate.y) / 2 };
    return p;
  };
  const waterKind: TerrainKindV231 = region === 'ash-marches' ? 'lava' : region === 'cold-crown' ? 'crevasse' :
    region === 'storm-chain' || region === 'glass-desert' || region === 'first-city-ruins' ? 'ravine' : 'stream';
  const spineKind: TerrainKindV231 = region === 'luminous-marshes' ? 'marsh' : region === 'leviathan-coast' ? 'pool' : 'ridge';
  const make = (name: string, kind: TerrainKindV231, points: TerrainPointV231[], width: number, elevation: number): TerrainFeatureV231 => ({
    id: region + '-macro-' + name, region, label: name === 'bassin' ? 'Grand bassin · ' + DISTRICT_NAMES[region][0] : 'Échine · ' + DISTRICT_NAMES[region][4],
    kind, shape: 'polyline', points, width, bounds: boundsFor(points, width / 2), elevation, baseElevation: 0,
    spriteId: kind === 'stream' ? 'alien-stream-bend' : kind === 'lava' ? 'ash-lava-fissure' : TERRAIN_SPRITES_V231[region],
    blocks: ['ridge', 'ravine', 'crevasse', 'pool'].includes(kind),
  });
  return [
    make('bassin', waterKind, [anchor(.58, -420), anchor(.43, -550), anchor(.29, -380), anchor(.14, -650), anchor(-.02, -480), anchor(-.15, -660)], 180 + ri % 3 * 70, 0),
    make('échine', spineKind, [anchor(.55, 950), anchor(.35, 1150), anchor(.13, 980), anchor(-.1, 1200)], region === 'luminous-marshes' ? 1000 : 350 + ri % 3 * 120, 110 + ri * 11),
  ];
});
const features: readonly TerrainFeatureV231[] = [...districtFeatures, ...macroFeatures];
export const terrainFeaturesV231 = (): readonly TerrainFeatureV231[] => features;
const featureIndex = indexFor(features, f => ({ x: f.bounds.x - 64, y: f.bounds.y - 64, width: f.bounds.width + 128, height: f.bounds.height + 128 }));
export function visibleTerrainV231(bounds: TerrainBoundsV231): TerrainFeatureV231[] {
  const found = new Set<TerrainFeatureV231>();
  const x0 = Math.max(0, Math.floor(bounds.x / INDEX_CELL)), y0 = Math.max(0, Math.floor(bounds.y / INDEX_CELL));
  const x1 = Math.min(Math.ceil(OPEN_WORLD_V231.width / INDEX_CELL), Math.floor((bounds.x + bounds.width) / INDEX_CELL));
  const y1 = Math.min(Math.ceil(OPEN_WORLD_V231.height / INDEX_CELL), Math.floor((bounds.y + bounds.height) / INDEX_CELL));
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (const f of featureIndex.get(x + ':' + y) ?? []) {
    const b = f.bounds;
    if (b.x <= bounds.x + bounds.width && b.x + b.width >= bounds.x && b.y <= bounds.y + bounds.height && b.y + b.height >= bounds.y) found.add(f);
  }
  return [...found];
}
function inPolygon(p: TerrainPointV231, points: readonly TerrainPointV231[]): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
export function pointInTerrainFeatureV231(p: TerrainPointV231, f: TerrainFeatureV231, radius = 0): boolean {
  if (p.x < f.bounds.x - radius || p.x > f.bounds.x + f.bounds.width + radius || p.y < f.bounds.y - radius || p.y > f.bounds.y + f.bounds.height + radius) return false;
  if (f.shape === 'polygon' && inPolygon(p, f.points)) return true;
  const n = f.shape === 'polygon' ? f.points.length : f.points.length - 1;
  for (let i = 0; i < n; i++) if (segmentDistance(p, f.points[i], f.points[(i + 1) % f.points.length]) <= radius + f.width / 2) return true;
  return false;
}
const pointFeatures = (p: TerrainPointV231) => featureIndex.get(Math.floor(p.x / INDEX_CELL) + ':' + Math.floor(p.y / INDEX_CELL)) ?? [];
/** Graded approaches meet existing causeways continuously where their corridors cross a slope. */
const routeHeightFactorV231 = (p: TerrainPointV231) => {
  let factor = 1;
  for (const r of routeIndex.get(Math.floor(p.x / INDEX_CELL) + ':' + Math.floor(p.y / INDEX_CELL)) ?? [])
    for (let i = 1; i < r.points.length; i++) factor = Math.min(factor, clamp((segmentDistance(p, r.points[i - 1], r.points[i]) - r.width / 2) / 180, 0, 1));
  return factor;
};
const rampHeight = (p: TerrainPointV231, f: TerrainFeatureV231) => {
  const a = { x: (f.points[0].x + f.points[1].x) / 2, y: (f.points[0].y + f.points[1].y) / 2 };
  const b = { x: (f.points[2].x + f.points[3].x) / 2, y: (f.points[2].y + f.points[3].y) / 2 };
  const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
  return f.baseElevation + (f.elevation - f.baseElevation) * t;
};
export interface TerrainSampleV231 { elevation: number; traction: number; damage: number; blocked: boolean;
  surface: 'ground' | 'rock' | 'water' | 'lava' | 'mud' | 'ice' | 'bridge'; featureId: string | null; districtId: string | null }
/** Collision/render sampling does not create world-sized arrays. */
export function sampleTerrainV231(p: TerrainPointV231): TerrainSampleV231 {
  const out: TerrainSampleV231 = { elevation: 0, traction: 1, damage: 0, blocked: false, surface: 'ground', featureId: null, districtId: null };
  const nearby = pointFeatures(p), region = terrainRegionV231(p);
  const district = region ? regionDistrictsV231(region).find(d => dist(p, d.center) < d.radius) : undefined;
  out.districtId = district?.id ?? null;
  if (dist(p, OPEN_WORLD_V231.capital) < OPEN_WORLD_V231.capital.radius || (region && dist(p, REGION_GATES_V231[region]) < 450) || terrainRouteAtV231(p)) return out;
  const inside = nearby.filter(f => pointInTerrainFeatureV231(p, f));
  const ramp = inside.find(f => f.kind === 'ramp');
  if (ramp) return { ...out, elevation: rampHeight(p, ramp) * routeHeightFactorV231(p), surface: 'rock', traction: .86, featureId: ramp.id };
  const bridge = inside.find(f => f.kind === 'bridge');
  if (bridge) return { ...out, elevation: bridge.elevation, surface: 'bridge', featureId: bridge.id };
  const terrace = inside.find(f => f.kind === 'terrace');
  if (terrace) { out.elevation = terrace.elevation * routeHeightFactorV231(p); out.surface = 'rock'; out.featureId = terrace.id; }
  for (const f of inside) {
    if (f.blocks) { out.blocked = true; out.featureId = f.id; }
    if (f.kind === 'stream' || f.kind === 'pool') { out.surface = 'water'; out.traction = .48; out.featureId = f.id; }
    if (f.kind === 'marsh') { out.surface = 'mud'; out.traction = .38; out.featureId = f.id; }
    if (f.kind === 'lava' || f.kind === 'geyser') { out.surface = 'lava'; out.traction = .6; out.damage = f.kind === 'lava' ? 34 : 6; out.featureId = f.id; }
    if (f.kind === 'crevasse' && region === 'cold-crown') out.surface = 'ice';
  }
  return out;
}
export function terrainCollisionV231(p: TerrainPointV231, radius = 20, from?: TerrainPointV231): boolean {
  const region = terrainRegionV231(p);
  if ((region && dist(p, REGION_GATES_V231[region]) < 450 - radius) || terrainRouteAtV231(p, -radius)) return false;
  const near = pointFeatures(p), bridge = near.some(f => (f.kind === 'bridge' && pointInTerrainFeatureV231(p, f)) || (f.kind === 'ramp' && pointInTerrainFeatureV231(p, f, 40)));
  if (!bridge && near.some(f => f.blocks && pointInTerrainFeatureV231(p, f, radius))) return true;
  // Cliffs have a physical edge. A ramp changes elevation continuously; its small step stays traversable.
  if (from && Math.abs(sampleTerrainV231(p).elevation - sampleTerrainV231(from).elevation) > 18) return true;
  return false;
}
export interface TerrainDetailV231 extends TerrainPointV231 {
  id: string; region: HomeworldRegionIdV68; kind: 'rock' | 'tree' | 'pillar' | 'root' | 'crystal' | 'bone' | 'reed' | 'ruin';
  radius: number; elevation: number; spriteId: string; scale: number;
}
const detailCache = new Map<string, readonly TerrainDetailV231[]>();
const DETAIL_KIND: Readonly<Record<HomeworldRegionIdV68, TerrainDetailV231['kind']>> = {
  'cold-crown': 'rock', 'storm-chain': 'rock', 'leviathan-coast': 'bone', 'forbidden-reserve': 'pillar', 'luminous-marshes': 'root',
  'pillar-jungle': 'tree', 'glass-desert': 'crystal', 'thermal-caves': 'rock', 'ash-marches': 'rock', 'first-city-ruins': 'ruin',
};
/** Lazy deterministic cell dressing. Cache is bounded independently of the world's 64× surface. */
export function terrainDetailsInCellV231(cx: number, cy: number): readonly TerrainDetailV231[] {
  const key = cx + ':' + cy, cached = detailCache.get(key); if (cached) return cached;
  const cell = OPEN_WORLD_V231.cell, out: TerrainDetailV231[] = [];
  if (cx < 0 || cy < 0 || cx * cell >= OPEN_WORLD_V231.width || cy * cell >= OPEN_WORLD_V231.height) return out;
  for (let k = 0; k < 5; k++) {
    const p = { x: cx * cell + 55 + hash(cx * 11 + k, cy * 7) * (cell - 110), y: cy * cell + 55 + hash(cx * 3, cy * 17 + k) * (cell - 110) };
    const region = terrainRegionV231(p); if (!region || terrainRouteAtV231(p, 110) || dist(p, REGION_GATES_V231[region]) < 540) continue;
    if (pointFeatures(p).some(f => f.kind === 'ramp' && pointInTerrainFeatureV231(p, f, 180))) continue;
    if (hash(cx * 19 + k, cy * 31 - k) > (region === 'pillar-jungle' ? .85 : region === 'glass-desert' ? .36 : .62)) continue;
    const sample = sampleTerrainV231(p); if (sample.blocked || sample.damage || sample.surface === 'water' || sample.featureId?.endsWith('-rampe') || sample.surface === 'bridge') continue;
    const radius = 22 + hash(cx + k * 5, cy - k) * 36;
    out.push({ ...p, id: 'v231-' + key + '-' + k, region, kind: DETAIL_KIND[region], radius, elevation: sample.elevation,
      spriteId: region === 'pillar-jungle' && k % 2 ? 'jungle-canopy-crown' : region === 'luminous-marshes' && k % 2 ? 'bioluminescent-fungi' :
        region === 'storm-chain' && k % 2 ? 'talus-slope' : region === 'first-city-ruins' && k % 2 ? 'ceremonial-waystone' : TERRAIN_SPRITES_V231[region], scale: .8 + radius / 80 });
  }
  if (detailCache.size >= 384) detailCache.delete(detailCache.keys().next().value!);
  detailCache.set(key, out); return out;
}
