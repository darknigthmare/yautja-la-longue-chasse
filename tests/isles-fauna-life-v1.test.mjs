import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesFaunaV1";
export * from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const rules = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const world = F.createArchipelagoWorldV1(source, 900, rules);
const T = F.ISLES_FAUNA_TUNING_V1, SEED = source.seed, STEP = 0.1, NOON = {hour: 12, day: 0}, CLEAR = rules.weatherTypes.clair;
const zonesOf = islandId => [...source.islands, ...source.islets].find(island => island.id === islandId)?.zones.map(zone => zone.id) ?? [];
/** An animal of a species placed by hand (a "legendary" with every factor at 1). */
const plain = (id, species) => ({id, name: rules.species[species].label, species, island: '', zone: '', chance: 0, health: 1, damage: 1, honor: 1});
const savanna = world.sites.find(site => site.id === '14.1');
/** A state with the given animals only: no cell is peopled (the scan waits). */
function scene(animals, hunterAt) {
  let state = F.createIslesFaunaV1(SEED);
  for (const [legend, at] of animals) state = F.islesFaunaSpawnLegendaryV1(state, rules, world, legend, at);
  return {...state, scanTimer: 1e9, scanCell: Math.floor(hunterAt.x / T.cellMeters) + ':' + Math.floor(hunterAt.z / T.cellMeters)};
}
function run(state, seconds, player, clock = NOON) {
  const events = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const out = F.stepIslesFaunaV1(state, rules, world, player, clock, CLEAR, STEP);
    state = out.state; events.push(...out.events);
  }
  return {state, events};
}

test('the data: predators and their preys, herds that migrate and legendaries are species of the islands they live on', () => {
  const lives = species => Object.values(rules.islands).some(island => island.fauna.includes(species));
  for (const [predator, preys] of Object.entries(rules.predation.preys)) {
    assert.ok(rules.species[predator] && ['hunter', 'pack'].includes(rules.species[predator].temper), predator);
    for (const prey of preys) {
      assert.ok(rules.species[prey], prey);
      assert.ok(Object.values(rules.islands).some(island => island.fauna.includes(predator) && island.fauna.includes(prey)) || !lives(predator), predator + ' et ' + prey + ' partagent une île');
    }
  }
  for (const species of Object.keys(rules.migration.meters)) assert.ok(rules.species[species]?.temper === 'flee' || rules.species[species]?.temper === 'charge-when-hurt', species);
  for (const legend of rules.legendaries) {
    assert.ok(rules.islands[legend.island].fauna.includes(legend.species), legend.id);
    assert.ok(zonesOf(legend.island).includes(legend.zone), legend.id + ' : zone');
    assert.ok(legend.health > 1 && legend.damage > 1 && legend.honor > 1 && legend.chance > 0 && legend.chance < 1);
  }
});

test('a cheetah hunts an antelope: the antelope runs from it, the cheetah catches it, eats on the spot, and the body counts as a kill', () => {
  const at = {x: savanna.x, z: savanna.z}, hunter = {x: at.x + 150, y: 0, z: at.z, cloaked: true, moving: false};
  const state = scene([[plain('t-guepard', 'guepard'), at], [plain('t-antilope', 'antilope'), {x: at.x + 25, z: at.z}]], hunter);
  const cheetah = state.animals.find(a => a.id === 'leg:t-guepard'), antelope = state.animals.find(a => a.id === 'leg:t-antilope');
  assert.ok(cheetah && antelope);
  let chased = false, fled = false;
  let s = state, events = [];
  for (let second = 0; second < 240 && !events.some(e => e.type === 'preyKilled'); second++) {
    const out = run(s, 1, hunter);
    s = out.state; events.push(...out.events);
    const c = s.animals.find(a => a.id === cheetah.id), p = s.animals.find(a => a.id === antelope.id);
    if (c.prey === antelope.id) chased = true;
    if (p.state === 'flee') fled = true;
  }
  const kill = events.find(e => e.type === 'preyKilled');
  assert.ok(chased, 'le guépard prend l’antilope pour proie');
  assert.ok(fled, 'l’antilope fuit le guépard');
  assert.deepEqual([kill?.predator, kill?.prey], ['guepard', 'antilope'], 'le guépard rattrape l’antilope (11 m/s contre 9,5)');
  const dead = s.animals.find(a => a.id === antelope.id), eater = s.animals.find(a => a.id === cheetah.id);
  assert.ok(dead.dead && dead.state === 'dead' && dead.id in s.killed, 'le corps reste et compte comme un animal tué');
  assert.equal(eater.state, 'feed');
  // It eats for its feedSeconds, then goes back to its quiet life.
  const meal = run(s, rules.predation.feedSeconds - 1, hunter).state;
  assert.equal(meal.animals.find(a => a.id === cheetah.id).state, 'feed');
  assert.notEqual(run(meal, 3, hunter).state.animals.find(a => a.id === cheetah.id).state, 'feed');
});

