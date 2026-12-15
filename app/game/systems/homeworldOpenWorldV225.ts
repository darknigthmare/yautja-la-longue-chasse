import { canopyPassiveTravelV263, stepCanopyGroundV263 } from './homeworldCanopyGroundV263';
import { CANOPY_FLIGHT_FLAG_V262, createCanopyFlightV262, canopyAirborneV262, canopyGroundClearanceV262, stepCanopyFlightV262, type CanopyFlightStateV262 } from './homeworldCanopyFlightV262';
import { COMPANION_RESUME_FLAG_V251, resumeCompanionMotionV251 } from './homeworldCompanionResumeV251';
import { CANOPY_CARRY_FLAG_V262, createCanopyCarryV262, cloneCanopyCarryV262, canopyIsCarriedV262, canopyCarryClearanceV262, stepCanopyCarryV262,
  type CanopyCarryStateV262 } from './homeworldCanopyCarryV262';
/**
 * V225 · Traversée du monde natal en monde ouvert (véhicules, montures, chiens et recrues).
 *
 * Source : docs/campagne/BIBLE_DE_CAMPAGNE.md
 * - « Carte du monde natal et cités de départ » : la capitale au centre relie tout ; ses portes mènent à
 *   chaque région ; régions placées par climat (froid au nord, eau à l'ouest, chaleur au sud, montagnes et
 *   Réserve à l'est) ; « un anneau de sentiers de frontière relie les régions voisines entre elles, sans
 *   repasser par la capitale (proposé : ouverts par mission) » ; schéma des dix régions (PLAN01).
 * - « Montures » : traverser le monde natal et les sentiers de frontière.
 * - « Chiens de chasse : commandes » : Revenir (0), Pister (25), Rabattre (50), Attaquer (75) ; une mise à
 *   mort faite par le chien compte comme faite par le joueur (proposé).
 * Remplace, pour la conduite libre, l'aire fermée des convois : on sort de la capitale et on roule dans les
 * vraies régions. Échelle, terrains, obstacles, dangers, hardes et convois : « proposé ». Simulation
 * déterministe à pas fixe (même physique que la cour des convois, mêmes statistiques du catalogue).
 */
import { mobilityDefinition, mobilityStats, emptyMobilityLevels, type MobilityLevels } from "./mobility/catalogue";
import type { MobilityInput } from "./mobility/course";
import { HOMEWORLD_REGION_IDS_V68, REGION_FAUNA_ART_V68, type HomeworldRegionIdV68 } from "./homeworldRegionsV68";
import { HOUND_ORDER_IDS_V147, isOrderUnlockedV147, type HoundOrderIdV147 } from "./huntingHoundsV147";
import { CLAN_PATROLS_V229, LIFE_ENEMIES_V227, LIFE_POIS_V227, LIFE_TRAVELLERS_V227, SPAWN_CAMPS_V229, type LifeEnemyV227 } from "./openWorldLifeV227";
import { OPEN_WORLD_V231, REGION_GATES_V231, terrainAnchorV231, terrainCollisionV231, terrainDetailsInCellV231,
  terrainRouteAtV231, sampleTerrainV231, type OpenWorldVersionV231 } from "./homeworldTerrainV231";
import { emptyExplorationV232, footMeleePriorityV232, interactExplorationV232, type ExplorationStateV232 } from "./homeworldExplorationV232";
import { roadNetworkAccessV237, roadNetworkAtV237, roadNetworkClearsObstacleV237, roadNetworkCollisionV237,
  sampleRoadTerrainV237 } from "./homeworldRoadNetworkV237";
import { parkedTransportCollisionV238 } from "./homeworldTraversalParkingV238";
import { activeInstanceZoneV241, emptyInstancesV241, instanceEntrancesV241, instancesEnabledV241, interactInstanceExteriorV241,
  stepActiveInstanceV241, type InstancesStateV241 } from './homeworldInstancesV241';
import { homeworldLandmarkCollisionV241 } from './homeworldLandmarkAssembliesV241';
import { createHuntsV242, validHuntsSetupV242, type HuntsSetupV242, type HuntsStateV242 } from './homeworldHuntsV242';
import { eliteMobilityActionV242 } from './homeworldHuntIntegrationV242';
import { createHuntContentV243, validHuntContentSetupV243, type HuntContentSetupV243, type HuntContentStateV243 } from './homeworldHuntDiscoveryV243';
import { stepHuntContentForWorldV243 } from './homeworldHuntContentIntegrationV243';
import { createQuestsV244, validQuestSetupV244, stepQuestsForWorldV244, type RegionalQuestSetupV244, type RegionalQuestsStateV244 } from './homeworldQuestsV244';
import { createQuestsV245, validQuestSetupV245, stepQuestsForWorldV245, type RegionalQuestSetupV245, type RegionalQuestsStateV245 } from './homeworldQuestsV245';
import { advanceCompanionTrailV246, companionFollowGoalV246, createCompanionMotionV246, createCompanionTrailV246,
  stepCompanionMotionV246, type CompanionMotionV246, type CompanionTrailV246 } from './homeworldCompanionMotionV246';
export type { OpenWorldVersionV231 } from "./homeworldTerrainV231";
export type WorldContextV231 = OpenWorldVersionV231 | { worldVersion?: OpenWorldVersionV231; explorationVersion?: 232; roadNetworkVersion?: 237; traversalMobilityVersion?: 238; instancesVersion?: 241; huntsVersion?: 242; mode?: "foot" | "mount" | "vehicle" } | undefined;
/** Absent means the immutable historical V225 simulation, including persisted input replays. */
export const worldVersionV231 = (context?: WorldContextV231): OpenWorldVersionV231 =>
  context === 231 || (typeof context === "object" && context?.worldVersion === 231) ? 231 : 225;
/** Route access and its terrain overlay are opt-in: old command recordings keep their original world. */
export const roadNetworkEnabledV237 = (context?: WorldContextV231): boolean =>
  typeof context === "object" && context?.worldVersion === 231 && context.roadNetworkVersion === 237;
export const traversalMobilityEnabledV238 = (context?: WorldContextV231): boolean =>
  roadNetworkEnabledV237(context) && typeof context === "object" && context?.traversalMobilityVersion === 238;
const groundContextV237 = { worldVersion: 231, roadNetworkVersion: 237, mode: "foot" } as const;
const groundContextV241 = { ...groundContextV237, explorationVersion: 232, traversalMobilityVersion: 238, instancesVersion: 241 } as const;
const sampleTraversalTerrainV237 = (p: Vec, context?: WorldContextV231) => roadNetworkEnabledV237(context) ? sampleRoadTerrainV237(p) : sampleTerrainV231(p);
export const openWorldConfigV231 = (context?: WorldContextV231) => worldVersionV231(context) === 231 ? OPEN_WORLD_V231 : OPEN_WORLD_V225;
/** V229 : menaces écrites (V227) et camps du bestiaire (V229), recalés dans leur propre région (sinon écartés). */
const allEnemiesCache = new Map<OpenWorldVersionV231, readonly LifeEnemyV227[]>();
export const allEnemiesV229 = (context?: WorldContextV231): readonly LifeEnemyV227[] => {
  const version = worldVersionV231(context), cached = allEnemiesCache.get(version); if (cached) return cached;
  const enemies = [...LIFE_ENEMIES_V227, ...SPAWN_CAMPS_V229.flatMap(e => {
  for (const k of [1, .75, .55, .4]) for (const df of [0, .05, -.03]) {
    const at = { f: Math.max(.02, e.at.f + df), side: e.at.side * k };
    if (regionAtV225(lifeAnchorV227(e.region, at, version), version)?.id === e.region) return [{ ...e, at }];
  }
  return [];
})];
  allEnemiesCache.set(version, enemies); return enemies;
};

export const OPEN_WORLD_V225 = { width: 12000, height: 9000, step: 1 / 60, capital: { x: 6000, y: 3900, radius: 650 }, cell: 300 } as const;
export interface Vec { x: number; y: number }

export interface OpenRegionV225 {
  id: HomeworldRegionIdV68; name: string; gate: Vec;
  /** Terrain : adhérence hors route, densité d'obstacles, glisse (glace), danger. */
  traction: number; density: number; slide: number;
  hazard: { kind: string; label: string; period: number; active: number; wear: number } | null;
  /** Mots du catalogue (champ biomes) qui donnent l'aisance d'un engin ou d'une monture sur ce terrain. */
  affinity: string[]; color: string;
}
const R = (id: HomeworldRegionIdV68, name: string, gate: Vec, traction: number, density: number, slide: number,
  hazard: OpenRegionV225["hazard"], affinity: string[], color: string): OpenRegionV225 => ({ id, name, gate, traction, density, slide, hazard, affinity, color });
/** Disposition par climat d'après le schéma de la bible (positions proposées). */
export const OPEN_REGIONS_V225: readonly OpenRegionV225[] = Object.freeze([
  R("cold-crown", "Couronne Froide", { x: 3000, y: 900 }, .8, .18, .55, { kind: "blizzard", label: "Blizzard : visibilité réduite, givre", period: 1500, active: 360, wear: .004 }, ["glacier", "toundra", "océan gelé", "grotte de glace"], "#9fb4c4"),
  R("storm-chain", "Chaîne des Orages", { x: 9000, y: 900 }, .7, .3, 0, { kind: "foudre", label: "Foudre sur les crêtes", period: 900, active: 120, wear: .03 }, ["montagne", "plaine orageuse", "montagne sacrée", "plateau"], "#5d6472"),
  R("leviathan-coast", "Côte des Léviathans", { x: 900, y: 3900 }, .85, .12, 0, null, ["côte", "fleuve", "mangrove", "océan gelé"], "#4f7d86"),
  R("forbidden-reserve", "Réserve Interdite", { x: 11100, y: 3900 }, .8, .22, 0, null, ["plaine", "forêt", "tous biomes"], "#5c6b45"),
  R("luminous-marshes", "Marais Luminescents", { x: 1200, y: 6600 }, .45, .15, 0, { kind: "tourbière", label: "Tourbière : l’engin s’enlise", period: 700, active: 240, wear: .002 }, ["marais", "marais peu profond", "mangrove", "delta toxique"], "#3f6b55"),
  R("pillar-jungle", "Jungle des Piliers", { x: 4300, y: 6800 }, .65, .42, 0, null, ["jungle", "jungle ouverte", "forêt tropicale", "canopée"], "#2f5a33"),
  R("glass-desert", "Désert de Verre", { x: 8700, y: 6800 }, .6, .1, 0, { kind: "verre", label: "Tempête de verre : la coque s’use", period: 1200, active: 300, wear: .02 }, ["désert", "désert rocheux", "désert magnétique", "sol meuble", "salines"], "#c9b37a"),
  R("thermal-caves", "Grottes Thermiques", { x: 3200, y: 8300 }, .75, .28, 0, { kind: "vapeur", label: "Geysers de vapeur", period: 600, active: 150, wear: .015 }, ["caverne", "forge naturelle", "souterrain", "mine"], "#7a4a3a"),
  R("ash-marches", "Marches de Cendre", { x: 8800, y: 8300 }, .7, .24, 0, { kind: "coulée", label: "Coulées de lave", period: 800, active: 200, wear: .05 }, ["volcan", "plaine volcanique", "mer de cendres"], "#4a3430"),
  R("first-city-ruins", "Ruines de la Première Cité", { x: 6000, y: 5600 }, .8, .35, 0, null, ["ruines", "ruines monumentales", "ruines envahies", "ruine verticale"], "#6f6a5f"),
]);
const OPEN_REGIONS_V231: readonly OpenRegionV225[] = Object.freeze(OPEN_REGIONS_V225.map(r => ({ ...r, gate: REGION_GATES_V231[r.id] })));
export const openRegionsForV231 = (context?: WorldContextV231): readonly OpenRegionV225[] => worldVersionV231(context) === 231 ? OPEN_REGIONS_V231 : OPEN_REGIONS_V225;
export const openRegionV225 = (id: HomeworldRegionIdV68, context?: WorldContextV231) => openRegionsForV231(context).find(r => r.id === id)!;

