import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const load = async file => {
  const bundled = await build({stdin: {contents: `export * from "./app/game/isles/${file}";`, resolveDir: process.cwd(), loader: 'ts'},
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
  return import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
};
const S = await load('islesBibleSuiteRewardsV1');
const B = await load('islesBibleRuntimeV1');
const annexes = JSON.parse(readFileSync('app/game/data/islesStoryAnnexesV2.json', 'utf8'));
const travel = JSON.parse(readFileSync('app/game/data/islesHunterTravelV1.json', 'utf8'));

const kill = more => ({id: 'k1', kind: 'animal', type: 'alligator', armed: false, blade: false, fault: false, ...more});

test('every lair a side mission gives is a lair of the ship data (canonical ids)', () => {
  const ids = travel.lairs.map(lair => lair.id);
  const given = annexes.annexes.map(annex => annex.reward?.lair).filter(Boolean);
  assert.deepEqual(given.sort(), ['ember-tunnel', 'frost-baleiniere', 'saltmarsh-cabane', 'shallows-meridian']);
  for (const id of given) assert.ok(ids.includes(id), id);
});

test('the runtime effects carry the reward fields, empty on a quiet frame', () => {
  const rt = B.createIslesBibleRuntimeV1();
  const out = B.stepIslesBibleRuntimeV1(rt, {dt: 1, nowMs: Date.parse('2026-12-13T12:00:00Z'), worldSeconds: 100, day: 0, hour: 12, hunter: {x: 0, z: 0},
    zoneAt: () => null, inside: null, island: 'verdant', night: false, weather: 'clair', reputation: 1, faults: 0, missionsDone: {}, alert: 0});
  assert.equal(out.effects.fragments, 0);
  assert.equal(out.effects.components, 0);
  assert.deepEqual([out.effects.lairs, out.effects.trials, out.effects.revealMap], [[], [], []]);
});

test('drops: apex gives bone and leather, birds and faulty kills nothing, the same seed the same roll', () => {
  const a = S.islesSuiteKillDropV1(kill(), 'seed');
  assert.ok(a.bone >= 3 && a.bone <= 4 && a.leather >= 3 && a.leather <= 4, JSON.stringify(a));
  assert.deepEqual(S.islesSuiteKillDropV1(kill(), 'seed'), a);
  assert.deepEqual(S.islesSuiteKillDropV1(kill({type: 'perroquet'}), 'seed'), {bone: 0, leather: 0, components: 0, fragments: 0});
  assert.deepEqual(S.islesSuiteKillDropV1(kill({fault: true}), 'seed'), {bone: 0, leather: 0, components: 0, fragments: 0});
  const legend = S.islesSuiteKillDropV1(kill({legendary: 'machoire-noire'}), 'seed');
  assert.equal(legend.bone, a.bone * 2);
  const blade = S.islesSuiteKillDropV1(kill({blade: true}), 'seed');
  assert.equal(blade.leather, a.leather + 1);
});

test('drops: armed humans give components; the unarmed and children never give anything', () => {
  const armed = S.islesSuiteKillDropV1(kill({kind: 'person', type: 'contrebandier', armed: true}), 'seed');
  assert.ok(armed.components >= 1 && armed.components <= 2);
  assert.equal(S.islesSuiteKillDropV1(kill({kind: 'person', type: 'contrebandier', armed: false}), 'seed').components, 0);
  for (const type of ['lyceen', 'enfant']) assert.equal(S.islesSuiteKillDropV1(kill({kind: 'person', type, armed: true}), 'seed').components, 0);
});

test('the mean drop of an apex over many seeds stays near its table (3 + 0.5)', () => {
  let bone = 0;
  for (let i = 0; i < 2000; i++) bone += S.islesSuiteKillDropV1(kill({id: 'k' + i}), 'world').bone;
  assert.ok(Math.abs(bone / 2000 - 3.5) < 0.06, String(bone / 2000));
});

test('rewards: fragments counted, components added, lair opened as a ship destination, trial unlocked, map revealed', () => {
  let s = S.createIslesSuiteRewardsV1();
  const out = S.applyIslesSuiteRewardV1(s, {fragments: 1, components: 3, lairs: ['shallows-meridian', 'no-such-lair'], trials: ['passes-des-shallows'], revealMap: ['verdant']});
  s = out.state;
  assert.deepEqual(s.materials, {bone: 0, leather: 0, components: 3, fragments: 1});
  assert.deepEqual(s.lairs, {'shallows-meridian': 0});
  assert.deepEqual(s.trials, ['passes-des-shallows']);
  assert.ok(S.islesSuiteIslandRevealedV1(s, 'verdant') && !S.islesSuiteIslandRevealedV1(s, 'frost-isle'));
  assert.deepEqual(S.islesSuiteShipDestinationsV1(s).map(lair => lair.id), ['shallows-meridian']);
  assert.ok(out.notes.some(note => note.startsWith('Repaire gagné')));
  // Twice the same reward: no double lair, no double trial.
  const again = S.applyIslesSuiteRewardV1(s, {lairs: ['shallows-meridian'], trials: ['passes-des-shallows']}).state;
  assert.deepEqual([again.lairs, again.trials], [s.lairs, s.trials]);
  // Ember's crater reveals the whole archipelago.
  assert.ok(S.islesSuiteIslandRevealedV1(S.applyIslesSuiteRewardV1(s, {revealMap: ['ember']}).state, 'frost-isle'));
});

test('lair upgrades: three levels, growing costs, one service each', () => {
  const levels = S.ISLES_SUITE_REWARDS_RULES_V1.upgrades.levels;
  assert.equal(levels.length, 3);
  for (let i = 1; i < 3; i++) for (const k of ['bone', 'leather', 'components']) assert.ok(levels[i].cost[k] > levels[i - 1].cost[k]);
  let s = S.applyIslesSuiteRewardV1(S.createIslesSuiteRewardsV1(), {lairs: ['ember-tunnel']}).state;
  assert.deepEqual(S.islesSuiteLairServicesV1(s, 'ember-tunnel').services, ['travel']);
  assert.equal(S.canUpgradeIslesSuiteLairV1(s, 'ember-tunnel').ok, false);
  assert.equal(S.canUpgradeIslesSuiteLairV1(s, 'verdant-chutes').reason, 'Repaire inconnu.');
  s = S.addIslesSuiteMaterialsV1(s, {bone: 26, leather: 23, components: 16});
  for (const service of ['heal', 'recharge', 'trophies']) {
    const up = S.upgradeIslesSuiteLairV1(s, 'ember-tunnel');
    assert.ok(up.upgraded, up.message);
    s = up.state;
    assert.equal(S.islesSuiteLairServicesV1(s, 'ember-tunnel').services.at(-1), service);
  }
  assert.deepEqual(s.materials, {bone: 0, leather: 0, components: 0, fragments: 0});
  assert.equal(S.upgradeIslesSuiteLairV1(s, 'ember-tunnel').upgraded, false);
  const top = S.islesSuiteLairServicesV1(s, 'ember-tunnel');
  assert.deepEqual([top.trophySlots, top.shipCallFactor], [1, 0.75]);
  // A lair discovered by walking in can be upgraded too, and Calder's roof never gives travel.
  assert.equal(S.islesSuiteLairLevelV1(s, 'verdant-chutes', ['verdant-chutes']), 0);
  assert.deepEqual(S.islesSuiteLairServicesV1(S.createIslesSuiteRewardsV1(), 'calder-toit', ['calder-toit']).services, []);
});

test('normalize repairs a kept state and the sink of every lair is known', () => {
  const s = S.normalizeIslesSuiteRewardsV1({materials: {bone: -3, leather: 5000, components: 2.7, fragments: 80}, lairs: {'ember-tunnel': 9, nowhere: 1}, trials: ['a', 'a', 3]});
  assert.deepEqual(s, {materials: {bone: 0, leather: 999, components: 2, fragments: 50}, lairs: {'ember-tunnel': 3}, trials: ['a'], revealed: []});
  assert.ok(S.islesSuiteRewardsEmptyV1(S.normalizeIslesSuiteRewardsV1(null)));
  assert.deepEqual(S.islesSuiteUpgradeSinkV1(), {bone: 26 * travel.lairs.length, leather: 23 * travel.lairs.length, components: 16 * travel.lairs.length});
});
