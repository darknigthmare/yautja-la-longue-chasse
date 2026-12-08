import type { SaveGame } from '../types';
import {
  CLAN_SHIP_ID, createClanShipDockingState, inspectClanShipDocking,
  type ClanShipRescueArrivalR1EE,
} from './clanShipDocking';
import { inspectRescueHomingR1E } from './spaceRescueHomingR1E';
import {
  inspectRescueSortieR1EB,
  type RescueSortieReadoutR1EB, type RescueSortieRecordR1EB,
} from './spaceRescueSortieR1EB';
import {
  rescuePlayerActorIdR1EE, rescuePlayerOnPersonalHullR1EE,
  type RescuePlayerTransferReadoutR1EE,
} from './spaceRescueTransferR1EE';
import { shipReceiptV161 } from './shipReceiptV161';
import { activeSpaceRescuePresenceR1EF } from './spaceRescuePresenceR1EF';
import { spaceRescueTransportSuccessorR1EG } from './spaceRescueTransportContinuityR1EG';
import { tribunalAccessV147 } from './honorTribunalV147';
import {rescueRecoveryCompletesExtractionR1EH} from './spaceRescueRecoveryR1EH';
import {
  currentSpaceRescueRecoveryR1EH, spaceRescueRecoveryActiveR1EH,
  spaceRescueRecoveryStateSuccessorR1EH, type SpaceRescueRecoveryMissionR1EH,
} from './spaceRescueRecoveryPresenceR1EH';

/** Projection only: the existing sortie journal owns the player's passage. */
export type SpaceRescuePresenceCampaignR1EE = Pick<SaveGame,
  'createdAt' | 'spaceRoutesV159' | 'clanShipDocking'>;
export interface SpaceRescuePlayerPresenceR1EE {
  actorId: string;
  phase: RescueSortieReadoutR1EB['phase'] | 'inactive';
  location: 'personal-hull' | 'airlock' | 'cutter' | 'clan-ship';
  activeTransfer: boolean;
  onPersonalHull: boolean;
  clanArrival: ClanShipRescueArrivalR1EE | null;
  missionId: string | null;
  craftInstanceId: string | null;
  player: RescuePlayerTransferReadoutR1EE | null;
  record: RescueSortieRecordR1EB | null;
  readout: RescueSortieReadoutR1EB | null;
  /** H owns its separate physical controller; activeTransfer remains E-only. */
  recovery: SpaceRescueRecoveryMissionR1EH | null;
}
interface ReplayedSortieR1EE {
  record: RescueSortieRecordR1EB;
  readout: RescueSortieReadoutR1EB;
}

const same = (left: unknown, right: unknown): boolean =>
  JSON.stringify(left ?? null) === JSON.stringify(right ?? null);

/** Admission is checked before a new passage, never by rewriting an already
 * boarded hunter or invalidating the history of the dispatched cutter. */
export function spaceRescuePlayerEntryRefusalR1EE(
  save: Pick<SaveGame, 'tribunalV147'>,
): string | null {
  return tribunalAccessV147(save.tribunalV147).clanShip ? null
    : 'L’exil interdit l’accès au Clan Ship. Tu ne peux pas embarquer pour y être accueilli ; le cotre peut repartir à vide.';
}

function replaySorties(save: SpaceRescuePresenceCampaignR1EE): ReplayedSortieR1EE[] {
  const route = save.spaceRoutesV159;
  const entries: ReplayedSortieR1EE[] = [];
  for (const candidate of route?.rescueSortieLogR1EB ?? []) {
    const signal = route?.distressLogR1C?.find(entry => entry.tripId === candidate.tripId);
    const radio = route?.rescueHomingLogR1E?.find(entry => entry.tripId === candidate.tripId);
    // Availability at the clan is deliberately not consulted after dispatch.
    const acknowledgement = radio ? inspectRescueHomingR1E(radio, save.createdAt).readout : null;
    if (!signal || acknowledgement?.phase !== 'acknowledged' || !acknowledgement.proof) continue;
    const parsed = inspectRescueSortieR1EB(candidate, {
      ownerCreatedAt: save.createdAt, tripId: signal.tripId, routeId: signal.routeId,
      hullInstanceId: signal.hullInstanceId, atLeg: signal.atLeg,
      sourceSystemId: signal.originSystemId,
    }, acknowledgement.proof);
    if (parsed.record && parsed.readout) entries.push({ record: parsed.record, readout: parsed.readout });
  }
  return entries;
}

