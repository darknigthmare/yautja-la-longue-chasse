import assert from 'node:assert/strict';
import nodeTest, { after } from 'node:test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { loadPlanetaryNativeV4 } from './helpers/planetary-native-v4.mjs';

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

function finishRoute(s, recordRegression = true) {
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
  if (recordRegression) reports.push({ case: 'physical-regional-return', writerConfirmed: true, ...s.metrics() });
  return returned;
}

const campaign = campaignFixture('independent-contacts');
test('native V4 observes and wounds only the near patrol, preserves three independent actors through writer and restore', () => {
  const s = scenario(campaign); assert.equal(s.game.enemies.length, 3); s.toCamp();
  s.scan(); assert.ok(s.game.enemies.every(actor => !actor.scanned), 'camp scan cannot reveal distant actors');
  s.approach(1); s.scan();
  assert.deepEqual(s.game.enemies.map(actor => actor.scanned), [false, true, false]);
  s.fight(1, 'wounded'); assert.ok(s.enemy(1).health > 0 && s.enemy(1).health < s.enemy(1).maxHealth);
  assert.equal(s.enemy(0).health, s.enemy(0).maxHealth); assert.equal(s.enemy(2).health, s.enemy(2).maxHealth);
  s.captureAndResume();
  const ratio = s.enemy(1).health / s.enemy(1).maxHealth;
  const returned = s.receive(), contacts = returned.bodies[BODY].regions[s.identity.regionId].contacts;
  assert.deepEqual(contacts.map(actor => actor.observed), [false, true, false]);
  assert.ok(Math.abs(contacts[1].healthRatio - ratio) < 1e-12);
  assert.deepEqual([contacts[0].healthRatio, contacts[2].healthRatio], [1, 1]);
  reports.push({ case: 'independent-live-scan-wound-checkpoint-abandon', writerConfirmed: true, ...s.metrics() });
});

test('native V4 revisits the wounded patrol, does not re-credit its observation, kills it and physically extracts', () => {
  const previous = campaign.save.planetaryExpeditionsV1.bodies[BODY].regions[`${BODY}-region-1`].contacts;
  const s = scenario(campaign); assert.ok(Math.abs(s.enemy(1).health / s.enemy(1).maxHealth - previous[1].healthRatio) < 1e-12);
  s.toCamp(); s.approach(1); const scans = s.game.scans; s.scan();
  assert.equal(s.game.scans, scans); assert.equal(s.enemy(1).planetaryObservedAtV3, undefined);
  s.fight(1); s.captureAndResume();
  const returned = finishRoute(s);
  assert.equal(returned.bodies[BODY].regions[s.identity.regionId].contacts[1].healthRatio, 0);
  assert.equal(s.game.kills, 1); assert.equal(returned.bodies[BODY].claimedCacheRegionIds.length, 1);
});

test('native V4 alternative high approach retains the corpse and both other persistent identities', () => {
  const prior = campaign.save.planetaryExpeditionsV1.bodies[BODY].regions[`${BODY}-region-1`].contacts;
  const s = scenario(campaign, { routeId: 'high' });
  assert.deepEqual(s.game.enemies.map(actor => actor.id), prior.map(actor => actor.actorId));
  assert.equal(s.enemy(1).alive, false); assert.equal(s.enemy(1).health, 0);
  s.toCamp(); s.captureAndResume(); const returned = finishRoute(s);
  assert.equal(s.enemy(1).planetaryObservedAtV3, undefined); assert.ok(s.metrics().climbedFrames > 0);
  assert.equal(returned.bodies[BODY].claimedCacheRegionIds.length, 1, 'second route cannot duplicate the regional cache');
});

test('native V4 second region with only its historical animal still unlocks the paired interior by physical extraction', () => {
  const s = scenario(campaign, { index: 2 }); assert.equal(s.game.enemies.length, 1);
  s.toCamp(); const returned = finishRoute(s);
  assert.equal(api.planetaryRegionAvailableV4(returned.bodies[BODY], `${BODY}-region-3`), true);
});

