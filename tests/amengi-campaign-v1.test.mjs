import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AMENGI_CAMPAIGN_MISSIONS_V1,
  AMENGI_CAMPAIGN_ARCS_V1,
  AMENGI_CAMPAIGN_RECEIPT_LIMIT_V1,
  AMENGI_CAMPAIGN_RESTART_NOTICE_V1,
  amengiCampaignMissionV1,
  createAmengiCampaignProgressV1,
  normalizeAmengiCampaignProgressV1,
  amengiMissionAvailableV1,
  amengiMemoryUnlockedV1,
  amengiNextRunIdV1,
  beginAmengiMissionV1,
  recordAmengiMissionReportV1,
} from '../app/game/systems/amengiCampaignV1.ts';

const OWNER = '2026-12-09T08:00:00.000Z';
const OTHER_OWNER = '2026-12-08T08:00:00.000Z';
const START = Date.parse('2026-12-09T09:00:00.000Z');
const P01 = 'AME-P-M01';
const A01 = 'AME-A-M01';
const clone = value => JSON.parse(JSON.stringify(value));
const at = seconds => new Date(START + seconds * 1000).toISOString();
const idsFor = id => amengiCampaignMissionV1(id).runtimeObjectives.map(objective => objective.id);

function departure(progress, missionKey = P01) {
  const runId = amengiNextRunIdV1(progress, OWNER, missionKey);
  assert(runId, `departure ID for ${missionKey}`);
  const startedAt = at(((progress?.runSequence ?? 0) + 1) * 60);
  const started = beginAmengiMissionV1(progress, OWNER, missionKey, runId, startedAt);
  assert(started, `departure for ${missionKey}`);
  return started;
}
function report(started, patch = {}) {
  return {
    missionId: 'desert-sandmaw', difficultyId: 'hunter', outcome: 'success',
    score: 0, elapsedSeconds: 30, completedObjectiveIds: idsFor(started.activeRun.missionKey),
    honorEvents: [], trophyQuality: null, trophyClaims: [], kills: 2, scans: 1,
    secondWindUsed: false,
    completedAt: new Date(Date.parse(started.activeRun.startedAt) + 30_000).toISOString(),
    ...patch,
  };
}
function terminal(progress, missionKey = P01, patch = {}) {
  const started = departure(progress, missionKey);
  const result = recordAmengiMissionReportV1(started, OWNER, started.activeRun.runId, report(started, patch));
  assert(result, `terminal ${missionKey}`);
  assert.deepEqual(normalizeAmengiCampaignProgressV1(clone(result), OWNER), result, 'every terminal state round-trips');
  return result;
}
function presentThrough(number) {
  let progress;
  for (let index = 1; index <= number; index += 1) {
    progress = terminal(progress, `AME-P-M${String(index).padStart(2, '0')}`);
  }
  return progress;
}

test('the lightweight catalogue preserves the two source arcs and twenty unique mission identities', () => {
  const source = JSON.parse(readFileSync(new URL('../docs/campagne/amengi/campaigns.json', import.meta.url), 'utf8'));
  const missions = source.campaigns.flatMap(arc => arc.missions);
  assert.equal(AMENGI_CAMPAIGN_ARCS_V1.length, 2);
  assert.equal(AMENGI_CAMPAIGN_MISSIONS_V1.length, 20);
  assert.deepEqual(AMENGI_CAMPAIGN_MISSIONS_V1.map(m => m.id), missions.map(m => m.id));
  assert.deepEqual(AMENGI_CAMPAIGN_MISSIONS_V1.map(m => m.title), missions.map(m => m.title));
  const runtimeIds = new Set();
  for (const [index, mission] of AMENGI_CAMPAIGN_MISSIONS_V1.entries()) {
    assert.equal(mission.id, mission.missionKey);
    assert.equal(mission.hostMissionId, 'desert-sandmaw', 'closed engine MissionId remains intact');
    assert.deepEqual(mission.narrativeObjectives, missions[index].objectives);
    assert.equal(mission.runtimeObjectives.length, mission.narrativeObjectives.length + 1);
    for (const objective of mission.runtimeObjectives) {
      assert.equal(runtimeIds.has(objective.id), false, objective.id);
      runtimeIds.add(objective.id);
      assert.equal(objective.required, true);
      assert.equal(objective.honorBonus, 0);
    }
    assert.equal(mission.runtimeObjectives.at(-1).id, `${mission.id}-extract`);
  }
  assert.equal(amengiCampaignMissionV1('desert-sandmaw'), undefined);
  assert.equal(amengiCampaignMissionV1('AME-P-M99'), undefined);
});

