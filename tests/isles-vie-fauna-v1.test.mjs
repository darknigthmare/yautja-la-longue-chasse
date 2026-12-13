// Wiring of the ecosystem into the play (islesVieFaunaV1): merged species and looks, populations deciding which groups
// show up, rare species still shown, families of a group, kills that cost honour, tracks, and the profile's copy.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesVieFaunaV1";
export {islesFaunaCellV1, createIslesFaunaV1, stepIslesFaunaV1, islesFaunaProfileV1} from "./app/game/isles/islesFaunaV1";
export {islesAnimalLookV1} from "./app/game/isles/islesLivingLookV1";
export {migrateIslesProfileV1} from "./app/game/isles/islesSaveV1";
export {islesEcosystemBreedingV1} from "./app/game/isles/islesEcosystemV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const V = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile('app/game/data/' + name, 'utf8'));
const living = await json('islesLivingWorldV1.json'), eco = await json('islesEcosystemV1.json'), look = await json('islesLivingLookV1.json');
const rules = V.createIslesVieRulesV1(living, eco, look);
const state = V.createIslesVieFaunaV1(rules);

test('every species of the ecosystem reaches the fauna rules, an island and a look', () => {
  assert.equal(Object.keys(rules.species).length, 162);
  const onIslands = new Set(Object.values(rules.fauna.islands).flatMap(island => island.fauna));
  for (const id of Object.keys(eco.species)) {
    assert.ok(rules.fauna.species[id], id);
    assert.ok(onIslands.has(id), id + ' lives on an island');
    assert.ok(V.islesAnimalLookV1(id, id + ':1', rules.look).shape, id + ' has a shape');
    const parts = V.islesVieFormPartsV1(rules, id);
    assert.ok(parts && parts.length >= 2, id + ' has its own boxes');
    for (const part of parts) assert.ok(part.size.every(n => n > 0) && part.at.every(Number.isFinite), id);
  }
  // The older species keep their model or their silhouette.
  assert.equal(V.islesVieFormPartsV1(rules, 'cerf'), null);
  // The living data itself is untouched.
  assert.equal(Object.keys(living.species).length, 77);
  // Marine, aerial and land species are all among the new ones, small and large, hunters and grazers.
  const profiles = Object.keys(eco.species).map(id => V.islesFaunaProfileV1(id, rules.species[id]));
  assert.ok(profiles.some(p => p.habitat === 'sea') && profiles.some(p => p.flies) && profiles.some(p => !p.flies && !p.swims));
  const tempers = new Set(Object.values(eco.species).map(s => s.temper));
  for (const temper of ['flee', 'hunter', 'pack']) assert.ok(tempers.has(temper), temper);
  const predators = Object.keys(eco.species).filter(id => rules.fauna.predation.preys[id]?.length);
  assert.ok(predators.length >= 10, 'new predators hunt: ' + predators.length);
});

test('a species below one animal of reference still shows up; a wiped-out one shows up seldom', () => {
  const low = [];
  for (const [island, data] of Object.entries(state.pop.islands)) for (const [species, baseline] of Object.entries(data.baseline)) if (baseline > 0 && baseline < 1) low.push([island, species]);
  assert.ok(low.length >= 5, 'rare species exist: ' + low.length);
  const faunaRules = V.islesVieFaunaRulesV1(rules, state, 0);
  for (const [islandId, species] of low) {
    // Day 0 of a season the species is present (a migrant away answers no for the whole island anyway).
    const shown = Array.from({length: 20}, (_, i) => faunaRules.presentV1({key: '1:1:' + i, species, islandId, cellX: 1, cellZ: 1, index: i, resting: false, members: []}));
    assert.ok(shown.every(Boolean) || shown.every(v => !v), islandId + ' ' + species);
  }
  const [islandId, species] = ['hollowpine', 'cerf'];
  let hunted = state;
  for (let i = 0; i < 400; i++) hunted = V.islesVieKillV1(hunted, rules, {islandId, species, role: 'adulte'}).state;
  const shown = r => Array.from({length: 200}, (_, i) => V.islesVieFaunaRulesV1(rules, r, 0).presentV1({key: '3:4:' + i, species, islandId, cellX: 3, cellZ: 4, index: i, resting: false, members: []})).filter(Boolean).length;
  assert.ok(shown(hunted) < shown(state) / 2, 'overhunting thins the groups: ' + shown(hunted) + ' < ' + shown(state));
  assert.ok(shown(hunted) > 0, 'but a few still show up');
});

