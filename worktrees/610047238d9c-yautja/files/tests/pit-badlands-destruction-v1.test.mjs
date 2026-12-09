import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
const bundle = await build({ stdin: { contents: `
export * from './app/game/systems/pitCombat';
export * from './app/game/systems/pitBadlandsDestructionV1';
export * from './app/game/pitArenaRendering';`, resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const fresh = () => api.createPitCombatState('user-dek', 'user-kwei', { arenaId: api.BADLANDS_CRYSTAL_ARENA_V1, mode: 'training' });
const ticks = (state, count, input = {}) => { for (let i = 0; i < count; i++) state = api.stepPitCombat(state, [input, {}]); return state; };
function attackCrystal() {
  let state = ticks(fresh(), 20, { left: true });
  for (let f = 0; f < 165; f++) {
    state = api.stepPitCombat(state, [f % 70 === 0 ? { jump: true } : f % 70 === 10 ? { attack: 'heavy' } : {}, {}]);
    if (state.badlandsDestructionV1.crystals[0].phase === 'warning') return state;
  }
  throw new Error('Two real jumping heavy attacks failed to break the crystal.');
}

test('real airborne hitboxes break one crystal, counting each attack once', () => {
  const initial = fresh();
  const state = attackCrystal();
  assert.equal(state.badlandsDestructionV1.broken, 1);
  assert.deepEqual(state.badlandsDestructionV1.crystals.map(c => c.hp), [0, 2, 2]);
  assert.equal(state.badlandsDestructionV1.crystals[0].hits.length, 2);
  assert.equal(initial.badlandsDestructionV1.crystals[0].hp, 2, 'simulation never mutates its input');
  const groundAttacks = ticks(ticks(fresh(), 20, { left: true }), 65, { attack: 'heavy' });
  assert.equal(groundAttacks.badlandsDestructionV1.broken, 0, 'grounded attack does not reach the suspended prop');
});

test('warning and falling are fixed-step, pause-safe, and restore deterministically', () => {
  let state = attackCrystal();
  const serialized = api.serializePitCombat(state);
  assert.deepEqual(api.deserializePitCombat(serialized), state);
  for (let i = 0; i < 5; i++) assert.equal(api.serializePitCombat(state), serialized, 'reading / drawing cannot advance a paused field');
  let restored = api.deserializePitCombat(serialized);
  for (let i = 0; i < 60; i++) {
    state = api.stepPitCombat(state, [{}, {}]); restored = api.stepPitCombat(restored, [{}, {}]);
    assert.deepEqual(restored, state);
    if (i < 35) assert.equal(state.badlandsDestructionV1.crystals[0].phase, 'warning');
  }
  assert.equal(state.badlandsDestructionV1.crystals[0].phase, 'spent');
  assert.equal(state.badlandsDestructionV1.crystals[0].y, 0);
  assert.equal(state.badlandsDestructionV1.impacts, 0, 'standing outside the shadow avoids damage');
  assert.equal(api.rematchPitCombat(state).badlandsDestructionV1.broken, 0);
});

test('falling crystal hits a real hurtbox only once and keeps training nonterminal', () => {
  let state = ticks(attackCrystal(), 10);
  // Place the mannequin below the already broken crystal: attacks remain real.
  state.fighters[1].x = 286;
  const health = state.fighters[1].health;
  state = ticks(state, 80);
  assert.equal(state.fighters[1].health, health - 14);
  assert.equal(state.badlandsDestructionV1.impacts, 1);
  assert.deepEqual(state.badlandsDestructionV1.crystals[0].struckSlots, [1]);
  assert.equal(state.phase, 'round');
  assert.equal(state.matchWinnerId, null);
  assert.deepEqual(api.deserializePitCombat(api.serializePitCombat(state)), state);
});

test('match, other stages and historical snapshots never gain destructible props', () => {
  const duel = api.createPitCombatState('user-dek', 'user-kwei', { arenaId: api.BADLANDS_CRYSTAL_ARENA_V1 });
  assert.equal(duel.badlandsDestructionV1, undefined);
  assert.equal(api.createPitCombatState('user-dek', 'user-kwei', { mode: 'training' }).badlandsDestructionV1, undefined);
  const old = fresh(); delete old.badlandsDestructionV1;
  assert.equal(ticks(api.deserializePitCombat(api.serializePitCombat(old)), 10).badlandsDestructionV1, undefined);
  assert.deepEqual(api.stepPitCombat(duel), api.stepPitCombatV10Compatibility(duel));
});

test('invalid phase, position, duplicate contact, or foreign arena state is rejected on resume', () => {
  const state = attackCrystal();
  const corruptions = [s => s.arenaId = 'the-pit', s => s.rules.mode = 'match', s => s.badlandsDestructionV1.crystals[0].x += 10,
    s => s.badlandsDestructionV1.crystals[0].phaseFrames = 36, s => s.badlandsDestructionV1.crystals[0].hits[1] = s.badlandsDestructionV1.crystals[0].hits[0],
    s => s.badlandsDestructionV1.broken = 2];
  for (const corrupt of corruptions) { const value = structuredClone(state); corrupt(value); assert.throws(() => api.deserializePitCombat(JSON.stringify(value))); }
});

test('render uses the dedicated bitmap with gameplay camera and cannot mutate crystal state', () => {
  const state = attackCrystal(), frozen = api.serializePitCombat(state), draws = [], transforms = [];
  const sprite = { naturalWidth: 1024, naturalHeight: 1536 };
  const bank = { arenaId: state.arenaId, images: new Map([[api.BADLANDS_CRYSTAL_ART_V1, sprite]]), requestedPaths: new Set([api.BADLANDS_CRYSTAL_ART_V1]), failedPaths: new Set(), cancelled: false };
  const context = new Proxy({}, { get: (target, key) => target[key] ?? ((...args) => { if (key === 'drawImage') draws.push(args); if (key === 'translate') transforms.push(args); }) });
  const camera = { arenaId: state.arenaId, centerX: 470, centerY: 270, zoom: 1.1, frame: state.frame, mode: 'fixed', targetZoom: 1.1 };
  assert.deepEqual(api.drawPitArenaForeground(context, state, camera, bank).missingPaths, []);
  assert.equal(draws.length, 3); assert(draws.every(args => args[0] === sprite));
  const expected = api.getPitArenaLayerTransform(state.arenaId, 'P4', camera);
  assert.deepEqual(transforms[0], [expected.translateX, expected.translateY]);
  assert.equal(api.serializePitCombat(state), frozen);
});
