import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

/** The free hunt of the whole archipelago (app/game/isles/islesArchipelagoHuntV1.ts): contracts of the day by island,
 * bounties, honour of a kill, and the board kept in the `islesV1` profile. */
const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesArchipelagoHuntV1";
export * from "./app/game/isles/islesSaveV1";
export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const H = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const RULES = await json('app/game/data/islesArchipelagoHuntV1.json');
const FREE = await json('app/game/data/islesFreeHuntV1.json');
const LIVING = await json('app/game/data/islesLivingWorldV1.json');
const ARCHIPELAGO = await json('app/game/data/islesArchipelagoV1.json');
const SRC = H.islesHuntSourcesV1(FREE, LIVING);
const SEED = 20261205, OTHER_SEED = 4242;
const LANDS = [...ARCHIPELAGO.islands, ARCHIPELAGO.chain, ...ARCHIPELAGO.islets];
const zonesOf = islandId => LANDS.find(land => land.id === islandId)?.zones?.map(zone => zone.id) ?? [];
const ISLANDS = Object.keys(LIVING.islands);
const CONDITIONS = ['blade', 'night', 'dawnDusk', 'unseen', 'any'];
/** A kill as the mode reports it; by day, in the open, with the plasma caster unless said otherwise. */
const kill = (target, more = {}) => ({target, weapon: 'plasma', night: false, dawnDusk: false, seen: true, ...more});
/** A board whose contracts of the island were read on day 0. */
const readBoard = (island, seed = SEED) => H.islesHuntReadV1(RULES, SRC, H.createIslesHuntBoardV1(seed, 0), island);
/** A kill that fulfils the condition of a contract. */
const fulfilling = contract => kill(contract.target, {weapon: contract.condition === 'blade' ? 'blade' : 'plasma', night: contract.condition === 'night',
  dawnDusk: contract.condition === 'dawnDusk', seen: contract.condition !== 'unseen'});
/** In-memory storage of the profile, as the other save tests use. */
const memory = (initial = {}) => { const map = new Map(Object.entries(initial)); return {getItem: key => map.get(key) ?? null, setItem: (key, value) => { map.set(key, value); }, map}; };

test('the data: bounties are the named primes of the mission sheets, armed, on zones of their island, within the reward range of the economy', () => {
  const list = RULES.bounties.list;
  assert.deepEqual(list.map(item => item.id), ['predicateur', 'freres-kade', 'la-veuve', 'le-banni', 'lourd', 'torres', 'nadia-brandt', 'le-banquier']);
  assert.equal(new Set(list.map(item => item.name)).size, list.length);
  for (const bounty of list) {
    const base = LIVING.people.types[bounty.type];
    assert.ok(base?.armed && base.honor > 0, bounty.id + ' : une prime est une proie digne, donc armée');
    assert.ok(!base.provoked && !base.dog, bounty.id + ' : ni gardien d’arme ni chien');
    assert.ok(LIVING.people.islands[bounty.island], bounty.id + ' : île connue des humains');
    // An outsider (the Bad Blood) is no faction of its island: the daily contracts never designate its type.
    assert.equal(!!bounty.outsider, !LIVING.people.islands[bounty.island].factions.includes(bounty.type), bounty.id + ' : ' + bounty.type + ' et les factions de ' + bounty.island);
    if (bounty.outsider) assert.ok(Object.values(LIVING.people.islands).every(entry => !(entry.factions ?? []).includes(bounty.type)), bounty.id + ' : dans aucune faction');
    assert.ok(bounty.zones.length >= 1);
    for (const zone of bounty.zones) {
      assert.ok(zonesOf(bounty.island).includes(zone), bounty.id + ' : zone ' + zone + ' de ' + bounty.island);
      assert.equal(LIVING.people.restricted.zones[zone], undefined, bounty.id + ' : pas dans une zone interdite');
    }
    // ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md, section 3.2 : prime, 150 à 400.
    assert.ok(bounty.reward >= 150 && bounty.reward <= 400, bounty.id + ' : prime de 150 à 400');
    assert.ok(bounty.health > base.health && bounty.damage >= base.damage, bounty.id + ' : plus dangereux que son type');
    assert.ok(Number.isInteger(bounty.escorts) && bounty.escorts >= 0 && bounty.escorts <= 3);
  }
});

