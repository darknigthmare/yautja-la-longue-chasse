import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveCaptureCampaignV2, reserveCaptureNativeStateV2, playReserveCaptureV2, RESERVE_CAPTURE_FIXTURE_V2 } from './helpers/reserve-capture-runtime-v2.mjs';

const source = homeworldSceneSsrV78(), api = source.load('app/game/systems/reserveCaptureExpeditionV2.ts');
const checksum = source.load('app/game/systems/activeHuntSave.ts').activeHuntSnapshotChecksum;
const clone = value => JSON.parse(JSON.stringify(value));
let serial = 0, nominal;
const campaign = () => reserveCaptureCampaignV2({ source, key: 'capture-source-test-' + (++serial) });
const played = () => nominal ??= (() => { const harness = campaign(); return { harness, ...playReserveCaptureV2(harness) }; })();
function nativeFirstFlight(save) {
  const receipt = source.load('app/game/systems/shipReceiptV161.ts').shipReceiptV161(save).receipt;
  assert(receipt); assert.equal(save.spaceRoutesV159?.trip ?? null, null);
  const state = { version: 1, owner: save.createdAt, hullInstanceId: receipt.instanceId,
    actions: [{ kind: 'plan', route: 'direct' }, ...Array.from({ length: 4 }, () => ({ kind: 'walk', direction: 1 })), { kind: 'launch' }] };
  const inspected = source.load('app/game/systems/firstInterstellarV173.ts').inspectFirstInterstellarV173(state, save.createdAt);
  assert.equal(inspected.status, 'valid'); assert.equal(inspected.view.phase, 'travel');
  return state;
}
function nativeAmengiRun(save) {
  const api = source.load('app/game/systems/amengiCampaignV1.ts');
  const key = 'AME-P-M01', runId = api.amengiNextRunIdV1(save.amengiCampaignV1, save.createdAt, key);
  const started = api.beginAmengiMissionV1(save.amengiCampaignV1, save.createdAt, key, runId,
    new Date(Date.parse(save.createdAt) + 1000).toISOString());
  assert(started?.activeRun);
  assert.deepEqual(api.normalizeAmengiCampaignProgressV1(started, save.createdAt), started);
  return started;
}
function rewrite(snapshot, edit) {
  const changed = clone(snapshot); edit(changed);
  changed.checksum = checksum(JSON.stringify(changed.checkpoint)); return changed;
}
function sourceOnlyCommit(harness, command) {
  const before = harness.game.save, result = api.runReserveCaptureExpeditionCommandV2(before, command);
  assert(result.ok, result.message);
  const next = { ...before, ...result.update };
  assert.equal(api.reserveCaptureExpeditionSuccessorV2(before, next), true);
  const written = harness.saves.writeSaveWithStatus(next, harness.game.storage, harness.game.key);
  assert(written.persisted, written.failure); harness.game.save = written.save; return written.save.reserveCaptureExpeditionV2;
}

