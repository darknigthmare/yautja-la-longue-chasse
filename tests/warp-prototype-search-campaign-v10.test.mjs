import assert from 'node:assert/strict';
import test from 'node:test';
import {
  prototypeSearchQaV10 as qa, prototypeSearchSaveApiV10 as saves,
  prototypeSearchWarpApiV10 as warp,
  prototypeSearchDomainApiV10 as search, prototypeSearchCampaignApiV10 as campaign,
  prototypeSearchStorageV10, prototypeSearchReadyCampaignV10,
  prototypeSearchContextV10, prototypeSearchRequestV10, prototypeSearchSessionV10,
  flyPrototypeSearchUntilV10, playPrototypeSearchToReportV10, playFirstInterstellarTravelV10,
} from './helpers/warp-prototype-search-campaign-v10.mjs';
import {
  prototypeReadyCampaignV9, prototypeRequestV9,
  prototypeSessionV9, playPrototypeToReportV9,
} from './helpers/warp-prototype-campaign-v9.mjs';

const clone = value => structuredClone(value);
const unrelatedFacts = save => {
  const copy = clone(save); delete copy.updatedAt;
  if (copy.warpEpochsV165) delete copy.warpEpochsV165.prototypeSearchV10;
  return copy;
};
const beforeReport = new Map();
function returnedSearch(intent = 'council') {
  if (!beforeReport.has(intent)) {
    const session = prototypeSearchSessionV10();
    playPrototypeSearchToReportV10(session, intent);
    beforeReport.set(intent, { save: clone(session.save), commands: clone(session.playedCommands) });
  }
  return clone(beforeReport.get(intent));
}
function assertRefusedWithoutWrite(session, requested, label) {
  const before = [...session.storage.values], count = session.primaryWrites().length;
  const result = saves.writeSaveWithStatus(requested, session.storage);
  assert.equal(result.persisted, false, label);
  assert.ok(['save-conflict', 'invalid-save', 'protected-save'].includes(result.failure), `${label}: ${result.failure}`);
  assert.deepEqual([...session.storage.values], before, label);
  assert.equal(session.primaryWrites().length, count, label);
  return result;
}
const nativeDetentionActions = [
  { type: 'choose-origin', choice: 'investigator' },
  { type: 'transmit-evidence', evidenceId: 'forged-signature', jurisdictionId: 'homeworld' },
  { type: 'identify', source: 'transponder', jurisdictionId: 'homeworld' },
  { type: 'request-control', jurisdictionId: 'homeworld' },
  { type: 'answer-control', response: 'surrender' },
];
function playNativeJustice(session, actions) {
  const justice = qa.load('app/game/systems/justice.ts');
  for (const action of actions) {
    const update = justice.applyJusticeAction(session.save.justice, action);
    assert.ok(update.ok && update.changed, `${JSON.stringify(action)}: ${update.message}`);
    const stored = session.persist({ ...session.save, justice: update.progress });
    assert.ok(stored.persisted, `${JSON.stringify(action)}: ${stored.failure}`);
    assert.ok(saves.parseSaveImport(JSON.stringify(session.save)).save, JSON.stringify(action));
  }
}

test('a played OR-7 report and the native Oseris register admit one search without an installed Warp module', () => {
  const base = prototypeSearchReadyCampaignV10(), session = prototypeSearchSessionV10(base);
  assert.equal(base.warpEpochsV165.warpModuleInstalled, false);
  assert.equal(base.warpEpochsV165.prototypeLeadV9.status, 'reported');
  assert.equal(base.warpEpochsV165.prototypeSearchV10, undefined);
  assert.equal(session.context.currentSystemId, 'system-oseris');
  assert.equal(session.context.shipAvailable, true); assert.equal(session.context.blockedReason, undefined);
  session.act({ type: 'start', intent: 'council' });
  assert.equal(session.record.revision, 1);
  assert.equal(session.record.ownerCreatedAt, base.createdAt);
  assert.equal(session.record.hullInstanceId, base.warpEpochsV165.prototypeLeadV9.hullInstanceId);
  assert.equal(session.record.sourceLeadRevision, base.warpEpochsV165.prototypeLeadV9.revision);
  assert.ok(session.record.sourceLeadFingerprint);
  assert.equal(campaign.activeWarpPrototypeSearchV10(session.save), true);
  assert.deepEqual(unrelatedFacts(session.save), unrelatedFacts(base));
  session.reload(); session.roundtrip();
});