test('the data: Le Prédicateur is the bounty of the free hunt of Verdant, with the same id, strength, escort, reward and radio', () => {
  const ported = RULES.bounties.list.find(item => item.id === FREE.bounty.id);
  assert.ok(ported, 'la prime de Verdant est portée dans l’archipel sous le même identifiant');
  assert.equal(ported.island, 'verdant');
  for (const key of ['name', 'type', 'health', 'damage', 'escorts', 'reward']) assert.equal(ported[key], FREE.bounty[key], key);
  assert.deepEqual(ported.radio, FREE.bounty.radio);
});

test('the data: the generic contracts keep the conditions and rewards of the altar of Verdant (50 to 200)', () => {
  assert.equal(RULES.contracts.verdantIsland, 'verdant');
  assert.equal(RULES.contracts.templates.length, FREE.contracts.templates.length);
  const sorted = list => list.map(t => t.condition + ':' + (t.count ?? 1) + ':' + t.reward).sort();
  assert.deepEqual(sorted(RULES.contracts.templates), sorted(FREE.contracts.templates));
  for (const template of RULES.contracts.templates) {
    assert.ok(CONDITIONS.includes(template.condition));
    assert.ok(['apex', 'game', 'armed'].includes(template.pick));
    assert.ok(template.reward >= 50 && template.reward <= 200);
    assert.ok(template.text.includes('{label}'));
  }
});

test('contracts of Verdant in the archipelago are the contracts of its altar', () => {
  const contracts = H.islesHuntContractsV1(RULES, SRC, 'verdant', SEED, 0);
  assert.equal(contracts.length, FREE.contracts.perDay);
  for (const contract of contracts) {
    const template = FREE.contracts.templates.find(t => 'verdant:' + t.id === contract.id);
    assert.ok(template, contract.id);
    assert.equal(contract.text, template.text);
    assert.equal(contract.reward, template.reward);
    assert.equal(contract.target, template.target);
    assert.equal(contract.count, template.count ?? 1);
  }
});

test('contracts are drawn from the seed, the day and the island: same input, same contracts; another day or seed changes them', () => {
  for (const island of ISLANDS) {
    assert.deepEqual(H.islesHuntContractsV1(RULES, SRC, island, SEED, 3), H.islesHuntContractsV1(RULES, SRC, island, SEED, 3), island);
  }
  const ids = (seed, day) => H.islesHuntContractsV1(RULES, SRC, 'tallgrass', seed, day).map(c => c.id).join('|');
  const days = new Set(Array.from({length: 12}, (_, day) => ids(SEED, day)));
  assert.ok(days.size > 1, 'les contrats changent d’un jour à l’autre');
  const seeds = new Set(Array.from({length: 12}, (_, n) => ids(OTHER_SEED + n, 0)));
  assert.ok(seeds.size > 1, 'les contrats changent d’une graine à l’autre');
});

test('on every island the contracts name worthy prey of that island: honoured fauna that walks, or an armed faction', () => {
  let withContracts = 0;
  for (const island of ISLANDS) {
    for (let day = 0; day < 6; day++) {
      const contracts = H.islesHuntContractsV1(RULES, SRC, island, SEED, day);
      assert.ok(contracts.length <= FREE.contracts.perDay + (island === RULES.contracts.verdantIsland ? 0 : RULES.contracts.trialsPerDay));
      assert.equal(new Set(contracts.map(c => c.id)).size, contracts.length);
      if (contracts.length) withContracts++;
      for (const contract of contracts) {
        assert.ok(contract.id.length <= 80, 'identifiant gardé par la sauvegarde : ' + contract.id);
        assert.ok(contract.reward >= 50 && contract.reward <= 200);
        assert.ok(!contract.text.includes('{'), contract.text);
        if (contract.kind === 'animal') {
          const species = LIVING.species[contract.target];
          assert.ok(species.honor > 0, island + ' : ' + contract.target + ' est une proie digne');
          assert.ok(LIVING.islands[island].fauna.includes(contract.target), island + ' : ' + contract.target + ' vit sur l’île');
        } else {
          const type = LIVING.people.types[contract.target];
          assert.ok(type.armed && type.honor > 0 && !type.provoked && !type.dog, island + ' : ' + contract.target + ' est armé');
          assert.ok(LIVING.people.islands[island].factions.includes(contract.target), island + ' : ' + contract.target + ' est une faction de l’île');
        }
      }
    }
  }
  assert.ok(withContracts >= ISLANDS.length * 6 - 6, 'presque toutes les îles ont des contrats chaque jour');
  // No contract ever asks for an unarmed person: the code forbids it (ISLES_HUMAINS_20261128.md, section 2).
  const civil = Object.entries(LIVING.people.types).filter(([, type]) => !type.armed).map(([id]) => id);
  for (const island of ISLANDS) for (const contract of H.islesHuntContractsV1(RULES, SRC, island, SEED, 1)) assert.ok(!civil.includes(contract.target));
});