test('all 528 open profiles mount and restore their initial physical body in the real Canvas engine', () => {
  // The native module and campaign prerequisites are loaded once. Every body
  // below is an isolated departure, with no simulation loop or captured body
  // receipt. Only the current iteration retains its state and snapshots.
  const harness = campaign(), { runtime, catalogue } = harness, save = harness.game.save;
  const before = JSON.stringify(save); let mounted = 0;
  for (const profile of catalogue.RESERVE_CAPTURE_PROFILES_V2) {
    if (!['eligible', 'requires-combat-proof'].includes(profile.eligibility)) continue;
    const label = profile.reserveDefinitionId;
    const start = api.createReserveCaptureExpeditionV2(save, profile.source, profile.definitionId);
    assert(start.ok, label + ': ' + start.message);
    const { state, scene } = reserveCaptureNativeStateV2(harness, save, start.session);
    const config = start.session.config, body = state.enemies[0], stats = api.reserveCaptureActorStatsV2(config);
    assert.equal(state.enemies.length, 1, label + ': one actual occurrence');
    assert.equal(body.id, config.actorId, label); assert.equal(body.archetype, profile.definitionId, label);
    assert.equal(body.alive, true, label); assert.equal(body.active, true, label); assert.equal(body.boss, false, label);
    assert.equal(body.health, body.maxHealth, label); assert.equal(state.boss.active, false, label);
    for (const [key, value] of Object.entries(stats)) assert.equal(body[key], value, label + ': ' + key);
    assert.deepEqual(state.reserveCaptureV2.config, config, label);
    assert.equal(state.reserveCaptureV2.net, null, label); assert.equal(state.reserveCaptureV2.secure, null, label);
    assert.equal(state.kills, 0, label); assert.equal(state.elapsed, 0, label);
    assert(body.x >= 0 && body.x + body.width <= state.world.width, label + ': physical horizontal bounds');
    if (profile.sourcePhysical.waterOnly) {
      const water = scene.level.terrain?.waters?.[0];
      assert(water, label + ': real marine volume');
      assert(body.x >= water.x && body.x + body.width <= water.x + water.width, label + ': body stays inside water');
      assert(body.y < state.world.floorY && body.y + body.height > state.world.floorY, label + ': body crosses the waterline');
    } else if (profile.sourcePhysical.mobility === 'flying') {
      assert(body.y + body.height < state.world.floorY - 50, label + ': flying body is above ground');
    } else {
      assert(Math.abs(body.y + body.height - state.world.floorY) < 1e-6, label + ': terrestrial body touches the ground');
    }
    if (profile.sourcePhysical.mobility === 'stationary') assert.equal(body.moveSpeed, 0, label);
    if (profile.sourcePhysical.damage === 0) assert.equal(body.damage, 0, label + ': harmless native body remains harmless');
    if (profile.sourcePhysical.speedUnit === 'metres-per-second' && profile.sourcePhysical.mobility !== 'stationary')
      assert.equal(body.moveSpeed, profile.sourcePhysical.speed * profile.sourcePhysical.projectionUnitsPerMetre, label + ': explicit native speed projection');

    const snapshot = runtime.serializeActiveHuntCheckpoint(runtime.captureCheckpoint(state, 'resume'), state.nextCheckpointIndex);
    assert(snapshot, label + ': initial native serialization');
    assert.equal(api.reserveCaptureCheckpointValidV2(snapshot, config), true, label + ': campaign checkpoint boundary');
    // This real entry point delegates capture restoration to the same native
    // decoder used by the campaign writer/import boundary.
    const decoded = runtime.deserializeActiveHuntCheckpoint(snapshot, scene.level);
    assert(decoded, label + ': initial native decoding');
    assert.equal(decoded.nextCheckpointIndex, state.nextCheckpointIndex, label);
    const restored = runtime.restoreCheckpoint(state, decoded.checkpoint, 'resume');
    assert.notEqual(restored.enemies, state.enemies, label + ': restore completed instead of returning a refusal');
    assert.deepEqual(restored.enemies, state.enemies, label + ': same body, statistics and mobility after reload');
    assert.deepEqual(restored.reserveCaptureV2, state.reserveCaptureV2, label + ': same source occurrence after reload');
    assert.deepEqual(restored.aiBrains, state.aiBrains, label + ': same native brain after reload');
    assert.deepEqual(restored.arsenal, state.arsenal, label + ': same unspent equipment after reload');
    assert.equal(restored.phase, 'target', label);
    assert.equal(restored.insertion.runId, state.insertion.runId, label + ': same native insertion after reload');
    const restoredSnapshot = runtime.serializeActiveHuntCheckpoint(runtime.captureCheckpoint(restored, 'resume'), decoded.nextCheckpointIndex);
    assert.deepEqual(restoredSnapshot, snapshot, label + ': initial serializer/decoder/restore round-trip keeps the exact canonical snapshot');
    mounted++;
  }
  assert.equal(mounted, 528, 'every currently open source profile mounted and restored');
  assert.equal(JSON.stringify(save), before, 'mounting checks do not advance or settle the campaign');
});