test('an old save has only P01 available; missing progress grants no memory or later chapter', () => {
  const empty = createAmengiCampaignProgressV1(OWNER);
  assert.deepEqual(empty.completedMissionIds, []);
  assert.equal(empty.activeRun, null);
  assert.equal(normalizeAmengiCampaignProgressV1(undefined, OWNER), undefined);
  assert.equal(amengiMemoryUnlockedV1(undefined, OWNER), false);
  assert.deepEqual(AMENGI_CAMPAIGN_MISSIONS_V1.filter(m => amengiMissionAvailableV1(undefined, OWNER, m.id)).map(m => m.id), [P01]);
  assert.equal(amengiNextRunIdV1(undefined, OWNER, A01), null);
  assert.equal(beginAmengiMissionV1(undefined, OWNER, A01, 'invented', at(60)), null);
});

test('departure is durable, pure, owner-bound and idempotent before any gameplay reward', () => {
  const original = createAmengiCampaignProgressV1(OWNER);
  const before = clone(original);
  const started = departure(original);
  assert.deepEqual(original, before);
  assert.equal(started.runSequence, 1);
  assert.equal(started.revision, 1);
  assert.deepEqual(started.completedMissionIds, []);
  assert.deepEqual(started.records, {});
  const active = started.activeRun;
  assert.deepEqual(beginAmengiMissionV1(started, OWNER, active.missionKey, active.runId, active.startedAt), started);
  assert.equal(beginAmengiMissionV1(started, OWNER, active.missionKey, active.runId, at(61)), null);
  assert.equal(beginAmengiMissionV1(original, OWNER, P01, 'arbitrary-reused-id', at(60)), null);
  assert.equal(beginAmengiMissionV1(started, OTHER_OWNER, P01, active.runId, active.startedAt), null);
  assert.equal(beginAmengiMissionV1(original, OWNER, P01, active.runId, '2026-12-09T07:59:59.000Z'), null);
});

test('reload preserves the exact active departure and explicitly restarts its course', () => {
  const started = departure(undefined);
  const restored = normalizeAmengiCampaignProgressV1(clone(started), OWNER);
  assert.deepEqual(restored, started);
  assert.equal(amengiNextRunIdV1(restored, OWNER, P01), started.activeRun.runId);
  assert.equal(amengiNextRunIdV1(restored, OWNER, 'AME-P-M02'), null);
  assert.match(AMENGI_CAMPAIGN_RESTART_NOTICE_V1, /début du parcours/);
  assert.equal('snapshot' in restored.activeRun, false);
  assert.equal('position' in restored.activeRun, false);
  assert.deepEqual(restored.records, {}, 'reloading does not invent an attempt');
});

for (const failedOutcome of ['failed', 'abandoned']) {
  test(`${failedOutcome} records the real attempt without completion or a newly unlocked mission`, () => {
    const started = departure(undefined);
    const result = report(started, { outcome: failedOutcome, completedObjectiveIds: idsFor(P01).slice(0, 2) });
    const finished = recordAmengiMissionReportV1(started, OWNER, started.activeRun.runId, result);
    assert(finished);
    assert.equal(finished.records[P01].attempts, 1);
    assert.equal(finished.records[P01].completions, 0);
    assert.equal(finished.records[P01].lastOutcome, failedOutcome);
    assert.deepEqual(finished.completedMissionIds, []);
    assert.equal(finished.activeRun, null);
    assert.equal(amengiMissionAvailableV1(finished, OWNER, 'AME-P-M02'), false);
    assert.equal(amengiMemoryUnlockedV1(finished, OWNER), false);
    assert.equal(recordAmengiMissionReportV1(started, OWNER, started.activeRun.runId,
      { ...result, completedObjectiveIds: idsFor(P01) }), null, 'failed extraction claim is contradictory');
    const next = departure(finished);
    assert.notEqual(next.activeRun.runId, started.activeRun.runId);
  });
}

