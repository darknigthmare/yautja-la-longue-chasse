import type { MissionId } from '../types';
import { HUNT_HONOR_CODE } from '../data';
import { isDefenselessHumanV1, type HuntCodeTargetV1 } from './huntCodeV1';
import type { HuntInsertionState } from './huntInsertion';
import { expeditionMemberIds, expeditionMember as nativeMember, type ExpeditionMemberId } from './planetInsertion';
import { calculateLineOfSightOcclusion } from './huntSystems';
import type { WorldBlueprint, WorldRect } from './worldBlueprints';
import { APPRENTICE_TRIAL_FAMILIES_V5, apprenticeTrialMissionV5, apprenticeTrialProfileV5,
  isApprenticeTrialIdV5, type ApprenticeTrialIdV5 } from './apprenticeTrialProfilesV5';

export interface ApprenticeTrialIntentV5 {
  version: 1; ownerCreatedAt: string; id: ApprenticeTrialIdV5; missionId: MissionId;
  acceptedRevision: number; runId: string; encounterRun: number; witnessId: ExpeditionMemberId;
}
export interface ApprenticeTrialOpponentV5 {
  enemyId: string; archetype: string; kind: string; maxHealth: number;
  firstSeenAt: number; firstStrikeAt: number | null; lastStrikeAt: number | null;
  strikes: number; damage: number; lethalAt: number | null; witnessedAt: number | null;
  approachDistance: number; holdSeconds: number; holdContinuous: number;
  observeSeconds: number; observeContinuous: number; observedBeforeStrike: number;
  regroupDistance: number; regrouped: boolean;
}
export interface ApprenticeTrialNativeV5 {
  version: 1; nativeRunId: string; intent: ApprenticeTrialIntentV5; lastAt: number | null;
  lastBody: { x: number; y: number } | null; opponents: ApprenticeTrialOpponentV5[];
}
export interface ApprenticeTrialEvidenceV5 {
  version: 1; intent: ApprenticeTrialIntentV5; opponent: ApprenticeTrialOpponentV5; completedAtSeconds: number;
}
export interface ApprenticeTrialEnemyV5 extends WorldRect, HuntCodeTargetV1 {
  id: string; health: number; maxHealth: number; alive: boolean; active: boolean;
  authoredActorIdV1?: string; riteClaimantV18?: ExpeditionMemberId; riteDefeatedAt?: number;
}
type Insertion = Pick<HuntInsertionState, 'runId' | 'plan' | 'companions'>;
export interface ApprenticeTrialFrameV5 {
  elapsed: number; delta: number; player: WorldRect; enemies: readonly ApprenticeTrialEnemyV5[];
  world: WorldBlueprint; covers?: readonly WorldRect[];
}
export interface ApprenticeTrialStrikeV5 {
  elapsed: number; attackerId: string; source: string; enemy: ApprenticeTrialEnemyV5;
  healthBefore: number; healthAfter: number; world: WorldBlueprint; covers?: readonly WorldRect[];
}
const MAX_OPPONENTS = 64;
const MAX_SECONDS = 1_000_000;
const object = (raw: unknown): raw is Record<string, unknown> => !!raw && typeof raw === 'object' && !Array.isArray(raw);
const exact = (raw: Record<string, unknown>, keys: readonly string[]) => Object.keys(raw).length === keys.length && keys.every(key => Object.hasOwn(raw, key));
const finite = (raw: unknown, max = MAX_SECONDS): raw is number => typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw <= max;
const integer = (raw: unknown, max = Number.MAX_SAFE_INTEGER): raw is number => finite(raw, max) && Number.isSafeInteger(raw);
const text = (raw: unknown): raw is string => typeof raw === 'string' && raw.length > 0 && raw.length <= 160 && !/[\x00-\x1f\x7f]/.test(raw);
const centre = (body: WorldRect) => ({ x: body.x + body.width / 2, y: body.y + body.height / 2 });
const separation = (a: WorldRect, b: WorldRect) => Math.hypot(centre(a).x - centre(b).x, centre(a).y - centre(b).y);
const eligible = (enemy: ApprenticeTrialEnemyV5) => !enemy.boss && !enemy.authoredActorIdV1 &&
  !isDefenselessHumanV1(enemy, HUNT_HONOR_CODE) && finite(enemy.maxHealth, 100_000) && enemy.maxHealth > 0;
