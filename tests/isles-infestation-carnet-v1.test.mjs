// Lot I2 (Story ISLES-INFESTATION-I1-I2): the bestiary of the rite noted during a run and read in the carnet of the Bio-mask.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationRiteV1";
export * from "./app/game/isles/islesInfestationRewardsV1";
export {islesInfestationBestiaryCatalogV1} from "./app/game/isles/islesInfestationBestiaryV1";`,
resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const W = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const R = JSON.parse(await readFile('app/game/data/islesInfestationKitV1.json', 'utf8')).rewards;
const B = R.bestiary, catalog = W.islesInfestationBestiaryCatalogV1(), FORM = catalog[0].formId;
const near = (id, formId = FORM, x = 1) => ({id, formId, x, z: 0});
const observe = (bestiary, memory, more) => W.observeIslesInfestationBestiaryV1(bestiary, memory, {hunter: {x: 0, z: 0}, trackerOn: false, worldSeconds: 10, creatures: [], ...more}, R);

test('voir une forme la note une fois ; la revoir n’apprend rien de plus', () => {
  const memory = W.createIslesInfestationWatchMemoryV1();
  let bestiary = observe(W.createInfestationBestiaryV1(), memory, {creatures: [near('c1')]});
  assert.equal(bestiary.forms[FORM].seen, 1);
  const again = observe(bestiary, memory, {creatures: [near('c1')]});
  assert.equal(again, bestiary, 'même créature revue : même bestiaire');
  const other = observe(bestiary, memory, {creatures: [near('c2')]});
  assert.equal(other, bestiary, 'une autre créature de la même forme : la vue est plafonnée');
  const far = observe(W.createInfestationBestiaryV1(), W.createIslesInfestationWatchMemoryV1(), {creatures: [near('c3', FORM, B.watch.seenMeters + 1)]});
  assert.deepEqual(far.forms, {}, 'hors de vue : rien');
  assert.deepEqual(observe(W.createInfestationBestiaryV1(), W.createIslesInfestationWatchMemoryV1(), {creatures: [{id: 's', formId: null, x: 0, z: 0}]}).forms, {});
});

test('pister (pisteur allumé) et tuer font monter la fiche par paliers, dans la limite des plafonds', () => {
  const memory = W.createIslesInfestationWatchMemoryV1({[FORM]: 1});
  let bestiary = W.createInfestationBestiaryV1();
  bestiary = observe(bestiary, memory, {trackerOn: true, creatures: [near('a', FORM, B.watch.trackedMeters - 1), near('b', FORM, 2), near('c', FORM, 3)]});
  assert.equal(bestiary.forms[FORM].tracked, B.caps.tracked);
  bestiary = observe(bestiary, memory, {kills: {[FORM]: 1}});
  assert.equal(bestiary.forms[FORM].killed, 0, 'les morts déjà au registre au début de la partie ne comptent pas deux fois');
  bestiary = observe(bestiary, memory, {kills: {[FORM]: 6}});
  assert.equal(bestiary.forms[FORM].killed, B.caps.killed);
  const carnet = W.islesInfestationCarnetV1(bestiary, catalog, R);
  const entry = carnet.entries.find(item => item.formId === FORM);
  const points = B.points.seen + B.points.tracked * B.caps.tracked + B.points.killed * B.caps.killed;
  assert.equal(entry.points, points);
  const reached = B.tiers.filter(tier => points >= tier.at);
  assert.equal(entry.tierLabel, reached.at(-1).label);
  for (const tier of reached) for (const field of tier.reveals) if (field !== 'label' && field !== 'caste') assert.ok(entry.fields.some(item => item.id === field), field);
  assert.equal(carnet.entries[0].formId, FORM, 'les fiches connues d’abord');
  assert.equal(carnet.known, 1);
});

test('le carnet d’un chasseur qui n’a rien rencontré ne montre que des silhouettes inconnues', () => {
  const carnet = W.islesInfestationCarnetV1(W.createInfestationBestiaryV1(), catalog, R);
  assert.equal(carnet.known, 0);
  assert.equal(carnet.total, catalog.length);
  assert.equal(carnet.title, B.carnet.title);
  for (const entry of carnet.entries) { assert.equal(entry.label, B.unknown); assert.deepEqual(entry.fields, []); assert.equal(entry.text, B.carnet.unknownText); }
  assert.deepEqual(carnet.tiers.map(tier => tier.label), B.tiers.map(tier => tier.label));
});

test('l’écran de fin liste les fiches qui ont grandi depuis le début de la partie', () => {
  const start = W.createInfestationBestiaryV1(), memory = W.createIslesInfestationWatchMemoryV1({}, start);
  const during = observe(start, memory, {creatures: [near('c1')]});
  const ledger = W.recordInfestationDeedV1(W.createInfestationLedgerV1(), R, {type: 'kill', formId: FORM, caste: 'guard'});
  const profile = {honor: 0, trophies: [], infestationBestiaryV1: during};
  const out = W.closeIslesInfestationRiteV1(profile, {runId: 'r', ledger, outcome: {result: 'victoire'}, difficulty: R.difficultyOrder[0], place: 'Île', worldSeconds: 1},
    {labelOf: id => id, catalog, bestiaryAtStart: memory.start});
  assert.deepEqual(out.summary.bestiary.map(item => item.formId), [FORM]);
  assert.equal(out.profile.infestationBestiaryV1.forms[FORM].trophy, 1);
});
