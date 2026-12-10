import {
  getPitCombatFighterDefinition, getPitCurrentFighterDefinition, PIT_TICK_RATE, deserializePitCombat, serializePitCombat,
  type PitCombatState, type PitFighterId,
} from './pitCombat';
import {
  PIT_DLC_CATALOGUE, getPitDlcPack, getPitDlcStagePack,
  type PitDlcChallenge, type PitDlcPack,
} from './pitDlcCatalogue';
import { PIT_TRACKER_GAUNTLET_RECIPE, type PitTrackerTechniqueRecipe } from './pitCompanion';

/** This profile sidecar is intentionally independent of the canonical PIT save.
 * Installation state never filters it: removing a pack preserves its rewards. */
export const PIT_DLC_PROGRESS_STORAGE_KEY = 'yautja-long-hunt.the-pit.dlc-v1';
const MAX_RESULTS = 50_000;
const MAX_STORAGE_BYTES = 8_000_000;
export interface PitDlcProgress {
  readonly schemaVersion: 1;
  readonly ownerSaveCreatedAt: string;
  readonly completedChallengeIds: readonly string[];
  readonly unlockedCosmeticIds: readonly string[];
  readonly processedResultIds: readonly string[];
}
export type PitDlcProgressFailure = 'invalid' | 'owner-conflict' | 'unavailable';
export interface PitDlcProgressStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export interface PitDlcChallengeOptions {
  readonly resultId: string;
  readonly ownerSaveCreatedAt: string;
  readonly playerSlot: 0 | 1;
  readonly mode: 'cpu' | 'local' | 'arcade' | 'circuit' | 'descent' | 'training' | 'replay';
  readonly installedPackIds: readonly string[];
}
export interface PitDlcChallengeSession {
  readonly resultId: string;
  readonly ownerSaveCreatedAt: string;
  readonly packId: string;
  readonly arenaId: string;
  readonly stageJourneyId: string | undefined;
  readonly trackerTechnique: PitTrackerTechniqueRecipe | undefined;
  readonly playerSlot: 0 | 1;
  readonly fighterIds: readonly [PitFighterId, PitFighterId];
  readonly valid: boolean;
  readonly lastFrame: number;
  readonly lastRound: number;
  readonly lastPhase: PitCombatState['phase'];
  readonly lastPlayerHealth: number;
  readonly activeFrames: number;
  readonly damageTaken: number;
  readonly techniqueHits: number;
  readonly throws: number;
  readonly parries: number;
  readonly matchWinnerId: PitFighterId | null;
}
export interface PitDlcChallengeCompletion {
  readonly accepted: boolean;
  readonly progress: PitDlcProgress;
  readonly unlockedChallengeIds: readonly string[];
  readonly unlockedCosmeticIds: readonly string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function validOwner(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 128 && Number.isFinite(Date.parse(value));
}
function validResultId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9:._-]{0,127}$/.test(value);
}
function uniqueStrings(value: unknown, max: number): value is string[] {
  return Array.isArray(value) && value.length <= max && value.every(item => typeof item === 'string')
    && new Set(value).size === value.length;
}
export function pitDlcProgressStorageKey(ownerSaveCreatedAt: string): string {
  if (!validOwner(ownerSaveCreatedAt)) throw new Error('Invalid THE PIT DLC profile identity.');
  return `${PIT_DLC_PROGRESS_STORAGE_KEY}.${encodeURIComponent(ownerSaveCreatedAt)}`;
}
export function createPitDlcProgress(ownerSaveCreatedAt: string): PitDlcProgress {
  pitDlcProgressStorageKey(ownerSaveCreatedAt);
  return { schemaVersion: 1, ownerSaveCreatedAt, completedChallengeIds: [], unlockedCosmeticIds: [], processedResultIds: [] };
}
export function validatePitDlcProgress(value: unknown, expectedOwner?: string): PitDlcProgress | null {
  if (!isRecord(value) || Object.keys(value).length !== 5 || value.schemaVersion !== 1
    || !validOwner(value.ownerSaveCreatedAt) || (expectedOwner !== undefined && value.ownerSaveCreatedAt !== expectedOwner)) return null;
  const challenges = PIT_DLC_CATALOGUE.packs.flatMap(pack => pack.challenges);
  if (!uniqueStrings(value.completedChallengeIds, challenges.length)
    || !uniqueStrings(value.unlockedCosmeticIds, challenges.length)
    || !uniqueStrings(value.processedResultIds, MAX_RESULTS)
    || !value.processedResultIds.every(validResultId)) return null;
  const completed = value.completedChallengeIds;
  if (completed.some(id => !challenges.some(challenge => challenge.id === id))) return null;
  const expectedRewards = new Set(challenges.filter(challenge => completed.includes(challenge.id)).map(challenge => challenge.cosmeticReward));
  if (value.unlockedCosmeticIds.length !== expectedRewards.size
    || value.unlockedCosmeticIds.some(id => !expectedRewards.has(id))
    || (completed.length > 0 && value.processedResultIds.length === 0)) return null;
  return {
    schemaVersion: 1, ownerSaveCreatedAt: value.ownerSaveCreatedAt,
    completedChallengeIds: [...completed], unlockedCosmeticIds: [...value.unlockedCosmeticIds],
    processedResultIds: [...value.processedResultIds],
  };
}
function defaultStorage(): PitDlcProgressStorage | null {
  try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; }
}
export function loadPitDlcProgress(ownerSaveCreatedAt: string, storage?: PitDlcProgressStorage): {
  progress: PitDlcProgress | null; failure: PitDlcProgressFailure | null;
} {
  if (!validOwner(ownerSaveCreatedAt)) return { progress: null, failure: 'invalid' };
  const target = storage ?? defaultStorage();
  if (!target) return { progress: null, failure: 'unavailable' };
  try {
    const serialized = target.getItem(pitDlcProgressStorageKey(ownerSaveCreatedAt));
    if (serialized === null) return { progress: createPitDlcProgress(ownerSaveCreatedAt), failure: null };
    if (serialized.length > MAX_STORAGE_BYTES) return { progress: null, failure: 'invalid' };
    let candidate: unknown;
    try { candidate = JSON.parse(serialized); } catch { return { progress: null, failure: 'invalid' }; }
    if (isRecord(candidate) && validOwner(candidate.ownerSaveCreatedAt) && candidate.ownerSaveCreatedAt !== ownerSaveCreatedAt) {
      return { progress: null, failure: 'owner-conflict' };
    }
    const progress = validatePitDlcProgress(candidate, ownerSaveCreatedAt);
    return { progress, failure: progress ? null : 'invalid' };
  } catch { return { progress: null, failure: 'unavailable' }; }
}
export function savePitDlcProgress(progress: PitDlcProgress, storage?: PitDlcProgressStorage): boolean {
  const canonical = validatePitDlcProgress(progress);
  const target = storage ?? defaultStorage();
  if (!canonical || !target) return false;
  try {
    // Merge monotonic unlocks when two windows settle different completed duels.
    // A damaged or foreign sidecar is preserved for recovery, never overwritten.
    const loaded = loadPitDlcProgress(canonical.ownerSaveCreatedAt, target);
    if (!loaded.progress || loaded.failure) return false;
    const previous = loaded.progress;
    const merged = validatePitDlcProgress({
      ...canonical,
      completedChallengeIds: [...new Set([...previous.completedChallengeIds, ...canonical.completedChallengeIds])],
      unlockedCosmeticIds: [...new Set([...previous.unlockedCosmeticIds, ...canonical.unlockedCosmeticIds])],
      processedResultIds: [...new Set([...previous.processedResultIds, ...canonical.processedResultIds])],
    });
    if (!merged) return false;
    const serialized = JSON.stringify(merged);
    if (serialized.length > MAX_STORAGE_BYTES) return false;
    const key = pitDlcProgressStorageKey(merged.ownerSaveCreatedAt);
    target.setItem(key, serialized);
    return target.getItem(key) === serialized;
  } catch { return false; }
}

