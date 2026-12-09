import {
  inspectPlayerProstheticsV1, PLAYER_BODY_LABELS_V1, playerLimbNeedsCareV1,
  playerLimbStatusV1, playerProstheticsEffectsV1,
  type PlayerBodySlotV1,
} from "./playerProstheticsV1.ts";

export interface PlayerMedicalReturnIdentityV1 {
  sessionId: string;
  missionId: string;
  completedAt: string;
}

export type PlayerMedicalReturnViewV1 =
  | { status: "pending" }
  | { status: "confirmed"; slot: PlayerBodySlotV1; label: string; condition: string;
      needsCare: boolean; action: "reconstruct" | "repair" | "restore" | "none"; movementPenaltyPercent: number };

/** A return message may describe only the exact settled sortie. Low health,
 * an older wound or an unconfirmed in-memory writer result never proves that
 * a new medical entry was saved. No field, receipt or resource is mutated. */
export function playerMedicalReturnViewV1(raw: unknown, ownerCreatedAt: string,
  identity: PlayerMedicalReturnIdentityV1 | null, persisted: boolean): PlayerMedicalReturnViewV1 | null {
  if (!identity) return null;
  const state = inspectPlayerProstheticsV1(raw, ownerCreatedAt).state;
  const trauma = state?.traumas.find(item => item.sessionId === identity.sessionId &&
    item.missionId === identity.missionId && item.at === identity.completedAt);
  if (!state || !trauma) return null;
  if (!persisted) return { status: "pending" };
  const limb = state.limbs[trauma.slot], needsCare = playerLimbNeedsCareV1(limb);
  const action = !needsCare ? "none" : limb.prosthesis ? "repair" : limb.condition === "missing" ? "reconstruct" : "restore";
  return { status: "confirmed", slot: trauma.slot, label: PLAYER_BODY_LABELS_V1[trauma.slot],
    condition: playerLimbStatusV1(limb), needsCare, action,
    movementPenaltyPercent: Math.round((1 - playerProstheticsEffectsV1(state, ownerCreatedAt).moveSpeedMultiplier) * 100) };
}
