import type { WarRulesV6 } from "./clanWarBibleV6";
import type { WarAssaultV115, WarMissionActorV115, WarOperationsStateV115, WarOperationsUpdateV115, WarPlayableMissionV115 } from "./clanWarOperationsV115";
import { warAssaultCoverV236 } from "./clanWarAssaultTerrainV236";
import { warAssaultActorMaxHpV237 } from "./clanWarAssaultReadinessV237";
import { warAssaultActorPointV238, warAssaultDistanceV238, warAssaultLineOfSightV238, warAssaultLayoutV238,
  warAssaultPointV238, validWarAssaultPositionV238, warAssaultAtExitV238,
  type WarAssaultPositionV238, type WarAssaultLayoutIdV238 } from "./clanWarAssaultMapsV238";
import { warAssaultRouteV238 } from "./clanWarAssaultNavigationV238";

/** W3-U17 C22/M22/N22, U18 C23/M23/N23, R15 C20 and R20 C25.
 * Transport concerns one existing member, never a resurrected combat actor.
 * Four tactical HP, two exchanges and movement multipliers are authored pacing. */
export interface WarAssaultPatientV237 {
  id: string; teamId: string; memberId: string; unitId: string;
  territoryId: string; originMissionId: string; x: number;
  positionV238?: WarAssaultPositionV238; layoutIdV238?: WarAssaultLayoutIdV238; strandedCarrierTeamIdV238?: string;
}
export interface WarAssaultFieldPatientV237 extends WarAssaultPatientV237 {
  phase: "waiting" | "carried" | "evacuated"; carrierTeamId: string | null; evacuatedByTeamId: string | null;
}
export interface WarAssaultMedicalOrderV237 {
  targetTeamId: string; memberId: string; medicX: number; targetX: number;
  startedAtTick: number; progress: number; paidRav: number;
  medicHeightV238?: number; targetHeightV238?: number;
}
export interface WarAssaultSupportV237 {
  version: 237; patients: WarAssaultFieldPatientV237[];
  rescueOrders: Record<string, string>; medicalOrders: Record<string, WarAssaultMedicalOrderV237>;
  medicalUsedIds: string[]; threatTeamIds: string[]; extractedThreatIds: string[];
  retreatRequestedAtTick: number | null;
}
export interface WarAssaultCareEventV237 {
  kind: "patient-down" | "pickup" | "drop" | "healed" | "care-interrupted" | "evacuated";
  actorId?: string; targetId?: string; patientId?: string; x: number; amount?: number;
}
type Intent = { targetX: number; shoot: boolean; speedScale: number };
const live = (arena: WarAssaultV115, teamId: string) => arena.actors.find(actor => actor.side === "ally" && actor.teamId === teamId && actor.hp > 0);
const reject = (state: WarOperationsStateV115, message: string): WarOperationsUpdateV115 => ({ state, accepted: false, message });
const accepted = (state: WarOperationsStateV115, message: string): WarOperationsUpdateV115 => ({ state, accepted: true, message });
const unique = (ids: string[]) => [...new Set(ids)];
const has = (object: object, key: string) => Object.prototype.hasOwnProperty.call(object, key);

