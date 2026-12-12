import { canopyIsCarriedV262, cloneCanopyCarryV262, stepCanopyCarryV262 } from './homeworldCanopyCarryV262';
/**
 * V241 · Authored local spaces of the homeworld. These are original places of
 * this game's ten regions, not reconstructions of a location from a film.
 * Entrances and metadata initialize only when requested. Level geometry is
 * built on demand in a bounded cache; legacy worlds never initialize V241 places.
 * Input replay owns visits and transitions, never a trusted saved world snapshot.
 */
import type { OpenWorldStateV225, OpenTravelInputV232, OpenEventV225, Vec } from './homeworldOpenWorldV225';
import { HOMEWORLD_REGION_IDS_V68, HOMEWORLD_REGIONS_V68, type HomeworldRegionIdV68 } from './homeworldRegionsV68';
import { LIFE_POIS_V227 } from './openWorldLifeV227';
import { OPEN_WORLD_V231, regionDistrictsV231, terrainDistrictApproachV231, terrainRoutesV231, terrainAnchorV231 } from './homeworldTerrainV231';
import { roadNetworkCollisionV237, sampleRoadTerrainV237 } from './homeworldRoadNetworkV237';
import { landmarkEntrancePlacementV241 } from './homeworldLandmarkLayoutV241';
import { eliteCollisionV242, eliteEntrancesV242, eliteZoneV242, eliteZonesV242 } from './homeworldEliteZonesV242';
import { eliteAccessV242, hasHuntThreatV242, recordHuntFeatureV242, huntBodyCollisionV242 } from './homeworldHuntsV242';
import { stepHuntCombatV242, stepEliteMovementV242 } from './homeworldHuntIntegrationV242';
import { stepHuntContentForWorldV243 } from './homeworldHuntContentIntegrationV243';
import { stepQuestsForWorldV244 } from './homeworldQuestsV244';
import { stepQuestsForWorldV245 } from './homeworldQuestsV245';
import { regionalHazardAtV243 } from './homeworldRegionalCombatV243';
import { parkedTransportCollisionV238 } from './homeworldTraversalParkingV238';
import { emptyMobilityLevels, type MobilityLevels } from './mobility/catalogue';

export type InstanceKindV241 = 'cave' | 'clan-hall' | 'capital' | 'elite-wilds';
export interface InstanceEntranceV241 extends Vec {
  id: string; label: string; kind: InstanceKindV241; region: HomeworldRegionIdV68 | null;
  zoneId: string; sourceId: string; clan: string;
  /** Existing route attachment; the visible doorway may stand beside it. */
  approach: Vec;
}
export interface InstanceFloorV241 extends Vec { width: number; height: number; kind: 'room' | 'passage' | 'bridge' }
export interface InstanceObstacleV241 extends Vec { radius: number }
export interface InstancePortalV241 extends Vec {
  id: string; label: string; kind: 'exit' | 'stairs-up' | 'stairs-down' | 'village' | 'capital';
  targetZoneId: string | null; spawn: Vec;
}
export interface InstanceFeatureV241 extends Vec { id: string; label: string; kind: 'record' | 'rest'; text: string }
export interface InstanceZoneMetadataV241 {
  id: string; complexId: string; label: string; kind: InstanceKindV241; region: HomeworldRegionIdV68 | null; level: number;
}
export interface InstanceZoneV241 extends InstanceZoneMetadataV241 {
  width: number; height: number; spawn: Vec; floors: readonly InstanceFloorV241[];
  obstacles: readonly InstanceObstacleV241[]; portals: readonly InstancePortalV241[]; features: readonly InstanceFeatureV241[];
  palette: { ground: string; wall: string; accent: string }; layout: 'gallery' | 'loop' | 'ravine' | 'branches' | 'hall' | 'elite';
}
export interface InstanceReturnPointV241 extends Vec { heading: number; elevation: number; entranceId: string;
  /** Only V242 outdoor extensions can carry the outing's original transport. */
  transportEntered?: boolean }