test('a success requires all authored objectives and actual extraction from this exact mission', () => {
  const started = departure(undefined);
  const runId = started.activeRun.runId;
  const valid = report(started);
  for (const patch of [
    { completedObjectiveIds: idsFor(P01).slice(0, -1) },
    { completedObjectiveIds: idsFor(P01).slice(1) },
    { completedObjectiveIds: ['AME-P-M01-extract'] },
    { completedObjectiveIds: idsFor('AME-P-M02') },
    { completedObjectiveIds: ['desert-sandmaw-scan', 'desert-sandmaw-hunt', 'desert-sandmaw-boss', 'desert-sandmaw-extract'] },
    { completedObjectiveIds: [...idsFor(P01), idsFor(P01)[0]] },
    { missionId: 'jungle-stalker' },
  ]) {
    assert.equal(recordAmengiMissionReportV1(started, OWNER, runId, { ...valid, ...patch }), null, JSON.stringify(patch));
  }
  const success = recordAmengiMissionReportV1(started, OWNER, runId, valid);
  assert(success);
  assert.deepEqual(success.completedMissionIds, [P01]);
  assert.equal(success.records[P01].attempts, 1);
  assert.equal(success.records[P01].completions, 1);
  assert.equal(amengiMissionAvailableV1(success, OWNER, 'AME-P-M02'), true);
  assert.equal(amengiMissionAvailableV1(success, OWNER, 'AME-P-M03'), false);
});

test('a report cannot bypass a persisted start, cross owners, or bind to another run', () => {
  const started = departure(undefined);
  const result = report(started);
  assert.equal(recordAmengiMissionReportV1(undefined, OWNER, started.activeRun.runId, result), null);
  assert.equal(recordAmengiMissionReportV1(createAmengiCampaignProgressV1(OWNER), OWNER, started.activeRun.runId, result), null);
  assert.equal(recordAmengiMissionReportV1(started, OTHER_OWNER, started.activeRun.runId, result), null);
  assert.equal(recordAmengiMissionReportV1(started, OWNER, 'amengi:AME-P-M01:2', result), null);
  assert.equal(recordAmengiMissionReportV1(started, OWNER, started.activeRun.runId,
    { ...result, completedAt: at(59) }), null);
});

test('retry after a failed storage write is deterministic, and a duplicate after commit is idempotent', () => {
  const started = departure(undefined);
  const before = clone(started);
  const observed = report(started);
  const first = recordAmengiMissionReportV1(started, OWNER, started.activeRun.runId, observed);
  const storageRetry = recordAmengiMissionReportV1(started, OWNER, started.activeRun.runId, observed);
  assert.deepEqual(first, storageRetry);
  assert.deepEqual(started, before, 'failed persistence cannot alter in-memory source');
  assert.deepEqual(recordAmengiMissionReportV1(first, OWNER, started.activeRun.runId, observed), first);
  assert.deepEqual(recordAmengiMissionReportV1(first, OWNER, started.activeRun.runId,
    { ...observed, completedObjectiveIds: [...observed.completedObjectiveIds].reverse() }), first,
  'objective set order is irrelevant');
  assert.equal(recordAmengiMissionReportV1(first, OWNER, started.activeRun.runId,
    { ...observed, kills: observed.kills + 1 }), null);
  assert.equal(recordAmengiMissionReportV1(first, OWNER, started.activeRun.runId,
    { ...observed, outcome: 'abandoned', completedObjectiveIds: [] }), null);
});

test('a delayed duplicate preserves a later active run; an unrelated report cannot close it', () => {
  const first = departure(undefined);
  const firstReport = report(first);
  const completed = recordAmengiMissionReportV1(first, OWNER, first.activeRun.runId, firstReport);
  const second = departure(completed, 'AME-P-M02');
  assert.deepEqual(recordAmengiMissionReportV1(second, OWNER, first.activeRun.runId, firstReport), second);
  assert.equal(recordAmengiMissionReportV1(second, OWNER, second.activeRun.runId, firstReport), null);
  assert.equal(second.activeRun.missionKey, 'AME-P-M02');
});

test('a replay counts another real attempt without a second completion flag or any loot grant', () => {
  const first = terminal(undefined);
  const second = terminal(first, P01, { score: 9999, honorEvents: [{ delta: 9999 }], trophyClaims: [{ id: 'invented-trophy' }], inventory: { weapon: 'invented' } });
  assert.equal(second.records[P01].attempts, 2);
  assert.equal(second.records[P01].completions, 2);
  assert.deepEqual(second.completedMissionIds, [P01]);
  assert.equal(second.records[P01].firstCompletedAt, first.records[P01].firstCompletedAt);
  assert.notEqual(second.records[P01].lastCompletedAt, first.records[P01].lastCompletedAt);
  assert.equal('inventory' in second, false);
  assert.equal('honor' in second, false);
  assert.equal('trophyClaims' in second.receipts.at(-1).report, false);
});

