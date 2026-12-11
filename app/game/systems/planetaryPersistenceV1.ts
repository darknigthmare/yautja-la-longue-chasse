import type { SaveGame } from '../types';
import type { SaveWriteFailure, SaveWriteReconciliation, SaveWriteResult } from '../save';
import { isPlanetaryExpeditionsSuccessorV2 } from './planetaryExpeditionV2';
import { isPlanetaryExpeditionsSuccessorV3 } from './planetaryExpeditionV3';
import { isPlanetaryExpeditionsSuccessorV4 } from './planetaryExpeditionV4';

export interface PlanetaryPendingWriteV1 { key: string; candidate: SaveGame; attempt: SaveWriteResult }
export interface PlanetaryWriteStateV1 { pending: PlanetaryPendingWriteV1 | null }
export interface PlanetaryWritePortsV1 {
  ownerCreatedAt: string;
  write(candidate: SaveGame): SaveWriteResult;
  reconcile(attempt: SaveWriteResult, owner: string): SaveWriteReconciliation;
}
export type PlanetaryWriteOutcomeV1 = { confirmed: true; save: SaveGame; failure: null }
  | { confirmed: false; save: null; failure: SaveWriteFailure };

/** Ordinary campaign writes cannot delete a visited world, rewind the active
 * clock or replace an ongoing scene. Explicit import/reset has its own gate. */
export function keepsPlanetaryProgressV1(previous: SaveGame, next: SaveGame): boolean {
  if ((next.planetaryClockV1?.elapsedGameMs ?? 0) < (previous.planetaryClockV1?.elapsedGameMs ?? 0)) return false;
  const before = previous.planetaryExpeditionsV1, after = next.planetaryExpeditionsV1;
  if (after?.version === 4) return isPlanetaryExpeditionsSuccessorV4(before, after, previous.createdAt);
  if (before?.version === 4) return false;
  if (after?.version === 3) return isPlanetaryExpeditionsSuccessorV3(before, after, previous.createdAt);
  if (before?.version === 3) return false;
  if (after?.version === 2) return isPlanetaryExpeditionsSuccessorV2(before, after, previous.createdAt);
  if (before?.version === 2) return false;
  if (!before) return !after || after.nextSequence === 1 && !after.active && !Object.keys(after.bodies).length && !after.settledRunIds.length ||
    !!after && after.nextSequence === 2 && after.active?.sequence === 1 && !Object.keys(after.bodies).length && !after.settledRunIds.length;
  if (!after || after.ownerCreatedAt !== before.ownerCreatedAt) return false;
  const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  if (equal(before, after)) return true;
  if (!before.active) return !!after.active && after.active.sequence === before.nextSequence &&
    after.nextSequence === before.nextSequence + 1 && equal(before.bodies, after.bodies) && equal(before.settledRunIds, after.settledRunIds);
  if (after.nextSequence !== before.nextSequence) return false;
  if (after.active) {
    const { checkpoint: oldPoint, ...oldIdentity } = before.active;
    const { checkpoint: newPoint, ...newIdentity } = after.active;
    if (!equal(oldIdentity, newIdentity) || !equal(before.bodies, after.bodies) || !equal(before.settledRunIds, after.settledRunIds)) return false;
    if (!oldPoint) return true;
    if (!newPoint || newPoint.elapsed < oldPoint.elapsed) return false;
    const oldObjectives = (oldPoint.snapshot.checkpoint as { completedObjectives?: unknown })?.completedObjectives;
    const newObjectives = (newPoint.snapshot.checkpoint as { completedObjectives?: unknown })?.completedObjectives;
    return Array.isArray(oldObjectives) && Array.isArray(newObjectives) && oldObjectives.every(id => newObjectives.includes(id));
  }
  const bodyId = before.active.bodyId, oldBody = before.bodies[bodyId], newBody = after.bodies[bodyId];
  if (!newBody || newBody.visits !== (oldBody?.visits ?? 0) + 1 ||
    !equal([...before.settledRunIds, before.active.runId].slice(-64), after.settledRunIds)) return false;
  if (Object.keys(after.bodies).length !== Object.keys(before.bodies).length + (oldBody ? 0 : 1)) return false;
  for (const [id, body] of Object.entries(before.bodies)) {
    const updated = after.bodies[id];
    if (id !== bodyId && !equal(body, updated)) return false;
    if (id === bodyId && (!updated || updated.environmentSeconds < body.environmentSeconds ||
      updated.extractions < body.extractions || updated.extractions > body.extractions + 1 ||
      !body.visitedRegionIds.every(value => updated.visitedRegionIds.includes(value)) ||
      !body.discoveredSiteIds.every(value => updated.discoveredSiteIds.includes(value)) ||
      !body.campSiteIds.every(value => updated.campSiteIds.includes(value)) ||
      !body.completedRouteIds.every(value => updated.completedRouteIds.includes(value)))) return false;
  }
  return true;
}

/** A refused readback keeps exactly the first candidate. Another action cannot
 * take its place, and the same result is acknowledged without writing twice. */
export function commitPlanetaryWriteV1(state: PlanetaryWriteStateV1, key: string,
  candidate: SaveGame, ports: PlanetaryWritePortsV1): PlanetaryWriteOutcomeV1 {
  const refuse = (failure: SaveWriteFailure): PlanetaryWriteOutcomeV1 => ({ confirmed: false, save: null, failure });
  if (!key || candidate.createdAt !== ports.ownerCreatedAt) return refuse('save-conflict');
  const pending = state.pending;
  if (pending && (pending.key !== key || pending.candidate.createdAt !== ports.ownerCreatedAt)) return refuse('protected-save');
  if (pending) {
    candidate = pending.candidate;
    if (pending.attempt.failure === 'write-failed') {
      const recovered = ports.reconcile(pending.attempt, ports.ownerCreatedAt);
      if (recovered.status === 'refused') return refuse(recovered.failure);
      if (recovered.status === 'confirmed') {
        state.pending = null;
        return { confirmed: true, save: recovered.save, failure: null };
      }
    }
  }
  const result = ports.write(candidate);
  if (result.persisted && !result.failure) {
    state.pending = null;
    return { confirmed: true, save: result.save, failure: null };
  }
  // Contract refusals may return the previous durable save for display. It
  // cannot replace the requested action and later masquerade as its success.
  state.pending = { key, candidate: result.failure === 'write-failed' ? result.save : candidate, attempt: result };
  return refuse(result.failure ?? 'write-failed');
}
