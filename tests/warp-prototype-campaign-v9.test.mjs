import assert from 'node:assert/strict';
import test from 'node:test';
import {
  warpPrototypeQaV9 as qa, prototypeSaveApiV9 as saves, prototypeWarpApiV9 as warp,
  prototypeDomainApiV9 as lead, prototypeCampaignApiV9 as campaign,
  prototypeReadyCampaignV9, prototypeStorageV9,
  prototypeRequestV9, prototypeSessionV9, playPrototypeToReportV9,
} from './helpers/warp-prototype-campaign-v9.mjs';

const clone = value => structuredClone(value);
const relevant = save => {
  const copy = clone(save); delete copy.updatedAt; delete copy.warpEpochsV165; return copy;
};
const stableWarp = state => {
  const copy = clone(state); delete copy.prototypeLeadV9; return copy;
};
let reportReady;
function readyToReport() {
  if (!reportReady) reportReady = clone(playPrototypeToReportV9(prototypeSessionV9()));
  return clone(reportReady);
}
function roundtrip(save) {
  const imported = saves.parseSaveImport(saves.exportSave(save));
  assert.ok(imported.save, imported.failure);
  assert.deepEqual(imported.save.warpEpochsV165, save.warpEpochsV165);
  return imported.save;
}

test('a genuinely importable appointment and ship start the enquiry without any Warp register', () => {
  const session = prototypeSessionV9();
  assert.equal(session.save.warpEpochsV165, undefined);
  assert.equal(session.context.blooded, true); assert.equal(session.context.adjutant, true);
  assert.equal(session.context.personalShip, true); assert.ok(session.context.hullInstanceId);
  assert.equal(session.context.blockedReason, undefined);
  const before = clone(session.save);
  session.act({ type: 'start' });
  assert.equal(session.record.revision, 1); assert.equal(session.record.position, 0);
  assert.equal(session.record.hullInstanceId, session.context.hullInstanceId);
  assert.deepEqual(stableWarp(session.save.warpEpochsV165), warp.createWarpEpochsV165(session.save.createdAt));
  assert.deepEqual(relevant(session.save), relevant(before));
  session.reload();
  assert.deepEqual(roundtrip(session.save).warpEpochsV165.prototypeLeadV9, session.record);
});

test('normalization and key order cannot block the first real command or mutate unrelated campaign facts', () => {
  const session = prototypeSessionV9(), before = clone(session.save);
  const { update, requested } = session.request({ type: 'start', expectedRevision: 0 });
  assert.ok(update.accepted, update.message);
  const reversed = Object.fromEntries(Object.entries(requested).reverse());
  reversed.warpEpochsV165 = Object.fromEntries(Object.entries(requested.warpEpochsV165).reverse());
  const normalized = saves.parseSaveImport(JSON.stringify(reversed)); assert.ok(normalized.save, normalized.failure);
  const stored = saves.writeSaveWithStatus(normalized.save, session.storage);
  assert.ok(stored.persisted, stored.failure);
  assert.equal(stored.save.warpEpochsV165.prototypeLeadV9.revision, 1);
  assert.deepEqual(relevant(stored.save), relevant(before));
});

test('every walked position and all three observations survive native writes, reload and export/import', () => {
  const session = prototypeSessionV9(), before = clone(session.save);
  session.act({ type: 'start' }); let walks = 0;
  for (const post of lead.WARP_PROTOTYPE_LEAD_POSTS_V9) {
    while (session.record.position < post.position) {
      session.act({ type: 'walk', direction: 1 }); walks += 1;
      const exact = clone(session.record); session.reload(); assert.deepEqual(session.record, exact);
    }
    session.act({ type: 'observe', postId: post.id });
    assert.equal(session.record.observations.at(-1), post.id); roundtrip(session.save);
  }
  while (session.record.position > 0) { session.act({ type: 'walk', direction: -1 }); walks += 1; }
  assert.equal(walks, 26); assert.equal(session.record.revision, 30);
  session.act({ type: 'report', conclusion: 'trace-prototype' });
  assert.equal(session.record.status, 'reported'); assert.equal(session.record.revision, 31);
  assert.equal(session.record.walked, walks); assert.deepEqual(relevant(session.save), relevant(before));
  assert.equal(session.save.warpEpochsV165.warpModuleInstalled, false);
  assert.equal(session.save.warpEpochsV165.warpQuestOutcome, 'non_commence');
  assert.equal(session.save.warpEpochsV165.activeWarpTripId, null);
  assert.deepEqual(roundtrip(session.save).warpEpochsV165.prototypeLeadV9, session.record);
});

