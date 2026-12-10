import type { MissionResult, SaveGame } from "../types";
import { amengiCampaignMissionV1, normalizeAmengiCampaignProgressV1, recordAmengiMissionReportV1 } from "./amengiCampaignV1";
import { inspectPlayerProstheticsV1, playerProstheticsEffectsV1, settlePlayerProstheticsHuntV1 } from "./playerProstheticsV1";

type MedicalCampaignV1 = Pick<SaveGame, "createdAt" | "amengiCampaignV1" | "prostheticsV1">;

/** Freeze the living hunter's actual care state at departure. A memory's body
 * and injuries belong to the borrowed character, never the present campaign. */
export function amengiPlayerMedicalConfigurationV1(save: MedicalCampaignV1, missionKey: string) {
  if (amengiCampaignMissionV1(missionKey)?.era !== "present") return {
    playerInjuryModeV1: "assisted" as const, playerRecoverySpeedV1: 1, playerTraumaEnabledV1: false,
  };
  return {
    playerInjuryModeV1: inspectPlayerProstheticsV1(save.prostheticsV1, save.createdAt).state?.mode ?? "standard",
    playerRecoverySpeedV1: playerProstheticsEffectsV1(save.prostheticsV1, save.createdAt).moveSpeedMultiplier,
    playerTraumaEnabledV1: true,
  };
}

/** A terminal journal attempt and its medical sequel use one durable writer.
 * The native encounter counter is the actual prior attempt count of this
 * Amengi mission; the shared desert host does not alter campaign missions.
 * No Amengi attack currently supplies identified anatomical severing evidence. */
export function amengiPlayerReturnPatchV1(save: MedicalCampaignV1, runId: string, result: MissionResult):
  Partial<Pick<SaveGame, "amengiCampaignV1" | "prostheticsV1">> | null {
  if (result.playerAnatomicalTraumaV1 !== undefined) return null;
  const previous = normalizeAmengiCampaignProgressV1(save.amengiCampaignV1, save.createdAt);
  const next = recordAmengiMissionReportV1(previous, save.createdAt, runId, result);
  if (!previous || !next) return null;
  const receipt = next.receipts.find(item => item.runId === runId);
  if (!receipt) return null;
  if (amengiCampaignMissionV1(receipt.missionKey)?.era === "ancestral") return { amengiCampaignV1: next };
  // An identical already-confirmed report can be acknowledged, but can never
  // acquire an injury later. The journal binds Second Wind on every retry.
  if (previous.activeRun?.runId !== runId) return { amengiCampaignV1: next,
    ...(save.prostheticsV1 ? { prostheticsV1: save.prostheticsV1 } : {}) };
  const beforeAttempts = previous.records[receipt.missionKey]?.attempts ?? 0;
  const medical = settlePlayerProstheticsHuntV1(save.prostheticsV1, save.createdAt, result, {
    ownerSaveCreatedAt: save.createdAt, missionId: receipt.report.missionId, runId, encounterRun: beforeAttempts,
  }, { beforeAttempts, afterAttempts: next.records[receipt.missionKey]?.attempts ?? 0, protectedEncounter: false });
  if (!medical.ok) return null;
  return { amengiCampaignV1: next, ...(medical.state ? { prostheticsV1: medical.state } : {}) };
}
