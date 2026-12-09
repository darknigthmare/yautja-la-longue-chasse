import { advanceEarthHunt, createEarthHunt, readEarthHuntAction, type EarthFieldHunt, type EarthFieldHuntView, type EarthHuntAction } from './earthFieldHunts';

/** Versioned, individually witnessed captures. Legacy type counters are not an
 * admission source. The hunt is passed in, avoiding a runtime Endgame cycle. */
export const ENDGAME_CAPTURE_INTAKE_RULES_V1 = 'reserve-v1' as const;
export const ENDGAME_CAPTURE_MAX_ACTIONS_V1 = 128;
export const ENDGAME_CAPTURE_MAX_SEQUENCE_V1 = 1_000_000;
export const ENDGAME_CAPTURE_MAX_REVISION_V1 = 1_000_000_000;

export type EndgameCaptureStartV1 =
  | { type: 'capture-start'; captive: 'cryostalker'; intakeRules: 'reserve-v1' }
  | { type: 'hunt-capture'; missionId: 'ice-cryostalker'; intakeRules: 'reserve-v1' };
export type EndgameCaptureSourceCommandV1 = EndgameCaptureStartV1
  | { type: 'capture'; action: EarthHuntAction }
  | { type: 'capture-release' };

export interface EndgameCaptureAttemptV1 {
  version: 1;
  ownerCreatedAt: string;
  captureId: string;
  sequence: number;
  captive: 'cryostalker';
  origin: 'Nivalis-K';
  method: 'net';
  startCommand: EndgameCaptureStartV1;
  /** The next capture of this mission, fixed before the first gesture. */
  missionOrdinal?: number;
  actions: EarthHuntAction[];
}
export interface EndgameCaptureReceiptV1 extends EndgameCaptureAttemptV1 {
  outcome: 'captured';
}

/** Structural boundary only; this module does not import the Reserve domain. */
export interface EndgameCaptureReserveCommandV1 {
  type: 'admit-capture';
  captureId: string;
  expectedSourceRevision: number;
  ownerCreatedAt: string;
  expectedRevision: number;
  commandId: string;
}
export type EndgameCaptureIntakeLastCommandV1 =
  | { type: 'source'; expectedRevision: number; command: EndgameCaptureSourceCommandV1 }
  | { type: 'admit-reserve'; captureId: string; expectedRevision: number; reserveCommand: EndgameCaptureReserveCommandV1 };
export interface EndgameCaptureIntakeV1 {
  version: 1;
  ownerCreatedAt: string;
  revision: number;
  issuedSequence: number;
  /** Every attempt up to this number is closed permanently, including failed
   * attempts. One open attempt makes this a bounded, permanent watermark. */
  closedThrough: number;
  active: EndgameCaptureAttemptV1 | null;
  pending: EndgameCaptureReceiptV1 | null;
  lastCommand: EndgameCaptureIntakeLastCommandV1;
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const integer = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).every(key => keys.includes(key));
const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

export function endgameCaptureIdV1(ownerCreatedAt: string, sequence: number): string {
  return `capture:endgame:${ownerCreatedAt}:${sequence}`;
}

export function readEndgameCaptureSourceCommandV1(raw: unknown): EndgameCaptureSourceCommandV1 | null {
  if (!record(raw)) return null;
  if (raw.type === 'capture-start' && exact(raw, ['type', 'captive', 'intakeRules']) &&
      raw.captive === 'cryostalker' && raw.intakeRules === ENDGAME_CAPTURE_INTAKE_RULES_V1)
    return { type: 'capture-start', captive: 'cryostalker', intakeRules: ENDGAME_CAPTURE_INTAKE_RULES_V1 };
  if (raw.type === 'hunt-capture' && exact(raw, ['type', 'missionId', 'intakeRules']) &&
      raw.missionId === 'ice-cryostalker' && raw.intakeRules === ENDGAME_CAPTURE_INTAKE_RULES_V1)
    return { type: 'hunt-capture', missionId: 'ice-cryostalker', intakeRules: ENDGAME_CAPTURE_INTAKE_RULES_V1 };
  if (raw.type === 'capture' && exact(raw, ['type', 'action'])) {
    const action = readEarthHuntAction(raw.action);
    return action && action !== 'finish' ? { type: 'capture', action } : null;
  }
  return raw.type === 'capture-release' && exact(raw, ['type']) ? { type: 'capture-release' } : null;
}