for (const stage of ['start', 'report']) for (const fault of ['quota', 'readback']) {
  test(`${stage}: ${fault} retains the confirmed scene and reconciles the exact command without duplication`, () => {
    const session = prototypeSessionV9(stage === 'start' ? prototypeReadyCampaignV9() : readyToReport());
    const command = stage === 'start' ? { type: 'start', expectedRevision: 0 }
      : { type: 'report', conclusion: 'trace-prototype', expectedRevision: session.record.revision };
    const before = clone(session.save), bytes = session.bytes(), writes = session.primaryWrites().length;
    const proposal = session.request(command); assert.ok(proposal.update.accepted && proposal.update.changed, proposal.update.message);
    session.storage.faults[fault] = true;
    const attempted = saves.writeSaveWithStatus(proposal.requested, session.storage);
    assert.equal(attempted.persisted, false); assert.equal(attempted.failure, 'write-failed');
    assert.deepEqual(session.save, before, 'an unconfirmed result cannot replace the rendered campaign');
    if (fault === 'quota') assert.equal(session.bytes(), bytes);
    else {
      const disk = saves.parseSaveImport(session.bytes()); assert.ok(disk.save, disk.failure);
      assert.deepEqual(disk.save.warpEpochsV165.prototypeLeadV9, proposal.update.state.prototypeLeadV9);
      assert.deepEqual(relevant(disk.save), relevant(before));
    }
    session.storage.faults[fault] = false;
    const reconciled = saves.reconcileSaveWrite(attempted, before.createdAt, session.storage);
    assert.equal(reconciled.status, fault === 'quota' ? 'retry' : 'confirmed');
    if (reconciled.status === 'retry') {
      const retry = saves.writeSaveWithStatus(proposal.requested, session.storage); assert.ok(retry.persisted, retry.failure);
    }
    assert.equal(session.primaryWrites().length, writes + 1, 'one primary receipt, even after uncertain confirmation');
    session.reload(); assert.deepEqual(session.record, proposal.update.state.prototypeLeadV9);
    assert.deepEqual(relevant(session.save), relevant(before));
    const repeated = session.request(command);
    assert.equal(repeated.update.accepted, true);
    assert.equal(repeated.update.changed, false, 'repeat acknowledges the same command, never another step');
    assert.equal(session.primaryWrites().length, writes + 1); roundtrip(session.save);
  });
}

test('a failed attempt cannot be reconciled by another owner, another disk or an invented receipt', () => {
  const session = prototypeSessionV9(), proposal = session.request({ type: 'start', expectedRevision: 0 });
  session.storage.faults.readback = true;
  const attempted = saves.writeSaveWithStatus(proposal.requested, session.storage);
  assert.equal(attempted.failure, 'write-failed');
  const exact = session.bytes(), writes = session.primaryWrites().length;
  for (const [result, owner, storage] of [
    [attempted, '2026-01-01T00:00:00.000Z', session.storage],
    [attempted, session.save.createdAt, prototypeStorageV9()],
    [{ ...attempted }, session.save.createdAt, session.storage],
  ]) assert.equal(saves.reconcileSaveWrite(result, owner, storage).status, 'refused');
  assert.equal(session.bytes(), exact); assert.equal(session.primaryWrites().length, writes);
  assert.equal(saves.reconcileSaveWrite(attempted, session.save.createdAt, session.storage).status, 'confirmed');
});

test('out-of-range observation, stale revision and unsupported conclusions cannot produce a campaign write', () => {
  const session = prototypeSessionV9(); session.act({ type: 'start' }); let bytes = session.bytes();
  for (const command of [
    { type: 'observe', postId: 'signal', expectedRevision: 1 },
    { type: 'walk', direction: 1, expectedRevision: 0 },
    { type: 'report', conclusion: 'trace-prototype', expectedRevision: 1 },
  ]) {
    const result = session.request(command);
    assert.equal(result.update.accepted, false); assert.equal(result.requested, null); assert.equal(session.bytes(), bytes);
  }
  const ready = prototypeSessionV9(readyToReport()); bytes = ready.bytes();
  for (const conclusion of ['identity-confirmed', 'module-recovered']) {
    const result = ready.request({ type: 'report', conclusion, expectedRevision: ready.record.revision });
    assert.equal(result.update.accepted, false); assert.equal(ready.bytes(), bytes); assert.equal(ready.record.status, 'field');
  }
});

