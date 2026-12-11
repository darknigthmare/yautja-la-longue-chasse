import { canopyAirborneV262, canopyGroundClearanceV262 } from './systems/homeworldCanopyFlightModelV262';
import { canopyLaunchSitesV262 } from './systems/homeworldCanopyFlightV262';
/** Canvas presentation only. Geography/collisions remain owned by the versioned simulation. */
import { hunterWorldMorphologyV1 } from './hunterWorldMorphologyV1';
import { drawTraversalAvatarV246, drawTraversalFootHunterV246, traversalInspectionAppearanceV260, type TraversalPlayerVisualV246 } from './homeworldTraversalAvatarV246';
import { CANOPY_GLIDER_ART_V260,
  stepCanopyGliderPresentationV260, type CanopyGliderPresentationV260 } from './homeworldCanopyGliderV260';
import { CANOPY_WING_RIG_V261, canopyWingSourceReadyV261 } from './canopyWingRigV261';
import { canopyWingImageV262 } from './canopyWingRasterV262';
import { drawCanopyCarriedV262 } from './homeworldCanopyCarryPresentationV262';
import { drawCanopyCarriedV263, CANOPY_COMPACT_RIG_V263 } from './homeworldCanopyCarryPresentationV263';
import { drawCanopyCarriedV264 } from './homeworldCanopyCarryPresentationV264';
import { canopyIsCarriedV262, canopyPickupPointV262 } from './systems/homeworldCanopyCarryModelV262';
import { traversalTransportPilotVisibilityV252 } from './homeworldTraversalProfilesV252';
import { traversalOccupantLayersV253 } from './homeworldTraversalOccupantV253';
import { traversalUtilityImageReadyV261, traversalUtilityStationV261 } from './homeworldUtilityStationsV261';
import { UTILITY_ACTUATOR_V262, drawUtilityFootplateBaseV262, drawUtilityFootplatePassV262,
  traversalUtilityFootplatesV262, utilityFootplatePoseV262, utilityFootplateSourcesReadyV262 } from './homeworldUtilityFootplatesV262';
import { traversalTransportArtV246, traversalTransportGeometryV246, traversalMountedPoseV246 } from './homeworldTraversalRiderV246';
import {
  capitalPlacesForV231, enemyDefV227, hazardActiveV225,
  herdPositionV225, lifeAnchorV227, obstaclesInCellV225, openConvoysForV231,
  openHerdsForV231, openRegionsForV231, openRoadsV225, openTrailV225,
  openWorldConfigV231, regionAtV225, travellerPositionV227, traversalMobilityActionV238,
  type OpenWorldStateV225, type Vec,
} from './systems/homeworldOpenWorldV225';
import {
  regionDistrictsV231, sampleTerrainV231, terrainDetailsInCellV231, terrainDistrictApproachV231,
  terrainFeaturesV231, terrainRoutesV231, visibleTerrainV231,
  type TerrainFeatureV231,
} from './systems/homeworldTerrainV231';
import { LIFE_POIS_V227, LIFE_TRAVELLERS_V227 } from './systems/openWorldLifeV227';
import { homeworldYouthFrameV74, type HomeworldYouthDirectionV74 } from './systems/homeworldYouthMotionV74';
import { companionPoseV246 } from './systems/homeworldCompanionMotionV246';
import { homeworldIdleBreathV1 } from './homeworldRigMotionV1';
import { traversalHoundFrameV246, traversalHoundSourcesV246, traversalHoundIdentityV251, type TraversalHoundIdentityV251 } from './homeworldCompanionArtV246';
import type { HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import {
  explorationInteractionV232, explorationSiteV232, explorationSitesV232,
  type ExplorationKindV232, type ExplorationSiteV232,
} from './systems/homeworldExplorationV232';
import { drawTraversalAtmosphereV232 } from './homeworldTraversalAtmosphereV232';
import { MOUNTAIN_RAMP_UV_V231, rampProjectionMeshV232, type RampProjectionMeshV232 } from './homeworldTraversalRampProjectionV232';
import traversalSiteArtV236 from './data/homeworldTraversalSiteArtV236.json';
import {
  ROAD_NETWORK_STYLES_V237, roadNetworkAtV237, roadNetworkClearsObstacleV237,
  roadNetworkRoutesV237, sampleRoadTerrainV237,
  type RoadNetworkRouteV237,
} from './systems/homeworldRoadNetworkV237';
import { parkedTransportAtMapV238 } from './systems/homeworldTraversalTransportGuidanceV238';
import {
  EXPLORATION_FEEDBACK_TICKS_V240, explorationFeedbackLabelV240, explorationInteractionPresentationV240,
  type ExplorationFeedbackV240, type ExplorationKnowledgeV240, type ExplorationSiteStatusV240,
} from './systems/homeworldExplorationKnowledgeV240';
import { activeInstanceZoneV241, instanceEntrancesV241, instanceInteractionV241, instancesEnabledV241 } from './systems/homeworldInstancesV241';
import {
  homeworldLandmarkAssembliesInBoundsV241, homeworldLandmarkAssembliesV241, landmarkPieceFootprintV241,
  type LandmarkAssemblyV241, type LandmarkPieceV241,
} from './systems/homeworldLandmarkAssembliesV241';
import { INSTANCE_ART_ROOT_V241, instanceAssetImageV241, instanceAssetsStateV241 } from './homeworldInstanceAssetsV241';
import { drawInstanceWorldV241, paintInstanceMapV241, type TraversalInstanceViewV241 } from './homeworldInstanceRendererV241';
import { createEliteProjectionV242, drawEliteWorldV242, enqueueEliteEntrancesV242, paintEliteMapV242 } from './homeworldEliteRendererV242';
import { eliteZoneV242 } from './systems/homeworldEliteZonesV242';
import { eliteAccessV242 } from './systems/homeworldHuntsV242';
import { paintQuestWorldMarkersV244, paintQuestMapMarkersV244 } from './homeworldQuestRendererV244';
import { paintQuestWorldMarkersV245, paintQuestMapMarkersV245 } from './homeworldQuestRendererV245';
import { enqueueHuntsV242, type HuntRenderStatsV242 } from './homeworldHuntRendererV242';
export { traversalInstanceWaypointAtMapV241, type TraversalInstanceViewV241, type TraversalInstanceWaypointV241 } from './homeworldInstanceRendererV241';

export interface TraversalWaypointV231 extends Vec { label: string; siteId?: string; transportId?: string; canopyPickupV265?: true }
export interface TraversalTransferV239 extends Vec { label: string; footRoute: readonly Vec[] }
export interface TraversalExplorationViewV240 {
  knowledge: ExplorationKnowledgeV240;
  focusRegion?: HomeworldRegionIdV68;
  feedback?: ExplorationFeedbackV240 | null;
}
export interface TraversalViewV231 {
  /** Presentation comes from the current save, independent of the deterministic travel ledger. */
  playerVisualV246?: TraversalPlayerVisualV246;
  companionArtV251?: readonly TraversalHoundIdentityV251[];
  waypoint?: TraversalWaypointV231 | null; zoom?: number; reducedMotion?: boolean;
  knownDiscoveries?: readonly string[];
  route?: readonly Vec[];
  nextPassage?: (Vec & { label: string; distance: number }) | null;
  transferV239?: TraversalTransferV239 | null;
  explorationV240?: TraversalExplorationViewV240 | null;
  instancesV241?: TraversalInstanceViewV241 | null;
}
type Bounds = { x: number; y: number; width: number; height: number };
type Palette = { ground: string; light: string; rock: string; shade: string; path: string; glow: string };
const PALETTES: Record<HomeworldRegionIdV68, Palette> = {
  'cold-crown': { ground: '#647a81', light: '#b3c3c4', rock: '#465b65', shade: '#243c48', path: '#a8afb0', glow: '#b4e8ec' },
  'storm-chain': { ground: '#393e43', light: '#677276', rock: '#51575e', shade: '#1e262e', path: '#827a6a', glow: '#c4d6e5' },
  'leviathan-coast': { ground: '#42564f', light: '#788677', rock: '#4d5a58', shade: '#193a40', path: '#a4916a', glow: '#86c5bd' },
  'forbidden-reserve': { ground: '#404b31', light: '#657346', rock: '#666451', shade: '#202e26', path: '#8b8058', glow: '#b7bd7a' },
  'luminous-marshes': { ground: '#283e36', light: '#466c50', rock: '#46544c', shade: '#152c29', path: '#79744e', glow: '#61d8b8' },
  'pillar-jungle': { ground: '#2c3c2a', light: '#496340', rock: '#565b42', shade: '#18291e', path: '#7d7450', glow: '#b9c378' },
  'glass-desert': { ground: '#827047', light: '#ad9766', rock: '#635a48', shade: '#463c31', path: '#c1a477', glow: '#debd76' },
  'thermal-caves': { ground: '#493b34', light: '#756553', rock: '#5e5147', shade: '#282727', path: '#958265', glow: '#dfb278' },
  'ash-marches': { ground: '#39302c', light: '#655044', rock: '#4c4540', shade: '#211e1d', path: '#87725b', glow: '#f1964a' },
  'first-city-ruins': { ground: '#46463d', light: '#74715c', rock: '#686550', shade: '#2a2d28', path: '#a39572', glow: '#d3b878' },
};
const CAPITAL_PALETTE: Palette = { ground: '#353630', light: '#5e5d4c', rock: '#514d42', shade: '#252824', path: '#99886b', glow: '#e4be75' };
const TERRAIN_SPRITES = '/game/homeworld/traversal-v231/';
const EXPLORATION_SPRITES = '/game/homeworld/traversal-v232/';
const WAYSTATION_WIDTHS: Readonly<Record<HomeworldRegionIdV68, number>> = {
  'cold-crown': 180, 'storm-chain': 165, 'leviathan-coast': 180, 'forbidden-reserve': 160,
  'luminous-marshes': 175, 'pillar-jungle': 180, 'glass-desert': 180, 'thermal-caves': 160,
  'ash-marches': 170, 'first-city-ruins': 160,
};
const images = new Map<string, HTMLImageElement>();
const failed = new Set<string>();
const canopyPresentationsV260 = new WeakMap<HTMLCanvasElement, CanopyGliderPresentationV260>();
/** Image loads are initiated by visible objects only, with bounded decoded-image retention. */
function sprite(src: string): HTMLImageElement | null {
  if (src.startsWith(INSTANCE_ART_ROOT_V241)) return instanceAssetImageV241(src);
  if (typeof Image === 'undefined' || failed.has(src)) return null;
  let image = images.get(src);
  if (!image) {
    image = new Image(); image.decoding = 'async';
    image.onerror = () => { failed.add(src); images.delete(src); };
    image.src = src; images.set(src, image);
    if (images.size > 64) { const key = images.keys().next().value; if (key) images.delete(key); }
  }
  return image.complete && image.naturalWidth > 0 ? image : null;
}
const inBounds = (p: Vec, b: Bounds, margin = 180) => p.x > b.x - margin && p.x < b.x + b.width + margin && p.y > b.y - margin && p.y < b.y + b.height + margin;
const usesRoadNetworkV237 = (s: OpenWorldStateV225) => s.worldVersion === 231 && s.roadNetworkVersion === 237;
const parkedTransportForV238 = (s: OpenWorldStateV225) => usesRoadNetworkV237(s) && s.traversalMobilityVersion === 238 && s.mode === 'foot'
  ? s.mobilityV238?.parked ?? null : null;
const routeInBoundsV237 = (route: RoadNetworkRouteV237, bounds: Bounds) => route.points.slice(1).some((b, index) => {
  const a = route.points[index], margin = route.width;
  return Math.max(a.x, b.x) + margin >= bounds.x && Math.min(a.x, b.x) - margin <= bounds.x + bounds.width
    && Math.max(a.y, b.y) + margin >= bounds.y && Math.min(a.y, b.y) - margin <= bounds.y + bounds.height;
});

const roadSurfaceTilesV237 = new Map<string, HTMLCanvasElement>();
const trailRibbonsV237 = new WeakMap<RoadNetworkRouteV237, readonly Vec[]>();
const roadNoiseV237 = (seed: number) => ((Math.imul(seed ^ (seed >>> 16), 0x45d9f3b) ^ 0x7f4a7c15) >>> 0) / 4294967296;
const roadSeedV237 = (route: RoadNetworkRouteV237) => [...route.id].reduce((seed, character) => Math.imul(seed, 31) + character.charCodeAt(0) | 0, 237);
function roadToneV237(a: string, b: string, blend: number) {
  return '#' + [1, 3, 5].map(offset => Math.round(parseInt(a.slice(offset, offset + 2), 16) * (1 - blend)
    + parseInt(b.slice(offset, offset + 2), 16) * blend).toString(16).padStart(2, '0')).join('');
}
/** Small deterministic material tiles, anchored in world coordinates. No new art files or per-frame noise. */
function roadSurfacePatternV237(g: CanvasRenderingContext2D, kind: RoadNetworkRouteV237['kind'], palette: Palette,
  project: (p: Vec, z?: number) => Vec, zoom: number) {
  const key = `${kind}:${palette.ground}:${palette.path}`;
  let tile = roadSurfaceTilesV237.get(key);
  if (!tile) {
    tile = document.createElement('canvas'); tile.width = 128; tile.height = 128;
    const material = tile.getContext('2d'); if (!material) return null;
    const road = kind === 'vehicle-road', foot = kind === 'foot-trail';
    material.fillStyle = roadToneV237(palette.ground, road ? palette.path : palette.rock, road ? .34 : .42);
    material.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 180; i++) {
      const x = roadNoiseV237(i * 83 + 17) * 128, y = roadNoiseV237(i * 173 + 419) * 128;
      const width = 1 + roadNoiseV237(i * 61 + 53) * (foot ? 6 : road ? 3 : 4);
      material.globalAlpha = .12 + roadNoiseV237(i * 37 + 239) * .28;
      material.fillStyle = i % 3 ? palette.light : palette.shade;
      material.fillRect(x, y, width, Math.max(1, width * .45));
    }
    material.globalAlpha = .14; material.strokeStyle = palette.shade; material.lineWidth = 1;
    for (let i = 0; i < 20; i++) {
      const x = roadNoiseV237(i * 113 + 701) * 128, y = roadNoiseV237(i * 197 + 11) * 128;
      material.beginPath(); material.moveTo(x, y);
      material.lineTo(x + 4 + roadNoiseV237(i * 67 + 29) * 12, y + roadNoiseV237(i * 109 + 41) * 5 - 2.5); material.stroke();
    }
    if (roadSurfaceTilesV237.size >= 24) roadSurfaceTilesV237.delete(roadSurfaceTilesV237.keys().next().value!);
    roadSurfaceTilesV237.set(key, tile);
  }
  const pattern = g.createPattern(tile, 'repeat'); if (!pattern) return null;
  const origin = project({ x: 0, y: 0 });
  // The caller already compresses the ground context by .8 in Y.
  pattern.setTransform(new DOMMatrix([zoom, 0, 0, zoom, origin.x, origin.y / .8]));
  return pattern;
}
/** Irregular edges stay inside the collision envelope. Geometry is static and bounded per authored segment. */
function trailRibbonV237(route: RoadNetworkRouteV237): readonly Vec[] {
  const cached = trailRibbonsV237.get(route); if (cached) return cached;
  const center: Vec[] = [], left: Vec[] = [], right: Vec[] = [], seed = roadSeedV237(route);
  for (let index = 1; index < route.points.length; index++) {
    const a = route.points[index - 1], b = route.points[index], length = Math.hypot(b.x - a.x, b.y - a.y);
    const divisions = Math.min(192, Math.max(1, Math.ceil(length / (route.kind === 'foot-trail' ? 34 : 47))));
    for (let step = index === 1 ? 0 : 1; step <= divisions; step++)
      center.push({ x: a.x + (b.x - a.x) * step / divisions, y: a.y + (b.y - a.y) * step / divisions });
  }
  for (let index = 0; index < center.length; index++) {
    const p = center[index], a = center[Math.max(0, index - 1)], b = center[Math.min(center.length - 1, index + 1)];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / length, ny = (b.x - a.x) / length;
    const outer = route.kind === 'foot-trail' ? .35 : .39, variation = route.kind === 'foot-trail' ? .13 : .09;
    const l = route.width * (outer + roadNoiseV237(seed + index * 79) * variation);
    const r = route.width * (outer + roadNoiseV237(seed + index * 113 + 37) * variation);
    left.push({ x: p.x + nx * l, y: p.y + ny * l }); right.push({ x: p.x - nx * r, y: p.y - ny * r });
  }
  const ribbon = [...left, ...right.reverse()]; trailRibbonsV237.set(route, ribbon); return ribbon;
}
function routeVisibleIntervalV237(a: Vec, b: Vec, bounds: Bounds, margin: number): readonly [number, number] | null {
  let first = 0, last = 1;
  for (const [start, delta, low, high] of [[a.x, b.x - a.x, bounds.x - margin, bounds.x + bounds.width + margin],
    [a.y, b.y - a.y, bounds.y - margin, bounds.y + bounds.height + margin]]) {
    if (Math.abs(delta) < .000001) { if (start < low || start > high) return null; continue; }
    const t0 = (low - start) / delta, t1 = (high - start) / delta;
    first = Math.max(first, Math.min(t0, t1)); last = Math.min(last, Math.max(t0, t1));
    if (first > last) return null;
  }
  return [first, last];
}