export function createWarAssaultSupportV237(state: WarOperationsStateV115, territoryId: string, layoutId?: WarAssaultLayoutIdV238,recoveredTeamIds?:readonly string[]): WarAssaultSupportV237 {
  const patients:WarAssaultFieldPatientV237[]=(state.strandedPatientsV237??[]).filter(patient=>patient.territoryId===territoryId&&patient.layoutIdV238===layoutId&&(!patient.strandedCarrierTeamIdV238||recoveredTeamIds?.includes(patient.strandedCarrierTeamIdV238)))
    .map(patient=>{const {strandedCarrierTeamIdV238,...fields}=patient;return {...fields,
      phase:strandedCarrierTeamIdV238?"carried":"waiting",carrierTeamId:strandedCarrierTeamIdV238??null,evacuatedByTeamId:null};});
  return { version: 237, patients,
    rescueOrders: Object.fromEntries(patients.filter(patient=>patient.phase==="carried").map(patient=>[patient.carrierTeamId!,patient.id])),
    medicalOrders: {}, medicalUsedIds: [], threatTeamIds: [], extractedThreatIds: [], retreatRequestedAtTick: null };
}
export function warAssaultPatientPositionV237(patient: WarAssaultFieldPatientV237, arena: WarAssaultV115): number {
  return patient.phase === "carried" && patient.carrierTeamId ? live(arena, patient.carrierTeamId)?.x ?? patient.x : patient.x;
}
export function warAssaultPatientGraphPositionV238(patient: WarAssaultFieldPatientV237, arena: WarAssaultV115): WarAssaultPositionV238|undefined {
  return patient.phase==="carried"&&patient.carrierTeamId?live(arena,patient.carrierTeamId)?.assaultPositionV238??patient.positionV238:patient.positionV238;
}
function patientActor(patient:WarAssaultFieldPatientV237,arena:WarAssaultV115):WarMissionActorV115 {
  return {id:patient.id,teamId:null,side:"ally",unitId:patient.unitId,hp:1,x:warAssaultPatientPositionV237(patient,arena),assaultPositionV238:warAssaultPatientGraphPositionV238(patient,arena)};
}
function graphFields(actor:WarMissionActorV115|undefined,arena:WarAssaultV115){
  return arena.mapV238&&actor?.assaultPositionV238?{layoutIdV238:arena.mapV238.layoutId,positionV238:{...actor.assaultPositionV238}}:{};
}
export function warAssaultSupportBusyV237(arena: WarAssaultV115, teamId: string): boolean {
  const support = arena.supportV237;
  return !!support && (has(support.rescueOrders, teamId) || has(support.medicalOrders, teamId));
}
/** Old detail-drawer tactics share the same occupied hands and retreat phase. */
export function warAssaultSupportBlocksCombatV237(arena: WarAssaultV115, ...teamIds: string[]): boolean {
  return arena.supportV237?.retreatRequestedAtTick != null || teamIds.some(id => warAssaultSupportBusyV237(arena, id)||arena.mapV238?.isolatedTeamIds.includes(id)||!!arena.mapV238?.work[id]);
}
export function warAssaultSupportStatusV237(arena: WarAssaultV115, teamId: string): string | null {
  const support = arena.supportV237;
  if (!support) return null;
  const medical = support.medicalOrders[teamId];
  if (medical) return `Stabilisation · ${medical.progress}/2 échanges, tirs suspendus`;
  const patient = support.patients.find(item => item.id === support.rescueOrders[teamId]);
  if (patient) return patient.phase === "carried" ? `Transport de ${patient.memberId} · retour lent sans tir` : `Rejoindre ${patient.memberId} · prise en charge au contact`;
  if (support.retreatRequestedAtTick !== null) return "Repli général · rejoindre la zone sûre pour être extrait";
  return null;
}

export function warAssaultSupportIntentV237(actor: WarMissionActorV115, arena: WarAssaultV115): Intent | null {
  const support = arena.supportV237, id = actor.teamId;
  if (!support || actor.side !== "ally" || !id) return null;
  if (support.medicalOrders[id]) return { targetX: actor.x, shoot: false, speedScale: 1 };
  const patient = support.patients.find(item => item.id === support.rescueOrders[id]);
  if (patient?.phase === "carried") return { targetX: 12, shoot: false, speedScale: .6 };
  if (patient?.phase === "waiting") return { targetX: Math.abs(actor.x - patient.x) <= 3 ? actor.x : patient.x, shoot: false, speedScale: 1 };
  return support.retreatRequestedAtTick !== null ? { targetX: 12, shoot: false, speedScale: 1 } : null;
}

