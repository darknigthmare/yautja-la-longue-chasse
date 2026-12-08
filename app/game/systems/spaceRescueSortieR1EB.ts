/**
 * SYS-02 R1E-B — original clan cutter sortie, a LIMITED playable logistics
 * vertical slice. Reserving or flying the craft grants no evacuation. R1E-E
 * records the player's observed passage and reception separately; no tow,
 * new player-owned hull, other passenger or healed personal ship is granted.
 * The only external authority for radio acknowledgement is R1E-A.
 */
import {
  inspectRescueCrewProofR1E,
  type RescueCrewProofR1E,
  type RescueHomingOriginR1E,
} from './spaceRescueHomingR1E';
import {
  initialRescuePilotR1EC, stepRescuePilotR1EC, RESCUE_PILOT_MAX_TICKS_R1EC,
  type RescuePilotCommandR1EC, type RescuePilotReadoutR1EC,
} from './spaceRescuePilotR1EC';
import {
  initialRescueDockingR1ED, stepRescueDockingR1ED, RESCUE_DOCKING_MAX_STEPS_R1ED,
  type RescueDockingOrderR1ED, type RescueDockingReadoutR1ED,
} from './spaceRescueDockingR1ED';
import {nextRescueSafeReturnR1E} from './spaceRescueSafeReturnR1E';
import {
  isRescuePlayerExitWalkOrderR1EE, parseRescuePlayerTransferOrderR1EE,
  rescuePlayerAboardCutterR1EE, rescuePlayerInPassageR1EE,
  stepRescuePlayerTransferR1EE,
  type RescuePlayerTransferOrderR1EE, type RescuePlayerTransferReadoutR1EE,
} from './spaceRescueTransferR1EE';
import {
  initialRescueInterventionR1EF, parseRescueInterventionOrderR1EF,
  stepRescueInterventionR1EF, RESCUE_INTERVENTION_MAX_ORDERS_R1EF,
  RESCUE_INTERVENTION_RETURN_STEPS_R1EF,
  type RescueInterventionOrderR1EF, type RescueInterventionReadoutR1EF,
} from './spaceRescueInterventionR1EF';
import {
  initialRescueTransportR1EG, parseRescueTransportOrderR1EG,
  nextRescueTransportStepR1EG, rescueTransportCanVisitRoomR1EG,
  rescueTransportReturnFuelR1EG, RESCUE_TRANSPORT_MAX_ORDERS_R1EG,
  RESCUE_TRANSPORT_MANEUVER_STEPS_R1EG,
  type RescueTransportOrderR1EG, type RescueTransportInternalOrderR1EG,
  type RescueTransportReadoutR1EG,
} from './spaceRescueTransportR1EG';

export const RESCUE_SORTIE_R1EB_VERSION = 1 as const;
export const RESCUE_SORTIE_PRICE_R1EB = 180 as const;
export const RESCUE_SORTIE_MAX_ORDERS_R1EB = 96;
export const RESCUE_SORTIE_OPERATION_ORDERS_R1EB = RESCUE_SORTIE_MAX_ORDERS_R1EB;
/** Separate reserve: old full journals remain readable and can still fly home. */
export const RESCUE_SORTIE_RETURN_STEPS_R1EB = 32;
export const RESCUE_SORTIE_MAX_REPLAY_ORDERS_R1EB =
  RESCUE_SORTIE_MAX_ORDERS_R1EB + RESCUE_SORTIE_RETURN_STEPS_R1EB;
/** Interior commands have their own bounded allowance. Old navigation caps do
 * not grow, and an exhausted exploration journal still has a physical exit. */
export const RESCUE_SORTIE_INTERVENTION_REPLAY_LIMIT_R1EF =
  RESCUE_SORTIE_MAX_REPLAY_ORDERS_R1EB + RESCUE_INTERVENTION_MAX_ORDERS_R1EF +
  RESCUE_INTERVENTION_RETURN_STEPS_R1EF;
export const RESCUE_CUTTER_R1EB = Object.freeze({
  modelId: 'original-clan-rescue-cutter-r1eb',
  name: 'Cotre de secours du clan (prototype original)',
  medicalBerths: 1, passengerPlaces: 2, cargoSlots: 4, towCapacity: 0,
  origin: 'clan-ship-hangar',
  artStatus: 'prototype-no-1to1-sprites',
} as const);