/** Physical widths remain unchanged. Natural corridors return before any surface or material is created. */
function drawRoadSurfaceV237(g: CanvasRenderingContext2D, route: RoadNetworkRouteV237,
  project: (p: Vec, z?: number) => Vec, zoom: number, palette: Palette, bounds: Bounds) {
  if (route.kind === 'unmarked') return;
  const road = route.kind === 'vehicle-road';
  const point = (p: Vec) => { const q = project(p, route.constructed ? 0 : sampleRoadTerrainV237(p).elevation); return { x: q.x, y: q.y / .8 }; };
  g.save(); g.scale(1, .8); g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]);
  const material = roadSurfacePatternV237(g, route.kind, palette, project, zoom);
  trace(g, route.points, point, false);
  g.lineWidth = route.width * zoom; g.strokeStyle = palette.rock + (road ? 'ff' : '24'); g.stroke();
  if (!road) {
    // Soil and exposed stone wear unevenly across the usable width, with no lane marking.
    trace(g, trailRibbonV237(route), point); g.fillStyle = material ?? palette.path; g.fill();
    g.strokeStyle = palette.ground + '70'; g.lineWidth = 1.5 * zoom; g.stroke();
    g.restore(); return;
  }
  g.lineWidth = route.width * .9 * zoom; g.strokeStyle = material ?? palette.path; g.stroke();
  // Segmented stone edging replaces the former dashed centre stripe.
  for (const side of [-1, 1]) {
    const edge = route.points.map((p, index) => {
      const a = route.points[Math.max(0, index - 1)], b = route.points[Math.min(route.points.length - 1, index + 1)];
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1, offset = route.width * .455 * side;
      return { x: p.x - (b.y - a.y) / length * offset, y: p.y + (b.x - a.x) / length * offset };
    });
    trace(g, edge, point, false); g.lineWidth = Math.max(2, route.width * .028) * zoom;
    g.strokeStyle = palette.light + '70'; g.setLineDash([31 * zoom, 7 * zoom, 19 * zoom, 6 * zoom]); g.stroke();
  }
  g.setLineDash([]); g.lineWidth = 1.4 * zoom; g.strokeStyle = palette.shade + '55'; g.beginPath();
  let joints = 0;
  for (let index = 1; index < route.points.length && joints < 128; index++) {
    const a = route.points[index - 1], b = route.points[index], interval = routeVisibleIntervalV237(a, b, bounds, route.width);
    if (!interval) continue;
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1, spacing = Math.max(76, route.width * .54);
    const nx = -(b.y - a.y) / length, ny = (b.x - a.x) / length;
    for (let distance = Math.ceil(interval[0] * length / spacing) * spacing; distance <= interval[1] * length && joints < 128; distance += spacing) {
      const x = a.x + (b.x - a.x) * distance / length, y = a.y + (b.y - a.y) * distance / length;
      const start = point({ x: x - nx * route.width * .42, y: y - ny * route.width * .42 });
      const end = point({ x: x + nx * route.width * .42, y: y + ny * route.width * .42 });
      g.moveTo(start.x, start.y); g.lineTo(end.x, end.y); joints++;
    }
  }
  g.stroke(); g.restore();
}

/** The atlas explains access without turning the world surface into a colour-coded diagram. */
function drawRoadNetworkMapV237(g: CanvasRenderingContext2D, project: (p: Vec) => Vec,
  mode: OpenWorldStateV225['mode'], compact: boolean) {
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const route of roadNetworkRoutesV237()) {
    const allowed = route.allowedModes.includes(mode), unmarked = route.kind === 'unmarked';
    const width = route.kind === 'vehicle-road' ? 2.8 : route.kind === 'mount-pass' ? 1.8 : 1.25;
    const dash = unmarked ? [2, 6] : route.kind === 'foot-trail' ? [2, 3] : route.kind === 'mount-pass' ? [6, 3] : [];
    trace(g, route.points, project, false);
    g.setLineDash(dash.map(value => value * (compact ? 2.4 : 1)));
    g.lineWidth = width * (compact ? 2.25 : 1) + (compact ? 2 : 1.2);
    g.globalAlpha = allowed ? .8 : .3; g.strokeStyle = '#17221e'; g.stroke();
    g.lineWidth = width * (compact ? 2.25 : 1);
    g.globalAlpha = allowed ? (unmarked ? .72 : .94) : .42;
    g.strokeStyle = ROAD_NETWORK_STYLES_V237[route.kind].color; g.stroke();
    if (!allowed && route.allowedModes.length === 1 && route.points.length > 1) {
      const index = Math.floor((route.points.length - 1) / 2), a = route.points[index], b = route.points[index + 1];
      const p = project({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), radius = compact ? 6 : 3.5;
      g.setLineDash([]); g.globalAlpha = .9; g.lineWidth = compact ? 2.8 : 1.5; g.strokeStyle = '#df9a85';
      g.beginPath(); g.moveTo(p.x - radius, p.y - radius); g.lineTo(p.x + radius, p.y + radius);
      g.moveTo(p.x + radius, p.y - radius); g.lineTo(p.x - radius, p.y + radius); g.stroke();
    }
  }
  g.restore();
}

/** Off-track guidance is a sensor overlay only. Its dashed treatment survives route selection. */
function drawRoadGuidanceV237(g: CanvasRenderingContext2D, route: readonly Vec[], project: (p: Vec) => Vec, compact: boolean) {
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (let index = 1; index < route.length; index++) {
    const a = route[index - 1], b = route[index], corridor = roadNetworkAtV237({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    g.setLineDash(!corridor || corridor.kind === 'unmarked' ? (compact ? [3, 4] : [6, 7]) : []);
    trace(g, [a, b], project, false); g.strokeStyle = '#17281ee6'; g.lineWidth = compact ? 4 : 7; g.stroke();
    g.strokeStyle = '#f3db9f'; g.lineWidth = compact ? 2 : 3; g.stroke();
  }
  g.restore();
}

const TRANSFER_COLOR_V239 = '#9cc9df';
const TRANSFER_ROUTE_POINT_LIMIT_V239 = 1024;
function transferViewV239(s: OpenWorldStateV225, transfer?: TraversalTransferV239 | null) {
  const W = openWorldConfigV231(s);
  return transfer && usesRoadNetworkV237(s) && Number.isFinite(transfer.x) && Number.isFinite(transfer.y)
    && transfer.x >= 0 && transfer.x <= W.width && transfer.y >= 0 && transfer.y <= W.height ? transfer : null;
}
/** A secondary sensor route belongs only to the atlas; it never creates a ground surface. */
function drawTransferFootRouteV239(g: CanvasRenderingContext2D, route: readonly Vec[], project: (p: Vec) => Vec, compact: boolean, bounds: Bounds) {
  if (route.length < 2 || route.length > TRANSFER_ROUTE_POINT_LIMIT_V239
    || route.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return;
  g.save(); g.beginPath(); g.rect(bounds.x, bounds.y, bounds.width, bounds.height); g.clip();
  g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash(compact ? [2, 3] : [5, 6]);
  trace(g, route, project, false); g.strokeStyle = '#10272be6'; g.lineWidth = compact ? 3.5 : 5; g.stroke();
  g.strokeStyle = TRANSFER_COLOR_V239; g.lineWidth = compact ? 1.5 : 2.2; g.stroke(); g.restore();
}
function drawTransferSymbolV239(g: CanvasRenderingContext2D, p: Vec, radius: number) {
  g.save(); g.translate(p.x, p.y); g.setLineDash([]);
  g.fillStyle = '#14252b'; g.strokeStyle = TRANSFER_COLOR_V239; g.lineWidth = radius > 6 ? 1.7 : 1.2;
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 3 * i - Math.PI / 2, x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath(); g.fill(); g.stroke();
  // Two short footprints distinguish a dismount point from a destination or parked body.
  g.strokeStyle = '#e0f2f6'; g.lineWidth = radius > 6 ? 2 : 1;
  g.beginPath(); g.moveTo(-radius * .23, -radius * .32); g.lineTo(-radius * .23, radius * .12);
  g.moveTo(radius * .23, -radius * .08); g.lineTo(radius * .23, radius * .36); g.stroke(); g.restore();
}
const transferLabelV239 = (text: string) => text.length > 48 ? text.slice(0, 47) + '…' : text;

const EXPLORATION_STATUS_COLORS_V240: Readonly<Record<ExplorationSiteStatusV240, string>> = {
  unexplored: '#c1cbbf', recorded: '#e5c789', reported: '#94c9b0', rested: '#a9aaa0',
};
const EXPLORATION_FEEDBACK_COLORS_V240: Readonly<Record<ExplorationKindV232, string>> = {
  camp: '#b8d7a2', vista: '#a4ded2', cache: '#f0ce8b', archive: '#cbc2e1',
};
const explorationViewV240 = (s: OpenWorldStateV225, view?: TraversalExplorationViewV240 | null) =>
  s.worldVersion === 231 && s.explorationVersion === 232 && view?.knowledge.version === 240 ? view : null;

/** Silhouettes carry function; colour carries actual outing/campaign knowledge. */
function drawExplorationSymbolV240(g: CanvasRenderingContext2D, p: Vec, kind: ExplorationKindV232,
  radius: number, status: ExplorationSiteStatusV240, accent?: string) {
  const color = accent ?? EXPLORATION_STATUS_COLORS_V240[status], filled = status !== 'unexplored';
  g.save(); g.translate(p.x, p.y); g.setLineDash([]);
  g.lineWidth = radius < 4 ? .9 : 1.4; g.strokeStyle = color; g.fillStyle = filled ? color : '#14251f';
  g.beginPath();
  if (kind === 'camp') {
    g.moveTo(0, -radius * 1.15); g.lineTo(radius, radius * .8); g.lineTo(-radius, radius * .8);
  } else if (kind === 'vista') {
    g.ellipse(0, 0, radius * 1.3, radius * .8, 0, 0, Math.PI * 2);
  } else if (kind === 'cache') {
    g.rect(-radius * 1.15, -radius * .8, radius * 2.3, radius * 1.6);
  } else {
    g.moveTo(-radius * .65, radius); g.lineTo(radius * .65, radius);
    g.lineTo(radius * .65, -radius * .6); g.lineTo(0, -radius * 1.15); g.lineTo(-radius * .65, -radius * .6);
  }
  g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = filled ? '#1a3027' : color; g.fillStyle = g.strokeStyle; g.lineWidth = radius < 4 ? .8 : 1.1;
  g.beginPath();
  if (kind === 'vista') { g.arc(0, 0, radius * .3, 0, Math.PI * 2); g.fill(); }
  else if (kind === 'cache') { g.moveTo(-radius * .9, -radius * .18); g.lineTo(radius * .9, -radius * .18); g.stroke(); }
  else if (kind === 'archive') { g.moveTo(0, -radius * .45); g.lineTo(0, radius * .55); g.stroke(); }
  else if (radius >= 4) { g.moveTo(0, -radius * .15); g.lineTo(0, radius * .8); g.stroke(); }
  g.restore();
}

/** Survey is a bounded live annotation, never a geography cache key or a fog mask.
 * Every circle, approach and name comes from the existing terrain catalogue. */
function drawSurveyedDistrictsV240(g: CanvasRenderingContext2D, b: Bounds, s: OpenWorldStateV225,
  view: TraversalExplorationViewV240, compact: boolean, point: (p: Vec) => Vec) {
  const charted = new Set(view.knowledge.chartedDistrictIds);
  const focus = compact ? regionAtV225(s)?.id : view.focusRegion ?? regionAtV225(s)?.id;
  const districts = regionDistrictsV231().filter(district => charted.has(district.id));
  g.save(); g.beginPath(); g.rect(b.x, b.y, b.width, b.height); g.clip();
  for (const district of districts) {
    const p = point(district.center), edge = point({ x: district.center.x + district.radius, y: district.center.y + district.radius });
    g.strokeStyle = district.region === focus ? '#a7c7b1' : '#a7c7b159';
    g.lineWidth = compact ? .65 : 1; g.setLineDash(compact ? [1, 3] : [3, 5]);
    g.beginPath(); g.ellipse(p.x, p.y, edge.x - p.x, edge.y - p.y, 0, 0, Math.PI * 2); g.stroke();
    const approach = point(terrainDistrictApproachV231(district)), r = compact ? 1.6 : 3.5;
    g.save(); g.translate(approach.x, approach.y); g.rotate(Math.atan2(p.y - approach.y, p.x - approach.x));
    g.strokeStyle = '#b5d7b6'; g.lineWidth = compact ? .9 : 1.4; g.setLineDash([]);
    g.beginPath(); g.moveTo(-r, -r); g.lineTo(0, 0); g.lineTo(-r, r); g.stroke(); g.restore();
  }
  // At most six atlas labels, with small collision-aware callouts. Mini-map symbols
  // stay legible without a wall of place names; routes are drawn over this layer.
  if (!compact && b.width >= 360) {
    g.font = '11px sans-serif'; g.textAlign = 'left'; g.setLineDash([]);
    const occupied: Bounds[] = openRegionsForV231(s).map(region => {
      const p = point(region.gate), width = region.name.length * 8;
      return { x: p.x - width / 2, y: p.y + 8, width, height: 19 };
    });
    const overlaps = (a: Bounds, c: Bounds) => a.x < c.x + c.width + 5 && a.x + a.width + 5 > c.x
      && a.y < c.y + c.height + 4 && a.y + a.height + 4 > c.y;
    for (const district of districts.filter(district => district.region === focus).slice(0, 6)) {
      const p = point(district.center), edge = point({ x: district.center.x + district.radius, y: district.center.y });
      const width = Math.min(b.width - 20, g.measureText(district.name).width + 4), radius = edge.x - p.x;
      let box: Bounds | undefined;
      for (const offset of [0, -24, 24, -48, 48, -72, 72, -96, 96]) {
        for (const x of [p.x + radius + 7, p.x - radius - width - 7]) {
          const candidate = { x: Math.max(b.x + 8, Math.min(b.x + b.width - width - 8, x)),
            y: Math.max(b.y + 5, Math.min(b.y + b.height - 50, p.y - 7 + offset)), width, height: 16 };
          if (!occupied.some(other => overlaps(candidate, other))) { box = candidate; break; }
        }
        if (box) break;
      }
      if (!box) continue;
      occupied.push(box);
      g.strokeStyle = '#a7c7b177'; g.lineWidth = .8; g.beginPath(); g.moveTo(p.x, p.y);
      g.lineTo(Math.max(box.x, Math.min(box.x + box.width, p.x)), box.y + 8); g.stroke();
      g.strokeStyle = '#10201be8'; g.lineWidth = 3; g.strokeText(district.name, box.x + 2, box.y + 12);
      g.fillStyle = '#c4ddcb'; g.fillText(district.name, box.x + 2, box.y + 12);
    }
  }
  g.restore();
}

function activeExplorationFeedbackV240(s: OpenWorldStateV225, view: TraversalExplorationViewV240 | null) {
  const feedback = view?.feedback;
  if (!feedback || !Number.isSafeInteger(feedback.tick) || !Number.isSafeInteger(s.tick)) return null;
  const age = s.tick - feedback.tick, site = explorationSiteV232(feedback.siteId);
  if (age < 0 || age >= EXPLORATION_FEEDBACK_TICKS_V240 || !site || site.kind !== feedback.kind
    || !view?.knowledge.bySiteId[site.id]?.known) return null;
  return { feedback, site, age };
}

function drawExplorationFeedbackV240(g: CanvasRenderingContext2D, p: Vec, feedback: ExplorationFeedbackV240,
  age: number, zoom: number, reducedMotion: boolean, knowledge: ExplorationKnowledgeV240, cw: number, ch: number) {
  const progress = reducedMotion ? 0 : age / EXPLORATION_FEEDBACK_TICKS_V240;
  const color = EXPLORATION_FEEDBACK_COLORS_V240[feedback.kind], radius = (48 + progress * 24) * zoom;
  g.save(); g.globalAlpha = reducedMotion ? .95 : 1 - progress * .65;
  g.strokeStyle = color; g.lineWidth = 1.7 * zoom; g.setLineDash([]);
  g.beginPath(); g.ellipse(p.x, p.y, radius, radius * .43, 0, 0, Math.PI * 2); g.stroke();
  drawExplorationSymbolV240(g, { x: p.x, y: p.y + 24 * zoom }, feedback.kind, 6 * zoom, 'unexplored', color);
  label(g, explorationFeedbackLabelV240(feedback, knowledge), {
    x: Math.max(150, Math.min(cw - 150, p.x)),
    y: Math.max(24, Math.min(ch - 28, p.y + (51 - progress * 7) * zoom)),
  }, 13 * zoom, color);
  g.restore();
}

function explorationCanvasDataV240(canvas: HTMLCanvasElement, view: TraversalExplorationViewV240 | null) {
  canvas.dataset.explorationPresentationVersion = view ? '240' : 'legacy';
  canvas.dataset.chartedDistrictsV240 = String(view?.knowledge.chartedDistrictIds.length ?? 0);
  canvas.dataset.reportedExplorationSitesV240 = String(view?.knowledge.reportedSiteIds.length ?? 0);
}

/** Atlas interaction returns a destination only; it never moves the actor or writes a save. */
export function traversalWaypointAtMapV232(s: OpenWorldStateV225, nx: number, ny: number): TraversalWaypointV231 | null {
  if (!Number.isFinite(nx) || !Number.isFinite(ny) || nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;
  if (activeInstanceZoneV241(s)) return null;
  const transport = parkedTransportAtMapV238(s, nx, ny); if (transport) return transport;
  if (s.explorationVersion !== 232) return null;
  const W = openWorldConfigV231(s);
  if (instancesEnabledV241(s)) {
    const entrance = instanceEntrancesV241(s).map(item => ({ item, distance: Math.hypot(item.x / W.width - nx, (item.y / W.height - ny) * .75) }))
      .filter(item => item.distance < .016).sort((a, b) => a.distance - b.distance)[0]?.item;
    if (entrance) return { x: entrance.x, y: entrance.y, label: (entrance.kind === 'elite-wilds' ? 'Territoire élite · ' : 'Entrée · ') + entrance.label };
  }
  let closest: ExplorationSiteV232 | null = null, best = .036;
  for (const site of explorationSitesV232()) {
    const distance = Math.hypot(site.x / W.width - nx, (site.y / W.height - ny) * .75);
    if (distance < best) { closest = site; best = distance; }
  }
  return closest ? { x: closest.x, y: closest.y, label: closest.label, siteId: closest.id } : null;
}

/** Shared simulation decisions drive the DOM hint and the nearby ground ring. */
export function traversalInteractionHintV232(s: OpenWorldStateV225, knowledge?: ExplorationKnowledgeV240 | null) {
  if (activeInstanceZoneV241(s)) return null;
  const interaction = explorationInteractionPresentationV240(
    explorationInteractionV232(s, usesRoadNetworkV237(s) ? sampleRoadTerrainV237 : sampleTerrainV231), knowledge ?? null); if (!interaction) return null;
  const { site, action, ready, reason } = interaction;
  return { siteId: site.id, label: site.label, action, ready, reason,
    distance: Math.hypot(site.x - s.x, site.y - s.y), visited: knowledge?.bySiteId[site.id]?.known ?? s.discovered.includes(site.id) };
}

/** Exact Voronoi polygons, cached at two historical world versions; no world-size bitmap. */
const polygons = new Map<number, { id: HomeworldRegionIdV68; points: Vec[] }[]>();
function biomePolygons(version: 225 | 231) {
  const cached = polygons.get(version); if (cached) return cached;
  const W = openWorldConfigV231(version), regions = openRegionsForV231(version);
  const result = regions.map(region => {
    let points: Vec[] = [{ x: 0, y: 0 }, { x: W.width, y: 0 }, { x: W.width, y: W.height }, { x: 0, y: W.height }];
    for (const other of regions) {
      if (other.id === region.id) continue;
      const dx = other.gate.x - region.gate.x, dy = other.gate.y - region.gate.y;
      const limit = (other.gate.x ** 2 + other.gate.y ** 2 - region.gate.x ** 2 - region.gate.y ** 2) / 2;
      const clipped: Vec[] = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length];
        const da = a.x * dx + a.y * dy - limit, db = b.x * dx + b.y * dy - limit;
        if (da <= 0) clipped.push(a);
        if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); clipped.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); }
      }
      points = clipped;
    }
    return { id: region.id, points };
  });
  polygons.set(version, result); return result;
}
function trace(g: CanvasRenderingContext2D, points: readonly Vec[], project: (p: Vec) => Vec, close = true) {
  if (!points.length) return;
  g.beginPath(); points.forEach((point, index) => { const p = project(point); if (index) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); });
  if (close) g.closePath();
}
const terrainColor = (f: TerrainFeatureV231) => ({
  stream: '#214f59', pool: '#193943', marsh: '#25473b', lava: '#d45522',
  ravine: '#151d21', crevasse: '#183544', bridge: '#8a7f64',
  ramp: PALETTES[f.region].path, terrace: PALETTES[f.region].light,
  ridge: PALETTES[f.region].rock, ruins: '#6f6b55', geyser: '#887159',
}[f.kind]);