test('P07 success and reliquary extraction open the memory while P08 remains independent', () => {
  const six = presentThrough(6);
  assert.equal(amengiMemoryUnlockedV1(six, OWNER), false);
  const failed = terminal(six, 'AME-P-M07', { outcome: 'failed', completedObjectiveIds: idsFor('AME-P-M07').slice(0, -1) });
  assert.equal(amengiMemoryUnlockedV1(failed, OWNER), false);
  const seven = terminal(failed, 'AME-P-M07');
  assert.equal(amengiMemoryUnlockedV1(seven, OWNER), true);
  assert.equal(amengiMissionAvailableV1(seven, OWNER, A01), true);
  assert.equal(amengiMissionAvailableV1(seven, OWNER, 'AME-P-M08'), true);
  assert.equal(amengiMissionAvailableV1(seven, OWNER, 'AME-A-M02'), false);
  assert.equal(amengiMissionAvailableV1(seven, OWNER, 'AME-A-M10'), false);
  const memory = terminal(seven, A01);
  assert.equal(amengiMissionAvailableV1(memory, OWNER, 'AME-A-M02'), true);
  assert.equal(amengiMissionAvailableV1(memory, OWNER, 'AME-P-M08'), true);
});

test('all twenty chapters complete in either interleaving without replacing the present character', () => {
  let progress = presentThrough(7);
  const present = {
    createdAt: OWNER,
    inventory: { items: ['owned-plasma'], count: 7 },
    appearance: { selection: 'present-hunter' },
    profile: { honor: 47, clanMarks: 80 },
    chronology: { year: 2034 },
    companions: { hound: 'waiting' },
    settings: { volume: 0.3, difficulty: 'elder' },
  };
  const before = clone(present);
  for (let index = 1; index <= 10; index += 1) {
    progress = terminal(progress, `AME-A-M${String(index).padStart(2, '0')}`);
  }
  for (let index = 8; index <= 10; index += 1) {
    progress = terminal(progress, `AME-P-M${String(index).padStart(2, '0')}`);
  }
  const saved = clone({ ...present, amengiCampaignV1: progress });
  const { amengiCampaignV1, ...after } = saved;
  assert.deepEqual(after, before);
  assert.equal(amengiCampaignV1.completedMissionIds.length, 20);
  assert.equal(amengiCampaignV1.runSequence, 20);
  assert.equal(amengiCampaignV1.activeRun, null);
  assert.equal(amengiCampaignV1.revision, 40);
});

test('bounded receipts retain exact retries and monotone run IDs reject evicted report reuse', () => {
  const first = departure(undefined);
  const firstId = first.activeRun.runId;
  const firstReport = report(first);
  let progress = recordAmengiMissionReportV1(first, OWNER, firstId, firstReport);
  for (let index = 0; index < AMENGI_CAMPAIGN_RECEIPT_LIMIT_V1 + 1; index += 1) {
    progress = terminal(progress);
  }
  assert.equal(progress.receipts.length, AMENGI_CAMPAIGN_RECEIPT_LIMIT_V1);
  assert.equal(progress.receipts.some(receipt => receipt.runId === firstId), false);
  assert.equal(recordAmengiMissionReportV1(progress, OWNER, firstId, firstReport), null);
  assert.equal(beginAmengiMissionV1(progress, OWNER, P01, firstId, at(10000)), null);
  assert.equal(progress.completedMissionIds.length, 1);
  assert.equal(progress.records[P01].attempts, AMENGI_CAMPAIGN_RECEIPT_LIMIT_V1 + 2);
  assert.deepEqual(normalizeAmengiCampaignProgressV1(clone(progress), OWNER), progress);
});

