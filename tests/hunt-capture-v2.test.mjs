import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const capture = source.load('app/game/systems/huntCaptureV2.ts');
const catalogue = source.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const expedition = source.load('app/game/systems/reserveCaptureExpeditionV2.ts');
const terrain = source.load('app/game/systems/huntCustomLevelV1.ts');
const returns = source.load('app/game/systems/huntCaptureReturnV2.ts');
const owner = '2026-12-09T15:10:00.000Z';
const clone = value => JSON.parse(JSON.stringify(value));
function config(id = 'oseris-iv--amber-jaw-stalker') {
  return capture.createHuntCaptureConfigV2(owner, 1, 'hunt-ecology-v8', id);
}
const net = { trapId: 'netgun:0', tick: 40, expiresTick: 210, targetHealth: 60, targetMaxHealth: 60, x: 900, y: 580 };
const secure = { tick: 90, targetHealth: 60, hunterX: 810, hunterY: 580, targetX: 900, targetY: 580 };
const board = { tick: 600, dropShipPhase: 'complete', hunterHealth: 100, extractionX: 250, extractionY: 624 };
function ready(id) {
  const started = capture.createHuntCaptureRuntimeV2(config(id));
  return capture.recordHuntCaptureNetV2(started, net);
}

test('every admitted catalogue profile has a distinct canonical capture configuration and valid physical approach', () => {
  const sources = new Set(); let eligible = 0, closed = 0;
  for (const profile of catalogue.RESERVE_CAPTURE_PROFILES_V2) {
    const selected = capture.createHuntCaptureConfigV2(owner, 7, profile.source, profile.definitionId);
    if (!['eligible', 'requires-combat-proof'].includes(profile.eligibility)) {
      assert.equal(selected, null, profile.reserveDefinitionId); closed++; continue;
    }
    eligible++; sources.add(profile.source);
    assert(selected, profile.reserveDefinitionId + ': canonical location exists');
    assert.deepEqual(capture.readHuntCaptureConfigV2(clone(selected)), selected);
    const scene = expedition.reserveCaptureExpeditionSceneV2(selected);
    assert(scene, profile.reserveDefinitionId + ': native terrain exists');
    assert.deepEqual([...terrain.validateHuntCustomLevelV1(scene.level)], [], profile.reserveDefinitionId);
    assert.equal(scene.mission.enemyWaves.length, 0, 'old quest waves are absent');
    assert.equal(scene.mission.baseRewards.honor, 0); assert.equal(scene.mission.baseRewards.clanMarks, 0);
    assert.equal(scene.mission.objectives.length, 1); assert.equal(scene.mission.objectives[0].kind, 'extract');
    assert.equal(scene.mission.planetName, selected.origin);
    assert.equal(selected.actorId, 'capture-quarry:7:1');
    assert(scene.level.world.extraction.x > scene.level.world.spawn.x && scene.level.world.extraction.x < scene.level.world.spawn.x + 200);
  }
  assert(eligible > 400 && closed > 160, 'all native families and all explicit protected identities are covered');
  for (const id of ['hunt-ecology-v8', 'hunt-legacy-v7', 'hunt-base', 'homeworld-life-v229', 'homeworld-hunt-v242',
    'isles-fauna-v1', 'isles-people-v1', 'isles-verdant-v1', 'war-unit-v6', 'war-fauna-v239', 'legacy-reserve-generic-v2']) assert(sources.has(id), id);
});

test('native transfer keeps water, flight, zero damage and explicit metres-to-world speed', () => {
  for (const profile of catalogue.RESERVE_CAPTURE_PROFILES_V2.filter(item => item.source === 'isles-fauna-v1')) {
    const selected = capture.createHuntCaptureConfigV2(owner, 1, profile.source, profile.definitionId);
    assert(selected, 'every repeatable fauna species remains available, including harmless animals');
    const stats = expedition.reserveCaptureActorStatsV2(selected), scene = expedition.reserveCaptureExpeditionSceneV2(selected);
    assert.equal(stats.damage, profile.sourcePhysical.damage, profile.definitionId);
    assert.equal(stats.maxHealth, profile.sourcePhysical.maxHealth);
    assert.equal(stats.moveSpeed, profile.sourcePhysical.speed * 60);
    if (profile.sourcePhysical.waterOnly) {
      assert.equal(scene.level.world.biome, 'ocean');
      assert(scene.level.terrain.waters.length > 0);
      assert.equal(selected.origin, 'Terre · The Isles', 'terrain model does not replace actual provenance');
    }
    if (profile.sourcePhysical.flies) assert.equal(profile.sourcePhysical.mobility, 'flying');
  }
});

