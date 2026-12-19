// ISLES-BIBLE-SUITE2: the world event of the season, the legendaries of the season and the rise at the last lair
// (docs/isles/bible-couverture-suite2.md; MODE_THE_ISLES_20261121.md 11.4, 18.1, 18.2).
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: [
  'export * from "./app/game/isles/islesBibleSuite2V1";',
  'export * from "./app/game/isles/islesSeasonsV1";',
  'export * from "./app/game/isles/islesSeasonEventsV1";',
  'export * from "./app/game/isles/islesEventsV1";',
  'export * from "./app/game/isles/islesFaunaV1";'].join('\n'), resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync(`app/game/data/${name}.json`, 'utf8'));
const R = A.ISLES_SUITE2_RULES_V1, events = json('islesSeasonEventsV1'), seasons = json('islesSeasonsV1'), living = json('islesLivingWorldV1');
const SEED = 1234;
const mode = readFileSync('app/game/IslesModeV1.tsx', 'utf8');

test('data: every value of the suite 2 is in its JSON, and the module reads it', () => {
  const data = json('islesBibleSuite2V1');
  assert.deepEqual(R, {...R, ...data});
  assert.ok(data.seasonLegendaries.chance > 0 && data.seasonLegendaries.chance <= 1);
  assert.ok(data.respawn.graceLeaveFactor > 1);
  assert.match(data.respawn.text, /\{lair\}/);
});

test('season event: on 14 December 2026 the season is the hurricane, and its standing state is under way', () => {
  const now = A.islesSeasonAtV1(seasons, Date.parse('2026-12-14T12:00:00Z'));
  assert.equal(now.season.id, 'ouragan');
  const got = A.islesSuite2SeasonEventsV1(R, events, now.season.id, 10, SEED);
  assert.ok(got.active.some(event => event.rule.id === 'ouragan' && event.standing));
  assert.ok(got.facets.length > 0 && got.facets.every(facet => A.islesSuite2IsSeasonFacetV1(facet.rule.id, events)));
  assert.ok(got.key.includes('ouragan+'));
  // Out of its season the hurricane is not there; the meeting of the wheel (a whole-year annex) may be.
  const none = A.islesSuite2SeasonEventsV1(R, events, 'eruption', 10, SEED);
  assert.ok(!none.active.some(event => event.rule.id === 'ouragan'));
});

test('season event: forced, the storm wall stops the ferries, forces the weather and brings its hazard', () => {
  const rule = events.list.find(item => item.id === 'ouragan'), wall = rule.surge.phases.findIndex(phase => phase.id === 'mur');
  const at = 100 + rule.surge.phases[wall].from * rule.surge.hours + 0.01;
  const got = A.islesSuite2SeasonEventsV1(R, events, 'ouragan', at, SEED, {ouragan: 100});
  const surge = got.active.find(event => event.rule.id === 'ouragan').surge;
  assert.equal(surge.phase.id, 'mur');
  assert.ok(got.stops.includes('ferry'));
  // The facets are events of islesEventsV1: its weather and hazard functions read them as they are.
  const islands = got.facets.map(facet => facet.rule.island);
  const weatherIsland = islands.find(island => A.islesEventWeatherV1(got.facets, island));
  assert.ok(weatherIsland, 'one island has its weather forced by the storm');
  assert.ok(got.facets.some(facet => facet.rule.hazard));
  // The phase change is told once in the log.
  const before = A.islesSuite2SeasonEventsV1(R, events, 'ouragan', 100.01, SEED, {ouragan: 100});
  const lines = A.islesSuite2SeasonLogV1(before.active, got.active);
  assert.deepEqual(lines, [rule.surge.phases[wall].text]);
  // Holding the transports can be switched off in the data.
  assert.deepEqual(A.islesSuite2SeasonEventsV1({...R, seasonEvents: {...R.seasonEvents, holdTransports: false}}, events, 'ouragan', at, SEED, {ouragan: 100}).stops, []);
  assert.equal(A.islesSuite2SeasonEventsV1({...R, seasonEvents: {enabled: false, holdTransports: true}}, events, 'ouragan', at, SEED, {ouragan: 100}).facets.length, 0);
});

test('season event: a facet id is never taken for an event of the archipelago', () => {
  for (const rule of living.events?.list ?? []) assert.equal(A.islesSuite2IsSeasonFacetV1(rule.id, events), false, rule.id);
  assert.equal(A.islesSuite2IsSeasonFacetV1('ouragan:saltmarsh:mur', events), true);
});

test('season legendaries: the animals of the season, shaped like the legendaries of the islands; the human ones are left out', () => {
  const hurricane = seasons.list.find(season => season.id === 'ouragan');
  const legends = A.islesSuite2SeasonLegendsV1(R, hurricane);
  assert.deepEqual(legends.map(legend => legend.id), ['mere-bayou-enragee', 'rodeur-des-crues']);
  for (const legend of legends) {
    assert.ok(living.species[legend.species], legend.species + " is a species of the fauna");
    assert.equal(legend.chance, R.seasonLegendaries.chance);
    assert.equal(legend.health, R.seasonLegendaries.health);
    assert.equal(legend.damage, R.seasonLegendaries.damage);
    assert.equal(legend.honor, hurricane.legendaries.find(item => item.id === legend.id).honor);
  }
  const mutiny = seasons.list.find(season => season.id === 'mutinerie');
  assert.deepEqual(A.islesSuite2SeasonLegendsV1(R, mutiny), [], 'named humans are not animals');
  assert.deepEqual(A.islesSuite2SeasonLegendsV1(R, null), []);
  // Every season legend is an adult animal of the fauna: never a child, never a young of its group.
  for (const season of seasons.list) for (const legend of A.islesSuite2SeasonLegendsV1(R, season)) {
    assert.ok(!/enfant|lyceen|jeune|petit/.test(legend.id + legend.species), legend.id);
  }
});