test('malformed report numbers, dates, types and contradictory outcomes are rejected without mutation', () => {
  const started = departure(undefined);
  const before = clone(started);
  const valid = report(started);
  const patches = [
    { kills: -1 }, { kills: 1.5 }, { kills: Number.MAX_SAFE_INTEGER }, { scans: NaN },
    { elapsedSeconds: -1 }, { elapsedSeconds: Infinity }, { elapsedSeconds: '30' },
    { completedAt: 'not-a-date' }, { completedAt: '' }, { outcome: 'victory' },
    { completedObjectiveIds: null }, { completedObjectiveIds: [null] },
    { completedObjectiveIds: [{ id: idsFor(P01)[0] }] },
    { completedObjectiveIds: [...idsFor(P01).slice(0, -1), 'foreign-extract'] },
  ];
  for (const patch of patches) {
    assert.equal(recordAmengiMissionReportV1(started, OWNER, started.activeRun.runId, { ...valid, ...patch }), null);
  }
  assert.deepEqual(started, before);
});

test('normalization refuses foreign, future and inconsistent saves rather than manufacturing progress', () => {
  const valid = presentThrough(2);
  const mutations = [
    value => { value.version = 2; },
    value => { value.ownerCreatedAt = OTHER_OWNER; },
    value => { value.runSequence += 1; },
    value => { value.revision = -1; },
    value => { value.completedMissionIds.push(P01); },
    value => { value.completedMissionIds.push('AME-P-M10'); },
    value => { value.completedMissionIds = ['AME-P-M02']; },
    value => { value.completedMissionIds = []; },
    value => { value.records[P01].attempts = -1; },
    value => { value.records[P01].completions = 9; },
    value => { value.records[P01].firstCompletedAt = null; },
    value => { value.records[P01].lastPlayedAt = 'broken'; },
    value => { value.records['unknown-mission'] = clone(value.records[P01]); },
    value => { value.receipts = []; },
    value => { value.receipts[0].runId = 'amengi:AME-P-M01:99'; },
    value => { value.receipts[0].report.completedObjectiveIds.pop(); },
    value => { value.receipts[0].report.completedAt = '2026-12-09T07:00:00.000Z'; },
    value => { value.activeRun = { missionKey: 'AME-A-M01', sequence: 3, runId: 'amengi:AME-A-M01:3', startedAt: at(180) }; value.runSequence = 3; value.revision = 5; },
  ];
  for (const mutate of mutations) {
    const malformed = clone(valid);
    mutate(malformed);
    assert.equal(normalizeAmengiCampaignProgressV1(malformed, OWNER), undefined, mutate.toString());
    assert.equal(amengiNextRunIdV1(malformed, OWNER, P01), null);
    assert.equal(beginAmengiMissionV1(malformed, OWNER, P01, 'amengi:AME-P-M01:3', at(180)), null);
    assert.equal(amengiMemoryUnlockedV1(malformed, OWNER), false);
  }
  for (const malformed of [null, [], {}, 1, 'progress', { version: 1 }]) {
    assert.equal(normalizeAmengiCampaignProgressV1(malformed, OWNER), undefined);
    assert.equal(beginAmengiMissionV1(malformed, OWNER, P01, 'amengi:AME-P-M01:1', at(60)), null);
  }
});

test('normalization detaches JSON state and discards unrelated payloads', () => {
  const saved = terminal(undefined);
  const imported = clone(saved);
  imported.inventory = { grant: 'anything' };
  imported.receipts[0].report.honor = 99999;
  const normalized = normalizeAmengiCampaignProgressV1(imported, OWNER);
  assert.deepEqual(normalized, saved);
  normalized.records[P01].attempts += 1;
  normalized.receipts[0].report.completedObjectiveIds.length = 0;
  assert.equal(imported.records[P01].attempts, 1);
  assert.equal(imported.receipts[0].report.completedObjectiveIds.length, idsFor(P01).length);
});

test('an aggregate flag cannot recast a recorded failure as an earned unlock', () => {
  const failed = terminal(undefined, P01, { outcome: 'failed', completedObjectiveIds: [] });
  const forged = clone(failed);
  forged.completedMissionIds = [P01];
  forged.records[P01].completions = 1;
  forged.records[P01].firstCompletedAt = forged.records[P01].lastPlayedAt;
  forged.records[P01].lastCompletedAt = forged.records[P01].lastPlayedAt;
  assert.equal(normalizeAmengiCampaignProgressV1(forged, OWNER), undefined);
  assert.equal(amengiMissionAvailableV1(forged, OWNER, 'AME-P-M02'), false);
});

