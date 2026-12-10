import {
  actRescueSortieR1EB, inspectRescueSortieR1EB,
  type RescueSortieOrderR1EB, type RescueSortieOriginR1EB,
  type RescueSortieRecordR1EB, type RescueSortieReadoutR1EB,
} from './spaceRescueSortieR1EB';
import {inspectRescueCrewProofR1E, inspectRescueHomingR1E, type RescueCrewProofR1E} from './spaceRescueHomingR1E';
import {nextRescueCutterSourceApproachR1EG} from './spaceRescueTransportR1EG';
import {nextRescueCutterReturnR1E} from './spaceRescueSafeReturnR1E';
import {rescuePlayerActorIdR1EE, type RescuePlayerWalkObservationR1EE} from './spaceRescueTransferR1EE';
import {isRescueWalkObservationR1EE, RESCUE_CLAN_ENTRY_R1EE} from './spaceRescueWalkR1EE';
import {isClanShipInteriorWalkable} from './clanShipInterior';
import type {SpaceRoutesStateV159} from './spaceRoutesV159';

/** A new, explicitly paid rotation after E. The extraction remains immutable.
 * This service transports its existing owner; it never tows or repairs a hull. */
export const RESCUE_RECOVERY_VERSION_R1EH = 1 as const;
export const RESCUE_RECOVERY_PRICE_R1EH = 180 as const;
export const RESCUE_RECOVERY_MAX_ORDERS_R1EH = 160;
export const RESCUE_RECOVERY_WALK_ORDERS_R1EH = 64;
export const RESCUE_RECOVERY_WALK_RETURN_R1EH = 8;
export const RESCUE_RECOVERY_FLIGHT_STEPS_R1EH = 64;
export const RESCUE_RECOVERY_ENTRY_REACH_R1EH = 64;

export interface RescueRecoveryEntryObservationR1EH {roomId:'hangar';x:number;y:number}
export type RescueRecoveryOrderR1EH =
  | {kind:'reserve';proof:RescueCrewProofR1E}
  | {kind:'enter';observation:RescueRecoveryEntryObservationR1EH}
  | {kind:'walk';direction:-1|1;observation:RescuePlayerWalkObservationR1EE}
  | {kind:'flight-step'|'confirm-source'|'cancel'};
export interface RescueRecoveryRecordR1EH {
  version:1;
  missionId:string;
  extractionMissionId:string;
  tripId:string;
  craftInstanceId:string;
  /** A cancelled preflight can be replaced only by a paid serial + 1. */
  serial:number;
  orders:RescueRecoveryOrderR1EH[];
}
export type RescueRecoveryPhaseR1EH = 'prepared'|'clan-passage'|'to-source'|
  'source-passage'|'returning-empty'|'closed-returned'|'cancelled';
export interface RescueRecoveryReadoutR1EH {
  phase:RescueRecoveryPhaseR1EH;
  actorId:string;
  player:{location:'clan'|'airlock'|'cutter'|'source';space:'reception'|'transfer'|null;checkpoint:number};
  flight:RescueSortieReadoutR1EB;
  ordersUsed:number;
  walkSteps:number;
  flightSteps:number;
}
export interface RescueRecoveryMissionR1EH {
  record:RescueRecoveryRecordR1EH;
  readout:RescueRecoveryReadoutR1EH;
}
type RecoveryRoutes = Pick<SpaceRoutesStateV159,
  'ownerCreatedAt'|'trip'|'distressLogR1C'|'rescueHomingLogR1E'|'rescueSortieLogR1EB'|'rescueRecoveryLogR1EH'>;
interface Fold {readout:RescueRecoveryReadoutR1EH;flightRecord:RescueSortieRecordR1EB}
const object = (value:unknown):value is Record<string,unknown> => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && [Object.prototype,null].includes(Object.getPrototypeOf(value));
const exact = (value:Record<string,unknown>,keys:readonly string[]) =>
  Reflect.ownKeys(value).length === keys.length && keys.every(key => Object.hasOwn(value,key));
