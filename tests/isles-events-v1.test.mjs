import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesEventsV1";
export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesWeatherV1";
export * from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const EVENTS = living.events, PEOPLE = living.people, SEED = source.seed;
const ruleOf = id => EVENTS.list.find(rule => rule.id === id);
const zonesOf = islandId => [...source.islands, ...source.islets].find(island => island.id === islandId)?.zones.map(zone => zone.id) ?? [];

test('the data: each event names an island of the people, zones of that island, known types, a known weather and a hazard zone', () => {
  assert.deepEqual(EVENTS.list.map(rule => rule.id).sort(), [...EVENTS.forceable].sort());
  for (const rule of EVENTS.list) {
    assert.ok(PEOPLE.islands[rule.island], rule.id + ' : île ' + rule.island);
    assert.ok(rule.chance > 0 && rule.chance < 1 && rule.hours > 0 && rule.startHour >= 0 && rule.startHour < 24 && rule.start && rule.end);
    for (const [zone, table] of Object.entries(rule.zones ?? {})) {
      assert.ok(zonesOf(rule.island).includes(zone), rule.id + ' : zone ' + zone);
      for (const type of [...Object.keys(table.day ?? {}), ...Object.keys(table.night ?? {})]) assert.ok(PEOPLE.types[type], rule.id + ' : type ' + type);
    }
    if (rule.weather) assert.ok(living.weatherTypes[rule.weather], rule.id + ' : temps ' + rule.weather);
    if (rule.hazard) assert.ok(zonesOf(rule.island).includes(rule.hazard.zone));
  }
  // The escape fills the prison with armed mutineers; the drives bring armed hunters and dogs.
  assert.ok(PEOPLE.types.mutin.armed && ruleOf('evasion-blackrock').zones['B.1'].night.mutin > 0);
  for (const id of ['battue-hollowpine', 'battue-garrigue', 'battue-tallgrass']) {
    const tables = Object.values(ruleOf(id).zones).map(zone => zone.day);
    assert.ok(tables.every(table => table.chasseur > 0) && tables.some(table => table.chien > 0), id);
  }
});

test('the calendar: drawn day by day from the seed, at their hours, about as often as their chance, past midnight too', () => {
  const days = 600;
  for (const [index, rule] of EVENTS.list.entries()) {
    let drawn = 0;
    for (let day = 0; day < days; day++) if (F.islesEventDrawnV1(rule, index, day, SEED)) drawn++;
    assert.ok(Math.abs(drawn / days - rule.chance) < 0.07, rule.id + ' : ' + drawn + ' jours sur ' + days);
  }
  // The same hours give the same events; another seed gives others.
  const at = hours => F.islesEventsKeyV1(F.islesActiveEventsV1(EVENTS, SEED, hours));
  const keys = Array.from({length: 24 * 40}, (_, h) => at(h + 0.5));
  assert.deepEqual(keys, Array.from({length: 24 * 40}, (_, h) => at(h + 0.5)));
  assert.notDeepEqual(keys, Array.from({length: 24 * 40}, (_, h) => F.islesEventsKeyV1(F.islesActiveEventsV1(EVENTS, SEED + 1, h + 0.5))));
  // Each event under way is within its hours, and the escape (22 h – 4 h) runs past midnight.
  let pastMidnight = false;
  for (let h = 0; h < 24 * 60; h += 0.5) for (const event of F.islesActiveEventsV1(EVENTS, SEED, h)) {
    assert.ok(h >= event.from && h < event.to && event.to - event.from === event.rule.hours);
    assert.equal(((event.from % 24) + 24) % 24, event.rule.startHour);
    if (event.rule.id === 'evasion-blackrock' && h % 24 < 4) pastMidnight = true;
  }
  assert.ok(pastMidnight, 'une évasion se poursuit après minuit');
});

test('a forced event lasts its usual length from the hour it was forced at; an unknown one is ignored', () => {
  const rule = ruleOf('eruption-ember'), forced = 1000.25;
  const at = h => F.islesActiveEventsV1(EVENTS, SEED, h, {'eruption-ember': forced, 'nulle-part': forced}).filter(event => event.forced).map(event => event.rule.id);
  assert.deepEqual(at(forced - 0.1), []);
  assert.deepEqual(at(forced), ['eruption-ember']);
  assert.deepEqual(at(forced + rule.hours - 0.01), ['eruption-ember']);
  assert.deepEqual(at(forced + rule.hours), []);
});

