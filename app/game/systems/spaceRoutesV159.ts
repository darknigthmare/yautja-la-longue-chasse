import source from '../data/spaceRoutesSourceV159.json';
import {
  actSpaceHuntsV4,
  createSpaceHuntJournalV4,
  readSpaceHuntsV4,
  type SpaceHuntActionV4,
  type SpaceHuntJournalV4,
} from './spaceHuntCampaignV4';
import {
  performStationReconV3,
  readStationReconV3,
  type StationReconActionV3,
  type StationReconJournalV3,
} from './spaceStationOpsV3';
import {
  actSpaceTrafficPatrolV3,
  readSpaceTrafficJournalV3,
  type SpaceTrafficActionV3,
  type SpaceTrafficJournalV3,
} from './spaceTrafficPatrolV3';
import {
  readGalaxySurveyV1,
  scanGalaxySurveyV1,
  silenceGalaxySurveyV1,
  type GalaxySurveyJournalV1,
} from './galaxySurveyV1';
import { GALAXY_SYSTEM_REGISTRY } from '../galaxyRegistry';
import {
  readShipBoardingClosuresV9,
  type ShipBoardingClosureJournalV9,
} from './shipBoardingAftermathV9';
import {
  actStationPortV6, createStationPortJournalV6, readStationPortV6, stationPortSpecV6,
  type StationPortJournalV6, type StationPortActionV6, type StationPortContextV6,
} from './spaceStationPortV6';
import { isShipId, type ShipId } from '../shipCatalogue';
import type { SaveGame } from '../types';
import { shipReceiptV161 } from './shipReceiptV161';
import type { TemporalConsentV1 } from './temporalDepartureWarningV1';
import { activeW3S18RoutePost, type W3S18RoutePost } from './w3S18RoutePost';
import { commitOrbitalSignalV175, readOrbitalSignalJournalV175, type OrbitalSignalObservationV175, type OrbitalSignalReceiptV175 } from './orbitalSignalsV175';

/**
 * V159 — routes spatiales typées et incidents V6 entre systèmes.
 *
 * Sourcé (classeur V6, empreinte dans `spaceRoutesSourceV159.json`) :
 * - 36 incidents « Incidents des routes » SPACE-E01 → E36 : titre, déclencheur,
 *   lieu (SPACE-BASE-xx), action, deux choix « A ou B », entrée, conséquence.
 * - « Les dix bases spatiales » SPACE-BASE-01 → 10 (titres affichés au lieu).
 * - « V5 États communs » STATE5-17 personalShipOwned (depuis V161 : reçu
 *   propriétaire R2-M021 exigé, voir `shipReceiptV161.ts`), STATE5-18
 *   personalShipLocation, STATE5-19 currentWorldId, STATE5-20 travelManifest.
 * Bible (Espace : carte galactique et exploration) : routes entre systèmes,
 * trajet qui consomme du temps, incident tiré parmi les 36 selon le type de
 * route. Les quatre types et la fréquence y sont eux-mêmes marqués « proposés ».
 *
 * Proposé ici (aucune source ne le fixe) : le réseau de routes entre les
 * systèmes existants du jeu, le type de chaque route, le nombre d’étapes,
 * la répartition des 36 incidents par type, la fréquence de la route humaine,
 * et l’étape ajoutée par chaque choix (`PROPOSED_*` ci-dessous).
 */

export const SPACE_ROUTES_V159_VERSION = 1 as const;
export const SPACE_ROUTES_SOURCE_V159 = source;
const LOG_LIMIT = 64;

type SourceRow = { number: number; cells: { address: string; value: unknown }[] };
const sheet = (name: string) => source.sheets.find(item => item.name === name)!.rows as SourceRow[];
const cell = (row: SourceRow, column: string) =>
  String(row.cells.find(item => item.address === column + row.number)?.value ?? '');

export type SpaceRouteTypeV159 = 'clan' | 'humaine' | 'sauvage' | 'interdite';
export type SpaceIncidentIdV159 = `SPACE-E${string}`;

export interface SpaceBaseV159 { id: string; title: string; clan: string; nature: string; address: string }
export const SPACE_BASES_V159: readonly SpaceBaseV159[] = Object.freeze(sheet('Les dix bases spatiales')
  .filter(row => cell(row, 'A').startsWith('SPACE-BASE-')).map(row => Object.freeze({
    id: cell(row, 'A'), title: cell(row, 'B'), clan: cell(row, 'C'), nature: cell(row, 'D'),
    address: `Les dix bases spatiales!A${row.number}:D${row.number}`,
  })));

export interface SpaceIncidentV159 {
  id: SpaceIncidentIdV159; title: string; trigger: string; baseId: string; action: string;
  choices: readonly [string, string]; entry: string; consequence: string; failure: string; address: string;
}
export const SPACE_INCIDENTS_V159: readonly SpaceIncidentV159[] = Object.freeze(sheet('Incidents des routes')
  .filter(row => cell(row, 'A').startsWith('SPACE-E')).map(row => {
    const [first, second] = cell(row, 'F').split(' ou ');
    return Object.freeze({
      id: cell(row, 'A') as SpaceIncidentIdV159, title: cell(row, 'B'), trigger: cell(row, 'C'),
      baseId: cell(row, 'D'), action: cell(row, 'E'),
      choices: Object.freeze([first, second]) as readonly [string, string],
      entry: cell(row, 'G'), consequence: cell(row, 'I'), failure: cell(row, 'J'),
      address: `Incidents des routes!A${row.number}:L${row.number}`,
    });
  }));

export interface SpaceStateRuleV159 { id: string; key: string; values: string; write: string; invariant: string; address: string }
export const SPACE_STATE_RULES_V159: readonly SpaceStateRuleV159[] = Object.freeze(sheet('V5 États communs')
  .filter(row => cell(row, 'A').startsWith('STATE5-')).map(row => Object.freeze({
    id: cell(row, 'A'), key: cell(row, 'B'), values: cell(row, 'D'), write: cell(row, 'E'), invariant: cell(row, 'F'),
    address: `V5 États communs!A${row.number}:F${row.number}`,
  })));
const atlas = sheet('Atlas des mondes').find(row => cell(row, 'A') === 'PLAN02')!;
/** Atlas des mondes, colonne « Accès » (identique pour PLAN02 → PLAN24). */
export const SPACE_WORLD_ACCESS_V159 = Object.freeze({ text: cell(atlas, 'H'), address: `Atlas des mondes!H${atlas.number}` });

