/**
 * Local reconnaissance on named project-original worlds. The closed campaign
 * mission IDs are engine adapters only; this journal owns every expedition.
 * A briefing, an elapsed timer or an orbital scan never completes a local site.
 */
import type { BiomeId, MissionDefinition, MissionId, MissionResult } from '../types';
import type { HuntAuthoredObjectiveV1, HuntAuthoredSceneV1, HuntAuthoredSpriteV1 } from './huntAuthoredObjectivesV1';
import { type HuntCustomBackdropVariantV1, type HuntCustomLevelV1, type HuntCustomMaterialThemeV1,
  type HuntTerrainPrimitiveV1 } from './huntCustomLevelV1';
import type { ClimbableKind, HazardKind, SurfaceMaterial, WorldBlueprint } from './worldBlueprints';
import { planetaryDestinationV1, type PlanetaryTerrainV1 } from './planetaryDestinationsV1';
import { isBoundedJsonValue, type JsonObject } from './activeHuntSave';
import type { PlanetarySurfaceConditionsV1 } from './planetaryOrbitV1';
import { planetarySceneCheckpointEnvelopeValidV1 } from './planetarySceneCheckpointV1';

export type PlanetaryExpeditionRouteIdV1 = 'low' | 'high';
export type PlanetaryExpeditionSiteRoleV1 = 'insertion' | 'camp' | 'evidence' | 'landmark' | 'return' | 'extraction';
export interface PlanetaryExpeditionSiteV1 { id: string; label: string; role: PlanetaryExpeditionSiteRoleV1 }
export interface PlanetaryExpeditionDefinitionV1 {
  bodyId: string; name: string; biome: BiomeId; hostMissionId: MissionId;
  region: { id: string; name: string };
  insertionSite: { id: string; label: string };
  routes: readonly { id: PlanetaryExpeditionRouteIdV1; label: string; description: string; risk: 1 | 2 | 3 }[];
  sites: readonly PlanetaryExpeditionSiteV1[];
  ecology: string; danger: string;
}
export interface PlanetaryExpeditionBodyStateV1 {
  bodyId: string;
  visitedRegionIds: string[];
  discoveredSiteIds: string[];
  campSiteIds: string[];
  completedRouteIds: PlanetaryExpeditionRouteIdV1[];
  visits: number; extractions: number;
  /** Observed local simulation time only. Never wall-clock or offline time. */
  environmentSeconds: number;
  lastOutcome: MissionResult['outcome'];
}
export interface PlanetaryExpeditionActiveV1 {
  runId: string; bodyId: string; regionId: string; routeId: PlanetaryExpeditionRouteIdV1; sequence: number;
  elapsedGameMsAtDeparture: number;
  surfaceConditionsAtDeparture: PlanetarySurfaceConditionsV1 | null;
  checkpoint: PlanetaryExpeditionCheckpointV1 | null;
}
export interface PlanetaryExpeditionCheckpointV1 { snapshot: JsonObject; retryCheckpoint: JsonObject | null; elapsed: number }
export interface PlanetaryExpeditionDepartureV1 {
  elapsedGameMsAtDeparture?: number;
  surfaceConditionsAtDeparture?: PlanetarySurfaceConditionsV1 | null;
}
export interface PlanetaryExpeditionConditionsV1 {
  lightLabel: string; windLabel: string; windMultiplier: number;
  hazardPhaseSeconds: number; hazardPeriodSeconds: number; hazardActiveSeconds: number;
  period: PlanetarySurfaceConditionsV1['period'] | 'reference';
}
export interface PlanetaryExpeditionsV1 {
  version: 1; ownerCreatedAt: string; nextSequence: number;
  bodies: Record<string, PlanetaryExpeditionBodyStateV1>;
  active: PlanetaryExpeditionActiveV1 | null;
  /** Bounded receipts complement monotonic run tokens; they never grant rewards. */
  settledRunIds: string[];
}
export type PlanetaryExpeditionChangeV1 =
  | { accepted: true; state: PlanetaryExpeditionsV1; message: string }
  | { accepted: false; state: PlanetaryExpeditionsV1 | null; message: string };

