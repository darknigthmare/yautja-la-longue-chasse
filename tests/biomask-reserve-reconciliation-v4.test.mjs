import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import { source, harness, saves, runtime, masks, lifecycle, checksum, host, capture, checkpoint, drop, priorWear, captureWrapper } from './helpers/biomask-capture-host-v4.mjs';
import { reserveCaptureNativeStateV2 } from './helpers/reserve-capture-runtime-v2.mjs';

const api = source.load('app/game/systems/biomaskReserveReconciliationV4.ts');
const entry = source.load('app/game/systems/biomaskReserveEntryV3.ts');
function checksumSession(session) {
  session.snapshot.checksum = checksum(JSON.stringify(session.snapshot.checkpoint));
  session.lastCommand.checksum = session.snapshot.checksum;
}
function historical({ hasSnapshot = true, registryCondition = 37, ground = false } = {}) {
  const f = capture();
  if (ground) { drop(f); f.state.elapsed += 2; assert(f.h.actions.checkpointCaptureExpeditionV2(checkpoint(f.state))); }
  const raw = structuredClone(f.h.save), session = raw.reserveCaptureExpeditionV2;
  raw.biomaskCampaignV2 = priorWear(harness.game.save, registryCondition).biomaskCampaignV2;
  delete session.biomaskV3;
  if (hasSnapshot) { delete session.snapshot.checkpoint.biomaskFlightV2; checksumSession(session); }
  else {
    session.snapshot = null; session.elapsed = 0; session.revision = 1;
    session.lastCommand = { type: 'start', expectedRevision: 0, commandId: 'legacy-capture:unplayed' };
  }
  return raw;
}
function preview(h) { return api.previewReserveCaptureBiomaskReconciliationV4(h.save, h.save.appearance); }
function find(node, predicate) {
  if (!node || typeof node !== 'object') return null;
  if (predicate(node)) return node;
  for (const child of node.children ?? []) { const match = find(child, predicate); if (match) return match; }
  return null;
}
const wrapperKey = (() => {
  const file = 'app/game/GameClient.tsx', ast = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let expression;
  function visit(node) {
    if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(ast) === 'ReserveCaptureExpeditionRunV2') {
      const key = node.attributes.properties.find(prop => ts.isJsxAttribute(prop) && prop.name.getText(ast) === 'key');
      expression = key.initializer.expression.getText(ast);
    }
    ts.forEachChild(node, visit);
  }
  visit(ast); assert(expression);
  return new Function('captureExpeditionSessionV2', `return (${expression});`);
})();
function restored(h) {
  const f = reserveCaptureNativeStateV2(harness, h.save, h.save.reserveCaptureExpeditionV2);
  const snapshot = h.save.reserveCaptureExpeditionV2.snapshot;
  if (snapshot) {
    const decoded = runtime.deserializeActiveHuntCheckpoint(snapshot, f.scene.level); assert(decoded);
    f.state = runtime.restoreCheckpoint(f.state, decoded.checkpoint, 'resume');
  }
  return f;
}

for (const hasSnapshot of [false, true]) test(`explicit ${hasSnapshot ? 'snapshot100' : 'unplayed'} capture adoption keeps37 and mounts only after the actual durable owner confirms`, () => {
  const h = host(historical({ hasSnapshot })), original = structuredClone(h.save.reserveCaptureExpeditionV2);
  const originalBytes = h.values.get(h.key), before = JSON.stringify(h.save), writes = h.view.writes;
  const oldKey = wrapperKey(original), proposed = preview(h); assert(proposed.available, proposed.message);
  assert.equal(proposed.condition, 37);
  const first = captureWrapper(h); assert.notEqual(first.element.type, first.Canvas);
  const button = find(first.element, node => node.type === 'button' && node.props.className === 'alien-button'); assert(button);
  assert.equal(JSON.stringify(h.save), before); assert.equal(h.values.get(h.key), originalBytes); assert.equal(h.view.writes, writes);
  button.props.onClick();
  assert.equal(h.view.writes, writes + 1, h.view.captureFailure);
  const saved = h.reload(), session = saved.reserveCaptureExpeditionV2;
  assert.equal(session.revision, original.revision + 1);
  assert.equal(saved.biomaskCampaignV2.revision, JSON.parse(before).biomaskCampaignV2.revision + 1);
  assert.equal(saved.biomaskCampaignV2.pieces.length, 1); assert.equal(saved.biomaskCampaignV2.pieces[0].condition, 37);
  assert.equal(saved.biomaskCampaignV2.activeSortie.latest.sequence, 0);
  assert.deepEqual(session.biomaskReconciliationV4.sourceSnapshot, original.snapshot);
  assert.notEqual(wrapperKey(session), oldKey);
  const mounted = captureWrapper(h); assert.equal(mounted.element.type, mounted.Canvas);
  assert.deepEqual(mounted.element.props.resumeSnapshot, session.snapshot);
  const f = restored(h); assert.equal(f.state.player.biomaskV1.condition, 37);
  assert.equal(f.state.player.biomaskV1.maskId, proposed.command.maskId);
  assert.equal(h.actions.reconcileCaptureBiomaskV4(proposed.command), true);
  assert.equal(h.view.writes, writes + 1, 'repeating the accepted choice performs no second write or lease');
  const adoptionKey = wrapperKey(session);
  assert(h.actions.checkpointCaptureExpeditionV2(checkpoint(f.state)), h.view.captureFailure);
  assert.equal(wrapperKey(h.save.reserveCaptureExpeditionV2), adoptionKey, 'a normal checkpoint does not remount the living scene');
  assert.deepEqual(h.save.reserveCaptureExpeditionV2.biomaskReconciliationV4.sourceSnapshot, original.snapshot);
});

