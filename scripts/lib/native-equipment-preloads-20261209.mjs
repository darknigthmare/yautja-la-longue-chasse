import assert from 'node:assert/strict';

/** Use the production resolver for cuts loaded by the initial deck/Hub rigs,
 * including the factory gauntlet shown before the owned archive hydrates.
 * Keep each original source as well: preparation never replaces its identity.
 */
export function nativeEquipmentPreloads20261209(api, admissions) {
  const morphs = [...new Set(admissions.map(({save}) => save.appearance.bodyMorphId))];
  const sources = [...new Set([
    ...Object.values(api.HUNTER_EQUIPMENT_V3).flatMap(parts => Object.values(parts)),
    ...['base', 'lid'].map(part => api.gauntletRigSpriteV139(api.DEFAULT_GAUNTLET_ID_V132, part)),
    ...admissions.flatMap(({expected}) => Object.values(expected.gauntlet)),
  ])];
  assert.ok(morphs.length > 0 && sources.length > 0, 'Native equipment preparation requires declared owners and sources.');
  return morphs.flatMap(morph => sources.map(source => {
    assert.ok(typeof source === 'string' && source.startsWith('/game/'), 'Only native local equipment sources are prepared.');
    const cut = api.hunterNativeAccessoryForSource(morph, source);
    return {morph, source, fitted: cut?.src ?? null};
  }));
}