function sees(body: WorldRect, enemy: WorldRect, world: WorldBlueprint, covers: readonly WorldRect[] = world.covers) {
  if (separation(body, enemy) > 650) return false;
  const occluders = [...world.platforms.filter(platform => platform.collision === 'solid'), ...covers]
    .map(rect => ({ ...rect, protection: 1 }));
  return calculateLineOfSightOcclusion(centre(body), centre(enemy), occluders) < .7;
}
/** Read-only projection for field guidance. Use the same eligibility, distance
 * and occlusion as the personal trial; an enemy list is not a perception. */
export function apprenticeTrialCanObserveV5(body: WorldRect, enemy: ApprenticeTrialEnemyV5,
  world: WorldBlueprint, covers?: readonly WorldRect[]): boolean {
  return eligible(enemy) && sees(body, enemy, world, covers);
}
function actors(state: ApprenticeTrialNativeV5, insertion: Insertion) {
  if (state.nativeRunId !== insertion.runId || insertion.plan.team !== 'triad') return null;
  const ids = expeditionMemberIds(insertion.plan);
  if (!ids.includes(state.intent.id) || !ids.includes(state.intent.witnessId) || state.intent.id === state.intent.witnessId) return null;
  const member = insertion.companions.find(body => body.id === state.intent.id);
  const witness = insertion.companions.find(body => body.id === state.intent.witnessId);
  return member && witness ? { member, witness } : null;
}
function opponent(state: ApprenticeTrialNativeV5, enemy: ApprenticeTrialEnemyV5, elapsed: number) {
  const prior = state.opponents.find(row => row.enemyId === enemy.id);
  if (prior) return prior.archetype === enemy.archetype && prior.kind === enemy.kind && prior.maxHealth === enemy.maxHealth ? prior : null;
  if (state.opponents.length >= MAX_OPPONENTS) return null;
  const created: ApprenticeTrialOpponentV5 = { enemyId: enemy.id, archetype: enemy.archetype, kind: enemy.kind, maxHealth: enemy.maxHealth,
    firstSeenAt: elapsed, firstStrikeAt: null, lastStrikeAt: null, strikes: 0, damage: 0, lethalAt: null, witnessedAt: null,
    approachDistance: 0, holdSeconds: 0, holdContinuous: 0, observeSeconds: 0, observeContinuous: 0,
    observedBeforeStrike: 0, regroupDistance: 0, regrouped: false };
  state.opponents.push(created); return created;
}
export function inspectApprenticeTrialIntentV5(raw: unknown): ApprenticeTrialIntentV5 | null {
  if (!object(raw) || !exact(raw, ['version', 'ownerCreatedAt', 'id', 'missionId', 'acceptedRevision', 'runId', 'encounterRun', 'witnessId']) ||
      raw.version !== 1 || !text(raw.ownerCreatedAt) || !Number.isFinite(Date.parse(raw.ownerCreatedAt)) || !isApprenticeTrialIdV5(raw.id) ||
      raw.missionId !== apprenticeTrialMissionV5(raw.id) || !integer(raw.acceptedRevision) || raw.acceptedRevision < 1 ||
      !text(raw.runId) || !integer(raw.encounterRun) || !text(raw.witnessId) || raw.witnessId === raw.id) return null;
  // The actual selected pair is validated at creation/restoration. A witness
  // identity must nevertheless be a native expedition identity, never prose.
  const witness = raw.witnessId;
  if (!isNativeWitness(witness)) return null;
  return { version: 1, ownerCreatedAt: raw.ownerCreatedAt, id: raw.id, missionId: apprenticeTrialMissionV5(raw.id),
    acceptedRevision: raw.acceptedRevision, runId: raw.runId, encounterRun: raw.encounterRun, witnessId: witness };
}
function isNativeWitness(id: string): id is ExpeditionMemberId { return !!nativeMember(id); }

