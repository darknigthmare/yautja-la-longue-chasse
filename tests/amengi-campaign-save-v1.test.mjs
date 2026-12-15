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

const hostPath = 'app/game/AmengiCampaignV1.tsx';
function journalMarkup(save, memoryOnly = false) {
  const unchanged = JSON.stringify(save);
  const refuseAction = () => assert.fail('Reading a campaign must never start or settle a mission');
  const html = qa.render(hostPath, { save, memoryOnly, onBegin: refuseAction, onReport: refuseAction, onExit: refuseAction });
  assert.equal(JSON.stringify(save), unchanged);
  return html;
}

function checkTally(html, era, passages, earned) {
  const total = amengi.AMENGI_CAMPAIGN_MISSIONS_V1.filter(m => m.era === era)
    .reduce((n, mission) => n + mission.runtimeObjectives.length, 0);
  const tab = [...html.matchAll(/<button\b[^>]*>/g)].find(match => match[0].includes(`data-amengi-tally="${era}"`))?.[0];
  assert.ok(tab?.includes(`data-passages="${passages}"`), String(tab));
  assert.ok(tab.includes(`data-objectives="${earned}"`), tab);
  assert.ok(tab.includes(`data-total-objectives="${total}"`), tab);
}

test('SSR keeps sealed names, portraits and instructions out of the accessible journal', () => {
  const save = baseSave();
  const html = journalMarkup(save);
  checkTally(html, 'present', 0, 0);
  checkTally(html, 'ancestral', 0, 0);
  assert.match(html, /data-amengi-direction="AME-P-M01"/);
  assert.equal((html.match(/data-amengi-select=/g) ?? []).length, 10);
  assert.equal((html.match(/data-amengi-unlocked="true"/g) ?? []).length, 1);
  assert.doesNotMatch(html, /Les toits qui respirent|Le visage sous la pierre|La cage sans ciel/);
  const sealed = journalMarkup(save, true);
  assert.match(sealed, /data-amengi-memory-locked/);
  assert.match(sealed, /data-amengi-start="AME-A-M01" disabled/);
  assert.doesNotMatch(sealed, /data-amengi-direction|La cage sans ciel|Le Premier Chasseur|Le visage sous la pierre|amengi-v1\/runtime|<ol\b/);
});

test('SSR counts distinct confirmed passages, including extraction, separately from unfinished attempts', () => {
  const save = finish(start(baseSave()), 'abandoned');
  const html = journalMarkup(roundTrip(save));
  checkTally(html, 'present', 0, 0);
  assert.match(html, /piste interrompue · 5 \/ 6 objectifs sur le terrain/);
  assert.match(html, /data-amengi-direction="AME-P-M01"/);
  const replay = finish(start(finish(start(save))));
  const after = journalMarkup(roundTrip(replay));
  checkTally(after, 'present', 1, 6);
  assert.match(after, /data-amengi-direction="AME-P-M02"/);
  assert.doesNotMatch(after, /Le skiff volé/);
  const interrupted = start(replay);
  const resumed = journalMarkup(roundTrip(interrupted));
  checkTally(resumed, 'present', 1, 6);
  assert.match(resumed, /data-amengi-resume-start/);
  assert.doesNotMatch(resumed, /data-amengi-direction/);
  assert.match(resumed, /3 tentatives · 2 retours réussis/);
});

test('SSR resumes the correct era after reload and keeps the two ledgers independent', () => {
  let save = baseSave();
  for (let order = 1; order <= 7; order++) save = finish(start(save, `AME-P-M0${order}`));
  const memory = start(save, 'AME-A-M01');
  const active = journalMarkup(roundTrip(memory));
  assert.match(active, /<h1>La Première Chasse<\/h1>/);
  assert.match(active, /data-amengi-briefing="AME-A-M01"/);
  assert.match(active, /data-amengi-resume-start/);
  assert.doesNotMatch(active, /Le prix de la force/);
  const returned = roundTrip(finish(memory));
  const html = journalMarkup(returned, true);
  checkTally(html, 'present', 7, 44);
  checkTally(html, 'ancestral', 1, 6);
  assert.match(html, /data-amengi-direction="AME-A-M02"/);
  assert.match(journalMarkup(returned), /data-amengi-direction="AME-P-M08"/);
  const foreign = journalMarkup({ ...returned, createdAt: '2026-12-09T09:00:00.000Z' });
  assert.match(foreign, /role="alert"/);
  assert.doesNotMatch(foreign, /data-amengi-tally|data-amengi-start|La cage sans ciel/);
});

test('SSR preserves all objectives after older receipts expire and a replay fails', () => {
  let save = baseSave();
  for (const mission of amengi.AMENGI_CAMPAIGN_MISSIONS_V1) save = finish(start(save, mission.id));
  for (let i = 0; i < amengi.AMENGI_CAMPAIGN_RECEIPT_LIMIT_V1; i++) save = finish(start(save, 'AME-A-M10'), 'failed');
  assert.ok(!save.amengiCampaignV1.receipts.some(r => r.report.outcome === 'success'));
  const html = journalMarkup(roundTrip(save));
  checkTally(html, 'present', 10, 63);
  checkTally(html, 'ancestral', 10, 65);
  assert.match(html, /data-amengi-direction="complete"/);
  assert.match(html, /data-amengi-completed="20"/);
});
