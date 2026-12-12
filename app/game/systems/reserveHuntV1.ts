/** Reserve command desk, owner-bound pure transactions. The market, launch costs,
 * doctrines and compact hunting grounds are original adaptations for this game. */
import type { SaveGame } from '../types';
import { isShipId, shipForId, type ShipId } from '../shipCatalogue';
import { evaluateChronicleAccess, getChronicleRank } from './clanChronicle';
import { shipReceiptV161 } from './shipReceiptV161';
import { expeditionBoardingIssue } from './companionResidence';
import { EXPEDITION_MEMBERS, EXPEDITION_MEMBER_HEALTH, inspectExpeditionRoster, type ExpeditionMemberId } from './planetInsertion';
import { canHoundJoinHuntV147, type HuntingHoundsV147 } from './huntingHoundsV147';
import { inspectMountsV153, mountProfileV153, type MountsV153 } from './mobility/mountsV153';
import { mobilityDefinition } from './mobility/catalogue';
import { reserveHuntSupportArtV7 } from './reserveHuntSupportArtV7';
import { RESERVE_HUNT_CURRENT_WORLDS_V3, RESERVE_HUNT_OFFERS_V1, RESERVE_STASIS_CAPACITY_V1,
  reserveWorldV1, reservePreyV1, reserveMarketPreyV1, reservePreyLabelV1, reserveNativePreyV1, type ReserveArtV1, type ReserveTransportV1 } from './reserveHuntCatalogueV1';
import { createReserveHuntFieldV1, stepReserveHuntField, reserveHuntFieldValidV1, reserveHuntInputValidV1,
  type ReserveHuntInputV1, type ReserveHuntFieldV1 } from './reserveHuntSimulationV1';
import { upgradeReserveHuntFieldV2, skipReserveHuntDeploymentV1 } from './reserveHuntSimulationV2';
import { enableReserveHuntDeploymentV1, reserveHuntDeploymentActiveV1 } from './reserveHuntDeploymentV1';
import { enableReserveHuntPresentationV1 } from './reserveHuntPresentationV1';
import { enableReserveHuntTacticsV1 } from './reserveHuntTacticsV1';
import { createReserveHuntRecoveryV1, reserveHuntMedicalViewV1, settleReserveHuntMedicalV1 } from './reserveHuntMedicalV1';
import { enableReserveHuntHabitatV1 } from './reserveHuntHabitatV1';
import { enableReserveHuntCanopyV1 } from './reserveHuntCanopyV1';
import { enableReserveHuntRescueV1 } from './reserveHuntRescueV1';
import { enableReserveHuntNativeMobilityV1, reserveHuntNativeMobilityIssuesV1 } from './reserveHuntNativeMobilityV1';
import { consumeEndgameCaptureIntakeV1, readEndgameCaptureReceiptV2 } from './endgameV213';
import type { EndgameCaptureReceipt } from './endgameCaptureIntakeV1';
import { reserveHuntIntakeSaveValidV1, reserveHuntIntakeViewV1, reserveSourceCaptureSequenceV1 } from './reserveHuntIntakeV1';
import { reserveEndgamePreyIdV2 } from './reserveHuntCatalogueV1';
import { consumeReserveCaptureIntakeV2, readReserveCaptureReceiptV2, reserveFieldCaptureSequenceV2, type ReserveCaptureReceiptV2 } from './reserveCaptureIntakeV2';
import { reserveCaptureDefinitionV2 } from './reserveCaptureCatalogueV2';
export type { ReserveHuntInputV1, ReserveHuntFieldV1 } from './reserveHuntSimulationV1';

export interface ReserveHuntDraftV1 {
  worldId: string; source: 'stasis' | 'wild'; preyIds: string[]; allyIds: ExpeditionMemberId[]; houndId: string | null; mountId: string | null;
  equipment: 'standard' | 'blades' | 'unarmed'; preyArmament: 'original' | 'disarmed';
  doctrine: 'clan' | 'war' | 'rogue'; headStartSeconds: 0 | 15 | 30 | 60; dropZoneId: string;
}
export interface ReserveCaptiveV1 {
  id: string; definitionId: string; status: 'stasis' | 'deployed' | 'dead' | 'escaped';
  provenance: { kind: 'market'; offerId: string; paidMarks: number; acquiredRevision: number } |
    { kind: 'capture'; runId: string; worldId: string; acquiredRevision: number } |
    { kind: 'endgame-capture'; receipt: EndgameCaptureReceipt; acquiredRevision: number } |
    { kind: 'field-capture'; receipt: ReserveCaptureReceiptV2; acquiredRevision: number };
  recaptures: number; lastRunId: string | null;
}
export interface ReserveHuntContextV1 { shipId: ShipId | null; personalShipAvailable: boolean }
export interface ReserveHuntReportV1 {
  runId: string; worldId: string; outcome: 'returned' | 'incapacitated'; ticks: number;
  capturedIds: string[]; killedIds: string[]; escapedIds: string[];
  injuredSupportIds: string[]; missingAllyIds: string[]; honorIncidents: number; cost: number;
}
type CommandPayload =
  | { type: 'buy'; offerId: string }
  | { type: 'admit-capture'; captureId: string; expectedSourceRevision: number }
  | { type: 'configure'; draft: ReserveHuntDraftV1 }
  | { type: 'launch'; layout?: 'hybrid-v2'; encounterRules?: 'tactics-v1'; terrainRules?: 'habitat-v1' | 'habitat-v2' | 'habitat-v3' | 'habitat-v4'; medicalRules?: 'recovery-v1'; rescueRules?: 'support-rescue-v1'; deploymentRules?: 'airdrop-v1'; presentationRules?: 'loadout-v1'; mobilityRules?: 'native-v1' }
  | { type: 'field-advance'; frames: ReserveHuntInputV1[] }
  | { type: 'deployment-skip' }
  | { type: 'archive' } | { type: 'restock' };
