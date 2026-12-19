// Lot AB · le Caporal (I-PNJ-29, islesStoryV2.json) attendait `siegeDone`, qu'aucun code ne pose : le siège gagné de la suite
// pose `siege-ironhook-done` (islesBibleSuiteSiegeV1). Sa condition lit maintenant ce drapeau, l'ancien restant accepté.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesStoryHuntV2";
export {ISLES_SUITE_SIEGE_RULES_V1} from "./app/game/isles/islesBibleSuiteSiegeV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const K = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const STORY = JSON.parse(readFileSync('app/game/data/islesStoryV2.json', 'utf8'));
const list = STORY.legendaries?.list ?? STORY.legendaries;
const caporal = list.find(item => item.id === 'le-caporal');
const rules = {legendaries: {...STORY.legendaries, list: [caporal]}};
const moment = flags => ({night: false, moonless: false, alert: 0, tide: 'low', zone: '', hour: 12, weather: null, hoursSinceRain: null, flags});

test('le siège gagné de la suite fait paraître le Caporal', () => {
  const flags = K.ISLES_SUITE_SIEGE_RULES_V1.reward.flags;
  assert.ok(flags.includes('siege-ironhook-done'));
  assert.equal(K.islesStoryLegendaryAppearsV2(rules, caporal, moment([...flags])), true);
});

test('l’ancien drapeau reste accepté ; sans siège, pas de Caporal', () => {
  assert.equal(K.islesStoryLegendaryAppearsV2(rules, caporal, moment(['siegeDone'])), true);
  assert.equal(K.islesStoryLegendaryAppearsV2(rules, caporal, moment([])), false);
  assert.equal(K.islesStoryLegendaryAppearsV2(rules, caporal, moment(['caporal-awake'])), false);
});
