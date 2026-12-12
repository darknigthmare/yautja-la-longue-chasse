console.log('NATIVE_DIAGNOSTIC_START ' + new Date().toISOString());
import assert from 'node:assert/strict';
import nodeTest, { after } from 'node:test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { loadPlanetaryNativeV4 } from 'file:///workspace/scratch/4d274cd880e5/yautja-planets/tests/helpers/planetary-native-v4.mjs';

const api = await loadPlanetaryNativeV4();
const OWNER = '2026-12-11T13:00:00.000Z', BODY = 'planet-nivalis-c';
const plain = value => JSON.parse(JSON.stringify(value));
const reports = [], failures = [];
function test(name, callback) {
  return nodeTest(name, async context => {
    try { await callback(context); }
    catch (error) { failures.push({ case: name, message: error.message }); throw error; }
  });
}
function campaignFixture(name) {
  const values = new Map(), storage = { get length() { return values.size; }, key: n => [...values.keys()][n] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key), clear: () => values.clear() };
  const key = 'planetary-native-v4-' + name;
  let save = api.defaultSave(OWNER);
  function write(journal) {
    const result = api.writeSaveWithStatus(journal ? { ...save, planetaryExpeditionsV1: journal } : save, storage, key);
    assert.equal(result.persisted, true, `actual campaign writer: ${result.failure}`); save = result.save;
    const loaded = api.loadSaveWithStatus(storage, key); assert.equal(loaded.loaded, true);
    if (journal) assert.deepEqual(loaded.save.planetaryExpeditionsV1, journal);
  }
  write();
  return { get save() { return save; }, write };
}
function scenario(campaign, { bodyId = BODY, index = 1, routeId = 'low' } = {}) {
  const started = api.beginPlanetaryExpeditionV4(campaign.save.planetaryExpeditionsV1, OWNER,
    { bodyId, regionId: `${bodyId}-region-${index}`, routeId, insertionSiteId: 'landing' });
  assert.equal(started.accepted, true, started.message); campaign.write(started.state);
  let journal = started.state;
  const identity = api.planetaryExpeditionIdentityV4(journal.active);
  const level = api.buildPlanetaryExpeditionLevelV4(journal.active);
  assert.deepEqual(api.validateHuntCustomLevelV1(level), []);
  const mission = api.planetaryExpeditionMissionV4(journal.active, api.MISSION_BY_ID[api.planetaryExpeditionHostV1(bodyId)]);
  const save = campaign.save;
  function make() {
    const game = api.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
      false, false, 7, save.exploration, undefined, identity.runId, undefined, level);
    game.planetarySceneV4 = identity; return game;
  }
  let game = make();
  const input = { keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const results = []; let frames = 0, climbedFrames = 0;
  const enemy = (i = 0) => game.enemies[i];
  const neutral = () => { input.keyboardHeld.clear(); input.pressed.clear(); };
  function frame() {
    api.stepGame(game, mission, save.loadout, save.inventory, save.appearance, 'hunter', input, 1 / 60, result => results.push(result));
    frames++; if (game.player.climbing) climbedFrames++;
    assert.ok(game.player.health > 0, `native survivor: ${JSON.stringify({ x: game.player.x, y: game.player.y, message: game.message })}`);
  }
  function wait(seconds, done = () => false) { neutral(); for (let i = 0; i < Math.ceil(seconds * 60) && !done(); i++) frame(); }
  function press(action) { input.pressed.add(action); frame(); }
  function walk(target, { expectedFloor, maxFrames = 1800 } = {}) {
    neutral(); let stalled = 0;
    for (let i = 0; i < maxFrames; i++) {
      const gap = target - game.player.x - game.player.width / 2;
      input.keyboardHeld.clear(); if (Math.abs(gap) > 6) input.keyboardHeld.add(gap > 0 ? 'right' : 'left');
      if (stalled > 12 && game.player.grounded) { input.pressed.add('jump'); stalled = 0; }
      const x = game.player.x; frame();
      stalled = Math.abs(game.player.x - x) < .1 && Math.abs(gap) > 6 ? stalled + 1 : 0;
      if (Math.abs(gap) <= 6 && Math.abs(game.player.velocityX) < 6 && game.player.grounded &&
        (expectedFloor === undefined || Math.abs(game.player.y + game.player.height - expectedFloor) < 2)) { neutral(); return; }
      assert.equal(results.length, 0);
    }
    assert.fail(`unreached ${target}: ${JSON.stringify({ x: game.player.x, y: game.player.y, health: game.player.health, message: game.message })}`);
  }
  function toCamp() {
    assert.equal(game.enemies.length, level.authoredScene.actors.length);
    assert.ok(game.enemies.every(actor => !actor.active), 'all contacts wait for actual entry');
    walk(level.authoredScene.objectives[0].sites[0].x, { expectedFloor: level.world.floorY });
    walk(level.authoredScene.objectives[1].sites[0].x, { expectedFloor: level.world.floorY });
    const camp = level.authoredScene.objectives[1];
    wait(camp.sites[0].holdSeconds + 1, () => game.completedObjectives.has(camp.id));
    assert.ok(game.completedObjectives.has(camp.id));
    assert.ok(game.enemies.every(actor => actor.active === (index < 3)));
  }
  function scan() { wait(8, () => game.player.scanCooldown <= 0); press('scan'); }
  function enterInterior() {
    const entry = level.authoredScene.objectives.find(objective => objective.id.endsWith('-entry'));
    assert.ok(entry); assert.ok(game.enemies.every(actor => !actor.active));
    walk(entry.sites[0].x, { expectedFloor: entry.sites[0].y }); press('interact');
    assert.ok(game.completedObjectives.has(entry.id)); assert.ok(game.enemies.every(actor => actor.active));
  }
  function approach(i) {
    let target = level.authoredScene.actors[i].x - 180;
    const support = level.world.platforms.find(p => p.y > 300 && p.y < level.world.floorY && target >= p.x && target <= p.x + p.width);
    if (support) target = support.x + support.width + game.player.width / 2 + 14;
    walk(target, { expectedFloor: level.world.floorY });
  }
  const view = () => {
    const point = api.captureCheckpoint(game, 'resume');
    return plain({ player: Object.fromEntries(['x', 'y', 'velocityX', 'velocityY', 'health', 'energy', 'weaponAmmo', 'medicomps', 'stimCharges', 'grounded'].map(k => [k, point.player[k]])),
      enemies: point.enemies, aiBrains: point.aiBrains, elapsed: point.elapsed,
      completed: [...game.completedObjectives], runtime: game.authoredRuntimeV1 });
  };
  function captureAndResume() {
    neutral(); if (!game.paused) press('pause');
    const before = view();
    for (let i = 0; i < 15; i++) { input.keyboardHeld.add('right'); input.pressed.add('melee'); frame(); }
    neutral(); assert.deepEqual(view(), before, 'pause preserves every native contact and AI brain');
    const payload = api.persistencePayloadFor(game); assert.ok(payload, 'native V4 envelope serializes all contacts');
    const change = api.checkpointPlanetaryExpeditionV4(journal, OWNER, identity.runId, payload);
    assert.equal(change.accepted, true, change.message); campaign.write(change.state); journal = change.state;
    const snapshot = api.normalizePlanetaryExpeditionsV4(plain(journal), OWNER).active.checkpoint.snapshot;
    const decoded = api.deserializeActiveHuntCheckpoint(snapshot, level, undefined, undefined, identity);
    assert.ok(decoded, 'full native decoder accepts the exact V4 body, player and ordered AI state');
    assert.equal(api.deserializeActiveHuntCheckpoint(snapshot, level), null);
    assert.equal(api.deserializeActiveHuntCheckpoint(snapshot, level, identity), null);
    assert.equal(api.deserializeActiveHuntCheckpoint(snapshot, level, undefined, identity), null, 'V3 host rejects V4');
    for (const wrong of [{ ...identity, runId: identity.runId.replace(/-[0-9]+-planet-/, '-999999-planet-') },
      { ...identity, regionId: `${bodyId}-region-${index === 3 ? 1 : 3}` }, { ...identity, routeId: routeId === 'low' ? 'high' : 'low' }])
      assert.equal(api.deserializeActiveHuntCheckpoint(snapshot, level, undefined, undefined, wrong), null);
    const corrupt = structuredClone(snapshot); corrupt.checkpoint.player.weaponAmmo = ['not-ammunition'];
    corrupt.checksum = api.activeHuntSnapshotChecksum(JSON.stringify(corrupt.checkpoint));
    assert.equal(api.planetarySceneCheckpointEnvelopeValidV4(corrupt, identity, level), true);
    assert.equal(api.checkpointPlanetaryExpeditionV4(journal, OWNER, identity.runId, { ...payload, snapshot: corrupt }).accepted, false,
      'valid encounter envelope cannot bypass native equipment validation');
    game = api.restoreCheckpoint(make(), decoded.checkpoint, 'resume');
    assert.deepEqual(view(), before, 'fresh engine restores all positions, wounds, scans, attacks, AI and supplies exactly');
    assert.equal(game.paused, true); press('pause'); assert.equal(game.paused, false);
    return payload.elapsed;
  }
  function fight(i, until = 'dead') {
    neutral(); const originalHealth = enemy(i).health;
    for (let frameNumber = 0; frameNumber < 1200 && enemy(i).alive; frameNumber++) {
      const gap = enemy(i).x + enemy(i).width / 2 - game.player.x - game.player.width / 2;
      input.keyboardHeld.clear(); if (Math.abs(gap) > 42) input.keyboardHeld.add(gap > 0 ? 'right' : 'left');
      if (frameNumber % 24 === 0) input.pressed.add('melee');
      frame();
      if (until === 'wounded' && enemy(i).health < originalHealth) { neutral(); return; }
    }
    neutral(); assert.equal(enemy(i).alive, false, 'actual melee inputs neutralize this specific contact');
  }
  function receive(outcome = 'abandoned') {
    const result = results[0] ?? api.resultFor(game, mission, 'hunter', outcome);
    assert.equal(result.planetaryEncounterReportV3, undefined);
    assert.deepEqual(result.planetaryEncounterReportV4.actors.map(actor => actor.actorId), game.enemies.map(actor => actor.id));
    const change = api.settlePlanetaryExpeditionV4(journal, OWNER, identity.runId, result);
    assert.equal(change.accepted, true, change.message); campaign.write(change.state); journal = change.state;
    assert.equal(api.settlePlanetaryExpeditionV4(journal, OWNER, identity.runId, result).accepted, false);
    return change.state;
  }
  const metrics = () => ({ bodyId, regionId: identity.regionId, routeId, frames, climbedFrames, elapsed: game.elapsed,
    playerHealth: game.player.health, kills: game.kills, contacts: game.enemies.map(actor => ({ actorId: actor.id,
      rosterId: actor.authoredRosterIdV1, alive: actor.alive, scanned: actor.scanned, health: actor.health,
      maxHealth: actor.maxHealth, attackAt: actor.authoredAttackAtV1 ?? null })) });
  return { identity, level, mission, input, results, get game() { return game; }, get journal() { return journal; },
    frame, wait, press, walk, neutral, toCamp, scan, enterInterior, approach, enemy, captureAndResume, fight, receive, metrics };
}