test('native V4 interior activates its travelling xeno only after entry, scans and wounds it without rewriting the legacy animal', () => {
  const s = scenario(campaign, { index: 3 }); assert.equal(s.game.enemies.length, 2);
  s.toCamp(); s.enterInterior(); s.approach(1); s.scan();
  assert.equal(s.enemy(1).authoredRosterIdV1, 'common--wandering-xeno-drone');
  assert.deepEqual(s.game.enemies.map(actor => actor.scanned), [false, true]);
  s.fight(1, 'wounded'); assert.ok(s.enemy(1).health > 0); s.captureAndResume();
  const returned = s.receive();
  assert.equal(returned.bodies[BODY].regions[s.identity.regionId].contacts[0].healthRatio, 1);
  assert.equal(returned.bodies[BODY].regions[s.identity.regionId].contacts[1].observed, true);
  reports.push({ case: 'interior-xeno-native-contact', writerConfirmed: true, ...s.metrics() });
});

for (const [bodyId, rosterId] of [['planet-ferrum-6', 'common--weyland-security-synth'],
  ['planet-acheron-tau', 'common--bad-blood-scout']]) test(`native V4 ${rosterId} uses its real body, scan, melee damage and restored AI`, () => {
  const isolated = campaignFixture(rosterId), s = scenario(isolated, { bodyId });
  s.toCamp(); s.approach(1); s.scan(); assert.equal(s.enemy(1).authoredRosterIdV1, rosterId);
  assert.deepEqual(s.game.enemies.map(actor => actor.scanned), [false, true]);
  s.fight(1, 'wounded'); assert.ok(s.enemy(1).health > 0); s.captureAndResume(); s.receive();
  reports.push({ case: 'regional-common-native-contact', writerConfirmed: true, ...s.metrics() });
});

// Opt in to fresh campaigns. Each route earns the next region through the previous
// extraction. A failed prerequisite blocks only its descendants on the same route.
const coverage = process.env.YAUTJA_PLANETARY_V4_WORLDS;
const worldResults = [], worldFailures = [], blocked = [];
const destinations = api.PLANETARY_DESTINATIONS_V1.filter(item => item.access === 'survey-expedition');
const allCases = coverage === 'all';
const expectedPerWorld = allCases ? 6 : 1;
if (coverage) {
  assert.ok(['first-low', 'all'].includes(coverage), 'YAUTJA_PLANETARY_V4_WORLDS must be first-low or all');
  assert.equal(destinations.length, 40);
  assert.equal(new Set(destinations.map(item => item.bodyId)).size, destinations.length);
  for (const { bodyId, surface } of destinations) nodeTest(`native V4 extraction ${bodyId} (${coverage})`, () => {
    const confirmed = [], failed = [], skipped = [];
    for (const routeId of allCases ? ['low', 'high'] : ['low']) {
      let isolated, prerequisite;
      for (const index of allCases ? [1, 2, 3] : [1]) {
        const regionId = `${bodyId}-region-${index}`, key = index + '-' + routeId;
        if (prerequisite) {
          blocked.push({ bodyId, regionId, routeId, prerequisite });
          skipped.push(key);
          continue;
        }
        let s, stage = 'departure';
        try {
          isolated ??= campaignFixture(bodyId + '-' + routeId);
          s = scenario(isolated, { bodyId, index, routeId });
          assert.equal(s.identity.regionId, regionId);
          stage = 'camp';
          s.toCamp();
          if (index === 3) { stage = 'entry'; s.enterInterior(); }
          stage = 'objectives-and-extraction';
          const returned = finishRoute(s, false);
          stage = 'receipt';
          assert.equal(returned.active, null);
          assert.equal(returned.lastReturn.runId, s.identity.runId);
          const body = returned.bodies[bodyId], progress = body.regions[regionId];
          assert.equal(progress.extractions, 1);
          assert.equal(progress.lastOutcome, 'success');
          assert.deepEqual(progress.completedRouteIds, [routeId]);
          assert.ok(body.claimedCacheRegionIds.includes(regionId));
          const metrics = s.metrics();
          if (routeId === 'high') assert.ok(metrics.climbedFrames > 0);
          worldResults.push({ ...metrics, terrain: surface.terrain, runId: s.identity.runId,
            extraction: s.game.dropShip.phase, writerConfirmed: true });
          confirmed.push(key);
        } catch (error) {
          prerequisite = regionId;
          const detail = { bodyId, regionId, routeId, stage, phase: s?.game.phase,
            x: s?.game.player.x, y: s?.game.player.y, message: String(error.message).slice(0, 360) };
          worldFailures.push(detail);
          failed.push(detail);
        }
      }
    }
    console.log('PLANETARY_V4_WORLD:' + JSON.stringify({ bodyId, confirmed, failed, skipped }));
    assert.equal(confirmed.length, expectedPerWorld, 'see PLANETARY_V4_WORLD for failed and blocked approaches');
  });
}