export type ReserveHuntCommandV1 = CommandPayload & { ownerCreatedAt: string; expectedRevision: number; commandId: string };
export interface ReserveHuntStateV1 {
  version: 1; ownerCreatedAt: string; revision: number;
  lastCommand: ReserveHuntCommandV1 | null; lastContext: ReserveHuntContextV1 | null;
  purchasedOfferIds: string[]; captives: ReserveCaptiveV1[]; draft: ReserveHuntDraftV1;
  active: ReserveHuntFieldV1 | null; history: ReserveHuntReportV1[]; nextRun: number;
  spentMarks: number; marketShipment: number; shipmentAfterRun: number;
}
export interface ReserveHuntSupportRowV1 {
  id: string; name: string; role: string; art?: ReserveArtV1; available: boolean; reason: string | null;
  selected: boolean; transport: ReserveTransportV1; cargo: number;
}
export interface ReserveHuntQuoteV1 {
  cost: number; cargoUsed: number; cargoCapacity: number; preyCount: number; allyCount: number;
  stasisUsed: number; stasisCapacity: number; shipId: ShipId | null;
}
export type ReserveHuntResultV1 = { ok: false; message: string } | {
  ok: true; message: string; state: ReserveHuntStateV1; update: Partial<SaveGame>;
};
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const integer = (v: unknown, min = 0, max = 1_000_000_000): v is number => Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max;
const exact = (v: Record<string, unknown>, keys: readonly string[]) => Object.keys(v).length === keys.length && keys.every(key => Object.hasOwn(v, key));
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const uniqueStrings = (v: unknown, limit: number): v is string[] => Array.isArray(v) && v.length <= limit &&
  v.every(id => typeof id === 'string' && id.length > 0 && id.length <= 180) && new Set(v).size === v.length;
const commandIdValid = (v: unknown): v is string => typeof v === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9:_.-]{2,119}$/.test(v);
const defaultDraft = (): ReserveHuntDraftV1 => ({ worldId: 'vharuun-expanse-v3', source: 'stasis', preyIds: [], allyIds: [], houndId: null, mountId: null,
  equipment: 'standard', preyArmament: 'original', doctrine: 'clan', headStartSeconds: 15, dropZoneId: 'near' });
