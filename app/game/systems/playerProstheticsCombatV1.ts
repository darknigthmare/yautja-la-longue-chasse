import type { PlayerInjuryModeV1, PlayerTraumaV1 } from "./playerProstheticsV1";

/** Original authored move for this game's Guardian, not a franchise-wide rule.
 * It explicitly targets the right weapon arm. No random limb is inferred from
 * a broad actor hitbox, an ordinary projectile or generic low health. */
export const PLAYER_ANATOMICAL_ATTACK_V1 = {
  missionId: "ruins-ancient-guardian", attackId: "guardian-blade", slot: "right-arm",
  telegraphSeconds: 0.9,
  warning: "Lame mimétique : bras d’arme visé — parez ou esquivez.",
} as const;

export interface PlayerAnatomicalTraumaV1 {
  version: 1;
  missionId: typeof PLAYER_ANATOMICAL_ATTACK_V1.missionId;
  attackId: typeof PLAYER_ANATOMICAL_ATTACK_V1.attackId;
  slot: typeof PLAYER_ANATOMICAL_ATTACK_V1.slot;
  encounterRun: number;
  mode: PlayerInjuryModeV1;
  severity: "serious" | "severed";
  observedAtSeconds: number;
  healthBefore: number;
  appliedDamage: number;
  maxHealth: number;
  secondWindTriggered: true;
}

export function normalizePlayerInjuryModeV1(value: unknown): PlayerInjuryModeV1 {
  return value === "assisted" || value === "severe" ? value : "standard";
}

export function isPlayerAnatomicalTraumaV1(raw: unknown, missionId?: string, encounterRun?: number,
  mode?: PlayerInjuryModeV1): raw is PlayerAnatomicalTraumaV1 {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const value = raw as Record<string, unknown>;
  return value.version === 1 && value.missionId === PLAYER_ANATOMICAL_ATTACK_V1.missionId &&
    value.attackId === PLAYER_ANATOMICAL_ATTACK_V1.attackId && value.slot === PLAYER_ANATOMICAL_ATTACK_V1.slot &&
    Number.isSafeInteger(value.encounterRun) && (value.encounterRun as number) >= 0 &&
    ["standard", "assisted", "severe"].includes(value.mode as string) &&
    value.severity === (value.mode === "severe" ? "severed" : "serious") &&
    typeof value.observedAtSeconds === "number" && Number.isFinite(value.observedAtSeconds) && value.observedAtSeconds >= 0 &&
    typeof value.maxHealth === "number" && Number.isFinite(value.maxHealth) && value.maxHealth > 0 &&
    typeof value.healthBefore === "number" && Number.isFinite(value.healthBefore) && value.healthBefore > 0 && value.healthBefore <= value.maxHealth &&
    typeof value.appliedDamage === "number" && Number.isFinite(value.appliedDamage) && value.appliedDamage >= value.healthBefore &&
    value.secondWindTriggered === true && (missionId === undefined || value.missionId === missionId) &&
    (encounterRun === undefined || value.encounterRun === encounterRun) && (mode === undefined || value.mode === mode);
}

/** Called only after the actual damage handler has spent the available
 * Medicomp and triggered Second Wind. Guards and invulnerability are handled
 * before this call; a partially absorbed blow is also excluded. */
export function observePlayerAnatomicalTraumaV1(input: {
  enabled: boolean; customLevel: boolean; missionId: string; attackId?: string;
  encounterRun: number; mode: PlayerInjuryModeV1; elapsed: number;
  healthBefore: number; appliedDamage: number; maxHealth: number; shieldAbsorbed: boolean;
  secondWindTriggered: boolean;
}): PlayerAnatomicalTraumaV1 | null {
  if (!input.enabled || input.customLevel || input.shieldAbsorbed || !input.secondWindTriggered ||
    input.missionId !== PLAYER_ANATOMICAL_ATTACK_V1.missionId || input.attackId !== PLAYER_ANATOMICAL_ATTACK_V1.attackId) return null;
  const event: PlayerAnatomicalTraumaV1 = { version: 1, missionId: PLAYER_ANATOMICAL_ATTACK_V1.missionId,
    attackId: PLAYER_ANATOMICAL_ATTACK_V1.attackId, slot: PLAYER_ANATOMICAL_ATTACK_V1.slot,
    encounterRun: input.encounterRun, mode: input.mode,
    severity: input.mode === "severe" ? "severed" : "serious", observedAtSeconds: input.elapsed,
    healthBefore: input.healthBefore, appliedDamage: input.appliedDamage, maxHealth: input.maxHealth, secondWindTriggered: true };
  return isPlayerAnatomicalTraumaV1(event) ? event : null;
}

export function playerAnatomicalTraumaRecordV1(event: PlayerAnatomicalTraumaV1, sessionId: string, at: string): PlayerTraumaV1 {
  return { id: `trauma:${sessionId}`, sessionId, missionId: event.missionId, slot: event.slot,
    source: "boss-finisher", severity: event.severity, at };
}