test('serialized departure receipts preserve the order of prerequisite completion', () => {
  const saved = presentThrough(2);
  const invalid = clone(saved);
  invalid.receipts[1].startedAt = invalid.receipts[0].startedAt;
  assert.equal(normalizeAmengiCampaignProgressV1(invalid, OWNER), undefined);
  const wrongFirst = clone(saved);
  wrongFirst.records[P01].firstCompletedAt = at(60);
  assert.equal(normalizeAmengiCampaignProgressV1(wrongFirst, OWNER), undefined);
});

test('all four departure origins survive memory reload and remain attached to its terminal receipt', () => {
  const unlocked = presentThrough(7);
  const contexts = [
    { origin: 'homeworld', hubLocation: 'homeworld', coastReturn: 'homeworld', stationReturn: 'homeworld' },
    { origin: 'armory', hubLocation: 'homeworld', coastReturn: 'armory', stationReturn: 'homeworld' },
    { origin: 'badlands-native', hubLocation: 'homeworld', coastReturn: 'armory', stationReturn: 'homeworld' },
    { origin: 'mausoleum', hubLocation: 'clan-ship', coastReturn: 'homeworld', stationReturn: 'clan-ship' },
  ];
  for (const context of contexts) {
    const snapshot = clone(context);
    const id = amengiNextRunIdV1(unlocked, OWNER, A01);
    const started = beginAmengiMissionV1(unlocked, OWNER, A01, id, at(480), context);
    assert(started);
    context.origin = 'changed-after-start';
    const restored = normalizeAmengiCampaignProgressV1(clone(started), OWNER);
    assert.deepEqual(restored.activeRun.departureContext, snapshot);
    const completed = recordAmengiMissionReportV1(restored, OWNER, id, report(restored));
    assert.deepEqual(completed.receipts.at(-1).departureContext, snapshot);
    assert.deepEqual(normalizeAmengiCampaignProgressV1(clone(completed), OWNER), completed);
    assert.equal(completed.receipts.at(-1).departureContext.origin, snapshot.origin,
      'ancestral era does not invent an arrival at the Mausoleum');
  }
});

test('departure context preserves all real station return screens and refuses invalid or changed contexts', () => {
  const unlocked = presentThrough(7);
  const id = amengiNextRunIdV1(unlocked, OWNER, A01);
  for (const stationReturn of ['ship', 'deck', 'briefing', 'homeworld', 'clan-ship']) {
    const context = { origin: 'mausoleum', hubLocation: 'deck', coastReturn: 'homeworld', stationReturn };
    const started = beginAmengiMissionV1(unlocked, OWNER, A01, id, at(480), context);
    assert.equal(started.activeRun.departureContext.stationReturn, stationReturn);
    assert.deepEqual(beginAmengiMissionV1(started, OWNER, A01, id, at(480)), started);
    assert.equal(beginAmengiMissionV1(started, OWNER, A01, id, at(480),
      { ...context, origin: 'homeworld', hubLocation: 'homeworld' }), null);
  }
  for (const invalid of [null, {}, [], { origin: 'title' },
    { origin: 'homeworld', hubLocation: 'deck', coastReturn: 'homeworld', stationReturn: 'homeworld' },
    { origin: 'mausoleum', hubLocation: 'deck', coastReturn: 'title', stationReturn: 'homeworld' },
    { origin: 'mausoleum', hubLocation: 'deck', coastReturn: 'armory', stationReturn: 'warp' }]) {
    assert.equal(beginAmengiMissionV1(unlocked, OWNER, A01, id, at(480), invalid), null);
    const corrupted = departure(unlocked, A01);
    corrupted.activeRun.departureContext = invalid;
    assert.equal(normalizeAmengiCampaignProgressV1(corrupted, OWNER), undefined);
  }
});

test('legacy departures without context return to the saved natal position, even for memory', () => {
  const started = departure(presentThrough(7), A01);
  const legacy = clone(started);
  delete legacy.activeRun.departureContext;
  for (const receipt of legacy.receipts) delete receipt.departureContext;
  const normalized = normalizeAmengiCampaignProgressV1(legacy, OWNER);
  assert.deepEqual(normalized.activeRun.departureContext, {
    origin: 'homeworld', hubLocation: 'homeworld', coastReturn: 'homeworld', stationReturn: 'homeworld',
  });
  assert(normalized.receipts.every(receipt => receipt.departureContext.origin === 'homeworld'));
});
