// Lots I1 + I2 (Story ISLES-INFESTATION-I1-I2): the cosmetics of the rite in the armoury, worn in every mode of The Isles.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationRiteV1";
export * from "./app/game/isles/islesInfestationRewardsV1";
export {migrateIslesProfileV1, defaultIslesProfileV1} from "./app/game/isles/islesSaveV1";`,
resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const W = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const R = JSON.parse(await readFile('app/game/data/islesInfestationKitV1.json', 'utf8')).rewards;
const P = R.bestiary.parures;
const careerWith = (cosmetics, more = {}) => ({...W.createInfestationCareerV1(), cosmetics, ...more});

test('les neuf parures du rite (3 marques, 3 armures, 3 masques) sont dans l’armurerie, chacune nommant son fait', () => {
  const view = W.islesInfestationParuresVueV1(W.createInfestationCareerV1(), undefined, {difficultyLabel: id => id.toUpperCase()});
  assert.equal(view.length, 9);
  for (const slot of ['blood-mark', 'armor', 'mask']) assert.equal(view.filter(item => item.slot === slot).length, 3, slot);
  for (const item of view) {
    const cosmetic = R.cosmetics.find(c => c.id === item.id);
    assert.equal(item.unlocked, false);
    assert.ok(item.fact.startsWith(P.stats[cosmetic.unlock.stat]), item.fact);
    assert.ok(item.fact.endsWith(' : 0 / ' + cosmetic.unlock.atLeast), item.fact);
    assert.equal(item.slotLabel, P.slots[item.slot]);
    if (cosmetic.unlock.difficulty) assert.ok(item.fact.includes(cosmetic.unlock.difficulty.toUpperCase()));
  }
});

test('porter une parure gagnée, refuser une parure non gagnée, retirer', () => {
  const career = careerWith(['mark-semis', 'mark-queen']);
  const refused = W.porterIslesInfestationParureV1(undefined, career, 'mask-closed-hive');
  assert.equal(refused.ok, false);
  assert.deepEqual(refused.worn, {});
  assert.equal(W.porterIslesInfestationParureV1(undefined, career, 'inconnue').ok, false);
  const worn = W.porterIslesInfestationParureV1(undefined, career, 'mark-semis');
  assert.deepEqual(worn.worn, {'blood-mark': 'mark-semis'});
  const swapped = W.porterIslesInfestationParureV1(worn.worn, career, 'mark-queen');
  assert.deepEqual(swapped.worn, {'blood-mark': 'mark-queen'}, 'une parure par emplacement');
  const view = W.islesInfestationParuresVueV1(career, swapped.worn);
  assert.equal(view.find(item => item.id === 'mark-queen').worn, true);
  assert.equal(view.find(item => item.id === 'mark-semis').worn, false);
  assert.deepEqual(W.islesInfestationWornLabelsV1(swapped.worn), [R.cosmetics.find(c => c.id === 'mark-queen').label]);
  const off = W.retirerIslesInfestationParureV1(swapped.worn, 'blood-mark');
  assert.equal(off.ok, true);
  assert.deepEqual(off.worn, {});
  assert.equal(W.retirerIslesInfestationParureV1(off.worn, 'mask').ok, false);
});

test('les parures portées sont gardées par le profil des Îles, lues par tous ses modes, et jamais sans la carrière', () => {
  const profile = {...W.defaultIslesProfileV1(), infestationCareerV1: careerWith(['mark-semis', 'mask-twin-blood']),
    infestationWornV1: {'blood-mark': 'mark-semis', mask: 'mask-twin-blood'}};
  const kept = W.migrateIslesProfileV1(JSON.parse(JSON.stringify(profile)));
  assert.deepEqual(kept.infestationWornV1, profile.infestationWornV1);
  const forged = W.migrateIslesProfileV1({...profile, infestationWornV1: {'blood-mark': 'mark-seven-queens', armor: 'mark-semis', mask: 'mask-twin-blood'}});
  assert.deepEqual(forged.infestationWornV1, {mask: 'mask-twin-blood'}, 'non gagnée ou mauvais emplacement : écartée');
  assert.equal(W.migrateIslesProfileV1({...profile, infestationCareerV1: undefined}).infestationWornV1, undefined);
});