const finite = (value:unknown):value is number => typeof value === 'number' && Number.isFinite(value);
export const rescueRecoveryMissionIdR1EH = (extractionMissionId:string,serial:number) =>
  `rescue-recovery-r1eh:${extractionMissionId}:${serial}`;

export function isRescueRecoveryEntryObservationR1EH(value:unknown):value is RescueRecoveryEntryObservationR1EH {
  return object(value) && exact(value,['roomId','x','y']) && value.roomId === 'hangar' &&
    finite(value.x) && finite(value.y) && isClanShipInteriorWalkable('hangar',{x:value.x,y:value.y}) &&
    Math.hypot(value.x - RESCUE_CLAN_ENTRY_R1EE.x,value.y - RESCUE_CLAN_ENTRY_R1EE.y) <= RESCUE_RECOVERY_ENTRY_REACH_R1EH;
}

export function parseRescueRecoveryOrderR1EH(raw:unknown,owner:string):RescueRecoveryOrderR1EH|null {
  if (!object(raw) || typeof raw.kind !== 'string') return null;
  if (raw.kind === 'reserve') {
    const proof = inspectRescueCrewProofR1E(raw.proof,owner);
    return exact(raw,['kind','proof']) && proof ? {kind:'reserve',proof} : null;
  }
  if (raw.kind === 'enter') return exact(raw,['kind','observation']) && isRescueRecoveryEntryObservationR1EH(raw.observation)
    ? {kind:'enter',observation:{...raw.observation}} : null;
  if (raw.kind === 'walk') {
    const obs=raw.observation;
    return exact(raw,['kind','direction','observation']) && (raw.direction === -1 || raw.direction === 1) &&
      object(obs) && exact(obs,['space','x','y']) && ['reception','transfer'].includes(String(obs.space)) &&
      finite(obs.x) && finite(obs.y)
      ? {kind:'walk',direction:raw.direction,observation:{space:obs.space as 'reception'|'transfer',x:obs.x,y:obs.y}} : null;
  }
  return exact(raw,['kind']) && ['flight-step','confirm-source','cancel'].includes(raw.kind)
    ? {kind:raw.kind as 'flight-step'|'confirm-source'|'cancel'} : null;
}

export const rescueRecoveryClosedR1EH = (state:RescueRecoveryReadoutR1EH):boolean =>
  state.phase === 'closed-returned' || state.phase === 'cancelled';
export const rescueRecoveryWalkReturnRequiredR1EH = (state:RescueRecoveryReadoutR1EH):boolean =>
  state.walkSteps >= RESCUE_RECOVERY_WALK_ORDERS_R1EH;

/** At the walk cap, return to the clan before departure, or finish the short
 * crossing into the source hull after arrival. A planner never invents a step. */
export function rescueRecoveryWalkTargetR1EH(state:RescueRecoveryReadoutR1EH):{
  space:'reception'|'transfer';checkpoint:number;
}|null {
  if (state.phase !== 'clan-passage' && state.phase !== 'source-passage') return null;
  const space=state.phase === 'clan-passage' ? 'reception' : 'transfer';
  const direction=space === 'reception' && state.walkSteps >= RESCUE_RECOVERY_WALK_ORDERS_R1EH ? 1 : -1;
  const checkpoint=state.player.checkpoint + direction;
  return checkpoint >= 0 && checkpoint <= (space === 'reception' ? 2 : 6) ? {space,checkpoint} : null;
}