export interface RescueSortieOriginR1EB extends RescueHomingOriginR1E {
  sourceSystemId: string;
}
export type RescueSortieOrderR1EB =
  | { kind: 'reserve'; proof: RescueCrewProofR1E }
  | { kind: 'launch' | 'fly-leg' | 'recall' | 'home-leg' }
  | { kind: 'safe-return-step' }
  | RescuePilotCommandR1EC
  | RescueDockingOrderR1ED
  | RescuePlayerTransferOrderR1EE
  | RescueInterventionOrderR1EF
  | RescueTransportOrderR1EG;
type RescueSortieStepOrderR1EG = RescueSortieOrderR1EB|RescueTransportInternalOrderR1EG;
export interface RescueSortieRecordR1EB extends RescueSortieOriginR1EB {
  version: 1;
  missionId: string;
  craftInstanceId: string;
  feeMarks: typeof RESCUE_SORTIE_PRICE_R1EB;
  orders: RescueSortieOrderR1EB[];
}
export type RescueSortiePhaseR1EB =
  | 'prepared' | 'outbound' | 'on-station' | 'inbound' | 'closed-no-extraction'
  | 'at-clan-with-player' | 'closed-player-rescued'
  | 'clan-hangar' | 'closed-transport';
export interface RescueSortieReadoutR1EB {
  phase: RescueSortiePhaseR1EB;
  legsRequired: number;
  legsFromBase: number;
  fuelLoaded: number;
  fuelRemaining: number;
  ordersUsed: number;
  proof: RescueCrewProofR1E;
  /** R1E-C1: derived from commands; optional for legacy segmented sorties. */
  pilot?: RescuePilotReadoutR1EC;
  /** R1E-D1: 2D contact/airlock procedural state, NOT a passenger manifest. */
  docking?: RescueDockingReadoutR1ED;
  /** Derived from the journal. Once present, only the return procedure is allowed. */
  safeReturnSteps?: number;
  /** R1E-E: one existing hunter, replayed physical crossing checkpoints. */
  player?: RescuePlayerTransferReadoutR1EE;
  /** R1E-F1: positions and boarding are derived, never imported checkpoints. */
  intervention?: RescueInterventionReadoutR1EF;
  /** Manual interior commands, excluding the separately reserved safe return. */
  interventionOrdersUsed?: number;
  /** F2 explicit prepaid round trip. Its counters never reset F1 history. */
  transport?: RescueTransportReadoutR1EG;
}

export const rescueSortieManualOrdersUsedR1EB = (state: RescueSortieReadoutR1EB) =>
  state.ordersUsed - (state.interventionOrdersUsed ?? 0) - (state.safeReturnSteps ?? 0) -
    (state.transport?.steps ?? 0);

/** F1 normally leaves the hunter in the source hull. An observed E passage
 * can then own that actor, or an exclusive prepaid F2 contract can carry the
 * already boarded hunter. Neither path borrows the other's location proof. */
export const rescueInterventionClearForDepartureR1EF = (state: RescueSortieReadoutR1EB) =>
  !state.intervention || state.intervention.rescuer.kind === 'cutter' &&
    !state.intervention.escorting && (state.intervention.player.kind === 'source' ||
      state.intervention.player.kind === 'cutter' && !!state.transport &&
      ['to-clan','to-source','source-docked'].includes(state.transport.phase));

const object = (x: unknown): x is Record<string, unknown> =>
  x !== null && typeof x === 'object' && !Array.isArray(x) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(x));
const exact = (x: Record<string, unknown>, fields: readonly string[]) =>
  Object.keys(x).length === fields.length && fields.every(field => Object.hasOwn(x, field));
const identifier = (x: unknown): x is string =>
  typeof x === 'string' && x.length > 0 && x.length <= 160 &&
  x.trim() === x && !/[\x00-\x1f\x7f]/.test(x);
const tripId = (x: unknown): x is string =>
  typeof x === 'string' && /^voyage-v159-[1-9][0-9]*$/.test(x);
