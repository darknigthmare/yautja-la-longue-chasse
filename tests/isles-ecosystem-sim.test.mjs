import assert from 'node:assert/strict';
import test from 'node:test';
import {F, eco, rules, YEAR} from './isles-ecosystem-helpers.mjs';

const START = F.createIslesEcosystemPopulationV1(rules);
const HUNT_YEARS = 8, QUIET_YEARS = 25;
/** Runs `years` years, the hunter killing `perDay` animals of each species of `hunted` on `island` every day. */
function run(years, island = null, hunted = [], perDay = 0, role = 'adulte') {
  let state = START, honor = 0;
  const events = [];
  for (let day = 1; day <= years * YEAR; day++) {
    for (const species of hunted) { const kill = F.islesEcosystemRecordKillV1(state, rules, {islandId: island, species, count: perDay, role}); state = kill.state; honor += kill.honor; }
    const step = F.stepIslesEcosystemPopulationV1(state, rules, day);
    state = step.state; events.push(...step.events);
  }
  return {state, events, honor};
}
const ratio = (state, island, species) => F.islesEcosystemStatusV1(state, rules, island, species).ratio;
const followed = (island, species) => START.islands[island].baseline[species] >= 1;

test('without a hunter the ecosystem of every island stays stable for twenty-five years', () => {
  const {state, events} = run(QUIET_YEARS);
  let checked = 0;
  for (const [island, data] of Object.entries(state.islands)) for (const species of Object.keys(data.pops)) {
    if (!followed(island, species)) continue;
    const r = ratio(state, island, species); checked++;
    assert.ok(r > 0.8 && r < 1.25, island + ' ' + species + ' : ' + r.toFixed(2));
  }
  assert.ok(checked >= 300, 'populations suivies : ' + checked);
  assert.deepEqual(events.filter(e => e.type === 'status' && e.level !== 'commun'), [], 'aucune espèce ne se raréfie ni ne disparaît seule');
  assert.equal(state.days, QUIET_YEARS * YEAR);
});

test('the populations live through the seasons: births in their season, hunger at the end of winter', () => {
  let state = START, low = 1, high = 0, youngMax = 0, youngMin = Infinity;
  for (let day = 1; day <= YEAR; day++) {
    state = F.stepIslesEcosystemPopulationV1(state, rules, day).state;
    const island = state.islands.hollowpine;
    low = Math.min(low, island.resources.herbe); high = Math.max(high, island.resources.herbe);
    youngMax = Math.max(youngMax, island.pops.cerf.young); youngMin = Math.min(youngMin, island.pops.cerf.young);
  }
  assert.ok(high > low * 1.3, 'l’herbe pousse l’été et manque l’hiver');
  assert.ok(youngMax > youngMin * 1.5 && youngMax > 10, 'les faons naissent en une saison');
});

test('over-hunting the grazers of the savanna makes them rare and starves those that eat them', () => {
  const grazers = ['gnou', 'zebre', 'buffle', 'antilope', 'gazelle'], {state, events} = run(HUNT_YEARS, 'tallgrass', grazers, 3);
  for (const species of ['zebre', 'buffle', 'antilope', 'gazelle']) assert.ok(ratio(state, 'tallgrass', species) < 0.4, species + ' se raréfie');
  for (const species of ['lion', 'hyene', 'vautour']) assert.ok(ratio(state, 'tallgrass', species) < 0.4, species + ' suit ses proies');
  assert.ok(ratio(state, 'tallgrass', 'phacochere') > 1.2, 'une espèce épargnée profite de l’herbe et des fauves en moins');
  assert.ok(state.islands.tallgrass.resources.herbe > START.islands.tallgrass.resources.herbe * 1.2, 'l’herbe n’est plus broutée');
  assert.ok(events.some(e => e.type === 'status' && e.species === 'zebre' && e.level === 'rare' && e.text.includes('se fait rare')));
  assert.ok(events.some(e => e.type === 'status' && e.species === 'lion' && (e.level === 'rare' || e.level === 'très rare')));
  assert.equal(F.islesEcosystemStatusV1(state, rules, 'tallgrass', 'buffle').level, 'disparu');
  assert.equal(state.islands.tallgrass.kills.zebre, 3 * HUNT_YEARS * YEAR);
  // The other islands are untouched.
  assert.ok(Math.abs(ratio(state, 'hollowpine', 'cerf') - 1) < 0.2);
  // Rarity is seen in the field: most groups of the cells no longer show up.
  const shown = species => { let n = 0; for (let i = 0; i < 400; i++) if (F.islesEcosystemGroupPresentV1(state, rules, {key: i + ':7:0', species, islandId: 'tallgrass'}, 5)) n++; return n; };
  assert.ok(shown('zebre') < 40 && shown('pintade') > 300);
  assert.equal(F.islesEcosystemCensusV1(state, rules, 'tallgrass')[0].ratio <= 0.02, true);
});

