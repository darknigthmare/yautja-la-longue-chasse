import test from 'node:test';
import assert from 'node:assert/strict';
import { successionQaV6, successionFixturesV6 } from './helpers/succession-v6-fixture.mjs';
import { apprenticeTrialFixtureV5, apprenticeTrialBrowserGlobalsV5 } from './helpers/apprentice-trial-v5-fixture.mjs';

const restore = apprenticeTrialBrowserGlobalsV5(); test.after(restore);
const qa = await successionQaV6(), { load } = qa, f = successionFixturesV6(qa);
const succession = load('app/game/systems/successionV6.ts'), saves = load('app/game/save.ts');
const heritage = load('app/game/systems/heritageV152.ts');
const clone = value => JSON.parse(JSON.stringify(value));

test('a sealed choice never stands in for an explicit closed life', () => {
  const unsealed = f.elder(); assert.equal(succession.successionSourceGateV6(unsealed).status, 'unsealed');
  const parsed = saves.parseSaveImport(saves.exportSave(unsealed)); assert.ok(parsed.save, parsed.failure);
  assert.equal(parsed.save.profile.rankId, 'elder', 'the admitted career rank survives real save normalization');
  const living = f.sealed(), snapshot = JSON.stringify(living), gate = succession.successionSourceGateV6(living);
  assert.equal(gate.allowed, false); assert.equal(gate.status, 'active'); assert.equal(gate.closure, null);
  assert.match(gate.reason, /vie reste active/); assert.equal(JSON.stringify(living), snapshot);
  assert.equal(succession.successionSourceGateV6(f.deathPending(living)).allowed, false);
});

test('the three existing terminal reducers provide their own causal closure', () => {
  for (const [make, kind] of [[f.retired, 'elder-retirement'], [f.deathClosed, 'hardcore-death'], [f.sacrificed, 'black-god-sacrifice']]) {
    const save = make(), before = JSON.stringify(save), gate = succession.successionSourceGateV6(save);
    assert.equal(gate.allowed, true, gate.reason); assert.equal(gate.status, 'closed');
    assert.equal(gate.closure.kind, kind); assert.equal(gate.closure.at, f.closedAt);
    assert.equal(gate.testament.id, heritage.testamentIdV152(f.owner));
    const parsed = saves.parseSaveImport(saves.exportSave(save)); assert.ok(parsed.save, parsed.failure);
    assert.equal(parsed.save.profile.rankId, 'elder', kind);
    assert.deepEqual(succession.successionSourceGateV6(parsed.save), gate);
    assert.equal(JSON.stringify(save), before, 'inspection never mutates the source');
  }
});

test('Hardcore closure and sacrifice retain a testament previously sealed by a living Elder', () => {
  const living = f.sealed(), testament = clone(living.heritageV152.testament);
  for (const save of [f.deathClosed(f.deathPending(living)), f.sacrificed(living)]) {
    const gate = succession.successionSourceGateV6(save);
    assert.equal(gate.allowed, true, gate.reason); assert.deepEqual(gate.testament, testament);
    assert.equal(gate.testament.trigger, 'elder-retirement');
    assert.notEqual(gate.closure.kind, 'elder-retirement');
  }
});

test('future and invalid end registers remain protected even beside an otherwise valid testament', () => {
  for (const key of ['lifePathsV1', 'hardcoreV155', 'blackGodV162', 'heritageV152']) {
    const future = { ...f.sealed(), [key]: { version: 99 } };
    assert.equal(succession.successionSourceGateV6(future).status, 'protected', key);
    const invalid = { ...f.sealed(), [key]: { version: 1 } };
    assert.equal(succession.successionSourceGateV6(invalid).status, 'protected', key);
  }
});

test('incompatible ends, wrong testament and reversed dates cannot grant a succession', () => {
  const retired = f.retired(), death = f.deathClosed(), sacrifice = f.sacrificed();
  const invalid = [
    { ...retired, hardcoreV155: death.hardcoreV155 },
    { ...retired, blackGodV162: sacrifice.blackGodV162 },
    { ...death, blackGodV162: sacrifice.blackGodV162 },
  ];
  const tamper = (input, mutate) => { const copy = clone(input); mutate(copy); invalid.push(copy); };
  tamper(retired, s => { s.lifePathsV1.retirement.testamentId += '-other'; });
  tamper(retired, s => { s.lifePathsV1.retirement.at = '2026-12-01T12:00:00.000Z'; });
  tamper(retired, s => { s.heritageV152.testament.sealedAt = '2026-11-30T12:00:00.000Z'; });
  tamper(death, s => { s.hardcoreV155.death.closedAt = '2026-12-02T12:00:00.000Z'; });
  tamper(death, s => { s.heritageV152.testament.sealedAt = '2026-12-05T12:00:00.000Z'; });
  tamper(death, s => { s.hardcoreV155.death.diedAt = '2026-11-30T12:00:00.000Z'; });
  tamper(sacrifice, s => { s.blackGodV162.victoryAt = '2026-12-05T12:00:00.000Z'; });
  tamper(sacrifice, s => { s.heritageV152.testament.trigger = 'hardcore-death'; });
  for (const save of invalid) assert.equal(succession.successionSourceGateV6(save).status, 'protected');
});

test('a declared Bad Blood ending without its own playable closure supplies no heir', () => {
  const save = f.sealed();
  Object.assign(save.heritageV152.testament, { trigger: 'bad-blood-e2', maskId: null, weaponId: null });
  const gate = succession.successionSourceGateV6(save);
  assert.equal(gate.allowed, false); assert.equal(gate.status, 'active'); assert.match(gate.reason, /pas encore de clôture/);
});