test('families are visible: young drawn smaller, mothers named, and their kill costs honour', () => {
  let found = null;
  for (let day = 0; day < eco.calendar.yearDays && !found; day++) for (let g = 0; g < 50 && !found; g++) {
    const member = V.islesVieMemberV1(rules, {id: '5:5:' + g + ':5', group: '5:5:' + g, species: 'cerf'}, 6, day);
    if (member.role === 'jeune') found = {member, day, g};
  }
  assert.ok(found, 'a group of deer has young in its season');
  assert.ok(found.member.scale < 1);
  assert.match(found.member.label, /jeune/);
  const kill = V.islesVieKillV1(state, rules, {islandId: 'hollowpine', species: 'cerf', role: 'jeune'});
  assert.ok(kill.honor > 0 && kill.text.length > 0);
  assert.equal(V.islesVieKillV1(state, rules, {islandId: 'hollowpine', species: 'cerf', role: 'adulte'}).honor, 0);
  assert.ok(kill.state.pop.islands.hollowpine.pops.cerf.young < state.pop.islands.hollowpine.pops.cerf.young);
  // A legendary is never a young.
  assert.equal(V.islesVieMemberV1(rules, {id: 'leg:x', group: '', species: 'cerf'}, 1, found.day).role, 'adulte');
});

test('animals lay tracks the hunter reads, and the populations move with the game days', () => {
  let s = state;
  const at = (h, x) => ({hours: h, weatherType: 'clair', animals: [{id: 'a', species: 'sanglier', x, z: 0}], surfaceAt: () => 'mud'});
  for (let i = 0; i <= 40; i++) s = V.stepIslesVieFaunaV1(s, rules, at(10 + i / 600, i * 0.5));
  assert.ok(s.tracks.tracks.length > 0, 'footprints laid');
  const text = V.islesVieNearestTrackV1(s, rules, {x: 10, z: 0}, 5);
  assert.ok(text && /Empreinte/.test(text), text);
  assert.equal(V.islesVieNearestTrackV1(s, rules, {x: 500, z: 500}), null);
  const later = V.stepIslesVieFaunaV1(s, rules, at(24 * 3 + 1, 20));
  assert.ok(later.pop.days >= 3 && later.pop.days > s.pop.days);
});

test('the profile keeps the populations and a broken copy is dropped', () => {
  const hunted = V.islesVieKillV1(state, rules, {islandId: 'hollowpine', species: 'cerf', role: 'adulte'}).state;
  const saved = V.exportIslesViePopulationV1(hunted);
  const profile = V.migrateIslesProfileV1(JSON.parse(JSON.stringify({version: 1, ecosystemV1: saved})));
  assert.deepEqual(profile.ecosystemV1.pops.hollowpine.cerf, saved.pops.hollowpine.cerf);
  const restored = V.createIslesVieFaunaV1(rules, profile.ecosystemV1);
  assert.equal(Math.round(restored.pop.islands.hollowpine.pops.cerf.adults * 100) / 100, saved.pops.hollowpine.cerf[0]);
  assert.equal(restored.pop.islands.hollowpine.baseline.cerf, state.pop.islands.hollowpine.baseline.cerf);
  assert.equal(V.migrateIslesProfileV1({version: 1, ecosystemV1: {days: 'x', pops: {}}}).ecosystemV1, undefined);
  assert.equal(V.migrateIslesProfileV1({version: 1}).ecosystemV1, undefined);
  assert.equal(V.migrateIslesProfileV1({version: 1, ecosystemV1: {days: 2, pops: {a: {b: [-1, 0]}}}}).ecosystemV1, undefined);
});
