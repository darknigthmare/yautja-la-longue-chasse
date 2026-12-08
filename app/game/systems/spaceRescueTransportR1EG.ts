import {isClanShipRoomId, type ClanShipRoomId} from './clanShipDocking';
import {CLAN_SHIP_INTERIOR_ROOMS, clanShipInteriorRoomRoute} from './clanShipInterior';
import {nextRescueInterventionReturnR1EF, type RescueInterventionOrderR1EF} from './spaceRescueInterventionR1EF';
import {nextRescueCutterReturnR1E} from './spaceRescueSafeReturnR1E';
import type {RescuePilotCommandR1EC} from './spaceRescuePilotR1EC';
import type {RescueDockingOrderR1ED} from './spaceRescueDockingR1ED';
import type {RescueSortieReadoutR1EB} from './spaceRescueSortieR1EB';

/** Original gameplay contract, not a canonical transport fare or fuel model.
 * One prepaid return rotation uses the same cutter and the same three officers.
 * The personal hull never moves as a consequence of this passenger contract. */
export const RESCUE_TRANSPORT_R1EG_VERSION = 1 as const;
export const RESCUE_TRANSPORT_PRICE_R1EG = 180 as const;
export const RESCUE_TRANSPORT_MAX_ORDERS_R1EG = 160;
export const RESCUE_TRANSPORT_MANEUVER_STEPS_R1EG = 112;
export const RESCUE_TRANSPORT_VISIT_ORDERS_R1EG = 32;
export const RESCUE_TRANSPORT_VISIT_RETURN_STEPS_R1EG = 8;

export type RescueTransportPhaseR1EG = 'to-clan'|'clan-docked'|'clan-visit'|
  'to-source'|'source-docked'|'returning-empty'|'closed';
export interface RescueTransportReadoutR1EG {
  version:1;
  phase:RescueTransportPhaseR1EG;
  /** Room checkpoint only. The existing clan scene owns local walking; its
   * within-room coordinates are not silently promoted to persistent proof. */
  roomId:ClanShipRoomId;
  feeMarks:typeof RESCUE_TRANSPORT_PRICE_R1EG;
  returnFuelLoaded:boolean;
  sourceDockingStarted:boolean;
  steps:number;
  maneuverSteps:number;
  visitSteps:number;
}
export type RescueTransportOrderR1EG =
  | {kind:'transport-confirm'|'transport-step'|'transport-disembark-clan'|
      'transport-reboard'|'transport-disembark-source'}
  | {kind:'transport-room';roomId:ClanShipRoomId};

/** Internal primitives are deliberately rejected by the public command parser.
 * A saved transport-step derives exactly one of these from the prior journal. */
export type RescueTransportInternalOrderR1EG = {
  kind:'transport-refuel-return'|'transport-launch-return'|'transport-source-contact';
};
export interface RescueTransportPlanR1EG {
  command:RescuePilotCommandR1EC|RescueDockingOrderR1ED|RescueInterventionOrderR1EF|
    RescueTransportInternalOrderR1EG|{kind:'recall'|'home-leg'};
  label:string;
}

const object = (value:unknown):value is Record<string,unknown> => value !== null &&
  typeof value === 'object' && !Array.isArray(value) &&
  [Object.prototype,null].includes(Object.getPrototypeOf(value));
const exact = (value:Record<string,unknown>, keys:readonly string[]) =>
  Reflect.ownKeys(value).length === keys.length && keys.every(key => Object.hasOwn(value,key));

export function parseRescueTransportOrderR1EG(raw:unknown):RescueTransportOrderR1EG|null {
  if (!object(raw) || typeof raw.kind !== 'string') return null;
  if (raw.kind === 'transport-room') return exact(raw,['kind','roomId']) && isClanShipRoomId(raw.roomId)
    ? {kind:raw.kind,roomId:raw.roomId} : null;
  return exact(raw,['kind']) && ['transport-confirm','transport-step','transport-disembark-clan',
    'transport-reboard','transport-disembark-source'].includes(raw.kind)
    ? {kind:raw.kind as 'transport-confirm'|'transport-step'|'transport-disembark-clan'|
      'transport-reboard'|'transport-disembark-source'} : null;
}