/** Bible : libellés et risques des types de route (le tableau y est « proposé »). */
export const SPACE_ROUTE_TYPES_V159: Readonly<Record<SpaceRouteTypeV159, {
  label: string; risk: string; typical: string; incidentEvery: number; frequencySource: 'bible-proposee' | 'propose-v159';
}>> = Object.freeze({
  clan: { label: 'Route de clan', risk: 'faible', typical: 'contrôles, escortes, messages de clan, convois de guerre', incidentEvery: 2, frequencySource: 'bible-proposee' },
  humaine: { label: 'Route humaine (commerce, colonies)', risk: 'moyen', typical: 'cargos Weyland-Yutani, patrouilles, épaves récentes, équipes de chasseurs humains', incidentEvery: 2, frequencySource: 'propose-v159' },
  sauvage: { label: 'Route sauvage', risk: 'élevé', typical: 'ceintures de débris, faune spatiale, vaisseaux contaminés par des Xénomorphes', incidentEvery: 1, frequencySource: 'bible-proposee' },
  interdite: { label: 'Route interdite', risk: 'très élevé', typical: 'anomalies, Rogue Space Tribe, Bad Bloods, échos du Warp', incidentEvery: 1, frequencySource: 'bible-proposee' },
});

/** Proposé : étapes de trajet par type de route (la bible dit seulement qu’un trajet consomme du temps). */
export const PROPOSED_ROUTE_LEGS_V159: Readonly<Record<SpaceRouteTypeV159, number>> =
  Object.freeze({ clan: 2, humaine: 3, sauvage: 3, interdite: 4 });

/**
 * Proposé : chaque incident dans un seul type de route, d’après son déclencheur
 * et les contenus typiques de la bible ; et, pour chacun des deux choix sourcés,
 * le nombre d’étapes ajoutées au trajet (la conséquence V6 « modifie le temps
 * de jeu écoulé, la route, une ressource consommée ou une relation »).
 */
export const PROPOSED_INCIDENT_PROFILE_V159: Readonly<Record<string, {
  type: SpaceRouteTypeV159; delayLegs: readonly [number, number];
}>> = Object.freeze({
  'SPACE-E01': { type: 'clan', delayLegs: [0, 1] }, 'SPACE-E02': { type: 'sauvage', delayLegs: [1, 0] },
  'SPACE-E03': { type: 'humaine', delayLegs: [1, 0] }, 'SPACE-E04': { type: 'clan', delayLegs: [1, 0] },
  'SPACE-E05': { type: 'humaine', delayLegs: [0, 1] }, 'SPACE-E06': { type: 'sauvage', delayLegs: [0, 1] },
  'SPACE-E07': { type: 'clan', delayLegs: [0, 1] }, 'SPACE-E08': { type: 'clan', delayLegs: [1, 0] },
  'SPACE-E09': { type: 'clan', delayLegs: [0, 1] }, 'SPACE-E10': { type: 'clan', delayLegs: [0, 1] },
  'SPACE-E11': { type: 'clan', delayLegs: [0, 1] }, 'SPACE-E12': { type: 'interdite', delayLegs: [0, 1] },
  'SPACE-E13': { type: 'sauvage', delayLegs: [1, 0] }, 'SPACE-E14': { type: 'clan', delayLegs: [0, 1] },
  'SPACE-E15': { type: 'clan', delayLegs: [1, 1] }, 'SPACE-E16': { type: 'sauvage', delayLegs: [0, 1] },
  'SPACE-E17': { type: 'clan', delayLegs: [1, 0] }, 'SPACE-E18': { type: 'humaine', delayLegs: [1, 1] },
  'SPACE-E19': { type: 'humaine', delayLegs: [1, 0] }, 'SPACE-E20': { type: 'sauvage', delayLegs: [1, 0] },
  'SPACE-E21': { type: 'clan', delayLegs: [1, 0] }, 'SPACE-E22': { type: 'clan', delayLegs: [0, 1] },
  'SPACE-E23': { type: 'humaine', delayLegs: [1, 0] }, 'SPACE-E24': { type: 'sauvage', delayLegs: [1, 1] },
  'SPACE-E25': { type: 'interdite', delayLegs: [1, 0] }, 'SPACE-E26': { type: 'humaine', delayLegs: [1, 0] },
  'SPACE-E27': { type: 'clan', delayLegs: [0, 1] }, 'SPACE-E28': { type: 'clan', delayLegs: [0, 0] },
  'SPACE-E29': { type: 'interdite', delayLegs: [0, 0] }, 'SPACE-E30': { type: 'interdite', delayLegs: [0, 1] },
  'SPACE-E31': { type: 'clan', delayLegs: [0, 0] }, 'SPACE-E32': { type: 'clan', delayLegs: [0, 0] },
  'SPACE-E33': { type: 'clan', delayLegs: [0, 1] }, 'SPACE-E34': { type: 'interdite', delayLegs: [0, 1] },
  'SPACE-E35': { type: 'sauvage', delayLegs: [0, 1] }, 'SPACE-E36': { type: 'interdite', delayLegs: [0, 1] },
});

export const SPACE_INCIDENT_POOLS_V159: Readonly<Record<SpaceRouteTypeV159, readonly SpaceIncidentIdV159[]>> = Object.freeze(
  Object.fromEntries((Object.keys(SPACE_ROUTE_TYPES_V159) as SpaceRouteTypeV159[]).map(type => [type, Object.freeze(
    SPACE_INCIDENTS_V159.filter(incident => PROPOSED_INCIDENT_PROFILE_V159[incident.id]?.type === type).map(incident => incident.id))]),
  ) as Record<SpaceRouteTypeV159, readonly SpaceIncidentIdV159[]>);

export interface SpaceRouteV159 { id: string; type: SpaceRouteTypeV159; systems: readonly [string, string]; legs: number }
const route = (a: string, b: string, type: SpaceRouteTypeV159): SpaceRouteV159 => Object.freeze({
  id: `route-${a.replace('system-', '')}-${b.replace('system-', '')}`, type,
  systems: Object.freeze([a, b]) as readonly [string, string], legs: PROPOSED_ROUTE_LEGS_V159[type],
});
/** Proposé : réseau tracé entre les 12 systèmes déjà présents (`galaxyRegistry.ts`). */
export const SPACE_ROUTES_V159: readonly SpaceRouteV159[] = Object.freeze([
  route('system-oseris', 'system-nivalis', 'clan'),
  route('system-nivalis', 'system-cinder', 'clan'),
  route('system-oseris', 'system-cinder', 'humaine'),
  route('system-oseris', 'system-kaail', 'clan'),
  route('system-kaail', 'system-acheron', 'humaine'),
  route('system-kaail', 'system-vardos', 'humaine'),
  route('system-acheron', 'system-vardos', 'humaine'),
  route('system-naraka', 'system-serekh', 'clan'),
  route('system-nivalis', 'system-naraka', 'sauvage'),
  route('system-cinder', 'system-pelagos', 'sauvage'),
  route('system-pelagos', 'system-mycora', 'sauvage'),
  route('system-mycora', 'system-naraka', 'sauvage'),
  route('system-vardos', 'system-umbra', 'interdite'),
  route('system-umbra', 'system-tempest', 'interdite'),
  route('system-pelagos', 'system-tempest', 'interdite'),
]);
/** Proposé : système de départ d’une ancienne sauvegarde (celui de la première chasse, Oseris-IV). */
export const PROPOSED_DEFAULT_SYSTEM_V159 = 'system-oseris';

