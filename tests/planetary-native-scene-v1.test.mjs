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
  serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export * from './systems/planetaryExpeditionV1';
export * from './systems/planetaryDestinationsV1';
export * from './systems/planetarySceneCheckpointV1';
export { activeHuntSnapshotChecksum } from './systems/activeHuntSave';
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
let blockedCheckpointInputsVerified = false;
const allSurveyDestinations = api.PLANETARY_DESTINATIONS_V1.filter(item => item.access === 'survey-expedition');
const coverage = process.env.YAUTJA_PLANETARY_NATIVE_COVERAGE === 'terrain' ? 'terrain-representatives' : 'all-destinations';
const nativeDestinations = coverage === 'terrain-representatives'
  ? [...new Map(allSurveyDestinations.map(item => [item.surface.terrain, item])).values()]
  : allSurveyDestinations;
const nativeCases = nativeDestinations.flatMap(destination => ['low', 'high'].map(routeId => ({ destination, routeId })));

function scenario(bodyId = 'planet-oseris-ii', routeId = 'low') {
  const save = api.defaultSave(OWNER);
  const started = api.beginPlanetaryExpeditionV1(undefined, OWNER, bodyId, routeId);
  assert.equal(started.accepted, true, started.message);
  const identity = { runId: started.state.active.runId, bodyId, routeId };
  const level = api.buildPlanetaryExpeditionLevelV1(bodyId, routeId);
  const mission = api.planetaryExpeditionMissionV1(bodyId, routeId, api.MISSION_BY_ID[api.planetaryExpeditionHostV1(bodyId)]);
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
    assert.equal(game.world.spawn.x, 160);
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
    const receipt = api.checkpointPlanetaryExpeditionV1(started.state, OWNER, identity.runId, payload);
    assert.equal(receipt.accepted, true, receipt.message);
    const stored = JSON.stringify(receipt.state);
    const normalized = api.normalizePlanetaryExpeditionsV1(JSON.parse(stored), OWNER);
    assert.ok(normalized, 'real snapshot survives journal JSON reload');
    const snapshot = normalized.active.checkpoint.snapshot;
    const decoded = api.deserializeActiveHuntCheckpoint(snapshot, level, identity);
    assert.ok(decoded, 'the full native player/arsenal/insertion decoder accepts its own snapshot');
    assert.equal(api.deserializeActiveHuntCheckpoint(snapshot, level) === null, true, 'owned identity is mandatory');
    const foreignBodyId = identity.bodyId === 'planet-nivalis-c' ? 'planet-oseris-ii' : 'planet-nivalis-c';
    for (const wrong of [{ ...identity, runId: identity.runId.replace('-1-', '-2-') },
      { ...identity, bodyId: foreignBodyId }, { ...identity, routeId: identity.routeId === 'low' ? 'high' : 'low' }])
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
  return { get game() { return game; }, input, level, mission, identity, started, save, results,
    frame, wait, walk, press, neutral, moveToCamp, captureAndResume,
    metrics: () => ({ frames, climbedFrames, elapsed: game.elapsed, health: game.player.health, completed: [...game.completedObjectives] }) };
}

test('native partial camp observation persists and resumes its actual player, hold progress and departure identity', () => {
  const s = scenario();
  s.moveToCamp();
  s.wait(.9);
  s.press('cloak'); s.wait(.2);
  assert.ok(s.game.player.energy < s.game.player.maxEnergy, 'native cloak consumes actual energy before persistence');
  const camp = s.level.authoredScene.objectives[1];
  assert.equal(s.game.completedObjectives.has(camp.id), false);
  const held = s.game.authoredRuntimeV1.heldSeconds[camp.sites[0].id];
  assert.ok(held > 0 && held < camp.sites[0].holdSeconds);
  const resume = s.captureAndResume();
  s.wait(5, () => s.game.completedObjectives.has(camp.id));
  assert.equal(s.game.completedObjectives.has(camp.id), true);
  assert.equal(s.results.length, 0);
  reports.push({ case: 'partial-camp-native-resume', ...resume, receipt: undefined, ...s.metrics() });
});

