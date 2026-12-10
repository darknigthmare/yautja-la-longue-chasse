import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';

// Controlled QA inputs to production reducers, not a record of played hunts.
// No browser storage or existing campaign is read or written. An explicit
// output directory is required; invoking this script alone creates no files.
const args = process.argv.slice(2);
if (args.length !== 1 || !args[0].trim() || args[0].startsWith('-')) {
  console.error('Usage: node scripts/qa-companion-departure-v29.mjs <output-directory>');
  process.exit(1);
}
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT = resolve(args[0]);
const qa = homeworldSceneSsrV78(ROOT);
const saves = qa.load('app/game/save.ts');
const residence = qa.load('app/game/systems/companionResidence.ts');
const departure = qa.load('app/game/systems/companionDepartureV29.ts');
const triad = qa.load('app/game/systems/planetInsertion.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');
const personal = qa.load('app/game/systems/shipInterior25d.ts');
const progression = qa.load('app/game/systems/progression.ts');
const slots = qa.load('app/game/systems/campaignSlots.ts');
const { MISSION_BY_ID } = qa.load('app/game/data.ts');
const SHIP = 'classic-predator-spaceship';
const HOST = { kind: 'personal', shipId: SHIP };
const MISSION = 'jungle-vey';
const clone = value => JSON.parse(JSON.stringify(value));