test('a stable ground mask keeps its exact coordinates and opaque native fields while the source archive remains immutable', () => {
  const raw = historical({ ground: true }), session = raw.reserveCaptureExpeditionV2;
  session.snapshot.checkpoint.legacyOpaqueNote = { version: 87, body: ['preserve', { untouched: true }] };
  session.snapshot.checkpoint.player.legacyOpaquePlayer = ['still here']; checksumSession(session);
  const h = host(raw), original = structuredClone(h.save.reserveCaptureExpeditionV2.snapshot), p = preview(h); assert(p.available);
  assert.equal(p.location, 'ground'); assert(h.actions.reconcileCaptureBiomaskV4(p.command), h.view.captureFailure);
  const updated = h.save.reserveCaptureExpeditionV2.snapshot;
  assert.deepEqual(updated.checkpoint.player.biomaskV1.ground, original.checkpoint.player.biomaskV1.ground);
  assert.equal(updated.checkpoint.player.biomaskV1.location, 'ground'); assert.equal(updated.checkpoint.player.maskOn, false);
  assert.equal(updated.checkpoint.player.biomaskV1.condition, 37);
  const unchanged = structuredClone(updated.checkpoint);
  unchanged.player.biomaskV1 = original.checkpoint.player.biomaskV1; unchanged.player.maskOn = original.checkpoint.player.maskOn;
  delete unchanged.biomaskFlightV2;
  assert.equal(JSON.stringify(unchanged), JSON.stringify(original.checkpoint), 'every other native/opaque field remains exact');
  assert.deepEqual(h.save.reserveCaptureExpeditionV2.biomaskReconciliationV4.sourceSnapshot, original);
  const f = restored(h); assert.equal(f.state.player.biomaskV1.location, 'ground');
  h.actions.finishCaptureExpeditionV2(runtime.resultFor(f.state, f.scene.mission, h.save.settings.difficultyId, 'abandoned'));
  assert.equal(h.save.reserveCaptureExpeditionV2.status, 'terminal', h.view.captureFailure);
  assert.equal(h.save.biomaskCampaignV2.pieces[0].disposition, 'lost'); assert.equal(h.save.biomaskCampaignV2.pieces[0].condition, 37);
  h.actions.settleCaptureExpeditionV2(); assert.equal(h.save.reserveCaptureExpeditionV2.status, 'settled', h.view.captureFailure);
  assert.deepEqual(h.reload().reserveCaptureExpeditionV2.biomaskReconciliationV4.sourceSnapshot, original);
});

test('a worn positive snapshot reconciled to zero uses the real V1 failure gesture and its recorded body position', () => {
  const h = host(historical({ registryCondition: 0 })), player = h.save.reserveCaptureExpeditionV2.snapshot.checkpoint.player;
  const expected = lifecycle.damageBiomaskV1(player.biomaskV1, { amount: player.biomaskV1.condition, hit: 'head' }, {
    x: player.x + player.width / 2, y: player.y + player.height, alive: true, grounded: player.grounded,
    dropPosition: { x: player.x + player.width / 2, y: player.y + player.height },
  }); assert(expected.accepted);
  const p = preview(h); assert(p.available, p.message); assert(p.forcedRemoval);
  assert(h.actions.reconcileCaptureBiomaskV4(p.command), h.view.captureFailure);
  const f = restored(h); assert.deepEqual(f.state.player.biomaskV1, expected.state); assert.equal(f.state.player.maskOn, false);
  assert.equal(f.state.player.biomaskV1.operation.elapsed, 0);
  assert.equal(f.state.paused, true, 'a resumed native checkpoint waits for the player');
  runtime.updateHunterBiomaskV1(f.state, f.input, 2);
  assert.equal(f.state.player.biomaskV1.operation.elapsed, 0, 'pause cannot advance the forced gesture');
  f.input.pressed.add('pause');
  const step = delta => runtime.stepGame(f.state, f.scene.mission, h.save.reserveCaptureExpeditionV2.loadout,
    h.save.inventory, h.save.reserveCaptureExpeditionV2.biomaskV3.appearance, h.save.settings.difficultyId, f.input,
    delta, () => assert.fail('removing a broken mask does not finish this expedition'));
  step(0); assert.equal(f.state.paused, false);
  for (let frame = 0; frame < 120; frame++) step(1 / 60);
  assert.equal(f.state.player.biomaskV1.location, 'ground'); assert.equal(f.state.player.biomaskV1.condition, 0);
});

