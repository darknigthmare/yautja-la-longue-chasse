import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url).pathname;
const bundle = await build({
  stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/hunterVisuals';
export * from './app/game/hunterRig';
export * from './app/game/biomaskFitProfilesV1';
export * from './app/game/homeworldTraversalAvatarV246';
export * from './app/game/pitPersonalFighterArt';
export * from './app/game/pitPersonalFighterRenderingV147';
export { createPitCombatState } from './app/game/systems/pitCombat';
` },
  bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent',
});
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const loadout = { armorId: 'scout', weaponIds: [], gearIds: [] };
const bind = m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });
const look = (bodyMorphId = 'super', headStyleId = 'reference') =>
  m.pitPersonalAppearance({ bodyMorphId, headStyleId, biomaskId: 'jungle', trophyAdornmentId: 'none' });
const adjust = (appearance, extra = {}) => ({ ...appearance, biomaskFitsV1: {
  [m.hunterMaskFitV1(appearance).key]: { ...m.DEFAULT_BIOMASK_FIT_V1,
    offsetX: 6, offsetY: -4, scaleX: 1.12, scaleY: .94, rotationDeg: 11, pivotU: .28, pivotV: .6,
    depthOffset: -8, ...extra },
} });
const layer = (appearance, frame = bind) => m.traversalAvatarLayersV246({ appearance, ...loadout }, frame);
const closeMatrix = (actual, expected) => {
  for (const key of ['a', 'b', 'c', 'd', 'e', 'f'])
    assert.ok(Math.abs(actual[key] - expected[key]) < 1e-8, `${key}: ${actual[key]} != ${expected[key]}`);
};

test('City/Super uses its closed-jaw source only while that shell is equipped, in both native hosts', () => {
  const candidate = '/game/customisation/biomasks/rig-heads/super-reference-city-v2.png';
  for (const morph of ['classic', 'elder', 'super', 'feral', 'huntress', 'young']) {
    for (const style of ['reference', 'legacy-clan']) for (const mask of ['city', 'jungle', 'feral', null]) {
      const appearance = { ...look(morph, style), biomaskId: mask };
      const selected = morph === 'super' && style === 'reference' && mask === 'city';
      const traversal = layer(appearance).find(row => row.id === 'body-head');
      const pit = m.getPitPersonalFighterArtPlan(appearance, loadout).layers.find(row => row.id === 'body-head');
      assert.equal(traversal.src === candidate, selected, `${morph}/${style}/${mask} traversal`);
      assert.equal(pit.src === candidate, selected, `${morph}/${style}/${mask} PIT`);
      assert.deepEqual(traversal.placement, m.hunterBodyPartPlacement(morph, 'head', style));
      if (mask) assert.deepEqual(m.hunterMaskFitV1(appearance).placement, m.hunterMaskRigPlacement(mask, morph, style));
    }
  }
  const city = { ...look(), biomaskId: 'city' };
  const before = m.hunterMaskFitV1(city);
  const reequipped = { ...city, biomaskId: null };
  assert.notEqual(layer(reequipped).find(row => row.id === 'body-head').src, candidate);
  assert.equal(layer({ ...reequipped, biomaskId: 'city' }).find(row => row.id === 'body-head').src, candidate);
  assert.deepEqual(m.hunterMaskFitV1({ ...reequipped, biomaskId: 'city' }), before);
});

test('Homeworld Canvas corrects only the selected biomask and keeps its native source', () => {
  for (const morph of ['classic', 'elder', 'super', 'feral', 'huntress', 'young']) {
    for (const style of ['reference', 'legacy-clan']) {
      const base = look(morph, style), fitted = adjust(base);
      const before = layer(base), after = layer(fitted);
      const oldMask = before.find(row => row.id === 'biomask');
      const mask = after.find(row => row.id === 'biomask');
      assert.equal(mask.src, oldMask.src);
      assert.deepEqual(mask.placement, oldMask.placement);
      assert.equal(mask.z, 62);
      assert.deepEqual(after.filter(row => row.id !== 'biomask'), before.filter(row => row.id !== 'biomask'));
      assert.ok(after.indexOf(mask) < after.findIndex(row => row.id.startsWith('dread-side-')));
      const bare = layer({ ...fitted, biomaskId: null });
      assert.ok(bare.some(row => row.id === 'body-head'));
      assert.ok(!bare.some(row => row.id === 'biomask'));
    }
  }
});

test('Homeworld Canvas carries the correction through both facings and moving head poses', () => {
  const appearance = adjust(look());
  const fit = m.hunterMaskFitV1(appearance);
  for (const facing of [-1, 1]) for (const pose of ['idle', 'run', 'jump', 'climb', 'extract']) {
    const frame = m.solveHunterRig({ pose, facing, phase: .37, speed: 170, extractionProgress: .4 });
    const before = JSON.stringify(frame);
    const mask = layer(appearance, frame).find(row => row.id === 'biomask');
    closeMatrix(mask.matrix, m.multiplyAffine(m.relativeBoneMatrix(frame, bind, 'head'), fit.matrix));
    assert.equal(JSON.stringify(frame), before);
  }
});

test('THE PIT invalidates the active fit plan while preserving unrelated saved settings', () => {
  const appearance = look(), fit = adjust(appearance);
  const before = m.getPitPersonalFighterArtPlan(appearance, loadout);
  const after = m.getPitPersonalFighterArtPlan(fit, loadout);
  assert.notEqual(after, before);
  assert.notEqual(after.key, before.key);
  assert.equal(m.getPitPersonalFighterArtPlan(fit, loadout), after);
  const otherKey = m.nativeBiomaskFitKeyV1('city', 'feral', 'legacy-clan');
  const inactive = { ...fit, biomaskFitsV1: { ...fit.biomaskFitsV1, [otherKey]: { ...m.DEFAULT_BIOMASK_FIT_V1, offsetX: 18 } } };
  assert.equal(m.getPitPersonalFighterArtPlan(inactive, loadout), after);
  assert.deepEqual([...after.requiredSources].sort(), [...before.requiredSources].sort());
  const mask = after.layers.find(row => row.id === 'mask');
  assert.equal(mask.depth, 62);
  assert.deepEqual(mask.fit, m.hunterMaskFitV1(fit).matrix);
  assert.deepEqual(after.layers.filter(row => row.id !== 'mask'), before.layers.filter(row => row.id !== 'mask'));
});

test('THE PIT pose uses the same fitted head matrix without changing combat state', () => {
  const appearance = adjust(look());
  const plan = m.getPitPersonalFighterArtPlan(appearance, loadout);
  const bank = { plan, supports: new Map() };
  const state = m.createPitCombatState('jungle-hunter', 'berserker');
  const fighter = state.fighters[0];
  for (const facing of [-1, 1]) {
    fighter.facing = facing;
    const before = JSON.stringify(state);
    const pose = m.resolvePitPersonalFighterPose(bank, fighter, 23, appearance);
    const expected = m.hunterMaskMatrixV1(appearance, m.relativeBoneMatrix(pose.frame, bind, 'head'));
    closeMatrix(pose.matrices.get('mask'), expected);
    assert.equal(JSON.stringify(state), before);
  }
});