function memoryStorage() {
  const data = new Map();
  return {
    data,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}

function result(owner, suffix, values = {}) {
  const mission = MISSION_BY_ID[MISSION];
  return {
    missionId: MISSION, difficultyId: 'hunter', outcome: 'success',
    score: 100, scans: 5, elapsedSeconds: 240,
    completedObjectiveIds: mission.objectives
      .filter(item => item.required || item.kind === 'extract').map(item => item.id),
    honorEvents: [], trophyQuality: 'elite',
    trophyClaims: [{
      id: 'qa-v29-' + suffix + '-' + owner,
      definitionId: mission.trophy.id, targetName: mission.targetName,
      targetKind: mission.targetKind, partId: mission.trophy.partId,
      condition: 'pristine', quality: 'elite',
    }],
    kills: 3, secondWindUsed: false,
    completedAt: suffix === 'first-hunt'
      ? '2026-12-08T07:35:00.000Z' : '2026-12-08T07:40:00.000Z',
    ...values,
  };
}

function buildFixture(owner, name, reinstall, slotId) {
  const storage = memoryStorage(), trace = [];
  let save = saves.defaultSave(owner);
  save.profile.hunterName = name;
  function commit(candidate, label) {
    const written = saves.writeSaveWithStatus(candidate, storage);
    assert.equal(written.persisted, true, label + ': ' + written.failure);
    const loaded = saves.loadSaveWithStatus(storage);
    assert.equal(loaded.loaded, true, label + ': reload failed');
    assert.equal(loaded.save.createdAt, owner);
    save = loaded.save;
    trace.push({
      step: label, marks: save.profile.clanMarks,
      revision: save.companionResidence?.revision ?? 0,
      karhek: clone(save.expeditionRoster?.members.find(row => row.id === 'karhek') ?? null),
      residence: clone(save.companionResidence?.members.find(row => row.id === 'karhek') ?? null),
      docking: save.clanShipDocking?.status ?? null,
    });
  }
  commit(save, 'defaultSave legacy adult QA campaign; editable hunter name only');
  assert.equal(save.profile.clanMarks, 0, 'no test currency is granted');
  commit(saves.applyMissionResult(save, result(owner, 'first-hunt')),
    'applyMissionResult: first available jungle hunt earns native currency');
  assert.equal(save.missionProgress[MISSION].completions, 1);
  assert.ok(save.profile.clanMarks >= 60);
  for (const id of ['karhek', 'saketh']) {
    commit({ ...save, expeditionRoster:
      triad.recruitExpeditionMember(save.expeditionRoster, owner, id) },
    'recruitExpeditionMember: ' + id);
  }
  commit({ ...save, expeditionRoster:
    triad.assignExpeditionMember(save.expeditionRoster, owner, SHIP, 'saketh') },
  'assignExpeditionMember: legacy Saketh support slot');
  commit({ ...save, clanShipDocking: docking.createClanShipDockingState(owner, SHIP) },
    'createClanShipDockingState: free flight');
  function dockAction(type) {
    const action = docking.actClanShipDocking(save.clanShipDocking, { type },
      { ownerCreatedAt: owner, personalShipId: SHIP });
    assert.equal(action.accepted, true, type + ': ' + action.message);
    commit({ ...save, clanShipDocking: action.state }, 'actClanShipDocking: ' + type);
  }
  function act(command, roomId) {
    const position = personal.SHIP_INTERIOR_25D_ROOMS[roomId].station.approach;
    const fleet = progression.createDefaultShipProgression(save);
    assert.ok(fleet.unlockedShipIds.includes(SHIP));
    const before = JSON.stringify(save);
    const action = residence.actCompanionResidence({
      ...command, ownerCreatedAt: owner,
      expectedRevision: save.companionResidence?.revision ?? 0,
    }, {
      save, selectedShipId: SHIP, ownedShipIds: fleet.unlockedShipIds,
      active: true, site: 'personal',
      observation: { site: 'personal', roomId, x: position.x, y: position.y },
    });
    assert.equal(JSON.stringify(save), before, 'production reducer stays pure');
    assert.equal(action.accepted, true, command.type + ': ' + action.message);
    assert.equal(action.changed, true);
    commit({
      ...save, companionResidence: action.state,
      profile: { ...save.profile, clanMarks: action.clanMarks },
      ...(action.expeditionRoster ? { expeditionRoster: action.expeditionRoster } : {}),
    }, 'actCompanionResidence: ' + command.type + ' @ ' + roomId);
  }
  function install() {
    act({ type: 'plan-refit', id: 'karhek', host: HOST }, 'clan-archives');
    act({ type: 'fund-refit', id: 'karhek' }, 'launch-airlock');
    act({ type: 'complete-refit', id: 'karhek' }, 'launch-airlock');
  }
  dockAction('approach'); dockAction('dock'); install(); dockAction('undock');
  const plan = { version: 1, method: 'ship', team: 'triad', memberIds: ['karhek', 'saketh'] };
  const encounterRun = save.missionProgress[MISSION].attempts;
  const bound = residence.bindCompanionResidenceMission(save, {
    ownerCreatedAt: owner, missionId: MISSION, encounterRun, shipId: SHIP, insertion: plan,
  });
  assert.equal(bound.accepted, true, bound.message);
  assert.equal(bound.changed, true);
  commit({ ...save, companionResidence: bound.state }, 'bindCompanionResidenceMission: actual triad selection');
  const runId = 'qa-v29-' + (reinstall ? 'reinstalled' : 'reserve') + '-wounded-return';
  const members = plan.memberIds.map(id => ({
    id, status: 'extracted',
    health: triad.EXPEDITION_MEMBER_HEALTH[id] - (id === 'karhek' ? 25 : 0),
    maxHealth: triad.EXPEDITION_MEMBER_HEALTH[id],
  }));
  const outcome = {
    version: 1, runId, plan, members, extracted: ['karhek', 'saketh'],
    leftBehind: [], injured: ['karhek'],
  };
  const before = save;
  const huntResult = result(owner, 'wounded-return', { insertionOutcome: outcome });
  const progressed = saves.applyMissionResult(before, huntResult);
  const settledRoster = triad.settleExpeditionOutcome(before.expeditionRoster, owner, runId, plan, SHIP, outcome);
  assert.ok(settledRoster, 'native roster settlement accepts the injured extraction');
  const next = { ...progressed, expeditionRoster: settledRoster };
  const settledResidence = residence.settleCompanionResidenceMission(before, next, huntResult, {
    ownerSaveCreatedAt: owner, missionId: MISSION, encounterRun, runId,
  });
  assert.equal(settledResidence.accepted, true, settledResidence.message);
  commit({ ...next, companionResidence: settledResidence.state },
    'atomic native mission result + wounded roster + residence lease settlement');
  assert.equal(save.expeditionRoster.members.find(row => row.id === 'karhek').availability, 'recovering');
  dockAction('approach'); dockAction('dock');
  const beforeTreatment = save.profile.clanMarks;
  act({ type: 'care-expedition', id: 'karhek', expectedAvailability: 'recovering' }, 'medical-bay');
  assert.equal(save.profile.clanMarks, beforeTreatment - triad.EXPEDITION_CARE_COST.recovering);
  act({ type: 'reserve', id: 'karhek' }, 'launch-airlock');
  assert.equal(save.expeditionRoster.members.find(row => row.id === 'karhek').assignedShipId, null);
  if (reinstall) install();
  dockAction('undock');
  assert.equal(save.clanShipDocking.status, 'free-flight');
  assert.equal(save.planetArrival ?? null, null);
  assert.equal(save.planetArrivalRun ?? null, null);
  assert.equal(save.companionResidence.members.find(row => row.id === 'karhek').deployment, null);
  assert.equal(save.expeditionRoster.members.find(row => row.id === 'karhek').availability, 'ready');
  const issue = residence.expeditionBoardingIssue(save, 'karhek', SHIP);
  assert.equal(issue, reinstall ? null : 'Affectation à cette coque requise.');
  assert.equal(residence.expeditionBoardingIssue(save, 'saketh', SHIP), null);
  assert.ok(save.profile.clanMarks >= residence.companionResidenceDefinition('karhek').installationCost);
  const departureOffer = departure.companionDepartureOfferV29({ save, selectedShipId: SHIP,
    ownedShipIds: progression.createDefaultShipProgression(save).unlockedShipIds, active: true }, 'karhek');
  assert.equal(departureOffer.status, reinstall ? 'ready' : 'quarter-required');
  assert.equal(departureOffer.ready, reinstall);
  assert.deepEqual(departureOffer.legacy, { canRecruit: false, canAssign: false, canReserve: false });
  const filename = reinstall ? 'karhek-reinstalled.json' : 'karhek-ready-reserve.json';
  const file = join(OUT, filename);
  writeFileSync(file, saves.exportSave(save) + '\n');
  const serialized = readFileSync(file, 'utf8');
  const parsed = saves.parseSaveImport(serialized);
  assert.ok(parsed.save, parsed.failure);
  assert.deepEqual(parsed.save.expeditionRoster, save.expeditionRoster);
  assert.deepEqual(parsed.save.companionResidence, save.companionResidence);
  const emptyMenuStorage = memoryStorage();
  const prepared = slots.prepareCampaignSlotImport(slotId, serialized, emptyMenuStorage);
  assert.equal(prepared.ok, true, prepared.message);
  assert.equal(prepared.preview.sourceFormat, 'export-save');
  assert.equal(prepared.preview.resumeLocation, 'deck');
  assert.equal(prepared.preview.hasActiveHunt, false);
  assert.equal(emptyMenuStorage.data.size, 0, 'native menu preview remains read-only');
  return {
    file, owner, name, bytes: Buffer.byteLength(serialized),
    sha256: createHash('sha256').update(serialized).digest('hex'),
    marks: save.profile.clanMarks, mission: MISSION,
    missionState: save.missionProgress[MISSION],
    roster: save.expeditionRoster, residence: save.companionResidence,
    docking: save.clanShipDocking, boardingIssue: issue, departureOffer,
    menuPreview: prepared.preview, trace,
  };
}

mkdirSync(OUT, { recursive: true });
// Fixed, distinct QA owners allow both variants in separate empty menu slots.
// A rerun reuses these owners; use a fresh QA profile if they are already imported.
// Native writer/export timestamps intentionally remain real, so hashes vary.
const reserve = buildFixture('2026-12-08T07:29:00.001Z', 'QA V29 - Karhek reserve', false, 1);
const reinstalled = buildFixture('2026-12-08T07:29:00.002Z', 'QA V29 - Karhek reinstalle', true, 2);
assert.notEqual(reserve.owner, reinstalled.owner, 'the real menu rejects cloned owners');
const report = {
  scope: 'Temporary QA campaigns, native reducers and memory-only campaign writer; no browser injection or user campaign.',
  limitations: 'Controlled synthetic mission outcomes, not gameplay footage. Legacy adult save path; no nursery or rank ceremony is fabricated.',
  sourceRoot: ROOT,
  importFormat: 'yautja-long-hunt.save-export',
  exportVersion: 1,
  menuValidation: 'parseSaveImport and prepareCampaignSlotImport accepted both output files; menu preparation performed no write',
  reproducibility: 'Fixed QA owners and controlled outcomes. Native writer updatedAt and export exportedAt use the current time; output hashes vary. Reimport of the same owner requires a fresh QA profile.',
  fixtures: [reserve, reinstalled],
};
writeFileSync(join(OUT, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report.fixtures.map(row => ({
  file: row.file, owner: row.owner, bytes: row.bytes, marks: row.marks,
  revision: row.residence.revision, boardingIssue: row.boardingIssue,
  departureStatus: row.departureOffer.status,
  importAccepted: true, resumeLocation: row.menuPreview.resumeLocation,
  sha256: row.sha256,
})), null, 2));