const SYSTEM_NAMES = new Map(GALAXY_SYSTEM_REGISTRY.map(system => [system.id, system.name] as const));
export const spaceSystemNameV159 = (id: string) => SYSTEM_NAMES.get(id) ?? id;
export const spaceRouteV159 = (id: unknown) => SPACE_ROUTES_V159.find(entry => entry.id === id) ?? null;
export const spaceIncidentV159 = (id: unknown) => SPACE_INCIDENTS_V159.find(entry => entry.id === id) ?? null;
export const spaceBaseV159 = (id: unknown) => SPACE_BASES_V159.find(entry => entry.id === id) ?? null;
export const spaceRoutesFromV159 = (systemId: string) => SPACE_ROUTES_V159.filter(entry => entry.systems.includes(systemId));
const otherEnd = (entry: SpaceRouteV159, from: string) => entry.systems[0] === from ? entry.systems[1] : entry.systems[0];

export const SPACE_ROUTE_DESTINATIONS_V159 = Object.freeze(
  GALAXY_SYSTEM_REGISTRY.filter(({ id }) => SPACE_ROUTES_V159.some(route => route.systems.includes(id)))
    .map(({ id }) => id),
);

export interface SpaceItineraryV159 {
  legs: number;
  segments: readonly {
    route: SpaceRouteV159;
    fromSystemId: string;
    toSystemId: string;
  }[];
}

/** Fewest base steps on the V159 route graph, before incident delays. */
export function planSpaceRouteV159(fromSystemId: string, toSystemId: string): SpaceItineraryV159 | null {
  if (!SYSTEM_NAMES.has(fromSystemId) || !SYSTEM_NAMES.has(toSystemId)) return null;
  const pending = new Map<string, SpaceItineraryV159>([[fromSystemId, { legs: 0, segments: [] }]]);
  const visited = new Set<string>();
  while (pending.size > 0) {
    const [systemId, journey] = [...pending].sort(
      ([leftId, left], [rightId, right]) => left.legs - right.legs || leftId.localeCompare(rightId),
    )[0];
    if (systemId === toSystemId) return journey;

    pending.delete(systemId);
    visited.add(systemId);
    for (const route of spaceRoutesFromV159(systemId)) {
      const nextId = otherEnd(route, systemId);
      const legs = journey.legs + route.legs;
      if (visited.has(nextId) || legs >= (pending.get(nextId)?.legs ?? Infinity)) continue;
      pending.set(nextId, {
        legs,
        segments: [...journey.segments, { route, fromSystemId: systemId, toSystemId: nextId }],
      });
    }
  }
  return null;
}

// ---------------------------------------------------------------- state

export type SpaceShipLocationV159 =
  | { kind: 'system'; systemId: string }
  | { kind: 'route'; routeId: string; fromSystemId: string; toSystemId: string };
export interface SpaceTripIncidentV159 { incidentId: SpaceIncidentIdV159; atLeg: number; option: 0 | 1 | null }
export interface W3S18PassageAgreementV159 {
  tripId: string;
  routeId: string;
  fromSystemId: string;
  shipId: ShipId;
  sourceSha256: string;
  supplyRevision: number;
}
export interface SpaceTripV159 {
  tripId: string; routeId: string; fromSystemId: string; toSystemId: string;
  /** STATE5-20 appareil embarqué et accord du poste W3-S18 le cas échéant. */
  manifest: { shipId: ShipId; w3S18Passage?: W3S18PassageAgreementV159;
    /** Explicit confirmation at route engagement, not a gift or film date override. */
    temporalConsentV1?: TemporalConsentV1 };
  legsTotal: number; legsDone: number; incident: SpaceTripIncidentV159 | null;
}
export interface SpaceIncidentRecordV159 { tripId: string; incidentId: SpaceIncidentIdV159; option: 0 | 1; delayLegs: number }
export interface SpaceArrivalRecordV159 {
  tripId: string; routeId: string; fromSystemId: string; toSystemId: string; legs: number;
  w3S18Passage?: W3S18PassageAgreementV159;
}
export interface SpaceRoutesStateV159 {
  version: 1; ownerCreatedAt: string; tripSequence: number;
  /** STATE5-18 personalShipLocation. */
  location: SpaceShipLocationV159;
  /** STATE5-19 currentWorldId — identifiant de système du jeu, pas PLANxx. */
  currentSystemId: string;
  trip: SpaceTripV159 | null;
  incidentLog: SpaceIncidentRecordV159[];
  arrivals: SpaceArrivalRecordV159[];
  /** Explicit approval for the next departure from the real W3-S18 post. */
  w3S18Passage?: W3S18PassageAgreementV159;
  orbitalSignals?: OrbitalSignalReceiptV175[];
  /** Journal optionnel de cartographie active : aucun droit sur l'économie ni les contrats. */
  galaxySurveys?: GalaxySurveyJournalV1;
  /** Optional, additive patrol watch. A fleet sighting grants no ship ownership. */
  trafficWatchV3?: SpaceTrafficJournalV3;
  /** Optional, three-stage remote station telemetry; no imaginary docking. */
  stationReconV3?: StationReconJournalV3;
  /** Instanced planetary/station/derelict hunting reports, not campaign rewards. */
  spaceHuntsV4?: SpaceHuntJournalV4;
  /** Live station dock/room and non-repeatable vendor receipts. */
  stationPortV6?: StationPortJournalV6;
  /** Additive record of authentic route-boardings (not ship ownership). */
  boardingClosuresV9?: ShipBoardingClosureJournalV9;
}

export function createSpaceRoutesV159(ownerCreatedAt: string): SpaceRoutesStateV159 {
  return {
    version: 1, ownerCreatedAt, tripSequence: 0,
    location: { kind: 'system', systemId: PROPOSED_DEFAULT_SYSTEM_V159 },
    currentSystemId: PROPOSED_DEFAULT_SYSTEM_V159, trip: null, incidentLog: [], arrivals: [],
  };
}

