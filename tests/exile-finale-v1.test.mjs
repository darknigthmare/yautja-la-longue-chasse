import assert from 'node:assert/strict';
import test from 'node:test';
import { prototypeSearchQaV10 as qa, prototypeSearchSaveApiV10 as saves, prototypeSearchSessionV10,
  prototypeSearchStorageV10, playPrototypeSearchToReportV10 } from './helpers/warp-prototype-search-campaign-v10.mjs';

// Real campaign: the OR-7 inquiry and the Saal search are played command by command; only the Bad Blood standing is set.
const F = qa.load('app/game/systems/exileFinaleV1.ts'), ST = qa.load('app/game/systems/exileFinaleStateV1.ts');
const J = qa.load('app/game/systems/justice.ts'), H = qa.load('app/game/systems/heritageV152.ts');
const HC = qa.load('app/game/systems/hardcoreV155.ts'), SU = qa.load('app/game/systems/successionV6.ts');
// A native predation case as the justice register writes it: incident, transmitted victim record, identified subject, warrant.
const CASE = 'predation-native01';
const openCase = justice => J.normalizeJusticeProgress({ ...justice,
  incidents: [...justice.incidents, { id: CASE, kind: 'yautja-murder', jurisdictionId: 'homeworld', actualOffender: 'player', resolved: false, resolution: null }],
  evidence: [...justice.evidence, { id: 'record-' + CASE, incidentId: CASE, kind: 'victim-mask-record', reliability: 'authentic', transmittedTo: ['homeworld', 'clan-core'] }],
  identifications: [...justice.identifications, { jurisdictionId: 'homeworld', source: 'biomask' }],
  warrants: [...justice.warrants, { id: 'warrant-' + CASE, incidentId: CASE, authority: 'citadel-enforcers', policy: 'capture-alive', jurisdictionIds: ['homeworld', 'clan-core'], status: 'active', resolution: null }] });
const clone = value => structuredClone(value);
let base;
function badBlood() {
  if (!base) {
    const session = prototypeSearchSessionV10();
    playPrototypeSearchToReportV10(session, 'council');
    session.act({ type: 'report' });
    assert.equal(session.record.outcome, 'complete');
    base = clone(session.save);
    base.justice = J.normalizeJusticeProgress({ ...base.justice, declaration: 'bad-blood' });
  }
  return clone(base);
}
const at = minutes => new Date(Date.parse(badBlood().updatedAt) + minutes * 60_000).toISOString();
function play(save, commands) {
  let minute = 1;
  for (const command of commands) {
    const change = F.actExileFinaleV1(save, { expectedRevision: F.exileFinaleViewV1(save).revision, ...command }, at(minute++));
    assert.equal(change.ok, true, change.reason);
    save = { ...save, ...change.update };
  }
  return save;
}
const meet = { type: 'rendez-vous' }, duel = (who, outcome) => ({ type: 'duel', duel: who, outcome });
const endings = save => Object.fromEntries(F.exileFinaleViewV1(save).endings.map(e => [e.id, e.status]));

test('only a declared Bad Blood who found the prototype is awaited', () => {
  assert.equal(F.exileFinaleBlockedV1(badBlood()), '');
  const honoured = badBlood(); honoured.justice = J.defaultJusticeProgress();
  assert.match(F.exileFinaleBlockedV1(honoured), /Bad Blood/);
  const early = badBlood(); early.warpEpochsV165.prototypeSearchV10 = undefined; delete early.warpEpochsV165.prototypeSearchV10;
  assert.match(F.exileFinaleBlockedV1(early), /prototype/);
  const refused = F.actExileFinaleV1(badBlood(), { expectedRevision: 0, ...duel('chef', 'victoire') }, at(1));
  assert.equal(refused.ok, false, 'the rendezvous comes first');
});

test('BB-E1: beating the chief gives the tribe; a normal defeat is counted and can be retried', () => {
  const save = play(badBlood(), [meet, duel('chef', 'defaite'), duel('chef', 'defaite'), duel('chef', 'victoire')]);
  assert.equal(save.exileFinaleV1.chief.losses, 2);
  assert.deepEqual(endings(save), { 'BB-E1': 'accomplie', 'BB-E2': 'ouverte', 'BB-E3': 'ecartee' });
  assert.equal(ST.exileFinaleStatusV1(save), 'leader');
  assert.deepEqual(save.profile, badBlood().profile, 'no honour is given');
  assert.equal(F.actExileFinaleV1(save, { type: 'reddition', verdict: 'exil', expectedRevision: 4 }, at(9)).ok, false);
});