/** Anneau des sentiers de frontière (voisins du schéma), plus les liaisons de la Jungle des Piliers. */
export const FRONTIER_TRAILS_V225: readonly [HomeworldRegionIdV68, HomeworldRegionIdV68][] = Object.freeze([
  ["cold-crown", "storm-chain"], ["storm-chain", "forbidden-reserve"], ["forbidden-reserve", "glass-desert"], ["glass-desert", "ash-marches"],
  ["ash-marches", "thermal-caves"], ["thermal-caves", "luminous-marshes"], ["luminous-marshes", "leviathan-coast"], ["leviathan-coast", "cold-crown"],
  ["pillar-jungle", "luminous-marshes"], ["pillar-jungle", "thermal-caves"],
] as [HomeworldRegionIdV68, HomeworldRegionIdV68][]);

/** Lieux de la capitale reliés aux convois (V6 CITY-xx ; positions proposées autour de la capitale). */
export const CAPITAL_PLACES_V225 = Object.freeze({
  forges: { x: 5650, y: 4250, label: "Forges (sortie des convois)" },
  trophies: { x: 6350, y: 3550, label: "Salle des trophées" },
  kennel: { x: 5700, y: 3550, label: "Chenil des Pisteurs (CITY-28)" },
});
/** Convois de la cour reportés dans le monde ouvert : même charge, de vrais départs et de vraies arrivées. */
export const OPEN_CONVOYS_V225 = Object.freeze([
  { id: "forge-delivery", label: "Livraison des Forges aux Grottes Thermiques", from: CAPITAL_PLACES_V225.forges, to: { x: 3350, y: 8050 }, kg: 25 },
  { id: "dunes-crossing", label: "Traversée du Désert de Verre", from: CAPITAL_PLACES_V225.forges, to: { x: 8550, y: 6550 }, kg: 25 },
  { id: "trophy-convoy", label: "Convoi des Ruines à la Salle des trophées", from: { x: 6000, y: 5450 }, to: CAPITAL_PLACES_V225.trophies, kg: 75 },
] as const);
export type OpenConvoyIdV225 = typeof OPEN_CONVOYS_V225[number]["id"];
const CAPITAL_PLACES_V231 = Object.fromEntries(Object.entries(CAPITAL_PLACES_V225).map(([id, p]) => [id, { ...p,
  x: p.x + OPEN_WORLD_V231.capital.x - OPEN_WORLD_V225.capital.x, y: p.y + OPEN_WORLD_V231.capital.y - OPEN_WORLD_V225.capital.y }])) as
  Record<keyof typeof CAPITAL_PLACES_V225, Vec & { label: string }>;
export const capitalPlacesForV231 = (context?: WorldContextV231) => worldVersionV231(context) === 231 ? CAPITAL_PLACES_V231 : CAPITAL_PLACES_V225;
const OPEN_CONVOYS_V231 = OPEN_CONVOYS_V225.map(c => ({ ...c,
  from: c.id === "trophy-convoy" ? { x: REGION_GATES_V231["first-city-ruins"].x, y: REGION_GATES_V231["first-city-ruins"].y - 150 } : CAPITAL_PLACES_V231.forges,
  to: c.id === "forge-delivery" ? { x: REGION_GATES_V231["thermal-caves"].x + 150, y: REGION_GATES_V231["thermal-caves"].y - 250 } :
    c.id === "dunes-crossing" ? { x: REGION_GATES_V231["glass-desert"].x - 150, y: REGION_GATES_V231["glass-desert"].y - 250 } : CAPITAL_PLACES_V231.trophies,
}));
export const openConvoysForV231 = (context?: WorldContextV231) => worldVersionV231(context) === 231 ? OPEN_CONVOYS_V231 : OPEN_CONVOYS_V225;

// ——— Géométrie ———
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
function segDist(p: Vec, a: Vec, b: Vec) {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}
export const openRoadsV225 = (context?: WorldContextV231): [Vec, Vec][] => openRegionsForV231(context).map(r => [openWorldConfigV231(context).capital, r.gate]);
export const openTrailV225 = ([a, b]: [HomeworldRegionIdV68, HomeworldRegionIdV68], context?: WorldContextV231): [Vec, Vec] => [openRegionV225(a, context).gate, openRegionV225(b, context).gate];
/** Un sentier est ouvert quand les deux régions ont un rapport d'expédition (proposé : « ouverts par mission »). */
export function frontierTrailOpenV225(trail: [HomeworldRegionIdV68, HomeworldRegionIdV68], expeditions: Readonly<Record<string, unknown>>): boolean {
  return !!expeditions[trail[0]] && !!expeditions[trail[1]];
}
export function onRoadV225(p: Vec & { worldVersion?: OpenWorldVersionV231 }, openTrails: readonly [HomeworldRegionIdV68, HomeworldRegionIdV68][], context: WorldContextV231 = p): "route" | "sentier" | null {
  if (roadNetworkEnabledV237(context)) {
    const road = roadNetworkAtV237(p), mode = typeof context === "object" ? context?.mode ?? "foot" : "foot";
    // An unmarked natural corridor grants no invisible traction or hazard protection.
    if (!road?.constructed || !road.allowedModes.includes(mode)) return null;
    return road.kind === "vehicle-road" ? "route" : "sentier";
  }
  if (worldVersionV231(context) === 231) { const road = terrainRouteAtV231(p); if (road && road.kind !== "trail") return "route"; }
  if (openRoadsV225(context).some(([a, b]) => segDist(p, a, b) < 90)) return "route";
  if (openTrails.some(t => { const [a, b] = openTrailV225(t, context); return segDist(p, a, b) < 60; })) return "sentier";
  return null;
}
/** Région du point : la porte la plus proche (Voronoï) ; la capitale au centre. */
export function regionAtV225(p: Vec & { worldVersion?: OpenWorldVersionV231 }, context: WorldContextV231 = p): OpenRegionV225 | null {
  const W = openWorldConfigV231(context), regions = openRegionsForV231(context);
  if (dist(p, W.capital) < W.capital.radius) return null;
  let best = regions[0], bd = Infinity;
  for (const r of regions) { const d = dist(p, r.gate); if (d < bd) { bd = d; best = r; } }
  return best;
}
const hash = (x: number, y: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Obstacles (rochers, piliers, troncs, éboulis) d'une case, déterministes, jamais sur les routes ni aux portes. */
export function obstaclesInCellV225(cx: number, cy: number, context?: WorldContextV231): (Vec & { r: number })[] {
  if (roadNetworkEnabledV237(context)) return terrainDetailsInCellV231(cx, cy)
    .filter(d => !roadNetworkClearsObstacleV237(d, d.radius)).map(d => ({ x: d.x, y: d.y, r: d.radius }));
  if (worldVersionV231(context) === 231) return terrainDetailsInCellV231(cx, cy).map(d => ({ x: d.x, y: d.y, r: d.radius }));
  const c = OPEN_WORLD_V225.cell, center = { x: cx * c + c / 2, y: cy * c + c / 2 };
  const region = regionAtV225(center);
  if (!region) return [];
  const out: (Vec & { r: number })[] = [];
  for (let k = 0; k < 3; k++) {
    if (hash(cx * 7 + k, cy * 13 - k) > region.density) continue;
    const p = { x: cx * c + 40 + hash(cx + k, cy) * (c - 80), y: cy * c + 40 + hash(cx, cy + k * 3) * (c - 80), r: 26 + hash(cx - k, cy + 5) * 40 };
    if (openRoadsV225().some(([a, b]) => segDist(p, a, b) < 140) || OPEN_REGIONS_V225.some(g => dist(p, g.gate) < 260) ||
      Object.values(CAPITAL_PLACES_V225).some(q => dist(p, q) < 200) || OPEN_CONVOYS_V225.some(v => dist(p, v.to) < 220 || dist(p, v.from) < 220)) continue;
    out.push(p);
  }
  return out;
}
export function openCollisionV225(p: Vec & { worldVersion?: OpenWorldVersionV231; roadNetworkVersion?: 237; mode?: "foot" | "mount" | "vehicle" }, radius = 20, context: WorldContextV231 = p, from?: Vec): boolean {
  if (typeof context === 'object' && instancesEnabledV241(context) && homeworldLandmarkCollisionV241(p, radius, from ?? p)) return true;
  if (roadNetworkEnabledV237(context)) return roadNetworkCollisionV237(p, radius,
    typeof context === "object" ? context?.mode ?? "foot" : "foot", from);
  const W = openWorldConfigV231(context);
  if (worldVersionV231(context) === 231 && terrainCollisionV231(p, radius, from)) return true;
  if (p.x < radius || p.y < radius || p.x > W.width - radius || p.y > W.height - radius) return true;
  const cx = Math.floor(p.x / W.cell), cy = Math.floor(p.y / W.cell);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++)
    if (obstaclesInCellV225(cx + dx, cy + dy, context).some(o => dist(p, o) < o.r + radius)) return true;
  return false;
}
export function hazardActiveV225(region: OpenRegionV225 | null, tick: number): boolean {
  return !!region?.hazard && (tick + region.gate.x) % region.hazard.period < region.hazard.active;
}
/** Aisance de l'engin ou de la monture sur ce terrain : 1 si l'un de ses biomes y correspond. */
export function affinityV225(modelId: string, region: OpenRegionV225 | null): number {
  const d = mobilityDefinition(modelId);
  if (!d || !region) return 1;
  if (d.biomes.some(b => b.startsWith("tous biomes"))) return 1;
  return d.biomes.some(b => region.affinity.includes(b)) ? 1 : 0;
}

// ——— Hardes du monde natal (faune des régions, V68) ———
export interface HerdV225 { id: string; region: HomeworldRegionIdV68; name: string; anchor: Vec; count: number }
export const OPEN_HERDS_V225: readonly HerdV225[] = Object.freeze(OPEN_REGIONS_V225.flatMap((r, i) => {
  const fauna = REGION_FAUNA_ART_V68[r.id];
  if (!fauna) return [];
  const toward = (f: number) => ({ x: r.gate.x + (OPEN_WORLD_V225.capital.x - r.gate.x) * f, y: r.gate.y + (OPEN_WORLD_V225.capital.y - r.gate.y) * f });
  const off = (p: Vec, k: number) => ({ x: p.x + (k ? 520 : -520), y: p.y + (k ? -380 : 380) });
  return [0, 1].map(k => ({ id: r.id + "-herd-" + k, region: r.id, name: fauna.name, anchor: off(toward(.3 + .12 * k), (k + i) % 2), count: 3 + ((i + k) % 3) }));
}));
let expandedHerds: readonly HerdV225[] | undefined;
export const openHerdsForV231 = (context?: WorldContextV231): readonly HerdV225[] => worldVersionV231(context) === 231 ?
  expandedHerds ??= OPEN_HERDS_V225.map((h, i) => ({ ...h, anchor: terrainAnchorV231(h.region, { f: .25 + .12 * (i % 2), side: i % 2 ? 200 : -200 }) })) : OPEN_HERDS_V225;
export function herdPositionV225(h: HerdV225, tick: number, driven: Vec | null): Vec {
  if (driven) return driven;
  const a = tick / 600 + h.anchor.x / 997;
  return { x: h.anchor.x + Math.cos(a) * 260, y: h.anchor.y + Math.sin(a * 1.3) * 180 };
}

// ——— État de la traversée ———
export interface OpenCompanionV225 { kind: "hound" | "recruit"; id: string; name: string; bond: number;
  /** Source identity is separate from the recruited individual's saved ID. */
  catalogueId?: string; aptitude?: Parameters<typeof isOrderUnlockedV147>[2] }