export const PLANETARY_EXPEDITION_RECEIPT_LIMIT_V1 = 64;
const MAX_SEQUENCE = 1_000_000;
const MAX_RUN_SECONDS = 24 * 60 * 60;
const MAX_ENVIRONMENT_SECONDS = 1_000_000_000;
const MAX_DEPARTURE_GAME_MS = 365.25 * 24 * 60 * 60 * 1_000 * 1_000;
const HOSTS: Readonly<Record<BiomeId, MissionId>> = {
  jungle: 'jungle-vey', ice: 'ice-cryostalker', volcano: 'volcano-bad-blood', swamp: 'swamp-hydra',
  desert: 'desert-sandmaw', ocean: 'ocean-leviathan', fungal: 'fungal-hivemind', ruins: 'ruins-ancient-guardian',
};
interface TerrainProfileV1 {
  material: SurfaceMaterial; ledge: HuntCustomMaterialThemeV1; backdrop: HuntCustomBackdropVariantV1;
  climb: ClimbableKind; hazard: HazardKind; danger: string; period: number; active: number;
  damage: number; movement: number; highY: number; gust: number;
}
/** Twelve traversal families share an engine, not a fictional species or hunt. */
const TERRAINS: Readonly<Record<PlanetaryTerrainV1, TerrainProfileV1>> = {
  canopy: { material: 'root', ledge: 'jungle-wood', backdrop: 'pillar-forest', climb: 'tree', hazard: 'deep-mud', danger: 'Racines humides en bas ; appuis élevés à rejoindre par les troncs.', period: 13, active: 5, damage: 0, movement: .65, highY: 354, gust: 18 },
  savanna: { material: 'soil', ledge: 'sandstone', backdrop: 'ash-plain', climb: 'rock-face', hazard: 'deep-mud', danger: 'Sol détrempé dans la dépression ; la corniche reste sèche.', period: 15, active: 6, damage: 0, movement: .58, highY: 438, gust: 23 },
  karst: { material: 'stone', ledge: 'wet-rock', backdrop: 'high-massif', climb: 'rock-face', hazard: 'flash-flood', danger: 'Crue annoncée dans le passage bas ; la corniche permet de la franchir.', period: 18, active: 5, damage: 5, movement: .55, highY: 398, gust: 13 },
  'ice-shelf': { material: 'snow', ledge: 'ice', backdrop: 'high-massif', climb: 'ice-wall', hazard: 'whiteout', danger: 'Rafales froides et neige aveuglante ; attendre l’accalmie ou gagner la crête.', period: 16, active: 5, damage: 3, movement: .65, highY: 382, gust: 36 },
  basalt: { material: 'basalt', ledge: 'ash-basalt', backdrop: 'ash-plain', climb: 'basalt-column', hazard: 'steam-vent', danger: 'Vapeur brûlante intermittente ; surveiller l’avertissement ou passer au-dessus.', period: 14, active: 4, damage: 7, movement: .8, highY: 366, gust: 21 },
  marsh: { material: 'mud', ledge: 'marsh-root', backdrop: 'pillar-forest', climb: 'vine', hazard: 'deep-mud', danger: 'Vase profonde et eau basse ; les racines hautes gardent des appuis secs.', period: 17, active: 7, damage: 0, movement: .48, highY: 414, gust: 8 },
  dunes: { material: 'sand', ledge: 'sandstone', backdrop: 'dune-sea', climb: 'rock-face', hazard: 'sand-collapse', danger: 'Sable meuble sous la corniche ; garder son élan ou prendre les dalles.', period: 16, active: 6, damage: 2, movement: .6, highY: 446, gust: 34 },
  tidal: { material: 'coral', ledge: 'wet-rock', backdrop: 'shore-cliffs', climb: 'rock-face', hazard: 'tidal-surge', danger: 'Marée dans l’estran ; la falaise donne un passage sec vers le repère.', period: 22, active: 7, damage: 4, movement: .6, highY: 390, gust: 26 },
  fungal: { material: 'mycelium', ledge: 'marsh-root', backdrop: 'pillar-forest', climb: 'vine', hazard: 'spore-cloud', danger: 'Spores intermittentes dans le creux ; la dalle haute est mieux ventilée.', period: 19, active: 6, damage: 4, movement: .75, highY: 374, gust: 9 },
  ruins: { material: 'ruin', ledge: 'carved-stone', backdrop: 'high-massif', climb: 'rock-face', hazard: 'sand-collapse', danger: 'Éboulis au pied des anciens piliers ; l’aqueduc porte une autre route.', period: 17, active: 5, damage: 3, movement: .7, highY: 406, gust: 17 },
  storm: { material: 'stone', ledge: 'storm-slate', backdrop: 'high-massif', climb: 'rock-face', hazard: 'electrical-surge', danger: 'Décharges annoncées au pied des dalles et vent latéral sur les hauteurs.', period: 15, active: 4, damage: 6, movement: .8, highY: 358, gust: 48 },
  industrial: { material: 'metal', ledge: 'reserve-metal', backdrop: 'shore-cliffs', climb: 'ladder', hazard: 'steam-vent', danger: 'Conduite résiduelle de vapeur ; la passerelle de maintenance la contourne.', period: 13, active: 4, damage: 6, movement: .85, highY: 422, gust: 7 },
};

const stableHash = (value: string): number => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  return hash >>> 0;
};
const routeIdValid = (value: unknown): value is PlanetaryExpeditionRouteIdV1 => value === 'low' || value === 'high';
const siteKey = (bodyId: string, suffix: string): string => `${bodyId}-region-1-${suffix}`;
const LIGHT_PALETTES = {
  day: { sky: '#8faeaa', far: '#536f69', near: '#344e46', accent: '#a9ceac' },
  twilight: { sky: '#655b75', far: '#484157', near: '#2b3340', accent: '#cba17a' },
  night: { sky: '#172936', far: '#243748', near: '#172631', accent: '#86a9b5' },
} as const;

/** Illumination comes from the same pure orbital diagnostics shown by the
 * chart. Its modest wind modifier is an explicit game rule, not meteorology. */
export function planetaryExpeditionConditionsV1(bodyId: unknown, elapsedGameMsAtDeparture = 0,
  priorBody?: PlanetaryExpeditionBodyStateV1 | null, surfaceConditions?: PlanetarySurfaceConditionsV1 | null): PlanetaryExpeditionConditionsV1 | null {
  const destination = planetaryDestinationV1(bodyId);
  if (!destination?.surface || destination.access !== 'survey-expedition' || !finite(elapsedGameMsAtDeparture, 0, MAX_DEPARTURE_GAME_MS) ||
    priorBody && !readBodyState(priorBody, destination.bodyId) || surfaceConditions != null && !readSurfaceConditions(surfaceConditions)) return null;
  const terrain = TERRAINS[destination.surface.terrain], seed = stableHash(destination.bodyId);
  const windMultiplier = surfaceConditions ? .7 + .3 * surfaceConditions.exposureFactor : 1;
  return {
    lightLabel: surfaceConditions ? { day: 'Lumière du jour', twilight: 'Crépuscule', night: 'Nuit locale' }[surfaceConditions.period] : 'Éclairage de référence',
    windLabel: `Rafales locales : ${Math.round(terrain.gust * windMultiplier)} unités de traversée`, windMultiplier,
    hazardPhaseSeconds: ((seed % terrain.period) + (priorBody?.environmentSeconds ?? 0) + elapsedGameMsAtDeparture / 1_000) % terrain.period,
    hazardPeriodSeconds: terrain.period, hazardActiveSeconds: terrain.active, period: surfaceConditions?.period ?? 'reference',
  };
}