test('BB-E1 in Hardcore: the chief kills for good and names the place', () => {
  const start = badBlood(); start.hardcoreV155 = HC.createHardcoreStateV155(start.createdAt);
  const save = play(start, [meet, duel('chef', 'defaite')]);
  assert.equal(HC.hardcoreStatusV155(save), 'death-pending');
  assert.equal(save.hardcoreV155.death.missionId, HC.EXILE_CHIEF_DUEL_DEATH_V1);
  assert.match(F.exileFinaleBlockedV1(save), /close/);
  assert.ok(saves.parseSaveImport(saves.exportSave(save)).save, 'the death is a valid save');
});

test('BB-E2: a lost last hunt closes the chronicle and leaves only the legend', () => {
  const save = play(badBlood(), [meet, duel('traque', 'defaite')]);
  assert.equal(ST.exileFinaleStatusV1(save), 'closed');
  const testament = H.heritageTestamentOfCampaignV152(save);
  assert.equal(testament.trigger, 'bad-blood-e2'); assert.equal(testament.maskId, null); assert.equal(testament.weaponId, null);
  const gate = SU.successionSourceGateV6(save);
  assert.equal(gate.status, 'closed', gate.reason); assert.equal(gate.closure.kind, 'bad-blood-last-hunt');
  const heir = H.receiveHeritageV152(saves.defaultSave(at(60)), testament, new Set(), at(60));
  assert.equal(heir.ok, true, heir.reason);
  assert.equal(heir.save.profile.honor, saves.defaultSave(at(60)).profile.honor, 'no honour bonus');
  assert.equal(heir.save.heritageV152.inheritance.bonusHonorApplied, 0);
  assert.ok(H.normalizeHeritageV152(clone(heir.save.heritageV152), heir.save.createdAt), 'the received legend reloads');
  assert.ok(saves.parseSaveImport(saves.exportSave(heir.save)).save);
  const forged = clone(heir.save.heritageV152); forged.inheritance.bonusHonorApplied = 100;
  assert.equal(H.normalizeHeritageV152(forged, heir.save.createdAt), null);
});

test('BB-E2 after an Elder seal: the old testament is untouched but transmits no mask or weapon', () => {
  const elder = badBlood();
  elder.profile = { ...elder.profile, hunterName: 'Vakh', honor: saves.RANK_THRESHOLDS.elder, rankId: 'elder' };
  elder.appearance = { ...elder.appearance, biomaskId: 'wolf' };
  elder.inventory.unlockedWeaponIds = [...new Set([...elder.inventory.unlockedWeaponIds, 'combistick'])];
  const sealed = H.sealHeritageTestamentV152(elder, { trigger: 'elder-retirement', weaponId: 'combistick' }, at(0));
  assert.equal(sealed.ok, true, sealed.reason); elder.heritageV152 = sealed.state;
  const save = play(elder, [meet, duel('traque', 'defaite')]);
  assert.equal(save.heritageV152.testament.maskId, 'wolf');
  assert.equal(JSON.stringify(save.heritageV152), JSON.stringify(sealed.state));
  const given = H.heritageTestamentOfCampaignV152(save);
  assert.equal(given.id, sealed.state.testament.id); assert.equal(given.maskId, null); assert.equal(given.weaponId, null);
  assert.equal(SU.successionReadoutV6(save).bonusHonor, 0);
});

test('winning the last hunt keeps the hunter alive and refuses a later surrender', () => {
  const save = play(badBlood(), [meet, duel('traque', 'victoire'), duel('chef', 'victoire')]);
  assert.deepEqual(endings(save), { 'BB-E1': 'accomplie', 'BB-E2': 'ecartee', 'BB-E3': 'ecartee' });
  const half = play(badBlood(), [meet, duel('traque', 'victoire')]);
  assert.equal(F.exileFinaleViewV1(half).canSurrender, false);
});

