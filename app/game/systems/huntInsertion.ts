import {
  DEFAULT_PLAN, EXPEDITION_SLOT_OFFSETS, EXPEDITION_MEMBER_SIZE, EXPEDITION_MEMBER_HEALTH, EXPEDITION_MEMBER_ATTACK,
  expeditionMemberIds, normalizePlanetInsertionPlan, planetInsertionPressure,
  type ExpeditionMemberId, type PlanetInsertionPlan,
} from './planetInsertion';
import { overlapsSolidPlatform, resolvePlatformMotion } from './platformCollision';
import { huntStructuralBarrierV94 } from './huntStructuralBarrierV94';
import { calculateLineOfSightOcclusion, type AiBrain } from './huntSystems';
import { isHazardActive, resolveNearestSafeGroundX, type WorldBlueprint, type WorldRect } from './worldBlueprints';
import { createHuntPodRecovery, cloneHuntPodRecovery, restoreHuntPodRecovery, type HuntPodRecovery } from './huntPodRecovery';
import { planBoardingDeckNavigationV16, stepBoardingDeckIntentV16 } from './shipBoardingDeckNavigationV16';
import { isCompanionMasteryEligibleV22, MASTERY_V22_MAX_DAMAGE_BONUS,
  type CompanionMasteryCombatV22 } from './companionMasteryV22';
import { isCadetDrillV23, type CadetDrillSpecialtyV23 } from './companionTrainingV23';
import { combineCompanionCombatBonusesV251 } from './companionCombatBalanceV251';
import { companionCloseCombatKitV27, companionStrikeInReachV27,
  companionMeleeCorridorClearV271 } from './companionCloseCombatV27';
import { companionActorPlatformsV27, companionMeleeRepositionV27,
  companionSupportExitV27, resolveCompanionLeapMotionV27, COMPANION_GRAVITY_V27 } from './companionMeleeRepositionV27';
import { huntTacticalGoalV25, huntTacticalMayTargetV25,
  huntTacticalShouldChaseV25, validHuntTacticalOrderV25, type HuntTacticalOrderV25 } from './huntTacticalOrdersV25';
import { cloneCompanionMortalityV4, restoreCompanionMortalityV4, stepCompanionMortalityV4,
  type CompanionDeathReceiptV4, type CompanionMortalityV4 } from './companionDeathV4';
import { apprenticeTrialMayPursueV5, cloneApprenticeTrialNativeV5, restoreApprenticeTrialNativeV5,
  type ApprenticeTrialNativeV5, type ApprenticeTrialEnemyV5 } from './apprenticeTrialNativeV5';

export type HuntCompanionOrder = HuntTacticalOrderV25;
export type HuntCompanionStatus = 'active' | 'downed' | 'boarding' | 'extracted' | 'left-behind' | 'dead';
export interface HuntCompanion extends WorldRect {
  id: ExpeditionMemberId;
  maxHealth: number;
  health: number;
  velocityX: number;
  velocityY: number;
  facing: -1 | 1;
  grounded: boolean;
  climbing: boolean;
  order: HuntCompanionOrder;
  status: HuntCompanionStatus;
  attackCooldown: number;
  attackFlash: number;
  invulnerability: number;
  blockedSeconds: number;
  /** A committed physical leap keeps its horizontal intent until an actual landing. */
  jumpTargetX: number | null;
}

export interface HuntInsertionState {
  version: 1;
  runId: string;
  plan: PlanetInsertionPlan;
  origin: { x: number; y: number };
  searchUntil: number;
  patrolIds: string[];
  alertedIds: string[];
  companions: HuntCompanion[];
  /** Absent in older hunts and when the personal ship landed instead. */
  podRecovery?: HuntPodRecovery;
  /** Opt-in only for a newly launched campaign hunt with a durable writer. */
  mortalityV4?: CompanionMortalityV4;
  /** Only a frozen, accepted personal trial may create this native journal. */
  apprenticeTrialV5?: ApprenticeTrialNativeV5;
}

export interface HuntInsertionOutcome {
  version: 1;
  runId: string;
  plan: PlanetInsertionPlan;
  members: { id: ExpeditionMemberId; status: 'extracted' | 'left-behind' | 'dead'; health: number; maxHealth: number;
    deathV4?: CompanionDeathReceiptV4 }[];
  extracted: ExpeditionMemberId[];
  leftBehind: ExpeditionMemberId[];
  injured: ExpeditionMemberId[];
}

const MEMBER_HEALTH = EXPEDITION_MEMBER_HEALTH;
const WIDTH = EXPEDITION_MEMBER_SIZE.width;
const HEIGHT = EXPEDITION_MEMBER_SIZE.height;
const GRAVITY = COMPANION_GRAVITY_V27;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const point = (body: WorldRect) => ({ x: body.x + body.width / 2, y: body.y + body.height / 2 });
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const unit = (key: string) => {
  let hash = 2166136261;
  for (const character of key) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return (hash >>> 0) / 0x100000000;
};