export function createReserveHuntV1(ownerCreatedAt: string): ReserveHuntStateV1 {
  return { version: 1, ownerCreatedAt, revision: 0, lastCommand: null, lastContext: null,
    purchasedOfferIds: [], captives: [], draft: defaultDraft(), active: null, history: [], nextRun: 1, spentMarks: 0, marketShipment: 1, shipmentAfterRun: 0 };
}
function draftValid(v: unknown): v is ReserveHuntDraftV1 {
  if (!record(v) || !exact(v, ['worldId', 'source', 'preyIds', 'allyIds', 'houndId', 'mountId', 'equipment', 'preyArmament', 'doctrine', 'headStartSeconds', 'dropZoneId'])) return false;
  const world = reserveWorldV1(v.worldId);
  return !!world && ['stasis', 'wild'].includes(v.source as string) && world.dropZones.some(zone => zone.id === v.dropZoneId) && uniqueStrings(v.preyIds, 8) &&
    uniqueStrings(v.allyIds, 2) && v.allyIds.every(id => EXPEDITION_MEMBERS.some(member => member.id === id)) &&
    (v.houndId === null || typeof v.houndId === 'string' && v.houndId.length <= 100) &&
    (v.mountId === null || !!mountProfileV153(v.mountId)) &&
    ['standard', 'blades', 'unarmed'].includes(v.equipment as string) && ['original', 'disarmed'].includes(v.preyArmament as string) &&
    ['clan', 'war', 'rogue'].includes(v.doctrine as string) && [0, 15, 30, 60].includes(v.headStartSeconds as number);
}
function contextValid(v: unknown): v is ReserveHuntContextV1 {
  return record(v) && exact(v, ['shipId', 'personalShipAvailable']) && (v.shipId === null || isShipId(v.shipId)) && typeof v.personalShipAvailable === 'boolean';
}
function commandValid(v: unknown): v is ReserveHuntCommandV1 {
  if (!record(v) || typeof v.ownerCreatedAt !== 'string' || !integer(v.expectedRevision) || !commandIdValid(v.commandId)) return false;
  const base = ['type', 'ownerCreatedAt', 'expectedRevision', 'commandId'];
  if (v.type === 'buy') return exact(v, [...base, 'offerId']) && typeof v.offerId === 'string' && /^shipment:[1-9][0-9]{0,5}:[a-z-]+$/.test(v.offerId) && !!reserveMarketPreyV1(v.offerId.split(':')[2]);
  if (v.type === 'admit-capture') return exact(v, [...base, 'captureId', 'expectedSourceRevision']) &&
    (reserveSourceCaptureSequenceV1(v.captureId, v.ownerCreatedAt) !== null || reserveFieldCaptureSequenceV2(v.captureId, v.ownerCreatedAt) !== null) && integer(v.expectedSourceRevision, 1);
  if (v.type === 'configure') return exact(v, [...base, 'draft']) && draftValid(v.draft);
  if (v.type === 'field-advance') return exact(v, [...base, 'frames']) && Array.isArray(v.frames) && v.frames.length > 0 && v.frames.length <= 120 && v.frames.every(reserveHuntInputValidV1);
  if (v.type === 'launch') {
    const launchKeys = [...base, ...(Object.hasOwn(v, 'medicalRules') ? ['medicalRules'] : []), ...(Object.hasOwn(v, 'rescueRules') ? ['rescueRules'] : []),
      ...(Object.hasOwn(v, 'deploymentRules') ? ['deploymentRules'] : []), ...(Object.hasOwn(v, 'presentationRules') ? ['presentationRules'] : []),
      ...(Object.hasOwn(v, 'mobilityRules') ? ['mobilityRules'] : [])];
    if (Object.hasOwn(v, 'mobilityRules') && (v.mobilityRules !== 'native-v1' || v.layout !== 'hybrid-v2' || v.encounterRules !== 'tactics-v1')) return false;
    if (Object.hasOwn(v, 'presentationRules') && (v.presentationRules !== 'loadout-v1' || v.layout !== 'hybrid-v2')) return false;
    if (Object.hasOwn(v, 'medicalRules') && v.medicalRules !== 'recovery-v1') return false;
    if (Object.hasOwn(v, 'rescueRules') && (v.rescueRules !== 'support-rescue-v1' || v.layout !== 'hybrid-v2'
      || v.encounterRules !== 'tactics-v1' || !['habitat-v2', 'habitat-v3', 'habitat-v4'].includes(v.terrainRules as string))) return false;
    if (Object.hasOwn(v, 'deploymentRules') && (v.deploymentRules !== 'airdrop-v1' || v.layout !== 'hybrid-v2' ||
        v.encounterRules !== 'tactics-v1' || v.terrainRules !== 'habitat-v4' || v.rescueRules !== 'support-rescue-v1')) return false;
    return exact(v, launchKeys)
      || exact(v, [...launchKeys, 'layout']) && v.layout === 'hybrid-v2'
      || exact(v, [...launchKeys, 'layout', 'encounterRules']) && v.layout === 'hybrid-v2' && v.encounterRules === 'tactics-v1'
      || exact(v, [...launchKeys, 'layout', 'encounterRules', 'terrainRules']) && v.layout === 'hybrid-v2' && v.encounterRules === 'tactics-v1' && ['habitat-v1', 'habitat-v2', 'habitat-v3', 'habitat-v4'].includes(v.terrainRules as string);
  }
  return (v.type === 'archive' || v.type === 'restock' || v.type === 'deployment-skip') && exact(v, base);
}
function reportValid(v: unknown, state: ReserveHuntStateV1): v is ReserveHuntReportV1 {
  if (!record(v) || !exact(v, ['runId', 'worldId', 'outcome', 'ticks', 'capturedIds', 'killedIds', 'escapedIds', 'injuredSupportIds', 'missingAllyIds', 'honorIncidents', 'cost']) ||
      typeof v.runId !== 'string' || !v.runId.startsWith(`reserve:${state.ownerCreatedAt}:`) || !reserveWorldV1(v.worldId) ||
      !['returned', 'incapacitated'].includes(v.outcome as string) || !integer(v.ticks, 1, 10_000_000) || !integer(v.cost, 1, 100000) ||
      !integer(v.honorIncidents, 0, v.ticks as number) || !uniqueStrings(v.capturedIds, 8) || !uniqueStrings(v.killedIds, 8) ||
      !uniqueStrings(v.escapedIds, 8) || !uniqueStrings(v.injuredSupportIds, 4) || !uniqueStrings(v.missingAllyIds, 2)) return false;
  const outcomes = [...v.capturedIds, ...v.killedIds, ...v.escapedIds];
  return new Set(outcomes).size === outcomes.length && outcomes.every(id => /^stasis:[1-9][0-9]{0,5}:[a-z-]+$/.test(id) ||
    id.startsWith(`native:reserve:${state.ownerCreatedAt}:`) || reserveSourceCaptureSequenceV1(id, state.ownerCreatedAt) !== null || reserveFieldCaptureSequenceV2(id, state.ownerCreatedAt) !== null);
}
export function normalizeReserveHuntV1(raw: unknown, owner: string): ReserveHuntStateV1 | null {
  if (!record(raw) || !exact(raw, ['version', 'ownerCreatedAt', 'revision', 'lastCommand', 'lastContext', 'purchasedOfferIds', 'captives', 'draft', 'active', 'history', 'nextRun', 'spentMarks', 'marketShipment', 'shipmentAfterRun']) ||
      raw.version !== 1 || raw.ownerCreatedAt !== owner || !Number.isFinite(Date.parse(owner)) || !integer(raw.revision) ||
      !integer(raw.nextRun, 1, 1_000_000) || !integer(raw.marketShipment, 1, 999999) || !integer(raw.shipmentAfterRun, 0, (raw.nextRun as number) - 1) ||
      !integer(raw.spentMarks) || !draftValid(raw.draft) ||
      !uniqueStrings(raw.purchasedOfferIds, RESERVE_HUNT_OFFERS_V1.length) || !raw.purchasedOfferIds.every(id => id.startsWith(`shipment:${raw.marketShipment}:`) && !!reserveMarketPreyV1(id.split(':')[2])) ||
      !Array.isArray(raw.captives) || raw.captives.length > 64 || !Array.isArray(raw.history) || raw.history.length > 32) return null;
  if (raw.revision === 0 ? raw.lastCommand !== null || raw.lastContext !== null || raw.captives.length > 0 || raw.active !== null || raw.history.length > 0 || raw.nextRun !== 1 || raw.spentMarks !== 0 :
      !commandValid(raw.lastCommand) || raw.lastCommand.ownerCreatedAt !== owner || raw.lastCommand.expectedRevision !== raw.revision - 1 || !contextValid(raw.lastContext)) return null;
  const state = raw as unknown as ReserveHuntStateV1, ids = new Set<string>();
  for (const captive of state.captives) {
    if (!record(captive)) return null;
    const def = reservePreyV1(captive.definitionId), source = captive.provenance;
    if (!exact(captive, ['id', 'definitionId', 'status', 'provenance', 'recaptures', 'lastRunId']) || !def ||
        ids.has(captive.id) || !['stasis', 'deployed', 'dead', 'escaped'].includes(captive.status) || !record(source) ||
        !integer(source.acquiredRevision, 1, state.revision) || !integer(captive.recaptures, 0, state.nextRun - 1) ||
        (captive.lastRunId !== null && (typeof captive.lastRunId !== 'string' || !captive.lastRunId.startsWith(`reserve:${owner}:`)))) return null;
    if (source.kind === 'market') {
      if (typeof source.offerId !== 'string' || !reserveMarketPreyV1(def.id)) return null;
      const shipment = Number(source.offerId.split(':')[1]);
      if (!exact(source, ['kind', 'offerId', 'paidMarks', 'acquiredRevision']) || !integer(shipment, 1, state.marketShipment) ||
          source.offerId !== `shipment:${shipment}:${def.id}` || captive.id !== `stasis:${shipment}:${def.id}` || source.paidMarks !== def.price ||
          shipment === state.marketShipment && !state.purchasedOfferIds.includes(source.offerId)) return null;
    } else if (source.kind === 'capture') {
      if (!exact(source, ['kind', 'runId', 'worldId', 'acquiredRevision']) || typeof source.runId !== 'string' ||
          !source.runId.startsWith(`reserve:${owner}:`) || !reserveWorldV1(source.worldId) || def.species !== 'alien' || !reserveMarketPreyV1(def.id) ||
          captive.id !== `native:${source.runId}:${def.id}`) return null;
    } else if (source.kind === 'endgame-capture') {
      const receipt = readEndgameCaptureReceiptV2(source.receipt, owner);
      if (!exact(source, ['kind', 'receipt', 'acquiredRevision']) || !receipt ||
          def.id !== reserveEndgamePreyIdV2(receipt.captive) || captive.id !== receipt.captureId) return null;
    } else if (source.kind === 'field-capture') {
      const receipt = readReserveCaptureReceiptV2(source.receipt, owner);
      if (!exact(source, ['kind', 'receipt', 'acquiredRevision']) || !receipt || captive.id !== receipt.captureId ||
          def.id !== reserveCaptureDefinitionV2(receipt.profileSource, receipt.profileDefinitionId)?.reserveDefinitionId) return null;
    } else return null;
    ids.add(captive.id);
  }
  if (state.spentMarks < state.captives.reduce((sum, captive) => sum + (captive.provenance.kind === 'market' ? captive.provenance.paidMarks : 0), 0) ||
      state.draft.preyIds.some(id => !ids.has(id)) || state.history.some(report => !reportValid(report, state)) ||
      new Set(state.history.map(report => report.runId)).size !== state.history.length) return null;
  const admission = state.lastCommand;
  if (admission?.type === 'admit-capture') {
    const admitted = state.captives.find(captive => captive.id === admission.captureId);
    if (!admitted || !['endgame-capture', 'field-capture'].includes(admitted.provenance.kind) || admitted.status !== 'stasis' || admitted.recaptures !== 0 ||
        admitted.lastRunId !== null || admitted.provenance.acquiredRevision !== state.revision || state.active !== null) return null;
  }
  if (state.active !== null) {
    if (!reserveHuntFieldValidV1(state.active)) return null;
    if (state.active.presentationV1 && !state.active.hybrid ||
        state.lastCommand?.type === 'launch' && Boolean(state.active.presentationV1) !== (state.lastCommand.presentationRules === 'loadout-v1')) return null;
    if (state.lastCommand?.type === 'launch' && Boolean(state.active.hybrid?.nativeMobility) !== (state.lastCommand.mobilityRules === 'native-v1')) return null;
    if (!draftValid(state.active.draft) ||
        state.active.runId !== `reserve:${owner}:${state.nextRun - 1}` || state.active.launchRevision > state.revision ||
        !equal(state.active.draft, state.draft) || state.active.prey.some(prey => prey.source === 'stasis' && !state.captives.some(captive => captive.id === prey.id && captive.definitionId === prey.definitionId)) ||
        (state.draft.source === 'stasis' ? !equal(state.active.prey.map(prey => prey.id), state.draft.preyIds) : state.active.prey.length !== 1 ||
          state.active.prey[0].id !== `native:${state.active.runId}:${reserveNativePreyV1(state.draft.worldId).id}`)) return null;
    if (state.active.prey.some(prey => !reserveMarketPreyV1(prey.definitionId) &&
        (prey.source !== 'stasis' || !state.captives.some(captive => captive.id === prey.id && ['endgame-capture', 'field-capture'].includes(captive.provenance.kind))))) return null;
    const terminal = state.active.phase === 'returned' || state.active.phase === 'incapacitated';
    if (terminal !== state.history.some(report => report.runId === state.active!.runId)) return null;
    if (!terminal && state.active.prey.some(prey => prey.source === 'stasis' && state.captives.find(captive => captive.id === prey.id)?.status !== 'deployed')) return null;
  }
  if (state.captives.some(captive => captive.status === 'deployed' && (!state.active || !state.active.prey.some(prey => prey.id === captive.id) ||
      state.active.phase === 'returned' || state.active.phase === 'incapacitated'))) return null;
  return structuredClone(state);
}
function contextFor(save: SaveGame, provided?: ReserveHuntContextV1): ReserveHuntContextV1 {
  const receipt = shipReceiptV161(save).receipt;
  if (provided && contextValid(provided)) {
    // The browser adapter proves that this selected hull belongs to the current
    // owner's fleet. Modern campaigns still require the completed acquisition;
    // its original hull need not remain the fleet's selected departure hull.
    if (save.prologue && !receipt) return { shipId: null, personalShipAvailable: false };
    return { ...provided };
  }
  return { shipId: receipt?.shipId ?? null, personalShipAvailable: !!receipt };
}
function accessIssue(save: SaveGame, context: ReserveHuntContextV1): string | null {
  const rank = save.prologue ? getChronicleRank(save.prologue.chronicle) : save.profile.acquiredRankIdV166 ?? save.profile.rankId;
  if (!['elite', 'elder', 'ancient'].includes(rank ?? '')) return 'La gestion des mondes Réserve attend la reconnaissance Élite.';
  if (!context.shipId || !context.personalShipAvailable) return 'Un vaisseau personnel réellement disponible est requis.';
  if (save.prologue) {
    const access = evaluateChronicleAccess(save.prologue.chronicle, 'reserve-hunt', context);
    if (!access.allowed) return access.missing.map(item => item.label).join(' · ');
  }
  if (save.planetArrival && save.planetArrival.status !== 'complete' || save.wolfCastle && save.wolfCastle.status !== 'departed' || save.clanShipDocking && save.clanShipDocking.status !== 'free-flight' || save.spaceRoutesV159?.trip)
    return 'Termine le trajet, l’insertion ou le désamarrage avant de préparer la chasse.';
  if (save.gameReserveV66?.status === 'active') return 'Rapporte d’abord l’expédition Réserve déjà engagée.';
  if (save.reserveSurvey?.phase === 'field') return 'Reviens de la prospection en cours.';
  if (save.endgameV213?.captureIntakeV1?.active) return 'Termine ou abandonne la traque de capture avant de préparer une autre sortie.';
  if (save.reserveCaptureExpeditionV2 && save.reserveCaptureExpeditionV2.status !== 'settled') return 'Termine le retour de l’expédition de capture avant de préparer une chasse Réserve.';
  return null;
}
function cargoCapacity(context: ReserveHuntContextV1): number {
  if (!context.shipId) return 0;
  const role = shipForId(context.shipId).role;
  return role === 'escape-pod' || context.shipId.includes('drop-pod') ? 2 : ['mothership', 'carrier', 'fleet'].includes(role) ? 16 : 12;
}
function supportRows(save: SaveGame, draft: ReserveHuntDraftV1, context: ReserveHuntContextV1) {
  const roster = inspectExpeditionRoster(save.expeditionRoster, save.createdAt);
  const allies: ReserveHuntSupportRowV1[] = EXPEDITION_MEMBERS.map(member => {
    const reason = context.shipId ? expeditionBoardingIssue(save, member.id, context.shipId) : 'Aucune coque de départ disponible.';
    return { id: member.id, name: member.name, role: member.role, available: roster.status === 'valid' && reason === null,
      reason, selected: draft.allyIds.includes(member.id), transport: 'parachute', cargo: 1 };
  });
  const hounds: ReserveHuntSupportRowV1[] = (save.houndsV147?.hounds ?? []).map(hound => {
    const art = reserveHuntSupportArtV7({ id: hound.id, kind: 'hound' }, save);
    const issue = canHoundJoinHuntV147(save.houndsV147!, hound.id);
    const resident = save.companionResidence?.members.find(member => member.id === hound.catalogueId);
    const reason = issue ? issue === 'dead' ? 'Cet individu est mort.' : 'Des soins au chenil sont requis.' : resident?.deployment ? 'Déjà déployé sur une autre sortie.' : null;
    return { id: hound.id, name: hound.name, role: `Chien de chasse · lien ${hound.bond}`, available: reason === null, reason,
      ...(art ? { art } : {}), selected: hound.id === draft.houndId, transport: 'pod', cargo: 2 };
  });
  const mountsState = inspectMountsV153(save.mountsV153, save.createdAt).state;
  const mounts: ReserveHuntSupportRowV1[] = (mountsState?.mounts ?? []).map(mount => {
    const definition = mobilityDefinition(mount.id);
    const busy = mountsState?.session?.mountId === mount.id || (save.mountRidesV156?.active && save.mountRidesV156.active.mountId === mount.id);
    const reason = busy ? 'Sortie ou exercice monté déjà en cours.' : mount.bond < 50 ? 'Un lien de 50 est requis pour la dépose montée.' :
      mount.injury >= 50 ? 'La monture a besoin de soins.' : mount.fatigue >= 80 ? 'La monture a besoin de repos.' : null;
    return { id: mount.id, name: mountProfileV153(mount.id)?.name ?? mount.id,
      role: `Monture · lien ${mount.bond} · fatigue ${mount.fatigue}`, ...(definition?.previewPath ? { art: { src: definition.previewPath, kind: 'image' as const } } : {}),
      available: reason === null, reason, selected: draft.mountId === mount.id, transport: 'heavy', cargo: 4 };
  });
  return { allies, hounds, mounts };
}
export function getReserveHuntView(save: SaveGame, provided?: ReserveHuntContextV1) {
  const normalized = normalizeReserveHuntV1(save.reserveHuntV1, save.createdAt);
  const state = normalized ?? createReserveHuntV1(save.createdAt), context = contextFor(save, provided);
  const accessReason = save.reserveHuntV1 != null && !normalized ? 'Le registre de stase est incompatible. Conserve la sauvegarde et restaure une copie valide.' :
    !reserveHuntIntakeSaveValidV1(save) ? 'Le registre de capture ne correspond plus à la stase. Conserve la sauvegarde et restaure une copie valide.' : accessIssue(save, context);
  const { allies, hounds, mounts } = supportRows(save, state.draft, context);
  const field = state.active, phase = !field ? 'planning' as const : field.phase === 'returned' || field.phase === 'incapacitated' ? 'debrief' as const : 'field' as const;
  const captives = state.captives.map(captive => {
    const definition = reservePreyV1(captive.definitionId)!;
    const origin = captive.provenance.kind === 'market' ? `Caisson du marché · ${captive.provenance.paidMarks} marques` :
      captive.provenance.kind === 'endgame-capture' || captive.provenance.kind === 'field-capture' ? `${definition.species === 'synthetic' || definition.species === 'flora' ? 'Embarqué intact' : 'Capturé vivant'} au filet sur ${captive.provenance.receipt.origin}` :
        `Capturé vivant sur ${reserveWorldV1(captive.provenance.worldId)!.name}`;
    return { ...definition, ...captive, name: reservePreyLabelV1(definition.id, captive.id), sourceLabel: `${origin}${captive.recaptures ? ` · ${captive.recaptures} recapture(s)` : ''}`,
      selected: state.draft.preyIds.includes(captive.id), available: captive.status === 'stasis',
      reason: captive.status === 'stasis' ? null : captive.status === 'deployed' ? 'Déjà engagé dans la chasse.' : captive.status === 'dead' ? 'Individu mort.' : 'Individu échappé.' };
  });
  const nativePrey = reserveNativePreyV1(state.draft.worldId), wild = state.draft.source === 'wild';
  const selected = wild ? [] : captives.filter(captive => state.draft.preyIds.includes(captive.id));
  const cargoUsed = (wild ? nativePrey.cargo : selected.reduce((sum, prey) => sum + prey.cargo, 0)) + state.draft.allyIds.length + (state.draft.houndId ? 2 : 0) + (state.draft.mountId ? 4 : 0);
  const stasisUsed = state.captives.filter(captive => captive.status === 'stasis' || captive.status === 'deployed').length;
  const quote: ReserveHuntQuoteV1 = { cost: 40 + cargoUsed * 12 + state.draft.headStartSeconds / 3,
    cargoUsed, cargoCapacity: Math.min(cargoCapacity(context), reserveWorldV1(state.draft.worldId)!.capacity), preyCount: wild ? 1 : selected.length,
    allyCount: state.draft.allyIds.length + (state.draft.houndId ? 1 : 0) + (state.draft.mountId ? 1 : 0), stasisUsed, stasisCapacity: RESERVE_STASIS_CAPACITY_V1, shipId: context.shipId };
  const launchIssues: string[] = [];
  if (accessReason) launchIssues.push(accessReason);
  if (phase !== 'planning') launchIssues.push('Termine et archive la chasse engagée avant un nouveau départ.');
  if (!wild && !selected.length) launchIssues.push('Sélectionne au moins une proie réellement conservée en stase.');
  if (!wild && (selected.length !== state.draft.preyIds.length || selected.some(prey => !prey.available))) launchIssues.push('Une proie choisie n’est plus disponible en stase.');
  if (!wild) launchIssues.push(...reserveHuntNativeMobilityIssuesV1(state.draft.worldId, selected));
  if (wild && stasisUsed >= RESERVE_STASIS_CAPACITY_V1) launchIssues.push('Réserve une place de stase avant de partir capturer la proie locale.');
  if (cargoUsed > quote.cargoCapacity) launchIssues.push(`La dépose demande ${cargoUsed} places ; capacité ${quote.cargoCapacity}.`);
  for (const id of state.draft.allyIds) { const row = allies.find(ally => ally.id === id); if (!row?.available) launchIssues.push(`${row?.name ?? id} : ${row?.reason ?? 'indisponible'}`); }
  for (const [id, rows] of [[state.draft.houndId, hounds], [state.draft.mountId, mounts]] as const) {
    if (id) { const row = rows.find(item => item.id === id); if (!row?.available) launchIssues.push(`${row?.name ?? id} : ${row?.reason ?? 'individu non recruté'}`); }
  }
  if (state.draft.doctrine === 'clan' && state.draft.preyArmament === 'disarmed' && selected.some(prey => prey.species !== 'alien' && prey.species !== 'flora')) launchIssues.push('Le règlement de ce clan exige une proie capable de se défendre : conserve son équipement.');
  if (state.draft.doctrine === 'clan' && selected.some(prey => prey.species === 'yautja')) launchIssues.push('Un Yautja hostile demande un contrat de guerre ou une chasse hors du code du clan.');
  if (state.draft.equipment === 'blades' && !save.inventory.unlockedWeaponIds.includes('wristblades')) launchIssues.push('Les lames de poignet ne sont pas acquises.');
  if (state.draft.equipment === 'standard' && (save.loadout.weaponIds.some(id => !save.inventory.unlockedWeaponIds.includes(id)) ||
      save.loadout.gearIds.some(id => !save.inventory.unlockedGearIds.includes(id)) || !save.inventory.unlockedArmorIds.includes(save.loadout.armorId))) launchIssues.push('Le paquetage doit contenir seulement ton équipement acquis.');
  if (save.profile.clanMarks < quote.cost) launchIssues.push(`La dépose coûte ${quote.cost} marques ; solde ${save.profile.clanMarks}.`);
  const offers = RESERVE_HUNT_OFFERS_V1.map(offer => {
    const offerId = `shipment:${state.marketShipment}:${offer.id}`;
    const purchased = state.purchasedOfferIds.includes(offerId);
    const reason = purchased ? 'Ce caisson unique a déjà été transféré.' : accessReason ?? (phase !== 'planning' ? 'Marché fermé pendant une sortie.' :
      stasisUsed >= RESERVE_STASIS_CAPACITY_V1 ? 'Soute de stase pleine.' : save.profile.clanMarks < offer.price ? 'Marques insuffisantes.' : null);
    return { ...offer, id: offerId, name: reservePreyLabelV1(offer.id, offerId), definitionId: offer.id, stock: (purchased ? 0 : 1) as 0 | 1, available: reason === null, reason };
  });
  const latestRun = state.history.at(-1)?.runId;
  const resolvedAfterConvoi = !!latestRun && Number(latestRun.split(':').at(-1)) > state.shipmentAfterRun;
  const restockReason = accessReason ?? (phase !== 'planning' ? 'Archive d’abord la chasse engagée.' :
    !resolvedAfterConvoi && state.purchasedOfferIds.length < RESERVE_HUNT_OFFERS_V1.length ? 'Le prochain convoi arrive après ton retour de chasse ou le transfert de ce stock.' :
      state.marketShipment >= 999999 ? 'Ce registre a atteint sa limite de convois.' : null);
  return { state, context, accessReason, phase, worlds: RESERVE_HUNT_CURRENT_WORLDS_V3, offers, captives, allies, hounds, mounts, launchIssues, quote,
    intake: reserveHuntIntakeViewV1(save, accessReason ?? (shipReceiptV161(save).receipt ? null : 'Un vaisseau personnel acquis est requis pour l’admission en stase.'), phase, stasisUsed),
    medical: reserveHuntMedicalViewV1(save),
    nativePrey, restock: { available: restockReason === null, reason: restockReason, shipment: state.marketShipment } };
}
function settle(save: SaveGame, state: ReserveHuntStateV1): Partial<SaveGame> {
  const field = state.active!;
  const capturedIds = field.prey.filter(prey => prey.status === 'captured').map(prey => prey.id);
  const killedIds = field.prey.filter(prey => prey.status === 'dead').map(prey => prey.id);
  const escapedIds = field.prey.filter(prey => !['captured', 'dead', 'descending'].includes(prey.status)).map(prey => prey.id);
  const injuredSupportIds = field.supports.filter(actor => actor.hp < actor.maxHealth).map(actor => actor.id);
  const missingAllyIds = field.supports.filter(actor => actor.kind === 'acolyte' && (actor.status === 'down' ||
    field.phase === 'returned' && actor.status !== 'extracted' && actor.status !== 'descending')).map(actor => actor.id);
  state.captives = state.captives.map(captive => {
    const actor = field.prey.find(prey => prey.id === captive.id); if (!actor) return captive;
    return { ...captive, status: actor.status === 'captured' || actor.status === 'descending' ? 'stasis' : actor.status === 'dead' ? 'dead' : 'escaped',
      recaptures: captive.recaptures + (actor.status === 'captured' ? 1 : 0), lastRunId: field.runId };
  });
  for (const actor of field.prey) {
    if (actor.source === 'wild' && actor.status === 'captured' && !state.captives.some(captive => captive.id === actor.id)) {
      state.captives.push({ id: actor.id, definitionId: actor.definitionId, status: 'stasis',
        provenance: { kind: 'capture', runId: field.runId, worldId: field.worldId, acquiredRevision: state.revision + 1 }, recaptures: 0, lastRunId: field.runId });
    }
  }
  state.history = [...state.history, { runId: field.runId, worldId: field.worldId, outcome: field.phase as 'returned' | 'incapacitated',
    ticks: field.tick, capturedIds, killedIds, escapedIds, injuredSupportIds, missingAllyIds, honorIncidents: field.honorIncidents, cost: field.paidCost }].slice(-32);
  const update: Partial<SaveGame> = {};
  if (field.draft.allyIds.length && save.expeditionRoster) {
    update.expeditionRoster = { ...save.expeditionRoster, members: save.expeditionRoster.members.map(member =>
      !field.draft.allyIds.includes(member.id) ? member : { ...member,
        availability: missingAllyIds.includes(member.id) ? 'missing' : injuredSupportIds.includes(member.id) ? 'recovering' : member.availability }),
      settledRunIds: [...save.expeditionRoster.settledRunIds, field.runId].slice(-64) };
  }
  if (field.draft.houndId && save.houndsV147) {
    update.houndsV147 = { ...save.houndsV147, hounds: save.houndsV147.hounds.map(hound => hound.id !== field.draft.houndId || hound.condition === 'dead' ? hound :
      { ...hound, condition: injuredSupportIds.includes(hound.id) || field.phase === 'incapacitated' ? 'wounded' : hound.condition,
        woundedAt: injuredSupportIds.includes(hound.id) || field.phase === 'incapacitated' ? save.updatedAt : hound.woundedAt }) } as HuntingHoundsV147;
  }
  if (field.draft.mountId && save.mountsV153) {
    update.mountsV153 = { ...save.mountsV153, revision: save.mountsV153.revision + 1,
      mounts: save.mountsV153.mounts.map(mount => mount.id !== field.draft.mountId ? mount : { ...mount,
        fatigue: Math.min(100, mount.fatigue + Math.min(25, Math.ceil(field.tick / 900))),
        injury: Math.min(100, mount.injury + (injuredSupportIds.includes(mount.id) ? 15 : 0)) }) } as MountsV153;
  }
  return update;
}
export function runReserveHuntCommand(save: SaveGame, command: ReserveHuntCommandV1, provided?: ReserveHuntContextV1): ReserveHuntResultV1 {
  const refuse = (message: string): ReserveHuntResultV1 => ({ ok: false, message });
  if (!commandValid(command) || command.ownerCreatedAt !== save.createdAt) return refuse('Commande ou campagne incompatible.');
  const view = getReserveHuntView(save, provided), previous = view.state;
  if (save.reserveHuntV1 != null && !normalizeReserveHuntV1(save.reserveHuntV1, save.createdAt)) return refuse('Registre de stase incompatible.');
  if (!reserveHuntIntakeSaveValidV1(save)) return refuse('Le registre de capture ne correspond plus à la stase.');
  if (previous.lastCommand?.commandId === command.commandId) {
    return equal(previous.lastCommand, command) ? { ok: true, message: 'Cette commande est déjà confirmée.', state: previous, update: {} } : refuse('Cet identifiant appartient déjà à une autre commande.');
  }
  if (command.expectedRevision !== previous.revision) return refuse('Le manifeste a changé. Recharge sa dernière révision.');
  const state = structuredClone(previous), update: Partial<SaveGame> = {};
  let message = '';
  if (command.type === 'field-advance' || command.type === 'deployment-skip') {
    if (!state.active || view.phase !== 'field') return refuse('Aucune chasse active à poursuivre.');
    if (!settleReserveHuntMedicalV1(save, state.active).ok)
      return refuse('Le dossier médical ne correspond plus au départ de cette chasse. Recharge son dernier état enregistré.');
    if (command.type === 'deployment-skip' && !reserveHuntDeploymentActiveV1(state.active))
      return refuse('Aucun déploiement à poursuivre. La chasse conserve son état actuel.');
    if (command.type === 'field-advance' && !state.active.hybrid?.canopy && command.frames.some(input => input.dive !== undefined))
      return refuse('Cette sortie conserve ses règles de canopée d’origine. Prépare une nouvelle chasse pour engager une attaque plongeante.');
    if (command.type === 'field-advance' && !state.active.hybrid?.rescue && command.frames.some(input => input.rescue !== undefined))
      return refuse('Cette sortie conserve ses règles de retour d’origine. Prépare une nouvelle chasse pour secourir un soutien sur le terrain.');
    if (command.type === 'deployment-skip') state.active = skipReserveHuntDeploymentV1(state.active);
    else for (const input of command.frames) state.active = stepReserveHuntField(state.active, input);
    if (state.active.phase === 'returned' || state.active.phase === 'incapacitated') {
      const medical = settleReserveHuntMedicalV1(save, state.active);
      if (!medical.ok) return refuse('Le dossier médical a changé depuis le départ. Le bilan reste à reprendre depuis la sauvegarde de cette chasse.');
      Object.assign(update, settle(save, state));
      if (medical.state) update.prostheticsV1 = medical.state;
    }
    message = state.active.lastEvent;
  } else if (command.type === 'archive') {
    if (!state.active || view.phase !== 'debrief') return refuse('Le groupe doit revenir avant de clore le manifeste.');
    state.active = null;
    state.draft.preyIds = state.draft.preyIds.filter(id => state.captives.some(captive => captive.id === id && captive.status === 'stasis'));
    // Archive only after the terminal scene releases its referenced identities.
    // A very old captive killed today must remain valid through the return write.
    const dead = state.captives.filter(captive => captive.status === 'dead' || captive.status === 'escaped').slice(-32);
    state.captives = state.captives.filter(captive => captive.status === 'stasis' || captive.status === 'deployed' || dead.includes(captive));
    message = 'Bilan archivé. Les survivants recapturés conservent leur identité en stase.';
  } else {
    if (view.accessReason) return refuse(view.accessReason);
    if (state.active) return refuse('Termine et archive la chasse engagée.');
    if (command.type === 'admit-capture') {
      const pending = (view.intake.pendingCaptures ?? (view.intake.pending ? [view.intake.pending] : [])).find(row => row.captureId === command.captureId);
      if (!pending) return refuse('Cette prise n’attend plus son admission en stase.');
      if (!pending.available) return refuse(pending.reason ?? 'Admission indisponible.');
      if (pending.sourceRevision !== command.expectedSourceRevision) return refuse('Le registre de capture a changé. Recharge son dernier état.');
      if (state.captives.some(captive => captive.id === command.captureId)) return refuse('Cet individu figure déjà au registre de stase.');
      if (reserveFieldCaptureSequenceV2(command.captureId, save.createdAt) !== null) {
        const receipt = save.reserveCaptureIntakeV2?.pending.find(item => item.captureId === command.captureId);
        const source = consumeReserveCaptureIntakeV2(save, command.captureId, command.expectedSourceRevision, command);
        const profile = receipt && reserveCaptureDefinitionV2(receipt.profileSource, receipt.profileDefinitionId);
        if (!source || !receipt || !profile) return refuse('La prise ne peut plus être transférée depuis ce reçu.');
        state.captives.push({ id: command.captureId, definitionId: profile.reserveDefinitionId, status: 'stasis',
          provenance: { kind: 'field-capture', receipt: structuredClone(receipt), acquiredRevision: state.revision + 1 }, recaptures: 0, lastRunId: null });
        update.reserveCaptureIntakeV2 = source;
      } else {
        const receipt = save.endgameV213?.captureIntakeV1?.pending;
        const source = save.endgameV213 && consumeEndgameCaptureIntakeV1(save.endgameV213, command.captureId, command.expectedSourceRevision, command);
        const definitionId = receipt && reserveEndgamePreyIdV2(receipt.captive);
        if (!source || !receipt || !definitionId) return refuse('La prise ne peut plus être transférée depuis ce reçu.');
        state.captives.push({ id: command.captureId, definitionId, status: 'stasis',
          provenance: { kind: 'endgame-capture', receipt: structuredClone(receipt), acquiredRevision: state.revision + 1 }, recaptures: 0, lastRunId: null });
        update.endgameV213 = source;
      }
      message = `${pending.name} admis en stase. Cet individu conserve sa provenance de ${pending.origin}.`;
    } else if (command.type === 'buy') {
      const offer = view.offers.find(item => item.id === command.offerId);
      if (!offer?.available) return refuse(offer?.reason ?? 'Ce caisson appartient à un autre convoi.');
      state.purchasedOfferIds.push(offer.id);
      state.captives.push({ id: `stasis:${state.marketShipment}:${offer.definitionId}`, definitionId: offer.definitionId, status: 'stasis',
        provenance: { kind: 'market', offerId: offer.id, paidMarks: offer.price, acquiredRevision: state.revision + 1 }, recaptures: 0, lastRunId: null });
      state.spentMarks += offer.price;
      update.profile = { ...save.profile, clanMarks: save.profile.clanMarks - offer.price };
      message = `${offer.name} : caisson transféré en stase, ${offer.price} marques engagées.`;
    } else if (command.type === 'configure') {
      if (command.draft.preyIds.some(id => !state.captives.some(captive => captive.id === id && captive.status === 'stasis'))) return refuse('Le plan sélectionne une proie absente ou indisponible.');
      state.draft = structuredClone(command.draft); message = 'Préparation enregistrée. Les engagements seront relus au départ.';
    } else if (command.type === 'restock') {
      if (!view.restock.available) return refuse(view.restock.reason ?? 'Aucun nouveau convoi disponible.');
      state.marketShipment += 1; state.shipmentAfterRun = state.nextRun - 1; state.purchasedOfferIds = [];
      message = 'Un nouveau convoi fini est annoncé. Ses occupants ont de nouvelles identités ; aucun caisson n’a encore été acheté.';
    } else {
      if (view.launchIssues.length) return refuse(view.launchIssues[0]);
      const recovery = command.medicalRules === 'recovery-v1' ? createReserveHuntRecoveryV1(save) : null;
      if (command.medicalRules === 'recovery-v1' && !recovery) return refuse('Ce dossier médical ne peut pas être engagé dans une nouvelle chasse avec cette version.');
      const runId = `reserve:${save.createdAt}:${state.nextRun}`;
      const supports = state.draft.allyIds.map(id => ({ id, kind: 'acolyte' as const, name: EXPEDITION_MEMBERS.find(member => member.id === id)!.name, maxHealth: EXPEDITION_MEMBER_HEALTH[id] }));
      const allSupports: Parameters<typeof createReserveHuntFieldV1>[0]['supports'] = [...supports];
      if (state.draft.houndId) allSupports.push({ id: state.draft.houndId, kind: 'hound', name: view.hounds.find(hound => hound.id === state.draft.houndId)!.name, maxHealth: 80 });
      if (state.draft.mountId) allSupports.push({ id: state.draft.mountId, kind: 'mount', name: view.mounts.find(mount => mount.id === state.draft.mountId)!.name, maxHealth: 180 });
      const prey = state.draft.source === 'wild' ? [{ id: `native:${runId}:${view.nativePrey.id}`, definitionId: view.nativePrey.id, source: 'wild' as const }] :
        state.draft.preyIds.map(id => { const captive = state.captives.find(item => item.id === id)!; return { id, definitionId: captive.definitionId, source: 'stasis' as const }; });
      state.active = createReserveHuntFieldV1({ runId, shipId: view.context.shipId!, draft: state.draft, loadout: save.loadout, paidCost: view.quote.cost, launchRevision: state.revision + 1, prey, supports: allSupports });
      if (recovery) state.active.recoveryV1 = recovery;
      // Old command receipts replay their original terrain. New departures from
      // the command desk explicitly freeze the authored, connected V2 world.
      if (command.layout === 'hybrid-v2') state.active = upgradeReserveHuntFieldV2(state.active);
      if (command.encounterRules === 'tactics-v1') state.active = enableReserveHuntTacticsV1(state.active);
      if (command.terrainRules === 'habitat-v1' || command.terrainRules === 'habitat-v2' || command.terrainRules === 'habitat-v3' || command.terrainRules === 'habitat-v4')
        state.active = enableReserveHuntHabitatV1(state.active, command.terrainRules === 'habitat-v4' ? 3 : command.terrainRules === 'habitat-v3' ? 2 : 1);
      if (command.terrainRules === 'habitat-v2' || command.terrainRules === 'habitat-v3' || command.terrainRules === 'habitat-v4') state.active = enableReserveHuntCanopyV1(state.active);
      if (command.rescueRules === 'support-rescue-v1') state.active = enableReserveHuntRescueV1(state.active);
      if (command.mobilityRules === 'native-v1') state.active = enableReserveHuntNativeMobilityV1(state.active);
      if (command.presentationRules === 'loadout-v1') {
        try { state.active = enableReserveHuntPresentationV1(state.active, save); }
        catch { return refuse('La tenue ou le paquetage ne peut pas être engagé. Revois la préparation avant le départ.'); }
      }
      if (command.deploymentRules === 'airdrop-v1') state.active = enableReserveHuntDeploymentV1(state.active);
      if (state.draft.source === 'stasis') state.captives = state.captives.map(captive => state.draft.preyIds.includes(captive.id) ? { ...captive, status: 'deployed', lastRunId: runId } : captive);
      state.nextRun += 1; state.spentMarks += view.quote.cost;
      update.profile = { ...save.profile, clanMarks: save.profile.clanMarks - view.quote.cost };
      message = 'Manifeste engagé une seule fois. La séquence de dépose commence.';
    }
  }
  state.revision += 1; state.lastCommand = structuredClone(command); state.lastContext = view.context;
  update.reserveHuntV1 = state;
  return { ok: true, state, update, message };
}
function reservedActorsUnchanged(before: SaveGame, after: SaveGame): boolean {
  const field = before.reserveHuntV1?.active;
  if (!field || field.phase === 'returned' || field.phase === 'incapacitated') return true;
  if (field.recoveryV1 && !equal(before.prostheticsV1, after.prostheticsV1)) return false;
  if (field.draft.allyIds.some(id => !equal(before.expeditionRoster?.members.find(member => member.id === id), after.expeditionRoster?.members.find(member => member.id === id)))) return false;
  if (field.draft.houndId && !equal(before.houndsV147?.hounds.find(hound => hound.id === field.draft.houndId), after.houndsV147?.hounds.find(hound => hound.id === field.draft.houndId))) return false;
  if (field.draft.mountId && !equal(before.mountsV153?.mounts.find(mount => mount.id === field.draft.mountId), after.mountsV153?.mounts.find(mount => mount.id === field.draft.mountId))) return false;
  return true;
}
/** Writer boundary: replay the full command, including all 1–120 simulation inputs,
 * and compare the paid balance and returned companions in the same transaction. */
