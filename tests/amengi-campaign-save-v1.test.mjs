import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

// Real save importer/exporter and all their transitive validators. No storage or
// progress function is mocked. This verifies durable data, not rendered motion.
const qa = homeworldSceneSsrV78();
const saves = qa.load('app/game/save.ts');
const amengi = qa.load('app/game/systems/amengiCampaignV1.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const OWNER = '2026-12-09T08:00:00.000Z';
const P01 = 'AME-P-M01';
const preservedKeys = ['profile', 'inventory', 'appearance', 'settings', 'loadout', 'spaceRoutesV159'];
const clone = value => JSON.parse(JSON.stringify(value));

function baseSave() {
  const save = saves.defaultSave(OWNER);
  save.profile.hunterName = 'Gardien de la Rive';
  save.profile.clanMarks = 37;
  save.settings.masterVolume = 0.3;
  save.settings.difficultyId = 'elder';
  save.settings.reducedGore = true;
  save.spaceRoutesV159 = routes.createSpaceRoutesV159(OWNER);
  const parsed = saves.parseSaveImport(saves.exportSave(save));
  assert.equal(parsed.failure, null);
  assert(parsed.save);
  return parsed.save;
}
function start(save, missionKey = P01, departureContext) {
  const before = save.amengiCampaignV1;
  const runId = amengi.amengiNextRunIdV1(before, OWNER, missionKey);
  const startedAt = new Date(Date.parse(OWNER) + ((before?.runSequence ?? 0) + 1) * 60_000).toISOString();
  const progress = amengi.beginAmengiMissionV1(before, OWNER, missionKey, runId, startedAt, departureContext);
  assert(progress);
  return { ...save, amengiCampaignV1: progress };
}
function finish(save, outcome = 'success') {
  const active = save.amengiCampaignV1.activeRun;
  assert(active);
  const mission = amengi.amengiCampaignMissionV1(active.missionKey);
  const completedObjectiveIds = mission.runtimeObjectives
    .filter(objective => outcome === 'success' || objective.kind !== 'extract')
    .map(objective => objective.id);
  const result = {
    missionId: 'desert-sandmaw', outcome, completedObjectiveIds,
    elapsedSeconds: 30, kills: 2, scans: 1,
    completedAt: new Date(Date.parse(active.startedAt) + 30_000).toISOString(),
  };
  const progress = amengi.recordAmengiMissionReportV1(save.amengiCampaignV1, OWNER, active.runId, result);
  assert(progress);
  return { ...save, amengiCampaignV1: progress };
}
function roundTrip(save, original = save) {
  const imported = saves.parseSaveImport(saves.exportSave(save));
  assert.equal(imported.failure, null);
  assert(imported.save);
  assert.deepEqual(imported.save.amengiCampaignV1, save.amengiCampaignV1);
  for (const key of preservedKeys) assert.deepEqual(imported.save[key], original[key], `present ${key}`);
  return imported.save;
}

test('actual export/import preserves an unfinished departure without advancing a mission', () => {
  const base = baseSave();
  const started = roundTrip(start(base), base);
  assert.equal(started.amengiCampaignV1.activeRun.missionKey, P01);
  assert.equal(started.amengiCampaignV1.completedMissionIds.length, 0);
  assert.deepEqual(started.amengiCampaignV1.records, {});
  const active = started.amengiCampaignV1.activeRun;
  assert.deepEqual(amengi.beginAmengiMissionV1(started.amengiCampaignV1, OWNER,
    active.missionKey, active.runId, active.startedAt), started.amengiCampaignV1);
});

for (const outcome of ['abandoned', 'failed', 'success']) {
  test(`actual export/import preserves a ${outcome} report and keeps the present profile intact`, () => {
    const base = baseSave();
    const restored = roundTrip(finish(start(base), outcome), base);
    const progress = restored.amengiCampaignV1;
    assert.equal(progress.activeRun, null);
    assert.equal(progress.records[P01].attempts, 1);
    assert.equal(progress.records[P01].completions, outcome === 'success' ? 1 : 0);
    assert.equal(amengi.amengiMissionAvailableV1(progress, OWNER, 'AME-P-M02'), outcome === 'success');
    assert.equal(amengi.amengiMemoryUnlockedV1(progress, OWNER), false);
  });
}

test('actual save round trips reliquary unlock, a memory attempt and the present route/kit/settings', () => {
  const base = baseSave();
  let save = base;
  for (let index = 1; index <= 7; index += 1) {
    save = roundTrip(finish(start(save, `AME-P-M${String(index).padStart(2, '0')}`)), base);
  }
  assert.equal(amengi.amengiMemoryUnlockedV1(save.amengiCampaignV1, OWNER), true);
  save = roundTrip(start(save, 'AME-A-M01'), base);
  assert.equal(save.amengiCampaignV1.activeRun.missionKey, 'AME-A-M01');
  save = roundTrip(finish(save), base);
  assert.equal(amengi.amengiMissionAvailableV1(save.amengiCampaignV1, OWNER, 'AME-A-M02'), true);
  assert.equal(amengi.amengiMissionAvailableV1(save.amengiCampaignV1, OWNER, 'AME-P-M08'), true);
});

test('actual importer rejects foreign, future and malformed Amengi journals without silently clearing them', () => {
  const source = JSON.parse(saves.exportSave(start(baseSave())));
  for (const [change, failure] of [
    [value => { value.version = 2; }, 'future-version'],
    [value => { value.ownerCreatedAt = '2026-12-08T08:00:00.000Z'; }, 'invalid-save'],
    [value => { value.activeRun.sequence = 99; }, 'invalid-save'],
    [value => { value.completedMissionIds.push('AME-P-M07'); }, 'invalid-save'],
    [value => { value.receipts = [{ runId: 'fake' }]; }, 'invalid-save'],
  ]) {
    const damaged = clone(source);
    change(damaged.save.amengiCampaignV1);
    const imported = saves.parseSaveImport(JSON.stringify(damaged));
    assert.equal(imported.save, null, change.toString());
    assert.equal(imported.failure, failure, change.toString());
  }
});

test('actual export/import retains all four entry routes for a memory instead of deriving its return from the era', () => {
  const base = baseSave();
  let unlocked = base;
  for (let index = 1; index <= 7; index += 1) {
    unlocked = finish(start(unlocked, `AME-P-M${String(index).padStart(2, '0')}`));
  }
  for (const context of [
    { origin: 'homeworld', hubLocation: 'homeworld', coastReturn: 'homeworld', stationReturn: 'homeworld' },
    { origin: 'armory', hubLocation: 'homeworld', coastReturn: 'armory', stationReturn: 'homeworld' },
    { origin: 'badlands-native', hubLocation: 'homeworld', coastReturn: 'homeworld', stationReturn: 'homeworld' },
    { origin: 'mausoleum', hubLocation: 'deck', coastReturn: 'armory', stationReturn: 'briefing' },
  ]) {
    const restoredStart = roundTrip(start(unlocked, 'AME-A-M01', context), base);
    assert.deepEqual(restoredStart.amengiCampaignV1.activeRun.departureContext, context);
    const restoredFinish = roundTrip(finish(restoredStart), base);
    assert.deepEqual(restoredFinish.amengiCampaignV1.receipts.at(-1).departureContext, context);
  }
});