test('a lion alone cannot catch an antelope: it gives up after its seconds of chase; a predator that sees the hunter forgets its prey', () => {
  const at = {x: savanna.x + 400, z: savanna.z}, far = {x: at.x + 150, y: 0, z: at.z, cloaked: true, moving: false};
  let s = scene([[plain('t-lion', 'lion'), at], [plain('t-antilope2', 'antilope'), {x: at.x + 20, z: at.z}]], far);
  let chased = false, gaveUp = false;
  // The lion hunts at night (its active hours); the antelope too is awake then.
  const night = {hour: 22, day: 0};
  for (let second = 0; second < 240 && !gaveUp; second++) {
    s = run(s, 1, far, night).state;
    const lion = s.animals.find(a => a.id === 'leg:t-lion');
    if (lion.prey) chased = true;
    else if (chased) gaveUp = true;
  }
  assert.ok(chased && gaveUp, 'le lion abandonne');
  assert.equal(s.animals.find(a => a.id === 'leg:t-antilope2').dead, false, 'l’antilope plus rapide s’échappe');
  // A hunter in plain sight takes all its attention.
  const where = s.animals.find(a => a.id === 'leg:t-lion'), seen = {...far, x: where.x + 8, z: where.z, cloaked: false, moving: true};
  const lion = run({...s, animals: s.animals.map(a => a.id === 'leg:t-lion' ? {...a, prey: 'leg:t-antilope2', timer: 12} : a)}, 0.5, seen, night).state.animals.find(a => a.id === 'leg:t-lion');
  assert.equal(lion.prey, null);
});

test('migration: the grazing centre of a herd starts at its place and drifts on its circle, two radii away after half a round', () => {
  const herd = {homeX: 1000, homeZ: 2000, group: 'herd-a', migrate: 900, bornHours: 10};
  const round = rules.migration.hoursPerRound;
  assert.deepEqual(F.islesFaunaGrazingCentreV1(herd, {hour: 10, day: 0}, rules.migration), {x: 1000, z: 2000});
  const half = F.islesFaunaGrazingCentreV1(herd, {hour: (10 + round / 2) % 24, day: Math.floor((10 + round / 2) / 24)}, rules.migration);
  assert.ok(Math.abs(Math.hypot(half.x - 1000, half.z - 2000) - 1800) < 1e-6, 'à l’opposé du cercle');
  const hour = F.islesFaunaGrazingCentreV1(herd, {hour: 11, day: 0}, rules.migration);
  assert.ok(Math.hypot(hour.x - 1000, hour.z - 2000) < 900 * 2 * Math.PI / round + 1e-6, 'une heure de dérive : moins d’un arc de cercle');
  // Another herd has another phase; a species that does not migrate keeps its place.
  assert.notDeepEqual(F.islesFaunaGrazingCentreV1({...herd, group: 'herd-b'}, {hour: 22, day: 0}, rules.migration), hour);
  assert.deepEqual(F.islesFaunaGrazingCentreV1({...herd, migrate: 0}, {hour: 22, day: 3}, rules.migration), {x: 1000, z: 2000});
});

test('legendaries: met on some days only, placed once with their name, stronger and worth more, their kill counts in honour', () => {
  for (const [index, legend] of rules.legendaries.entries()) {
    let met = 0;
    for (let day = 0; day < 600; day++) if (F.islesFaunaLegendaryDayV1(legend, index, day, SEED)) met++;
    assert.ok(Math.abs(met / 600 - legend.chance) < 0.07, legend.id + ' : ' + met + ' jours sur 600');
  }
  const pride = rules.legendaries.find(item => item.id === 'hales-pride'), lion = rules.species.lion;
  const hunter = {x: savanna.x + 200, y: 0, z: savanna.z, cloaked: true, moving: false};
  let state = scene([[pride, savanna], [pride, savanna]], hunter);
  const placed = state.animals.filter(a => a.id === 'leg:hales-pride');
  assert.equal(placed.length, 1);
  assert.deepEqual([placed[0].label, placed[0].legendary, placed[0].maxHealth, placed[0].damage, placed[0].honor],
    ["Hale's Pride", 'hales-pride', Math.round(lion.health * pride.health), Math.round(lion.damage * pride.damage), Math.round(lion.honor * pride.honor)]);
  state = F.damageIslesFaunaV1(state, 'leg:hales-pride', placed[0].maxHealth - 1).state;
  const kill = F.damageIslesFaunaV1(state, 'leg:hales-pride', 5);
  assert.deepEqual([kill.killed, kill.honor, kill.species], [true, Math.round(lion.honor * pride.honor), 'lion']);
});

test('a death from another hunter of the room: the animal is dead here too, without honour, and remembered even out of reach', () => {
  const hunter = {x: savanna.x + 200, y: 0, z: savanna.z, cloaked: true, moving: false};
  const state = scene([[plain('t-zebre', 'antilope'), savanna]], hunter);
  const dead = F.islesFaunaRemoteDeathV1(state, 'leg:t-zebre');
  const body = dead.animals.find(a => a.id === 'leg:t-zebre');
  assert.ok(body.dead && body.state === 'dead' && body.health === 0 && 'leg:t-zebre' in dead.killed);
  assert.equal(F.islesFaunaRemoteDeathV1(dead, 'leg:t-zebre'), dead, 'deux fois : rien ne change');
  const far = F.islesFaunaRemoteDeathV1(state, '99:99:herd:0');
  assert.ok('99:99:herd:0' in far.killed && far.animals.length === state.animals.length);
});
