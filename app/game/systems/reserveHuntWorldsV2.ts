import { buildReserveExpanseWorldV3 } from './reserveHuntExpanseV3';

/** Authored reserve terrain. These four worlds and their landmarks are original
 * game locations; the camera grammar adapts hunting/exploration to existing art.
 * Ground x/y, elevation z and projected screen pixels are deliberately separate. */
export type ReserveSceneModeV2 = 'isometric' | 'side' | 'belt';
export interface ReservePointV2 { x: number; y: number }
export interface ReserveRectV2 extends ReservePointV2 { width: number; height: number }
export interface ReservePortalV2 extends ReservePointV2 {
  id: string; label: string; radius: number;
  targetSceneId: string; targetPortalId: string;
  /** Safe arrival in THIS scene when traversing the reciprocal portal. */
  spawn: ReservePointV2;
  clearance: 'wide' | 'footOnly'; route: 'main' | 'alternate' | 'shortcut';
}
export interface ReserveObstacleV2 extends ReserveRectV2 {
  id: string; kind: 'root' | 'rock' | 'cargo' | 'ice' | 'ruin';
}
export interface ReservePlatformV2 {
  id: string; x: number; width: number; z: number;
  kind: 'root' | 'stone' | 'deck' | 'ice';
  /** One-way landing surfaces: actors can jump up through the underside. */
  oneWay: true;
}
export interface ReserveGapV2 { id: string; x: number; width: number; depth: number }
export interface ReserveSurfaceV2 extends ReserveRectV2 {
  id: string; kind: 'mud' | 'water' | 'sand' | 'ice' | 'stone' | 'fern'; speed: number;
}
export interface ReserveHazardV2 extends ReserveRectV2 {
  id: string; kind: 'thorns' | 'steam' | 'shards' | 'sinkhole'; damagePerSecond: number;
}
export interface ReservePropV2 extends ReservePointV2 {
  id: string; art: string; width: number; height: number; z: number;
  layer: 'ground' | 'back' | 'depth' | 'front';
}
export interface ReserveHuntSceneV2 {
  id: string; worldId: string; name: string; subtitle: string;
  mode: ReserveSceneModeV2; role: 'landing' | 'hub' | 'passage' | 'arena' | 'deep';
  /** Navigable ground dimensions, NOT projected pixel dimensions. */
  width: number; height: number; background: string; ambientColor: string; groundColor: string;
  landmark: string; spawn: ReservePointV2;
  /** Strategic map coordinates only, never physics positions. */
  map: ReservePointV2;
  /** Intended tension, independent of how many manifested prey remain alive. */
  intensity: number;
  portals: readonly ReservePortalV2[]; obstacles: readonly ReserveObstacleV2[];
  platforms: readonly ReservePlatformV2[]; gaps: readonly ReserveGapV2[];
  surfaces: readonly ReserveSurfaceV2[]; hazards: readonly ReserveHazardV2[];
  props: readonly ReservePropV2[];
}
export interface ReserveWorldLocationV2 extends ReservePointV2 { sceneId: string; radius: number }
export interface ReserveHuntWorldV2 {
  id: string; name: string; description: string;
  entrySceneId: string;
  extraction: ReserveWorldLocationV2; escape: ReserveWorldLocationV2;
  dropZones: readonly (ReservePointV2 & { id: 'near' | 'center' | 'far'; label: string; sceneId: string })[];
  scenes: readonly ReserveHuntSceneV2[];
}

/** Shared authoring metrics. The hybrid controller must use these same units.
 * Safe holes are smaller than the measured target jump of 150 ground units. */
export const RESERVE_TERRAIN_METRICS_V2 = {
  actorRadius: 18, mountRadius: 34, portalRadius: 72,
  safeJumpGap: 115, stepHeight: 58, sideLaneY: 120,
  sideFloorScreenY: 480, screenMargin: 140,
  isoX: .72, isoY: .36, beltDepth: .48,
} as const;

/** Upright actors are anchored at this projected foot point. Depth ignores z so
 * jumping cannot arbitrarily reorder actors against trees on the same ground. */
export function reserveSceneProjectV2(scene: ReserveHuntSceneV2, point: ReservePointV2, z = 0): ReservePointV2 & { depth: number } {
  const m = RESERVE_TERRAIN_METRICS_V2;
  if (scene.mode === 'isometric') return {
    x: m.screenMargin + scene.height * m.isoX + (point.x - point.y) * m.isoX,
    y: m.screenMargin + (point.x + point.y) * m.isoY - z,
    depth: point.x + point.y,
  };
  if (scene.mode === 'belt') return {
    x: m.screenMargin + point.x, y: 300 + point.y * m.beltDepth - z, depth: point.y,
  };
  return { x: m.screenMargin + point.x, y: m.sideFloorScreenY - z, depth: point.y };
}
export function reserveSceneBoundsV2(scene: ReserveHuntSceneV2): { width: number; height: number } {
  const m = RESERVE_TERRAIN_METRICS_V2;
  if (scene.mode === 'isometric') return {
    width: (scene.width + scene.height) * m.isoX + m.screenMargin * 2,
    height: (scene.width + scene.height) * m.isoY + m.screenMargin * 2,
  };
  return { width: scene.width + m.screenMargin * 2, height: scene.mode === 'belt' ? 440 + scene.height * m.beltDepth : 640 };
}
export function reservePointInRectV2(point: ReservePointV2, rect: ReserveRectV2, radius = 0): boolean {
  return point.x + radius > rect.x && point.x - radius < rect.x + rect.width
    && point.y + radius > rect.y && point.y - radius < rect.y + rect.height;
}
export function reserveScenePointClearV2(scene: ReserveHuntSceneV2, point: ReservePointV2, radius: number = RESERVE_TERRAIN_METRICS_V2.actorRadius): boolean {
  return point.x >= radius && point.y >= radius && point.x <= scene.width - radius && point.y <= scene.height - radius
    && !scene.obstacles.some(obstacle => reservePointInRectV2(point, obstacle, radius));
}

const jungle = '/game/assets/v19/biome-decor/jungle/';
const desert = '/game/assets/v19/biome-decor/desert/';
const ice = '/game/assets/v19/biome-decor/ice/';
const ART = {
  root: jungle + 'cov/cov-strangler-root-wall-01-narrow.webp',
  rootWide: jungle + 'cov/cov-strangler-root-wall-02-broad.webp',
  idol: jungle + 'cov/cov-ruined-idol-01-narrow.webp',
  fallenIdol: jungle + 'cov/cov-ruined-idol-04-fallen.webp',
  palisade: jungle + 'cov/cov-supply-palisade-02-broad.webp',
  fern: jungle + 'srf/srf-crushed-fern-bed-02-trail.webp',
  mud: jungle + 'srf/srf-footprint-mud-02-trail.webp',
  puddle: jungle + 'srf/srf-rain-puddle-02-trail.webp',
  reeds: jungle + 'orn/orn-lake-reeds-02-pair.webp',
  flower: jungle + 'orn/orn-storm-flower-01-single.webp',
  debris: jungle + 'orn/orn-transponder-debris-04-fallen.webp',
  trunk: jungle + 'clm/clm-buttress-trunk-01-straight.webp',
  vine: jungle + 'clm/clm-hanging-vine-01-straight.webp',
  rootBridge: jungle + 'plt/plt-root-bridge-01-low-wide.webp',
  crown: jungle + 'plt/plt-canopy-crown-01-low-wide.webp',
  ruinSlab: jungle + 'plt/plt-mossy-ruin-slab-01-low-wide.webp',
  jungleDeck: jungle + 'plt/plt-expedition-deck-01-low-wide.webp',
  sinkhole: jungle + 'haz/haz-flooded-sinkhole-02-linear.webp',
  shards: '/game/assets/v19/biome-decor/volcano/srf/srf-obsidian-shard-bed-03-ridge.webp',
  fin: desert + 'cov/cov-obsidian-glass-fin-01-narrow.webp',
  finWide: desert + 'cov/cov-obsidian-glass-fin-02-broad.webp',
  desertCargo: desert + 'cov/cov-buried-cargo-02-broad.webp',
  rockFace: desert + 'clm/clm-canyon-rock-face-01-straight.webp',
  rope: desert + 'clm/clm-anchor-rope-01-straight.webp',
  ladder: desert + 'clm/clm-mine-ladder-01-straight.webp',
  sandstone: desert + 'plt/plt-sandstone-ledge-01-low-wide.webp',
  arch: desert + 'plt/plt-eroded-arch-01-low-wide.webp',
  glassSlab: desert + 'plt/plt-vitrified-glass-slab-01-low-wide.webp',
  desertDeck: desert + 'plt/plt-mining-gantry-01-low-wide.webp',
  icePillar: ice + 'cov/cov-fractured-ice-pillar-01-narrow.webp',
  iceCargo: ice + 'cov/cov-frozen-cargo-stack-02-broad.webp',
  drill: ice + 'cov/cov-overturned-drill-02-broad.webp',
  iceShelf: ice + 'plt/plt-glacier-shelf-01-low-wide.webp',
  iceBridge: ice + 'plt/plt-crystal-bridge-01-low-wide.webp',
  iceWreck: ice + 'plt/plt-frozen-wreck-deck-01-low-wide.webp',
  iceDeck: ice + 'plt/plt-mine-gantry-01-low-wide.webp',
  snow: ice + 'srf/srf-snowdrift-track-02-trail.webp',
  blackIce: ice + 'srf/srf-black-ice-02-trail.webp',
  frost: ice + 'srf/srf-frost-shard-trail-02-trail.webp',
  beacon: ice + 'orn/orn-emergency-beacon-01-single.webp',
  bones: ice + 'orn/orn-bone-cache-04-fallen.webp',
  crystal: ice + 'clm/clm-crystal-column-01-straight.webp',
  iceWall: ice + 'clm/clm-ice-wall-04-interrupted.webp',
  iceRope: ice + 'clm/clm-maintenance-rope-01-straight.webp',
  thinIce: ice + 'haz/haz-thin-ice-02-linear.webp',
  steam: ice + 'haz/haz-cryo-steam-vent-02-linear.webp',
} as const;