/** FNV-1a 32 bits : tirage reproductible, sans hasard caché. */
export function spaceRouteHashV159(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** Incident du voyage : déterminé par l’identifiant de voyage et la route seuls. */
export function drawSpaceIncidentV159(tripId: string, routeId: string): { incidentId: SpaceIncidentIdV159; atLeg: number } | null {
  const entry = spaceRouteV159(routeId);
  if (!entry) return null;
  const hash = spaceRouteHashV159(`${tripId}|${routeId}`);
  if (hash % SPACE_ROUTE_TYPES_V159[entry.type].incidentEvery !== 0) return null;
  const pool = SPACE_INCIDENT_POOLS_V159[entry.type];
  return { incidentId: pool[(hash >>> 4) % pool.length], atLeg: 1 + ((hash >>> 12) % entry.legs) };
}
export const spaceTripIdV159 = (sequence: number) => `voyage-v159-${sequence}`;

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));
const exact = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const count = (value: unknown, max = 10_000): value is number => Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= max;
const knownSystem = (value: unknown): value is string => typeof value === 'string' && SYSTEM_NAMES.has(value);
const delayOf = (incidentId: string, option: 0 | 1) => PROPOSED_INCIDENT_PROFILE_V159[incidentId]?.delayLegs[option] ?? 0;

function optionalPassageKeys(value: Record<string, unknown>, keys: readonly string[]) {
  return exact(value, Object.hasOwn(value, 'w3S18Passage') ? [...keys, 'w3S18Passage'] : keys);
}

function readW3S18Passage(raw: unknown, tripId: string, fromSystemId: string): W3S18PassageAgreementV159 | null {
  if (!record(raw) || !exact(raw, ['tripId', 'routeId', 'fromSystemId', 'shipId', 'sourceSha256', 'supplyRevision']) ||
      raw.tripId !== tripId || raw.fromSystemId !== fromSystemId || !isShipId(raw.shipId) ||
      typeof raw.sourceSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(raw.sourceSha256) ||
      !count(raw.supplyRevision) || raw.supplyRevision === 0) return null;
  const route = spaceRouteV159(raw.routeId);
  if (!route?.systems.includes(fromSystemId)) return null;
  return {
    tripId, routeId: route.id, fromSystemId, shipId: raw.shipId,
    sourceSha256: raw.sourceSha256, supplyRevision: raw.supplyRevision,
  };
}