export function createApprenticeTrialNativeV5(intent: ApprenticeTrialIntentV5, insertion: Insertion): ApprenticeTrialNativeV5 | null {
  const checked = inspectApprenticeTrialIntentV5(intent);
  if (!checked) return null;
  const state: ApprenticeTrialNativeV5 = { version: 1, nativeRunId: insertion.runId, intent: checked, lastAt: null, lastBody: null, opponents: [] };
  return actors(state, insertion) ? state : null;
}
export function cloneApprenticeTrialNativeV5(state: ApprenticeTrialNativeV5): ApprenticeTrialNativeV5 {
  return { ...state, intent: { ...state.intent }, lastBody: state.lastBody ? { ...state.lastBody } : null,
    opponents: state.opponents.map(row => ({ ...row })) };
}
/** An accepted personal hunt may continue its own already engaged quarry.
 * It grants no escort-wide aggression, target teleport or attack through
 * cover; native movement and the ordinary strike envelope still apply. */
export function apprenticeTrialMayPursueV5(state: ApprenticeTrialNativeV5 | undefined, memberId: string,
  enemy: Pick<ApprenticeTrialEnemyV5, 'id' | 'alive' | 'active' | 'boss'> &
    Partial<Pick<ApprenticeTrialEnemyV5, 'archetype' | 'kind' | 'health' | 'maxHealth' | 'authoredActorIdV1' | 'disarmed' | 'surrendered'>>): boolean {
  if (!state || state.intent.id !== memberId || !enemy.alive || !enemy.active || enemy.boss || enemy.authoredActorIdV1 ||
      typeof enemy.kind !== 'string' || typeof enemy.archetype !== 'string' || typeof enemy.health !== 'number' || enemy.health <= 0 ||
      isDefenselessHumanV1({ kind: enemy.kind, archetype: enemy.archetype, boss: enemy.boss,
        disarmed: enemy.disarmed, surrendered: enemy.surrendered }, HUNT_HONOR_CODE)) return false;
  return state.opponents.some(row => row.enemyId === enemy.id && row.archetype === enemy.archetype && row.kind === enemy.kind &&
    row.maxHealth === enemy.maxHealth && row.strikes > 0 && row.lethalAt === null);
}

/** Called after actual companion movement. Only elapsed simulation frames
 * count; a resume gap, duplicate timestamp or displaced body gives no credit. */
export function stepApprenticeTrialNativeV5(state: ApprenticeTrialNativeV5 | undefined, insertion: Insertion, frame: ApprenticeTrialFrameV5): void {
  if (!state || frame.world.missionId !== state.intent.missionId || !finite(frame.elapsed) || !finite(frame.delta, .11) || frame.delta <= 0) return;
  const pair = actors(state, insertion); if (!pair) return;
  if (state.lastAt !== null && frame.elapsed <= state.lastAt) return;
  const body = pair.member, position = centre(body);
  const gap = state.lastAt === null ? 0 : frame.elapsed - state.lastAt;
  const dx = state.lastBody ? position.x - state.lastBody.x : 0;
  const dy = state.lastBody ? position.y - state.lastBody.y : 0;
  const continuous = gap > 0 && gap <= .15 && Math.abs(dx) <= 400 * gap + 2 && Math.abs(dy) <= 1_400 * gap + 2;
  const dt = continuous ? Math.min(frame.delta, gap) : 0;
  state.lastAt = frame.elapsed; state.lastBody = position;
  for (const enemy of frame.enemies) {
    if (!eligible(enemy)) continue;
    const visible = body.status === 'active' && body.health > 0 && enemy.active && enemy.alive && sees(body, enemy, frame.world, frame.covers);
    const row = state.opponents.find(row => row.enemyId === enemy.id) ?? (visible ? opponent(state, enemy, frame.elapsed) : null);
    if (!row) continue;
    if (visible && dt) {
      row.observeContinuous = Math.min(20, row.observeContinuous + dt);
      row.observeSeconds = Math.max(row.observeSeconds, row.observeContinuous);
      if (row.firstStrikeAt === null) row.observedBeforeStrike = row.observeSeconds;
      const toward = dx * Math.sign(centre(enemy).x - position.x);
      if (toward > 0 && row.lethalAt === null) row.approachDistance = Math.min(10_000, row.approachDistance + toward);
      const holding = ['hold', 'guard'].includes(body.order) && separation(body, enemy) <= 420;
      row.holdContinuous = holding ? Math.min(20, row.holdContinuous + dt) : 0;
      row.holdSeconds = Math.max(row.holdSeconds, row.holdContinuous);
    } else { row.observeContinuous = 0; row.holdContinuous = 0; }
    if (row.lethalAt !== null && body.status === 'active' && body.health > 0 && body.order === 'regroup' && dt) {
      const toward = dx * Math.sign(centre(frame.player).x - position.x);
      if (toward > 0) row.regroupDistance = Math.min(10_000, row.regroupDistance + toward);
      if (row.regroupDistance >= 160 && separation(body, frame.player) <= 120) row.regrouped = true;
    }
  }
}