export function readEndgameCaptureReserveCommandV1(raw: unknown): EndgameCaptureReserveCommandV1 | null {
  if (!record(raw) || !exact(raw, ['type', 'captureId', 'expectedSourceRevision', 'ownerCreatedAt', 'expectedRevision', 'commandId']) ||
      raw.type !== 'admit-capture' || typeof raw.captureId !== 'string' || typeof raw.ownerCreatedAt !== 'string' ||
      !integer(raw.expectedSourceRevision) || raw.expectedSourceRevision > ENDGAME_CAPTURE_MAX_REVISION_V1 ||
      !integer(raw.expectedRevision) || raw.expectedRevision > ENDGAME_CAPTURE_MAX_REVISION_V1 || typeof raw.commandId !== 'string' ||
      !/^[a-zA-Z0-9][a-zA-Z0-9:_.-]{2,119}$/.test(raw.commandId)) return null;
  return { type: 'admit-capture', captureId: raw.captureId, expectedSourceRevision: raw.expectedSourceRevision,
    ownerCreatedAt: raw.ownerCreatedAt, expectedRevision: raw.expectedRevision, commandId: raw.commandId };
}

/** Rebuild the encounter from its real initial state and every accepted input.
 * A forged final view is never used as a starting point for the proof. */
export function replayEndgameCaptureActionsV1(hunt: EarthFieldHunt, actions: readonly EarthHuntAction[]): EarthFieldHuntView | null {
  if (!Array.isArray(actions) || actions.length > ENDGAME_CAPTURE_MAX_ACTIONS_V1) return null;
  let view = createEarthHunt(hunt);
  for (const raw of actions) {
    const action = readEarthHuntAction(raw);
    if (!action || action === 'finish') return null;
    const next = advanceEarthHunt(hunt, view, action);
    if (!next) return null;
    view = next;
  }
  return view;
}

function readAttempt(raw: unknown, owner: string, hunt: EarthFieldHunt, captured: boolean): EndgameCaptureAttemptV1 | EndgameCaptureReceiptV1 | null {
  const keys = ['version', 'ownerCreatedAt', 'captureId', 'sequence', 'captive', 'origin', 'method', 'startCommand', 'missionOrdinal', 'actions'];
  if (!record(raw) || !exact(raw, captured ? [...keys, 'outcome'] : keys) || raw.version !== 1 || raw.ownerCreatedAt !== owner ||
      !integer(raw.sequence) || raw.sequence < 1 || raw.sequence > ENDGAME_CAPTURE_MAX_SEQUENCE_V1 || raw.captureId !== endgameCaptureIdV1(owner, raw.sequence) ||
      raw.captive !== 'cryostalker' || raw.origin !== 'Nivalis-K' || raw.method !== 'net' || !Array.isArray(raw.actions) ||
      (captured && raw.outcome !== 'captured')) return null;
  const startCommand = readEndgameCaptureSourceCommandV1(raw.startCommand);
  if (!startCommand || startCommand.type !== 'capture-start' && startCommand.type !== 'hunt-capture') return null;
  if (startCommand.type === 'hunt-capture' ? !integer(raw.missionOrdinal) || raw.missionOrdinal < 1 : raw.missionOrdinal !== undefined) return null;
  const actions = raw.actions as EarthHuntAction[];
  const view = replayEndgameCaptureActionsV1(hunt, actions);
  if (!view || (captured ? view.phase !== 'honored' : !['duel', 'decision'].includes(view.phase))) return null;
  const attempt: EndgameCaptureAttemptV1 = { version: 1, ownerCreatedAt: owner, captureId: raw.captureId as string,
    sequence: raw.sequence, captive: 'cryostalker', origin: 'Nivalis-K', method: 'net', startCommand,
    ...(startCommand.type === 'hunt-capture' ? { missionOrdinal: raw.missionOrdinal as number } : {}), actions: [...actions] };
  return captured ? { ...attempt, outcome: 'captured' } : attempt;
}