const p = (id: string, art: keyof typeof ART, x: number, y: number, width: number, height: number,
  layer: ReservePropV2['layer'] = 'depth', z = 0): ReservePropV2 => ({ id, art: ART[art], x, y, width, height, layer, z });
const obstacle = (id: string, x: number, y: number, width: number, height: number, kind: ReserveObstacleV2['kind']): ReserveObstacleV2 => ({ id, x, y, width, height, kind });
const platform = (id: string, x: number, width: number, z: number, kind: ReservePlatformV2['kind']): ReservePlatformV2 => ({ id, x, width, z, kind, oneWay: true });
const surface = (id: string, x: number, y: number, width: number, height: number, kind: ReserveSurfaceV2['kind'], speed: number): ReserveSurfaceV2 => ({ id, x, y, width, height, kind, speed });
const hazard = (id: string, x: number, y: number, width: number, height: number, kind: ReserveHazardV2['kind'], damagePerSecond: number): ReserveHazardV2 => ({ id, x, y, width, height, kind, damagePerSecond });

type SceneDraft = Omit<ReserveHuntSceneV2, 'worldId' | 'portals' | 'background' | 'ambientColor' | 'groundColor' | 'spawn' | 'obstacles' | 'platforms' | 'gaps' | 'surfaces' | 'hazards' | 'props'>
  & Partial<Pick<ReserveHuntSceneV2, 'background' | 'ambientColor' | 'groundColor' | 'spawn' | 'obstacles' | 'platforms' | 'gaps' | 'surfaces' | 'hazards' | 'props'>>;
interface ConnectionEnd extends ReservePointV2 { scene: string; spawn?: ReservePointV2 }
interface Connection {
  id: string; a: ConnectionEnd; b: ConnectionEnd;
  clearance: ReservePortalV2['clearance']; route: ReservePortalV2['route'];
}
function buildWorld(config: Omit<ReserveHuntWorldV2, 'scenes'> & {
  background: string; ambientColor: string; groundColor: string;
  scenes: SceneDraft[]; connections: Connection[];
}): ReserveHuntWorldV2 {
  const scenes: ReserveHuntSceneV2[] = config.scenes.map(scene => ({
    worldId: config.id, background: config.background, ambientColor: config.ambientColor,
    groundColor: config.groundColor, spawn: { x: 150, y: scene.height / 2 },
    obstacles: [], platforms: [], gaps: [], surfaces: [], hazards: [], props: [],
    ...scene, portals: [],
  }));
  for (const link of config.connections) {
    for (const [here, there] of [[link.a, link.b], [link.b, link.a]]) {
      const scene = scenes.find(candidate => candidate.id === here.scene)!;
      const target = scenes.find(candidate => candidate.id === there.scene)!;
      const spawn = here.spawn ?? {
        x: here.x <= 130 ? here.x + 98 : here.x >= scene.width - 130 ? here.x - 98 : here.x,
        y: here.y <= 130 ? here.y + 98 : here.y >= scene.height - 130 ? here.y - 98 : here.y,
      };
      // Side scenes have one shared ground lane. Their safe arrival never changes depth.
      if (scene.mode === 'side') spawn.y = scene.height / 2;
      (scene.portals as ReservePortalV2[]).push({
        id: `${link.id}:${here.scene}`, label: target.name, x: here.x, y: here.y,
        radius: RESERVE_TERRAIN_METRICS_V2.portalRadius, spawn,
        targetSceneId: there.scene, targetPortalId: `${link.id}:${there.scene}`,
        clearance: link.clearance, route: link.route,
      });
    }
  }
  return { id: config.id, name: config.name, description: config.description,
    entrySceneId: config.entrySceneId, extraction: config.extraction, escape: config.escape,
    dropZones: config.dropZones, scenes };
}