export function planetaryExpeditionHostV1(bodyId: unknown): MissionId | null {
  const destination = planetaryDestinationV1(bodyId);
  return destination?.access === 'survey-expedition' && destination.surface ? HOSTS[destination.biome] : null;
}
export function planetaryExpeditionDefinitionV1(bodyId: unknown): PlanetaryExpeditionDefinitionV1 | null {
  const destination = planetaryDestinationV1(bodyId);
  if (!destination || destination.access !== 'survey-expedition' || !destination.surface || destination.bodyType !== 'planet') return null;
  const profile = destination.surface;
  const sites: PlanetaryExpeditionSiteV1[] = [
    { id: siteKey(destination.bodyId, 'insertion'), label: profile.landing, role: 'insertion' },
    { id: siteKey(destination.bodyId, 'camp'), label: 'Abri du relevé', role: 'camp' },
    { id: siteKey(destination.bodyId, 'low-evidence'), label: `${profile.evidence} — voie basse`, role: 'evidence' },
    { id: siteKey(destination.bodyId, 'high-evidence'), label: `${profile.evidence} — voie haute`, role: 'evidence' },
    { id: siteKey(destination.bodyId, 'landmark'), label: profile.landmark, role: 'landmark' },
    { id: siteKey(destination.bodyId, 'return'), label: 'Balise de retour de l’abri', role: 'return' },
    { id: siteKey(destination.bodyId, 'extraction'), label: 'Navette de retour', role: 'extraction' },
  ];
  return {
    bodyId: destination.bodyId, name: destination.name, biome: destination.biome, hostMissionId: HOSTS[destination.biome],
    region: { id: `${destination.bodyId}-region-1`, name: profile.region },
    insertionSite: { id: sites[0].id, label: profile.landing },
    routes: [
      { id: 'low', label: profile.lowRoute, description: 'Relever l’indice au sol, lire le cycle du danger, puis rejoindre le repère et revenir.', risk: 2 },
      { id: 'high', label: profile.highRoute, description: 'Grimper jusqu’à l’indice haut, emprunter les appuis au-dessus du passage, puis revenir.', risk: 2 },
    ],
    sites, ecology: profile.ecology, danger: TERRAINS[profile.terrain].danger,
  };
}

/** Geometry identity is a function of bodyId alone. Route selection changes
 * the evidence to visit, not the world seed. Local time shifts cycles only. */