test('normalization and object key order preserve the exact first search command', () => {
  const session = prototypeSearchSessionV10();
  const request = session.request({ type: 'start', intent: 'independent' });
  assert.ok(request.update.accepted, request.update.message);
  const reversed = Object.fromEntries(Object.entries(request.requested).reverse());
  reversed.warpEpochsV165 = Object.fromEntries(Object.entries(reversed.warpEpochsV165).reverse());
  reversed.warpEpochsV165.prototypeSearchV10 = Object.fromEntries(Object.entries(reversed.warpEpochsV165.prototypeSearchV10).reverse());
  const stored = session.persist(reversed);
  assert.ok(stored.persisted, stored.failure);
  assert.equal(session.view.phase, 'searching');
  assert.equal(session.record.intent, 'independent');
  session.roundtrip();
});

for (const intent of ['council', 'independent']) {
  test(`${intent}: native flight, observations, stable approach and physical return survive real writes and imports`, context => {
    const base = prototypeSearchReadyCampaignV10(), returned = returnedSearch(intent);
    const session = prototypeSearchSessionV10(returned.save);
    assert.equal(session.view.approachHeld, true);
    assert.equal(session.view.sourceSampleCount, intent === 'council' ? 2 : 3);
    assert.equal(session.view.holdTicks, session.view.holdRequired);
    assert.equal(session.view.canReport, true);
    assert.equal(campaign.activeWarpPrototypeSearchV10(session.save), true, 'physical presence remains owned until report');
    session.act({ type: 'report' });
    assert.equal(session.view.phase, 'reported'); assert.equal(session.view.outcome, 'complete');
    assert.equal(campaign.activeWarpPrototypeSearchV10(session.save), false);
    assert.deepEqual(unrelatedFacts(session.save), unrelatedFacts(base));
    assert.deepEqual(session.save.spaceRoutesV159, base.spaceRoutesV159, 'local flight creates no route arrival or calendar advance');
    session.reload(); session.roundtrip();
    assert.equal(session.request({ type: 'start', intent }).update.accepted, false, 'complete search cannot restart');
    context.diagnostic(`${returned.commands.length + 1} native campaign commands including the final report`);
  });
}

test('withdrawal requires a physical return and report; it releases the campaign and preserves a restartable trail', () => {
  const session = prototypeSearchSessionV10(), base = clone(session.save);
  session.act({ type: 'start', intent: 'council' });
  session.act({ type: 'plot', target: 'echo' });
  flyPrototypeSearchUntilV10(session, view => view.canInspectEcho, 'a real position away from the base');
  assert.equal(session.view.atBase, false);
  assert.equal(session.request({ type: 'report' }).update.accepted, false);
  session.act({ type: 'return' });
  assert.equal(campaign.activeWarpPrototypeSearchV10(session.save), true);
  assert.equal(session.request({ type: 'report' }).update.accepted, false);
  flyPrototypeSearchUntilV10(session, view => view.canReport, 'the withdrawal return');
  session.act({ type: 'report' });
  assert.equal(session.view.outcome, 'withdrawn');
  assert.equal(campaign.activeWarpPrototypeSearchV10(session.save), false);
  assert.deepEqual(unrelatedFacts(session.save), unrelatedFacts(base));
  const reported = clone(session.save), revision = session.record.revision;
  session.act({ type: 'start', intent: 'independent' });
  assert.equal(session.record.revision, revision + 1);
  assert.equal(session.view.phase, 'searching');
  const released = prototypeSearchSessionV10(reported), life = qa.load('app/game/systems/lifePathsV1.ts');
  const career = life.actLifePathV1(released.save, { type: 'start', missionId: 'AD-01', expectedRevision: 0 }, released.save.updatedAt);
  assert.ok(career.ok, career.message);
  const stored = released.persist({ ...released.save, lifePathsV1: career.state });
  assert.ok(stored.persisted, stored.failure);
  assert.ok(released.save.lifePathsV1.active);
});

