/** Original gameplay adaptation of short/long field claims. Durations and
 * quality are balancing, not a universal Yautja custom or an anatomical claim.
 * This module is deliberately pure: admission stores a choice once, rendering
 * and save import only read that choice. No frame clock or random source. */
export const HUNT_RITE_METHODS_V281 = ['quick', 'careful'] as const;
export type HuntRiteMethodV281 = typeof HUNT_RITE_METHODS_V281[number];
export type HuntRiteWorkFamilyV281 = 'flay' | 'hide' | 'tissue' | 'bone' | 'skull' | 'head' | 'spine' | 'limb'
  | 'finger' | 'ear' | 'eye' | 'tooth' | 'hand' | 'mandible' | 'claw' | 'horn' | 'jaw' | 'component';
export type HuntRiteTechniqueV281 = `${HuntRiteWorkFamilyV281}-${HuntRiteMethodV281}-${0 | 1}`;
export const HUNT_RITE_METHOD_LABELS_V281: Readonly<Record<HuntRiteMethodV281, string>> = Object.freeze({
  quick: 'Rapide · brut à nettoyer', careful: 'Soigné · préservation maximale',
});
export const HUNT_RITE_METHOD_TIME_V281: Readonly<Record<HuntRiteMethodV281, number>> = Object.freeze({quick: .62, careful: 1.7});
const families = ['flay', 'hide', 'tissue', 'bone', 'skull', 'head', 'spine', 'limb',
  'finger','ear','eye','tooth','hand','mandible','claw','horn','jaw','component'] as const;
export function huntRiteWorkFamilyV281(action: string): HuntRiteWorkFamilyV281 | null {
  const family = action === 'flay' ? action : action.startsWith('harvest-') ? action.slice(8) : '';
  return families.includes(family as HuntRiteWorkFamilyV281) ? family as HuntRiteWorkFamilyV281 : null;
}
export function isHuntRiteMethodV281(value: unknown): value is HuntRiteMethodV281 {
  return value === 'quick' || value === 'careful';
}
/** New anatomical actions have no legacy choreography. Their default is still
 * recorded explicitly; historical actions without a choice keep their timing. */
export function defaultHuntRiteMethodV281(action: string): HuntRiteMethodV281 | undefined {
  return action.startsWith('harvest-')&&huntRiteWorkFamilyV281(action)&&!['harvest-hide','harvest-tissue','harvest-bone','harvest-skull'].includes(action) ? 'quick' : undefined;
}
export function selectHuntRiteTechniqueV281(sourceKey: string, action: string, method: HuntRiteMethodV281): HuntRiteTechniqueV281 | null {
  const family = huntRiteWorkFamilyV281(action);
  if (!family || !isHuntRiteMethodV281(method)) return null;
  // FNV-1a is stable across reloads and engines. Cancelling and restarting the
  // same method cannot reroll its gesture or confer a different reward.
  const key = sourceKey + ':' + action + ':' + method;
  let hash = 2166136261;
  for (let index = 0; index < key.length; index++) hash = Math.imul(hash ^ key.charCodeAt(index), 16777619) >>> 0;
  return `${family}-${method}-${(hash >>> 8) % 2 as 0 | 1}`;
}
export function huntRiteTechniqueIndexV281(action: string, method: HuntRiteMethodV281, technique: unknown): 0 | 1 | null {
  const family = huntRiteWorkFamilyV281(action);
  if (!family || !isHuntRiteMethodV281(method)) return null;
  return technique === `${family}-${method}-0` ? 0 : technique === `${family}-${method}-1` ? 1 : null;
}
/** Optional additive fields are accepted together or not at all. A forged
 * cross-action technique, absent method or alternate reroll fails closed. */
export function validHuntRiteMethodRecordV281(sourceKey: string, action: string, method: unknown, technique: unknown): boolean {
  if (method === undefined && technique === undefined) return defaultHuntRiteMethodV281(action) === undefined;
  if (!isHuntRiteMethodV281(method)) return false;
  const expected = selectHuntRiteTechniqueV281(sourceKey, action, method);
  return expected !== null && expected === technique;
}