export function buildPlanetaryExpeditionLevelV1(bodyId: unknown, routeId: unknown,
  priorBody?: PlanetaryExpeditionBodyStateV1 | null, elapsedGameMsAtDeparture = 0,
  surfaceConditions?: PlanetarySurfaceConditionsV1 | null): HuntCustomLevelV1 | null {
  const definition = planetaryExpeditionDefinitionV1(bodyId);
  const destination = planetaryDestinationV1(bodyId);
  if (!definition || !destination?.surface || !routeIdValid(routeId) || !finite(elapsedGameMsAtDeparture, 0, MAX_DEPARTURE_GAME_MS)) return null;
  if (priorBody && !readBodyState(priorBody, definition.bodyId)) return null;
  const conditions = planetaryExpeditionConditionsV1(bodyId, elapsedGameMsAtDeparture, priorBody, surfaceConditions);
  if (!conditions) return null;
  const profile = destination.surface, terrain = TERRAINS[profile.terrain];
  const seed = stableHash(definition.bodyId), offset = (seed % 5) * 32;
  const width = 4_160 + offset, highY = terrain.highY;
  const prefix = `exp-${definition.bodyId}`;
  const evidenceX = 1_830 + offset, landmarkX = 3_260 + offset;
  const phase = conditions.hazardPhaseSeconds;
  const preparedCamp = priorBody?.campSiteIds.includes(siteKey(definition.bodyId, 'camp')) ?? false;
  const primitives: HuntTerrainPrimitiveV1[] = [];
  const zone = { id: `${prefix}-terrain-bed`, x: 2_280 + offset, width: 280 };
  if (profile.terrain === 'marsh') primitives.push({ ...zone, kind: 'mud-depth-floor', depth: .55 });
  if (profile.terrain === 'dunes') primitives.push({ ...zone, kind: 'sinking-sand', sinkPerSecond: 18, maxSink: 22, damagePerSecond: 0 });
  if (profile.terrain === 'tidal') primitives.push({ ...zone, kind: 'tide-pool', depth: 32 });
  if (profile.terrain === 'canopy' || profile.terrain === 'storm') primitives.push({
    ...zone, kind: 'wind-gust-zone', force: (profile.terrain === 'storm' ? -95 : 45) * conditions.windMultiplier,
    cycle: { periodSeconds: terrain.period, activeSeconds: terrain.active, phase },
  });
  const world: WorldBlueprint = {
    missionId: definition.hostMissionId, biome: definition.biome, width, height: 720, floorY: 624,
    spawn: { x: 160, y: 624 }, extraction: { x: 610, y: 624 },
    // The host shape is mandatory even with no authored boss. Nothing spawns here.
    bossArena: { x: 3_300 + offset, y: 300, width: 760, height: 324 },
    wind: { seed, baseX: 0, baseY: 0, gustStrength: terrain.gust * conditions.windMultiplier, gustPeriodSeconds: terrain.period, verticalTurbulence: 0 },
    platforms: [
      { id: `${prefix}-lower-step`, x: 1_310 + offset, y: 520, width: 280, height: 24, material: terrain.material, routeId: 'ruin-highline', collision: 'one-way', noiseMultiplier: 1, trackPersistence: .8 },
      { id: `${prefix}-evidence-ledge`, x: 1_620 + offset, y: highY, width: 560, height: 26, material: terrain.material, routeId: 'ruin-highline', collision: 'one-way', noiseMultiplier: .8, trackPersistence: .8 },
      { id: `${prefix}-crossing-ledge`, x: 2_130 + offset, y: highY, width: 660, height: 28, material: terrain.material, routeId: 'ruin-highline', collision: 'one-way', noiseMultiplier: .8, trackPersistence: .8 },
      { id: `${prefix}-far-step`, x: 2_800 + offset, y: 520, width: 250, height: 24, material: terrain.material, routeId: 'ruin-highline', collision: 'one-way', noiseMultiplier: 1, trackPersistence: .7 },
    ],
    climbables: [
      { id: `${prefix}-ascent`, x: 1_640 + offset, y: highY, width: 72, height: 624 - highY, kind: terrain.climb, routeId: 'ruin-highline', climbSpeedMultiplier: .95, staminaPerSecond: 2, dismounts: [{ x: 1_730 + offset, y: highY }, { x: 1_592 + offset, y: 624 }] },
      { id: `${prefix}-descent`, x: 2_610 + offset, y: highY, width: 72, height: 624 - highY, kind: terrain.climb, routeId: 'ruin-highline', climbSpeedMultiplier: .95, staminaPerSecond: 2, dismounts: [{ x: 2_700 + offset, y: highY }, { x: 2_720 + offset, y: 624 }] },
    ],
    hazards: [{ id: `${prefix}-local-hazard`, x: zone.x, y: 548, width: zone.width, height: 76,
      kind: terrain.hazard, routeId: 'ground', damagePerSecond: terrain.damage, movementMultiplier: terrain.movement,
      noisePerSecond: 8, trackMultiplier: .5, revealsCloak: false, telegraphSeconds: 2.5,
      cycle: { periodSeconds: terrain.period, activeSeconds: terrain.active, phaseSeconds: phase } }],
    covers: [{ id: `${prefix}-camp-shelter`, x: 900, y: 476, width: 112, height: 148,
      routeId: 'ground', protection: .8, approach: 'either', destructible: false }],
    surfaces: [{ id: `${prefix}-ground`, x: 0, y: 600, width, height: 24,
      material: terrain.material, footprintPersistenceSeconds: 35, scentRetention: .5,
      movementMultiplier: 1, baseNoise: 8, mudDepth: 0 }],
    routes: [
      { id: 'ground', label: profile.lowRoute, startX: 160, endX: landmarkX + 80,
        waypointIds: [`${prefix}-camp-shelter`, `${prefix}-local-hazard`], requirements: ['timed-hazard'], advantages: ['tracking'], risk: 2 },
      { id: 'ruin-highline', label: profile.highRoute, startX: 1_310 + offset, endX: 3_050 + offset,
        waypointIds: [`${prefix}-ascent`, `${prefix}-evidence-ledge`, `${prefix}-crossing-ledge`, `${prefix}-descent`], requirements: ['climb'], advantages: ['high-ground'], risk: 2 },
    ], trapSockets: [],
  };
  const objective = (suffix: string, action: HuntAuthoredObjectiveV1['action'], label: string,
    instruction: string, requires: string[], x: number, y: number, response: string, holdSeconds?: number): HuntAuthoredObjectiveV1 => ({
    id: `${prefix}-${routeId}-${suffix}`, action, label, instruction,
    requires: requires.map(value => `${prefix}-${routeId}-${value}`), targetActorIds: [],
    sites: [{ id: siteKey(definition.bodyId, suffix === 'evidence' ? `${routeId}-evidence` : suffix),
      x, y, radius: 76, label, response, ...(holdSeconds === undefined ? {} : { holdSeconds }) }],
  });
  const propSprite = (x: number, y: number, width: number, height: number, contactY: number): HuntAuthoredSpriteV1 => ({
    src: '/game/planetary-v1/expedition-props-atlas.png', width: 2172, height: 724, facing: 1,
    bounds: { x, y, width, height }, pivot: { x: x + width / 2, y: contactY },
  });
  const scene: HuntAuthoredSceneV1 = {
    missionKey: `${prefix}-${routeId}`, actors: [], extractionMode: 'ship',
    props: [
      { id: `${prefix}-beacon-prop`, label: 'Balise de retour', x: 790, y: 624, width: 84, height: 110,
        sprite: propSprite(100, 175, 360, 470, 633), siteId: siteKey(definition.bodyId, 'return') },
      { id: `${prefix}-shelter-prop`, label: 'Abri repliable du relevé', x: 910, y: 624, width: 258, height: 135,
        sprite: propSprite(530, 330, 610, 320, 631), siteId: siteKey(definition.bodyId, 'camp'), behindActors: true },
      { id: `${prefix}-crate-prop`, label: 'Caisse étanche du relevé', x: 1_090, y: 624, width: 102, height: 74,
        sprite: propSprite(1200, 370, 385, 280, 635), behindActors: true },
      { id: `${prefix}-scanner-prop`, label: 'Scanner de terrain', x: evidenceX, y: routeId === 'high' ? highY : 624, width: 64, height: 76,
        sprite: propSprite(1740, 265, 330, 390, 636), siteId: siteKey(definition.bodyId, `${routeId}-evidence`) },
    ],
    objectives: [
      objective('insertion', 'reach', profile.landing, 'Rejoindre le repère d’insertion au sol.', [], 360, 624, 'Point d’insertion réellement rejoint.'),
      objective('camp', 'hold', 'Préparer l’abri du relevé', `Rester immobile ${preparedCamp ? 2 : 4} secondes dans l’abri, sur un appui stable.`, ['insertion'], 790, 624,
        preparedCamp ? 'L’abri connu a été vérifié sur place.' : 'L’abri est repéré pour les retours suivants.', preparedCamp ? 2 : 4),
      objective('evidence', 'scan', profile.evidence, `Observer l’indice de la ${routeId === 'high' ? 'voie haute après l’ascension' : 'voie basse au sol'} avec le masque.`, ['camp'], evidenceX, routeId === 'high' ? highY : 624, profile.evidence),
      objective('landmark', 'scan', profile.landmark, 'Rejoindre le repère à l’est et relever son environnement.', ['evidence'], landmarkX, 624, profile.ecology),
      objective('return', 'interact', 'Revenir à la balise de l’abri', 'Revenir physiquement vers l’ouest et activer la balise de retour.', ['landmark'], 790, 624, 'Liaison locale établie. Rejoindre la navette à l’ouest.'),
    ], extractionObjectiveId: `${prefix}-${routeId}-extraction`,
  };
  return { id: `${prefix}-${routeId}`, world, authoredScene: scene,
    backdrop: { variant: terrain.backdrop, ...(surfaceConditions ? { palette: LIGHT_PALETTES[surfaceConditions.period] } : {}) },
    materials: { ledge: terrain.ledge, ground: terrain.ledge, cover: terrain.ledge },
    ...(primitives.length ? { terrain: { primitives } } : {}) };
}