for (const boundary of ['start', 'report']) for (const fault of ['quota', 'readback']) {
  test(`${boundary}: ${fault} retains the confirmed state and reconciles one exact native command`, () => {
    const session = prototypeSearchSessionV10(boundary === 'start' ? prototypeSearchReadyCampaignV10() : returnedSearch().save);
    const command = boundary === 'start' ? { type: 'start', intent: 'council' } : { type: 'report' };
    const previous = clone(session.save), bytes = session.bytes(), count = session.primaryWrites().length;
    const request = session.request(command);
    assert.ok(request.update.accepted && request.update.changed, request.update.message);
    session.storage.faults[fault] = true;
    const attempted = saves.writeSaveWithStatus(request.requested, session.storage);
    assert.equal(attempted.persisted, false); assert.equal(attempted.failure, 'write-failed');
    assert.deepEqual(session.save, previous, 'the visible/session state is the last confirmed save');
    if (fault === 'quota') assert.equal(session.bytes(), bytes);
    else assert.deepEqual(JSON.parse(session.bytes()).warpEpochsV165.prototypeSearchV10, request.update.state.prototypeSearchV10);
    session.storage.faults[fault] = false;
    const reconciled = saves.reconcileSaveWrite(attempted, previous.createdAt, session.storage);
    assert.equal(reconciled.status, fault === 'quota' ? 'retry' : 'confirmed');
    if (reconciled.status === 'retry') {
      const retried = saves.writeSaveWithStatus(request.requested, session.storage);
      assert.ok(retried.persisted, retried.failure);
    }
    session.reload(); session.roundtrip();
    assert.deepEqual(session.record, request.update.state.prototypeSearchV10);
    assert.equal(session.primaryWrites().length, count + 1, 'one primary write reaches disk');
    const duplicate = session.request({ ...command, expectedRevision: (previous.warpEpochsV165.prototypeSearchV10?.revision ?? 0) });
    assert.ok(duplicate.update.accepted); assert.equal(duplicate.update.changed, false);
  });
}

test('a readback attempt cannot reconcile through a copied receipt, another owner or another storage object', () => {
  const session = prototypeSearchSessionV10(), request = session.request({ type: 'start', intent: 'council' });
  session.storage.faults.readback = true;
  const attempt = saves.writeSaveWithStatus(request.requested, session.storage);
  assert.equal(attempt.persisted, false);
  const otherDisk = prototypeSearchStorageV10();
  for (const [key, value] of session.storage.values) otherDisk.values.set(key, value);
  for (const [candidate, owner, storage] of [
    [clone(attempt), session.save.createdAt, session.storage],
    [attempt, '2001-01-01T00:00:00.000Z', session.storage],
    [attempt, session.save.createdAt, otherDisk],
  ]) assert.equal(saves.reconcileSaveWrite(candidate, owner, storage).status, 'refused');
  assert.equal(saves.reconcileSaveWrite(attempt, session.save.createdAt, session.storage).status, 'confirmed');
  session.reload(); assert.equal(session.record.revision, 1);
});

test('ordinary writes reject an older search, deletion and a two-command jump', () => {
  const session = prototypeSearchSessionV10(); session.act({ type: 'start', intent: 'council' });
  const older = clone(session.save);
  session.act({ type: 'plot', target: 'echo' });
  assertRefusedWithoutWrite(session, older, 'old revision');
  const erased = clone(session.save); delete erased.warpEpochsV165.prototypeSearchV10;
  assertRefusedWithoutWrite(session, erased, 'deleted search');
  const first = session.request({ type: 'fly', x: 0, y: 0, ticks: 1 });
  assert.ok(first.update.accepted && first.update.changed);
  const second = prototypeSearchRequestV10(first.requested, session.storage,
    { type: 'fly', x: 0, y: 0, ticks: 1, expectedRevision: first.update.state.prototypeSearchV10.revision });
  assert.ok(second.update.accepted && second.update.changed);
  assertRefusedWithoutWrite(session, second.requested, 'two-command jump');
});