export function nextRescueRecoveryStepR1EH(state:RescueRecoveryReadoutR1EH):{
  command:RescueSortieOrderR1EB;label:string;
}|null {
  if (state.flightSteps >= RESCUE_RECOVERY_FLIGHT_STEPS_R1EH) return null;
  if (state.phase === 'clan-passage' && state.player.checkpoint === 0 &&
    state.walkSteps < RESCUE_RECOVERY_WALK_ORDERS_R1EH && state.flight.phase === 'prepared')
    return {command:{kind:'launch'},label:'Décoller du clan vers la coque restée au SOS'};
  if (state.phase === 'returning-empty') {
    const plan=nextRescueCutterReturnR1E(state.flight);
    return plan ? {command:{kind:'safe-return-step'},label:plan.label} : null;
  }
  if (state.phase !== 'to-source') return null;
  if (state.flight.phase === 'on-station' && !state.flight.docking)
    return {command:{kind:'dock-start'},label:'Établir le rendez-vous avec la coque restée au signal'};
  const planned=nextRescueCutterSourceApproachR1EG(state.flight);
  if (!planned || planned.command.kind.startsWith('transport-') || planned.command.kind.startsWith('intervention-')) return null;
  return planned as {command:RescueSortieOrderR1EB;label:string};
}

function originOf(extraction:RescueSortieRecordR1EB):RescueSortieOriginR1EB {
  const {ownerCreatedAt,tripId,routeId,hullInstanceId,atLeg,sourceSystemId}=extraction;
  return {ownerCreatedAt,tripId,routeId,hullInstanceId,atLeg,sourceSystemId};
}
function validExtraction(extraction:RescueSortieRecordR1EB,readout:RescueSortieReadoutR1EB):boolean {
  return readout.phase === 'closed-player-rescued' && readout.player?.stage === 'received' &&
    readout.player.checkpoint === 2 && readout.player.actorId === rescuePlayerActorIdR1EE(extraction.ownerCreatedAt) &&
    !readout.transport && !!readout.pilot && readout.pilot.integrityPercent > 0 &&
    readout.legsFromBase === 0 && readout.docking?.phase === 'clear';
}

function step(extraction:RescueSortieRecordR1EB,extracted:RescueSortieReadoutR1EB,
  before:Fold|null,order:RescueRecoveryOrderR1EH):Fold|null {
  const origin=originOf(extraction);
  const initialization={initialCutterIntegrityPercent:extracted.pilot!.integrityPercent};
  if (order.kind === 'reserve') {
    if (before) return null;
    const proof=inspectRescueCrewProofR1E(order.proof,extraction.ownerCreatedAt);
    if (!proof || proof.rosterRevision < extracted.proof.rosterRevision) return null;
    const reserved=actRescueSortieR1EB(null,origin,extracted.proof,{kind:'reserve',proof},initialization);
    const configured=reserved && actRescueSortieR1EB(reserved.record,origin,extracted.proof,{kind:'configure-pilot'},initialization);
    return configured ? {flightRecord:configured.record,readout:{
      phase:'prepared',actorId:rescuePlayerActorIdR1EE(extraction.ownerCreatedAt),
      player:{location:'clan',space:null,checkpoint:2},flight:configured.readout,
      ordersUsed:1,walkSteps:0,flightSteps:0,
    }} : null;
  }
  if (!before || rescueRecoveryClosedR1EH(before.readout) || before.readout.ordersUsed >= RESCUE_RECOVERY_MAX_ORDERS_R1EH) return null;
  const state=before.readout;
  const next:RescueRecoveryReadoutR1EH={...state,player:{...state.player},ordersUsed:state.ordersUsed+1};
  let flightRecord=before.flightRecord;
  if (order.kind === 'enter') {
    if (state.phase !== 'prepared' || !isRescueRecoveryEntryObservationR1EH(order.observation)) return null;
    next.phase='clan-passage';next.player={location:'clan',space:'reception',checkpoint:2};
  } else if (order.kind === 'cancel') {
    if (state.flight.phase !== 'prepared' || state.phase !== 'prepared' &&
      !(state.phase === 'clan-passage' && state.player.checkpoint === 2)) return null;
    next.phase='cancelled';next.player={location:'clan',space:null,checkpoint:2};
  } else if (order.kind === 'walk') {
    if (state.phase !== 'clan-passage' && state.phase !== 'source-passage' ||
      state.walkSteps >= RESCUE_RECOVERY_WALK_ORDERS_R1EH + RESCUE_RECOVERY_WALK_RETURN_R1EH) return null;
    const space=state.phase === 'clan-passage' ? 'reception' : 'transfer';
    const checkpoint=state.player.checkpoint + order.direction;
    if (order.observation.space !== space || checkpoint < 0 || checkpoint > (space === 'reception' ? 2 : 6) ||
      !isRescueWalkObservationR1EE(space,checkpoint,order.observation)) return null;
    if (state.walkSteps >= RESCUE_RECOVERY_WALK_ORDERS_R1EH &&
      checkpoint !== rescueRecoveryWalkTargetR1EH(state)?.checkpoint) return null;
    if (space === 'transfer' && (state.flight.phase !== 'on-station' || state.flight.docking?.phase !== 'open')) return null;
    next.walkSteps+=1;
    next.player={space,checkpoint,location:space === 'reception'
      ? checkpoint === 2 ? 'clan' : checkpoint === 0 ? 'cutter' : 'airlock'
      : checkpoint === 0 ? 'source' : checkpoint === 6 ? 'cutter' : 'airlock'};
  } else if (order.kind === 'confirm-source') {
    if (state.phase !== 'source-passage' || state.player.checkpoint !== 0 || state.flight.docking?.phase !== 'open') return null;
    next.phase='returning-empty';
  } else if (order.kind === 'flight-step') {
    const plan=nextRescueRecoveryStepR1EH(state);
    if (!plan) return null;
    const moved=actRescueSortieR1EB(flightRecord,origin,extracted.proof,plan.command,initialization);
    if (!moved || moved.readout.pilot?.integrityPercent !== extracted.pilot!.integrityPercent) return null;
    flightRecord=moved.record;next.flight=moved.readout;next.flightSteps+=1;
    if (state.phase === 'clan-passage') {
      next.phase='to-source';next.player={location:'cutter',space:null,checkpoint:0};
    }
    if (next.phase === 'to-source' && moved.readout.docking?.phase === 'open') {
      next.phase='source-passage';next.player={location:'cutter',space:'transfer',checkpoint:6};
    }
    if (next.phase === 'returning-empty' && moved.readout.phase === 'closed-no-extraction') {
      next.phase='closed-returned';next.player={location:'source',space:null,checkpoint:0};
    }
  } else return null;
  return {readout:next,flightRecord};
}

