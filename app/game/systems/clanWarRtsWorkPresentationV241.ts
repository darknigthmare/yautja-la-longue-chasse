import type { WarRtsStateV240 } from "./clanWarRtsCargoMissionsV240";
import type { WarRtsStateV241 } from "./clanWarRtsBeaconMissionsV241";

export type RtsWorkSemanticV241 = "artisan-work" | "cargo-haul" | "track-read" | "trap-work" | "ice-probe" | "ice-brace";
export interface RtsWorkJobV241 {
  id: string;
  progress: number;
  working: boolean;
  target: { x: number; y: number };
  workers: { id: string; semantic: RtsWorkSemanticV241 }[];
}
export interface RtsWorkReceiptV241 {
  jobId: string;
  semantic: RtsWorkSemanticV241;
  at: number;
  progress: number;
  target: { x: number; y: number };
}
export interface RtsWorkPresentationV241 {
  missionId: string;
  time: number;
  progress: Map<string, number>;
  workers: Map<string, RtsWorkReceiptV241>;
}

/** Observes completed simulation work; never advances an order or writes a save.
 * A queued task, a carried kit and a waiting operator are not work receipts.
 * Pausing freezes the receipt's progress; loading establishes a fresh baseline. */
export function updateRtsWorkPresentationV241(previous: RtsWorkPresentationV241 | undefined, frame: {
  missionId: string; time: number; jobs: readonly RtsWorkJobV241[];
}): RtsWorkPresentationV241 {
  const progress = new Map(frame.jobs.map(job => [job.id, job.progress]));
  if (!previous || previous.missionId !== frame.missionId || frame.time < previous.time || frame.time - previous.time > 1) {
    return { missionId: frame.missionId, time: frame.time, progress, workers: new Map() };
  }
  const workers = new Map<string, RtsWorkReceiptV241>();
  for (const job of frame.jobs) {
    if (!job.working || !Number.isFinite(job.progress)) continue;
    const before = previous.progress.get(job.id);
    const advanced = before !== undefined && job.progress > before && frame.time > previous.time;
    for (const worker of job.workers) {
      const last = previous.workers.get(worker.id);
      if (advanced) workers.set(worker.id, {
        jobId: job.id, semantic: worker.semantic, at: frame.time,
        progress: job.progress, target: { ...job.target },
      });
      else if (last && last.jobId === job.id && last.semantic === worker.semantic &&
        before !== undefined && job.progress >= before && frame.time - last.at < .15) workers.set(worker.id, last);
    }
  }
  return { missionId: frame.missionId, time: frame.time, progress, workers };
}

/** Cargo work already exists in V240. Its own counters distinguish fetching,
 * walking, alignment, actual winching and pauses caused by tide or missing guards. */
export function cargoWorkJobsV241(state: Pick<WarRtsStateV240, "units" | "missionV240">): RtsWorkJobV241[] {
  const mission = state.missionV240;
  if (!mission) return [];
  return mission.orders.flatMap(order => {
    if (!["install", "align", "haul"].includes(order.operation) || order.operation === "install" && order.workStage === "fetch") return [];
    const target = order.operation === "align" ? mission.lots.find(lot => lot.id === order.targetId) : mission.winch;
    if (!target) return [];
    return [{
      id: `${order.actionId}:${order.operation}:${order.workStage}`,
      progress: order.progress,
      working: order.phase === "working",
      target: { x: target.x, y: target.y },
      workers: order.unitIds.flatMap(id => {
        const unit = state.units.find(candidate => candidate.id === id);
        if (!unit || unit.status !== "active" || unit.hp <= 0 || unit.path.length) return [];
        const semantic = unit.unitId === "W3-U20" ? "artisan-work" : unit.unitId === "W3-U19" ? "cargo-haul" : null;
        return semantic ? [{ id, semantic: semantic as RtsWorkSemanticV241 }] : [];
      }),
    }];
  });
}

/** A recruited U20 may work on the optical console or the beach marker.
 * Observing, taking an object and crossing stairs do not use the tool cycle. */
export function beaconWorkJobsV241(state: Pick<WarRtsStateV241, "units" | "missionV241">): RtsWorkJobV241[] {
  const mission = state.missionV241;
  if (!mission) return [];
  return mission.orders.flatMap(order => {
    if (order.operation !== "disable" && order.operation !== "relight") return [];
    const target = mission.devices.find(device => device.id === order.targetId);
    if (!target) return [];
    return [{
      id: `${order.actionId}:${order.operation}`, progress: order.progress,
      working: order.phase === "working", target: { x: target.x, y: target.y },
      workers: order.unitIds.flatMap(id => {
        const unit = state.units.find(candidate => candidate.id === id);
        return unit?.unitId === "W3-U20" && unit.status === "active" && unit.hp > 0 && !unit.path.length ? [{ id, semantic: "artisan-work" as const }] : [];
      }),
    }];
  });
}