function finishRoute(s) {
  for (const objective of s.level.authoredScene.objectives.slice(2)) {
    if (s.game.completedObjectives.has(objective.id)) continue;
    if (objective.id.endsWith('-evidence') && s.identity.routeId === 'high') {
      const ascent = s.level.world.climbables[0];
      s.walk(ascent.x + ascent.width / 2, { expectedFloor: s.level.world.floorY });
      s.input.keyboardHeld.add('up');
      for (let i = 0; i < 240 && s.game.player.y > ascent.y - s.game.player.height * .38 + 2; i++) s.frame();
      assert.equal(s.game.player.climbing, true);
      s.neutral(); s.input.keyboardHeld.add('right'); s.input.keyboardHeld.add('jump'); s.press('jump');
      for (let i = 0; i < 18; i++) s.frame();
    }
    s.walk(objective.sites[0].x, { expectedFloor: objective.sites[0].y });
    if (objective.action === 'scan') s.scan(); else s.press('interact');
    assert.ok(s.game.completedObjectives.has(objective.id), objective.id);
  }
  assert.equal(s.game.phase, 'extraction');
  s.walk(s.level.world.extraction.x, { expectedFloor: s.level.world.floorY });
  for (let i = 0; i < 1500 && !s.results.length; i++) { if (i % 60 === 0) s.input.pressed.add('interact'); s.frame(); }
  assert.equal(s.results.length, 1); assert.equal(s.results[0].outcome, 'success');
  assert.equal(s.game.dropShip.phase, 'complete'); assert.deepEqual(s.results[0].trophyClaims, []);
  const returned = s.receive('success');
  reports.push({ case: 'physical-regional-return', writerConfirmed: true, ...s.metrics() });
  return returned;
}