export interface ParkedTransportV238 extends Vec {
  heading: number;
  /** The verified, reachable dismount point also anchors the return guidance. */
  approach: Vec;
  energy: number; heat: number; condition: number; overheated: boolean; hitCooldown: number;
}
export interface TraversalMobilityStateV238 {
  parked: ParkedTransportV238 | null;
  /** Inactive pedestrian resources while aboard; active resources stay on the main state. */
  footEnergy: number; footHeat: number; footOverheated: boolean;
  transportDistance: number;
  toggleHeld: boolean;
}
export interface OpenWorldStateV225 {
  /** Opt-in correction for combat attribution and recoverable hound orders. */
  rulesVersion?: 2;
  /** Optional for existing snapshots; missing is the legacy V225 world. */
  worldVersion?: OpenWorldVersionV231;
  /** Opt-in content revision. Missing preserves the V225/V231 input replay exactly. */
  explorationVersion?: 232;
  /** Opt-in route geometry and access. Missing preserves the historical V231/V232 traversal. */
  roadNetworkVersion?: 237;
  traversalMobilityVersion?: 238;
  mobilityV238?: TraversalMobilityStateV238;
  /** Optional departure revision; historical recordings never acquire carrying commands. */
  canopyCarryVersion?: 262;
  canopyCarryV262?: CanopyCarryStateV262;
  /** Separate opt-in keeps historical Canopy ground recordings immutable. */
  canopyFlightVersion?: 262 | 263 | 264;
  canopyFlightV262?: CanopyFlightStateV262;
  /** Opt-in local spaces. Historical recordings never acquire new entrances. */
  instancesVersion?: 241;
  instancesV241?: InstancesStateV241;
  /** V242 is explicit: earlier recordings retain peaceful V241 interiors. */
  huntsVersion?: 242;
  huntsV242?: HuntsStateV242;
  /** Regional combat and field investigations are opt-in, preserving V242 input replays. */
  huntContentVersion?: 243;
  huntContentV243?: HuntContentStateV243;
  /** Narrative progression is separately opted in; old command streams stay immutable. */
  questVersion?: 244 | 245;
  questsV244?: RegionalQuestsStateV244;
  questsV245?: RegionalQuestsStateV245;
  /** Opt-in locomotion: historical input recordings retain their original companion outcomes. */
  companionMotionVersion?: 246;
  companionTrailV246?: CompanionTrailV246;
  /** Current physical access refusal, reconstructed from recorded inputs rather than persisted separately. */
  roadAccessBlock?: string;
  exploration?: ExplorationStateV232;
  elevation?: number;
  modelId: string; isMount: boolean;
  x: number; y: number; heading: number; speed: number; tick: number;
  energy: number; heat: number; condition: number; distance: number; impacts: number; hitCooldown: number; overheated: boolean;
  convoy: { id: OpenConvoyIdV225; loaded: boolean; delivered: boolean } | null;
  visited: HomeworldRegionIdV68[];
  /** Sentiers de frontière ouverts au départ (rapports d'expédition des deux régions). */
  openTrails: [HomeworldRegionIdV68, HomeworldRegionIdV68][];
  companions: (OpenCompanionV225 & Vec & { motionV246?: CompanionMotionV246 })[];
  hound: { order: HoundOrderIdV147; marked: string | null; driven: Record<string, Vec>; down: string[] } | null;
  log: string;
  /** V227 : à pied (même carte, mêmes routes) — santé du chasseur au lieu de l'état de coque. */
  mode: "vehicle" | "mount" | "foot";
  health: number;
  /** V227 : zones vivantes. */
  enemies: Record<string, EnemyRuntimeV227>;
  discovered: string[];
  kills: number;
  /** Convoi chargé : une attaque de pillards peut survenir une fois (Bad Bloods des ruines). */
  raid: "none" | "active" | "repelled" | "lost";
  hitCooldownLife: number;
  /** V229 : prises (qui a abattu quoi), captures au filet, caches fouillées, sanctuaires honorés, chien blessé. */
  takes: TakeV229[]; captured: string[]; looted: string[]; prayed: string[]; houndWounded: boolean;
  /** V229 : options de la sortie (filet possédé, lien de la monture). */
  net: boolean; mountBond: number;
  patrols: Record<string, Vec>;
}
export interface TakeV229 { enemy: string; label: string; region: HomeworldRegionIdV68 | null; by: "player" | "hound" | "recruit" | "patrol"; tier: string; level: number; materials: string[]; raider: boolean; tick: number }
export interface EnemyRuntimeV227 { x: number; y: number; hp: number; phase: "dormant" | "warning" | "attack" | "retreat" | "down"; t: number; cool: number }
export type OpenEventV225 =
  | { type: "gate"; regionId: HomeworldRegionIdV68 } | { type: "capital" } | { type: "convoy-loaded" | "convoy-delivered"; convoy: OpenConvoyIdV225 }
  | { type: "region"; regionId: HomeworldRegionIdV68 } | { type: "hazard"; label: string } | { type: "spotted"; herd: string; by: string }
  | { type: "hound"; text: string }
  | { type: "threat"; enemy: string; text: string } | { type: "enemy-down" | "enemy-captured"; enemy: string; label: string; by: string }
  | { type: "hit"; enemy: string; damage: number } | { type: "poi"; poi: string; text: string } | { type: "npc"; text: string }
  | { type: "raid"; text: string } | { type: "rest"; text: string } | { type: "road-denied"; text: string }
  | { type: "mobility"; text: string; accepted: boolean } | { type: "down" }
  | { type: 'hunt'; action: 'attack' | 'damage' | 'defeat' | 'phase' | 'dodge' | 'awakened'; text: string; enemyId?: string }
  | { type: 'discovery'; action: 'examining' | 'interrupted' | 'recorded' | 'refused' | 'recalled' | 'objective'; siteId?: string; text: string }
  | { type: 'quest'; action: 'discovered' | 'examining' | 'interrupted' | 'act' | 'choice' | 'complete' | 'dialogue' | 'take'; questId: string; text: string }
  | { type: "instance"; action: "entered" | "exited" | "level" | "recorded" | "refused"; zoneId: string | null; text: string };

/** A living captive and a fatal strike have different facts in the field log. */
export function openWorldTakeMessageV225(event: Extract<OpenEventV225, { type: "enemy-down" | "enemy-captured" }>): string {
  return event.type === "enemy-captured" ? "Capture vivante au filet : " + event.label + "."
    : event.label + " abattu" + (event.by === "toi" ? "." : " (" + event.by + ").");
}

export const OPEN_FOOT_ID_V227 = "foot";
/** Position d'ancrage d'un élément de vie : de la porte vers la capitale (f), décalé latéralement (side). */
export function lifeAnchorV227(region: HomeworldRegionIdV68, at: { f: number; side: number }, context?: WorldContextV231): Vec {
  if (worldVersionV231(context) === 231) return terrainAnchorV231(region, at);
  const g = openRegionV225(region).gate, c = OPEN_WORLD_V225.capital;
  const dx = c.x - g.x, dy = c.y - g.y, len = Math.hypot(dx, dy) || 1;
  return { x: g.x + dx * at.f - dy / len * at.side, y: g.y + dy * at.f + dx / len * at.side };
}
export const lifePoiPositionV227 = (id: string, context?: WorldContextV231) => { const p = LIFE_POIS_V227.find(x => x.id === id)!; return lifeAnchorV227(p.region, p.at, context); };
/** Bounded local steering for ground actors. Flying fauna retain their existing aerial movement. */
function moveGroundActorV231(actor: Vec, target: Vec, maxStep: number, radius: number, context: WorldContextV231): void {
  if (roadNetworkEnabledV237(context)) context = typeof context === 'object' && instancesEnabledV241(context) ? groundContextV241 : groundContextV237;
  const d = dist(actor, target); if (d < .001) return;
  const step = Math.min(d, maxStep), angle = Math.atan2(target.y - actor.y, target.x - actor.x);
  let best: Vec | null = null, bestScore = Infinity;
  for (const turn of [0, .6, -.6, 1.15, -1.15, 1.5, -1.5]) {
    const p = { x: actor.x + Math.cos(angle + turn) * step, y: actor.y + Math.sin(angle + turn) * step };
    if (openCollisionV225(p, radius, context, actor) || sampleTraversalTerrainV237(p, context).damage > 0) continue;
    const score = dist(p, target); if (score < bestScore) { best = p; bestScore = score; }
    if (turn === 0) break;
  }
  if (best) { actor.x = best.x; actor.y = best.y; }
}
function safeSpawnV231(origin: Vec, context: WorldContextV231): Vec {
  if (worldVersionV231(context) !== 231) return origin;
  if (roadNetworkEnabledV237(context)) context = typeof context === 'object' && instancesEnabledV241(context) ? groundContextV241 : groundContextV237;
  for (let ring = 0; ring < 10; ring++) for (let k = 0; k < (ring ? 12 : 1); k++) {
    const p = { x: origin.x + Math.cos(k * Math.PI / 6) * ring * 60, y: origin.y + Math.sin(k * Math.PI / 6) * ring * 60 };
    if (!openCollisionV225(p, 14, context) && sampleTraversalTerrainV237(p, context).damage === 0) return p;
  }
  return origin;
}
function initialEnemies(context?: WorldContextV231): Record<string, EnemyRuntimeV227> {
  const out: Record<string, EnemyRuntimeV227> = {};
  for (const e of allEnemiesV229(context)) for (let k = 0; k < e.count; k++) {
    const a = safeSpawnV231(lifeAnchorV227(e.region, e.at, context), context);
    out[e.count > 1 ? e.id + "#" + k : e.id] = { x: a.x + k * 40, y: a.y + (k % 2) * 30, hp: e.hp, phase: "dormant", t: 0, cool: 0 };
  }
  return out;
}
const enemyDefinitionsV231 = new Map<OpenWorldVersionV231, ReadonlyMap<string, LifeEnemyV227>>();
export const enemyDefV227 = (key: string, context?: WorldContextV231): LifeEnemyV227 => {
  const version = worldVersionV231(context);
  let definitions = enemyDefinitionsV231.get(version);
  if (!definitions) { definitions = new Map(allEnemiesV229(version).map(e => [e.id, e])); enemyDefinitionsV231.set(version, definitions); }
  return definitions.get(key.split("#")[0])!;
};
/** Static territory footprints on the V245 map. These use the same authored
 * placement and terrain corrections as a fresh departure. A route may warn
 * about a habitat even when its occupants have moved away. No live actor,
 * health, phase, pursuit or visibility flag is exposed to the journal. */