test('no contract asks for a species that never leaves deep water, nor for an excluded one', () => {
  assert.ok(LIVING.islands.shallows.fauna.includes('requin') && LIVING.islands.shallows.fauna.includes('barracuda'), 'les Shallows ont ces espèces');
  for (const island of ISLANDS) for (let day = 0; day < 10; day++) {
    for (const contract of H.islesHuntContractsV1(RULES, SRC, island, SEED, day)) assert.ok(!['requin', 'barracuda', 'raie'].includes(contract.target), island + ' ' + contract.target);
  }
});

test('contracts count only once they are read at a board, and only the kills that meet their condition', () => {
  const unread = H.createIslesHuntBoardV1(SEED, 0);
  const contracts = H.islesHuntContractsV1(RULES, SRC, 'verdant', SEED, 0);
  const before = H.islesHuntKillV1(RULES, SRC, unread, fulfilling(contracts[0]));
  assert.equal(before.honor, 0);
  assert.deepEqual(before.events, []);
  assert.equal(before.board, unread, 'rien ne change sans lecture');

  const read = readBoard('verdant');
  assert.equal(read.changed, true);
  assert.deepEqual(read.board.accepted, contracts.map(c => c.id));
  assert.equal(read.board.island, 'verdant');
  const again = H.islesHuntReadV1(RULES, SRC, read.board, 'verdant');
  assert.equal(again.changed, false, 'relire le même autel ne change rien');

  const single = contracts.find(c => c.count === 1 && c.condition !== 'any');
  if (single) {
    const wrong = {...fulfilling(single), weapon: 'plasma', night: false, dawnDusk: false, seen: true};
    assert.equal(H.islesHuntKillV1(RULES, SRC, read.board, wrong).honor, 0, 'la condition ' + single.condition + ' n’est pas remplie');
    const right = H.islesHuntKillV1(RULES, SRC, read.board, fulfilling(single));
    // Another contract of the day may ask for the same prey: this one pays its own reward at least.
    assert.ok(right.honor >= single.reward);
    assert.ok(right.board.done.includes(single.id));
    assert.equal(right.events.find(e => e.contract.id === single.id).type, 'done');
    // Done once: the same kill again pays nothing more.
    assert.equal(H.islesHuntKillV1(RULES, SRC, right.board, fulfilling(single)).honor, 0);
  }
  assert.equal(H.islesHuntKillV1(RULES, SRC, read.board, kill('pigeon')).honor, 0, 'une autre proie ne compte pas');
});

test('each condition is checked: blade, night, dawn or dusk, unseen, any', () => {
  const contract = condition => ({id: 'x:' + condition, island: 'x', target: 'jaguar', kind: 'animal', condition, count: 1, reward: 100, text: condition});
  const met = {blade: {weapon: 'blade'}, night: {night: true}, dawnDusk: {dawnDusk: true}, unseen: {seen: false}, any: {}};
  for (const condition of CONDITIONS) {
    assert.equal(H.islesHuntConditionMetV1(contract(condition), kill('jaguar', met[condition])), true, condition);
    if (condition !== 'any') assert.equal(H.islesHuntConditionMetV1(contract(condition), kill('jaguar')), false, condition + ' non remplie');
  }
});

test('a contract of several kills advances kill by kill and pays once at the end', () => {
  // Verdant always has « Tuer trois braconniers armés » among its templates: find a day that draws it.
  let found = null;
  for (let day = 0; day < 60 && !found; day++) {
    const contract = H.islesHuntContractsV1(RULES, SRC, 'verdant', SEED, day).find(c => c.count === 3);
    if (contract) found = {day, contract};
  }
  assert.ok(found, 'le contrat des trois braconniers est tiré un jour ou l’autre');
  let board = H.islesHuntReadV1(RULES, SRC, H.createIslesHuntBoardV1(SEED, found.day), 'verdant').board;
  let honor = 0;
  for (let n = 1; n <= 3; n++) {
    const out = H.islesHuntKillV1(RULES, SRC, board, kill(found.contract.target));
    board = out.board; honor += out.honor;
    const mine = out.events.find(e => e.contract.id === found.contract.id);
    assert.equal(mine.type, n < 3 ? 'progress' : 'done');
    assert.equal(mine.progress, n);
  }
  assert.ok(honor >= found.contract.reward);
  assert.equal(board.progress[found.contract.id], 3);
});