export function commandWarAssaultRescueV237(state: WarOperationsStateV115, teamId: string, patientId: string, rules: WarRulesV6): WarOperationsUpdateV115 {
  const mission = state.active, arena = mission?.assault, support = arena?.supportV237;
  if (state.sourceSha !== rules.metadata.sha256 || mission?.mode !== "assault" || !arena || !support) return reject(state, "Ce mandat ne possède pas de service d’évacuation de terrain.");
  const actor = live(arena, teamId), team = state.teams.find(item => item.id === teamId);
  if (!actor || actor.unitId !== "W3-U17" || !team || team.members.filter(member => member.status === "fit").length < 2)
    return reject(state, "Le transport réclame une équipe W3-U17 présente et au moins deux porteurs aptes.");
  if (support.retreatRequestedAtTick !== null) return reject(state, "Le repli général est engagé ; terminez les transports déjà pris en charge.");
  if(arena.mapV238?.isolatedTeamIds.includes(teamId)||arena.mapV238?.work[teamId])return reject(state,"Les porteurs doivent être rejoints et libres de toute intervention sur un poste.");
  if (warAssaultSupportBusyV237(arena, teamId) || actor.assaultCloak?.active) return reject(state, "Libérez et révélez les porteurs avant une nouvelle prise en charge.");
  const patient = support.patients.find(item => item.id === patientId);
  if (!patient || patient.phase !== "waiting" || Object.values(support.rescueOrders).includes(patientId)) return reject(state, "Ce blessé n’attend pas une équipe libre sur le terrain.");
  if(arena.mapV238&&(!patient.positionV238||!warAssaultRouteV238(arena.mapV238,actor,patient.positionV238,rules)))return reject(state,"Aucun passage praticable ne relie ces porteurs au blessé localisé.");
  if (arena.ap < 4) return reject(state, "La coordination du trajet des porteurs exige 4 AP.");
  return accepted({ ...state, active: { ...mission, assault: { ...arena, ap: arena.ap - 4,
    supportV237: { ...support, rescueOrders: { ...support.rescueOrders, [teamId]: patientId } } } } },
  "Trajet d’évacuation ordonné : les porteurs rejoignent le blessé, le prennent au contact et reviennent sans tirer. Extraction au bastion : 10 AP.");
}

export function commandWarAssaultStabilizeV237(state: WarOperationsStateV115, medicTeamId: string, targetTeamId: string, rules: WarRulesV6): WarOperationsUpdateV115 {
  const mission = state.active, arena = mission?.assault, support = arena?.supportV237;
  if (state.sourceSha !== rules.metadata.sha256 || mission?.mode !== "assault" || !arena || !support || !arena.tacticsV236)
    return reject(state, "La stabilisation de terrain demande un nouveau mandat avec couverts.");
  const medic = live(arena, medicTeamId), target = live(arena, targetTeamId);
  if (!medic || medic.unitId !== "W3-U18" || !target || medicTeamId === targetTeamId) return reject(state, "Un soigneur W3-U18 déployé doit intervenir sur une autre formation encore vivante.");
  if (support.retreatRequestedAtTick !== null || warAssaultSupportBusyV237(arena, medicTeamId) || support.medicalUsedIds.includes(medicTeamId))
    return reject(state, "Ce soigneur n’a plus de prise en charge disponible pour ce mandat.");
  if(arena.mapV238?.isolatedTeamIds.includes(medicTeamId)||arena.mapV238?.isolatedTeamIds.includes(targetTeamId)||arena.mapV238?.work[medicTeamId])return reject(state,"La prise en charge demande deux formations rejointes et un soigneur libre de toute intervention.");
  if (Object.values(support.medicalOrders).some(order => order.targetTeamId === targetTeamId)) return reject(state, "Cette formation est déjà prise en charge.");
  if (medic.assaultCloak?.active || target.assaultCloak?.active) return reject(state, "Les deux formations doivent se révéler pour intervenir.");
  if (warAssaultDistanceV238(medic,target,arena.mapV238?.layoutId)>3||!warAssaultLineOfSightV238(arena,medic,target)) return reject(state, "Rapprochez le soigneur à trois unités réelles du patient, sans obstacle entre eux.");
  if (!warAssaultCoverV236(target, arena.tacticsV236, rules)) return reject(state, "La formation blessée doit occuper un couvert encore intact.");
  if (target.hp >= warAssaultActorMaxHpV237(target, rules)) return reject(state, "Cette formation n’a subi aucune perte de PV à stabiliser.");
  const owner = state.teams.find(team => team.id === targetTeamId);
  const memberId = target.assaultReadinessV237?.memberIds[0] ?? owner?.members.find(member => member.status === "fit")?.id;
  const cost = rules.units.find(unit => unit.id === "W3-U18")?.upkeepRav;
  if (!memberId || cost === undefined || !Number.isSafeInteger(cost) || cost < 0 || state.rav < cost) return reject(state, "Les consommables RAV ou l’identité du membre présent manquent.");
  const order: WarAssaultMedicalOrderV237 = { targetTeamId, memberId, medicX: medic.x, targetX: target.x, progress: 0, startedAtTick: mission.tick, paidRav: cost,
    ...(arena.mapV238?{medicHeightV238:warAssaultActorPointV238(medic,arena.mapV238.layoutId).height,targetHeightV238:warAssaultActorPointV238(target,arena.mapV238.layoutId).height}:{}) };
  return accepted({ ...state, rav: state.rav - cost, active: { ...mission, assault: { ...arena,
    supportV237: { ...support, medicalUsedIds: [...support.medicalUsedIds, medicTeamId], medicalOrders: { ...support.medicalOrders, [medicTeamId]: order } } } } },
  `Stabilisation engagée : ${cost} RAV consommé(s), deux échanges sans mouvement ni impact. Au plus 4 PV tactiques ; aucun membre mort ou blessé d’archive n’est guéri.`);
}