type TerritoryV245 = Readonly<Vec & { reach: number }>;
let mapTerritoriesV245: readonly TerritoryV245[] | undefined;
export function surfaceTerritoriesV245(): readonly TerritoryV245[] {
  return mapTerritoriesV245 ??= Object.freeze(Object.entries(initialEnemies(groundContextV241)).map(([id, point]) =>
    Object.freeze({ x: point.x, y: point.y, reach: enemyDefV227(id, groundContextV241).aggro })));
}
/** Voyageur d'une route : va et vient entre la capitale et la porte de sa région. */
export function travellerPositionV227(id: string, tick: number, context?: WorldContextV231): Vec {
  const t = LIFE_TRAVELLERS_V227.find(x => x.id === id)!, g = openRegionV225(t.region, context).gate, c = openWorldConfigV231(context).capital;
  const period = 9000 + (g.x % 7) * 400, u = ((tick + g.y) % period) / period, k = u < .5 ? u * 2 : 2 - u * 2;
  return { x: c.x + (g.x - c.x) * (.15 + .7 * k) + 40, y: c.y + (g.y - c.y) * (.15 + .7 * k) };
}
const FOOT_STATS = { speed: 130, acceleration: 420, turn: 4.2, collisionResistance: 0, capacity: 30, cooling: 12, energyUse: .05 };
export function createOpenWorldV225(modelId: string, opts: { canopyFlightVersion?: 262 | 263 | 264; canopyCarryVersion?: 262; canopyCarryBackBlockedV262?: boolean; worldVersion?: OpenWorldVersionV231; explorationVersion?: 232; roadNetworkVersion?: 237; traversalMobilityVersion?: 238; instancesVersion?: 241; huntsVersion?: 242; huntsSetupV242?: HuntsSetupV242; huntContentVersion?: 243; huntContentSetupV243?: HuntContentSetupV243; questVersion?: 244 | 245; questSetupV244?: RegionalQuestSetupV244; questSetupV245?: RegionalQuestSetupV245; isMount?: boolean; energy?: number; condition?: number; companions?: OpenCompanionV225[]; convoy?: OpenConvoyIdV225; expeditions?: Readonly<Record<string, unknown>>; net?: boolean; mountBond?: number; rulesVersion?: 2; companionMotionVersion?: 246 } = {}): OpenWorldStateV225 {
  const start = capitalPlacesForV231(opts).forges;
  const companions = (opts.companions ?? []).slice(0, 3).map((c, i) => {
    const point = { x: start.x - 60 - 50 * i, y: start.y + 40 };
    const spawn = instancesEnabledV241(opts) ? safeSpawnV231(point, opts) : point;
    return { ...c, ...spawn, ...(opts.companionMotionVersion === 246 ? { motionV246: createCompanionMotionV246(spawn) } : {}) };
  });
  return { ...(opts.rulesVersion === 2 ? { rulesVersion: 2 as const } : {}), worldVersion: worldVersionV231(opts), ...(opts.worldVersion === 231 && opts.explorationVersion === 232 ? { explorationVersion: 232 as const, exploration: emptyExplorationV232() } : {}),
    ...(roadNetworkEnabledV237(opts) ? { roadNetworkVersion: 237 as const } : {}),
    ...(traversalMobilityEnabledV238(opts) ? { traversalMobilityVersion: 238 as const,
      mobilityV238: { parked: null, footEnergy: modelId === OPEN_FOOT_ID_V227 ? opts.energy ?? 100 : 100, footHeat: 0,
        footOverheated: false, transportDistance: 0, toggleHeld: false } } : {}),
    ...((opts.canopyFlightVersion === 262 || opts.canopyFlightVersion === 263 || opts.canopyFlightVersion === 264) && modelId === 'canopy_glider' && !opts.isMount && traversalMobilityEnabledV238(opts)
      ? { canopyFlightVersion: opts.canopyFlightVersion, canopyFlightV262: createCanopyFlightV262() } : {}),
    ...(opts.canopyCarryVersion === 262 && modelId === 'canopy_glider' && !opts.isMount && traversalMobilityEnabledV238(opts)
      ? { canopyCarryVersion: 262 as const, canopyCarryV262: createCanopyCarryV262(!!opts.canopyCarryBackBlockedV262) } : {}),
    ...(instancesEnabledV241(opts) ? { instancesVersion: 241 as const, instancesV241: emptyInstancesV241() } : {}),
    ...(instancesEnabledV241(opts) && opts.huntsVersion === 242 && validHuntsSetupV242(opts.huntsSetupV242)
      ? { huntsVersion: 242 as const, huntsV242: createHuntsV242(opts.huntsSetupV242!) } : {}),
    ...(instancesEnabledV241(opts) && opts.huntsVersion === 242 && validHuntsSetupV242(opts.huntsSetupV242)
      && opts.huntContentVersion === 243 && validHuntContentSetupV243(opts.huntContentSetupV243)
      ? { huntContentVersion: 243 as const, huntContentV243: createHuntContentV243(opts.huntContentSetupV243!) } : {}),
    ...(instancesEnabledV241(opts) && opts.huntsVersion === 242 && validHuntsSetupV242(opts.huntsSetupV242)
      && opts.questVersion === 244 && validQuestSetupV244(opts.questSetupV244)
      ? { questVersion: 244 as const, questsV244: createQuestsV244(opts.questSetupV244!) } : {}),
    ...(instancesEnabledV241(opts) && opts.huntsVersion === 242 && validHuntsSetupV242(opts.huntsSetupV242)
      && opts.questVersion === 245 && validQuestSetupV245(opts.questSetupV245)
      ? { questVersion: 245 as const, questsV245: createQuestsV245(opts.questSetupV245!) } : {}),
    ...(opts.companionMotionVersion === 246 ? { companionMotionVersion: 246 as const,
      companionTrailV246: createCompanionTrailV246({ x: start.x, y: start.y + 120 }) } : {}),
    elevation: 0, modelId, isMount: !!opts.isMount, x: start.x, y: start.y + 120, heading: Math.PI / 2, speed: 0, tick: 0,
    energy: opts.energy ?? 100, heat: 0, condition: opts.condition ?? 100, distance: 0, impacts: 0, hitCooldown: 0, overheated: false,
    convoy: opts.convoy ? { id: opts.convoy, loaded: false, delivered: false } : null, visited: [], companions,
    openTrails: FRONTIER_TRAILS_V225.filter(t => frontierTrailOpenV225(t, opts.expeditions ?? {})).map(t => [...t] as [HomeworldRegionIdV68, HomeworldRegionIdV68]),
    hound: companions.some(c => c.kind === "hound") ? { order: "recall", marked: null, driven: {}, down: [] } : null,
    log: "Sortie par la porte des Forges. Les routes mènent aux dix régions.",
    mode: modelId === OPEN_FOOT_ID_V227 ? "foot" : opts.isMount ? "mount" : "vehicle", health: 100,
    enemies: initialEnemies(opts), discovered: [], kills: 0, raid: "none", hitCooldownLife: 0,
    takes: [], captured: [], looted: [], prayed: [], houndWounded: false, net: !!opts.net, mountBond: opts.mountBond ?? 0,
    patrols: Object.fromEntries(CLAN_PATROLS_V229.map(p => [p.id, lifeAnchorV227(p.region, { f: .25, side: 0 }, opts)])) };
}
const towards = (n: number, t: number, d: number) => n < t ? Math.min(n + d, t) : Math.max(n - d, t);
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export interface TraversalMobilityActionV238 {
  action: "dismount" | "remount" | null;
  available: boolean;
  reason: string | null;
  /** Safe dismount position, or the stored approach when returning to the transport. */
  point: Vec | null;
}
function safeFootSegmentV238(from: Vec, to: Vec, context?: WorldContextV231): boolean {
  if (!Number.isFinite(dist(from, to)) || dist(from, to) > 180) return false;
  if (typeof context === 'object' && instancesEnabledV241(context) && homeworldLandmarkCollisionV241(to, 10, from)) return false;
  if (roadNetworkCollisionV237(to, 10, "foot", from)) return false;
  const steps = Math.max(1, Math.ceil(dist(from, to) / 8));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (sampleRoadTerrainV237({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }).damage > 0) return false;
  }
  return true;
}
/** Shared authority for the prompt, renderer and replayed F action. No UI-only availability rule. */
export function traversalMobilityActionV238(s: OpenWorldStateV225): TraversalMobilityActionV238 {
  const unavailable = (reason: string, action: TraversalMobilityActionV238["action"] = null, point: Vec | null = null): TraversalMobilityActionV238 =>
    ({ action, available: false, reason, point });
  if (canopyAirborneV262(s)) return unavailable('Atterris avant de quitter le harnais du Canopy.');
  if (canopyIsCarriedV262(s)) return unavailable(s.canopyCarryV262?.gesture
    ? 'Termine ou annule le geste avant de reprendre le véhicule.' : 'Pose le Canopy dans un passage dégagé avant de reprendre le harnais.', 'remount');
  const activeZone = activeInstanceZoneV241(s);
  if (activeZone?.kind === 'elite-wilds') return eliteMobilityActionV242(s, activeZone);
  if (activeZone) return unavailable("Ton transport attend à l’extérieur. Rejoins la sortie pour le reprendre.");
  if (!traversalMobilityEnabledV238(s) || !s.mobilityV238) return unavailable("Cette traversée conserve son mode de déplacement de départ.");
  if (s.modelId === OPEN_FOOT_ID_V227) return unavailable("Tu es parti à pied : aucun transport n’est à reprendre.");
  const action = s.mode === "foot" ? "remount" : "dismount", parked = s.mobilityV238.parked;
  const point = action === "remount" && parked ? parked.approach : null;
  if (s.health <= 0) return unavailable("Le chasseur ne peut plus changer de déplacement.", action, point);
  if (Math.abs(s.speed) > 3) return unavailable("Immobilise-toi avant de changer de déplacement.", action, point);
  if (action === "remount") {
    if (!parked) return unavailable("Aucun transport garé n’est disponible.");
    if (dist(s, parked.approach) > 90) return unavailable("Rejoins le point où tu as quitté ton transport.", action, point);
    if (parked.condition <= 0 || parked.energy <= 0 && !canopyPassiveTravelV263(s)) return unavailable("Ce transport est immobilisé ; utilise le retour pour le récupérer.", action, point);
    if (parkedTransportCollisionV238(parked, parked.approach, 10, s) ||
      !safeFootSegmentV238(s, parked.approach, s) || !safeFootSegmentV238(parked.approach, parked, s) ||
      (instancesEnabledV241(s) && homeworldLandmarkCollisionV241(parked, 20)) ||
      roadNetworkCollisionV237(parked, 20, s.isMount ? "mount" : "vehicle"))
      return unavailable("Rejoins le transport par son accès dégagé.", action, point);
    return { action, available: true, reason: null, point: { ...parked.approach } };
  }
  if (s.condition <= 0) return unavailable("Ce transport est immobilisé ; utilise le retour pour le récupérer.", action);
  if (s.convoy?.loaded && !s.convoy.delivered) return unavailable("Livre ton convoi avant de quitter son transport.", action);
  if (!safeFootSegmentV238(s, s, s)) return unavailable("Gagne un passage sûr et accessible à pied avant de descendre.", action);
  const offset = s.isMount ? 56 : 64;
  for (const turn of [Math.PI / 2, -Math.PI / 2, Math.PI, 0, Math.PI * .75, -Math.PI * .75, Math.PI * .25, -Math.PI * .25]) {
    const candidate = { x: s.x + Math.cos(s.heading + turn) * offset, y: s.y + Math.sin(s.heading + turn) * offset };
    if (safeFootSegmentV238(s, candidate, s)) return { action, available: true, reason: null, point: candidate };
  }
  return unavailable("Aucun espace sûr à pied à côté du transport ; change de position.", action);
}
/** Settlement always follows the original transport; a foot-only departure keeps its walked distance. */
export function traversalTransportResourcesV238(s: OpenWorldStateV225): { energy: number; heat: number; condition: number; distance: number } {
  const mixed = traversalMobilityEnabledV238(s) && s.modelId !== OPEN_FOOT_ID_V227 ? s.mobilityV238 : undefined;
  const resource = mixed?.parked ?? (canopyIsCarriedV262(s) ? s.canopyCarryV262!.carried : null) ?? s;
  return { energy: resource.energy, heat: resource.heat, condition: resource.condition, distance: mixed?.transportDistance ?? s.distance };
}
function switchTraversalMobilityV238(s: OpenWorldStateV225, action: TraversalMobilityActionV238): void {
  const mobility = s.mobilityV238!;
  if (action.action === "dismount") {
    mobility.parked = { x: s.x, y: s.y, heading: s.heading, approach: { ...action.point! }, energy: s.energy, heat: s.heat,
      condition: s.condition, overheated: s.overheated, hitCooldown: s.hitCooldown };
    s.x = action.point!.x; s.y = action.point!.y; s.mode = "foot";
    s.energy = mobility.footEnergy; s.heat = mobility.footHeat; s.overheated = mobility.footOverheated;
    s.condition = 100; s.hitCooldown = 0;
  } else {
    const parked = mobility.parked!;
    mobility.footEnergy = s.energy; mobility.footHeat = s.heat; mobility.footOverheated = s.overheated;
    s.x = parked.x; s.y = parked.y; s.heading = parked.heading; s.mode = s.isMount ? "mount" : "vehicle";
    s.energy = parked.energy; s.heat = parked.heat; s.condition = parked.condition; s.overheated = parked.overheated; s.hitCooldown = parked.hitCooldown;
    mobility.parked = null;
  }
  s.speed = 0;
  delete s.roadAccessBlock;
}