test('a new day clears the board: the contracts must be read again', () => {
  const read = readBoard('verdant');
  assert.equal(H.islesHuntNewDayV1(read.board, 0), read.board, 'même jour : rien ne change');
  const next = H.islesHuntNewDayV1(read.board, 1);
  assert.deepEqual(next, {seed: SEED, day: 1, island: '', accepted: [], done: [], progress: {}});
  assert.deepEqual(H.islesHuntBoardContractsV1(RULES, SRC, next), []);
});

test('reading the board of another island swaps the contracts and keeps what was done', () => {
  const verdant = readBoard('verdant');
  const first = H.islesHuntBoardContractsV1(RULES, SRC, verdant.board).find(c => c.count === 1) ?? H.islesHuntBoardContractsV1(RULES, SRC, verdant.board)[0];
  let board = verdant.board;
  for (let n = 0; n < first.count; n++) board = H.islesHuntKillV1(RULES, SRC, board, fulfilling(first)).board;
  assert.ok(board.done.includes(first.id));
  const moved = H.islesHuntReadV1(RULES, SRC, board, 'tallgrass');
  assert.equal(moved.board.island, 'tallgrass');
  assert.ok(moved.board.done.includes(first.id), 'le contrat rempli reste rempli');
  assert.ok(moved.board.accepted.every(id => id.startsWith('tallgrass:')));
  const back = H.islesHuntReadV1(RULES, SRC, moved.board, 'verdant');
  assert.equal(H.islesHuntKillV1(RULES, SRC, back.board, fulfilling(first)).honor, 0, 'un contrat rempli ne paie pas deux fois dans la journée');
});

test('honour of a kill follows the free hunt: × 1,25 with the blade, × 1,2 when nobody sees it', () => {
  const factors = FREE.honor;
  assert.equal(H.islesHuntHonorV1(20, {blade: false, unseen: false}, factors), 20);
  assert.equal(H.islesHuntHonorV1(20, {blade: true, unseen: false}, factors), 25);
  assert.equal(H.islesHuntHonorV1(20, {blade: false, unseen: true}, factors), 24);
  assert.equal(H.islesHuntHonorV1(20, {blade: true, unseen: true}, factors), 30);
  // A wild boar (5) with the blade, unseen: 7,5, rounded up as on Verdant.
  assert.equal(H.islesHuntHonorV1(5, {blade: true, unseen: true}, factors), 8);
  assert.equal(H.islesHuntHonorV1(0, {blade: true, unseen: true}, factors), 0, 'une proie sans honneur n’en gagne pas');
  // The same result as the people module gives an armed adversary.
  assert.equal(H.islesHuntHonorV1(15, {blade: true, unseen: true}, factors), 23);
});

test('the clock of the hunt gives night, dawn and dusk as the free hunt does', () => {
  assert.deepEqual(H.islesHuntClockV1(FREE.clock, 6), {day: 0, hour: 6, night: false, dawnDusk: true});
  assert.deepEqual(H.islesHuntClockV1(FREE.clock, 12), {day: 0, hour: 12, night: false, dawnDusk: false});
  assert.deepEqual(H.islesHuntClockV1(FREE.clock, 19), {day: 0, hour: 19, night: false, dawnDusk: true});
  assert.deepEqual(H.islesHuntClockV1(FREE.clock, 22), {day: 0, hour: 22, night: true, dawnDusk: false});
  assert.deepEqual(H.islesHuntClockV1(FREE.clock, 24 + 3), {day: 1, hour: 3, night: true, dawnDusk: false});
});

test('the board is read at the altar of Verdant or at a lair, nowhere else', () => {
  const altar = {x: 1000, z: 1000}, lairs = [{x: 5000, z: 5000}];
  assert.equal(H.islesHuntBoardPlaceV1(RULES, {x: 1010, z: 1000}, altar, lairs, 60), 'altar');
  assert.equal(H.islesHuntBoardPlaceV1(RULES, {x: 5030, z: 5000}, altar, lairs, 60), 'lair');
  assert.equal(H.islesHuntBoardPlaceV1(RULES, {x: 3000, z: 3000}, altar, lairs, 60), null);
  assert.equal(H.islesHuntBoardPlaceV1(RULES, {x: 1000 + RULES.board.altarRadiusMeters + 1, z: 1000}, altar, lairs, 60), null);
  assert.equal(H.islesHuntBoardPlaceV1(RULES, {x: 1000, z: 1000}, null, [], 60), null);
});