/** A host adapter only. The caller must settle exclusively through this
 * expedition ledger, never applyMissionResult or historical hunt progression. */
export function planetaryExpeditionMissionV1(bodyId: unknown, routeId: unknown, baseMission: MissionDefinition,
  priorBody?: PlanetaryExpeditionBodyStateV1 | null, elapsedGameMsAtDeparture = 0,
  surfaceConditions?: PlanetarySurfaceConditionsV1 | null): MissionDefinition | null {
  const definition = planetaryExpeditionDefinitionV1(bodyId);
  const level = buildPlanetaryExpeditionLevelV1(bodyId, routeId, priorBody, elapsedGameMsAtDeparture, surfaceConditions);
  if (!definition || !level?.authoredScene || baseMission.id !== definition.hostMissionId) return null;
  const scene = level.authoredScene;
  return { ...baseMission, title: `Reconnaissance — ${definition.name}`, subtitle: definition.region.name,
    planetName: definition.name, targetName: 'Relevés locaux', targetKind: 'beast',
    briefing: `Débarquer à ${definition.insertionSite.label}, préparer un abri, observer les deux repères puis revenir à la navette. ${definition.danger}`,
    debrief: { success: 'Les observations réellement recueillies sont rapportées au vaisseau.',
      failureHint: 'Les relevés observés restent au journal. Une nouvelle sortie repart de l’insertion.', nextLead: null },
    presentation: undefined, threatLevel: 1, prerequisiteMissionId: null, parTimeSeconds: 480,
    baseRewards: { honor: 0, clanMarks: 0 }, honorRules: [], enemyWaves: [], codexUnlockIds: [],
    objectives: [...scene.objectives.map(objective => ({ id: objective.id, label: objective.label,
      description: objective.instruction, kind: objective.action === 'scan' ? 'scan' as const : 'recover' as const,
      required: true, targetCount: 1, honorBonus: 0 })),
    { id: scene.extractionObjectiveId, label: 'Embarquer dans la navette', description: 'Rejoindre la navette après le relevé et le retour à l’abri.',
      kind: 'extract', required: true, targetCount: 1, honorBonus: 0 }],
    boss: { ...baseMission.boss, name: 'Aucun adversaire désigné', title: 'Relevé de terrain' },
    trophy: { ...baseMission.trophy, id: `${level.id}-no-trophy`, name: 'Aucun trophée de reconnaissance', targetName: 'Aucun adversaire désigné',
      description: 'Cette sortie produit un relevé de terrain, sans trophée ni progression de chasse.' },
  };
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const ownerValid = (value: unknown): value is string => typeof value === 'string' && value.trim() === value && value.length > 0 && value.length <= 160;
const finite = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const integer = (value: unknown, min: number, max: number): value is number => finite(value, min, max) && Number.isSafeInteger(value);
const onlyKeys = (value: Record<string, unknown>, keys: readonly string[]): boolean => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const stringsIn = (value: unknown, allowed: readonly string[]): value is string[] => Array.isArray(value) && value.length <= allowed.length &&
  new Set(value).size === value.length && value.every(item => typeof item === 'string' && allowed.includes(item));
const runToken = (owner: string, sequence: number, bodyId: string, routeId: PlanetaryExpeditionRouteIdV1): string =>
  `px-${stableHash(owner).toString(36)}-${sequence}-${bodyId}-${routeId}`;

/** Preserve the actual departure sample. The orbital calculator owns these
 * values; accepting an archive neither advances the clock nor simulates weather. */
export function readPlanetarySurfaceConditionsV1(raw: unknown): PlanetarySurfaceConditionsV1 | null {
  if (!isBoundedJsonValue(raw) || !record(raw) || !onlyKeys(raw, ['localSolarPhase', 'seasonPhase', 'solarDeclinationDegrees',
    'solarAltitudeDegrees', 'daylightFraction', 'illumination', 'period', 'exposureFactor']) ||
    !finite(raw.localSolarPhase, 0, 1) || !finite(raw.seasonPhase, 0, 1) ||
    !finite(raw.solarDeclinationDegrees, -45, 45) || !finite(raw.solarAltitudeDegrees, -90, 90) ||
    !finite(raw.daylightFraction, 0, 1) || !finite(raw.illumination, 0, 1) || !finite(raw.exposureFactor, .25, 1) ||
    raw.period !== (raw.solarAltitudeDegrees > 6 ? 'day' : raw.solarAltitudeDegrees >= -6 ? 'twilight' : 'night') ||
    Math.abs(raw.exposureFactor - (.25 + .75 * raw.illumination)) > 1e-10) return null;
  return { localSolarPhase: raw.localSolarPhase, seasonPhase: raw.seasonPhase, solarDeclinationDegrees: raw.solarDeclinationDegrees,
    solarAltitudeDegrees: raw.solarAltitudeDegrees, daylightFraction: raw.daylightFraction, illumination: raw.illumination,
    period: raw.period as PlanetarySurfaceConditionsV1['period'], exposureFactor: raw.exposureFactor };
}
const readSurfaceConditions = readPlanetarySurfaceConditionsV1;

function readCheckpoint(raw: unknown, active: PlanetaryExpeditionActiveV1, before?: PlanetaryExpeditionBodyStateV1): PlanetaryExpeditionCheckpointV1 | null {
  const level = buildPlanetaryExpeditionLevelV1(active.bodyId, active.routeId, before,
    active.elapsedGameMsAtDeparture, active.surfaceConditionsAtDeparture);
  if (!level || !isBoundedJsonValue(raw) || !record(raw) || !onlyKeys(raw, ['snapshot', 'retryCheckpoint', 'elapsed']) ||
    raw.retryCheckpoint !== null || !finite(raw.elapsed, 0, MAX_RUN_SECONDS) ||
    !planetarySceneCheckpointEnvelopeValidV1(raw.snapshot, active, level) ||
    (raw.snapshot.checkpoint as JsonObject).elapsed !== raw.elapsed) return null;
  return { snapshot: structuredClone(raw.snapshot), retryCheckpoint: null, elapsed: raw.elapsed };
}

function receiptSequence(receipt: unknown, owner: string, nextSequence: number): number | null {
  if (typeof receipt !== 'string' || receipt.length > 128) return null;
  const parts = /^px-([a-z0-9]+)-([1-9][0-9]*)-(planet-[a-z0-9-]+)-(low|high)$/.exec(receipt);
  if (!parts) return null;
  const sequence = Number(parts[2]), definition = planetaryExpeditionDefinitionV1(parts[3]);
  return definition && integer(sequence, 1, nextSequence - 1) &&
    receipt === runToken(owner, sequence, definition.bodyId, parts[4] as PlanetaryExpeditionRouteIdV1) ? sequence : null;
}
const emptyBody = (bodyId: string): PlanetaryExpeditionBodyStateV1 => ({ bodyId, visitedRegionIds: [], discoveredSiteIds: [], campSiteIds: [],
  completedRouteIds: [], visits: 0, extractions: 0, environmentSeconds: 0, lastOutcome: 'abandoned' });
function readBodyState(raw: unknown, bodyId: string): PlanetaryExpeditionBodyStateV1 | null {
  const definition = planetaryExpeditionDefinitionV1(bodyId);
  if (!definition || !record(raw) || !onlyKeys(raw, ['bodyId', 'visitedRegionIds', 'discoveredSiteIds', 'campSiteIds',
    'completedRouteIds', 'visits', 'extractions', 'environmentSeconds', 'lastOutcome']) || raw.bodyId !== bodyId ||
    !stringsIn(raw.visitedRegionIds, [definition.region.id]) || !stringsIn(raw.discoveredSiteIds, definition.sites.map(site => site.id)) ||
    !stringsIn(raw.campSiteIds, [siteKey(bodyId, 'camp')]) || !stringsIn(raw.completedRouteIds, ['low', 'high']) ||
    !integer(raw.visits, 0, MAX_SEQUENCE) || !integer(raw.extractions, 0, raw.visits) ||
    !finite(raw.environmentSeconds, 0, MAX_ENVIRONMENT_SECONDS) || !['success', 'failed', 'abandoned'].includes(raw.lastOutcome as string)) return null;
  if ((raw.discoveredSiteIds.length > 0 || raw.campSiteIds.length > 0 || raw.completedRouteIds.length > 0) && raw.visitedRegionIds.length === 0) return null;
  const discoveredSiteIds = raw.discoveredSiteIds;
  if (raw.campSiteIds.some(site => !discoveredSiteIds.includes(site)) ||
    raw.completedRouteIds.some(route => !discoveredSiteIds.includes(siteKey(bodyId, `${route}-evidence`)) || !discoveredSiteIds.includes(siteKey(bodyId, 'landmark'))) ||
    raw.extractions > 0 && !discoveredSiteIds.includes(siteKey(bodyId, 'extraction'))) return null;
  return { bodyId, visitedRegionIds: [...raw.visitedRegionIds], discoveredSiteIds: [...raw.discoveredSiteIds], campSiteIds: [...raw.campSiteIds],
    completedRouteIds: [...raw.completedRouteIds] as PlanetaryExpeditionRouteIdV1[], visits: raw.visits, extractions: raw.extractions,
    environmentSeconds: raw.environmentSeconds, lastOutcome: raw.lastOutcome as MissionResult['outcome'] };
}

export function emptyPlanetaryExpeditionsV1(ownerCreatedAt: string): PlanetaryExpeditionsV1 {
  if (!ownerValid(ownerCreatedAt)) throw new RangeError('Identité de sauvegarde invalide pour le journal planétaire.');
  return { version: 1, ownerCreatedAt, nextSequence: 1, bodies: {}, active: null, settledRunIds: [] };
}

/** Missing old extensions migrate additively. A malformed, future or foreign
 * extension is rejected, never silently replaced by zero progress. */
export function normalizePlanetaryExpeditionsV1(raw: unknown, ownerCreatedAt: string): PlanetaryExpeditionsV1 | null {
  if (!ownerValid(ownerCreatedAt)) return null;
  if (raw === undefined) return emptyPlanetaryExpeditionsV1(ownerCreatedAt);
  if (!isBoundedJsonValue(raw) || !record(raw) || !onlyKeys(raw, ['version', 'ownerCreatedAt', 'nextSequence', 'bodies', 'active', 'settledRunIds']) || raw.version !== 1 ||
    raw.ownerCreatedAt !== ownerCreatedAt || !integer(raw.nextSequence, 1, MAX_SEQUENCE) || !record(raw.bodies) ||
    Object.keys(raw.bodies).length > 40 || !Array.isArray(raw.settledRunIds) || raw.settledRunIds.length > PLANETARY_EXPEDITION_RECEIPT_LIMIT_V1 ||
    new Set(raw.settledRunIds).size !== raw.settledRunIds.length) return null;
  const settledSequences = raw.settledRunIds.map(id => receiptSequence(id, ownerCreatedAt, raw.nextSequence as number));
  if (settledSequences.some(sequence => sequence === null) || new Set(settledSequences).size !== settledSequences.length) return null;
  const bodies: Record<string, PlanetaryExpeditionBodyStateV1> = {};
  for (const [bodyId, value] of Object.entries(raw.bodies)) {
    const body = readBodyState(value, bodyId);
    if (!body) return null;
    bodies[bodyId] = body;
  }
  let active: PlanetaryExpeditionActiveV1 | null = null;
  if (raw.active !== null) {
    const value = raw.active;
    const legacy = record(value) && onlyKeys(value, ['runId', 'bodyId', 'regionId', 'routeId', 'sequence']);
    if (!record(value) || !legacy && !onlyKeys(value, ['runId', 'bodyId', 'regionId', 'routeId', 'sequence',
      'elapsedGameMsAtDeparture', 'surfaceConditionsAtDeparture', 'checkpoint']) ||
      typeof value.bodyId !== 'string' || !routeIdValid(value.routeId) || !integer(value.sequence, 1, raw.nextSequence - 1)) return null;
    const definition = planetaryExpeditionDefinitionV1(value.bodyId);
    if (!definition || value.regionId !== definition.region.id || value.sequence !== raw.nextSequence - 1 ||
      value.runId !== runToken(ownerCreatedAt, value.sequence, definition.bodyId, value.routeId) || raw.settledRunIds.includes(value.runId)) return null;
    const elapsedGameMsAtDeparture = legacy ? 0 : value.elapsedGameMsAtDeparture;
    const conditions = legacy || value.surfaceConditionsAtDeparture === null ? null : readSurfaceConditions(value.surfaceConditionsAtDeparture);
    if (!finite(elapsedGameMsAtDeparture, 0, MAX_DEPARTURE_GAME_MS) ||
      !legacy && value.surfaceConditionsAtDeparture !== null && !conditions) return null;
    active = { runId: value.runId as string, bodyId: definition.bodyId, regionId: definition.region.id, routeId: value.routeId, sequence: value.sequence,
      elapsedGameMsAtDeparture, surfaceConditionsAtDeparture: conditions, checkpoint: null };
    if (!legacy && value.checkpoint !== null) {
      const checkpoint = readCheckpoint(value.checkpoint, active, bodies[active.bodyId]);
      if (!checkpoint) return null;
      active.checkpoint = checkpoint;
    }
  }
  return { version: 1, ownerCreatedAt, nextSequence: raw.nextSequence, bodies, active, settledRunIds: [...raw.settledRunIds] as string[] };
}

export function beginPlanetaryExpeditionV1(previous: unknown, ownerCreatedAt: string, bodyId: unknown,
  routeId: unknown, runId?: string, departure: PlanetaryExpeditionDepartureV1 = {}): PlanetaryExpeditionChangeV1 {
  const state = normalizePlanetaryExpeditionsV1(previous, ownerCreatedAt);
  const reject = (message: string): PlanetaryExpeditionChangeV1 => ({ accepted: false, state, message });
  const definition = planetaryExpeditionDefinitionV1(bodyId);
  if (!state) return reject('Le journal de reconnaissance ne correspond pas à cette sauvegarde.');
  if (!definition || !routeIdValid(routeId)) return reject('Ce corps ne possède pas ce site de reconnaissance.');
  if (state.active) return state.active.bodyId === definition.bodyId && state.active.routeId === routeId && (runId === undefined || runId === state.active.runId)
    ? { accepted: true, state, message: state.active.checkpoint
      ? 'La même sortie reprend à sa position et à ses relevés sauvegardés.' : 'La même sortie reprend à son point d’insertion ; le relief reste identique.' }
    : reject('Une reconnaissance possède déjà le retour en attente.');
  if (!isBoundedJsonValue(departure) || !record(departure) || Object.keys(departure).some(key =>
    !['elapsedGameMsAtDeparture', 'surfaceConditionsAtDeparture'].includes(key))) return reject('Les conditions de départ sont invalides.');
  const elapsedGameMsAtDeparture = departure.elapsedGameMsAtDeparture ?? 0;
  const surfaceConditionsAtDeparture = departure.surfaceConditionsAtDeparture == null ? null : readSurfaceConditions(departure.surfaceConditionsAtDeparture);
  if (!finite(elapsedGameMsAtDeparture, 0, MAX_DEPARTURE_GAME_MS) ||
    departure.surfaceConditionsAtDeparture != null && !surfaceConditionsAtDeparture) return reject('Les conditions de départ sont invalides.');
  if (state.nextSequence >= MAX_SEQUENCE) return reject('Le journal a atteint sa limite de sorties.');
  const token = runToken(ownerCreatedAt, state.nextSequence, definition.bodyId, routeId);
  if (runId !== undefined && runId !== token) return reject('Le jeton de sortie ne correspond pas à la prochaine reconnaissance.');
  return { accepted: true, state: { ...state, nextSequence: state.nextSequence + 1,
    active: { runId: token, bodyId: definition.bodyId, regionId: definition.region.id, routeId, sequence: state.nextSequence,
      elapsedGameMsAtDeparture, surfaceConditionsAtDeparture, checkpoint: null } },
  message: `Insertion préparée : ${definition.name}, ${definition.region.name}.` };
}

/** The owner must persist the accepted state before confirming this write to
 * HuntCanvas. Rejected, stale and foreign checkpoints leave the prior journal
 * intact. Snapshotting never records a successful return or a reward. */
export function checkpointPlanetaryExpeditionV1(previous: unknown, ownerCreatedAt: string, runId: unknown,
  payload: unknown): PlanetaryExpeditionChangeV1 {
  const state = normalizePlanetaryExpeditionsV1(previous, ownerCreatedAt);
  const reject = (message: string): PlanetaryExpeditionChangeV1 => ({ accepted: false, state, message });
  if (!state?.active || state.active.runId !== runId) return reject('Le point de reprise ne correspond pas à la sortie active.');
  const active = state.active, checkpoint = readCheckpoint(payload, active, state.bodies[active.bodyId]);
  if (!checkpoint || active.checkpoint && checkpoint.elapsed < active.checkpoint.elapsed)
    return reject('Le point de reprise est incompatible ou plus ancien que la dernière position enregistrée.');
  const priorPoint = active.checkpoint?.snapshot.checkpoint as JsonObject | undefined;
  const nextPoint = checkpoint.snapshot.checkpoint as JsonObject;
  if (priorPoint && (priorPoint.completedObjectives as string[]).some(id => !(nextPoint.completedObjectives as string[]).includes(id)))
    return reject('Un point de reprise ne peut pas effacer un relevé déjà enregistré.');
  return { accepted: true, state: { ...state, active: { ...active, checkpoint } }, message: 'Position, état du chasseur et relevés enregistrés.' };
}

/** Accepts only actual authored objective IDs from this active run. The caller
 * still owns provenance of the live HuntCanvas callback; this is not a network
 * authority. No field in a MissionResult can award honor, loot or a hunt here. */
export function settlePlanetaryExpeditionV1(previous: unknown, ownerCreatedAt: string, runId: unknown,
  result: MissionResult): PlanetaryExpeditionChangeV1 {
  const state = normalizePlanetaryExpeditionsV1(previous, ownerCreatedAt);
  const reject = (message: string): PlanetaryExpeditionChangeV1 => ({ accepted: false, state, message });
  if (!state || !state.active || state.active.runId !== runId || state.settledRunIds.includes(runId as string))
    return reject('Le retour ne correspond pas à une reconnaissance active, ou a déjà été reçu.');
  const active = state.active, before = state.bodies[active.bodyId] ?? emptyBody(active.bodyId);
  const level = buildPlanetaryExpeditionLevelV1(active.bodyId, active.routeId, before,
    active.elapsedGameMsAtDeparture, active.surfaceConditionsAtDeparture);
  if (!level?.authoredScene || !result || result.missionId !== level.world.missionId ||
    !['success', 'failed', 'abandoned'].includes(result.outcome) || !finite(result.elapsedSeconds, 0, MAX_RUN_SECONDS))
    return reject('Le résultat de terrain est absent ou incompatible avec cette sortie.');
  const scene = level.authoredScene;
  const allowed = [...scene.objectives.map(objective => objective.id), scene.extractionObjectiveId];
  if (!stringsIn(result.completedObjectiveIds, allowed)) return reject('Le résultat contient des objectifs étrangers à cette reconnaissance.');
  const completed = new Set(result.completedObjectiveIds);
  const savedPoint = active.checkpoint?.snapshot.checkpoint as JsonObject | undefined;
  if (active.checkpoint && (result.elapsedSeconds < active.checkpoint.elapsed ||
    (savedPoint!.completedObjectives as string[]).some(id => !completed.has(id))))
    return reject('Le retour ne peut pas précéder la dernière position ou effacer ses relevés.');
  for (const objective of scene.objectives) if (completed.has(objective.id) && !objective.requires.every(id => completed.has(id)))
    return reject('Un relevé ne possède pas les observations préalables requises.');
  const allObserved = scene.objectives.every(objective => completed.has(objective.id));
  const extracted = completed.has(scene.extractionObjectiveId);
  if (extracted && (!allObserved || result.outcome !== 'success') || result.outcome === 'success' && !extracted)
    return reject('Le retour exige les relevés sur place, la balise et l’embarquement réel.');
  const campObjective = scene.objectives.find(objective => objective.action === 'hold')!;
  if (completed.has(campObjective.id) && result.elapsedSeconds < (campObjective.sites[0].holdSeconds ?? 4))
    return reject('La préparation de l’abri ne peut pas précéder son temps réellement observé.');
  const discovered = new Set(before.discoveredSiteIds);
  for (const objective of scene.objectives) if (completed.has(objective.id)) for (const site of objective.sites) discovered.add(site.id);
  if (extracted) discovered.add(siteKey(active.bodyId, 'extraction'));
  const visited = completed.has(scene.objectives[0].id) ? [active.regionId] : [...before.visitedRegionIds];
  const camp = discovered.has(siteKey(active.bodyId, 'camp')) ? [siteKey(active.bodyId, 'camp')] : [];
  const routes = new Set(before.completedRouteIds);
  if (completed.has(scene.objectives[2].id) && completed.has(scene.objectives[3].id)) routes.add(active.routeId);
  const body: PlanetaryExpeditionBodyStateV1 = { ...before, visitedRegionIds: visited, discoveredSiteIds: [...discovered], campSiteIds: camp,
    completedRouteIds: [...routes], visits: Math.min(MAX_SEQUENCE, before.visits + 1), extractions: before.extractions + (extracted ? 1 : 0),
    environmentSeconds: Math.min(MAX_ENVIRONMENT_SECONDS, before.environmentSeconds + result.elapsedSeconds), lastOutcome: result.outcome };
  return { accepted: true, state: { ...state, bodies: { ...state.bodies, [active.bodyId]: body }, active: null,
    settledRunIds: [...state.settledRunIds, active.runId].slice(-PLANETARY_EXPEDITION_RECEIPT_LIMIT_V1) },
  message: extracted ? 'Retour physique enregistré. Les relevés rejoignent le journal planétaire.' : 'Sortie close. Seules les observations réellement faites sont conservées.' };
}