/** Ordre au chien actif ; refusé si le lien ne l'a pas débloqué. */
export function orderHoundV225(s: OpenWorldStateV225, order: HoundOrderIdV147): OpenWorldStateV225 {
  if (s.rulesVersion === 2 && (s.mode === "foot" ? s.health <= 0 : s.condition <= 0)) return s;
  const hound = s.companions.find(c => c.kind === "hound");
  if (!hound || !s.hound) return { ...s, log: "Aucun chien ne t’accompagne." };
  if (s.rulesVersion === 2 && s.houndWounded && order !== "recall")
    return { ...s, log: hound.name + " est blessé : il revient au pied jusqu’aux soins du chenil." };
  if (!isOrderUnlockedV147(order, hound.bond, hound.aptitude)) return { ...s, log: hound.name + " ne connaît pas encore cet ordre (lien " + hound.bond + ")." };
  let marked = s.hound.marked;
  if (order === "track") {
    const near = openHerdsForV231(s).filter(h => !s.hound!.down.includes(h.id)).map(h => ({ h, d: dist(herdPositionV225(h, s.tick, s.hound!.driven[h.id] ?? null), s) }))
      .filter(x => x.d < 2600).sort((a, b) => a.d - b.d)[0];
    if (!near) return { ...s, hound: { ...s.hound, order }, log: hound.name + " flaire, mais aucune trace fraîche à portée." };
    marked = near.h.id;
  }
  if ((order === "drive" || order === "attack") && !marked) return { ...s, log: "Fais d’abord pister une harde." };
  return { ...s, hound: { ...s.hound, order, marked }, log: hound.name + " : " + ({ recall: "revient au pied", track: "piste et marque la harde", drive: "rabat la harde vers toi", attack: "attaque la bête marquée", signature: "ordre signature" } as const)[order] + "." };
}

export type OpenTravelInputV232 = MobilityInput & { houndOrder?: 'recall' | 'track' | 'drive' | 'attack'; toggleMobility?: boolean;
  toggleCanopyCarryV262?: boolean; launchCanopyV262?: boolean;
  melee?: boolean; ranged?: boolean; dodge?: boolean; questChoice?: 1 | 2; resumeCompanionMotionV251?: boolean };

export function stepOpenWorldV225(prev: OpenWorldStateV225, input: OpenTravelInputV232, levels: MobilityLevels = emptyMobilityLevels()):
  { state: OpenWorldStateV225; events: OpenEventV225[] } {
  if (input.resumeCompanionMotionV251) prev = resumeCompanionMotionV251(prev);
  if (activeInstanceZoneV241(prev)) return stepActiveInstanceV241(prev, input, levels);
  let s: OpenWorldStateV225 = { ...prev, companions: prev.companions.map(c => ({ ...c,
    ...(c.motionV246 ? { motionV246: { ...c.motionV246 } } : {}) })), visited: [...prev.visited], openTrails: prev.openTrails,
    hound: prev.hound ? { ...prev.hound, driven: { ...prev.hound.driven }, down: [...prev.hound.down] } : null,
    enemies: Object.fromEntries(Object.entries(prev.enemies).map(([k, v]) => [k, { ...v }])), discovered: [...prev.discovered],
    takes: [...prev.takes], captured: [...prev.captured], looted: [...prev.looted], prayed: [...prev.prayed], patrols: { ...prev.patrols },
    ...(prev.canopyFlightV262 ? { canopyFlightV262: { ...prev.canopyFlightV262 } } : {}),
    ...(prev.canopyCarryV262 ? { canopyCarryV262: cloneCanopyCarryV262(prev.canopyCarryV262) } : {}),
    ...(prev.mobilityV238 ? { mobilityV238: { ...prev.mobilityV238,
      parked: prev.mobilityV238.parked ? { ...prev.mobilityV238.parked, approach: { ...prev.mobilityV238.parked.approach } } : null } } : {}),
    ...(prev.instancesV241 ? { instancesV241: { ...prev.instancesV241, visitedZones: [...prev.instancesV241.visitedZones],
      recordedFeatures: [...prev.instancesV241.recordedFeatures], restedZones: [...prev.instancesV241.restedZones],
      returnPoint: prev.instancesV241.returnPoint ? { ...prev.instancesV241.returnPoint } : null } } : {}),
    ...(prev.exploration ? { exploration: { ...prev.exploration, visitedSites: [...prev.exploration.visitedSites],
      surveyedDistricts: [...prev.exploration.surveyedDistricts], restedSites: [...prev.exploration.restedSites] } } : {}) };
  if (s.rulesVersion === 2 && s.houndWounded && s.hound) s.hound = { ...s.hound, order: "recall", marked: null };
  if (roadNetworkEnabledV237(s)) delete s.roadAccessBlock;
  const events: OpenEventV225[] = [], dt = OPEN_WORLD_V225.step;
  input = stepCanopyCarryV262(s, input, events);
  if (s.mode === "foot" ? s.health <= 0 : s.condition <= 0) return { state: { ...s, speed: 0 }, events };
  const instanceInteractHeld = !!input.interact;
  if (traversalMobilityEnabledV238(s) && s.mobilityV238) {
    const pressed = !!input.toggleMobility && !s.mobilityV238.toggleHeld;
    s.mobilityV238.toggleHeld = !!input.toggleMobility;
    if (pressed) {
      // F owns this action step; it cannot also trigger E combat, delivery, a site or a gate.
      input = { ...input, interact: false };
      const action = traversalMobilityActionV238(s);
      if (action.available) {
        switchTraversalMobilityV238(s, action);
        s.log = action.action === "dismount" ? "Transport garé. Tu poursuis à pied ; son point de reprise reste sur la carte."
          : s.isMount ? "Tu retrouves ta monture et reprends la chevauchée." : "Tu reprends ton véhicule avec sa réserve et son état conservés.";
      } else s.log = action.reason!;
      events.push({ type: "mobility", text: s.log, accepted: action.available });
    }
  }
  const instancePressed = !!s.instancesV241 && !!input.interact && !s.instancesV241.interactHeld;
  if (s.instancesV241) s.instancesV241.interactHeld = instanceInteractHeld;
  const explorationPressed = !!s.exploration && !!input.interact && !s.exploration.interactionHeld;
  if (s.exploration) s.exploration.interactionHeld = !!input.interact;
  if (input.houndOrder) { s = orderHoundV225(s, input.houndOrder); events.push({ type: "hound", text: s.log }); }
  const convoy = s.convoy ? openConvoysForV231(s).find(c => c.id === s.convoy!.id)! : null;
  const cargo = s.convoy?.loaded && !s.convoy.delivered ? convoy!.kg : 0;
  const stats = s.mode === "foot" ? FOOT_STATS : mobilityStats(s.modelId, levels, s.condition, cargo);
  const region = regionAtV225(s), road = onRoadV225(s, s.openTrails);
  const affinity = s.mode === "foot" ? 1 : affinityV225(s.modelId, region);
  const terrain = worldVersionV231(s) === 231 ? sampleTraversalTerrainV237(s, s) : null;
  const traction = (road ? 1 : region ? Math.min(1, region.traction + .3 * affinity) : 1) * (terrain?.traction ?? 1);
  const powered = s.mode === "foot" ? s.health > 0 : s.energy > 0 && s.condition > 0;
  s.overheated = s.heat >= 98 || (s.overheated && s.heat > 40);
  const boost = input.boost && input.throttle > 0 && powered && !s.overheated;
  const inHazard = hazardActiveV225(region, s.tick);
  const bog = inHazard && region?.hazard?.kind === "tourbière" && !road;
  const parked = traversalMobilityEnabledV238(s) ? s.mobilityV238?.parked : null;
  const flightHandled = stepCanopyFlightV262(s, input, events) || stepCanopyGroundV263(s, input, events);
  if (canopyAirborneV262(s)) input = { ...input, interact: false, melee: false, ranged: false, dodge: false, questChoice: undefined };
  if (!flightHandled) {
  const target = powered && !input.brake ? input.throttle * stats.speed * (input.throttle < 0 ? .35 : boost ? 1.35 : 1) * traction * (bog ? .4 : 1) : 0;
  s.speed = towards(s.speed, target, (input.brake ? 240 : input.throttle === 0 ? 45 : stats.acceleration) * dt);
  const grip = region && !road ? 1 - region.slide * (1 - affinity) : 1;
  const turn = powered ? input.steer * stats.turn * dt * grip * (Math.abs(s.speed) > 3 ? Math.sign(s.speed) : .35) : 0;
  s.heading = Math.atan2(Math.sin(s.heading + turn), Math.cos(s.heading + turn));
  const nx = s.x + Math.cos(s.heading) * s.speed * dt, ny = s.y + Math.sin(s.heading) * s.speed * dt;
  s.hitCooldown = Math.max(0, s.hitCooldown - dt);
  const radius = s.mode === "foot" ? 10 : 20;
  const access = roadNetworkEnabledV237(s) ? roadNetworkAccessV237({ x: nx, y: ny }, s.mode, radius, s) : null;

  const parkingBlocked = !!parked && parkedTransportCollisionV238(parked, { x: nx, y: ny }, radius, s);
  const carryBlocked = !canopyCarryClearanceV262(s, { x: nx, y: ny, heading: s.heading }, prev);
  if (carryBlocked) {
    s.speed = 0; s.heading = prev.heading;
    s.log = 'Le harnais encombrant ne passe pas ici ; pose-le dans un dégagement.';
    s.roadAccessBlock = s.log;
    if (prev.roadAccessBlock !== s.roadAccessBlock) events.push({ type: 'road-denied', text: s.roadAccessBlock });
  } else if (access?.blocked) {
    s.speed = 0;
    s.log = access.reason ?? "Ce passage n’est pas accessible avec ton mode de déplacement.";
    s.roadAccessBlock = s.log;
    if (prev.roadAccessBlock !== s.roadAccessBlock) events.push({ type: "road-denied", text: s.roadAccessBlock });
  } else if (parkingBlocked || openCollisionV225({ x: nx, y: ny }, radius, s, s)) {
    if (Math.abs(s.speed) > 12 && s.hitCooldown === 0) {
      if (s.mode !== "foot") s.condition = clamp(s.condition - Math.abs(s.speed) * .12 * (1 - stats.collisionResistance), 0, 100);
      s.impacts++; s.hitCooldown = .7;
    }
    s.speed = 0;
  } else {
    const moved = Math.hypot(nx - s.x, ny - s.y);
    s.distance += moved;
    if (traversalMobilityEnabledV238(s) && s.mobilityV238 && s.mode !== "foot") s.mobilityV238.transportDistance += moved;
    s.x = nx; s.y = ny;
  }
  if (worldVersionV231(s) === 231) s.elevation = sampleTraversalTerrainV237(s, s).elevation;
  const effort = Math.abs(s.speed) > 1;
  // Une monture se fatigue sans consommer d'énergie de noyau ; elle récupère à l'arrêt (proposé).
  s.energy = clamp(s.energy - (effort ? stats.energyUse * (boost ? 4 : 1) * dt : s.mode !== "vehicle" ? -.5 * dt : 0), 0, 100);
  s.heat = clamp(s.heat + (boost ? 16 : -stats.cooling) * dt, 0, 100);
  }
  if (parked) {
    // The parked body owns its resources: walking and pedestrian rest never recharge or repair it.
    const parkedStats = mobilityStats(s.modelId, levels, parked.condition, 0);
    parked.heat = clamp(parked.heat - parkedStats.cooling * dt, 0, 100);
    parked.hitCooldown = Math.max(0, parked.hitCooldown - dt);
    if (s.isMount && parked.condition > 0) parked.energy = clamp(parked.energy + .5 * dt, 0, 100);
    parked.overheated = parked.heat >= 98 || (parked.overheated && parked.heat > 40);
    const context = { worldVersion: 231 as const, roadNetworkVersion: 237 as const, mode: s.isMount ? "mount" as const : "vehicle" as const };
    const parkedRegion = regionAtV225(parked, context), parkedRoad = onRoadV225(parked, s.openTrails, context);
    const parkedAffinity = affinityV225(s.modelId, parkedRegion), ground = sampleRoadTerrainV237(parked);
    if (hazardActiveV225(parkedRegion, s.tick) && parkedRegion?.hazard && !parkedRoad && !["coulée", "vapeur", "tourbière"].includes(parkedRegion.hazard.kind))
      parked.condition = clamp(parked.condition - parkedRegion.hazard.wear * (1 - .5 * parkedAffinity), 0, 100);
    if (ground.damage > 0) parked.condition = clamp(parked.condition - ground.damage * dt * (1 - parkedStats.collisionResistance), 0, 100);
  }
  if (inHazard && region?.hazard && !road && (worldVersionV231(s) === 225 || !["coulée", "vapeur", "tourbière"].includes(region.hazard.kind))) {
    if (s.mode === "foot") s.health = clamp(s.health - region.hazard.wear * 1.5, 0, 100);
    else s.condition = clamp(s.condition - region.hazard.wear * (1 - .5 * affinity), 0, 100);
    if ((s.tick + region.gate.x) % region.hazard.period === 0) events.push({ type: "hazard", label: region.hazard.label });
  }
  if (worldVersionV231(s) === 231 && canopyGroundClearanceV262(s) < 8) {
    const ground = sampleTraversalTerrainV237(s, s);
    if (ground.damage > 0) {
      if (s.mode === "foot") s.health = clamp(s.health - ground.damage * dt, 0, 100);
      else s.condition = clamp(s.condition - ground.damage * dt * (1 - stats.collisionResistance), 0, 100);
      if (s.tick % 60 === 0) events.push({ type: "hazard", label: ground.surface === "lava" ? "Sol brûlant : gagne une passerelle ou une rive sûre." : "Terrain dangereux." });
    }
  }
  if ((worldVersionV231(s) === 231 || s.rulesVersion === 2) && (s.mode === "foot" ? s.health <= 0 : s.condition <= 0)) {
    s.speed = 0; s.tick++; events.push({ type: "down" }); return { state: s, events };
  }
  // Régions traversées.
  const here = regionAtV225(s);
  if (here && !s.visited.includes(here.id)) { s.visited.push(here.id); events.push({ type: "region", regionId: here.id }); }
  // Only actual displacement feeds the trail; heading changes do not move a companion's goal.
  if (s.companionMotionVersion === 246) s.companionTrailV246 = advanceCompanionTrailV246(
    prev.companionTrailV246 ?? createCompanionTrailV246(prev), s);
  // Compagnons : suivent la piste parcourue ; recrues et chien repèrent les hardes.
  s.companions.forEach((c, i) => {
    const back = { x: s.x - Math.cos(s.heading) * (90 + 60 * i) + Math.sin(s.heading) * (i % 2 ? 50 : -50), y: s.y - Math.sin(s.heading) * (90 + 60 * i) - Math.cos(s.heading) * (i % 2 ? 50 : -50) };
    let goal = s.companionMotionVersion === 246 && s.companionTrailV246
      ? companionFollowGoalV246(c, s.companionTrailV246, i) : back;
    let pursuit = false;
    if (c.kind === "hound" && s.hound?.marked && s.hound.order !== "recall") {
      const herd = openHerdsForV231(s).find(h => h.id === s.hound!.marked)!;
      const hp = herdPositionV225(herd, s.tick, s.hound.driven[herd.id] ?? null);
      goal = s.hound.order === "drive" ? { x: hp.x + (hp.x - s.x) * .1, y: hp.y + (hp.y - s.y) * .1 } : hp;
      pursuit = true;
      if (s.hound.order === "drive") {
        const dp = { x: hp.x + (s.x - hp.x) * .004, y: hp.y + (s.y - hp.y) * .004 };
        s.hound.driven[herd.id] = dp;
      }
      if (s.hound.order === "attack" && dist(c, hp) < 70 && !s.hound.down.includes(herd.id)) {
        if (s.companionMotionVersion === 246 && c.motionV246) c.motionV246.biteUntil = s.tick + 18;
        s.hound.down.push(herd.id); s.hound.order = "recall"; s.hound.marked = null;
        events.push({ type: "hound", text: c.name + " abat une bête de la harde (" + herd.name + "). Elle compte comme ta prise." });
      }
    }
    if (s.companionMotionVersion === 246) {
      stepCompanionMotionV246(c, goal, { dt, leader: s, pursuit, move: (actor, target, step, radius) => {
        if (worldVersionV231(s) === 231) moveGroundActorV231(actor, target, step, radius, s);
        else {
          const d = dist(actor, target), k = Math.min(1, step / (d || 1));
          const next = { x: actor.x + (target.x - actor.x) * k, y: actor.y + (target.y - actor.y) * k };
          if (!openCollisionV225(next, radius, s, actor)) { actor.x = next.x; actor.y = next.y; }
        }
      } });
    } else {
      // Historical recordings are immutable, including their former recovery rule.
      const sp = c.kind === "hound" ? 9 : 6;
      const d = dist(c, goal);
      if (d > 1) {
        if (worldVersionV231(s) === 231) moveGroundActorV231(c, goal, sp * dt * 60, c.kind === "hound" ? 8 : 10, s);
        else { const k = Math.min(1, sp * dt * 60 / d); c.x += (goal.x - c.x) * k; c.y += (goal.y - c.y) * k; }
      }
      if (d > 1500) { const recovered = safeSpawnV231(back, s); c.x = recovered.x; c.y = recovered.y; }
    }
    if (s.tick % 120 === 0) {
      const spot = openHerdsForV231(s).find(h => !s.hound?.down.includes(h.id) && dist(herdPositionV225(h, s.tick, s.hound?.driven[h.id] ?? null), c) < (c.kind === "recruit" ? 900 : 600));
      if (spot) events.push({ type: "spotted", herd: spot.id, by: c.name });
    }
  });
  stepLifeV227(s, input, stats.collisionResistance, events);
  if (s.rulesVersion === 2 && (s.mode === "foot" ? s.health <= 0 : s.condition <= 0)) {
    s.speed = 0; s.tick++;
    return { state: s, events };
  }
  // Surface traversal clears a local examination before any new portal can take E.
  if (s.huntContentVersion === 243) stepHuntContentForWorldV243(s, { ...input, interact: false }, events);
  const questConsumed = s.questVersion === 245 ? stepQuestsForWorldV245(s, input, events)
    : s.questVersion === 244 && stepQuestsForWorldV244(s, input, events);
  // Interaction : portes, capitale, convois (la frappe à pied prime, voir stepLifeV227).
  if (!questConsumed && input.interact && Math.abs(s.speed) < 8 && !events.some(e => e.type === "hit" || e.type === "enemy-down" || e.type === "enemy-captured")) {
    const gate = openRegionsForV231(s).find(r => dist(s, r.gate) < 180);
    if (traversalMobilityEnabledV238(s) && s.mobilityV238?.parked && convoy && s.convoy &&
      ((!s.convoy.loaded && dist(s, convoy.from) < 160) || (s.convoy.loaded && !s.convoy.delivered && dist(s, convoy.to) < 160))) {
      s.log = "Reprends ton transport pour charger ou livrer le convoi.";
      events.push({ type: "mobility", text: s.log, accepted: false });
    } else if (convoy && s.convoy && !s.convoy.loaded && dist(s, convoy.from) < 160) {
      if (stats.capacity < convoy.kg) {
        s.log = "Charge de " + convoy.kg + " kg trop lourde pour cet engin.";
        if (traversalMobilityEnabledV238(s)) events.push({ type: "mobility", text: s.log, accepted: false });
      }
      else { s.convoy.loaded = true; s.convoy = { ...s.convoy }; events.push({ type: "convoy-loaded", convoy: convoy.id }); s.log = "Chargement arrimé : " + convoy.kg + " kg."; }
    } else if (convoy && s.convoy?.loaded && !s.convoy.delivered && dist(s, convoy.to) < 160) {
      s.convoy = { ...s.convoy, delivered: true }; events.push({ type: "convoy-delivered", convoy: convoy.id }); s.log = "Convoi livré.";
    } else if (interactInstanceExteriorV241(s, instancePressed, events)) { /* The local-space threshold owns E. */ }
    else if (gate) events.push({ type: "gate", regionId: gate.id });
    else if (interactExplorationV232(s, explorationPressed, events, roadNetworkEnabledV237(s) ? sampleRoadTerrainV237 : sampleTerrainV231)) { /* The site owns this interaction. */ }
    else if (shrineOrCache(s)) {
      const p = shrineOrCache(s)!;
      if (p.kind === "cache") { s.looted.push(p.id); events.push({ type: "poi", poi: p.id, text: p.label + " : fouillée. " + p.line }); }
      else { s.prayed.push(p.id); events.push({ type: "poi", poi: p.id, text: p.label + " : tu honores les morts. " + p.line }); }
    }
    else if (restPoi(s)) {
      const p = restPoi(s)!;
      if (instancesEnabledV241(s)) {
        const entry = instanceEntrancesV241().find(value => value.sourceId === p.id);
        s.log = 'Rejoins le seuil de ' + (entry?.label ?? p.label) + ' pour te reposer dans son abri. Le transport reste à l’extérieur.';
        events.push({ type: 'instance', action: 'refused', zoneId: entry?.zoneId ?? null, text: s.log });
      } else {
        s.energy = 100; s.health = 100;
        events.push({ type: "rest", text: p.label + " : repos. " + (s.mode === "vehicle" ? "Le noyau refroidit, la réserve est refaite." : "Tu reprends ton souffle.") });
      }
    }
    else if (dist(s, openWorldConfigV231(s).capital) < openWorldConfigV231(s).capital.radius) events.push({ type: "capital" });
    else { const t = LIFE_TRAVELLERS_V227.find(t => dist(s, travellerPositionV227(t.id, s.tick, s)) < 140); if (t) events.push({ type: "npc", text: t.label + " : « " + t.line + " »" }); }
  }
  s.tick++;
  return { state: s, events };
}
export const OPEN_REGION_IDS_V225 = HOMEWORLD_REGION_IDS_V68;