/** Dedicated IDs keep extra patrols separate from scripted waves and prevent duplicate insertion. */
export function huntInsertionPatrols(plan: PlanetInsertionPlan, world: WorldBlueprint, runId: string) {
  const amount = clamp(Math.floor(planetInsertionPressure(plan).extraPatrols), 0, 4);
  const minX = world.spawn.x + 950;
  const maxX = Math.min(world.width - 180, world.bossArena.x - 200);
  const placements: { id: string; centerX: number }[] = [];
  if (maxX < minX) return placements;
  for (let index = 0; index < amount; index += 1) {
    const desired = minX + 120 + index * 340 + unit(`${runId}:patrol:${index}`) * 100;
    const centerX = resolveNearestSafeGroundX(world, clamp(desired, minX, maxX), { minX, maxX }, 104);
    if (centerX === null || placements.some(item => Math.abs(item.centerX - centerX) < 180)) continue;
    placements.push({ id: `${runId}:insertion-patrol-${index}`, centerX });
  }
  return placements;
}

export function createHuntInsertion(plan: PlanetInsertionPlan, runId: string, world: WorldBlueprint): HuntInsertionState {
  const normalized = normalizePlanetInsertionPlan(plan);
  if (!normalized) throw new TypeError('Plan d’insertion invalide.');
  const origin = { x: world.spawn.x + 36, y: world.floorY };
  const companions = expeditionMemberIds(normalized).map((id, index): HuntCompanion => {
    const x = origin.x + EXPEDITION_SLOT_OFFSETS[index] - WIDTH / 2;
    const body = { x, y: world.floorY - HEIGHT, width: WIDTH, height: HEIGHT };
    if (x < 0 || x + WIDTH > world.width || overlapsSolidPlatform(body, world.platforms) ||
        world.hazards.some(hazard => hazard.damagePerSecond > 0 && body.x < hazard.x + hazard.width &&
          body.x + body.width > hazard.x && body.y < hazard.y + hazard.height && body.y + body.height > hazard.y)) {
      throw new RangeError(`Le point d’insertion de ${id} est occupé.`);
    }
    return { id, ...body, health: MEMBER_HEALTH[id], maxHealth: MEMBER_HEALTH[id], velocityX: 0, velocityY: 0,
      facing: 1, grounded: true, climbing: false, order: 'follow', status: 'active', attackCooldown: .7,
      attackFlash: 0, invulnerability: 0, blockedSeconds: 0, jumpTargetX: null };
  });
  return { version: 1, runId, plan: normalized, origin, searchUntil: planetInsertionPressure(normalized).searchSeconds,
    patrolIds: huntInsertionPatrols(normalized, world, runId).map(item => item.id), alertedIds: [], companions,
    ...(normalized.method === 'pod' ? { podRecovery: createHuntPodRecovery(normalized) } : {}) };
}

export function cloneHuntInsertion(state: HuntInsertionState): HuntInsertionState {
  return { ...state, plan: { ...state.plan }, origin: { ...state.origin }, patrolIds: [...state.patrolIds],
    alertedIds: [...state.alertedIds], companions: state.companions.map(member => ({ ...member })),
    ...(state.mortalityV4 ? { mortalityV4: cloneCompanionMortalityV4(state.mortalityV4) } : {}),
    ...(state.apprenticeTrialV5 ? { apprenticeTrialV5: cloneApprenticeTrialNativeV5(state.apprenticeTrialV5) } : {}),
    ...(state.podRecovery ? { podRecovery: cloneHuntPodRecovery(state.podRecovery) } : {}) };
}

