import type { EarthFieldHunt, EarthFieldHuntView, EarthHuntAction } from './systems/earthFieldHunts';
import { replayEndgameCaptureActionsV1, type EndgameCaptureAttempt } from './systems/endgameCaptureIntakeV1';

/** Observations of already accepted source actions. This presentation module
 * never dispatches, spends equipment, writes a receipt or advances the hunt. */
export interface EarthDuelNetWitnessV7 {
  encounterId: string;
  view: Pick<EarthFieldHuntView, 'phase' | 'opening' | 'exchange' | 'targetHealth' | 'playerHealth'>;
  actions?: readonly EarthHuntAction[];
  beforeLastAction?: EarthDuelNetWitnessV7['view'];
  verifiedLedger?: boolean;
}
const compactView = (view: EarthFieldHuntView): EarthDuelNetWitnessV7['view'] => ({
  phase: view.phase, opening: view.opening, exchange: view.exchange,
  targetHealth: view.targetHealth, playerHealth: view.playerHealth,
});
const sameView = (a: EarthDuelNetWitnessV7['view'], b: EarthDuelNetWitnessV7['view']) =>
  a.phase === b.phase && a.opening === b.opening && a.exchange === b.exchange
  && a.targetHealth === b.targetHealth && a.playerHealth === b.playerHealth;

/** Replay only the bounded, existing gesture proof to identify the last
 * accepted action even if React coalesced several consecutive source updates. */
export function earthDuelNetWitnessV7(hunt: EarthFieldHunt, view: EarthFieldHuntView,
  encounterId: string, attempt?: EndgameCaptureAttempt | null): EarthDuelNetWitnessV7 | null {
  if (hunt.captureMethod !== 'net' || hunt.duel?.unarmedAtDecision) return null;
  const current = compactView(view);
  if (!attempt) return { encounterId, view: current };
  const actions = [...attempt.actions], played = replayEndgameCaptureActionsV1(hunt, actions);
  const before = actions.length ? replayEndgameCaptureActionsV1(hunt, actions.slice(0, -1)) : null;
  return { encounterId: attempt.captureId, view: current, actions,
    verifiedLedger: !!played && sameView(current, played), beforeLastAction: before ? compactView(before) : undefined };
}

export type EarthDuelNetEventV7 = 'arming' | 'throw' | 'recover';
export type EarthDuelNetPhaseV7 = 'prepare' | 'arming' | 'armed' | 'throw' | 'recover' | 'secured';
export const EARTH_DUEL_NET_DURATION_V7: Readonly<Record<EarthDuelNetEventV7, number>> = Object.freeze({
  arming: 320, throw: 960, recover: 300,
});

export function earthDuelNetTransitionV7(previous: EarthDuelNetWitnessV7 | null,
  next: EarthDuelNetWitnessV7 | null): EarthDuelNetEventV7 | null {
  if (!previous || !next || previous.encounterId !== next.encounterId) return null;
  let before = previous.view;
  let action: EarthHuntAction | undefined;
  if (previous.actions || next.actions) {
    if (!previous.actions || !next.actions || !previous.verifiedLedger || !next.verifiedLedger
      || next.actions.length <= previous.actions.length
      || !previous.actions.every((value, index) => next.actions![index] === value) || !next.beforeLastAction) return null;
    before = next.beforeLastAction;
    action = next.actions[next.actions.length - 1];
  }
  const after = next.view;
  if (before.phase !== 'duel' || (after.phase !== 'duel' && after.phase !== 'decision')) return null;
  if (before.opening && !after.opening && after.targetHealth === before.targetHealth - 1
    && after.playerHealth === before.playerHealth && after.exchange === before.exchange
    && (action === undefined || action === 'strike')) return 'throw';
  if (!before.opening && after.opening && after.targetHealth === before.targetHealth
    && after.playerHealth === before.playerHealth && after.exchange === before.exchange + 1
    && (action === undefined || ['parry', 'dodge', 'feint', 'pursue'].includes(action))) return 'arming';
  if (before.opening && !after.opening && after.targetHealth === before.targetHealth
    && after.playerHealth === before.playerHealth && after.exchange === before.exchange
    && (action === undefined || action !== 'strike')) return 'recover';
  return null;
}