// ——— V227 · Zones vivantes ———
function shrineOrCache(s: OpenWorldStateV225) {
  return LIFE_POIS_V227.find(p => ((p.kind === "cache" && !s.looted.includes(p.id)) || (p.kind === "sanctuaire" && !s.prayed.includes(p.id))) &&
    dist(s, lifeAnchorV227(p.region, p.at, s)) < 160);
}
function restPoi(s: OpenWorldStateV225) {
  return LIFE_POIS_V227.find(p => (p.kind === "village" || p.kind === "camp") && dist(s, lifeAnchorV227(p.region, p.at, s)) < 160);
}
// These two V227 definitions lacked the flag when old travel journals were recorded.
// Keep their historical outcome only for an unversioned replay; new trips require an explicitly capturable species.
const LEGACY_CAPTURE_EXCEPTIONS_V225 = new Set(["ruines-badbloods", "rivage-houle"]);
/** Prédateurs et menaces (comportements par région), lieux découverts, pillards du convoi, recrues au combat. */
function stepLifeV227(s: OpenWorldStateV225, input: MobilityInput, armor: number, events: OpenEventV225[]) {
  const dt = OPEN_WORLD_V225.step;
  s.hitCooldownLife = Math.max(0, s.hitCooldownLife - dt);
  // Lieux.
  for (const p of LIFE_POIS_V227) if (!s.discovered.includes(p.id) && dist(s, lifeAnchorV227(p.region, p.at, s)) < 220) {
    s.discovered.push(p.id); events.push({ type: "poi", poi: p.id, text: p.label + " — " + p.line });
  }
  // Pillards : une fois par convoi chargé, sur la route des Ruines ou loin de la capitale (proposé).
  if (s.convoy?.loaded && !s.convoy.delivered && s.raid === "none" && dist(s, openWorldConfigV231(s).capital) > (worldVersionV231(s) === 231 ? 3600 : 1800)) {
    s.raid = "active";
    const back = { x: s.x - Math.cos(s.heading) * 700, y: s.y - Math.sin(s.heading) * 700 };
    for (let k = 0; k < 2; k++) s.enemies["pillard#" + k] = { x: back.x + k * 60, y: back.y, hp: 110, phase: "attack", t: 0, cool: 0 };
    events.push({ type: "raid", text: "Des Bad Bloods pillards prennent ton convoi en chasse." });
  }
  const recruits = s.companions.filter(c => c.kind === "recruit");
  // Patrouilles de clan : vont et viennent sur la bande centrale de leur région.
  for (const p of CLAN_PATROLS_V229) {
    const a = lifeAnchorV227(p.region, { f: .1 + .3 * (0.5 + 0.5 * Math.sin(s.tick / 1800 + p.region.length)), side: 400 * Math.cos(s.tick / 2400 + p.region.length) }, s);
    if (worldVersionV231(s) === 231 && s.patrols[p.id]) moveGroundActorV231(s.patrols[p.id] = { ...s.patrols[p.id] }, a, 160 * dt, 10, s);
    else s.patrols[p.id] = a;
  }
  const hound = s.companions.find(c => c.kind === "hound");
  for (const [key, e] of Object.entries(s.enemies)) {
    if (e.phase === "down") {
      const rd = key.startsWith("pillard#") ? undefined : enemyDefV227(key, s).respawn;
      if (rd && e.t > 0 && s.tick >= e.t && dist(s, e) > 1600) {
        const def0 = enemyDefV227(key, s), home = lifeAnchorV227(def0.region, def0.at, s);
        Object.assign(e, { x: home.x, y: home.y, hp: def0.hp, phase: "dormant", t: 0, cool: 0 });
      }
      continue;
    }
    if (worldVersionV231(s) === 231 && e.phase === "dormant" && dist(s, e) > 1800) continue;
    const raider = key.startsWith("pillard#");
    const def = raider ? { id: key, label: "Pillard Bad Blood", behavior: "pack" as const, hp: 110, damage: 12, speed: 200, aggro: 9999, warning: "", tell: 0 } : enemyDefV227(key, s);
    const d = dist(s, e);
    e.cool = Math.max(0, e.cool - dt);
    if (e.phase === "dormant") {
      // Chaque prédateur reste sur son territoire (même région que le joueur).
      const sameRegion = raider || regionAtV225(s)?.id === enemyDefV227(key, s).region;
      // Les routes du clan sont patrouillées : les bêtes y chassent peu (portée d'alerte réduite, proposé).
      const aggro = !raider && onRoadV225(s, s.openTrails) === "route" ? def.aggro * .3 : def.aggro;
      if (sameRegion && (def.behavior === "herd-guard" ? d < aggro && Math.abs(s.speed) > 60 : d < aggro)) {
        e.phase = "warning"; e.t = def.tell; events.push({ type: "threat", enemy: key, text: def.warning });
      }
      continue;
    }
    if (e.phase === "warning") { if (--e.t <= 0) e.phase = "attack"; continue; }
    // Capture au filet (à pied, filet possédé) : bête capturable blessée qui rompt.
    if (e.phase === "retreat" && s.mode === "foot" && input.interact && s.net && dist(s, e) < 90 && !raider &&
      (s.rulesVersion === 2 ? enemyDefV227(key, s).capturable === true && s.hitCooldownLife === 0
        : enemyDefV227(key, s).capturable !== false || LEGACY_CAPTURE_EXCEPTIONS_V225.has(def.id)) &&
      e.hp < def.hp * .3 && enemyDefV227(key, s).tier !== "nommé") {
      s.captured.push(key.split("#")[0]); e.phase = "down"; e.t = s.tick + (enemyDefV227(key, s).respawn ?? 0);
      if (s.rulesVersion === 2) s.hitCooldownLife = .45;
      events.push({ type: "enemy-captured", enemy: key, label: def.label, by: "toi" });
      continue;
    }
    if (e.phase === "retreat") {
      const home = raider ? { x: e.x + 1, y: e.y } : lifeAnchorV227(enemyDefV227(key, s).region, enemyDefV227(key, s).at, s);
      const hd = dist(e, home);
      if (hd < 20) { e.phase = "dormant"; e.hp = Math.min(def.hp, e.hp + def.hp * .5); } else if (worldVersionV231(s) === 231 && def.behavior !== "dive") moveGroundActorV231(e, home, def.speed * dt, 12, s);
      else { e.x += (home.x - e.x) / hd * def.speed * dt; e.y += (home.y - e.y) / hd * def.speed * dt; }
      continue;
    }
    // Laisse : au-delà de 900 de son repaire (ou si le joueur distance la bête), elle rompt et rentre.
    if (!raider) {
      const home = lifeAnchorV227(enemyDefV227(key, s).region, enemyDefV227(key, s).at, s);
      if (dist(e, home) > 900 || d > def.aggro * 2.5 || (onRoadV225(s, s.openTrails) === "route" && d > 220)) { e.phase = "retreat"; continue; }
    } else if (d > 2500) { e.phase = "down"; s.raid = s.raid === "lost" ? "lost" : "repelled"; continue; }
    // Attaque : la houle frappe sur place, les autres chargent.
    if (def.behavior !== "surge" && d > 1) {
      if (worldVersionV231(s) === 231 && def.behavior !== "dive") moveGroundActorV231(e, s, def.speed * dt, 12, s);
      else { e.x += (s.x - e.x) / d * def.speed * dt; e.y += (s.y - e.y) / d * def.speed * dt; }
    }
    if (def.behavior === "surge" && d > def.aggro * 1.2) { e.phase = "dormant"; continue; }
    if ((def.behavior === "dive" || canopyGroundClearanceV262(s) < 45) && dist(s, e) < (def.behavior === "surge" ? def.aggro : 55) && e.cool === 0) {
      e.cool = def.behavior === "surge" ? 4 : 1.2;
      const dmg = def.damage * (1 - armor);
      if (s.mode === "foot") s.health = clamp(s.health - dmg, 0, 100); else s.condition = clamp(s.condition - dmg * .35, 0, 100);
      if (raider && s.convoy?.loaded && !s.convoy.delivered && s.mode !== "foot" && Math.abs(s.speed) < 30) {
        s.convoy = { ...s.convoy, loaded: false }; s.raid = "lost";
        events.push({ type: "raid", text: "Les pillards arrachent le chargement. Reprends-le au départ du convoi." });
      }
      if (hound && dist(hound, e) < 120 && !s.houndWounded && def.damage >= 15) {
        s.houndWounded = true;
        if (s.rulesVersion === 2 && s.hound) s.hound = { ...s.hound, order: "recall", marked: null };
        events.push({ type: "hound", text: hound.name + " est blessé : soins au Chenil des Pisteurs." });
      }
      if (s.mode === "foot" ? s.health <= 0 : s.condition <= 0) {
        events.push({ type: "down" });
        if (s.rulesVersion === 2) return;
      }
    }
    // Dégâts reçus : percussion à vitesse, frappe à pied (Agir), recrues et chien en soutien.
    let taken = 0, by = "toi", byKind: TakeV229["by"] = "player";
    const contributions: { damage: number; by: string; kind: TakeV229["by"] }[] = [];
    const contribute = (damage: number, actor: string, kind: TakeV229["by"]) => {
      taken += damage;
      if (s.rulesVersion === 2) contributions.push({ damage, by: actor, kind });
    };
    // Monture : au lien 75, la charge montée double l'impact (bible, « Montures » : charge au seuil 75).
    const charge = s.mode === "mount" && s.mountBond >= 75 && input.boost ? 2 : 1;
    if (canopyGroundClearanceV262(s) < 35 && s.mode !== "foot" && Math.abs(s.speed) > 60 && dist(s, e) < 60 && s.hitCooldownLife === 0) { contribute(Math.abs(s.speed) * .35 * charge, "toi", "player"); s.hitCooldownLife = .6; }
    if (input.interact && footMeleePriorityV232(s, e)) { contribute(34, "toi", "player"); s.hitCooldownLife = .45; }
    // Le chien défend : il mord la bête qui t'attaque, sauf rappel (sa prise compte comme la tienne).
    if (hound && s.hound && s.hound.order !== "recall" && e.phase === "attack" && dist(hound, e) < 260 &&
        (s.rulesVersion !== 2 || !s.houndWounded)) {
      contribute(10 * dt, hound.name, "hound"); if (taken < 1) { by = hound.name; byKind = "hound"; }
    }
    for (const r of recruits) if (dist(r, e) < 520) { contribute(14 * dt, r.name, "recruit"); if (byKind !== "player" || taken < 1) { by = r.name; byKind = "recruit"; } }
    for (const p of Object.values(s.patrols)) if (dist(p, e) < 450 && e.phase === "attack") { contribute(12 * dt, "Patrouille du clan", "patrol"); if (taken < 1) { by = "Patrouille du clan"; byKind = "patrol"; } }
    if (s.rulesVersion === 2) {
      let remaining = e.hp;
      for (const contribution of contributions) {
        remaining -= contribution.damage;
        if (remaining <= 0) { by = contribution.by; byKind = contribution.kind; break; }
      }
    }
    if (taken > 0) {
      e.hp -= taken;
      if (taken >= 1) events.push({ type: "hit", enemy: key, damage: Math.round(taken) });
      if (e.hp <= 0) {
        e.phase = "down"; s.kills++;
        const ed = raider ? null : enemyDefV227(key, s);
        e.t = ed?.respawn ? s.tick + ed.respawn : 0;
        s.takes.push({ enemy: key, label: def.label, region: ed?.region ?? regionAtV225(s)?.id ?? null, by: byKind, tier: ed?.tier ?? (raider ? "meute" : "commun"),
          level: ed?.level ?? 6, materials: ed?.materials ?? (raider ? ["armes volées"] : []), raider, tick: s.tick });
        events.push({ type: "enemy-down", enemy: key, label: def.label, by });
        if (raider && Object.entries(s.enemies).filter(([k]) => k.startsWith("pillard#")).every(([, v]) => v.phase === "down")) {
          s.raid = s.raid === "lost" ? "lost" : "repelled"; events.push({ type: "raid", text: "Les pillards sont repoussés." });
        }
      } else if (!raider && def.behavior !== "pack" && e.hp < def.hp * .3) e.phase = "retreat";
    }
  }
}

