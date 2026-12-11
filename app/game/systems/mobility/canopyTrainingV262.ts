/** Original acquisition adaptation: the real regional Alpha hunt plus a replayed
 * flight lesson. Neither opening the catalogue nor displaying a success grants a hull. */
import type { SaveGame } from '../../types';
import type { MobilityCommand, MobilityLedger } from './ledger';
import type { MobilityReceipt } from './controller';
import { emptyMobilityLevels, mobilityRankIndex } from './catalogue';
import { evaluateClanShipAccess } from '../clanShipOperations';
import { normalizeHomeworldRegionHuntEntryV1 } from '../homeworldRegionHuntLedgerV1';
import { createOpenWorldV225, stepOpenWorldV225, validTravelSegmentsV227,
  type OpenTravelInputV232, type OpenTravelSegmentV227, type OpenTravelSetupV227, type OpenWorldStateV225 } from '../homeworldOpenWorldV225';
import { CANOPY_FLIGHT_FLAG_V262, canopyLaunchSitesV262, canopyLandingSafeV262 } from '../homeworldCanopyFlightV262';

export const CANOPY_TRAINING_V262 = Object.freeze({
  modelId: 'canopy_glider', courseId: 'pillar-jungle-currents-v262',
  launchSiteId: 'pillar-jungle-district-4-terrasse-launch-v262',
  trophyId: 'homeworld-trophy-pillar-jungle-alpha',
  marks: 0, minimumCurrentTicks: 120, maximumTicks: 10_800,
});
/** Fixed lesson content. Landmarks retain their real collision and rendering;
 * entry commands, hunts, quests, convoys and companions are unavailable. */