const leg = (x: unknown): x is number => Number.isSafeInteger(x) && Number(x) >= 0 && Number(x) <= 100;
export const rescueSortieMissionIdR1EB = (trip: string) => 'rescue-sortie-r1eb:' + trip;
export const rescueSortieCraftInstanceR1EB = (owner: string, trip: string) =>
  'clan-cutter-r1eb:' + owner + ':' + trip;
export const rescueSortieLegsR1EB = (origin: RescueSortieOriginR1EB) => Math.max(1, origin.atLeg);
export const rescueSortieFuelR1EB = (origin: RescueSortieOriginR1EB) =>
  rescueSortieLegsR1EB(origin) * 2 + 2;

function validOrigin(origin: RescueSortieOriginR1EB): boolean {
  return identifier(origin.ownerCreatedAt) && tripId(origin.tripId) &&
    identifier(origin.routeId) && identifier(origin.hullInstanceId) &&
    identifier(origin.sourceSystemId) && leg(origin.atLeg) && origin.atLeg <= 8 &&
    rescueSortieCraftInstanceR1EB(origin.ownerCreatedAt, origin.tripId).length <= 160;
}
const isDockingOrder = (command:RescueSortieStepOrderR1EG):command is RescueDockingOrderR1ED =>
  command.kind.startsWith('dock-');
const isPilotOrder = (command:RescueSortieStepOrderR1EG):command is RescuePilotCommandR1EC =>
  command.kind.startsWith('pilot-');
const isPlayerOrder = (command:RescueSortieStepOrderR1EG):command is RescuePlayerTransferOrderR1EE =>
  command.kind.startsWith('player-');

export function rescueSortieClosedR1EB(readout: RescueSortieReadoutR1EB): boolean {
  return readout.phase === 'closed-no-extraction' || readout.phase === 'closed-player-rescued' ||
    readout.phase === 'closed-transport';
}

/** Shared UI signal. Reaching a normal cap must expose the preserved return path. */
export function rescueSortieReturnRequiredR1EB(readout: RescueSortieReadoutR1EB): boolean {
  if (rescueSortieClosedR1EB(readout)) return false;
  if (readout.transport) return readout.transport.phase !== 'closed';
  return (
    readout.safeReturnSteps !== undefined ||
    rescueSortieManualOrdersUsedR1EB(readout) >= RESCUE_SORTIE_MAX_ORDERS_R1EB ||
    (readout.interventionOrdersUsed ?? 0) >= RESCUE_INTERVENTION_MAX_ORDERS_R1EF ||
    (readout.pilot?.tacticalTicks ?? 0) >= RESCUE_PILOT_MAX_TICKS_R1EC ||
    (readout.docking?.phase !== 'clear' &&
      (readout.docking?.steps ?? 0) >= RESCUE_DOCKING_MAX_STEPS_R1ED)
  );
}

/**
 * Compatibility entry point for callers requesting one return maneuver. The
 * canonical planner remains nextRescueSafeReturnR1E; never send its primitive
 * command directly, because the journal and hostile-contact guard distinguish
 * this explicit return step from an ordinary maneuver.
 */
export function rescueSortieReturnOrderR1EB(
  readout: RescueSortieReadoutR1EB,
): {kind:'safe-return-step'} | null {
  return nextRescueSafeReturnR1E(readout) ? {kind:'safe-return-step'} : null;
}

/** Explicit passenger boundaries and room checkpoints. No live actor position,
 * payment amount or fuel claim is accepted from a browser or saved command. */