const VHARUUN = buildWorld({
  id: 'vharuun', name: 'Vharuun',
  description: 'Un bassin de jungle parcouru par deux boucles de chasse : racines hautes ou gués ouverts, puis le cercle de rabattage et la balise des fugitifs.',
  background: '/game/assets/v2/environments/jungle/layers/far-lake.webp', ambientColor: '#0c2524', groundColor: '#293d30',
  entrySceneId: 'vharuun-landing',
  extraction: { sceneId: 'vharuun-landing', x: 180, y: 530, radius: 92 },
  escape: { sceneId: 'vharuun-deep', x: 975, y: 740, radius: 88 },
  dropZones: [
    { id: 'near', label: 'Aiguade · clairière basse', sceneId: 'vharuun-landing', x: 400, y: 520 },
    { id: 'center', label: 'Confluence · pierres levées', sceneId: 'vharuun-confluence', x: 640, y: 600 },
    { id: 'far', label: 'Rabattage · berge orientale', sceneId: 'vharuun-ring', x: 1350, y: 410 },
  ],
  scenes: [
    { id: 'vharuun-landing', name: 'Aiguade de dépose', subtitle: 'Reconnaître les pistes et retrouver la balise du clan.',
      mode: 'isometric', role: 'landing', width: 940, height: 700, map: { x: 0, y: 2 }, intensity: .1,
      landmark: 'La pierre dressée sépare le chemin des racines du gué large.', spawn: { x: 180, y: 530 },
      obstacles: [obstacle('old-root', 345, 155, 95, 125, 'root'), obstacle('idol', 510, 325, 100, 90, 'ruin'), obstacle('bank', 135, 85, 100, 120, 'root')],
      surfaces: [surface('fern-track', 250, 455, 460, 110, 'fern', 1), surface('wet-bank', 645, 135, 150, 150, 'mud', .72)],
      props: [p('old-root', 'root', 395, 280, 155, 240), p('idol', 'idol', 560, 415, 125, 190), p('bank', 'rootWide', 185, 205, 200, 150),
        p('trail', 'fern', 450, 520, 390, 95, 'ground'), p('reeds', 'reeds', 745, 520, 120, 115), p('flower', 'flower', 290, 330, 75, 85), p('debris', 'debris', 190, 590, 135, 85, 'ground')],
    },
    { id: 'vharuun-roots', name: 'Galerie des racines', subtitle: 'Un premier saut court, puis une traverse au-dessus du sous-bois.',
      mode: 'side', role: 'passage', width: 1560, height: 240, map: { x: 1, y: 0 }, intensity: .3,
      landmark: 'Le pont de racines domine une seule faille, visible avant le saut.',
      platforms: [platform('root-step', 260, 205, 58, 'root'), platform('high-root', 535, 200, 116, 'root'), platform('crown-step', 805, 220, 174, 'root'), platform('down-root', 1110, 210, 58, 'root')],
      gaps: [{ id: 'root-gap', x: 740, width: 95, depth: 120 }],
      surfaces: [surface('soft-floor', 350, 60, 210, 120, 'mud', .8)],
      props: [p('trunk-west', 'trunk', 235, 120, 110, 340, 'back'), p('vine', 'vine', 1060, 120, 34, 340, 'back'),
        p('root-step', 'rootBridge', 362.5, 120, 205, 64, 'depth', -6), p('high-root', 'rootBridge', 635, 120, 200, 62, 'depth', 54),
        p('crown-step', 'crown', 915, 120, 220, 75, 'depth', 99), p('down-root', 'rootBridge', 1215, 120, 210, 66, 'depth', -8),
        p('ferns', 'fern', 470, 120, 260, 70, 'ground'), p('foreground-reeds', 'reeds', 1370, 220, 100, 130, 'front')],
    },
    { id: 'vharuun-floodplain', name: 'Plaine inondée', subtitle: 'Contourner les racines par la profondeur et rabattre les proies sur la berge.',
      mode: 'belt', role: 'arena', width: 1680, height: 560, map: { x: 2, y: 2 }, intensity: .65,
      landmark: 'Une bande d’eau centrale laisse deux lignes de combat distinctes.',
      obstacles: [obstacle('root-islet', 560, 215, 165, 115, 'root'), obstacle('bank-cover', 1030, 365, 150, 100, 'ruin')],
      surfaces: [surface('flood', 790, 180, 400, 125, 'water', .62), surface('north-track', 235, 90, 900, 70, 'fern', 1)],
      hazards: [hazard('sinkhole', 430, 390, 170, 95, 'sinkhole', 4)],
      props: [p('root-islet', 'rootWide', 642, 330, 250, 150), p('bank-cover', 'fallenIdol', 1105, 465, 190, 95),
        p('water', 'puddle', 995, 265, 400, 95, 'ground'), p('sinkhole', 'sinkhole', 515, 475, 185, 80, 'ground'),
        p('north-track', 'fern', 570, 135, 410, 85, 'ground'), p('west-reeds', 'reeds', 330, 480, 120, 120), p('east-reeds', 'reeds', 1330, 130, 120, 130)],
    },
    { id: 'vharuun-confluence', name: 'Confluence des pierres', subtitle: 'Observer, réunir la meute, puis choisir la traverse ou la berge.',
      mode: 'isometric', role: 'hub', width: 1080, height: 830, map: { x: 4, y: 2 }, intensity: .22,
      landmark: 'Trois pierres entourent le passage central; le chemin sud reste assez large pour une monture.',
      spawn: { x: 220, y: 520 },
      obstacles: [obstacle('central-idol', 455, 285, 140, 155, 'ruin'), obstacle('west-root', 225, 145, 105, 150, 'root'), obstacle('east-root', 765, 365, 100, 130, 'root')],
      surfaces: [surface('confluence-mud', 360, 545, 430, 130, 'mud', .8), surface('stone-ring', 410, 190, 250, 70, 'stone', 1)],
      props: [p('central-idol', 'idol', 525, 440, 165, 255), p('west-root', 'root', 277, 295, 130, 235), p('east-root', 'root', 815, 495, 145, 235),
        p('mud', 'mud', 570, 630, 400, 100, 'ground'), p('ruin-base', 'ruinSlab', 530, 245, 280, 90, 'ground'), p('flowers', 'flower', 700, 180, 85, 105), p('reeds', 'reeds', 175, 655, 130, 120)],
    },
    { id: 'vharuun-canopy', name: 'Traverse des figuiers', subtitle: 'Un second passage haut offre une approche au-dessus du cercle de chasse.',
      mode: 'side', role: 'passage', width: 1820, height: 240, map: { x: 5, y: 0 }, intensity: .45,
      landmark: 'Les branches montent par paliers; les deux trous restent franchissables depuis le sol.',
      platforms: [platform('branch-low', 290, 220, 58, 'root'), platform('branch-middle', 590, 240, 116, 'root'), platform('crown', 915, 250, 174, 'root'), platform('branch-down', 1250, 190, 116, 'root'), platform('last-root', 1520, 170, 58, 'root')],
      gaps: [{ id: 'first-cleft', x: 515, width: 95, depth: 130 }, { id: 'last-cleft', x: 1175, width: 90, depth: 135 }],
      props: [p('trunk-a', 'trunk', 460, 120, 120, 365, 'back'), p('trunk-b', 'trunk', 1080, 120, 145, 405, 'back'),
        p('branch-low', 'rootBridge', 400, 120, 220, 70, 'depth', -12), p('branch-middle', 'rootBridge', 710, 120, 240, 75, 'depth', 41),
        p('crown', 'crown', 1040, 120, 250, 85, 'depth', 89), p('branch-down', 'rootBridge', 1345, 120, 190, 59, 'depth', 57),
        p('last-root', 'rootBridge', 1605, 120, 170, 54, 'depth', 4), p('hanging-vine', 'vine', 865, 120, 32, 340, 'back')],
    },
    { id: 'vharuun-ring', name: 'Cercle de rabattage', subtitle: 'Les abris décalés obligent à changer de ligne pendant le duel.',
      mode: 'belt', role: 'arena', width: 1740, height: 650, map: { x: 6, y: 3 }, intensity: .85,
      landmark: 'Deux palissades interrompues encadrent une grande clairière centrale.',
      obstacles: [obstacle('north-palisade', 420, 105, 225, 110, 'cargo'), obstacle('south-palisade', 945, 420, 240, 115, 'cargo'), obstacle('fallen-root', 1180, 155, 145, 115, 'root')],
      surfaces: [surface('central-track', 230, 275, 1230, 105, 'fern', 1)],
      hazards: [hazard('thorn-bed', 725, 475, 150, 90, 'thorns', 5)],
      props: [p('north-palisade', 'palisade', 532, 215, 270, 130), p('south-palisade', 'palisade', 1065, 535, 280, 140), p('fallen-root', 'rootWide', 1252, 270, 220, 140),
        p('trail', 'fern', 805, 355, 560, 110, 'ground'), p('thorn-bed', 'reeds', 800, 560, 180, 100), p('relic', 'fallenIdol', 1480, 525, 170, 100, 'ground')],
    },
    { id: 'vharuun-deep', name: 'Bassin de la balise', subtitle: 'Couper la retraite avant le départ des fugitifs, puis retrouver la confluence.',
      mode: 'isometric', role: 'deep', width: 1160, height: 900, map: { x: 7, y: 1 }, intensity: .7,
      landmark: 'Les débris du relais dominent une rive dégagée; le sentier ouest rejoint les pierres levées.',
      spawn: { x: 220, y: 660 },
      obstacles: [obstacle('bank-root', 345, 220, 160, 170, 'root'), obstacle('relay-cover', 690, 480, 130, 105, 'cargo'), obstacle('north-idol', 815, 155, 120, 145, 'ruin')],
      surfaces: [surface('low-water', 360, 520, 200, 180, 'water', .72), surface('escape-track', 860, 630, 185, 165, 'fern', 1)],
      props: [p('bank-root', 'rootWide', 425, 390, 270, 200), p('relay-cover', 'palisade', 755, 585, 180, 130), p('north-idol', 'idol', 875, 300, 135, 220),
        p('water', 'puddle', 460, 650, 260, 110, 'ground'), p('relay', 'debris', 1010, 825, 190, 115, 'ground'), p('reeds', 'reeds', 650, 170, 145, 150), p('escape-track', 'fern', 965, 715, 210, 110, 'ground')],
    },
  ],
  connections: [
    { id: 'root-mouth', a: { scene: 'vharuun-landing', x: 860, y: 220 }, b: { scene: 'vharuun-roots', x: 70, y: 120 }, clearance: 'footOnly', route: 'main' },
    { id: 'root-bank', a: { scene: 'vharuun-roots', x: 1490, y: 120 }, b: { scene: 'vharuun-floodplain', x: 90, y: 130 }, clearance: 'footOnly', route: 'main' },
    { id: 'wide-ford', a: { scene: 'vharuun-landing', x: 850, y: 575 }, b: { scene: 'vharuun-floodplain', x: 90, y: 435 }, clearance: 'wide', route: 'alternate' },
    { id: 'stone-track', a: { scene: 'vharuun-floodplain', x: 1590, y: 295 }, b: { scene: 'vharuun-confluence', x: 80, y: 480 }, clearance: 'wide', route: 'main' },
    { id: 'fig-tree', a: { scene: 'vharuun-confluence', x: 640, y: 75 }, b: { scene: 'vharuun-canopy', x: 70, y: 120 }, clearance: 'footOnly', route: 'main' },
    { id: 'crown-descent', a: { scene: 'vharuun-canopy', x: 1750, y: 120 }, b: { scene: 'vharuun-ring', x: 80, y: 150 }, clearance: 'footOnly', route: 'main' },
    { id: 'southern-bank', a: { scene: 'vharuun-confluence', x: 990, y: 670 }, b: { scene: 'vharuun-ring', x: 80, y: 500 }, clearance: 'wide', route: 'alternate' },
    { id: 'relay-trail', a: { scene: 'vharuun-ring', x: 1650, y: 350 }, b: { scene: 'vharuun-deep', x: 80, y: 650 }, clearance: 'wide', route: 'main' },
    { id: 'stone-return', a: { scene: 'vharuun-deep', x: 250, y: 75 }, b: { scene: 'vharuun-confluence', x: 990, y: 190 }, clearance: 'wide', route: 'shortcut' },
  ],
});

