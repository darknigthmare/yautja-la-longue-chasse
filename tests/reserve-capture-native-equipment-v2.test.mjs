import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveCaptureCampaignV2, reserveCaptureNativeStateV2, RESERVE_CAPTURE_FIXTURE_V2 } from './helpers/reserve-capture-runtime-v2.mjs';

const source = homeworldSceneSsrV78();
let serial = 0;
function fixture() {
  const harness = reserveCaptureCampaignV2({ source, key: 'capture-native-equipment-' + (++serial) });
  const { api, runtime, game, saves, proof } = harness;
  const commit = command => {
    const previous = game.save, result = api.runReserveCaptureExpeditionCommandV2(previous, command);
    assert(result.ok, result.message);
    const next = { ...previous, ...result.update };
    assert.equal(api.reserveCaptureExpeditionSuccessorV2(previous, next), true);
    const written = saves.writeSaveWithStatus(next, game.storage, game.key);
    assert(written.persisted, written.failure); game.save = written.save;
    return written.save.reserveCaptureExpeditionV2;
  };
  const session = commit({ type: 'start', profileSource: RESERVE_CAPTURE_FIXTURE_V2.source,
    profileDefinitionId: RESERVE_CAPTURE_FIXTURE_V2.definitionId, expectedRevision: 0,
    commandId: 'native-equipment:start:' + serial });
  const { state, scene, input } = reserveCaptureNativeStateV2(harness, game.save, session);
  const snapshot = () => runtime.serializeActiveHuntCheckpoint(runtime.captureCheckpoint(state, 'resume'), state.nextCheckpointIndex);
  const checkpoint = () => {
    const encoded = snapshot(); assert(encoded);
    assert(runtime.deserializeActiveHuntCheckpoint(encoded, scene.level), 'full native decoder accepts the actual equipment state');
    commit(api.reserveCaptureCheckpointCommandV2(game.save.reserveCaptureExpeditionV2, { snapshot: encoded, elapsed: state.elapsed }));
    return encoded;
  };
  const step = configure => {
    input.pressed.clear(); input.keyboardHeld.clear(); configure?.(input);
    runtime.stepGame(state, scene.mission, session.loadout, game.save.inventory, game.save.appearance,
      game.save.settings.difficultyId, input, 1 / proof.HUNT_CAPTURE_TICKS_V2,
      () => assert.fail('equipment handling does not complete this expedition'));
  };
  const invalid = (original, edit) => {
    const changed = structuredClone(original); edit(changed.checkpoint);
    changed.checksum = source.load('app/game/systems/activeHuntSave.ts').activeHuntSnapshotChecksum(JSON.stringify(changed.checkpoint));
    assert.equal(api.reserveCaptureCheckpointValidV2(changed, session.config), false);
    const rejected = api.runReserveCaptureExpeditionCommandV2(game.save,
      api.reserveCaptureCheckpointCommandV2(game.save.reserveCaptureExpeditionV2, { snapshot: changed, elapsed: changed.checkpoint.elapsed }));
    assert.equal(rejected.ok, false);
  };
  checkpoint();
  return { ...harness, state, scene, input, session, commit, snapshot, checkpoint, step, invalid };
}

test('a paid physical detector refunds once through the native recovery ledger and cannot be cloned into a source checkpoint', () => {
  const f = fixture(), { state, session, runtime, api } = f;
  const index = session.loadout.gearIds.indexOf('motion-sensor');
  assert.notEqual(index, -1, 'the canonical expedition carries its actual detector beside the netgun');
  const initialCharges = state.arsenal.slots[index].charges;
  let device;
  for (let frame = 0; frame < 600 && !device; frame++) {
    f.step(input => {
      if (state.player.grounded && state.motionSensorsV275.length === 0) {
        input.keyboardHeld.add('aim');
        input.pointerScreen = { x: state.player.x + state.player.width / 2 + 20 - state.cameraX,
          y: state.player.y + state.player.height - (state.cameraY ?? 0) };
        input.pressed.add(index === 0 ? 'gearOne' : 'gearTwo');
      }
    });
    device = state.motionSensorsV275.find(item => item.phase === 'arming');
  }
  assert(device, 'actual throw and flight reach a nearby unspent detector');
  assert.equal(state.arsenal.slots[index].charges, initialCharges - 1);
  f.step(input => input.pressed.add('pause'));
  assert.equal(state.paused, true);
  const paidDevice = structuredClone(device), before = f.checkpoint();
  const cooldown = state.arsenal.slots[index].cooldownRemainingSeconds;
  assert.equal(runtime.manageNativeHuntDeviceV276(state, device.id, 'recover'), true);
  assert.equal(state.motionSensorsV275.length, 0);
  assert.equal(state.arsenal.slots[index].charges, initialCharges);
  assert.equal(state.arsenal.slots[index].cooldownRemainingSeconds, cooldown);
  assert.equal(state.arsenal.recoveredDevicesV276.length, 1);
  assert.equal(state.arsenal.recoveredDevicesV276[0].device.id, paidDevice.id);
  const after = f.checkpoint();
  assert.equal(api.reserveCaptureCheckpointValidV2(after, session.config), true);
  assert.equal(runtime.manageNativeHuntDeviceV276(state, paidDevice.id, 'recover'), false, 'the same physical device cannot refund twice');

  f.invalid(after, point => { delete point.arsenal.recoveredDevicesV276; });
  f.invalid(after, point => { point.motionSensorsV275.push(paidDevice); });
  f.invalid(after, point => { point.arsenal.recoveredDevicesV276.push(structuredClone(point.arsenal.recoveredDevicesV276[0])); });
  f.invalid(before, point => { point.arsenal.slots[index].charges++; });
  const replay = api.runReserveCaptureExpeditionCommandV2(f.game.save,
    api.reserveCaptureCheckpointCommandV2(f.game.save.reserveCaptureExpeditionV2, { snapshot: before, elapsed: before.checkpoint.elapsed }));
  assert.equal(replay.ok, false, 'a previous checkpoint cannot erase the recovery and recreate its physical device');
});

