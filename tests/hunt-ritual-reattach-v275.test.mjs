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
export { makeGameState, makeEnemy, damageEnemy, hurtPlayer, updateHuntRitesV77,
  riteContextV77, riteRuntimeOptionsV112, syncCarcassTransportV112, captureCheckpoint, riteSourceLabelV77 };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { startHuntRiteV77, stepHuntRiteV77, createRitesOfHuntV77, registerRitePreyV77, discoverHuntRiteV77 } from './systems/ritesOfHuntV77';
export { huntFieldWorkSoundsV112 } from './systems/huntFieldFeedbackV112';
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
    { id: 'reattach-tree', x: 1000, y: 248, width: 132, height: 376, kind: 'tree', routeId: 'canopy',
      climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] },
  ] };
  Object.assign(state.player, { x: 1100, y: 624 - state.player.height, previousY: 624 - state.player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, maskOn: false });
  state.enemies = []; state.elapsed = 1; state.phase = 'tracking';
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  const enemy = r.makeEnemy('body', 'colonial-marine', mission.id, 1120, state.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 1120, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
  state.enemies.push(enemy); r.damageEnemy(state, mission, enemy, 80, 'melee');
  return { state, mission, enemy, tick() { state.elapsed += .05; r.updateHuntRitesV77(state, .05); } };
}
function start(f, action) {
  const support = r.riteRuntimeOptionsV112(f.state).supports[0];
  const result = r.startHuntRiteV77(f.state.huntRites, 'body', action, r.riteContextV77(f.state), { supportId: support?.id });
  assert.equal(result.accepted, true, result.message); f.state.huntRites = result.state;
  if (result.state.operation) f.state.riteOperationDamageStart = f.state.damageTaken;
}
function finish(f) {
  for (let count = 0; count < 200 && f.state.huntRites.operation; count++) f.tick();
  assert.equal(f.state.huntRites.operation, null); r.syncCarcassTransportV112(f.state);
}
function complete(f, action) {
  start(f, action); finish(f);
  if (action === 'carry') {
    // Transport now follows the real actor over simulation time. This fixture
    // intentionally reacquires a just-detached body before its fall is stepped;
    // let that native transport reach the grip before testing a new hoist.
    const actor = r.riteContextV77(f.state).actor;
    const atGrip = () => Math.hypot(f.enemy.x + f.enemy.width / 2 - actor.x - f.state.player.facing * 38,
      f.enemy.y + f.enemy.height - actor.y) < 1e-8;
    for (let count = 0; count < 20 && !atGrip() && f.state.huntRites.carryingCorpseId === 'body'; count++) f.tick();
    assert.equal(f.state.huntRites.carryingCorpseId, 'body', 'the native carry remains admitted');
    assert.ok(atGrip(), 'native transport reaches its grip within the bounded setup time');
  }
}
function staged() { const f = fixture(); complete(f, 'analyze'); complete(f, 'flay'); complete(f, 'carry'); complete(f, 'hang'); return f; }
function detach(f, nextSupportId = 'reattach-tree') {
  const original = f.state.world.climbables;
  f.state.world.climbables = []; f.tick();
  assert.equal(f.state.huntRites.corpses[0].supportId, null);
  f.state.world.climbables = original.map(zone => ({ ...zone, id: nextSupportId }));
}
function restoreLedger(f) {
  const checkpoint = r.captureCheckpoint(f.state, 'resume');
  return r.restoreRitesRuntimeV77(plain(checkpoint.huntRites), checkpoint.huntRites.runId, f.mission.id,
    checkpoint.enemies, checkpoint.elapsed, r.riteSourceLabelV77, r.riteRuntimeOptionsV112(f.state));
}