test('BB-E3: both verdicts stop the pursuit without rewriting the deeds', () => {
  for (const verdict of ST.EXILE_VERDICTS_V1) {
    const start = badBlood();
    start.justice = openCase(start.justice);
    assert.equal(start.justice.warrants.some(w => w.status === 'active'), true, 'a real warrant is open');
    const save = play(start, [meet, { type: 'reddition', verdict }]);
    assert.equal(save.exileFinaleV1.surrender.verdict, verdict);
    assert.equal(save.justice.declaration, 'bad-blood');
    assert.equal(save.justice.warrants.some(w => w.status === 'active'), false);
    assert.equal(save.justice.incidents.length, J.normalizeJusticeProgress(start.justice).incidents.length);
    assert.deepEqual(J.normalizeJusticeProgress(save.justice), save.justice, 'the verdict is a stable record');
    assert.equal(F.actExileFinaleV1(save, { expectedRevision: 2, ...duel('chef', 'victoire') }, at(9)).ok, false);
    assert.equal(F.actExileFinaleV1(save, { expectedRevision: 2, ...duel('traque', 'defaite') }, at(9)).ok, false);
    assert.equal(ST.exileFinaleStatusV1(save), 'judged');
  }
});

test('stale panels, forged records and future records are refused', () => {
  const met = play(badBlood(), [meet]);
  assert.equal(F.actExileFinaleV1(met, { expectedRevision: 0, ...duel('traque', 'defaite') }, at(5)).ok, false);
  const good = met.exileFinaleV1, bad = [
    { ...good, revision: 2 }, { ...good, extra: 1 }, { ...good, ownerCreatedAt: at(5) }, { ...good, metAt: 'hier' },
    { ...good, revision: 3, surrender: { at: at(2), verdict: 'exil' }, chief: { losses: 0, defeatedAt: at(2) } },
    { ...good, revision: 2, surrender: { at: at(2), verdict: 'pardon' } },
    { ...good, revision: 3, enforcerDefeatedAt: at(2), lastHunt: { diedAt: at(3) } },
    { ...good, revision: 2, lastHunt: { diedAt: at(-9) } }];
  for (const record of bad) {
    assert.equal(ST.normalizeExileFinaleV1(record, met.createdAt), null, JSON.stringify(record));
    const file = JSON.parse(saves.exportSave(met)); file.save.exileFinaleV1 = record;
    assert.equal(saves.parseSaveImport(JSON.stringify(file)).save ?? null, null, JSON.stringify(record));
  }
  const future = { ...met, exileFinaleV1: { ...good, version: 2 } };
  assert.equal(ST.exileFinaleStatusV1(future), 'future');
});

test('the save service keeps the record: no deletion, no jump, no writing after the last hunt', () => {
  const storage = prototypeSearchStorageV10(), start = badBlood();
  assert.ok(saves.replaceSaveWithStatus(start, storage).persisted);
  const write = save => saves.writeSaveWithStatus(save, storage);
  let save = saves.loadSaveWithStatus(storage).save;
  const step = command => {
    const change = F.actExileFinaleV1(save, { expectedRevision: F.exileFinaleViewV1(save).revision, ...command }, new Date(Date.now()).toISOString());
    assert.equal(change.ok, true, change.reason);
    const stored = write({ ...save, ...change.update });
    assert.equal(stored.persisted, true, stored.failure); save = stored.save;
  };
  step(meet); step(duel('chef', 'defaite'));
  const erased = clone(save); delete erased.exileFinaleV1;
  assert.equal(write(erased).persisted, false);
  const undone = clone(save); undone.exileFinaleV1 = { ...undone.exileFinaleV1, revision: 1, chief: { losses: 0, defeatedAt: null } };
  assert.equal(write(undone).persisted, false);
  step(duel('traque', 'defaite'));
  assert.equal(saves.loadSaveWithStatus(storage).save.exileFinaleV1.lastHunt !== null, true);
  const alive = clone(save); alive.profile.honor += 50;
  assert.equal(write(alive).persisted, false, 'a closed life earns nothing');
  const quiet = clone(save); quiet.settings = { ...quiet.settings, masterVolume: .2 };
  assert.equal(write(quiet).persisted, true, 'settings stay adjustable');
});