test('killing the hunters of an island lets their prey swarm and strip the plants', () => {
  const {state} = run(HUNT_YEARS, 'hollowpine', ['loup', 'puma', 'ours-brun', 'lynx'], 1);
  assert.ok(ratio(state, 'hollowpine', 'loup') < 0.05);
  for (const species of ['cerf', 'elan', 'lapin', 'castor']) assert.ok(ratio(state, 'hollowpine', species) > 1.05, species + ' augmente : ' + ratio(state, 'hollowpine', species).toFixed(2));
  const before = START.islands.hollowpine.resources, after = state.islands.hollowpine.resources;
  assert.ok(after.feuillage < before.feuillage && after.herbe < before.herbe, 'les plantes sont plus broutées');
});

test('a population left alone comes back, slowly', () => {
  const hunted = run(3, 'frost-isle', ['renne'], 8).state, low = ratio(hunted, 'frost-isle', 'renne');
  assert.ok(low < 0.4);
  let state = hunted;
  for (let day = hunted.days + 1; day <= hunted.days + 10 * YEAR; day++) state = F.stepIslesEcosystemPopulationV1(state, rules, day).state;
  const back = ratio(state, 'frost-isle', 'renne');
  assert.ok(back > low + 0.3 && back < 1, 'dix ans plus tard : ' + back.toFixed(2));
});

test('killing young and mothers costs honour, and a mother takes her young with her', () => {
  let state = START;
  for (let day = 1; state.islands.hollowpine.pops.cerf.young < 20 && day <= YEAR; day++) state = F.stepIslesEcosystemPopulationV1(state, rules, day).state;
  const pop = state.islands.hollowpine.pops.cerf;
  const clean = F.islesEcosystemRecordKillV1(state, rules, {islandId: 'hollowpine', species: 'cerf'});
  assert.equal(clean.honor, 0); assert.equal(clean.text, ''); assert.equal(clean.orphans, 0);
  assert.equal(clean.state.islands.hollowpine.pops.cerf.adults, pop.adults - 1);
  assert.equal(state.islands.hollowpine.pops.cerf.adults, pop.adults, 'l’état passé n’est pas modifié');
  const mother = F.islesEcosystemRecordKillV1(state, rules, {islandId: 'hollowpine', species: 'cerf', role: 'mère'});
  assert.equal(mother.honor, eco.honor.mother); assert.equal(mother.orphans, 1);
  assert.equal(mother.state.islands.hollowpine.pops.cerf.young, pop.young - 1);
  const fawn = F.islesEcosystemRecordKillV1(state, rules, {islandId: 'hollowpine', species: 'cerf', role: 'jeune'});
  assert.equal(fawn.honor, eco.honor.young); assert.equal(fawn.state.islands.hollowpine.pops.cerf.adults, pop.adults);
  assert.ok(run(1, 'hollowpine', ['cerf'], 1, 'mère').honor <= eco.honor.mother * YEAR);
});

test('the simulation is cheap, deterministic, and catches up after an absence', () => {
  const again = F.createIslesEcosystemPopulationV1(rules);
  assert.deepEqual(again, START);
  assert.ok(JSON.stringify(START).length < 120000, 'l’état reste petit : ' + JSON.stringify(START).length);
  assert.equal(F.stepIslesEcosystemPopulationV1(START, rules, 0.5).state, START, 'rien avant un jour entier');
  const jump = F.stepIslesEcosystemPopulationV1(START, rules, 1000);
  assert.equal(jump.state.days, eco.population.maxCatchUpSteps * eco.population.stepDays);
  const started = performance.now();
  let state = START;
  for (let day = 1; day <= 200; day++) state = F.stepIslesEcosystemPopulationV1(state, rules, day).state;
  const perStep = (performance.now() - started) / 200;
  assert.ok(perStep < 20, 'un pas de tout l’archipel : ' + perStep.toFixed(2) + ' ms');
  const whole = F.islesEcosystemCapacityV1(rules, 'tallgrass', 'lion');
  assert.ok(whole.capacity > 2 && whole.capacity <= rules.profiles.lion.capacity && Math.abs(Object.values(whole.diet).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.equal(F.islesEcosystemCapacityV1(rules, 'tallgrass', 'narval'), null);
});
