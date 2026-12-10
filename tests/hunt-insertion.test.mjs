import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

// Exercise the actual Canvas simulation and archive decoder, not a second test implementation.
const sourceUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
const source = await readFile(sourceUrl, 'utf8');
const built = await build({ stdin: { contents: source.replace('export default function HuntCanvas', 'function HuntCanvas') + `
export { makeGameState, makeEnemy, damageEnemy, applyHuntInsertion, updateHuntInsertionCompanions, commandHuntCompanion,
  visibleHuntCompanionTarget, updateRegularEnemy, updateProjectiles, captureCheckpoint,
  serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint, resultFor, interact, updatePlayer, snapshot,
  emitNoise };
export * from './systems/huntInsertion';
export * from './systems/huntTacticalOrdersV25';
export * from './systems/companionCombatBalanceV251';
export { ACHERON_VACUUM_MISSION } from './systems/acheronVacuum';
export { DEFAULT_PLAN, EXPEDITION_MEMBER_SIZE } from './systems/planetInsertion';
export { WORLD_BLUEPRINTS_BY_MISSION, worldBlueprintFor } from './systems/worldBlueprints';
export { applyExplorationWorld } from './systems/explorationRegions';
export { createAiBrain } from './systems/huntSystems';
export { carrierArtForShip } from './systems/planetArrivalArt';
export { arrivalSurfaceShipGeometry } from './systems/planetArrivalSpatial';
export { createDropShipArrival, stepDropShip } from './systems/trophyRitual';
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export const testPlan = (method='pod', team='solo', shipCloak=false) => ({version:1,method,team,...(shipCloak?{shipCloak:true}:{})});
export const testJson = text => JSON.parse(text);
`, resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(sourceUrl), loader: 'tsx' },
bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', loader: { '.module.css': 'empty' },
external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const r = compiled.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const detached = value => r.testJson(JSON.stringify(value));
const close = (actual, expected, tolerance = .01) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`);
function fixture(method = 'ship', team = 'triad', missionId = 'jungle-vey', liveId = 'live-session', shipCloak = false) {
  const save = r.defaultSave('2026-11-05T00:00:00.000Z'), mission = r.MISSION_BY_ID[missionId];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance, false, false, 44,
    save.exploration, r.testPlan(method, team, shipCloak), liveId, 'wolf-ship');
  return { save, mission, state };
}
function arena() {
  const f = fixture();
  f.state.world = { ...f.state.world, platforms: [], hazards: [], climbables: [], covers: [] };
  f.state.enemies = []; f.state.noiseEvents = []; f.state.tracks = []; f.state.scentNodes = [];
  f.state.insertion.patrolIds = []; f.state.insertion.alertedIds = [];
  return f;
}
function step(f, seconds, callback = () => {}) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) {
    callback(i / 60);
    f.state.elapsed += 1 / 60;
    r.updateHuntInsertionCompanions(f.state, f.mission, 1 / 60);
  }
}
function regular(f, { id = 'regular', x = 600, archetype = 'bad-blood-initiate', health = 80 } = {}) {
  const enemy = r.makeEnemy(id, archetype, f.mission.id, x, f.state.world.width, health, 18, 100, 1, 1);
  Object.assign(enemy, { x, y: f.state.world.floorY - enemy.height, active: true, waveActivationAt: null, facing: -1 });
  f.state.enemies.push(enemy); f.state.aiBrains[id] = r.createAiBrain(id, enemy.kind);
  return enemy;
}
function escortEncounter(order = 'hold') {
  const f = arena(), member = f.state.insertion.companions[0];
  Object.assign(member, { x: 500, y: f.state.world.floorY - member.height, order, attackCooldown: 0, health: 50 });
  // Keep the leader at the existing follow formation, behind the swing lane.
  // Facing left preserves the follower's position while the hostile is on its right.
  Object.assign(f.state.player, { x: member.x + member.width / 2 - 100 - f.state.player.width / 2, facing: -1, cloaked: true });
  f.state.insertion.companions[1].x = 2_000;
  f.state.insertion.companions[1].order = 'hold';
  const enemy = regular(f, { x: member.x + 70, health: 100 });
  return { f, member, enemy };
}

test('all eight authored worlds have the same safe cinematic-to-hunt centers and distinct companion bodies', () => {
  for (const missionId of Object.keys(r.WORLD_BLUEPRINTS_BY_MISSION)) {
    const f = fixture('ship', 'triad', missionId);
    const companions = f.state.insertion.companions;
    assert.deepEqual(plain(companions.map(member => member.id)), ['karhek', 'saketh']);
    for (const [index, member] of companions.entries()) {
      close(member.x + member.width / 2, f.state.player.x + f.state.player.width / 2 + 160 * (index + 1));
      close(member.y + member.height, f.state.world.floorY);
      assert.equal(member.width, r.EXPEDITION_MEMBER_SIZE.width); assert.equal(member.height, r.EXPEDITION_MEMBER_SIZE.height);
    }
  }
});

test('a landed ship hands off the exact final actor facing, and resuming keeps saved facing', () => {
  const f = fixture(), art = r.carrierArtForShip(f.state.insertionShipId);
  const geometry = r.arrivalSurfaceShipGeometry(art, art.nose.x < art.tail.x ? -1 : 1, f.state.world.floorY);
  for (const actor of [f.state.player, ...f.state.insertion.companions]) {
    assert.equal(actor.facing, actor.x + actor.width / 2 < geometry.exit.x ? -1 : 1);
  }
  f.state.player.facing = 1; f.state.insertion.companions[0].facing = -1;
  const checkpoint = r.captureCheckpoint(f.state, 'resume');
  const restored = r.restoreCheckpoint(fixture().state, checkpoint, 'resume');
  assert.equal(restored.player.facing, 1); assert.equal(restored.insertion.companions[0].facing, -1);
});

test('ship patrols are deterministic, bounded, away from spawn, and applied exactly once', () => {
  for (const missionId of Object.keys(r.WORLD_BLUEPRINTS_BY_MISSION)) {
    const a = fixture('ship', 'triad', missionId), b = fixture('ship', 'triad', missionId);
    const patrols = f => f.state.enemies.filter(enemy => f.state.insertion.patrolIds.includes(enemy.id));
    assert.ok(patrols(a).length > 0 && patrols(a).length <= 4);
    assert.deepEqual(plain(patrols(a).map(enemy => [enemy.id, enemy.x, enemy.archetype])), plain(patrols(b).map(enemy => [enemy.id, enemy.x, enemy.archetype])));
    for (const enemy of patrols(a)) assert.ok(enemy.x + enemy.width / 2 >= a.state.world.spawn.x + 950);
    const count = a.state.enemies.length, suspicion = a.state.aiBrains[patrols(a)[0].id].suspicion;
    r.applyHuntInsertion(a.state, a.mission, 'hunter');
    assert.equal(a.state.enemies.length, count); assert.equal(a.state.aiBrains[patrols(a)[0].id].suspicion, suspicion);
  }
  const quiet = fixture('pod', 'solo');
  assert.equal(quiet.state.insertion.patrolIds.length, 0); assert.equal(quiet.state.insertion.alertedIds.length, 0);
  assert.equal(quiet.state.insertion.companions.length, 0);
});

test('camouflaged approaches reduce real patrol bodies and awareness across the authored worlds without hiding the hunter', () => {
  for (const team of ['solo', 'triad']) {
    let fewerPatrols = 0;
    for (const missionId of Object.keys(r.WORLD_BLUEPRINTS_BY_MISSION)) {
      const normal = fixture('ship', team, missionId), cloaked = fixture('ship', team, missionId, 'live-session', true);
      const vacuum = missionId === r.ACHERON_VACUUM_MISSION;
      const ids = cloaked.state.insertion.patrolIds;
      assert.ok(ids.length <= (team === 'triad' ? 2 : 1), `${missionId}/${team}`);
      assert.ok(ids.every(id => normal.state.insertion.patrolIds.includes(id)), 'camouflage removes pressure, not unrelated world actors');
      if (ids.length < normal.state.insertion.patrolIds.length) fewerPatrols += 1;
      assert.equal(cloaked.state.enemies.length, normal.state.enemies.length - normal.state.insertion.patrolIds.length + ids.length);
      for (const id of ids) {
        const enemy = cloaked.state.enemies.find(entry => entry.id === id);
        assert.ok(enemy?.alive && enemy.active && enemy.health > 0, 'the advertised patrol is a living simulation body');
        assert.ok(enemy.x + enemy.width / 2 >= cloaked.state.world.spawn.x + 950);
        if (!vacuum) {
          close(cloaked.state.aiBrains[id].suspicion, team === 'triad' ? .40 : .32);
          close(normal.state.aiBrains[id].suspicion, team === 'triad' ? .72 : .64);
        }
      }
      assert.equal(cloaked.state.insertion.searchUntil, 18); assert.equal(normal.state.insertion.searchUntil, 35);
      assert.equal(cloaked.state.player.cloaked, false, 'ship camouflage does not grant player invisibility');
      assert.equal(cloaked.state.player.energy, normal.state.player.energy, 'ship auxiliary power is separate from hunter armor');
      assert.deepEqual(plain(cloaked.state.insertion.companions), plain(normal.state.insertion.companions));
      if (!vacuum) {
        assert.match(cloaked.state.message, /Approche camouflée terminée.*bruit des moteurs/);
        assert.doesNotMatch(cloaked.state.message, /Vaisseau repéré/);
      }
    }
    assert.ok(fewerPatrols > 0, `the ${team} route must reduce actual patrol count, not only its UI ceiling`);
  }
});

test('on Acheron, the landing flash alerts nearby sentinels without carrying sound', () => {
  for (const [shipCloak, suspicion] of [[false, .64], [true, .32]]) {
    const f = fixture('ship', 'solo', r.ACHERON_VACUUM_MISSION, 'live-session', shipCloak);
    const { state, mission } = f;
    // Keep the sightline clear so only the distance to the flash gates the two sentinels.
    state.world = { ...state.world, platforms: [], covers: [] };
    state.insertion.alertedIds = [];
    const flash = { x: state.insertion.origin.x, y: state.insertion.origin.y - 60 };
    const nearby = regular(f, { id: 'visible-sentinel', x: flash.x + 420 });
    const far = regular(f, { id: 'distant-sentinel', x: flash.x + 1_150 });

    r.applyHuntInsertion(state, mission, 'hunter');

    assert.ok(state.insertion.alertedIds.includes(nearby.id));
    close(state.aiBrains[nearby.id].suspicion, suspicion);
    assert.equal(state.aiBrains[nearby.id].mode, 'search');
    assert.deepEqual(plain(state.aiBrains[nearby.id].lastKnownTarget), flash);
    assert.ok(!state.insertion.alertedIds.includes(far.id));
    assert.equal(state.aiBrains[far.id].suspicion, 0);
    assert.match(state.message, /sentinelles à portée.*lueur du moteur/);
    assert.doesNotMatch(state.message, /bruit/);

    const soundCount = state.noiseEvents.length;
    r.emitNoise(state, 'landing', 1, 1_400, flash);
    assert.equal(state.noiseEvents.length, soundCount, 'vacuum suppresses the landing sound inside the sound radius');
  }
});

test('normal and camouflaged arrivals search the landing site and cannot reveal the moved hidden player', () => {
  for (const shipCloak of [false, true]) {
    const f = fixture('ship', 'solo', 'jungle-vey', 'live-session', shipCloak), id = f.state.insertion.patrolIds[0];
    const enemy = f.state.enemies.find(entry => entry.id === id);
    f.state.player.x = f.state.world.width - 250; f.state.player.cloaked = true;
    f.state.noiseEvents = []; f.state.tracks = []; f.state.scentNodes = [];
    const expected = { x: f.state.insertion.origin.x, y: f.state.insertion.origin.y - 60 };
    const start = enemy.x;
    for (let i = 0; i < 60; i++) { f.state.elapsed += 1 / 60; r.updateRegularEnemy(f.state, enemy, f.mission, 1 / 60); }
    assert.deepEqual(plain(f.state.aiBrains[id].lastKnownTarget), expected);
    assert.equal(f.state.aiBrains[id].mode, 'search'); assert.ok(enemy.x < start); assert.equal(enemy.pendingAttackId, null);
    f.state.player.x -= 1_500;
    r.updateRegularEnemy(f.state, enemy, f.mission, .05);
    assert.deepEqual(plain(f.state.aiBrains[id].lastKnownTarget), expected);
  }
});

test('save, retry, and resume preserve the cloaked choice, expired investigation, orders, wounds and live session runId', () => {
  for (const shipCloak of [false, true]) {
    const f = fixture('ship', 'triad', 'jungle-vey', 'live-session', shipCloak);
    f.state.insertion.companions[0].order = 'hold';
    r.hurtHuntCompanion(f.state.insertion.companions[1], 29);
    f.state.elapsed = f.state.insertion.searchUntil + 3;
    const patrol = f.state.enemies.find(enemy => enemy.id === f.state.insertion.patrolIds[0]);
    patrol.health -= 9; f.state.aiBrains[patrol.id].suspicion = .07;
    const checkpoint = r.captureCheckpoint(f.state, 'resume');
    const archive = r.serializeActiveHuntCheckpoint(checkpoint, 0);
    const decoded = r.deserializeActiveHuntCheckpoint(archive); assert.ok(decoded);
    const renewed = fixture('ship', 'triad', 'jungle-vey', 'renewed-live-session', shipCloak);
    for (const mode of ['resume', 'retry']) {
      const restored = r.restoreCheckpoint(renewed.state, decoded.checkpoint, mode);
      assert.deepEqual(plain(restored.insertion), plain(f.state.insertion));
      assert.equal(restored.elapsed, f.state.elapsed); assert.ok(restored.elapsed > restored.insertion.searchUntil);
      assert.equal(restored.enemies.length, f.state.enemies.length);
      assert.equal(new Set(restored.enemies.map(enemy => enemy.id)).size, restored.enemies.length);
      assert.equal(restored.enemies.find(enemy => enemy.id === patrol.id).health, patrol.health);
      assert.deepEqual(plain(restored.aiBrains), plain(f.state.aiBrains));
      r.applyHuntInsertion(restored, f.mission, 'hunter');
      assert.equal(restored.enemies.length, f.state.enemies.length);
      assert.deepEqual(plain(restored.aiBrains), plain(f.state.aiBrains), 'a repeated setup cannot re-alert the existing patrols');
      assert.ok(restored.elapsed > restored.insertion.searchUntil, 'an expired investigation is never renewed by setup');
      const outcome = r.resultFor(restored, renewed.mission, 'hunter', 'abandoned').insertionOutcome;
      assert.equal(outcome.runId, 'renewed-live-session'); assert.equal(!!outcome.plan.shipCloak, shipCloak);
      restored.insertion.companions[0].health = 1;
      assert.equal(decoded.checkpoint.insertion.companions[0].health, 100);
    }
  }
});

test('a valid hunt archive cannot add or remove camouflage from the frozen departure plan', () => {
  for (const shipCloak of [false, true]) {
    const archived = fixture('ship', 'triad', 'jungle-vey', 'prior-session', shipCloak);
    const decoded = r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(r.captureCheckpoint(archived.state, 'resume'), 0));
    assert.ok(decoded, 'each unchanged departure choice is a valid archive');
    const other = fixture('ship', 'triad', 'jungle-vey', 'claimed-session', !shipCloak);
    const rejected = r.restoreCheckpoint(other.state, decoded.checkpoint, 'resume');
    assert.equal(rejected.paused, true); assert.match(rejected.message, /reprise refusée/);
    assert.equal(!!rejected.insertion.plan.shipCloak, !shipCloak);
    assert.deepEqual(plain(rejected.enemies), plain(other.state.enemies));
    assert.deepEqual(plain(rejected.aiBrains), plain(other.state.aiBrains));
  }
});

test('a checkpoint cannot substitute the frozen departure plan or foreign companion identities', () => {
  const f = fixture(), checkpoint = r.captureCheckpoint(f.state, 'resume');
  const other = fixture('pod', 'solo');
  const rejected = r.restoreCheckpoint(other.state, checkpoint, 'resume');
  assert.equal(rejected.paused, true); assert.match(rejected.message, /reprise refusée/);
  assert.equal(rejected.insertion.plan.method, 'pod'); assert.equal(rejected.insertion.companions.length, 0);
  for (const mutate of [state => { state.runId = 'foreign'; }, state => { state.companions[0].id = 'saar'; },
    state => { state.companions[0].health = -1; }, state => { state.companions.push(state.companions[0]); },
    state => { state.patrolIds.push('invented'); }, state => { state.companions[1].x = f.state.world.width + 1; }]) {
    const bad = detached(f.state.insertion); mutate(bad);
    assert.equal(r.restoreHuntInsertion(bad, f.state.insertion.runId, f.state.world), null);
  }
});

test('active archives reject invented boarding, prior evacuation and abandonment outside extraction', () => {
  const f = fixture();
  for (const status of ['boarding', 'extracted', 'left-behind']) {
    const checkpoint = r.captureCheckpoint(f.state, 'resume');
    checkpoint.insertion.companions[0].status = status;
    const archive = r.serializeActiveHuntCheckpoint(checkpoint, 0);
    assert.equal(r.deserializeActiveHuntCheckpoint(archive), null, status);
    const rejected = r.restoreCheckpoint(f.state, checkpoint, 'resume');
    assert.equal(rejected.paused, true); assert.match(rejected.message, /reprise refusée/);
  }
  const forged = r.captureCheckpoint(f.state, 'resume'); forged.phase = 'extraction';
  forged.dropShip = { phase: 'boarding', phaseElapsedSeconds: 0, totalElapsedSeconds: 4 };
  forged.insertion.companions.forEach(member => { member.status = 'boarding'; });
  assert.equal(r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(forged, 0)), null,
    'a real ship phase cannot pull distant hunters across the level');
});

test('legacy insertion decoding remains solo without inventing reinforcements or actors', () => {
  const f = fixture('pod', 'solo'), checkpoint = r.captureCheckpoint(f.state, 'resume');
  delete checkpoint.insertion;
  const restored = r.restoreCheckpoint(f.state, checkpoint, 'resume');
  assert.equal(restored.insertion.companions.length, 0); assert.equal(restored.insertion.patrolIds.length, 0);
  assert.equal(restored.insertion.searchUntil, 0); assert.equal(restored.enemies.length, checkpoint.enemies.length);
});

test('follow and hold are independent physical orders; pause freezes the escort', () => {
  const f = arena(), [a, b] = f.state.insertion.companions;
  f.state.player.x = 1_000;
  assert.equal(r.commandHuntCompanion(f.state, b.id, 'hold'), true);
  const beforeA = a.x, beforeB = b.x;
  step(f, 1); assert.ok(a.x > beforeA + 150); close(b.x, beforeB);
  f.state.paused = true; const paused = plain(f.state.insertion);
  step(f, 1); assert.deepEqual(plain(f.state.insertion), paused);
});

test('a structural wall stops an escort and produces a blocked status instead of a teleport', () => {
  const f = arena(), member = f.state.insertion.companions[0];
  f.state.world.platforms = [{ id: 'wall', x: 700, y: 0, width: 40, height: f.state.world.floorY, collision: 'solid' }];
  f.state.player.x = 1_200;
  step(f, 6);
  assert.ok(member.x + member.width <= 700.01); assert.ok(member.blockedSeconds >= 1);
  assert.ok(member.x < f.state.player.x - 400);
});

test('real jungle underpass and timed flora route retain living physical escorts without crossing the cave ceiling', () => {
  const f = fixture('pod', 'triad'); f.state.enemies = [];
  const [a, b] = f.state.insertion.companions;
  step(f, 40, seconds => { f.state.player.x = Math.min(4_540, 225 + seconds * 180); });
  assert.ok(a.x > 4_252.5 && b.x > 4_252.5, 'both hunters traverse the gallery underpass and authored flora');
  assert.ok(a.health > 0 && b.health > 0); assert.equal(a.grounded, true); assert.equal(b.grounded, true);
});

test('a safe short hazard leap follows a continuous ballistic arc and lands without damage or snapping', () => {
  const f = arena(), member = f.state.insertion.companions[0];
  f.state.world.hazards = [{ id: 'small-ground-gap', x: 700, y: 590, width: 120, height: 34, damagePerSecond: 20 }];
  f.state.player.x = 1_100;
  let airborne = false, previousX = member.x, largestStep = 0;
  step(f, 6, () => { airborne ||= !member.grounded; largestStep = Math.max(largestStep, Math.abs(member.x - previousX)); previousX = member.x; });
  assert.ok(airborne); assert.ok(member.x > 820); assert.ok(largestStep <= 400 / 60 + .01);
  assert.equal(member.health, member.maxHealth); assert.equal(member.grounded, true);
});

test('the actual ice rift is crossed via its authored starter and cave platforms', () => {
  const f = fixture('pod', 'triad', 'ice-cryostalker'); f.state.enemies = [];
  f.state.elapsed = 3;
  const [a, b] = f.state.insertion.companions;
  f.state.player.x = 2_350;
  let airborne = false;
  step(f, 14, () => { airborne ||= !a.grounded; });
  assert.ok(airborne); assert.ok(a.x > 1_875 && b.x > 1_875, 'both escorts reach the far side of the ice rift');
  assert.ok(a.health > 0 && b.health > 0);
});

test('an escort takes actual mild ash damage on the volcanic route instead of gaining hazard immunity', () => {
  const f = fixture('pod', 'triad', 'volcano-bad-blood'); f.state.enemies = [];
  const member = f.state.insertion.companions[0];
  Object.assign(member, { x: 4_900, y: f.state.world.floorY - member.height, grounded: true });
  f.state.insertion.companions[1].order = 'hold'; f.state.player.x = 6_260;
  step(f, 9);
  assert.ok(member.x > 6_060, 'member traverses the real ash region');
  assert.ok(member.health > 0 && member.health < member.maxHealth, 'the traversal costs actual health');
});

test('the final live volcano lava is crossed from its intermediate platform to the extraction beacon', () => {
  const f = fixture('pod', 'triad', 'volcano-bad-blood'); f.state.enemies = [];
  f.state.phase = 'extraction'; f.state.player.x = f.state.world.extraction.x - f.state.player.width / 2;
  for (const [index, member] of f.state.insertion.companions.entries()) Object.assign(member,
    { x: 7_200 - index * 100, y: f.state.world.floorY - member.height, grounded: true });
  let airborne = false;
  step(f, 14, () => { airborne ||= !f.state.insertion.companions[0].grounded; });
  assert.ok(airborne);
  for (const member of f.state.insertion.companions) {
    assert.ok(member.health > 0, `${member.id} reaches extraction alive`);
    assert.ok(r.huntCompanionAtExtraction(member, f.state.world), `${member.id} physically joins the beacon`);
  }
});

test('a companion already exposed in lava can escape while taking real damage instead of freezing inside it', () => {
  const f = fixture('pod', 'triad', 'volcano-bad-blood'); f.state.enemies = [];
  const member = f.state.insertion.companions[0];
  Object.assign(member, { x: 7_799, y: f.state.world.floorY - member.height, grounded: true });
  f.state.phase = 'extraction'; f.state.player.x = f.state.world.extraction.x - f.state.player.width / 2;
  step(f, 3);
  assert.ok(r.huntCompanionAtExtraction(member, f.state.world));
  assert.ok(member.health > 0 && member.health < member.maxHealth, 'escape does not grant immunity');
});

test('QA-C21 follow and hold remain quiet around unengaged enemies, even with an injured escort and cloaked leader', () => {
  for (const order of ['follow', 'hold']) for (const mode of [undefined, 'patrol', 'suspicion', 'search']) {
    const { f, member, enemy } = escortEncounter(order);
    if (mode) Object.assign(f.state.aiBrains[enemy.id], { mode, suspicion: 1, lostContactSeconds: 0 });
    else delete f.state.aiBrains[enemy.id];
    const x = member.x;
    step(f, 1);
    assert.equal(enemy.health, 100, `${order}/${mode}: visibility or suspicion cannot authorize a strike`);
    close(member.x, x);
    assert.equal(member.attackFlash, 0);
    assert.equal(f.state.noiseEvents.length, 0, 'a quiet escort must not reveal the group with attack noise');
    assert.equal(member.health, 50, 'an old wound is not a current attack order');
  }
});

test('QA-C21 a fleeting contact stops escort attacks until the enemy really reacquires the group', () => {
  const { f, member, enemy } = escortEncounter();
  f.state.mud.thermalVisibility = 0; f.state.mud.cloakShimmer = 0;
  r.updateRegularEnemy(f.state, enemy, f.mission, 1 / 60);
  assert.equal(f.state.aiBrains[enemy.id].mode, 'engage');
  assert.equal(f.state.aiBrains[enemy.id].lostContactSeconds, 0);
  f.state.world.covers = [{ id: 'contact-break', x: member.x + member.width + 1, y: 0,
    width: 4, height: f.state.world.floorY, protection: 1, destructible: false }];
  r.updateRegularEnemy(f.state, enemy, f.mission, .05);
  assert.equal(f.state.aiBrains[enemy.id].mode, 'engage', 'the enemy FSM retains its short contact memory');
  assert.ok(f.state.aiBrains[enemy.id].lostContactSeconds > 0);
  f.state.world.covers = [];
  // An old attack warning must not bypass the observation that contact was lost.
  enemy.pendingAttackId = 'regular-melee'; enemy.pendingAttackTargetId = member.id;
  r.updateHuntInsertionCompanions(f.state, f.mission, 1 / 60);
  assert.equal(enemy.health, 100);
  assert.equal(f.state.noiseEvents.length, 0);
  // The occluded enemy may have turned to search; face the visible escort
  // again so reacquisition comes from actual perception, not a forged brain.
  enemy.facing = -1;
  r.updateRegularEnemy(f.state, enemy, f.mission, 1 / 60);
  assert.equal(f.state.aiBrains[enemy.id].lostContactSeconds, 0);
  r.updateHuntInsertionCompanions(f.state, f.mission, 1 / 60);
  assert.equal(enemy.health, 91, 'real hostile contact restores defensive support');
});

test('QA-C21 explicit hostile telegraphs defend a live group member without waking nearby uninvolved enemies', () => {
  const { f, member, enemy } = escortEncounter();
  delete f.state.aiBrains[enemy.id];
  enemy.pendingAttackId = 'regular-melee';
  const other = f.state.insertion.companions[1];
  other.health = 0; other.status = 'downed';
  for (const target of [undefined, 'unknown-target', other.id]) {
    enemy.pendingAttackTargetId = target;
    r.updateHuntInsertionCompanions(f.state, f.mission, 1 / 60);
    assert.equal(enemy.health, 100, 'a missing, unrelated or unavailable target is not a live attack on the group');
  }
  enemy.pendingAttackTargetId = member.id;
  r.updateHuntInsertionCompanions(f.state, f.mission, 1 / 60);
  assert.equal(enemy.health, 91);
  assert.equal(member.order, 'hold'); close(member.x, 500);
  assert.equal(f.state.player.cloaked, true, 'defending an exposed companion does not uncloak the leader');
});

test('QA-C21 support selects an engaged attacker instead of a nearer patrol and stops against a retreat', () => {
  const { f, member, enemy } = escortEncounter();
  const patrol = regular(f, { id: 'unaware-neighbor', x: member.x + 30, health: 100 });
  r.updateRegularEnemy(f.state, enemy, f.mission, 1 / 60);
  assert.equal(f.state.aiBrains[enemy.id].mode, 'engage');
  r.updateHuntInsertionCompanions(f.state, f.mission, 1 / 60);
  assert.equal(patrol.health, 100);
  assert.equal(enemy.health, 91);
  member.attackCooldown = 0;
  f.state.aiBrains[enemy.id].mode = 'flee';
  enemy.pendingAttackId = 'regular-melee'; enemy.pendingAttackTargetId = member.id;
  r.updateHuntInsertionCompanions(f.state, f.mission, 1 / 60);
  assert.equal(enemy.health, 91, 'a stale warning does not turn retreat into fresh aggression');
  assert.equal(patrol.health, 100);
});

test('bounded escort combat supports a detected hostile, damages only reachable regular opponents, never an Apex at range', () => {
  const { f, member: a, enemy } = escortEncounter();
  const health = enemy.health;
  r.updateRegularEnemy(f.state, enemy, f.mission, 1 / 60);
  assert.equal(f.state.aiBrains[enemy.id].mode, 'engage');
  r.updateHuntInsertionCompanions(f.state, f.mission, 1 / 60);
  assert.equal(enemy.health, health - 9);
  step(f, .5); assert.equal(enemy.health, health - 9, 'no damage every animation frame');
  enemy.boss = true; a.attackCooldown = 0;
  step(f, .2); assert.equal(enemy.health, health - 9);
  enemy.boss = false; enemy.x += 200; a.attackCooldown = 0;
  step(f, .2); assert.equal(enemy.health, health - 9, 'hold does not pursue a distant opponent');
});

test('V27.2 native companion damage and noise wait until the player clears the strike lane', () => {
  const { f, member, enemy } = escortEncounter();
  Object.assign(f.state.aiBrains[enemy.id], { mode: 'engage', lostContactSeconds: 0 });
  const safeX = f.state.player.x;
  f.state.player.x = member.x + member.width;
  const health = f.state.player.health;
  r.updateHuntInsertionCompanions(f.state, f.mission, 0);
  assert.equal(enemy.health, 100);
  assert.equal(f.state.player.health, health);
  assert.equal(member.attackCooldown, 0);
  assert.equal(member.attackFlash, 0);
  assert.equal(f.state.noiseEvents.length, 0, 'a refused swing emits no attack noise');
  f.state.player.x = safeX;
  r.updateHuntInsertionCompanions(f.state, f.mission, 0);
  assert.equal(enemy.health, 91);
  assert.ok(member.attackCooldown > 0);
  assert.ok(member.attackFlash > 0);
  assert.ok(f.state.noiseEvents.length > 0, 'the accepted native hit emits its actual melee noise');
});

test('V27.3 native support reaches its screened target physically before spending a strike', () => {
  const { f, member, enemy } = escortEncounter('follow');
  Object.assign(f.state.player, { x: 570, y: f.state.world.floorY - f.state.player.height, facing: 1 });
  Object.assign(enemy, { x: 630, pendingAttackId: 'regular-melee', pendingAttackTargetId: 'hunter' });
  Object.assign(f.state.aiBrains[enemy.id], { mode: 'engage', lostContactSeconds: 0 });
  const playerHealth = f.state.player.health;
  const memberKeys = Object.keys(member).sort();
  const overlaps = (a, b) => a.x < b.x + b.width - 1e-6 && a.x + a.width > b.x + 1e-6 &&
    a.y < b.y + b.height - 1e-6 && a.y + a.height > b.y + 1e-6;
  let steppedBack = false, airborne = false;
  for (let frame = 0; frame < 300 && enemy.health === 100; frame++) {
    const previousX = member.x;
    f.state.elapsed += 1 / 60;
    r.updateHuntInsertionCompanions(f.state, f.mission, 1 / 60);
    steppedBack ||= member.x < 499;
    airborne ||= !member.grounded && member.jumpTargetX !== null;
    assert.ok(Math.abs(member.x - previousX) <= 400 / 60 + 1e-6, 'native movement never teleports');
    assert.equal(overlaps(member, f.state.player), false, 'the route never traverses the hunter');
    assert.equal(overlaps(member, enemy), false, 'the route never traverses its target');
    if (enemy.health === 100) {
      assert.equal(member.attackCooldown, 0, 'moving does not spend the melee cooldown');
      assert.equal(member.attackFlash, 0);
      assert.equal(f.state.noiseEvents.length, 0, 'a search for a clear lane emits no fake strike');
    }
  }
  assert.equal(steppedBack, true, 'the close obstacle requires a real takeoff adjustment');
  assert.equal(airborne, true, 'the native simulation commits a real ballistic passage');
  assert.equal(enemy.health, 91, 'only the accepted native strike deals ordinary support damage');
  assert.equal(f.state.player.health, playerHealth);
  assert.ok(member.attackCooldown > 0);
  assert.ok(member.attackFlash > 0);
  assert.ok(f.state.noiseEvents.some(event => event.sourceId === member.id), 'the accepted strike emits native companion noise');
  assert.deepEqual(Object.keys(member).sort(), memberKeys, 'movement does not add checkpoint fields');
});

test('pledged companion alone receives a bounded real +2 defensive strike, not a global outfit buff',()=>{
  const ordinary=escortEncounter();
  const loyal=escortEncounter();
  const outsider=escortEncounter();
  for(const sample of [ordinary,loyal,outsider]){
    r.updateRegularEnemy(sample.f.state,sample.enemy,sample.f.mission,1/60);
    assert.equal(sample.f.state.aiBrains[sample.enemy.id].mode,'engage');
  }
  r.updateHuntInsertionCompanions(ordinary.f.state,ordinary.f.mission,1/60);
  r.updateHuntInsertionCompanions(loyal.f.state,loyal.f.mission,1/60,new Set(['karhek']));
  r.updateHuntInsertionCompanions(outsider.f.state,outsider.f.mission,1/60,new Set(['serpent-vanguard']));
  assert.equal(ordinary.enemy.health,91,'baseline escort damage 9');
  assert.equal(loyal.enemy.health,89,'pledged real actor deals +2 damage only during the hunt');
  assert.equal(outsider.enemy.health,91,'a pledged actor absent from the team cannot buff another one');
  assert.equal(loyal.member.attackCooldown,ordinary.member.attackCooldown,
    'the perk does not grant infinite strikes or bypass cadence');
  assert.equal(loyal.f.state.insertion.companions.length,2,'no new invisible ally spawned by pledge');
});

test('walls prevent escort strikes, hostile acquisition and hostile projectiles', () => {
  const f = arena(), a = f.state.insertion.companions[0];
  f.state.player.x = 3_000; a.order = 'hold'; a.attackCooldown = 0;
  f.state.insertion.companions[1].x = 2_000;
  const enemy = regular(f, { x: a.x + 95, health: 100 }); enemy.facing = -1;
  r.updateRegularEnemy(f.state, enemy, f.mission, 1 / 60);
  assert.equal(f.state.aiBrains[enemy.id].mode, 'engage');
  f.state.world.platforms = [{ id: 'shield', x: a.x + 75, y: 0, width: 8, height: f.state.world.floorY, collision: 'solid' }];
  assert.equal(r.visibleHuntCompanionTarget(f.state, enemy), null);
  r.updateHuntInsertionCompanions(f.state, f.mission, .05); assert.equal(enemy.health, 100);
  f.state.projectiles = [{ id: 1, x: enemy.x, y: a.y + 50, velocityX: -1_000, velocityY: 0, radius: 4,
    damage: 20, hostile: true, color: '#fff', life: 1, source: 'enemy', weaponId: null, coverGraceSeconds: 0 }];
  r.updateProjectiles(f.state, f.mission, .2); assert.equal(a.health, a.maxHealth);
});

test('opaque covers block escort strikes, hostile acquisition and aid; destruction and soft foliage are respected', () => {
  const f = arena(), a = f.state.insertion.companions[0];
  Object.assign(a, { x: 400, y: 512, order: 'hold', attackCooldown: 0 });
  f.state.player.x = 600; f.state.insertion.companions[1].x = 2_600;
  const enemy = regular(f, { x: 500, health: 100 }); Object.assign(enemy, { width: 32, height: 104, y: 520 });
  r.updateRegularEnemy(f.state, enemy, f.mission, 1 / 60);
  assert.equal(f.state.aiBrains[enemy.id].mode, 'engage');
  const cover = { id: 'opaque-cover', x: 480, y: 350, width: 12, height: 274, protection: 1, destructible: true };
  f.state.world.covers = [cover];
  r.updateHuntInsertionCompanions(f.state, f.mission, 1 / 60);
  assert.equal(enemy.health, 100); assert.equal(r.visibleHuntCompanionTarget(f.state, enemy), null);
  a.health = 50; f.state.player.x = 500; f.state.player.medicomps = 1;
  assert.equal(r.commandHuntCompanion(f.state, a.id, 'aid'), false); assert.equal(f.state.player.medicomps, 1);
  assert.equal(r.huntInsertionLineOfSight({ x: 432, y: 568 }, { x: 516, y: 572 }, f.state.world, [{ ...cover, protection: .45 }]), true,
    'soft foliage is not promoted to a solid wall');
  f.state.brokenPillarIds.add(cover.id);
  assert.equal(r.commandHuntCompanion(f.state, a.id, 'aid'), true); assert.equal(f.state.player.medicomps, 0);
  f.state.player.x = 600;
  assert.equal(r.visibleHuntCompanionTarget(f.state, enemy)?.id, a.id);
  r.updateHuntInsertionCompanions(f.state, f.mission, 1 / 60); assert.equal(enemy.health, 91);
});

test('the first actual escort body intercepts a hostile projectile before the player', () => {
  const f = arena(), [a, b] = f.state.insertion.companions;
  Object.assign(a, { x: 500, y: 512, invulnerability: 0 });
  Object.assign(b, { x: 1_100, y: 512 }); f.state.player.x = 700; f.state.player.invulnerability = 0;
  const playerHealth = f.state.player.health;
  f.state.projectiles = [{ id: 1, x: 400, y: 560, velocityX: 2_000, velocityY: 0, radius: 4,
    damage: 23, hostile: true, color: '#fff', life: 1, source: 'enemy', weaponId: null, coverGraceSeconds: 0 }];
  r.updateProjectiles(f.state, f.mission, .2);
  assert.equal(a.health, 77); assert.equal(f.state.player.health, playerHealth); assert.equal(b.health, b.maxHealth);
});

test('nearby visible escorts can receive a real telegraphed hostile melee strike', () => {
  const f = arena(), a = f.state.insertion.companions[0];
  a.order = 'hold'; f.state.player.x = 3_000;
  f.state.insertion.companions[1].x = 2_000;
  const enemy = regular(f, { x: a.x + 65 }); enemy.facing = -1;
  assert.equal(r.visibleHuntCompanionTarget(f.state, enemy)?.id, a.id);
  for (let i = 0; i < 100; i++) { f.state.elapsed += 1 / 60; r.updateRegularEnemy(f.state, enemy, f.mission, 1 / 60); }
  assert.ok(a.health < a.maxHealth, 'enemy telegraph resolves against its chosen physical escort');
  assert.equal(f.state.player.health, f.state.player.maxHealth);
});

test('a hostile telegraph retains its companion target and cancels if that target is downed or occluded', () => {
  for (const obstacle of ['downed', 'cover']) {
    const f = arena(), a = f.state.insertion.companions[0];
    Object.assign(a, { x: 600, y: 512, order: 'hold' }); f.state.insertion.companions[1].x = 3_000;
    Object.assign(f.state.player, { x: 700, y: 508, cloaked: true, invulnerability: 0 });
    f.state.mud.thermalVisibility = 0; f.state.mud.cloakShimmer = 0;
    const enemy = regular(f, { x: 730 }); enemy.facing = -1;
    for (let tick = 0; tick < 120 && !enemy.pendingAttackId; tick++) {
      f.state.elapsed += 1 / 60; r.updateRegularEnemy(f.state, enemy, f.mission, 1 / 60);
    }
    assert.equal(enemy.pendingAttackId, 'regular-melee'); assert.equal(enemy.pendingAttackTargetId, a.id);
    if (obstacle === 'downed') { a.health = 0; a.status = 'downed'; }
    else f.state.world.covers = [{ id: 'occluder', x: 680, y: 0, width: 12, height: 624, protection: 1, destructible: false }];
    const playerHealth = f.state.player.health, allyHealth = a.health;
    for (let tick = 0; tick < 45; tick++) { f.state.elapsed += 1 / 60; r.updateRegularEnemy(f.state, enemy, f.mission, 1 / 60); }
    assert.equal(f.state.player.health, playerHealth, `${obstacle}: no unannounced transfer to the cloaked player`);
    assert.equal(a.health, allyHealth); assert.equal(enemy.pendingAttackTargetId, undefined);
  }
});

test('a downed hunter cannot move or attack; aid requires proximity and spends exactly one real medicomp', () => {
  const f = arena(), a = f.state.insertion.companions[0];
  r.hurtHuntCompanion(a, 100); assert.equal(a.status, 'downed');
  const x = a.x; f.state.player.x = 2_000; f.state.player.medicomps = 1;
  step(f, 1); close(a.x, x); assert.equal(r.commandHuntCompanion(f.state, a.id, 'aid'), false);
  assert.equal(f.state.player.medicomps, 1);
  f.state.player.x = a.x - 70;
  assert.equal(r.commandHuntCompanion(f.state, a.id, 'aid'), true);
  assert.equal(f.state.player.medicomps, 0); assert.equal(a.status, 'active'); close(a.health, 55);
  assert.equal(r.commandHuntCompanion(f.state, a.id, 'aid'), false); close(a.health, 55);
});

test('aid preserves the agreed position or follow order, including a downed partner and a real archive resume', () => {
  for (const order of ['hold', 'follow']) for (const injury of [60, 100]) {
    const f = fixture(), member = f.state.insertion.companions[0];
    assert.equal(r.commandHuntCompanion(f.state, member.id, order), true);
    assert.equal(r.hurtHuntCompanion(member, injury), true);
    f.state.player.x = member.x - 70;
    f.state.player.medicomps = 1;

    assert.equal(r.commandHuntCompanion(f.state, member.id, 'aid'), true);
    assert.equal(f.state.player.medicomps, 0);
    assert.equal(member.status, 'active');
    assert.equal(member.order, order, 'medical help is not a new movement command');
    close(member.health, 100 - injury + 55);

    const decoded = r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state, 'resume'), 0));
    assert.ok(decoded, 'the treated state passes the production archive decoder');
    const restored = r.restoreCheckpoint(fixture().state, decoded.checkpoint, 'resume');
    const partner = restored.insertion.companions[0], recovered = { ...f, state: restored };
    assert.equal(partner.order, order);
    close(partner.health, member.health);
    restored.paused = false; // The normal resume screen keeps simulation paused until the player continues.
    restored.player.x = partner.x + 450;
    restored.player.facing = 1;
    const atTreatment = partner.x;
    step(recovered, .3);
    if (order === 'hold') {
      close(partner.x, atTreatment);
      assert.equal(r.commandHuntCompanion(restored, partner.id, 'follow'), true);
      step(recovered, .3);
    }
    assert.ok(partner.x > atTreatment, 'an explicit follow order still resumes the physical escort');
  }
});

test('extraction never marks a remote companion evacuated; explicit leaving has a distinct persistent consequence', () => {
  const f = arena(), [a, b] = f.state.insertion.companions;
  f.state.phase = 'extraction'; f.state.player.x = f.state.world.extraction.x - f.state.player.width / 2;
  assert.equal(r.beginHuntCompanionBoarding(f.state.insertion, f.state.world), false);
  assert.equal(r.commandHuntCompanion(f.state, a.id, 'leave'), true);
  Object.assign(b, { x: f.state.world.extraction.x - b.width / 2 + 40, health: 90, grounded: true });
  assert.equal(r.beginHuntCompanionBoarding(f.state.insertion, f.state.world), true);
  const boarding = r.huntInsertionOutcome(f.state.insertion, 'live-new');
  assert.deepEqual(plain(boarding.extracted), [], 'boarding is not yet an evacuation');
  r.completeHuntCompanionBoarding(f.state.insertion);
  const completed = r.huntInsertionOutcome(f.state.insertion, 'live-new');
  assert.deepEqual(plain(completed.extracted), ['saketh']); assert.deepEqual(plain(completed.leftBehind), ['karhek']);
  assert.deepEqual(plain(completed.injured), ['saketh']); assert.equal(completed.runId, 'live-new');
  assert.ok(a.x < 1_000, 'abandonment did not move the missing hunter to the beacon');
});

test('native extraction interaction refuses remote members, then starts their boarding only with the actual ship', () => {
  const f = arena();
  const input = { keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const completed = [];
  const frame = () => {
    f.state.elapsed += 1 / 60;
    r.updatePlayer(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, 'hunter', input, 1 / 60, result => completed.push(result));
    r.updateHuntInsertionCompanions(f.state, f.mission, 1 / 60);
  };
  // A successful extraction needs the actual Apex claim. Arrange reachable
  // bodies in this isolated arena, then let native damage and ritual input
  // produce the trophy, victory animation and arriving ship.
  Object.assign(f.state.player, { y: f.state.world.floorY - f.state.player.height,
    previousY: f.state.world.floorY - f.state.player.height, grounded: true, climbing: false });
  Object.assign(f.state.boss, { active: true,
    x: f.state.player.x + f.state.player.width / 2 + 40 - f.state.boss.width / 2,
    y: f.state.world.floorY - f.state.boss.height, knockbackRestY: f.state.world.floorY - f.state.boss.height });
  r.damageEnemy(f.state, f.mission, f.state.boss, f.state.boss.maxHealth + 1, 'melee');
  assert.equal(f.state.phase, 'trophy');
  r.interact(f.state, f.mission, 'hunter');
  assert.equal(f.state.trophyExtracting, true);
  for (let tick = 0; tick < 1200 && f.state.trophyExtracting; tick++) {
    const ritual = f.state.trophyRitual;
    if (ritual.phase === 'cue' && ritual.cueElapsedSeconds >= .48)
      input.pressed.add(ritual.sequence[ritual.cueIndex]);
    frame();
  }
  assert.equal(f.state.phase, 'extraction');
  assert.equal(f.state.trophyCarried, true);
  assert.equal(f.state.trophyClaim.definitionId, f.mission.trophy.id);
  assert.equal(f.state.retreatRequestedV1, false);
  for (let tick = 0; tick < 600 && (!f.state.trophyVictory.complete || f.state.dropShip.phase !== 'hover'); tick++) frame();
  assert.equal(f.state.trophyVictory.complete, true);
  assert.equal(f.state.dropShip.phase, 'hover');
  assert.equal(completed.length, 0, 'claiming the trophy cannot complete extraction');
  f.state.player.x = f.state.world.extraction.x - f.state.player.width / 2;
  r.interact(f.state, f.mission, 'hunter');
  assert.notEqual(f.state.dropShip.phase, 'boarding'); assert.match(f.state.message, /Triade incomplète/);
  f.state.insertion.companions.forEach((member, index) => Object.assign(member, {
    x: f.state.world.extraction.x - member.width / 2 + (index ? 55 : -55), grounded: true }));
  r.interact(f.state, f.mission, 'hunter');
  assert.equal(f.state.dropShip.phase, 'boarding'); assert.ok(f.state.insertion.companions.every(member => member.status === 'boarding'));
  const restoredPhases = new Set();
  for (let tick = 0; tick < 300 && completed.length === 0; tick++) {
    frame();
    if (!completed.length && !restoredPhases.has(f.state.dropShip.phase)) {
      const checkpoint = r.captureCheckpoint(f.state, 'resume');
      const archive = r.serializeActiveHuntCheckpoint(checkpoint, 0);
      const decoded = r.deserializeActiveHuntCheckpoint(archive); assert.ok(decoded, `legitimate ${f.state.dropShip.phase} archive`);
      const base = fixture('ship', 'triad', 'jungle-vey', 'claimed-again');
      const resumed = r.restoreCheckpoint(base.state, decoded.checkpoint, 'resume');
      assert.deepEqual(plain(resumed.insertion), plain(f.state.insertion));
      assert.equal(resumed.insertionRunId, 'claimed-again');
      restoredPhases.add(f.state.dropShip.phase);
    }
  }
  assert.equal(completed.length, 1, 'actual ship completion produces one result');
  assert.equal(completed[0].outcome, 'success');
  assert.deepEqual(plain(completed[0].insertionOutcome.extracted), ['karhek', 'saketh']);
  assert.deepEqual(plain(completed[0].insertionOutcome.leftBehind), []);
  assert.deepEqual([...restoredPhases].sort(), ['boarding', 'departure']);
});


test('V22 earned companion mastery is a bounded real strike and cadence modifier, never a global boost',()=>{
  const ordinary=escortEncounter(), trained=escortEncounter(), foreign=escortEncounter(), overLimit=escortEncounter();
  for(const sample of [ordinary,trained,foreign,overLimit]){
    r.updateRegularEnemy(sample.f.state,sample.enemy,sample.f.mission,1/60);
    assert.equal(sample.f.state.aiBrains[sample.enemy.id].mode,'engage');
  }
  r.updateHuntInsertionCompanions(ordinary.f.state,ordinary.f.mission,1/60);
  r.updateHuntInsertionCompanions(trained.f.state,trained.f.mission,1/60,new Set(['karhek']),
    {karhek:{damageBonus:4,attackCooldownMultiplier:.94}});
  r.updateHuntInsertionCompanions(foreign.f.state,foreign.f.mission,1/60,undefined,
    {'pred-jungle-pre1987':{damageBonus:4,attackCooldownMultiplier:.94}});
  r.updateHuntInsertionCompanions(overLimit.f.state,overLimit.f.mission,1/60,undefined,
    {karhek:{damageBonus:999,attackCooldownMultiplier:0}});
  assert.equal(ordinary.enemy.health,91,'baseline escort hit');
  assert.equal(trained.enemy.health,85,'existing pledged +2 stacks with earned bounded +4');
  assert.equal(foreign.enemy.health,91,'a film hunter absent from this mission grants no bonus');
  assert.equal(overLimit.enemy.health,87,'a malformed injected modifier cannot exceed +4');
  close(trained.member.attackCooldown,ordinary.member.attackCooldown*.94);
  close(overLimit.member.attackCooldown,ordinary.member.attackCooldown*.94);
  assert.equal(trained.f.state.insertion.companions.length,2,'mastery never spawns another actor');
  assert.equal(ordinary.f.state.insertion.companions.length,2);
});


test('V23 training makes Saar-Kesh a modestly faster follower without creating extra crew',()=>{
  const base=arena(),trained=arena(),spoofed=arena();
  const configure=f=>{
    const member=f.state.insertion.companions[0];
    member.id='cadet-sable'; member.x=450; member.y=f.state.world.floorY-member.height;
    member.order='follow'; member.attackCooldown=0; member.grounded=true;
    f.state.insertion.companions[1].order='hold';
    Object.assign(f.state.player,{x:900,y:f.state.world.floorY-f.state.player.height,facing:1});
    return member;
  };
  const b=configure(base),t=configure(trained),s=configure(spoofed);
  const stepTraining=(f,ability)=>r.stepHuntCompanions(f.state.insertion,{
    delta:.1,elapsed:1,player:f.state.player,world:f.state.world,enemies:[],
    covers:[],extracting:false,
    ...(ability?{trainingDoctrineV23:ability}:{})
  });
  const a=stepTraining(base),trainedHits=stepTraining(trained,{'cadet-sable':'tracking'});
  stepTraining(spoofed,{'cadet-cendre':'rear-guard'});
  assert.equal(a.length,0); assert.equal(trainedHits.length,0);
  assert.ok(t.x>b.x,'field-trained pisteur follows faster in the same live collision solver');
  close(s.x,b.x,.01);
  assert.equal(trained.state.insertion.companions.length,2,'training never creates a third body');
  assert.equal(t.maxHealth,b.maxHealth,'training does not alter health');
});

test('V23 rear-guard doctrine extends Vrakh-Sen defensive selection without granting blind fire',()=>{
  const basic=escortEncounter(), trained=escortEncounter();
  const prepare=sample=>{
    sample.member.id='cadet-cendre';sample.member.order='hold';
    sample.member.attackCooldown=0;
    sample.member.health=sample.member.maxHealth;
    const center=sample.member.x+sample.member.width/2;
    sample.enemy.x=center+104-sample.enemy.width/2;
    sample.enemy.y=sample.f.state.world.floorY-sample.enemy.height;
    sample.f.state.aiBrains[sample.enemy.id].mode='engage';
    sample.f.state.aiBrains[sample.enemy.id].lostContactSeconds=0;
    const input={delta:1/60,elapsed:1,world:sample.f.state.world,player:sample.f.state.player,
      enemies:sample.f.state.enemies,enemyBrains:sample.f.state.aiBrains,covers:[],
      extracting:false};
    return input;
  };
  const one=prepare(basic),two=prepare(trained);
  const noSkill=r.stepHuntCompanions(basic.f.state.insertion,one);
  const trainedSkill=r.stepHuntCompanions(trained.f.state.insertion,{
    ...two,trainingDoctrineV23:{'cadet-cendre':'rear-guard'}});
  assert.equal(noSkill.length,0,'hold reach 100 cannot reach this already identified threat');
  assert.equal(trainedSkill.length,1,'real trained guard can intercept within a still bounded strike radius');
  assert.equal(trainedSkill[0].memberId,'cadet-cendre');
  assert.ok(trainedSkill[0].damage>0);
  assert.equal(trained.f.state.insertion.companions.length,2);
  assert.equal(trained.member.maxHealth,basic.member.maxHealth);
  assert.equal(trained.member.status,'active');
  assert.equal(trained.member.order,'hold');
});


test('V25 five real tactical orders are distinct, bounded and do not invent early extraction',()=>{
  const orders=r.HUNT_TACTICAL_ORDERS_V25;
  assert.deepEqual(plain(orders), ['follow','hold','guard','regroup','extract']);
  assert.ok(orders.every(order=>r.validHuntTacticalOrderV25(order)));
  assert.equal(r.validHuntTacticalOrderV25('teleport'),false);
  const base={memberIndex:0,leaderCenterX:1000,leaderFacing:1,extractionX:1800,extracting:false};
  const guard=r.huntTacticalGoalV25({...base,order:'guard'});
  const regroup=r.huntTacticalGoalV25({...base,order:'regroup'});
  const hold=r.huntTacticalGoalV25({...base,order:'hold'});
  const returnEarly=r.huntTacticalGoalV25({...base,order:'extract'});
  const returnActual=r.huntTacticalGoalV25({...base,order:'extract',extracting:true});
  assert.equal(guard.x,1075,'guard physically screens in front of the player');
  assert.equal(regroup.x,945,'regroup deliberately falls behind the player');
  assert.equal(hold.advance,false,'hold does not follow a moved goal');
  assert.equal(returnEarly.extractionGoal,false,'early extraction never routes to a beacon');
  assert.equal(returnActual.extractionGoal,true);
  assert.equal(returnActual.x,1750);
  assert.equal(r.huntTacticalMayTargetV25({order:'regroup',immediateThreat:false,distanceToLeader:40}),false);
  assert.equal(r.huntTacticalMayTargetV25({order:'extract',immediateThreat:true,distanceToLeader:800}),true);
  assert.equal(r.huntTacticalMayTargetV25({order:'guard',immediateThreat:false,distanceToLeader:900}),false);
  assert.equal(r.huntTacticalMayTargetV25({order:'guard',immediateThreat:false,distanceToLeader:100}),true);
});

test('V25 guard and regroup travel using the native physical sweep, holding teammate stays still',()=>{
  const f=arena(), [actor,other]=f.state.insertion.companions;
  const leader=f.state.player;
  Object.assign(leader,{x:900,facing:1});
  assert.equal(r.commandHuntCompanion(f.state,other.id,'hold'),true);
  const fixed=other.x;
  assert.equal(r.commandHuntCompanion(f.state,actor.id,'guard'),true);
  let largestStep=0,previousX=actor.x;
  step(f,7,()=>{
    largestStep=Math.max(largestStep,Math.abs(actor.x-previousX));
    previousX=actor.x;
  });
  assert.equal(actor.order,'guard');
  assert.ok(actor.x>leader.x,'guard crosses physically to protective front position');
  assert.ok(largestStep<=400/60+.5,'no instant snap or illegal speed');
  close(other.x,fixed);
  const guardX=actor.x;
  assert.equal(r.commandHuntCompanion(f.state,actor.id,'regroup'),true);
  step(f,4);
  assert.ok(actor.x<leader.x,'regroup moves physically behind the player');
  assert.ok(actor.x<guardX-60);
  assert.equal(r.commandHuntCompanion(f.state,actor.id,'follow'),true);
  assert.equal(actor.order,'follow');
});

test('V25 extract command requires the actual extraction phase and still needs the true boarding checks',()=>{
  const f=arena(),[actor,other]=f.state.insertion.companions;
  f.state.world.extraction={...f.state.world.extraction,x:1600};
  Object.assign(f.state.player,{x:800,facing:1});
  other.order='hold';other.x=2700;
  assert.equal(r.commandHuntCompanion(f.state,actor.id,'extract'),false);
  f.state.phase='extraction';
  assert.equal(r.commandHuntCompanion(f.state,actor.id,'extract'),true);
  assert.equal(actor.order,'extract');
  assert.equal(r.beginHuntCompanionBoarding(f.state.insertion,f.state.world),false,
    'an order is not a magical extraction or ship boarding');
  step(f,13);
  assert.ok(actor.x>1350 && actor.x<1800,'member reaches the true beacon by walking/running');
  assert.equal(actor.status,'active');
  assert.equal(r.beginHuntCompanionBoarding(f.state.insertion,f.state.world),false,
    'second distant member and player have not boarded');
});

test('V25 physical tactical order survives an active checkpoint, forged orders are invalid',()=>{
  const f=fixture(),id=f.state.insertion.companions[0].id;
  assert.equal(r.commandHuntCompanion(f.state,id,'guard'),true);
  const checkpoint=r.captureCheckpoint(f.state,'resume');
  const restored=r.restoreCheckpoint(fixture().state,checkpoint,'resume');
  assert.equal(restored.insertion.companions[0].order,'guard');
  const forged=r.captureCheckpoint(f.state,'resume');
  forged.insertion.companions[0].order='instant-extract';
  assert.equal(r.deserializeActiveHuntCheckpoint(r.serializeActiveHuntCheckpoint(forged,0)),null,
    'a forged tactical order cannot enter a portable archive');
  const live=fixture().state;
  const refused=r.restoreCheckpoint(live,forged,'resume');
  assert.equal(refused.paused,true);
  assert.match(refused.message,/reprise refusée/);
  assert.deepEqual(plain(refused.insertion),plain(live.insertion),
    'refusal keeps the live triad intact instead of applying the forged order');
  const legacy=r.captureCheckpoint(f.state,'resume');
  legacy.insertion.companions[0].order='hold';
  assert.equal(r.restoreCheckpoint(fixture().state,legacy,'resume').insertion.companions[0].order,'hold');
});

test('V25 regroup suppresses opportunistic strikes; guard responds only to visible local threats',()=>{
  const f=arena(),[actor,other]=f.state.insertion.companions;
  Object.assign(actor,{x:1050,y:f.state.world.floorY-actor.height,attackCooldown:0,order:'regroup'});
  other.x=3500;other.order='hold';
  Object.assign(f.state.player,{x:980,facing:1});
  const enemy=regular(f,{x:1110,health:100});
  f.state.aiBrains[enemy.id].mode='engage';
  f.state.aiBrains[enemy.id].lostContactSeconds=0;
  enemy.pendingAttackId=null;
  enemy.pendingAttackTargetId=undefined;
  r.updateHuntInsertionCompanions(f.state,f.mission,0);
  assert.equal(enemy.health,100,'no unsolicited pursuit while regrouping');
  assert.equal(r.commandHuntCompanion(f.state,actor.id,'guard'),true);
  actor.attackCooldown=0;
  r.updateHuntInsertionCompanions(f.state,f.mission,0);
  assert.ok(enemy.health<100,'guard may protect when a nearby enemy actively engages');
  assert.equal(other.order,'hold');
});


test('V25.1 learned field and confirmed loyalty damage use one earned cap, pledge stays separate',()=>{
  const bonus=r.combineCompanionCombatBonusesV251;
  assert.deepEqual(plain(bonus({fieldMasteryDamage:0,loyaltyMasteryDamage:0,pledged:false})),
    {field:0,loyalty:0,earned:0,pledged:0,total:0});
  assert.equal(bonus({fieldMasteryDamage:4,loyaltyMasteryDamage:3,pledged:true}).total,6,
    '4 + 3 + 2 must NOT become +9 as two copies of the same earned skill');
  assert.equal(bonus({fieldMasteryDamage:0,loyaltyMasteryDamage:3,pledged:true}).total,5,
    'a source-locked guest can gain cooperation and an earned pledge without field XP');
  assert.equal(bonus({fieldMasteryDamage:4,loyaltyMasteryDamage:0,pledged:false}).total,4,
    'original V22 field-only combat must remain byte-equivalent');
  assert.equal(bonus({fieldMasteryDamage:999,loyaltyMasteryDamage:3,pledged:false}).total,3,
    'a forged field bonus is rejected, not clamped into a new entitlement');
  assert.equal(bonus({fieldMasteryDamage:1.5,loyaltyMasteryDamage:-4,pledged:true}).total,2);
  assert.equal(bonus({fieldMasteryDamage:NaN,loyaltyMasteryDamage:Infinity,pledged:false}).total,0);
  assert.equal(r.COMPANION_DAMAGE_CAPS_V251.combinedMax,6);
});

test('V25.1 an actual living escort strike never adds separate V22+V23 raw damage together',()=>{
  const f=arena(),[actor,other]=f.state.insertion.companions;
  const enemy=regular(f,{x:actor.x+65,health:100});
  Object.assign(actor,{order:'hold',attackCooldown:0,y:f.state.world.floorY-actor.height});
  other.x=3500;other.order='hold';
  Object.assign(f.state.player,{x:actor.x+110,facing:1});
  enemy.pendingAttackId='melee-attack';
  enemy.pendingAttackTargetId='hunter';
  const base={delta:0,elapsed:1,world:f.state.world,player:f.state.player,
    enemies:[enemy],extracting:false};
  const ordinary=r.stepHuntCompanions(f.state.insertion,base);
  const a=ordinary.find(s=>s.memberId===actor.id);
  assert.ok(a,'a genuinely telegraphed hostile target must be in melee reach');
  actor.attackCooldown=0;
  const combined=r.stepHuntCompanions(f.state.insertion,{
    ...base,
    masteryCombatV22:{[actor.id]:{damageBonus:4,attackCooldownMultiplier:0.94}},
    cooperationDamageBonusV23:new Map([[actor.id,3]]),
    loyaltyPledgedIds:new Set([actor.id]),
  });
  assert.equal(combined.find(s=>s.memberId===actor.id).damage,a.damage+6,
    'single cap +4 and already verified pledged +2; never +9');
  assert.equal(actor.maxHealth,100,'no health inflation or bypass of checkpoint bounds');
});