const GROUND_TEXTURES: Record<HomeworldRegionIdV68, string> = {
  'cold-crown': 'ground-frost', 'storm-chain': 'ground-basalt', 'ash-marches': 'ground-basalt',
  'leviathan-coast': 'ground-coast', 'forbidden-reserve': 'ground-jungle', 'pillar-jungle': 'ground-jungle',
  'luminous-marshes': 'ground-marsh', 'glass-desert': 'ground-glass-sand',
  'thermal-caves': 'ground-sulfur', 'first-city-ruins': 'ground-ruins',
};
const GROUND_DETAIL_IDS = new Set(['ice-crevasse', 'ash-lava-fissure', 'alien-stream-bend', 'stream-ford', 'lava-crust-island', 'talus-slope']);
/** The authored seamless material is sampled whole, with one source pixel per world unit.
 * No crop, mirrored illustration, generated geometry or independent animation is involved. */
function surfacePattern(g: CanvasRenderingContext2D, id: string, project: (p: Vec, z?: number) => Vec, zoom: number, elevation = 0) {
  const image = sprite(TERRAIN_SPRITES + id + '.webp'); if (!image) return null;
  const pattern = g.createPattern(image, 'repeat'); if (!pattern) return null;
  const origin = project({ x: 0, y: 0 }, elevation);
  pattern.setTransform(new DOMMatrix([zoom, 0, 0, zoom * .8, origin.x, origin.y]));
  return pattern;
}
function textureCurrentPath(g: CanvasRenderingContext2D, id: string, project: (p: Vec, z?: number) => Vec, zoom: number, elevation = 0, alpha = 1) {
  const pattern = surfacePattern(g, id, project, zoom, elevation); if (!pattern) return false;
  g.save(); g.clip(); g.globalAlpha = alpha; g.fillStyle = pattern; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); return true;
}
function drawChannelMaterial(g: CanvasRenderingContext2D, feature: TerrainFeatureV231, project: (p: Vec, z?: number) => Vec, zoom: number) {
  if (feature.kind !== 'stream' && feature.kind !== 'lava') return;
  const pattern = surfacePattern(g, feature.kind === 'stream' ? 'surface-water' : 'surface-lava', project, zoom, feature.elevation);
  if (!pattern) return;
  const radius = feature.width * .48;
  g.save(); g.beginPath();
  // Clip the native material to the actual river/lava footprint instead of placing a large
  // standalone stream illustration across a passable bank, bridge or neighbouring path.
  for (let i = 1; i < feature.points.length; i++) {
    const a = feature.points[i - 1], b = feature.points[i], length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / length * radius, ny = (b.x - a.x) / length * radius;
    const points = [{ x: a.x - nx, y: a.y - ny }, { x: b.x - nx, y: b.y - ny }, { x: b.x + nx, y: b.y + ny }, { x: a.x + nx, y: a.y + ny }];
    points.forEach((v, index) => { const p = project(v, feature.elevation); if (index) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.closePath();
  }
  for (const point of feature.points) { const p = project(point, feature.elevation); g.moveTo(p.x + radius * zoom, p.y); g.ellipse(p.x, p.y, radius * zoom, radius * zoom * .8, 0, 0, Math.PI * 2); }
  g.clip(); g.fillStyle = pattern; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore();
}

function drawLandform(g: CanvasRenderingContext2D, f: TerrainFeatureV231, project: (p: Vec, z?: number) => Vec, zoom: number, tick: number) {
  const p = (v: Vec) => project(v, f.elevation);
  const palette = PALETTES[f.region];
  if (f.shape === 'polygon') {
    if ((f.kind === 'bridge' || f.kind === 'ramp') && sprite(TERRAIN_SPRITES + f.spriteId + '.webp')) return;
    if (f.elevation > f.baseElevation && f.kind !== 'ramp') {
      // Southern cliff faces are connected to the exact walkable top polygon.
      for (let i = 0; i < f.points.length; i++) {
        const a = f.points[i], b = f.points[(i + 1) % f.points.length];
        if (b.x >= a.x) continue;
        const topA = p(a), topB = p(b), lowA = project(a, f.baseElevation), lowB = project(b, f.baseElevation);
        trace(g, [topA, topB, lowB, lowA], v => v);
        const shade = g.createLinearGradient(0, topA.y, 0, lowA.y);
        shade.addColorStop(0, palette.rock); shade.addColorStop(1, palette.shade); g.fillStyle = shade; g.fill();
        textureCurrentPath(g, GROUND_TEXTURES[f.region], project, zoom, f.elevation, .38);
        g.strokeStyle = '#141a1799'; g.lineWidth = Math.max(1, zoom * 2); g.stroke();
        for (let n = 1; n < 6; n++) {
          const t = n / 6; g.strokeStyle = '#0b11112e'; g.beginPath();
          g.moveTo(topA.x + (topB.x - topA.x) * t, topA.y + (topB.y - topA.y) * t);
          g.lineTo(lowA.x + (lowB.x - lowA.x) * t + 6 * zoom, lowA.y + (lowB.y - lowA.y) * t); g.stroke();
        }
      }
    }
    // Ramps sample their real varying elevation rather than lifting a flat decal.
    if (f.kind === 'ramp') {
      trace(g, f.points.map((v, index) => project(v, index < 2 ? f.baseElevation : f.elevation)), v => v);
    } else trace(g, f.points, p);
    if (f.kind === 'bridge' || f.kind === 'ramp') {
      // Loading fallback is subdued; a ford must never gain an opaque ochre platform.
      g.save(); g.globalAlpha = .2; g.fillStyle = f.spriteId === 'stream-ford' ? '#29433f' : palette.rock; g.fill(); g.restore();
    } else {
      g.fillStyle = terrainColor(f); g.fill();
      const material = f.kind === 'pool' ? 'surface-water' : f.kind === 'geyser' ? 'ground-sulfur'
        : f.kind === 'marsh' ? 'ground-marsh' : GROUND_TEXTURES[f.region];
      textureCurrentPath(g, material, project, zoom, f.elevation);
      g.strokeStyle = f.kind === 'pool' ? '#142d2a44' : `${palette.shade}55`; g.lineWidth = Math.max(1, zoom); g.stroke();
    }
  } else {
    trace(g, f.points, p, false); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = palette.shade + '88'; g.lineWidth = (f.width + 16) * zoom; g.stroke();
    // The projected material footprint is compressed in Y. Keep its surrounding
    // bank dark so the wider screen-space stroke cannot expose a bright colour band.
    g.strokeStyle = f.kind === 'stream' || f.kind === 'lava' ? palette.shade : terrainColor(f);
    g.lineWidth = f.width * zoom; g.stroke();
    if (f.kind === 'stream' || f.kind === 'lava') {
      drawChannelMaterial(g, f, project, zoom);
      trace(g, f.points, p, false); g.lineCap = 'butt';
      g.strokeStyle = f.kind === 'lava' ? '#db9a4f22' : '#b4e1d612'; g.lineWidth = Math.max(.7, zoom);
      g.setLineDash([35 * zoom, 230 * zoom, 16 * zoom, 170 * zoom]); g.lineDashOffset = -tick * .18 * zoom; g.stroke(); g.setLineDash([]);
    }
  }
}

function drawNative(g: CanvasRenderingContext2D, src: string, p: Vec, width: number, pivot = .75, alpha = 1): boolean {
  const image = sprite(src); if (!image) return false;
  const height = width * image.naturalHeight / image.naturalWidth;
  g.save(); g.globalAlpha = alpha; g.drawImage(image, p.x - width * .5, p.y - height * pivot, width, height); g.restore(); return true;
}
type RampRasterV232 = { image: HTMLImageElement; mesh: RampProjectionMeshV232; canvas: HTMLCanvasElement; x: number; y: number; width: number; height: number };
/** At most four 1024² rasters (~16 MiB RGBA). A corrected ramp still costs one draw per frame. */
const rampRastersV232 = new Map<string, RampRasterV232>();
function rampRasterV232(feature: TerrainFeatureV231, image: HTMLImageElement, mesh: RampProjectionMeshV232): RampRasterV232 | null {
  const cached = rampRastersV232.get(feature.id);
  if (cached?.image === image && cached.mesh === mesh) return cached;
  const plane = mesh.vertices.map(v => ({ x: v.x, y: v.y * .8 - v.elevation * .6 }));
  const x = Math.min(...plane.map(p => p.x)) - 2, y = Math.min(...plane.map(p => p.y)) - 2;
  const width = Math.max(...plane.map(p => p.x)) - x + 2, height = Math.max(...plane.map(p => p.y)) - y + 2;
  const scale = Math.min(1.25, 1024 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(1024, Math.ceil(width * scale)); canvas.height = Math.min(1024, Math.ceil(height * scale));
  const g = canvas.getContext('2d'); if (!g) return null;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (const triangle of mesh.triangles) {
    const source = triangle.map(i => ({ x: mesh.vertices[i].u * image.naturalWidth, y: mesh.vertices[i].v * image.naturalHeight }));
    const target = triangle.map(i => ({ x: (plane[i].x - x) * scale, y: (plane[i].y - y) * scale }));
    const [a, b, c] = source, [p, q, r] = target;
    const sx = b.x - a.x, sy = b.y - a.y, tx = c.x - a.x, ty = c.y - a.y, determinant = sx * ty - tx * sy;
    if (Math.abs(determinant) < 1e-8) continue;
    const aa = ((q.x - p.x) * ty - (r.x - p.x) * sy) / determinant;
    const ab = ((q.y - p.y) * ty - (r.y - p.y) * sy) / determinant;
    const ac = (sx * (r.x - p.x) - tx * (q.x - p.x)) / determinant;
    const ad = (sx * (r.y - p.y) - tx * (q.y - p.y)) / determinant;
    g.save();
    // Subpixel overlap prevents anti-aliased cracks at shared edges. Texture coordinates
    // remain unchanged; only the clip expands by half a raster pixel.
    const center = { x: (p.x + q.x + r.x) / 3, y: (p.y + q.y + r.y) / 3 };
    trace(g, target.map(v => { const length = Math.hypot(v.x - center.x, v.y - center.y) || 1;
      return { x: v.x + (v.x - center.x) / length * .5, y: v.y + (v.y - center.y) / length * .5 }; }), v => v);
    g.clip(); g.transform(aa, ab, ac, ad, p.x - aa * a.x - ac * a.y, p.y - ab * a.x - ad * a.y);
    // Restrict each texture draw to the native source window needed by this triangle.
    const cropX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)) - 1), cropY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)) - 1);
    const cropW = Math.min(image.naturalWidth, Math.ceil(Math.max(a.x, b.x, c.x)) + 1) - cropX;
    const cropH = Math.min(image.naturalHeight, Math.ceil(Math.max(a.y, b.y, c.y)) + 1) - cropY;
    g.drawImage(image, cropX, cropY, cropW, cropH, cropX, cropY, cropW, cropH); g.restore();
  }
  const result = { image, mesh, canvas, x, y, width: canvas.width / scale, height: canvas.height / scale };
  if (rampRastersV232.size >= 4) rampRastersV232.delete(rampRastersV232.keys().next().value!);
  rampRastersV232.set(feature.id, result); return result;
}
/** A bridge/ramp deck belongs to its collision quad, even when a district faces another heading.
 * Source top is the far edge. The affine transform preserves all native pixels and their alpha;
 * the exact geometric floor remains underneath transparent margins. */
