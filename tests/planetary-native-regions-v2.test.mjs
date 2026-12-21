import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// Exercise the real private engine through an in-memory export only. Production
// HuntCanvas is not rewritten, and no objective/player position fixture is used.
const sourceUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
const source = await readFile(sourceUrl, 'utf8');
const compiled = await build({ stdin: { contents: source.replace('export default function HuntCanvas', 'function HuntCanvas') + `
export { makeGameState, stepGame, snapshot, captureCheckpoint, persistencePayloadFor,
  serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint, resultFor };
export { defaultSave, writeSaveWithStatus, loadSaveWithStatus } from './save';
export { MISSION_BY_ID } from './data';
export * from './systems/planetaryExpeditionV1';
export * from './systems/planetaryExpeditionV2';
export * from './systems/planetaryRegionsV2';
export * from './systems/planetaryDestinationsV1';
export * from './systems/planetarySceneCheckpointV1';
export { activeHuntSnapshotChecksum } from './systems/activeHuntSave';
export { huntCustomLevelBindingV1, validateHuntCustomLevelV1 } from './systems/huntCustomLevelV1';
`, resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(sourceUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', loader: { '.module.css': 'empty' },
  external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} };
let randomSeed = 0x601210;
let gamepads = [];
const seededMath = Object.create(Math);
seededMath.random = () => { randomSeed ^= randomSeed << 13; randomSeed ^= randomSeed >>> 17; randomSeed ^= randomSeed << 5; return (randomSeed >>> 0) / 4294967296; };
// Native structuredClone and JSON prototypes stay in the same realm, as in the
// browser. Focus/gamepad stubs replace hardware polling only, not game logic.
new Function('module', 'exports', 'require', 'document', 'navigator', 'Math', compiled.outputFiles[0].text)(
  mod, mod.exports, createRequire(import.meta.url), { hidden: false, hasFocus: () => true }, { getGamepads: () => gamepads }, seededMath);
const api = mod.exports;
const OWNER = '2026-12-10T16:00:00.000Z';
const plain = value => JSON.parse(JSON.stringify(value));
const reports = [], failures = [];
let atlasVerified = false;
const bodyJournals = new Map();
let partialHoldVerified = false;
let campRevisitVerified = false;
const fractionalReturnsVerified = { v1: false, v2: false };
const allSurveyDestinations = api.PLANETARY_DESTINATIONS_V1.filter(item => item.access === 'survey-expedition');
const coverage = process.env.YAUTJA_PLANETARY_NATIVE_COVERAGE === 'terrain' ? 'terrain-representatives' : 'all-destinations';
const nativeDestinations = coverage === 'terrain-representatives'
  ? [...new Map(allSurveyDestinations.map(item => [item.surface.terrain, item])).values()]
  : allSurveyDestinations;
const nativeCases = nativeDestinations.flatMap(destination => [1,2,3].flatMap(index => ['low','high'].map(routeId => ({ destination, index, routeId }))));

function scenario(bodyId = 'planet-oseris-ii', routeId = 'low', index = 1, previous, options = {}, version = 2) {
  const save = api.defaultSave(OWNER);
  const started = version === 1 ? api.beginPlanetaryExpeditionV1(previous, OWNER, bodyId, routeId)
    : api.beginPlanetaryExpeditionV2(previous, OWNER, { bodyId, regionId: `${bodyId}-region-${index}`, routeId, ...options });
  assert.equal(started.accepted, true, started.message);
  if (version === 2) assert.equal(api.isPlanetaryExpeditionsSuccessorV2(previous, started.state, OWNER), true);
  let journal = started.state;
  const identity = { runId: started.state.active.runId, bodyId, ...(version === 2 ? { regionId: started.state.active.regionId } : {}), routeId };
  const level = version === 1 ? api.buildPlanetaryExpeditionLevelV1(bodyId, routeId)
    : api.buildPlanetaryExpeditionLevelV2(started.state.active);
  assert.deepEqual(api.validateHuntCustomLevelV1(level), [],
    'the same host validator must authorize this exact landing or established-camp departure before the engine starts');
  const baseMission = api.MISSION_BY_ID[api.planetaryExpeditionHostV1(bodyId)];
  const mission = version === 1 ? api.planetaryExpeditionMissionV1(bodyId, routeId, baseMission)
    : api.planetaryExpeditionMissionV2(started.state.active, baseMission);
  let game = api.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance, false, false,
    7, save.exploration, undefined, identity.runId, undefined, level);
  game.planetarySceneV1 = identity; // same source identity attachment as HuntCanvas's host
  const input = { keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const results = [];
  let frames = 0, climbedFrames = 0;
  const frame = () => {
    api.stepGame(game, mission, save.loadout, save.inventory, save.appearance, 'hunter', input, 1 / 60, result => results.push(result));
    frames++;
    if (game.player.climbing) climbedFrames++;
    assert.ok(game.player.health > 0, `native route must survive: ${bodyId}/${routeId} at ${game.player.x},${game.player.y}`);
  };
  const neutral = () => { input.keyboardHeld.clear(); input.pressed.clear(); };
  const wait = (seconds, predicate = () => false) => {
    neutral();
    for (let tick = 0; tick < Math.ceil(seconds * 60) && !predicate(); tick++) frame();
  };
  const press = action => { input.pressed.add(action); frame(); };
  function walk(target, { maxFrames = 1800, expectedFloor = undefined } = {}) {
    neutral();
    let stalledFrames = 0;
    for (let tick = 0; tick < maxFrames; tick++) {
      const distance = target - game.player.x - game.player.width / 2;
      input.keyboardHeld.delete('left'); input.keyboardHeld.delete('right');
      if (Math.abs(distance) > 6) input.keyboardHeld.add(distance > 0 ? 'right' : 'left');
      if (stalledFrames > 12 && game.player.grounded) {
        input.pressed.add('jump'); stalledFrames = 0;
      }
      const previousX = game.player.x;
      frame();
      stalledFrames = Math.abs(game.player.x - previousX) < .1 && Math.abs(distance) > 6 ? stalledFrames + 1 : 0;
      if (Math.abs(distance) <= 6 && Math.abs(game.player.velocityX) < 6 && game.player.grounded &&
        (expectedFloor === undefined || Math.abs(game.player.y + game.player.height - expectedFloor) < 2)) {
        neutral(); return;
      }
      assert.equal(results.length, 0, 'walking cannot silently complete an expedition');
    }
    assert.fail(`unreached native waypoint ${target}; ${JSON.stringify({x:game.player.x,y:game.player.y,grounded:game.player.grounded,climbing:game.player.climbing,message:game.message})}`);
  }
  function moveToCamp() {
    assert.equal(game.world.spawn.x, options.insertionSiteId === 'camp' ? 720 : 160);
    assert.deepEqual([...game.completedObjectives], []);
    assert.equal(game.enemies.length, 0);
    assert.equal(game.boss.active, false);
    walk(level.authoredScene.objectives[0].sites[0].x, { expectedFloor: level.world.floorY });
    assert.equal(game.completedObjectives.has(level.authoredScene.objectives[0].id), true);
    walk(level.authoredScene.objectives[1].sites[0].x, { expectedFloor: level.world.floorY });
  }
  function captureAndResume() {
    neutral();
    press('pause');
    assert.equal(game.paused, true);
    const before = plain({ player: game.player, elapsed: game.elapsed, objectives: [...game.completedObjectives],
      authoredRuntime: game.authoredRuntimeV1, insertion: game.insertion, phase: game.phase });
    for (let tick = 0; tick < 30; tick++) { input.keyboardHeld.add('right'); input.pressed.add('jump'); frame(); }
    neutral();
    assert.deepEqual(plain({ player: game.player, elapsed: game.elapsed, objectives: [...game.completedObjectives],
      authoredRuntime: game.authoredRuntimeV1, insertion: game.insertion, phase: game.phase }), before, 'pause keeps actual scene state');
    const payload = api.persistencePayloadFor(game);
    assert.ok(payload, 'real native snapshot must be accepted by planetary envelope');
    assert.equal(payload.retryCheckpoint, null);
    const receipt = (version === 1 ? api.checkpointPlanetaryExpeditionV1 : api.checkpointPlanetaryExpeditionV2)(journal, OWNER, identity.runId, payload);
    assert.equal(receipt.accepted, true, receipt.message);
    if (version === 2) assert.equal(api.isPlanetaryExpeditionsSuccessorV2(journal, receipt.state, OWNER), true);
    journal = receipt.state;
    const stored = JSON.stringify(receipt.state);
    const normalized = (version === 1 ? api.normalizePlanetaryExpeditionsV1 : api.normalizePlanetaryExpeditionsV2)(JSON.parse(stored), OWNER);
    assert.ok(normalized, 'real snapshot survives journal JSON reload');
    const snapshot = normalized.active.checkpoint.snapshot;
    const decoded = api.deserializeActiveHuntCheckpoint(snapshot, level, identity);
    assert.ok(decoded, 'the full native player/arsenal/insertion decoder accepts its own snapshot');
    assert.equal(api.deserializeActiveHuntCheckpoint(snapshot, level) === null, true, 'owned identity is mandatory');
    const foreignBodyId = identity.bodyId === 'planet-nivalis-c' ? 'planet-oseris-ii' : 'planet-nivalis-c';
    for (const wrong of [{ ...identity, runId: identity.runId.replace(/^(px2?-[a-z0-9]+-)[0-9]+-/, (_, prefix) => prefix + '999999-') },
      { ...identity, bodyId: foreignBodyId }, ...(version === 2 ? [{ ...identity, regionId: `${bodyId}-region-${index === 3 ? 1 : 3}` },
        { ...identity, regionId: undefined }] : []), { ...identity, routeId: identity.routeId === 'low' ? 'high' : 'low' }])
      assert.equal(api.deserializeActiveHuntCheckpoint(snapshot, level, wrong) === null, true,
        'native decoder rejects a different run, body or approach');
    const corrupt = structuredClone(snapshot); corrupt.checkpoint.player.health = -1;
    corrupt.checksum = api.activeHuntSnapshotChecksum(JSON.stringify(corrupt.checkpoint));
    assert.equal(api.deserializeActiveHuntCheckpoint(corrupt, level, identity) === null, true, 'nonliving player cannot resume');
    const invalidAmmo = structuredClone(snapshot); invalidAmmo.checkpoint.player.weaponAmmo = ['not-ammunition'];
    invalidAmmo.checksum = api.activeHuntSnapshotChecksum(JSON.stringify(invalidAmmo.checkpoint));
    assert.equal(api.planetarySceneCheckpointEnvelopeValidV1(invalidAmmo, identity, level), true,
      'the domain envelope deliberately does not pretend to validate native equipment');
    assert.equal(api.deserializeActiveHuntCheckpoint(invalidAmmo, level, identity) === null, true,
      'native equipment validation still rejects a corrupt player inside a valid scene envelope');
    const fresh = api.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance, false, false,
      7, save.exploration, undefined, identity.runId, undefined, level);
    fresh.planetarySceneV1 = identity;
    game = api.restoreCheckpoint(fresh, decoded.checkpoint, 'resume');
    assert.equal(game.paused, true);
    // The native serializer intentionally omits the visual dreadlock drive
    // and the shoulder-cannon servo, which redeploys after a resume.
    // Compare every retained player field, including physics and consumables.
    const restoredView = plain({ player: api.captureCheckpoint(game, 'resume').player, elapsed: game.elapsed, objectives: [...game.completedObjectives],
      authoredRuntime: game.authoredRuntimeV1, insertion: game.insertion, phase: game.phase });
    const expectedView = structuredClone(before);
    delete expectedView.player.dreadDriveV1;
    delete expectedView.player.casterMotionV1;
    assert.deepEqual(restoredView, expectedView,
      'fresh engine restores exact native position, health, energy, ammo, hold timer and observations');
    press('pause');
    assert.equal(game.paused, false);
    return { receipt: normalized, elapsed: before.elapsed, checkpointBytes: Buffer.byteLength(stored) };
  }
  return { get game() { return game; }, get journal() { return journal; }, input, level, mission, identity, started, save, results,
    frame, wait, walk, press, neutral, moveToCamp, captureAndResume,
    metrics: () => ({ frames, climbedFrames, elapsed: game.elapsed, health: game.player.health, completed: [...game.completedObjectives] }) };
}

test('V2 partial camp observation resumes the real player and hold progress before installation or extraction', () => {
  const s = scenario();
  s.moveToCamp(); s.wait(.9); s.press('cloak'); s.wait(.2);
  assert.ok(s.game.player.energy < s.game.player.maxEnergy);
  const camp = s.level.authoredScene.objectives[1];
  assert.equal(s.game.completedObjectives.has(camp.id), false);
  const held = s.game.authoredRuntimeV1.heldSeconds[camp.sites[0].id];
  assert.ok(held > 0 && held < camp.sites[0].holdSeconds);
  const resume = s.captureAndResume();
  assert.equal(s.journal.bodies[s.identity.bodyId].regions[s.identity.regionId].campEstablished, false);
  assert.equal(api.planetaryLogisticsV2(s.journal, s.identity.bodyId).earned, 0);
  s.wait(5, () => s.game.completedObjectives.has(camp.id));
  assert.equal(s.game.completedObjectives.has(camp.id), true);
  partialHoldVerified = true;
  reports.push({ case: 'partial-camp-native-resume-v2', ...resume, receipt: undefined, ...s.metrics() });
});

function traverse(s, terrain) {
  let stage = 'insertion-and-camp';
  try {
    s.moveToCamp();
    if (s.started.state.active.insertionSiteId === 'camp') {
      assert.notEqual(s.level.restrictions?.observationOnly, true, 'a modern reconnaissance is not an ancestral observation-only memory');
      const energy = s.game.player.energy;
      s.press('wristcompTrack');
      assert.ok(s.game.wristcompTrackPulse > 0, 'the actual modern Wristcomp track scan remains available at the established camp');
      assert.ok(s.game.player.energy < energy, 'the real Wristcomp operation consumes its usual energy');
    }
    const camp = s.level.authoredScene.objectives[1];
    s.wait(camp.sites[0].holdSeconds + 1, () => s.game.completedObjectives.has(camp.id));
    assert.equal(s.game.completedObjectives.has(camp.id), true);
    const earnedAtDeparture = api.planetaryLogisticsV2(s.journal, s.identity.bodyId).earned;
    if (s.started.state.active.allocatedCampKit) {
      s.captureAndResume();
      assert.equal(s.journal.bodies[s.identity.bodyId].regions[s.identity.regionId].campEstablished, true);
      assert.deepEqual(api.huntCustomLevelBindingV1(api.buildPlanetaryExpeditionLevelV2(s.journal.active)),
        api.huntCustomLevelBindingV1(s.level));
    }
    let resume;
    for (const objective of s.level.authoredScene.objectives.slice(2)) {
      stage = objective.id;
      if (objective.id.endsWith('-evidence') && s.identity.routeId === 'high') {
        const ascent = s.level.world.climbables[0];
        s.walk(ascent.x + ascent.width / 2, { expectedFloor: s.level.world.floorY });
        s.input.keyboardHeld.add('up');
        for (let tick = 0; tick < 240 && s.game.player.y > ascent.y - s.game.player.height * .38 + 2; tick++) s.frame();
        assert.equal(s.game.player.climbing, true, 'high approach must actually use its support');
        assert.equal(s.game.player.climbZoneId, ascent.id);
        s.neutral(); s.input.keyboardHeld.add('right'); s.input.keyboardHeld.add('jump'); s.press('jump');
        for (let tick = 0; tick < 18; tick++) s.frame();
      }
      s.walk(objective.sites[0].x, { expectedFloor: objective.sites[0].y });
      assert.equal(s.game.completedObjectives.has(objective.id), false, 'arrival does not stand in for scan or interaction');
      s.press(objective.action === 'scan' ? 'scan' : 'interact');
      assert.equal(s.game.completedObjectives.has(objective.id), true, 'only the real requested operation completes this site');
      if (objective.id.endsWith('-evidence')) {
        stage = 'native-checkpoint-and-resume';
        resume = s.captureAndResume();
      }
      if (objective.id.endsWith('-cache')) {
        s.captureAndResume();
        assert.equal(api.planetaryLogisticsV2(s.journal, s.identity.bodyId).earned, earnedAtDeparture,
          'observing the crate in the native scene is not a delivered cache');
      }
    }
    assert.equal(s.game.phase, 'extraction');
    assert.equal(s.results.length, 0, 'complete observations still require physical boarding');
    stage = 'physical-extraction';
    s.walk(s.level.world.extraction.x, { expectedFloor: s.level.world.floorY });
    for (let tick = 0; tick < 1500 && !s.results.length; tick++) {
      if (tick % 60 === 0) s.input.pressed.add('interact');
      s.frame();
    }
    assert.equal(s.results.length, 1); assert.equal(s.results[0].outcome, 'success');
    assert.equal(s.game.dropShip.phase, 'complete'); assert.equal(s.game.phase, 'finished');
    assert.deepEqual(s.results[0].completedObjectiveIds, [...s.level.authoredScene.objectives.map(o => o.id), s.level.authoredScene.extractionObjectiveId]);
    assert.equal(s.game.enemies.length, 0); assert.equal(s.game.kills, 0); assert.equal(s.game.trophyClaim, null);
    stage = 'regional-ledger-receipt';
    const received = api.settlePlanetaryExpeditionV2(s.journal, OWNER, s.identity.runId, s.results[0]);
    assert.equal(received.accepted, true, received.message);
    assert.equal(api.isPlanetaryExpeditionsSuccessorV2(s.journal, received.state, OWNER), true, 'native decimal elapsed is accepted by the exact campaign writer');
    assert.equal(received.state.active, null);
    assert.deepEqual(api.normalizePlanetaryExpeditionsV2(plain(received.state), OWNER), received.state);
    const progress = received.state.bodies[s.identity.bodyId].regions[s.identity.regionId];
    assert.ok(progress.extractions > 0); assert.ok(progress.completedRouteIds.includes(s.identity.routeId));
    assert.equal(api.planetaryLogisticsV2(received.state, s.identity.bodyId).earned,
      earnedAtDeparture + (s.started.state.active.cacheAvailableAtDeparture ? 1 : 0));
    assert.equal(api.settlePlanetaryExpeditionV2(received.state, OWNER, s.identity.runId, s.results[0]).accepted, false);
    assert.equal(api.persistencePayloadFor(s.game), null);
    if (s.identity.routeId === 'high') assert.ok(s.metrics().climbedFrames > 0);
    const report = { case: 'native-complete-regional-approach', bodyId: s.identity.bodyId, regionId: s.identity.regionId,
      routeId: s.identity.routeId, terrain, allocatedCampKit: s.started.state.active.allocatedCampKit,
      insertionSiteId: s.started.state.active.insertionSiteId,
      checkpointBytes: resume.checkpointBytes, checkpointElapsed: resume.elapsed,
      extraction: s.game.dropShip.phase, ledgerAccepted: true, ...s.metrics() };
    return { state: received.state, report };
  } catch (error) {
    failures.push({ bodyId: s.identity.bodyId, regionId: s.identity.regionId, routeId: s.identity.routeId, terrain, stage,
      position: { x: s.game.player.x, y: s.game.player.y, grounded: s.game.player.grounded, climbing: s.game.player.climbing },
      phase: s.game.phase, message: error.message, ...s.metrics() });
    throw error;
  }
}

for (const { destination, index, routeId } of nativeCases) test(`native V2 ${destination.bodyId}/region-${index}/${routeId} (${destination.surface.terrain}) walks, saves and physically extracts`, () => {
  const previous = bodyJournals.get(destination.bodyId);
  const s = scenario(destination.bodyId, routeId, index, previous, { allocateCampKit: routeId === 'high' });
  const received = traverse(s, destination.surface.terrain);
  bodyJournals.set(destination.bodyId, received.state); reports.push(received.report);
  if (index === 3 && routeId === 'high') assert.deepEqual(api.planetaryLogisticsV2(received.state, destination.bodyId),
    { earned: 3, established: 3, reserved: 0, available: 0, capacity: 3 });
});

test('an established regional camp serves a real second insertion and route without yielding another cache', () => {
  const destination = nativeDestinations[0], previous = bodyJournals.get(destination.bodyId);
  assert.ok(previous);
  const s = scenario(destination.bodyId, 'low', 3, previous, { insertionSiteId: 'camp' });
  assert.equal(s.level.world.spawn.x, 720);
  assert.equal(s.level.authoredScene.objectives[1].sites[0].holdSeconds, 2);
  const received = traverse(s, destination.surface.terrain);
  assert.ok(s.game.scans >= 2, 'the same camp departure retains the actual evidence and landmark scan operations');
  assert.deepEqual(api.planetaryLogisticsV2(received.state, destination.bodyId), { earned: 3, established: 3, reserved: 0, available: 0, capacity: 3 });
  reports.push({ ...received.report, case: 'native-established-camp-revisit' });
  campRevisitVerified = true;
});

for (const version of [1, 2]) test(`native V${version} abandonment immediately after a fractional checkpoint keeps its precise duration through the real campaign writer`, () => {
  const key = `planetary-native-fractional-return-v${version}`;
  const values = new Map();
  const storage = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
    getItem: name => values.get(name) ?? null, setItem: (name, value) => values.set(name, String(value)),
    removeItem: name => values.delete(name), clear: () => values.clear() };
  let campaign = api.defaultSave(OWNER);
  const write = journal => {
    const candidate = journal ? { ...campaign, planetaryExpeditionsV1: journal } : campaign;
    const written = api.writeSaveWithStatus(candidate, storage, key);
    assert.equal(written.persisted, true, written.failure);
    assert.equal(written.failure, null); campaign = written.save;
    return written.save;
  };
  write();
  let previous;
  if (version === 2) {
    // Earn the kit by another real walk, observations and boarding, then persist
    // its actual active checkpoint and receipt before reserving the installation.
    const foundation = scenario(); write(foundation.started.state);
    const returned = traverse(foundation, api.planetaryRegionsV2(foundation.identity.bodyId)[0].terrain);
    write(foundation.journal); write(returned.state); previous = returned.state;
  }
  const s = scenario('planet-oseris-ii', version === 2 ? 'high' : 'low', 1, previous,
    version === 2 ? { allocateCampKit: true } : {}, version);
  write(s.started.state);
  s.moveToCamp();
  const camp = s.level.authoredScene.objectives[1];
  s.wait(camp.sites[0].holdSeconds + 1, () => s.game.completedObjectives.has(camp.id));
  assert.equal(s.game.completedObjectives.has(camp.id), true);
  // Advance only through native frames to the dangerous rounding interval.
  s.neutral();
  for (let tick = 0; tick < 80 && (s.game.elapsed % 1 < .15 || s.game.elapsed % 1 > .3); tick++) s.frame();
  assert.ok(s.game.elapsed % 1 >= .15 && s.game.elapsed % 1 <= .3);
  s.captureAndResume(); write(s.journal);
  const savedElapsed = s.journal.active.checkpoint.elapsed;
  const nativeResult = api.resultFor(s.game, s.mission, 'hunter', 'abandoned');
  assert.equal(nativeResult.elapsedSeconds, s.game.elapsed, 'planetary callbacks preserve the same precise clock as their checkpoints');
  assert.ok(Math.round(nativeResult.elapsedSeconds) < savedElapsed, 'this real runtime reproduces the former rounding regression');
  const settle = version === 1 ? api.settlePlanetaryExpeditionV1 : api.settlePlanetaryExpeditionV2;
  assert.equal(settle(s.journal, OWNER, s.identity.runId,
    { ...nativeResult, elapsedSeconds: Math.round(nativeResult.elapsedSeconds) }).accepted, false,
  'the strict stale-result guard remains in force');
  const received = settle(s.journal, OWNER, s.identity.runId, nativeResult);
  assert.equal(received.accepted, true, received.message); write(received.state);
  const reloaded = api.loadSaveWithStatus(storage, key);
  assert.equal(reloaded.loaded, true);
  assert.deepEqual(reloaded.save.planetaryExpeditionsV1, received.state);
  assert.equal(reloaded.save.planetaryExpeditionsV1.active, null);
  if (version === 2) {
    assert.equal(received.state.bodies[s.identity.bodyId].regions[s.identity.regionId].campEstablished, true,
      'the installation survives this actual native abandonment');
    assert.deepEqual(api.planetaryLogisticsV2(received.state, s.identity.bodyId),
      { earned: 1, established: 1, reserved: 0, available: 0, capacity: 3 });
  }
  fractionalReturnsVerified[`v${version}`] = true;
  reports.push({ case: `native-fractional-return-v${version}`, savedElapsed, resultElapsed: nativeResult.elapsedSeconds,
    writerConfirmed: true, installedCampRetained: version === 2, ...s.metrics() });
});