test('bounties become people types of their own: the name as label, the strength of the bounty, the weapon of their base type', () => {
  const merged = H.islesHuntPeopleRulesV1(LIVING.people, RULES);
  assert.notEqual(merged, LIVING.people);
  assert.equal(LIVING.people.types['prime-predicateur'], undefined, 'les données ne sont pas modifiées');
  for (const bounty of RULES.bounties.list) {
    const type = merged.types[H.islesHuntBountyTypeV1(bounty)], base = LIVING.people.types[bounty.type];
    assert.equal(type.label, bounty.name);
    assert.equal(type.health, bounty.health);
    assert.equal(type.damage, bounty.damage);
    assert.equal(type.armed, true);
    assert.equal(type.honor, base.honor);
    assert.equal(type.range, base.range);
    assert.equal(type.model, base.model ?? bounty.type);
  }
  for (const [id, type] of Object.entries(LIVING.people.types)) assert.deepEqual(merged.types[id], type);
});

test('a bounty moves between its zones by slots of hours, the same way for the same seed', () => {
  const predicateur = RULES.bounties.list.find(item => item.id === 'predicateur');
  const seen = new Set();
  for (let slot = 0; slot < predicateur.zones.length; slot++) {
    const hours = slot * RULES.bounties.stayHours + 0.5;
    const zone = H.islesHuntBountyZoneV1(RULES, predicateur, SEED, hours);
    assert.ok(predicateur.zones.includes(zone));
    assert.equal(zone, H.islesHuntBountyZoneV1(RULES, predicateur, SEED, hours + RULES.bounties.stayHours - 1), 'même créneau, même zone');
    seen.add(zone);
  }
  assert.equal(seen.size, predicateur.zones.length, 'il passe par toutes ses zones');
  const single = RULES.bounties.list.find(item => item.zones.length === 1);
  assert.equal(H.islesHuntBountyZoneV1(RULES, single, SEED, 999), single.zones[0]);
});

test('a bounty is placed with its escort, and recognised by the id of its leader only', () => {
  const predicateur = RULES.bounties.list.find(item => item.id === 'predicateur');
  const spawns = H.islesHuntBountySpawnsV1(RULES, predicateur, {x: 100, z: 200});
  assert.equal(spawns.length, 1 + predicateur.escorts);
  assert.deepEqual(spawns[0], {id: 'prime:predicateur', type: 'prime-predicateur', x: 100, z: 200});
  assert.equal(new Set(spawns.map(s => s.id)).size, spawns.length);
  for (const escort of spawns.slice(1)) {
    assert.equal(escort.type, predicateur.type, 'l’escorte est du type de base');
    const away = Math.hypot(escort.x - 100, escort.z - 200);
    assert.ok(away > 0 && away <= RULES.bounties.escortMeters * predicateur.escorts + 1e-6);
  }
  assert.equal(H.islesHuntBountyOfPersonV1(RULES, 'prime:predicateur')?.id, 'predicateur');
  assert.equal(H.islesHuntBountyOfPersonV1(RULES, spawns[1].id), null, 'un homme d’escorte n’est pas la prime');
  assert.equal(H.islesHuntBountyOfPersonV1(RULES, '480:679:d:0:0'), null);
  // A kill of the bounty counts as a kill of his base type for the contracts.
  assert.equal(H.islesHuntKillTargetV1(RULES, 'prime-predicateur'), 'braconnier');
  assert.equal(H.islesHuntKillTargetV1(RULES, 'braconnier'), 'braconnier');
});

test('a bounty is claimed once: its reward, then nothing', () => {
  const profile = H.defaultIslesProfileV1();
  const first = H.islesHuntClaimBountyV1(RULES, profile.bountiesClaimed, 'prime:predicateur');
  assert.equal(first.bounty.id, 'predicateur');
  assert.equal(first.reward, FREE.bounty.reward);
  assert.deepEqual(first.claimed, ['predicateur']);
  assert.deepEqual(profile.bountiesClaimed, [], 'la liste donnée n’est pas modifiée');
  assert.equal(H.islesHuntClaimBountyV1(RULES, first.claimed, 'prime:predicateur'), null);
  assert.equal(H.islesHuntClaimBountyV1(RULES, [], 'someone-else'), null);
  assert.deepEqual(H.islesHuntOpenBountiesV1(RULES, first.claimed).map(b => b.id), RULES.bounties.list.map(b => b.id).filter(id => id !== 'predicateur'));
  assert.deepEqual(H.islesHuntOpenBountiesV1(RULES, [], 'verdant').map(b => b.id), ['predicateur']);
  assert.deepEqual(H.islesHuntOpenBountiesV1(RULES, first.claimed, 'verdant'), []);
});