// ——— V227 · Sauvegarde de la traversée : ordres compressés, rejoués par le registre ———
export interface OpenTravelHoundOrderV227 { tick: number; order: HoundOrderIdV147 }
export interface OpenTravelSetupV227 { canopyEquipmentVersionV265?: 265; canopyFlightVersion?: 262 | 263 | 264; canopyCarryVersion?: 262; canopyCarryBackBlockedV262?: boolean; worldVersion?: OpenWorldVersionV231; explorationVersion?: 232; roadNetworkVersion?: 237; traversalMobilityVersion?: 238; instancesVersion?: 241; huntsVersion?: 242; huntsSetupV242?: HuntsSetupV242; huntContentVersion?: 243; huntContentSetupV243?: HuntContentSetupV243; questVersion?: 244 | 245; questSetupV244?: RegionalQuestSetupV244; questSetupV245?: RegionalQuestSetupV245; companions: OpenCompanionV225[]; convoy: OpenConvoyIdV225 | null; expeditions: string[]; net?: boolean; mountBond?: number; rulesVersion?: 2; companionMotionVersion?: 246; houndOrders?: OpenTravelHoundOrderV227[] }
/** [throttle, steer, flags (1 frein, 2 poussée, 4 agir; bits 3–5 ordre chien), nombre de pas].
 * Existing 0–7 flags are unchanged. Codes 1–4 in bits 3–5 mean recall/track/drive/attack.
 * Bit 6 (64) is the V238 mobility action; bits 7–9 hold V242 combat commands.
 * V244/V245 use codes 1–2 in bits 10–11 for the local story decision. Each revision
 * accepts only the command bits enabled in its departure snapshot. Bit 12 records
 * the V251 live-resume transition for a legacy V231 companion departure.
 * Bit 13 is the separately opted-in V262 Canopy carry/placement command;
 * bit 14 is the separately opted-in Canopy launch command. */