function transportAction(
  before:RescueSortieReadoutR1EB,command:RescueTransportOrderR1EG,
):RescueSortieReadoutR1EB|null {
  const transport=before.transport,actors=before.intervention;
  if (!transport || transport.phase==='closed' || !actors ||
    before.ordersUsed>=RESCUE_SORTIE_INTERVENTION_REPLAY_LIMIT_R1EF ||
    transport.steps>=RESCUE_TRANSPORT_MAX_ORDERS_R1EG) return null;
  const next:RescueSortieReadoutR1EB={...before,ordersUsed:before.ordersUsed+1,
    transport:{...transport,steps:transport.steps+1}};
  if (command.kind==='transport-disembark-clan') {
    if (transport.phase!=='clan-docked' || before.phase!=='clan-hangar' ||
      before.legsFromBase!==0 || before.pilot?.throttle!==0 || before.docking?.phase!=='clear' ||
      actors.player.kind!=='cutter' || actors.rescuer.kind!=='cutter' || actors.escorting) return null;
    next.intervention={...actors,player:{kind:'clan'}};
    next.transport!.phase='clan-visit';next.transport!.roomId='hangar';
  } else if (command.kind==='transport-room') {
    if (!rescueTransportCanVisitRoomR1EG(before,command.roomId)) return null;
    next.transport!.roomId=command.roomId;
    next.transport!.visitSteps+=1;
  } else if (command.kind==='transport-reboard') {
    if (transport.phase!=='clan-visit' || transport.roomId!=='hangar' ||
      before.phase!=='clan-hangar' || actors.player.kind!=='clan' || actors.rescuer.kind!=='cutter' ||
      transport.returnFuelLoaded || transport.sourceDockingStarted) return null;
    next.intervention={...actors,player:{kind:'cutter'}};
    next.transport!.phase='to-source';
  } else if (command.kind==='transport-disembark-source') {
    if (transport.phase!=='source-docked' || !transport.returnFuelLoaded || !transport.sourceDockingStarted ||
      before.phase!=='on-station' || before.legsFromBase!==before.legsRequired ||
      before.docking?.phase!=='open' || before.pilot?.throttle!==0 ||
      actors.player.kind!=='cutter' || actors.rescuer.kind!=='cutter' || actors.escorting) return null;
    const crossed=stepRescueInterventionR1EF(actors,{kind:'intervention-leave-player'},true);
    if (!crossed) return null;
    next.intervention=crossed;next.transport!.phase='returning-empty';
  } else return null;
  return next;
}