function drawGroundQuad(g: CanvasRenderingContext2D, src: string, points: readonly Vec[], project: (p: Vec, z?: number) => Vec, baseElevation: number, elevation: number, feature: TerrainFeatureV231, zoom: number, terrainSample: typeof sampleTerrainV231 = sampleTerrainV231) {
  if (points.length !== 4) return false;
  const image = sprite(src); if (!image) return false;
  const mesh = src.endsWith('/mountain-ramp.webp') ? rampProjectionMeshV232(feature, terrainSample) : null;
  const corrected = mesh ? rampRasterV232(feature, image, mesh) : null;
  if (corrected) {
    const at = project({ x: corrected.x, y: corrected.y / .8 });
    g.drawImage(corrected.canvas, at.x, at.y, corrected.width * zoom, corrected.height * zoom); return true;
  }
  const a = project(points[3], elevation), b = project(points[2], elevation), d = project(points[0], baseElevation);
  // Measured usable deck/path, rather than the transparent image margins. Native side walls
  // remain outside the walkable quad. Ford/island assets keep their complete ground window.
  const uv = src.endsWith('/basalt-bridge.webp') ? [.335, .08, .319, .86]
    : src.endsWith('/mountain-ramp.webp') ? MOUNTAIN_RAMP_UV_V231 : [0, 0, 1, 1];
  const sourceWidth = image.naturalWidth * uv[2], sourceHeight = image.naturalHeight * uv[3];
  g.save();
  g.transform((b.x - a.x) / sourceWidth, (b.y - a.y) / sourceWidth,
    (d.x - a.x) / sourceHeight, (d.y - a.y) / sourceHeight, a.x, a.y);
  g.translate(-image.naturalWidth * uv[0], -image.naturalHeight * uv[1]);
  g.drawImage(image, 0, 0); g.restore(); return true;
}
function drawGroundShadow(g: CanvasRenderingContext2D, p: Vec, radius: number) {
  g.fillStyle = '#0b100e55'; g.beginPath(); g.ellipse(p.x + radius * .12, p.y + radius * .08, radius, radius * .36, 0, 0, Math.PI * 2); g.fill();
}
function drawHunter(g: CanvasRenderingContext2D, p: Vec, heading: number, distance: number, speed: number, tick: number, zoom: number) {
  const directions: HomeworldYouthDirectionV74[] = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];
  const { frame, source } = homeworldYouthFrameV74({ seconds: tick / 60, moving: Math.abs(speed) > 5,
    distanceWorld: distance, velocity: { x: Math.cos(heading) * Math.abs(speed), y: Math.sin(heading) * Math.abs(speed) },
    lastDirection: directions[(Math.round(heading / (Math.PI / 4)) + 8) % 8] });
  drawGroundShadow(g, p, 16 * zoom);
  const image = sprite(source.src);
  if (image) { const scale = 68 * zoom / frame.bodyHeight; const [x, y, w, h] = frame.rect;
    g.drawImage(image, x, y, w, h, p.x - frame.pivot[0] * scale, p.y - frame.pivot[1] * scale, w * scale, h * scale); }
  else { g.strokeStyle = '#ded6b5'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y - 14 * zoom, 12 * zoom, 0, Math.PI * 2); g.stroke(); }
}

/** Transport identities remain stable. The recovered Canopy harness has a separate
 * presentation-only deploy/fold cycle driven by the existing mount state. */
function drawTransportPoseV238(g: CanvasRenderingContext2D, p: Vec, mode: 'vehicle' | 'mount', modelId: string, heading: number, zoom: number,
  rider?: { visual: TraversalPlayerVisualV246; speed: number; distance: number; reducedMotion?: boolean;
    report?: (selected: number, ready: number, error: number, calibration: string) => void },
  canopyPresentation?: CanopyGliderPresentationV260, flightPresentation?: { airborne: boolean }) {
  const isCanopy = mode === 'vehicle' && modelId === 'canopy_glider';
  const canopyImage = isCanopy ? sprite(CANOPY_WING_RIG_V261.source) : null;
  const harnessReady = isCanopy && canopyWingSourceReadyV261(canopyImage);
  const utilityStation = traversalUtilityStationV261(modelId, mode);
  const utilityImage = utilityStation ? sprite(utilityStation.art.src) : null;
  const utilityReady = traversalUtilityImageReadyV261(utilityStation, utilityImage);
  const utilityFootplates = utilityReady ? traversalUtilityFootplatesV262(modelId, mode) : null;
  const utilityFloor = utilityFootplates ? sprite(utilityFootplates.floor) : null;
  const utilityActuator = utilityFootplates ? sprite(UTILITY_ACTUATOR_V262.src) : null;
  const utilityFootplatesReady = utilityFootplateSourcesReadyV262(utilityFootplates, utilityImage, utilityFloor, utilityActuator);
  const art = harnessReady ? CANOPY_GLIDER_ART_V260
    : utilityReady ? utilityStation!.art : traversalTransportArtV246(modelId, mode);
  const nativeTransport = utilityReady ? utilityImage : art ? sprite(art.src) : null;
  const parentTransform = harnessReady && typeof g.getTransform === 'function' ? g.getTransform() : null;
  const canvasScale = parentTransform ? Math.max(Math.hypot(parentTransform.a, parentTransform.b), Math.hypot(parentTransform.c, parentTransform.d)) : 1;
  const transport = harnessReady ? canopyWingImageV262(g.canvas, canopyImage!,
    canopyPresentation?.progress ?? (rider ? 1 : 0), CANOPY_GLIDER_ART_V260.width * Math.abs(zoom) * canvasScale) : nativeTransport;
  if (isCanopy && g.canvas?.dataset) g.canvas.dataset.canopyGliderArtV260 = harnessReady ? 'suspended-harness' : 'legacy-gondola';
  if (isCanopy && g.canvas?.dataset) g.canvas.dataset.canopyWingModeV261 = harnessReady ? 'single-source-mesh' : 'legacy-gondola';
  if (g.canvas?.dataset) g.canvas.dataset.utilityStationV261 = utilityStation
    ? utilityReady ? 'illustrated-station' : 'legacy-unresolved-station' : '';
  if (g.canvas?.dataset) g.canvas.dataset.utilityFootplatesV262 = utilityFootplates
    ? utilityFootplatesReady ? 'source-rest' : 'static-v261-missing-floor-or-actuator' : '';
  if (transport && art) {
    const geometry = traversalTransportGeometryV246(art, harnessReady ? 1536 : nativeTransport!.naturalWidth,
      harnessReady ? 1024 : nativeTransport!.naturalHeight, heading, zoom, p);
    const occupantLayers = utilityReady ? utilityStation!.occupantLayers : traversalOccupantLayersV253(modelId, mode);
    const pilotVisibility = utilityReady ? 'visible' : traversalTransportPilotVisibilityV252(modelId, mode);
    const visibleRider = pilotVisibility === 'visible' ? rider : undefined;
    const appearance = visibleRider ? visibleRider.visual.inspectionHideEquipmentV260
      ? traversalInspectionAppearanceV260(visibleRider.visual.appearance) : visibleRider.visual.appearance : null;
    const morphology = appearance ? hunterWorldMorphologyV1(appearance) : null;
    const pose = visibleRider ? traversalMountedPoseV246(appearance!, art, geometry, visibleRider.speed, visibleRider.distance,
      visibleRider.reducedMotion, morphology!.heightScale, morphology!.widthScale) : null;
    const footplatesPose = utilityFootplatesReady && pose ? utilityFootplatePoseV262(utilityFootplates!, geometry, pose.contacts) : null;
    if (footplatesPose?.moved && g.canvas?.dataset) g.canvas.dataset.utilityFootplatesV262 = 'articulated-source-pieces';
    if (!flightPresentation?.airborne) drawGroundShadow(g, p, 36 * zoom);
    let selected = 0, ready = 0;
    const tracePolygon = (polygon: readonly Vec[]) => polygon.forEach((point, index) => {
      const world = geometry.point(point);
      if (index === 0) g.moveTo(world.x, world.y); else g.lineTo(world.x, world.y);
      if (index === polygon.length - 1) g.closePath();
    });
    const clipInterior = () => {
      if (!occupantLayers?.interiorClip.length) return;
      g.beginPath(); tracePolygon(occupantLayers.interiorClip); g.clip();
    };
    const drawRider = (pass: 'far' | 'near' | 'grip') => {
      if (!rider || !pose) return;
      g.save(); clipInterior();
      const result = drawTraversalAvatarV246(g, rider.visual, pose.frame, true, pass);
      g.restore();
      selected += result.selected; ready += result.ready;
    };
    if (occupantLayers?.farPass !== 'after-transport') drawRider('far');
    const drawTransport = () => {
      if (footplatesPose?.moved) { drawUtilityFootplateBaseV262(g, nativeTransport!, utilityFloor!, footplatesPose); return; }
      g.save(); g.translate(p.x, p.y);
      if (art.mode === 'overhead') { g.scale(geometry.zoom, geometry.zoom * .8); g.rotate(geometry.rotation);
        g.drawImage(transport, -geometry.width / 2, -geometry.height / 2, geometry.width, geometry.height); }
      else { g.scale(geometry.zoom * geometry.flip, geometry.zoom);
        g.drawImage(transport, -geometry.width / 2, -geometry.height * (1 - (art.footY ?? 0)), geometry.width, geometry.height); }
      g.restore();
    };
    const drawFootplates = (pass: 'far' | 'far-rim' | 'near' | 'near-rim') => {
      if (footplatesPose?.moved) drawUtilityFootplatePassV262(g, nativeTransport!, utilityActuator!, footplatesPose, pass);
    };
    drawTransport();
    drawFootplates('far');
    if (occupantLayers?.farPass === 'after-transport') drawRider('far');
    drawFootplates('far-rim');
    drawFootplates('near');
    drawRider('near');
    if (pose && art.foreground?.length) {
      // Reuse the exact source pixels for the near saddle rim, foot straps or
      // control pedestal. These surfaces occlude the pilot before the hands.
      g.save(); g.beginPath();
      art.foreground.forEach((polygon, index) => {
        if (!footplatesPose?.moved || utilityFootplates!.retainedForegroundIndices.includes(index)) tracePolygon(polygon);
      });
      g.clip(); drawTransport(); g.restore();
    }
    drawFootplates('near-rim');
    if (pose && (art.mode === 'overhead' || art.calibration === 'profile-sockets')) {
      // The sprite is projected on the ground; these short links connect its
      // authored supports to the rider's elevated grip and fitted stirrups.
      // Profile control extensions also accommodate the selected rider's stature.
      g.save(); g.strokeStyle = mode === 'mount' ? '#725542' : '#a9aaa0'; g.lineWidth = Math.max(.8, 1.25 * zoom);
      clipInterior();
      for (const [sockets, contacts] of [[art.hands, ['handFront', 'handBack']], [art.feet, ['footFront', 'footBack']]] as const) {
        if (footplatesPose?.moved && contacts[0] === 'footFront') continue;
        sockets?.forEach((socket, index) => {
          const anchor = geometry.point(socket), contact = pose.contacts[contacts[index]];
          g.beginPath(); g.moveTo(anchor.x, anchor.y); g.lineTo(contact.x, contact.y); g.stroke();
        });
      }
      g.restore();
    }
    drawRider('grip');
    if (pose && occupantLayers?.reflections.length) {
      // These small observed glass patches sit in front of every body/equipment
      // pass. Their declared opacity does not duplicate the whole source chair.
      for (const layer of occupantLayers.reflections) {
        g.save(); clipInterior(); g.beginPath(); tracePolygon(layer.polygon); g.clip();
        g.globalAlpha *= layer.opacity; drawTransport(); g.restore();
      }
    }
    if (pose) rider?.report?.(selected, ready, Math.max(...Object.values(pose.contactError)), art.calibration);
    else if (rider) rider.report?.(0, 0, 0, `${art.calibration}:${pilotVisibility}`);
    return art.mode === 'overhead' ? 'native' : 'catalogue';
  }
  // Catalogue identities without native art keep their existing sensor indicator.
  g.save(); g.translate(p.x, p.y); g.rotate(heading); g.fillStyle = '#c5c6a9'; g.strokeStyle = '#ece1be'; g.lineWidth = 2 * zoom;
  g.beginPath(); g.moveTo(37 * zoom, 0); g.lineTo(-22 * zoom, 18 * zoom); g.lineTo(-15 * zoom, 0); g.lineTo(-22 * zoom, -18 * zoom); g.closePath(); g.fill(); g.stroke(); g.restore();
  return 'indicator';
}
export { drawTransportPoseV238 as drawTraversalTransportV246 };

/** A parked asset is a live overlay, independent of the cached geography and the selected destination. */
function drawParkedTransportMarkerV238(g: CanvasRenderingContext2D, point: Vec, mount: boolean, compact: boolean) {
  const radius = compact ? 5 : 9;
  g.save(); g.translate(point.x, point.y); g.setLineDash([]);
  g.fillStyle = '#102623'; g.strokeStyle = '#86ddd0'; g.lineWidth = compact ? 1.2 : 1.7;
  g.beginPath(); g.rect(-radius, -radius, radius * 2, radius * 2); g.fill(); g.stroke();
  g.strokeStyle = '#d9fff0'; g.lineWidth = compact ? 1 : 1.4; g.beginPath();
  if (mount) {
    g.arc(0, -radius * .15, radius * .48, Math.PI, 0, true);
    g.moveTo(-radius * .48, -radius * .15); g.lineTo(-radius * .48, -radius * .66);
    g.moveTo(radius * .48, -radius * .15); g.lineTo(radius * .48, -radius * .66);
  } else {
    g.rect(-radius * .56, -radius * .34, radius * 1.12, radius * .68);
    g.moveTo(-radius * .72, -radius * .5); g.lineTo(-radius * .72, radius * .5);
    g.moveTo(radius * .72, -radius * .5); g.lineTo(radius * .72, radius * .5);
  }
  g.stroke(); g.restore();
}

function transportCanvasDataV238(canvas: HTMLCanvasElement, s: OpenWorldStateV225) {
  const parked = parkedTransportForV238(s);
  canvas.dataset.traversalMobilityVersion = s.traversalMobilityVersion === 238 ? '238' : 'legacy';
  canvas.dataset.parkedTransport = parked ? s.modelId : '';
  canvas.dataset.parkedTransportX = parked ? String(parked.x) : '';
  canvas.dataset.parkedTransportY = parked ? String(parked.y) : '';
  canvas.dataset.parkedApproachX = parked ? String(parked.approach.x) : '';
  canvas.dataset.parkedApproachY = parked ? String(parked.approach.y) : '';
}

const FAUNA: Partial<Record<HomeworldRegionIdV68, string>> = {
  'ash-marches': 'cinder-12/basalt-ram', 'pillar-jungle': 'oseris-iv/amber-jaw-stalker',
  'luminous-marshes': 'naraka-delta/mire-shell', 'glass-desert': 'serekh-9/burrow-snake',
  'leviathan-coast': 'pelagos-m/shellback', 'cold-crown': 'nivalis-k/snow-prowler',
  'storm-chain': 'cinder-12/smoke-wyvern',
};
const FAUNA_NAMES: Partial<Record<HomeworldRegionIdV68, RegExp>> = {
  'ash-marches': /brouteur/i, 'pillar-jungle': /traqueur/i, 'luminous-marshes': /carapace/i,
  'glass-desert': /fouisseur/i, 'leviathan-coast': /carapace/i, 'cold-crown': /pisteur/i, 'storm-chain': /planeur/i,
};
function drawFauna(g: CanvasRenderingContext2D, p: Vec, region: HomeworldRegionIdV68, zoom: number, alert = false, speciesLabel?: string) {
  const key = !speciesLabel || FAUNA_NAMES[region]?.test(speciesLabel) ? FAUNA[region] : undefined;
  const image = key ? sprite(`/game/sprites/v8/ecology/${key}-sheet.png`) : null;
  drawGroundShadow(g, p, 26 * zoom);
  // The six-pose V8 sheet is only accepted at its declared dimensions. A held idle is not relabelled as a walk animation.
  if (image && image.naturalWidth === 1536 && image.naturalHeight === 192) {
    const scale = .42 * zoom; g.drawImage(image, 0, 0, 256, 192, p.x - 128 * scale, p.y - 185 * scale, 256 * scale, 192 * scale);
  } else { g.strokeStyle = alert ? '#e18a65' : '#d3c7a6'; g.lineWidth = 2 * zoom; g.beginPath(); g.ellipse(p.x, p.y - 9 * zoom, 19 * zoom, 11 * zoom, 0, 0, Math.PI * 2); g.stroke(); }
}