test('real Canvas inputs produce one live net/secure/board witness and a restorable terminal session', () => {
  const run = played();
  assert.equal(run.session.status, 'terminal'); assert.equal(run.session.outcome, 'captured');
  assert.equal(run.state.kills, 0); assert.equal(run.state.enemies[0].alive, true);
  assert(run.observed.wasRestrained); assert(run.observed.securedAt > 0);
  assert.deepEqual(run.observed.boardPhases, ['approach', 'hover', 'boarding', 'departure', 'complete']);
  assert(run.report.reserveCaptureReturnV2.gearSlots.find(slot => slot.gearId === 'netgun').charges <
    run.report.reserveCaptureReturnV2.gearSlots.find(slot => slot.gearId === 'netgun').maxCharges);
  assert.equal(api.reserveCaptureExpeditionSaveValidV2(clone(run.terminalSave)), true);
  assert.deepEqual(api.normalizeReserveCaptureExpeditionV2(clone(run.session), run.session.ownerCreatedAt), run.session);
  assert.deepEqual(run.terminalSave.missionProgress, run.before.missionProgress, 'the model quest and its rewards did not advance');
  assert.deepEqual(run.terminalSave.profile, run.before.profile);
  for (const command of run.commands) {
    if (command.type !== 'checkpoint' || !command.snapshot.checkpoint.reserveCaptureV2.secure) continue;
    const { state, scene } = reserveCaptureNativeStateV2(run.harness, run.startSave, run.startSave.reserveCaptureExpeditionV2);
    const decoded = run.harness.runtime.deserializeActiveHuntCheckpoint(command.snapshot, scene.level);
    assert(decoded, 'the actual secured checkpoint decodes');
    const restored = run.harness.runtime.restoreCheckpoint(state, decoded.checkpoint, 'resume');
    assert.notEqual(restored.enemies, state.enemies, 'the actual secured checkpoint restores without refusal');
    const restoredSnapshot = run.harness.runtime.serializeActiveHuntCheckpoint(
      run.harness.runtime.captureCheckpoint(restored, 'resume'), decoded.nextCheckpointIndex);
    assert.deepEqual(restoredSnapshot, command.snapshot, 'secured snapshot and checksum stay exact through a real reload at ' + command.elapsed);
  }
});

test('a marine-only shark is played in real water and the same body reaches its aquatic transport', () => {
  const harness = campaign(), run = playReserveCaptureV2(harness, RESERVE_CAPTURE_FIXTURE_V2.marine);
  const water = run.scene.level.terrain.waters[0];
  assert.equal(run.scene.level.world.biome, 'ocean'); assert.equal(run.session.config.origin, 'Terre · The Isles');
  assert(run.observed.aquaticPositions.length > 0);
  for (const point of run.observed.aquaticPositions) {
    assert(point.x >= water.x && point.x + point.width <= water.x + water.width, 'marine body stays inside its volume');
    assert(point.y + point.height > run.scene.level.world.floorY, 'the body swims below the waterline');
  }
  assert.equal(run.report.reserveCaptureDeliveryV2.profileDefinitionId, 'requin');
  assert.equal(run.report.reserveCaptureDeliveryV2.actorId, run.state.enemies[0].id);
});

test('a harmless flying eagle preserves flight, zero damage and native projected speed through capture', () => {
  const harness = campaign(), run = playReserveCaptureV2(harness, RESERVE_CAPTURE_FIXTURE_V2.flying);
  const profile = harness.catalogue.reserveCaptureDefinitionV2('isles-fauna-v1', 'aigle');
  assert.equal(run.state.enemies[0].damage, 0);
  assert.equal(run.state.enemies[0].moveSpeed, profile.sourcePhysical.speed * 60);
  assert(run.observed.flyingPositions.length > 0);
  for (const point of run.observed.flyingPositions) assert(point.y + point.height < run.scene.level.world.floorY - 50, 'flying body stays above ground');
  assert.equal(run.report.reserveCaptureDeliveryV2.profileDefinitionId, 'aigle');
});

test('raw terminal imports cannot discard native shape, source restraint or actual ship departure', () => {
  const run = played();
  for (const edit of [
    raw => { raw.snapshot = null; },
    raw => { delete raw.snapshot.nextCheckpointIndex; },
    raw => { raw.snapshot.nextCheckpointIndex = 1001; },
    raw => { delete raw.snapshot.checkpoint.player.x; },
    raw => { delete raw.snapshot.checkpoint.aiBrains; },
    raw => { delete raw.snapshot.checkpoint.player.weaponAmmo; },
    raw => { raw.snapshot.checkpoint.dropShip.phase = 'hover'; },
    raw => { raw.snapshot.checkpoint.reserveCaptureV2.net = null; },
    raw => { raw.snapshot.checkpoint.arsenal.slots.find(slot => slot.gearId === 'netgun').charges = 999; },
    raw => { raw.snapshot.checkpoint.enemies[0].id = 'a-different-body'; },
  ]) {
    const changed = clone(run.session); edit(changed);
    if (changed.snapshot) changed.snapshot.checksum = checksum(JSON.stringify(changed.snapshot.checkpoint));
    assert.equal(api.normalizeReserveCaptureExpeditionV2(changed, run.session.ownerCreatedAt), null);
    assert.equal(api.reserveCaptureExpeditionSaveValidV2({ ...run.terminalSave, reserveCaptureExpeditionV2: changed }), false);
    // Hover is a valid ongoing native checkpoint; only the terminal receipt
    // additionally requires the already saved physical departure.
    if (changed.snapshot && changed.snapshot.checkpoint.dropShip?.phase !== 'hover') assert.equal(run.harness.runtime.deserializeActiveHuntCheckpoint(changed.snapshot, run.scene.level), null,
      'campaign import and live native restoration share the same decoder');
  }
});