test('actual import rejects foreign owner or hull, changed source revision or fingerprint, and an absent or unreported OR-7 source', () => {
  const session = prototypeSearchSessionV10(); session.act({ type: 'start', intent: 'council' });
  const partialLead = playPrototypeToReportV9(prototypeSessionV9()).warpEpochsV165.prototypeLeadV9;
  const changes = [
    ['owner', save => { save.warpEpochsV165.prototypeSearchV10.ownerCreatedAt = '2001-01-01T00:00:00.000Z'; }],
    ['hull', save => { save.warpEpochsV165.prototypeSearchV10.hullInstanceId += '-other'; }],
    ['source revision', save => { save.warpEpochsV165.prototypeSearchV10.sourceLeadRevision += 1; }],
    ['source fingerprint', save => { save.warpEpochsV165.prototypeSearchV10.sourceLeadFingerprint += '-other'; }],
    ['absent OR-7', save => { delete save.warpEpochsV165.prototypeLeadV9; }],
    ['unreported OR-7', save => { save.warpEpochsV165.prototypeLeadV9 = clone(partialLead); }],
    ['invented position', save => { save.warpEpochsV165.prototypeSearchV10.flight.position.x += 1; }],
  ];
  for (const [label, mutate] of changes) {
    const candidate = clone(session.save); mutate(candidate);
    const imported = saves.parseSaveImport(JSON.stringify(candidate));
    assert.equal(imported.save, null, label); assert.equal(imported.failure, 'invalid-save', label);
    assertRefusedWithoutWrite(session, candidate, label);
  }
});

test('old saves stay absent, future searches stay protected, and explicit restoration remains separate from a stale write', () => {
  const original = prototypeSearchReadyCampaignV10(), session = prototypeSearchSessionV10(original);
  assert.equal(saves.parseSaveImport(saves.exportSave(original)).save.warpEpochsV165.prototypeSearchV10, undefined);
  session.act({ type: 'start', intent: 'council' });
  assertRefusedWithoutWrite(session, original, 'ordinary old save');
  const future = clone(session.save); future.warpEpochsV165.prototypeSearchV10.version += 1;
  assert.equal(saves.parseSaveImport(JSON.stringify(future)).failure, 'future-version');
  const futureDisk = prototypeSearchStorageV10(), raw = JSON.stringify(future);
  futureDisk.values.set(saves.SAVE_STORAGE_KEY, raw);
  const loaded = saves.loadSaveWithStatus(futureDisk);
  assert.equal(loaded.loaded, false); assert.equal(loaded.failure, 'future-version');
  const refused = saves.writeSaveWithStatus(original, futureDisk);
  assert.equal(refused.persisted, false); assert.equal(refused.failure, 'protected-save');
  assert.equal(futureDisk.values.get(saves.SAVE_STORAGE_KEY), raw);
  const restored = saves.importSaveWithStatus(saves.exportSave(original), session.storage);
  assert.ok(restored.persisted, restored.failure);
  assert.equal(restored.save.warpEpochsV165.prototypeSearchV10, undefined);
});

test('a valid search command cannot carry honor, marks, equipment or unrelated campaign changes', () => {
  const session = prototypeSearchSessionV10(), request = session.request({ type: 'start', intent: 'council' });
  assert.ok(request.update.accepted);
  const mutations = [
    ['honor', save => { save.profile.honor += 1; }],
    ['clan marks', save => { save.profile.clanMarks += 1; }],
    ['name', save => { save.profile.hunterName += ' forged'; }],
    ['equipment', save => { const weapon = save.inventory.unlockedWeaponIds[0];
      assert.ok(weapon); save.inventory.weaponUpgrades[weapon] = (save.inventory.weaponUpgrades[weapon] ?? 0) + 1; }],
  ];
  for (const [label, mutate] of mutations) {
    const candidate = clone(request.requested); mutate(candidate);
    assert.ok(saves.parseSaveImport(JSON.stringify(candidate)).save, `${label}: meaningful importable collateral mutation`);
    assertRefusedWithoutWrite(session, candidate, label);
  }
});

