import type { SaveGame } from '../types';

/** These activities share the same hunter and campaign transaction. Reading a
 * second dossier is allowed; starting another outing is not. No UI state is
 * used as authority and no activity reducer is imported here. */
export type LifeActivityV2 = 'career' | 'mentorship' | 'predation' | 'native-predation' | 'enforcer-pursuit';
type LifeJournals = Pick<SaveGame, 'lifePathsV1' | 'apprenticeMentorshipV2' | 'badBloodPredationV2' | 'badBloodNativeV3' | 'enforcerPursuitV5'>;

export function activeLifeActivitiesV2(save: LifeJournals): LifeActivityV2[] {
  const active: LifeActivityV2[] = [];
  if (save.lifePathsV1?.active) active.push('career');
  if (save.apprenticeMentorshipV2?.active) active.push('mentorship');
  if (save.badBloodPredationV2?.active) active.push('predation');
  if (save.badBloodNativeV3?.active) active.push('native-predation');
  if (save.enforcerPursuitV5?.active) active.push('enforcer-pursuit');
  return active;
}
export function activeLifeActivityV2(save: LifeJournals): LifeActivityV2 | null {
  return activeLifeActivitiesV2(save)[0] ?? null;
}
export function lifeActivitiesCompatibleV2(save: LifeJournals): boolean {
  return activeLifeActivitiesV2(save).length <= 1;
}

/** A terrain command can only update its own journal and documented causal
 * effects. This also closes direct/native-service navigation bypasses. Each
 * journal's successor validator independently verifies the exact command and
 * those effects. A settings change and a durable return remain possible. */
export function lifeActivityWriteAllowedV2(previous: SaveGame, requested: SaveGame): boolean {
  if (!lifeActivitiesCompatibleV2(previous) || !lifeActivitiesCompatibleV2(requested)) return false;
  const before = activeLifeActivityV2(previous), after = activeLifeActivityV2(requested);
  if (before && after && before !== after) return false;
  const active = before ?? after;
  if (!active) return true;
  const permitted = new Set<string>(['updatedAt', 'settings', active === 'career' ? 'lifePathsV1'
    : active === 'mentorship' ? 'apprenticeMentorshipV2'
      : active === 'native-predation' ? 'badBloodNativeV3'
        : active === 'enforcer-pursuit' ? 'enforcerPursuitV5' : 'badBloodPredationV2']);
  if (active === 'predation' || active === 'native-predation') { permitted.add('justice'); permitted.add('profile'); }
  if (active === 'enforcer-pursuit') permitted.add('justice');
  if (active === 'native-predation') permitted.add('hardcoreV155'); // The native successor validates its one terminal cause.
  const remaining = (save: SaveGame) => Object.fromEntries(Object.entries(save).filter(([key]) => !permitted.has(key))
    .map(([key, value]) => key === 'profile' ? [key, { ...save.profile, playTimeSeconds: 0 }] : [key, value]));
  return JSON.stringify(remaining(previous)) === JSON.stringify(remaining(requested));
}