test('the radio of a bounty: a line of his own by tick, the same for the same seed; silent bounties say nothing', () => {
  const predicateur = RULES.bounties.list.find(item => item.id === 'predicateur');
  const line = H.islesHuntBountyRadioV1(predicateur, SEED, 4);
  assert.ok(predicateur.radio.includes(line));
  assert.equal(line, H.islesHuntBountyRadioV1(predicateur, SEED, 4));
  const silent = RULES.bounties.list.find(item => !item.radio?.length);
  assert.equal(H.islesHuntBountyRadioV1(silent, SEED, 4), null);
});

test('the view for the HUD: contracts to read, then their progress; the bounty of the island and the count taken', () => {
  const zoneLabel = id => 'zone ' + id;
  const empty = H.islesHuntViewV1(RULES, SRC, H.createIslesHuntBoardV1(SEED, 0), {island: 'verdant', claimed: [], hours: 6, zoneLabel});
  assert.equal(empty.read, false);
  assert.deepEqual(empty.contracts, []);
  assert.equal(empty.bounty.name, 'Le Prédicateur');
  assert.equal(empty.bounty.reward, 300);
  assert.ok(empty.bounty.zoneLabel.startsWith('zone 9.'));
  assert.equal(empty.bountiesTaken, 0);
  assert.equal(empty.bountiesTotal, RULES.bounties.list.length);

  const read = readBoard('verdant');
  const contracts = H.islesHuntBoardContractsV1(RULES, SRC, read.board);
  const done = H.islesHuntKillV1(RULES, SRC, read.board, fulfilling(contracts[0]));
  const view = H.islesHuntViewV1(RULES, SRC, done.board, {island: 'verdant', claimed: ['predicateur'], hours: 6, zoneLabel});
  assert.equal(view.read, true);
  assert.equal(view.boardIsland, 'verdant');
  assert.equal(view.contracts.length, contracts.length);
  assert.equal(view.contracts[0].text, contracts[0].text);
  assert.equal(view.contracts[0].progress, 1);
  assert.equal(view.contracts[0].done, contracts[0].count === 1);
  assert.equal(view.bounty, null, 'la prime de l’île est prise');
  assert.equal(view.bountiesTaken, 1);
  // At sea or on an island without a bounty: no bounty line.
  assert.equal(H.islesHuntViewV1(RULES, SRC, done.board, {island: '', claimed: [], hours: 6, zoneLabel}).bounty, null);
});

test('the board resumes from the profile for the same seed and day only', () => {
  const read = readBoard('verdant');
  assert.deepEqual(H.createIslesHuntBoardV1(SEED, 0, read.board), read.board);
  assert.notEqual(H.createIslesHuntBoardV1(SEED, 0, read.board), read.board, 'une copie, pas le même objet');
  assert.deepEqual(H.createIslesHuntBoardV1(OTHER_SEED, 0, read.board), {seed: OTHER_SEED, day: 0, island: '', accepted: [], done: [], progress: {}});
  assert.deepEqual(H.createIslesHuntBoardV1(SEED, 1, read.board), {seed: SEED, day: 1, island: '', accepted: [], done: [], progress: {}});
  assert.deepEqual(H.createIslesHuntBoardV1(SEED, 0, undefined), {seed: SEED, day: 0, island: '', accepted: [], done: [], progress: {}});
});

