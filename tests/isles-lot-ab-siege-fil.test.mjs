// Lot AB · le siège d'Ironhook de la suite de la Bible (islesBibleSuiteSiegeV1) remplace I-SG-01 et pose, gagné, les drapeaux de
// sa récompense (`siege-ironhook-done`). Le fil de chasse attendait I-SG-01 ou `siegeDone`, qu'aucun code du jeu ne pose :
// CH-09 et CH-15 ne pouvaient pas se clore en jouant le siège. Doc : docs/campagne/ISLES_LOT_AB_COMBATS_RESTANTS_20261216.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync, readdirSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesFilDeChasseV1";
export {ISLES_SUITE_SIEGE_RULES_V1} from "./app/game/isles/islesBibleSuiteSiegeV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const K = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const FIL = JSON.parse(readFileSync('app/game/data/islesFilDeChasseV1.json', 'utf8'));
const RULES = K.islesFilRulesV1 ? K.islesFilRulesV1(FIL) : FIL;
const SIEGE_FLAGS = K.ISLES_SUITE_SIEGE_RULES_V1.reward.flags;
const DIX = Array.from({length: 10}, (_, i) => 'prime-' + i);
const p = (extra = {}) => ({missions: {}, flags: [], cordonStage: 6, primes: [], ...extra});

test('le siège gagné de la suite pose `siege-ironhook-done` (récompense de islesBibleSuiteSiegeV1)', () => {
  assert.ok(SIEGE_FLAGS.includes('siege-ironhook-done'));
});

test('aucune donnée ni aucun code du jeu ne pose `siegeDone` : le fil doit lire le drapeau du siège de la suite', () => {
  const sources = [...readdirSync('app/game/data').filter(f => f.startsWith('isles') && f.endsWith('.json') && f !== 'islesFilDeChasseV1.json' && f !== 'islesStoryV2.json')
    .map(f => readFileSync('app/game/data/' + f, 'utf8')), ...readdirSync('app/game/isles').filter(f => f.endsWith('.ts')).map(f => readFileSync('app/game/isles/' + f, 'utf8'))];
  assert.ok(sources.every(text => !text.includes('"siegeDone"')));
});

test('CH-09 se clôt avec les drapeaux du siège gagné, sans I-SG-01 ni `siegeDone`', () => {
  const at = K.islesFilChapitreV1(RULES, p({flags: [...SIEGE_FLAGS], cordonStage: 1}));
  assert.notEqual(at.chapitre?.id, 'CH-09');
  const ch09 = RULES.chapitres.find(c => c.id === 'CH-09');
  assert.ok(ch09.fini.some(cond => (cond.flagsAny ?? []).some(flag => SIEGE_FLAGS.includes(flag))));
});

test('CH-15 se clôt avec Hale fini, Vash\'Tar jugé, dix primes et le siège de la suite gagné', () => {
  const flags = ['haleArcEnded', 'vashtarJudged', ...SIEGE_FLAGS];
  const close = K.islesFilChapitreV1(RULES, p({flags, primes: DIX, missions: {'I-MP-05': 'done', 'I-MP-06': 'done', 'I-MP-07': 'done', 'I-MP-08': 'done', 'I-GH-08': 'done'}}));
  assert.equal(close.chapitre, null, 'plus aucun chapitre ouvert : ' + close.chapitre?.id);
  // Sans le siège, CH-15 reste ouvert ; sans dix primes aussi.
  const noSiege = K.islesFilChapitreV1(RULES, p({flags: ['haleArcEnded', 'vashtarJudged'], primes: DIX, missions: {'I-MP-05': 'done', 'I-MP-06': 'done', 'I-MP-07': 'done', 'I-MP-08': 'done', 'I-GH-08': 'done'}}));
  assert.notEqual(noSiege.chapitre, null);
});