/** Atlas geometry is composed from the same independent feet, not one city icon. */
function drawLandmarkMapV241(g: CanvasRenderingContext2D, s: OpenWorldStateV225, point: (p: Vec) => Vec,
  compact: boolean, focusRegion?: HomeworldRegionIdV68) {
  if (!instancesEnabledV241(s)) return;
  g.save();
  for (const assembly of homeworldLandmarkAssembliesV241()) {
    for (const piece of assembly.pieces) {
      const rect = landmarkPieceFootprintV241(piece);
      if (rect) {
        const a = point({ x: rect.left, y: rect.top }), b = point({ x: rect.right, y: rect.bottom });
        g.fillStyle = assembly.kind === 'cave' ? '#6d827a' : '#cbb68b';
        g.fillRect(a.x, a.y, Math.max(compact ? .7 : 1, b.x - a.x), Math.max(compact ? .7 : 1, b.y - a.y));
      } else if (piece.layer === 'ground') {
        const p = point(piece), w = point({ x: piece.x + piece.width, y: piece.y + piece.height });
        g.strokeStyle = assembly.kind === 'cave' ? '#789d92' : '#a99063'; g.lineWidth = compact ? .65 : .9;
        g.strokeRect(p.x - (w.x - p.x) / 2, p.y - (w.y - p.y) / 2, Math.max(2, w.x - p.x), Math.max(2, w.y - p.y));
      }
    }
    const p = point(assembly.entrance), radius = compact ? 2.8 : 5;
    g.strokeStyle = assembly.kind === 'cave' ? '#bad7c8' : '#f0d7a2'; g.lineWidth = compact ? 1 : 1.6;
    g.beginPath(); g.moveTo(p.x - radius, p.y + radius); g.lineTo(p.x - radius, p.y - radius * .4);
    g.quadraticCurveTo(p.x, p.y - radius * 1.6, p.x + radius, p.y - radius * .4); g.lineTo(p.x + radius, p.y + radius); g.stroke();
    if (!compact && assembly.kind !== 'service' && (assembly.region === focusRegion || assembly.kind === 'capital' && !focusRegion))
      label(g, assembly.label, { x: p.x, y: p.y - 15 }, 12, assembly.kind === 'cave' ? '#c1d9ca' : '#ead3a5');
  }
  g.restore();
}
function drawLandmarkPieceV241(g: CanvasRenderingContext2D, piece: LandmarkPieceV241, s: OpenWorldStateV225,
  project: (p: Vec, z?: number) => Vec, elevation: (p: Vec) => number, zoom: number): boolean {
  const image = sprite(piece.src); if (!image) return false;
  const p = project(piece, elevation(piece) + piece.elevationOffset), actor = project(s, elevation(s)), width = piece.width * zoom, height = piece.height * zoom;
  const x = p.x - width * piece.pivot.x, y = p.y - height * piece.pivot.y;
  const hidesActor = actor.x > x - 18 * zoom && actor.x < x + width + 18 * zoom && actor.y > y && actor.y - 58 * zoom < y + height
    && (piece.layer === 'canopy' || piece.y > s.y);
  g.save(); g.globalAlpha = hidesActor && piece.layer !== 'ground' ? .35 : 1;
  g.drawImage(image, x, y, width, height); g.restore(); return true;
}

type DecorReservationV241 = {
  images: readonly Bounds[];
  solids: readonly { left: number; top: number; right: number; bottom: number }[];
  approach: readonly Vec[];
};
const decorReservationsV241 = new WeakMap<LandmarkAssemblyV241, DecorReservationV241>();
const decorFootV241 = (p: Vec, elevation: number) => ({ x: p.x, y: p.y * .8 - elevation * .6 });
function decorReservationV241(assembly: LandmarkAssemblyV241): DecorReservationV241 {
  const cached = decorReservationsV241.get(assembly); if (cached) return cached;
  const images = assembly.pieces.map(piece => {
    const p = decorFootV241(piece, sampleRoadTerrainV237(piece).elevation + piece.elevationOffset);
    return { x: p.x - piece.width * piece.pivot.x, y: p.y - piece.height * piece.pivot.y, width: piece.width, height: piece.height };
  });
  const solids = assembly.pieces.flatMap(piece => { const rect = landmarkPieceFootprintV241(piece); return rect ? [rect] : []; });
  const steps = Math.max(1, Math.ceil(Math.hypot(assembly.entrance.x - assembly.approach.x, assembly.entrance.y - assembly.approach.y) / 80));
  const approach = Array.from({ length: steps + 1 }, (_, step) => {
    const p = { x: assembly.approach.x + (assembly.entrance.x - assembly.approach.x) * step / steps,
      y: assembly.approach.y + (assembly.entrance.y - assembly.approach.y) * step / steps };
    return decorFootV241(p, sampleRoadTerrainV237(p).elevation);
  });
  const result = { images, solids, approach }; decorReservationsV241.set(assembly, result); return result;
}
/** Decorative silhouettes can be larger than their physical feet. Near the new
 * architecture, retain a visible actor-sized foot rather than hide an obstacle.
 * Complete suppression is allowed only when one solid already covers the whole
 * collision circle. Neither position nor collision data is modified here. */
export function traversalDecorClearanceV241(s: OpenWorldStateV225,
  decor: Vec & { radius: number; elevation: number; width: number; height: number; pivotY: number }) {
  if (!instancesEnabledV241(s)) return { hidden: false, limited: false, width: decor.width };
  const p = decorFootV241(decor, decor.elevation);
  const visual = { x: p.x - decor.width / 2, y: p.y - decor.height * decor.pivotY, width: decor.width, height: decor.height };
  let overlapsArchitecture = false;
  for (const assembly of homeworldLandmarkAssembliesV241()) {
    const reservation = decorReservationV241(assembly);
    if (reservation.solids.some(rect => decor.x - decor.radius >= rect.left && decor.x + decor.radius <= rect.right
      && decor.y - decor.radius >= rect.top && decor.y + decor.radius <= rect.bottom)) return { hidden: true, limited: false, width: decor.width };
    if (reservation.images.some(rect => visual.x < rect.x + rect.width && visual.x + visual.width > rect.x
      && visual.y < rect.y + rect.height && visual.y + visual.height > rect.y)
      || reservation.approach.slice(1).some((b, index) => routeVisibleIntervalV237(reservation.approach[index], b, visual, 35) !== null))
      overlapsArchitecture = true;
  }
  const width = overlapsArchitecture ? Math.min(decor.width, decor.radius * 2) : decor.width;
  return { hidden: false, limited: width < decor.width, width };
}

/** A fixed 960×720 atlas is enough even when the playable geography grows 64-fold. */
const mapCache = new Map<string, HTMLCanvasElement>();
function mapBase(version: 225 | 231, roadMode?: OpenWorldStateV225['mode'], compact = false) {
  const key = `${version}:${roadMode ? '237:' + roadMode + ':' + compact : 'legacy'}`;
  const cached = mapCache.get(key); if (cached) return cached;
  const W = openWorldConfigV231(version), canvas = document.createElement('canvas'); canvas.width = 960; canvas.height = 720;
  const g = canvas.getContext('2d')!; const point = (p: Vec) => ({ x: p.x / W.width * 960, y: p.y / W.height * 720 });
  g.fillStyle = '#17221e'; g.fillRect(0, 0, 960, 720);
  for (const region of biomePolygons(version)) { trace(g, region.points, point); g.fillStyle = PALETTES[region.id].ground; g.fill(); g.strokeStyle = '#d7c69826'; g.lineWidth = 1; g.stroke(); }
  if (version === 231) for (const f of terrainFeaturesV231()) {
    trace(g, f.points, point, f.shape === 'polygon'); g.fillStyle = terrainColor(f); g.strokeStyle = terrainColor(f);
    if (f.shape === 'polygon') g.fill(); else { g.lineWidth = Math.max(.8, f.width / W.width * 960); g.stroke(); }
  }
  if (roadMode) drawRoadNetworkMapV237(g, point, roadMode, compact);
  else {
    g.strokeStyle = '#dbc39499'; g.lineWidth = 2;
    for (const [a, b] of openRoadsV225(version)) { trace(g, [a, b], point, false); g.stroke(); }
  }
  const capital = point(W.capital); g.fillStyle = '#ead9a6'; g.beginPath(); g.arc(capital.x, capital.y, 7, 0, Math.PI * 2); g.fill();
  if (mapCache.size >= 8) mapCache.delete(mapCache.keys().next().value!);
  mapCache.set(key, canvas); return canvas;
}

export function drawTraversalMapV231(canvas: HTMLCanvasElement | null, s: OpenWorldStateV225, waypoint?: TraversalWaypointV231 | null, compact = false, knownDiscoveries: readonly string[] = [], route: readonly Vec[] = [], transferV239?: TraversalTransferV239 | null, explorationV240?: TraversalExplorationViewV240 | null, instancesV241?: TraversalInstanceViewV241 | null) {
  const g = canvas?.getContext('2d'); if (!g || !canvas) return;
  const zone = activeInstanceZoneV241(s);
  if (zone?.kind !== 'clan-hall') {
    delete canvas.dataset.questContactsVisibleV245; delete canvas.dataset.questContactsRenderedV245; delete canvas.dataset.questContactSourcesV245;
  }
  if (zone) {
    const bounds = { x: 0, y: 0, width: canvas.width, height: canvas.height };
    if (zone.kind === 'elite-wilds') paintEliteMapV242(g, bounds, s, eliteZoneV242(zone.id)!, compact, instancesV241);
    else paintInstanceMapV241(g, bounds, s, zone, compact, instancesV241);
    canvas.dataset.instanceZoneV241 = zone.id; canvas.dataset.instanceLevelV241 = String(zone.level);
    canvas.dataset.instanceRoutePointsV241 = String(instancesV241?.zoneId === zone.id ? instancesV241.route?.length ?? 0 : 0);
    canvas.dataset.traversalRoutePoints = '0'; canvas.dataset.explorationSites = '0'; canvas.dataset.exploredSites = '0';
    canvas.dataset.roadNetworkMode = zone.kind === 'elite-wilds' ? s.mode : 'foot';
    if (zone.kind === 'elite-wilds') canvas.dataset.eliteZoneV242 = zone.id;
    else delete canvas.dataset.eliteZoneV242;
    return;
  }
  delete canvas.dataset.eliteZoneV242;
  canvas.dataset.instanceZoneV241 = ''; canvas.dataset.instanceLevelV241 = ''; canvas.dataset.instanceRoutePointsV241 = '0';
  const exploration = explorationViewV240(s, explorationV240);
  paintMap(g, { x: 0, y: 0, width: canvas.width, height: canvas.height }, s, waypoint, compact, knownDiscoveries, route, transferV239, exploration);
  const known = new Set(exploration?.knowledge.knownSiteIds ?? [...s.discovered, ...knownDiscoveries]);
  const sites = s.explorationVersion === 232 ? explorationSitesV232() : [];
  canvas.dataset.explorationSites = String(sites.length);
  canvas.dataset.exploredSites = String(sites.filter(site => known.has(site.id)).length);
  canvas.dataset.traversalRoutePoints = String(route.length);
  canvas.dataset.roadNetworkVersion = usesRoadNetworkV237(s) ? '237' : 'legacy';
  canvas.dataset.roadNetworkMode = s.mode;
  explorationCanvasDataV240(canvas, exploration);
  transportCanvasDataV238(canvas, s);
}
function paintMap(g: CanvasRenderingContext2D, b: Bounds, s: OpenWorldStateV225, waypoint: TraversalWaypointV231 | null | undefined, compact: boolean, knownDiscoveries: readonly string[] = [], route: readonly Vec[] = [], transferV239?: TraversalTransferV239 | null, explorationV240?: TraversalExplorationViewV240 | null) {
  const version = s.worldVersion ?? 225, W = openWorldConfigV231(s);
  const roadNetwork = usesRoadNetworkV237(s);
  const parked = parkedTransportForV238(s);
  const transfer = transferViewV239(s, transferV239);
  const exploration = explorationViewV240(s, explorationV240);
  const point = (p: Vec) => ({ x: b.x + p.x / W.width * b.width, y: b.y + p.y / W.height * b.height });
  g.save(); g.fillStyle = '#0a100fe8'; g.fillRect(b.x - 6, b.y - 6, b.width + 12, b.height + 12);
  g.drawImage(mapBase(version, roadNetwork ? s.mode : undefined, compact), b.x, b.y, b.width, b.height); g.strokeStyle = '#a998655c'; g.lineWidth = 1; g.strokeRect(b.x, b.y, b.width, b.height);
  if (!roadNetwork) for (const trail of s.openTrails) { trace(g, openTrailV225(trail, version), point, false); g.setLineDash([3, 3]); g.strokeStyle = '#c9bf8e88'; g.stroke(); } g.setLineDash([]);
  if (exploration) drawSurveyedDistrictsV240(g, b, s, exploration, compact, point);
  drawLandmarkMapV241(g, s, point, compact, exploration?.focusRegion);
  paintQuestMapMarkersV244(g, s, point, compact);
  paintQuestMapMarkersV245(g, s, point, compact);
  if (s.huntsVersion === 242 && instancesEnabledV241(s)) for (const entrance of instanceEntrancesV241(s)) {
    if (entrance.kind !== 'elite-wilds' || !entrance.region) continue;
    if (exploration?.focusRegion && exploration.focusRegion !== entrance.region) continue;
    const p = point(entrance), radius = compact ? 3.8 : 8;
    const unlocked = s.huntsV242 && eliteAccessV242(s.huntsV242.progression, entrance.region).allowed;
    g.save(); g.strokeStyle = unlocked ? '#d1ecae' : '#dbad77'; g.fillStyle = '#181e18'; g.lineWidth = compact ? 1 : 1.7;
    g.beginPath(); g.moveTo(p.x, p.y - radius); g.lineTo(p.x + radius, p.y); g.lineTo(p.x, p.y + radius); g.lineTo(p.x - radius, p.y); g.closePath(); g.fill(); g.stroke();
    if (unlocked) { g.beginPath(); g.arc(p.x, p.y, radius * .28, 0, Math.PI * 2); g.fillStyle = '#d1ecae'; g.fill(); }
    else { g.beginPath(); g.moveTo(p.x - radius * .3, p.y); g.lineTo(p.x + radius * .3, p.y); g.stroke(); }
    if (!compact) label(g, unlocked ? 'Élite · ouvert' : 'Élite · accès différé', { x: p.x, y: p.y - 14 }, 11, unlocked ? '#d1ecae' : '#dbad77');
    g.restore();
  }
  if (transfer) drawTransferFootRouteV239(g, transfer.footRoute, point, compact, b);
  if (route.length > 1) {
    if (roadNetwork) drawRoadGuidanceV237(g, route, point, compact);
    else {
      trace(g, route, point, false); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#17281ee6'; g.lineWidth = compact ? 4 : 7; g.stroke();
      g.strokeStyle = '#f3db9f'; g.lineWidth = compact ? 2 : 3; g.stroke();
    }
  }
  if (s.explorationVersion === 232) {
    const known = new Set(exploration?.knowledge.knownSiteIds ?? [...s.discovered, ...knownDiscoveries]), currentRegion = regionAtV225(s)?.id;
    for (const site of explorationSitesV232()) {
      const visited = known.has(site.id);
      // The compact atlas keeps nearby unexplored sites and durable discoveries readable.
      if (compact && !visited && site.region !== currentRegion && site.id !== waypoint?.siteId) continue;
      const p = point(site), r = compact ? 2.2 : 5;
      if (exploration) {
        drawExplorationSymbolV240(g, p, site.kind, compact ? 3 : 5, exploration.knowledge.bySiteId[site.id]?.status ?? 'unexplored');
        continue;
      }
      g.beginPath();
      if (site.kind === 'camp') {
        g.moveTo(p.x, p.y - r * 1.15); g.lineTo(p.x + r, p.y + r * .8); g.lineTo(p.x - r, p.y + r * .8);
      } else {
        g.moveTo(p.x, p.y - r); g.lineTo(p.x + r, p.y); g.lineTo(p.x, p.y + r); g.lineTo(p.x - r, p.y);
      }
      g.closePath(); g.strokeStyle = visited ? '#e5c789' : '#c1cbbf'; g.lineWidth = compact ? .9 : 1.5;
      g.fillStyle = visited ? '#e5c789' : '#182a25'; g.fill(); g.stroke();
    }
    if (!compact) {
      g.fillStyle = '#0d1712dc'; g.fillRect(b.x, b.y + b.height - 28, b.width, 28);
      g.fillStyle = '#cfd2bf'; g.textAlign = 'left'; g.font = '12px sans-serif';
      if (exploration) {
        const legend: readonly [ExplorationKindV232, string, number][] = [['camp', 'Halte', 18], ['vista', 'Vigie', 95], ['cache', 'Cache', 168], ['archive', 'Mémoire', 248]];
        for (const [kind, text, x] of legend) {
          drawExplorationSymbolV240(g, { x: b.x + x, y: b.y + b.height - 14 }, kind, 4.5, 'unexplored');
          g.fillText(text, b.x + x + 12, b.y + b.height - 10);
        }
        if (b.width >= 700) { g.fillStyle = '#b7c8b7'; g.fillText('Or : sortie · vert : rapporté', b.x + 332, b.y + b.height - 10); }
      } else g.fillText('◇ À relever    ◆ Relevé    △ Halte', b.x + 12, b.y + b.height - 10);
      if (parked && (!exploration || b.width >= 540)) {
        const x = exploration ? b.x + b.width - 172 : b.x + 310;
        drawParkedTransportMarkerV238(g, { x, y: b.y + b.height - 14 }, s.isMount, true);
        g.fillStyle = '#b7eee0'; g.fillText(s.isMount ? 'Monture stationnée' : 'Engin stationné', x + 12, b.y + b.height - 10);
      }
    }
  }
  g.font = `${compact ? 11 : 15}px sans-serif`; g.textAlign = 'center';
  for (const region of openRegionsForV231(s)) {
    const p = point(region.gate); g.fillStyle = s.visited.includes(region.id) ? '#f0d7a2' : '#c1c4ad';
    g.beginPath(); g.arc(p.x, p.y, compact ? 2 : 4, 0, Math.PI * 2); g.fill();
    if (!compact) { g.strokeStyle = '#152019'; g.lineWidth = 4; g.strokeText(region.name, p.x, p.y + 22); g.fillText(region.name, p.x, p.y + 22); }
  }
  if (parked) drawParkedTransportMarkerV238(g, point(parked), s.isMount, compact);
  if (transfer) {
    const p = point(transfer); drawTransferSymbolV239(g, p, compact ? 5 : 9);
    if (!compact) label(g, transferLabelV239(transfer.label), {
      x: Math.max(b.x + 95, Math.min(b.x + b.width - 95, p.x)),
      y: Math.max(b.y + 16, Math.min(b.y + b.height - 38, p.y - 17)),
    }, 12, TRANSFER_COLOR_V239);
  }
  if (waypoint) { const p = point(waypoint); g.strokeStyle = '#eed39a'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, compact ? 6 : 12, 0, Math.PI * 2); g.stroke(); }
  const p = point(s); g.translate(p.x, p.y); g.rotate(s.heading); g.fillStyle = '#faffed'; g.beginPath(); g.moveTo(compact ? 5 : 10, 0); g.lineTo(compact ? -3 : -6, compact ? -3 : -6); g.lineTo(compact ? -3 : -6, compact ? 3 : 6); g.closePath(); g.fill();
  g.restore();
}