test('regional props retain the real PNG bounds and original pivots through new regions and camps', async () => {
  const png = await readFile(new URL('../public/game/planetary-v1/expedition-props-atlas.png', import.meta.url));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  assert.deepEqual([width, height], [2172, 724]);
  for (const destination of nativeDestinations) {
    const previous = bodyJournals.get(destination.bodyId);
    for (const index of [1,2,3]) for (const route of ['low','high']) {
      const state = api.beginPlanetaryExpeditionV2(previous, OWNER, { bodyId: destination.bodyId, regionId: `${destination.bodyId}-region-${index}`, routeId: route, insertionSiteId: 'camp' });
      assert.equal(state.accepted, true, state.message);
      const level = api.buildPlanetaryExpeditionLevelV2(state.state.active);
      assert.deepEqual(api.validateHuntCustomLevelV1(level), [], `${destination.bodyId}/region-${index}/${route}: established camp host validation`);
      for (const prop of level.authoredScene.props) {
        assert.equal(prop.sprite.src, '/game/planetary-v1/expedition-props-atlas.png');
        assert.deepEqual([prop.sprite.width, prop.sprite.height], [width, height]);
        const bounds = prop.sprite.bounds, pivot = prop.sprite.pivot;
        assert.ok(bounds.x >= 0 && bounds.y >= 0 && bounds.width > 0 && bounds.height > 0);
        assert.ok(bounds.x + bounds.width <= width && bounds.y + bounds.height <= height);
        assert.ok(pivot.x >= bounds.x && pivot.x <= bounds.x + bounds.width);
        assert.ok(pivot.y >= bounds.y && pivot.y <= bounds.y + bounds.height);
      }
    }
  }
  atlasVerified = true;
});

