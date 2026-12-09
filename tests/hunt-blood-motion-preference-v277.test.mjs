import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';
import { createHuntBloodBurstV270, stepHuntBloodV270 } from '../app/game/systems/huntBloodV270.ts';

const source = await readFile(new URL('../app/game/HuntCanvas.tsx', import.meta.url), 'utf8');
const bundle = await build({ stdin: { contents: `${source}
export { makeGameState, stepGame };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const r = compiled.exports;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} expected ${b}`);
const burst = () => createHuntBloodBurstV270({ x: 120, y: 80, source: 'yautja', intensity: 'trophy', seed: 277 });
const xy = particles => Array.from(particles, p => ({ x: p.x, y: p.y }));

test('enabling reduced motion stops an existing burst at its current position and consumes its remaining fade', () => {
  const world = { floorY: 600, platforms: [] };
  const flying = stepHuntBloodV270(burst(), .05, world);
  assert.notDeepEqual(xy(flying), xy(burst()));
  let quiet = stepHuntBloodV270(flying, .05, { ...world, reducedMotion: true });
  assert.equal(quiet.length, flying.length);
  assert.deepEqual(xy(quiet), xy(flying));
  for (let i = 0; i < quiet.length; i++) {
    assert.equal(quiet[i].velocityX, 0); assert.equal(quiet[i].velocityY, 0);
    assert.ok(quiet[i].life <= .22); near(quiet[i].maxLife, flying[i].maxLife);
    assert.ok(quiet[i].life < flying[i].life);
  }
  const positions = xy(quiet);
  quiet = stepHuntBloodV270(quiet, .05, world);
  assert.deepEqual(xy(quiet), positions, 'restoring motion cannot restart an old trajectory');
  for (let i = 0; i < 5; i++) quiet = stepHuntBloodV270(quiet, .05, world);
  assert.equal(quiet.length, 0);
  assert.notDeepEqual(xy(stepHuntBloodV270(burst(), .05, world)), xy(burst()), 'future bursts retain normal motion');
});

test('reduced motion preserves a real stain attachment and quietly fades it when its support disappears', () => {
  const particle = { ...burst()[0], x: 120, y: 148, radius: 2, velocityX: 0, velocityY: 90, life: 1, maxLife: 1 };
  const [caught] = stepHuntBloodV270([particle], .05,
    { floorY: 600, platforms: [{ id: 'rail', x: 100, y: 154, width: 80 }] });
  assert.equal(caught.surfaceId, 'rail'); assert.equal(caught.settled, true);
  const world = { floorY: 600, reducedMotion: true, platforms: [{ id: 'rail', x: 145, y: 180, width: 80 }] };
  assert.deepEqual(stepHuntBloodV270([caught], 0, world), [caught], 'pause does not move or age a stain');
  const [moved] = stepHuntBloodV270([caught], .05, world);
  near(moved.x, 165); near(moved.y, 179.5); assert.equal(moved.settled, true);
  const [released] = stepHuntBloodV270([moved], .05, { ...world, platforms: [] });
  assert.equal(released.settled, false); assert.equal(released.surfaceId, undefined);
  near(released.x, moved.x); near(released.y, moved.y);
  assert.equal(released.velocityY, 0); assert.ok(released.life <= .22);
  near(released.maxLife, caught.maxLife);
});

test('the native hunt applies a live motion preference after pause without moving old blood on the first resumed tick', () => {
  const save = r.defaultSave('2026-12-09T08:00:00.000Z'), mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    false, false, 0, save.exploration);
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.enemies = []; state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const tick = () => r.stepGame(state, mission, save.loadout, save.inventory, save.appearance, 'hunter', input, 1 / 60, () => {});
  state.goreParticles = burst(); tick();
  assert.notDeepEqual(xy(state.goreParticles), xy(burst()));
  const flying = JSON.parse(JSON.stringify(state.goreParticles));
  state.paused = true; state.reducedMotionV270 = true;
  for (let i = 0; i < 15; i++) tick();
  assert.deepEqual(JSON.parse(JSON.stringify(state.goreParticles)), flying);
  input.pressed.add('pause'); tick();
  assert.equal(state.paused, false);
  assert.deepEqual(xy(state.goreParticles), xy(flying));
  assert.ok(state.goreParticles.every(p => p.velocityX === 0 && p.velocityY === 0 && p.life <= .22));
  for (let i = 0; i < 15; i++) tick();
  assert.equal(state.goreParticles.length, 0);
});
