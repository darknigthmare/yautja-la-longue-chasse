import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
  export * from './app/game/userHunterMountAnimations';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', target: 'es2022', write: false,
  outfile: 'carry-tests.cjs', logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', compiled.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;

test('one-shot actions start at their trigger even after a long locomotion session and can be replayed', () => {
  let state = m.createMountedPlayback('walk');
  for (let i = 0; i < 200; i++) state = m.advanceMountedPlayback(state, 100);
  assert.equal(state.cycleMs, 20000);
  state = m.requestMountedAction(state, 'attack');
  assert.equal(state.elapsedMs, 0);
  state = m.advanceMountedPlayback(state, 100);
  assert.equal(state.elapsedMs, 100);
  const frozen = m.advanceMountedPlayback(state, 100, true);
  assert.strictEqual(frozen, state);
  state = m.requestMountedAction(state, 'attack');
  assert.equal(state.elapsedMs, 0, 'same action restarts from its first drawing');
  assert.ok(state.cycleMs >= 20000, 'locomotion clock is independent from the trigger');
});

test('manual inspection reaches every one-shot image and holds its final pose without wrapping', () => {
  const mount = m.USER_HUNTER_MOUNT_ANIMATIONS[0];
  const original = mount.clips.find(clip => clip.id === 'idle');
  const action = { ...original, id: 'attack', loop: false, frames: original.frames.map((frame, i) => ({ ...frame, id: `attack-${i}`, durationMs: 100 })) };
  const pack = { ...mount, clips: [...mount.clips.filter(clip => clip.id !== 'attack'), action] };
  let state = m.requestMountedAction({ ...m.createMountedPlayback('walk'), cycleMs: 25000 }, 'attack');
  const visited = [];
  for (let i = 0; i < action.frames.length; i++) {
    visited.push(m.sampleUserMountAnimation(pack, 'attack', state.elapsedMs).frameIndex);
    state = m.advanceMountedFrame(state, pack);
  }
  assert.deepEqual(visited, action.frames.map((_, i) => i));
  assert.equal(m.sampleUserMountAnimation(pack, 'attack', state.elapsedMs).frameIndex, action.frames.length - 1);
  assert.strictEqual(m.advanceMountedFrame(state, pack), state);
  assert.equal(m.mountedActionDuration(pack, 'attack'), action.frames.length * 100);
});

test('older locomotion packs still work and do not pretend to contain drawn attack frames', () => {
  const mount = m.USER_HUNTER_MOUNT_ANIMATIONS[0];
  const legacy = { ...mount, clips: mount.clips.filter(clip => ['idle', 'walk', 'run'].includes(clip.id)) };
  assert.equal(m.mountedActionClipId(legacy, 'attack'), 'idle');
  assert.equal(m.mountedActionClipId(legacy, 'mount'), 'idle');
  assert.equal(m.mountedActionClipId(legacy, 'run'), 'run');
  assert.equal(m.compileUserHunterMountAnimations({ schemaVersion: 1, artStatus: 'generated-unvalidated', mounts: [legacy] }).length, 1);
});
