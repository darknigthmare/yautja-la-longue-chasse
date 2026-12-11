/** Local presentation of existing workshop transactions. Campaign ownership,
 * prices and persistence stay in actMobility and the existing MobilityWriter. */
import type { SaveGame } from '../types';
import { actMobility, inspectMobilityLedger, mobilityServiceQuote, mobilityMaintenanceQuoteV266,
  type MobilityCommand, type MobilityLedger, type OwnedMobility, type MobilityMaintenanceQuoteV266 } from './mobility/ledger';
import { mobilityDefinition, type MobilityModule } from './mobility/catalogue';
import { ownedChassisV21 } from './mobility/chassisV21';
import type { MobilityReceipt } from './mobility/controller';

export type UtilityCrewIdV263 = 'mobile_forge' | 'grand_trophy_hauler';
export type UtilityServiceV263 = 'repair' | 'recharge' | 'upgrade' | 'maintenance-v266';
export type UtilityWorkStageV263 = 'idle' | 'couple' | 'operate' | 'verify' | 'complete';
export interface UtilityWorkSelectionV263 {
  modelId: string; chassisIdV21?: string; service: UtilityServiceV263; module?: MobilityModule;
}
export interface UtilityWorkPlanV263 {
  selection: UtilityWorkSelectionV263;
  command: MobilityCommand;
  expectedLedger: MobilityLedger;
  /** Read-only prediction, not a payment receipt. */
  marksBefore: number; marksAfter: number; cost: number; label: string;
  /** Accepted component prices stay readable throughout the paid gesture. */
  maintenanceQuoteV266?: MobilityMaintenanceQuoteV266;
}
export interface UtilityWorkObservationV263 {
  atCounter: boolean; stationary: boolean; visible: boolean; sourceReady: boolean;
  /** A locally observed threat only; callers must not pass an omniscient world flag. */
  localDanger: boolean; suspended: boolean; reducedMotion?: boolean;
}
export interface UtilityWorkStateV263 {
  utilityId: UtilityCrewIdV263; ownerCreatedAt: string; expectedRevision: number;
  service: UtilityServiceV263 | 'empty-rig-inspection'; elapsedTicks: number;
  durationTicks: number; stage: UtilityWorkStageV263;
  /** A paid animation can start only after a matching native receipt. */
  receiptConfirmed: boolean;
}

const serviceNames = { repair: 'Réparation du véhicule', recharge: 'Recharge du véhicule', upgrade: 'Pose d’un module',
  'maintenance-v266': 'Remise en état complète' } as const;
export function utilityOwnedMachinesV263(state: MobilityLedger | null | undefined): { key: string; modelId: string;
  chassisIdV21?: string; label: string; vehicle: OwnedMobility }[] {
  if (!state) return [];
  const rows = [
    ...state.owned.map(vehicle => ({ vehicle, chassisIdV21: undefined as string | undefined })),
    ...(state.chassisV21?.entries ?? []).map(vehicle => ({ vehicle, chassisIdV21: vehicle.chassisIdV21 })),
    ...(state.derelictV23?.commissioned ? [{ vehicle: state.derelictV23.commissioned.vehicle,
      chassisIdV21: state.derelictV23.commissioned.vehicle.chassisIdV21 }] : []),
  ];
  return rows.flatMap(({ vehicle, chassisIdV21 }) => {
    const definition = mobilityDefinition(vehicle.id);
    return definition?.kind === 'machine' ? [{ key: `${vehicle.id}:${chassisIdV21 ?? 'primary'}`,
      modelId: vehicle.id, ...(chassisIdV21 ? { chassisIdV21 } : {}), vehicle,
      label: `${definition.name}${chassisIdV21 ? ` · ${chassisIdV21}` : ''}` }] : [];
  });
}

/** Pure native preflight. This does not call the writer or modify the save. */
export function utilityWorkPlanV263(save: SaveGame, selection: UtilityWorkSelectionV263):
  { plan: UtilityWorkPlanV263 | null; reason: string } {
  const inspection = inspectMobilityLedger(save.mobilityV1, save.createdAt), ledger = inspection.state;
  if (inspection.status !== 'valid' || !ledger) return { plan: null, reason: 'Aucun registre de mobilité utilisable à ce comptoir.' };
  if (!['repair', 'recharge', 'upgrade', 'maintenance-v266'].includes(selection.service)) return { plan: null, reason: 'Service absent de cet atelier.' };
  const vehicle = ownedChassisV21(ledger, selection.modelId, selection.chassisIdV21);
  if (!vehicle || mobilityDefinition(selection.modelId)?.kind !== 'machine') return { plan: null, reason: 'Présente un véhicule qui t’appartient.' };
  const maintenanceQuote = selection.service === 'maintenance-v266'
    ? mobilityMaintenanceQuoteV266(ledger, selection.modelId, selection.chassisIdV21) : null;
  const cost = selection.service === 'maintenance-v266' ? maintenanceQuote?.total ?? null
    : mobilityServiceQuote(ledger, selection.modelId, selection.service, selection.module, selection.chassisIdV21);
  if (cost === null || selection.service === 'upgrade' && !selection.module)
    return { plan: null, reason: ledger.active ? 'Termine le trajet avant de travailler sur le véhicule.'
      : selection.service === 'maintenance-v266' ? 'Le châssis et sa réserve sont déjà au maximum.'
      : 'Aucune opération nécessaire ou module au niveau maximum.' };
  const common = { ownerCreatedAt: save.createdAt, expectedRevision: ledger.revision, modelId: selection.modelId,
    expectedCost: cost, ...(selection.chassisIdV21 ? { chassisIdV21: selection.chassisIdV21 } : {}) };
  const command: MobilityCommand = selection.service === 'maintenance-v266'
    ? { ...common, type: 'maintenance-v266', expectedRepairCost: maintenanceQuote!.repairCost,
      expectedRechargeCost: maintenanceQuote!.rechargeCost }
    : selection.service === 'upgrade' ? { ...common, type: 'upgrade', module: selection.module! }
    : { ...common, type: selection.service };
  const predicted = actMobility(save, command);
  if (!predicted.accepted || !predicted.state) return { plan: null, reason: predicted.message };
  return { plan: { selection: { ...selection }, command, expectedLedger: predicted.state,
    marksBefore: save.profile.clanMarks, marksAfter: predicted.clanMarks, cost, label: serviceNames[selection.service],
    ...(maintenanceQuote ? { maintenanceQuoteV266: maintenanceQuote } : {}) }, reason: '' };
}

