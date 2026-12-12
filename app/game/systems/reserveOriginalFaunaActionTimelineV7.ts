import type { ReserveHuntFieldV1 } from './reserveHuntSimulationV1';
import type { ReserveHuntArtPresentationInputV5 } from './reserveHuntArtPresentationV5';
import { RESERVE_FAUNA_ACTION_TIMING_V7 } from './reserveOriginalFaunaActionsV7';

/** Presentation observations only. This object never enters a campaign save,
 * replay, command, perception query or combat decision. Observe each real
 * simulation step so a render skipped by React cannot miss a lethal transition. */
export interface ReserveFaunaObservedPreyV7 {
  id: string; hp: number; stun: number; status: string; cooldown?: number;
}
export interface ReserveFaunaObservedFieldV7 {
  runId: string; tick: number; prey: readonly ReserveFaunaObservedPreyV7[];
  hybrid?: { tactics?: unknown };
}
export interface ReserveFaunaObservedActorV7 {
  hp: number; stun: number; status: string; cooldown?: number;
  impactTick?: number; deathTick?: number; legacyAttackTick?: number; legacyAttackDuration?: number;
}
export interface ReserveFaunaActionTimelineV7 {
  runId: string; tick: number; actors: Readonly<Record<string, Readonly<ReserveFaunaObservedActorV7>>>;
}

/** A corpse already present on initialization has no witnessed death age. Its
 * renderer must hold the settled pose rather than replaying an invented fall. */
export function observeReserveOriginalFaunaActionsV7(previous: ReserveFaunaActionTimelineV7 | null,
  field: ReserveFaunaObservedFieldV7): ReserveFaunaActionTimelineV7 {
  const continuous = previous !== null && previous.runId === field.runId && Number.isFinite(field.tick) && field.tick >= previous.tick;
  if (continuous && field.tick === previous.tick) return previous;
  const actors = Object.fromEntries(field.prey.map(prey => {
    const before = continuous && Object.hasOwn(previous.actors, prey.id) ? previous.actors[prey.id] : undefined;
    const impact = !!before && (prey.hp < before.hp || prey.stun > before.stun);
    const death = !!before && before.status !== 'dead' && prey.status === 'dead';
    const impactTick = impact ? field.tick : before?.impactTick;
    const deathTick = prey.status === 'dead' ? death ? field.tick : before?.deathTick : undefined;
    // The historic controller resolves an attack instantly and sets exactly
    // 40/65 cooldown ticks. Its 20-tick knockback recovery is not an attack.
    // Only an observed rise, never a loaded countdown, establishes that event.
    const legacyAttack = !field.hybrid?.tactics && prey.status === 'active' && typeof before?.cooldown === 'number'
      && typeof prey.cooldown === 'number' && prey.cooldown > before.cooldown && (prey.cooldown === 40 || prey.cooldown === 65);
    const legacyAttackTick = legacyAttack ? field.tick : before?.legacyAttackTick;
    const legacyAttackDuration = legacyAttack ? prey.cooldown : before?.legacyAttackDuration;
    return [prey.id, Object.freeze({ hp: prey.hp, stun: prey.stun, status: prey.status,
      ...(prey.cooldown === undefined ? {} : { cooldown: prey.cooldown }),
      ...(impactTick === undefined ? {} : { impactTick }), ...(deathTick === undefined ? {} : { deathTick }),
      ...(legacyAttackTick === undefined ? {} : { legacyAttackTick, legacyAttackDuration }) })];
  }));
  return Object.freeze({ runId: field.runId, tick: field.tick, actors: Object.freeze(actors) });
}

export function reserveOriginalFaunaActionAgesV7(timeline: ReserveFaunaActionTimelineV7, actorId: string) {
  const actor = Object.hasOwn(timeline.actors, actorId) ? timeline.actors[actorId] : undefined;
  return { impactAgeTicks: actor?.impactTick === undefined ? undefined : Math.max(0, timeline.tick - actor.impactTick),
    deathAgeTicks: actor?.deathTick === undefined ? undefined : Math.max(0, timeline.tick - actor.deathTick) };
}
export type ReserveOriginalFaunaFieldActionV7 = Pick<ReserveHuntArtPresentationInputV5,
  'pose' | 'attackAgeTicks' | 'attackPhase' | 'attackWindupTicks' | 'attackKind' | 'impactAgeTicks' | 'deathAgeTicks'>;

/** Projects the actual Field state into action presentation. The caller first
 * checks the exact original art binding; other species keep their established
 * renderer contract. No event is consumed or added to the simulation here. */
export function reserveOriginalFaunaFieldActionV7(field: ReserveHuntFieldV1,
  timeline: ReserveFaunaActionTimelineV7 | null, preyId: string): ReserveOriginalFaunaFieldActionV7 | null {
  const prey = field.prey.find(value => value.id === preyId);
  if (!prey) return null;
  const coherent = timeline?.runId === field.runId && timeline.tick === field.tick;
  const observed: Partial<ReturnType<typeof reserveOriginalFaunaActionAgesV7>> = coherent
    ? reserveOriginalFaunaActionAgesV7(timeline, preyId) : {};
  if (prey.status === 'dead') return { pose: 'dead', deathAgeTicks: observed.deathAgeTicks };
  if (prey.status === 'stunned') return { pose: 'restrained' };
  if (prey.status === 'captured') return { pose: 'stasis' };
  if (prey.status !== 'active') return null;
  const lastHit = field.hybrid?.lastAttack;
  const witnessedAge = lastHit?.targetId === preyId && lastHit.tick <= field.tick ? field.tick - lastHit.tick : undefined;
  const impactAges = [observed.impactAgeTicks, witnessedAge].filter((value): value is number => value !== undefined && value >= 0);
  const impactAgeTicks = impactAges.length ? Math.min(...impactAges) : undefined;
  if (impactAgeTicks !== undefined && impactAgeTicks < RESERVE_FAUNA_ACTION_TIMING_V7.impactTicks) return { pose: 'hurt', impactAgeTicks };
  const tactics = field.hybrid?.tactics, tactical = tactics?.prey[preyId], attack = tactical?.attack;
  if (attack && field.tick >= attack.startedTick) return { pose: 'attack', attackKind: attack.kind,
    attackPhase: field.tick < attack.resolveTick ? 'windup' : 'strike',
    attackAgeTicks: field.tick - attack.startedTick, attackWindupTicks: attack.resolveTick - attack.startedTick };
  if (tactics && tactical?.intent === 'recover' && field.tick < tactical.phaseUntil) {
    const feedback = tactics.feedback.findLast(value => value.preyId === preyId && value.tick <= field.tick);
    if (feedback) return { pose: 'attack', attackKind: feedback.kind, attackAgeTicks: field.tick - feedback.tick,
      attackPhase: field.tick - feedback.tick < RESERVE_FAUNA_ACTION_TIMING_V7.attackFrameTicks ? 'strike' : 'recovery' };
  }
  if (!tactics && coherent) {
    const actor = timeline.actors[preyId];
    if (actor?.legacyAttackTick !== undefined && actor.legacyAttackDuration !== undefined) {
      const attackAgeTicks = field.tick - actor.legacyAttackTick;
      if (attackAgeTicks >= 0 && attackAgeTicks < actor.legacyAttackDuration && prey.cooldown > 0) return { pose: 'attack', attackAgeTicks,
        attackPhase: attackAgeTicks < RESERVE_FAUNA_ACTION_TIMING_V7.attackFrameTicks ? 'strike' : 'recovery' };
    }
  }
  return null;
}
