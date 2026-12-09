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
export { makeGameState, makeEnemy, damageEnemy, updateRegularEnemy, updateHuntRitesV77,
  riteContextV77, riteRuntimeOptionsV112, captureCheckpoint, riteSourceLabelV77 };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { startHuntRiteV77, normalizeRitesOfHuntV77 } from './systems/ritesOfHuntV77';
export { huntRiteMenuSnapshotV77, restoreRitesRuntimeV77 } from './systems/huntRitesRuntimeV77';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true, createElement: () => ({ getContext: () => null }) },
  navigator: { getGamepads: () => [] } });
const r = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

function fixture() {
  const save = r.defaultSave('2026-12-09T08:00:00.000Z'); save.inventory.fieldToolIds = ['flaying-tool'];
  const mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    false, false, 7, save.exploration);
  state.world = { ...state.world, platforms: [], hazards: [], covers: [], climbables: [
    { id: 'legacy-tree', x: 1000, y: 248, width: 132, height: 376, kind: 'tree', routeId: 'canopy',
      climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] },
  ] };
  Object.assign(state.player, { x: 1100, y: 624 - state.player.height, previousY: 624 - state.player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, maskOn: false });
  state.enemies = []; state.elapsed = 1; state.phase = 'tracking';
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  const enemy = r.makeEnemy('body', 'colonial-marine', mission.id, 1120, state.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 1120, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
  state.enemies.push(enemy); r.damageEnemy(state, mission, enemy, 80, 'melee');
  const f = { state, mission, enemy, tick() {
    state.elapsed += .05; r.updateRegularEnemy(state, enemy, mission, .05); r.updateHuntRitesV77(state, .05);
  } };
  for (const action of ['analyze', 'flay', 'carry', 'hang', 'harvest-skull']) complete(f, action);
  return f;
}
function complete(f, action) {
  const support = r.riteRuntimeOptionsV112(f.state).supports[0];
  const started = r.startHuntRiteV77(f.state.huntRites, 'body', action,
    r.riteContextV77(f.state), { supportId: support?.id });
  assert.equal(started.accepted, true, started.message); f.state.huntRites = started.state;
  if (started.state.operation) f.state.riteOperationDamageStart = f.state.damageTaken;
  for (let count = 0; count < 200 && f.state.huntRites.operation; count++) f.tick();
  assert.equal(f.state.huntRites.operation, null);
}
function restore(f, raw = r.captureCheckpoint(f.state, 'resume').huntRites) {
  const checkpoint = r.captureCheckpoint(f.state, 'resume');
  return r.restoreRitesRuntimeV77(plain(raw), raw.runId, f.mission.id,
    plain(checkpoint.enemies), checkpoint.elapsed, r.riteSourceLabelV77, r.riteRuntimeOptionsV112(f.state));
}
function legacyLedger(f, hung) {
  const legacy = plain(r.captureCheckpoint(f.state, 'resume').huntRites);
  delete legacy.corpses[0].suspendedAtV270;
  if (hung === undefined) delete legacy.corpses[0].hung;
  else legacy.corpses[0].hung = hung;
  return legacy;
}

for (const hung of [undefined, false]) test(`an admitted legacy attachment (${hung === undefined ? 'missing' : 'false'} hung) survives a fall, reload and repeat hoist`, () => {
  const f = fixture(), legacy = legacyLedger(f, hung), input = JSON.stringify(legacy);
  const restored = restore(f, legacy); assert.ok(restored, 'the attached legacy trace is accepted');
  assert.equal(JSON.stringify(legacy), input, 'normalization does not mutate the archive');
  f.state.huntRites = restored;
  const originalY = f.enemy.y, supports = f.state.world.climbables;
  f.state.world.climbables = []; f.tick();
  assert.equal(f.state.huntRites.corpses[0].supportId, null);
  for (let i = 0; i < 30; i++) f.tick();
  assert.ok(f.enemy.y > originalY, 'the same real actor falls after its support disappears');
  assert.equal(f.enemy.y + f.enemy.height, f.state.world.floorY);
  const reloaded = restore(f);
  assert.ok(reloaded, 'a former attachment must remain a valid saved trace after detachment');
  assert.equal(reloaded.corpses[0].hung, true);
  assert.equal(reloaded.corpses[0].suspendedAtV270, undefined, 'legacy history invents no fresh swing or blood timer');
  f.state.huntRites = reloaded;
  f.state.world.climbables = supports.map(zone => ({ ...zone, id: 'replacement-tree' }));
  complete(f, 'carry'); f.tick();
  const menu = r.huntRiteMenuSnapshotV77(f.state.huntRites, r.riteContextV77(f.state).actor,
    'body', true, r.riteRuntimeOptionsV112(f.state));
  assert.equal(menu.canHang, true, menu.hangReason); complete(f, 'hang');
  assert.equal(f.state.huntRites.corpses[0].supportId, menu.hangSupportId);
  assert.equal(f.state.huntRites.carryingCorpseId, null);
  assert.equal(f.state.enemies.length, 1); assert.equal(f.state.huntRites.corpses.length, 1);
  assert.deepEqual(plain(f.state.huntRites.completedEventIds), legacy.completedEventIds);
  assert.deepEqual(plain(f.state.huntRites.specimensV112), legacy.specimensV112);
  assert.equal(f.state.huntRites.specimensV112.length, 1);
  assert.equal(f.state.huntRites.honorDelta, legacy.honorDelta);
  assert.equal(f.state.huntRites.corpses[0].analyzed, true);
  assert.equal(f.state.huntRites.corpses[0].flayed, true);
  assert.ok(restore(f), 'the new physical attachment also remains restorable');
});

test('legacy normalization cannot manufacture a missing hang receipt or invent an attachment from an old receipt', () => {
  const f = fixture(), legacy = legacyLedger(f);
  const withoutReceipt = plain(legacy);
  withoutReceipt.completedEventIds = withoutReceipt.completedEventIds.filter(id => id !== 'hang:body');
  assert.equal(restore(f, withoutReceipt), null, 'an attachment still requires its original admitted receipt');
  const withoutAttachment = plain(legacy);
  withoutAttachment.corpses[0].supportId = null; withoutAttachment.corpses[0].hangingAt = null;
  assert.equal(restore(f, withoutAttachment), null, 'a bare receipt does not prove a missing historic flag');
  const falseGeometry = plain(legacy); falseGeometry.corpses[0].hangingAt.y += 1;
  assert.equal(restore(f, falseGeometry), null, 'the attachment must still match the real world socket');
  const badShape = plain(legacy); badShape.corpses[0].hung = 'true';
  assert.equal(restore(f, badShape), null, 'an invalid historic flag remains invalid');
  const ground = plain(legacy);
  ground.corpses[0].supportId = null; ground.corpses[0].hangingAt = null;
  ground.completedEventIds = ground.completedEventIds.filter(id => id !== 'hang:body');
  const normalized = r.normalizeRitesOfHuntV77(ground, ground.runId, ground.missionId);
  assert.ok(normalized); assert.equal(normalized.corpses[0].hung, undefined, 'unattached bodies gain no past ritual');
});