export function cancelWarAssaultSupportV237(state: WarOperationsStateV115, teamId: string, rules: WarRulesV6): WarOperationsUpdateV115 {
  const mission = state.active, arena = mission?.assault, support = arena?.supportV237;
  if (state.sourceSha !== rules.metadata.sha256 || mission?.mode !== "assault" || !arena || !support || !warAssaultSupportBusyV237(arena, teamId))
    return reject(state, "Aucun ordre de soutien à interrompre pour cette formation.");
  if(arena.mapV238?.isolatedTeamIds.includes(teamId))return reject(state,"Rejoignez d’abord les porteurs isolés ; leur patient et leur matériel restent sur place.");
  const rescueOrders = { ...support.rescueOrders }, medicalOrders = { ...support.medicalOrders };
  delete rescueOrders[teamId]; delete medicalOrders[teamId];
  const events: WarAssaultCareEventV237[] = [];
  const patients = support.patients.map(patient => {
    if (patient.phase !== "carried" || patient.carrierTeamId !== teamId) return patient;
    const x = warAssaultPatientPositionV237(patient, arena);
    events.push({ kind: "drop", patientId: patient.id, actorId: teamId, x });
    return { ...patient, x, ...graphFields(live(arena,teamId),arena), phase: "waiting" as const, carrierTeamId: null };
  });
  const active = { ...mission, assault: { ...arena, supportV237: { ...support, rescueOrders, medicalOrders, patients } } };
  return { ...accepted({ ...state, active }, "Soutien interrompu, consommables et AP déjà engagés conservés. Un patient porté reste à la position réelle du porteur."),
    assaultStep: { field: active, shots: [], defeated: [], careEvents: events } };
}

export function requestWarAssaultRetreatV237(state: WarOperationsStateV115, rules: WarRulesV6): WarOperationsUpdateV115 {
  const mission = state.active, arena = mission?.assault, support = arena?.supportV237;
  if (state.sourceSha !== rules.metadata.sha256 || mission?.mode !== "assault" || !arena || !support) return reject(state, "Aucun repli physique V237 disponible.");
  if (support.retreatRequestedAtTick !== null) return reject(state, "Le repli est déjà engagé. Les formations doivent rejoindre leur sortie.");
  const returning = arena.actors.filter(actor => actor.side === "ally" && actor.hp > 0&&!arena.mapV238?.isolatedTeamIds.includes(actor.teamId!));
  const cost = returning.filter(actor => arena.tacticsV236?.orders[actor.teamId!]?.kind !== "retreat" &&
    !support.patients.some(patient => patient.phase === "carried" && patient.carrierTeamId === actor.teamId)).length * 8;
  if (arena.ap < cost) return reject(state, `Le repli des ${returning.length} formations demande ${cost} AP de coordination.`);
  const rescueOrders = Object.fromEntries(Object.entries(support.rescueOrders).filter(([id]) => support.patients.some(patient => patient.phase === "carried" && patient.carrierTeamId === id)));
  return accepted({ ...state, active: { ...mission, assault: { ...arena, ap: arena.ap - cost, deploymentQueue: [],
    ...(arena.mapV238?{mapV238:{...arena.mapV238,work:{}}}:{}),
    supportV237: { ...support, retreatRequestedAtTick: mission.tick, medicalOrders: {}, rescueOrders } } } },
  `Repli engagé pour ${cost} AP. Retour physique, puis extraction à 10 AP par formation ; la réserve de ce mandat ne sera plus déployée.`);
}