const AVAR_KESH = buildWorld({
  id: 'avar-kesh', name: 'Avar’Kesh',
  description: 'Une réserve verticale : perchoirs reliés par les ramures, grands sous-bois pour les bêtes de selle et chemins de chasse convergeant vers le nid ancien.',
  background: '/game/backgrounds/jungle-depth-v4.webp', ambientColor: '#172326', groundColor: '#30413b',
  entrySceneId: 'avar-landing',
  extraction: { sceneId: 'avar-landing', x: 170, y: 745, radius: 90 },
  escape: { sceneId: 'avar-nest', x: 680, y: 890, radius: 90 },
  dropZones: [
    { id: 'near', label: 'Perchoir · terrasse basse', sceneId: 'avar-landing', x: 350, y: 680 },
    { id: 'center', label: 'Couronnes · clairière haute', sceneId: 'avar-crowns', x: 710, y: 650 },
    { id: 'far', label: 'Charnier · cercle oriental', sceneId: 'avar-court', x: 1240, y: 540 },
  ],
  scenes: [
    { id: 'avar-landing', name: 'Perchoir de retour', subtitle: 'Une terrasse ouverte au-dessus du sous-bois.',
      mode: 'isometric', role: 'landing', width: 780, height: 950, map: { x: 0, y: 4 }, intensity: .1,
      landmark: 'Le tronc fendu montre la montée à pied; la trouée sud accueille les montures.', spawn: { x: 170, y: 745 },
      obstacles: [obstacle('trunk', 255, 290, 150, 180, 'root'), obstacle('root-buttress', 510, 145, 110, 180, 'root'), obstacle('upper-idol', 130, 140, 80, 105, 'ruin')],
      surfaces: [surface('dry-fern', 220, 590, 350, 160, 'fern', 1), surface('root-bank', 475, 480, 180, 110, 'mud', .78)],
      props: [p('trunk', 'trunk', 330, 470, 210, 430), p('root-buttress', 'root', 565, 325, 150, 280), p('upper-idol', 'idol', 170, 245, 110, 180),
        p('dry-fern', 'fern', 395, 710, 350, 100, 'ground'), p('fern-west', 'flower', 120, 520, 85, 115), p('debris', 'debris', 170, 845, 150, 90, 'ground')],
    },
    { id: 'avar-split-bough', name: 'Ramure fendue', subtitle: 'Passer sous les branches puis gagner les terrasses de la couronne.',
      mode: 'side', role: 'passage', width: 1880, height: 240, map: { x: 0, y: 2 }, intensity: .3,
      landmark: 'Une succession de couronnes épaisses rend les réceptions lisibles.',
      platforms: [platform('bough-a', 270, 230, 58, 'root'), platform('bough-b', 585, 245, 116, 'root'), platform('bough-c', 925, 265, 174, 'root'), platform('bough-d', 1285, 220, 116, 'root'), platform('bough-e', 1585, 170, 58, 'root')],
      gaps: [{ id: 'split-bough', x: 840, width: 100, depth: 155 }],
      props: [p('bough-a', 'crown', 385, 120, 230, 80, 'depth', -22), p('bough-b', 'crown', 707.5, 120, 245, 85, 'depth', 31),
        p('bough-c', 'crown', 1057.5, 120, 265, 92, 'depth', 82), p('bough-d', 'crown', 1395, 120, 220, 76, 'depth', 40), p('bough-e', 'crown', 1670, 120, 170, 59, 'depth', -1),
        p('trunk-a', 'trunk', 480, 120, 145, 420, 'back'), p('trunk-b', 'trunk', 1150, 120, 170, 470, 'back'), p('hanging-vine', 'vine', 1525, 120, 38, 430, 'back')],
    },
    { id: 'avar-underwood', name: 'Sous-bois des colosses', subtitle: 'Suivre la voie large autour des contreforts plutôt que s’enfermer contre un tronc.',
      mode: 'belt', role: 'arena', width: 1740, height: 680, map: { x: 2, y: 5 }, intensity: .5,
      landmark: 'Les trois troncs décalés laissent deux couloirs et un passage transverse.',
      obstacles: [obstacle('west-trunk', 390, 365, 135, 165, 'root'), obstacle('center-trunk', 810, 150, 145, 160, 'root'), obstacle('east-trunk', 1230, 350, 155, 175, 'root')],
      surfaces: [surface('creek', 650, 450, 340, 115, 'water', .68), surface('fern-pass', 570, 240, 170, 200, 'fern', 1)],
      props: [p('west-trunk', 'trunk', 457, 530, 175, 375), p('center-trunk', 'trunk', 882, 310, 195, 420), p('east-trunk', 'trunk', 1307, 525, 205, 435),
        p('creek', 'puddle', 820, 540, 350, 110, 'ground'), p('ferns', 'fern', 650, 390, 235, 100, 'ground'), p('reeds', 'reeds', 1080, 580, 150, 145), p('flower', 'flower', 350, 130, 85, 125)],
    },
    { id: 'avar-crowns', name: 'Couronnes jointes', subtitle: 'Une halte sous la voûte avant les ponts étroits ou le sentier du nid.',
      mode: 'isometric', role: 'hub', width: 1060, height: 920, map: { x: 2, y: 1 }, intensity: .18,
      landmark: 'Le grand contrefort forme une île centrale avec un tour complet praticable.', spawn: { x: 220, y: 650 },
      obstacles: [obstacle('great-buttress', 400, 315, 230, 240, 'root'), obstacle('hollow', 745, 170, 95, 140, 'root'), obstacle('fallen-idol', 220, 175, 120, 80, 'ruin')],
      surfaces: [surface('crown-floor', 665, 470, 200, 240, 'fern', 1), surface('rain-pool', 250, 635, 200, 115, 'water', .76)],
      props: [p('great-buttress', 'rootWide', 515, 555, 330, 275), p('hollow', 'trunk', 792, 310, 150, 355), p('fallen-idol', 'fallenIdol', 280, 255, 160, 100),
        p('crown-floor', 'fern', 750, 655, 300, 120, 'ground'), p('rain-pool', 'puddle', 350, 725, 250, 100, 'ground'), p('upper-vine', 'vine', 940, 340, 38, 355, 'back'), p('flowers', 'flower', 730, 780, 110, 150)],
    },
    { id: 'avar-vines', name: 'Ponts de lianes', subtitle: 'Deux sauts courts relient les anciens pontons de chasse.',
      mode: 'side', role: 'passage', width: 1960, height: 240, map: { x: 4, y: 0 }, intensity: .48,
      landmark: 'Les pontons sont reconnaissables entre les racines naturelles.',
      platforms: [platform('deck-a', 285, 250, 58, 'deck'), platform('root-b', 620, 220, 116, 'root'), platform('deck-c', 930, 290, 174, 'deck'), platform('root-d', 1310, 215, 116, 'root'), platform('deck-e', 1610, 205, 58, 'deck')],
      gaps: [{ id: 'vine-gap-a', x: 540, width: 105, depth: 180 }, { id: 'vine-gap-b', x: 1225, width: 100, depth: 180 }],
      props: [p('deck-a', 'jungleDeck', 410, 120, 250, 75, 'depth', -17), p('root-b', 'rootBridge', 730, 120, 220, 68, 'depth', 48),
        p('deck-c', 'jungleDeck', 1075, 120, 290, 88, 'depth', 86), p('root-d', 'rootBridge', 1417.5, 120, 215, 67, 'depth', 49), p('deck-e', 'jungleDeck', 1712.5, 120, 205, 62, 'depth', -4),
        p('vine-a', 'vine', 430, 120, 34, 425, 'back'), p('vine-b', 'vine', 1100, 120, 38, 455, 'back'), p('vine-c', 'vine', 1720, 120, 34, 430, 'back')],
    },
    { id: 'avar-court', name: 'Parvis du charnier', subtitle: 'Un cercle de combat large, percé de petites zones d’abri.',
      mode: 'belt', role: 'arena', width: 1500, height: 740, map: { x: 4, y: 4 }, intensity: .85,
      landmark: 'L’idole au fond marque l’axe, mais les pistes latérales permettent le contournement.',
      obstacles: [obstacle('north-idol', 670, 110, 140, 160, 'ruin'), obstacle('west-cache', 340, 420, 140, 105, 'cargo'), obstacle('east-root', 1000, 300, 135, 155, 'root')],
      surfaces: [surface('mud-circle', 570, 390, 250, 170, 'mud', .74)],
      hazards: [hazard('thorn-corner', 890, 585, 150, 85, 'thorns', 5)],
      props: [p('north-idol', 'idol', 740, 270, 180, 280), p('west-cache', 'palisade', 410, 525, 180, 115), p('east-root', 'root', 1067, 455, 175, 280),
        p('mud-circle', 'mud', 695, 535, 300, 130, 'ground'), p('thorns', 'reeds', 965, 670, 160, 115), p('relic-a', 'fallenIdol', 200, 270, 170, 90, 'ground'), p('relic-b', 'debris', 1310, 625, 150, 100, 'ground')],
    },
    { id: 'avar-nest', name: 'Nid du grand arbre', subtitle: 'La dernière piste tourne autour d’un tronc monumental.',
      mode: 'isometric', role: 'deep', width: 860, height: 1080, map: { x: 6, y: 2 }, intensity: .75,
      landmark: 'La voie orientale passe derrière le tronc; la voie basse rejoint le relais de fuite.', spawn: { x: 180, y: 780 },
      obstacles: [obstacle('great-trunk', 325, 365, 200, 245, 'root'), obstacle('fallen-buttress', 155, 210, 145, 100, 'root'), obstacle('relay-root', 550, 690, 100, 95, 'root')],
      surfaces: [surface('water-basin', 160, 610, 120, 220, 'water', .68), surface('east-ferns', 590, 320, 150, 300, 'fern', 1)],
      props: [p('great-trunk', 'trunk', 425, 610, 290, 565), p('fallen-buttress', 'rootWide', 227, 310, 210, 150), p('relay-root', 'root', 600, 785, 135, 195),
        p('water-basin', 'puddle', 220, 775, 180, 120, 'ground'), p('east-ferns', 'fern', 665, 550, 230, 110, 'ground'), p('relay', 'debris', 700, 1010, 185, 110, 'ground'), p('flower', 'flower', 280, 915, 105, 145)],
    },
  ],
  connections: [
    { id: 'split-ascent', a: { scene: 'avar-landing', x: 390, y: 75 }, b: { scene: 'avar-split-bough', x: 70, y: 120 }, clearance: 'footOnly', route: 'main' },
    { id: 'joined-crown', a: { scene: 'avar-split-bough', x: 1810, y: 120 }, b: { scene: 'avar-underwood', x: 80, y: 180 }, clearance: 'footOnly', route: 'main' },
    { id: 'underwood-road', a: { scene: 'avar-landing', x: 690, y: 770 }, b: { scene: 'avar-underwood', x: 80, y: 500 }, clearance: 'wide', route: 'alternate' },
    { id: 'root-ramp', a: { scene: 'avar-underwood', x: 1090, y: 75 }, b: { scene: 'avar-crowns', x: 520, y: 830 }, clearance: 'wide', route: 'main' },
    { id: 'vine-approach', a: { scene: 'avar-crowns', x: 950, y: 160, spawn: { x: 950, y: 280 } }, b: { scene: 'avar-vines', x: 70, y: 120 }, clearance: 'footOnly', route: 'main' },
    { id: 'vine-descent', a: { scene: 'avar-vines', x: 1890, y: 120 }, b: { scene: 'avar-court', x: 80, y: 180 }, clearance: 'footOnly', route: 'main' },
    { id: 'great-root-road', a: { scene: 'avar-underwood', x: 1650, y: 470 }, b: { scene: 'avar-court', x: 80, y: 590 }, clearance: 'wide', route: 'alternate' },
    { id: 'nest-road', a: { scene: 'avar-court', x: 1410, y: 360 }, b: { scene: 'avar-nest', x: 80, y: 900 }, clearance: 'wide', route: 'main' },
    { id: 'upper-trunk-return', a: { scene: 'avar-nest', x: 730, y: 180 }, b: { scene: 'avar-crowns', x: 970, y: 740 }, clearance: 'wide', route: 'shortcut' },
  ],
});