test('active search blocks unrelated gameplay writes while permitting settings and playtime', () => {
  const session = prototypeSearchSessionV10(); session.act({ type: 'start', intent: 'council' });
  const journal = clone(session.record);
  const settings = { ...session.save, settings: { ...session.save.settings, masterVolume: .25 },
    profile: { ...session.save.profile, playTimeSeconds: session.save.profile.playTimeSeconds + 7 } };
  const stored = session.persist(settings);
  assert.ok(stored.persisted, stored.failure); assert.deepEqual(session.record, journal);
  assertRefusedWithoutWrite(session, { ...session.save, profile: { ...session.save.profile, hunterName: 'Concurrent hunt' } }, 'unrelated gameplay');
  session.act({ type: 'plot', target: 'echo' });
  assert.equal(session.save.settings.masterVolume, .25);
  assert.equal(session.save.profile.playTimeSeconds, settings.profile.playTimeSeconds);
});

test('the native Adjutant career operation excludes Saal in both directions and cannot coexist through import', () => {
  const life = qa.load('app/game/systems/lifePathsV1.ts'), base = prototypeSearchReadyCampaignV10();
  const career = life.actLifePathV1(base, { type: 'start', missionId: 'AD-01', expectedRevision: 0 }, base.updatedAt);
  assert.ok(career.ok, career.message); assert.ok(career.state.active);
  const free = prototypeSearchSessionV10(base);
  const legitimateSearch = free.request({ type: 'start', intent: 'council' });
  assert.ok(legitimateSearch.update.accepted);
  const careerWrite = free.persist({ ...free.save, lifePathsV1: career.state });
  assert.ok(careerWrite.persisted, careerWrite.failure);
  assert.equal(free.request({ type: 'start', intent: 'council' }).update.accepted, false);
  const combined = { ...free.save, warpEpochsV165: legitimateSearch.update.state };
  assert.equal(saves.parseSaveImport(JSON.stringify(combined)).save, null);
  assertRefusedWithoutWrite(free, combined, 'search while AD-01 owns the campaign');
  const searchFirst = prototypeSearchSessionV10(base); searchFirst.act({ type: 'start', intent: 'council' });
  assertRefusedWithoutWrite(searchFirst, { ...searchFirst.save, lifePathsV1: career.state }, 'AD-01 during search');
  const active = clone(searchFirst.save); active.lifePathsV1 = career.state;
  assert.equal(saves.parseSaveImport(JSON.stringify(active)).save, null, 'an explicit import does not legitimize simultaneous outings');
});

test('missing location, a real route in flight and its real foreign-system arrival all refuse departure', () => {
  const routes = qa.load('app/game/systems/spaceRoutesV159.ts'), original = prototypeSearchReadyCampaignV10();
  const noLocation = clone(original); delete noLocation.spaceRoutesV159;
  assert.ok(saves.parseSaveImport(JSON.stringify(noLocation)).save);
  const absent = prototypeSearchSessionV10(noLocation);
  assert.equal(absent.context.currentSystemId, null);
  assert.equal(absent.request({ type: 'start', intent: 'council' }).update.accepted, false);
  const session = prototypeSearchSessionV10(original), route = routes.spaceRoutesFromV159('system-oseris')[0];
  assert.ok(route);
  const order = command => {
    const result = routes.actSpaceRoutesV159(session.save.spaceRoutesV159, command,
      { ownerCreatedAt: session.save.createdAt, ship: routes.spacePersonalShipV159(session.save) });
    assert.ok(result.accepted && result.changed, result.message);
    const stored = session.persist({ ...session.save, spaceRoutesV159: result.state });
    assert.ok(stored.persisted, stored.failure);
  };
  order({ kind: 'engage', routeId: route.id });
  assert.ok(session.save.spaceRoutesV159.trip);
  assert.equal(session.request({ type: 'start', intent: 'council' }).update.accepted, false);
  for (let step = 0; session.save.spaceRoutesV159.trip && step < 80; step++)
    order(routes.pendingSpaceIncidentV159(session.save.spaceRoutesV159) ? { kind: 'choose', option: 0 } : { kind: 'advance' });
  assert.equal(session.save.spaceRoutesV159.trip, null, 'native route reaches its destination');
  assert.notEqual(session.save.spaceRoutesV159.currentSystemId, 'system-oseris');
  assert.equal(session.save.spaceRoutesV159.arrivals.length, original.spaceRoutesV159.arrivals.length + 1);
  assert.equal(session.request({ type: 'start', intent: 'council' }).update.accepted, false);
  session.roundtrip();
});

