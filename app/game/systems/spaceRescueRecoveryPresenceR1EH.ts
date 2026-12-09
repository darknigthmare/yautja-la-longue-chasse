import type {SaveGame} from '../types';
import {actClanShipDocking, inspectClanShipDocking} from './clanShipDocking';
import {shipReceiptV161} from './shipReceiptV161';
import {
  currentRescueRecoveryR1EH, RESCUE_RECOVERY_PRICE_R1EH,
} from './spaceRescueRecoveryR1EH';
import type {RescueCrewProofR1E} from './spaceRescueHomingR1E';

export type SpaceRescueRecoveryCampaignR1EH = Pick<SaveGame,
  'createdAt' | 'spaceRoutesV159' | 'clanShipDocking'>;
export type SpaceRescueRecoveryMissionR1EH = NonNullable<ReturnType<typeof currentRescueRecoveryR1EH>>;
const same = (left:unknown, right:unknown):boolean => JSON.stringify(left ?? null) === JSON.stringify(right ?? null);

/** Projection of the V159 journal, never another location or passenger store. */
export function currentSpaceRescueRecoveryR1EH(
  save: Pick<SaveGame, 'createdAt' | 'spaceRoutesV159'>,
): SpaceRescueRecoveryMissionR1EH | null {
  if (save.spaceRoutesV159?.ownerCreatedAt !== save.createdAt) return null;
  return currentRescueRecoveryR1EH(save.spaceRoutesV159);
}

export function spaceRescueRecoveryActiveR1EH(mission: SpaceRescueRecoveryMissionR1EH | null): boolean {
  return !!mission && !['cancelled', 'closed-returned'].includes(mission.readout.phase);
}

/** Prepared passengers still walk in the real clan scene to reach the cutter. */
export function spaceRescueRecoveryOwnsSceneR1EH(mission: SpaceRescueRecoveryMissionR1EH | null): boolean {
  return spaceRescueRecoveryActiveR1EH(mission) && mission!.readout.phase !== 'prepared';
}

/** Release the E visit only with the final replayed return of the empty cutter.
 * The old reception stays in its immutable extraction journal. */
export function spaceRescueRecoveryCampaignR1EH<T extends SpaceRescueRecoveryCampaignR1EH>(save: T): T {
  const mission = currentSpaceRescueRecoveryR1EH(save);
  const docking = inspectClanShipDocking(save.clanShipDocking, save.createdAt).state;
  if (mission?.readout.phase !== 'closed-returned' || mission.readout.player.location !== 'source' ||
      !docking?.arrival || docking.arrival.missionId !== mission.record.extractionMissionId ||
      docking.arrival.craftInstanceId !== mission.record.craftInstanceId) return save;
  const visit = {...docking};
  delete visit.arrival;
  return {...save, clanShipDocking:{...visit, status:'free-flight', roomId:'hangar'}};
}

/** A completed H is historical evidence, not permission to import a second
 * berth while the recovered personal hull is still on its original route. */
export function spaceRescueRecoveryCampaignMatchesR1EH(save: SaveGame): boolean {
  const mission = currentSpaceRescueRecoveryR1EH(save);
  if (!mission) return true;
  const extraction = save.spaceRoutesV159?.rescueSortieLogR1EB?.find(entry =>
    entry.missionId === mission.record.extractionMissionId);
  const owned = shipReceiptV161(save).receipt;
  if (!extraction || !owned || owned.instanceId !== extraction.hullInstanceId ||
      owned.shipId !== save.spaceRoutesV159?.trip?.manifest.shipId) return false;
  if (mission.readout.phase === 'closed-returned')
    return save.clanShipDocking?.status === 'free-flight' && !save.clanShipDocking.arrival;
  return true; // E still validates the complete arrival proof until closure.
}

function routesWithoutRecovery(save: SpaceRescueRecoveryCampaignR1EH): unknown {
  return save.spaceRoutesV159 ? {...save.spaceRoutesV159, rescueRecoveryLogR1EH:undefined} : null;
}

/** The only history removal is the exact send-distress transition at the
 * existing 64-signal limit. Absence of the old SOS is not itself an authority
 * to forget the extraction, its radio proof or the completed recovery. */