test('the people of an event: tables added or replaced zone by zone, the rules given untouched', () => {
  const now = F.islesActiveEventsV1(EVENTS, SEED, 0, {'evasion-blackrock': 0, 'battue-hollowpine': 0});
  assert.equal(F.islesPeopleRulesWithEventsV1(PEOPLE, []), PEOPLE, 'sans événement, les règles mêmes');
  const before = JSON.stringify(PEOPLE);
  const rules = F.islesPeopleRulesWithEventsV1(PEOPLE, now);
  assert.equal(JSON.stringify(PEOPLE), before, 'les règles données ne changent pas');
  const prison = rules.islands.blackrock.zones['B.1'];
  assert.deepEqual([prison.replace, prison.perCell, prison.night], [true, 0.7, ruleOf('evasion-blackrock').zones['B.1'].night]);
  // A drive adds its hunters to the hikers of the mountain.
  const mountain = rules.islands.hollowpine.zones['2.2'];
  assert.equal(mountain.day.chasseur, 4); assert.equal(mountain.day.randonneur, PEOPLE.islands.hollowpine.zones['2.2'].day.randonneur);
  assert.equal(rules.islands.ember, PEOPLE.islands.ember, 'une île sans événement garde ses règles');
});

test('in the world: the escaped prison is peopled with mutineers, and the summit of the Ember is empty during the eruption', () => {
  const world = F.createArchipelagoWorldV1(source, 900, living), CELL = PEOPLE.population.cellMeters;
  const groupsAround = (rules, id, clock) => {
    const site = world.sites.find(item => item.id === id), found = [];
    for (let cz = Math.floor((site.z - 300) / CELL); cz <= Math.floor((site.z + 300) / CELL); cz++) for (let cx = Math.floor((site.x - 300) / CELL); cx <= Math.floor((site.x + 300) / CELL); cx++) {
      found.push(...F.islesPeopleCellV1(rules, world, cx, cz, SEED, clock));
    }
    return found;
  };
  const night = {hour: 23, day: 0}, noon = {hour: 12, day: 0};
  const usual = groupsAround(PEOPLE, 'B.1', night);
  const escape = groupsAround(F.islesPeopleRulesWithEventsV1(PEOPLE, F.islesActiveEventsV1(EVENTS, SEED, 0, {'evasion-blackrock': 0})), 'B.1', night);
  assert.equal(usual.filter(group => group.type === 'mutin').length, 0, 'pas de mutin la nuit d’ordinaire');
  assert.ok(escape.filter(group => group.type === 'mutin').length >= 2, 'des mutins dans la prison pendant l’évasion');
  const summit = groupsAround(F.islesPeopleRulesWithEventsV1(PEOPLE, F.islesActiveEventsV1(EVENTS, SEED, 0, {'eruption-ember': 0})), '3.1', noon);
  assert.ok(groupsAround(PEOPLE, '3.1', noon).length > 0 && summit.filter(group => group.zone === '3.1').length === 0, 'plus personne au sommet');
});

test('the eruption: ash forced on the island at once, and lava bombs that only hit near the summit, the same seconds giving the same hits', () => {
  const ash = F.islesWeatherAtV1(living, 'volcanique', 1000.5, SEED, {forceType: 'cendres'});
  assert.equal(ash.type, 'cendres');
  assert.equal(ash.cloakDrain, living.weatherTypes.cendres.cloakDrain);
  assert.equal(F.islesWeatherAtV1(living, 'volcanique', 1000.5, SEED, {forceType: 'inconnu'}).type, F.islesWeatherAtV1(living, 'volcanique', 1000.5, SEED).type);
  const active = F.islesActiveEventsV1(EVENTS, SEED, 0, {'eruption-ember': 0});
  assert.equal(F.islesEventWeatherV1(active, 'ember'), 'cendres'); assert.equal(F.islesEventWeatherV1(active, 'calder'), null);
  const hazard = ruleOf('eruption-ember').hazard, centre = {x: 5000, z: 7000}, zoneAt = id => id === hazard.zone ? centre : null;
  const over = seconds => F.islesEventHazardDamageV1(active, zoneAt, {x: centre.x + 100, z: centre.z}, 0, seconds, SEED);
  const total = over(6000), bombs = 6000 / hazard.everySeconds;
  assert.equal(total % hazard.damage, 0);
  assert.ok(Math.abs(total / hazard.damage / bombs - hazard.hitChance) < 0.08, (total / hazard.damage) + ' bombes sur ' + bombs);
  assert.equal(over(6000), total);
  // Step by step the same hits as in one go.
  let stepped = 0;
  for (let t = 0; t < 600; t += 0.25) stepped += F.islesEventHazardDamageV1(active, zoneAt, {x: centre.x + 100, z: centre.z}, t, t + 0.25, SEED);
  assert.equal(stepped, over(600));
  assert.equal(F.islesEventHazardDamageV1(active, zoneAt, {x: centre.x + hazard.radiusMeters + 1, z: centre.z}, 0, 6000, SEED), 0, 'hors de portée');
  assert.equal(F.islesEventHazardDamageV1([], zoneAt, centre, 0, 6000, SEED), 0, 'sans éruption');
});