export function drawTraversalWorldV231(canvas: HTMLCanvasElement | null, s: OpenWorldStateV225, options: TraversalViewV231 = {}) {
  const g = canvas?.getContext('2d'); if (!canvas || !g) return;
  const canopyPresentation = s.modelId === 'canopy_glider' ? stepCanopyGliderPresentationV260(canopyPresentationsV260.get(canvas),
    { modelId: s.modelId, mounted: s.mode === 'vehicle', tick: s.tick, reducedMotion: options.reducedMotion }) : undefined;
  if (canopyPresentation) canopyPresentationsV260.set(canvas, canopyPresentation);
  else canopyPresentationsV260.delete(canvas);
  canvas.dataset.canopyGliderProgressV260 = canopyPresentation ? String(canopyPresentation.progress) : '';
  canvas.dataset.canopyGliderStateV260 = canopyPresentation
    ? canopyPresentation.progress === 1 ? 'deployed' : canopyPresentation.progress === 0 ? 'folded'
      : canopyPresentation.mounted ? 'deploying' : 'folding' : '';
  const visual = options.playerVisualV246;
  const carriedCanopy = canopyIsCarriedV262(s);
  canvas.dataset.canopyPossessionV262 = s.canopyCarryVersion === 262
    ? carriedCanopy ? 'carried' : s.mobilityV238?.parked ? 'parked' : 'ridden' : '';
  canvas.dataset.canopyCarryGestureV262 = s.canopyCarryV262?.gesture?.kind ?? '';
  canvas.dataset.canopyFlightV262 = s.canopyFlightV262?.phase ?? '';
  canvas.dataset.canopyFlightHeightV262 = canopyGroundClearanceV262(s).toFixed(3);
  canvas.dataset.canopyCarrySourceV262 = '';
  canvas.dataset.canopyCarryContactErrorV262 = '';
  canvas.dataset.canopyCompactSourceV263 = '';
  canvas.dataset.canopyCompactProgressV263 = '';
  canvas.dataset.canopyCarryPresentationV264 = '';
  canvas.dataset.canopyDorsalLiftV264 = '';
  canvas.dataset.canopyCompactGroundClearanceV264 = '';
  canvas.dataset.modularPlayerV246 = visual ? visual.appearance.userVariant?.variantId ?? visual.appearance.bodyMorphId : 'legacy';
  const utilityStation = s.mode === 'vehicle' ? traversalUtilityStationV261(s.modelId, s.mode) : null;
  const utilityReady = traversalUtilityImageReadyV261(utilityStation, utilityStation ? sprite(utilityStation.art.src) : null);
  canvas.dataset.utilityStationV261 = '';
  const pilotVisibility = s.mode === 'foot' ? 'on-foot' : utilityReady ? 'visible' : traversalTransportPilotVisibilityV252(s.modelId, s.mode);
  canvas.dataset.riderVisibilityV252 = pilotVisibility;
  canvas.dataset.mountedRiderV246 = String(!!visual && s.mode !== 'foot' && pilotVisibility === 'visible');
  const report = (selected: number, ready: number, error = 0, calibration = 'ground') => {
    canvas.dataset.playerLayersV246 = String(selected); canvas.dataset.playerLayersReadyV246 = String(ready);
    canvas.dataset.riderContactErrorV246 = error.toFixed(4); canvas.dataset.riderCalibrationV246 = calibration;
  };
  report(0, 0, 0, 'loading');
  const drawPlayer = (context: CanvasRenderingContext2D, p: Vec, zoom: number) => {
    if (s.mode !== 'foot') {
      const airborne = canopyAirborneV262(s);
      context.save();
      if (airborne) { context.translate(p.x, p.y); context.rotate((s.canopyFlightV262?.bank ?? 0) * .35); context.translate(-p.x, -p.y); }
      const result = drawTransportPoseV238(context, p, s.mode, s.modelId, s.heading, zoom,
        visual ? { visual, speed: s.speed, distance: s.distance, reducedMotion: options.reducedMotion, report } : undefined, canopyPresentation, { airborne });
      context.restore(); return result;
    }
    if (!visual) {
      drawHunter(context, p, s.heading, s.distance, s.speed, s.tick, zoom);
      if (carriedCanopy) { label(context, 'Canopy porté · anatomie indisponible', { x: p.x, y: p.y - 85 * zoom }, 11 * zoom, '#ead7ab');
        canvas.dataset.canopyCarrySourceV262 = 'missing-anatomy'; }
      return;
    }
    drawGroundShadow(context, p, 16 * zoom);
    if (carriedCanopy && s.canopyCarryV262) {
      const ground = s.canopyCarryV262.gesture?.ground;
      const groundPoint = ground ? { x: p.x + (ground.x - s.x) * zoom,
        y: p.y + (ground.y - s.y) * zoom * .8 - (sampleRoadTerrainV237(ground).elevation - sampleRoadTerrainV237(s).elevation) * zoom * .6 } : p;
      const motion = { ...p, heading: s.heading, speed: s.speed,
        distance: s.distance, tick: s.tick, zoom, reducedMotion: options.reducedMotion };
      const result: ReturnType<typeof drawCanopyCarriedV262> & { compact?: boolean; compactProgress?: number;
        carryPresentationVersion?: number; dorsalLift?: number; compactGroundClearance?: number | null } = s.canopyFlightVersion === 264
        ? drawCanopyCarriedV264(context, visual, motion, s.canopyCarryV262, groundPoint,
          sprite(CANOPY_WING_RIG_V261.source), sprite(CANOPY_COMPACT_RIG_V263.auxiliary))
        : s.canopyFlightVersion === 263 ? drawCanopyCarriedV263(context, visual, motion, s.canopyCarryV262, groundPoint,
          sprite(CANOPY_WING_RIG_V261.source), sprite(CANOPY_COMPACT_RIG_V263.auxiliary))
        : drawCanopyCarriedV262(context, visual, motion, s.canopyCarryV262, groundPoint, sprite(CANOPY_WING_RIG_V261.source));
      canvas.dataset.canopyCarrySourceV262 = result.sourceReady ? 'original-harness' : 'missing-source';
      canvas.dataset.canopyCarryContactErrorV262 = result.contactError.toFixed(4);
      if ('compact' in result) {
        canvas.dataset.canopyCompactSourceV263 = result.compact ? 'native-articulated-pack' : 'legacy-complete-fallback';
        canvas.dataset.canopyCompactProgressV263 = String(result.compactProgress);
      }
      if (s.canopyFlightVersion === 264) {
        canvas.dataset.canopyCarryPresentationV264 = String(result.carryPresentationVersion);
        canvas.dataset.canopyDorsalLiftV264 = String(result.dorsalLift);
        canvas.dataset.canopyCompactGroundClearanceV264 = result.compactGroundClearance?.toFixed(4) ?? '';
      }
      const carryCalibration = s.canopyFlightVersion === 264 ? `canopy-carry-v${result.carryPresentationVersion}`
        : s.canopyFlightVersion === 263 ? 'canopy-carry-v263' : 'canopy-carry-v262';
      report(result.selected, result.ready, result.contactError, carryCalibration); return;
    }
    const result = drawTraversalFootHunterV246(context, visual, { ...p, heading: s.heading, speed: s.speed,
      distance: s.distance, tick: s.tick, zoom, reducedMotion: options.reducedMotion }); report(result.selected, result.ready);
  };
  const zone = activeInstanceZoneV241(s);
  if (zone) {
    if (zone.kind === 'elite-wilds') {
      const elite = eliteZoneV242(zone.id)!, projection = createEliteProjectionV242(s, canvas.width, canvas.height, options.zoom);
      const parked = s.instancesV241?.returnPoint?.transportEntered ? parkedTransportForV238(s) : null;
      const mobilityAction = parked ? traversalMobilityActionV238(s) : null;
      let parkedArt = 'none';
      let huntStats: HuntRenderStatsV242 | null = null;
      drawEliteWorldV242(canvas, s, elite, options.instancesV241, options,
        drawPlayer,
        (context, project, zoom, queue) => {
          if (parked && inBounds(parked, projection.bounds, 280)) queue.push({ depth: parked.y, draw: () => {
            const p = project(parked), approach = project(parked.approach), nearby = Math.hypot(s.x - parked.approach.x, s.y - parked.approach.y) < 280;
            context.save(); context.strokeStyle = '#86ddd0aa'; context.lineWidth = 1.5 * zoom;
            context.beginPath(); context.ellipse(p.x, p.y, 52 * zoom, 25 * zoom, 0, 0, Math.PI * 2); context.stroke();
            parkedArt = drawTransportPoseV238(context, p, s.isMount ? 'mount' : 'vehicle', s.modelId, parked.heading, zoom, undefined, canopyPresentation);
            if (nearby) {
              context.strokeStyle = mobilityAction?.available ? '#a7ead1' : '#d8b27f'; context.setLineDash([4 * zoom, 5 * zoom]);
              context.beginPath(); context.ellipse(approach.x, approach.y, 22 * zoom, 10 * zoom, 0, 0, Math.PI * 2); context.stroke(); context.setLineDash([]);
              label(context, s.isMount ? 'Monture stationnée' : 'Engin stationné', { x: p.x, y: p.y - 108 * zoom }, 13 * zoom, '#b7eee0');
              label(context, mobilityAction?.available ? 'F · Remonter' : mobilityAction?.reason ?? 'Rejoins ton transport',
                { x: p.x, y: p.y - 88 * zoom }, 12 * zoom, mobilityAction?.available ? '#d9fff0' : '#e5c494');
            }
            context.restore();
          } });
          if (s.huntsVersion === 242 && s.huntsV242) huntStats = enqueueHuntsV242(context, { hunts: s.huntsV242, zoneId: elite.id,
            region: elite.region, project, zoom, viewport: { width: canvas.width, height: canvas.height }, reducedMotion: options.reducedMotion }, queue);
        });
      canvas.dataset.instanceZoneV241 = elite.id; canvas.dataset.instanceLevelV241 = '0'; canvas.dataset.instanceLayoutV241 = 'elite';
      canvas.dataset.instanceAssetStatusV241 = instanceAssetsStateV241().status;
      canvas.dataset.instanceRoutePointsV241 = String(options.instancesV241?.zoneId === elite.id ? options.instancesV241.route?.length ?? 0 : 0);
      canvas.dataset.visibleInstancePiecesV241 = '0'; canvas.dataset.loadedInstancePiecesV241 = '0';
      canvas.dataset.weatherKind = 'elite'; canvas.dataset.weatherParticles = '0'; canvas.dataset.terrainElevation = String(s.elevation ?? 0);
      canvas.dataset.visibleExplorationSites = '0'; canvas.dataset.visibleLandmarkAssembliesV241 = '0'; canvas.dataset.visibleLandmarkPiecesV241 = '0';
      canvas.dataset.explorationFeedbackVisibleV240 = 'false'; canvas.dataset.transferWorldVisibleV239 = 'false';
      canvas.dataset.traversalRoutePoints = '0'; canvas.dataset.visibleRoadNetworkRoutes = '0'; canvas.dataset.roadNetworkMode = s.mode;
      canvas.dataset.parkedTransportVisible = String(!!parked && inBounds(parked, projection.bounds, 280)); canvas.dataset.parkedTransportArt = parkedArt;
      canvas.dataset.parkedRemountReady = String(!!parked && !!mobilityAction?.available);
      canvas.dataset.parkedTransport = parked ? s.modelId : ''; canvas.dataset.parkedTransportX = parked ? String(parked.x) : '';
      canvas.dataset.parkedTransportY = parked ? String(parked.y) : '';
      canvas.dataset.huntVisibleEnemiesV242 = String((huntStats as HuntRenderStatsV242 | null)?.visibleEnemies ?? 0);
      canvas.dataset.huntRenderedEnemiesV242 = String((huntStats as HuntRenderStatsV242 | null)?.nativeSprites ?? 0);
      canvas.dataset.huntTelegraphsV242 = String((huntStats as HuntRenderStatsV242 | null)?.telegraphs ?? 0);
      canvas.dataset.huntEffectsV242 = String((huntStats as HuntRenderStatsV242 | null)?.effects ?? 0);
      const regionalStats = huntStats as HuntRenderStatsV242 | null;
      if (regionalStats?.regionalHazardsV243 !== undefined) {
        canvas.dataset.huntRegionalGuardsV243 = String(regionalStats.regionalGuardsV243 ?? 0);
        canvas.dataset.huntRegionalHazardsV243 = String(regionalStats.regionalHazardsV243);
      } else {
        delete canvas.dataset.huntRegionalGuardsV243; delete canvas.dataset.huntRegionalHazardsV243;
      }
      return;
    }
    delete canvas.dataset.eliteZoneV242;
    drawInstanceWorldV241(canvas, s, zone, options.instancesV241, options,
      drawPlayer);
    return;
  }
  delete canvas.dataset.eliteZoneV242; delete canvas.dataset.eliteVisibleDetailsV242;
  delete canvas.dataset.eliteWorldWidthV242; delete canvas.dataset.eliteWorldHeightV242;
  delete canvas.dataset.huntVisibleEnemiesV242; delete canvas.dataset.huntRenderedEnemiesV242;
  delete canvas.dataset.huntTelegraphsV242; delete canvas.dataset.huntEffectsV242;
  delete canvas.dataset.huntRegionalGuardsV243; delete canvas.dataset.huntRegionalHazardsV243;
  delete canvas.dataset.huntDiscoveryVisibleV243; delete canvas.dataset.huntDiscoveryPartsV243; delete canvas.dataset.huntDiscoveryExaminingV243;
  canvas.dataset.instanceZoneV241 = ''; canvas.dataset.instanceLevelV241 = ''; canvas.dataset.instanceRoutePointsV241 = '0';
  canvas.dataset.instanceAssetStatusV241 = 'idle'; canvas.dataset.visibleInstancePiecesV241 = '0'; canvas.dataset.loadedInstancePiecesV241 = '0';
  const version = s.worldVersion ?? 225, W = openWorldConfigV231(s), cw = canvas.width, ch = canvas.height;
  const roadNetwork = usesRoadNetworkV237(s);
  const parked = parkedTransportForV238(s);
  const transfer = transferViewV239(s, options.transferV239);
  const exploration = explorationViewV240(s, options.explorationV240);
  const feedback = activeExplorationFeedbackV240(s, exploration);
  const mobilityAction = parked ? traversalMobilityActionV238(s) : null;
  const recoveringTransport = !!parked && options.waypoint?.transportId === s.modelId;
  const viewWidth = Math.max(760, Math.min(1440, cw * 1.15));
  const zoom = (options.zoom ?? 1) * cw / viewWidth, aspect = .8;
  const here = regionAtV225(s), palette = here ? PALETTES[here.id] : CAPITAL_PALETTE;
  const terrainSample = roadNetwork ? sampleRoadTerrainV237 : sampleTerrainV231;
  const altitude = version === 231 ? terrainSample(s).elevation : 0;
  const project = (p: Vec, z = 0) => ({ x: (p.x - s.x) * zoom + cw * .5, y: (p.y - s.y) * zoom * aspect - (z - altitude) * zoom * .6 + ch * .56 });
  const bounds = { x: s.x - cw / zoom * .55, y: s.y - ch / (zoom * aspect) * .8, width: cw / zoom * 1.1, height: ch / (zoom * aspect) * 1.6 };
  const networkRoutes = roadNetwork ? roadNetworkRoutesV237().filter(route => routeInBoundsV237(route, bounds)) : [];
  g.clearRect(0, 0, cw, ch); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.fillStyle = '#141a17'; g.fillRect(0, 0, cw, ch);
  for (const region of biomePolygons(version)) {
    const xs = region.points.map(p => p.x), ys = region.points.map(p => p.y);
    if (Math.max(...xs) < bounds.x || Math.min(...xs) > bounds.x + bounds.width || Math.max(...ys) < bounds.y || Math.min(...ys) > bounds.y + bounds.height) continue;
    trace(g, region.points, p => project(p)); g.fillStyle = PALETTES[region.id].ground; g.fill();
    textureCurrentPath(g, GROUND_TEXTURES[region.id], project, zoom);
  }
  const features = version === 231 ? visibleTerrainV231(bounds) : [];
  const simTick = options.reducedMotion ? 0 : s.tick;
  const explorationSites = s.explorationVersion === 232 ? explorationSitesV232() : [];
  const knownDiscoveries = new Set(exploration?.knowledge.knownSiteIds ?? [...s.discovered, ...(options.knownDiscoveries ?? [])]);
  const interaction = explorationInteractionPresentationV240(explorationInteractionV232(s, terrainSample), exploration?.knowledge ?? null);
  let visibleSites = 0, loadedSites = 0, missingSites = 0, loadingSites = 0;
  let visibleRoadMarkers = 0;
  let parkedArt = 'none';
  const landmarks: readonly LandmarkAssemblyV241[] = instancesEnabledV241(s) ? homeworldLandmarkAssembliesInBoundsV241(bounds) : [];
  const landmarkSources = new Set(landmarks.map(item => item.sourceId));
  let visibleLandmarkPieces = 0, loadedLandmarkPieces = 0;
  let boundedTerrainProps = 0, coveredTerrainProps = 0;
  for (const f of [...features].sort((a, b) => a.elevation - b.elevation)) drawLandform(g, f, project, zoom, simTick);
  // Roads and approaches use the same path points and widths as terrain clearance.
  const routes = roadNetwork ? [] : version === 231 ? terrainRoutesV231() : openRoadsV225(version).map((points, index) => ({ id: `legacy-${index}`, kind: 'road' as const, points, width: 180 }));
  const drawRoutes = () => { for (const route of routes) {
    const intersectsView = route.points.slice(1).some((b, index) => {
      const a = route.points[index], margin = route.width;
      return Math.max(a.x, b.x) + margin >= bounds.x && Math.min(a.x, b.x) - margin <= bounds.x + bounds.width
        && Math.max(a.y, b.y) + margin >= bounds.y && Math.min(a.y, b.y) - margin <= bounds.y + bounds.height;
    });
    if (!intersectsView) continue;
    trace(g, route.points, p => project(p, version === 231 ? sampleTerrainV231(p).elevation : 0), false);
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#111a1648'; g.lineWidth = route.width * zoom; g.stroke();
    g.strokeStyle = palette.path + (route.kind === 'road' ? '78' : '54'); g.lineWidth = Math.max(10, route.width * .62) * zoom; g.stroke();
    g.strokeStyle = '#d9c99c18'; g.lineWidth = route.width * .16 * zoom; g.stroke();
  } };
  const capital = project(W.capital); g.fillStyle = '#36372c'; g.beginPath(); g.ellipse(capital.x, capital.y, W.capital.radius * zoom, W.capital.radius * zoom * aspect, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#bcaa7255'; g.lineWidth = 12 * zoom; g.stroke();
  const actors: { depth: number; draw: () => void }[] = [];
  const z = (p: Vec) => version === 231 ? terrainSample(p).elevation : 0;
  const enqueue = (point: Vec, draw: () => void) => { if (inBounds(point, bounds, 280)) actors.push({ depth: point.y, draw }); };
  if (version === 231) {
    const cell = W.cell;
    for (let x = Math.floor(bounds.x / cell) - 1; x <= (bounds.x + bounds.width) / cell + 1; x++) for (let y = Math.floor(bounds.y / cell) - 1; y <= (bounds.y + bounds.height) / cell + 1; y++) {
      for (const detail of terrainDetailsInCellV231(x, y)) {
        if (!inBounds(detail, bounds, 280)) continue;
        if (roadNetwork && roadNetworkClearsObstacleV237(detail, detail.radius)) continue;
        const ground = GROUND_DETAIL_IDS.has(detail.spriteId);
        const source = TERRAIN_SPRITES + detail.spriteId + '.webp';
        const native = instancesEnabledV241(s) ? sprite(source) : null;
        const originalWidth = Math.max(65, detail.radius * 3.2) * detail.scale;
        const clearance = traversalDecorClearanceV241(s, { ...detail, width: originalWidth,
          height: originalWidth * (native ? native.naturalHeight / native.naturalWidth : 1.5),
          elevation: roadNetwork ? z(detail) : detail.elevation, pivotY: ground ? .5 : .75 });
        if (clearance.hidden) { coveredTerrainProps++; continue; }
        if (clearance.limited) boundedTerrainProps++;
        const drawDetail = () => {
          const p = project(detail, roadNetwork ? z(detail) : detail.elevation), radius = detail.radius * zoom;
          if (!ground) drawGroundShadow(g, p, radius * .8);
          const obscuresPlayer = !ground && detail.y > s.y && detail.y - s.y < 190 && Math.abs(detail.x - s.x) < detail.radius * 1.3;
          drawNative(g, source, p, clearance.width * zoom, ground ? .5 : .75, obscuresPlayer ? .42 : 1);
        };
        if (ground) drawDetail(); else enqueue(detail, drawDetail);
      }
    }
    for (const f of features) {
      const center = { x: f.bounds.x + f.bounds.width * .5, y: f.bounds.y + f.bounds.height * .5 };
      if (!inBounds(center, bounds)) continue;
      // Long channels already use clipped native material continuously along their footprint.
      // Keep the separately authored waterfall; do not overlay an unrelated curved river at a centroid.
      if ((f.kind === 'stream' || f.kind === 'lava') && f.spriteId !== 'basalt-waterfall') continue;
      const ground = ['crevasse', 'ravine', 'stream', 'lava', 'pool', 'marsh', 'bridge', 'ramp'].includes(f.kind);
      if (roadNetwork && !ground && roadNetworkClearsObstacleV237(center, Math.min(140, Math.min(f.bounds.width, f.bounds.height) * .4))) continue;
      const drawFeatureSprite = () => {
        if ((f.kind === 'bridge' || f.kind === 'ramp') && f.points.length === 4) {
          drawGroundQuad(g, TERRAIN_SPRITES + f.spriteId + '.webp', f.points, project,
            f.kind === 'ramp' ? f.baseElevation : f.elevation, f.elevation, f, zoom, terrainSample);
          return;
        }
        const width = Math.min(720, Math.max(180, Math.min(f.bounds.width, f.bounds.height) * 1.25));
        const p = project(center, f.kind === 'ramp' ? z(center) : f.elevation);
        drawNative(g, TERRAIN_SPRITES + f.spriteId + '.webp', p, width * zoom, ground ? .5 : .75, ground ? .84 : 1);
      };
      if (ground) drawFeatureSprite(); else enqueue(center, drawFeatureSprite);
    }
  } else {
    for (let x = Math.floor(bounds.x / W.cell); x <= (bounds.x + bounds.width) / W.cell; x++) for (let y = Math.floor(bounds.y / W.cell); y <= (bounds.y + bounds.height) / W.cell; y++) {
      for (const obstacle of obstaclesInCellV225(x, y)) enqueue(obstacle, () => drawNative(g, TERRAIN_SPRITES + 'storm-basalt-ridge.webp', project(obstacle), obstacle.r * 3 * zoom));
    }
  }
  drawRoutes();
  for (const route of networkRoutes) drawRoadSurfaceV237(g, route, project, zoom, palette, bounds);
  for (const assembly of landmarks) {
    for (const piece of assembly.pieces) {
      if (!inBounds(piece, bounds, Math.max(piece.width, piece.height))) continue;
      visibleLandmarkPieces++;
      const draw = () => { if (drawLandmarkPieceV241(g, piece, s, project, z, zoom)) loadedLandmarkPieces++; };
      if (piece.layer === 'ground') draw(); else actors.push({ depth: piece.y, draw });
    }
    const entry = assembly.entrance, near = Math.hypot(entry.x - s.x, entry.y - s.y) < 700;
    if (near) actors.push({ depth: entry.y + 1, draw: () => {
      const p = project(entry, z(entry));
      g.strokeStyle = assembly.kind === 'cave' ? '#b7d5c6' : '#ddc398'; g.lineWidth = 1.8 * zoom;
      g.beginPath(); g.ellipse(p.x, p.y, 47 * zoom, 19 * zoom, 0, 0, Math.PI * 2); g.stroke();
      label(g, assembly.label, { x: p.x, y: p.y - 36 * zoom }, 14 * zoom);
      if (assembly.entranceId) {
        const prompt = instanceInteractionV241(s);
        if (prompt?.entrance?.id === assembly.entranceId) label(g,
          prompt.ready ? 'E · Entrer' : prompt.reason ?? 'Approche le seuil', { x: p.x, y: p.y + 40 * zoom }, 13 * zoom,
          prompt.ready ? '#ead3a5' : '#c8c8b1');
      }
    } });
  }
  for (const site of explorationSites) {
    if (!inBounds(site, bounds, 280)) continue;
    visibleSites++;
    // These are the same usable approaches selected by the exploration system. Their
    // endpoints remain physical; the decorative marker is not a fast-travel entrance.
    if (!roadNetwork && site.approach.length > 1) {
      trace(g, site.approach, point => project(point, z(point)), false);
      g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 48 * zoom;
      g.strokeStyle = '#101a1638'; g.stroke(); g.lineWidth = 28 * zoom;
      g.strokeStyle = PALETTES[site.region].path + '70'; g.stroke();
      g.lineWidth = 5 * zoom; g.strokeStyle = '#ead9a02b'; g.stroke();
    }
    enqueue(site, () => {
      const p = project(site, z(site)), known = knownDiscoveries.has(site.id);
      const functionalArt = site.kind === 'camp' ? null : traversalSiteArtV236.assets[site.spriteId as keyof typeof traversalSiteArtV236.assets];
      const src = functionalArt?.src ?? EXPLORATION_SPRITES + site.spriteId + '.webp';
      const width = (functionalArt?.drawWidthWorld ?? WAYSTATION_WIDTHS[site.region]) * zoom;
      const pivot = functionalArt?.pivotY ?? .83;
      const obscuresPlayer = site.y > s.y && site.y - s.y < 180 && Math.abs(site.x - s.x) < 90;
      const art = sprite(src);
      if (art) drawGroundShadow(g, p, width * .36);
      if (drawNative(g, src, p, width, pivot, obscuresPlayer ? .48 : 1)) loadedSites++;
      else if (failed.has(src)) missingSites++;
      else loadingSites++;
      const close = Math.hypot(site.x - s.x, site.y - s.y) <= site.radius;
      const focused = interaction?.site.id === site.id;
      // The sensor mark identifies an interaction, including while its native art loads.
      // It never counts as loaded artwork and its filled state requires a real discovery.
      const status = exploration?.knowledge.bySiteId[site.id]?.status ?? 'unexplored';
      g.save(); g.strokeStyle = exploration ? EXPLORATION_STATUS_COLORS_V240[status] : known ? '#d4bd86' : '#c1d9bf';
      g.lineWidth = (focused && close ? 2 : 1.25) * zoom;
      g.globalAlpha = focused ? .8 : .48; g.beginPath();
      g.ellipse(p.x, p.y + 6 * zoom, 35 * zoom, 15 * zoom, 0, 0, Math.PI * 2); g.stroke();
      if (exploration) { g.globalAlpha = focused ? 1 : .82; drawExplorationSymbolV240(g, { x: p.x, y: p.y + 6 * zoom }, site.kind, 6 * zoom, status); }
      else if (known) { g.globalAlpha = .78; g.fillStyle = '#e5c789'; g.beginPath(); g.arc(p.x, p.y + 6 * zoom, 2.5 * zoom, 0, Math.PI * 2); g.fill(); }
      g.restore();
      if (focused) {
        const height = art ? width * art.naturalHeight / art.naturalWidth : width;
        label(g, site.label, { x: p.x, y: p.y - height * pivot - 18 * zoom }, 14 * zoom);
      }
    });
  }
  // Paired native waystones mark the entrances to exclusive passages. They sit beside
  // the corridor; the simulation still owns its access rule and collision envelope.
  const markedEntrances = new Set<string>();
  for (const route of networkRoutes) {
    if (route.allowedModes.length !== 1 || route.kind === 'unmarked' || route.points.length < 2) continue;
    const last = route.points.length - 1;
    for (const [a, b] of [[route.points[0], route.points[1]], [route.points[last], route.points[last - 1]]]) {
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1, tx = (b.x - a.x) / length, ty = (b.y - a.y) / length;
      const step = Math.min(110, length * .2), point = { x: a.x + tx * step, y: a.y + ty * step };
      const key = `${Math.round(point.x)}:${Math.round(point.y)}:${route.kind}`;
      if (!inBounds(point, bounds, 120) || markedEntrances.has(key)) continue;
      markedEntrances.add(key); visibleRoadMarkers++;
      const allowed = route.allowedModes.includes(s.mode), foot = route.kind === 'foot-trail';
      const halfWidth = route.width / 2 + (foot ? 12 : 22);
      for (const side of [-1, 1]) {
        const marker = { x: point.x - ty * halfWidth * side, y: point.y + tx * halfWidth * side };
        enqueue(marker, () => {
          const p = project(marker, z(marker));
          drawNative(g, TERRAIN_SPRITES + 'ceremonial-waystone.webp', p, (foot ? 34 : 50) * zoom);
          g.strokeStyle = ROAD_NETWORK_STYLES_V237[route.kind].color; g.lineWidth = 2 * zoom;
          g.beginPath(); g.moveTo(p.x - 6 * zoom, p.y - 20 * zoom); g.lineTo(p.x, p.y - (foot ? 28 : 33) * zoom); g.lineTo(p.x + 6 * zoom, p.y - 20 * zoom); g.stroke();
        });
      }
      if (Math.hypot(point.x - s.x, point.y - s.y) < 380) enqueue(point, () => {
        const p = project(point, z(point));
        if (!allowed) {
          g.strokeStyle = '#e6a08b'; g.lineWidth = 2 * zoom; g.beginPath();
          g.arc(p.x, p.y - 15 * zoom, 10 * zoom, 0, Math.PI * 2);
          g.moveTo(p.x - 7 * zoom, p.y - 8 * zoom); g.lineTo(p.x + 7 * zoom, p.y - 22 * zoom); g.stroke();
        }
        label(g, foot ? 'À pied uniquement' : 'Monture uniquement', { x: p.x, y: p.y - (allowed ? 29 : 38) * zoom }, 13 * zoom, allowed ? '#e8dfbc' : '#f0ab93');
      });
    }
  }
  if (s.huntsVersion === 242 && instancesEnabledV241(s)) enqueueEliteEntrancesV242(g, bounds, point => project(point, z(point)), zoom, actors, sprite,
    id => { const region = eliteZoneV242(id)?.region; return !!region && !!s.huntsV242 && eliteAccessV242(s.huntsV242.progression, region).allowed; });
  // Gate and POI identity comes from the same existing definitions used by interaction.
  for (const region of openRegionsForV231(s)) enqueue(region.gate, () => {
    const p = project(region.gate, z(region.gate)); drawNative(g, TERRAIN_SPRITES + 'ceremonial-waystone.webp', p, 140 * zoom);
    g.strokeStyle = '#f0d7a2'; g.lineWidth = 2 * zoom; g.beginPath(); g.ellipse(p.x, p.y, 54 * zoom, 28 * zoom, 0, 0, Math.PI * 2); g.stroke();
    label(g, 'E · ' + region.name, { x: p.x, y: p.y - 105 * zoom }, 14 * zoom);
  });
  for (const [id, place] of Object.entries(capitalPlacesForV231(s))) if (!landmarkSources.has(id)) enqueue(place, () => {
    const p = project(place); drawNative(g, TERRAIN_SPRITES + 'ceremonial-waystone.webp', p, 110 * zoom); label(g, place.label, { x: p.x, y: p.y - 78 * zoom }, 14 * zoom);
  });
  for (const poi of LIFE_POIS_V227) { if (landmarkSources.has(poi.id)) continue; const point = lifeAnchorV227(poi.region, poi.at, version); enqueue(point, () => {
    const p = project(point, z(point)); const known = s.discovered.includes(poi.id);
    const id = poi.kind === 'sanctuaire' ? 'ancient-hunt-obelisk' : poi.kind === 'vigie' ? 'reserve-stone-arch' : 'ceremonial-waystone';
    drawNative(g, TERRAIN_SPRITES + id + '.webp', p, (poi.kind === 'village' ? 210 : 120) * zoom);
    g.fillStyle = known ? '#e0bd79' : '#afba9e'; g.beginPath(); g.arc(p.x, p.y, 5 * zoom, 0, Math.PI * 2); g.fill();
    if (known || Math.hypot(point.x - s.x, point.y - s.y) < 280) label(g, (known ? '' : 'Lieu inconnu · ') + poi.label, { x: p.x, y: p.y + 25 * zoom }, 13 * zoom);
  }); }
  for (const herd of openHerdsForV231(s)) {
    if (s.hound?.down.includes(herd.id)) continue;
    const point = herdPositionV225(herd, s.tick, s.hound?.driven[herd.id] ?? null);
    for (let i = 0; i < herd.count; i++) { const p = { x: point.x + i % 3 * 60, y: point.y + Math.floor(i / 3) * 52 }; enqueue(p, () => drawFauna(g, project(p, z(p)), herd.region, zoom)); }
  }
  for (const traveller of LIFE_TRAVELLERS_V227) { const point = travellerPositionV227(traveller.id, s.tick, version); enqueue(point, () => drawHunter(g, project(point, z(point)), 0, s.tick * .9, 50, s.tick, zoom)); }
  for (const [key, enemy] of Object.entries(s.enemies)) {
    if (enemy.phase === 'down' || !inBounds(enemy, bounds)) continue;
    const def = key.startsWith('pillard#') ? null : enemyDefV227(key, s);
    const hidden = enemy.phase === 'dormant' && def && ['burrow', 'submerged', 'ambush', 'dive', 'surge'].includes(def.behavior);
    if (hidden) continue;
    enqueue(enemy, () => {
      const p = project(enemy, z(enemy));
      if (enemy.phase === 'warning') { g.strokeStyle = '#ec8c55aa'; g.lineWidth = 3; g.beginPath(); g.ellipse(p.x, p.y, (45 + enemy.t % 15) * zoom, 25 * zoom, 0, 0, Math.PI * 2); g.stroke(); }
      if (!def || /bad.?blood|renegat/.test(def.id)) drawHunter(g, p, Math.atan2(s.y - enemy.y, s.x - enemy.x), s.tick, def?.speed ?? 80, s.tick, zoom);
      else drawFauna(g, p, def.region, zoom, true, def.label);
      if (enemy.phase !== 'dormant') { g.fillStyle = '#1b1715'; g.fillRect(p.x - 24 * zoom, p.y - 77 * zoom, 48 * zoom, 4 * zoom); g.fillStyle = '#da7652'; g.fillRect(p.x - 24 * zoom, p.y - 77 * zoom, 48 * zoom * Math.max(0, Math.min(1, enemy.hp / (def?.hp ?? 120))), 4 * zoom); }
    });
  }
  for (const patrol of Object.values(s.patrols)) for (let i = 0; i < 3; i++) { const p = { x: patrol.x + i * 36, y: patrol.y }; enqueue(p, () => drawHunter(g, project(p, z(p)), 0, s.tick, 60, s.tick, zoom)); }
  for (const [index, companion] of s.companions.entries()) enqueue(companion, () => {
    const p = project(companion, z(companion));
    const pose = companionPoseV246(companion);
    if (companion.kind === 'hound') {
      const artIdentity = traversalHoundIdentityV251(companion, options.companionArtV251);
      drawGroundShadow(g, p, 20 * zoom);
      // Prime the complete native cycle before its first transition. Poses are
      // selected from the hound's actual travel, not the player's stride clock.
      for (const src of traversalHoundSourcesV246(artIdentity)) sprite(src);
      let frame = traversalHoundFrameV246(artIdentity, pose, { reducedMotion: options.reducedMotion,
        biting: s.tick < (companion.motionV246?.biteUntil ?? 0) });
      let image = frame ? sprite(frame.src) : null;
      if (frame && !image) {
        frame = traversalHoundFrameV246(artIdentity, pose, { reducedMotion: true });
        image = frame ? sprite(frame.src) : null;
      }
      if (frame && image) {
        const scale = 65 * zoom / frame.referenceBodyHeight;
        const facing = Math.cos(pose.heading) < -.05 ? -1 : 1;
        g.save(); g.translate(p.x, p.y);
        g.scale(facing * (frame.nativeFacing === 'left' ? -1 : 1),
          pose.moving ? 1 : homeworldIdleBreathV1(s.tick / 60, companion.id, options.reducedMotion));
        g.drawImage(image, -frame.groundPivot.x * scale, -frame.groundPivot.y * scale,
          frame.width * scale, frame.height * scale); g.restore();
      } else if (!frame) drawNative(g, '/game/hounds/v147/field-hound.webp', p, 65 * zoom, .88);
    } else drawHunter(g, p, pose.heading, pose.distance, options.reducedMotion ? 0 : pose.speed,
      options.reducedMotion ? 0 : s.tick + (index + 1) * 29, zoom);
  });
  if (parked) enqueue(parked, () => {
    const p = project(parked, z(parked)), approach = mobilityAction?.point ?? parked.approach;
    const nearby = Math.hypot(s.x - approach.x, s.y - approach.y) < 280;
    g.save();
    g.strokeStyle = '#86ddd0aa'; g.lineWidth = 1.5 * zoom; g.beginPath();
    g.ellipse(p.x, p.y, 52 * zoom, 25 * zoom, 0, 0, Math.PI * 2); g.stroke();
    // Both the position and heading come from the parked snapshot, never the walking actor.
    parkedArt = drawTransportPoseV238(g, p, s.isMount ? 'mount' : 'vehicle', s.modelId, parked.heading, zoom, undefined, canopyPresentation);
    if (s.canopyCarryVersion === 262 && nearby) {
      const pickup = canopyPickupPointV262(parked), handPoint = project(pickup, z(pickup));
      g.strokeStyle = '#e5c494'; g.lineWidth = 1.8 * zoom; g.beginPath();
      g.ellipse(handPoint.x, handPoint.y, 12 * zoom, 6 * zoom, 0, 0, Math.PI * 2); g.stroke();
      label(g, Math.cos(parked.heading) >= 0 ? 'Portage →' : '← Portage',
        { x: handPoint.x, y: handPoint.y + 21 * zoom }, 11 * zoom, '#e5c494');
    }
    if (nearby || recoveringTransport) {
      const boarding = project(approach, z(approach));
      g.strokeStyle = mobilityAction?.available ? '#a7ead1' : '#d8b27f'; g.lineWidth = 1.5 * zoom;
      g.setLineDash([4 * zoom, 5 * zoom]); g.beginPath();
      g.ellipse(boarding.x, boarding.y, 22 * zoom, 10 * zoom, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      label(g, s.isMount ? 'Monture stationnée' : 'Engin stationné', { x: p.x, y: p.y - 108 * zoom }, 13 * zoom, '#b7eee0');
      if (nearby && mobilityAction?.action === 'remount') label(g,
        mobilityAction.available ? 'F · Remonter' : mobilityAction.reason ?? 'Approche pour remonter',
        { x: p.x, y: p.y - 88 * zoom }, 12 * zoom, mobilityAction.available ? '#d9fff0' : '#e5c494');
    }
    g.restore();
  });
  if (s.canopyFlightVersion === 262 || s.canopyFlightVersion === 263 || s.canopyFlightVersion === 264) for (const site of canopyLaunchSitesV262()) {
    if (!inBounds(site, bounds, 160)) continue;
    const p = project(site, site.elevation), end = project({ x: site.x + Math.cos(site.heading) * 55, y: site.y + Math.sin(site.heading) * 55 }, site.elevation);
    g.save(); g.strokeStyle = '#b7eee0'; g.lineWidth = 2 * zoom; g.beginPath(); g.ellipse(p.x, p.y, 22 * zoom, 11 * zoom, 0, 0, Math.PI * 2); g.moveTo(p.x, p.y); g.lineTo(end.x, end.y); g.stroke();
    const arrowAngle = Math.atan2(end.y - p.y, end.x - p.x); g.beginPath(); g.moveTo(end.x - Math.cos(arrowAngle - .5) * 12 * zoom, end.y - Math.sin(arrowAngle - .5) * 12 * zoom); g.lineTo(end.x, end.y); g.lineTo(end.x - Math.cos(arrowAngle + .5) * 12 * zoom, end.y - Math.sin(arrowAngle + .5) * 12 * zoom); g.stroke();
    label(g, 'Lancement · oriente le harnais vers la flèche', { x: p.x, y: p.y - 28 * zoom }, 11 * zoom, '#d9fff0');
    const wind = project(site.current, z(site.current));
    g.strokeStyle = '#b7eee077'; g.setLineDash([6 * zoom, 9 * zoom]); g.beginPath();
    g.ellipse(wind.x, wind.y, site.current.radius * zoom, site.current.radius * zoom * .8, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    for (let lane = -1; lane <= 1; lane++) {
      const rise = options.reducedMotion ? 18 : (s.tick * .4 + (lane + 1) * 13) % 40;
      const x = wind.x + lane * 24 * zoom, y = wind.y - rise * zoom;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 18 * zoom); g.lineTo(x - 5 * zoom, y - 12 * zoom); g.moveTo(x, y - 18 * zoom); g.lineTo(x + 5 * zoom, y - 12 * zoom); g.stroke();
    }
    label(g, 'Courant ascendant', { x: wind.x, y: wind.y - 65 * zoom }, 11 * zoom, '#b7eee0'); g.restore();
  }
  enqueue(s, () => {
    const airborne = canopyAirborneV262(s), groundPoint = project(s, altitude);
    const p = project(s, airborne ? s.canopyFlightV262!.altitude : altitude);
    if (airborne) { g.save(); g.globalAlpha *= Math.max(.18, .7 - canopyGroundClearanceV262(s) / 600); drawGroundShadow(g, groundPoint, 38 * zoom); g.restore(); }
    g.strokeStyle = '#f0deb477'; g.lineWidth = 2 * zoom; g.beginPath(); g.ellipse(groundPoint.x, groundPoint.y, 25 * zoom, 12 * zoom, 0, 0, Math.PI * 2); g.stroke();
    drawPlayer(g, p, zoom);
  });
  actors.sort((a, b) => a.depth - b.depth); for (const actor of actors) actor.draw();
  let feedbackWorldVisible = false;
  if (feedback && exploration && inBounds(feedback.site, bounds, 80)) {
    const p = project(feedback.site, z(feedback.site));
    feedbackWorldVisible = p.x >= -20 && p.x <= cw + 20 && p.y >= -20 && p.y <= ch + 20;
    if (feedbackWorldVisible) drawExplorationFeedbackV240(g, p, feedback.feedback, feedback.age, zoom,
      !!options.reducedMotion, exploration.knowledge, cw, ch);
  }
  let transferWorldVisible = false;
  if (transfer && inBounds(transfer, bounds, 80)) {
    const p = project(transfer, z(transfer));
    transferWorldVisible = p.x >= -80 && p.x <= cw + 80 && p.y >= -80 && p.y <= ch + 80;
    if (transferWorldVisible) {
      // A local projected signal, not a lane decal or a change to the physical parking point.
      g.save(); g.strokeStyle = TRANSFER_COLOR_V239; g.lineWidth = 1.7 * zoom; g.setLineDash([5 * zoom, 4 * zoom]);
      g.beginPath(); g.ellipse(p.x, p.y, 42 * zoom, 18 * zoom, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.moveTo(p.x, p.y - 8 * zoom); g.lineTo(p.x, p.y - 31 * zoom); g.stroke(); g.restore();
      drawTransferSymbolV239(g, { x: p.x, y: p.y - 42 * zoom }, 10 * zoom);
      label(g, transferLabelV239(transfer.label), { x: p.x, y: p.y - 64 * zoom }, 13 * zoom, TRANSFER_COLOR_V239);
    }
  }
  for (const convoy of openConvoysForV231(s)) if (s.convoy?.id === convoy.id) {
    const target = s.convoy.loaded ? convoy.to : convoy.from;
    if (inBounds(target, bounds)) { const p = project(target, z(target)); g.strokeStyle = '#ffd792'; g.lineWidth = 3 * zoom; g.beginPath(); g.ellipse(p.x, p.y, 70 * zoom, 40 * zoom, 0, 0, Math.PI * 2); g.stroke(); label(g, 'E · ' + (s.convoy.loaded ? 'Livrer' : 'Charger'), { x: p.x, y: p.y + 60 * zoom }, 16 * zoom); }
  }
  if (s.questVersion === 244) canvas.dataset.questVisibleV244 = String(paintQuestWorldMarkersV244(g, s, point => project(point, z(point)), zoom, { width: cw, height: ch }));
  else delete canvas.dataset.questVisibleV244;
  if (s.questVersion === 245) canvas.dataset.questVisibleV245 = String(paintQuestWorldMarkersV245(g, s, point => project(point, z(point)), zoom, { width: cw, height: ch }));
  else delete canvas.dataset.questVisibleV245;
  const atmosphere = drawTraversalAtmosphereV232(g, here?.id ?? null, s.tick,
    { reducedMotion: options.reducedMotion, hazardous: hazardActiveV225(here, s.tick) });
  const vignette = g.createRadialGradient(cw * .5, ch * .5, ch * .2, cw * .5, ch * .5, cw * .72);
  vignette.addColorStop(0, '#00000000'); vignette.addColorStop(1, '#000a0866'); g.fillStyle = vignette; g.fillRect(0, 0, cw, ch);
  const mw = Math.min(190, Math.max(110, cw * .18)), mh = mw * .75;
  paintMap(g, { x: cw - mw - 24, y: ch - mh - 155, width: mw, height: mh }, s, options.waypoint, true, options.knownDiscoveries, options.route, transfer, exploration);
  if (options.waypoint) {
    const target = options.nextPassage ?? options.waypoint;
    const distance = Math.hypot(target.x - s.x, target.y - s.y), p = project(target, z(target));
    const x = Math.min(cw - 60, Math.max(60, p.x)), y = Math.min(ch - 190, Math.max(125, p.y));
    g.strokeStyle = recoveringTransport && !options.nextPassage ? '#86ddd0' : '#e9c78e'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.stroke();
    label(g, `${options.nextPassage ? 'Prochain passage' : recoveringTransport ? 'Transport' : 'Repère'} · ${Math.round(distance).toLocaleString('fr-FR')} u`, { x, y: y - 22 }, 14);
  }
  canvas.dataset.terrainVersion = String(version);
  canvas.dataset.roadNetworkVersion = roadNetwork ? '237' : 'legacy';
  canvas.dataset.visibleRoadNetworkRoutes = String(networkRoutes.length);
  canvas.dataset.paintedRoadNetworkRoutes = String(networkRoutes.filter(route => route.kind !== 'unmarked').length);
  canvas.dataset.visibleUnmarkedCorridors = String(networkRoutes.filter(route => route.kind === 'unmarked').length);
  canvas.dataset.visibleRoadAccessMarkers = String(visibleRoadMarkers);
  canvas.dataset.terrainElevation = String(Math.round(altitude));
  canvas.dataset.visibleTerrainFeatures = String(features.length);
  canvas.dataset.visibleWorldObjects = String(actors.length);
  canvas.dataset.visibleExplorationSites = String(visibleSites);
  canvas.dataset.loadedExplorationSprites = String(loadedSites);
  canvas.dataset.missingExplorationSprites = String(missingSites);
  canvas.dataset.loadingExplorationSprites = String(loadingSites);
  canvas.dataset.weatherKind = atmosphere.kind;
  canvas.dataset.weatherParticles = String(atmosphere.particles);
  canvas.dataset.traversalRoutePoints = String(options.route?.length ?? 0);
  canvas.dataset.nextPassageX = options.nextPassage ? String(options.nextPassage.x) : '';
  canvas.dataset.nextPassageY = options.nextPassage ? String(options.nextPassage.y) : '';
  canvas.dataset.transferWorldVisibleV239 = String(transferWorldVisible);
  explorationCanvasDataV240(canvas, exploration);
  canvas.dataset.explorationFeedbackVisibleV240 = String(feedbackWorldVisible);
  canvas.dataset.explorationFeedbackSiteV240 = feedbackWorldVisible ? feedback!.site.id : '';
  transportCanvasDataV238(canvas, s);
  canvas.dataset.parkedTransportVisible = String(!!parked && inBounds(parked, bounds, 280));
  canvas.dataset.parkedTransportArt = parkedArt;
  canvas.dataset.parkedRemountReady = String(!!parked && !!mobilityAction?.available);
  canvas.dataset.visibleLandmarkAssembliesV241 = String(landmarks.length);
  canvas.dataset.visibleLandmarkPiecesV241 = String(visibleLandmarkPieces);
  canvas.dataset.loadedLandmarkPiecesV241 = String(loadedLandmarkPieces);
  canvas.dataset.boundedTerrainPropsV241 = String(boundedTerrainProps);
  canvas.dataset.coveredTerrainPropsV241 = String(coveredTerrainProps);
}
function label(g: CanvasRenderingContext2D, text: string, p: Vec, size: number, color = '#e8dfbc') {
  g.save(); g.font = `500 ${Math.max(12, size)}px sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#101a16e0'; g.strokeText(text, p.x, p.y); g.fillStyle = color; g.fillText(text, p.x, p.y); g.restore();
}

export function traversalDistrictNameV231(s: OpenWorldStateV225) {
  const zone = activeInstanceZoneV241(s); if (zone) return zone.label;
  if (s.worldVersion !== 231) return '';
  const id = (usesRoadNetworkV237(s) ? sampleRoadTerrainV237(s) : sampleTerrainV231(s)).districtId;
  return regionDistrictsV231().find(district => district.id === id)?.name ?? '';
}
