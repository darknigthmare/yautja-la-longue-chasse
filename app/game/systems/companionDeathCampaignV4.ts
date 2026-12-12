import type { SaveGame } from '../types';
import type { ShipId } from '../shipCatalogue';
import {
  expeditionDeathsPreservedV4, expeditionInsertionContinuityV4, getExpeditionDeathsV4,
  samePlanetInsertion, type PlanetInsertionPlan,
} from './planetInsertion';
import { validCompanionDeathReceiptV4 } from './companionDeathV4';

/** A casualty belongs to a completed insertion and its still-open hunt. It
 * cannot admit a dead companion to a new departure or a different checkpoint. */
export function companionDeathResumeAllowedV4(
  save: SaveGame, runId: string, shipId: ShipId, plan: PlanetInsertionPlan,
): boolean {
  const arrival = save.planetArrival, run = save.planetArrivalRun;
  return !!arrival && !!run && arrival.status === 'complete' &&
    arrival.ownerCreatedAt === save.createdAt && run.ownerCreatedAt === save.createdAt &&
    arrival.runId === runId && run.runId === runId && arrival.personalShipId === shipId &&
    samePlanetInsertion(arrival.insertion, plan) && samePlanetInsertion(run.configuration.insertion, plan) &&
    save.missionProgress[arrival.missionId]?.attempts === arrival.encounterRun &&
    expeditionInsertionContinuityV4(save.expeditionRoster, save.createdAt, shipId, plan, arrival);
}

/** The native checkpoint supplies the facts; the campaign writer independently
 * checks their admission and preserves every previous terminal receipt. A
 * menu write, stale tab, later hunt or old retry cannot invent or undo a death. */
export function companionDeathWriteAllowedV4(previous: SaveGame, requested: SaveGame): boolean {
  if (previous.createdAt !== requested.createdAt ||
      !expeditionDeathsPreservedV4(previous.expeditionRoster, requested.expeditionRoster, previous.createdAt)) return false;
  const before = getExpeditionDeathsV4(previous.expeditionRoster, previous.createdAt);
  const added = getExpeditionDeathsV4(requested.expeditionRoster, previous.createdAt)
    .filter(receipt => !before.some(old => old.memberId === receipt.memberId));
  if (!added.length) return true;
  const arrival = previous.planetArrival;
  if (!arrival || arrival.status !== 'complete' || !arrival.insertion ||
      JSON.stringify(requested.planetArrival) !== JSON.stringify(arrival) ||
      JSON.stringify(requested.planetArrivalRun) !== JSON.stringify(previous.planetArrivalRun) ||
      !companionDeathResumeAllowedV4(previous, arrival.runId, arrival.personalShipId, arrival.insertion) ||
      !companionDeathResumeAllowedV4(requested, arrival.runId, arrival.personalShipId, arrival.insertion)) return false;
  return added.every(receipt => validCompanionDeathReceiptV4(receipt, {
    runId: arrival.runId, missionId: arrival.missionId, encounterRun: arrival.encounterRun,
  }));
}