export function inspectSpaceRoutesV159(raw: unknown, ownerCreatedAt: string): {
  status: 'absent' | 'valid' | 'future-version' | 'invalid-save'; state: SpaceRoutesStateV159 | null;
} {
  if (raw === undefined || raw === null) return { status: 'absent', state: null };
  if (record(raw) && typeof raw.version === 'number' && raw.version > SPACE_ROUTES_V159_VERSION) return { status: 'future-version', state: null };
  const invalid = { status: 'invalid-save' as const, state: null };
  if (!record(raw) || !optionalPassageKeys(raw, ['version', 'ownerCreatedAt', 'tripSequence', 'location', 'currentSystemId', 'trip', 'incidentLog', 'arrivals',
        ...(Object.hasOwn(raw, 'orbitalSignals') ? ['orbitalSignals'] : []),
        ...(Object.hasOwn(raw, 'galaxySurveys') ? ['galaxySurveys'] : []),
        ...(Object.hasOwn(raw, 'trafficWatchV3') ? ['trafficWatchV3'] : []),
        ...(Object.hasOwn(raw, 'stationReconV3') ? ['stationReconV3'] : []),
        ...(Object.hasOwn(raw, 'spaceHuntsV4') ? ['spaceHuntsV4'] : []),
        ...(Object.hasOwn(raw, 'stationPortV6') ? ['stationPortV6'] : []),
        ...(Object.hasOwn(raw, 'boardingClosuresV9') ? ['boardingClosuresV9'] : [])]) ||
      raw.version !== 1 || typeof ownerCreatedAt !== 'string' || raw.ownerCreatedAt !== ownerCreatedAt ||
      !count(raw.tripSequence) || !knownSystem(raw.currentSystemId) ||
      !Array.isArray(raw.incidentLog) || raw.incidentLog.length > LOG_LIMIT ||
      !Array.isArray(raw.arrivals) || raw.arrivals.length > LOG_LIMIT) return invalid;
  const orbitalSignals = readOrbitalSignalJournalV175(raw.orbitalSignals);
  if (Object.hasOwn(raw, 'orbitalSignals') && !orbitalSignals) return invalid;
  const galaxySurveys = Object.hasOwn(raw, 'galaxySurveys') ? readGalaxySurveyV1(raw.galaxySurveys) : null;
  if (Object.hasOwn(raw, 'galaxySurveys') && !galaxySurveys) return invalid;
  const trafficWatchV3 = Object.hasOwn(raw, 'trafficWatchV3')
    ? readSpaceTrafficJournalV3(raw.trafficWatchV3, ownerCreatedAt)
    : null;
  if (Object.hasOwn(raw, 'trafficWatchV3') && !trafficWatchV3) return invalid;
  const stationReconV3 = Object.hasOwn(raw, 'stationReconV3')
    ? readStationReconV3(raw.stationReconV3)
    : null;
  if (Object.hasOwn(raw, 'stationReconV3') && !stationReconV3) return invalid;
  const spaceHuntsV4 = Object.hasOwn(raw, 'spaceHuntsV4')
    ? readSpaceHuntsV4(raw.spaceHuntsV4)
    : null;
  if (Object.hasOwn(raw, 'spaceHuntsV4') && !spaceHuntsV4) return invalid;
  const stationPortV6 = Object.hasOwn(raw, 'stationPortV6')
    ? readStationPortV6(raw.stationPortV6) : null;
  if (Object.hasOwn(raw, 'stationPortV6') && !stationPortV6) return invalid;
  if (stationPortV6?.active && (raw.trip !== null || !!spaceHuntsV4?.active ||
      !record(raw.location) || raw.location.kind !== 'system' ||
      !stationPortSpecV6(stationPortV6.active.stationId) ||
      !GALAXY_SYSTEM_REGISTRY.find(system => system.id === raw.currentSystemId)?.bodies.some(body =>
        body.type === 'station' && body.id === stationPortV6.active!.stationId))) return invalid;
  if (spaceHuntsV4?.active && (raw.trip !== null ||
      !record(raw.location) || raw.location.kind !== 'system' ||
      spaceHuntsV4.active.systemId !== raw.currentSystemId)) return invalid;
  const sequence = Number(raw.tripSequence);
  const boardingClosuresV9 = Object.hasOwn(raw,'boardingClosuresV9')
    ? readShipBoardingClosuresV9(raw.boardingClosuresV9,sequence)
    : null;
  if(Object.hasOwn(raw,'boardingClosuresV9')&&!boardingClosuresV9)return invalid;
  const tripIdValid = (id: unknown): id is string => typeof id === 'string' &&
    /^voyage-v159-[1-9][0-9]*$/.test(id) && Number(id.slice('voyage-v159-'.length)) <= sequence;
  const w3S18Passage = readW3S18Passage(raw.w3S18Passage, spaceTripIdV159(sequence + 1), raw.currentSystemId);
  if (Object.hasOwn(raw, 'w3S18Passage') && (!w3S18Passage || raw.trip !== null || sequence >= 10_000)) return invalid;
  // Trip
  let trip: SpaceTripV159 | null = null;
  if (raw.trip !== null) {
    const t = raw.trip;
    if (!record(t) || !exact(t, ['tripId', 'routeId', 'fromSystemId', 'toSystemId', 'manifest', 'legsTotal', 'legsDone', 'incident']) ||
        t.tripId !== spaceTripIdV159(sequence) || sequence === 0) return invalid;
    const entry = spaceRouteV159(t.routeId);
    if (!entry || !knownSystem(t.fromSystemId) || !entry.systems.includes(t.fromSystemId) ||
        t.toSystemId !== otherEnd(entry, t.fromSystemId) || t.fromSystemId !== raw.currentSystemId) return invalid;
    if (!record(t.manifest) || !exact(t.manifest, ['shipId',
      ...(Object.hasOwn(t.manifest,'w3S18Passage')?['w3S18Passage']:[]),
      ...(Object.hasOwn(t.manifest,'temporalConsentV1')?['temporalConsentV1']:[])]) ||
      !isShipId(t.manifest.shipId)) return invalid;
    const consent = t.manifest.temporalConsentV1;
    if (Object.hasOwn(t.manifest,'temporalConsentV1')) {
      if (!record(consent) || !exact(consent, ['version','ownerCreatedAt','tripId','beforeYear','afterYear','affectedIds']) ||
          consent.version!==1 || consent.ownerCreatedAt!==ownerCreatedAt || consent.tripId!==t.tripId ||
          !count(consent.beforeYear,2500) || !count(consent.afterYear,2500) ||
          Number(consent.afterYear)<=Number(consent.beforeYear) ||
          !Array.isArray(consent.affectedIds) || consent.affectedIds.length===0 || consent.affectedIds.length>5 ||
          consent.affectedIds.some(id=>typeof id!=='string'||!/^[-a-z0-9]+$/.test(id)) ||
          new Set(consent.affectedIds).size!==consent.affectedIds.length ||
          JSON.stringify(consent.affectedIds)!==JSON.stringify([...consent.affectedIds].sort())) return invalid;
    }
    const passage = readW3S18Passage(t.manifest.w3S18Passage, String(t.tripId), t.fromSystemId);
    if (Object.hasOwn(t.manifest, 'w3S18Passage') &&
        (!passage || passage.routeId !== entry.id || passage.shipId !== t.manifest.shipId)) return invalid;
    const drawn = drawSpaceIncidentV159(t.tripId, entry.id);
    let incident: SpaceTripIncidentV159 | null = null;
    let delay = 0;
    if (drawn) {
      const i = t.incident;
      if (!record(i) || !exact(i, ['incidentId', 'atLeg', 'option']) || i.incidentId !== drawn.incidentId ||
          i.atLeg !== drawn.atLeg || !(i.option === null || i.option === 0 || i.option === 1)) return invalid;
      incident = { incidentId: drawn.incidentId, atLeg: drawn.atLeg, option: i.option };
      if (i.option !== null) delay = delayOf(drawn.incidentId, i.option);
    } else if (t.incident !== null) return invalid;
    if (t.legsTotal !== entry.legs + delay || !count(t.legsDone, Number(t.legsTotal))) return invalid;
    // Incident pending: the trip cannot have gone past its leg; final leg means arrival already happened.
    if (incident && incident.option === null && Number(t.legsDone) > incident.atLeg) return invalid;
    // The last leg is only held open by the incident met on it (answered or not); otherwise arrival happened.
    if (Number(t.legsDone) === Number(t.legsTotal) && incident?.atLeg !== Number(t.legsDone)) return invalid;
    trip = { tripId: t.tripId, routeId: entry.id, fromSystemId: t.fromSystemId, toSystemId: t.toSystemId,
      manifest: { shipId: t.manifest.shipId, ...(passage ? { w3S18Passage: passage } : {}),
        ...(consent ? { temporalConsentV1: consent as unknown as TemporalConsentV1 } : {}) },
      legsTotal: Number(t.legsTotal), legsDone: Number(t.legsDone), incident };
  }
  // Location (STATE5-18) must agree with the trip.
  const l = raw.location;
  let location: SpaceShipLocationV159;
  if (record(l) && l.kind === 'system' && exact(l, ['kind', 'systemId'])) {
    if (trip || l.systemId !== raw.currentSystemId) return invalid;
    location = { kind: 'system', systemId: l.systemId };
  } else if (record(l) && l.kind === 'route' && exact(l, ['kind', 'routeId', 'fromSystemId', 'toSystemId'])) {
    if (!trip || l.routeId !== trip.routeId || l.fromSystemId !== trip.fromSystemId || l.toSystemId !== trip.toSystemId) return invalid;
    location = { kind: 'route', routeId: trip.routeId, fromSystemId: trip.fromSystemId, toSystemId: trip.toSystemId };
  } else return invalid;
  const incidentLog: SpaceIncidentRecordV159[] = [];
  for (const entry of raw.incidentLog) {
    if (!record(entry) || !exact(entry, ['tripId', 'incidentId', 'option', 'delayLegs']) || !tripIdValid(entry.tripId) ||
        !spaceIncidentV159(entry.incidentId) || (entry.option !== 0 && entry.option !== 1) ||
        entry.delayLegs !== delayOf(String(entry.incidentId), entry.option) ||
        incidentLog.some(item => item.tripId === entry.tripId)) return invalid;
    incidentLog.push({ tripId: entry.tripId, incidentId: entry.incidentId as SpaceIncidentIdV159, option: entry.option, delayLegs: Number(entry.delayLegs) });
  }
  const arrivals: SpaceArrivalRecordV159[] = [];
  for (const entry of raw.arrivals) {
    const known = record(entry) ? spaceRouteV159(entry.routeId) : null;
    if (!record(entry) || !optionalPassageKeys(entry, ['tripId', 'routeId', 'fromSystemId', 'toSystemId', 'legs']) || !known ||
        !tripIdValid(entry.tripId) || entry.tripId === trip?.tripId || !knownSystem(entry.fromSystemId) ||
        !known.systems.includes(entry.fromSystemId) || entry.toSystemId !== otherEnd(known, entry.fromSystemId) ||
        !count(entry.legs, 64) || arrivals.some(item => item.tripId === entry.tripId)) return invalid;
    const passage = readW3S18Passage(entry.w3S18Passage, entry.tripId, entry.fromSystemId);
    if (Object.hasOwn(entry, 'w3S18Passage') && (!passage || passage.routeId !== known.id)) return invalid;
    arrivals.push({ tripId: entry.tripId, routeId: known.id, fromSystemId: entry.fromSystemId, toSystemId: entry.toSystemId,
      legs: Number(entry.legs), ...(passage ? { w3S18Passage: passage } : {}) });
  }
  // A resolved incident of the active trip is logged exactly once.
  if (trip?.incident?.option !== null && trip?.incident && !incidentLog.some(item =>
    item.tripId === trip!.tripId && item.incidentId === trip!.incident!.incidentId && item.option === trip!.incident!.option)) return invalid;
  if (trip && (trip.incident?.option ?? null) === null && incidentLog.some(item => item.tripId === trip!.tripId)) return invalid;
  return { status: 'valid', state: {
    version: 1, ownerCreatedAt, tripSequence: sequence, location, currentSystemId: raw.currentSystemId,
    trip, incidentLog, arrivals, ...(w3S18Passage ? { w3S18Passage } : {}), ...(orbitalSignals ? { orbitalSignals } : {}),
    ...(galaxySurveys ? { galaxySurveys } : {}),
    ...(trafficWatchV3 ? { trafficWatchV3 } : {}),
    ...(stationReconV3 ? { stationReconV3 } : {}),
    ...(spaceHuntsV4 ? { spaceHuntsV4 } : {}),
    ...(stationPortV6 ? { stationPortV6 } : {}),
    ...(boardingClosuresV9 ? { boardingClosuresV9 } : {}),
  } };
}
export const normalizeSpaceRoutesV159 = (raw: unknown, ownerCreatedAt: string) =>
  inspectSpaceRoutesV159(raw, ownerCreatedAt).state;