function recoveryHistoryEvictedByDistressR1EH(
  previous: SpaceRescueRecoveryCampaignR1EH, next: SpaceRescueRecoveryCampaignR1EH,
): string | null {
  const before = previous.spaceRoutesV159, after = next.spaceRoutesV159;
  const signals = before?.distressLogR1C;
  const trip = before?.trip, beacon = after?.trip?.distressR1C;
  if (!before || !after || signals?.length !== 64 || !trip || trip.distressR1C || !beacon ||
      !same(previous.clanShipDocking, next.clanShipDocking) ||
      !before.hullConditionsR1C?.some(hull => hull.hullInstanceId === beacon.hullInstanceId &&
        hull.shipId === trip.manifest.shipId && hull.integrityPercent <= 15) ||
      signals.some(signal => signal.tripId === trip.tripId)) return null;
  const newBeacon = {version:1 as const, hullInstanceId:beacon.hullInstanceId, atLeg:trip.legsDone};
  const newSignal = {tripId:trip.tripId, routeId:trip.routeId, originSystemId:trip.fromSystemId,
    atLeg:trip.legsDone, hullInstanceId:beacon.hullInstanceId, status:'sent-unacknowledged' as const};
  const nextSignals = [...signals.slice(1), newSignal];
  const retained = new Set(nextSignals.map(signal => signal.tripId));
  const expected = {...before, trip:{...trip, distressR1C:newBeacon}, distressLogR1C:nextSignals,
    ...(before.rescueHomingLogR1E ? {rescueHomingLogR1E:before.rescueHomingLogR1E.filter(entry => retained.has(entry.tripId))} : {}),
    ...(before.rescueSortieLogR1EB ? {rescueSortieLogR1EB:before.rescueSortieLogR1EB.filter(entry => retained.has(entry.tripId))} : {}),
    ...(before.rescueRecoveryLogR1EH ? {rescueRecoveryLogR1EH:before.rescueRecoveryLogR1EH.filter(entry => retained.has(entry.tripId))} : {}),
  };
  return same(expected, after) ? signals[0].tripId : null;
}

/** The current extraction's H record can append one order. A preflight
 * cancellation can be replaced only by the next paid serial, never by a
 * fabricated finished trip. Other historical records stay unchanged. */
export function spaceRescueRecoveryStateSuccessorR1EH(
  previous: SpaceRescueRecoveryCampaignR1EH, next: SpaceRescueRecoveryCampaignR1EH,
): boolean {
  if (previous.createdAt !== next.createdAt) return false;
  const before = currentSpaceRescueRecoveryR1EH(previous);
  const after = currentSpaceRescueRecoveryR1EH(next);
  const oldLog = previous.spaceRoutesV159?.rescueRecoveryLogR1EH ?? [];
  const newLog = next.spaceRoutesV159?.rescueRecoveryLogR1EH ?? [];
  const evictedTrip = oldLog.some(entry => !newLog.some(item => item.extractionMissionId === entry.extractionMissionId))
    ? recoveryHistoryEvictedByDistressR1EH(previous, next) : null;
  for (const entry of oldLog) {
    const retained = newLog.some(item => item.extractionMissionId === entry.extractionMissionId);
    if (!retained) {
      if (entry.tripId !== evictedTrip || spaceRescueRecoveryActiveR1EH(before)) return false;
      continue;
    }
    // Closing H releases the physical hull, not the authority of the historical
    // evidence. A valid replay with a rewritten old scan is still a rewrite.
    const oldRoutes = previous.spaceRoutesV159, newRoutes = next.spaceRoutesV159;
    if (!same(oldRoutes?.rescueSortieLogR1EB?.find(item => item.missionId === entry.extractionMissionId),
      newRoutes?.rescueSortieLogR1EB?.find(item => item.missionId === entry.extractionMissionId)) ||
      !same(oldRoutes?.rescueHomingLogR1E?.find(item => item.tripId === entry.tripId),
        newRoutes?.rescueHomingLogR1E?.find(item => item.tripId === entry.tripId)) ||
      !same(oldRoutes?.distressLogR1C?.find(item => item.tripId === entry.tripId),
        newRoutes?.distressLogR1C?.find(item => item.tripId === entry.tripId))) return false;
  }
  let changes = 0;
  for (const entry of newLog) {
    const old = oldLog.find(item => item.extractionMissionId === entry.extractionMissionId);
    if (same(old, entry)) continue;
    changes++;
    if (changes > 1 || after?.record.missionId !== entry.missionId) return false;
    if (!old || before?.record.missionId === old.missionId && before.readout.phase === 'cancelled') {
      if (entry.orders.length !== 1 || entry.orders[0]?.kind !== 'reserve' ||
          entry.serial !== (old?.serial ?? 0) + 1 ||
          old && !same({...old, missionId:undefined, serial:undefined, orders:undefined},
            {...entry, missionId:undefined, serial:undefined, orders:undefined})) return false;
    } else {
      if (before?.record.missionId !== old.missionId || !spaceRescueRecoveryActiveR1EH(before) ||
          !same({...old, orders:undefined}, {...entry, orders:undefined}) ||
          entry.orders.length !== old.orders.length + 1 ||
          !old.orders.every((order, index) => same(order, entry.orders[index]))) return false;
    }
  }
  const engaged = spaceRescueRecoveryActiveR1EH(before) || spaceRescueRecoveryActiveR1EH(after);
  if (!engaged) return changes === 0;
  if (!after || !same(routesWithoutRecovery(previous), routesWithoutRecovery(next))) return false;
  const priorDock = inspectClanShipDocking(previous.clanShipDocking, previous.createdAt).state;
  const nextDock = inspectClanShipDocking(next.clanShipDocking, next.createdAt).state;
  if (!priorDock?.arrival || priorDock.arrival.missionId !== after.record.extractionMissionId ||
      priorDock.arrival.craftInstanceId !== after.record.craftInstanceId) return false;
  const newOrder = changes ? after.record.orders.at(-1) : null;
  if ((newOrder?.kind === 'reserve' || newOrder?.kind === 'enter') && priorDock.roomId !== 'hangar') return false;
  if (after.readout.phase === 'closed-returned') {
    if (!before || !spaceRescueRecoveryActiveR1EH(before) || changes !== 1) return false;
    const completed = spaceRescueRecoveryCampaignR1EH({...next, clanShipDocking:previous.clanShipDocking});
    return same(completed.clanShipDocking, nextDock) && !nextDock?.arrival && nextDock?.status === 'free-flight';
  }
  if (same(priorDock, nextDock)) return true;
  // Preparation permits native room changes; once the player enters the
  // passage, the stored E visit is evidence only and cannot keep progressing.
  if (changes || before?.readout.phase !== 'prepared' || after.readout.phase !== 'prepared' || !nextDock) return false;
  const moved = actClanShipDocking(priorDock, {type:'move-room', roomId:nextDock.roomId}, {
    ownerCreatedAt:previous.createdAt, personalShipId:priorDock.personalShipId,
  });
  return moved.accepted && moved.changed && same(moved.state, nextDock);
}