/** Legacy hunts stay solo and quiet; decoding never replays an insertion or grants new actors. */
export function restoreHuntInsertion(raw: unknown, runId: string, world: WorldBlueprint): HuntInsertionState | null {
  if (raw === undefined) return { version: 1, runId, plan: { ...DEFAULT_PLAN }, origin: { x: world.spawn.x + 36, y: world.floorY },
    searchUntil: 0, patrolIds: [], alertedIds: [], companions: [] };
  if (!record(raw) || raw.version !== 1 || raw.runId !== runId || !record(raw.origin) ||
      raw.origin.x !== world.spawn.x + 36 || raw.origin.y !== world.floorY) return null;
  const plan = normalizePlanetInsertionPlan(raw.plan);
  if (!plan || raw.searchUntil !== planetInsertionPressure(plan).searchSeconds ||
      !Array.isArray(raw.patrolIds) || raw.patrolIds.length > 4 || new Set(raw.patrolIds).size !== raw.patrolIds.length ||
      !raw.patrolIds.every(id => typeof id === 'string' && huntInsertionPatrols(plan, world, runId).some(item => item.id === id)) ||
      !Array.isArray(raw.alertedIds) || raw.alertedIds.length > 512 || new Set(raw.alertedIds).size !== raw.alertedIds.length ||
      !raw.alertedIds.every(id => typeof id === 'string' && id.length > 0 && id.length <= 250) ||
      !Array.isArray(raw.companions) || raw.companions.length !== (plan.team === 'triad' ? 2 : 0)) return null;
  const podRecovery = restoreHuntPodRecovery(raw.podRecovery, plan);
  if (podRecovery === null) return null;
  const selected = expeditionMemberIds(plan);
  const companions: HuntCompanion[] = [];
  for (const [index, member] of raw.companions.entries()) {
    const id = selected[index];
    if (!record(member) || member.id !== id) return null;
    if (member.width !== WIDTH || member.height !== HEIGHT || member.maxHealth !== MEMBER_HEALTH[id] ||
        !['x', 'y', 'health', 'velocityX', 'velocityY', 'attackCooldown', 'attackFlash', 'invulnerability', 'blockedSeconds'].every(key => finite(member[key])) ||
        typeof member.grounded !== 'boolean' || typeof member.climbing !== 'boolean' || ![-1, 1].includes(member.facing as number) ||
        (member.jumpTargetX !== null && (!finite(member.jumpTargetX) || member.jumpTargetX < 0 || member.jumpTargetX > world.width)) ||
        !validHuntTacticalOrderV25(member.order) ||
        !['active', 'downed', 'boarding', 'extracted', 'left-behind', 'dead'].includes(member.status as string)) return null;
    const body = member as unknown as HuntCompanion;
    if (body.x < 0 || body.x + WIDTH > world.width || body.y < (world.minY ?? 0) - 400 || body.y + HEIGHT > world.floorY + .01 ||
        body.health < 0 || body.health > MEMBER_HEALTH[id] || Math.abs(body.velocityX) > 400 || Math.abs(body.velocityY) > 1_400 ||
        body.attackCooldown < 0 || body.attackCooldown > 5 || body.attackFlash < 0 || body.attackFlash > 1 ||
        body.invulnerability < 0 || body.invulnerability > 2 || body.blockedSeconds < 0 || body.blockedSeconds > 10 ||
        (body.status === 'downed' || body.status === 'dead') !== (body.health === 0 && body.status !== 'left-behind') ||
        (body.status === 'active' && overlapsSolidPlatform(body, world.platforms))) return null;
    companions.push({ ...body });
  }
  const mortalityV4 = raw.mortalityV4 === undefined ? undefined : restoreCompanionMortalityV4(raw.mortalityV4, companions, world);
  if (mortalityV4 === null || !mortalityV4 && companions.some(member => member.status === 'dead')) return null;
  const apprenticeTrialV5 = raw.apprenticeTrialV5 === undefined ? undefined : restoreApprenticeTrialNativeV5(raw.apprenticeTrialV5, { runId, plan, companions }, world);
  if (apprenticeTrialV5 === null) return null;
  return { version: 1, runId, plan, origin: { x: raw.origin.x as number, y: raw.origin.y as number }, searchUntil: raw.searchUntil as number,
    patrolIds: [...raw.patrolIds] as string[], alertedIds: [...raw.alertedIds] as string[], companions,
    ...(mortalityV4 ? { mortalityV4 } : {}),
    ...(apprenticeTrialV5 ? { apprenticeTrialV5 } : {}),
    ...(podRecovery ? { podRecovery } : {}) };
}

export function hurtHuntCompanion(member: HuntCompanion, damage: number): boolean {
  if (member.status !== 'active' || member.invulnerability > 0 || !Number.isFinite(damage) || damage <= 0) return false;
  member.health = Math.max(0, member.health - damage);
  member.invulnerability = .7;
  member.attackFlash = 0;
  if (member.health === 0) { member.status = 'downed'; member.velocityX = 0; member.climbing = false; }
  return true;
}

export function huntInsertionLineOfSight(source: { x: number; y: number }, target: { x: number; y: number },
  world: WorldBlueprint, covers: WorldBlueprint['covers'] = world.covers): boolean {
  return !huntStructuralBarrierV94(source, target, world.platforms) && calculateLineOfSightOcclusion(source, target, covers) < .9;
}

export function canAidHuntCompanion(member: HuntCompanion, player: WorldRect & { grounded: boolean; medicomps: number }, world: WorldBlueprint,
  covers: WorldBlueprint['covers'] = world.covers): boolean {
  return (member.status === 'active' || member.status === 'downed') && member.health < member.maxHealth && player.medicomps > 0 &&
    player.grounded && Math.hypot(point(member).x - point(player).x, point(member).y - point(player).y) <= 125 &&
    huntInsertionLineOfSight(point(player), point(member), world, covers);
}

export function aidHuntCompanion(member: HuntCompanion, player: WorldRect & { grounded: boolean; medicomps: number }, world: WorldBlueprint,
  covers: WorldBlueprint['covers'] = world.covers, mortalityV4?: CompanionMortalityV4): boolean {
  if (!canAidHuntCompanion(member, player, world, covers)) return false;
  player.medicomps -= 1;
  member.health = Math.min(member.maxHealth, member.health + member.maxHealth * .55);
  // Treatment restores capacity, not the instruction to leave a held position.
  // The existing follow/hold command remains separate, including after a fall.
  member.status = 'active'; member.invulnerability = 1.2; member.blockedSeconds = 0;
  if (mortalityV4) mortalityV4.exposures = mortalityV4.exposures.filter(row => row.memberId !== member.id);
  return true;
}