test('ordinary writes reject an old revision, a removed journal and an unplayed two-command jump', () => {
  const session = prototypeSessionV9(); session.act({ type: 'start' }); const old = clone(session.save);
  session.act({ type: 'walk', direction: 1 });
  const missingRecord = clone(session.save); delete missingRecord.warpEpochsV165.prototypeLeadV9;
  const missingWarp = clone(session.save); delete missingWarp.warpEpochsV165;
  const one = prototypeRequestV9(session.save, session.storage, { type: 'walk', direction: 1, expectedRevision: session.record.revision });
  const two = prototypeRequestV9(one.requested, session.storage,
    { type: 'walk', direction: 1, expectedRevision: one.update.state.prototypeLeadV9.revision });
  assert.ok(two.update.accepted, two.update.message);
  for (const requested of [old, missingRecord, missingWarp, two.requested]) {
    assert.ok(saves.parseSaveImport(JSON.stringify(requested)).save, 'valid archive shape, forbidden ordinary successor');
    const before = [...session.storage.values], result = saves.writeSaveWithStatus(requested, session.storage);
    assert.equal(result.persisted, false); assert.equal(result.failure, 'save-conflict');
    assert.deepEqual([...session.storage.values], before, 'primary and backup are protected');
    assert.deepEqual(result.save.warpEpochsV165, session.save.warpEpochsV165);
  }
});

test('wrong-owner, wrong-hull and impossible records fail actual import and cannot be written', () => {
  const session = prototypeSessionV9(); session.act({ type: 'start' });
  for (const mutate of [
    record => { record.ownerCreatedAt = '2026-01-01T00:00:00.000Z'; },
    record => { record.hullInstanceId = 'foreign-hull-instance'; },
    record => { record.position = 7; },
    record => { record.observations = ['relay']; },
  ]) {
    const requested = clone(session.save); mutate(requested.warpEpochsV165.prototypeLeadV9);
    const before = [...session.storage.values], parsed = saves.parseSaveImport(JSON.stringify(requested));
    assert.equal(parsed.save, null); assert.equal(parsed.failure, 'invalid-save');
    const result = saves.writeSaveWithStatus(requested, session.storage);
    assert.equal(result.persisted, false); assert.equal(result.failure, 'invalid-save');
    assert.deepEqual([...session.storage.values], before);
  }
});

test('a future prototype journal is protected rather than normalized away or replaced', () => {
  const session = prototypeSessionV9(); session.act({ type: 'start' });
  const future = clone(session.save); future.warpEpochsV165.prototypeLeadV9.version = 99;
  const parsed = saves.parseSaveImport(JSON.stringify(future));
  assert.equal(parsed.save, null); assert.equal(parsed.failure, 'future-version');
  const before = [...session.storage.values], imported = saves.importSaveWithStatus(JSON.stringify(future), session.storage);
  assert.equal(imported.persisted, false); assert.equal(imported.failure, 'future-version');
  assert.deepEqual([...session.storage.values], before);
  const storage = prototypeStorageV9(); storage.values.set(saves.SAVE_STORAGE_KEY, JSON.stringify(future));
  const raw = storage.values.get(saves.SAVE_STORAGE_KEY), blocked = saves.writeSaveWithStatus(session.save, storage);
  assert.equal(blocked.persisted, false); assert.equal(blocked.failure, 'protected-save');
  assert.equal(storage.values.get(saves.SAVE_STORAGE_KEY), raw);
});

test('a valid observation command cannot smuggle currency, honor, an equipment upgrade or a Warp branch change', () => {
  const session = prototypeSessionV9(); session.act({ type: 'start' });
  const proposal = session.request({ type: 'walk', direction: 1, expectedRevision: 1 });
  assert.ok(proposal.update.accepted, proposal.update.message);
  for (const [label, mutate] of [
    ['honor', save => { save.profile.honor += 1; }],
    ['clan marks', save => { save.profile.clanMarks += 1; }],
    ['weapon upgrade', save => {
      const weapon = save.inventory.unlockedWeaponIds[0];
      assert.equal(save.inventory.weaponUpgrades[weapon], 0);
      save.inventory.weaponUpgrades[weapon] = 1;
    }],
    ['branch', save => { save.warpEpochsV165.warpBranchId = 'W-01'; }],
  ]) {
    const requested = clone(proposal.requested); mutate(requested);
    assert.ok(saves.parseSaveImport(JSON.stringify(requested)).save, 'structurally valid collateral change');
    const before = [...session.storage.values], result = saves.writeSaveWithStatus(requested, session.storage);
    assert.equal(result.persisted, false, label); assert.equal(result.failure, 'save-conflict', label);
    assert.deepEqual([...session.storage.values], before);
  }
});