/** Called only after damageEnemy has applied health loss. The source must be
 * this body's melee, not a group score, a player hit or a borrowed kill label. */
export function recordApprenticeTrialStrikeV5(state: ApprenticeTrialNativeV5 | undefined, insertion: Insertion, strike: ApprenticeTrialStrikeV5): void {
  if (!state || strike.attackerId !== state.intent.id || strike.source !== 'melee' || !finite(strike.elapsed) ||
      strike.world.missionId !== state.intent.missionId || !eligible(strike.enemy) || !strike.enemy.active ||
      !finite(strike.healthBefore, strike.enemy.maxHealth) || !finite(strike.healthAfter, strike.enemy.maxHealth) ||
      strike.healthBefore <= strike.healthAfter || strike.healthBefore <= 0) return;
  const pair = actors(state, insertion);
  if (!pair || pair.member.status !== 'active' || pair.member.health <= 0 || !sees(pair.member, strike.enemy, strike.world, strike.covers)) return;
  const row = opponent(state, strike.enemy, strike.elapsed);
  if (!row || row.lethalAt !== null || row.lastStrikeAt !== null && row.lastStrikeAt >= strike.elapsed) return;
  row.firstStrikeAt ??= strike.elapsed; row.lastStrikeAt = strike.elapsed;
  row.strikes++; row.damage = Math.min(row.maxHealth, row.damage + strike.healthBefore - strike.healthAfter);
  if (strike.healthAfter === 0) {
    row.lethalAt = strike.elapsed;
    if (pair.witness.status === 'active' && pair.witness.health > 0 && sees(pair.witness, strike.enemy, strike.world, strike.covers)) row.witnessedAt = strike.elapsed;
  }
}
function measurement(id: ApprenticeTrialIdV5, row: ApprenticeTrialOpponentV5) {
  const family = apprenticeTrialProfileV5(id)!.family;
  return family === 'approach' ? row.approachDistance : family === 'hold' ? row.holdSeconds
    : family === 'observe' ? row.observedBeforeStrike : row.regroupDistance;
}
function accomplished(id: ApprenticeTrialIdV5, row: ApprenticeTrialOpponentV5) {
  const family = apprenticeTrialProfileV5(id)!.family;
  return row.strikes >= 2 && row.damage >= row.maxHealth / 2 && row.lethalAt !== null && row.witnessedAt === row.lethalAt &&
    measurement(id, row) + 1e-8 >= APPRENTICE_TRIAL_FAMILIES_V5[family].target && (family !== 'regroup' || row.regrouped);
}
function inspectOpponent(raw: unknown): ApprenticeTrialOpponentV5 | null {
  const keys = ['enemyId', 'archetype', 'kind', 'maxHealth', 'firstSeenAt', 'firstStrikeAt', 'lastStrikeAt', 'strikes', 'damage',
    'lethalAt', 'witnessedAt', 'approachDistance', 'holdSeconds', 'holdContinuous', 'observeSeconds', 'observeContinuous',
    'observedBeforeStrike', 'regroupDistance', 'regrouped'];
  if (!object(raw) || !exact(raw, keys) || !text(raw.enemyId) || !text(raw.archetype) || !text(raw.kind) ||
      !finite(raw.maxHealth, 100_000) || raw.maxHealth <= 0 || !finite(raw.firstSeenAt) || !integer(raw.strikes, 10_000) ||
      !finite(raw.damage, raw.maxHealth) || typeof raw.regrouped !== 'boolean') return null;
  for (const key of ['firstStrikeAt', 'lastStrikeAt', 'lethalAt', 'witnessedAt'])
    if (raw[key] !== null && (!finite(raw[key]) || Number(raw[key]) < raw.firstSeenAt)) return null;
  for (const key of ['approachDistance', 'regroupDistance']) if (!finite(raw[key], 10_000)) return null;
  for (const key of ['holdSeconds', 'holdContinuous', 'observeSeconds', 'observeContinuous', 'observedBeforeStrike']) if (!finite(raw[key], 20)) return null;
  const row = raw as unknown as ApprenticeTrialOpponentV5;
  if ((row.strikes === 0) !== (row.firstStrikeAt === null) || (row.strikes === 0) !== (row.lastStrikeAt === null) ||
      row.strikes === 0 && row.damage !== 0 || row.firstStrikeAt !== null && row.lastStrikeAt! < row.firstStrikeAt ||
      row.lethalAt !== null && (row.lethalAt !== row.lastStrikeAt || row.damage <= 0) ||
      row.witnessedAt !== null && row.witnessedAt !== row.lethalAt || row.regrouped && (row.regroupDistance < 160 || row.lethalAt === null) ||
      row.holdContinuous > row.holdSeconds || row.observeContinuous > row.observeSeconds || row.observedBeforeStrike > row.observeSeconds) return null;
  if (isDefenselessHumanV1({ kind: row.kind, archetype: row.archetype, boss: false }, HUNT_HONOR_CODE)) return null;
  return { ...row };
}
export function inspectApprenticeTrialEvidenceV5(raw: unknown): ApprenticeTrialEvidenceV5 | null {
  if (!object(raw) || !exact(raw, ['version', 'intent', 'opponent', 'completedAtSeconds']) || raw.version !== 1 || !finite(raw.completedAtSeconds)) return null;
  const intent = inspectApprenticeTrialIntentV5(raw.intent), row = inspectOpponent(raw.opponent);
  if (!intent || !row || !accomplished(intent.id, row) || row.lethalAt === null || raw.completedAtSeconds < row.lethalAt) return null;
  return { version: 1, intent, opponent: row, completedAtSeconds: raw.completedAtSeconds };
}
export function restoreApprenticeTrialNativeV5(raw: unknown, insertion: Insertion, world: WorldBlueprint): ApprenticeTrialNativeV5 | null {
  if (!object(raw) || !exact(raw, ['version', 'nativeRunId', 'intent', 'lastAt', 'lastBody', 'opponents']) || raw.version !== 1 ||
      !text(raw.nativeRunId) || raw.nativeRunId !== insertion.runId ||
      raw.lastAt !== null && !finite(raw.lastAt) || !Array.isArray(raw.opponents) || raw.opponents.length > MAX_OPPONENTS) return null;
  const intent = inspectApprenticeTrialIntentV5(raw.intent);
  if (!intent || intent.missionId !== world.missionId) return null;
  let lastBody: ApprenticeTrialNativeV5['lastBody'] = null;
  if (raw.lastBody !== null) {
    if (!object(raw.lastBody) || !exact(raw.lastBody, ['x', 'y']) ||
      typeof raw.lastBody.x !== 'number' || typeof raw.lastBody.y !== 'number' || !Number.isFinite(raw.lastBody.x) || !Number.isFinite(raw.lastBody.y) ||
      raw.lastBody.x < 0 || raw.lastBody.x > world.width || raw.lastBody.y < (world.minY ?? 0) - 400 || raw.lastBody.y > world.floorY) return null;
    lastBody = { x: raw.lastBody.x, y: raw.lastBody.y };
  }
  if ((raw.lastAt === null) !== (raw.lastBody === null)) return null;
  const opponents: ApprenticeTrialOpponentV5[] = [];
  for (const entry of raw.opponents) {
    const row = inspectOpponent(entry);
    if (!row || opponents.some(prior => prior.enemyId === row.enemyId) || raw.lastAt !== null &&
        Math.max(row.firstSeenAt, row.lastStrikeAt ?? 0, row.witnessedAt ?? 0) > Number(raw.lastAt) + .11) return null;
    opponents.push(row);
  }
  const state: ApprenticeTrialNativeV5 = { version: 1, nativeRunId: raw.nativeRunId, intent, lastAt: raw.lastAt as number | null,
    lastBody, opponents };
  return actors(state, insertion) ? state : null;
}
/** Cross-check the pre-existing native claimant journal before granting a
 * receipt. A changed counter cannot create an enemy death owned by this body. */