export function reserveHuntSuccessor(previousSave: SaveGame, nextSave: SaveGame): boolean {
  if (previousSave.createdAt !== nextSave.createdAt) return false;
  if (!reserveHuntIntakeSaveValidV1(previousSave) || !reserveHuntIntakeSaveValidV1(nextSave)) return false;
  const before = normalizeReserveHuntV1(previousSave.reserveHuntV1, previousSave.createdAt);
  const after = normalizeReserveHuntV1(nextSave.reserveHuntV1, nextSave.createdAt);
  if (previousSave.reserveHuntV1 != null && !before || nextSave.reserveHuntV1 != null && !after) return false;
  if (equal(before, after)) return reservedActorsUnchanged(previousSave, nextSave);
  if (!after?.lastCommand || !after.lastContext || after.revision !== (before?.revision ?? 0) + 1) return false;
  const result = runReserveHuntCommand(previousSave, after.lastCommand, after.lastContext);
  if (!result.ok || !equal(result.state, after)) return false;
  for (const key of ['profile', 'expeditionRoster', 'houndsV147', 'mountsV153', 'prostheticsV1'] as const) {
    const expected = result.update[key] ?? previousSave[key];
    if (!equal(expected, nextSave[key])) return false;
  }
  if (after.lastCommand.type === 'admit-capture') for (const key of ['endgameV213', 'reserveCaptureIntakeV2'] as const)
    if (!equal(result.update[key] ?? previousSave[key], nextSave[key])) return false;
  return true;
}