test('ordinary playtime/settings changes coexist with one command and unrelated writes preserve the journal', () => {
  const session = prototypeSessionV9(); session.act({ type: 'start' });
  const proposal = session.request({ type: 'walk', direction: 1, expectedRevision: 1 });
  proposal.requested.profile.playTimeSeconds += 12; proposal.requested.settings.masterVolume = 0.25;
  const stored = saves.writeSaveWithStatus(proposal.requested, session.storage);
  assert.ok(stored.persisted, stored.failure); session.reload();
  assert.equal(session.record.position, 1); assert.equal(session.save.settings.masterVolume, 0.25);
  const exact = clone(session.record);
  const unrelated = { ...session.save, profile: { ...session.save.profile, playTimeSeconds: session.save.profile.playTimeSeconds + 8 } };
  assert.ok(saves.writeSaveWithStatus(unrelated, session.storage).persisted);
  session.reload(); assert.deepEqual(session.record, exact);
});

test('explicit same-owner restore remains separate from an ordinary stale journal write', () => {
  const session = prototypeSessionV9(); session.act({ type: 'start' }); const archived = saves.exportSave(session.save);
  session.act({ type: 'walk', direction: 1 });
  const old = saves.parseSaveImport(archived); assert.ok(old.save, old.failure);
  assert.equal(saves.writeSaveWithStatus(old.save, session.storage).persisted, false);
  const restored = saves.importSaveWithStatus(archived, session.storage); assert.ok(restored.persisted, restored.failure);
  session.reload(); assert.equal(session.record.position, 0); assert.equal(session.record.revision, 1);
});

test('an empty supported Tantalus archive migrates in the same start write, without inventing a voyage or Echo-8', () => {
  const tantalus = qa.load('app/game/systems/tantalusV164.ts'), initial = prototypeReadyCampaignV9();
  initial.tantalusV164 = tantalus.createTantalusLedgerV164(initial.createdAt);
  const imported = saves.parseSaveImport(JSON.stringify(initial)); assert.ok(imported.save, imported.failure);
  const session = prototypeSessionV9(imported.save), proposal = session.request({ type: 'start', expectedRevision: 0 });
  assert.ok(proposal.update.accepted, proposal.update.message); assert.equal(proposal.requested.tantalusV164, null);
  const withLegacy = clone(proposal.requested); withLegacy.tantalusV164 = initial.tantalusV164;
  const before = session.bytes();
  assert.equal(saves.writeSaveWithStatus(withLegacy, session.storage).persisted, false,
    'the same migration cannot leave a second copy of the old archive');
  assert.equal(session.bytes(), before);
  session.act({ type: 'start' }); assert.equal(session.save.tantalusV164, null);
  assert.equal(session.save.warpEpochsV165.tripCount, 0);
  const visit = warp.branchVisitV165(session.save.warpEpochsV165, tantalus.TANTALUS_BRANCH_ID_V164);
  assert.equal(visit.visits, 0); assert.equal(visit.echo8, undefined); roundtrip(session.save);
});

test('a real active Tantalus trip blocks the enquiry; its real return and Echo-8 remain unchanged afterwards', () => {
  const tantalus = qa.load('app/game/systems/tantalusV164.ts');
  const session = prototypeSessionV9(prototypeReadyCampaignV9({ withWarp: true }));
  const apply = update => {
    assert.ok(update.accepted && update.changed, update.message);
    const written = saves.writeSaveWithStatus({ ...session.save, warpEpochsV165: update.state }, session.storage);
    assert.ok(written.persisted, written.failure); session.reload();
  };
  apply(warp.selectWarpBranchV165(session.save.warpEpochsV165, tantalus.TANTALUS_BRANCH_ID_V164));
  apply(warp.departWarpV165(session.save.warpEpochsV165, session.context));
  const active = clone(session.save), bytes = session.bytes();
  assert.ok(session.context.blockedReason);
  assert.equal(session.request({ type: 'start', expectedRevision: 0 }).update.accepted, false);
  assert.equal(session.bytes(), bytes);
  const forgedRecord = lead.actWarpPrototypeLeadV9(undefined, { ...session.context, blockedReason: undefined },
    { type: 'start', expectedRevision: 0 }); assert.ok(forgedRecord.accepted);
  const forged = { ...active, warpEpochsV165: { ...active.warpEpochsV165, prototypeLeadV9: forgedRecord.state } };
  assert.ok(saves.parseSaveImport(JSON.stringify(forged)).save, 'structurally possible archive, forbidden concurrent command');
  assert.equal(saves.writeSaveWithStatus(forged, session.storage).persisted, false); assert.equal(session.bytes(), bytes);
  apply(tantalus.chooseTantalusEcho8V167(session.save.warpEpochsV165, 'marque'));
  apply(warp.returnFromWarpV165(session.save.warpEpochsV165)); const returned = clone(session.save);
  assert.equal(session.context.blockedReason, undefined);
  session.act({ type: 'start' }); session.act({ type: 'walk', direction: 1 });
  assert.deepEqual(stableWarp(session.save.warpEpochsV165), returned.warpEpochsV165);
  assert.deepEqual(relevant(session.save), relevant(returned));
  const visit = warp.branchVisitV165(session.save.warpEpochsV165, tantalus.TANTALUS_BRANCH_ID_V164);
  assert.equal(visit.visits, 1); assert.equal(visit.echo8.choice, 'marque'); roundtrip(session.save);
});