test('an active search rejects the real V159 departure that its unchanged route register would otherwise permit', () => {
  const routes = qa.load('app/game/systems/spaceRoutesV159.ts'), session = prototypeSearchSessionV10();
  session.act({ type: 'start', intent: 'council' });
  const route = routes.spaceRoutesFromV159('system-oseris')[0];
  const departure = routes.actSpaceRoutesV159(session.save.spaceRoutesV159, { kind: 'engage', routeId: route.id },
    { ownerCreatedAt: session.save.createdAt, ship: routes.spacePersonalShipV159(session.save) });
  assert.ok(departure.accepted && departure.changed, departure.message);
  assertRefusedWithoutWrite(session, { ...session.save, spaceRoutesV159: departure.state }, 'real route during physical search');
});

test('native V173 travel blocks both the V9 observation start and the V10 physical departure', () => {
  const beforeLead = prototypeReadyCampaignV9(), v9 = playFirstInterstellarTravelV10(beforeLead);
  const requestedV9 = prototypeRequestV9(v9.save, v9.storage, { type: 'start', expectedRevision: 0 });
  assert.equal(requestedV9.update.accepted, false);
  const permittedV9 = prototypeRequestV9(beforeLead, prototypeSearchStorageV10(), { type: 'start', expectedRevision: 0 });
  assert.ok(permittedV9.update.accepted);
  const beforeBytes = [...v9.storage.values];
  const direct = saves.writeSaveWithStatus({ ...v9.save, warpEpochsV165: permittedV9.update.state }, v9.storage);
  assert.equal(direct.persisted, false); assert.deepEqual([...v9.storage.values], beforeBytes);
  const ready = prototypeSearchReadyCampaignV10(), v10 = playFirstInterstellarTravelV10(ready);
  assert.equal(prototypeSearchRequestV10(v10.save, v10.storage,
    { type: 'start', intent: 'council', expectedRevision: 0 }).update.accepted, false);
  const allowed = prototypeSearchRequestV10(ready, prototypeSearchStorageV10(),
    { type: 'start', intent: 'council', expectedRevision: 0 });
  assert.ok(allowed.update.accepted);
  const blocked = saves.writeSaveWithStatus({ ...v10.save, warpEpochsV165: allowed.update.state }, v10.storage);
  assert.equal(blocked.persisted, false);
  assert.ok(prototypeSearchContextV10(v10.save, v10.storage).blockedReason);
});

test('with the same valid source, an early observation, stale revision or oversized flight cannot write a proof', () => {
  const session = prototypeSearchSessionV10(); session.act({ type: 'start', intent: 'council' });
  const bytes = session.bytes();
  for (const command of [
    { type: 'inspect-echo' }, { type: 'recover-beacon' }, { type: 'sample-source' },
    { type: 'hold-approach' }, { type: 'report' },
    { type: 'plot', target: 'echo', expectedRevision: 0 },
    { type: 'fly', x: 0, y: 0, ticks: 5 },
    { type: 'fly', x: 1000, y: 0, ticks: 1 },
  ]) {
    const result = session.request(command);
    assert.equal(result.update.accepted, false, JSON.stringify(command));
    assert.equal(result.requested, null); assert.equal(session.bytes(), bytes);
  }
  assert.equal(search.inspectWarpPrototypeSearchV10(session.record, session.save.createdAt).status, 'valid');
});