test('an unplayed old departure reconciled to zero seeds the already broken shell as stowed', () => {
  const h = host(historical({ registryCondition: 0, hasSnapshot: false })), p = preview(h); assert(p.available);
  assert(h.actions.reconcileCaptureBiomaskV4(p.command), `${h.view.captureFailure} (${h.view.failure})`);
  const f = restored(h); assert.equal(f.state.player.biomaskV1.condition, 0); assert.equal(f.state.player.biomaskV1.location, 'stowed');
  assert.equal(f.state.player.maskOn, false); assert.equal(f.state.player.biomaskV1.operation, null);
});

for (const fault of ['quota', 'readback']) test(`real ${fault} failure keeps the original host blocked and retries the same adoption once`, () => {
  const h = host(historical()), p = preview(h), before = JSON.stringify(h.save), original = h.values.get(h.key), writes = h.view.writes;
  assert(p.available); h.device[fault === 'quota' ? 'fail' : 'uncertain'] = true;
  assert.equal(h.actions.reconcileCaptureBiomaskV4(p.command), false);
  assert.equal(JSON.stringify(h.save), before); assert(h.env.captureExpeditionCandidateRefV2.current);
  const blocked = captureWrapper(h); assert.notEqual(blocked.element.type, blocked.Canvas);
  h.actions.returnFromUnavailableCaptureV3(h.save.reserveCaptureExpeditionV2.config.sourceRunId);
  assert.equal(h.view.menuReturns, 0, 'an unconfirmed adoption cannot be discarded by navigation');
  if (fault === 'quota') assert.equal(h.values.get(h.key), original);
  h.device.fail = false; h.actions.retryCaptureExpeditionV2();
  assert.equal(h.env.captureExpeditionCandidateRefV2.current, null, h.view.captureFailure);
  assert.equal(h.view.writes, writes + 1); assert.equal(h.reload().biomaskCampaignV2.pieces[0].condition, 37);
  const mounted = captureWrapper(h); assert.equal(mounted.element.type, mounted.Canvas);
});

test('stale or foreign choices and writer-tampered source receipts are refused without changing the saved bytes', () => {
  const h = host(historical()), p = preview(h); assert(p.available);
  const before = h.values.get(h.key), writes = h.view.writes;
  for (const changed of [{ ownerCreatedAt: 'foreign' }, { runId: 'foreign-run' }, { maskId: 'feral' },
    { expectedRevision: p.command.expectedRevision + 1 }, { expectedLedgerRevision: p.command.expectedLedgerRevision + 1 },
    { expectedSnapshotChecksum: 'wrong' }, { expectedCondition: 100 }]) {
    assert.equal(h.actions.reconcileCaptureBiomaskV4({ ...p.command, ...changed }), false);
    assert.equal(h.values.get(h.key), before); assert.equal(h.view.writes, writes);
  }
  const prepared = harness.api.runReserveCaptureExpeditionCommandV2(h.save, p.command); assert(prepared.ok, prepared.message);
  const tampered = structuredClone({ ...h.save, ...prepared.update });
  tampered.reserveCaptureExpeditionV2.biomaskReconciliationV4.sourceSnapshot.checkpoint.player.health -= 1;
  const sourceSnapshot = tampered.reserveCaptureExpeditionV2.biomaskReconciliationV4.sourceSnapshot;
  sourceSnapshot.checksum = checksum(JSON.stringify(sourceSnapshot.checkpoint));
  tampered.reserveCaptureExpeditionV2.biomaskReconciliationV4.command.expectedSnapshotChecksum = sourceSnapshot.checksum;
  assert.equal(saves.writeSaveWithStatus(tampered, h.device, h.key).persisted, false);
  assert.equal(h.values.get(h.key), before); assert.equal(h.view.writes, writes);
});