const diag = { schemaVersion: 1, startedAt: new Date().toISOString(), scope: 'native-only-double-patrol-scan-wound-checkpoint',
  status: 'running', noHealthOrObjectiveInjection: true, sourceSha256: {}, steps: [], error: null,
  limits: ['No DOM, image decode, canvas draw or browser screenshot is exercised.',
    'Fixed random seed and default campaign loadout from the existing native helper.',
    'Camp, approaches, scans and melee use actual stepGame inputs.'] };
const output = new URL('./diagnostic.json', import.meta.url);
const sourcePaths = ['app/game/HuntCanvas.tsx', 'app/game/systems/planetaryFaunaV4.ts',
  'app/game/systems/planetaryExpeditionV4.ts', 'app/game/systems/planetarySceneCheckpointV4.ts',
  'app/game/systems/huntCaptureCheckpointCodecV2.ts', 'tests/planetary-native-fauna-v4.test.mjs',
  'tests/helpers/planetary-native-v4.mjs'];
for (const path of sourcePaths) diag.sourceSha256[path] = createHash('sha256')
  .update(await readFile(new URL(path, 'file:///workspace/scratch/4d274cd880e5/yautja-planets/'))).digest('hex');
let s, currentStage;
const compact = () => s ? { ...s.metrics(), paused: s.game.paused,
  player: { x: s.game.player.x, y: s.game.player.y, health: s.game.player.health, energy: s.game.player.energy },
  completed: [...s.game.completedObjectives],
  contacts: s.game.enemies.map(e => ({ actorId: e.id, rosterId: e.authoredRosterIdV1, x: e.x, y: e.y,
    active: e.active, alive: e.alive, scanned: e.scanned, health: e.health, maxHealth: e.maxHealth,
    observedAtSeconds: e.planetaryObservedAtV3 ?? null })) } : null;
