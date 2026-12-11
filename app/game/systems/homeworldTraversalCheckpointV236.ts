import { canopyPassiveTravelV263 } from './homeworldCanopyGroundV263';
import { canopyCarryBackBlockedV262 } from './homeworldCanopyCarryEquipmentV262';
import { canopyCarryEquipmentV265 } from './homeworldCanopyCarryEquipmentV265';
import { emptyEndgameV213 } from './endgameV213';
import type { SaveGame } from '../types';
import { archiveTransferPending } from './archiveTransferGuard';
import { emptyMobilityLevels, mobilityDefinition, type MobilityLevels } from './mobility/catalogue';
import { actMobility } from './mobility/ledger';
import { actMountsV153 } from './mobility/mountsV153';
import { activeHoundV147, gainBondV147, houndAptitudeV147, HOUND_APTITUDES_V147, woundHoundV147 } from './huntingHoundsV147';
import { CLAN_SHIP_CREW_NAMES } from './clanShipCrewNames';
import { HOMEWORLD_REGION_IDS_V68 } from './homeworldRegionsV68';
import { settleWildsV229 } from './homeworldWildsV229';
import { settleHuntsV242 } from './homeworldHuntsV242';
import { huntsSetupFromSaveV242, huntReturnSecuredV242 } from './homeworldHuntCampaignV242';
import { huntContentSetupFromSaveV243 } from './homeworldHuntContentCampaignV243';
import { settleHuntContentV243 } from './homeworldHuntDiscoveryV243';
import { questSetupFromSaveV244, settleQuestsV244 } from './homeworldQuestsV244';
import { questSetupFromSaveV245, settleQuestsV245 } from './homeworldQuestsV245';
import { cloneTraversalNavigationIntentV239, validTraversalNavigationIntentV239,
  type TraversalNavigationIntentV239 } from './homeworldTraversalNavigationIntentV239';
import { cloneInstanceNavigationIntentV241, type InstanceNavigationIntentV241 } from './homeworldInstanceNavigationV241';
import {
  OPEN_FOOT_ID_V227, replayOpenTravelV227, validTravelSegmentsV227, validTravelSetupV227,
  type OpenCompanionV225, type OpenConvoyIdV225, type OpenTravelSegmentV227, type OpenTravelSetupV227, type OpenWorldStateV225,
} from './homeworldOpenWorldV225';

