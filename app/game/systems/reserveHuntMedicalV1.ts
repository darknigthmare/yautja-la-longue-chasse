import type { SaveGame } from '../types';
import type { ReserveHuntFieldV1 } from './reserveHuntSimulationV1';
import {
  inspectPlayerProstheticsV1, playerProstheticsEffectsV1, recordPlayerSevereInjuryV1,
  type PlayerInjuryModeV1,
} from './playerProstheticsV1';

/** Original reserve recovery rules. Only new, explicitly versioned departures
 * use them; an older sortie keeps its original movement and return contract. */
export interface ReserveHuntRecoveryV1 {
  version: 1;
  ownerCreatedAt: string;
  departedAt: string;
  dossierRevision: number;
  mode: PlayerInjuryModeV1;
  moveSpeedMultiplier: 1 | 0.97 | 0.94;
}

const MODES: Readonly<Record<PlayerInjuryModeV1, string>> = {
  assisted: 'Récupération assistée', standard: 'Standard', severe: 'Chasses à risque',
};

export function reserveHuntMedicalViewV1(save: Pick<SaveGame, 'createdAt' | 'prostheticsV1'>) {
  const inspection = inspectPlayerProstheticsV1(save.prostheticsV1, save.createdAt);
  const effects = playerProstheticsEffectsV1(save.prostheticsV1, save.createdAt);
  const mode = inspection.state?.mode ?? 'standard';
  return {
    available: inspection.status === 'ready' || inspection.status === 'legacy',
    dossierRevision: inspection.state?.revision ?? 0,
    mode, modeLabel: MODES[mode],
    unresolvedInjuries: effects.unresolvedInjuries,
    moveSpeedMultiplier: effects.moveSpeedMultiplier as ReserveHuntRecoveryV1['moveSpeedMultiplier'],
    movementPenaltyPercent: Math.round((1 - effects.moveSpeedMultiplier) * 100),
  };
}

export function createReserveHuntRecoveryV1(save: Pick<SaveGame, 'createdAt' | 'updatedAt' | 'prostheticsV1'>): ReserveHuntRecoveryV1 | null {
  const view = reserveHuntMedicalViewV1(save);
  if (!view.available || !Number.isFinite(Date.parse(save.updatedAt))) return null;
  return { version: 1, ownerCreatedAt: save.createdAt, departedAt: save.updatedAt,
    dossierRevision: view.dossierRevision, mode: view.mode, moveSpeedMultiplier: view.moveSpeedMultiplier };
}

export function reserveHuntRecoveryValidV1(value: unknown, runId: string): value is ReserveHuntRecoveryV1 {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  const keys = ['version', 'ownerCreatedAt', 'departedAt', 'dossierRevision', 'mode', 'moveSpeedMultiplier'];
  return Object.keys(v).length === keys.length && keys.every(key => Object.hasOwn(v, key)) && v.version === 1
    && typeof v.ownerCreatedAt === 'string' && Number.isFinite(Date.parse(v.ownerCreatedAt))
    && typeof runId === 'string' && runId.startsWith(`reserve:${v.ownerCreatedAt}:`)
    && typeof v.departedAt === 'string' && Number.isFinite(Date.parse(v.departedAt))
    && Number.isSafeInteger(v.dossierRevision) && (v.dossierRevision as number) >= 0
    && ['assisted', 'standard', 'severe'].includes(v.mode as string)
    && [1, 0.97, 0.94].includes(v.moveSpeedMultiplier as number)
    && (v.mode !== 'assisted' || v.moveSpeedMultiplier === 1);
}

/** Checks the frozen dossier before advancing a sortie. Once deterministic
 * inputs reach incapacity, records a general trauma, never an anatomical hit
 * or a severed limb. */
export function settleReserveHuntMedicalV1(save: Pick<SaveGame, 'createdAt' | 'prostheticsV1'>, field: ReserveHuntFieldV1) {
  const inspected = inspectPlayerProstheticsV1(save.prostheticsV1, save.createdAt);
  if (!field.recoveryV1) return { ok: true, state: null, reason: 'legacy-sortie' };
  const recovery = field.recoveryV1;
  if (!reserveHuntRecoveryValidV1(recovery, field.runId) || recovery.ownerCreatedAt !== save.createdAt
    || !['ready', 'legacy'].includes(inspected.status)
    || recovery.dossierRevision !== (inspected.state?.revision ?? 0)
    || recovery.mode !== (inspected.state?.mode ?? 'standard')
    || recovery.moveSpeedMultiplier !== playerProstheticsEffectsV1(save.prostheticsV1, save.createdAt).moveSpeedMultiplier)
    return { ok: false, state: null, reason: 'medical-departure-conflict' };
  if (field.phase !== 'incapacitated') return { ok: true, state: null, reason: 'no-incapacity' };
  if (field.player.hp !== 0 || !Number.isSafeInteger(field.tick) || field.tick < 1)
    return { ok: false, state: null, reason: 'invalid-incapacity' };
  // Simulation time, frozen departure and run identity make retry/replay exact.
  const eventTime = new Date(Date.parse(recovery.departedAt) + Math.round(field.tick * 1000 / 30));
  if (!Number.isFinite(eventTime.getTime())) return { ok: false, state: null, reason: 'invalid-incapacity-time' };
  return recordPlayerSevereInjuryV1(save.prostheticsV1, save.createdAt, {
    id: `trauma:${field.runId}`, sessionId: field.runId, missionId: `reserve:${field.worldId}`,
    slot: 'torso', source: 'severe-incapacitation', severity: 'serious', at: eventTime.toISOString(),
  }, { confirmedSevere: true, protectedEncounter: false });
}