test('sealing metrics stay frozen while the closure readout can show later acquired history', () => {
  const before = f.sealed(); before.profile.honor += 300; before.statistics.missionsCompleted += 2;
  const closed = f.retired(before), snapshot = JSON.stringify(closed), view = succession.successionReadoutV6(closed);
  assert.equal(view.testament.legend.honor, saves.RANK_THRESHOLDS.elder);
  assert.equal(closed.profile.honor, saves.RANK_THRESHOLDS.elder + 300);
  assert.equal(view.testament.legend.missionsCompleted, 0);
  assert.equal(view.bonusHonor, 100); assert.equal(view.ownerCreatedAt, f.owner); assert.equal(view.hunterName, 'Kha’ra');
  assert.equal(view.apprentices.length, 0); assert.equal(JSON.stringify(closed), snapshot);
});

test('existing received inheritance retains its identity and single original without receiving again', () => {
  const source = f.retired(), received = heritage.receiveHeritageV152(saves.defaultSave('2026-12-06T10:00:00.000Z'),
    source.heritageV152.testament, new Set(), '2026-12-06T10:00:00.000Z');
  assert.equal(received.ok, true); const before = JSON.stringify(received.save);
  assert.equal(succession.successionReadoutV6(received.save).status, 'unsealed');
  assert.equal(JSON.stringify(received.save), before); assert.equal(received.save.profile.honor, 100);
  assert.equal(received.save.profile.rankId, 'young-blood');
  assert.equal(received.save.heritageV152.inheritance.weapon.locationId, 'archives-des-lignees');
});

test('all twenty actual formation paths are remembered without inventing their personal return', () => {
  for (const profile of load('app/game/systems/apprenticeRosterV2.ts').APPRENTICE_ROSTER_V2) {
    const fixture = apprenticeTrialFixtureV5(qa, { id: profile.id }), prepared = fixture.prepared();
    const view = succession.successionReadoutV6(prepared), pupil = view.apprentices.find(row => row.id === profile.id);
    assert.ok(pupil, profile.id); assert.equal(pupil.personalRite, 'prepared'); assert.equal(pupil.proof, null);
    assert.match(pupil.stage, /aucun retour personnel validé/);
  }
});

test('the same native proof distinguishes awaiting recognition from actual Blooded in all memorial views', () => {
  const fixture = apprenticeTrialFixtureV5(qa, { id: 'apprentice-narek' }), returned = fixture.returned(), ready = fixture.heal(returned.after);
  const pending = succession.successionReadoutV6(ready).apprentices.find(p => p.id === fixture.id);
  assert.equal(pending.personalRite, 'awaiting-ceremony'); assert.equal(pending.proof.ceremony, null);
  const assembled = fixture.teach(ready, { type: 'trial-assemble', id: fixture.id, host: fixture.host, observation: fixture.context(ready).observation });
  const blooded = fixture.teach(assembled, { type: 'trial-recognize', id: fixture.id, kind: 'quiet', host: fixture.host, observation: fixture.context(assembled).observation });
  const before = JSON.stringify(blooded), view = succession.successionReadoutV6(blooded), pupil = view.apprentices.find(p => p.id === fixture.id);
  assert.equal(pupil.personalRite, 'blooded'); assert.equal(pupil.proof.ceremony, 'quiet'); assert.equal(pupil.proof.witness, 'Ka’rhek');
  assert.deepEqual(pupil.proof, { ...pending.proof, ceremony: 'quiet' });
  const html = qa.render('app/game/LifeMemoryV2.tsx', { save: blooded });
  assert.match(html, /data-memory-rite-v6="blooded"/); assert.match(html, /Blooded · reconnaissance personnelle confirmée/);
  assert.doesNotMatch(html, /Prêt pour une épreuve personnelle · rite distinct/);
  assert.match(html, /retour personnel enregistré/); assert.equal(JSON.stringify(blooded), before);
  const imported = saves.parseSaveImport(saves.exportSave(blooded)); assert.ok(imported.save, imported.failure);
  assert.deepEqual(succession.successionReadoutV6(imported.save).apprentices, view.apprentices);
});

test('review rendering names both slots, the selected start and the immutable actual legacy', () => {
  const readout = succession.successionReadoutV6(f.retired());
  const html = qa.render('app/game/SuccessionReviewPanelV6.tsx', { readout, sourceSlotId: 1, targetSlotId: 2,
    heirName: 'Tesh', originLabel: 'Enfant des Sources', bodyLabel: 'Feral', hardcore: true,
    onConfirm() { throw Error('SSR cannot confirm'); }, onCancel() {} });
  assert.match(html, /data-succession-status="closed"/); assert.match(html, /data-source-slot="1"/);
  assert.match(html, /data-target-slot="2"/); assert.match(html, /Enfant des Sources/); assert.match(html, /Feral/);
  assert.match(html, /Hardcore · mort définitive/); assert.match(html, /100 d’honneur/);
  assert.match(html, /au scellement/); assert.match(html, /disabled="" data-succession-confirm/);
  assert.doesNotMatch(html, /checked=""/); assert.match(html, /Les compagnons, leurs accords/);
});

test('active source review remains visibly blocked and changes no campaign data', () => {
  const source = f.sealed(), before = JSON.stringify(source), readout = succession.successionReadoutV6(source);
  const html = qa.render('app/game/SuccessionReviewPanelV6.tsx', { readout, sourceSlotId: 1, targetSlotId: 2,
    heirName: 'Tesh', originLabel: 'Enfant des Sources', onConfirm() {}, onCancel() {} });
  assert.match(html, /data-succession-status="active"/); assert.match(html, /role="alert"/);
  assert.match(html, /disabled="" data-succession-accept/); assert.equal(JSON.stringify(source), before);
});
