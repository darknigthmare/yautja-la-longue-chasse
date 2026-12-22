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
import {
  inspectSpaceRouteHullR1C, recordSpaceRouteBattleHullR1C, routeHullForShipR1C,
  routeHullStatusR1C, serviceSpaceRouteHullR1C, SPACE_ROUTE_HULL_RESTRICTED_R1C,
  type SpaceRouteHullR1C,
} from './spaceRouteHullR1C';
import { inspectSpaceHullSupplyR1D, installSpaceHullKitR1D, type SpaceHullSupplyR1D } from './spaceHullSupplyR1D';
import {
  actRescueHomingR1E, inspectRescueHomingR1E,
  type RescueCrewProofR1E, type RescueHomingOrderR1E, type RescueHomingRecordR1E,
} from './spaceRescueHomingR1E';
import {
  actRescueSortieR1EB, inspectRescueSortieR1EB, RESCUE_SORTIE_PRICE_R1EB,
  rescueSortieClosedR1EB,
  type RescueSortieRecordR1EB, type RescueSortieOrderR1EB, type RescueSortieReadoutR1EB,
} from './spaceRescueSortieR1EB';
import {
  rescuePlayerOnPersonalHullR1EE,
  type RescuePlayerSourceObservationR1EE, type RescuePlayerWalkObservationR1EE,
} from './spaceRescueTransferR1EE';
import {clanShipHasPersonalBerth} from './clanShipDocking';
import {activeSpaceRescuePresenceR1EF} from './spaceRescuePresenceR1EF';
import {RESCUE_TRANSPORT_PRICE_R1EG} from './spaceRescueTransportR1EG';
import type {ClanShipRoomId} from './clanShipDocking';
import {
  actRescueRecoveryR1EH, inspectRescueRecoveryR1EH, currentRescueRecoveryR1EH,
  rescueRecoveryExtractionR1EH, rescueRecoveryClosedR1EH,
  RESCUE_RECOVERY_PRICE_R1EH,
  type RescueRecoveryRecordR1EH, type RescueRecoveryOrderR1EH,
  type RescueRecoveryEntryObservationR1EH,
} from './spaceRescueRecoveryR1EH';
import { activeW3S18RoutePost, type W3S18RoutePost } from './w3S18RoutePost';
import { commitOrbitalSignalV175, readOrbitalSignalJournalV175, type OrbitalSignalObservationV175, type OrbitalSignalReceiptV175 } from './orbitalSignalsV175';
import { inspectChronologyArrivalClockV8, migrateChronologyArrivalClockV8,
  type ChronologyArrivalClockV8 } from './chronologyArrivalClockV8';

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
/** Original chart routes. The fifteen historical links and their IDs remain
 * unchanged so active manifests, deterministic incidents and receipts reload.
 * The nine frontier links below connect the six survey systems without
 * assigning them a clan owner, a human era or a new ship entitlement. */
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
  // Jardins Extérieurs: a return to Oseris and a loop between the three worlds.
  route('system-oseris', 'system-eryndor', 'sauvage'),
  route('system-eryndor', 'system-sequoia', 'sauvage'),
  route('system-sequoia', 'system-khar-sul', 'sauvage'),
  route('system-khar-sul', 'system-eryndor', 'sauvage'),
  // Confins des Marées: an approach from Pelagos and its own return loop.
  route('system-pelagos', 'system-aruun', 'sauvage'),
  route('system-aruun', 'system-velsith', 'sauvage'),
  route('system-velsith', 'system-thren', 'sauvage'),
  route('system-thren', 'system-aruun', 'sauvage'),
  // One frontier crossing joins the new sectors without bypassing old routes.
  route('system-khar-sul', 'system-velsith', 'sauvage'),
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
  /** SYS-02 : retrait en cours sur la route V159 déjà engagée ; aucun second voyage. */
  returnV1?: SpaceRouteReturnV1;
  /** A beacon is a recorded call, NOT a resolved rescue or free evacuation. */
  distressR1C?: { version: 1; hullInstanceId: string; atLeg: number };
}
/** Les crans sont des unités de pilotage de jeu et NON des vitesses ou distances canoniques. */
export interface SpaceRouteReturnV1 {
  version: 1;
  startedFromLeg: number;
  legsRecovered: number;
  phase: 'align' | 'burn' | 'brake';
  lateral: number;
  speed: 0 | 1 | 2;
  setbacks: number;
}
/** Un retour n'est PAS une arrivée à la destination initialement réservée. */
/** A hard correction at excessive speed strains the lateral thruster for
 * this return. The journal already records that event. A legacy offset of
 * two can always be reduced, and the next beacon can be on either side. */
export function returnSteeringRefusalV159(back: SpaceRouteReturnV1, direction: -1 | 1): string | null {
  if (back.phase !== 'align' || (direction !== -1 && direction !== 1))
    return 'La correction latérale exige la phase d’alignement et une direction valide.';
  const next = back.lateral + direction;
  if (back.setbacks > 0 && Math.abs(next) >= Math.abs(back.lateral))
    return 'Propulseur latéral endommagé. Seules les corrections vers la balise restent disponibles.';
  return Math.abs(next) > 2 ? 'Butée latérale atteinte.' : null;
}