export function huntCompanionAtExtraction(member: HuntCompanion, world: WorldBlueprint): boolean {
  return member.status === 'active' && member.grounded && Math.abs(point(member).x - world.extraction.x) <= 130 &&
    Math.abs(member.y + member.height - world.floorY) <= 24;
}

export function missingHuntCompanions(state: HuntInsertionState, world: WorldBlueprint): HuntCompanion[] {
  return state.companions.filter(member => member.status !== 'left-behind' && member.status !== 'boarding' &&
    member.status !== 'extracted' && member.status !== 'dead' && !huntCompanionAtExtraction(member, world));
}

export function beginHuntCompanionBoarding(state: HuntInsertionState, world: WorldBlueprint): boolean {
  if (missingHuntCompanions(state, world).length) return false;
  for (const member of state.companions) if (huntCompanionAtExtraction(member, world)) {
    member.status = 'boarding'; member.velocityX = 0; member.velocityY = 0; member.climbing = false;
  }
  return true;
}

export function completeHuntCompanionBoarding(state: HuntInsertionState): void {
  for (const member of state.companions) if (member.status === 'boarding') member.status = 'extracted';
}

export function huntInsertionOutcome(state: HuntInsertionState, liveRunId = state.runId): HuntInsertionOutcome {
  const members = state.companions.map(member => ({ id: member.id,
    status: member.status === 'extracted' ? 'extracted' as const : member.status === 'dead' ? 'dead' as const : 'left-behind' as const,
    health: member.health, maxHealth: member.maxHealth,
    ...(member.status === 'dead' && state.mortalityV4?.deaths.find(row => row.memberId === member.id)
      ? { deathV4: { ...state.mortalityV4.deaths.find(row => row.memberId === member.id)! } } : {}) }));
  return { version: 1, runId: liveRunId, plan: { ...state.plan }, members,
    extracted: members.filter(member => member.status === 'extracted').map(member => member.id),
    leftBehind: members.filter(member => member.status === 'left-behind').map(member => member.id),
    injured: members.filter(member => member.status === 'extracted' && member.health < member.maxHealth).map(member => member.id) };
}

export interface InsertionEnemy extends WorldRect, Partial<Pick<ApprenticeTrialEnemyV5,
  'archetype' | 'kind' | 'health' | 'maxHealth' | 'authoredActorIdV1' | 'disarmed' | 'surrendered'>> {
  id: string;
  alive: boolean;
  active: boolean;
  boss: boolean;
  pendingAttackId?: string | null;
  pendingAttackTargetId?: 'hunter' | ExpeditionMemberId;
}
export interface CompanionStepInput {
  delta: number;
  elapsed: number;
  player: WorldRect & { facing: -1 | 1 };
  world: WorldBlueprint;
  enemies: readonly InsertionEnemy[];
  /** Current observations from the owning enemy simulation, never a roster-wide alert. */
  enemyBrains?: Readonly<Record<string, Pick<AiBrain, 'mode' | 'lostContactSeconds'>>>;
  /** Destroyed covers have already been removed by the owning simulation. */
  covers?: WorldBlueprint['covers'];
  /** Six-chapter pledge, frozen for the active hunt. A cosmetic preset or
   * mere recruitment does NOT grant this support bonus. */
  loyaltyPledgedIds?: ReadonlySet<ExpeditionMemberId>;
  /** Validated V22 earned bonuses; frozen on mission entry, original Yautja only. */
  masteryCombatV22?: Readonly<Partial<Record<ExpeditionMemberId, CompanionMasteryCombatV22>>>;
  /** Only physically trained original cadets. There are no additional actors. */
  trainingDoctrineV23?: Readonly<Partial<Record<ExpeditionMemberId, CadetDrillSpecialtyV23>>>;
  /** Optional future V23 source. The V22 & V23 mastery tracks share ONE earned-damage cap. */
  cooperationDamageBonusV23?: ReadonlyMap<ExpeditionMemberId, number>;
  extracting: boolean;
  boardingProgress?: number;
  /** Campaign boarding identity is separate from the native rites run id. */
  boardingRunIdV16?: string;
}

/** Follow/hold preserve stealth; only a live threat authorizes defensive support (QA-C21). */
function companionMayEngage(enemy: InsertionEnemy, state: HuntInsertionState, member: HuntCompanion,
  input: Pick<CompanionStepInput, 'enemyBrains'>): boolean {
  const brain = input.enemyBrains?.[enemy.id];
  if (member.order === 'follow' && apprenticeTrialMayPursueV5(state.apprenticeTrialV5, member.id, enemy)) return true;
  // A short-lived engage state can outlast real contact. Do not turn its memory,
  // an interrupted telegraph or a retreat into a new attack by the escort.
  if (brain && brain.lostContactSeconds !== 0) return false;
  if (brain?.mode === 'flee') return false;
  const attacksGroup = !!enemy.pendingAttackId && (enemy.pendingAttackTargetId === 'hunter' ||
    state.companions.some(member => member.id === enemy.pendingAttackTargetId && member.status === 'active'));
  return attacksGroup || !!brain && ['engage', 'cover', 'coordinate'].includes(brain.mode);
}