export type OpenTravelSegmentV227 = [number, number, number, number];
const TRAVEL_HOUND_ORDERS_V232 = [undefined, 'recall', 'track', 'drive', 'attack'] as const;
const travelInputFlagsV232 = (input: OpenTravelInputV232) => (input.brake ? 1 : 0) | (input.boost ? 2 : 0) | (input.interact ? 4 : 0)
  | (Math.max(0, TRAVEL_HOUND_ORDERS_V232.indexOf(input.houndOrder)) << 3) | (input.toggleMobility ? 64 : 0)
  | (input.melee ? 128 : 0) | (input.ranged ? 256 : 0) | (input.dodge ? 512 : 0) | ((input.questChoice ?? 0) << 10)
  | (input.resumeCompanionMotionV251 ? COMPANION_RESUME_FLAG_V251 : 0)
  | (input.toggleCanopyCarryV262 ? CANOPY_CARRY_FLAG_V262 : 0)
  | (input.launchCanopyV262 ? CANOPY_FLIGHT_FLAG_V262 : 0);
export const OPEN_TRAVEL_MAX_TICKS_V227 = 60 * 60 * 30;
export const OPEN_TRAVEL_MAX_SEGMENTS_V231 = 20000;
export const OPEN_TRAVEL_WARNING_TICKS_V231 = 60 * 120;
export type TravelRecordingLimitV231 = "duration" | "commands";
/** Append only a representable step. The last allowed step still belongs to the replay. */
export function recordTravelInputV231(segments: OpenTravelSegmentV227[], input: OpenTravelInputV232, ticks: number):
  { recorded: boolean; ticks: number; limit: TravelRecordingLimitV231 | null } {
  if (ticks >= OPEN_TRAVEL_MAX_TICKS_V227) return { recorded: false, ticks, limit: "duration" };
  const flags = travelInputFlagsV232(input), last = segments.at(-1);
  const merges = last && last[0] === input.throttle && last[1] === input.steer && last[2] === flags && last[3] < 1_000_000;
  if (segments.length >= OPEN_TRAVEL_MAX_SEGMENTS_V231 && !merges) return { recorded: false, ticks, limit: "commands" };
  encodeTravelInputV227(segments, input);
  return { recorded: true, ticks: ticks + 1, limit: ticks + 1 === OPEN_TRAVEL_MAX_TICKS_V227 ? "duration" : null };
}
/** Record the actual V2 command before its simulation step. Old journeys never gain a new journal implicitly. */
export function recordTravelHoundOrderV227(s: OpenWorldStateV225, orders: OpenTravelHoundOrderV227[], order: HoundOrderIdV147): OpenWorldStateV225 {
  if (s.rulesVersion !== 2) return orderHoundV225(s, order);
  if (s.mode === "foot" ? s.health <= 0 : s.condition <= 0) return s;
  if (orders.length >= 20000) return { ...s, log: "Le relevé des ordres est plein : rentre avant de donner un nouvel ordre." };
  orders.push({ tick: s.tick, order });
  return orderHoundV225(s, order);
}
export function encodeTravelInputV227(segments: OpenTravelSegmentV227[], input: OpenTravelInputV232): OpenTravelSegmentV227[] {
  const flags = travelInputFlagsV232(input);
  const last = segments.at(-1);
  if (last && last[0] === input.throttle && last[1] === input.steer && last[2] === flags && last[3] < 1_000_000) { last[3]++; return segments; }
  segments.push([input.throttle, input.steer, flags, 1]);
  return segments;
}
export function validTravelSegmentsV227(v: unknown, setup?: OpenTravelSetupV227): v is OpenTravelSegmentV227[] {
  if (!Array.isArray(v) || v.length < 1 || v.length > OPEN_TRAVEL_MAX_SEGMENTS_V231) return false;
  let total = 0;
  const allowedFlags = 63 | (traversalMobilityEnabledV238(setup) ? 64 : 0) |
    (setup?.huntsVersion === 242 ? 896 : 0) |
    ((setup?.questVersion === 244 || setup?.questVersion === 245) ? 3072 : 0) |
    (setup?.worldVersion === 231 && setup.companionMotionVersion === undefined ? COMPANION_RESUME_FLAG_V251 : 0)
    | (setup?.canopyCarryVersion === 262 ? CANOPY_CARRY_FLAG_V262 : 0)
    | ((setup?.canopyFlightVersion === 262 || setup?.canopyFlightVersion === 263 || setup?.canopyFlightVersion === 264) ? CANOPY_FLIGHT_FLAG_V262 : 0);
  for (const seg of v) {
    if (!Array.isArray(seg) || seg.length !== 4 || ![-1, 0, 1].includes(seg[0]) || ![-1, 0, 1].includes(seg[1]) ||
      !Number.isSafeInteger(seg[2]) || seg[2] < 0 || seg[2] > 32767 || (seg[2] & ~allowedFlags) !== 0 ||
      ((seg[2] >>> 3) & 7) > 4 || ((seg[2] >>> 10) & 3) > 2 || !Number.isInteger(seg[3]) || seg[3] < 1) return false;
    total += seg[3];
  }
  return total <= OPEN_TRAVEL_MAX_TICKS_V227;
}
/** Rejoue une traversée depuis son départ : seule source de l'usure, de l'énergie et de la distance inscrites. */
export function replayOpenTravelV227(modelId: string, start: { isMount?: boolean; energy: number; condition: number }, setup: OpenTravelSetupV227,
  segments: OpenTravelSegmentV227[], levels?: MobilityLevels): OpenWorldStateV225 {
  let s = createOpenWorldV225(modelId, { canopyFlightVersion: setup.canopyFlightVersion, canopyCarryVersion: setup.canopyCarryVersion, canopyCarryBackBlockedV262: setup.canopyCarryBackBlockedV262, companionMotionVersion: setup.companionMotionVersion, worldVersion: worldVersionV231(setup), explorationVersion: setup.explorationVersion, roadNetworkVersion: setup.roadNetworkVersion, traversalMobilityVersion: setup.traversalMobilityVersion, instancesVersion: setup.instancesVersion, huntsVersion: setup.huntsVersion, huntsSetupV242: setup.huntsSetupV242, huntContentVersion: setup.huntContentVersion, huntContentSetupV243: setup.huntContentSetupV243, questVersion: setup.questVersion, questSetupV244: setup.questSetupV244, questSetupV245: setup.questSetupV245, isMount: start.isMount, energy: start.energy, condition: start.condition, companions: setup.companions,
    convoy: setup.convoy ?? undefined, expeditions: Object.fromEntries(setup.expeditions.map(k => [k, true])), net: !!setup.net, mountBond: setup.mountBond ?? 0, rulesVersion: setup.rulesVersion });
  const orders = setup.rulesVersion === 2 ? setup.houndOrders ?? [] : [];
  let orderIndex = 0, replayTick = 0;
  const applyOrders = () => {
    while (orderIndex < orders.length && orders[orderIndex].tick === replayTick) {
      s = orderHoundV225(s, orders[orderIndex++].order);
    }
  };
  for (const [throttle, steer, flags, n] of segments) for (let i = 0; i < n; i++) {
    applyOrders();
    s = stepOpenWorldV225(s, { throttle: throttle as -1 | 0 | 1, steer: steer as -1 | 0 | 1, brake: !!(flags & 1), boost: !!(flags & 2), interact: !!(flags & 4),
      ...(flags > 7 ? { houndOrder: TRAVEL_HOUND_ORDERS_V232[(flags >>> 3) & 7] } : {}),
      ...(traversalMobilityEnabledV238(setup) ? { toggleMobility: !!(flags & 64) } : {}),
      ...((setup.canopyFlightVersion === 262 || setup.canopyFlightVersion === 263 || setup.canopyFlightVersion === 264) ? { launchCanopyV262: !!(flags & CANOPY_FLIGHT_FLAG_V262) } : {}),
      ...(setup.canopyCarryVersion === 262 ? { toggleCanopyCarryV262: !!(flags & CANOPY_CARRY_FLAG_V262) } : {}),
      ...(setup.huntsVersion === 242 ? { melee: !!(flags & 128), ranged: !!(flags & 256), dodge: !!(flags & 512) } : {}),
      ...((setup.questVersion === 244 || setup.questVersion === 245) && ((flags >>> 10) & 3) ? { questChoice: ((flags >>> 10) & 3) as 1 | 2 } : {}),
      ...(flags & COMPANION_RESUME_FLAG_V251 ? { resumeCompanionMotionV251: true } : {}) }, levels).state;
    replayTick++;
  }
  applyOrders();
  return s;
}
export function validTravelSetupV227(v: unknown): v is OpenTravelSetupV227 {
  if (!v || typeof v !== "object") return false;
  const o = v as OpenTravelSetupV227;
  if (o.rulesVersion !== undefined && o.rulesVersion !== 2) return false;
  if (o.houndOrders !== undefined && (o.rulesVersion !== 2 || !Array.isArray(o.houndOrders) || o.houndOrders.length > 20000 ||
      !o.houndOrders.every((command, index) => command && Number.isSafeInteger(command.tick) && command.tick >= 0 && command.tick <= OPEN_TRAVEL_MAX_TICKS_V227 &&
        HOUND_ORDER_IDS_V147.includes(command.order) && (index === 0 || command.tick >= o.houndOrders![index - 1].tick)))) return false;
  return (o.canopyFlightVersion === undefined || ((o.canopyFlightVersion === 262 || o.canopyFlightVersion === 263 || o.canopyFlightVersion === 264) && traversalMobilityEnabledV238(o))) &&
    (o.canopyCarryVersion === undefined ? o.canopyCarryBackBlockedV262 === undefined
    : o.canopyCarryVersion === 262 && traversalMobilityEnabledV238(o) && typeof o.canopyCarryBackBlockedV262 === "boolean") &&
    (o.canopyEquipmentVersionV265 === undefined || o.canopyEquipmentVersionV265 === 265 && o.canopyCarryVersion === 262) &&
    (o.companionMotionVersion === undefined || o.companionMotionVersion === 246) &&
    (o.worldVersion === undefined || o.worldVersion === 225 || o.worldVersion === 231) &&
    (o.explorationVersion === undefined || (o.explorationVersion === 232 && o.worldVersion === 231)) &&
    (o.roadNetworkVersion === undefined || (o.roadNetworkVersion === 237 && o.worldVersion === 231)) &&
    (o.traversalMobilityVersion === undefined || (o.traversalMobilityVersion === 238 && o.worldVersion === 231 && o.roadNetworkVersion === 237)) &&
    (o.instancesVersion === undefined || (o.instancesVersion === 241 && instancesEnabledV241(o))) &&
    (o.huntsVersion === undefined ? o.huntsSetupV242 === undefined : o.huntsVersion === 242 && instancesEnabledV241(o) && validHuntsSetupV242(o.huntsSetupV242)) &&
    (o.huntContentVersion === undefined ? o.huntContentSetupV243 === undefined : o.huntContentVersion === 243 && o.huntsVersion === 242 && validHuntContentSetupV243(o.huntContentSetupV243)) &&
    (o.questVersion === undefined ? o.questSetupV244 === undefined && o.questSetupV245 === undefined
      : o.huntsVersion === 242 && (o.questVersion === 244 ? o.questSetupV245 === undefined && validQuestSetupV244(o.questSetupV244)
        : o.questVersion === 245 && o.questSetupV244 === undefined && validQuestSetupV245(o.questSetupV245))) &&
    Array.isArray(o.companions) && o.companions.length <= 3 && o.companions.every(c => c && (c.kind === "hound" || c.kind === "recruit") &&
    typeof c.id === "string" && typeof c.name === "string" && Number.isInteger(c.bond) && c.bond >= 0 && c.bond <= 100 &&
    (c.catalogueId === undefined || (typeof c.catalogueId === "string" && c.catalogueId.length > 0 && c.catalogueId.length <= 128))) &&
    (o.convoy === null || OPEN_CONVOYS_V225.some(c => c.id === o.convoy)) && Array.isArray(o.expeditions) && o.expeditions.every(e => typeof e === "string") && o.expeditions.length <= 10 &&
    (o.net === undefined || typeof o.net === "boolean") && (o.mountBond === undefined || (Number.isInteger(o.mountBond) && o.mountBond >= 0 && o.mountBond <= 100));
}