const KHAR_DUUN = buildWorld({
  id: 'khar-duun', name: 'Khar-Duun',
  description: 'Un réseau de canyons ouverts et de galeries de mine : corniches pour approcher à pied, oueds larges pour charger et monolithe central pour retrouver sa route.',
  background: '/game/backgrounds/desert-depth-v8.png', ambientColor: '#35291f', groundColor: '#564536',
  entrySceneId: 'khar-landing',
  extraction: { sceneId: 'khar-landing', x: 200, y: 440, radius: 92 },
  escape: { sceneId: 'khar-cirque', x: 940, y: 665, radius: 88 },
  dropZones: [
    { id: 'near', label: 'Nacelles · banc de grès', sceneId: 'khar-landing', x: 410, y: 455 },
    { id: 'center', label: 'Monolithe · esplanade sud', sceneId: 'khar-monolith', x: 660, y: 610 },
    { id: 'far', label: 'Carrière · rampe orientale', sceneId: 'khar-quarry', x: 1530, y: 445 },
  ],
  scenes: [
    { id: 'khar-landing', name: 'Fosse des nacelles', subtitle: 'Le relais du clan se distingue dans une cuvette aux deux sorties.',
      mode: 'isometric', role: 'landing', width: 1250, height: 650, map: { x: 0, y: 2 }, intensity: .1,
      landmark: 'Le cargo ensablé pointe vers la corniche; la large passe mène au monolithe.', spawn: { x: 200, y: 440 },
      obstacles: [obstacle('cargo', 490, 180, 230, 120, 'cargo'), obstacle('west-fin', 245, 90, 90, 140, 'rock'), obstacle('east-fin', 930, 360, 95, 140, 'rock')],
      surfaces: [surface('sand-bowl', 500, 365, 270, 160, 'sand', .83), surface('stone-track', 840, 130, 180, 110, 'stone', 1)],
      props: [p('cargo', 'desertCargo', 605, 300, 275, 145), p('west-fin', 'fin', 290, 230, 105, 235), p('east-fin', 'fin', 977, 500, 130, 280),
        p('stone-track', 'sandstone', 930, 225, 260, 80, 'ground'), p('west-rope', 'rope', 150, 300, 30, 230, 'back'), p('low-glass', 'glassSlab', 770, 550, 210, 65, 'ground')],
    },
    { id: 'khar-scarp', name: 'Corniche du vent', subtitle: 'Les arches créent des paliers courts entre les parois du canyon.',
      mode: 'side', role: 'passage', width: 1840, height: 240, map: { x: 1, y: 0 }, intensity: .3,
      landmark: 'Une grande arche signale le passage au-dessus de la faille.',
      platforms: [platform('shelf-a', 270, 220, 58, 'stone'), platform('arch-b', 575, 240, 116, 'stone'), platform('shelf-c', 905, 245, 174, 'stone'), platform('shelf-d', 1235, 200, 116, 'stone'), platform('shelf-e', 1520, 180, 58, 'stone')],
      gaps: [{ id: 'wind-cleft', x: 825, width: 105, depth: 170 }],
      surfaces: [surface('loose-sand', 320, 65, 200, 110, 'sand', .88)],
      props: [p('shelf-a', 'sandstone', 380, 120, 220, 63, 'depth', -5), p('arch-b', 'arch', 695, 120, 240, 83, 'depth', 33),
        p('shelf-c', 'sandstone', 1027.5, 120, 245, 70, 'depth', 104), p('shelf-d', 'sandstone', 1335, 120, 200, 57, 'depth', 59), p('shelf-e', 'sandstone', 1610, 120, 180, 52, 'depth', 6),
        p('cliff-a', 'rockFace', 300, 120, 130, 385, 'back'), p('cliff-b', 'rockFace', 1215, 120, 145, 430, 'back'), p('anchor', 'rope', 1070, 120, 35, 430, 'back')],
    },
    { id: 'khar-wash', name: 'Couloir des éperons', subtitle: 'Les longues lignes de tir se brisent derrière les lames d’obsidienne.',
      mode: 'belt', role: 'arena', width: 2100, height: 480, map: { x: 3, y: 0 }, intensity: .62,
      landmark: 'Trois éperons alternés imposent des contournements plutôt qu’une ligne droite.',
      obstacles: [obstacle('spur-a', 430, 80, 120, 115, 'rock'), obstacle('spur-b', 980, 290, 140, 110, 'rock'), obstacle('spur-c', 1510, 90, 110, 125, 'rock')],
      surfaces: [surface('sand-strip', 650, 200, 700, 85, 'sand', .84)],
      hazards: [hazard('glass-corner', 1670, 310, 170, 80, 'shards', 6)],
      props: [p('spur-a', 'fin', 490, 195, 115, 245), p('spur-b', 'finWide', 1050, 400, 200, 160), p('spur-c', 'fin', 1565, 215, 125, 265),
        p('glass-corner', 'shards', 1755, 385, 205, 70, 'ground'), p('dry-slab', 'sandstone', 765, 375, 260, 80, 'ground'), p('small-cargo', 'desertCargo', 1310, 120, 175, 95)],
    },
    { id: 'khar-monolith', name: 'Carrefour du monolithe', subtitle: 'Le grand repère rassemble les pistes, la mine et le retour vers les nacelles.',
      mode: 'isometric', role: 'hub', width: 1300, height: 780, map: { x: 3, y: 3 }, intensity: .2,
      landmark: 'Le monolithe se contourne de chaque côté; la route sud porte les traces des nacelles.', spawn: { x: 270, y: 570 },
      obstacles: [obstacle('monolith', 570, 245, 170, 220, 'rock'), obstacle('west-ledge', 295, 180, 115, 105, 'rock'), obstacle('cargo', 930, 470, 160, 95, 'cargo')],
      surfaces: [surface('south-sand', 460, 535, 330, 130, 'sand', .86), surface('north-stone', 790, 110, 260, 115, 'stone', 1)],
      props: [p('monolith', 'fin', 655, 465, 225, 465), p('west-ledge', 'finWide', 352, 285, 170, 140), p('cargo', 'desertCargo', 1010, 565, 210, 110),
        p('north-stone', 'glassSlab', 920, 210, 290, 90, 'ground'), p('shelf', 'sandstone', 230, 650, 250, 70, 'ground'), p('anchor-rope', 'rope', 1140, 320, 34, 250, 'back')],
    },
    { id: 'khar-mine', name: 'Galerie des scories', subtitle: 'Passer sous les portiques, puis au-dessus des éclats coupants.',
      mode: 'side', role: 'passage', width: 1620, height: 240, map: { x: 5, y: 2 }, intensity: .5,
      landmark: 'Les portiques de mine alternent avec le grès naturel; le sol coupant se voit depuis l’approche.',
      platforms: [platform('gantry-a', 240, 230, 58, 'deck'), platform('glass-b', 555, 215, 116, 'stone'), platform('gantry-c', 855, 255, 174, 'deck'), platform('shelf-d', 1190, 230, 58, 'stone')],
      gaps: [{ id: 'mine-shaft', x: 780, width: 105, depth: 180 }],
      hazards: [hazard('mine-shards', 1125, 70, 95, 100, 'shards', 5)],
      props: [p('gantry-a', 'desertDeck', 355, 120, 230, 72, 'depth', -14), p('glass-b', 'glassSlab', 662.5, 120, 215, 64, 'depth', 52),
        p('gantry-c', 'desertDeck', 982.5, 120, 255, 80, 'depth', 94), p('shelf-d', 'sandstone', 1305, 120, 230, 66, 'depth', -8),
        p('ladder-a', 'ladder', 360, 120, 40, 260, 'back'), p('ladder-b', 'ladder', 980, 120, 44, 380, 'back'), p('shards', 'shards', 1172, 120, 110, 42, 'ground')],
    },
    { id: 'khar-quarry', name: 'Carrière des éclats', subtitle: 'Un plateau de duel traversé par deux lignes de couvert.',
      mode: 'belt', role: 'arena', width: 1840, height: 620, map: { x: 6, y: 1 }, intensity: .86,
      landmark: 'Les cargaisons basses et les lames de verre dessinent un grand S praticable.',
      obstacles: [obstacle('cargo-north', 390, 105, 230, 100, 'cargo'), obstacle('glass-center', 880, 270, 130, 120, 'rock'), obstacle('cargo-south', 1210, 430, 230, 95, 'cargo')],
      surfaces: [surface('loose-cut', 630, 400, 300, 115, 'sand', .77)],
      hazards: [hazard('glass-field', 1190, 125, 240, 90, 'shards', 6)],
      props: [p('cargo-north', 'desertCargo', 505, 205, 275, 145), p('glass-center', 'finWide', 945, 390, 190, 160), p('cargo-south', 'desertCargo', 1325, 525, 285, 150),
        p('glass-field', 'shards', 1310, 205, 275, 90, 'ground'), p('cut-platform', 'glassSlab', 715, 535, 265, 85, 'ground'), p('cliff', 'rockFace', 1690, 180, 125, 310, 'back')],
    },
    { id: 'khar-cirque', name: 'Cirque de l’antenne', subtitle: 'Une dernière cuvette ouverte, protégée par des roches hautes.',
      mode: 'isometric', role: 'deep', width: 1120, height: 840, map: { x: 7, y: 4 }, intensity: .72,
      landmark: 'Le relais est visible sur le grès oriental; les deux entrées restent dégagées.', spawn: { x: 200, y: 610 },
      obstacles: [obstacle('needle-west', 310, 280, 100, 160, 'rock'), obstacle('needle-north', 640, 130, 105, 150, 'rock'), obstacle('relay-cargo', 655, 485, 145, 110, 'cargo')],
      surfaces: [surface('bowl-sand', 430, 370, 175, 260, 'sand', .8), surface('relay-ledge', 835, 585, 180, 145, 'stone', 1)],
      props: [p('needle-west', 'fin', 360, 440, 145, 310), p('needle-north', 'fin', 692, 280, 145, 330), p('relay-cargo', 'desertCargo', 727, 595, 190, 115),
        p('relay-ledge', 'sandstone', 925, 700, 245, 80, 'ground'), p('anchor-relay', 'rope', 1030, 640, 36, 290, 'back'), p('fallen-slab', 'glassSlab', 270, 690, 235, 75, 'ground')],
    },
  ],
  connections: [
    { id: 'wind-ledge', a: { scene: 'khar-landing', x: 1140, y: 160 }, b: { scene: 'khar-scarp', x: 70, y: 120 }, clearance: 'footOnly', route: 'main' },
    { id: 'spur-descent', a: { scene: 'khar-scarp', x: 1770, y: 120 }, b: { scene: 'khar-wash', x: 80, y: 135 }, clearance: 'footOnly', route: 'main' },
    { id: 'wide-pass', a: { scene: 'khar-landing', x: 1130, y: 530, spawn: { x: 1040, y: 575 } }, b: { scene: 'khar-monolith', x: 80, y: 600 }, clearance: 'wide', route: 'alternate' },
    { id: 'wash-mouth', a: { scene: 'khar-wash', x: 2010, y: 240 }, b: { scene: 'khar-monolith', x: 470, y: 75 }, clearance: 'wide', route: 'main' },
    { id: 'mine-mouth', a: { scene: 'khar-monolith', x: 1210, y: 210 }, b: { scene: 'khar-mine', x: 70, y: 120 }, clearance: 'footOnly', route: 'main' },
    { id: 'mine-ramp', a: { scene: 'khar-mine', x: 1550, y: 120 }, b: { scene: 'khar-quarry', x: 80, y: 180 }, clearance: 'footOnly', route: 'main' },
    { id: 'quarry-road', a: { scene: 'khar-monolith', x: 1210, y: 670, spawn: { x: 1140, y: 610 } }, b: { scene: 'khar-quarry', x: 80, y: 500 }, clearance: 'wide', route: 'alternate' },
    { id: 'glass-cut', a: { scene: 'khar-wash', x: 1300, y: 410 }, b: { scene: 'khar-quarry', x: 930, y: 75 }, clearance: 'wide', route: 'shortcut' },
    { id: 'cirque-road', a: { scene: 'khar-quarry', x: 1750, y: 400 }, b: { scene: 'khar-cirque', x: 80, y: 620 }, clearance: 'wide', route: 'main' },
    { id: 'antenna-return', a: { scene: 'khar-cirque', x: 230, y: 75 }, b: { scene: 'khar-monolith', x: 820, y: 700 }, clearance: 'wide', route: 'shortcut' },
  ],
});