// ---------------------------------------------------------------- ownership (STATE5-17)

export interface SpacePersonalShipV159 {
  owned: boolean; shipId: ShipId | null;
  source: 'recu-chantier-v89' | null; reason: string | null;
  /** Le vaisseau est amarré au Clan Ship : aucune route, même un voyage déjà engagé. */
  docked: boolean;
}
/**
 * STATE5-17 « Mission d’obtention conclue ; Déverrouiller une carte ne suffit pas » :
 * depuis V161, un voyage exige le reçu propriétaire du chantier V89 (droits remis
 * puis entrée dans le navire). Une coque débloquée ou sélectionnée dans la flotte
 * ne suffit plus. Un vaisseau amarré au Clan Ship n’est pas disponible pour une route.
 */
export function spacePersonalShipV159(
  save: Pick<SaveGame, 'createdAt' | 'profile' | 'prologue' | 'shipAcquisitionV89' | 'clanShipDocking'>,
): SpacePersonalShipV159 {
  const docked = !!save.clanShipDocking && save.clanShipDocking.status !== 'free-flight';
  if (docked) return { owned: false, shipId: null, source: null, docked,
    reason: 'Le vaisseau personnel est amarré au Clan Ship : désamarre-le avant de prendre une route.' };
  const owned = shipReceiptV161(save);
  if (owned.receipt && isShipId(owned.receipt.shipId))
    return { owned: true, shipId: owned.receipt.shipId, source: 'recu-chantier-v89', reason: null, docked };
  return { owned: false, shipId: null, source: null, docked, reason: owned.reason ?? 'Aucun vaisseau personnel possédé.' };
}

/**
 * Proposé (V161) : un voyage engagé avant V161 sans reçu (ancienne règle « coque
 * débloquée ») ou avec une autre coque peut aller jusqu’à son arrivée ; aucun
 * nouveau départ n’est accepté sans reçu. Depuis V161, `engage` inscrit toujours
 * la coque du reçu, qui ne peut plus changer : seul un voyage antérieur se trouve
 * dans ce cas.
 */
export function spaceLegacyTripV159(state: SpaceRoutesStateV159 | null, ship: SpacePersonalShipV159): boolean {
  return !!state?.trip && !ship.docked && (!ship.owned || ship.shipId !== state.trip.manifest.shipId);
}

// ---------------------------------------------------------------- actions

export type SpaceRoutesActionV159 =
  | { kind: 'engage'; routeId: string }
  | { kind: 'w3-authorize' | 'w3-engage'; routeId: string; post: W3S18RoutePost }
  | { kind: 'advance' }
  | { kind: 'choose'; option: 0 | 1 }
  | { kind: 'orbital-act'; signalId: string; flightHull: ShipId; observation: OrbitalSignalObservationV175 }
  | { kind: 'survey-pulse'; systemId: string; flightHull: ShipId; position: { x: number; y: number }; aspect: number }
  | { kind: 'survey-silence'; systemId: string; flightHull: ShipId }
  | SpaceTrafficActionV3
  | StationReconActionV3
  | SpaceHuntActionV4
  | StationPortActionV6;
export interface SpaceRoutesResultV159 {
  accepted: boolean; changed: boolean; state: SpaceRoutesStateV159 | null; message: string;
  arrivedAt?: string; incidentTriggered?: SpaceIncidentIdV159;
  stationPurchaseV6?: { gearId: import('../types').GearId; nextLevel: 1 | 2; cost: number };
}
export interface SpaceRoutesContextV159 {
  ownerCreatedAt: string;
  ship: SpacePersonalShipV159;
  /** A verified in-game epoch only; never inferred from the browser clock. */
  confirmedYear?: number | null;
  stationEconomyV6?: Pick<StationPortContextV6,'marks'|'honor'|'unlockedGearIds'|'gearUpgrades'|'completedMissionIds'>;
}

/** L’incident attend une réponse à cette étape : le trajet ne peut pas continuer. */
export function pendingSpaceIncidentV159(state: SpaceRoutesStateV159 | null): SpaceIncidentV159 | null {
  const incident = state?.trip?.incident;
  if (!incident || incident.option !== null || state!.trip!.legsDone < incident.atLeg) return null;
  return spaceIncidentV159(incident.incidentId);
}