/** Call once for a fresh live match. A boss is the opponent, never the player.
 * Local two-player, training, replay and resumed mid-match states cannot earn. */
export function createPitDlcChallengeSession(state: PitCombatState, options: PitDlcChallengeOptions): PitDlcChallengeSession | null {
  if (!validOwner(options.ownerSaveCreatedAt) || !validResultId(options.resultId)
    || !['cpu', 'arcade', 'circuit', 'descent'].includes(options.mode)
    || state.rules.mode !== 'match' || state.frame !== 0 || state.phase !== 'round'
    || (options.playerSlot !== 0 && options.playerSlot !== 1)) return null;
  const pack = getPitDlcStagePack(state.arenaId);
  const available = (owner: PitDlcPack) => options.installedPackIds.includes(owner.id);
  if (!pack || !available(pack)) return null;
  const player = state.fighters[options.playerSlot];
  const opponent = state.fighters[options.playerSlot === 0 ? 1 : 0];
  if (getPitDlcPack(player.definitionId)?.role === 'boss'
    || (pack.role === 'fighter' ? player.definitionId !== pack.fighterId : opponent.definitionId !== pack.fighterId)
    || state.fighters.some(fighter => {
      const ownerPack = getPitDlcPack(fighter.definitionId);
      return !!ownerPack && !available(ownerPack);
    })) return null;
  return {
    resultId: options.resultId, ownerSaveCreatedAt: options.ownerSaveCreatedAt,
    packId: pack.id, arenaId: state.arenaId, stageJourneyId: state.rules.stageJourney,
    trackerTechnique: state.rules.trackerTechnique,
    playerSlot: options.playerSlot, fighterIds: [state.fighters[0].definitionId, state.fighters[1].definitionId],
    valid: true, lastFrame: state.frame, lastRound: state.round, lastPhase: state.phase,
    lastPlayerHealth: player.health, activeFrames: 0,
    damageTaken: Math.max(0, getPitCombatFighterDefinition(player).maxHealth - player.health),
    techniqueHits: 0, throws: 0, parries: 0, matchWinnerId: null,
  };
}