const ISKHEL = buildWorld({
  id: 'iskhel', name: 'Iskhel',
  description: 'Des bassins de glace reliés par une faille, une épave et un réseau de forage. La banquise large porte les montures, les conduits offrent une approche à pied.',
  background: '/game/backgrounds/ice-depth-v4.webp', ambientColor: '#1e3341', groundColor: '#4c626b',
  entrySceneId: 'iskhel-landing',
  extraction: { sceneId: 'iskhel-landing', x: 185, y: 685, radius: 94 },
  escape: { sceneId: 'iskhel-pass', x: 715, y: 810, radius: 90 },
  dropZones: [
    { id: 'near', label: 'Delta · balise ouest', sceneId: 'iskhel-landing', x: 400, y: 670 },
    { id: 'center', label: 'Lac · moraine stable', sceneId: 'iskhel-lake', x: 805, y: 650 },
    { id: 'far', label: 'Forage · plateforme est', sceneId: 'iskhel-drill', x: 1610, y: 450 },
  ],
  scenes: [
    { id: 'iskhel-landing', name: 'Delta des balises', subtitle: 'Les balises marquent la glace stable et le retour au vaisseau.',
      mode: 'isometric', role: 'landing', width: 980, height: 900, map: { x: 0, y: 4 }, intensity: .1,
      landmark: 'La balise du clan éclaire une cuvette dégagée; le pilier fend le départ des deux pistes.', spawn: { x: 185, y: 685 },
      obstacles: [obstacle('ice-pillar', 430, 300, 120, 155, 'ice'), obstacle('buried-cargo', 175, 195, 180, 105, 'cargo'), obstacle('north-crystal', 690, 140, 85, 145, 'ice')],
      surfaces: [surface('snow-track', 260, 575, 380, 140, 'stone', 1), surface('dark-patch', 640, 370, 185, 140, 'ice', .78)],
      props: [p('ice-pillar', 'icePillar', 490, 455, 135, 320), p('buried-cargo', 'iceCargo', 265, 300, 220, 115), p('north-crystal', 'crystal', 732, 285, 95, 295),
        p('snow-track', 'snow', 450, 685, 385, 130, 'ground'), p('dark-patch', 'blackIce', 732, 485, 230, 80, 'ground'), p('beacon', 'beacon', 140, 790, 75, 120), p('frost', 'frost', 780, 710, 240, 75, 'ground')],
    },
    { id: 'iskhel-crevasse', name: 'Faille du givre', subtitle: 'Apprendre la portée du saut entre les banquettes de glace.',
      mode: 'side', role: 'passage', width: 1700, height: 240, map: { x: 0, y: 2 }, intensity: .32,
      landmark: 'Des banquettes plates entourent une seule crevasse bien visible.',
      platforms: [platform('ice-a', 245, 230, 58, 'ice'), platform('ice-b', 565, 220, 116, 'ice'), platform('ice-c', 870, 240, 174, 'ice'), platform('ice-d', 1195, 235, 58, 'ice')],
      gaps: [{ id: 'crevasse', x: 795, width: 100, depth: 175 }],
      surfaces: [surface('ice-run', 1040, 65, 180, 110, 'ice', .86)],
      props: [p('ice-a', 'iceShelf', 360, 120, 230, 68, 'depth', -10), p('ice-b', 'iceShelf', 675, 120, 220, 65, 'depth', 51),
        p('ice-c', 'iceBridge', 990, 120, 240, 64, 'depth', 110), p('ice-d', 'iceShelf', 1312.5, 120, 235, 70, 'depth', -12),
        p('wall-a', 'iceWall', 290, 120, 145, 365, 'back'), p('wall-b', 'iceWall', 1040, 120, 160, 405, 'back'), p('ice-run', 'blackIce', 1130, 120, 200, 55, 'ground')],
    },
    { id: 'iskhel-wreck', name: 'Épave gelée', subtitle: 'Contourner les cargaisons prises dans la glace et surveiller les évents.',
      mode: 'belt', role: 'arena', width: 1620, height: 720, map: { x: 2, y: 0 }, intensity: .62,
      landmark: 'L’épave coupe le terrain en diagonale; la profondeur conserve toujours un passage ouvert.',
      obstacles: [obstacle('cargo-a', 330, 405, 220, 110, 'cargo'), obstacle('cargo-b', 730, 235, 240, 115, 'cargo'), obstacle('pillar', 1190, 445, 90, 140, 'ice')],
      surfaces: [surface('wreck-ice', 580, 465, 360, 130, 'ice', .74), surface('north-snow', 260, 100, 800, 95, 'stone', 1)],
      hazards: [hazard('cryo-vent', 1070, 125, 175, 100, 'steam', 5)],
      props: [p('cargo-a', 'iceCargo', 440, 515, 260, 135), p('cargo-b', 'iceCargo', 850, 350, 280, 145), p('pillar', 'icePillar', 1235, 585, 110, 275),
        p('wreck-ice', 'blackIce', 760, 570, 400, 105, 'ground'), p('north-snow', 'snow', 640, 180, 420, 120, 'ground'), p('cryo-vent', 'steam', 1157, 215, 210, 100), p('frozen-deck', 'iceWreck', 1410, 215, 250, 80, 'ground')],
    },
    { id: 'iskhel-lake', name: 'Lac de verre noir', subtitle: 'Une grande zone d’observation avec deux routes sûres autour de la glace fragile.',
      mode: 'isometric', role: 'hub', width: 1180, height: 920, map: { x: 3, y: 4 }, intensity: .22,
      landmark: 'La moraine centrale sert de repère; la neige claire dessine le contournement montable.', spawn: { x: 240, y: 660 },
      obstacles: [obstacle('central-moraine', 475, 345, 160, 160, 'ice'), obstacle('north-pillar', 730, 150, 90, 150, 'ice'), obstacle('cargo-west', 230, 230, 145, 105, 'cargo')],
      surfaces: [surface('black-lake', 390, 560, 245, 190, 'ice', .64), surface('stable-moraine', 695, 490, 235, 230, 'stone', 1)],
      hazards: [hazard('weak-ice', 910, 250, 160, 120, 'sinkhole', 4)],
      props: [p('central-moraine', 'iceShelf', 555, 505, 250, 150), p('north-pillar', 'icePillar', 775, 300, 115, 290), p('cargo-west', 'iceCargo', 302, 335, 180, 100),
        p('black-lake', 'blackIce', 510, 710, 310, 115, 'ground'), p('stable-moraine', 'snow', 812, 665, 310, 130, 'ground'), p('weak-ice', 'thinIce', 990, 350, 195, 85, 'ground'), p('beacon', 'beacon', 180, 795, 75, 120)],
    },
    { id: 'iskhel-conduit', name: 'Conduit des mineurs', subtitle: 'Les pontons étroits permettent d’éviter les zones de vapeur au sol.',
      mode: 'side', role: 'passage', width: 1450, height: 240, map: { x: 5, y: 5 }, intensity: .5,
      landmark: 'Des étais métalliques alternent avec la glace; les évents ont des zones au sol lisibles.',
      platforms: [platform('deck-a', 235, 225, 58, 'deck'), platform('deck-b', 540, 230, 116, 'deck'), platform('ice-c', 850, 225, 174, 'ice'), platform('deck-d', 1150, 160, 58, 'deck')],
      gaps: [{ id: 'mine-cleft', x: 775, width: 95, depth: 150 }],
      hazards: [hazard('conduit-vent', 980, 70, 100, 100, 'steam', 5)],
      props: [p('deck-a', 'iceDeck', 347.5, 120, 225, 67, 'depth', -9), p('deck-b', 'iceDeck', 655, 120, 230, 69, 'depth', 47),
        p('ice-c', 'iceBridge', 962.5, 120, 225, 60, 'depth', 114), p('deck-d', 'iceDeck', 1230, 120, 160, 48, 'depth', 10),
        p('rope-a', 'iceRope', 350, 120, 30, 300, 'back'), p('rope-b', 'iceRope', 960, 120, 32, 410, 'back'), p('vent', 'steam', 1030, 120, 120, 52, 'ground')],
    },
    { id: 'iskhel-drill', name: 'Champ de forage', subtitle: 'Les foreuses basses créent des angles de combat; la vapeur coupe certaines lignes.',
      mode: 'belt', role: 'arena', width: 1920, height: 650, map: { x: 6, y: 3 }, intensity: .86,
      landmark: 'Deux foreuses couchées et un cargo laissent une grande diagonale de déplacement.',
      obstacles: [obstacle('drill-west', 390, 140, 230, 115, 'cargo'), obstacle('drill-east', 1130, 425, 240, 115, 'cargo'), obstacle('cargo-center', 840, 295, 170, 100, 'cargo')],
      surfaces: [surface('north-black-ice', 820, 100, 370, 100, 'ice', .75), surface('south-snow', 275, 455, 440, 100, 'stone', 1)],
      hazards: [hazard('drill-vent', 1440, 170, 180, 95, 'steam', 6)],
      props: [p('drill-west', 'drill', 505, 255, 275, 150), p('drill-east', 'drill', 1250, 540, 290, 160), p('cargo-center', 'iceCargo', 925, 395, 205, 110),
        p('north-black-ice', 'blackIce', 1005, 185, 400, 105, 'ground'), p('south-snow', 'snow', 495, 540, 430, 130, 'ground'), p('drill-vent', 'steam', 1530, 255, 220, 100), p('bones', 'bones', 1710, 520, 160, 105, 'ground')],
    },
    { id: 'iskhel-pass', name: 'Col du dernier feu', subtitle: 'Intercepter les fugitifs dans le dernier vallon et retrouver la voie de l’épave.',
      mode: 'isometric', role: 'deep', width: 900, height: 980, map: { x: 5, y: 0 }, intensity: .74,
      landmark: 'La balise orientale marque le refuge de fuite; le passage ouest revient à l’épave.', spawn: { x: 180, y: 720 },
      obstacles: [obstacle('ice-rib', 330, 345, 120, 205, 'ice'), obstacle('cargo-north', 560, 190, 145, 95, 'cargo'), obstacle('last-crystal', 495, 650, 90, 125, 'ice')],
      surfaces: [surface('snow-ridge', 605, 415, 170, 180, 'stone', 1), surface('west-ice', 145, 375, 120, 200, 'ice', .7)],
      props: [p('ice-rib', 'iceWall', 390, 550, 180, 390), p('cargo-north', 'iceCargo', 632, 285, 185, 100), p('last-crystal', 'crystal', 540, 775, 105, 270),
        p('snow-ridge', 'snow', 690, 555, 245, 120, 'ground'), p('west-ice', 'blackIce', 205, 530, 180, 95, 'ground'), p('beacon', 'beacon', 785, 900, 85, 135), p('frost', 'frost', 705, 855, 210, 65, 'ground')],
    },
  ],
  connections: [
    { id: 'givre-mouth', a: { scene: 'iskhel-landing', x: 420, y: 75 }, b: { scene: 'iskhel-crevasse', x: 70, y: 120 }, clearance: 'footOnly', route: 'main' },
    { id: 'wreck-descent', a: { scene: 'iskhel-crevasse', x: 1630, y: 120 }, b: { scene: 'iskhel-wreck', x: 80, y: 220 }, clearance: 'footOnly', route: 'main' },
    { id: 'moraine-road', a: { scene: 'iskhel-landing', x: 885, y: 680 }, b: { scene: 'iskhel-lake', x: 80, y: 660 }, clearance: 'wide', route: 'alternate' },
    { id: 'wreck-lake', a: { scene: 'iskhel-wreck', x: 1530, y: 570 }, b: { scene: 'iskhel-lake', x: 430, y: 75 }, clearance: 'wide', route: 'main' },
    { id: 'miner-mouth', a: { scene: 'iskhel-lake', x: 1010, y: 810 }, b: { scene: 'iskhel-conduit', x: 70, y: 120 }, clearance: 'footOnly', route: 'main' },
    { id: 'drill-conduit', a: { scene: 'iskhel-conduit', x: 1380, y: 120 }, b: { scene: 'iskhel-drill', x: 80, y: 500 }, clearance: 'footOnly', route: 'main' },
    { id: 'frozen-cargo-road', a: { scene: 'iskhel-lake', x: 1090, y: 470 }, b: { scene: 'iskhel-drill', x: 80, y: 160 }, clearance: 'wide', route: 'alternate' },
    { id: 'last-pass-road', a: { scene: 'iskhel-drill', x: 1830, y: 365 }, b: { scene: 'iskhel-pass', x: 80, y: 730 }, clearance: 'wide', route: 'main' },
    { id: 'wreck-return', a: { scene: 'iskhel-pass', x: 225, y: 75 }, b: { scene: 'iskhel-wreck', x: 1490, y: 100 }, clearance: 'wide', route: 'shortcut' },
  ],
});