export type CompanionMeleeReasonV27 = 'inactive' | 'watching' | 'recovering' | 'out-of-reach' |
  'player-in-lane' | 'ally-in-lane' | 'ready';
export interface CompanionMeleeEvaluationV27 {
  candidates: InsertionEnemy[];
  strikeTarget: InsertionEnemy | undefined;
  reason: CompanionMeleeReasonV27;
  cooldownSeconds: number;
}
type CompanionMeleeInputV27 = Pick<CompanionStepInput,
  'player' | 'world' | 'enemies' | 'enemyBrains' | 'covers' | 'trainingDoctrineV23'>;

/** One read-only decision for both live impact and the player's squad readout. */
export function evaluateCompanionMeleeV27(state: HuntInsertionState, member: HuntCompanion,
  input: CompanionMeleeInputV27): CompanionMeleeEvaluationV27 {
  const cooldownSeconds = Math.max(0, member.attackCooldown);
  const result = (reason: CompanionMeleeReasonV27, candidates: InsertionEnemy[] = [],
    strikeTarget?: InsertionEnemy): CompanionMeleeEvaluationV27 =>
    ({ candidates, strikeTarget, reason, cooldownSeconds });
  if (member.status !== 'active') return result('inactive');
  const self = point(member), leader = point(input.player);
  const rearGuardReach = isCadetDrillV23(member.id) && member.id === 'cadet-cendre' &&
    input.trainingDoctrineV23?.[member.id] === 'rear-guard' ? 115 : 100;
  const candidates = input.enemies.filter(enemy => enemy.active && enemy.alive && !enemy.boss &&
    companionMayEngage(enemy, state, member, input) &&
    Math.abs(point(enemy).x - leader.x) <= 720 && Math.abs(point(enemy).y - self.y) < 90 &&
    Math.abs(point(enemy).x - self.x) <= (
      member.order === 'hold' ? rearGuardReach : member.order === 'follow'
        ? apprenticeTrialMayPursueV5(state.apprenticeTrialV5, member.id, enemy) ? 650 : 240 : 175
    ) &&
    huntTacticalMayTargetV25({
      order: member.order,
      immediateThreat: !!enemy.pendingAttackId &&
        (enemy.pendingAttackTargetId === 'hunter' || state.companions.some(companion =>
          companion.status === 'active' && companion.id === enemy.pendingAttackTargetId)),
      distanceToLeader: Math.abs(point(enemy).x - leader.x),
    }) && huntInsertionLineOfSight(self, point(enemy), input.world, input.covers))
    .sort((a, b) => Math.abs(point(a).x - self.x) - Math.abs(point(b).x - self.x));
  if (!candidates.length) return result('watching');
  if (cooldownSeconds > 0) return result('recovering', candidates);
  const kit = companionCloseCombatKitV27(member.id, member.order);
  const inReach = candidates.filter(enemy => companionStrikeInReachV27(kit, self, point(enemy)));
  if (!inReach.length) return result('out-of-reach', candidates);
  const playerBody = { x: input.player.x, y: input.player.y, width: input.player.width,
    height: input.player.height, status: 'active' as const };
  const partners = state.companions.filter(comrade => comrade.id !== member.id);
  const friends = [playerBody, ...partners];
  const strikeTarget = inReach.find(enemy => companionMeleeCorridorClearV271(self, point(enemy), friends));
  if (strikeTarget) return result('ready', candidates, strikeTarget);
  const playerBlocks = !companionMeleeCorridorClearV271(self, point(inReach[0]), [playerBody]);
  return result(playerBlocks ? 'player-in-lane' : 'ally-in-lane', candidates);
}

const intersects = (a: WorldRect, b: WorldRect) => a.x < b.x + b.width && a.x + a.width > b.x &&
  a.y < b.y + b.height && a.y + a.height > b.y;