export function rescueTransportCanConfirmR1EG(state:RescueSortieReadoutR1EB):boolean {
  const actors = state.intervention;
  // E's observed passage owns this hunter even after cancellation. A single
  // sortie can never reinterpret that history as the separate F2 contract.
  return !state.player && !state.transport && state.safeReturnSteps === undefined && state.phase === 'on-station' &&
    state.legsFromBase === state.legsRequired && state.docking?.phase === 'open' &&
    !!state.pilot && state.pilot.throttle === 0 && state.pilot.integrityPercent > 0 &&
    state.fuelRemaining >= state.legsFromBase + 1 && !!actors && !actors.escorting &&
    actors.player.kind === 'cutter' && actors.rescuer.kind === 'cutter';
}

export function initialRescueTransportR1EG(state:RescueSortieReadoutR1EB):RescueTransportReadoutR1EG|null {
  return rescueTransportCanConfirmR1EG(state) ? {
    version:1,phase:'to-clan',roomId:'hangar',feeMarks:RESCUE_TRANSPORT_PRICE_R1EG,
    returnFuelLoaded:false,sourceDockingStarted:false,steps:1,maneuverSteps:0,visitSteps:0,
  } : null;
}

export const rescueTransportReturnFuelR1EG = (state:RescueSortieReadoutR1EB) => state.legsRequired * 2 + 2;

/** Finite visit allowance with a separate reserved route to the hangar. Room
 * commands prove adjacency, not a persisted within-room distance to the door. */
export function rescueTransportCanVisitRoomR1EG(state:RescueSortieReadoutR1EB,roomId:ClanShipRoomId):boolean {
  const transport = state.transport;
  if (state.player || !transport || transport.phase !== 'clan-visit' || state.phase !== 'clan-hangar' ||
    state.intervention?.player.kind !== 'clan' || !isClanShipRoomId(roomId) ||
    transport.visitSteps >= RESCUE_TRANSPORT_VISIT_ORDERS_R1EG + RESCUE_TRANSPORT_VISIT_RETURN_STEPS_R1EG ||
    !CLAN_SHIP_INTERIOR_ROOMS[transport.roomId].doors.some(door => door.targetRoomId === roomId)) return false;
  return transport.visitSteps < RESCUE_TRANSPORT_VISIT_ORDERS_R1EG ||
    clanShipInteriorRoomRoute(transport.roomId,'hangar')[1] === roomId;
}

/** A finite protocol. Arrival and reboarding remain explicit player actions;
 * the planner never walks a visitor through rooms or invents consent. Each
 * yielded command is executed by the existing pilot, airlock or actor reducer. */