function step(
  origin: RescueSortieOriginR1EB,
  ack: RescueCrewProofR1E,
  before: RescueSortieReadoutR1EB | null,
  command: RescueSortieStepOrderR1EG,
  safetyReturnStep = false,
  transportManeuver = false,
  initialCutterIntegrityPercent = 100,
): RescueSortieReadoutR1EB | null {
  if (command.kind==='transport-confirm') {
    if (!before || safetyReturnStep || transportManeuver ||
      before.ordersUsed>=RESCUE_SORTIE_INTERVENTION_REPLAY_LIMIT_R1EF) return null;
    const transport=initialRescueTransportR1EG(before);
    return transport ? {...before,ordersUsed:before.ordersUsed+1,transport} : null;
  }
  if (command.kind==='transport-step' || command.kind==='safe-return-step' && before?.transport) {
    if (!before?.transport || transportManeuver ||
      before.transport.steps>=RESCUE_TRANSPORT_MAX_ORDERS_R1EG ||
      before.transport.maneuverSteps>=RESCUE_TRANSPORT_MANEUVER_STEPS_R1EG) return null;
    const planned=nextRescueTransportStepR1EG(before);
    if (!planned) return null;
    const returned=step(origin,ack,before,planned.command,true,true);
    return returned?.transport ? {...returned,transport:{...returned.transport,
      steps:before.transport.steps+1,maneuverSteps:before.transport.maneuverSteps+1}} : null;
  }
  if (before?.transport && !transportManeuver) {
    const normalized=parseRescueTransportOrderR1EG(command);
    return normalized ? transportAction(before,normalized) : null;
  }
  if (command.kind === 'safe-return-step') {
    if (!before || safetyReturnStep ||
      (before.safeReturnSteps ?? 0) >= RESCUE_SORTIE_RETURN_STEPS_R1EB +
        (before.intervention && !before.player ? RESCUE_INTERVENTION_RETURN_STEPS_R1EF : 0)) return null;
    const planned = nextRescueSafeReturnR1E(before);
    if (!planned) return null;
    const returned = step(origin, ack, before, planned.command, true);
    return returned ? {...returned, safeReturnSteps:(before.safeReturnSteps ?? 0) + 1} : null;
  }
  // Physical walking is never synthesized by the return planner. Its observed
  // adjacent checkpoints can use the same reserve when a normal cap is reached.
  const reserveWalk = !!before && isPlayerOrder(command) &&
    rescueSortieReturnRequiredR1EB(before) &&
    isRescuePlayerExitWalkOrderR1EE(before.player, command);
  if (reserveWalk && (before!.safeReturnSteps ?? 0) >= RESCUE_SORTIE_RETURN_STEPS_R1EB) return null;
  if (before?.safeReturnSteps !== undefined && !safetyReturnStep && !reserveWalk) return null;
  if (command.kind === 'reserve') {
    if (before) return null;
    const proof = inspectRescueCrewProofR1E(command.proof, origin.ownerCreatedAt);
    if (!proof || proof.rosterRevision < ack.rosterRevision ||
      !proof.crewIds.every((id, i) => id === ack.crewIds[i]) ||
      !proof.postIds.every((id, i) => id === ack.postIds[i])) return null;
    return {
      phase: 'prepared', legsRequired: rescueSortieLegsR1EB(origin), legsFromBase: 0,
      fuelLoaded: rescueSortieFuelR1EB(origin), fuelRemaining: rescueSortieFuelR1EB(origin),
      ordersUsed: 1, proof,
    };
  }
  if (!before || rescueSortieClosedR1EB(before) ||
    before.ordersUsed >= RESCUE_SORTIE_INTERVENTION_REPLAY_LIMIT_R1EF) return null;
  const interventionOrder = parseRescueInterventionOrderR1EF(command);
  if (!safetyReturnStep && !reserveWalk && (interventionOrder
    ? (before.interventionOrdersUsed ?? 0) >= RESCUE_INTERVENTION_MAX_ORDERS_R1EF
    : rescueSortieManualOrdersUsedR1EB(before) >= RESCUE_SORTIE_MAX_ORDERS_R1EB)) return null;
  const next = { ...before, ordersUsed: before.ordersUsed + 1,
    ...(before.transport ? {transport:{...before.transport}} : {}) };
  if (command.kind==='transport-refuel-return') {
    if (!transportManeuver || before.transport?.phase!=='to-source' ||
      before.transport.returnFuelLoaded || before.phase!=='clan-hangar' ||
      before.legsFromBase!==0 || before.fuelRemaining!==0 || before.pilot?.throttle!==0 ||
      before.docking?.phase!=='clear' || before.intervention?.player.kind!=='cutter' ||
      before.intervention.rescuer.kind!=='cutter') return null;
    const fuel=rescueTransportReturnFuelR1EG(before);
    next.fuelLoaded+=fuel;next.fuelRemaining+=fuel;
    next.transport!.returnFuelLoaded=true;
    return next;
  }
  if (command.kind==='transport-launch-return') {
    if (!transportManeuver || before.transport?.phase!=='to-source' ||
      !before.transport.returnFuelLoaded || before.transport.sourceDockingStarted ||
      before.phase!=='clan-hangar' || before.legsFromBase!==0 ||
      before.pilot?.throttle!==0 || before.pilot.lateral!==0 ||
      before.fuelRemaining!==rescueTransportReturnFuelR1EG(before)) return null;
    next.phase='outbound';return next;
  }
  if (command.kind==='transport-source-contact') {
    if (!transportManeuver || before.transport?.phase!=='to-source' ||
      !before.transport.returnFuelLoaded || before.transport.sourceDockingStarted ||
      before.phase!=='on-station' || before.legsFromBase!==before.legsRequired ||
      before.pilot?.throttle!==0 || before.pilot.lateral!==0 || before.docking?.phase!=='clear') return null;
    // A second attested rendezvous, not a reset of the old procedure's counter.
    next.docking={...initialRescueDockingR1ED(origin),steps:before.docking.steps};
    next.transport!.sourceDockingStarted=true;
    return next;
  }
  if (isPlayerOrder(command)) {
    if (before.transport || !rescueInterventionClearForDepartureR1EF(before)) return null;
    if (rescueSortieReturnRequiredR1EB(before) && !safetyReturnStep && !reserveWalk) return null;
    const player = stepRescuePlayerTransferR1EE(before.player, command, {
      ownerCreatedAt: origin.ownerCreatedAt,
      boardingOpen: before.phase === 'on-station' && before.docking?.phase === 'open',
      receptionOpen: before.phase === 'at-clan-with-player',
    });
    if (!player) return null;
    next.player = player;
    if (player.stage === 'received') next.phase = 'closed-player-rescued';
  } else if (interventionOrder) {
    // E already owns this actor's position, including a cancelled passage at
    // the real airlock. F cannot respawn that same hunter on the bridge.
    if (before.player) return null;
    if (before.phase !== 'on-station' || before.docking?.phase !== 'open' ||
      !before.pilot || before.pilot.throttle !== 0 || before.pilot.integrityPercent <= 0) return null;
    if (interventionOrder.kind === 'intervention-start' && rescueSortieReturnRequiredR1EB(before)) return null;
    const updated = interventionOrder.kind === 'intervention-start'
      ? before.intervention ? null : initialRescueInterventionR1EF({
        ownerCreatedAt: origin.ownerCreatedAt, tripId: origin.tripId,
        hullInstanceId: origin.hullInstanceId,
        craftInstanceId: rescueSortieCraftInstanceR1EB(origin.ownerCreatedAt, origin.tripId),
      }, before.proof)
      : before.intervention
        ? stepRescueInterventionR1EF(before.intervention, interventionOrder, safetyReturnStep) : null;
    if (!updated) return null;
    next.intervention = updated;
    if (!safetyReturnStep) next.interventionOrdersUsed = (before.interventionOrdersUsed ?? 0) + 1;
  } else if (before.phase === 'at-clan-with-player' || before.phase === 'closed-player-rescued') {
    return null;
  } else if (command.kind === 'configure-pilot') {
    if (before.phase !== 'prepared' || before.pilot || before.legsFromBase !== 0) return null;
    next.pilot = {...initialRescuePilotR1EC(origin, before.legsRequired),
      integrityPercent:initialCutterIntegrityPercent};
  } else if (command.kind === 'launch') {
    if (before.phase !== 'prepared') return null;
    next.phase = 'outbound';
  } else if (command.kind === 'fly-leg') {
    // Older R1E-B campaigns remain replayable; the C1 cockpit does not permit
    // skipping physical-tactical navigation through this old shortcut.
    if (before.pilot || before.phase !== 'outbound' || before.fuelRemaining < 1 ||
      before.legsFromBase >= before.legsRequired) return null;
    next.legsFromBase += 1;
    next.fuelRemaining -= 1;
    if (next.legsFromBase === next.legsRequired) next.phase = 'on-station';
  } else if (command.kind === 'recall') {
    if (!['prepared', 'outbound', 'on-station'].includes(before.phase) ||
      (before.pilot && before.pilot.throttle !== 0) ||
      !rescueInterventionClearForDepartureR1EF(before) ||
      (before.docking && before.docking.phase !== 'clear')) return null;
    next.phase = before.legsFromBase === 0 ? 'closed-no-extraction' : 'inbound';
  } else if (command.kind === 'home-leg') {
    if (before.pilot || before.phase !== 'inbound' || before.legsFromBase === 0 ||
      before.fuelRemaining < 1) return null;
    next.legsFromBase -= 1;
    next.fuelRemaining -= 1;
    if (next.legsFromBase === 0) next.phase = 'closed-no-extraction';
  } else if (command.kind === 'dock-start') {
    if (before.phase !== 'on-station' || !before.pilot ||
      before.pilot.throttle !== 0 || before.pilot.lateral !== 0 || before.docking) return null;
    next.docking = initialRescueDockingR1ED(origin);
  } else if (isDockingOrder(command)) {
    if (before.phase !== 'on-station' || !before.docking) return null;
    // At checkpoint zero the hunter can explicitly cancel the passage first.
    // Neither ordinary controls nor the reserve may close on an engaged actor.
    if (before.player?.stage === 'transfer' && before.player.checkpoint < 6) return null;
    if (!rescueInterventionClearForDepartureR1EF(before)) return null;
    const updated = stepRescueDockingR1ED(before.docking,command,before.fuelRemaining,safetyReturnStep);
    if (!updated) return null;
    next.docking = updated.docking;
    next.fuelRemaining -= updated.fuelSpent;
    if (transportManeuver && next.transport?.phase==='to-source' &&
      next.transport.sourceDockingStarted && updated.docking.phase==='open')
      next.transport.phase='source-docked';
  } else if (before.pilot && isPilotOrder(command)) {
    if (before.phase==='clan-hangar' || before.phase==='closed-transport') return null;
    if (rescuePlayerInPassageR1EE(before.player)) return null;
    const moved = stepRescuePilotR1EC(before.pilot, {
      phase:before.phase, legsFromBase:before.legsFromBase,
      legsRequired:before.legsRequired,fuelRemaining:before.fuelRemaining,
    },command,safetyReturnStep);
    if (!moved) return null;
    next.phase = moved.phase;
    next.pilot = moved.pilot;
    next.legsFromBase = moved.legsFromBase;
    next.fuelRemaining -= moved.fuelSpent;
    if (transportManeuver && moved.phase==='closed-no-extraction') {
      if (before.transport?.phase==='to-clan') {
        next.phase='clan-hangar';next.transport!.phase='clan-docked';
      } else if (before.transport?.phase==='returning-empty') {
        next.phase='closed-transport';next.transport!.phase='closed';
      } else return null;
    } else if (moved.phase === 'closed-no-extraction' && rescuePlayerAboardCutterR1EE(before.player)) {
      next.phase = 'at-clan-with-player';
      next.player = {actorId: before.player!.actorId, stage: 'reception', checkpoint: 0};
    }
  } else return null;
  if (reserveWalk) next.safeReturnSteps = (before.safeReturnSteps ?? 0) + 1;
  return next;
}
function parseOrder(raw: unknown, owner: string): RescueSortieOrderR1EB | null {
  if (!object(raw) || typeof raw.kind !== 'string') return null;
  if (raw.kind.startsWith('player-')) return parseRescuePlayerTransferOrderR1EE(raw);
  if (raw.kind.startsWith('intervention-')) return parseRescueInterventionOrderR1EF(raw);
  if (raw.kind.startsWith('transport-')) return parseRescueTransportOrderR1EG(raw);
  if (raw.kind === 'reserve') {
    const proof = inspectRescueCrewProofR1E(raw.proof, owner);
    return exact(raw, ['kind', 'proof']) && proof ? { kind: 'reserve', proof } : null;
  }
  if (raw.kind === 'pilot-steer' || raw.kind === 'pilot-throttle' || raw.kind === 'dock-align') {
    return exact(raw, ['kind', 'direction']) && (raw.direction === -1 || raw.direction === 1)
      ? {kind:raw.kind,direction:raw.direction} : null;
  }
  return exact(raw, ['kind']) && [
    'launch','fly-leg','recall','home-leg','configure-pilot','safe-return-step',
    'pilot-scan','pilot-burn','pilot-hold','pilot-dock',
    'dock-start','dock-scan','dock-approach','dock-clamp-port',
    'dock-clamp-starboard','dock-seal','dock-equalize','dock-open',
    'dock-close','dock-depressurize','dock-unseal','dock-release-starboard',
    'dock-release-port','dock-withdraw',
  ].includes(raw.kind)
    ? { kind: raw.kind as
      'launch' | 'fly-leg' | 'recall' | 'home-leg' | 'configure-pilot' | 'safe-return-step' |
      'pilot-scan' | 'pilot-burn' | 'pilot-hold' | 'pilot-dock' |
      'dock-start' | 'dock-scan' | 'dock-approach' | 'dock-clamp-port' |
      'dock-clamp-starboard' | 'dock-seal' | 'dock-equalize' | 'dock-open' |
      'dock-close' | 'dock-depressurize' | 'dock-unseal' | 'dock-release-starboard' |
      'dock-release-port' | 'dock-withdraw' } : null;
}

