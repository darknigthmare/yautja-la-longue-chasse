/** Campaign transaction checks for the tribunal's played reparation. */
import type { SaveGame } from "../types";
import type { PlanetArrivalState } from "./planetArrival";
import type { PlanetArrivalRun } from "./planetArrivalRun";
import {
  applyTribunalActionV147, normalizeHonorTribunalV147,
  type HonorTribunalV147, type TribunalActionV147, type TribunalTrialV147,
} from "./honorTribunalV147";
import {
  bindTribunalReparationHuntV147, parseTribunalReparationHuntV147,
  tribunalReparationMatchesCampaignV147, type TribunalReparationHuntV147,
} from "./tribunalReparationHuntV147";

const same = (left: unknown, right: unknown) => JSON.stringify(left ?? null) === JSON.stringify(right ?? null);

/** Bound in the same transaction as the real departure. Resume may replace its
 * technical run id; the original mission, encounter and start time stay stable. */
export function bindTribunalReparationDepartureV147(
  save: SaveGame, arrival: PlanetArrivalState, run: PlanetArrivalRun,
): HonorTribunalV147 | null | undefined {
  const tribunal = save.tribunalV147, reparation = tribunal?.reparation;
  if (!tribunal || !reparation || reparation.hunt?.outcome === "success") return tribunal;
  const verdict = tribunal.verdicts.find(item => item.id === reparation.verdictId);
  const progress = save.missionProgress[arrival.missionId];
  if (!verdict || !progress || progress.status === "locked" ||
      arrival.ownerCreatedAt !== save.createdAt || run.ownerCreatedAt !== save.createdAt ||
      arrival.runId !== run.runId || arrival.encounterRun !== progress.attempts ||
      !Number.isFinite(Date.parse(run.startedAt)) || Date.parse(run.startedAt) < Date.parse(reparation.orderedAt)) return tribunal;
  return bindTribunalReparationHuntV147(tribunal, {
    ownerSaveCreatedAt: save.createdAt, missionId: arrival.missionId, encounterRun: arrival.encounterRun,
    missionCompletions: progress.completions, startedAt: run.startedAt, runId: run.runId,
  });
}

/** Published v2 hunts remain readable; historical counts never manufacture one.
 * Every terminal hunt was settled through the modern harvest encounter ledger. */
export function tribunalEvidenceMatchesCampaignV147(save: SaveGame): boolean {
  const relay = save.tribunalV147?.relay;
  if (relay && relay.ownerCreatedAt !== save.createdAt) return false;
  if (!tribunalReparationMatchesCampaignV147(save.tribunalV147, save.createdAt, save.missionProgress)) return false;
  const hunt = save.tribunalV147?.reparation?.hunt;
  return !hunt || hunt.outcome === "active" ||
    (save.inventory.harvestV112?.settledEncounterRuns[hunt.missionId] ?? -1) >= hunt.encounterRun;
}

function sanctions(tribunal: HonorTribunalV147 | null | undefined) {
  const reparation = tribunal?.reparation;
  return {
    freeze: tribunal?.freeze ?? null,
    exile: tribunal?.exile ?? null,
    rankFloor: tribunal?.rankFloor ?? null,
    secondChanceUsed: tribunal?.secondChanceUsed ?? false,
    reparation: reparation ? {
      verdictId: reparation.verdictId, kind: reparation.kind,
      missionsCompletedAtSentence: reparation.missionsCompletedAtSentence, orderedAt: reparation.orderedAt,
    } : null,
  };
}

function departure(hunt: TribunalReparationHuntV147) {
  return { ownerCreatedAt: hunt.ownerCreatedAt, missionId: hunt.missionId, encounterRun: hunt.encounterRun,
    completionsAtDeparture: hunt.completionsAtDeparture, startedAt: hunt.startedAt };
}