function arrivalFor(record: RescueSortieRecordR1EB): ClanShipRescueArrivalR1EE {
  return { version: 1, kind: 'rescue-cutter', missionId: record.missionId,
    craftInstanceId: record.craftInstanceId };
}

/** The same owner-bound hunter is on one physical host, never a rescued copy. */
export function spaceRescuePlayerPresenceR1EE(
  save: SpaceRescuePresenceCampaignR1EE,
): SpaceRescuePlayerPresenceR1EE {
  const docking = inspectClanShipDocking(save.clanShipDocking, save.createdAt).state;
  const candidates = replaySorties(save);
  const current = candidates.find(entry => entry.record.tripId === save.spaceRoutesV159?.trip?.tripId)
    ?? candidates.find(entry => entry.record.missionId === docking?.arrival?.missionId);
  const record = current?.record ?? null;
  const readout = current?.readout ?? null;
  const player = readout?.player ?? null;
  const recovery = currentSpaceRescueRecoveryR1EH(save);
  const arrived = !!record && readout?.phase === 'closed-player-rescued' &&
    player?.stage === 'received' && same(docking?.arrival, arrivalFor(record));
  const activeTransfer = player?.stage === 'transfer' || player?.stage === 'reception';
  let location: SpaceRescuePlayerPresenceR1EE['location'] = docking?.status === 'aboard'
    ? 'clan-ship' : 'personal-hull';
  if (player?.stage === 'received') location = 'clan-ship';
  else if (player?.stage === 'reception') location = player.checkpoint === 0 ? 'cutter' : 'airlock';
  else if (player?.stage === 'transfer') location = player.checkpoint === 0
    ? 'personal-hull' : player.checkpoint === 6 ? 'cutter' : 'airlock';
  else if (!player && readout?.intervention) location = readout.intervention.player.kind === 'clan'
    ? 'clan-ship' : readout.intervention.player.kind === 'cutter' ? 'cutter' : 'personal-hull';
  if (recovery && recovery.readout.phase !== 'cancelled') location = recovery.readout.player.location === 'source'
    ? 'personal-hull' : recovery.readout.player.location === 'clan' ? 'clan-ship' : recovery.readout.player.location;
  return {
    actorId: rescuePlayerActorIdR1EE(save.createdAt), phase: readout?.phase ?? 'inactive', location,
    activeTransfer, onPersonalHull: recovery && recovery.readout.phase !== 'cancelled'
      ? location === 'personal-hull' : rescuePlayerOnPersonalHullR1EE(player ?? undefined) && location === 'personal-hull',
    clanArrival: arrived ? docking!.arrival! : null,
    missionId: record?.missionId ?? null, craftInstanceId: record?.craftInstanceId ?? null,
    player, record, readout, recovery,
  };
}

/** Complete only the journal-proved last footstep, in the caller's one save
 * transaction. This never repairs, moves or replaces the abandoned hull. */
export function spaceRescueCampaignArrivalR1EE<T extends SpaceRescuePresenceCampaignR1EE>(save: T): T {
  const presence = spaceRescuePlayerPresenceR1EE(save);
  const trip = save.spaceRoutesV159?.trip;
  if (!presence.record || presence.phase !== 'closed-player-rescued' ||
    presence.player?.stage !== 'received' || !trip || trip.tripId !== presence.record.tripId ||
    rescueRecoveryCompletesExtractionR1EH(save.spaceRoutesV159, presence.record.missionId)) return save;
  const inspected = inspectClanShipDocking(save.clanShipDocking, save.createdAt);
  if (inspected.status !== 'absent' && inspected.status !== 'valid') return save;
  const arrival = arrivalFor(presence.record);
  if (inspected.state?.arrival) return save;
  if (inspected.state && inspected.state.status !== 'free-flight') return save;
  const docking = inspected.state ?? createClanShipDockingState(save.createdAt, trip.manifest.shipId);
  if (docking.personalShipId !== trip.manifest.shipId) return save;
  return { ...save, clanShipDocking: { ...docking, clanShipId: CLAN_SHIP_ID,
    status: 'aboard', roomId: 'hangar', arrival } };
}