export function actSpaceRoutesV159(raw: unknown, action: SpaceRoutesActionV159, context: SpaceRoutesContextV159): SpaceRoutesResultV159 {
  const inspected = inspectSpaceRoutesV159(raw, context.ownerCreatedAt);
  const deny = (message: string): SpaceRoutesResultV159 => ({ accepted: false, changed: false, state: inspected.state, message });
  if (inspected.status === 'future-version') return deny('Carnet de route d’une version future : il est conservé sans modification.');
  if (inspected.status === 'invalid-save') return deny('Carnet de route illisible : il est conservé sans modification.');
  const state = structuredClone(inspected.state ?? createSpaceRoutesV159(context.ownerCreatedAt));

  if (action.kind === 'station-dock' || action.kind === 'station-move' ||
      action.kind === 'station-undock' || action.kind === 'station-purchase' ||
      action.kind === 'station-service') {
    if (!context.ship.owned || !context.ship.shipId || context.ship.docked ||
        context.ship.shipId !== action.flightHull)
      return deny(context.ship.reason ?? 'Accostage impossible sans coque acquise et disponible.');
    if (state.trip || state.location.kind !== 'system' || state.spaceHuntsV4?.active)
      return deny('Termine le trajet ou la chasse déjà engagée avant cet accostage.');
    const result = actStationPortV6(state.stationPortV6 ?? createStationPortJournalV6(), action, {
      systemId: state.currentSystemId,
      shipId: context.ship.shipId,
      confirmedYear: context.confirmedYear ?? null,
      stationRecon: state.stationReconV3 ?? [],
      marks: context.stationEconomyV6?.marks ?? -1,
      honor: context.stationEconomyV6?.honor ?? -1,
      unlockedGearIds: context.stationEconomyV6?.unlockedGearIds ?? [],
      gearUpgrades: context.stationEconomyV6?.gearUpgrades ??
        { "motion-sensor": 0, "audio-decoy": 0, netgun: 0, snare: 0 },
      completedMissionIds: context.stationEconomyV6?.completedMissionIds ?? [],
    });
    if (!result.accepted) return deny(result.message);
    state.stationPortV6 = result.journal;
    return { accepted: true, changed: true, state, message: result.message,
      ...(result.purchase ? { stationPurchaseV6: result.purchase } : {}) };
  }

  // A stationary dock is an actual location. No survey, patrol watching,
  // signal collection, new hunt or route step can be performed while its
  // compartment journal is active. Undock through the station action above.
  if (state.stationPortV6?.active)
    return deny('Désamarre le vaisseau de la station avant toute action spatiale.');

  if (action.kind === 'space-hunt-start' || action.kind === 'space-hunt-settle' ||
      action.kind === 'space-hunt-cancel') {
    if (!context.ship.owned || !context.ship.shipId || context.ship.docked)
      return deny(context.ship.reason ?? 'La chasse spatiale exige une coque personnelle libre.');
    if (context.ship.shipId !== action.flightHull)
      return deny('La chasse exige la coque réellement acquise.');
    if (state.location.kind !== 'system' || state.trip || state.stationPortV6?.active)
      return deny('Termine le trajet ou désamarre de la station avant cette chasse.');
    const result = actSpaceHuntsV4(
      state.spaceHuntsV4 ?? createSpaceHuntJournalV4(), action, {
        currentSystemId: state.currentSystemId,
        shipId: context.ship.shipId,
        confirmedYear: context.confirmedYear ?? null,
        surveyRecords: state.galaxySurveys ?? [],
        stationReceipts: state.stationReconV3 ?? [],
      },
    );
    if (!result.accepted) return deny(result.message);
    state.spaceHuntsV4 = result.state;
    return { accepted: true, changed: true, state, message: result.message };
  }

  if (action.kind === 'station-scan' || action.kind === 'station-align' ||
      action.kind === 'station-archive') {
    if (!context.ship.owned || !context.ship.shipId || context.ship.docked)
      return deny(context.ship.reason ?? 'La station exige une coque personnelle libre.');
    if (context.ship.shipId !== action.flightHull)
      return deny('La station reconnaît seulement la coque acquise au chantier naval.');
    if (state.location.kind !== 'system' || state.currentSystemId !== action.systemId)
      return deny('Le vaisseau doit être présent dans le système de cette station.');
    const recorded = performStationReconV3(
      state.stationReconV3 ?? [], action, context.confirmedYear ?? null,
    );
    if (!recorded.accepted) return deny(recorded.message);
    state.stationReconV3 = recorded.journal;
    return { accepted: true, changed: true, state, message: recorded.message };
  }

  if (action.kind === 'traffic-watch' || action.kind === 'traffic-identify' ||
      action.kind === 'traffic-hail' || action.kind === 'traffic-shadow') {
    if (!context.ship.owned || !context.ship.shipId || context.ship.docked)
      return deny(context.ship.reason ?? 'La veille spatiale exige une coque personnelle libre.');
    if (context.ship.shipId !== action.flightHull)
      return deny('La veille spatiale exige la coque réellement acquise.');
    if (state.location.kind !== 'system' || state.currentSystemId !== action.systemId)
      return deny('Rejoins ce système avant de surveiller ses patrouilles.');
    const observed = actSpaceTrafficPatrolV3(
      state.trafficWatchV3 ?? [], action, context.ownerCreatedAt, context.confirmedYear ?? null,
    );
    if (!observed.accepted) return deny(observed.message);
    state.trafficWatchV3 = observed.journal;
    return { accepted: true, changed: true, state, message: observed.message };
  }

  if (action.kind === 'survey-pulse' || action.kind === 'survey-silence') {
    if (!context.ship.owned || !context.ship.shipId || context.ship.docked) {
      return deny(context.ship.reason ?? 'La cartographie exige un vaisseau personnel libre.');
    }
    if (context.ship.shipId !== action.flightHull)
      return deny('La cartographie nécessite la coque reconnue au chantier naval.');
    if (state.location.kind !== 'system' || state.currentSystemId !== action.systemId)
      return deny('Rejoins réellement ce système avant d’activer les capteurs.');
    const forbiddenApproach = spaceRoutesFromV159(action.systemId).some(route => route.type === 'interdite');
    const surveyed = action.kind === 'survey-pulse'
      ? scanGalaxySurveyV1(state.galaxySurveys ?? [], action, forbiddenApproach ? 32 : 16)
      : silenceGalaxySurveyV1(state.galaxySurveys ?? [], action.systemId);
    if (!surveyed.accepted) return deny(surveyed.message);
    state.galaxySurveys = surveyed.journal;
    return { accepted: true, changed: true, state, message: surveyed.message };
  }

  if (action.kind === 'orbital-act') {
    if (!context.ship.owned || !context.ship.shipId || context.ship.docked) {
      return deny(context.ship.reason ?? 'Le relevé exige un vaisseau personnel disponible.');
    }
    if (context.ship.shipId !== action.flightHull) return deny('Sélectionne la coque reconnue au chantier naval.');
    if (state.location.kind !== 'system') return deny('Termine le trajet intersystème avant de relever le signal.');
    const result = commitOrbitalSignalV175(state.orbitalSignals ?? [], state.location.systemId,
      context.ship.shipId, action.signalId, action.observation);
    if (!('journal' in result)) return deny(result.message);
    state.orbitalSignals = result.journal;
    return { accepted: true, changed: true, state, message: result.message };
  }

  if (action.kind === 'engage' || action.kind === 'w3-authorize' || action.kind === 'w3-engage') {
    if (state.spaceHuntsV4?.active) return deny(
      'Une chasse spatiale est engagée : conclus son rapport ou abandonne-la avant de prendre une route.');
    if (state.stationPortV6?.active) return deny(
      'Désamarre le navire de la station avant de prendre une nouvelle route.');
    if (!context.ship.owned || !context.ship.shipId) return deny(context.ship.reason ?? 'Aucun vaisseau personnel possédé.');
    if (state.trip) return deny('Un voyage est déjà engagé : il doit arriver avant d’en commencer un autre.');
    if (state.tripSequence >= 10_000) return deny('Carnet de voyage arrivé à sa limite.');
    const entry = spaceRouteV159(action.routeId);
    if (!entry || !entry.systems.includes(state.currentSystemId)) return deny('Cette route ne part pas du système où se trouve le vaisseau.');
    const tripId = spaceTripIdV159(state.tripSequence + 1);
    const passage = state.w3S18Passage;
    if (action.kind !== 'engage') {
      if (!activeW3S18RoutePost(action.post)) return deny('Accord W3-S18 indisponible : reprenez le service depuis le poste confirmé.');
      if (action.kind === 'w3-authorize') {
        if (passage?.routeId === entry.id && passage.shipId === context.ship.shipId &&
            passage.sourceSha256 === action.post.sourceSha256 && passage.supplyRevision === action.post.supplyRevision)
          return deny('L’accord de passage est déjà enregistré pour cette liaison.');
        state.w3S18Passage = {
          tripId, routeId: entry.id, fromSystemId: state.currentSystemId, shipId: context.ship.shipId,
          sourceSha256: action.post.sourceSha256, supplyRevision: action.post.supplyRevision,
        };
        return { accepted: true, changed: true, state, message: 'Accord de passage W3-S18 enregistré pour cette coque et cette liaison.' };
      }
      if (!passage || passage.routeId !== entry.id || passage.shipId !== context.ship.shipId ||
          passage.sourceSha256 !== action.post.sourceSha256 || action.post.supplyRevision < passage.supplyRevision)
        return deny('Demandez l’accord W3-S18 pour ce vaisseau et cette liaison.');
    }
    delete state.w3S18Passage;
    state.tripSequence += 1;
    const drawn = drawSpaceIncidentV159(tripId, entry.id);
    const toSystemId = otherEnd(entry, state.currentSystemId);
    state.trip = { tripId, routeId: entry.id, fromSystemId: state.currentSystemId, toSystemId,
      manifest: { shipId: context.ship.shipId, ...(action.kind === 'w3-engage' && passage ? { w3S18Passage: passage } : {}) },
      legsTotal: entry.legs, legsDone: 0,
      incident: drawn ? { ...drawn, option: null } : null };
    state.location = { kind: 'route', routeId: entry.id, fromSystemId: state.currentSystemId, toSystemId };
    return { accepted: true, changed: true, state,
      message: `${SPACE_ROUTE_TYPES_V159[entry.type].label} engagée vers ${spaceSystemNameV159(toSystemId)} : ${entry.legs} étapes.` };
  }

  const trip = state.trip;
  if (!trip) return deny('Aucun voyage engagé.');

  if (action.kind === 'choose') {
    const incident = pendingSpaceIncidentV159(state);
    if (!incident || !trip.incident) return deny('Aucun incident n’attend de réponse à cette étape.');
    if (action.option !== 0 && action.option !== 1) return deny('Choix inconnu.');
    if (state.incidentLog.some(item => item.tripId === trip.tripId)) return deny('Ce choix est déjà enregistré pour ce voyage.');
    const delayLegs = delayOf(incident.id, action.option);
    trip.incident.option = action.option;
    trip.legsTotal += delayLegs;
    state.incidentLog = [...state.incidentLog, { tripId: trip.tripId, incidentId: incident.id, option: action.option, delayLegs }].slice(-LOG_LIMIT);
    return { accepted: true, changed: true, state,
      message: `${incident.id} — « ${incident.choices[action.option]} » enregistré.${delayLegs ? ` Le trajet compte ${delayLegs} étape de plus.` : ''}` };
  }

  // advance
  if (context.ship.docked) return deny(context.ship.reason ?? 'Le vaisseau personnel est amarré au Clan Ship.');
  const legacy = spaceLegacyTripV159(state, context.ship);
  if (pendingSpaceIncidentV159(state)) return deny('Un incident attend ton choix avant de poursuivre la route.');
  if (trip.legsDone < trip.legsTotal) trip.legsDone += 1;
  if (trip.incident && trip.incident.option === null && trip.legsDone === trip.incident.atLeg) {
    return { accepted: true, changed: true, state, incidentTriggered: trip.incident.incidentId,
      message: `Étape ${trip.legsDone}/${trip.legsTotal} : incident ${trip.incident.incidentId}.` };
  }
  if (trip.legsDone < trip.legsTotal) {
    return { accepted: true, changed: true, state, message: `Étape ${trip.legsDone}/${trip.legsTotal} parcourue.` };
  }
  state.arrivals = [...state.arrivals, { tripId: trip.tripId, routeId: trip.routeId, fromSystemId: trip.fromSystemId,
    toSystemId: trip.toSystemId, legs: trip.legsTotal,
    ...(trip.manifest.w3S18Passage ? { w3S18Passage: trip.manifest.w3S18Passage } : {}) }].slice(-LOG_LIMIT);
  state.currentSystemId = trip.toSystemId;
  state.location = { kind: 'system', systemId: trip.toSystemId };
  state.trip = null;
  return { accepted: true, changed: true, state, arrivedAt: trip.toSystemId,
    message: `Arrivée : ${spaceSystemNameV159(trip.toSystemId)}.${legacy
      ? ' Voyage engagé avant l’exigence du reçu : il est achevé, mais un nouveau départ exige « Une coque vraiment acquise » conclue au chantier naval.' : ''}` };
}