function progressExceptRecovery(save: SaveGame): unknown {
  return {...save, updatedAt:undefined, settings:undefined, spaceRoutesV159:undefined, clanShipDocking:undefined};
}

/** Payment, current recruitment availability and ordinary campaign mutations
 * are checked against the previous durable save, not a supplied quote. */
export function spaceRescueRecoverySuccessorR1EH(
  previous: SaveGame, next: SaveGame, availableCrewProof: RescueCrewProofR1E | null,
): boolean {
  if (!spaceRescueRecoveryStateSuccessorR1EH(previous, next)) return false;
  const before = currentSpaceRescueRecoveryR1EH(previous);
  const after = currentSpaceRescueRecoveryR1EH(next);
  const changed = !same(previous.spaceRoutesV159?.rescueRecoveryLogR1EH, next.spaceRoutesV159?.rescueRecoveryLogR1EH);
  if (changed && recoveryHistoryEvictedByDistressR1EH(previous, next)) {
    const receipt = shipReceiptV161(previous).receipt;
    return !!receipt && next.spaceRoutesV159?.trip?.distressR1C?.hullInstanceId === receipt.instanceId &&
      next.spaceRoutesV159.trip.manifest.shipId === receipt.shipId &&
      same(progressExceptRecovery(previous), progressExceptRecovery(next));
  }
  const reserve = changed && after?.record.orders.length === 1 && after.record.orders[0]?.kind === 'reserve';
  if (reserve) {
    const receipt = shipReceiptV161(previous).receipt;
    const condition = previous.spaceRoutesV159?.hullConditionsR1C?.find(hull =>
      hull.hullInstanceId === receipt?.instanceId && hull.shipId === receipt?.shipId);
    if (!availableCrewProof || !same(availableCrewProof, after.readout.flight.proof) ||
        !condition || condition.integrityPercent <= 0 || !Number.isSafeInteger(previous.profile.clanMarks) ||
        previous.profile.clanMarks < RESCUE_RECOVERY_PRICE_R1EH ||
        next.profile.clanMarks !== previous.profile.clanMarks - RESCUE_RECOVERY_PRICE_R1EH) return false;
    const normalizedPayment = {...next, profile:{...next.profile, clanMarks:previous.profile.clanMarks}};
    return same(progressExceptRecovery(previous), progressExceptRecovery(normalizedPayment));
  }
  if (spaceRescueRecoveryOwnsSceneR1EH(before) || spaceRescueRecoveryOwnsSceneR1EH(after) ||
      changed && (spaceRescueRecoveryActiveR1EH(before) || spaceRescueRecoveryActiveR1EH(after)))
    return same(progressExceptRecovery(previous), progressExceptRecovery(next));
  // A prepared passenger can still use the existing clan services. E's normal
  // absent-hull guard and the shared specialist occupation continue to apply.
  return true;
}
