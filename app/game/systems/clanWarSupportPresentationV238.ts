import type { WarRtsLogisticsJobV235 } from "./clanWarRtsLogisticsV235";

export interface WarRtsCareReceiptV238 { jobId: string; unitId: string; patientId: string; at: number; progress: number }
export interface WarRtsCarePresentationV238 {
  missionId: string; time: number;
  progress: Map<string, number>;
  active: Map<string, WarRtsCareReceiptV238>;
}
/** A medic gesture follows an actual increase of treatment progress. Merely
 * having an order, approaching the depot or waiting under contest is not care. */
export function updateWarRtsCarePresentationV238(previous: WarRtsCarePresentationV238 | undefined, state: {
  mission: { id: string }; time: number; jobs: readonly WarRtsLogisticsJobV235[];
}): WarRtsCarePresentationV238 {
  const jobs = state.jobs.filter(job => job.kind === "heal" && job.patientId);
  if (!previous || previous.missionId !== state.mission.id || state.time < previous.time || state.time - previous.time > 1) {
    return { missionId: state.mission.id, time: state.time, progress: new Map(jobs.map(job => [job.id, job.progress])), active: new Map() };
  }
  const live = new Set(jobs.map(job => job.id));
  for (const id of previous.progress.keys()) if (!live.has(id)) previous.progress.delete(id);
  for (const [unitId, receipt] of previous.active) if (!live.has(receipt.jobId) || state.time - receipt.at > .15) previous.active.delete(unitId);
  for (const job of jobs) {
    const old = previous.progress.get(job.id) ?? 0;
    if (job.progress > old) previous.active.set(job.unitId, { jobId: job.id, unitId: job.unitId, patientId: job.patientId!, at: state.time, progress: job.progress });
    previous.progress.set(job.id, job.progress);
  }
  previous.time = state.time;
  return previous;
}