export const CANOPY_TRAINING_SETUP_V262: Readonly<OpenTravelSetupV227> = Object.freeze({
  worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238,
  canopyFlightVersion: 262, instancesVersion: 241, rulesVersion: 2, companionMotionVersion: 246,
  companions: [], convoy: null, expeditions: [], net: false, mountBond: 0,
});
type Evidence = Pick<SaveGame, 'createdAt' | 'profile' | 'prologue'> & Partial<Pick<SaveGame, 'homeworld'>>;
export interface CanopyHuntProofV262 { trophyId: string; attempts: number; lastPlayedAt: string }
export interface CanopyTrainingSummaryV262 {
  ticks: number; flights: number; flightTicks: number; currentTicks: number;
  landings: number; hardLandings: number; condition: number; energy: number; distance: number;
}
export interface CanopyTrainingReceiptV262 {
  version: 262; courseId: string; claimRevision: number; hunt: CanopyHuntProofV262;
  segments: OpenTravelSegmentV227[]; summary: CanopyTrainingSummaryV262;
}
export function canopyHuntProofV262(campaign: Partial<Pick<SaveGame, 'homeworld'>>): CanopyHuntProofV262 | null {
  const entry = normalizeHomeworldRegionHuntEntryV1(campaign.homeworld?.regionHuntsV1?.['pillar-jungle']);
  return entry?.outcome === 'trophy-taken' && entry.trophyId === CANOPY_TRAINING_V262.trophyId
    ? { trophyId: entry.trophyId, attempts: entry.attempts, lastPlayedAt: entry.lastPlayedAt } : null;
}
export function canopyTrainingOfferV262(campaign: Evidence, ledger: MobilityLedger | null | undefined):
  { eligible: boolean; reason: string; hunt: CanopyHuntProofV262 | null } {
  const hunt = canopyHuntProofV262(campaign), deny = (reason: string) => ({ eligible: false, reason, hunt });
  if (!evaluateClanShipAccess(campaign).allowed || mobilityRankIndex(campaign.profile.rankId) < mobilityRankIndex('blooded'))
    return deny('Le rang Blooded et l’accès adulte aux Forges sont requis.');
  if (!ledger || ledger.ownerCreatedAt !== campaign.createdAt || !ledger.circulationPermit)
    return deny('Obtiens la marque de pilote avec le Grav-Sled de formation.');
  if (ledger.active || ledger.recoveryDebt > 0) return deny('Remise l’engin et règle toute récupération avant la leçon.');
  if (ledger.owned.some(item => item.id === CANOPY_TRAINING_V262.modelId) || ledger.canopyTrainingV262)
    return deny('Un Canopy est déjà inscrit : cette remise ne crée aucun second exemplaire.');
  if (!hunt) return deny('Rapporte la Double mandibule du Traqueur lors de la chasse régionale de la Jungle des Piliers.');
  return { eligible: true, reason: 'Chasse régionale et permis reconnus. Valide le décollage, deux secondes dans un courant et un atterrissage sûr.', hunt };
}
export function validCanopyTrainingSegmentsV262(value: unknown): value is OpenTravelSegmentV227[] {
  if (!validTravelSegmentsV227(value, CANOPY_TRAINING_SETUP_V262)) return false;
  // Steering, pitch, brake and launch only.
  // E/F, instance entry, combat, carry, quests and companion commands are excluded.
  const allowedFlags = 1 | CANOPY_FLIGHT_FLAG_V262;
  return value.every(segment => (segment[2] & ~allowedFlags) === 0)
    && value.reduce((ticks, segment) => ticks + segment[3], 0) <= CANOPY_TRAINING_V262.maximumTicks;
}
/** The scene applies this before both its recorder and its real simulation step. */
export function canopyTrainingInputV262(input: OpenTravelInputV232): OpenTravelInputV232 {
  return { throttle: input.throttle, steer: input.steer, brake: !!input.brake, boost: false,
    interact: false, launchCanopyV262: !!input.launchCanopyV262 };
}
export function createCanopyTrainingStateV262(): OpenWorldStateV225 | null {
  const site = canopyLaunchSitesV262().find(item => item.id === CANOPY_TRAINING_V262.launchSiteId);
  if (!site) return null;
  const setup = CANOPY_TRAINING_SETUP_V262;
  const state = createOpenWorldV225(CANOPY_TRAINING_V262.modelId, {
    worldVersion: setup.worldVersion, explorationVersion: setup.explorationVersion, roadNetworkVersion: setup.roadNetworkVersion,
    traversalMobilityVersion: setup.traversalMobilityVersion, canopyFlightVersion: setup.canopyFlightVersion,
    instancesVersion: setup.instancesVersion,
    rulesVersion: setup.rulesVersion, companionMotionVersion: setup.companionMotionVersion,
    isMount: false, energy: 100, condition: 100, companions: [], expeditions: {}, net: false, mountBond: 0,
  });
  state.x = site.x; state.y = site.y; state.heading = site.heading; state.elevation = site.elevation;
  state.canopyFlightV262!.altitude = site.elevation;
  state.log = 'Leçon des courants : prends le vent, traverse le courant puis pose le Canopy. Le retour n’attribue rien avant confirmation au comptoir.';
  return state;
}
export function replayCanopyTrainingV262(segments: unknown): OpenWorldStateV225 | null {
  if (!validCanopyTrainingSegmentsV262(segments)) return null;
  let state = createCanopyTrainingStateV262();
  if (!state) return null;
  const levels = emptyMobilityLevels();
  for (const [throttle, steer, flags, count] of segments) for (let tick = 0; tick < count; tick++) {
    state = stepOpenWorldV225(state, { throttle: throttle as -1 | 0 | 1, steer: steer as -1 | 0 | 1,
      brake: !!(flags & 1), boost: !!(flags & 2), interact: false,
      launchCanopyV262: !!(flags & CANOPY_FLIGHT_FLAG_V262) }, levels).state;
  }
  return state;
}
export function reviewCanopyTrainingV262(segments: unknown):
  { passed: false; reason: string; summary: null } | { passed: true; reason: string; summary: CanopyTrainingSummaryV262 } {
  const state = replayCanopyTrainingV262(segments), flight = state?.canopyFlightV262;
  const deny = (reason: string) => ({ passed: false as const, reason, summary: null });
  if (!state || !flight) return deny('Relevé de leçon invalide : trois minutes maximum, direction, frein et lancement seulement.');
  if (flight.flights < 1) return deny('Le décollage depuis le bord n’a pas été effectué.');
  if (flight.currentTicks < CANOPY_TRAINING_V262.minimumCurrentTicks) return deny('Traverse un courant ascendant pendant au moins deux secondes.');
  if (flight.phase !== 'grounded' || flight.landings !== flight.flights || flight.hardLandings !== 0
    || state.mode !== 'vehicle' || Math.abs(state.speed) > 3 || state.health <= 0 || state.condition < 25
    || !canopyLandingSafeV262(state)) return deny('Pose le Canopy sur un sol sûr, sans atterrissage dur, et immobilise-le avant le retour.');
  return { passed: true, reason: 'Décollage, courant et atterrissage vérifiés. La remise attend ta confirmation.', summary: {
    ticks: state.tick, flights: flight.flights, flightTicks: flight.flightTicks, currentTicks: flight.currentTicks,
    landings: flight.landings, hardLandings: flight.hardLandings,
    condition: state.condition, energy: state.energy, distance: state.distance,
  } };
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: readonly string[]) => Object.keys(v).length === keys.length && keys.every(key => Object.hasOwn(v, key));
const count = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
const finite = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
/** Lightweight archive inspection. Only the command authority creates this receipt
 * by replay; ordinary save reads do not replay up to three minutes of physics. */