/** Probe a short ballistic route against the same solids and hazards used by the live body. */
function companionLeap(member: HuntCompanion, direction: number, goalX: number, world: WorldBlueprint, elapsed: number) {
  const self = point(member), footY = member.y + HEIGHT;
  const support = world.platforms.find(platform => Math.abs(platform.y - footY) < 2 && member.x < platform.x + platform.width &&
    member.x + WIDTH > platform.x && (direction > 0 ? platform.x + platform.width - member.x - WIDTH : member.x - platform.x) < 70 &&
    (direction > 0 ? goalX > platform.x + platform.width + WIDTH / 2 : goalX < platform.x - WIDTH / 2));
  const ahead = world.hazards.filter(hazard => hazard.damagePerSecond >= 8 && isHazardActive(hazard, elapsed) &&
    ((footY > hazard.y && member.y < hazard.y + hazard.height &&
      (direction > 0 ? hazard.x - (member.x + WIDTH) : member.x - (hazard.x + hazard.width)) >= -2 &&
      (direction > 0 ? hazard.x - (member.x + WIDTH) : member.x - (hazard.x + hazard.width)) < 70) ||
      (support && hazard.y >= footY && hazard.y - footY <= 250 &&
        (direction > 0 ? hazard.x <= support.x + support.width && hazard.x + hazard.width > support.x + support.width
          : hazard.x < support.x && hazard.x + hazard.width >= support.x))))
    .sort((a, b) => Math.abs(a.x - self.x) - Math.abs(b.x - self.x))[0];
  if (!ahead) return null;
  const candidates = [
    { x: direction > 0 ? ahead.x + ahead.width + WIDTH / 2 + 24 : ahead.x - WIDTH / 2 - 24, y: world.floorY },
    ...world.platforms.filter(platform => platform.width >= WIDTH + 10 && platform.y <= ahead.y &&
      footY - platform.y <= 235 && footY - platform.y >= -60 &&
      (platform.x + platform.width / 2 - self.x) * direction > 50)
      .flatMap(platform => [
        direction > 0 ? platform.x + WIDTH / 2 + 6 : platform.x + platform.width - WIDTH / 2 - 6,
        platform.x + platform.width * (direction > 0 ? .35 : .65),
        clamp(self.x + direction * 260, platform.x + WIDTH / 2 + 5, platform.x + platform.width - WIDTH / 2 - 5),
      ].map(x => ({ x, y: platform.y }))),
  ].filter(target => (target.x - self.x) * direction > 50 && Math.abs(target.x - self.x) < 540 &&
    (target.x - goalX) * direction < 160).sort((a, b) => Math.abs(a.x - self.x) - Math.abs(b.x - self.x)).slice(0, 8);
  for (const target of candidates) for (const velocityY of [-Math.max(560, Math.sqrt(Math.max(0, footY - target.y) * 2 * GRAVITY) + 38), -940]) {
    const discriminant = velocityY * velocityY + 2 * GRAVITY * (target.y - footY);
    if (discriminant < 0) continue;
    const duration = (-velocityY + Math.sqrt(discriminant)) / GRAVITY;
    const velocityX = (target.x - self.x) / duration;
    if (Math.abs(velocityX) > 400) continue;
    const probe = { ...member, velocityX, velocityY, grounded: false };
    let landing: number | null = null;
    for (let tick = 0; tick < 100; tick += 1) {
      probe.velocityY += GRAVITY / 60;
      const next = resolvePlatformMotion(probe, { x: probe.x + velocityX / 60, y: probe.y + probe.velocityY / 60 }, world.platforms, world.floorY);
      Object.assign(probe, next);
      if (next.hitWall || probe.x < 0 || probe.x + WIDTH > world.width || world.hazards.some(hazard => hazard.damagePerSecond >= 8 &&
          isHazardActive(hazard, elapsed + tick / 60) && intersects(probe, hazard))) break;
      if (next.grounded) {
        if ((point(probe).x - self.x) * direction > 70 && Math.abs(probe.y + HEIGHT - target.y) < 2 &&
            Math.abs(point(probe).x - target.x) < 28) landing = point(probe).x;
        break;
      }
    }
    if (landing !== null) return { x: landing, velocityX, velocityY };
  }
  return null;
}