export function nextRescueTransportStepR1EG(state:RescueSortieReadoutR1EB):RescueTransportPlanR1EG|null {
  const transport = state.transport, actors = state.intervention, pilot = state.pilot;
  if (state.player || !transport || transport.phase === 'closed' || transport.steps >= RESCUE_TRANSPORT_MAX_ORDERS_R1EG ||
    transport.maneuverSteps >= RESCUE_TRANSPORT_MANEUVER_STEPS_R1EG || !actors || !pilot ||
    pilot.integrityPercent <= 0) return null;
  if (transport.phase === 'to-clan') {
    if (actors.player.kind !== 'cutter' || actors.rescuer.kind !== 'cutter' || actors.escorting) return null;
    return nextRescueCutterReturnR1E(state);
  }
  if (transport.phase === 'returning-empty') {
    if (actors.player.kind !== 'source' || actors.escorting) return null;
    if (actors.rescuer.kind === 'source') {
      if (state.phase !== 'on-station' || state.docking?.phase !== 'open') return null;
      const command = nextRescueInterventionReturnR1EF(actors);
      return command ? {command,label:'Faire regagner le cotre à Suture Noire'} : null;
    }
    return nextRescueCutterReturnR1E(state);
  }
  if (transport.phase !== 'to-source' || actors.player.kind !== 'cutter' ||
    actors.rescuer.kind !== 'cutter' || actors.escorting) return null;
  if (state.phase === 'clan-hangar') {
    return transport.returnFuelLoaded
      ? {command:{kind:'transport-launch-return'},label:'Décoller vers la coque du chasseur'}
      : {command:{kind:'transport-refuel-return'},
        label:`Charger la réserve de retour déjà payée (+${rescueTransportReturnFuelR1EG(state)} carburant)`};
  }
  if (state.phase === 'on-station' && !transport.sourceDockingStarted) return {
    command:{kind:'transport-source-contact'},label:'Établir le second rendez-vous avec la coque',
  };
  return nextRescueCutterSourceApproachR1EG(state);
}

/** Shared vessel-only approach. Passenger consent, identities and the first
 * contact remain the caller's responsibility; this plans no actor movement. */
export function nextRescueCutterSourceApproachR1EG(
  state:RescueSortieReadoutR1EB,
):RescueTransportPlanR1EG|null {
  const pilot = state.pilot;
  if (!pilot || pilot.integrityPercent <= 0) return null;
  if (state.phase === 'outbound') {
    if (state.legsFromBase === state.legsRequired) {
      if (pilot.throttle > 0) return {command:{kind:'pilot-throttle',direction:-1},label:'Freiner près de la coque'};
      if (pilot.lateral !== 0) return {command:{kind:'pilot-steer',direction:pilot.lateral > 0 ? -1 : 1},
        label:'Recentrer le cotre sur le rendez-vous'};
      return {command:{kind:'pilot-hold'},label:'Stabiliser le cotre auprès de la même coque'};
    }
    if (pilot.throttle > 1) return {command:{kind:'pilot-throttle',direction:-1},label:'Limiter la poussée à un secteur'};
    if (pilot.lateral === 0) return {command:{kind:'pilot-steer',direction:1},label:'Prendre la voie de dégagement'};
    if (pilot.throttle === 0) return {command:{kind:'pilot-throttle',direction:1},label:'Régler la poussée vers la coque'};
    return state.fuelRemaining >= 1 ? {command:{kind:'pilot-burn'},label:'Parcourir un secteur vers la coque (−1 carburant)'} : null;
  }
  if (state.phase !== 'on-station') return null;
  const docking = state.docking;
  if (!docking) return null;
  switch (docking.phase) {
    case 'survey': return {command:{kind:'dock-scan'},label:'Analyser le sas de la coque retrouvée'};
    case 'approach':
      if (docking.lateral !== docking.targetLateral) return {
        command:{kind:'dock-align',direction:docking.targetLateral > docking.lateral ? 1 : -1},
        label:'Aligner le cotre sur le sas',
      };
      return {command:{kind:'dock-approach'},label:docking.range === 2
        ? 'Approcher la coque (−1 carburant)' : 'Rejoindre le collier du sas'};
    case 'contact': return docking.portClamp
      ? {command:{kind:'dock-clamp-starboard'},label:'Verrouiller la pince tribord'}
      : {command:{kind:'dock-clamp-port'},label:'Verrouiller la pince bâbord'};
    case 'clamped': return {command:{kind:'dock-seal'},label:'Isoler le raccord entre les deux sas'};
    case 'sealed': return docking.sealUnstable ? null
      : {command:{kind:'dock-equalize'},label:'Équilibrer la pression du raccord'};
    case 'equalized': return {command:{kind:'dock-open'},label:'Ouvrir les trappes vers la coque du chasseur'};
    default: return null;
  }
}