export function normalizeEndgameCaptureReceiptV1(raw: unknown, owner: string, hunt: EarthFieldHunt): EndgameCaptureReceiptV1 | null {
  return readAttempt(raw, owner, hunt, true) as EndgameCaptureReceiptV1 | null;
}

/** Only the open attempt or held individual retains gestures. Closed identities
 * remain consumed even when unrelated campaign reports are pruned. */
export function normalizeEndgameCaptureIntakeV1(raw: unknown, owner: string, hunt: EarthFieldHunt): EndgameCaptureIntakeV1 | null {
  if (!record(raw) || !exact(raw, ['version', 'ownerCreatedAt', 'revision', 'issuedSequence', 'closedThrough', 'active', 'pending', 'lastCommand']) ||
      raw.version !== 1 || raw.ownerCreatedAt !== owner || !integer(raw.revision) || raw.revision < 1 || raw.revision > ENDGAME_CAPTURE_MAX_REVISION_V1 ||
      !integer(raw.issuedSequence) || raw.issuedSequence < 1 || raw.issuedSequence > ENDGAME_CAPTURE_MAX_SEQUENCE_V1 ||
      !integer(raw.closedThrough) || raw.closedThrough > raw.issuedSequence ||
      raw.revision < raw.issuedSequence || raw.active === undefined || raw.pending === undefined ||
      raw.active !== null && raw.pending !== null || !record(raw.lastCommand)) return null;
  const active = raw.active === null ? null : readAttempt(raw.active, owner, hunt, false) as EndgameCaptureAttemptV1 | null;
  const pending = raw.pending === null ? null : normalizeEndgameCaptureReceiptV1(raw.pending, owner, hunt);
  if (raw.active !== null && !active || raw.pending !== null && !pending) return null;
  const open = active ?? pending;
  if (open && raw.revision >= ENDGAME_CAPTURE_MAX_REVISION_V1) return null;
  if (open ? open.sequence !== raw.issuedSequence || raw.closedThrough !== raw.issuedSequence - 1 : raw.closedThrough !== raw.issuedSequence) return null;
  const previous = raw.lastCommand.expectedRevision;
  if (!integer(previous) || previous !== raw.revision - 1) return null;
  let lastCommand: EndgameCaptureIntakeLastCommandV1;
  if (raw.lastCommand.type === 'source') {
    if (!exact(raw.lastCommand, ['type', 'expectedRevision', 'command'])) return null;
    const command = readEndgameCaptureSourceCommandV1(raw.lastCommand.command);
    if (!command) return null;
    if (active && (active.actions.length === 0 ? !same(command, active.startCommand)
      : command.type !== 'capture' || command.action !== active.actions.at(-1))) return null;
    if (pending && (command.type !== 'capture' || command.action !== 'spare')) return null;
    if (!open && (command.type !== 'capture' && command.type !== 'capture-release' ||
        command.type === 'capture' && command.action === 'spare')) return null;
    lastCommand = { type: 'source', expectedRevision: previous, command };
  } else if (raw.lastCommand.type === 'admit-reserve') {
    if (open || !exact(raw.lastCommand, ['type', 'captureId', 'expectedRevision', 'reserveCommand']) ||
        raw.lastCommand.captureId !== endgameCaptureIdV1(owner, raw.issuedSequence)) return null;
    const reserveCommand = readEndgameCaptureReserveCommandV1(raw.lastCommand.reserveCommand);
    if (!reserveCommand || reserveCommand.ownerCreatedAt !== owner || reserveCommand.captureId !== raw.lastCommand.captureId ||
        reserveCommand.expectedSourceRevision !== previous) return null;
    lastCommand = { type: 'admit-reserve', captureId: raw.lastCommand.captureId as string, expectedRevision: previous, reserveCommand };
  } else return null;
  return { version: 1, ownerCreatedAt: owner, revision: raw.revision, issuedSequence: raw.issuedSequence,
    closedThrough: raw.closedThrough, active, pending, lastCommand };
}
