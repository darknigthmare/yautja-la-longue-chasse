import source from '../data/buriedCradleRecoveredStates20261204.json';

/** Additional native art states; the V2.3 identities and source pixels remain intact. */
export const BURIED_CRADLE_RECOVERED_ART_20261204 = source.stateDefinitions;
const afterStateByBase: Readonly<Record<string, string>> = source.postBossStateByBase;

/** Resolve only a scenery transition that already exists in the authored level.
 * Intact scenery and active attack sprites never pass through an inactive override. */
export function getBuriedCradleSceneryArtState20261204(
  baseId: string,
  authoredAfterId: string | null | undefined,
  changed: boolean,
): string | null {
  if (!changed) return baseId;
  if (!authoredAfterId) return null;
  return afterStateByBase[baseId] ?? authoredAfterId;
}