export function apprenticeTrialMatchesEnemiesV5(state: ApprenticeTrialNativeV5, enemies: readonly ApprenticeTrialEnemyV5[]): boolean {
  return state.opponents.every(row => {
    const enemy = enemies.find(enemy => enemy.id === row.enemyId);
    return !!enemy && eligible(enemy) && enemy.archetype === row.archetype && enemy.kind === row.kind && enemy.maxHealth === row.maxHealth &&
      (row.lethalAt === null || !enemy.alive && enemy.health === 0 && enemy.riteClaimantV18 === state.intent.id && enemy.riteDefeatedAt === row.lethalAt);
  });
}
export function apprenticeTrialEvidenceV5(state: ApprenticeTrialNativeV5 | undefined, enemies: readonly ApprenticeTrialEnemyV5[]): ApprenticeTrialEvidenceV5 | null {
  if (!state || state.lastAt === null || !apprenticeTrialMatchesEnemiesV5(state, enemies)) return null;
  const row = state.opponents.find(row => accomplished(state.intent.id, row));
  return row ? inspectApprenticeTrialEvidenceV5({ version: 1, intent: { ...state.intent }, opponent: { ...row }, completedAtSeconds: Math.max(state.lastAt, row.lethalAt ?? 0) }) : null;
}
export function apprenticeTrialNativeReadoutV5(state: ApprenticeTrialNativeV5 | undefined) {
  if (!state) return null;
  const profile = apprenticeTrialProfileV5(state.intent.id)!, family = APPRENTICE_TRIAL_FAMILIES_V5[profile.family];
  const row = [...state.opponents].sort((a, b) => Number(accomplished(state.intent.id, b)) - Number(accomplished(state.intent.id, a)) || b.damage - a.damage)[0];
  const instruction = profile.family === 'regroup' && row && row.regroupDistance >= 160 && !row.regrouped
    ? 'Son trajet de retour est accompli. Fais quelques pas vers lui pour vous retrouver à moins de 120 px ; garde un passage libre entre les deux compagnons.'
    : family.instruction;
  return { id: state.intent.id, title: profile.title, family: profile.family, instruction,
    value: row ? Math.min(family.target, measurement(state.intent.id, row)) : 0, target: family.target, unit: family.unit,
    enemyId: row?.enemyId ?? null, strikes: row?.strikes ?? 0, damageShare: row ? Math.round(row.damage / row.maxHealth * 100) : 0,
    lethal: row?.lethalAt !== null && row?.lethalAt !== undefined, witnessed: row?.witnessedAt !== null && row?.witnessedAt !== undefined,
    ready: !!row && accomplished(state.intent.id, row) };
}