function newlySettledHunt(previous: SaveGame, requested: SaveGame): boolean {
  const before = previous.tribunalV147?.reparation;
  const after = requested.tribunalV147?.reparation;
  const oldHunt = before?.hunt, newHunt = after?.hunt;
  if (!before || !after || !oldHunt || !newHunt || oldHunt.outcome !== "active" || newHunt.outcome === "active" ||
      !parseTribunalReparationHuntV147(newHunt) || !same(departure(oldHunt), departure(newHunt)) ||
      before.verdictId !== after.verdictId || before.kind !== after.kind || before.orderedAt !== after.orderedAt ||
      newHunt.ownerCreatedAt !== previous.createdAt) return false;
  const prior = previous.missionProgress[newHunt.missionId], next = requested.missionProgress[newHunt.missionId];
  const watermark = requested.inventory.harvestV112?.settledEncounterRuns[newHunt.missionId];
  const priorWatermark = previous.inventory.harvestV112?.settledEncounterRuns[newHunt.missionId] ?? -1;
  const successfulMission = newHunt.outcome === "success" || newHunt.outcome === "conduct-breached";
  return newHunt.encounterRun === prior.attempts && oldHunt.completionsAtDeparture === prior.completions &&
    watermark === newHunt.encounterRun && priorWatermark < newHunt.encounterRun &&
    next.attempts === prior.attempts + 1 && next.completions === prior.completions + Number(successfulMission) &&
    (!successfulMission || next.status === "completed") && next.lastPlayedAt === newHunt.completedAt &&
    Date.parse(newHunt.completedAt!) >= Date.parse(oldHunt.startedAt) &&
    Date.parse(newHunt.completedAt!) > Date.parse(before.orderedAt) &&
    Date.parse(newHunt.completedAt!) <= Date.parse(requested.updatedAt);
}

/** Derive one possible button press. The native reducer and canonical reader
 * below still check the case, all receipts, the stage and the exact result. */
function hearingAction(before: TribunalTrialV147 | null | undefined, after: TribunalTrialV147): TribunalActionV147 | null {
  if (!before) return after.summonsReceipt !== undefined
    ? { type: "open-received-trial", infractionId: after.infractionId, receipt: after.summonsReceipt }
    : { type: "open-trial", infractionId: after.infractionId };
  if (before.step === "accusation") return { type: "hear-accusation" };
  if (before.step === "defense") {
    const traceId = after.presentedTraceIds.find(id => !before.presentedTraceIds.includes(id));
    return traceId ? { type: "present-evidence", traceId } : { type: "close-evidence" };
  }
  if (before.step === "witnesses") {
    const witnessId = after.calledWitnessIds.find(id => !before.calledWitnessIds.includes(id));
    return witnessId ? { type: "call-witness", witnessId } : { type: "close-witnesses" };
  }
  return null;
}

/** A stale ordinary write must not erase a return, lift a sanction, or revive a
 * completed trial. Explicit archive replacement keeps its separate contract. */