export interface SpaceRouteRetreatRecordV1 {
  tripId: string; routeId: string;
  originSystemId: string; avoidedSystemId: string; shipId: ShipId;
  outcome: 'cancelled-before-movement' | 'returned-under-own-power';
  legsRecovered: number; setbacks: number;
}
export interface SpaceDistressSignalR1C {
  tripId: string; routeId: string; originSystemId: string;
  atLeg: number; hullInstanceId: string; status: 'sent-unacknowledged' | 'relay-acknowledged';
}
export interface SpaceIncidentRecordV159 { tripId: string; incidentId: SpaceIncidentIdV159; option: 0 | 1; delayLegs: number }
export interface SpaceArrivalRecordV159 {
  tripId: string; routeId: string; fromSystemId: string; toSystemId: string; legs: number;
  w3S18Passage?: W3S18PassageAgreementV159;
}
export interface SpaceRoutesStateV159 {
  version: 1; ownerCreatedAt: string; tripSequence: number;
  /** Calendar migration anchor plus real arrivals; departure IDs also include cancellations. */
  arrivalClockV8?: ChronologyArrivalClockV8;
  /** STATE5-18 personalShipLocation. */
  location: SpaceShipLocationV159;
  /** STATE5-19 currentWorldId — identifiant de système du jeu, pas PLANxx. */
  currentSystemId: string;
  trip: SpaceTripV159 | null;
  incidentLog: SpaceIncidentRecordV159[];
  arrivals: SpaceArrivalRecordV159[];
  /** SYS-02 : sorties avortées, gardées distinctes des arrivées et sans prime. */
  retreatLogV1?: SpaceRouteRetreatRecordV1[];
  /** Damage is tied to V161 instance, not a cosmetic ship-model ID. */
  hullConditionsR1C?: SpaceRouteHullR1C[];
  /** Portable repair kits bought at the actual Clan Ship hangar for this hull. */
  shipHullSuppliesR1D?: SpaceHullSupplyR1D;
  /** Durable signals remain in the journal even after an aborted route. */
  distressLogR1C?: SpaceDistressSignalR1C[];
  /** Radio course replayed from input orders and bound to the exact SOS. */
  rescueHomingLogR1E?: RescueHomingRecordR1E[];
  /** Original cutter: paid reservation, flight and observed player-only passage. */
  rescueSortieLogR1EB?: RescueSortieRecordR1EB[];
  /** Latest paid post-extraction rotation per SOS; the extraction never resets. */
  rescueRecoveryLogR1EH?: RescueRecoveryRecordR1EH[];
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
const lateralOffset = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= -2 && Number(value) <= 2;
const RETURN_PHASES = ['align', 'burn', 'brake'] as const;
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
  if (record(raw) && record(raw.arrivalClockV8) && typeof raw.arrivalClockV8.version === 'number' && raw.arrivalClockV8.version > 1)
    return { status: 'future-version', state: null };
  if (record(raw) && Array.isArray(raw.rescueRecoveryLogR1EH) && raw.rescueRecoveryLogR1EH.some(entry =>
    record(entry) && typeof entry.version === 'number' && entry.version > 1)) return {status:'future-version',state:null};
  const invalid = { status: 'invalid-save' as const, state: null };
  if (!record(raw) || !optionalPassageKeys(raw, ['version', 'ownerCreatedAt', 'tripSequence', 'location', 'currentSystemId', 'trip', 'incidentLog', 'arrivals',
        ...(Object.hasOwn(raw, 'arrivalClockV8') ? ['arrivalClockV8'] : []),
        ...(Object.hasOwn(raw, 'orbitalSignals') ? ['orbitalSignals'] : []),
        ...(Object.hasOwn(raw, 'galaxySurveys') ? ['galaxySurveys'] : []),
        ...(Object.hasOwn(raw, 'trafficWatchV3') ? ['trafficWatchV3'] : []),
        ...(Object.hasOwn(raw, 'stationReconV3') ? ['stationReconV3'] : []),
        ...(Object.hasOwn(raw, 'spaceHuntsV4') ? ['spaceHuntsV4'] : []),
        ...(Object.hasOwn(raw, 'stationPortV6') ? ['stationPortV6'] : []),
        ...(Object.hasOwn(raw, 'boardingClosuresV9') ? ['boardingClosuresV9'] : []),
        ...(Object.hasOwn(raw, 'retreatLogV1') ? ['retreatLogV1'] : []),
        ...(Object.hasOwn(raw, 'hullConditionsR1C') ? ['hullConditionsR1C'] : []),
        ...(Object.hasOwn(raw, 'shipHullSuppliesR1D') ? ['shipHullSuppliesR1D'] : []),
        ...(Object.hasOwn(raw, 'distressLogR1C') ? ['distressLogR1C'] : []),
        ...(Object.hasOwn(raw, 'rescueHomingLogR1E') ? ['rescueHomingLogR1E'] : []),
        ...(Object.hasOwn(raw, 'rescueRecoveryLogR1EH') ? ['rescueRecoveryLogR1EH'] : []),
        ...(Object.hasOwn(raw, 'rescueSortieLogR1EB') ? ['rescueSortieLogR1EB'] : [])]) ||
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
  const hullConditionsR1C = Object.hasOwn(raw, 'hullConditionsR1C')
    ? inspectSpaceRouteHullR1C(raw.hullConditionsR1C, ownerCreatedAt) : null;
  if (Object.hasOwn(raw, 'hullConditionsR1C') && !hullConditionsR1C) return invalid;
  const shipHullSuppliesR1D = Object.hasOwn(raw, 'shipHullSuppliesR1D')
    ? inspectSpaceHullSupplyR1D(raw.shipHullSuppliesR1D, ownerCreatedAt) : null;
  if (Object.hasOwn(raw, 'shipHullSuppliesR1D') && !shipHullSuppliesR1D) return invalid;
  const sequence = Number(raw.tripSequence);
  const boardingClosuresV9 = Object.hasOwn(raw,'boardingClosuresV9')
    ? readShipBoardingClosuresV9(raw.boardingClosuresV9,sequence)
    : null;
  if(Object.hasOwn(raw,'boardingClosuresV9')&&!boardingClosuresV9)return invalid;
  const tripIdValid = (id: unknown): id is string => typeof id === 'string' &&
    /^voyage-v159-[1-9][0-9]*$/.test(id) && Number(id.slice('voyage-v159-'.length)) <= sequence;
  if (hullConditionsR1C?.some(entry => Number(entry.lastBattleTripId.slice('voyage-v159-'.length)) > sequence)) return invalid;
  const w3S18Passage = readW3S18Passage(raw.w3S18Passage, spaceTripIdV159(sequence + 1), raw.currentSystemId);
  if (Object.hasOwn(raw, 'w3S18Passage') && (!w3S18Passage || raw.trip !== null || sequence >= 10_000)) return invalid;
  // Trip
  let trip: SpaceTripV159 | null = null;
  if (raw.trip !== null) {
    const t = raw.trip;
    if (!record(t) || !exact(t, ['tripId', 'routeId', 'fromSystemId', 'toSystemId', 'manifest', 'legsTotal', 'legsDone', 'incident',
          ...(Object.hasOwn(t, 'returnV1') ? ['returnV1'] : []),
          ...(Object.hasOwn(t, 'distressR1C') ? ['distressR1C'] : [])]) ||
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
          Number(consent.afterYear)<Number(consent.beforeYear) ||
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
    let returnV1: SpaceRouteReturnV1 | null = null;
    if (Object.hasOwn(t, 'returnV1')) {
      const back = t.returnV1;
      if (!record(back) || !exact(back, ['version', 'startedFromLeg', 'legsRecovered', 'phase', 'lateral', 'speed', 'setbacks']) ||
        back.version !== 1 || !count(back.startedFromLeg, Number(t.legsTotal)) || back.startedFromLeg === 0 ||
        back.startedFromLeg !== t.legsDone || !count(back.legsRecovered, Number(back.startedFromLeg)) ||
        !RETURN_PHASES.includes(back.phase as SpaceRouteReturnV1['phase']) ||
        !lateralOffset(back.lateral) || !count(back.speed, 2) || !count(back.setbacks) ||
        (back.phase === 'align' && (back.speed !== 0 || back.legsRecovered === back.startedFromLeg)) ||
        (back.phase === 'burn' && (back.lateral !== 0 || back.legsRecovered === back.startedFromLeg)) ||
        (back.phase === 'brake' && (back.lateral !== 0 || back.legsRecovered !== back.startedFromLeg || back.speed > 1)) ||
        (incident?.option === null && incident && incident.atLeg === back.startedFromLeg)) return invalid;
      returnV1 = { version: 1, startedFromLeg: Number(back.startedFromLeg),
        legsRecovered: Number(back.legsRecovered), phase: back.phase as SpaceRouteReturnV1['phase'],
        lateral: Number(back.lateral), speed: back.speed as SpaceRouteReturnV1['speed'],
        setbacks: Number(back.setbacks) };
    }
    let distressR1C: SpaceTripV159['distressR1C'];
    const manifestShipId = t.manifest.shipId;
    if (Object.hasOwn(t, 'distressR1C')) {
      const beacon = t.distressR1C;
      if (!record(beacon) || !exact(beacon, ['version','hullInstanceId','atLeg']) ||
        beacon.version !== 1 || typeof beacon.hullInstanceId !== 'string' ||
        !count(beacon.atLeg, Number(t.legsDone))) return invalid;
      const signalledHull = hullConditionsR1C?.find(entry =>
        entry.hullInstanceId === beacon.hullInstanceId && entry.shipId === manifestShipId);
      // The beacon is a historical event. A paid repair on this same trip may
      // raise integrity above the emission threshold without erasing its SOS.
      const repairedAfterCriticalDamage = shipHullSuppliesR1D?.hullInstanceId === beacon.hullInstanceId &&
        shipHullSuppliesR1D.shipId === manifestShipId &&
        shipHullSuppliesR1D.uses.some(use => use.tripId === t.tripId && use.before <= 15);
      if (!signalledHull || (signalledHull.integrityPercent > 15 && !repairedAfterCriticalDamage)) return invalid;
      distressR1C = {version:1, hullInstanceId:beacon.hullInstanceId,atLeg:Number(beacon.atLeg)};
    }
    trip = { tripId: t.tripId, routeId: entry.id, fromSystemId: t.fromSystemId, toSystemId: t.toSystemId,
      manifest: { shipId: t.manifest.shipId, ...(passage ? { w3S18Passage: passage } : {}),
        ...(consent ? { temporalConsentV1: consent as unknown as TemporalConsentV1 } : {}) },
      legsTotal: Number(t.legsTotal), legsDone: Number(t.legsDone), incident,
      ...(returnV1 ? { returnV1 } : {}), ...(distressR1C ? { distressR1C } : {}) };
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
  const retreatLogV1: SpaceRouteRetreatRecordV1[] = [];
  if (Object.hasOwn(raw, 'retreatLogV1')) {
    if (!Array.isArray(raw.retreatLogV1) || raw.retreatLogV1.length > LOG_LIMIT) return invalid;
    for (const value of raw.retreatLogV1) {
      const route = record(value) ? spaceRouteV159(value.routeId) : null;
      if (!record(value) || !exact(value, ['tripId', 'routeId', 'originSystemId', 'avoidedSystemId', 'shipId',
        'outcome', 'legsRecovered', 'setbacks']) || !tripIdValid(value.tripId) || !route ||
        !route.systems.includes(String(value.originSystemId)) ||
        value.avoidedSystemId !== otherEnd(route, String(value.originSystemId)) || !isShipId(value.shipId) ||
        !['cancelled-before-movement', 'returned-under-own-power'].includes(String(value.outcome)) ||
        !count(value.legsRecovered, route.legs + 1) || !count(value.setbacks) ||
        (value.outcome === 'cancelled-before-movement' && (value.legsRecovered !== 0 || value.setbacks !== 0)) ||
        (value.outcome === 'returned-under-own-power' && value.legsRecovered === 0) ||
        value.tripId === trip?.tripId || retreatLogV1.some(item => item.tripId === value.tripId) ||
        arrivals.some(item => item.tripId === value.tripId)) return invalid;
      retreatLogV1.push({
        tripId: String(value.tripId), routeId: route.id, originSystemId: String(value.originSystemId),
        avoidedSystemId: String(value.avoidedSystemId), shipId: value.shipId as ShipId,
        outcome: value.outcome as SpaceRouteRetreatRecordV1['outcome'],
        legsRecovered: Number(value.legsRecovered), setbacks: Number(value.setbacks),
      });
    }
  }
  const distressLogR1C: SpaceDistressSignalR1C[] = [];
  if (Object.hasOwn(raw, 'distressLogR1C')) {
    if (!Array.isArray(raw.distressLogR1C) || raw.distressLogR1C.length > LOG_LIMIT) return invalid;
    for (const value of raw.distressLogR1C) {
      const route = record(value) ? spaceRouteV159(value.routeId) : null;
      if (!record(value) || !exact(value, ['tripId', 'routeId', 'originSystemId', 'atLeg', 'hullInstanceId', 'status']) ||
        !tripIdValid(value.tripId) || !route || !route.systems.includes(String(value.originSystemId)) ||
        !count(value.atLeg, route.legs + 1) || typeof value.hullInstanceId !== 'string' || value.hullInstanceId.length < 1 ||
        value.hullInstanceId.length > 160 ||
        (value.status !== 'sent-unacknowledged' && value.status !== 'relay-acknowledged') ||
        distressLogR1C.some(item => item.tripId === value.tripId)) return invalid;
      distressLogR1C.push({tripId:String(value.tripId),routeId:route.id,
        originSystemId:String(value.originSystemId),atLeg:Number(value.atLeg),
        hullInstanceId:value.hullInstanceId,status:value.status as SpaceDistressSignalR1C['status']});
    }
    const currentDistress=distressLogR1C.find(signal => signal.tripId === trip?.tripId);
    if (currentDistress && (!trip?.distressR1C ||
      currentDistress.routeId !== trip.routeId ||
      currentDistress.originSystemId !== trip.fromSystemId ||
      currentDistress.hullInstanceId !== trip.distressR1C.hullInstanceId ||
      currentDistress.atLeg !== trip.distressR1C.atLeg)) return invalid;
  }
  if (trip?.distressR1C && !distressLogR1C.some(signal => signal.tripId === trip.tripId)) return invalid;
  const rescueHomingLogR1E: RescueHomingRecordR1E[]=[];
  if (Object.hasOwn(raw, 'rescueHomingLogR1E')) {
    if (!Array.isArray(raw.rescueHomingLogR1E) || raw.rescueHomingLogR1E.length > LOG_LIMIT ||
      !Object.hasOwn(raw,'distressLogR1C')) return invalid;
    for (const entry of raw.rescueHomingLogR1E) {
      const parsed=inspectRescueHomingR1E(entry,ownerCreatedAt);
      const signal=parsed.record && distressLogR1C.find(item=>item.tripId===parsed.record!.tripId);
      if (!parsed.record || !parsed.readout || !signal || !tripIdValid(parsed.record.tripId) ||
        parsed.record.routeId!==signal.routeId ||
        parsed.record.hullInstanceId!==signal.hullInstanceId || parsed.record.atLeg!==signal.atLeg ||
        (parsed.readout.phase==='acknowledged' ? signal.status!=='relay-acknowledged' :
          signal.status!=='sent-unacknowledged') ||
        rescueHomingLogR1E.some(item=>item.tripId===parsed.record!.tripId)) return invalid;
      rescueHomingLogR1E.push(parsed.record);
    }
    if (distressLogR1C.some(signal=>signal.status==='relay-acknowledged' &&
      !rescueHomingLogR1E.some(entry=>entry.tripId===signal.tripId))) return invalid;
  } else if (distressLogR1C.some(signal=>signal.status==='relay-acknowledged')) return invalid;
  const rescueSortieLogR1EB: RescueSortieRecordR1EB[] = [];
  if (Object.hasOwn(raw, 'rescueSortieLogR1EB')) {
    if (!Array.isArray(raw.rescueSortieLogR1EB) ||
      raw.rescueSortieLogR1EB.length > LOG_LIMIT ||
      !Object.hasOwn(raw, 'rescueHomingLogR1E')) return invalid;
    for (const entry of raw.rescueSortieLogR1EB) {
      if (!record(entry)) return invalid;
      const signal = distressLogR1C.find(item => item.tripId === entry.tripId);
      const radio = rescueHomingLogR1E.find(item => item.tripId === entry.tripId);
      const acknowledgment = radio ? inspectRescueHomingR1E(radio, ownerCreatedAt).readout : null;
      if (!signal || !tripIdValid(signal.tripId) || !radio || acknowledgment?.phase !== 'acknowledged' ||
        !acknowledgment.proof) return invalid;
      const inspected = inspectRescueSortieR1EB(entry, {
        ownerCreatedAt, tripId: signal.tripId, routeId: signal.routeId,
        hullInstanceId: signal.hullInstanceId, atLeg: signal.atLeg,
        sourceSystemId: signal.originSystemId,
      }, acknowledgment.proof);
      const recoveries = Array.isArray(raw.rescueRecoveryLogR1EH)
        ? raw.rescueRecoveryLogR1EH.filter(candidate => record(candidate) && candidate.extractionMissionId === inspected.record?.missionId) : [];
      const recovered = recoveries.length === 1 && !!inspected.record && !!inspected.readout &&
        inspectRescueRecoveryR1EH(recoveries[0],inspected.record,inspected.readout).readout?.phase === 'closed-returned';
      if (!inspected.record || !inspected.readout ||
        rescueSortieLogR1EB.some(item => item.tripId === signal.tripId) ||
        (!recovered && !['closed-no-extraction','closed-transport'].includes(inspected.readout.phase) &&
          trip?.tripId !== signal.tripId) ||
        (!recovered && inspected.readout.player && inspected.readout.player.stage !== 'cancelled' &&
          (trip?.legsDone !== signal.atLeg || trip?.returnV1))) return invalid;
      // F2 carries the player separately. Its source hull cannot leave the
      // rendezvous during the promised return rotation, even in an import.
      if (inspected.readout.transport && inspected.readout.transport.phase !== 'closed' &&
          (!trip || trip.legsDone !== signal.atLeg || trip.returnV1)) return invalid;
      rescueSortieLogR1EB.push(inspected.record);
    }
  }
  const rescueRecoveryLogR1EH:RescueRecoveryRecordR1EH[]=[];
  if (Object.hasOwn(raw,'rescueRecoveryLogR1EH')) {
    if (!Array.isArray(raw.rescueRecoveryLogR1EH) || raw.rescueRecoveryLogR1EH.length > LOG_LIMIT) return invalid;
    const projection={ownerCreatedAt,trip,distressLogR1C,rescueHomingLogR1E,rescueSortieLogR1EB};
    for (const candidate of raw.rescueRecoveryLogR1EH) {
      if (record(candidate) && typeof candidate.version === 'number' && candidate.version > 1)
        return {status:'future-version',state:null};
      if (!record(candidate) || typeof candidate.extractionMissionId !== 'string') return invalid;
      const extraction=rescueRecoveryExtractionR1EH(projection,candidate.extractionMissionId);
      const recovery=extraction && inspectRescueRecoveryR1EH(candidate,extraction.record,extraction.readout);
      if (!extraction || !recovery?.record || !recovery.readout ||
        rescueRecoveryLogR1EH.some(item => item.tripId === recovery.record!.tripId)) return invalid;
      if (recovery.readout.phase !== 'closed-returned' &&
        (!trip || trip.tripId !== extraction.record.tripId || trip.legsDone !== extraction.record.atLeg || trip.returnV1)) return invalid;
      if (!rescueRecoveryClosedR1EH(recovery.readout) &&
        !hullConditionsR1C?.some(hull => hull.hullInstanceId === extraction.record.hullInstanceId && hull.integrityPercent > 0)) return invalid;
      rescueRecoveryLogR1EH.push(recovery.record);
    }
  }
  // A resolved incident of the active trip is logged exactly once.
  if (trip?.incident?.option !== null && trip?.incident && !incidentLog.some(item =>
    item.tripId === trip!.tripId && item.incidentId === trip!.incident!.incidentId && item.option === trip!.incident!.option)) return invalid;
  if (trip && (trip.incident?.option ?? null) === null && incidentLog.some(item => item.tripId === trip!.tripId)) return invalid;
  const arrivalClockV8 = inspectChronologyArrivalClockV8(raw.arrivalClockV8, raw, ownerCreatedAt);
  if (Object.hasOwn(raw, 'arrivalClockV8') && arrivalClockV8.status !== 'valid') return invalid;
  return { status: 'valid', state: {
    version: 1, ownerCreatedAt, tripSequence: sequence, location, currentSystemId: raw.currentSystemId,
    trip, incidentLog, arrivals, ...(w3S18Passage ? { w3S18Passage } : {}), ...(orbitalSignals ? { orbitalSignals } : {}),
    ...(arrivalClockV8.state ? { arrivalClockV8: arrivalClockV8.state } : {}),
    ...(galaxySurveys ? { galaxySurveys } : {}),
    ...(trafficWatchV3 ? { trafficWatchV3 } : {}),
    ...(stationReconV3 ? { stationReconV3 } : {}),
    ...(spaceHuntsV4 ? { spaceHuntsV4 } : {}),
    ...(stationPortV6 ? { stationPortV6 } : {}),
    ...(boardingClosuresV9 ? { boardingClosuresV9 } : {}),
    ...(Object.hasOwn(raw, 'retreatLogV1') ? { retreatLogV1 } : {}),
    ...(hullConditionsR1C ? { hullConditionsR1C } : {}),
    ...(shipHullSuppliesR1D ? { shipHullSuppliesR1D } : {}),
    ...(Object.hasOwn(raw, 'distressLogR1C') ? { distressLogR1C } : {}),
    ...(Object.hasOwn(raw, 'rescueHomingLogR1E') ? { rescueHomingLogR1E } : {}),
    ...(Object.hasOwn(raw, 'rescueSortieLogR1EB') ? { rescueSortieLogR1EB } : {}),
    ...(Object.hasOwn(raw, 'rescueRecoveryLogR1EH') ? { rescueRecoveryLogR1EH } : {}),
  } };
}
export const normalizeSpaceRoutesV159 = (raw: unknown, ownerCreatedAt: string) =>
  inspectSpaceRoutesV159(raw, ownerCreatedAt).state;

// ---------------------------------------------------------------- ownership (STATE5-17)

export interface SpacePersonalShipV159 {
  owned: boolean; shipId: ShipId | null;
  /** Physical instance receipt from the acquisition scene, NOT a new hull grant. */
  instanceId?: string;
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
  const docked = clanShipHasPersonalBerth(save.clanShipDocking);
  if (docked) return { owned: false, shipId: null, source: null, docked,
    reason: 'Le vaisseau personnel est amarré au Clan Ship : désamarre-le avant de prendre une route.' };
  const owned = shipReceiptV161(save);
  if (owned.receipt && isShipId(owned.receipt.shipId))
    return { owned: true, shipId: owned.receipt.shipId, instanceId: owned.receipt.instanceId,
      source: 'recu-chantier-v89', reason: null, docked };
  return { owned: false, shipId: null, source: null, docked, reason: owned.reason ?? 'Aucun vaisseau personnel possédé.' };
}

/**
 * Proposé (V161) : un voyage engagé avant V161 sans reçu (ancienne règle « coque
 * débloquée ») ou avec une autre coque peut aller jusqu’à son arrivée ; aucun
 * nouveau départ n’est accepté sans reçu. Depuis V161, `engage` inscrit toujours
 * la coque du reçu, qui ne peut plus changer : seul un voyage antérieur se trouve
 * dans ce cas.
 */
/** Never apply a hull condition for a different owned hull or an unproven model. */
export function spaceHullForPersonalShipV159(
  state: SpaceRoutesStateV159 | null | undefined, ship: SpacePersonalShipV159,
): SpaceRouteHullR1C | null {
  return routeHullForShipR1C(state?.hullConditionsR1C, ship);
}

/** Read the one sortie belonging to the still-present personal hull trip.
 * A received player does not finish or move that abandoned hull's journey. */
export function currentRescueSortieReadoutR1EE(
  state: SpaceRoutesStateV159 | null | undefined,
): RescueSortieReadoutR1EB | null {
  const trip = state?.trip;
  if (!state || !trip) return null;
  const signal = state.distressLogR1C?.find(entry => entry.tripId === trip.tripId);
  const radio = state.rescueHomingLogR1E?.find(entry => entry.tripId === trip.tripId);
  const sortie = state.rescueSortieLogR1EB?.find(entry => entry.tripId === trip.tripId);
  const ack = radio ? inspectRescueHomingR1E(radio, state.ownerCreatedAt).readout?.proof : null;
  return signal && sortie && ack ? inspectRescueSortieR1EB(sortie, {
    ownerCreatedAt: state.ownerCreatedAt, tripId: signal.tripId, routeId: signal.routeId,
    hullInstanceId: signal.hullInstanceId, atLeg: signal.atLeg,
    sourceSystemId: signal.originSystemId,
  }, ack).readout : null;
}

/** Settle hull damage together with the existing incident choice in one save write. */
export function recordRouteBattleHullV159(
  state: SpaceRoutesStateV159, context: SpaceRoutesContextV159,
  evidence: {tripId: string; incidentId: string; hullLeft: number},
): SpaceRoutesStateV159 | null {
  const inspected = inspectSpaceRoutesV159(state, context.ownerCreatedAt).state;
  const trip = inspected?.trip;
  if (!inspected || !trip || !context.ship.instanceId || !context.ship.owned ||
      (!rescuePlayerOnPersonalHullR1EE(currentRescueSortieReadoutR1EE(inspected)?.player) &&
        currentRescueRecoveryR1EH(inspected)?.readout.phase !== 'closed-returned') ||
      context.ship.docked || context.ship.shipId !== trip.manifest.shipId ||
      trip.tripId !== evidence.tripId || trip.incident?.incidentId !== evidence.incidentId ||
      trip.incident.option === null ||
      !inspected.incidentLog.some(log => log.tripId === evidence.tripId && log.incidentId === evidence.incidentId)) return null;
  const entries = recordSpaceRouteBattleHullR1C(inspected.hullConditionsR1C, {
    ownerCreatedAt: context.ownerCreatedAt,
    hullInstanceId: context.ship.instanceId, shipId: trip.manifest.shipId,
    tripId: evidence.tripId, incidentId: evidence.incidentId, hullLeft: evidence.hullLeft,
  });
  if (!entries) return null;
  return { ...inspected, hullConditionsR1C: entries };
}

export function spaceLegacyTripV159(state: SpaceRoutesStateV159 | null, ship: SpacePersonalShipV159): boolean {
  return !!state?.trip && !ship.docked && (!ship.owned || ship.shipId !== state.trip.manifest.shipId);
}

// ---------------------------------------------------------------- actions

export type SpaceRoutesActionV159 =
  | { kind: 'engage'; routeId: string }
  | { kind: 'w3-authorize' | 'w3-engage'; routeId: string; post: W3S18RoutePost }
  | { kind: 'advance' }
  | { kind: 'choose'; option: 0 | 1 }
  | { kind: 'cancel-before-movement' | 'begin-return' | 'return-align' | 'return-burn' | 'return-dock' }
  | { kind: 'return-steer' | 'return-throttle'; direction: -1 | 1 }
  | { kind: 'hull-diagnose' | 'hull-stabilize' | 'send-distress' | 'install-hull-kit' }
  | { kind: 'rescue-homing'; command:'turn'|'band'; direction:-1|1 }
  | { kind: 'rescue-homing'; command:'scan'|'transmit'|'request-clan'|'reset' }
  | { kind: 'rescue-sortie'; command:Exclude<RescueSortieOrderR1EB['kind'],
      'pilot-steer'|'pilot-throttle'|'dock-align'|'player-transfer-enter'|'player-transfer-step'|'player-reception-step'|
      'intervention-move'|'intervention-door'|'transport-room'> }
  | { kind: 'rescue-sortie'; command:'pilot-steer'|'pilot-throttle'|'dock-align'; direction:-1|1 }
  | { kind: 'rescue-sortie'; command:'player-transfer-enter'; observation:RescuePlayerSourceObservationR1EE }
  | { kind: 'rescue-sortie'; command:'player-transfer-step'; direction:-1|1; observation:RescuePlayerWalkObservationR1EE }
  | { kind: 'rescue-sortie'; command:'player-reception-step'; observation:RescuePlayerWalkObservationR1EE }
  | { kind: 'rescue-sortie'; command:'intervention-move'; x:number; y:number }
  | { kind: 'rescue-sortie'; command:'intervention-door'; doorId:string }
  | { kind: 'rescue-sortie'; command:'transport-room'; roomId:ClanShipRoomId }
  | { kind: 'rescue-recovery'; command:'reserve'|'flight-step'|'confirm-source'|'cancel' }
  | { kind: 'rescue-recovery'; command:'enter'; observation:RescueRecoveryEntryObservationR1EH }
  | { kind: 'rescue-recovery'; command:'walk'; direction:-1|1; observation:RescuePlayerWalkObservationR1EE }
  | { kind: 'orbital-act'; signalId: string; flightHull: ShipId; observation: OrbitalSignalObservationV175 }
  | { kind: 'survey-pulse'; systemId: string; flightHull: ShipId; position: { x: number; y: number }; aspect: number }
  | { kind: 'survey-silence'; systemId: string; flightHull: ShipId }
  | SpaceTrafficActionV3
  | StationReconActionV3
  | SpaceHuntActionV4
  | StationPortActionV6;
export interface SpaceRoutesResultV159 {
  accepted: boolean; changed: boolean; state: SpaceRoutesStateV159 | null; message: string;
  arrivedAt?: string; incidentTriggered?: SpaceIncidentIdV159; withdrawnTo?: string;
  clanMarksAfterRescueR1EB?: number;
  stationPurchaseV6?: { gearId: import('../types').GearId; nextLevel: 1 | 2; cost: number };
}
export interface SpaceRoutesContextV159 {
  ownerCreatedAt: string;
  ship: SpacePersonalShipV159;
  rescueCrewProof?: RescueCrewProofR1E | null;
  /** Confirmed E receipt and current clan room, read from the campaign owner. */
  rescueRecoveryArrival?: {missionId:string;craftInstanceId:string;roomId:ClanShipRoomId} | null;
  /** Real balance from the campaign profile, not a balance generated by this subsystem. */
  clanMarks?: number;
  /** A verified in-game epoch only; never inferred from the browser clock. */
  confirmedYear?: number | null;
  /** Trusted campaign clock sample, never a timestamp supplied by the action. */
  elapsedGameMs?: number;
  stationEconomyV6?: Pick<StationPortContextV6,'marks'|'honor'|'unlockedGearIds'|'gearUpgrades'|'completedMissionIds'>;
}

/** L’incident attend une réponse à cette étape : le trajet ne peut pas continuer. */
export function pendingSpaceIncidentV159(state: SpaceRoutesStateV159 | null): SpaceIncidentV159 | null {
  const incident = state?.trip?.incident;
  if (state?.trip?.returnV1 || !incident || incident.option !== null || state!.trip!.legsDone < incident.atLeg) return null;
  return spaceIncidentV159(incident.incidentId);
}

export function actSpaceRoutesV159(raw: unknown, action: SpaceRoutesActionV159, context: SpaceRoutesContextV159): SpaceRoutesResultV159 {
  const inspected = inspectSpaceRoutesV159(raw, context.ownerCreatedAt);
  const deny = (message: string): SpaceRoutesResultV159 => ({ accepted: false, changed: false, state: inspected.state, message });
  if (inspected.status === 'future-version') return deny('Carnet de route d’une version future : il est conservé sans modification.');
  if (inspected.status === 'invalid-save') return deny('Carnet de route illisible : il est conservé sans modification.');
  if (!action || typeof action !== 'object' || !('kind' in action) || typeof action.kind !== 'string')
    return deny('Commande de route illisible.');
  const state = structuredClone(inspected.state ?? createSpaceRoutesV159(context.ownerCreatedAt));
  // Only an accepted action returns this private migration. Reading an old
  // save, a rejected command, or previewing a departure does not rewrite it.
  const arrivalClockV8 = migrateChronologyArrivalClockV8(state, context.ownerCreatedAt);
  if (!arrivalClockV8) return deny('Le compteur des arrivées est illisible : le carnet est conservé.');
  state.arrivalClockV8 = arrivalClockV8;
  const recovery=currentRescueRecoveryR1EH(state);
  if (action.kind !== 'rescue-recovery' && recovery && !rescueRecoveryClosedR1EH(recovery.readout))
    return deny('La récupération est engagée : retrouve la coque et confirme le retour à vide du cotre avant une autre opération.');
  if (action.kind !== 'rescue-sortie' && action.kind !== 'rescue-recovery' && recovery?.readout.phase !== 'closed-returned' &&
    !rescuePlayerOnPersonalHullR1EE(currentRescueSortieReadoutR1EE(state)?.player)) {
    return deny('Le chasseur a quitté sa coque. Son voyage, ses avaries et son SOS restent sur place ; aucune manœuvre ni réparation à distance.');
  }
  const hull = spaceHullForPersonalShipV159(state, context.ship);
  if (action.kind !== 'rescue-sortie' && activeSpaceRescuePresenceR1EF({
    createdAt:context.ownerCreatedAt, spaceRoutesV159:state,
  })?.interventionActive) return deny(
    'L’intervention intérieure ou le transport est engagé : retrouve ta coque et termine le retour du cotre avant une autre opération de coque.');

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
      elapsedGameMs: context.elapsedGameMs,
      stationRecon: state.stationReconV3 ?? [],
      marks: context.stationEconomyV6?.marks ?? -1,
      honor: context.stationEconomyV6?.honor ?? -1,
      unlockedGearIds: context.stationEconomyV6?.unlockedGearIds ?? [],
      gearUpgrades: context.stationEconomyV6?.gearUpgrades ??
        { "motion-sensor": 0, "audio-decoy": 0, netgun: 0, snare: 0, "wolf-trace-syringe": 0, "wolf-cleaner": 0 },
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
        elapsedGameMs: context.elapsedGameMs,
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
      state.stationReconV3 ?? [], action, context.confirmedYear ?? null, context.elapsedGameMs,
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
      ? scanGalaxySurveyV1(state.galaxySurveys ?? [], action, forbiddenApproach ? 32 : 16, context.elapsedGameMs)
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
    if (hull?.integrityPercent === 0)
      return deny('Coque détruite ou immobilisée : impossible de réserver une nouvelle route. Une récupération ou réparation réelle est nécessaire.');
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
  if (action.kind === 'rescue-recovery') {
    const extractionRecord=state.rescueSortieLogR1EB?.find(item => item.tripId === trip.tripId);
    const extraction=extractionRecord && rescueRecoveryExtractionR1EH(state,extractionRecord.missionId);
    if (!extraction || !context.ship.owned || context.ship.docked ||
      context.ship.instanceId !== extraction.record.hullInstanceId || context.ship.shipId !== trip.manifest.shipId ||
      trip.legsDone !== extraction.record.atLeg || trip.returnV1)
      return deny('La récupération exige le reçu d’extraction E et la même coque, toujours au point du SOS.');
    if (!hull || hull.integrityPercent <= 0)
      return deny('Cette coque est à 0 % : le cotre ne peut ni la réparer ni la remorquer. Aucun départ de récupération n’est possible.');
    const arrival=context.rescueRecoveryArrival;
    if ((action.command === 'reserve' || action.command === 'enter') &&
      (!arrival || arrival.missionId !== extraction.record.missionId ||
        arrival.craftInstanceId !== extraction.record.craftInstanceId || arrival.roomId !== 'hangar'))
      return deny('Rejoins le hangar du Clan Ship avec le reçu de ton arrivée par ce cotre.');
    const previous=state.rescueRecoveryLogR1EH?.find(item => item.tripId === trip.tripId) ?? null;
    const previousReadout=previous && inspectRescueRecoveryR1EH(previous,extraction.record,extraction.readout).readout;
    if (action.command === 'reserve') {
      if (previous && previousReadout?.phase !== 'cancelled')
        return deny('Une récupération est déjà préparée ou terminée pour cette coque.');
      if (!context.rescueCrewProof || !Number.isSafeInteger(context.clanMarks) ||
        Number(context.clanMarks) < RESCUE_RECOVERY_PRICE_R1EH)
        return deny('La récupération exige trois officiers disponibles à leur poste et 180 marques pour sa rotation.');
    } else if (!previous) return deny('Prépare d’abord une expédition de récupération depuis le hangar.');
    let order:RescueRecoveryOrderR1EH;
    if (action.command === 'reserve') order={kind:'reserve',proof:context.rescueCrewProof!};
    else if (action.command === 'enter') order={kind:'enter',observation:action.observation};
    else if (action.command === 'walk') order={kind:'walk',direction:action.direction,observation:action.observation};
    else order={kind:action.command};
    const result=actRescueRecoveryR1EH(action.command === 'reserve' ? null : previous,
      extraction.record,extraction.readout,order,action.command === 'reserve' ? (previous?.serial ?? 0)+1 : previous?.serial);
    if (!result) return deny('Étape de récupération impossible : le dernier emplacement confirmé reste conservé.');
    // Only a cancelled PRE-FLIGHT episode is compacted into its next paid
    // serial. It has never moved or damaged this cutter. E is never rewritten,
    // and repeated cancellations cannot exhaust the global 64-SOS journal.
    state.rescueRecoveryLogR1EH=[...(state.rescueRecoveryLogR1EH ?? []).filter(item => item.tripId !== trip.tripId),result.record];
    const messages:Record<typeof result.readout.phase,string>={
      prepared:'Rotation de récupération préparée. Rejoins à pied le seuil d’embarquement du hangar.',
      'clan-passage':'Parcours la passerelle du clan vers le cotre. Les franchissements sont sauvegardés séparément.',
      'to-source':'Le cotre rejoint la coque restée au signal, sans déplacer ni réparer celle-ci.',
      'source-passage':'Sas ouvert sur la coque retrouvée. Parcours réellement la liaison vers son seuil.',
      'returning-empty':'Le chasseur a rejoint sa coque. Ferme le sas et ramène le cotre vide avant de reprendre le voyage.',
      'closed-returned':'Retour à la coque confirmé et cotre rentré à vide. Les avaries et le SOS historiques sont conservés.',
      cancelled:'Récupération annulée au clan avant le décollage. Une nouvelle préparation payante reste possible.',
    };
    return {accepted:true,changed:true,state,message:messages[result.readout.phase],
      ...(action.command === 'reserve' ? {clanMarksAfterRescueR1EB:Number(context.clanMarks)-RESCUE_RECOVERY_PRICE_R1EH} : {})};
  }
  if (action.kind === 'install-hull-kit') {
    if (!context.ship.owned || context.ship.docked || context.ship.shipId !== trip.manifest.shipId ||
        !context.ship.instanceId) return deny('Kit inaccessible : cette coque doit être réellement acquise et en route.');
    const installed=installSpaceHullKitR1D(state.shipHullSuppliesR1D,context.ownerCreatedAt,
      {shipId:trip.manifest.shipId,instanceId:context.ship.instanceId},hull,trip.tripId);
    if (!installed) return deny('Aucun kit valide, coque diagnostiquée ou capacité de réparation disponible.');
    state.shipHullSuppliesR1D=installed.supply;
    state.hullConditionsR1C=state.hullConditionsR1C!.map(record =>
      record.hullInstanceId === context.ship.instanceId ? installed.hull : record);
    return {accepted:true,changed:true,state,message:
      `Kit ${installed.purchaseId} installé sur la coque du trajet : ${hull!.integrityPercent} % → ${installed.hull.integrityPercent} %. Diagnostic requis à nouveau avant une autre pose.`};
  }
  if (action.kind === 'hull-diagnose' || action.kind === 'hull-stabilize') {
    if (context.ship.docked || context.ship.shipId !== trip.manifest.shipId)
      return deny('Le diagnostic demande la coque du voyage en cours, non amarrée.');
    const result = serviceSpaceRouteHullR1C(state.hullConditionsR1C, context.ownerCreatedAt,
      context.ship, action.kind === 'hull-diagnose' ? 'diagnose' : 'stabilize');
    if (!result) return deny('Diagnostic ou redistribution indisponible : coque incorrecte, déjà traitée ou inutilisable.');
    state.hullConditionsR1C = result.records;
    return { accepted: true, changed: true, state, message: result.message };
  }
  if (action.kind === 'rescue-homing') {
    const signal=state.distressLogR1C?.find(entry=>entry.tripId===trip.tripId);
    if (!trip.distressR1C || !signal || signal.hullInstanceId!==trip.distressR1C.hullInstanceId ||
        !hull || hull.hullInstanceId!==signal.hullInstanceId ||
        context.ship.docked || !context.ship.owned || context.ship.shipId!==trip.manifest.shipId)
      return deny('La console de triangulation exige la détresse de cette coque et de ce trajet.');
    const origin={ownerCreatedAt:context.ownerCreatedAt,tripId:trip.tripId,
      routeId:trip.routeId,hullInstanceId:signal.hullInstanceId,atLeg:signal.atLeg};
    const current=state.rescueHomingLogR1E?.find(entry=>entry.tripId===trip.tripId)??null;
    if (action.command==='reset') {
      const radio=current?inspectRescueHomingR1E(current,context.ownerCreatedAt).readout:null;
      if (!current || !radio || radio.phase==='acknowledged')
        return deny('Réinitialisation indisponible : aucune tentative ou réponse du clan déjà confirmée.');
      state.rescueHomingLogR1E=(state.rescueHomingLogR1E??[]).filter(entry=>entry.tripId!==trip.tripId);
      return {accepted:true,changed:true,state,message:
        'Console radio réinitialisée. Le SOS d’origine et son journal restent intacts ; aucun secours ajouté.'};
    }
    let cmd:RescueHomingOrderR1E;
    if (action.command==='turn'||action.command==='band')
      cmd={kind:action.command,direction:action.direction};
    else if (action.command==='request-clan') {
      if (!context.rescueCrewProof) return deny(
        'Aucune réponse clanique autorisée : recrutez et affectez les vrais postes de navigation, soins et confinement.');
      cmd={kind:'request-clan',proof:context.rescueCrewProof};
    } else cmd={kind:action.command};
    const updated=actRescueHomingR1E(current,origin,cmd);
    if (!updated) return deny('Ordre radio invalide, tentative déjà consignée ou seuil de commandes atteint.');
    state.rescueHomingLogR1E=[...(state.rescueHomingLogR1E??[]).filter(entry=>entry.tripId!==trip.tripId),updated.record]
      .slice(-LOG_LIMIT);
    if (updated.readout.phase==='acknowledged') {
      state.distressLogR1C=state.distressLogR1C!.map(entry=>entry.tripId===trip.tripId ?
        {...entry,status:'relay-acknowledged' as const}:entry);
    }
    const phases:Record<string,string>={search:'Recherche de fréquence et de cap',
      locked:'Signal orienté sur la balise ; transmission disponible',
      transmitted:'Signal transmis ; aucune réception clanique confirmée',
      acknowledged:'Réponse radio du clan enregistrée ; aucune navette ni évacuation encore constatée'};
    return {accepted:true,changed:true,state,message:phases[updated.readout.phase]};
  }
  if (action.kind === 'rescue-sortie') {
    const signal = state.distressLogR1C?.find(entry => entry.tripId === trip.tripId);
    const radio = state.rescueHomingLogR1E?.find(entry => entry.tripId === trip.tripId);
    const acknowledgement = radio ? inspectRescueHomingR1E(radio, context.ownerCreatedAt).readout : null;
    if (!signal || !trip.distressR1C || !radio ||
      acknowledgement?.phase !== 'acknowledged' || !acknowledgement.proof ||
      signal.status !== 'relay-acknowledged' ||
      signal.hullInstanceId !== trip.distressR1C.hullInstanceId ||
      !context.ship.owned || context.ship.docked ||
      context.ship.instanceId !== signal.hullInstanceId ||
      context.ship.shipId !== trip.manifest.shipId)
      return deny('La sortie exige le SOS du voyage, son accusé clanique et la coque réellement possédée.');
    const origin = {ownerCreatedAt:context.ownerCreatedAt, tripId:signal.tripId,
      routeId:signal.routeId, hullInstanceId:signal.hullInstanceId,
      atLeg:signal.atLeg,sourceSystemId:signal.originSystemId};
    const current = state.rescueSortieLogR1EB?.find(entry => entry.tripId === signal.tripId) ?? null;
    if (action.command === 'reserve') {
      if (current || trip.returnV1 || !context.rescueCrewProof)
        return deny('Le départ du cotre exige trois postes disponibles et aucun retour déjà engagé.');
      if (trip.legsDone !== signal.atLeg)
        return deny('La coque a quitté la position du SOS : départ du cotre refusé. Le signal historique est conservé.');
      if (!Number.isSafeInteger(context.clanMarks) ||
        Number(context.clanMarks) < RESCUE_SORTIE_PRICE_R1EB)
        return deny('Réserve de marques insuffisante pour carburant et préparation du cotre de secours.');
    } else if (!current) return deny('Aucun cotre réservé sur ce signal.');
    if (action.command === 'transport-confirm' && (!Number.isSafeInteger(context.clanMarks) ||
        Number(context.clanMarks) < RESCUE_TRANSPORT_PRICE_R1EG))
      return deny('La préparation du passage au clan et de sa rotation de retour exige ' +
        RESCUE_TRANSPORT_PRICE_R1EG + ' marques disponibles avant le départ.');
    if (trip.legsDone !== signal.atLeg && (action.command.startsWith('intervention-') || action.command.startsWith('transport-') ||
      ['dock-start','dock-approach','dock-clamp-port',
      'dock-clamp-starboard','dock-seal','dock-equalize','dock-open','player-transfer-enter',
      'player-transfer-step'].includes(action.command)))
      return deny('La coque ne se trouve plus à la position du SOS. Dégage le sas si nécessaire et ramène le cotre.');
    let command:RescueSortieOrderR1EB;
    if (action.command === 'reserve') command = {kind:'reserve',proof:context.rescueCrewProof!};
    else if (action.command === 'pilot-steer' || action.command === 'pilot-throttle' || action.command === 'dock-align')
      command = {kind:action.command,direction:action.direction};
    else if (action.command === 'player-transfer-step')
      command = {kind:action.command,direction:action.direction,observation:action.observation};
    else if (action.command === 'player-transfer-enter')
      command = {kind:action.command,observation:action.observation};
    else if (action.command === 'player-reception-step')
      command = {kind:action.command,observation:action.observation};
    else if (action.command === 'intervention-move') command = {kind:action.command,x:action.x,y:action.y};
    else if (action.command === 'intervention-door') command = {kind:action.command,doorId:action.doorId};
    else if (action.command === 'transport-room') command = {kind:action.command,roomId:action.roomId};
    else if (action.command === 'transport-confirm' || action.command === 'transport-step' ||
      action.command === 'transport-disembark-clan' || action.command === 'transport-reboard' ||
      action.command === 'transport-disembark-source') command = {kind:action.command};
    else if (action.command === 'intervention-start' || action.command === 'intervention-assist' ||
      action.command === 'intervention-board' || action.command === 'intervention-leave-player' ||
      action.command === 'intervention-release' || action.command === 'intervention-return-rescuer')
      command = {kind:action.command};
    else command = {kind:action.command};
    const result = actRescueSortieR1EB(current,origin,acknowledgement.proof,command);
    if (!result) return deny('Ordre de sortie invalide, équipage non prouvé ou trajet déjà terminé.');
    state.rescueSortieLogR1EB = [...(state.rescueSortieLogR1EB ?? [])
      .filter(entry => entry.tripId !== trip.tripId), result.record].slice(-LOG_LIMIT);
    const steps:Record<string,string> = {
      prepared:'Cotre original réservé : équipage confirmé et carburant préparé ; aucun décollage encore réalisé.',
      outbound:'Sortie en cours : chaque segment de vol consomme une unité de carburant.',
      'on-station':'Le cotre est stabilisé au signal. Le poste de sas contrôle l’arrimage ; le journal distingue chaque franchissement du chasseur.',
      inbound:'Rappel engagé : le cotre doit encore parcourir les segments de retour.',
      'closed-no-extraction':'Cotre revenu au point de départ, sans évacuation ni remorquage.',
      'clan-hangar':'Cotre amarré au clan ; la présence du passager reste distincte de la coque personnelle.',
      'closed-transport':'Passage au clan et retour vers la coque terminés ; le cotre est rentré et son équipage libéré.',
      'at-clan-with-player':'Le cotre est revenu au hangar du clan avec le chasseur. Le débarquement doit encore être parcouru à pied.',
      'closed-player-rescued':'Le chasseur a franchi la réception du Clan Ship. Sa coque personnelle, ses avaries et son voyage restent à la position du SOS.',
    };
    const pilot = result.readout.pilot;
    const navLine = pilot
      ? ' Pilotage manuel : position ' + result.readout.legsFromBase + '/' + result.readout.legsRequired +
        ', dérive latérale ' + pilot.lateral + ', poussée ' + pilot.throttle + '/2, ' +
        'coque du cotre ' + pilot.integrityPercent + ' %, impacts ' + pilot.impacts +
        ', actions tactiques ' + pilot.tacticalTicks + '.'
      : ' Navigation segmentée historique.';
    const docking = result.readout.docking;
    const dockingPhase = docking ? ({
      survey:'inspection', approach:'approche', contact:'contact établi', clamped:'pinces verrouillées',
      sealed:'joint isolé', equalized:'pression équilibrée', open:'trappes ouvertes', clear:'séparation terminée',
    } as const)[docking.phase] : '';
    const dockingLine = docking ? ' Sas : ' + dockingPhase +
      ', séparation ' + docking.range + '/2, pinces ' +
      (docking.portClamp ? 'bâbord fixée' : 'bâbord libre') + ' / ' +
      (docking.starboardClamp ? 'tribord fixée' : 'tribord libre') +
      ', étanchéité ' + (!docking.scanned ? 'à analyser' : docking.sealUnstable ? 'suspecte' : 'prévue stable') +
      '.' : '';
    const player = result.readout.player;
    const playerLine = player ? player.stage === 'cancelled'
      ? ' Passage annulé depuis la coque personnelle.'
      : player.stage === 'transfer'
        ? ' Passage du chasseur : seuil ' + player.checkpoint + '/6 confirmé' +
          (player.checkpoint === 6 ? ' à bord du cotre.' : player.checkpoint === 0 ? ' côté coque.' : ' dans le sas.')
        : player.stage === 'reception' ? ' Réception : seuil ' + player.checkpoint + '/2 confirmé.'
          : ' Présence du chasseur confirmée dans le hangar du clan.' : '';
    const intervention = result.readout.intervention;
    const interventionLine = intervention && !player
      ? ' Intervention : Suture Noire ' + (intervention.rescuer.kind === 'cutter'
        ? 'à bord du cotre' : 'dans ' + intervention.rescuer.roomId) +
        ', chasseur ' + (intervention.player.kind === 'cutter'
          ? 'à bord du cotre' : intervention.player.kind === 'clan'
            ? 'accueilli au clan, sans sa coque' : 'dans sa coque, ' + intervention.player.roomId) +
        '. Aucun soin ni remorquage n’est accordé.' : '';
    const transportPhase = result.readout.transport ? ({
      'to-clan':'trajet vers le clan', 'clan-docked':'arrivé au hangar, débarquement attendu',
      'clan-visit':'visite du clan', 'to-source':'trajet vers ta coque',
      'source-docked':'sas rejoint, retour dans ta coque attendu',
      'returning-empty':'retour final du cotre vide', closed:'rotation terminée',
    } as const)[result.readout.transport.phase] : '';
    const transportLine = result.readout.transport
      ? ' Passage au clan : ' + transportPhase +
        '. Une rotation de retour vers la coque est comprise dans la préparation payée.' : '';
    const returnLine = result.readout.safeReturnSteps !== undefined
      ? ' Retour guidé : manœuvre ' + result.readout.safeReturnSteps +
        ' enregistrée. Le carburant, les avaries et le signal de détresse sont conservés.' : '';
    return {accepted:true,changed:true,state,message:steps[result.readout.phase] +
      ' Réserve actuelle : ' + result.readout.fuelRemaining + '/' + result.readout.fuelLoaded + '.' + navLine + dockingLine + playerLine + interventionLine + transportLine + returnLine,
      ...(action.command === 'reserve' || action.command === 'transport-confirm'
        ? {clanMarksAfterRescueR1EB:Number(context.clanMarks) - (action.command === 'reserve'
          ? RESCUE_SORTIE_PRICE_R1EB : RESCUE_TRANSPORT_PRICE_R1EG)} : {})};
  }
  if (action.kind === 'send-distress') {
    if (!hull || hull.integrityPercent > 15 || !context.ship.owned || context.ship.docked ||
      context.ship.shipId !== trip.manifest.shipId || trip.distressR1C)
      return deny('Balise de détresse indisponible, déjà transmise ou coque incorrecte.');
    trip.distressR1C = { version:1, hullInstanceId:hull.hullInstanceId, atLeg:trip.legsDone };
    state.distressLogR1C = [...(state.distressLogR1C ?? []), {
      tripId:trip.tripId,routeId:trip.routeId,originSystemId:trip.fromSystemId,
      atLeg:trip.legsDone,hullInstanceId:hull.hullInstanceId,status:'sent-unacknowledged' as const,
    }].slice(-LOG_LIMIT);
    // Keep bounded R1E logs in lockstep with the SOS authority. Otherwise
    // distress #65 could evict an older beacon yet leave an invalid orphaned
    // radio/cutter record, making the entire campaign save unreadable.
    const retainedSignals = new Set(state.distressLogR1C.map(entry => entry.tripId));
    if (state.rescueHomingLogR1E)
      state.rescueHomingLogR1E = state.rescueHomingLogR1E.filter(entry => retainedSignals.has(entry.tripId));
    if (state.rescueSortieLogR1EB)
      state.rescueSortieLogR1EB = state.rescueSortieLogR1EB.filter(entry => retainedSignals.has(entry.tripId));
    if (state.rescueRecoveryLogR1EH)
      state.rescueRecoveryLogR1EH = state.rescueRecoveryLogR1EH.filter(entry => retainedSignals.has(entry.tripId));
    return { accepted:true,changed:true,state,message:
      'Balise de détresse enregistrée sur cette route. Aucun secours, transfert de passagers ou réparation n’est encore confirmé.' };
  }

  // A launched sortie cannot be silently erased by moving the player's ship.
  const activeSortie = state.rescueSortieLogR1EB?.find(entry => entry.tripId === trip.tripId);
  if (activeSortie) {
    const radio = state.rescueHomingLogR1E?.find(entry => entry.tripId === trip.tripId);
    const ack = radio ? inspectRescueHomingR1E(radio, context.ownerCreatedAt).readout?.proof : null;
    const signal = state.distressLogR1C?.find(entry => entry.tripId === trip.tripId);
    const sortie = ack && signal ? inspectRescueSortieR1EB(activeSortie, {
      ownerCreatedAt:context.ownerCreatedAt,tripId:signal.tripId,routeId:signal.routeId,
      hullInstanceId:signal.hullInstanceId,atLeg:signal.atLeg,
      sourceSystemId:signal.originSystemId,
    },ack).readout : null;
    if ((!sortie || !rescueSortieClosedR1EB(sortie)) && (action.kind === 'advance' ||
      action.kind === 'begin-return' || action.kind === 'cancel-before-movement' ||
      action.kind.startsWith('return-')))
      return deny('Une sortie de secours est en vol : ramenez d’abord le cotre à son origine sans effacer son équipage.');
  }
  // SYS-02 R1B — une route engagée se retire par ses segments parcourus.
  // Pas d'arrivée à la destination initiale, pas de prime et pas de nouveau voyage.
  const returnLog = (outcome: SpaceRouteRetreatRecordV1['outcome'], legsRecovered: number, setbacks: number) => {
    const record: SpaceRouteRetreatRecordV1 = {
      tripId: trip.tripId, routeId: trip.routeId, originSystemId: trip.fromSystemId,
      avoidedSystemId: trip.toSystemId, shipId: trip.manifest.shipId, outcome, legsRecovered, setbacks,
    };
    state.retreatLogV1 = [...(state.retreatLogV1 ?? []), record].slice(-LOG_LIMIT);
    state.currentSystemId = trip.fromSystemId;
    state.location = { kind: 'system', systemId: trip.fromSystemId };
    state.trip = null;
  };
  if (action.kind === 'cancel-before-movement') {
    if (context.ship.docked || trip.returnV1 || trip.legsDone !== 0)
      return deny('Annulation impossible : la coque doit être libre et aucun segment ne doit avoir été parcouru.');
    returnLog('cancelled-before-movement', 0, 0);
    return { accepted: true, changed: true, state, withdrawnTo: trip.fromSystemId,
      message: 'Route annulée avant le premier mouvement. Aucun système n’a été atteint et aucun butin attribué.' };
  }
  if (action.kind === 'begin-return') {
    if (context.ship.docked) return deny('Le vaisseau est immobilisé au Clan Ship.');
    if (hull?.integrityPercent === 0) return deny('Coque détruite : le repli motorisé est impossible. Enregistrez une détresse.');
    if (trip.returnV1) return deny('La manœuvre de repli est déjà engagée : terminez le retour.');
    if (trip.legsDone === 0) return deny('Aucun segment parcouru : annulez la route avant le mouvement.');
    if (pendingSpaceIncidentV159(state)) return deny('Résolvez d’abord l’incident rencontré avant de pouvoir vous retirer.');
    trip.returnV1 = { version: 1, startedFromLeg: trip.legsDone, legsRecovered: 0,
      phase: 'align', lateral: 1, speed: 0, setbacks: 0 };
    return { accepted: true, changed: true, state,
      message: `Repli engagé sur ${trip.legsDone} segment(s) déjà parcouru(s). Orientez la coque vers la balise de retour.` };
  }
  if (action.kind === 'return-align' || action.kind === 'return-steer' ||
      action.kind === 'return-throttle' || action.kind === 'return-burn' || action.kind === 'return-dock') {
    if (context.ship.docked) return deny('Désamarrez le vaisseau du Clan Ship avant toute manœuvre.');
    const back = trip.returnV1;
    if (!back) return deny('Aucun repli piloté en cours sur cette route.');
    if (action.kind === 'return-steer') {
      const refusal = returnSteeringRefusalV159(back, action.direction);
      if (refusal) return deny(refusal);
      back.lateral += action.direction;
      return { accepted: true, changed: true, state, message: `Écart balise : ${back.lateral}.` };
    }
    if (action.kind === 'return-align') {
      if (back.phase !== 'align' || back.lateral !== 0) return deny('Réalignez la coque sur la balise avant d’engager la poussée.');
      back.phase = 'burn';
      return { accepted: true, changed: true, state, message: 'Axe confirmé : module de poussée de retour disponible.' };
    }
    if (action.kind === 'return-throttle') {
      if (!['burn', 'brake'].includes(back.phase) || (action.direction !== -1 && action.direction !== 1))
        return deny('Commande de vitesse indisponible à cette phase.');
      const upper = back.phase === 'brake' || (hull && hull.integrityPercent <= SPACE_ROUTE_HULL_RESTRICTED_R1C) ? 1 : 2;
      if (hull && hull.integrityPercent <= SPACE_ROUTE_HULL_RESTRICTED_R1C && !hull.stabilized)
        return deny('Poussée verrouillée par sécurité : diagnostiquez et stabilisez temporairement les commandes.');
      const next = Math.max(0, Math.min(upper, back.speed + action.direction)) as SpaceRouteReturnV1['speed'];
      if (next === back.speed) return deny('Le cran de vitesse est déjà en butée.');
      back.speed = next;
      return { accepted: true, changed: true, state, message: `Poussée du repli : ${next}/2.` };
    }
    if (action.kind === 'return-burn') {
      if (back.phase !== 'burn' || back.speed === 0) return deny('Alignez puis engagez un cran de poussée avant d’avancer.');
      if (hull?.integrityPercent === 0 ||
          (hull && hull.integrityPercent <= SPACE_ROUTE_HULL_RESTRICTED_R1C && !hull.stabilized))
        return deny('La coque ne peut pas pousser en sécurité : diagnostic, mode dégradé ou balise de détresse.');
      if (back.speed > 1) {
        if (back.setbacks >= 10000) return deny('Limite d’avaries de pilotage atteinte : ce checkpoint doit être examiné.');
        back.speed = 0;
        back.lateral = 1;
        back.phase = 'align';
        back.setbacks += 1;
        return { accepted: true, changed: true, state,
          message: 'Fermeture trop rapide. Le recul de sécurité a endommagé le propulseur latéral. Reviens dans l’axe de la balise.' };
      }
      back.legsRecovered += 1;
      back.speed = back.legsRecovered === back.startedFromLeg ? 1 : 0;
      back.lateral = back.legsRecovered === back.startedFromLeg ? 0 : (back.legsRecovered % 2 ? -1 : 1);
      back.phase = back.legsRecovered === back.startedFromLeg ? 'brake' : 'align';
      return { accepted: true, changed: true, state,
        message: back.phase === 'brake' ? 'Point d’origine en vue : freinage et confirmation du quai nécessaires.' :
          `Segment de retour ${back.legsRecovered}/${back.startedFromLeg} traversé : réalignez la balise suivante.` };
    }
    if (back.phase !== 'brake' || back.speed !== 0 || back.legsRecovered !== back.startedFromLeg)
      return deny('Freinez à vitesse nulle au point d’origine avant de valider le retour.');
    returnLog('returned-under-own-power', back.legsRecovered, back.setbacks);
    return { accepted: true, changed: true, state, withdrawnTo: trip.fromSystemId,
      message: `Retour confirmé à ${spaceSystemNameV159(trip.fromSystemId)}. La destination n’a pas été atteinte ; les rencontres et pertes déjà enregistrées subsistent.` };
  }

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
      message: `${incident.id} — « ${incident.choices[action.option]} » enregistré.${delayLegs ? ` Le trajet compte ${delayLegs} étape de plus.` : ''}${
        incident.id === 'SPACE-E24' && action.option === 1
          ? ' Retour choisi : engagez ensuite la manœuvre de demi-tour pour réellement rejoindre le système de départ.' : ''
      }` };
  }

  // advance
  if (action.kind !== 'advance') return deny('Ordre de route inconnu.');
  if (trip.returnV1) return deny('Repli engagé : utilisez le poste de pilotage du retour, sans sauter les segments.');
  if (context.ship.docked) return deny(context.ship.reason ?? 'Le vaisseau personnel est amarré au Clan Ship.');
  if (hull) {
    const condition = routeHullStatusR1C(hull.integrityPercent);
    if (condition === 'disabled') return deny('Coque détruite : aucun nouveau segment possible. Utilisez la détresse.');
    if ((condition === 'restricted' || condition === 'critical') && !hull.stabilized)
      return deny('Intégrité de coque critique pour la poussée : effectuez le diagnostic et la redistribution provisoire avant de poursuivre.');
  }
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
  state.arrivalClockV8 = { ...arrivalClockV8,
    arrivalsSinceMigration: arrivalClockV8.arrivalsSinceMigration + 1, lastArrivalTripId: trip.tripId };
  state.currentSystemId = trip.toSystemId;
  state.location = { kind: 'system', systemId: trip.toSystemId };
  state.trip = null;
  return { accepted: true, changed: true, state, arrivedAt: trip.toSystemId,
    message: `Arrivée : ${spaceSystemNameV159(trip.toSystemId)}.${legacy
      ? ' Voyage engagé avant l’exigence du reçu : il est achevé, mais un nouveau départ exige « Une coque vraiment acquise » conclue au chantier naval.' : ''}` };
}