/** Strict, identity-bound replay. No caller-supplied fuel, phase or craft ownership. */
export function inspectRescueSortieR1EB(
  raw: unknown, origin: RescueSortieOriginR1EB, ackProof: RescueCrewProofR1E,
  initialization?: {initialCutterIntegrityPercent:number},
): { record: RescueSortieRecordR1EB | null; readout: RescueSortieReadoutR1EB | null } {
  const invalid = { record: null, readout: null };
  const ack = inspectRescueCrewProofR1E(ackProof, origin.ownerCreatedAt);
  const initialIntegrity = initialization?.initialCutterIntegrityPercent ?? 100;
  if (!Number.isSafeInteger(initialIntegrity) || initialIntegrity < 1 || initialIntegrity > 100 ||
    !validOrigin(origin) || !ack || !object(raw) ||
    !exact(raw, ['version', 'ownerCreatedAt', 'tripId', 'routeId', 'hullInstanceId',
      'atLeg', 'sourceSystemId', 'missionId', 'craftInstanceId', 'feeMarks', 'orders']) ||
    raw.version !== 1 || raw.ownerCreatedAt !== origin.ownerCreatedAt ||
    raw.tripId !== origin.tripId || raw.routeId !== origin.routeId ||
    raw.hullInstanceId !== origin.hullInstanceId || raw.atLeg !== origin.atLeg ||
    raw.sourceSystemId !== origin.sourceSystemId ||
    raw.missionId !== rescueSortieMissionIdR1EB(origin.tripId) ||
    raw.craftInstanceId !== rescueSortieCraftInstanceR1EB(origin.ownerCreatedAt, origin.tripId) ||
    raw.feeMarks !== RESCUE_SORTIE_PRICE_R1EB ||
    !Array.isArray(raw.orders) || raw.orders.length === 0 ||
    raw.orders.length > RESCUE_SORTIE_INTERVENTION_REPLAY_LIMIT_R1EF) return invalid;
  const orders: RescueSortieOrderR1EB[] = [];
  let readout: RescueSortieReadoutR1EB | null = null;
  for (const rawOrder of raw.orders) {
    const cmd = parseOrder(rawOrder, origin.ownerCreatedAt);
    if (!cmd) return invalid;
    readout = step(origin, ack, readout, cmd, false, false, initialIntegrity);
    if (!readout) return invalid;
    orders.push(cmd);
  }
  return { record: { ...origin, version: 1,
    missionId: rescueSortieMissionIdR1EB(origin.tripId),
    craftInstanceId: rescueSortieCraftInstanceR1EB(origin.ownerCreatedAt, origin.tripId),
    feeMarks: RESCUE_SORTIE_PRICE_R1EB, orders }, readout };
}