export interface InstancesStateV241 {
  activeZoneId: string | null; returnPoint: InstanceReturnPointV241 | null; visitedZones: string[];
  recordedFeatures: string[]; restedZones: string[]; interactHeld: boolean;
}
export const emptyInstancesV241 = (): InstancesStateV241 => ({ activeZoneId: null, returnPoint: null,
  visitedZones: [], recordedFeatures: [], restedZones: [], interactHeld: false });
export const instancesEnabledV241 = (state: { worldVersion?: number; explorationVersion?: number; roadNetworkVersion?: number;
  traversalMobilityVersion?: number; instancesVersion?: number }): boolean => state.worldVersion === 231 && state.explorationVersion === 232 &&
    state.roadNetworkVersion === 237 && state.traversalMobilityVersion === 238 && state.instancesVersion === 241;

const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const towards = (n: number, target: number, delta: number) => n < target ? Math.min(n + delta, target) : Math.max(n - delta, target);
const caveNames: Readonly<Record<HomeworldRegionIdV68, string>> = {
  'cold-crown': 'Grottes du Dernier Givre', 'storm-chain': 'Cavernes des Trois Tonnerres',
  'leviathan-coast': 'Grottes de la Marée Haute', 'forbidden-reserve': 'Galerie des Observateurs',
  'luminous-marshes': 'Cavernes des Racines Lumineuses', 'pillar-jungle': 'Grotte des Piliers Creux',
  'glass-desert': 'Fissures du Verre Noir', 'thermal-caves': 'Galeries de la Roche Chaude',
  'ash-marches': 'Tubes des Anciennes Coulées', 'first-city-ruins': 'Soubassements de la Première Cité',
};
/** An authored approach must be physically safe. A failed placement is never
 * silently teleported to the capital or carved through historical terrain. */
function safeEntrance(point: Vec): Vec {
  for (const radius of [0, 40, 80, 120, 180, 240]) for (let k = 0; k < (radius ? 16 : 1); k++) {
    const p = { x: point.x + Math.cos(k * Math.PI / 8) * radius, y: point.y + Math.sin(k * Math.PI / 8) * radius };
    if (!roadNetworkCollisionV237(p, 20, 'foot') && sampleRoadTerrainV237(p).damage === 0) return p;
  }
  throw new Error('V241: no safe entrance near ' + point.x + ',' + point.y);
}
function buildEntrances(): readonly InstanceEntranceV241[] { return Object.freeze([
  ...HOMEWORLD_REGION_IDS_V68.flatMap(region => {
    const clan = HOMEWORLD_REGIONS_V68[region].clan;
    const poi = LIFE_POIS_V227.find(p => p.region === region && (p.kind === 'village' || p.kind === 'camp'))!;
    const district = regionDistrictsV231(region)[4];
    const approach = terrainDistrictApproachV231(district);
    const route = terrainRoutesV231().find(r => r.id === 'approach-' + district.id)!;
    const start = route.points[0], separation = Math.min(region === 'first-city-ruins' ? 800 : 560, Math.max(220, distance(start, approach) * .28));
    const len = distance(start, approach) || 1;
    let cave: ReturnType<typeof landmarkEntrancePlacementV241> | null = null;
    for (const shift of [0, 400, 800, 1200, 1600, 2000]) {
      const along = Math.min(Math.max(100, len - 100), separation + shift);
      const base = safeEntrance({ x: approach.x + (start.x - approach.x) / len * along,
        y: approach.y + (start.y - approach.y) / len * along });
      try { cave = landmarkEntrancePlacementV241(base, 'cave', region); break; }
      catch (error) { if (!(error instanceof Error) || !error.message.startsWith('No supported landmark threshold')) throw error; }
    }
    if (!cave) throw new Error('V241: no supported cave entrance for ' + region);
    const hall = landmarkEntrancePlacementV241(safeEntrance(terrainAnchorV231(region, poi.at)), 'clan-hall', region);
    return [
      Object.freeze({ ...cave, id: 'cave-' + region, label: caveNames[region], kind: 'cave' as const, region,
        zoneId: 'cave-' + region + '-upper', sourceId: district.id, clan }),
      Object.freeze({ ...hall, id: 'clan-' + poi.id, label: HOMEWORLD_REGIONS_V68[region].village, kind: 'clan-hall' as const, region,
        zoneId: 'clan-' + poi.id + '-hall', sourceId: poi.id, clan }),
    ];
  }),
  Object.freeze({ ...landmarkEntrancePlacementV241(safeEntrance({ x: OPEN_WORLD_V231.capital.x - 350, y: OPEN_WORLD_V231.capital.y + 250 }), 'capital', null),
    id: 'capital-clan-heart', label: 'Maison du clan · Capitale', kind: 'capital' as const, region: null,
    zoneId: 'capital-clan-heart-hall', sourceId: 'capital', clan: 'Clan du chasseur' }),
]); }
let entrancesCache: readonly InstanceEntranceV241[] | null = null;
export const instanceEntrancesV241 = (context?: { huntsVersion?: number }): readonly InstanceEntranceV241[] => {
  const entries = entrancesCache ??= buildEntrances();
  return context?.huntsVersion === 242 ? [...entries, ...eliteEntrancesV242()] : entries;
};
export const instanceEntranceV241 = (id: string): InstanceEntranceV241 | null => instanceEntrancesV241().find(entry => entry.id === id)
  ?? (id.startsWith('elite-') ? eliteEntrancesV242().find(entry => entry.id === id) ?? null : null);