export function isTribunalSaveSuccessorV147(previous: SaveGame, requested: SaveGame, currentRankThreshold: number): boolean {
  const before = previous.tribunalV147, after = requested.tribunalV147;
  // Earth and reserve emitters append evidence only after the requested save passes
  // this boundary. A caller cannot prefill a record and suppress their native receipt.
  if (after?.infractions.some(i => i.source && i.source.owner !== "hunt-v1" &&
      !before?.infractions.some(previousCase => previousCase.id === i.id))) return false;
  const oldHunt = before?.reparation?.hunt, newHunt = after?.reparation?.hunt;
  const newVerdicts = (after?.verdicts ?? []).filter(verdict =>
    !before?.verdicts.some(old => old.id === verdict.id));
  const context = {
    honor: previous.profile.honor, rankId: previous.profile.rankId, currentRankThreshold,
    missionsCompleted: previous.statistics.missionsCompleted, missionProgress: previous.missionProgress,
    ownerCreatedAt: previous.createdAt, declaration: previous.justice.declaration,
    now: requested.updatedAt,
  };

  if (!same(before?.relay, after?.relay)) {
    // Replay a single durable operation. No batch, truncation, revision fork,
    // combined verdict, or old tab can replace a receipt or resurrect a relay.
    const revision = before?.relay?.events.length ?? 0;
    const event = after?.relay?.events[revision];
    if (!before || !event || after?.relay?.events.length !== revision + 1 ||
        Date.parse(event.at) > Date.parse(requested.updatedAt)) return false;
    const action: TribunalActionV147 = event.type === "received"
      ? { type: "transmit-trace", infractionId: event.infractionId, judge: event.judge, traceId: event.trace.id, revision }
      : { type: "destroy-relay", infractionId: event.infractionId, revision };
    const played = applyTribunalActionV147(before, action, { ...context, now: event.at });
    return played.ok && played.changed && same(played.tribunal, after) &&
      requested.profile.honor === played.honor && requested.justice.declaration === played.declaration;
  }

  if (newVerdicts.length) {
    // The hearing commits one verdict from its already durable deliberation.
    if (newVerdicts.length !== 1 || before?.trial?.step !== "deliberation" ||
        !Number.isFinite(currentRankThreshold) || currentRankThreshold < 0) return false;
    const played = applyTribunalActionV147(before, { type: "hear-verdict" }, { ...context, now: newVerdicts[0].deliveredAt });
    return played.ok && same(played.tribunal, after) &&
      requested.profile.honor === played.honor && requested.justice.declaration === played.declaration;
  }

  const beforeAdjournedAt = before?.trial?.adjournedAt;
  const afterAdjournedAt = after?.trial?.adjournedAt;
  const beforeRevision = before?.trial?.adjournmentRevision ?? 0;
  const afterRevision = after?.trial?.adjournmentRevision ?? 0;
  if (beforeAdjournedAt !== afterAdjournedAt || beforeRevision !== afterRevision) {
    // The monotone receipt distinguishes explicit resumption from a stale pre-pause snapshot.
    const type = afterAdjournedAt !== undefined ? "adjourn-trial" : "resume-trial";
    const played = applyTribunalActionV147(before, { type }, {
      ...context, now: afterAdjournedAt ?? requested.updatedAt,
    });
    if (!played.ok || !same(played.tribunal, after) ||
        requested.profile.honor !== played.honor || requested.justice.declaration !== played.declaration) return false;
  } else if (!same(before?.trial, after?.trial)) {
    if (beforeAdjournedAt !== undefined || !after?.trial) return false;
    const action = hearingAction(before?.trial, after.trial);
    if (!action) return false;
    const played = applyTribunalActionV147(before, action, { ...context, now: after.trial.openedAt });
    // The reader sorts presented evidence into dossier order, even after a reverse selection.
    return played.ok && same(normalizeHonorTribunalV147(played.tribunal), after) &&
      requested.profile.honor === played.honor && requested.justice.declaration === played.declaration;
  }

  if (!same(sanctions(before), sanctions(after))) {
    if (!before) return false;
    for (const type of ["surrender", "complete-reparation"] as const) {
      const played = applyTribunalActionV147(before, { type }, {
        ...context, now: type === "surrender" ? after?.reparation?.orderedAt ?? requested.updatedAt : requested.updatedAt,
      });
      if (played.ok && same(sanctions(played.tribunal), sanctions(after)) &&
          same(played.tribunal.reparation?.hunt, newHunt) && requested.profile.honor === played.honor &&
          requested.justice.declaration === played.declaration) return true;
    }
    return false;
  }

  if (same(oldHunt, newHunt)) return true;
  if (oldHunt?.outcome === "success" || !newHunt) return false;
  if (newHunt.outcome === "active") {
    const arrival = requested.planetArrival, run = requested.planetArrivalRun;
    if (!arrival || !run || same(previous.planetArrivalRun, run)) return false;
    const bound = bindTribunalReparationDepartureV147(previous, arrival, run);
    return same(bound?.reparation, after?.reparation) && same(sanctions(bound), sanctions(after));
  }
  return newlySettledHunt(previous, requested);
}