test('a source identity cannot change owner, batch, occurrence, origin or protected role', () => {
  const selected = config();
  for (const patch of [{ ownerCreatedAt: 'foreign' }, { sourceBatch: 2 }, { actorId: 'boss' }, { generation: 2 },
    { sourceRunId: 'archive-simulation' }, { origin: 'Elsewhere' }, { sourceLocationId: 'earth' }, { capacity: 2 }, { extra: true }])
    assert.equal(capture.readHuntCaptureConfigV2({ ...selected, ...patch }), null);
  assert.equal(capture.createHuntCaptureConfigV2(owner, 1_000_001, selected.profileSource, selected.profileDefinitionId), null);
  const occurrence = capture.huntCaptureOccurrenceV2(selected, null);
  assert.equal(occurrence.simulated, false);
  assert.equal(catalogue.evaluateReserveCaptureOccurrenceV2(occurrence).admissible, true);
  for (const key of ['unique', 'questBlocking', 'mandatoryDeath', 'rescueSubject', 'noncombatant', 'allied', 'simulated'])
    assert.equal(catalogue.evaluateReserveCaptureOccurrenceV2({ ...occurrence, [key]: true }).admissible, false, key);
});

test('the replayable witness requires a live real net interval, securing reach and later physical boarding', () => {
  const started = capture.createHuntCaptureRuntimeV2(config());
  assert.equal(capture.secureHuntCaptureV2(started, secure), null);
  assert.equal(capture.boardHuntCaptureV2(started, board), null);
  for (const patch of [{ targetHealth: 0 }, { targetHealth: 61 }, { expiresTick: 40 }, { expiresTick: 5000 }])
    assert.equal(capture.recordHuntCaptureNetV2(started, { ...net, ...patch }), null);
  for (const patch of [{ tick: 210 }, { tick: 39 }, { targetHealth: 0 }, { targetHealth: 61 }, { hunterX: 100 }])
    assert.equal(capture.secureHuntCaptureV2(ready(), { ...secure, ...patch }), null);
  const held = capture.secureHuntCaptureV2(ready(), secure);
  assert(held); assert.equal(capture.recordHuntCaptureNetV2(held, net), null, 'secured evidence cannot be overwritten');
  for (const patch of [{ tick: 90 }, { dropShipPhase: 'departure' }, { hunterHealth: 0 }])
    assert.equal(capture.boardHuntCaptureV2(held, { ...board, ...patch }), null);
  const delivery = capture.boardHuntCaptureV2(held, board);
  assert(delivery); assert.deepEqual(capture.readHuntCaptureDeliveryV2(clone(delivery)), delivery);
  for (const patch of [{ method: 'counter' }, { actorId: 'someone-else' }, { generation: 2 }, { sourceBatch: 2 }, { captureTick: 91 }, { witness: { ...delivery.witness, net: null } }])
    assert.equal(capture.readHuntCaptureDeliveryV2({ ...delivery, ...patch }), null);
});

test('ambiguous human profiles require a witnessed attack from this same physical actor', () => {
  const state = ready('naraka-delta--field-medic-naraka');
  assert(state); assert.equal(capture.secureHuntCaptureV2(state, secure), null);
  for (const hostility of [{ actorId: 'another-actor', target: 'player', tick: 20 },
    { actorId: state.config.actorId, target: 'civilian', tick: 20 }, { actorId: state.config.actorId, target: 'player', tick: 100 }])
    assert.equal(capture.secureHuntCaptureV2({ ...state, hostility }, secure), null);
  const held = capture.secureHuntCaptureV2({ ...state, hostility: { actorId: state.config.actorId, target: 'player', tick: 20 } }, secure);
  assert(held); assert(capture.boardHuntCaptureV2(held, board));
});

test('return report rejects invented supplies, impossible survival and unbounded wear', () => {
  const report = { version: 2, sourceRunId: config().sourceRunId, tick: 600, outcome: 'abandoned', physicallyExtracted: true,
    health: 100, maxHealth: 140, energy: 70, maxEnergy: 100, medicomps: 1, secondWindUsed: false, heavyPieces: [],
    gearSlots: [{ slotIndex: 0, gearId: 'motion-sensor', charges: 1, maxCharges: 2 }, { slotIndex: 1, gearId: 'netgun', charges: 0, maxCharges: 2 }] };
  assert(returns.readHuntCaptureReturnV2(report));
  for (const patch of [{ outcome: 'failed' }, { health: 0 }, { health: 141 }, { energy: 101 }, { medicomps: -1 }, { heavyPieces: ['invented-piece'] },
    { gearSlots: [{ slotIndex: 0, gearId: 'wolf-cleaner', charges: 1, maxCharges: 2 }, report.gearSlots[1]] },
    { gearSlots: [report.gearSlots[0], { ...report.gearSlots[1], charges: 3 }] }])
    assert.equal(returns.readHuntCaptureReturnV2({ ...report, ...patch }), null);
  assert(returns.readHuntCaptureReturnV2({ ...report, outcome: 'failed', health: 0, physicallyExtracted: false, secondWindUsed: true }));
});