function buildMetadata(): readonly InstanceZoneMetadataV241[] { return Object.freeze(instanceEntrancesV241().flatMap<InstanceZoneMetadataV241>(entry => entry.kind === 'cave' ? [
  { id: entry.zoneId, complexId: entry.id, label: entry.label + ' · Galerie haute', kind: entry.kind, region: entry.region, level: -1 },
  { id: entry.id + '-lower', complexId: entry.id, label: entry.label + ' · Chambre profonde', kind: entry.kind, region: entry.region, level: -2 },
] : [{ id: entry.zoneId, complexId: entry.id, label: entry.label + ' · Salle d’accueil', kind: entry.kind, region: entry.region, level: 0 }])
  .map(value => Object.freeze(value))); }
let metadataCache: readonly InstanceZoneMetadataV241[] | null = null;
export const instanceZoneMetadataV241 = (context?: { huntsVersion?: number }): readonly InstanceZoneMetadataV241[] => {
  const metadata = metadataCache ??= buildMetadata();
  return context?.huntsVersion === 242 ? [...metadata, ...eliteZonesV242()] : metadata;
};
const floor = (x: number, y: number, width: number, height: number, kind: InstanceFloorV241['kind'] = 'room'): InstanceFloorV241 => ({ x, y, width, height, kind });
/** Four topologies have distinct routes, not recoloured copies of one room. */
const caveFloors = (variant: number): InstanceFloorV241[] => {
  const endRooms = [floor(160, 1480, 1120, 900), floor(3520, 320, 1120, 1100)];
  if (variant === 0) return [...endRooms, floor(880, 1710, 800, 360, 'passage'), floor(1400, 880, 1150, 1200),
    floor(2280, 1080, 1520, 340, 'passage'), floor(1800, 300, 450, 900, 'passage')];
  if (variant === 1) return [...endRooms, floor(980, 1780, 2950, 360, 'passage'), floor(1030, 380, 420, 1700, 'passage'),
    floor(1300, 380, 2500, 380, 'passage'), floor(3530, 1150, 420, 950, 'passage'), floor(1980, 220, 1000, 900)];
  if (variant === 2) return [...endRooms, floor(920, 1430, 800, 400, 'passage'), floor(1360, 780, 1100, 1100),
    floor(2230, 1020, 1400, 220, 'bridge'), floor(3070, 550, 740, 1000), floor(1550, 1900, 750, 430),
    floor(1630, 1600, 300, 450, 'passage')];
  return [...endRooms, floor(840, 1220, 500, 700, 'passage'), floor(980, 420, 1360, 1080),
    floor(2100, 520, 1600, 330, 'passage'), floor(2200, 1280, 1350, 950), floor(2200, 880, 350, 600, 'passage'),
    floor(3250, 700, 400, 900, 'passage')];
};
const zones = new Map<string, InstanceZoneV241>();
export const INSTANCE_GEOMETRY_CACHE_LIMIT_V241 = 4;
export function instanceZoneV241(id: string): InstanceZoneV241 | null {
  if (id.startsWith('elite-')) return eliteZoneV242(id);
  const cached = zones.get(id); if (cached) { zones.delete(id); zones.set(id, cached); return cached; }
  const meta = instanceZoneMetadataV241().find(value => value.id === id); if (!meta) return null;
  const entrance = instanceEntranceV241(meta.complexId)!;
  const ri = meta.region ? HOMEWORLD_REGION_IDS_V68.indexOf(meta.region) : 0;
  const variant = (ri + (meta.level === -2 ? 2 : 0)) % 4;
  const isCave = meta.kind === 'cave';
  const spawn = isCave ? { x: 650, y: 2050 } : { x: 700, y: 1840 };
  const portals: InstancePortalV241[] = isCave ? [
    { id: id + '-return', label: meta.level === -1 ? 'Revenir à la traversée' : 'Remonter à la galerie haute',
      kind: meta.level === -1 ? 'exit' : 'stairs-up', x: 420, y: 2100,
      targetZoneId: meta.level === -1 ? null : entrance.zoneId, spawn: { x: 3950, y: 880 } },
    ...(meta.level === -1 ? [{ id: id + '-descent', label: 'Descendre dans la chambre profonde', kind: 'stairs-down' as const,
      x: 4160, y: 700, targetZoneId: entrance.id + '-lower', spawn: { x: 650, y: 2050 } }] : []),
  ] : [
    { id: id + '-return', label: 'Revenir à la traversée', kind: 'exit', x: 420, y: 1900, targetZoneId: null, spawn },
    { id: id + '-settlement', label: meta.region ? 'Rejoindre ' + HOMEWORLD_REGIONS_V68[meta.region].village : 'Rejoindre le monde natal',
      kind: meta.region ? 'village' : 'capital', x: 2700, y: 620, targetZoneId: null, spawn },
  ];
  const floors = isCave ? caveFloors(variant) : [floor(160, 1320, 1100, 900), floor(950, 1460, 1000, 420, 'passage'),
    floor(1640, 280, 1500, 1900), floor(980, 300, 850, 600), floor(1150, 660, 350, 1050, 'passage')];
  const recordPoint = isCave ? { x: 4160, y: 1100 } : { x: 2320, y: 1180 };
  const restPoint = isCave ? { x: 820, y: 1730 } : { x: 820, y: 1570 };
  const features: InstanceFeatureV241[] = [
    { ...recordPoint, id: id + '-record', kind: 'record', label: isCave ? 'Relever les marques de passage' : 'Consulter la mémoire du clan',
      text: isCave ? meta.level === -2 ? 'Tu consignes la chambre profonde et son chemin de retour. Les dépôts et les marques restent sur place.'
        : 'Tu relèves les bifurcations et la descente. Le relevé n’explore pas la chambre profonde à ta place.'
        : meta.region ? HOMEWORLD_REGIONS_V68[meta.region].introduction : 'La maison conserve les noms des chasseurs, les obligations du clan et les récits de retour.' },
    { ...restPoint, id: id + '-rest', kind: 'rest', label: 'Halte abritée', text: 'Le chasseur reprend son souffle dans cet abri. Son transport reste à l’extérieur.' },
  ];
  const obstacles = (isCave ? [{ x: 1100, y: 1630, radius: 65 }, { x: 4320, y: 440, radius: 92 },
    { x: 3770, y: 1220, radius: 70 }] : [{ x: 1820, y: 900, radius: 70 }, { x: 2920, y: 1680, radius: 85 }])
    .filter(p => floors.some(f => p.x > f.x + p.radius && p.y > f.y + p.radius && p.x < f.x + f.width - p.radius && p.y < f.y + f.height - p.radius));
  const definition = meta.region ? HOMEWORLD_REGIONS_V68[meta.region] : null;
  const zone: InstanceZoneV241 = Object.freeze({ ...meta, width: isCave ? 4800 : 3360, height: 2560,
    spawn: Object.freeze(spawn), floors: Object.freeze(floors.map(f => Object.freeze(f))), obstacles: Object.freeze(obstacles.map(o => Object.freeze(o))),
    portals: Object.freeze(portals.map(p => Object.freeze({ ...p, spawn: Object.freeze(p.spawn) }))), features: Object.freeze(features.map(f => Object.freeze(f))),
    palette: Object.freeze({ ground: definition?.groundColor ?? '#3f3932', wall: '#181d1b', accent: definition?.accent ?? '#d6ba80' }),
    layout: isCave ? (['gallery', 'loop', 'ravine', 'branches'] as const)[variant] : 'hall' });
  zones.set(id, zone); while (zones.size > INSTANCE_GEOMETRY_CACHE_LIMIT_V241) zones.delete(zones.keys().next().value!);
  return zone;
}
export function activeInstanceZoneV241(state: Pick<OpenWorldStateV225, 'instancesVersion' | 'instancesV241' | 'worldVersion' | 'explorationVersion' | 'roadNetworkVersion' | 'traversalMobilityVersion' | 'huntsVersion'>): InstanceZoneV241 | null {
  if (!instancesEnabledV241(state) || !state.instancesV241?.activeZoneId) return null;
  if (state.instancesV241.activeZoneId.startsWith('elite-') && state.huntsVersion !== 242) return null;
  return instanceZoneV241(state.instancesV241.activeZoneId);
}
export const instanceGeometryCacheSizeV241 = (): number => zones.size;
function solidAt(zone: InstanceZoneV241, p: Vec, radius: number): boolean {
  // Sample the perimeter against the union of floors so overlapping room/corridor
  // seams are walkable, while the footprint cannot clip a void or a wall corner.
  for (let k = -1; k < 16; k++) {
    const x = p.x + (k < 0 ? 0 : Math.cos(k * Math.PI / 8) * radius), y = p.y + (k < 0 ? 0 : Math.sin(k * Math.PI / 8) * radius);
    if (!zone.floors.some(f => x >= f.x && y >= f.y && x <= f.x + f.width && y <= f.y + f.height)) return true;
  }
  return zone.obstacles.some(o => distance(p, o) < radius + o.radius);
}
export function instanceCollisionV241(zone: InstanceZoneV241, p: Vec, radius = 10, from?: Vec): boolean {
  if (zone.kind === 'elite-wilds') return eliteCollisionV242(eliteZoneV242(zone.id)!, p, radius, from);
  if (![p.x, p.y, radius, from?.x ?? 0, from?.y ?? 0].every(Number.isFinite) || radius < 0) return true;
  const steps = from ? Math.max(1, Math.ceil(distance(from, p) / Math.max(4, radius))) : 1;
  if (steps > 2000) return true;
  for (let i = 1; i <= steps; i++) {
    const point = from ? { x: from.x + (p.x - from.x) * i / steps, y: from.y + (p.y - from.y) * i / steps } : p;
    if (solidAt(zone, point, radius)) return true;
  }
  return false;
}
export interface InstanceInteractionV241 {
  label: string; ready: boolean; reason: string | null; entrance: InstanceEntranceV241 | null;
  portal: InstancePortalV241 | null; feature: InstanceFeatureV241 | null;
}
export function instanceInteractionV241(state: OpenWorldStateV225): InstanceInteractionV241 | null {
  if (!instancesEnabledV241(state) || !state.instancesV241) return null;
  const zone = activeInstanceZoneV241(state);
  const candidate = (zone ? [...zone.portals.map(portal => ({ point: portal, portal, feature: null, entrance: null })),
    ...zone.features.map(feature => ({ point: feature, feature, portal: null, entrance: null }))]
    : instanceEntrancesV241(state).map(entrance => ({ point: entrance, entrance, portal: null, feature: null })))
    .map(item => ({ ...item, distance: distance(state, item.point) })).filter(item => item.distance <= 300)
    .sort((a, b) => a.distance - b.distance)[0];
  if (!candidate) return null;
  const { entrance, portal, feature } = candidate;
  let reason: string | null = candidate.distance > 110 ? 'Rejoins le seuil ou le point indiqué.' : null;
  if (!reason && state.health <= 0) reason = 'La traversée est terminée.';
  if (!reason && entrance && canopyIsCarriedV262(state)) reason = 'Pose le Canopy dehors : le harnais encombrant ne franchit pas ce seuil.';
  if (!reason && state.mode !== 'foot' && entrance?.kind !== 'elite-wilds' && zone?.kind !== 'elite-wilds') reason = 'Descends de ton transport pour entrer à pied.';
  if (!reason && entrance?.kind === 'elite-wilds') {
    const access = state.huntsV242 && entrance.region ? eliteAccessV242(state.huntsV242.progression, entrance.region) : null;
    reason = access?.allowed ? null : access?.reason ?? 'Cette traversée ne possède pas les autorisations des terres élites.';
  }
  if (!reason && entrance?.kind === 'elite-wilds' && state.convoy?.loaded && !state.convoy.delivered) reason = 'Livre ton convoi avant de franchir ce passage.';
  if (!reason && zone?.kind === 'elite-wilds' && feature && state.mode !== 'foot') reason = 'Descends de ton transport pour examiner ce lieu.';
  if (!reason && zone?.kind === 'elite-wilds' && portal?.kind === 'exit' && state.instancesV241.returnPoint?.transportEntered && state.mode === 'foot')
    reason = 'Reprends le transport entré avec toi avant de rejoindre la région.';
  if (!reason && zone && state.huntsVersion === 242 && state.huntsV242 && hasHuntThreatV242(state.huntsV242, zone.id, state))
    reason = 'Écarte la menace avant d’interagir ou de quitter le lieu.';
  const parkedCover = state.instancesV241.returnPoint?.transportEntered ? state.mobilityV238?.parked : null;
  if (!reason && zone && state.huntContentVersion === 243 && regionalHazardAtV243(state.huntsV242, zone.id, state,
    (point, radius, from) => instanceCollisionV241(zone, point, radius, from)
      || !!parkedCover && parkedTransportCollisionV238(parkedCover, point, radius, from), 12))
    reason = 'Éloigne-toi de l’attaque annoncée ou de sa zone persistante avant d’interagir.';
  if (!reason && Math.abs(state.speed) >= 8) reason = 'Immobilise-toi pour interagir.';
  if (!reason && !zone && Object.values(state.enemies).some(e => (e.phase === 'attack' || e.phase === 'warning') && distance(state, e) < 700))
    reason = 'Écarte la menace avant de franchir le seuil.';
  if (!reason && !zone && (roadNetworkCollisionV237(state, 10, 'foot') || sampleRoadTerrainV237(state).damage > 0 ||
    Math.abs(sampleRoadTerrainV237(state).elevation - sampleRoadTerrainV237(candidate.point).elevation) > 18 ||
    roadNetworkCollisionV237(candidate.point, 10, 'foot', state))) reason = 'Rejoins l’entrée par son accès dégagé.';
  if (!reason && zone && instanceCollisionV241(zone, candidate.point, 10, state)) reason = 'Rejoins ce point par la galerie.';
  const known = feature && state.instancesV241.recordedFeatures.includes(feature.id);
  const rested = feature?.kind === 'rest' && state.instancesV241.restedZones.includes(zone!.kind === 'elite-wilds' ? feature.id : zone!.id);
  return { entrance, portal, feature, ready: reason === null, reason,
    label: entrance ? 'Entrer · ' + entrance.label : portal ? portal.label : feature?.kind === 'rest' ? rested ? 'Relire la halte' : 'Se reposer'
      : known ? 'Relire les marques' : feature!.label };
}
function visitZone(state: OpenWorldStateV225, zoneId: string): void {
  if (!state.instancesV241!.visitedZones.includes(zoneId)) state.instancesV241!.visitedZones.push(zoneId);
  const id = 'instance-' + zoneId;
  if (!state.discovered.includes(id)) state.discovered.push(id);
}
/** Called after exterior combat priority. It consumes only a nearby entrance. */
export function interactInstanceExteriorV241(state: OpenWorldStateV225, pressed: boolean, events: OpenEventV225[]): boolean {
  const interaction = instanceInteractionV241(state);
  if (!interaction?.entrance || distance(state, interaction.entrance) > 110) return false;
  if (!pressed) return true;
  if (!interaction.ready) { state.log = interaction.reason!; events.push({ type: 'instance', action: 'refused', zoneId: null, text: state.log }); return true; }
  const entrance = interaction.entrance, zone = instanceZoneV241(entrance.zoneId)!;
  state.instancesV241!.returnPoint = { x: state.x, y: state.y, heading: state.heading, elevation: state.elevation ?? 0, entranceId: entrance.id,
    ...(entrance.kind === 'elite-wilds' ? { transportEntered: state.mode !== 'foot' } : {}) };
  state.instancesV241!.activeZoneId = zone.id;
  state.x = zone.spawn.x; state.y = zone.spawn.y; state.heading = -Math.PI / 2; state.speed = 0; state.elevation = 0;
  visitZone(state, zone.id); state.log = zone.label + (zone.kind === 'elite-wilds' ? '. Le passage de retour reste indiqué sur la carte.' : '. Le transport et les compagnons attendent à l’extérieur.');
  events.push({ type: 'instance', action: 'entered', zoneId: zone.id, text: state.log });
  return true;
}
/** Only local movement runs here. Exterior actors and parked resources are
 * unloaded from simulation until the player returns; no second world is copied. */