test('a refused planetary checkpoint freezes native state under keyboard and gamepad inputs while Retry navigation survives', () => {
  const s = scenario();
  s.moveToCamp();
  s.press('pause');
  assert.equal(s.game.paused, true);
  s.game.planetaryCheckpointBlockedV1 = true;
  const retained = plain(api.persistencePayloadFor(s.game));
  assert.ok(retained);
  for (let tick = 0; tick < 30; tick++) {
    s.input.keyboardHeld.add('right');
    for (const action of ['pause', 'jump', 'scan', 'interact', 'heal', 'gearOne']) s.input.pressed.add(action);
    s.frame();
    assert.equal(s.game.paused, true, 'Escape cannot resume an unconfirmed scene');
    assert.deepEqual(plain(api.persistencePayloadFor(s.game)), retained, 'keyboard actions cannot change the pending snapshot');
  }
  s.neutral();
  const pad = { index: 0, connected: true, axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  gamepads = [pad];
  try {
    s.frame(); // A newly connected pad must first return to neutral.
    for (const button of [9, 1, 0, 15]) {
      pad.buttons[button] = { pressed: true, value: 1 };
      s.frame();
      assert.equal(s.game.paused, true, 'Start/B cannot resume an unconfirmed scene');
      assert.deepEqual(plain(api.persistencePayloadFor(s.game)), retained, 'pad actions cannot change the pending snapshot');
      if (button === 0) assert.ok(s.input.gamepadDialogActions.includes('activate'), 'A still reaches the Retry dialog');
      if (button === 15) assert.ok(s.input.gamepadDialogActions.includes('next'), 'direction still reaches dialog focus navigation');
      pad.buttons[button] = { pressed: false, value: 0 };
      s.frame();
    }
    blockedCheckpointInputsVerified = true;
  } finally { gamepads = []; }
});

for (const { destination, routeId } of nativeCases) test(`native ${destination.bodyId}/${routeId} (${destination.surface.terrain}) walks, observes, resumes and physically extracts`, () => {
  const s = scenario(destination.bodyId, routeId);
  let stage = 'insertion-and-camp';
  try {
  const [insertion, camp, evidence, landmark, back] = s.level.authoredScene.objectives;
  s.moveToCamp();
  s.wait(5, () => s.game.completedObjectives.has(camp.id));
  assert.equal(s.game.completedObjectives.has(camp.id), true);
  stage = 'selected-evidence-approach';
  if (routeId === 'high') {
    const ascent = s.level.world.climbables[0];
    s.walk(ascent.x + ascent.width / 2, { expectedFloor: s.level.world.floorY });
    s.input.keyboardHeld.add('up');
    for (let tick = 0; tick < 240 && s.game.player.y > ascent.y - s.game.player.height * .38 + 2; tick++) s.frame();
    assert.equal(s.game.player.climbing, true, 'the high route must actually engage its authored support');
    assert.equal(s.game.player.climbZoneId, ascent.id);
    s.neutral(); s.input.keyboardHeld.add('right'); s.input.keyboardHeld.add('jump'); s.press('jump');
    // Holding jump through the release preserves the intended climb-jump arc;
    // a one-frame tap intentionally invokes the engine's short-hop cut.
    for (let tick = 0; tick < 18; tick++) s.frame();
  }
  s.walk(evidence.sites[0].x, { expectedFloor: evidence.sites[0].y });
  assert.equal(s.game.completedObjectives.has(evidence.id), false);
  s.press('scan');
  assert.equal(s.game.completedObjectives.has(evidence.id), true, 'a real scan at the selected physical evidence site');
  stage = 'native-checkpoint';
  const resume = s.captureAndResume();
  stage = 'landmark';
  s.walk(landmark.sites[0].x, { expectedFloor: s.level.world.floorY });
  s.press('scan');
  assert.equal(s.game.completedObjectives.has(landmark.id), true);
  stage = 'physical-return';
  s.walk(back.sites[0].x, { expectedFloor: s.level.world.floorY });
  assert.equal(s.game.phase, 'target', 'return is still unconfirmed before interaction');
  s.press('interact');
  assert.equal(s.game.completedObjectives.has(back.id), true);
  assert.equal(s.game.phase, 'extraction');
  assert.equal(s.results.length, 0, 'return observations cannot replace physical boarding');
  stage = 'physical-extraction';
  s.walk(s.level.world.extraction.x, { expectedFloor: s.level.world.floorY });
  for (let tick = 0; tick < 1500 && !s.results.length; tick++) {
    if (tick % 60 === 0) s.input.pressed.add('interact');
    s.frame();
  }
  assert.equal(s.results.length, 1, 'one native ship completion must deliver one result');
  assert.equal(s.game.dropShip.phase, 'complete');
  assert.equal(s.game.phase, 'finished');
  assert.equal(s.results[0].outcome, 'success');
  assert.deepEqual(s.results[0].completedObjectiveIds, [insertion.id, camp.id, evidence.id, landmark.id, back.id,
    s.level.authoredScene.extractionObjectiveId]);
  assert.equal(s.game.enemies.length, 0);
  assert.equal(s.game.kills, 0);
  assert.equal(s.game.trophyClaim, null);
  stage = 'ledger-receipt';
  const received = api.settlePlanetaryExpeditionV1(resume.receipt, OWNER, s.identity.runId, s.results[0]);
  assert.equal(received.accepted, true, received.message);
  assert.equal(received.state.active, null);
  assert.equal(received.state.bodies[s.identity.bodyId].extractions, 1);
  assert.deepEqual(received.state.bodies[s.identity.bodyId].completedRouteIds, [routeId]);
  assert.equal(api.settlePlanetaryExpeditionV1(received.state, OWNER, s.identity.runId, s.results[0]).accepted, false);
  assert.equal(api.persistencePayloadFor(s.game), null, 'finished scenes have a receipt, not a resumable checkpoint');
  if (routeId === 'high') assert.ok(s.metrics().climbedFrames > 0);
  reports.push({ case: 'native-complete-approach', bodyId: s.identity.bodyId, routeId, terrain: destination.surface.terrain,
    checkpointBytes: resume.checkpointBytes, checkpointElapsed: resume.elapsed,
    extraction: s.game.dropShip.phase, ledgerAccepted: true, ...s.metrics() });
  } catch (error) {
    failures.push({ bodyId: destination.bodyId, routeId, terrain: destination.surface.terrain, stage,
      position: { x: s.game.player.x, y: s.game.player.y, grounded: s.game.player.grounded, climbing: s.game.player.climbing },
      phase: s.game.phase, message: error.message, ...s.metrics() });
    throw error;
  }
});

test('all authored reconnaissance props bind to the real PNG dimensions and measured source bounds', async () => {
  const png = await readFile(new URL('../public/game/planetary-v1/expedition-props-atlas.png', import.meta.url));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  assert.deepEqual([width, height], [2172, 724]);
  for (const destination of api.PLANETARY_DESTINATIONS_V1.filter(item => item.access === 'survey-expedition')) {
    for (const route of ['low', 'high']) {
      const level = api.buildPlanetaryExpeditionLevelV1(destination.bodyId, route);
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
  const complete = reports.filter(item => item.case === 'native-complete-approach');
  const report = { schemaVersion: 1, date: '2026-12-10', scope: 'native-engine-and-JSON-checkpoint', coverage,
    attemptedApproaches: nativeCases.length, completedApproaches: complete.length,
    completedDestinations: new Set(complete.map(item => item.bodyId)).size,
    completedTerrainFamilies: [...new Set(complete.map(item => item.terrain))].sort(),
    success: failures.length === 0 && complete.length === nativeCases.length && atlasVerified && blockedCheckpointInputsVerified && reports.some(item => item.case === 'partial-camp-native-resume'),
    physicalRoutes: complete.map(item => item.bodyId + ':' + item.routeId),
    limits: ['fixed departure conditions; no exhaustive weather-cycle coverage', 'no browser storage or GameClient UI test',
      'no physical device', 'no manual 1:1 art calibration', 'native visual dreadlock drive restarts on resume'],
    sourceSha256: { huntCanvas: createHash('sha256').update(source).digest('hex'),
      test: createHash('sha256').update(await readFile(fileURLToPath(import.meta.url))).digest('hex') },
    atlasVerified, blockedCheckpointInputsVerified, results: reports, failures };
  const destination = process.env.YAUTJA_PLANETARY_NATIVE_REPORT;
  if (destination) { await mkdir(dirname(destination), { recursive: true }); await writeFile(destination, JSON.stringify(report, null, 2) + '\n'); }
  console.log('PLANETARY_NATIVE_SCENE_REPORT:' + JSON.stringify({ ...report, results: undefined }));
});
