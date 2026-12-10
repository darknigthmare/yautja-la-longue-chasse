import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveCaptureCampaignV2, reserveCaptureNativeStateV2, RESERVE_CAPTURE_FIXTURE_V2 } from './helpers/reserve-capture-runtime-v2.mjs';

const source = homeworldSceneSsrV78();
const mask = source.load('app/game/systems/biomaskLifecycleV1.ts');
const checksum = source.load('app/game/systems/activeHuntSave.ts').activeHuntSnapshotChecksum;
const codec = source.load('app/game/systems/huntCaptureCheckpointCodecV2.ts');

test('reserve campaign and native decoders reject contradictory mask states before restoration', () => {
  const harness = reserveCaptureCampaignV2({ source, key: 'biomask-capture-checkpoint-v1' });
  const { runtime, api, game } = harness;
  const started = api.createReserveCaptureExpeditionV2(game.save,
    RESERVE_CAPTURE_FIXTURE_V2.source, RESERVE_CAPTURE_FIXTURE_V2.definitionId);
  assert(started.ok, started.message);
  const { state, scene } = reserveCaptureNativeStateV2(harness, game.save, started.session);
  const initial = runtime.serializeActiveHuntCheckpoint(runtime.captureCheckpoint(state, 'resume'), 0);
  assert(initial);
  assert(codec.decodeHuntCaptureNativeCheckpointV2(initial, scene.level));
  assert.equal(api.reserveCaptureCheckpointValidV2(initial, started.session.config), true);

  const changed = edit => {
    const snapshot = structuredClone(initial);
    edit(snapshot.checkpoint.player);
    snapshot.checksum = checksum(JSON.stringify(snapshot.checkpoint));
    return snapshot;
  };
  for (const edit of [
    player => { player.biomaskV1 = null; player.maskOn = true; },
    player => { player.biomaskV1 = { ...mask.createBiomaskLifecycleV1('jungle'), condition: 101 }; },
    player => { player.biomaskV1 = mask.createBiomaskLifecycleV1('jungle', false); player.maskOn = true; },
    player => { player.biomaskV1 = { ...mask.createBiomaskLifecycleV1('jungle'), location: 'ground' }; },
    player => { player.biomaskV1 = { ...mask.createBiomaskLifecycleV1('jungle'), condition: 0 }; player.maskOn = false; },
  ]) {
    const snapshot = changed(edit);
    assert.equal(codec.decodeHuntCaptureNativeCheckpointV2(snapshot, scene.level), null);
    assert.equal(api.reserveCaptureCheckpointValidV2(snapshot, started.session.config), false);
    assert.equal(runtime.deserializeActiveHuntCheckpoint(snapshot, scene.level), null);
  }
  for (const online of [true, false]) {
    const legacy = changed(player => { delete player.biomaskV1; player.maskOn = online; });
    assert(codec.decodeHuntCaptureNativeCheckpointV2(legacy, scene.level));
  }

  const context = { x: state.player.x + state.player.width / 2,
    y: state.player.y + state.player.height, alive: true, grounded: true };
  let physical = mask.createBiomaskLifecycleV1(state.player.biomaskV1?.maskId ?? 'jungle');
  physical = mask.commandBiomaskV1(physical, { type: 'drop' }, context).state;
  physical = mask.stepBiomaskV1(physical, .5, context).state;
  assert.equal(mask.biomaskWornV1(physical), true);
  assert.equal(mask.biomaskOnlineV1(physical), false);
  const disconnected = changed(player => { player.biomaskV1 = physical; player.maskOn = false; });
  const restored = codec.decodeHuntCaptureNativeCheckpointV2(disconnected, scene.level);
  assert(restored);
  assert.deepEqual(restored.checkpoint.player.biomaskV1, physical);
  assert.equal(api.reserveCaptureCheckpointValidV2(disconnected, started.session.config), true);
});