/** Imports validate the complete proof, not a stand-alone arrival flag. Old
 * conflicting visits remain readable until a physical player transfer exists. */
export function spaceRescueCampaignMatchesR1EE(save: SaveGame): boolean {
  const docking = inspectClanShipDocking(save.clanShipDocking, save.createdAt).state;
  const candidates = replaySorties(save);
  if (candidates.some(({ readout }) => readout.player && readout.intervention &&
    (readout.player.actorId !== readout.intervention.playerId ||
      readout.intervention.rescuer.kind !== 'cutter' || readout.intervention.player.kind !== 'source' ||
      readout.intervention.escorting))) return false;
  const held = candidates.filter(entry => entry.readout.player && entry.readout.player.stage !== 'cancelled' &&
    !rescueRecoveryCompletesExtractionR1EH(save.spaceRoutesV159, entry.record.missionId));
  if (!held.length) return !docking?.arrival;
  if (held.length !== 1) return false;
  const { record, readout } = held[0];
  const trip = save.spaceRoutesV159?.trip;
  const owned = shipReceiptV161(save).receipt;
  if (!trip || !owned || trip.tripId !== record.tripId || trip.legsDone !== record.atLeg || trip.returnV1 ||
    trip.manifest.shipId !== owned.shipId || record.hullInstanceId !== owned.instanceId ||
    trip.distressR1C?.hullInstanceId !== record.hullInstanceId ||
    readout.player?.actorId !== rescuePlayerActorIdR1EE(save.createdAt)) return false;
  if (save.planetArrival && save.planetArrival.status !== 'complete' || save.wolfCastle && save.wolfCastle.status !== 'departed' ||
    save.buriedCradle && ['active', 'suspended'].includes(save.buriedCradle.status)) return false;
  if (readout.phase === 'closed-player-rescued') {
    return readout.player?.stage === 'received' && readout.player.checkpoint === 2 &&
      docking?.status === 'aboard' && docking.personalShipId === trip.manifest.shipId &&
      same(docking.arrival, arrivalFor(record));
  }
  return !docking?.arrival && (!docking || docking.status === 'free-flight');
}

function routesWithoutSorties(save: SpaceRescuePresenceCampaignR1EE): unknown {
  return save.spaceRoutesV159 ? { ...save.spaceRoutesV159, rescueSortieLogR1EB: undefined } : null;
}

/** Existing sortie metadata and old orders are immutable. One durable command
 * can advance one checkpoint; a settings save can keep the journal unchanged. */
export function spaceRescuePlayerJournalSuccessorR1EE(
  previous: SpaceRescuePresenceCampaignR1EE,
  next: SpaceRescuePresenceCampaignR1EE,
): boolean {
  if (spaceRescueRecoveryActiveR1EH(currentSpaceRescueRecoveryR1EH(previous)) ||
      spaceRescueRecoveryActiveR1EH(currentSpaceRescueRecoveryR1EH(next)))
    return spaceRescueRecoveryStateSuccessorR1EH(previous, next);
  const before = spaceRescuePlayerPresenceR1EE(previous);
  const after = spaceRescuePlayerPresenceR1EE(next);
  const leased = before.activeTransfer || after.activeTransfer || before.clanArrival || after.clanArrival ||
    activeSpaceRescuePresenceR1EF(previous)?.interventionActive || activeSpaceRescuePresenceR1EF(next)?.interventionActive;
  if (!leased) return true;
  if (previous.createdAt !== next.createdAt || !before.record || !after.record ||
    before.record.missionId !== after.record.missionId ||
    !same(routesWithoutSorties(previous), routesWithoutSorties(next))) return false;
  const beforeEntries = previous.spaceRoutesV159?.rescueSortieLogR1EB ?? [];
  const afterEntries = next.spaceRoutesV159?.rescueSortieLogR1EB ?? [];
  if (beforeEntries.length !== afterEntries.length || beforeEntries.some((entry, index) =>
    entry.missionId === before.record!.missionId
      ? !same({ ...entry, orders: undefined }, { ...afterEntries[index], orders: undefined })
      : !same(entry, afterEntries[index]))) return false;
  const oldOrders = before.record.orders, newOrders = after.record.orders;
  if (newOrders.length !== oldOrders.length && newOrders.length !== oldOrders.length + 1) return false;
  if (!oldOrders.every((order, index) => same(order, newOrders[index]))) return false;
  if (before.clanArrival && !same(oldOrders, newOrders)) return false;
  return true;
}