/** Local resume data, never a second campaign or a trusted reward snapshot. */
export const TRAVERSAL_CHECKPOINT_KEY_V236 = 'yautja-long-hunt.traversal-v236';
export const TRAVERSAL_CHECKPOINT_MAX_BYTES_V236 = 512 * 1024;
export interface TraversalStorageV236 {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
export interface TraversalSelectionV236 { modelId: string; isMount: boolean; convoy?: OpenConvoyIdV225 }
export interface TraversalBaselineV236 {
  ownerCreatedAt: string;
  modelId: string;
  isMount: boolean;
  energy: number;
  condition: number;
  levels: MobilityLevels;
  mobilityRevision: number | null;
  mountsRevision: number | null;
  setup: OpenTravelSetupV227;
}
export interface TraversalCheckpointV236 {
  version: 236;
  runId: string;
  /** Changes on resume, while runId remains the unique settlement identity. */
  leaseId: string;
  sequence: number;
  savedAt: string;
  baseline: TraversalBaselineV236;
  segments: OpenTravelSegmentV227[];
  /** Optional guidance preferences; never inputs to simulation or settlement. */
  navigationV239?: TraversalNavigationIntentV239;
  /** Local guidance is presentation only and is restored solely in its active level. */
  navigationV241?: InstanceNavigationIntentV241;
}
export interface TraversalResumeV236 {
  runId: string;
  state: OpenWorldStateV225;
  setup: OpenTravelSetupV227;
  segments: OpenTravelSegmentV227[];
  navigationV239?: TraversalNavigationIntentV239;
  navigationV241?: InstanceNavigationIntentV241;
}
export interface TraversalReceiptV236 { accepted: boolean; lines: string[] }
export type TraversalCheckpointFailureV236 = 'storage-unavailable' | 'read-failed' | 'invalid-record' | 'protected-record' | 'changed-record' | 'write-failed';
export interface TraversalCheckpointReadV236 {
  checkpoint: TraversalCheckpointV236 | null;
  /** Kept only in memory so explicit discard cannot erase another tab's replacement. */
  observed: string | null;
  failure: TraversalCheckpointFailureV236 | null;
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const identifier = (v: unknown): v is string => typeof v === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(v);
const bounded = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const revision = (v: unknown) => Number.isSafeInteger(v) && bounded(v, 0, 1_000_000_000);
const keys = (v: object, allowed: readonly string[]) => Object.keys(v).length === allowed.length && allowed.every(key => Object.hasOwn(v, key));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export function traversalCompanionsV236(save: SaveGame, includeArtIdentity = false): OpenCompanionV225[] {
  const hound = activeHoundV147(save.houndsV147);
  return [
    ...(hound ? [{ kind: 'hound' as const, id: hound.id, name: hound.name, bond: hound.bond,
      ...(includeArtIdentity && hound.catalogueId ? { catalogueId: hound.catalogueId } : {}),
      ...(houndAptitudeV147(hound.catalogueId) ? { aptitude: houndAptitudeV147(hound.catalogueId) } : {}) }] : []),
    ...(save.clanShipOperations?.recruitedNpcIds ?? []).slice(0, 2).map(id => ({ kind: 'recruit' as const, id, name: CLAN_SHIP_CREW_NAMES[id], bond: 100 })),
  ];
}

/** Capture only inputs that affect this simulation; unrelated campaign writes do not invalidate it.
 * V242 remains the compatibility default; the Garage opts into later content.
 * Rebuilding a previous departure supplies its exact optional revisions. */
export function createTraversalBaselineV236(save: SaveGame, selection: TraversalSelectionV236,
  content: { canopyEquipmentVersionV265?: 265; canopyFlightVersion?: 262 | 263 | 264; canopyCarryVersion?: 262; rulesVersion?: 2; companionMotionVersion?: 246; roadNetworkVersion?: 237; traversalMobilityVersion?: 238; instancesVersion?: 241; huntsVersion?: 242; huntContentVersion?: 243; questVersion?: 244 | 245 } = { rulesVersion: 2, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241, huntsVersion: 242 }): TraversalBaselineV236 | null {
  const { modelId, isMount } = selection;
  if (content.canopyEquipmentVersionV265 !== undefined && (content.canopyEquipmentVersionV265 !== 265 || content.canopyCarryVersion !== 262)) return null;
  const foot = modelId === OPEN_FOOT_ID_V227;
  const vehicle = save.mobilityV1?.owned.find(item => item.id === modelId);
  const mount = save.mountsV153?.mounts.find(item => item.id === modelId);
  const expeditions = save.homeworld.expeditions as Readonly<Record<string, unknown>>;
  if (content.instancesVersion === 241 && (content.roadNetworkVersion !== 237 || content.traversalMobilityVersion !== 238)) return null;
  if (content.huntsVersion === 242 && content.instancesVersion !== 241) return null;
  if (content.huntContentVersion === 243 && content.huntsVersion !== 242) return null;
  if ((content.questVersion === 244 || content.questVersion === 245) && content.huntsVersion !== 242) return null;
  if (content.traversalMobilityVersion === 238 && content.roadNetworkVersion !== 237) return null;
  if (save.mobilityV1?.active || save.mountRidesV156?.active || (foot && isMount)) return null;
  if (!foot && (!mobilityDefinition(modelId) || (isMount
    ? !mount || mount.bond < 50 || mount.injury >= 50 || save.mountsV153?.session
    : !vehicle || vehicle.condition < 25 || (vehicle.energy < 10 && !canopyPassiveTravelV263({ ...content, worldVersion: 231, modelId, isMount })) || !!save.mobilityV1?.recoveryDebt))) return null;
  return {
    ownerCreatedAt: save.createdAt, modelId, isMount,
    energy: foot ? 100 : isMount ? 100 - mount!.fatigue : vehicle!.energy,
    condition: foot ? 100 : isMount ? 100 - mount!.injury : vehicle!.condition,
    levels: clone(!foot && !isMount ? vehicle!.upgrades : emptyMobilityLevels()),
    mobilityRevision: !foot && !isMount ? save.mobilityV1!.revision : null,
    mountsRevision: isMount ? save.mountsV153!.revision : null,
    setup: {
      ...((content.canopyFlightVersion === 262 || content.canopyFlightVersion === 263 || content.canopyFlightVersion === 264) && modelId === 'canopy_glider' && !isMount
        ? { canopyFlightVersion: content.canopyFlightVersion } : {}),
      ...(content.canopyCarryVersion === 262 && modelId === 'canopy_glider' && !isMount
        ? { canopyCarryVersion: 262 as const,
          ...(content.canopyEquipmentVersionV265 === 265 ? { canopyEquipmentVersionV265: 265 as const } : {}),
          canopyCarryBackBlockedV262: content.canopyEquipmentVersionV265 === 265
            ? canopyCarryEquipmentV265(save.appearance, save.loadout.weaponIds).blocked
            : canopyCarryBackBlockedV262(save.appearance, save.loadout.weaponIds) } : {}),
      ...(content.rulesVersion === 2 ? { rulesVersion: 2 as const } : {}),
      worldVersion: 231, explorationVersion: 232,
      ...(content.companionMotionVersion === 246 ? { companionMotionVersion: 246 as const } : {}),
      ...(content.roadNetworkVersion === 237 ? { roadNetworkVersion: 237 as const } : {}),
      ...(content.traversalMobilityVersion === 238 ? { traversalMobilityVersion: 238 as const } : {}),
      ...(content.instancesVersion === 241 ? { instancesVersion: 241 as const } : {}),
      ...(content.huntsVersion === 242 ? { huntsVersion: 242 as const, huntsSetupV242: huntsSetupFromSaveV242(save) } : {}),
      ...(content.huntContentVersion === 243 ? { huntContentVersion: 243 as const, huntContentSetupV243: huntContentSetupFromSaveV243(save) } : {}),
      ...(content.questVersion === 244 ? { questVersion: 244 as const, questSetupV244: questSetupFromSaveV244(save) } : {}),
      ...(content.questVersion === 245 ? { questVersion: 245 as const, questSetupV245: questSetupFromSaveV245(save) } : {}),
      companions: clone(traversalCompanionsV236(save, content.companionMotionVersion === 246)), convoy: selection.convoy ?? null,
      expeditions: HOMEWORLD_REGION_IDS_V68.filter(id => !!expeditions[id]).sort(),
      net: save.inventory.unlockedGearIds.includes('netgun' as never), mountBond: isMount ? mount!.bond : 0,
    },
  };
}

function validBaseline(value: unknown): value is TraversalBaselineV236 {
  if (!record(value) || !keys(value, ['ownerCreatedAt', 'modelId', 'isMount', 'energy', 'condition', 'levels', 'mobilityRevision', 'mountsRevision', 'setup']) ||
      typeof value.ownerCreatedAt !== 'string' || value.ownerCreatedAt.length > 64 || !Number.isFinite(Date.parse(value.ownerCreatedAt)) ||
      typeof value.modelId !== 'string' || !(value.modelId === OPEN_FOOT_ID_V227 || mobilityDefinition(value.modelId)) ||
      typeof value.isMount !== 'boolean' || !bounded(value.energy, 0, 100) || !bounded(value.condition, 0, 100) ||
      !record(value.levels) || !keys(value.levels, ['drive', 'armor', 'cargo', 'cooling']) ||
      !Object.values(value.levels).every(n => Number.isInteger(n) && bounded(n, 0, 3)) ||
      !(value.mobilityRevision === null || revision(value.mobilityRevision)) || !(value.mountsRevision === null || revision(value.mountsRevision)) ||
      !validTravelSetupV227(value.setup)) return false;
  const setup = value.setup;
  return (setup.canopyCarryVersion !== 262 || value.modelId === 'canopy_glider' && !value.isMount) &&
    (setup.canopyFlightVersion === undefined || value.modelId === 'canopy_glider' && !value.isMount) &&
    setup.worldVersion === 231 && setup.explorationVersion === 232 &&
    setup.companions.every(c => c.id.length <= 128 && c.name.length <= 128 &&
      (c.aptitude === undefined || Object.hasOwn(HOUND_APTITUDES_V147, c.aptitude))) &&
    setup.expeditions.every(id => (HOMEWORLD_REGION_IDS_V68 as readonly string[]).includes(id));
}

export function validTraversalCheckpointV236(value: unknown): value is TraversalCheckpointV236 {
  if (!record(value)) return false;
  const allowed = ['version', 'runId', 'leaseId', 'sequence', 'savedAt', 'baseline', 'segments'];
  if (Object.hasOwn(value, 'navigationV239')) allowed.push('navigationV239');
  if (Object.hasOwn(value, 'navigationV241')) allowed.push('navigationV241');
  return keys(value, allowed) &&
    value.version === 236 && identifier(value.runId) && identifier(value.leaseId) && revision(value.sequence) &&
    typeof value.savedAt === 'string' && value.savedAt.length <= 64 && Number.isFinite(Date.parse(value.savedAt)) && validBaseline(value.baseline) &&
    Array.isArray(value.segments) && (value.segments.length === 0 || validTravelSegmentsV227(value.segments, value.baseline.setup)) &&
    (!Object.hasOwn(value, 'navigationV239') || (validTraversalNavigationIntentV239(value.navigationV239) &&
      (!value.navigationV239.target?.transportId || value.navigationV239.target.transportId === value.baseline.modelId) &&
      (!(value.navigationV239.target?.canopyPickupV265 || value.navigationV239.interrupted?.canopyPickupV265) || value.baseline.setup.canopyEquipmentVersionV265 === 265))) &&
    (!Object.hasOwn(value, 'navigationV241') || (value.baseline.setup.instancesVersion === 241 && cloneInstanceNavigationIntentV241(value.navigationV241) !== null));
}

function storageFor(storage?: TraversalStorageV236 | null): TraversalStorageV236 | null {
  if (storage !== undefined) return storage;
  try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; }
}
export function readTraversalCheckpointV236(storage?: TraversalStorageV236 | null): TraversalCheckpointReadV236 {
  const target = storageFor(storage);
  if (!target) return { checkpoint: null, observed: null, failure: 'storage-unavailable' };
  let observed: string | null;
  try { observed = target.getItem(TRAVERSAL_CHECKPOINT_KEY_V236); }
  catch { return { checkpoint: null, observed: null, failure: 'read-failed' }; }
  if (observed === null) return { checkpoint: null, observed, failure: null };
  if (new TextEncoder().encode(observed).length > TRAVERSAL_CHECKPOINT_MAX_BYTES_V236) return { checkpoint: null, observed, failure: 'invalid-record' };
  try {
    const parsed: unknown = JSON.parse(observed);
    if (record(parsed) && typeof parsed.version === 'number' && parsed.version > 236) return { checkpoint: null, observed, failure: 'protected-record' };
    return validTraversalCheckpointV236(parsed) ? { checkpoint: parsed, observed, failure: null } : { checkpoint: null, observed, failure: 'invalid-record' };
  } catch { return { checkpoint: null, observed, failure: 'invalid-record' }; }
}

export function newTraversalCheckpointV236(baseline: TraversalBaselineV236, runId: string, leaseId: string, now = new Date().toISOString()): TraversalCheckpointV236 {
  return { version: 236, runId, leaseId, sequence: 0, savedAt: now, baseline: clone(baseline), segments: [] };
}

function extendsRecordedInput(next: OpenTravelSegmentV227[], previous: OpenTravelSegmentV227[]): boolean {
  if (next.length < previous.length) return false;
  return previous.every((segment, i) => {
    const candidate = next[i];
    return segment[0] === candidate[0] && segment[1] === candidate[1] && segment[2] === candidate[2] &&
      (i === previous.length - 1 ? candidate[3] >= segment[3] : candidate[3] === segment[3]);
  });
}

/** A write must extend the last exact record. No start, stale tab or failed retry silently replaces it. */
export function writeTraversalCheckpointV236(next: TraversalCheckpointV236, expected: TraversalCheckpointV236 | null,
  storage?: TraversalStorageV236 | null): { persisted: boolean; failure: TraversalCheckpointFailureV236 | null } {
  const target = storageFor(storage);
  if (!target) return { persisted: false, failure: 'storage-unavailable' };
  if (!validTraversalCheckpointV236(next)) return { persisted: false, failure: 'invalid-record' };
  if (expected && (next.runId !== expected.runId || !same(next.baseline, expected.baseline) || next.sequence !== expected.sequence + 1 ||
      !extendsRecordedInput(next.segments, expected.segments) || (next.leaseId !== expected.leaseId &&
        (!same(next.segments, expected.segments) || !same(next.navigationV239, expected.navigationV239) || !same(next.navigationV241, expected.navigationV241)))))
    return { persisted: false, failure: 'changed-record' };
  if (!expected && (next.sequence !== 0 || next.segments.length !== 0)) return { persisted: false, failure: 'changed-record' };
  if (archiveTransferPending(target)) return { persisted: false, failure: 'protected-record' };
  const current = readTraversalCheckpointV236(target);
  if (current.failure) return { persisted: false, failure: current.failure };
  // setItem can succeed while its readback fails. A retry of that exact immutable attempt
  // confirms the stored bytes without rewriting them or accepting another lease/history.
  if (expected && same(current.checkpoint, next)) return { persisted: true, failure: null };
  if (!same(current.checkpoint, expected)) return { persisted: false, failure: 'changed-record' };
  const serialized = JSON.stringify(next);
  if (new TextEncoder().encode(serialized).length > TRAVERSAL_CHECKPOINT_MAX_BYTES_V236) return { persisted: false, failure: 'invalid-record' };
  try {
    if (archiveTransferPending(target)) return { persisted: false, failure: 'protected-record' };
    target.setItem(TRAVERSAL_CHECKPOINT_KEY_V236, serialized);
    return target.getItem(TRAVERSAL_CHECKPOINT_KEY_V236) === serialized ? { persisted: true, failure: null } : { persisted: false, failure: 'write-failed' };
  } catch { return { persisted: false, failure: 'write-failed' }; }
}

export function ownsTraversalCheckpointV236(expected: TraversalCheckpointV236, storage?: TraversalStorageV236 | null): boolean {
  const target = storageFor(storage);
  return !!target && !archiveTransferPending(target) && same(readTraversalCheckpointV236(target).checkpoint, expected);
}

/** Explicit discard and confirmed return both compare the observed bytes before removal. */
export function clearTraversalCheckpointV236(observed: string, storage?: TraversalStorageV236 | null): boolean {
  const target = storageFor(storage);
  if (!target || archiveTransferPending(target)) return false;
  try {
    if (target.getItem(TRAVERSAL_CHECKPOINT_KEY_V236) !== observed) return false;
    target.removeItem(TRAVERSAL_CHECKPOINT_KEY_V236);
    return target.getItem(TRAVERSAL_CHECKPOINT_KEY_V236) === null;
  } catch { return false; }
}

export function traversalBaselineMatchesV236(checkpoint: TraversalCheckpointV236, save: SaveGame): boolean {
  const { baseline } = checkpoint;
  const current = createTraversalBaselineV236(save, { modelId: baseline.modelId, isMount: baseline.isMount, convoy: baseline.setup.convoy ?? undefined },
    { canopyEquipmentVersionV265: baseline.setup.canopyEquipmentVersionV265, canopyFlightVersion: baseline.setup.canopyFlightVersion, canopyCarryVersion: baseline.setup.canopyCarryVersion, rulesVersion: baseline.setup.rulesVersion, companionMotionVersion: baseline.setup.companionMotionVersion, roadNetworkVersion: baseline.setup.roadNetworkVersion, traversalMobilityVersion: baseline.setup.traversalMobilityVersion, instancesVersion: baseline.setup.instancesVersion, huntsVersion: baseline.setup.huntsVersion, huntContentVersion: baseline.setup.huntContentVersion, questVersion: baseline.setup.questVersion });
  return !!current && same(current, baseline);
}

export function resumeTraversalCheckpointV236(checkpoint: TraversalCheckpointV236): TraversalResumeV236 {
  if (!validTraversalCheckpointV236(checkpoint)) throw new TypeError('Relevé de traversée invalide.');
  const { baseline } = checkpoint;
  const state = replayOpenTravelV227(baseline.modelId, baseline, baseline.setup, checkpoint.segments, baseline.levels);
  const localIntent = cloneInstanceNavigationIntentV241(checkpoint.navigationV241);
  return { runId: checkpoint.runId, setup: clone(baseline.setup), segments: clone(checkpoint.segments),
    ...(checkpoint.navigationV239 ? { navigationV239: cloneTraversalNavigationIntentV239(checkpoint.navigationV239) } : {}),
    ...(localIntent && state.instancesV241?.activeZoneId === localIntent.zoneId ? { navigationV241: localIntent } : {}), state };
}

export type TraversalSettlementUpdateV236 = Partial<Pick<SaveGame, 'homeworldWildsV229' | 'homeworldHuntsV242' | 'homeworldHuntContentV243' | 'homeworldQuestsV244' | 'homeworldQuestsV245' | 'profile' | 'houndsV147' | 'endgameV213' | 'mobilityV1' | 'mountsV153'>>;
export interface TraversalSettlementPlanV236 extends TraversalReceiptV236 { update: TraversalSettlementUpdateV236 | null }

/** Pure settlement preparation. The caller commits this entire update in one campaign transaction. */
export function planTraversalReturnV236(save: SaveGame, checkpoint: TraversalCheckpointV236): TraversalSettlementPlanV236 {
  const refuse = (line: string): TraversalSettlementPlanV236 => ({ accepted: false, lines: [line], update: null });
  if (!validTraversalCheckpointV236(checkpoint) || checkpoint.baseline.ownerCreatedAt !== save.createdAt) return refuse('Ce relevé appartient à une autre campagne ou est invalide.');
  if (save.homeworldWildsV229?.settledRuns.includes(checkpoint.runId)) return { accepted: true, lines: ['Cette traversée a déjà été consignée.'], update: null };
  if (!traversalBaselineMatchesV236(checkpoint, save)) return refuse('Le départ a changé dans la campagne. Le relevé est conservé ; aucune récompense ni usure supplémentaire n’est appliquée.');
  if (!checkpoint.segments.length) return { accepted: true, lines: [], update: null };
  const { baseline } = checkpoint;
  const end = resumeTraversalCheckpointV236(checkpoint).state;
  const update: TraversalSettlementUpdateV236 = {};
  const lines: string[] = [];
  if (baseline.modelId !== OPEN_FOOT_ID_V227) {
    if (baseline.isMount) {
      const result = actMountsV153(save, { type: 'open-ride', mountId: baseline.modelId, setup: baseline.setup, segments: checkpoint.segments,
        ownerCreatedAt: save.createdAt, expectedRevision: baseline.mountsRevision! });
      if (!result.accepted || !result.state) return refuse(result.message);
      update.mountsV153 = result.state; lines.push(result.message);
    } else {
      const result = actMobility(save, { type: 'open-travel', modelId: baseline.modelId, setup: baseline.setup, segments: checkpoint.segments,
        ownerCreatedAt: save.createdAt, expectedRevision: baseline.mobilityRevision! });
      if (!result.accepted || !result.state) return refuse(result.message);
      update.mobilityV1 = result.state; lines.push(result.message);
    }
  }
  const settled = settleWildsV229(save.homeworldWildsV229, save.createdAt, checkpoint.runId, end, { reserveCeded: !!save.clanLeaderV212?.reserveCeded });
  if (!settled) return refuse('Le règlement de cette traversée ne peut pas être confirmé.');
  update.homeworldWildsV229 = settled.state;
  update.profile = { ...save.profile, honor: save.profile.honor + settled.honorDelta };
  if (end.huntsVersion === 242 && end.huntsV242) {
    const hunts = settleHuntsV242(save.homeworldHuntsV242, save.createdAt, checkpoint.runId, end.huntsV242,
      { health: end.health, returned: huntReturnSecuredV242(end) });
    if (!hunts) return refuse('Le règlement de la grande chasse ne peut pas être confirmé.');
    update.homeworldHuntsV242 = hunts.state;
    update.profile.honor += hunts.honorDelta; update.profile.clanMarks += hunts.marksDelta;
    for (const [material, count] of Object.entries(hunts.materials))
      settled.state.materials[material] = Math.min(999, (settled.state.materials[material] ?? 0) + count);
    settled.state.trophies.push(...hunts.trophies); settled.state.honorEarned += hunts.honorDelta;
    lines.push(...hunts.lines);
  }
  if (end.huntContentVersion === 243 && end.huntContentV243) {
    const discoveries = settleHuntContentV243(save.homeworldHuntContentV243, save.createdAt, checkpoint.runId, end.huntContentV243,
      { health: end.health, returned: huntReturnSecuredV242(end) });
    if (!discoveries) return refuse('Le rapport des pistes régionales ne peut pas être confirmé.');
    update.homeworldHuntContentV243 = discoveries.state;
    update.profile.honor += discoveries.honorDelta; update.profile.clanMarks += discoveries.marksDelta;
    for (const [material, count] of Object.entries(discoveries.materials))
      settled.state.materials[material] = Math.min(999, (settled.state.materials[material] ?? 0) + count);
    settled.state.honorEarned += discoveries.honorDelta;
    lines.push(...discoveries.lines);
  }
  if (end.questVersion === 244 && end.questsV244) {
    const quests = settleQuestsV244(save.homeworldQuestsV244, save.createdAt, checkpoint.runId, end.questsV244,
      { health: end.health, returned: huntReturnSecuredV242(end) });
    if (!quests) return refuse('Les actes des récits régionaux ne peuvent pas être confirmés.');
    update.homeworldQuestsV244 = quests.state; update.profile.clanMarks += quests.marksDelta; lines.push(...quests.lines);
  }
  if (end.questVersion === 245 && end.questsV245) {
    const quests = settleQuestsV245(save.homeworldQuestsV245, save.createdAt, checkpoint.runId, end.questsV245,
      { health: end.health, returned: huntReturnSecuredV242(end), legacyCompleted: questSetupFromSaveV244(save).completed });
    if (!quests) return refuse('Les chasses et conversations régionales ne peuvent pas être confirmées.');
    update.homeworldQuestsV245 = quests.state; update.profile.clanMarks += quests.marksDelta; lines.push(...quests.lines);
  }
  let hounds = save.houndsV147 ?? undefined;
  const active = activeHoundV147(hounds);
  if (hounds && active && baseline.setup.companions.some(c => c.kind === 'hound' && c.id === active.id)) {
    const bond = gainBondV147(hounds, active.id, 'wilds-' + checkpoint.runId, settled.houndBond);
    if (bond.ok) hounds = bond.state;
    if (settled.houndWounded) { const wound = woundHoundV147(hounds, active.id, checkpoint.savedAt); if (wound.ok) hounds = wound.state; }
  }
  if (hounds && hounds !== save.houndsV147) update.houndsV147 = hounds;
  if (settled.capturedForReserve.length) {
    const endgame = save.endgameV213 ?? emptyEndgameV213(save.createdAt);
    update.endgameV213 = { ...endgame, wildReserve: [...(endgame.wildReserve ?? []), ...settled.capturedForReserve] };
  }
  return { accepted: true, lines: [...lines, ...settled.lines], update };
}
