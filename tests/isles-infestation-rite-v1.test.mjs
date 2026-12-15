// Lots I1 + I2 (Story ISLES-INFESTATION-I1-I2): the close of the rite of Infestation on the profile of The Isles.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationRiteV1";
export * from "./app/game/isles/islesInfestationRewardsV1";
export {islesInfestationFormLabelOfV1, islesInfestationBestiaryCatalogV1} from "./app/game/isles/islesInfestationBestiaryV1";
export {defaultIslesProfileV1, migrateIslesProfileV1, loadIslesProfileV1, saveIslesProfileV1, ISLES_PROFILE_KEY_V1} from "./app/game/isles/islesSaveV1";`,
resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const W = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const R = JSON.parse(await readFile('app/game/data/islesInfestationKitV1.json', 'utf8')).rewards;
const EASY = R.difficultyOrder[0];
const kill = (more = {}) => ({type: 'kill', formId: 'forme-sanglier', caste: 'guard', rarity: 'common', ...more});
const QUEEN = kill({formId: 'reine-mere', caste: 'queen', queen: true});
const ledgerOf = deeds => deeds.reduce((ledger, deed) => W.recordInfestationDeedV1(ledger, R, deed), W.createInfestationLedgerV1());
const labelOf = id => ({'forme-sanglier': 'Fouisseur des sangliers', 'reine-mere': 'Mère des sables'})[id] ?? id;
const run = (more = {}) => ({runId: 'run-1', ledger: ledgerOf([kill(), kill(), QUEEN, {type: 'egg'}]), outcome: {result: 'victoire'}, difficulty: EASY,
  place: 'Halcyon Cay', worldSeconds: 3600, ...more});
const memory = () => { const map = new Map(); return {getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value)}; };

test('un rite gagné crédite l’honneur du registre au profil, une seule fois', () => {
  const profile = W.defaultIslesProfileV1();
  const first = W.closeIslesInfestationRiteV1(profile, run(), {labelOf});
  const expected = W.infestationHonorReportV1(R, run().ledger, {victory: true, difficulty: EASY}).total;
  assert.ok(expected > 0);
  assert.equal(first.summary.credited, true);
  assert.equal(first.summary.honor, expected);
  assert.equal(first.profile.honor, expected);
  assert.equal(first.profile.infestationCareerV1.runs, 1);
  assert.equal(first.profile.infestationCareerV1.queens, 1);
  assert.deepEqual(first.profile.infestationRitesClosedV1, ['run-1']);
  assert.equal(profile.honor, 0, 'le profil donné n’est pas modifié');
  const again = W.closeIslesInfestationRiteV1(first.profile, run(), {labelOf});
  assert.equal(again.summary.credited, false);
  assert.equal(again.summary.honor, 0);
  assert.equal(again.profile, first.profile, 'rien n’est crédité une seconde fois');
  assert.ok(again.summary.lines.length > 0, 'l’écran de fin garde les lignes du registre');
});

test('pas de double comptage au rechargement du profil', () => {
  const storage = memory();
  const first = W.closeIslesInfestationRiteV1(W.defaultIslesProfileV1(), run(), {labelOf});
  assert.equal(W.saveIslesProfileV1(storage, first.profile), true);
  const reloaded = W.loadIslesProfileV1(storage).profile;
  assert.equal(reloaded.honor, first.profile.honor);
  assert.deepEqual(reloaded.infestationCareerV1, first.profile.infestationCareerV1);
  assert.equal(reloaded.trophies.length, first.profile.trophies.length);
  const again = W.closeIslesInfestationRiteV1(reloaded, run(), {labelOf});
  assert.equal(again.summary.credited, false);
  assert.equal(again.profile.honor, first.profile.honor);
  assert.equal(again.profile.trophies.length, first.profile.trophies.length);
  // A new run is credited.
  const next = W.closeIslesInfestationRiteV1(reloaded, run({runId: 'run-2'}), {labelOf});
  assert.equal(next.summary.credited, true);
  assert.equal(next.profile.infestationCareerV1.runs, 2);
});

test('rien n’est crédité si la partie est abandonnée ou sans identifiant', () => {
  const profile = W.defaultIslesProfileV1();
  for (const abandoned of [run({outcome: null}), run({runId: ''})]) {
    const out = W.closeIslesInfestationRiteV1(profile, abandoned, {labelOf});
    assert.equal(out.summary, null);
    assert.equal(out.profile, profile);
  }
});

test('une défaite crédite les faits accomplis, sans la victoire', () => {
  const out = W.closeIslesInfestationRiteV1(W.defaultIslesProfileV1(), run({outcome: {result: 'defaite'}}), {labelOf});
  assert.equal(out.summary.result, 'defaite');
  assert.ok(!out.summary.lines.some(line => line.id === 'victory'));
  assert.equal(out.profile.infestationCareerV1.victories[EASY] ?? 0, 0);
});

test('trophées : un crâne par forme, une crête pour la reine, la provenance est le lieu de la prise', () => {
  const out = W.closeIslesInfestationRiteV1(W.defaultIslesProfileV1(), run(), {labelOf});
  assert.equal(out.profile.trophies.length, 2, 'deux formes tuées : deux trophées, même si le sanglier est tombé deux fois');
  const byKind = Object.fromEntries(out.profile.trophies.map(item => [item.kind, item]));
  assert.equal(byKind[R.trophy.kindPrefix + 'forme-sanglier'].label, R.trophy.skull.replace('{form}', 'Fouisseur des sangliers'));
  assert.equal(byKind[R.trophy.kindPrefix + 'reine-mere'].label, R.trophy.queen.replace('{form}', 'Mère des sables'));
  assert.equal(byKind[R.trophy.kindPrefix + 'reine-mere'].honor, R.trophy.queenHonor);
  for (const trophy of out.profile.trophies) { assert.equal(trophy.place, 'Halcyon Cay'); assert.equal(trophy.takenAtSeconds, 3600); }
  assert.equal(new Set(out.profile.trophies.map(item => item.id)).size, 2);
  assert.deepEqual(out.summary.trophies.map(item => item.place), ['Halcyon Cay', 'Halcyon Cay']);
  // The hall of the ship reads them from the profile's trophies (the store the trophy room arranges).
  const hall = W.infestationTrophyHallV1(R, out.profile.trophies);
  assert.deepEqual(hall.map(item => item.formId).sort(), ['forme-sanglier', 'reine-mere']);
  // They survive the save (kind, label, place).
  const kept = W.migrateIslesProfileV1(JSON.parse(JSON.stringify(out.profile)));
  assert.deepEqual(kept.trophies, out.profile.trophies);
});

test('le registre garde le trophée le plus digne d’une forme et se relit', () => {
  const ledger = ledgerOf([kill({formId: 'x'}), kill({formId: 'x', queen: true}), kill({formId: 'x'})]);
  assert.equal(ledger.trophies.x, 'queen');
  assert.deepEqual(W.normalizeInfestationLedgerV1(JSON.parse(JSON.stringify(ledger))), ledger);
  assert.equal(W.normalizeInfestationLedgerV1({...ledger, trophies: {x: 'tiara'}}), null);
  const old = {version: 1, lines: {}, forms: {}};
  assert.deepEqual(W.normalizeInfestationLedgerV1(old), old, 'un registre d’avant les trophées se relit');
});

test('cosmétiques débloqués par le rite, nommés à l’écran de fin', () => {
  const out = W.closeIslesInfestationRiteV1(W.defaultIslesProfileV1(), run(), {labelOf});
  const ids = out.summary.cosmetics.map(item => item.id);
  assert.ok(ids.includes('mark-semis') && ids.includes('mark-queen'));
  assert.deepEqual(out.profile.infestationCareerV1.cosmetics, ids);
  const twice = W.closeIslesInfestationRiteV1(out.profile, run({runId: 'run-2'}), {labelOf});
  assert.ok(!twice.summary.cosmetics.some(item => ids.includes(item.id)), 'un cosmétique n’est donné qu’une fois');
});

test('en salle, seuls les faits du joueur local comptent (sa ligne du tableau, sans trophée)', () => {
  assert.deepEqual(W.infestationRoomLedgerV1(R, null), W.createInfestationLedgerV1());
  const ledger = W.infestationRoomLedgerV1(R, {kills: 5, queens: 1, hosts: 2});
  assert.equal(ledger.lines.kills.count, 4);
  assert.equal(ledger.lines.queen.count, 1);
  assert.equal(ledger.lines.mercy.count, 2);
  const out = W.closeIslesInfestationRiteV1(W.defaultIslesProfileV1(), run({ledger}), {labelOf});
  assert.equal(out.profile.trophies.length, 0);
  assert.equal(out.profile.infestationCareerV1.kills, 5);
});

test('le crâne pris enseigne le bestiaire, et les champs additifs se relisent (corrompus : écartés)', () => {
  const catalog = W.islesInfestationBestiaryCatalogV1();
  const formId = catalog[0].formId, label = W.islesInfestationFormLabelOfV1();
  assert.equal(label(formId), catalog[0].label);
  assert.equal(label('standard:reine'), 'Reine de ruche');
  assert.equal(label('inconnue'), 'inconnue');
  const out = W.closeIslesInfestationRiteV1(W.defaultIslesProfileV1(), run({ledger: ledgerOf([kill({formId})])}), {labelOf: label, catalog});
  assert.equal(out.profile.infestationBestiaryV1.forms[formId].trophy, 1);
  assert.deepEqual(out.summary.bestiary.map(item => item.formId), [formId]);
  const kept = W.migrateIslesProfileV1(JSON.parse(JSON.stringify(out.profile)));
  assert.deepEqual(kept.infestationBestiaryV1, out.profile.infestationBestiaryV1);
  const broken = W.migrateIslesProfileV1({...out.profile, infestationCareerV1: {version: 2}, infestationBestiaryV1: 'x', infestationRitesClosedV1: 7});
  assert.equal(broken.infestationCareerV1, undefined);
  assert.equal(broken.infestationBestiaryV1, undefined);
  assert.equal(broken.infestationRitesClosedV1, undefined);
  assert.equal(W.migrateIslesProfileV1({}).infestationCareerV1, undefined, 'un ancien profil reste sans champ du rite');
});