test('save: a profile written before the hunt of the archipelago loads unchanged, without a board', () => {
  // The shape stored by the build of 28 November 2026 (Verdant in free hunt): no `archipelagoHunt`, no `bossSpoils`.
  const old = {version: 1, honor: 742, reputationPenalty: 1, faults: 1, worldSeconds: 5400,
    trophies: [{id: '7-n12-311', kind: 'jaguar', label: 'jaguar', honor: 30, takenAtSeconds: 311, place: 'Verdant · Bassin du fleuve'}],
    lairs: ['verdant-chutes'], fragments: ['F01', 'F03'], codex: ['Fragment F01 — La gravure montre des pirogues qui reviennent de la pêche. Au-dessus des arbres, trois lumières descendent sans bruit.', 'Fragment F03 — Le peuple taille des marches dans la colline. À chaque palier, un crâne de jaguar est déposé.'], bountiesClaimed: ['predicateur'], legendariesTaken: [],
    trialBestSeconds: 48.2, trialMedals: ['argent'], missions: {'I-MP-01': 'done'},
    contracts: {day: 3, accepted: ['jaguar-lame', 'crocodile', 'braconnier-aube'], done: ['crocodile'], progress: {crocodile: 1}}};
  const storage = memory({[H.ISLES_PROFILE_KEY_V1]: JSON.stringify(old)});
  const {profile, warning} = H.loadIslesProfileV1(storage);
  assert.equal(warning, null);
  // Only the ready-weapon default is added to an old profile.
  assert.deepEqual({...profile, readyWeapon: undefined}, {...old, readyWeapon: undefined}, 'rien n’est perdu ni ajouté');
  assert.equal(profile.readyWeapon, 'blade');
  assert.equal('archipelagoHunt' in profile, false);
  // The archipelago starts an empty board from it, and the bounty claimed on the map of Verdant stays claimed.
  assert.deepEqual(H.createIslesHuntBoardV1(SEED, 0, profile.archipelagoHunt), {seed: SEED, day: 0, island: '', accepted: [], done: [], progress: {}});
  assert.deepEqual(H.islesHuntOpenBountiesV1(RULES, profile.bountiesClaimed, 'verdant'), []);
  // Saved again with a board, then loaded: the board is back, and the contracts of the altar of Verdant are untouched.
  const read = readBoard('tallgrass');
  assert.ok(H.saveIslesProfileV1(storage, {...profile, archipelagoHunt: read.board}));
  const again = H.loadIslesProfileV1(storage).profile;
  assert.deepEqual(again.archipelagoHunt, read.board);
  assert.deepEqual(again.contracts, old.contracts);
  assert.deepEqual({...again, archipelagoHunt: undefined, readyWeapon: undefined}, {...old, archipelagoHunt: undefined, readyWeapon: undefined});
  assert.deepEqual([...storage.map.keys()], [H.ISLES_PROFILE_KEY_V1], 'aucune autre clé écrite');
});

test('save: a damaged board is dropped or cleaned, never thrown on', () => {
  const base = H.defaultIslesProfileV1();
  for (const bad of [null, 'x', 7, [], {seed: 'a', day: 0}, {seed: 1, day: -4, island: 'verdant'}, {seed: 1.5, day: 0, island: 'verdant'}, {seed: 1, day: 0, island: 12}]) {
    assert.equal(H.migrateIslesProfileV1({...base, archipelagoHunt: bad}).archipelagoHunt, undefined, JSON.stringify(bad));
  }
  const cleaned = H.migrateIslesProfileV1({...base, archipelagoHunt: {seed: 9, day: 2, island: 'verdant', accepted: ['verdant:crocodile', 'verdant:crocodile', 5, 'x'.repeat(200)],
    done: 'nope', progress: {'verdant:crocodile': 1, bad: 'two', huge: 1e9}}}).archipelagoHunt;
  assert.deepEqual(cleaned, {seed: 9, day: 2, island: 'verdant', accepted: ['verdant:crocodile'], done: [], progress: {'verdant:crocodile': 1, bad: 0, huge: 100}});
});