export function inspectRescueRecoveryR1EH(raw:unknown,extraction:RescueSortieRecordR1EB,
  extracted:RescueSortieReadoutR1EB):{record:RescueRecoveryRecordR1EH|null;readout:RescueRecoveryReadoutR1EH|null} {
  const invalid={record:null,readout:null};
  if (!validExtraction(extraction,extracted) || !object(raw) ||
    !exact(raw,['version','missionId','extractionMissionId','tripId','craftInstanceId','serial','orders']) ||
    raw.version !== 1 || !Number.isSafeInteger(raw.serial) || Number(raw.serial) < 1 ||
    raw.missionId !== rescueRecoveryMissionIdR1EH(extraction.missionId,Number(raw.serial)) ||
    raw.extractionMissionId !== extraction.missionId || raw.tripId !== extraction.tripId ||
    raw.craftInstanceId !== extraction.craftInstanceId || !Array.isArray(raw.orders) || raw.orders.length === 0 ||
    raw.orders.length > RESCUE_RECOVERY_MAX_ORDERS_R1EH) return invalid;
  const orders:RescueRecoveryOrderR1EH[]=[];
  let folded:Fold|null=null;
  for (const rawOrder of raw.orders) {
    const order=parseRescueRecoveryOrderR1EH(rawOrder,extraction.ownerCreatedAt);
    if (!order) return invalid;
    folded=step(extraction,extracted,folded,order);
    if (!folded) return invalid;
    orders.push(order);
  }
  return {record:{version:1,missionId:raw.missionId as string,extractionMissionId:extraction.missionId,
    tripId:extraction.tripId,craftInstanceId:extraction.craftInstanceId,serial:Number(raw.serial),orders},readout:folded!.readout};
}

