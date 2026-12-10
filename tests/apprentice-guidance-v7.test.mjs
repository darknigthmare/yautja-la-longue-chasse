import assert from 'node:assert/strict';
import test from 'node:test';
import { apprenticeTrialQaV5, apprenticeTrialFixtureV5, apprenticeTrialBrowserGlobalsV5 } from './helpers/apprentice-trial-v5-fixture.mjs';
import { withApprenticeSpawnSeedV7 } from './helpers/apprentice-twenty-v7.mjs';

/** Decision-boundary tests, not played fights. Native actors/mission records
 * are admitted in explicit positions, then the actual perception, damage
 * resolver and field projection are called. Played twenty-person scenarios
 * and browser presentation have separate receipts. */
const restore = apprenticeTrialBrowserGlobalsV5(); test.after(restore);
const qa = await apprenticeTrialQaV5({ modules: ['app/game/systems/apprenticeTrialGuidanceV7.ts'] });
const native = qa.load('app/game/systems/apprenticeTrialNativeV5.ts');
const field = qa.load('app/game/systems/apprenticeTrialGuidanceV7.ts');
const input = t => ({ player: t.state.player, world: t.state.world, enemies: t.state.enemies,
  enemyBrains: t.state.aiBrains, covers: t.state.world.covers.filter(cover => !t.state.brokenPillarIds.has(cover.id)) });
const guidance = t => field.apprenticeTrialFieldGuidanceV7(t.state.insertion, input(t));
function observe(t) {
  t.state.elapsed += 1 / 60;
  native.stepApprenticeTrialNativeV5(t.state.insertion.apprenticeTrialV5, t.state.insertion,
    { ...input(t), elapsed: t.state.elapsed, delta: 1 / 60 });
}
function boundary(id = 'apprentice-velka') {
  const f = apprenticeTrialFixtureV5(qa, { id }), t = withApprenticeSpawnSeedV7(() => f.admitted());
  // The starting scene is an admission used to exercise perception boundaries.
  t.state.world.platforms = []; t.state.world.covers = [];
  t.pupil.x = t.enemy.x - 180; t.pupil.y = t.state.world.floorY - t.pupil.height;
  t.witness.x = t.enemy.x + 180; t.witness.y = t.state.world.floorY - t.witness.height;
  t.state.player.x = t.pupil.x - 90; t.state.player.y = t.pupil.y;
  t.state.player.grounded = true;
  t.pupil.order = 'hold'; t.witness.order = 'hold';
  observe(t); return { f, t };
}
function strike(t, amount, attacker = t.pupil.id) {
  t.state.elapsed += .05;
  qa.canvas.damageEnemy(t.state, t.mission, t.enemy, amount, 'melee', attacker);
}

test('projection and repeated snapshots never change trial, orders, health or clocks', () => {
  const { t } = boundary();
  const before = JSON.stringify({ insertion: t.state.insertion, player: t.state.player, enemies: t.state.enemies,
    brains: t.state.aiBrains, world: t.state.world, elapsed: t.state.elapsed });
  const first = guidance(t);
  for (let i = 0; i < 10; i++) assert.deepEqual(guidance(t), first);
  assert.equal(first.code, 'observe-before-strike');
  assert.equal(JSON.stringify({ insertion: t.state.insertion, player: t.state.player, enemies: t.state.enemies,
    brains: t.state.aiBrains, world: t.state.world, elapsed: t.state.elapsed }), before);
  assert.deepEqual(qa.canvas.snapshot(t.state, t.mission).apprenticeTrialGuidanceV7, first,
    'the real HuntCanvas snapshot exposes this same projection');
});

test('a hidden opponent supplies no live damage, position or witness view', () => {
  const { t } = boundary();
  const row = t.state.insertion.apprenticeTrialV5.opponents[0]; assert.ok(row);
  t.state.world.platforms = [{ id: 'admitted-opaque-wall', x: t.enemy.x - 60,
    y: t.state.world.floorY - 500, width: 35, height: 520, collision: 'solid', kind: 'stone' }];
  const hidden = guidance(t);
  assert.equal(hidden.code, 'sight-lost'); assert.equal(hidden.damage, null);
  assert.equal(hidden.witness.state, 'unconfirmed');
  t.enemy.x += 130; t.enemy.health = 1;
  assert.deepEqual(guidance(t), hidden, 'movement and wounds behind the wall do not become a HUD radar');
  assert.equal(t.state.insertion.apprenticeTrialV5.opponents[0], row);
});

test('a witness must share the direct view, and changing cover does not invent a testimony', () => {
  const { t } = boundary();
  assert.equal(guidance(t).witness.state, 'watching');
  t.state.world.platforms = [{ id: 'witness-only-wall', x: t.enemy.x + t.enemy.width + 70,
    y: t.state.world.floorY - 400, width: 30, height: 420, collision: 'solid', kind: 'stone' }];
  assert.equal(guidance(t).code, 'place-witness');
  assert.equal(guidance(t).witness.state, 'out-of-sight');
  assert.equal(t.state.insertion.apprenticeTrialV5.opponents[0].witnessedAt, null);
  t.state.world.platforms = [];
  assert.equal(guidance(t).witness.state, 'watching');
  assert.equal(t.state.insertion.apprenticeTrialV5.opponents[0].witnessedAt, null);
});

test('the first strike freezes an insufficient observation instead of offering a late repair', () => {
  const { t } = boundary();
  strike(t, 1);
  for (let i = 0; i < 180; i++) observe(t);
  assert.equal(guidance(t).code, 'observation-missed');
  assert.equal(guidance(t).tone, 'retry');
  assert.ok(t.state.insertion.apprenticeTrialV5.opponents[0].observeSeconds >= 2);
  assert.equal(t.state.insertion.apprenticeTrialV5.opponents[0].observedBeforeStrike, 0);
});