export function stepActiveInstanceV241(previous: OpenWorldStateV225, input: OpenTravelInputV232, levels: MobilityLevels = emptyMobilityLevels()): { state: OpenWorldStateV225; events: OpenEventV225[] } {
  const zone = activeInstanceZoneV241(previous);
  if (!zone || !previous.instancesV241?.returnPoint) throw new TypeError('V241: invalid active instance state');
  const state: OpenWorldStateV225 = { ...previous, instancesV241: { ...previous.instancesV241,
    visitedZones: [...previous.instancesV241.visitedZones], recordedFeatures: [...previous.instancesV241.recordedFeatures], restedZones: [...previous.instancesV241.restedZones] },
    ...(previous.canopyCarryV262 ? { canopyCarryV262: cloneCanopyCarryV262(previous.canopyCarryV262) } : {}),
    discovered: [...previous.discovered], ...(previous.mobilityV238 ? { mobilityV238: { ...previous.mobilityV238,
      parked: previous.mobilityV238.parked ? { ...previous.mobilityV238.parked, approach: { ...previous.mobilityV238.parked.approach } } : null } } : {}),
    ...(previous.exploration ? { exploration: { ...previous.exploration } } : {}) };
  const events: OpenEventV225[] = [], local = state.instancesV241!, dt = OPEN_WORLD_V231.step;
  input = stepCanopyCarryV262(state, input, events);
  if (state.health <= 0) return { state: { ...state, speed: 0 }, events };
  let pressed = !!input.interact && !local.interactHeld;
  local.interactHeld = !!input.interact;
  if (state.exploration) state.exploration.interactionHeld = !!input.interact;
  if (state.mobilityV238 && zone.kind !== 'elite-wilds') {
    const togglePressed = !!input.toggleMobility && !state.mobilityV238.toggleHeld;
    state.mobilityV238.toggleHeld = !!input.toggleMobility;
    if (togglePressed) { pressed = false; state.log = 'Ton transport attend à l’extérieur. Rejoins la sortie pour le reprendre.';
      events.push({ type: 'mobility', accepted: false, text: state.log }); }
  }
  if (zone.kind === 'elite-wilds') {
    if (stepEliteMovementV242(state, input, zone, levels, events)) pressed = false;
  } else {
  state.overheated = state.heat >= 98 || (state.overheated && state.heat > 40);
  const boost = !!input.boost && input.throttle > 0 && !state.overheated;
  const target = input.brake ? 0 : input.throttle * 130 * (input.throttle < 0 ? .35 : boost ? 1.35 : 1);
  state.speed = towards(state.speed, target, (input.brake ? 240 : input.throttle === 0 ? 45 : 420) * dt);
  const turn = input.steer * 4.2 * dt * (Math.abs(state.speed) > 3 ? Math.sign(state.speed) : .35);
  state.heading = Math.atan2(Math.sin(state.heading + turn), Math.cos(state.heading + turn));
  const next = { x: state.x + Math.cos(state.heading) * state.speed * dt, y: state.y + Math.sin(state.heading) * state.speed * dt };
  if (instanceCollisionV241(zone, next, 10, state) || state.huntsVersion === 242 && huntBodyCollisionV242(state.huntsV242, zone.id, next, 10, state)) state.speed = 0;
  else { state.distance += distance(state, next); state.x = next.x; state.y = next.y; }
  state.energy = clamp(state.energy - (Math.abs(state.speed) > 1 ? .05 * (boost ? 4 : 1) : -.5) * dt, 0, 100);
  state.heat = clamp(state.heat + (boost ? 16 : -12) * dt, 0, 100);
  state.hitCooldown = Math.max(0, state.hitCooldown - dt); state.hitCooldownLife = Math.max(0, state.hitCooldownLife - dt);
  }
  if (state.huntsVersion === 242) stepHuntCombatV242(state, input, zone, events);
  const questConsumed = state.questVersion === 245 ? stepQuestsForWorldV245(state, input, events)
    : state.questVersion === 244 && stepQuestsForWorldV244(state, input, events);
  if (questConsumed) pressed = false;
  if (state.huntContentVersion === 243 && stepHuntContentForWorldV243(state, questConsumed ? { ...input, interact: false } : input, events)) pressed = false;
  if (state.health <= 0 || state.mode !== 'foot' && state.condition <= 0) {
    state.speed = 0; state.tick++; events.push({ type: 'down' }); return { state, events };
  }
  if (pressed) {
    const interaction = instanceInteractionV241(state);
    if (interaction && (!interaction.ready || interaction.portal || interaction.feature)) {
      if (!interaction.ready) { state.log = interaction.reason!; events.push({ type: 'instance', action: 'refused', zoneId: zone.id, text: state.log }); }
      else if (interaction.portal) {
        const portal = interaction.portal;
        if (portal.targetZoneId) {
          const targetZone = instanceZoneV241(portal.targetZoneId)!;
          local.activeZoneId = targetZone.id; state.x = portal.spawn.x; state.y = portal.spawn.y; state.heading = -Math.PI / 2; state.speed = 0;
          visitZone(state, targetZone.id); state.log = targetZone.label;
          events.push({ type: 'instance', action: 'level', zoneId: targetZone.id, text: state.log });
        } else {
          const point = local.returnPoint!;
          state.x = point.x; state.y = point.y; state.heading = point.heading; state.elevation = point.elevation; state.speed = 0;
          local.activeZoneId = null; local.returnPoint = null; state.log = 'Tu retrouves la traversée au seuil de ' + instanceEntranceV241(point.entranceId)!.label + '.';
          events.push({ type: 'instance', action: 'exited', zoneId: zone.id, text: state.log });
          if (portal.kind === 'village' && zone.region) events.push({ type: 'gate', regionId: zone.region });
          if (portal.kind === 'capital') events.push({ type: 'capital' });
        }
      } else if (interaction.feature) {
        const feature = interaction.feature;
        if (!local.recordedFeatures.includes(feature.id)) local.recordedFeatures.push(feature.id);
        if (state.huntsVersion === 242 && state.huntsV242 && feature.kind === 'record')
          state.huntsV242 = recordHuntFeatureV242(state.huntsV242, zone.id, feature.id);
        const restKey = zone.kind === 'elite-wilds' ? feature.id : zone.id;
        if (feature.kind === 'rest' && !local.restedZones.includes(restKey)) {
          local.restedZones.push(restKey); state.health = Math.min(100, state.health + 25); state.energy = Math.min(100, state.energy + 35); state.heat = Math.max(0, state.heat - 45);
          state.log = 'Halte utilisée. ' + feature.text; events.push({ type: 'rest', text: state.log });
        } else { state.log = feature.text; events.push({ type: 'instance', action: 'recorded', zoneId: zone.id, text: state.log }); }
        const id = 'instance-' + feature.id; if (!state.discovered.includes(id)) state.discovered.push(id);
      }
    }
  }
  state.tick++;
  return { state, events };
}