function otherProgress(save: SaveGame): unknown {
  // Settings/export remain available while this unique physical actor is in transit.
  return { ...save, updatedAt: undefined, settings: undefined,
    spaceRoutesV159: undefined, clanShipDocking: undefined };
}

/** No cross-scene progression while walking/aboard the cutter. After reception,
 * clan services resume but no refit or maintenance can touch an absent hull. */
export function spaceRescuePlayerSuccessorR1EE(previous: SaveGame, next: SaveGame): boolean {
  const before = spaceRescuePlayerPresenceR1EE(previous);
  const after = spaceRescuePlayerPresenceR1EE(next);
  const beforeOccupation = activeSpaceRescuePresenceR1EF(previous);
  const afterOccupation = activeSpaceRescuePresenceR1EF(next);
  const leasedCrew = new Set([...(beforeOccupation?.crewIds ?? []), ...(afterOccupation?.crewIds ?? [])]);
  for (const id of leasedCrew) {
    // These three clan officers are residents. The expedition roster owns a
    // disjoint set of identities and is frozen separately during transport.
    if (!same(previous.companionResidence?.members.find(member => member.id === id),
      next.companionResidence?.members.find(member => member.id === id))) return false;
  }
  if (!spaceRescuePlayerJournalSuccessorR1EE(previous, next)) return false;
  const newOrder = after.record && after.record.orders.length === (before.record?.orders.length ?? 0) + 1
    ? after.record.orders.at(-1) : null;
  if (newOrder?.kind === 'player-transfer-enter' && spaceRescuePlayerEntryRefusalR1EE(previous)) return false;
  const paidTransport = newOrder?.kind === 'transport-confirm';
  if (paidTransport && !spaceRescueTransportSuccessorR1EG(previous, next)) return false;
  if (before.activeTransfer || after.activeTransfer || beforeOccupation?.interventionActive || afterOccupation?.interventionActive) {
    // The exclusive F2 confirmation debits exactly its fixed prepaid fare,
    // validated above against the one-command journal and previous wallet.
    // All other profile fields and cross-scene progress remain identical.
    const comparableNext = paidTransport
      ? {...next, profile: {...next.profile, clanMarks: previous.profile.clanMarks}} : next;
    return same(otherProgress(previous), otherProgress(comparableNext));
  }
  if (!before.clanArrival && !after.clanArrival) return true;
  const fixed: readonly (keyof SaveGame)[] = [
    'shipAcquisitionV89', 'shipAppearance', 'shipPreparationV88', 'shipInsertionEnergy',
    'expeditionRoster', 'planetArrival', 'planetArrivalRun', 'wolfCastle', 'buriedCradle',
    'firstInterstellarV173', 'earthV171', 'missionProgress',
  ];
  if (fixed.some(key => !same(previous[key], next[key]))) return false;
  const oldMembers = previous.companionResidence?.members ?? [];
  const newMembers = next.companionResidence?.members ?? [];
  for (const member of [...oldMembers, ...newMembers]) {
    if ((member.assignment?.kind === 'personal' || member.installation?.host.kind === 'personal' ||
      member.refit?.host.kind === 'personal' || member.deployment) &&
      !same(oldMembers.find(entry => entry.id === member.id), newMembers.find(entry => entry.id === member.id))) return false;
  }
  return true;
}