test('season legendaries: due only on their island, the day they are met, near their zone, untaken and absent', () => {
  const legend = A.islesSuite2SeasonLegendsV1(R, seasons.list[0])[0];
  const ok = {island: legend.island, taken: [], metToday: true, zone: {x: 0, z: 0}, hunter: {x: 10, z: 0}, present: false};
  assert.equal(A.islesSuite2LegendDueV1(R, legend, ok), true);
  assert.equal(A.islesSuite2LegendDueV1(R, legend, {...ok, island: 'verdant'}), false);
  assert.equal(A.islesSuite2LegendDueV1(R, legend, {...ok, taken: [legend.id]}), false);
  assert.equal(A.islesSuite2LegendDueV1(R, legend, {...ok, metToday: false}), false);
  assert.equal(A.islesSuite2LegendDueV1(R, legend, {...ok, present: true}), false);
  assert.equal(A.islesSuite2LegendDueV1(R, legend, {...ok, hunter: {x: R.seasonLegendaries.approachMeters + 1, z: 0}}), false);
  // The draw of the day is that of the islands, deterministic, with the index offset.
  const day = d => A.islesFaunaLegendaryDayV1(legend, R.seasonLegendaries.dayIndexOffset, d, SEED);
  assert.equal(day(3), day(3));
  assert.ok(Array.from({length: 60}, (_, d) => day(d)).some(Boolean));
});

test('respawn: the hunter rises at the last lair visited, else at his arrival point', () => {
  const lairs = [{x: 0, z: 0, text: 'Repaire A'}, {x: 500, z: 0, text: 'Repaire B'}], radius = 12;
  let s = A.createIslesSuite2RespawnV1();
  const none = A.islesSuite2RespawnV1(R, s, {x: 7, z: 7});
  assert.deepEqual(none.at, {x: 7, z: 7});
  assert.equal(none.state.grace, false);
  s = A.stepIslesSuite2RespawnV1(R, s, lairs, {x: 3, z: 0}, radius);
  assert.equal(s.lastLair.text, 'Repaire A');
  s = A.stepIslesSuite2RespawnV1(R, s, lairs, {x: 200, z: 0}, radius);
  s = A.stepIslesSuite2RespawnV1(R, s, lairs, {x: 498, z: 2}, radius);
  assert.equal(s.lastLair.text, 'Repaire B');
  const rose = A.islesSuite2RespawnV1(R, s, {x: 7, z: 7});
  assert.deepEqual(rose.at, {x: 500, z: 0});
  assert.match(rose.text, /Repaire B/);
  assert.equal(rose.state.grace, true);
});

test('respawn: rising at a lair is not coming back alive; leaving and returning is', () => {
  const lairs = [{x: 0, z: 0, text: 'Repaire A'}], radius = 12;
  let s = A.stepIslesSuite2RespawnV1(R, A.createIslesSuite2RespawnV1(), lairs, {x: 0, z: 0}, radius);
  s = A.islesSuite2RespawnV1(R, s, {x: 99, z: 99}).state;
  assert.equal(A.islesSuite2LairClearsAlertV1(s), false);
  s = A.stepIslesSuite2RespawnV1(R, s, lairs, {x: radius * R.respawn.graceLeaveFactor - 1, z: 0}, radius);
  assert.equal(A.islesSuite2LairClearsAlertV1(s), false, 'still at the edge of the lair');
  s = A.stepIslesSuite2RespawnV1(R, s, lairs, {x: radius * R.respawn.graceLeaveFactor + 1, z: 0}, radius);
  assert.equal(A.islesSuite2LairClearsAlertV1(s), true);
  // Switched off in the data: the old behaviour (the caller's fallback, no grace).
  const off = A.islesSuite2RespawnV1({...R, respawn: {...R.respawn, enabled: false}}, s, {x: 4, z: 4});
  assert.deepEqual(off.at, {x: 4, z: 4});
  assert.equal(off.state.grace, false);
});

test('wiring: IslesModeV1 plays the three rules', () => {
  assert.match(mode, /from "\.\/isles\/islesBibleSuite2V1"/);
  assert.match(mode, /islesSuite2SeasonEventsV1\(/);
  assert.match(mode, /\[\.\.\.baseEvents, \.\.\.seasonEvents\.facets\]/);
  assert.match(mode, /islesSuite2SeasonLogV1\(/);
  assert.match(mode, /suite2Season\.stops\.includes\(v\.kind\)/);
  assert.match(mode, /islesSuite2SeasonLegendsV1\(/);
  assert.match(mode, /islesSuite2LegendDueV1\(/);
  assert.match(mode, /stepIslesSuite2RespawnV1\(/);
  assert.match(mode, /islesSuite2RespawnV1\(/);
  assert.match(mode, /islesSuite2LairClearsAlertV1\(/);
  // The legend of a kill is looked up among the season legendaries too.
  assert.match(mode, /suite2Legends\.find\(/);
});