test('the source net retains its paid projectile identity through flight and records restraint only at native collision', () => {
  const f = fixture(), { state, session, runtime, api } = f;
  const index = session.loadout.gearIds.indexOf('netgun'), actor = state.enemies[0];
  let flying;
  for (let frame = 0; frame < 1_200 && !flying; frame++) {
    f.step(input => {
      const x = state.player.x + state.player.width / 2, y = state.player.y + state.player.height / 2;
      const targetX = actor.x + actor.width / 2, targetY = actor.y + actor.height / 2;
      if (Math.abs(targetX - x) > 160) input.keyboardHeld.add(targetX > x ? 'right' : 'left');
      if (Math.hypot(targetX - x, targetY - y) < 370 && state.arsenal.slots[index].cooldownRemainingSeconds === 0) {
        input.keyboardHeld.add('aim');
        input.pointerScreen = { x: targetX - state.cameraX, y: targetY - (state.cameraY ?? 0) };
        input.pressed.add(index === 0 ? 'gearOne' : 'gearTwo');
      }
    });
    flying = state.projectiles.find(projectile => projectile.netCaptureV275);
  }
  assert(flying, 'the actual owned gear action launches a bounded physical projectile');
  assert.equal(state.reserveCaptureV2.net, null, 'launching alone proves no restraint');
  assert.equal(state.arsenal.slots[index].charges, state.arsenal.slots[index].maxCharges - 1);
  assert.equal(flying.netCaptureV275.captureEffectIdV2, 'netgun:0');
  const flight = f.checkpoint();
  const decoded = runtime.deserializeActiveHuntCheckpoint(flight, f.scene.level); assert(decoded);
  const restored = runtime.restoreCheckpoint(state, decoded.checkpoint, 'resume');
  const restoredShot = restored.projectiles.find(projectile => projectile.netCaptureV275);
  assert.deepEqual(restoredShot, flying, 'restore preserves the same paid flight, velocity, expiry and target state');

  f.invalid(flight, point => { delete point.projectiles.find(projectile => projectile.netCaptureV275).netCaptureV275.captureEffectIdV2; });
  f.invalid(flight, point => { point.projectiles.find(projectile => projectile.netCaptureV275).netCaptureV275.captureEffectIdV2 = 'netgun:999'; });
  f.invalid(flight, point => { point.projectiles.push(structuredClone(point.projectiles.find(projectile => projectile.netCaptureV275))); });
  f.invalid(flight, point => { point.arsenal.slots[index].charges++; });
  for (let frame = 0; frame < 120 && !state.reserveCaptureV2.net; frame++) f.step();
  const witness = state.reserveCaptureV2.net;
  assert(witness, 'the moving net actually collides with the source body');
  assert.equal(witness.trapId, flying.netCaptureV275.captureEffectIdV2);
  assert.equal(witness.targetHealth, actor.health);
  assert.equal(witness.targetMaxHealth, actor.maxHealth);
  assert.equal(state.projectiles.some(projectile => projectile.id === flying.id), false, 'the one-hit projectile was physically consumed');
  assert(actor.restrainedUntil > state.elapsed && actor.nettedUntilV275 > state.elapsed);
  const impact = f.checkpoint();
  assert.equal(api.reserveCaptureCheckpointValidV2(impact, session.config), true);
  f.invalid(impact, point => { point.arsenal.slots[index].charges++; });
});