test('with the people module: every bounty is placed in its zones of the real world as a named armed person, and its kill is no fault', () => {
  const people = H.islesHuntPeopleRulesV1(LIVING.people, RULES);
  const world = H.createArchipelagoWorldV1(ARCHIPELAGO, 900, LIVING);
  for (const bounty of RULES.bounties.list) {
    for (const zone of bounty.zones) {
      const site = world.sites.find(item => item.id === zone);
      assert.ok(site, bounty.id + ' : la zone ' + zone + ' existe dans le monde');
      assert.equal(world.placeAt(site.x, site.z)?.islandId, bounty.island, bounty.id + ' : ' + zone + ' est sur ' + bounty.island);
      let state = H.createIslesPeopleV1(SEED);
      const point = H.islesHuntBountyPointV1(RULES, bounty, SEED, site);
      assert.ok(Math.abs(Math.hypot(point.x - site.x, point.z - site.z) - RULES.bounties.placeMeters) < 1e-6, 'à `placeMeters` du centre, où le vaisseau se pose');
      assert.deepEqual(point, H.islesHuntBountyPointV1(RULES, bounty, SEED, site), 'même graine, même place');
      for (const spawn of H.islesHuntBountySpawnsV1(RULES, bounty, point)) state = H.islesPeopleSpawnNamedV1(state, people, world, spawn);
      assert.equal(state.people.length, 1 + bounty.escorts, bounty.id + ' en ' + zone + ' : la prime et son escorte tiennent debout');
      const leader = state.people.find(p => p.id === 'prime:' + bounty.id);
      assert.equal(leader.label, bounty.name);
      assert.equal(leader.armed, true);
      assert.equal(leader.health, bounty.health);
      assert.ok(Math.hypot(leader.x - point.x, leader.z - point.z) <= 80 * world.map.tileMeters, bounty.id + ' : posé près de sa place en ' + zone);
      const hit = H.damageIslesPeopleV1(state, people, leader.id, 9999, {blade: true});
      assert.equal(hit.killed, true);
      assert.equal(hit.fault, false, 'une prime armée n’est jamais une faute');
      assert.equal(hit.label, bounty.name);
      assert.ok(hit.honor > 0);
    }
  }
});

test('trials of the mask: one more contract a day outside Verdant, asked through the biomask or at eye level, within the reward range', () => {
  const TRIALS = ['masked', 'eyeLevel'];
  assert.equal(RULES.contracts.trialsPerDay, 1);
  assert.ok(RULES.contracts.trials.length >= 2);
  for (const template of RULES.contracts.trials) {
    assert.ok(TRIALS.includes(template.condition), template.id);
    assert.ok(['apex', 'game', 'armed'].includes(template.pick));
    assert.ok(template.reward >= 50 && template.reward <= 200);
    assert.ok(template.text.includes('{label}'));
    assert.ok(!RULES.contracts.templates.some(t => t.id === template.id), 'identifiant propre : ' + template.id);
  }
  assert.ok(H.islesHuntContractsV1(RULES, SRC, 'verdant', SEED, 0).every(c => !TRIALS.includes(c.condition)), 'Verdant garde les contrats de son autel');
  const seen = new Set();
  for (let day = 0; day < 12; day++) {
    const contracts = H.islesHuntContractsV1(RULES, SRC, 'tallgrass', SEED, day), trials = contracts.filter(c => TRIALS.includes(c.condition));
    assert.equal(trials.length, 1, 'jour ' + day);
    assert.equal(contracts.length - trials.length, FREE.contracts.perDay, 'les contrats ordinaires gardent leur nombre');
    assert.equal(contracts[contracts.length - 1], trials[0], 'l’épreuve est lue en dernier');
    seen.add(trials[0].condition);
  }
  assert.equal(seen.size, 2, 'les deux épreuves reviennent au fil des jours');
  // Without trials in the data, the contracts are those of before.
  const plain = {...RULES, contracts: {...RULES.contracts, trials: undefined, trialsPerDay: undefined}};
  assert.deepEqual(H.islesHuntContractsV1(plain, SRC, 'tallgrass', SEED, 0), H.islesHuntContractsV1(RULES, SRC, 'tallgrass', SEED, 0).slice(0, FREE.contracts.perDay));
});

test('a trial is met only through the mask or at eye level; a kill that says nothing about them does not count', () => {
  const contract = condition => ({condition});
  assert.equal(H.islesHuntConditionMetV1(contract('masked'), kill('lion', {masked: true})), true);
  assert.equal(H.islesHuntConditionMetV1(contract('masked'), kill('lion', {eyeLevel: true})), false);
  assert.equal(H.islesHuntConditionMetV1(contract('masked'), kill('lion')), false);
  assert.equal(H.islesHuntConditionMetV1(contract('eyeLevel'), kill('lion', {eyeLevel: true})), true);
  assert.equal(H.islesHuntConditionMetV1(contract('eyeLevel'), kill('lion', {masked: true})), false);
  const read = readBoard('tallgrass'), trial = read.contracts[read.contracts.length - 1];
  assert.equal(H.islesHuntKillV1(RULES, SRC, read.board, kill(trial.target)).honor, 0);
  assert.equal(H.islesHuntKillV1(RULES, SRC, read.board, kill(trial.target, {masked: true, eyeLevel: true})).honor, trial.reward);
});