export function actRescueRecoveryR1EH(raw:RescueRecoveryRecordR1EH|null,
  extraction:RescueSortieRecordR1EB,extracted:RescueSortieReadoutR1EB,
  order:RescueRecoveryOrderR1EH,serial=1):RescueRecoveryMissionR1EH|null {
  const proposed:RescueRecoveryRecordR1EH=raw ? {...raw,orders:[...raw.orders,order]} : {
    version:1,missionId:rescueRecoveryMissionIdR1EH(extraction.missionId,serial),
    extractionMissionId:extraction.missionId,tripId:extraction.tripId,craftInstanceId:extraction.craftInstanceId,
    serial,orders:[order],
  };
  const inspected=inspectRescueRecoveryR1EH(proposed,extraction,extracted);
  return inspected.record && inspected.readout ? {record:inspected.record,readout:inspected.readout} : null;
}

/** Read the existing SOS/radio/extraction owners without importing V159's
 * runtime reducer. This also keeps archived completed recovery proofs usable. */
export function rescueRecoveryExtractionR1EH(routes:RecoveryRoutes,extractionMissionId:string):{
  record:RescueSortieRecordR1EB;readout:RescueSortieReadoutR1EB;
}|null {
  if (!routes || typeof routes.ownerCreatedAt !== 'string' || !Array.isArray(routes.rescueSortieLogR1EB) ||
    !Array.isArray(routes.distressLogR1C) || !Array.isArray(routes.rescueHomingLogR1E) ||
    routes.rescueSortieLogR1EB.some(item => !object(item)) || routes.distressLogR1C.some(item => !object(item)) ||
    routes.rescueHomingLogR1E.some(item => !object(item))) return null;
  const record=routes.rescueSortieLogR1EB.find(item => item.missionId === extractionMissionId);
  const signal=record && routes.distressLogR1C?.find(item => item.tripId === record.tripId);
  const radio=record && routes.rescueHomingLogR1E?.find(item => item.tripId === record.tripId);
  const ack=radio && inspectRescueHomingR1E(radio,routes.ownerCreatedAt).readout;
  if (!record || !signal || ack?.phase !== 'acknowledged' || !ack.proof) return null;
  const parsed=inspectRescueSortieR1EB(record,{ownerCreatedAt:routes.ownerCreatedAt,tripId:signal.tripId,
    routeId:signal.routeId,hullInstanceId:signal.hullInstanceId,atLeg:signal.atLeg,sourceSystemId:signal.originSystemId},ack.proof);
  return parsed.record && parsed.readout && validExtraction(parsed.record,parsed.readout)
    ? {record:parsed.record,readout:parsed.readout} : null;
}

export function currentRescueRecoveryR1EH(routes:RecoveryRoutes|null|undefined):RescueRecoveryMissionR1EH|null {
  if (!routes?.trip || !Array.isArray(routes.rescueRecoveryLogR1EH) ||
    routes.rescueRecoveryLogR1EH.some(item => !object(item))) return null;
  const records=routes.rescueRecoveryLogR1EH?.filter(item => item.tripId === routes.trip!.tripId) ?? [];
  if (records.length !== 1) return null;
  const extraction=rescueRecoveryExtractionR1EH(routes,records[0].extractionMissionId);
  if (!extraction) return null;
  const parsed=inspectRescueRecoveryR1EH(records[0],extraction.record,extraction.readout);
  return parsed.record && parsed.readout ? {record:parsed.record,readout:parsed.readout} : null;
}

export function rescueRecoveryCompletesExtractionR1EH(routes:RecoveryRoutes|null|undefined,extractionMissionId:string):boolean {
  if (!routes || !Array.isArray(routes.rescueRecoveryLogR1EH) ||
    routes.rescueRecoveryLogR1EH.some(item => !object(item))) return false;
  const records=routes.rescueRecoveryLogR1EH?.filter(item => item.extractionMissionId === extractionMissionId) ?? [];
  const extraction=rescueRecoveryExtractionR1EH(routes,extractionMissionId);
  return records.length === 1 && !!extraction &&
    inspectRescueRecoveryR1EH(records[0],extraction.record,extraction.readout).readout?.phase === 'closed-returned';
}