after(async () => {
  const paths = { huntCanvas: 'app/game/HuntCanvas.tsx', domain: 'app/game/systems/planetaryExpeditionV4.ts',
    contacts: 'app/game/systems/planetaryFaunaV4.ts', codec: 'app/game/systems/planetarySceneCheckpointV4.ts',
    nativeDecoder: 'app/game/systems/huntCaptureCheckpointCodecV2.ts', sprites: 'app/game/huntPlanetaryFaunaSpriteV4.ts',
    helper: 'tests/helpers/planetary-native-v4.mjs', test: 'tests/planetary-native-fauna-v4.test.mjs' };
  if (coverage) Object.assign(paths, { destinations: 'app/game/systems/planetaryDestinationsV1.ts',
    regions: 'app/game/systems/planetaryRegionsV2.ts', geometry: 'app/game/systems/planetaryExpeditionV2.ts' });
  const sourceSha256 = {};
  for (const [key, path] of Object.entries(paths)) sourceSha256[key] = createHash('sha256')
    .update(await readFile(new URL('../' + path, import.meta.url))).digest('hex');
  const newRosters = [...new Set(reports.flatMap(row => row.contacts.filter(actor => actor.scanned &&
    !['common--interplanetary-scavenger', 'common--spore-tick'].includes(actor.rosterId)).map(actor => actor.rosterId)))].sort();
  const completed = reports.filter(row => row.case === 'physical-regional-return').length;
  const report = { schemaVersion: 4, date: '2026-12-11', scope: 'native-regional-contacts-inputs-writer-persistence-return',
    sourceSha256, success: failures.length === 0 && completed === 3 && newRosters.length === 4,
    completedApproaches: completed, expectedApproaches: 3, additionalRostersObserved: newRosters,
    limits: ['representative native journeys, not 240 full native traversals', 'in-memory compilation and real campaign writer with memory storage',
      'fixed random seed and frozen departure conditions', 'existing common sprites; no new species or film-fidelity validation'],
    results: reports, failures };
  if (coverage) {
    // De-duplicate the three regression cases against the optional fresh campaigns.
    const distinct = rows => new Set(rows.map(r => r.regionId + ':' + r.routeId)).size;
    const regression = reports.filter(row => row.case === 'physical-regional-return');
    const expected = destinations.length * expectedPerWorld;
    const confirmed = distinct(worldResults);
    const summary = { coverage, expectedWorlds: destinations.length,
      worldsWithExtraction: new Set(worldResults.map(row => row.bodyId)).size,
      worldsWithAllRequestedRoutes: destinations.filter(({ bodyId }) =>
        distinct(worldResults.filter(row => row.bodyId === bodyId)) === expectedPerWorld).length,
      expectedApproaches: expected, completedApproaches: confirmed,
      failedApproaches: worldFailures.length, blockedApproaches: blocked.length,
      unaccountedApproaches: expected - confirmed - worldFailures.length - blocked.length,
      distinctApproachesIncludingRegression: distinct([...regression, ...worldResults]),
      totalCatalogueApproaches: destinations.length * 6,
      status: confirmed === expected && !worldFailures.length && !blocked.length ? 'complete' : 'partial' };
    report.date = new Date().toISOString().slice(0, 10);
    report.success &&= summary.status === 'complete';
    report.worldCoverage = { ...summary, results: worldResults, failures: worldFailures, blocked };
    report.limits[0] = 'Native commands and memory storage only. No orbital UI, manual play or browser coverage.';
    console.log('PLANETARY_V4_WORLD_SUMMARY:' + JSON.stringify({ ...summary, success: report.success, sourceSha256 }));
  }
  const reportPath = process.env.YAUTJA_PLANETARY_NATIVE_V4_REPORT ?? process.env.YAUTJA_PLANETARY_NATIVE_REPORT;
  if (reportPath) {
    await mkdir(dirname(reportPath), { recursive: true });
    await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n');
  }
  console.log('PLANETARY_NATIVE_FAUNA_V4_REPORT:' + JSON.stringify({ ...report, results: undefined, worldCoverage: undefined }));
});