export interface EarthDuelNetPresentationV7 {
  enabled: boolean;
  event: EarthDuelNetEventV7 | null;
  phase: EarthDuelNetPhaseV7;
  token: string;
  elapsedMs: number;
  progress: number;
  active: boolean;
  suspended: boolean;
  reducedMotion: boolean;
  secured: boolean;
}
const restPhase = (witness: EarthDuelNetWitnessV7 | null): EarthDuelNetPhaseV7 =>
  witness?.view.phase === 'decision' ? 'secured' : witness?.view.opening ? 'armed' : 'prepare';
const available = (witness: EarthDuelNetWitnessV7 | null) => !!witness
  && (witness.view.phase === 'duel' || witness.view.phase === 'decision');
const tokenOf = (witness: EarthDuelNetWitnessV7 | null) => !witness ? 'none' : witness.actions
  ? `${witness.encounterId}:${witness.actions.length}`
  : `${witness.encounterId}:${witness.view.phase}:${witness.view.exchange}:${witness.view.targetHealth}:${Number(witness.view.opening)}:${witness.view.playerHealth}`;

/** Small local visual store. Its bounded elapsed time is never saved or passed
 * back to gameplay. A blocked/hidden page cannot accumulate elapsed time. */
export function createEarthDuelNetPresentationV7(initial: EarthDuelNetWitnessV7 | null,
  flags: { suspended: boolean; reducedMotion: boolean }) {
  let witness = initial, witnessKey = JSON.stringify(initial);
  let snapshot: EarthDuelNetPresentationV7 = {
    enabled: available(initial), event: null, phase: restPhase(initial), token: tokenOf(initial),
    elapsedMs: 0, progress: 1, active: false, secured: initial?.view.phase === 'decision', ...flags,
  };
  const listeners = new Set<() => void>();
  function publish(value: EarthDuelNetPresentationV7) {
    if (JSON.stringify(value) === JSON.stringify(snapshot)) return;
    snapshot = Object.freeze(value); listeners.forEach(listener => listener());
  }
  return {
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    getSnapshot: () => snapshot,
    observe(next: EarthDuelNetWitnessV7 | null, currentFlags: { suspended: boolean; reducedMotion: boolean }) {
      const key = JSON.stringify(next), changed = key !== witnessKey;
      const event = changed ? earthDuelNetTransitionV7(witness, next) : null;
      const reset = changed || currentFlags.reducedMotion || !available(next);
      const active = event && !currentFlags.reducedMotion && available(next);
      const nextSnapshot = { ...snapshot, enabled: available(next), secured: next?.view.phase === 'decision', ...currentFlags,
        ...(reset ? { token: tokenOf(next), event: active ? event : null, active: !!active,
          phase: active ? event : restPhase(next), progress: active ? 0 : 1, elapsedMs: 0 } : {}) };
      witness = next; witnessKey = key; publish(nextSnapshot);
    },
    advance(deltaMs: number) {
      if (!snapshot.active || !snapshot.event || snapshot.suspended || snapshot.reducedMotion || !Number.isFinite(deltaMs)) return;
      // Discard a render stall rather than replaying hidden time in one jump.
      const elapsedMs = Math.min(EARTH_DUEL_NET_DURATION_V7[snapshot.event], snapshot.elapsedMs + Math.max(0, Math.min(50, deltaMs)));
      const progress = elapsedMs / EARTH_DUEL_NET_DURATION_V7[snapshot.event], active = progress < 1;
      const phase = !active ? restPhase(witness) : snapshot.event === 'throw' && progress >= .72 ? 'recover' : snapshot.event;
      publish({ ...snapshot, elapsedMs, progress, active, phase });
    },
  };
}