test('a durable source checkpoint cannot restore spent charges or replace the already secured witness', () => {
  const run = played(), before = run.preFinish, session = before.reserveCaptureExpeditionV2;
  const candidates = [
    rewrite(session.snapshot, snapshot => { snapshot.checkpoint.arsenal.slots.find(slot => slot.gearId === 'netgun').charges++; }),
    rewrite(session.snapshot, snapshot => { snapshot.checkpoint.reserveCaptureV2.secure.tick++; }),
    rewrite(session.snapshot, snapshot => { snapshot.checkpoint.reserveCaptureV2.net = null; }),
  ];
  for (const snapshot of candidates) assert.equal(api.runReserveCaptureExpeditionCommandV2(before,
    api.reserveCaptureCheckpointCommandV2(session, { snapshot, elapsed: session.elapsed })).ok, false);
  assert.equal(api.runReserveCaptureExpeditionCommandV2(before, { type: 'mystery', expectedRevision: session.revision, commandId: 'unknown-command' }).ok, false);
});

test('unchanged active or terminal session freezes the actual body, equipment, ownership and concurrent scenes', () => {
  const run = played();
  for (const saved of [run.preFinish, run.terminalSave]) {
    for (const edit of [
      next => { next.loadout.gearIds.reverse(); },
      next => { next.inventory.gearUpgrades.netgun = 2; },
      next => { next.appearance.skinId = next.appearance.skinId === 'ochre-mottle' ? 'ashen' : 'ochre-mottle'; },
      next => { next.settings.difficultyId = next.settings.difficultyId === 'elder' ? 'hunter' : 'elder'; },
      next => { next.customizationV146 = { ...(next.customizationV146 ?? {}), heavyWear: { chest: 3 } }; },
      next => { next.prostheticsV1 = { ...(next.prostheticsV1 ?? {}), mode: 'assisted' }; },
      next => { next.shipAcquisitionV89 = null; },
      next => { next.endgameV213 = { ...(next.endgameV213 ?? {}), capture: { active: true } }; },
      next => { next.reserveHuntV1 = { ...(next.reserveHuntV1 ?? {}), active: { phase: 'field' } }; },
      next => { next.planetArrival = { status: 'approach' }; },
      next => { next.buriedCradle = { status: 'active' }; },
      next => { next.buriedCradle = { status: 'suspended' }; },
      next => { next.mobilityV1 = { active: {} }; },
      next => { next.firstInterstellarV173 = nativeFirstFlight(next); },
      next => { next.lifePathsV1 = { active: {} }; },
      next => { next.apprenticeMentorshipV2 = { active: {} }; },
      next => { next.badBloodPredationV2 = { active: {} }; },
      next => { next.amengiCampaignV1 = nativeAmengiRun(next); },
    ]) {
      const next = clone(saved); edit(next);
      assert.equal(api.reserveCaptureExpeditionSuccessorV2(saved, next), false);
    }
    const settings = { ...saved, settings: { ...saved.settings, screenShake: !saved.settings.screenShake, reducedGore: !saved.settings.reducedGore } };
    assert.equal(api.reserveCaptureExpeditionSuccessorV2(saved, settings), true, 'presentation preferences remain independent');
  }
});