test('a detached real corpse can be hauled onto a new socket without a second ritual or specimen', () => {
  const f = staged(); complete(f, 'harvest-skull');
  const ledger = plain(f.state.huntRites), firstAttachment = ledger.corpses[0].suspendedAtV270;
  detach(f, 'replacement-tree'); complete(f, 'carry');
  const menu = r.huntRiteMenuSnapshotV77(f.state.huntRites, r.riteContextV77(f.state).actor,
    'body', true, r.riteRuntimeOptionsV112(f.state));
  assert.equal(menu.canHang, true, menu.hangReason); complete(f, 'hang');
  const next = f.state.huntRites;
  assert.equal(next.corpses[0].supportId, menu.hangSupportId);
  assert.equal(next.carryingCorpseId, null);
  assert.ok(next.corpses[0].suspendedAtV270 > firstAttachment, 'settling follows the new physical attachment');
  assert.equal(f.state.enemies.length, 1);
  assert.deepEqual(plain(next.completedEventIds), ledger.completedEventIds);
  assert.deepEqual(plain(next.specimensV112), ledger.specimensV112);
  assert.equal(next.honorDelta, ledger.honorDelta);
  assert.equal(next.corpses[0].analyzed, true); assert.equal(next.corpses[0].flayed, true);
  assert.ok(restoreLedger(f), 'reattachment is a valid checkpoint with the original history');
  assert.equal(r.startHuntRiteV77(next, 'body', 'hang', r.riteContextV77(f.state), { supportId: menu.hangSupportId }).accepted, false,
    'an already attached corpse cannot be attached again');
});

test('damage cancels a repeated hoist and the same body can be picked up and reattached afterwards', () => {
  const f = staged(), events = plain(f.state.huntRites.completedEventIds);
  detach(f); complete(f, 'carry'); start(f, 'hang');
  for (let i = 0; i < 12; i++) f.tick();
  f.state.player.invulnerability = 0; r.hurtPlayer(f.state, 10, f.mission); f.tick();
  assert.equal(f.state.huntRites.operation, null);
  assert.equal(f.state.huntRites.corpses[0].supportId, null);
  assert.equal(f.state.huntRites.carryingCorpseId, null);
  assert.deepEqual(plain(f.state.huntRites.completedEventIds), events);
  complete(f, 'carry'); complete(f, 'hang');
  assert.ok(f.state.huntRites.corpses[0].supportId);
  assert.deepEqual(plain(f.state.huntRites.completedEventIds), events);
});

test('a paused and serialized repeat hoist resumes the same operation and keeps one hang receipt', () => {
  const f = staged(); detach(f); complete(f, 'carry'); start(f, 'hang');
  for (let i = 0; i < 15; i++) f.tick();
  const before = plain(f.state.huntRites);
  const suspended = r.stepHuntRiteV77(f.state.huntRites, .05, { ...r.riteContextV77(f.state), suspended: true });
  assert.equal(suspended.state, f.state.huntRites);
  const restored = restoreLedger(f); assert.ok(restored);
  assert.deepEqual(plain(restored.operation), before.operation); f.state.huntRites = restored;
  finish(f);
  assert.ok(f.state.huntRites.corpses[0].supportId);
  assert.deepEqual(plain(f.state.huntRites.completedEventIds), before.completedEventIds);
  assert.ok(restoreLedger(f));
});

test('an old hang receipt does not bypass a missing support, occupied hands, footing, obstruction or mass limit', () => {
  const f = staged(); detach(f);
  const support = r.riteRuntimeOptionsV112(f.state).supports[0];
  const attempt = context => r.startHuntRiteV77(f.state.huntRites, 'body', 'hang', context, { supportId: support.id });
  assert.equal(attempt(r.riteContextV77(f.state)).accepted, false, 'the body must actually be carried');
  complete(f, 'carry');
  const context = r.riteContextV77(f.state);
  for (const overrides of [
    { grounded: false }, { climbing: true }, { worksiteBlocked: () => true }, { supports: [] },
    { supports: [{ ...support, maximumMass: 1 }] },
  ]) assert.equal(attempt({ ...context, ...overrides }).accepted, false);
  const started = attempt(context); assert.equal(started.accepted, true);
  const stopped = r.stepHuntRiteV77(started.state, .05, { ...context, supports: [] });
  assert.equal(stopped.state.operation, null); assert.equal(stopped.state.corpses[0].supportId, null);
  assert.deepEqual(plain(stopped.state.completedEventIds), plain(f.state.huntRites.completedEventIds));
});