/** Extraction is called only after the native x<=18/alive/AP checks. */
export function extractWarAssaultSupportV237(arena: WarAssaultV115, teamId: string): WarAssaultSupportV237 | undefined {
  const support = arena.supportV237;
  if (!support) return undefined;
  const rescueOrders = { ...support.rescueOrders };
  delete rescueOrders[teamId];
  return { ...support, rescueOrders,
    medicalOrders: Object.fromEntries(Object.entries(support.medicalOrders).filter(([id, order]) => id !== teamId && order.targetTeamId !== teamId)),
    extractedThreatIds: support.threatTeamIds.includes(teamId) ? unique([...support.extractedThreatIds, teamId]) : support.extractedThreatIds,
    patients: support.patients.map(patient => patient.phase === "carried" && patient.carrierTeamId === teamId
      ? { ...patient, x: live(arena, teamId)?.x ?? patient.x, ...graphFields(live(arena,teamId),arena), phase: "evacuated", carrierTeamId: null, evacuatedByTeamId: teamId } : patient) };
}

export function markWarAssaultThreatV237(arena: WarAssaultV115, actorIds: readonly string[]): WarAssaultSupportV237 | undefined {
  const support = arena.supportV237;
  if (!support) return undefined;
  return { ...support, threatTeamIds: unique([...support.threatTeamIds, ...arena.actors
    .filter(actor => actor.side === "ally" && actor.teamId && actorIds.includes(actor.id)).map(actor => actor.teamId!)]) };
}

