import { inspectSpaceRouteHullR1C } from './spaceRouteHullR1C';
import { inspectRescueHomingR1E, type RescueCrewProofR1E } from './spaceRescueHomingR1E';
import { inspectRescueSortieR1EB, rescueSortieClosedR1EB,
  type RescueSortieRecordR1EB, type RescueSortieReadoutR1EB } from './spaceRescueSortieR1EB';
import type {ClanShipRoomId} from './clanShipDocking';
import {currentRescueRecoveryR1EH, rescueRecoveryClosedR1EH} from './spaceRescueRecoveryR1EH';
import type {SpaceRoutesStateV159} from './spaceRoutesV159';

/** A structural campaign view keeps residence independent of the V159 reducer.
 * The save boundary still owns route topology and acquired-hull validation. */
export interface SpaceRescuePresenceCampaignR1EF {
  createdAt: string;
  spaceRoutesV159?: unknown;
}

export interface ActiveSpaceRescuePresenceR1EF {
  crewIds: RescueCrewProofR1E['crewIds'];
  interventionActive: boolean;
  playerInCutter: boolean;
  missionId: string;
}

export interface SpaceRescueMissionR1EF {
  record: RescueSortieRecordR1EB;
  readout: RescueSortieReadoutR1EB;
}

export interface SpaceRescuePlayerLocationR1EG {
  playerId: string;
  missionId: string;
  hullInstanceId: string;
  kind: 'source' | 'cutter' | 'clan';
  /** Existing clan room checkpoint; walking within it remains scene-local. */
  clanRoomId?: ClanShipRoomId;
}

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));
const identifier = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 160 &&
  value.trim() === value && !/[\x00-\x1f\x7f]/.test(value);
const count = (value: unknown, maximum: number): value is number =>
  Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= maximum;
const exact = (value: Record<string, unknown>, fields: readonly string[]): boolean =>
  Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));

/** No duplicate or malformed trip entry may lend an active occupation. */
function tripEntry(log: unknown, tripId: string): Record<string, unknown> | null {
  if (!Array.isArray(log) || log.length > 64) return null;
  const seen = new Set<string>();
  let result: Record<string, unknown> | null = null;
  for (const entry of log) {
    if (!record(entry) || typeof entry.tripId !== 'string' ||
      !/^voyage-v159-[1-9][0-9]*$/.test(entry.tripId) || seen.has(entry.tripId)) return null;
    seen.add(entry.tripId);
    if (entry.tripId === tripId) result = entry;
  }
  return result;
}

/**
 * A paid, replayable sortie reserves its three proven specialists until its
 * actual return. This is an occupation of existing recruits, never a new crew
 * roster, recruitment, residence assignment or passenger-position checkpoint.
 * Live availability is deliberately not consulted: the historical proof must
 * remain valid after its own occupation removes those officers from service.
 */
export function currentSpaceRescueMissionR1EF(
  save: SpaceRescuePresenceCampaignR1EF,
): SpaceRescueMissionR1EF | null {
  if (!save || !identifier(save.createdAt)) return null;
  const routes = save.spaceRoutesV159;
  if (!record(routes) || routes.version !== 1 || routes.ownerCreatedAt !== save.createdAt ||
    !count(routes.tripSequence, 10_000) || routes.tripSequence === 0 || !record(routes.trip)) return null;
  const trip = routes.trip, location = routes.location;
  if (trip.tripId !== `voyage-v159-${routes.tripSequence}` || !identifier(trip.routeId) ||
    !identifier(trip.fromSystemId) || !identifier(trip.toSystemId) || trip.fromSystemId === trip.toSystemId ||
    routes.currentSystemId !== trip.fromSystemId || !record(trip.manifest) ||
    !count(trip.legsTotal, 100) || trip.legsTotal === 0 || !count(trip.legsDone, trip.legsTotal) ||
    !record(location) || !exact(location, ['kind', 'routeId', 'fromSystemId', 'toSystemId']) ||
    location.kind !== 'route' || location.routeId !== trip.routeId ||
    location.fromSystemId !== trip.fromSystemId || location.toSystemId !== trip.toSystemId) return null;
  const beacon = trip.distressR1C;
  if (!record(beacon) || !exact(beacon, ['version', 'hullInstanceId', 'atLeg']) || beacon.version !== 1 ||
    !identifier(beacon.hullInstanceId) || !count(beacon.atLeg, trip.legsDone)) return null;
  const manifestShipId = trip.manifest.shipId;
  const hulls = inspectSpaceRouteHullR1C(routes.hullConditionsR1C, save.createdAt);
  if (!hulls?.some(hull => hull.hullInstanceId === beacon.hullInstanceId &&
    hull.shipId === manifestShipId)) return null;

  const signal = tripEntry(routes.distressLogR1C, trip.tripId);
  const radio = tripEntry(routes.rescueHomingLogR1E, trip.tripId);
  const sortie = tripEntry(routes.rescueSortieLogR1EB, trip.tripId);
  if (!signal || !radio || !sortie ||
    !exact(signal, ['tripId', 'routeId', 'originSystemId', 'atLeg', 'hullInstanceId', 'status']) ||
    signal.status !== 'relay-acknowledged' || signal.routeId !== trip.routeId ||
    signal.originSystemId !== trip.fromSystemId || signal.atLeg !== beacon.atLeg ||
    signal.hullInstanceId !== beacon.hullInstanceId) return null;
  const acknowledged = inspectRescueHomingR1E(radio, save.createdAt);
  if (!acknowledged.record || acknowledged.readout?.phase !== 'acknowledged' || !acknowledged.readout.proof ||
    acknowledged.record.tripId !== trip.tripId || acknowledged.record.routeId !== signal.routeId ||
    acknowledged.record.atLeg !== signal.atLeg || acknowledged.record.hullInstanceId !== signal.hullInstanceId) return null;
  const inspected = inspectRescueSortieR1EB(sortie, {
    ownerCreatedAt: save.createdAt, tripId: trip.tripId, routeId: trip.routeId,
    hullInstanceId: beacon.hullInstanceId, atLeg: beacon.atLeg, sourceSystemId: trip.fromSystemId,
  }, acknowledged.readout.proof);
  if (inspected.readout?.transport && inspected.readout.transport.phase !== 'closed' &&
      (trip.legsDone !== beacon.atLeg || trip.returnV1)) return null;
  return inspected.record && inspected.readout ? {record:inspected.record, readout:inspected.readout} : null;
}