test('a completed native Tantalus return and Echo-8 survive Saal while an empty supported legacy copy migrates atomically', () => {
  const tantalus = qa.load('app/game/systems/tantalusV164.ts');
  const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
  const prior = prototypeSessionV9(prototypeReadyCampaignV9({ withWarp: true }));
  const applyWarp = update => {
    assert.ok(update.accepted && update.changed, update.message);
    const written = saves.writeSaveWithStatus({ ...prior.save, warpEpochsV165: update.state }, prior.storage);
    assert.ok(written.persisted, written.failure); prior.reload();
  };
  applyWarp(warp.selectWarpBranchV165(prior.save.warpEpochsV165, tantalus.TANTALUS_BRANCH_ID_V164));
  applyWarp(warp.departWarpV165(prior.save.warpEpochsV165, prior.context));
  applyWarp(tantalus.chooseTantalusEcho8V167(prior.save.warpEpochsV165, 'marque'));
  applyWarp(warp.returnFromWarpV165(prior.save.warpEpochsV165));
  playPrototypeToReportV9(prior);
  prior.act({ type: 'report', conclusion: 'trace-prototype' });
  // The completed trip above is real. This separate empty V164 ledger only
  // exercises its supported migration; it claims no old voyage or Echo-8.
  const prepared = saves.writeSaveWithStatus({ ...prior.save,
    spaceRoutesV159: prior.save.spaceRoutesV159 ?? routes.createSpaceRoutesV159(prior.save.createdAt),
    tantalusV164: tantalus.createTantalusLedgerV164(prior.save.createdAt),
  }, prior.storage);
  assert.ok(prepared.persisted, prepared.failure);
  const session = prototypeSearchSessionV10(prepared.save), before = clone(session.save);
  const proposal = session.request({ type: 'start', intent: 'council' });
  assert.ok(proposal.update.accepted, proposal.update.message);
  assert.equal(proposal.requested.tantalusV164, null);
  const duplicated = clone(proposal.requested); duplicated.tantalusV164 = before.tantalusV164;
  assertRefusedWithoutWrite(session, duplicated, 'a migrated legacy ledger cannot remain as a second copy');
  session.act({ type: 'start', intent: 'council' });
  session.act({ type: 'plot', target: 'echo' });
  session.act({ type: 'fly', x: 0, y: 0, ticks: 4 });
  assert.equal(session.view.atBase, false);
  session.act({ type: 'return' });
  flyPrototypeSearchUntilV10(session, view => view.canReport, 'return with the old Tantalus archive');
  session.act({ type: 'report' });
  const expected = clone(before); expected.tantalusV164 = null;
  assert.deepEqual(unrelatedFacts(session.save), unrelatedFacts(expected));
  const visit = warp.branchVisitV165(session.save.warpEpochsV165, tantalus.TANTALUS_BRANCH_ID_V164);
  assert.equal(visit.visits, 1); assert.equal(visit.echo8.choice, 'marque');
  assert.equal(session.save.warpEpochsV165.tripCount, 1);
  assert.equal(session.save.warpEpochsV165.activeWarpTripId, null);
  assert.equal(session.save.warpEpochsV165.warpModuleInstalled, true);
  session.reload(); session.roundtrip();
});