test('a native active Amengi departure blocks both the projected command and a direct campaign write', () => {
  const amengi = qa.load('app/game/systems/amengiCampaignV1.ts');
  const base = prototypeReadyCampaignV9(), mission = 'AME-P-M01';
  const runId = amengi.amengiNextRunIdV1(base.amengiCampaignV1, base.createdAt, mission);
  const active = amengi.beginAmengiMissionV1(base.amengiCampaignV1, base.createdAt, mission, runId, base.updatedAt,
    { origin: 'homeworld', hubLocation: 'homeworld', coastReturn: 'homeworld', stationReturn: 'homeworld' });
  assert.ok(active?.activeRun, 'the native departure reducer produces a real active mission');
  const admitted = saves.parseSaveImport(JSON.stringify({ ...base, amengiCampaignV1: active }));
  assert.ok(admitted.save, admitted.failure);
  const session = prototypeSessionV9(admitted.save), before = [...session.storage.values];
  const command = { type: 'start', expectedRevision: 0 };
  assert.equal(session.request(command).update.accepted, false, 'the Observatory cannot run during the departure');
  assert.ok(session.context.blockedReason);
  const bypass = lead.actWarpPrototypeLeadV9(undefined, { ...session.context, blockedReason: undefined }, command);
  assert.ok(bypass.accepted);
  const requested = { ...session.save, warpEpochsV165: {
    ...warp.createWarpEpochsV165(session.save.createdAt), prototypeLeadV9: bypass.state,
  } };
  assert.ok(saves.parseSaveImport(JSON.stringify(requested)).save, 'valid shape still needs the campaign activity gate');
  const refused = saves.writeSaveWithStatus(requested, session.storage);
  assert.equal(refused.persisted, false); assert.equal(refused.failure, 'save-conflict');
  assert.deepEqual([...session.storage.values], before);
  assert.deepEqual(session.save.amengiCampaignV1, active);
});

test('projection only: Reserve activities block until their owning archive or settlement is finished', () => {
  const session = prototypeSessionV9();
  const ship = qa.load('app/game/systems/mainMenuModesV81.ts').mainMenuShipContextV81(session.save, session.storage);
  // Deliberately partial projection samples. They are never imported, written
  // or described as a played Elite Reserve campaign. The native Amengi test
  // above separately covers a real, importable concurrent activity and writer.
  const samples = [
    ['reserve hunt', { reserveHuntV1: { active: { phase: 'hunt' } } }, true],
    ['reserve awaiting archive', { reserveHuntV1: { active: { phase: 'returned' } } }, true],
    ['reserve archived', { reserveHuntV1: { active: null } }, false],
    ['capture active', { reserveCaptureExpeditionV2: { status: 'active' } }, true],
    ['capture awaiting settlement', { reserveCaptureExpeditionV2: { status: 'terminal' } }, true],
    ['capture settled', { reserveCaptureExpeditionV2: { status: 'settled' } }, false],
  ];
  for (const [label, fields, blocked] of samples) {
    const sample = { ...session.save, ...fields }, before = JSON.stringify(sample);
    assert.equal(Boolean(campaign.warpPrototypeLeadContextV9(sample, ship).blockedReason), blocked, label);
    assert.equal(JSON.stringify(sample), before, 'inspection remains read-only');
  }
});
