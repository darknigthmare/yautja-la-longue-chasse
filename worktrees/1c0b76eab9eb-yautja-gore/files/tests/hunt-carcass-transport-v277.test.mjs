import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const canvasUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
const source = await readFile(canvasUrl, 'utf8');
const bundle = await build({ stdin: { contents: `${source}
export { makeGameState, makeEnemy, damageEnemy, stepGame, updateHuntRitesV77,
  riteContextV77, riteRuntimeOptionsV112, syncCarcassTransportV112, captureCheckpoint, riteSourceLabelV77 };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { startHuntRiteV77 } from './systems/ritesOfHuntV77';
export { restoreRitesRuntimeV77 } from './systems/huntRitesRuntimeV77';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true, createElement: () => ({ getContext: () => null }) },
  navigator: { getGamepads: () => [] } });
const r = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} expected ${b}`);

function fixture() {
  const save = r.defaultSave('2026-12-09T08:00:00.000Z'); save.inventory.fieldToolIds = ['flaying-tool'];
  const mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    false, false, 7, save.exploration);
  state.world = { ...state.world, platforms: [], hazards: [], covers: [], climbables: [] };
  Object.assign(state.player, { x: 1100, y: 624 - state.player.height, previousY: 624 - state.player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, maskOn: false });
  state.enemies = []; state.elapsed = 1; state.phase = 'tracking';
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  const enemy = r.makeEnemy('body', 'colonial-marine', mission.id, 1120, state.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 1120, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
  state.enemies.push(enemy); r.damageEnemy(state, mission, enemy, 80, 'melee');
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const f = { state, mission, enemy, input, tick(count = 1) {
    for (let i = 0; i < count; i++) r.stepGame(state, mission, save.loadout, save.inventory, save.appearance,
      'hunter', input, 1 / 60, () => {});
  } };
  complete(f, 'flay'); return f;
}
function complete(f, action) {
  const result = r.startHuntRiteV77(f.state.huntRites, 'body', action, r.riteContextV77(f.state));
  assert.equal(result.accepted, true, result.message); f.state.huntRites = result.state;
  if (result.state.operation) f.state.riteOperationDamageStart = f.state.damageTaken;
  for (let count = 0; count < 200 && f.state.huntRites.operation; count++) {
    f.state.elapsed += .05; r.updateHuntRitesV77(f.state, .05);
  }
  assert.equal(f.state.huntRites.operation, null);
  // The actual menu handler also synchronizes without advancing simulation time.
  r.syncCarcassTransportV112(f.state);
}
function assertOneBody(f) {
  assert.equal(f.state.enemies.length, 1); assert.equal(f.state.huntRites.corpses.length, 1);
  assert.equal(f.state.enemies[0], f.enemy);
  const corpse = f.state.huntRites.corpses[0];
  assert.equal(corpse.id, f.enemy.id); near(corpse.x, f.enemy.x + f.enemy.width / 2);
  near(corpse.y, f.enemy.y + f.enemy.height);
}

test('picking up the real prepared body keeps its initial anchor and advances it only once per simulation tick', () => {
  const f = fixture(), initial = { x: f.enemy.x, y: f.enemy.y };
  complete(f, 'carry'); near(f.enemy.x, initial.x); near(f.enemy.y, initial.y);
  assert.equal(f.state.huntRites.carryingCorpseId, 'body');
  f.tick();
  const distance = Math.hypot(f.enemy.x - initial.x, f.enemy.y - initial.y);
  assert.ok(distance > 0 && distance <= 6 + 1e-8, 'one 60 Hz tick must not skip the physical pickup path');
  const once = { x: f.enemy.x, y: f.enemy.y };
  r.syncCarcassTransportV112(f.state); r.syncCarcassTransportV112(f.state);
  near(f.enemy.x, once.x); near(f.enemy.y, once.y); assertOneBody(f);
});

test('a native direction reversal moves the carried body continuously while the hunter still has forward inertia', () => {
  const f = fixture(); complete(f, 'carry');
  f.input.keyboardHeld.add('right'); f.tick(5);
  const before = { actor: f.state.player.x, body: f.enemy.x };
  f.input.keyboardHeld.delete('right'); f.input.keyboardHeld.add('left'); f.tick();
  assert.equal(f.state.player.facing, -1);
  assert.ok(f.state.player.x > before.actor, 'this reversal still has the preceding run’s forward momentum');
  const change = f.enemy.x - before.body;
  assert.ok(change < 0 && change >= -6 - 1e-8, `the turn must follow a path, received ${change} px in one tick`);
  assertOneBody(f);
  const paused = { x: f.enemy.x, y: f.enemy.y, elapsed: f.state.elapsed };
  f.state.paused = true; f.tick(10);
  near(f.enemy.x, paused.x); near(f.enemy.y, paused.y); near(f.state.elapsed, paused.elapsed);
  f.state.paused = false;
  for (let i = 0; i < 60; i++) {
    const previous = { x: f.enemy.x, y: f.enemy.y }; f.tick(); assertOneBody(f);
    assert.ok(Math.hypot(f.enemy.x - previous.x, f.enemy.y - previous.y) <= 6 + 1e-8);
  }
  assert.equal(f.state.huntRites.carryingCorpseId, 'body');
  near(f.state.huntRites.corpses[0].x, f.state.player.x + f.state.player.width / 2 - 38);
});

test('turning toward a wall or a low overhang drops the same body before its bounds pass through the obstacle', () => {
  for (const obstacle of [
    { id: 'wall', x: 1082, y: 480, width: 10, height: 144, collision: 'solid' },
    { id: 'overhang', x: 1060, y: 570, width: 32, height: 10, collision: 'solid' },
  ]) {
    const f = fixture(); complete(f, 'carry'); f.tick(10);
    f.state.world.platforms = [obstacle]; f.input.keyboardHeld.add('left');
    for (let i = 0; i < 30 && f.state.huntRites.carryingCorpseId; i++) {
      const previousX = f.enemy.x; f.tick();
      assert.ok(Math.abs(f.enemy.x - previousX) <= 6 + 1e-8);
      assert.ok(f.enemy.x >= obstacle.x + obstacle.width, `${obstacle.id}: body must remain outside the solid face`);
      assertOneBody(f);
    }
    assert.equal(f.state.huntRites.carryingCorpseId, null, `${obstacle.id}: obstruction releases the grip`);
  }
});

test('jumping releases the carried actor onto real ground and recovering it preserves its already harvested skull', () => {
  const f = fixture(); complete(f, 'harvest-skull');
  const history = plain(f.state.huntRites); assert.equal(history.specimensV112.length, 1);
  complete(f, 'carry'); f.tick(10); const bodyX = f.enemy.x;
  f.input.pressed.add('jump'); f.tick();
  assert.equal(f.state.huntRites.carryingCorpseId, null); assert.equal(f.state.player.grounded, false);
  near(f.enemy.x, bodyX); near(f.enemy.y + f.enemy.height, f.state.world.floorY);
  f.tick(90); assert.equal(f.state.player.grounded, true); assertOneBody(f);
  complete(f, 'carry'); f.tick(10); assert.equal(f.state.huntRites.carryingCorpseId, 'body');
  assert.deepEqual(plain(f.state.huntRites.completedEventIds), history.completedEventIds);
  assert.deepEqual(plain(f.state.huntRites.specimensV112), history.specimensV112);
  const checkpoint = r.captureCheckpoint(f.state, 'resume');
  const restored = r.restoreRitesRuntimeV77(plain(checkpoint.huntRites), checkpoint.huntRites.runId, f.mission.id,
    checkpoint.enemies, checkpoint.elapsed, r.riteSourceLabelV77, r.riteRuntimeOptionsV112(f.state));
  assert.ok(restored, 'the real carried anchor and its single specimen remain valid in a saved checkpoint');
});