/** Feed every authoritative tick, including the terminal tick, inside the fixed
 * step loop. Repeated renders of one tick are harmless. A skipped tick cancels
 * eligibility instead of inventing missing damage or technique evidence. */
export function recordPitDlcChallengeFrame(session: PitDlcChallengeSession | null, state: PitCombatState): PitDlcChallengeSession | null {
  if (!session || !session.valid) return session;
  if (state.frame === session.lastFrame) return session;
  if (state.frame !== session.lastFrame + 1 || state.rules.mode !== 'match'
    || state.arenaId !== session.arenaId || state.rules.stageJourney !== session.stageJourneyId
    || state.rules.trackerTechnique !== session.trackerTechnique
    || state.fighters.some(fighter => fighter.trackerTechnique !== (fighter.definitionId === 'tracker' ? session.trackerTechnique : undefined))
    || state.fighters.some((fighter, slot) => fighter.definitionId !== session.fighterIds[slot])
    || session.lastPhase === 'match-over') return { ...session, valid: false };
  const player = state.fighters[session.playerSlot];
  let techniqueHits = session.techniqueHits, throws = session.throws, parries = session.parries;
  let matchWinnerId = session.matchWinnerId;
  for (const event of state.events) {
    if (event.frame !== state.frame) continue;
    if (event.type === 'match-end') matchWinnerId = event.winnerId;
    if (event.type !== 'hit' || event.attackerId !== player.definitionId || event.damage <= 0) continue;
    if (event.attack === 'throw') throws += 1;
    if (event.attack === 'technique') {
      techniqueHits += 1;
      // Counter-triggered techniques are the engine's confirmed parries. Blocks,
      // throw techs, activations and generic techniques are deliberately excluded.
      if (getPitCombatFighterDefinition(player).technique.trigger === 'counter') parries += 1;
    }
  }
  return {
    ...session, lastFrame: state.frame, lastRound: state.round, lastPhase: state.phase,
    lastPlayerHealth: player.health,
    activeFrames: session.activeFrames + (session.lastPhase === 'round' ? 1 : 0),
    damageTaken: session.damageTaken + (state.round === session.lastRound ? Math.max(0, session.lastPlayerHealth - player.health) : 0),
    techniqueHits, throws, parries, matchWinnerId,
  };
}
function satisfiesChallenge(challenge: PitDlcChallenge, session: PitDlcChallengeSession, state: PitCombatState): boolean {
  if (!Number.isFinite(challenge.target) || challenge.target <= 0) return false;
  switch (challenge.kind) {
    case 'victory': return challenge.target <= 1;
    case 'perfect': return session.damageTaken === 0 && state.fighters[session.playerSlot === 0 ? 1 : 0].roundsWon === 0;
    case 'time-limit': return session.activeFrames > 0 && session.activeFrames <= challenge.target * PIT_TICK_RATE;
    case 'technique-hits': return session.techniqueHits >= challenge.target;
    case 'throws': return session.throws >= challenge.target;
    case 'parries': return session.parries >= challenge.target;
    default: return false;
  }
}
/** Restore only the source technique required by this particular archived objective.
 * The launcher still checks the pack installation and the active save owner. */