async function stage(name, fn) {
  currentStage = name;
  const row = { name, startedAt: new Date().toISOString(), before: compact(), status: 'running' };
  diag.steps.push(row); await writeFile(output, JSON.stringify(diag, null, 2) + '\n');
  console.log('START ' + name + ' ' + JSON.stringify({ nativeElapsed: row.before?.elapsed, frames: row.before?.frames }));
  const start = performance.now();
  fn(); row.wallMs = performance.now() - start; row.after = compact(); row.status = 'pass';
  console.log('PASS ' + name + ' ' + JSON.stringify({ wallMs: row.wallMs, state: row.after }));
  await writeFile(output, JSON.stringify(diag, null, 2) + '\n');
}
try {
  await stage('create-campaign-and-real-native-scene', () => {
    const campaign = campaignFixture('diagnostic-two-patrols'); s = scenario(campaign);
    assert.equal(s.game.enemies.length, 3);
    assert.deepEqual(s.game.enemies.slice(1).map(e => e.authoredRosterIdV1), ['common--colonial-patrol', 'common--colonial-patrol']);
  });
  const actorIds = s.game.enemies.map(e => e.id);
  await stage('activate-camp-by-walking-and-native-hold', () => s.toCamp());
  await stage('approach-first-patrol-by-walking', () => s.approach(1));
  await stage('scan-first-patrol-by-input', () => {
    s.scan(); assert.equal(s.enemy(1).scanned, true);
    assert.equal(typeof s.enemy(1).planetaryObservedAtV3, 'number');
    assert.equal(s.enemy(2).scanned, false);
  });
  await stage('wound-first-patrol-by-melee-input', () => {
    s.fight(1, 'wounded'); assert.ok(s.enemy(1).alive && s.enemy(1).health > 0 && s.enemy(1).health < s.enemy(1).maxHealth);
    assert.equal(s.enemy(2).health, s.enemy(2).maxHealth);
  });
  await stage('checkpoint-writer-and-native-restore-after-first-patrol', () => s.captureAndResume());
  await stage('approach-second-patrol-by-walking', () => s.approach(2));
  await stage('scan-second-patrol-by-input', () => {
    s.scan(); assert.equal(s.enemy(2).scanned, true);
    assert.equal(typeof s.enemy(2).planetaryObservedAtV3, 'number');
  });
  await stage('checkpoint-writer-and-native-restore-after-second-scan', () => s.captureAndResume());
  await stage('wound-second-patrol-by-melee-input', () => {
    s.fight(2, 'wounded'); assert.ok(s.enemy(2).alive && s.enemy(2).health > 0 && s.enemy(2).health < s.enemy(2).maxHealth);
    assert.ok(s.enemy(1).alive && s.enemy(1).health > 0 && s.enemy(1).health < s.enemy(1).maxHealth);
  });
  await stage('checkpoint-writer-and-native-restore-with-both-wounds', () => s.captureAndResume());
  await stage('settle-and-persist-both-observations-and-wounds', () => {
    const returned = s.receive();
    const contacts = returned.bodies[BODY].regions[s.identity.regionId].contacts;
    assert.deepEqual(contacts.map(e => e.actorId), actorIds);
    for (const i of [1, 2]) {
      assert.equal(contacts[i].observed, true);
      assert.ok(contacts[i].healthRatio > 0 && contacts[i].healthRatio < 1);
      assert.ok(Math.abs(contacts[i].healthRatio - s.enemy(i).health / s.enemy(i).maxHealth) < 1e-12);
    }
    diag.persistedContacts = contacts;
  });
  diag.status = 'pass'; diag.finishedAt = new Date().toISOString();
} catch (error) {
  diag.status = 'fail'; diag.finishedAt = new Date().toISOString();
  diag.error = { stage: currentStage, message: error.message, stack: error.stack, native: compact() };
  console.error('FAIL ' + JSON.stringify(diag.error)); process.exitCode = 1;
} finally {
  await writeFile(output, JSON.stringify(diag, null, 2) + '\n');
  console.log('NATIVE_DOUBLE_PATROL_RESULT:' + JSON.stringify({ status: diag.status, stages: diag.steps.length,
    passed: diag.steps.filter(row => row.status === 'pass').length, errorStage: diag.error?.stage ?? null, final: compact() }));
}
