import assert from 'node:assert/strict';
import nodeTest, { after } from 'node:test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// Real engine, inputs, enemies and writer. Only an in-memory export exposes its
// private functions; production sources and old native suites stay untouched.
const sourceUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
const source = await readFile(sourceUrl, 'utf8');
const compiled = await build({ stdin: { contents: source.replace('export default function HuntCanvas', 'function HuntCanvas') + `
export { makeGameState, stepGame, captureCheckpoint, persistencePayloadFor,
 serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint, resultFor, huntInsertionLineOfSight };
export { defaultSave, writeSaveWithStatus, loadSaveWithStatus } from './save';
export { MISSION_BY_ID } from './data';
export * from './systems/planetaryExpeditionV1';
export * from './systems/planetaryExpeditionV2';
export * from './systems/planetaryExpeditionV3';
export * from './systems/planetaryRegionsV2';
export * from './systems/planetaryFaunaV3';
export * from './systems/planetarySceneCheckpointV3';
export { activeHuntSnapshotChecksum } from './systems/activeHuntSave';
export { huntCustomLevelBindingV1, validateHuntCustomLevelV1 } from './systems/huntCustomLevelV1';
`, resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(sourceUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', loader: { '.module.css': 'empty' },
  external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} }, seededMath = Object.create(Math);
let seed = 0x3101210;
seededMath.random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
new Function('module', 'exports', 'require', 'document', 'navigator', 'Math', compiled.outputFiles[0].text)(
  mod, mod.exports, createRequire(import.meta.url), { hidden: false, hasFocus: () => true }, { getGamepads: () => [] }, seededMath);
const api = mod.exports, OWNER = '2026-12-10T20:00:00.000Z', BODY = 'planet-oseris-ii';
const plain = x => JSON.parse(JSON.stringify(x));
const reports = [], failures = [];
function test(name, callback) {
  return nodeTest(name, async context => {
    try { await callback(context); }
    catch (error) { failures.push({ case: name, message: error.message }); throw error; }
  });
}
function campaignFixture(name) {
  const values = new Map(), storage = { get length() { return values.size; }, key: n => [...values.keys()][n] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key), clear: () => values.clear() };
  const key = 'planetary-native-v3-' + name;
  let save = api.defaultSave(OWNER);
  function write(journal) {
    const r = api.writeSaveWithStatus(journal ? { ...save, planetaryExpeditionsV1: journal } : save, storage, key);
    assert.equal(r.persisted, true, `actual writer: ${r.failure}`); save = r.save;
    const reloaded = api.loadSaveWithStatus(storage, key); assert.equal(reloaded.loaded, true);
    if (journal) assert.deepEqual(reloaded.save.planetaryExpeditionsV1, journal);
  }
  write();
  return { get save() { return save; }, write };
}

function scenario(campaign, { bodyId = BODY, index = 1, routeId = 'low', insertionSiteId = 'landing', allocateCampKit = false,
  mutateLevel, difficulty = 'hunter' } = {}) {
  const previous = campaign.save.planetaryExpeditionsV1;
  const started = api.beginPlanetaryExpeditionV3(previous, OWNER, { bodyId, regionId: `${bodyId}-region-${index}`, routeId, insertionSiteId, allocateCampKit });
  assert.equal(started.accepted, true, started.message); campaign.write(started.state);
  let journal = started.state;
  const identity = api.planetaryExpeditionIdentityV3(journal.active);
  let level = api.buildPlanetaryExpeditionLevelV3(journal.active);
  if (mutateLevel) level = mutateLevel(structuredClone(level));
  assert.deepEqual(api.validateHuntCustomLevelV1(level), [], 'actual host validation precedes native makeGameState');
  const mission = api.planetaryExpeditionMissionV3(journal.active, api.MISSION_BY_ID[api.planetaryExpeditionHostV1(bodyId)]);
  const save = campaign.save;
  const make = () => {
    const state = api.makeGameState(mission, save.loadout, save.inventory, difficulty, save.appearance, false, false,
      7, save.exploration, undefined, identity.runId, undefined, level);
    state.planetarySceneV3 = identity;
    return state;
  };
  let game = make();
  const input = { keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(), previousGamepadButtons: [],
    activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const results = []; let frames = 0, climbedFrames = 0;
  const enemy = () => game.enemies[0];
  const neutral = () => { input.keyboardHeld.clear(); input.pressed.clear(); };
  const frame = () => {
    api.stepGame(game, mission, save.loadout, save.inventory, save.appearance, difficulty, input, 1 / 60, r => results.push(r));
    frames++; if (game.player.climbing) climbedFrames++;
    assert.ok(game.player.health > 0, `native survivor at ${game.player.x},${game.player.y}; ${game.message}`);
  };
  const wait = (seconds, predicate = () => false) => { neutral(); for (let i = 0; i < Math.ceil(seconds * 60) && !predicate(); i++) frame(); };
  const press = action => { input.pressed.add(action); frame(); };
  function walk(target, { maxFrames = 1800, expectedFloor } = {}) {
    neutral(); let stalled = 0;
    for (let i = 0; i < maxFrames; i++) {
      const d = target - game.player.x - game.player.width / 2;
      input.keyboardHeld.delete('left'); input.keyboardHeld.delete('right');
      if (Math.abs(d) > 6) input.keyboardHeld.add(d > 0 ? 'right' : 'left');
      if (stalled > 12 && game.player.grounded) { input.pressed.add('jump'); stalled = 0; }
      const x = game.player.x; frame();
      stalled = Math.abs(game.player.x - x) < .1 && Math.abs(d) > 6 ? stalled + 1 : 0;
      if (Math.abs(d) <= 6 && Math.abs(game.player.velocityX) < 6 && game.player.grounded &&
        (expectedFloor === undefined || Math.abs(game.player.y + game.player.height - expectedFloor) < 2)) { neutral(); return; }
      assert.equal(results.length, 0);
    }
    assert.fail(`unreached ${target}; ${JSON.stringify({ x: game.player.x, y: game.player.y, health: game.player.health, message: game.message })}`);
  }
  function toCamp() {
    assert.equal(game.enemies.length, 1); assert.equal(enemy().active, false);
    walk(level.authoredScene.objectives[0].sites[0].x, { expectedFloor: level.world.floorY });
    walk(level.authoredScene.objectives[1].sites[0].x, { expectedFloor: level.world.floorY });
    const camp = level.authoredScene.objectives[1];
    wait(camp.sites[0].holdSeconds + 1, () => game.completedObjectives.has(camp.id));
    assert.equal(game.completedObjectives.has(camp.id), true);
    if (index < 3) assert.equal(enemy().active, true);
  }
  function scan() { wait(8, () => game.player.scanCooldown <= 0); press('scan'); }
  const view = () => {
    const point = api.captureCheckpoint(game, 'resume');
    return plain({ player: Object.fromEntries(['x', 'y', 'velocityX', 'velocityY', 'health', 'energy', 'weaponAmmo', 'medicomps', 'stimCharges', 'grounded'].map(k => [k, point.player[k]])),
      enemies: point.enemies, aiBrains: point.aiBrains, elapsed: point.elapsed, objectives: [...game.completedObjectives], runtime: game.authoredRuntimeV1 });
  };
  function captureAndResume() {
    neutral(); if (!game.paused) press('pause'); assert.equal(game.paused, true);
    const before = view();
    for (let i = 0; i < 15; i++) { input.keyboardHeld.add('right'); input.pressed.add('melee'); frame(); }
    neutral(); assert.deepEqual(view(), before, 'pause preserves player, fauna, brains and precise time');
    const payload = api.persistencePayloadFor(game);
    assert.ok(payload, `native envelope must serialize actual fauna; ${JSON.stringify({ enemy: enemy(), done: [...game.completedObjectives] })}`);
    const accepted = api.checkpointPlanetaryExpeditionV3(journal, OWNER, identity.runId, payload);
    assert.equal(accepted.accepted, true, accepted.message); campaign.write(accepted.state); journal = accepted.state;
    const snap = api.normalizePlanetaryExpeditionsV3(plain(journal), OWNER).active.checkpoint.snapshot;
    const decoded = api.deserializeActiveHuntCheckpoint(snap, level, undefined, identity);
    assert.ok(decoded, 'full native decoder accepts same exact V3 snapshot');
    assert.equal(api.deserializeActiveHuntCheckpoint(snap, level), null);
    assert.equal(api.deserializeActiveHuntCheckpoint(snap, level, identity), null, 'old codec cannot admit V3');
    for (const wrong of [{ ...identity, runId: identity.runId.replace(/-[0-9]+-planet-/, '-999999-planet-') },
      { ...identity, regionId: `${bodyId}-region-${index === 3 ? 1 : 3}` }, { ...identity, routeId: routeId === 'low' ? 'high' : 'low' }])
      assert.equal(api.deserializeActiveHuntCheckpoint(snap, level, undefined, wrong), null);
    const corrupt = structuredClone(snap); corrupt.checkpoint.player.weaponAmmo = ['not-ammunition'];
    corrupt.checksum = api.activeHuntSnapshotChecksum(JSON.stringify(corrupt.checkpoint));
    assert.equal(api.planetarySceneCheckpointEnvelopeValidV3(corrupt, identity, level), true);
    assert.equal(api.checkpointPlanetaryExpeditionV3(journal, OWNER, identity.runId, { ...payload, snapshot: corrupt }).accepted, false,
      'native equipment corruption is rejected before campaign storage');
    game = api.restoreCheckpoint(make(), decoded.checkpoint, 'resume');
    assert.deepEqual(view(), before, 'new engine restores exact fauna position, damage, scan, attack/AI state and player supplies');
    assert.equal(game.paused, true); press('pause'); assert.equal(game.paused, false);
    return payload.elapsed;
  }
  function fight(until = 'dead') {
    neutral(); const originalHealth = enemy().health;
    for (let i = 0; i < 1200 && enemy().alive; i++) {
      const d = enemy().x + enemy().width / 2 - game.player.x - game.player.width / 2;
      input.keyboardHeld.delete('left'); input.keyboardHeld.delete('right');
      if (Math.abs(d) > 42) input.keyboardHeld.add(d > 0 ? 'right' : 'left');
      if (i % 24 === 0) input.pressed.add('melee');
      frame();
      if (until === 'wounded' && enemy().health < originalHealth) { neutral(); return; }
    }
    neutral(); assert.equal(enemy().alive, false, 'native melee inputs must actually neutralize this individual');
  }
  function receive(outcome = 'abandoned') {
    const result = results[0] ?? api.resultFor(game, mission, difficulty, outcome);
    const accepted = api.settlePlanetaryExpeditionV3(journal, OWNER, identity.runId, result);
    assert.equal(accepted.accepted, true, accepted.message); campaign.write(accepted.state); journal = accepted.state;
    assert.equal(api.settlePlanetaryExpeditionV3(journal, OWNER, identity.runId, result).accepted, false);
    return accepted.state;
  }
  const metrics = () => ({ bodyId, regionId: identity.regionId, routeId, rosterId: enemy().authoredRosterIdV1, frames, climbedFrames,
    elapsed: game.elapsed, playerHealth: game.player.health, enemyHealth: enemy().health, enemyMaxHealth: enemy().maxHealth,
    observed: enemy().scanned, alive: enemy().alive, kills: game.kills });
  return { campaign, started, identity, level, mission, input, results, get game() { return game; }, get journal() { return journal; }, enemy,
    frame, neutral, wait, press, walk, toCamp, scan, captureAndResume, fight, receive, metrics };
}

function remainingRoute(s, { encounter = 'observe', checkpoint = true } = {}) {
  for (const objective of s.level.authoredScene.objectives.slice(2)) {
    if (objective.id.endsWith('-evidence') && s.identity.routeId === 'high') {
      const ascent = s.level.world.climbables[0];
      s.walk(ascent.x + ascent.width / 2, { expectedFloor: s.level.world.floorY });
      s.input.keyboardHeld.add('up');
      for (let i = 0; i < 240 && s.game.player.y > ascent.y - s.game.player.height * .38 + 2; i++) s.frame();
      assert.equal(s.game.player.climbing, true);
      s.neutral(); s.input.keyboardHeld.add('right'); s.input.keyboardHeld.add('jump'); s.press('jump');
      for (let i = 0; i < 18; i++) s.frame();
    }
    if (objective.id.endsWith('-landmark') && s.enemy().alive) {
      let approach = s.level.authoredScene.actors[0].x - 180;
      // A high route's final step may cover the nominal observation point.
      // Walk past that real support before asking the pilot to stand on floor.
      const support = s.level.world.platforms.find(p => p.y > 300 && p.y < s.level.world.floorY && approach >= p.x && approach <= p.x + p.width);
      if (support) approach = support.x + support.width + s.game.player.width / 2 + 14;
      s.walk(approach, { expectedFloor: s.level.world.floorY });
      s.scan();
      assert.equal(s.enemy().scanned, true, 'actual living nearby native actor is observed');
      assert.ok(s.enemy().planetaryObservedAtV3 >= 0);
      if (encounter === 'kill') s.fight();
      if (checkpoint) s.captureAndResume();
    }
    s.walk(objective.sites[0].x, { expectedFloor: objective.sites[0].y });
    assert.equal(s.game.completedObjectives.has(objective.id), false);
    if (objective.action === 'scan') s.scan(); else s.press('interact');
    assert.equal(s.game.completedObjectives.has(objective.id), true, objective.id);
    if (checkpoint && objective.id.endsWith('-evidence')) s.captureAndResume();
  }
  assert.equal(s.game.phase, 'extraction');
  s.walk(s.level.world.extraction.x, { expectedFloor: s.level.world.floorY });
  for (let i = 0; i < 1500 && !s.results.length; i++) { if (i % 60 === 0) s.input.pressed.add('interact'); s.frame(); }
  assert.equal(s.results.length, 1); assert.equal(s.results[0].outcome, 'success');
  assert.equal(s.game.dropShip.phase, 'complete'); assert.equal(s.game.trophyClaim, null);
  const returned = s.receive('success');
  reports.push({ case: 'physical-regional-return', extraction: 'complete', writerConfirmed: true, ...s.metrics() });
  return returned;
}

const campaign = campaignFixture('persistent-local-individual');
test('native V3 scans a living individual, wounds it with inputs, resumes exact actor/AI and abandons through the writer', () => {
  const s = scenario(campaign); s.toCamp();
  s.scan(); assert.equal(s.enemy().scanned, false, 'remote camp scan cannot observe a distant animal');
  const evidence = s.level.authoredScene.objectives.find(o => o.id.endsWith('-evidence'));
  s.walk(evidence.sites[0].x); s.scan(); assert.equal(s.game.completedObjectives.has(evidence.id), true);
  s.walk(s.level.authoredScene.actors[0].x - 180, { expectedFloor: s.level.world.floorY });
  s.scan(); assert.equal(s.enemy().scanned, true); assert.equal(s.enemy().alive, true);
  const playerBefore = s.game.player.health;
  s.fight('wounded');
  assert.ok(s.enemy().health > 0 && s.enemy().health < s.enemy().maxHealth, 'one real strike leaves persistent damage');
  const savedElapsed = s.captureAndResume();
  const ratio = s.enemy().health / s.enemy().maxHealth;
  const returned = s.receive();
  const fauna = returned.bodies[BODY].regions[`${BODY}-region-1`].fauna;
  assert.ok(Math.abs(fauna.healthRatio - ratio) < 1e-12); assert.equal(fauna.observed, true);
  assert.ok(returned.lastReturn.elapsedSeconds >= savedElapsed);
  reports.push({ case: 'living-scan-melee-wound-checkpoint-abandon', playerBefore, savedElapsed, writerConfirmed: true, ...s.metrics() });
});

test('native V3 revisits the same wounded animal, neutralizes it through combat and still physically extracts', () => {
  const prior = campaign.save.planetaryExpeditionsV1.bodies[BODY].regions[`${BODY}-region-1`].fauna;
  const s = scenario(campaign);
  assert.ok(Math.abs(s.enemy().health / s.enemy().maxHealth - prior.healthRatio) < 1e-12);
  assert.equal(s.enemy().scanned, true); assert.equal(s.enemy().planetaryObservedAtV3, undefined);
  s.toCamp(); const returned = remainingRoute(s, { encounter: 'kill' });
  assert.equal(returned.bodies[BODY].regions[`${BODY}-region-1`].fauna.healthRatio, 0);
  assert.equal(returned.bodies[BODY].claimedCacheRegionIds.length, 1);
  assert.equal(s.game.kills, 1); assert.deepEqual(s.results[0].trophyClaims, []);
});

test('native V3 high approach installs a durable camp, saves the dead individual and does not resurrect or rescan it', () => {
  const s = scenario(campaign, { routeId: 'high', allocateCampKit: true });
  assert.equal(s.enemy().alive, false); assert.equal(s.enemy().health, 0);
  s.toCamp(); s.captureAndResume();
  const returned = remainingRoute(s);
  assert.equal(returned.bodies[BODY].regions[`${BODY}-region-1`].campEstablished, true);
  assert.equal(s.enemy().planetaryObservedAtV3, undefined, 'corpse does not acquire a new living scan');
  assert.ok(s.metrics().climbedFrames > 0);
  assert.deepEqual(api.planetaryLogisticsV3(returned, BODY), { earned: 1, established: 1, reserved: 0, available: 0, capacity: 3 });
});

test('native V3 established camp insertion retains modern scans and can return west without duplicate material', () => {
  const s = scenario(campaign, { insertionSiteId: 'camp' });
  assert.equal(s.level.world.spawn.x, 720); assert.equal(s.level.authoredScene.objectives[1].sites[0].holdSeconds, 2);
  s.toCamp(); const energy = s.game.player.energy; s.press('wristcompTrack');
  assert.ok(s.game.player.energy < energy); assert.ok(s.game.wristcompTrackPulse > 0);
  const returned = remainingRoute(s);
  assert.deepEqual(api.planetaryLogisticsV3(returned, BODY), { earned: 1, established: 1, reserved: 0, available: 0, capacity: 3 });
});

for (const index of [2, 3]) for (const routeId of ['low', 'high']) test(`native V3 region-${index}/${routeId} observes optional fauna and physically returns`, () => {
  const s = scenario(campaign, { index, routeId });
  s.toCamp();
  if (index === 3) assert.equal(s.enemy().active, false, 'interior animal remains dormant before the paired entry');
  const returned = remainingRoute(s);
  assert.equal(returned.bodies[BODY].regions[`${BODY}-region-${index}`].fauna.observed, true);
  assert.equal(returned.bodies[BODY].claimedCacheRegionIds.length, index);
});

test('native V3 actual LOS refuses an alive nearby contact behind a physical test wall, then permits observation after jumping it', () => {
  const fixture = campaignFixture('physical-occluder');
  const s = scenario(fixture, { mutateLevel(level) {
    const actor = level.authoredScene.actors[0];
    level.world = { ...level.world, platforms: [...level.world.platforms, {
      ...level.world.platforms[0], id: 'v3-los-physical-test-wall', x: actor.patrol.minX - 40, y: 494,
      width: 64, height: 130, collision: 'solid', routeId: 'ground',
    }] };
    return level;
  } });
  s.toCamp();
  const wall = s.level.world.platforms.at(-1);
  s.walk(wall.x - 42, { expectedFloor: s.level.world.floorY });
  s.wait(4, () => Math.abs(s.enemy().x + s.enemy().width / 2 - (s.game.player.x + s.game.player.width / 2)) < 210);
  const p = s.game.player, e = s.enemy();
  assert.ok(api.planetaryFaunaCanObserveV3(p, e, true), 'only the actual wall obstructs an otherwise close living contact');
  const visible = api.huntInsertionLineOfSight({ x: p.x + p.width / 2, y: p.y + p.height / 2 },
    { x: e.x + e.width / 2, y: e.y + e.height / 2 }, s.game.world, s.game.world.covers);
  assert.equal(visible, false);
  s.scan(); assert.equal(s.enemy().scanned, false);
  s.neutral(); s.input.keyboardHeld.add('right'); s.input.keyboardHeld.add('jump'); s.press('jump');
  for (let i = 0; i < 30; i++) s.frame();
  s.walk(wall.x + wall.width + 65, { expectedFloor: s.level.world.floorY });
  s.scan(); assert.equal(s.enemy().scanned, true);
  // This added wall isolates the real LOS mechanism. It is not claimed as one
  // of the catalogue's 240 layouts and its altered level is never persisted.
  reports.push({ case: 'physical-test-wall-LOS', savedToCampaign: false, ...s.metrics() });
});

after(async () => {
  const files = { huntCanvas: sourceUrl, domain: new URL('../app/game/systems/planetaryExpeditionV3.ts', import.meta.url),
    fauna: new URL('../app/game/systems/planetaryFaunaV3.ts', import.meta.url), codec: new URL('../app/game/systems/planetarySceneCheckpointV3.ts', import.meta.url),
    nativeDecoder: new URL('../app/game/systems/huntCaptureCheckpointCodecV2.ts', import.meta.url), test: new URL(import.meta.url) };
  const hashes = {};
  for (const [key, path] of Object.entries(files)) hashes[key] = createHash('sha256').update(key === 'huntCanvas' ? source : await readFile(path)).digest('hex');
  const complete = reports.filter(r => r.case === 'physical-regional-return');
  const report = { schemaVersion: 3, date: '2026-12-10', scope: 'native-fauna-observation-combat-persistence-and-return',
    sourceSha256: hashes, completedApproaches: complete.length, expectedApproaches: 7,
    regionKindsCovered: [...new Set(complete.map(r => ['first-surface', 'second-surface', 'interior'][Number(r.regionId.at(-1)) - 1]))],
    speciesCovered: [...new Set(reports.map(r => r.rosterId))].sort(),
    success: complete.length === 7 && reports.some(r => r.case === 'living-scan-melee-wound-checkpoint-abandon') &&
      reports.some(r => r.case === 'physical-test-wall-LOS') && failures.length === 0,
    limits: ['representative native paths, not 240 full native fauna traversals', 'fixed departure conditions and seeded randomness',
      'memory-backed real campaign writer, no browser UI or physical devices', 'explicit added-wall fixture isolates native LOS and is never persisted',
      'two existing species; 120 regional identities are not 120 visual models'], results: reports, failures };
  if (process.env.YAUTJA_PLANETARY_NATIVE_REPORT) {
    await mkdir(dirname(process.env.YAUTJA_PLANETARY_NATIVE_REPORT), { recursive: true });
    await writeFile(process.env.YAUTJA_PLANETARY_NATIVE_REPORT, JSON.stringify(report, null, 2) + '\n');
  }
  console.log('PLANETARY_NATIVE_FAUNA_REPORT:' + JSON.stringify({ ...report, results: undefined }));
});