export const RESERVE_HUNT_WORLDS_V2: readonly ReserveHuntWorldV2[] = [VHARUUN, AVAR_KESH, KHAR_DUUN, ISKHEL];
export const RESERVE_HUNT_WORLDS_V3: readonly ReserveHuntWorldV2[] = RESERVE_HUNT_WORLDS_V2.map(buildReserveExpanseWorldV3);
export const reserveHuntWorldV2 = (id: unknown): ReserveHuntWorldV2 | undefined =>
  RESERVE_HUNT_WORLDS_V2.find(world => world.id === id) ?? RESERVE_HUNT_WORLDS_V3.find(world => world.id === id);
export const reserveHuntSceneV2 = (worldId: unknown, sceneId: unknown): ReserveHuntSceneV2 | undefined => reserveHuntWorldV2(worldId)?.scenes.find(scene => scene.id === sceneId);

/** Returns physical scene-to-scene steps only. Renderers must not use this as a
 * teleport selector; the controller still requires the actor at each portal. */
export function reserveSceneRouteV2(world: ReserveHuntWorldV2, startSceneId: string, targetSceneId: string, mounted = false): string[] | null {
  if (!world.scenes.some(scene => scene.id === startSceneId) || !world.scenes.some(scene => scene.id === targetSceneId)) return null;
  const queue: string[][] = [[startSceneId]], seen = new Set([startSceneId]);
  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const path = queue[cursor], id = path[path.length - 1];
    if (id === targetSceneId) return path;
    for (const portal of world.scenes.find(scene => scene.id === id)!.portals) {
      if ((mounted && portal.clearance === 'footOnly') || seen.has(portal.targetSceneId)) continue;
      seen.add(portal.targetSceneId); queue.push([...path, portal.targetSceneId]);
    }
  }
  return null;
}
