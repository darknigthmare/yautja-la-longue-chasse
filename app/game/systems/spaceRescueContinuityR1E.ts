import type { SaveGame } from '../types';
import {
  actClanShipDocking, inspectClanShipDocking,
  type ClanShipDockingAction, type ClanShipDockingState,
} from './clanShipDocking';

/** Read the existing campaign owners; this guard creates no location ledger. */
export type SpaceRescueContinuityCampaignR1E = Pick<SaveGame,
  'createdAt' | 'spaceRoutesV159' | 'clanShipDocking'>;
export type SpaceRescueClanRecoveryActionR1E = {
  type: 'cancel-approach' | 'return-to-personal' | 'undock';
};

function exitFor(docking: ClanShipDockingState | null): SpaceRescueClanRecoveryActionR1E | null {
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
  const beforeTrip = previous.spaceRoutesV159?.trip;
  const afterTrip = next.spaceRoutesV159?.trip;
  if (!beforeTrip && !afterTrip) return true;

  const beforeInspection = inspectClanShipDocking(previous.clanShipDocking, previous.createdAt);
  const afterInspection = inspectClanShipDocking(next.clanShipDocking, next.createdAt);
  if (!['absent', 'valid'].includes(beforeInspection.status) ||
    !['absent', 'valid'].includes(afterInspection.status)) return false;
  const beforeDock = beforeInspection.state;
  const afterDock = afterInspection.state;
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
