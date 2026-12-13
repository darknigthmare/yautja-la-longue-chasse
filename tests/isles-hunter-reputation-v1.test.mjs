import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesHunterReputationV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesHunterReputationV1.json', 'utf8'));
const free = JSON.parse(await readFile('app/game/data/islesFreeHuntV1.json', 'utf8'));
const types = await readFile('app/game/types.ts', 'utf8');
const LEVELS = free.reputation.length, LAST = rules.levels.length;
/** Members of a union of string literals declared in app/game/types.ts. */
function union(name) {
  const found = types.match(new RegExp('export type ' + name + '\\s*=([^;]+);'));
  assert.ok(found, name + ' est déclaré');
  return [...found[1].matchAll(/"([^"]+)"/g)].map(item => item[1]);
}
const all = [...rules.levels.flatMap(entry => entry.rewards), ...rules.special];

test('the data gives a tint, an engraving and more at each of the ten levels, without any problem', () => {
  assert.equal(LAST, LEVELS, 'autant de niveaux que de seuils d’honneur');
  assert.deepEqual(R.validateIslesHunterReputationRulesV1(rules), []);
  for (const entry of rules.levels) {
    assert.ok(entry.rewards.some(item => item.slot === 'camouflage'));
    assert.ok(entry.rewards.some(item => item.slot === 'maskEngraving'));
  }
});

test('the rewards are existing cosmetics of the creator and new ones', () => {
  assert.ok(all.some(item => item.source === 'existing'));
  assert.ok(all.some(item => item.source === 'new'));
  const catalogue = {armorTint: union('ArmorTintId'), dreadTint: union('DreadTintId'), laserColor: union('LaserColorId'), trophyAdornment: union('TrophyAdornmentId')};
  for (const [slot, ids] of Object.entries(catalogue)) assert.deepEqual(rules.existing[slot], ids, slot + ' suit app/game/types.ts');
  for (const item of all.filter(entry => entry.source === 'existing')) assert.ok(catalogue[item.slot].includes(item.ref), item.id);
  // Every existing cosmetic that is not a starting value is given by some level.
  for (const [slot, ids] of Object.entries(catalogue)) for (const ref of ids) {
    if (rules.free[slot] !== ref) assert.ok(all.some(item => item.slot === slot && item.ref === ref), slot + ' ' + ref + ' est une récompense');
  }
});

test('no cosmetic carries a number of the game', () => {
  for (const item of all) for (const [field, value] of Object.entries(item)) assert.equal(typeof value, 'string', item.id + '.' + field);
  const tampered = {...rules, special: [{...rules.special[0], damage: 5}]};
  assert.match(R.validateIslesHunterReputationRulesV1(tampered).join(' '), /champ interdit damage/);
});

test('the validation names what is wrong', () => {
  const broken = {...rules, levels: rules.levels.map((entry, index) => index === 0
    ? {...entry, rewards: [{id: 'x', slot: 'armorTint', source: 'existing', ref: 'pink', label: 'Rose'}, {id: 'x', slot: 'armorTint', source: 'existing', ref: rules.free.armorTint, label: 'Départ'}]} : entry)};
  const problems = R.validateIslesHunterReputationRulesV1(broken).join(' | ');
  assert.match(problems, /pas de camouflage/);
  assert.match(problems, /absent du catalogue/);
  assert.match(problems, /en double/);
  assert.match(problems, /valeur de départ/);
});

test('trophy slots and the size of the lair follow the present level', () => {
  for (let level = 1; level <= LAST; level++) {
    assert.equal(R.islesHunterTrophySlotsV1(rules, level), level * rules.trophySlotsPerLevel);
    assert.equal(R.islesHunterLairTierV1(rules, level), level * rules.lairTierPerLevel);
  }
  assert.equal(R.islesHunterTrophySlotsV1(rules, 0), rules.trophySlotsPerLevel);
  assert.equal(R.islesHunterTrophySlotsV1(rules, 99), LAST * rules.trophySlotsPerLevel);
  assert.equal(R.islesHunterTrophySlotsV1(rules, NaN), rules.trophySlotsPerLevel);
});

