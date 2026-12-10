import {
  isRescueTransferEntryObservationR1EE, isRescueWalkObservationR1EE,
} from './spaceRescueWalkR1EE';

/** Player-only passage. The sortie journal owns its checkpoints; this module
 * creates neither another actor nor a second persisted location register. */
export interface RescuePlayerSourceObservationR1EE {
  roomId: 'launch-airlock';
  x: number;
  y: number;
}
export interface RescuePlayerWalkObservationR1EE {
  space: 'transfer' | 'reception';
  x: number;
  y: number;
}
export type RescuePlayerTransferOrderR1EE =
  | {kind: 'player-transfer-enter'; observation: RescuePlayerSourceObservationR1EE}
  | {kind: 'player-transfer-step'; direction: -1 | 1; observation: RescuePlayerWalkObservationR1EE}
  | {kind: 'player-transfer-cancel'}
  | {kind: 'player-reception-step'; observation: RescuePlayerWalkObservationR1EE};

export interface RescuePlayerTransferReadoutR1EE {
  actorId: string;
  /** Transfer: 0 = personal hull, 1..5 = passage, 6 = cutter.
   * Reception: 0..1 = disembarkation, received: 2 = clan hangar.
   * Cancelled: 0 = back on the personal hull, with history preserved. */
  stage: 'transfer' | 'reception' | 'received' | 'cancelled';
  checkpoint: number;
}
export interface RescuePlayerTransferContextR1EE {
  ownerCreatedAt: string;
  boardingOpen: boolean;
  receptionOpen: boolean;
}

const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));
const exact = (value: Record<string, unknown>, fields: readonly string[]): boolean =>
  Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
const point = (value: Record<string, unknown>): boolean =>
  typeof value.x === 'number' && Number.isFinite(value.x) &&
  typeof value.y === 'number' && Number.isFinite(value.y);

/** The campaign owner is the existing hunter identity, never an acquired NPC. */
export const rescuePlayerActorIdR1EE = (ownerCreatedAt: string): string => 'rescue-player-r1ef:' + ownerCreatedAt;

/** Parse observations exactly; replay, not an imported stage or position,
 * proves that each checkpoint was reached with the airlock open. */
export function parseRescuePlayerTransferOrderR1EE(raw: unknown): RescuePlayerTransferOrderR1EE | null {
  if (!object(raw)) return null;
  if (raw.kind === 'player-transfer-cancel') {
    return exact(raw, ['kind']) ? {kind: raw.kind} : null;
  }
  const observation = raw.observation;
  if (!object(observation) || !point(observation)) return null;
  if (raw.kind === 'player-transfer-enter') {
    if (!exact(raw, ['kind', 'observation']) ||
      !exact(observation, ['roomId', 'x', 'y']) ||
      !isRescueTransferEntryObservationR1EE(observation)) return null;
    return {kind: raw.kind, observation: {roomId: 'launch-airlock', x: observation.x, y: observation.y}};
  }
  if (!exact(observation, ['space', 'x', 'y']) ||
    (observation.space !== 'transfer' && observation.space !== 'reception')) return null;
  const observed: RescuePlayerWalkObservationR1EE = {
    space: observation.space, x: observation.x as number, y: observation.y as number,
  };
  if (raw.kind === 'player-transfer-step' && exact(raw, ['kind', 'direction', 'observation']) &&
    (raw.direction === -1 || raw.direction === 1) && observed.space === 'transfer') {
    return {kind: raw.kind, direction: raw.direction, observation: observed};
  }
  if (raw.kind === 'player-reception-step' && exact(raw, ['kind', 'observation']) && observed.space === 'reception') {
    return {kind: raw.kind, observation: observed};
  }
  return null;
}

export function rescuePlayerOnPersonalHullR1EE(player: RescuePlayerTransferReadoutR1EE | undefined): boolean {
  return !player || player.stage === 'cancelled' || player.stage === 'transfer' && player.checkpoint === 0;
}

export function rescuePlayerInPassageR1EE(player: RescuePlayerTransferReadoutR1EE | undefined): boolean {
  return player?.stage === 'transfer' && player.checkpoint > 0 && player.checkpoint < 6;
}

export function rescuePlayerAboardCutterR1EE(player: RescuePlayerTransferReadoutR1EE | undefined): boolean {
  return player?.stage === 'transfer' && player.checkpoint === 6;
}

/** A return planner may request real walking, but must never manufacture its
 * observation. At an exhausted normal budget these are the only walking
 * checkpoints allowed from the separate 32-action return reserve. */
export function rescuePlayerExitWalkTargetR1EE(
  player: RescuePlayerTransferReadoutR1EE | undefined,
): {space: 'transfer' | 'reception'; checkpoint: number} | null {
  if (rescuePlayerInPassageR1EE(player)) {
    return {space: 'transfer', checkpoint: player!.checkpoint + 1};
  }
  if (player?.stage === 'reception' && player.checkpoint >= 0 && player.checkpoint < 2) {
    return {space: 'reception', checkpoint: player.checkpoint + 1};
  }
  return null;
}

export function isRescuePlayerExitWalkOrderR1EE(
  player: RescuePlayerTransferReadoutR1EE | undefined,
  command: RescuePlayerTransferOrderR1EE,
): boolean {
  const target = rescuePlayerExitWalkTargetR1EE(player);
  if (!target || command.kind !== (target.space === 'transfer' ? 'player-transfer-step' : 'player-reception-step')) return false;
  if (command.kind === 'player-transfer-step' && command.direction !== 1) return false;
  return 'observation' in command && 'space' in command.observation &&
    command.observation.space === target.space &&
    isRescueWalkObservationR1EE(target.space, target.checkpoint, command.observation);
}

export function stepRescuePlayerTransferR1EE(
  before: RescuePlayerTransferReadoutR1EE | undefined,
  command: RescuePlayerTransferOrderR1EE,
  context: RescuePlayerTransferContextR1EE,
): RescuePlayerTransferReadoutR1EE | null {
  const actorId = rescuePlayerActorIdR1EE(context.ownerCreatedAt);
  if (before && before.actorId !== actorId) return null;
  if (command.kind === 'player-transfer-enter') {
    if (!context.boardingOpen || before && before.stage !== 'cancelled' ||
      !isRescueTransferEntryObservationR1EE(command.observation)) return null;
    return {actorId, stage: 'transfer', checkpoint: 0};
  }
  if (!before) return null;
  if (command.kind === 'player-transfer-cancel') {
    return context.boardingOpen && before.stage === 'transfer' && before.checkpoint === 0
      ? {actorId, stage: 'cancelled', checkpoint: 0} : null;
  }
  if (command.kind === 'player-transfer-step') {
    const checkpoint = before.checkpoint + command.direction;
    if (!context.boardingOpen || before.stage !== 'transfer' ||
      checkpoint < 0 || checkpoint > 6 || command.observation.space !== 'transfer' ||
      !isRescueWalkObservationR1EE('transfer', checkpoint, command.observation)) return null;
    return {actorId, stage: 'transfer', checkpoint};
  }
  const checkpoint = before.checkpoint + 1;
  if (!context.receptionOpen || before.stage !== 'reception' || checkpoint > 2 ||
    command.observation.space !== 'reception' ||
    !isRescueWalkObservationR1EE('reception', checkpoint, command.observation)) return null;
  return {actorId, stage: checkpoint === 2 ? 'received' : 'reception', checkpoint};
}
