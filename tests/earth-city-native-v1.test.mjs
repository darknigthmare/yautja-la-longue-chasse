import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = await readFile(root + 'app/game/HuntCanvas.tsx', 'utf8');
const bundle = await build({ stdin: { contents: source.replace('export default function HuntCanvas', 'function HuntCanvas') + `
export { makeGameState, stepGame, captureCheckpoint, serializeActiveHuntCheckpoint, restoreCheckpoint,
  regularEnemyContactV20, updateEarthPowerSurveillanceV1, stepHuntCustomTerrainV1 };
export { defaultSave } from './save';
export { createEarthContractActionV1 } from './systems/earthRealtimeV1';
export { setEarthPowerControlV1, interactEarthPowerV1 } from './systems/earthPowerGridV1';
export function decodeCitySnapshot(serialized, level) { return deserializeActiveHuntCheckpoint(JSON.parse(serialized), level); }
`, resolveDir: root + 'app/game', loader: 'tsx' }, bundle: true, write: false, format: 'cjs', platform: 'node',
  jsx: 'automatic', loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, structuredClone, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const r = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
function fixture() {
  const save = r.defaultSave('2026-12-11T08:00:00.000Z'), built = r.createEarthContractActionV1('T-NY-SKINNER');
  const make = () => r.makeGameState(built.mission, save.loadout, save.inventory, 'hunter', save.appearance,
    false, false, 1, save.exploration, undefined, undefined, undefined, built.level);
  const state = make();
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const place = id => {
    const node = built.level.powerGridV1.nodes.find(node => node.id === id);
    Object.assign(state.player, { x: node.x + node.width / 2 - state.player.width / 2,
      y: state.world.floorY - state.player.height, previousY: state.world.floorY - state.player.height,
      velocityX: 0, velocityY: 0, grounded: true, climbing: false });
  };
  return { save, built, state, make, input, place, tick() {
    r.stepGame(state, built.mission, save.loadout, save.inventory, save.appearance, 'hunter', input, 1 / 60, () => {});
  } };
}

test('native interaction cuts and restores the nearest source exactly once per input press', () => {
  const f = fixture(); f.place('city-main');
  f.input.pressed.add('interact'); f.tick();
  assert.ok(f.state.earthPowerV1.disabledIds.includes('city-main'));
  for (let frame = 0; frame < 5; frame++) f.tick();
  assert.ok(f.state.earthPowerV1.disabledIds.includes('city-main'));
  f.input.pressed.add('interact'); f.tick();
  assert.equal(f.state.earthPowerV1.disabledIds.includes('city-main'), false);
});

test('native checkpoint codec restores city circuits and manual exits, rejecting another graph', () => {
  const f = fixture(), grid = f.built.level.powerGridV1;
  f.state.earthPowerV1 = r.setEarthPowerControlV1(grid, f.state.earthPowerV1, 'city-main', false, 1);
  f.place('service-door'); f.state.elapsed = 2;
  f.state.earthPowerV1 = r.interactEarthPowerV1(grid, f.state.earthPowerV1, f.state.player, 2).state;
  const checkpoint = r.captureCheckpoint(f.state, 'resume');
  const snapshot = r.serializeActiveHuntCheckpoint(checkpoint, 0);
  const decoded = r.decodeCitySnapshot(JSON.stringify(snapshot), f.built.level);
  assert.ok(decoded, 'the production codec accepts its own snapshot');
  const resumed = r.restoreCheckpoint(f.make(), decoded.checkpoint, 'resume');
  assert.deepEqual(plain(resumed.earthPowerV1.disabledIds), ['city-main']);
  assert.deepEqual(plain(resumed.earthPowerV1.manualDoorIds), ['service-door']);
  checkpoint.earthPowerV1.gridId = 'another-city';
  assert.equal(r.decodeCitySnapshot(JSON.stringify(r.serializeActiveHuntCheckpoint(checkpoint, 0)), f.built.level), null);
});

test('native sight responds to a blackout while thermal contact remains unchanged', () => {
  const f = fixture();
  f.state.world = { ...f.state.world, covers: [], platforms: [] };
  const enemy = { ...f.state.enemies[0], kind: 'yautja', x: 230, y: 510, width: 52, height: 114, facing: 1 };
  Object.assign(f.state.player, { x: 350, y: 510, width: 52, height: 114, cloaked: false, velocityX: 0 });
  const online = r.regularEnemyContactV20(f.state, enemy, f.state.player);
  f.state.earthPowerV1 = r.setEarthPowerControlV1(f.built.level.powerGridV1, f.state.earthPowerV1, 'city-main', false, 1);
  const offline = r.regularEnemyContactV20(f.state, enemy, f.state.player);
  assert.ok(offline.visualContact < online.visualContact);
  assert.equal(offline.thermalContact, online.thermalContact);
});

test('native camera reports a witnessed street position; a cut stops fresh alarm reports without erasing memory', () => {
  const f = fixture(), camera = f.built.level.powerGridV1.nodes.find(node => node.kind === 'camera');
  f.state.world = { ...f.state.world, platforms: [], covers: [] };
  Object.assign(f.state.player, { x: camera.sensor.x + 30, y: f.state.world.floorY - f.state.player.height,
    cloaked: false, grounded: true });
  f.state.elapsed = .1;
  const guard = f.state.enemies.find(enemy => enemy.kind === 'human');
  assert.ok(guard); guard.active = true; guard.x = f.state.player.x + 240;
  r.updateEarthPowerSurveillanceV1(f.state);
  assert.ok(f.state.earthPowerAlarmUntilV1 > f.state.elapsed);
  const known = plain(f.state.aiBrains[guard.id].lastKnownTarget);
  assert.ok(known);
  f.state.earthPowerV1 = r.setEarthPowerControlV1(f.built.level.powerGridV1, f.state.earthPowerV1, 'city-main', false, .2);
  f.state.earthPowerNextAlarmAtV1 = 0; f.state.earthPowerAlarmUntilV1 = 0; f.state.elapsed = 1;
  r.updateEarthPowerSurveillanceV1(f.state);
  assert.equal(f.state.earthPowerAlarmUntilV1, 0);
  assert.deepEqual(plain(f.state.aiBrains[guard.id].lastKnownTarget), known);
});