test('raw active/terminal imports retain their mounting prerequisites and cannot own another physical scene', () => {
  const run = played();
  const conflicts = [
    { reserveHuntV1: { active: {} } }, { reserveSurvey: { phase: 'field' } }, { gameReserveV66: { status: 'active' } },
    { endgameV213: { capture: {} } }, { endgameV213: { intrusion: {} } }, { endgameV213: { arena: {} } },
    { planetArrival: { status: 'descent' } }, { planetArrivalRun: {} }, { wolfCastle: { status: 'active' } },
    { clanShipDocking: { status: 'docked' } }, { spaceRoutesV159: { trip: {} } }, { spaceBoardingResumeV4: {} },
    { buriedCradle: { status: 'active' } }, { buriedCradle: { status: 'suspended' } }, { mobilityV1: { active: {} } },
    { firstInterstellarV173: nativeFirstFlight(run.before) },
    { lifePathsV1: { active: {} } }, { apprenticeMentorshipV2: { active: {} } },
    { badBloodPredationV2: { active: {} } }, { amengiCampaignV1: nativeAmengiRun(run.before) },
    { lifePathsV1: { retirement: {} } },
  ];
  for (const patch of conflicts) {
    assert.notEqual(api.reserveCaptureSceneConflictV2({ ...run.before, ...patch }), null);
    assert.equal(api.createReserveCaptureExpeditionV2({ ...run.before, ...patch },
      RESERVE_CAPTURE_FIXTURE_V2.source, RESERVE_CAPTURE_FIXTURE_V2.definitionId).ok, false);
    for (const saved of [run.preFinish, run.terminalSave])
      assert.equal(api.reserveCaptureExpeditionSaveValidV2({ ...saved, ...patch }), false);
  }
  const preparing = nativeFirstFlight(run.before); preparing.actions.pop();
  assert.equal(api.reserveCaptureSceneConflictV2({ ...run.before, buriedCradle: { status: 'reported' },
    mobilityV1: { active: null }, firstInterstellarV173: preparing,
    lifePathsV1: { active: null }, apprenticeMentorshipV2: { active: null }, badBloodPredationV2: { active: null },
    amengiCampaignV1: { activeRun: null } }), null, 'preparation, returned scenes and inactive life journals do not own the hunter');
  for (const saved of [run.preFinish, run.terminalSave]) {
    assert.equal(api.reserveCaptureExpeditionSaveValidV2({ ...saved, shipAcquisitionV89: null }), false,
      'an unlocked hull without the V161 receipt cannot remount the expedition');
    for (const edit of [
      session => { session.loadout = null; },
      session => { session.loadout.gearIds = ['not-an-owned-gear-definition', 'netgun']; },
      session => { session.config.sourceLocationId = 'no-physical-approach'; },
    ]) {
      const session = clone(saved.reserveCaptureExpeditionV2); edit(session);
      assert.equal(api.normalizeReserveCaptureExpeditionV2(session, saved.createdAt), null);
      assert.equal(api.reserveCaptureExpeditionSaveValidV2({ ...saved, reserveCaptureExpeditionV2: session }), false);
    }
  }
});

test('an empty native return closes its batch forever and the next real capture owns batch identity 2, sequence 1', () => {
  const harness = campaign();
  let session = sourceOnlyCommit(harness, { type: 'start', expectedRevision: 0, commandId: 'empty-native-start',
    profileSource: RESERVE_CAPTURE_FIXTURE_V2.source, profileDefinitionId: RESERVE_CAPTURE_FIXTURE_V2.definitionId });
  const { state, scene } = reserveCaptureNativeStateV2(harness, harness.game.save, session);
  const snapshot = harness.runtime.serializeActiveHuntCheckpoint(harness.runtime.captureCheckpoint(state, 'resume'), state.nextCheckpointIndex);
  session = sourceOnlyCommit(harness, api.reserveCaptureCheckpointCommandV2(session, { snapshot, elapsed: state.elapsed }));
  const result = harness.runtime.resultFor(state, scene.mission, harness.game.save.settings.difficultyId, 'abandoned');
  assert.equal(result.reserveCaptureDeliveryV2, undefined); assert.equal(result.reserveCaptureReturnV2.physicallyExtracted, false);
  session = sourceOnlyCommit(harness, api.reserveCaptureFinishCommandV2(session, result));
  const oldSettle = { type: 'settle', expectedRevision: session.revision, commandId: 'empty-native-settle' };
  sourceOnlyCommit(harness, oldSettle);
  assert.equal(harness.game.save.reserveCaptureIntakeV2.batches.hunt, 1);
  assert.equal(harness.game.save.reserveCaptureIntakeV2.issuedSequence, 0);
  const run = playReserveCaptureV2(harness); run.settle();
  const ledger = harness.game.save.reserveCaptureIntakeV2, receipt = ledger.pending[0];
  assert.equal(ledger.batches.hunt, 2); assert.equal(receipt.sequence, 1); assert.equal(receipt.sourceBatch, 2);
  assert.equal(receipt.captureId, 'capture:field:' + harness.game.save.createdAt + ':2');
  assert.equal(api.runReserveCaptureExpeditionCommandV2(harness.game.save, oldSettle).ok, false);
  harness.reserve({ type: 'admit-capture', captureId: receipt.captureId, expectedSourceRevision: ledger.revision });
  assert.equal(harness.domain.getReserveHuntView(harness.game.save).quote.stasisUsed, 1);
  assert.equal(harness.game.save.reserveCaptureIntakeV2.pending.length, 0);
});