test('a new visible viable opponent replaces the incomplete old kill in the displayed progress', () => {
  const { t } = boundary();
  const next = structuredClone(t.enemy); next.id += '-second-admitted-opponent';
  next.health = next.maxHealth; next.x += 40;
  strike(t, t.enemy.health * .5); strike(t, t.enemy.health);
  const prior = t.state.insertion.apprenticeTrialV5.opponents[0];
  assert.notEqual(prior.lethalAt, null); assert.equal(prior.witnessedAt, prior.lethalAt);
  assert.equal(guidance(t).tone, 'retry');
  t.state.enemies.push(next); observe(t);
  assert.equal(native.apprenticeTrialNativeReadoutV5(t.state.insertion.apprenticeTrialV5).enemyId, prior.enemyId,
    'the former damage-sorted view stayed on the old incomplete kill');
  const current = guidance(t);
  assert.equal(current.readout.enemyId, next.id); assert.equal(current.readout.strikes, 0);
  assert.equal(current.code, 'observe-before-strike');
  assert.equal(t.state.insertion.apprenticeTrialV5.opponents[0], prior, 'the prior history is retained');
});

test('an unwitnessed lethal hit remains unattested when the witness later comes back', () => {
  const { t } = boundary('apprentice-narek');
  t.witness.x = t.enemy.x + 900;
  strike(t, t.enemy.health * .5); strike(t, t.enemy.health);
  assert.equal(guidance(t).code, 'kill-unwitnessed');
  t.witness.x = t.enemy.x + 100;
  assert.equal(guidance(t).code, 'kill-unwitnessed');
  assert.equal(guidance(t).readout.ready, false);
  assert.equal(t.state.insertion.apprenticeTrialV5.opponents[0].witnessedAt, null);
});

test('an opponent over-assisted by the mentor is explained without lowering the personal share', () => {
  const { t } = boundary('apprentice-narek');
  strike(t, t.enemy.maxHealth * .05);
  const row = t.state.insertion.apprenticeTrialV5.opponents[0];
  const earnedBeforeMentorStrike = row.damage;
  const needed = row.maxHealth / 2 - row.damage;
  strike(t, t.enemy.health - needed + .1, 'player');
  const view = guidance(t);
  assert.equal(view.code, 'own-share-unreachable'); assert.equal(view.damage.possible, false);
  assert.equal(view.readout.ready, false); assert.ok(view.damage.remaining < view.damage.needed);
  assert.equal(row.damage, earnedBeforeMentorStrike, 'the mentor hit adds no personal apprentice damage');
});

test('49.9 percent personal damage is never rendered as an attained 50 percent', () => {
  const { t } = boundary('apprentice-narek');
  strike(t, t.enemy.maxHealth * .499);
  const view = guidance(t);
  assert.equal(view.readout.damageShare, 49);
  assert.ok(view.damage.needed > 0);
  assert.equal(view.readout.ready, false);
});

test('care guidance uses the real Medicomp range, charges and line of sight', () => {
  const { t } = boundary('apprentice-narek');
  t.pupil.health = t.pupil.maxHealth * .3;
  t.state.player.medicomps = 1;
  assert.match(guidance(t).care, /Tu peux stabiliser/);
  t.state.player.x -= 300;
  assert.match(guidance(t).care, /proximité réelle/);
  t.state.player.medicomps = 0;
  assert.match(guidance(t).care, /plus de médicomp/);
  assert.equal(t.pupil.health, t.pupil.maxHealth * .3);
});

test('lost companions, a foreign run and a different mission never promise an available recognition', () => {
  const { t } = boundary();
  t.witness.status = 'dead'; t.witness.health = 0;
  assert.equal(guidance(t).code, 'witness-unavailable'); assert.equal(guidance(t).tone, 'blocked');
  t.state.insertion.runId += '-foreign'; assert.equal(guidance(t), null);
  t.state.insertion.runId = t.state.insertion.apprenticeTrialV5.nativeRunId;
  t.state.world.missionId = 'desert-sandmaw'; assert.equal(guidance(t), null);
});

test('a witness injured after seeing the kill keeps his testimony through actual stabilization', () => {
  const { t } = boundary('apprentice-narek');
  for (let i = 0; i < 190; i++) observe(t);
  strike(t, t.enemy.health * .5); strike(t, t.enemy.health); observe(t);
  assert.equal(guidance(t).code, 'return-together');
  assert.equal(guidance(t).witness.state, 'recorded');
  const proof = JSON.stringify(native.apprenticeTrialEvidenceV5(t.state.insertion.apprenticeTrialV5, t.state.enemies));
  t.witness.status = 'downed'; t.witness.health = 0;
  assert.equal(guidance(t).code, 'witness-downed');
  assert.match(guidance(t).witness.label, /a vu le coup décisif/);
  assert.equal(guidance(t).readout.ready, true, 'the completed personal gesture is retained while return needs care');
  t.state.player.x = t.witness.x - 50; t.state.player.medicomps = 1;
  assert.equal(qa.canvas.commandHuntCompanion(t.state, t.witness.id, 'aid'), true);
  assert.equal(t.state.player.medicomps, 0);
  assert.equal(guidance(t).code, 'return-together');
  assert.equal(guidance(t).witness.state, 'recorded');
  assert.equal(JSON.stringify(native.apprenticeTrialEvidenceV5(t.state.insertion.apprenticeTrialV5, t.state.enemies)), proof);
});
