import type { WeaponId } from "../types";

/** Burning is separate from open wounds; these numbers are LLH balance, not PHG measurements. */
const BURN_PROFILES_V275 = {
  "city-wrist-launcher-phg": { weaponId: "wrist-cannon", contact: "projectile", duration: 4, interval: 0.5, damage: 2 },
  "father-yautja-sword-phg": { weaponId: "sword", contact: "blade", duration: 2.5, interval: 0.5, damage: 2.5 },
} as const;
type BurnModelV275 = keyof typeof BURN_PROFILES_V275;
export interface WeaponBurnStateV275 {
  version: 1;
  weaponId: WeaponId;
  modelId: BurnModelV275;
  remainingSeconds: number;
  pulseRemainingSeconds: number;
  targetPart?: "morsure" | "feinte" | "bile";
}
const object = (raw: unknown): raw is Record<string, unknown> => !!raw && typeof raw === "object" && !Array.isArray(raw);
const finite = (raw: unknown): raw is number => typeof raw === "number" && Number.isFinite(raw);
const stable = (value: number): number => Math.round(value * 1e6) / 1e6;

export function isWeaponBurnSnapshotV275(raw: unknown): raw is WeaponBurnStateV275 {
  if (!object(raw) || raw.version !== 1 || typeof raw.modelId !== "string" ||
    !Object.hasOwn(BURN_PROFILES_V275, raw.modelId)) return false;
  const profile = BURN_PROFILES_V275[raw.modelId as BurnModelV275];
  return raw.weaponId === profile.weaponId && finite(raw.remainingSeconds) && raw.remainingSeconds > 0 &&
    raw.remainingSeconds <= profile.duration && finite(raw.pulseRemainingSeconds) &&
    raw.pulseRemainingSeconds > 0 && raw.pulseRemainingSeconds <= profile.interval &&
    (raw.targetPart === undefined || (typeof raw.targetPart === "string" && ["morsure", "feinte", "bile"].includes(raw.targetPart)));
}

/** Call only on a confirmed damaging contact. Throwing a body cannot transfer the sword's plasma edge. */
export function applyWeaponBurnV275(raw: unknown, weaponId: WeaponId, modelId: string | null | undefined,
  contact: "projectile" | "blade" | "throw" = "projectile", targetPart?: WeaponBurnStateV275["targetPart"]): WeaponBurnStateV275 | null {
  const existing = isWeaponBurnSnapshotV275(raw) ? { ...raw } : null;
  if (!modelId || !Object.hasOwn(BURN_PROFILES_V275, modelId)) return existing;
  const key = modelId as BurnModelV275, profile = BURN_PROFILES_V275[key];
  if (weaponId !== profile.weaponId || contact !== profile.contact) return existing;
  return { version: 1, weaponId, modelId: key, remainingSeconds: profile.duration,
    pulseRemainingSeconds: existing && existing.targetPart === targetPart ? Math.min(existing.pulseRemainingSeconds, profile.interval) : profile.interval,
    ...(targetPart ? { targetPart } : {}) };
}

/** Uses simulation seconds, cannot accumulate while paused, and preserves pulse cadence through refresh/save. */
export function tickWeaponBurnV275(raw: unknown, deltaSeconds: number, extinguished = false): {
  state: WeaponBurnStateV275 | null; damage: number; pulses: number;
} {
  if (extinguished || !isWeaponBurnSnapshotV275(raw)) return { state: null, damage: 0, pulses: 0 };
  const profile = BURN_PROFILES_V275[raw.modelId];
  const delta = Math.min(raw.remainingSeconds, finite(deltaSeconds) ? Math.max(0, deltaSeconds) : 0);
  if (delta <= 0) return { state: { ...raw }, damage: 0, pulses: 0 };
  // Resolve pulses on the same microsecond boundary as the persisted timers.
  const overdue = stable(delta - raw.pulseRemainingSeconds);
  const pulses = overdue < 0 ? 0 : 1 + Math.floor(overdue / profile.interval);
  const remainingSeconds = stable(raw.remainingSeconds - delta);
  const pulseRemainingSeconds = stable(pulses * profile.interval - overdue);
  return { state: remainingSeconds > 0 ? { ...raw, remainingSeconds, pulseRemainingSeconds } : null,
    damage: stable(pulses * profile.damage), pulses };
}