export function validCanopyTrainingReceiptV262(value: unknown, ledger: Pick<MobilityLedger, 'revision' | 'owned' | 'circulationPermit'>): value is CanopyTrainingReceiptV262 {
  if (!record(value) || !exact(value, ['version', 'courseId', 'claimRevision', 'hunt', 'segments', 'summary'])
    || value.version !== 262 || value.courseId !== CANOPY_TRAINING_V262.courseId
    || !count(value.claimRevision, 1, ledger.revision) || !ledger.circulationPermit
    || !record(value.hunt) || !exact(value.hunt, ['trophyId', 'attempts', 'lastPlayedAt'])
    || value.hunt.trophyId !== CANOPY_TRAINING_V262.trophyId || !count(value.hunt.attempts, 1, 9999)
    || typeof value.hunt.lastPlayedAt !== 'string' || value.hunt.lastPlayedAt.length > 40 || !Number.isFinite(Date.parse(value.hunt.lastPlayedAt))
    || !validCanopyTrainingSegmentsV262(value.segments) || !record(value.summary)
    || !exact(value.summary, ['ticks', 'flights', 'flightTicks', 'currentTicks', 'landings', 'hardLandings', 'condition', 'energy', 'distance'])) return false;
  const s = value.summary, hull = ledger.owned.find(item => item.id === CANOPY_TRAINING_V262.modelId);
  return !!hull && hull.acquiredBy === 'quest'
    && count(s.ticks, 1, CANOPY_TRAINING_V262.maximumTicks)
    && s.ticks === value.segments.reduce((ticks, segment) => ticks + segment[3], 0)
    && count(s.flightTicks, 1, s.ticks) && count(s.currentTicks, CANOPY_TRAINING_V262.minimumCurrentTicks, s.flightTicks)
    && count(s.flights, 1, s.flightTicks) && s.landings === s.flights && s.hardLandings === 0
    && finite(s.condition, 25, 100) && finite(s.energy, 0, 100) && finite(s.distance, 1, 100_000)
    && hull.distance >= s.distance;
}
export function canopyTrainingAcknowledgedV262(result: MobilityReceipt, command: MobilityCommand): boolean {
  if (command.type !== 'claim-canopy-v262' || !result.accepted || !result.state) return false;
  const state = result.state, receipt = state.canopyTrainingV262;
  return state.ownerCreatedAt === command.ownerCreatedAt && state.revision === command.expectedRevision + 1
    && !!receipt && validCanopyTrainingReceiptV262(receipt, state) && receipt.claimRevision === state.revision
    && receipt.courseId === command.courseId && JSON.stringify(receipt.segments) === JSON.stringify(command.segments)
    && state.owned.filter(item => item.id === CANOPY_TRAINING_V262.modelId).length === 1;
}
