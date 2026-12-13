import { MISSIONS } from "../data";
import type { SaveGame } from "../types";
import { actEndgameV213, consumeEndgameCaptureIntakeV1, endgameEncounterViewV213, normalizeEndgameV213, type EndgameContextV213, type EndgameV213 } from "./endgameV213";
import { readEndgameCaptureReserveCommandV1 } from "./endgameCaptureIntakeV1";
import type { RecordInfractionInputV147 } from "./honorTribunalV147";
import { inspectLongMemory } from "./longMemoryR2M055";
import { inspectSuccessorTrial } from "./successorTrialR2M054";

/** One campaign context for the live controls and the confirmed write. */
export function endgameContextFromSaveV213(current: SaveGame): EndgameContextV213 & { hasBiomask: boolean } {
  const longMemory = current.clanShipOperations?.longMemory, successor = current.clanShipOperations?.successorTrial;
  return {
    owner: current.createdAt, clanLeader: !!current.clanLeaderV212?.leads,
    reserveCeded: !!current.clanLeaderV212?.reserveCeded, honor: current.profile.honor,
    longMemory: inspectLongMemory(longMemory) && longMemory.longMemorySuccess,
    successor: inspectSuccessorTrial(successor) && successor.transmissionTrialObserved,
    hasBiomask: !!current.appearance.biomaskId,
    huntCompletions: Object.fromEntries(MISSIONS.map(mission => [mission.id, current.missionProgress[mission.id]?.completions ?? 0])),
    huntedOrigins: [
      ...MISSIONS.filter(mission => (current.missionProgress[mission.id]?.completions ?? 0) > 0).map(mission => mission.planetName),
      ...(current.earthV171 ? ["Terre"] : []),
    ],
  };
}

/** Ordinary writes retain recorded conduct. Explicit archive replacement keeps
 * its separate import/reset path and never creates a new accusation. */
export function keepsEndgameConductV213(previous: EndgameV213 | null | undefined, requested: EndgameV213 | null | undefined): boolean {
  if (!previous || !Number.isSafeInteger(previous.dishonor) || previous.dishonor <= 0) return true;
  return !!requested && requested.owner === previous.owner && Number.isSafeInteger(requested.dishonor) && requested.dishonor >= previous.dishonor;
}

/** Writer boundary for opted-in captures. The source gesture is replayed with
 * the previous campaign's real access and mission context; the entire Endgame
 * result must match. Reserve checks the other half of an admission transaction. */
export function endgameCaptureIntakeSuccessorV1(previousSave: SaveGame, nextSave: SaveGame): boolean {
  const hasBefore = previousSave.endgameV213?.captureIntakeV1 !== undefined;
  const hasAfter = nextSave.endgameV213?.captureIntakeV1 !== undefined;
  if (!hasBefore && !hasAfter) return true;
  if (previousSave.createdAt !== nextSave.createdAt || !hasAfter) return false;
  const before = normalizeEndgameV213(previousSave.endgameV213, previousSave.createdAt);
  const after = normalizeEndgameV213(nextSave.endgameV213, nextSave.createdAt);
  if (previousSave.endgameV213 != null && !before || !after?.captureIntakeV1) return false;
  const oldLedger = before?.captureIntakeV1, ledger = after.captureIntakeV1;
  // The format upgrade shares the same permanent sequence and cannot be undone
  // by a later V1 caller, admission retry or unrelated campaign write.
  if (oldLedger?.version === 2 && ledger.version !== 2) return false;
  const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
  if (same(oldLedger, ledger)) return !oldLedger?.active || same(before?.capture, after.capture);
  if (ledger.revision !== (oldLedger?.revision ?? 0) + 1 || ledger.lastCommand.expectedRevision !== (oldLedger?.revision ?? 0)) return false;
  const command = ledger.lastCommand;
  if (command.type === "source") {
    const expected = actEndgameV213(before, command.command, endgameContextFromSaveV213(previousSave));
    return expected.ok && same(normalizeEndgameV213(expected.state, previousSave.createdAt), after);
  }
  if (!before) return false;
  const reserveCommand = readEndgameCaptureReserveCommandV1(nextSave.reserveHuntV1?.lastCommand);
  if (!reserveCommand || !same(reserveCommand, command.reserveCommand)) return false;
  const expected = consumeEndgameCaptureIntakeV1(before, command.captureId, command.expectedRevision, command.reserveCommand);
  return !!expected && same(normalizeEndgameV213(expected, previousSave.createdAt), after);
}

/** Only this newly played arena killing supplies a mask record. A historic
 * counter, a captive release or an import is not evidence of such an act. The
 * existing tribunal, not this receipt, determines any sentence. */
export function endgameArenaInfractionV213(previous: SaveGame | null, requested: SaveGame): RecordInfractionInputV147 | null {
  const before = previous?.endgameV213, after = requested.endgameV213;
  const view = before?.arena?.view;
  if (!previous || previous.createdAt !== requested.createdAt || !previous.appearance.biomaskId ||
      !before || !after || before.owner !== previous.createdAt || after.owner !== requested.createdAt ||
      !Number.isSafeInteger(before.dishonor) || before.dishonor < 0 || !Number.isSafeInteger(after.dishonor) ||
      before.arena?.captive !== "civilian" || !before.reserve.includes("civilian") || !view ||
      !Number.isFinite(view.playerHealth) || view.playerHealth <= 0 || !Number.isFinite(view.targetHealth) || view.targetHealth < 0 ||
      !Number.isSafeInteger(view.exchange) || view.exchange < 0 || typeof view.opening !== "boolean" || typeof view.lastEvent !== "string" ||
      endgameEncounterViewV213("civilian", view).phase !== "decision" || !normalizeEndgameV213(before, previous.createdAt)) return null;
  const context = endgameContextFromSaveV213(previous);
  const expected = actEndgameV213(before, { type: "arena", action: "finish" }, context);
  if (!expected.ok || after.dishonor !== before.dishonor + 1) return null;
  const expectedState = normalizeEndgameV213(expected.state, previous.createdAt), afterState = normalizeEndgameV213(after, requested.createdAt);
  if (!expectedState || !afterState || JSON.stringify(expectedState) !== JSON.stringify(afterState)) return null;
  const traceId = `reserve-unarmed:${after.dishonor}`;
  if ([previous.tribunalV147, requested.tribunalV147].some(tribunal =>
    tribunal?.infractions.some(infraction => infraction.traces.some(trace => trace.id === traceId)))) return null;
  return {
    kind: "kill-defenseless-or-unworthy", jurisdiction: "internal", recordedAt: requested.updatedAt,
    source: { owner: "reserve-v213" },
    witnesses: [], traces: [{ id: traceId, kind: "mask-recording", shows: "act",
      label: "Arène de la réserve : le civil ne portait aucune arme avant le coup mortel. Relevé de ton masque." }],
  };
}