export function actRescueSortieR1EB(
  raw: RescueSortieRecordR1EB | null,
  origin: RescueSortieOriginR1EB,
  ackProof: RescueCrewProofR1E,
  command: RescueSortieOrderR1EB,
  initialization?: {initialCutterIntegrityPercent:number},
): { record: RescueSortieRecordR1EB; readout: RescueSortieReadoutR1EB } | null {
  const ack = inspectRescueCrewProofR1E(ackProof, origin.ownerCreatedAt);
  const initialIntegrity = initialization?.initialCutterIntegrityPercent ?? 100;
  if (!Number.isSafeInteger(initialIntegrity) || initialIntegrity < 1 || initialIntegrity > 100 ||
    !validOrigin(origin) || !ack) return null;
  const inspected = raw ? inspectRescueSortieR1EB(raw, origin, ack, initialization) : null;
  if (raw && (!inspected?.record || !inspected.readout)) return null;
  const normalized = parseOrder(command, origin.ownerCreatedAt);
  if (!normalized) return null;
  const next = step(origin, ack, inspected?.readout ?? null, normalized, false, false, initialIntegrity);
  if (!next) return null;
  const record: RescueSortieRecordR1EB = {
    ...origin, version: 1, missionId: rescueSortieMissionIdR1EB(origin.tripId),
    craftInstanceId: rescueSortieCraftInstanceR1EB(origin.ownerCreatedAt, origin.tripId),
    feeMarks: RESCUE_SORTIE_PRICE_R1EB,
    orders: [...(inspected?.record?.orders ?? []), normalized],
  };
  return { record, readout: next };
}