/** Crew occupation remains separate from passenger location. F2 reserves its
 * three specialists through the prepaid visit and the final empty rotation. */
export function activeSpaceRescuePresenceR1EF(
  save: SpaceRescuePresenceCampaignR1EF,
): ActiveSpaceRescuePresenceR1EF | null {
  const mission = currentSpaceRescueMissionR1EF(save);
  if (!mission) return null;
  const routes = save.spaceRoutesV159;
  if (record(routes) && routes.rescueRecoveryLogR1EH !== undefined) {
    if (!Array.isArray(routes.rescueRecoveryLogR1EH) ||
        !routes.rescueRecoveryLogR1EH.every(record)) return null;
    const recovery = currentRescueRecoveryR1EH(routes as unknown as SpaceRoutesStateV159);
    if (recovery && !rescueRecoveryClosedR1EH(recovery.readout)) return {
      crewIds:[...recovery.readout.flight.proof.crewIds],
      // F/F2 own their own controller. H owns a separate physical passage.
      interventionActive:false,
      playerInCutter:false,
      missionId:recovery.record.missionId,
    };
  }
  if (rescueSortieClosedR1EB(mission.readout)) return null;
  const intervention = mission.readout.intervention;
  const playerInCutter = intervention?.player.kind === 'cutter';
  return {
    crewIds: [...mission.readout.proof.crewIds],
    interventionActive: !!mission.readout.transport || !!intervention &&
      (intervention.rescuer.kind === 'source' || playerInCutter || intervention.player.kind === 'clan'),
    playerInCutter,
    missionId: mission.record.missionId,
  };
}

/** A rite may suspend a deployed crew member. Only a closed rotation
 * releases the crew, even before the player boards or after reception. */
export function rescueRankChangeRefusalR1EF(
  save: SpaceRescuePresenceCampaignR1EF, currentRank: string, nextRank: string,
): string | null {
  return currentRank !== nextRank && activeSpaceRescuePresenceR1EF(save)
    ? 'Termine la sortie de secours avant de valider un changement de rang.'
    : null;
}

/** A replayed passenger is never inferred from personal-hull docking. After
 * the contract closes, ordinary campaign location owners regain authority. */
export function spaceRescuePlayerLocationR1EG(
  save: SpaceRescuePresenceCampaignR1EF,
): SpaceRescuePlayerLocationR1EG | null {
  const mission = currentSpaceRescueMissionR1EF(save);
  const intervention = mission?.readout.intervention;
  // Once E has observed this hunter, its passage/reception projection owns
  // their location, including a cancelled passage. F cannot expose a stale
  // interior checkpoint as a second current actor.
  if (!mission || mission.readout.player || !intervention || rescueSortieClosedR1EB(mission.readout)) return null;
  return {
    playerId:intervention.playerId, missionId:mission.record.missionId,
    hullInstanceId:mission.record.hullInstanceId, kind:intervention.player.kind,
    ...(intervention.player.kind === 'clan' && mission.readout.transport
      ? {clanRoomId:mission.readout.transport.roomId} : {}),
  };
}