test('settled imports must retain the latest batch head and its exact terminal receipt', () => {
  const harness = campaign(), run = playReserveCaptureV2(harness); run.settle();
  const settled = clone(harness.game.save), session = settled.reserveCaptureExpeditionV2;
  assert.equal(api.reserveCaptureExpeditionSaveValidV2(settled), true);
  assert.equal(api.reserveCaptureExpeditionSaveValidV2({ ...settled, reserveCaptureExpeditionV2: null }), false);
  const stale = clone(settled); stale.reserveCaptureIntakeV2.batches.hunt++;
  assert.equal(api.reserveCaptureExpeditionSaveValidV2(stale), false);
  const proofMismatch = clone(settled); proofMismatch.reserveCaptureIntakeV2.lastCommand.proof.terminalRevision++;
  assert.equal(api.reserveCaptureExpeditionSaveValidV2(proofMismatch), false);
  const returnMismatch = clone(settled); returnMismatch.reserveCaptureExpeditionV2.returnReportV2.tick++;
  assert.equal(api.reserveCaptureExpeditionSaveValidV2(returnMismatch), false);
  assert.equal(session.config.sourceBatch, settled.reserveCaptureIntakeV2.batches.hunt);
});

test('the native damage resolver consumes second wind and a failed dedicated return records only its real medical/wear consequences', () => {
  const harness = campaign();
  let session = sourceOnlyCommit(harness, { type: 'start', expectedRevision: 0, commandId: 'native-medical-start', profileSource: 'isles-fauna-v1', profileDefinitionId: 'rhinoceros' });
  const { state, scene, input } = reserveCaptureNativeStateV2(harness, harness.game.save, session);
  function checkpoint() {
    const snapshot = harness.runtime.serializeActiveHuntCheckpoint(harness.runtime.captureCheckpoint(state, 'resume'), state.nextCheckpointIndex);
    session = sourceOnlyCommit(harness, api.reserveCaptureCheckpointCommandV2(session, { snapshot, elapsed: state.elapsed }));
  }
  checkpoint();
  // Unit-level incoming strikes go through the actual damage handler, using
  // this quarry's native damage. No health/second-wind/medicomp field is edited.
  for (let hits = 0; hits < 100 && state.phase !== 'dead'; hits++) {
    harness.runtime.hurtPlayer(state, state.enemies[0].damage, scene.mission, state.enemies[0].x);
    for (let frame = 0; frame < 90 && state.phase !== 'dead'; frame++) harness.runtime.stepGame(state, scene.mission,
      session.loadout, harness.game.save.inventory, harness.game.save.appearance, harness.game.save.settings.difficultyId, input, 1 / 60, () => {});
    if (state.phase !== 'dead') checkpoint();
  }
  assert.equal(state.phase, 'dead'); assert.equal(state.player.health, 0); assert.equal(state.secondWindUsed, true);
  const before = clone(harness.game.save), report = harness.runtime.resultFor(state, scene.mission, before.settings.difficultyId, 'failed');
  assert.equal(report.reserveCaptureDeliveryV2, undefined);
  session = sourceOnlyCommit(harness, api.reserveCaptureFinishCommandV2(session, report));
  assert.equal(session.outcome, 'failed'); assert.equal(session.returnReportV2.health, 0);
  assert(harness.game.save.prostheticsV1.traumas.some(event => event.sessionId === session.config.sourceRunId && event.slot === 'torso'));
  assert.deepEqual(harness.game.save.missionProgress, before.missionProgress);
  assert.deepEqual(harness.game.save.profile, before.profile);
  const forged = clone(harness.game.save); forged.customizationV146 = before.customizationV146;
  if (report.reserveCaptureReturnV2.heavyPieces.length) assert.equal(api.reserveCaptureExpeditionSuccessorV2(before, forged), false);
});