/** Small escort FSM, using the real swept collision solver; no snap-to-player fallback. */
export function stepHuntCompanions(state: HuntInsertionState, input: CompanionStepInput) {
  const strikes: { memberId: ExpeditionMemberId; enemyId: string; damage: number }[] = [];
  const delta = clamp(Number.isFinite(input.delta) ? input.delta : 0, 0, .1);
  for (const [index, member] of state.companions.entries()) {
    if (member.status === 'extracted' || member.status === 'dead') continue;
    if (member.status === 'boarding') {
      member.x += (input.world.extraction.x + (index === 0 ? -35 : 35) - WIDTH / 2 - member.x) * Math.min(1, delta * 7);
      member.y = input.world.floorY - HEIGHT - 335 * clamp(input.boardingProgress ?? 0, 0, 1);
      member.grounded = false;
      continue;
    }
    member.attackCooldown = Math.max(0, member.attackCooldown - delta);
    member.attackFlash = Math.max(0, member.attackFlash - delta);
    member.invulnerability = Math.max(0, member.invulnerability - delta);
    const self = point(member), leader = point(input.player);
    const closeKitV27=companionCloseCombatKitV27(member.id,member.order);
    const stance = huntTacticalGoalV25({
      order:member.order,memberIndex:index,leaderCenterX:leader.x,
      leaderFacing:input.player.facing,extractionX:input.world.extraction.x,
      extracting:input.extracting,
    });
    const melee = evaluateCompanionMeleeV27(state, member, input);
    const target = melee.candidates[0];
    const partners = state.companions.filter(comrade => comrade.id !== member.id && comrade.status !== 'extracted');
    const playerBody = { x: input.player.x, y: input.player.y, width: input.player.width,
      height: input.player.height, status: 'active' as const };
    const friends = [playerBody, ...partners];
    const hostiles = input.enemies.filter(enemy => enemy.active && enemy.alive);
    const reposition = delta > 0 && member.order === 'follow' && member.status === 'active' &&
      member.grounded && member.attackCooldown === 0 && target && !melee.strikeTarget
      ? companionMeleeRepositionV27({ body: member, target, kit: closeKitV27,
        friends, obstacles: [...friends, ...hostiles], world: input.world, covers: input.covers }) : null;
    const canMove = member.status === 'active' && stance.advance;
    // Use the native deck route only while following the player. Tactical
    // targets and committed combat leaps keep their existing physical rules.
    const plannedRoute = (input.boardingRunIdV16 ?? state.runId).startsWith('boarding-v6:') &&
      canMove && member.order === 'follow' && !target && !reposition && member.jumpTargetX === null
      ? planBoardingDeckNavigationV16(member, { centerX: stance.x,
          supportX: leader.x, feetY: input.player.y + input.player.height }, input.world)
      : null;
    const deckRoute = plannedRoute && (plannedRoute.kind === 'ladder' || member.climbing) ? plannedRoute : null;
    const targetX = deckRoute?.kind === 'ladder' ? deckRoute.ladder.x + deckRoute.ladder.width / 2
      : plannedRoute?.kind === 'walk' ? plannedRoute.centerX
      : reposition?.kind === 'retreat' ? reposition.goalX
      : huntTacticalShouldChaseV25(member.order) && target
      ? point(target).x - Math.sign(point(target).x - self.x) * 76
      : stance.x;
    const gap = targetX - self.x;
    const moving = canMove && Math.abs(gap) > (reposition?.kind === 'retreat' ? 1 : 16);
    const direction = moving ? Math.sign(gap) : 0;
    const disciplinedTracker = isCadetDrillV23(member.id) && member.id === 'cadet-sable' &&
      input.trainingDoctrineV23?.[member.id] === 'tracking';
    // No collision bypass: trained tracker only receives 15 u/s more pace
    // while healthy and following a real, reachable leader.
    const speed = member.health < member.maxHealth * .3 ? 125 : 205 + (disciplinedTracker ? 15 : 0);
    const committedVelocityX = member.velocityX;
    member.velocityX = direction * Math.min(speed, Math.abs(gap) * 3);
    if (member.jumpTargetX !== null) {
      const worldSupport = member.grounded && resolvePlatformMotion(member,
        { x: member.x, y: member.y }, input.world.platforms, input.world.floorY).grounded;
      // Landing on a moving actor does not end physical flight protection.
      // Keep sweeping actors until the body reaches real world support.
      if (worldSupport) member.jumpTargetX = null;
      else if (!member.grounded) member.velocityX = committedVelocityX;
      else if (canMove) {
        const exitX = companionSupportExitV27(member, member.jumpTargetX, [...friends, ...hostiles], input.world);
        if (exitX !== null) {
          member.jumpTargetX = exitX;
          member.velocityX = Math.sign(exitX - self.x) * Math.min(speed, Math.abs(exitX - self.x) * 3);
        } else member.velocityX = 0;
      }
    }
    if (direction) member.facing = direction as -1 | 1;
    const routedClimb = deckRoute && (deckRoute.kind === 'walk' ||
      Math.abs(targetX - self.x) <= Math.max(28, WIDTH / 2 + 2, deckRoute.ladder.width / 2 + 8));
    let hitWall = false;
    let dangerous = false;
    if (routedClimb && deckRoute) {
      const moved = stepBoardingDeckIntentV16(member, input.world, delta, deckRoute, {
        speed, upSpeed: 165, downSpeed: 145, alignSpeed: 90, gravity: GRAVITY, maxFallSpeed: 1_250,
      });
      Object.assign(member, moved.body);
      member.jumpTargetX = null;
      hitWall = moved.hitWall;
    } else {
      member.climbing = false;
      const climb = !deckRoute && canMove && member.jumpTargetX === null && !reposition && Math.abs(leader.y - self.y) > 85
        ? input.world.climbables.filter(zone => zone.x < member.x + WIDTH + 55 && zone.x + zone.width > member.x - 55 &&
          member.y + HEIGHT > zone.y && member.y < zone.y + zone.height)[0] : undefined;
      if (climb && Math.abs(leader.x - self.x) < 320) {
        const climbX = climb.x + climb.width / 2;
        member.velocityX = clamp((climbX - self.x) * 3, -90, 90);
        if (Math.abs(climbX - self.x) < Math.max(32, climb.width / 2)) {
          member.climbing = true; member.velocityY = leader.y < self.y ? -165 : 145;
        }
      }
      if (!member.climbing) {
        const leap = reposition?.kind === 'leap'
          ? { x: reposition.goalX, velocityX: reposition.velocityX, velocityY: reposition.velocityY }
          : !reposition && moving && member.grounded ? companionLeap(member, direction, targetX, input.world, input.elapsed) : null;
        if (leap) { member.jumpTargetX = leap.x; member.velocityX = leap.velocityX; member.velocityY = leap.velocityY; }
        else if (!deckRoute && !reposition && moving && member.grounded && leader.y < self.y - 55 && Math.abs(gap) < 240) member.velocityY = -630;
        if (member.jumpTargetX === null) member.velocityY = Math.min(1_250, member.velocityY + GRAVITY * delta);
      }
      const desiredX = clamp(member.x + member.velocityX * delta, 0, input.world.width - WIDTH);
      const nextBody = { ...member, x: desiredX };
      dangerous = member.grounded && member.jumpTargetX === null && input.world.hazards.some(hazard => {
        if (hazard.damagePerSecond < 8 || !isHazardActive(hazard, input.elapsed) || !intersects(nextBody, hazard)) return false;
        // Entry avoidance must never pin an already exposed body inside a hazard.
        // A route toward a real exit remains physical and continues taking damage.
        const exiting = intersects(member, hazard) && (direction > 0
          ? desiredX > member.x && targetX >= hazard.x + hazard.width
          : direction < 0 && desiredX < member.x && targetX <= hazard.x);
        return !exiting;
      });
      const screenedPursuit = member.order === 'follow' && target &&
        !companionMeleeCorridorClearV271(self, point(target), friends);
      const motionPlatforms = reposition || member.jumpTargetX !== null || screenedPursuit
        ? [...input.world.platforms,
          ...companionActorPlatformsV27([...friends, ...(member.jumpTargetX !== null || reposition ? hostiles : [])])]
        : input.world.platforms;
      const collision = member.jumpTargetX !== null && !member.climbing
        ? resolveCompanionLeapMotionV27(member, delta, motionPlatforms, input.world)
        : resolvePlatformMotion(member, { x: dangerous ? member.x : desiredX, y: member.y + member.velocityY * delta },
          motionPlatforms, input.world.floorY);
      Object.assign(member, { x: collision.x, y: collision.y, velocityX: collision.velocityX, velocityY: collision.velocityY, grounded: collision.grounded });
      hitWall = collision.hitWall;
    }
    if (dangerous) member.velocityX = 0;
    member.blockedSeconds = moving && (hitWall || dangerous) ? Math.min(10, member.blockedSeconds + delta) : 0;
    if (hitWall && member.grounded && member.status === 'active' && canMove) {
      const lowWall = input.world.platforms.some(platform => platform.collision === 'solid' &&
        Math.abs((direction > 0 ? member.x + WIDTH : member.x) - (direction > 0 ? platform.x : platform.x + platform.width)) < 2 &&
        member.y + HEIGHT - platform.y > 0 && member.y + HEIGHT - platform.y <= 105);
      if (lowWall) member.velocityY = -650;
    }
    if (member.status === 'active') for (const hazard of input.world.hazards) {
      if (isHazardActive(hazard, input.elapsed) && member.x < hazard.x + hazard.width && member.x + WIDTH > hazard.x &&
          member.y < hazard.y + hazard.height && member.y + HEIGHT > hazard.y) {
        member.health = Math.max(0, member.health - hazard.damagePerSecond * delta);
        if (member.health === 0) { member.status = 'downed'; member.velocityX = 0; member.climbing = false; }
      }
    }
    const impact = evaluateCompanionMeleeV27(state, member, input);
    if (impact.strikeTarget) {
      const strikeTarget = impact.strikeTarget;
      member.facing = point(strikeTarget).x < point(member).x ? -1 : 1;
      const attack = EXPEDITION_MEMBER_ATTACK[member.id];
      const mastery = isCompanionMasteryEligibleV22(member.id) ? input.masteryCombatV22?.[member.id] : null;
      const attackFactor = mastery && Number.isFinite(mastery.attackCooldownMultiplier)
        ? clamp(mastery.attackCooldownMultiplier, .94, 1) : 1;
      const masteryDamage = mastery && Number.isSafeInteger(mastery.damageBonus)
        ? clamp(mastery.damageBonus, 0, MASTERY_V22_MAX_DAMAGE_BONUS) : 0;
      member.attackCooldown = attack.cooldown * attackFactor;
      member.attackFlash = .18;
      const combined=combineCompanionCombatBonusesV251({
        fieldMasteryDamage:masteryDamage,
        loyaltyMasteryDamage:input.cooperationDamageBonusV23?.get(member.id),
        pledged:input.loyaltyPledgedIds?.has(member.id) === true,
      });
      strikes.push({ memberId: member.id, enemyId: strikeTarget.id,
        damage: attack.damage + combined.total });
    }
  }
  if (state.mortalityV4) stepCompanionMortalityV4(state.mortalityV4, state.companions, input.world, delta, input.elapsed);
  return strikes;
}