after(async () => {
  const complete = reports.filter(item => item.case === 'native-complete-regional-approach');
  const sourceFiles = { huntCanvas: sourceUrl, domain: new URL('../app/game/systems/planetaryExpeditionV2.ts', import.meta.url),
    regions: new URL('../app/game/systems/planetaryRegionsV2.ts', import.meta.url), codec: new URL('../app/game/systems/planetarySceneCheckpointV1.ts', import.meta.url), test: new URL(import.meta.url) };
  const sourceSha256 = {};
  for (const [name, file] of Object.entries(sourceFiles)) sourceSha256[name] = createHash('sha256')
    .update(name === 'huntCanvas' ? source : await readFile(file)).digest('hex');
  const report = { schemaVersion: 2, date: '2026-12-10', scope: 'native-engine-regions-camps-and-JSON-checkpoint', coverage,
    attemptedApproaches: nativeCases.length, completedApproaches: complete.length,
    completedDestinations: new Set(complete.map(item => item.bodyId)).size,
    completedRegions: new Set(complete.map(item => item.regionId)).size,
    completedTerrainFamilies: [...new Set(complete.map(item => item.terrain))].sort(),
    success: failures.length === 0 && complete.length === nativeCases.length && atlasVerified && partialHoldVerified && campRevisitVerified &&
      fractionalReturnsVerified.v1 && fractionalReturnsVerified.v2,
    physicalRoutes: complete.map(item => item.regionId + ':' + item.routeId),
    limits: ['fixed departure conditions; no exhaustive weather-cycle coverage', 'no browser storage or GameClient UI test',
      'no physical device', 'no manual 1:1 art calibration', 'native visual dreadlock drive restarts on resume'],
    sourceSha256, atlasVerified, partialHoldVerified, campRevisitVerified, fractionalReturnsVerified, results: reports, failures };
  const destination = process.env.YAUTJA_PLANETARY_NATIVE_REPORT;
  if (destination) { await mkdir(dirname(destination), { recursive: true }); await writeFile(destination, JSON.stringify(report, null, 2) + '\n'); }
  console.log('PLANETARY_NATIVE_REGIONS_REPORT:' + JSON.stringify({ ...report, results: undefined, physicalRoutes: undefined }));
});