test('rehanging preserves the previous dishonor and witnesses instead of charging or recording them again', () => {
  const proof = { id: 'unworthy', sourceEnemyId: 'colonial-marine', label: 'Proie protégée', kind: 'human',
    x: 0, y: 200, health: 0, defeated: true, active: true, worthy: false, protectedPrey: true, defeatedAt: 0 };
  const context = { runId: 'rules', missionId: 'test', actor: { x: 0, y: 200 }, health: 100,
    suspended: false, flayingToolOwned: true, grounded: true, climbing: false, prey: [proof],
    supports: [{ id: 'socket', x: 0, y: 80, suitable: true, maximumMass: 170 }] };
  let state = r.registerRitePreyV77(r.createRitesOfHuntV77('rules', 'test'), proof, context).state;
  const doAction = (action, confirmed = true) => {
    const result = r.startHuntRiteV77(state, proof.id, action, context, { supportId: 'socket', confirmDishonor: confirmed });
    assert.equal(result.accepted, true, result.message); state = result.state;
    for (let i = 0; i < 100 && state.operation; i++) state = r.stepHuntRiteV77(state, .05, context).state;
    assert.equal(state.operation, null);
  };
  doAction('flay'); doAction('carry'); doAction('hang');
  const witness = { id: 'witness', kind: 'human', position: { x: 20, y: 200 }, alive: true, lineOfSight: true };
  const discovery = r.discoverHuntRiteV77(state, proof.id, witness, context); assert.equal(discovery.accepted, true); state = discovery.state;
  const history = plain(state);
  // The runtime's missing-support transition only clears the present attachment.
  state = { ...state, corpses: state.corpses.map(corpse => ({ ...corpse, supportId: null, hangingAt: null, y: 200 })) };
  doAction('carry');
  assert.equal(r.startHuntRiteV77(state, proof.id, 'hang', context, { supportId: 'socket' }).accepted, false,
    'explicit dishonor confirmation is still required');
  doAction('hang');
  assert.equal(state.corpses[0].supportId, 'socket');
  assert.equal(state.honorDelta, history.honorDelta); assert.equal(state.honorDelta, -30);
  assert.deepEqual(plain(state.completedEventIds), history.completedEventIds);
  assert.deepEqual(plain(state.corpses[0].witnesses), history.corpses[0].witnesses);
  assert.equal(r.discoverHuntRiteV77(state, proof.id, witness, context).accepted, false);
  assert.equal(state.fear, history.fear); assert.equal(state.awareness, history.awareness);
});

test('only the final real attachment emits the repeat hoist locking cue, never its old receipt or interruption', () => {
  const f = staged(); detach(f); complete(f, 'carry'); start(f, 'hang');
  f.state.soundEvents = [];
  const observe = () => ({ operation: f.state.huntRites.operation,
    completedEventIds: [...f.state.huntRites.completedEventIds],
    corpses: f.state.huntRites.corpses.map(({ id, supportId }) => ({ id, supportId })) });
  const sounds = [];
  while (f.state.huntRites.operation) {
    const before = observe(); f.tick();
    sounds.push(...r.huntFieldWorkSoundsV112(before, f.state.huntRites));
  }
  assert.equal(sounds.filter(sound => sound === 'field-secure').length, 1);
  assert.equal(f.state.soundEvents.filter(sound => sound === 'field-secure').length, 1,
    'the native ritual updater forwards one real locking cue');
  const attached = observe(); assert.deepEqual(plain(r.huntFieldWorkSoundsV112(attached, attached)), []);
  detach(f); complete(f, 'carry'); start(f, 'hang');
  for (let i = 0; i < 10; i++) f.tick();
  const before = observe();
  f.state.soundEvents = [];
  f.state.player.invulnerability = 0; r.hurtPlayer(f.state, 10, f.mission); f.tick();
  assert.equal(f.state.huntRites.operation, null);
  assert.deepEqual(plain(r.huntFieldWorkSoundsV112(before, f.state.huntRites)), []);
  assert.equal(f.state.soundEvents.filter(sound => sound === 'field-secure').length, 0);
  const restored = restoreLedger(f); assert.ok(restored);
  assert.deepEqual(plain(r.huntFieldWorkSoundsV112(restored, restored)), []);
});