test('rising gives the rewards of every level passed, once', () => {
  const start = R.createIslesHunterReputationV1();
  assert.deepEqual(R.advanceIslesHunterReputationV1(rules, start, {level: 1, badBlood: false}).unlocked, [], 'le niveau 1 est acquis au départ');
  const up = R.advanceIslesHunterReputationV1(rules, start, {level: 3, badBlood: false});
  assert.deepEqual(up.unlocked, [...rules.levels[1].rewards, ...rules.levels[2].rewards]);
  assert.equal(up.save.best, 3);
  assert.equal(up.messages.length, up.unlocked.length + 1);
  const again = R.advanceIslesHunterReputationV1(rules, up.save, {level: 3, badBlood: false});
  assert.equal(again.save, up.save);
  assert.deepEqual(again.unlocked, []);
  assert.deepEqual(R.islesHunterReputationNextV1(rules, 3), rules.levels[3].rewards);
  assert.deepEqual(R.islesHunterReputationNextV1(rules, LAST), []);
});

test('a level lost to a fault keeps the cosmetics earned', () => {
  const save = {best: 4, special: []};
  const owned = R.islesHunterCosmeticsOwnedV1(rules, save, 2).map(item => item.id);
  for (const item of rules.levels[3].rewards) assert.equal(owned.includes(item.id), rules.keepOnLoss);
  const strict = {...rules, keepOnLoss: false};
  assert.ok(!R.islesHunterCosmeticsOwnedV1(strict, save, 2).some(item => item.id === rules.levels[3].rewards[0].id));
  assert.deepEqual(R.advanceIslesHunterReputationV1(rules, save, {level: 3, badBlood: false}).unlocked, [], 'remonter ne redonne rien');
});

test('a Bad Blood earns nothing new until his redemption', () => {
  const save = {best: 2, special: []};
  const exiled = R.advanceIslesHunterReputationV1(rules, save, {level: 5, badBlood: true});
  assert.equal(exiled.save, save);
  assert.deepEqual(exiled.unlocked, []);
  const redeemed = R.advanceIslesHunterReputationV1(rules, save, {level: 5, badBlood: false});
  assert.equal(redeemed.unlocked.length, rules.levels.slice(2, 5).flatMap(entry => entry.rewards).length);
  const special = R.grantIslesHunterSpecialV1(rules, redeemed.save, 'redemption');
  assert.deepEqual(special.unlocked.map(item => item.id), rules.special.filter(item => item.when === 'redemption').map(item => item.id));
  assert.deepEqual(R.grantIslesHunterSpecialV1(rules, special.save, 'redemption').unlocked, [], 'une seule fois');
  assert.ok(R.islesHunterCosmeticsOwnedV1(rules, special.save, 5).some(item => item.id === rules.special[0].id));
});

test('the starting values are always wearable, a reward only once earned', () => {
  const start = R.createIslesHunterReputationV1();
  for (const [slot, ref] of Object.entries(rules.free)) assert.ok(R.islesHunterCosmeticWearableV1(rules, start, 1, slot, ref));
  const late = rules.levels[LAST - 1].rewards.find(item => item.source === 'existing');
  assert.equal(R.islesHunterCosmeticWearableV1(rules, start, 1, late.slot, late.ref), false);
  assert.ok(R.islesHunterCosmeticWearableV1(rules, start, LAST, late.slot, late.ref));
  const tint = rules.levels[0].rewards.find(item => item.slot === 'camouflage');
  assert.ok(R.islesHunterCosmeticWearableV1(rules, start, 1, 'camouflage', tint.id));
});

test('a stored save is read back, and damaged data gives the start', () => {
  const save = {best: 6, special: [rules.special[0].id]};
  assert.deepEqual(R.normalizeIslesHunterReputationV1(JSON.parse(JSON.stringify(save)), rules), save);
  for (const raw of [null, 'x', [], {best: 'high', special: ['unknown', 4]}]) assert.deepEqual(R.normalizeIslesHunterReputationV1(raw, rules), R.createIslesHunterReputationV1());
  assert.equal(R.normalizeIslesHunterReputationV1({best: 99}, rules).best, LAST);
});