/** Resolve care after simultaneous damage, so a fatal hit can never be healed. */
export function stepWarAssaultCareV237(state: WarOperationsStateV115, before: WarAssaultV115, after: WarAssaultV115,
  defeated: readonly WarMissionActorV115[], shots: readonly { attackerId: string; targetId: string; damage: number }[], rules: WarRulesV6) {
  let support = after.supportV237!;
  const mission = state.active!;
  const events: WarAssaultCareEventV237[] = [];
  support = markWarAssaultThreatV237({ ...before, supportV237: support }, shots.filter(shot => shot.damage > 0).flatMap(shot => [shot.attackerId, shot.targetId]))!;
  let actors = after.actors;
  let patients = support.patients.map(patient => ({ ...patient }));
  const rescueOrders = { ...support.rescueOrders }, medicalOrders = { ...support.medicalOrders };
  for (const patient of patients) if (patient.phase === "carried" && patient.carrierTeamId && !live(after, patient.carrierTeamId)) {
    const lostCarrier=defeated.find(actor=>actor.teamId===patient.carrierTeamId)??live(before,patient.carrierTeamId);
    patient.x = lostCarrier?.x??patient.x;
    Object.assign(patient,graphFields(lostCarrier,after));
    delete rescueOrders[patient.carrierTeamId]; patient.carrierTeamId = null; patient.phase = "waiting";
    events.push({ kind: "drop", patientId: patient.id, x: patient.x });
  }
  for (const actor of defeated) {
    if (actor.side !== "ally" || !actor.teamId || before.fallen.includes(actor.teamId)) continue;
    const team = state.teams.find(item => item.id === actor.teamId);
    const member = team?.members.find(item => item.status === "fit");
    if (!member || patients.some(patient => patient.memberId === member.id)) continue;
    const patient: WarAssaultFieldPatientV237 = { id: `${mission.id}:${member.id}`, teamId: actor.teamId, memberId: member.id,
      unitId: actor.unitId, territoryId: mission.targetId, originMissionId: mission.id, x: actor.x, ...graphFields(actor,after), phase: "waiting", carrierTeamId: null, evacuatedByTeamId: null };
    patients.push(patient); events.push({ kind: "patient-down", patientId: patient.id, actorId: actor.id, x: actor.x });
  }
  for (const [medicId, order] of Object.entries(medicalOrders)) {
    const medic = live(after, medicId), target = live(after, order.targetTeamId);
    const previousMedic = live(before, medicId), previousTarget = live(before, order.targetTeamId);
    const heightChanged=after.mapV238&&[ [medic,order.medicHeightV238],[previousMedic,order.medicHeightV238],[target,order.targetHeightV238],[previousTarget,order.targetHeightV238] ]
      .some(([actor,height])=>!actor||Math.abs(warAssaultActorPointV238(actor as WarMissionActorV115,after.mapV238!.layoutId).height-Number(height))>.001);
    const interrupted = !medic || !target || medic.assaultCloak?.active || target.assaultCloak?.active ||
      !previousMedic || !previousTarget || Math.abs(previousMedic.x - order.medicX) > .001 || Math.abs(previousTarget.x - order.targetX) > .001 ||
      Math.abs(medic.x - order.medicX) > .001 || Math.abs(target.x - order.targetX) > .001 ||
      heightChanged||warAssaultDistanceV238(medic,target,after.mapV238?.layoutId)>3||!warAssaultLineOfSightV238(after,medic,target)|| !after.tacticsV236 || !warAssaultCoverV236(target, after.tacticsV236, rules) ||
      shots.some(shot => shot.damage > 0 && (shot.targetId === medic.id || shot.targetId === target.id));
    if (interrupted) {
      delete medicalOrders[medicId]; events.push({ kind: "care-interrupted", actorId: medicId, targetId: order.targetTeamId, x: target?.x ?? order.targetX }); continue;
    }
    if (order.progress + 1 < 2) { medicalOrders[medicId] = { ...order, progress: order.progress + 1 }; continue; }
    const amount = Math.max(0, Math.min(4, warAssaultActorMaxHpV237(target, rules) - target.hp));
    actors = actors.map(actor => actor.id === target.id ? { ...actor, hp: actor.hp + amount } : actor);
    delete medicalOrders[medicId];
    if (amount > 0) {
      events.push({ kind: "healed", actorId: medic.id, targetId: target.id, x: target.x, amount });
      if (support.threatTeamIds.includes(order.targetTeamId)) support = { ...support, threatTeamIds: unique([...support.threatTeamIds, medicId]) };
    }
  }
  for (const [carrierId, patientId] of Object.entries(rescueOrders)) {
    const carrier = live(after, carrierId), patient = patients.find(item => item.id === patientId);
    if (!carrier || !patient || patient.phase === "evacuated") { delete rescueOrders[carrierId]; continue; }
    if (patient.phase === "waiting" && warAssaultDistanceV238(carrier,patientActor(patient,after),after.mapV238?.layoutId)<=3&&
      warAssaultLineOfSightV238(after,carrier,patientActor(patient,after))&&!after.mapV238?.isolatedTeamIds.includes(carrierId)&&!carrier.assaultCloak?.active) {
      patient.phase = "carried"; patient.carrierTeamId = carrierId;
      events.push({ kind: "pickup", actorId: carrier.id, patientId, x: carrier.x });
    }
  }
  patients = patients.map(patient => ({ ...patient }));
  return { actors, support: { ...support, patients, rescueOrders, medicalOrders }, events };
}

