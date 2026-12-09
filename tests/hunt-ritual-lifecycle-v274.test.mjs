import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const canvasUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
const source = await readFile(canvasUrl, 'utf8');
const built = await build({ stdin: { contents: `${source}
export { makeGameState, makeEnemy, damageEnemy, updateHuntRitesV77,
  riteContextV77, riteRuntimeOptionsV112, syncCarcassTransportV112, currentHuntFieldWorkV112,
  drawHuntRiteCorpsesV77, createEmptyHunterAssetBank, captureCheckpoint, riteSourceLabelV77 };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { startHuntRiteV77 } from './systems/ritesOfHuntV77';
export { huntRiteMenuSnapshotV77, restoreRitesRuntimeV77 } from './systems/huntRitesRuntimeV77';
export { describeSuspendedCorpseV270 } from './systems/huntRitualPresentationV270';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true, createElement: () => ({ getContext: () => null }) },
  navigator: { getGamepads: () => [] } });
const r = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

function fixture() {
  const save = r.defaultSave('2026-12-08T12:00:00.000Z'); save.inventory.fieldToolIds = ['flaying-tool'];
  const mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    false, false, 7, save.exploration);
  state.world = { ...state.world, platforms: [], hazards: [], covers: [], climbables: [
    { id: 'lifecycle-tree', x: 1000, y: 248, width: 132, height: 376, kind: 'tree', routeId: 'canopy',
      climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] },
  ] };
  Object.assign(state.player, { x: 1100, y: 624 - state.player.height, previousY: 624 - state.player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, maskOn: false });
  state.enemies = []; state.elapsed = 1; state.phase = 'tracking';
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  const f = { state, save, mission, tick() { state.elapsed += .05; r.updateHuntRitesV77(state, .05); } };
  f.enemy = defeat(f, 'body'); return f;
}
function defeat(f, id) {
  const enemy = r.makeEnemy(id, 'colonial-marine', f.mission.id, 1120, f.state.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 1120, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
  f.state.enemies.push(enemy); r.damageEnemy(f.state, f.mission, enemy, 80, 'melee'); return enemy;
}
function start(f, action, id = 'body') {
  const support = r.riteRuntimeOptionsV112(f.state).supports[0];
  const result = r.startHuntRiteV77(f.state.huntRites, id, action, r.riteContextV77(f.state), { supportId: support.id });
  assert.equal(result.accepted, true, result.message); f.state.huntRites = result.state;
  if (result.state.operation) f.state.riteOperationDamageStart = f.state.damageTaken;
}
function finish(f) {
  for (let count = 0; count < 200 && f.state.huntRites.operation; count++) f.tick();
  assert.equal(f.state.huntRites.operation, null); r.syncCarcassTransportV112(f.state);
}
function complete(f, action, id = 'body') { start(f, action, id); finish(f); }
function hang(f) { complete(f, 'flay'); complete(f, 'carry'); complete(f, 'hang'); }
function pose(f) {
  return r.describeSuspendedCorpseV270({ corpse: f.state.huntRites.corpses.find(c => c.id === 'body'),
    width: f.enemy.width, height: f.enemy.height, elapsed: f.state.elapsed });
}
function headIsMasked(f) {
  const calls = [], values = { globalAlpha: 1 };
  const context = new Proxy(values, {
    get(target, property) { return property in target ? target[property] : (...args) => { calls.push([property, ...args]); }; },
    set(target, property, value) { target[property] = value; return true; },
  });
  const assets = r.createEmptyHunterAssetBank();
  assets.flayedHumanV270 = { naturalWidth: 1024, naturalHeight: 1536 };
  r.drawHuntRiteCorpsesV77(context, f.state, assets);
  const scale = pose(f).bodyHeight / (1514 - 30);
  return calls.some(([op, , , width, height]) => op === 'rect' &&
    Math.abs(width - 190 * scale) < 1e-8 && Math.abs(height - 195 * scale) < 1e-8);
}
function nextDrip(f) {
  for (let count = 0; count < 40; count++) {
    f.state.goreParticles = []; f.tick();
    const currentPose = pose(f);
    const drips = f.state.goreParticles.filter(particle => [currentPose.head, currentPose.neck].some(origin =>
      Math.hypot(particle.x - origin.x, particle.y - origin.y) < 1e-8));
    if (drips.length) { assert.equal(drips.length, 1); return { particle: drips[0], pose: currentPose }; }
  }
  assert.fail('The recent, attached native corpse must produce a timed drip.');
}
function samePoint(actual, expected) {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-8,
    `emission (${actual.x}, ${actual.y}) must match visible anatomy (${expected.x}, ${expected.y})`);
}

test('a live skull extraction on an admitted suspended body switches drips to the visibly severed neck before its receipt', () => {
  const f = fixture(); hang(f); start(f, 'harvest-skull');
  const before = nextDrip(f);
  assert.ok(r.currentHuntFieldWorkV112(f.state).progress < .44);
  assert.equal(headIsMasked(f), false); samePoint(before.particle, before.pose.head);
  while (r.currentHuntFieldWorkV112(f.state).progress < .5) f.tick();
  const separated = nextDrip(f);
  assert.equal(headIsMasked(f), true);
  assert.equal(f.state.huntRites.completedEventIds.includes('harvest-skull:body'), false);
  samePoint(separated.particle, separated.pose.neck);
  finish(f); const confirmed = nextDrip(f);
  assert.equal(headIsMasked(f), true); samePoint(confirmed.particle, confirmed.pose.neck);
  assert.equal(f.state.huntRites.completedEventIds.filter(id => id === 'harvest-skull:body').length, 1);
});

test('interruption before a skull receipt restores the visible head and its emitter without granting a specimen', () => {
  const f = fixture(); hang(f); start(f, 'harvest-skull');
  while (r.currentHuntFieldWorkV112(f.state).progress < .5) f.tick();
  assert.equal(headIsMasked(f), true);
  f.state.damageTaken++; f.tick();
  assert.equal(f.state.huntRites.operation, null); assert.equal(headIsMasked(f), false);
  const resumed = nextDrip(f); samePoint(resumed.particle, resumed.pose.head);
  assert.equal(f.state.huntRites.specimensV112.length, 0);
  assert.equal(f.state.huntRites.completedEventIds.includes('harvest-skull:body'), false);
});

test('erasing a suspended body frees its real socket for a second admitted body while preserving the original receipts', () => {
  const f = fixture(); hang(f); complete(f, 'erase');
  const erased = f.state.huntRites.corpses.find(c => c.id === 'body');
  assert.equal(erased.erased, true);
  const receipts = plain(f.state.huntRites.completedEventIds);
  defeat(f, 'body-2'); complete(f, 'flay', 'body-2'); complete(f, 'carry', 'body-2');
  const menu = r.huntRiteMenuSnapshotV77(f.state.huntRites, r.riteContextV77(f.state).actor,
    'body-2', true, r.riteRuntimeOptionsV112(f.state));
  assert.equal(menu.canHang, true, menu.hangReason);
  complete(f, 'hang', 'body-2');
  const second = f.state.huntRites.corpses.find(c => c.id === 'body-2');
  assert.equal(second.supportId, r.riteRuntimeOptionsV112(f.state).supports[0].id);
  for (const receipt of receipts) assert.equal(f.state.huntRites.completedEventIds.filter(id => id === receipt).length, 1);
  assert.equal(f.state.huntRites.completedEventIds.filter(id => id === 'hang:body-2').length, 1);
  const checkpoint = r.captureCheckpoint(f.state, 'resume');
  assert.ok(r.restoreRitesRuntimeV77(plain(checkpoint.huntRites), checkpoint.huntRites.runId, f.mission.id,
    checkpoint.enemies, checkpoint.elapsed, r.riteSourceLabelV77, r.riteRuntimeOptionsV112(f.state)),
  'reusing a freed support must remain a valid checkpoint');
});

test('a normally erased hanging body already stops generating new blood', () => {
  const f = fixture(); hang(f); complete(f, 'erase');
  f.state.goreParticles = [];
  for (let count = 0; count < 30; count++) f.tick();
  assert.equal(f.state.goreParticles.length, 0);
  assert.equal(pose(f), null);
});

test('a valid older erased-body checkpoint releases its historic attachment even when that support is gone', () => {
  const f = fixture(); hang(f);
  const attachment = plain(f.state.huntRites.corpses[0]);
  complete(f, 'erase');
  const checkpoint = r.captureCheckpoint(f.state, 'resume');
  const legacy = plain(checkpoint.huntRites);
  // V270–V273 kept this exact admitted attachment after erase completed.
  Object.assign(legacy.corpses[0], { supportId: attachment.supportId, hangingAt: attachment.hangingAt });
  const before = JSON.stringify(legacy), options = { ...r.riteRuntimeOptionsV112(f.state), supports: [] };
  const restore = raw => r.restoreRitesRuntimeV77(raw, checkpoint.huntRites.runId, f.mission.id,
    checkpoint.enemies, checkpoint.elapsed, r.riteSourceLabelV77, options);
  const restored = restore(legacy);
  assert.ok(restored, 'an erased body does not require the old structural socket to remain');
  assert.equal(JSON.stringify(legacy), before, 'restoring never mutates the saved input');
  assert.equal(restored.corpses[0].supportId, null); assert.equal(restored.corpses[0].hangingAt, null);
  assert.equal(restored.corpses[0].hung, true);
  assert.equal(restored.corpses[0].suspendedAtV270, attachment.suspendedAtV270);
  assert.deepEqual(plain(restored.completedEventIds), legacy.completedEventIds);
  assert.ok(restore(plain(restored)), 'the normalized checkpoint can itself be restored');
  const forged = plain(legacy); forged.completedEventIds = forged.completedEventIds.filter(id => id !== 'erase:body');
  assert.equal(restore(forged), null, 'a missing real erase receipt still fails validation');
});