test('native voluntary exile keeps the Adjutant history but refuses council support and permits independent search', () => {
  const standing = qa.load('app/game/systems/hunterSocialStandingV1.ts');
  const session = prototypeSearchSessionV10(), before = clone(session.save);
  const permittedCouncil = session.request({ type: 'start', intent: 'council' });
  assert.ok(permittedCouncil.update.accepted);
  playNativeJustice(session, [{ type: 'choose-origin', choice: 'rupture' }]);
  const social = standing.getHunterSocialStandingV1(session.save);
  assert.equal(social.exile, 'voluntary'); assert.equal(social.clanOfficeAllowed, false);
  assert.equal(social.personalHuntsAllowed, true); assert.equal(social.detained, false);
  assert.deepEqual(session.save.homeworld.adjutantM029, before.homeworld.adjutantM029);
  assert.deepEqual(session.save.prologue.chronicle, before.prologue.chronicle);
  assert.equal(session.context.councilAllowed, false);
  assert.equal(session.request({ type: 'start', intent: 'council' }).update.accepted, false);
  const illegalCouncil = { ...session.save, warpEpochsV165: permittedCouncil.update.state };
  assertRefusedWithoutWrite(session, illegalCouncil, 'historical title does not grant current council rights');
  const bytes = [...session.storage.values];
  const imported = saves.importSaveWithStatus(JSON.stringify(illegalCouncil), session.storage);
  assert.equal(imported.persisted, false); assert.equal(imported.failure, 'invalid-save');
  assert.deepEqual([...session.storage.values], bytes, 'an active council report cannot enter through explicit import');
  const exiledJustice = clone(session.save.justice);
  session.act({ type: 'start', intent: 'independent' });
  assert.equal(session.record.intent, 'independent');
  assert.equal(session.view.samplesRequired, 3);
  assert.deepEqual(session.save.justice, exiledJustice, 'independent search does not add an affiliation or offence');
  session.reload(); session.roundtrip();
});

test('native detention blocks V9 observations and both V10 intentions, including direct writes and imports', () => {
  const standing = qa.load('app/game/systems/hunterSocialStandingV1.ts');
  const ready = prototypeSearchReadyCampaignV10(), session = prototypeSearchSessionV10(ready);
  const inventory = clone(session.save.inventory);
  playNativeJustice(session, nativeDetentionActions);
  const social = standing.getHunterSocialStandingV1(session.save);
  assert.equal(social.detained, true); assert.equal(social.personalHuntsAllowed, false);
  assert.equal(session.save.justice.detention.equipmentPolicy, 'retained');
  assert.deepEqual(session.save.inventory, inventory);
  assert.ok(session.context.blockedReason);
  for (const intent of ['council', 'independent']) {
    assert.equal(session.request({ type: 'start', intent }).update.accepted, false, intent);
    const legal = prototypeSearchRequestV10(ready, prototypeSearchStorageV10(),
      { type: 'start', intent, expectedRevision: 0 });
    assert.ok(legal.update.accepted, legal.update.message);
    const candidate = { ...session.save, warpEpochsV165: legal.update.state };
    assertRefusedWithoutWrite(session, candidate, `detained ${intent} direct writer`);
    assert.equal(saves.parseSaveImport(JSON.stringify(candidate)).save, null, `detained ${intent} import`);
  }
  const priorLead = prototypeReadyCampaignV9(), v9 = prototypeSearchSessionV10(priorLead);
  playNativeJustice(v9, nativeDetentionActions);
  assert.equal(prototypeRequestV9(v9.save, v9.storage, { type: 'start', expectedRevision: 0 }).update.accepted, false);
  const legalV9 = prototypeRequestV9(priorLead, prototypeSearchStorageV10(), { type: 'start', expectedRevision: 0 });
  assert.ok(legalV9.update.accepted);
  assertRefusedWithoutWrite(v9, { ...v9.save, warpEpochsV165: legalV9.update.state }, 'detained V9 direct writer');
});

test('a completed council report stays readable and importable after later native exile or detention', () => {
  const finished = prototypeSearchSessionV10(returnedSearch().save);
  finished.act({ type: 'report' });
  assert.equal(finished.view.outcome, 'complete');
  for (const actions of [[{ type: 'choose-origin', choice: 'rupture' }], nativeDetentionActions]) {
    const session = prototypeSearchSessionV10(finished.save);
    const journal = clone(session.record), view = clone(session.view);
    playNativeJustice(session, actions);
    assert.equal(session.context.councilAllowed, false);
    assert.equal(campaign.activeWarpPrototypeSearchV10(session.save), false);
    assert.deepEqual(session.record, journal); assert.deepEqual(session.view, view);
    session.reload(); session.roundtrip();
    assert.deepEqual(session.record, journal);
    const acknowledgement = session.request({ type: 'report', expectedRevision: journal.revision - 1 });
    assert.ok(acknowledgement.update.accepted); assert.equal(acknowledgement.update.changed, false);
  }
});
