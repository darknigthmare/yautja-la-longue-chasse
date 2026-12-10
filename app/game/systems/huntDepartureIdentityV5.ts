import type { SaveGame } from '../types';
import type { JsonObject } from './activeHuntSave';

export interface HuntDepartureSourceV5 {
  runId: string;
  configuration: JsonObject;
  missionId?: string;
  encounterRun?: number;
}
const identifier = (raw: unknown): raw is string => typeof raw === 'string' && raw.length > 0 && raw.length <= 160 && !/[\x00-\x1f\x7f]/.test(raw);

/** A sidecar runId is a rotating writer lease. The accepted arrival remains
 * the identity of the physical outing, its companions and their receipts. */
export function huntDepartureRunIdV5(save: SaveGame, source: HuntDepartureSourceV5): string | null {
  const pinned = source.configuration.departureRunIdV5;
  const arrival = save.planetArrival, run = save.planetArrivalRun;
  if (pinned !== undefined && !identifier(pinned)) return null;
  if (!arrival || !run) {
    // Historical standalone hunts did not carry an arrival. They retain their
    // old identity semantics and cannot acquire a V5 personal trial on resume.
    return pinned === undefined && source.configuration.apprenticeTrialV5 === undefined &&
      identifier(source.runId) ? source.runId : null;
  }
  if (arrival.ownerCreatedAt !== save.createdAt || run.ownerCreatedAt !== save.createdAt ||
      arrival.runId !== run.runId || !identifier(arrival.runId) ||
      source.missionId !== undefined && source.missionId !== arrival.missionId ||
      source.encounterRun !== undefined && source.encounterRun !== arrival.encounterRun ||
      save.missionProgress[arrival.missionId]?.attempts !== arrival.encounterRun) return null;
  const expected = run.configuration.departureRunIdV5;
  if ((pinned !== undefined || expected !== undefined) && (pinned !== expected || pinned !== arrival.runId)) return null;
  return arrival.runId;
}