for (const kind of ['lost', 'other identity', 'interrupted gesture', 'opaque mask', 'future registry', 'absent object']) test(`excluded ${kind} keeps the historical source unchanged`, () => {
  const raw = historical(), session = raw.reserveCaptureExpeditionV2, player = session.snapshot.checkpoint.player;
  if (kind === 'lost') {
    const state = raw.biomaskCampaignV2;
    const started = masks.startBiomaskSortieV2(state, { ownerCreatedAt: raw.createdAt, expectedRevision: state.revision,
      runId: 'earlier-mask-loss', missionId: 'jungle-vey', maskId: raw.appearance.biomaskId }); assert(started.ok);
    const context = { x: 100, y: 440, alive: true, grounded: true };
    const dropped = lifecycle.commandBiomaskV1(started.flight.seed, { type: 'drop' }, context); assert(dropped.accepted);
    const grounded = lifecycle.stepBiomaskV1(dropped.state, 2, context);
    const settled = masks.settleBiomaskSortieV2(started.state, masks.biomaskReturnFromRuntimeV2(started.flight, grounded.state, 1, 'abandoned'));
    assert(settled.ok); raw.biomaskCampaignV2 = settled.state;
  }
  if (kind === 'other identity') player.biomaskV1.maskId = 'feral';
  if (kind === 'interrupted gesture') {
    const operated = lifecycle.commandBiomaskV1(player.biomaskV1, { type: 'remove' }, { x: 100, y: 440, alive: true, grounded: true });
    assert(operated.accepted); player.biomaskV1 = operated.state;
  }
  if (kind === 'opaque mask') player.biomaskV1.unknownCalibration = { version: 7 };
  if (kind === 'future registry') raw.biomaskCampaignV2.version = 3;
  if (kind === 'absent object') { player.biomaskV1 = null; player.maskOn = false; }
  checksumSession(session);
  const before = JSON.stringify(raw), result = api.previewReserveCaptureBiomaskReconciliationV4(raw, raw.appearance);
  assert.equal(result.available, false); assert.equal(JSON.stringify(raw), before);
  if (kind === 'other identity') assert.match(entry.reserveCaptureBiomaskEntryIssueV3(raw, session, raw.appearance), /même pièce/);
});

test('oversized immutable-source preservation is refused before retaining a candidate or performing any write', () => {
  const raw = historical(), session = raw.reserveCaptureExpeditionV2;
  const maximum = saves.SAVE_MAX_SERIALIZED_BYTES;
  const baseBytes = Buffer.byteLength(JSON.stringify({ ...raw, reserveCaptureExpeditionV2: { ...session, snapshot: null } }));
  const targetBytes = Math.floor((maximum - baseBytes) / 2) + 600;
  session.snapshot.checkpoint.legacyOpaquePayload = [];
  while (Buffer.byteLength(JSON.stringify(session.snapshot)) < targetBytes) {
    const remaining = targetBytes - Buffer.byteLength(JSON.stringify(session.snapshot));
    session.snapshot.checkpoint.legacyOpaquePayload.push('x'.repeat(Math.min(16_000, Math.max(1, remaining - 3))));
  }
  checksumSession(session);
  assert(Buffer.byteLength(JSON.stringify(session.snapshot)) <= 512 * 1024);
  const h = host(raw), p = preview(h); assert(p.available, p.message);
  const before = h.values.get(h.key), writes = h.view.writes;
  assert.equal(h.actions.reconcileCaptureBiomaskV4(p.command), false);
  assert.match(h.view.captureFailure, /volumineuse/);
  assert.equal(h.env.captureExpeditionCandidateRefV2.current, null);
  assert.equal(h.view.writes, writes); assert.equal(h.values.get(h.key), before);
  h.actions.returnFromUnavailableCaptureV3(session.config.sourceRunId); assert.equal(h.view.menuReturns, 1);
});

test('corrupt and future adoption receipts remain protected at the real importer', () => {
  const h = host(historical()), p = preview(h); assert(p.available); assert(h.actions.reconcileCaptureBiomaskV4(p.command));
  for (const version of [null, 5]) {
    const raw = structuredClone(h.save);
    raw.reserveCaptureExpeditionV2.biomaskReconciliationV4.version = version;
    const before = JSON.stringify(raw), imported = saves.parseSaveImport(before);
    assert.equal(imported.save, null); assert.equal(imported.failure, version === 5 ? 'future-version' : 'invalid-save');
    assert.equal(imported.protectedBiomaskCampaignV2, true); assert.equal(JSON.stringify(raw), before);
  }
  assert.equal(h.reload().reserveCaptureExpeditionV2.biomaskReconciliationV4.version, 4);
});