function canonical(value: unknown): string {
  const ordered = (entry: unknown): unknown => Array.isArray(entry) ? entry.map(ordered)
    : entry && typeof entry === 'object' ? Object.fromEntries(Object.entries(entry).sort(([a], [b]) => a.localeCompare(b))
      .map(([key, child]) => [key, ordered(child)])) : entry;
  return JSON.stringify(ordered(value));
}
/** A stale quote never becomes a different command during a retry. */
export function utilityWorkPlanCurrentV263(save: SaveGame, plan: UtilityWorkPlanV263): boolean {
  const current = utilityWorkPlanV263(save, plan.selection).plan;
  return !!current && canonical(current.command) === canonical(plan.command)
    && canonical(current.expectedLedger) === canonical(plan.expectedLedger)
    && current.marksBefore === plan.marksBefore && current.marksAfter === plan.marksAfter;
}
export function utilityWorkReceiptAcknowledgedV263(plan: UtilityWorkPlanV263, receipt: MobilityReceipt): boolean {
  return receipt.accepted && !!receipt.state
    && inspectMobilityLedger(receipt.state, plan.command.ownerCreatedAt).status === 'valid'
    && canonical(receipt.state) === canonical(plan.expectedLedger);
}
export function utilityWorkBlockV263(observation: UtilityWorkObservationV263): string {
  if (!observation.atCounter) return 'Rejoins le comptoir physique de l’atelier.';
  if (!observation.stationary) return 'Immobilise le véhicule et termine son trajet.';
  if (observation.localDanger) return 'Le danger visible interrompt la manipulation.';
  if (!observation.sourceReady) return 'L’atelier et ses deux opérateurs doivent être visibles avant la manipulation.';
  if (observation.suspended || !observation.visible) return 'Manipulation en pause.';
  return '';
}
export function beginUtilityPaidWorkV263(plan: UtilityWorkPlanV263, receipt: MobilityReceipt,
  observation: UtilityWorkObservationV263): UtilityWorkStateV263 | null {
  if (utilityWorkBlockV263(observation) || !utilityWorkReceiptAcknowledgedV263(plan, receipt)) return null;
  return { utilityId: 'mobile_forge', ownerCreatedAt: plan.command.ownerCreatedAt,
    expectedRevision: plan.expectedLedger.revision, service: plan.selection.service,
    elapsedTicks: 0, durationTicks: 240, stage: 'couple', receiptConfirmed: true };
}
export function beginUtilityInspectionV263(ownerCreatedAt: string, revision: number,
  observation: UtilityWorkObservationV263): UtilityWorkStateV263 | null {
  return utilityWorkBlockV263(observation) ? null : { utilityId: 'grand_trophy_hauler', ownerCreatedAt,
    expectedRevision: revision, service: 'empty-rig-inspection', elapsedTicks: 0,
    durationTicks: 300, stage: 'couple', receiptConfirmed: false };
}
/** Presentation clock only: no money, ownership, resources, unlock or trophy is
 * created by waiting, reduced motion, inspection or completing an animation. */
export function stepUtilityWorkV263(state: UtilityWorkStateV263, ticks: number, observation: UtilityWorkObservationV263,
  current: { ownerCreatedAt: string; revision: number }): UtilityWorkStateV263 {
  if (state.stage === 'complete' || utilityWorkBlockV263(observation)
    || current.ownerCreatedAt !== state.ownerCreatedAt || current.revision !== state.expectedRevision
    || state.utilityId === 'mobile_forge' && !state.receiptConfirmed) return state;
  const step = Number.isFinite(ticks) ? Math.max(0, Math.min(6, Math.floor(ticks))) : 0;
  const elapsedTicks = Math.min(state.durationTicks, state.elapsedTicks + step), phase = elapsedTicks / state.durationTicks;
  const stage = phase >= 1 ? 'complete' : phase >= .78 ? 'verify' : phase >= .2 ? 'operate' : 'couple';
  return elapsedTicks === state.elapsedTicks ? state : { ...state, elapsedTicks, stage };
}
export function utilityWorkStageLabelV263(state: UtilityWorkStateV263 | null): string {
  if (!state) return 'Les opérateurs attendent une demande au comptoir.';
  if (state.stage === 'complete') return state.utilityId === 'mobile_forge' ? 'Service confirmé ; contrôle de l’atelier terminé.'
    : 'Treuils contrôlés à vide. Aucune charge n’a été prise en charge.';
  return state.stage === 'couple' ? 'Les deux opérateurs prennent leurs appuis.' : state.stage === 'operate'
    ? state.utilityId === 'mobile_forge' ? 'Travail coordonné des deux artisans.' : 'Contrôle alterné de la chaîne et de l’ancrage.'
    : 'Vérification croisée et relâchement des prises.';
}