export function settleWarAssaultPatientsV237(state: WarOperationsStateV115, arena: WarAssaultV115): WarAssaultPatientV237[] | undefined {
  if (!arena.supportV237) return state.strandedPatientsV237;
  const fieldIds = new Set(arena.supportV237.patients.map(patient => patient.id));
  const outside = (state.strandedPatientsV237 ?? []).filter(patient => !fieldIds.has(patient.id));
  return [...outside, ...arena.supportV237.patients.filter(patient => patient.phase !== "evacuated").map(patient => ({
    id: patient.id, teamId: patient.teamId, memberId: patient.memberId, unitId: patient.unitId,
    territoryId: patient.territoryId, originMissionId: patient.originMissionId, x: warAssaultPatientPositionV237(patient, arena),
    ...(patient.layoutIdV238?{layoutIdV238:patient.layoutIdV238,positionV238:warAssaultPatientGraphPositionV238(patient,arena),
      ...(patient.phase==="carried"&&patient.carrierTeamId?{strandedCarrierTeamIdV238:patient.carrierTeamId}:{})}:{}),
  }))];
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === "string" && /^[a-zA-Z0-9:_-]{1,250}$/.test(value);
const coord = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
function validPatient(value: unknown, state: WarOperationsStateV115, rules: WarRulesV6): value is WarAssaultPatientV237 {
  if (!object(value) || !text(value.id) || !text(value.teamId) || !text(value.memberId) || !text(value.originMissionId) || !coord(value.x)) return false;
  if(value.layoutIdV238!==undefined||value.positionV238!==undefined){const map=warAssaultLayoutV238(value.layoutIdV238);
    if(!map||!validWarAssaultPositionV238(map,value.positionV238)||Math.abs(value.x-warAssaultPointV238(map,value.positionV238).x)>.00001)return false;}
  const owner = state.teams.find(team => team.id === value.teamId);
  return !!owner && owner.unitId === value.unitId && owner.members.some(member => member.id === value.memberId && member.status !== "dead") &&
    rules.territories.some(territory => territory.id === value.territoryId) && value.id === `${value.originMissionId}:${value.memberId}`;
}
export function validWarStrandedPatientsV237(state: WarOperationsStateV115, rules: WarRulesV6): boolean {
  const patients = state.strandedPatientsV237;
  return patients === undefined || Array.isArray(patients) && patients.length <= 64 &&
    new Set(patients.map(patient => patient?.memberId)).size === patients.length &&
    patients.every(patient => validPatient(patient, state, rules) && state.teams.find(team => team.id === patient.teamId)?.members
      .some(member => member.id === patient.memberId && member.status === "wounded") &&
      (patient.strandedCarrierTeamIdV238===undefined||state.strandedFormationsV238?.some(record=>record.actor.teamId===patient.strandedCarrierTeamIdV238&&record.carriedPatientId===patient.id&&record.layoutId===patient.layoutIdV238&&record.territoryId===patient.territoryId))&&
      !(state.pendingTreatments ?? []).some(order => order.memberId === patient.memberId));
}
export function validWarAssaultSupportV237(value: unknown, state: WarOperationsStateV115, mission: WarPlayableMissionV115, rules: WarRulesV6): value is WarAssaultSupportV237 {
  const arena = mission.assault!;
  if (!object(value) || value.version !== 237 || !Array.isArray(value.patients) || value.patients.length > 64 ||
    new Set(value.patients.map(patient => patient?.memberId)).size !== value.patients.length ||
    !object(value.rescueOrders) || !object(value.medicalOrders) || Object.keys(value.rescueOrders).length > 4 || Object.keys(value.medicalOrders).length > 4 ||
    !(value.retreatRequestedAtTick === null || Number.isInteger(value.retreatRequestedAtTick) && Number(value.retreatRequestedAtTick) >= 0 && Number(value.retreatRequestedAtTick) <= mission.tick)) return false;
  const ids = (list: unknown): list is string[] => Array.isArray(list) && list.length <= 4 && new Set(list).size === list.length && list.every(id => typeof id === "string" && arena.launched.includes(id));
  if (!ids(value.medicalUsedIds) || !ids(value.threatTeamIds) || !ids(value.extractedThreatIds) ||
    value.extractedThreatIds.some(id => !(arena.extractedIds ?? []).includes(id) || !(value.threatTeamIds as string[]).includes(id))) return false;
  const patients = value.patients as WarAssaultFieldPatientV237[];
  const rescueOrders = value.rescueOrders;
  if (patients.some(patient => !validPatient(patient, state, rules))) return false;
  if (arena.fallen.some(id => patients.filter(patient => patient.teamId === id && patient.originMissionId === mission.id).length !== 1)) return false;
  const evacuated = patients.filter(patient => patient?.phase === "evacuated");
  if (new Set(evacuated.map(patient => patient.evacuatedByTeamId)).size !== evacuated.length) return false;
  if (patients.some(patient => {
    if (!validPatient(patient, state, rules) || patient.territoryId !== mission.targetId || patient.layoutIdV238!==arena.mapV238?.layoutId || !["waiting", "carried", "evacuated"].includes(patient.phase)) return true;
    const old = state.strandedPatientsV237?.find(item => item.id === patient.id);
    if (!old && (patient.originMissionId !== mission.id || !arena.fallen.includes(patient.teamId))) return true;
    if (!old && state.teams.find(team => team.id === patient.teamId)?.members.find(member => member.status === "fit")?.id !== patient.memberId) return true;
    if (old && (old.teamId !== patient.teamId || old.memberId !== patient.memberId || old.unitId !== patient.unitId || old.territoryId !== patient.territoryId||old.layoutIdV238!==patient.layoutIdV238)) return true;
    if (patient.phase === "evacuated") return patient.carrierTeamId !== null || typeof patient.evacuatedByTeamId !== "string" ||
      !(arena.extractedIds ?? []).includes(patient.evacuatedByTeamId) || !warAssaultAtExitV238(arena,patientActor(patient,arena)) ||
      state.teams.find(team => team.id === patient.evacuatedByTeamId)?.unitId !== "W3-U17";
    if (patient.evacuatedByTeamId !== null) return true;
    if (patient.phase === "waiting") return patient.carrierTeamId !== null;
    const carrier = typeof patient.carrierTeamId === "string" ? live(arena, patient.carrierTeamId) : undefined;
    return !carrier || carrier.unitId !== "W3-U17" || rescueOrders[patient.carrierTeamId!] !== patient.id;
  })) return false;
  if (new Set(patients.filter(patient => patient.phase === "carried").map(patient => patient.carrierTeamId)).size !== patients.filter(patient => patient.phase === "carried").length) return false;
  if (new Set(Object.values(value.rescueOrders)).size !== Object.values(value.rescueOrders).length || Object.entries(value.rescueOrders).some(([id, patientId]) => {
    const actor = live(arena, id), patient = patients.find(item => item.id === patientId);
    return !actor || actor.unitId !== "W3-U17" || !patient || patient.phase === "evacuated" ||
      state.teams.find(team => team.id === id)!.members.filter(member => member.status === "fit").length < 2 ||
      patient.phase === "carried" && patient.carrierTeamId !== id;
  })) return false;
  if ((value.medicalUsedIds as string[]).some(id => state.teams.find(team => team.id === id)?.unitId !== "W3-U18")) return false;
  const medicalTargets = Object.values(value.medicalOrders).map(order => object(order) ? order.targetTeamId : null);
  if (new Set(medicalTargets).size !== medicalTargets.length) return false;
  return Object.entries(value.medicalOrders).every(([id, unknownOrder]) => {
    if (!object(unknownOrder)) return false;
    const order = unknownOrder, medic = live(arena, id), target = typeof order.targetTeamId === "string" ? live(arena, order.targetTeamId) : undefined;
    return !!medic && medic.unitId === "W3-U18" && !!target && id !== order.targetTeamId &&
      (value.medicalUsedIds as string[]).includes(id) && !has(value.rescueOrders as object, id) &&
      [0, 1].includes(Number(order.progress)) && Number.isInteger(order.progress) && coord(order.medicX) && coord(order.targetX) &&
      Number.isInteger(order.startedAtTick) && Number(order.startedAtTick) >= 0 && Number(order.startedAtTick) <= mission.tick &&
      Number(order.progress) <= mission.tick - Number(order.startedAtTick) &&
      (!arena.mapV238||typeof order.medicHeightV238==="number"&&Number.isFinite(order.medicHeightV238)&&typeof order.targetHeightV238==="number"&&Number.isFinite(order.targetHeightV238))&&
      order.paidRav === rules.units.find(unit => unit.id === "W3-U18")?.upkeepRav &&
      state.teams.find(team => team.id === order.targetTeamId)?.members.some(member => member.id === order.memberId && member.status === "fit");
  });
}