export function getPitDlcChallengeCombatOptions(challenge: PitDlcChallenge, playerId: PitFighterId): { trackerTechnique?: PitTrackerTechniqueRecipe } {
  return playerId === 'tracker' && challenge.id === 'tracker-challenge-2' && challenge.kind === 'parries'
    ? { trackerTechnique: PIT_TRACKER_GAUNTLET_RECIPE } : {};
}

/** An archived objective is available only when its required action is playable. */
export function getPitDlcChallengeAvailability(challenge: PitDlcChallenge, playerId: PitFighterId): { available: boolean; reason?: string } {
  const technique = getPitCurrentFighterDefinition(playerId, undefined, getPitDlcChallengeCombatOptions(challenge, playerId).trackerTechnique).technique;
  if (challenge.kind === 'parries' && technique.trigger !== 'counter') return {
    available: false, reason: 'Ce défi demande un contre de technique absent du jeu de coups actuel de ce combattant.',
  };
  if (challenge.kind === 'technique-hits' && technique.contactEffect === 'mark') return {
    available: false, reason: 'Ce défi demande des touches de technique causant des dégâts ; le marquage seul ne suffit pas.',
  };
  return { available: true };
}
export function finishPitDlcChallenges(session: PitDlcChallengeSession | null, finalState: PitCombatState, progress: PitDlcProgress): PitDlcChallengeCompletion {
  const rejected = (): PitDlcChallengeCompletion => ({ accepted: false, progress, unlockedChallengeIds: [], unlockedCosmeticIds: [] });
  const tracked = recordPitDlcChallengeFrame(session, finalState);
  const canonical = validatePitDlcProgress(progress, tracked?.ownerSaveCreatedAt);
  if (!tracked || !tracked.valid || !canonical || tracked.lastFrame !== finalState.frame
    || finalState.phase !== 'match-over' || tracked.lastPhase !== 'match-over'
    || tracked.matchWinnerId !== finalState.matchWinnerId || !tracked.matchWinnerId
    || canonical.processedResultIds.includes(tracked.resultId) || canonical.processedResultIds.length >= MAX_RESULTS) return rejected();
  try { deserializePitCombat(serializePitCombat(finalState)); } catch { return rejected(); }
  const pack = getPitDlcPack(tracked.packId);
  if (!pack) return rejected();
  const victory = finalState.matchWinnerId === tracked.fighterIds[tracked.playerSlot];
  const completed = victory ? pack.challenges.filter(challenge =>
    !canonical.completedChallengeIds.includes(challenge.id) && satisfiesChallenge(challenge, tracked, finalState)) : [];
  const unlockedChallengeIds = completed.map(challenge => challenge.id);
  const unlockedCosmeticIds = [...new Set(completed.map(challenge => challenge.cosmeticReward))]
    .filter(id => !canonical.unlockedCosmeticIds.includes(id));
  const next = validatePitDlcProgress({
    ...canonical,
    completedChallengeIds: [...canonical.completedChallengeIds, ...unlockedChallengeIds],
    unlockedCosmeticIds: [...canonical.unlockedCosmeticIds, ...unlockedCosmeticIds],
    processedResultIds: [...canonical.processedResultIds, tracked.resultId],
  });
  return next ? { accepted: true, progress: next, unlockedChallengeIds, unlockedCosmeticIds } : rejected();
}
export function getPitDlcPackChallengeProgress(packId: string, progress: PitDlcProgress | null): readonly (PitDlcChallenge & { completed: boolean; cosmeticUnlocked: boolean })[] {
  const pack = getPitDlcPack(packId);
  const canonical = progress ? validatePitDlcProgress(progress) : null;
  return pack?.challenges.map(challenge => ({
    ...challenge, completed: canonical?.completedChallengeIds.includes(challenge.id) ?? false,
    cosmeticUnlocked: canonical?.unlockedCosmeticIds.includes(challenge.cosmeticReward) ?? false,
  })) ?? [];
}
