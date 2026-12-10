import type { SaveGame } from '../types';
import {
  actClanShipDocking, inspectClanShipDocking,
  type ClanShipDockingAction, type ClanShipDockingState,
} from './clanShipDocking';
import {
  spaceRescueCampaignArrivalR1EE, spaceRescuePlayerJournalSuccessorR1EE,
  spaceRescuePlayerPresenceR1EE,
} from './spaceRescuePresenceR1EE';
import {
  currentSpaceRescueRecoveryR1EH, spaceRescueRecoveryActiveR1EH,
  spaceRescueRecoveryStateSuccessorR1EH,
} from './spaceRescueRecoveryPresenceR1EH';

/** Read the existing campaign owners; this guard creates no location ledger. */
export type SpaceRescueContinuityCampaignR1E = Pick<SaveGame,
  'createdAt' | 'spaceRoutesV159' | 'clanShipDocking'>;
export type SpaceRescueClanRecoveryActionR1E = {
  type: 'cancel-approach' | 'return-to-personal' | 'undock';
};

function exitFor(docking: ClanShipDockingState | null): SpaceRescueClanRecoveryActionR1E | null {
  if (docking?.arrival) return null;
  if (docking?.status === 'approach') return { type: 'cancel-approach' };
  if (docking?.status === 'aboard') return { type: 'return-to-personal' };
  if (docking?.status === 'docked') return { type: 'undock' };
  return null;
}

/** Older saves may contain both locations. Expose one existing exit at a time. */
export function spaceRescueClanRecoveryActionR1E(
  save: SpaceRescueContinuityCampaignR1E,
): SpaceRescueClanRecoveryActionR1E | null {
  if (!save.spaceRoutesV159?.trip) return null;
  return exitFor(inspectClanShipDocking(save.clanShipDocking, save.createdAt).state);
}

/** Additional campaign precondition; the docking reducer still checks its own transitions. */
export function spaceRescueClanVisitRefusalR1E(
  save: SpaceRescueContinuityCampaignR1E,
  action: ClanShipDockingAction,
): string | null {
  const recoveryMission = currentSpaceRescueRecoveryR1EH(save);
  if (spaceRescueRecoveryActiveR1EH(recoveryMission) && recoveryMission!.readout.phase !== 'prepared')
    return 'Le retour vers ta coque est engagé. Termine la rotation du cotre avant de reprendre une visite.';
  const presence = spaceRescuePlayerPresenceR1EE(save);
  if (presence.clanArrival) return action.type === 'move-room' ? null
    : 'Tu es arrivé au Clan Ship par le cotre. Ta coque personnelle est restée au signal de détresse.';
  if (presence.activeTransfer) return 'Le chasseur se trouve dans le passage ou le cotre de secours. Termine ce déplacement avant une autre visite.';
  if (!save.spaceRoutesV159?.trip) return null;
  const recovery = spaceRescueClanRecoveryActionR1E(save);
  if (recovery?.type === action.type) return null;
  if (recovery) return 'Un voyage spatial et une ancienne escale sont enregistrés ensemble. '
    + 'Reprenez la sortie de l’escale avant de poursuivre le voyage ; sa route et son secours restent conservés.';
  return 'Une route spatiale est en cours. Terminez-la ou effectuez son repli avant une nouvelle approche du Clan Ship.';
}

const same = (left: unknown, right: unknown): boolean =>
  JSON.stringify(left ?? null) === JSON.stringify(right ?? null);

/**
 * Save-boundary guard for already normalized campaign snapshots. Imports stay
 * readable. A historical contradiction may be saved unchanged, or reduced by
 * exactly one actual docking exit while the entire route/SOS/cutter stays put.
 * It cannot be "repaired" by dropping the route or deleting the visit.
 */
export function spaceRescueClanVisitSuccessorR1E(
  previous: SpaceRescueContinuityCampaignR1E,
  next: SpaceRescueContinuityCampaignR1E,
): boolean {
  if (previous.createdAt !== next.createdAt) return false;
  if (spaceRescueRecoveryActiveR1EH(currentSpaceRescueRecoveryR1EH(previous)) ||
      spaceRescueRecoveryActiveR1EH(currentSpaceRescueRecoveryR1EH(next)))
    return spaceRescueRecoveryStateSuccessorR1EH(previous, next);
  const beforeTrip = previous.spaceRoutesV159?.trip;
  const afterTrip = next.spaceRoutesV159?.trip;

  const beforeInspection = inspectClanShipDocking(previous.clanShipDocking, previous.createdAt);
  const afterInspection = inspectClanShipDocking(next.clanShipDocking, next.createdAt);
  if (!['absent', 'valid'].includes(beforeInspection.status) ||
    !['absent', 'valid'].includes(afterInspection.status)) return false;
  const beforeDock = beforeInspection.state;
  const afterDock = afterInspection.state;
  if (beforeDock?.arrival || afterDock?.arrival) {
    const before = spaceRescuePlayerPresenceR1EE(previous);
    const after = spaceRescuePlayerPresenceR1EE(next);
    if (!spaceRescuePlayerJournalSuccessorR1EE(previous, next) || !after.clanArrival) return false;
    if (beforeDock?.arrival) {
      if (!before.clanArrival || !afterDock || !same(beforeDock.arrival, afterDock.arrival) ||
        !same(previous.spaceRoutesV159, next.spaceRoutesV159)) return false;
      if (same(beforeDock, afterDock)) return true;
      const moved = actClanShipDocking(beforeDock, { type: 'move-room', roomId: afterDock.roomId }, {
        ownerCreatedAt: previous.createdAt, personalShipId: beforeDock.personalShipId,
      });
      return moved.accepted && moved.changed && same(moved.state, afterDock);
    }
    // The last physical reception step and the new visit must be written together.
    if (before.phase !== 'at-clan-with-player' || before.player?.stage !== 'reception' ||
      before.player.checkpoint !== 1 || after.phase !== 'closed-player-rescued' ||
      after.player?.stage !== 'received' || after.player.checkpoint !== 2 ||
      !before.record || !after.record || after.record.orders.length !== before.record.orders.length + 1) return false;
    const received = spaceRescueCampaignArrivalR1EE({ ...next, clanShipDocking: previous.clanShipDocking });
    return same(received.clanShipDocking, afterDock);
  }
  if (!beforeTrip && !afterTrip) return true;
  const recovery = beforeTrip ? exitFor(beforeDock) : null;
  if (recovery && beforeDock) {
    if (!same(previous.spaceRoutesV159, next.spaceRoutesV159)) return false;
    // Settings, autosaves and unrelated progress must not erase a recoverable save.
    if (same(beforeDock, afterDock)) return true;
    const exited = actClanShipDocking(beforeDock, recovery, {
      ownerCreatedAt: previous.createdAt, personalShipId: beforeDock.personalShipId,
    });
    return exited.accepted && exited.changed && same(exited.state, afterDock);
  }

  // Neither a new berth during flight nor a new flight from an occupied berth
  // is a single valid campaign step. Complete the existing transition first.
  if (exitFor(beforeDock) || exitFor(afterDock)) return false;
  // During a trip the free-flight visit identity is fixed too; initialization,
  // hull selection and deletion must not bypass the action precondition.
  return !beforeTrip || same(beforeDock, afterDock);
}
