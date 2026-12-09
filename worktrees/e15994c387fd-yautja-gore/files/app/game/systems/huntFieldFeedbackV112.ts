import type { RiteCorpseV77, RitesOfHuntV77 } from "./ritesOfHuntV77";
import { RITE_DURATIONS_V77 } from "./ritesOfHuntV77.ts";
import { huntSuspensionStrokeCrossedV279 } from "./huntSuspensionTimingV279.ts";

export type HuntFieldSoundV112 = "field-work" | "field-secure";
type WorkObservation = Pick<RitesOfHuntV77, "operation" | "completedEventIds"> & {
  /** Snapshot these two fields before mutable transport updates. */
  corpses?: readonly Pick<RiteCorpseV77, "id" | "supportId">[];
};
const isWork = (action: string) => action === "flay" || action === "hang" || action.startsWith("harvest-");

/** Discrete feedback on the simulation clock. Loading a ledger, interrupting a
 * gesture or repainting a frame never produces a successful-work sound. */
export function huntFieldWorkSoundsV112(before: WorkObservation, after: WorkObservation): HuntFieldSoundV112[] {
  const completed = after.completedEventIds.some(id =>
    isWork(id.split(":", 1)[0]) && !before.completedEventIds.includes(id));
  if (completed) return ["field-secure"];
  const previous = before.operation;
  if (previous?.action === "hang" && !after.operation && previous.supportId &&
      after.completedEventIds.includes("hang:" + previous.corpseId) &&
      before.corpses?.some(corpse => corpse.id === previous.corpseId && corpse.supportId === null) &&
      after.corpses?.some(corpse => corpse.id === previous.corpseId && corpse.supportId === previous.supportId)) {
    // A repeat hoist closes the same physical cable without creating another
    // receipt. An old receipt alone, a pause or an interruption cannot play it.
    return ["field-secure"];
  }
  const operation = after.operation;
  if (!operation || !isWork(operation.action) || !Number.isFinite(operation.elapsed) || operation.elapsed <= 0) return [];
  if (operation.action === "hang") {
    // The existing hand/body timing owns the two hauling accents. An admitted
    // operation must advance across a marker; loading one already in progress
    // or changing its support cannot manufacture an earlier stroke.
    if (!previous || previous.action !== "hang" || previous.corpseId !== operation.corpseId ||
      previous.supportId !== operation.supportId) return [];
    return huntSuspensionStrokeCrossedV279(previous.elapsed / RITE_DURATIONS_V77.hang,
      operation.elapsed / RITE_DURATIONS_V77.hang) ? ["field-work"] : [];
  }
  if (!previous || previous.corpseId !== operation.corpseId || previous.action !== operation.action) return ["field-work"];
  if (operation.elapsed <= previous.elapsed) return [];
  // One quiet stroke at most per update, even after a long frame. No timers,
  // persistent audio loops or offline catch-up are introduced.
  return previous.elapsed === 0 || Math.floor(operation.elapsed / .64) > Math.floor(previous.elapsed / .64)
    ? ["field-work"] : [];
}
