import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

// People on board the transports, and the people who keep a weapon without using it (ISLES_HUMAINS_20261128.md, sections 3.3 and 5.5).
const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesTransportV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const rules = living.people, CREWS = rules.crews, PER = rules.perception;
const world = F.createArchipelagoWorldV1(source, 900, living);
const TILE = world.map.tileMeters, SEED = source.seed, STEP = 0.1;
const NOON = {hour: 12, day: 0}, MIDNIGHT = {hour: 0, day: 0}, CLEAR = living.weatherTypes.clair;
const OBSTACLES = new Set(['tree', 'pine', 'palm', 'cactus', 'deadtree', 'wall', 'roof', 'pillar', 'building', 'crate', 'ruin', 'lava', 'bush', 'reed', 'crop', 'water', 'ford']);
/** Nobody of the cells: only the crews of the test are alive (no reinforcement either, there is no room for them). */
const alone = {...rules, population: {...rules.population, maxActive: 0}};

const tileOf = (x, z) => world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE));
const vehicle = (more = {}) => ({id: 'B1#1', lineId: 'B1', kind: 'bus', x: 0, y: 0, z: 0, yaw: 0, length: 12, width: 2.6, height: 3.2, ...more});

/** A flat, open stretch of 40 m going north from a point of a site: nothing hides the hunter from someone at its south end. */
function openGround(siteId) {
  const site = world.sites.find(item => item.id === siteId);
  for (let r = 0; r < 400; r += 8) for (let k = 0; k < 16; k++) {
    const x = site.x + Math.sin(k / 16 * Math.PI * 2) * r, z = site.z + Math.cos(k / 16 * Math.PI * 2) * r, h = tileOf(x, z).height;
    let ok = true;
    for (let d = -6; d <= 40 && ok; d += TILE / 4) for (const side of [-3, 0, 3]) {
      const t = tileOf(x + side, z + d);
      if (OBSTACLES.has(t.kind) || Math.abs(t.height - h) > 0.4) { ok = false; break; }
    }
    if (ok) return {x, y: h, z};
  }
  throw new Error('pas de terrain ouvert près de ' + siteId);
}

/** Runs the people for `seconds` with the given vehicles; `playerAt(time)` gives the hunter. */
function run(state, rulesOf, seconds, playerAt, vehiclesAt, clock = NOON) {
  const events = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const out = F.stepIslesPeopleV1(state, rulesOf, world, playerAt(i * STEP), clock, CLEAR, STEP, vehiclesAt(i * STEP));
    state = out.state; events.push(...out.events.map(event => ({...event, time: i * STEP})));
  }
  return {state, events};
}

test('the data: every type of a crew exists, every kind of transport has a crew, the new types are where the old notes put them', () => {
  for (const kind of Object.keys(living.transports)) assert.ok(CREWS.kinds[kind], 'équipage pour ' + kind);
  for (const [id, crew] of [...Object.entries(CREWS.kinds), ...Object.entries(CREWS.lines)]) {
    for (const type of [crew.driver, ...Object.keys(crew.day ?? {}), ...Object.keys(crew.night ?? {})].filter(Boolean)) assert.ok(rules.types[type], id + ' : type ' + type);
  }
  for (const id of Object.keys(CREWS.lines)) assert.ok(living.lines.some(line => line.id === id), 'ligne ' + id);
  // Who keeps a weapon has the values of one, and none of them is armed while calm.
  for (const key of ['fermier', 'berger', 'bucheron']) {
    const type = rules.types[key];
    assert.equal(type.armed, false); assert.equal(type.provoked, true);
    for (const field of ['damage', 'range', 'fireSeconds', 'accuracy', 'honor']) assert.ok(type[field] > 0, key + '.' + field);
  }
  assert.equal(rules.types.bucheron.melee, true);
  for (const key of ['biker', 'milice', 'mutin']) assert.equal(rules.types[key].armed, true, key);
  assert.equal(rules.types.detenu.armed, false);
  // Where they live, by day or by night, as the tables give them to the cells.
  const typesAround = (siteId, clock) => {
    const site = world.sites.find(item => item.id === siteId), size = rules.population.cellMeters, found = new Set();
    for (let cz = Math.floor((site.z - 300) / size); cz <= Math.floor((site.z + 300) / size); cz++) for (let cx = Math.floor((site.x - 300) / size); cx <= Math.floor((site.x + 300) / size); cx++) {
      for (const group of F.islesPeopleCellV1(rules, world, cx, cz, SEED, clock)) if (group.zone === siteId) found.add(group.type);
    }
    return found;
  };
  const expect = [['2.1', NOON, 'bucheron'], ['7.1', NOON, 'berger'], ['B.1', NOON, 'detenu'], ['B.1', NOON, 'mutin'], ['1S.3', MIDNIGHT, 'biker'], ['1S.4', NOON, 'milice'], ['2.7', NOON, 'fermier']];
  for (const [siteId, clock, type] of expect) assert.ok(typesAround(siteId, clock).has(type), type + ' à ' + siteId);
  // A provoked person starts as a civilian of its cell.
  const flats = world.sites.find(item => item.id === '2.7'), size = rules.population.cellMeters;
  const farmers = [];
  for (let cz = Math.floor((flats.z - 300) / size); cz <= Math.floor((flats.z + 300) / size); cz++) for (let cx = Math.floor((flats.x - 300) / size); cx <= Math.floor((flats.x + 300) / size); cx++) {
    farmers.push(...F.islesPeopleCellV1(rules, world, cx, cz, SEED, NOON).filter(group => group.type === 'fermier'));
  }
  assert.ok(farmers.length && farmers.every(group => group.role === 'civil'));
});

test('a crew: the driver at the front, the passengers in rows behind, the same vehicle always gives the same crew', () => {
  const bus = vehicle(), day = F.islesCrewOfV1(rules, bus, SEED, 'day');
  assert.equal(day[0].type, 'conducteur'); assert.equal(day[0].driver, true);
  assert.ok(day[0].along > 4, 'le conducteur est à l’avant');
  for (const seat of day) {
    assert.ok(Math.abs(seat.along) <= bus.length / 2 && Math.abs(seat.across) <= bus.width / 2, 'siège dans la caisse');
    if (!seat.driver) assert.ok(CREWS.kinds.bus.day[seat.type], seat.type + ' est un passager du bus le jour');
  }
  assert.deepEqual(F.islesCrewOfV1(rules, bus, SEED, 'day'), day);
  // Over the vehicles of a line, the passengers stay within the table, and the night is emptier than the day.
  let dayHeads = 0, nightHeads = 0;
  for (let n = 1; n <= 20; n++) {
    const d = F.islesCrewOfV1(rules, vehicle({id: 'B1#' + n}), SEED, 'day'), night = F.islesCrewOfV1(rules, vehicle({id: 'B1#' + n}), SEED, 'night');
    for (const [type, most] of Object.entries(CREWS.kinds.bus.day)) assert.ok(d.filter(seat => seat.type === type && !seat.driver).length <= most);
    dayHeads += d.length - 1; nightHeads += night.length - 1;
  }
  assert.ok(dayHeads > nightHeads && nightHeads > 0, dayHeads + ' passagers le jour, ' + nightHeads + ' la nuit');
  // A line may change the crew of its kind: the poachers' pick-up carries armed poachers; the cable car has no driver.
  const poachers = F.islesCrewOfV1(rules, vehicle({id: 'P1#1', lineId: 'P1', kind: 'pickup', length: 5.5, width: 2}), SEED, 'night');
  assert.equal(poachers[0].type, 'braconnier');
  assert.ok(poachers.every(seat => rules.types[seat.type].armed));
  for (let n = 1; n <= 6; n++) assert.ok(F.islesCrewOfV1(rules, vehicle({id: 'K1#' + n, lineId: 'K1', kind: 'telepherique'}), SEED, 'day').every(seat => !seat.driver));
  // A kind without a table (unknown) carries nobody.
  assert.deepEqual(F.islesCrewOfV1(rules, vehicle({kind: 'soucoupe', lineId: 'X'}), SEED, 'day'), []);
});

test('on board: the crew sits in its seats and moves, turns and climbs with the vehicle; it leaves with it', () => {
  const ground = openGround('2.7');
  const at = time => vehicle({x: ground.x + time * 8, y: ground.y + time * 0.5, z: ground.z, yaw: Math.PI / 2 + time * 0.05});
  const seats = F.islesCrewOfV1(rules, at(0), SEED, 'day');
  const hunter = {x: ground.x, y: ground.y, z: ground.z - 60, cloaked: true, moving: false};
  let state = F.createIslesPeopleV1(SEED);
  for (let i = 0; i <= 30; i++) {
    const v = at(i * STEP);
    state = F.stepIslesPeopleV1(state, alone, world, hunter, NOON, CLEAR, STEP, [v]).state;
    const crew = state.people.filter(person => person.aboard === v.id);
    assert.equal(crew.length, seats.length);
    for (const person of crew) {
      const seat = seats.find(item => person.id.endsWith(':' + item.index));
      const x = v.x + seat.along * Math.sin(v.yaw) + seat.across * Math.cos(v.yaw), z = v.z + seat.along * Math.cos(v.yaw) - seat.across * Math.sin(v.yaw);
      assert.ok(Math.abs(person.x - x) < 1e-9 && Math.abs(person.z - z) < 1e-9 && person.y === v.y, person.id + ' à sa place');
      assert.equal(person.type, seat.type);
    }
  }
  assert.ok(F.islesPeopleViewV1(state).every(item => item.aboard === 'B1#1'));
  // The vehicle goes beyond the reach of the crews: its people are gone; with no list of vehicles, nothing changes.
  const gone = F.stepIslesPeopleV1(state, alone, world, hunter, NOON, CLEAR, STEP, [vehicle({x: ground.x + CREWS.radiusMeters + 200, z: ground.z})]).state;
  assert.equal(gone.people.filter(person => person.aboard).length, 0);
  const kept = F.stepIslesPeopleV1(state, alone, world, hunter, NOON, CLEAR, STEP).state;
  assert.equal(kept.people.filter(person => person.aboard).length, seats.length);
  // Never more than `maxAboard` people on board, the nearest vehicles first.
  const many = Array.from({length: 30}, (_, n) => vehicle({id: 'B1#' + (n + 1), x: ground.x + n * 3, z: ground.z}));
  const full = F.stepIslesPeopleV1(F.createIslesPeopleV1(SEED), alone, world, hunter, NOON, CLEAR, STEP, many).state;
  assert.ok(full.people.filter(person => person.aboard).length <= CREWS.maxAboard);
  assert.ok(full.people.some(person => person.aboard === 'B1#1'));
});

test('passengers who see the hunter panic in their seats and report; from inside a closed bus nobody sees its roof, from an open pick-up they do', () => {
  const ground = openGround('2.7');
  const bus = vehicle({x: ground.x, y: ground.y, z: ground.z, yaw: 0});
  // Uncloaked, 8 m ahead of the bus: the passengers panic but stay on board, and the alarm is given.
  const seen = run(F.createIslesPeopleV1(SEED), alone, PER.reportSeconds + 2, () => ({x: ground.x, y: ground.y, z: ground.z + 14, cloaked: false, moving: false}), () => [bus]);
  assert.ok(seen.events.some(event => event.type === 'panic'));
  assert.ok(seen.events.some(event => event.type === 'report' && event.by.startsWith('v:B1#1:')));
  for (const person of seen.state.people) assert.ok(Math.abs(person.x - ground.x) < 2 && Math.abs(person.z - ground.z) < 7, person.id + ' est resté à bord');
  // Uncloaked on the roof of that bus: nobody inside sees it.
  const roof = run(F.createIslesPeopleV1(SEED), alone, PER.reportSeconds + 2, () => ({x: ground.x, y: ground.y + bus.height, z: ground.z, cloaked: false, moving: false, riding: bus.id}), () => [bus]);
  assert.equal(roof.events.filter(event => event.type === 'report' || event.type === 'panic').length, 0);
  // On the bed of the patrol pick-up of the quarantine, the soldiers see it, report and fire.
  const pickup = vehicle({id: 'P3#1', lineId: 'P3', kind: 'pickup', x: ground.x, y: ground.y, z: ground.z, length: 5.5, width: 2, height: 1.9});
  const patrol = run(F.createIslesPeopleV1(SEED), alone, PER.reportSeconds + 3, () => ({x: ground.x, y: ground.y + pickup.height, z: ground.z - 1, cloaked: false, moving: false, riding: pickup.id}), () => [pickup]);
  assert.ok(patrol.events.some(event => event.type === 'report'));
  assert.ok(patrol.events.some(event => event.type === 'shot' && event.by.startsWith('v:P3#1:')), 'les soldats tirent depuis la benne');
});

test('a farmer keeps his rifle: forbidden while calm, he takes it up after watching the hunter and becomes a prey; struck first, he defends himself for no honour', () => {
  const ground = openGround('2.7');
  // A parked pick-up of the farm, its driver a farmer: a person that stays where the test wants it.
  const farm = {...alone, crews: {...CREWS, kinds: {...CREWS.kinds, pickup: {driver: 'fermier', open: true}}}};
  const truck = vehicle({id: 'F#1', lineId: 'ferme', kind: 'pickup', x: ground.x, y: ground.y, z: ground.z, yaw: 0, length: 5.5, width: 2, height: 1.9});
  const fermier = 'v:F#1:d:0', close = {x: ground.x, y: ground.y, z: ground.z + 12, cloaked: false, moving: false};
  // Calm: a kill is a fault.
  const calm = run(F.createIslesPeopleV1(SEED), farm, 0.2, () => ({...close, cloaked: true, z: ground.z - 40}), () => [truck]).state;
  assert.equal(F.islesPeopleViewV1(calm).find(item => item.id === fermier).armed, false);
  const fault = F.damageIslesPeopleV1(calm, farm, fermier, 500);
  assert.equal(fault.fault, true); assert.equal(fault.honor, rules.code.faultHonor);
  // Watched long enough: he takes up the rifle (a threat), fires, and his kill is honourable.
  const threat = run(calm, farm, PER.reportSeconds + 3, () => close, () => [truck]);
  assert.deepEqual(threat.events.filter(event => event.type === 'armed').map(event => [event.by, event.provoked]), [[fermier, 'threat']]);
  assert.ok(threat.events.some(event => event.type === 'shot' && event.by === fermier));
  const prey = F.damageIslesPeopleV1(threat.state, farm, fermier, 500, {unseen: false});
  assert.equal(prey.fault, false); assert.equal(prey.honor, rules.types.fermier.honor);
  // Struck first without being killed: he defends himself, and killing him then is no fault but gives nothing.
  const struck = F.damageIslesPeopleV1(calm, farm, fermier, 10);
  assert.equal(struck.fault, false);
  const defence = run(struck.state, farm, 0.3, () => ({...close, z: ground.z + 1.5}), () => [truck]);
  assert.deepEqual(defence.events.filter(event => event.type === 'armed').map(event => event.provoked), ['struck']);
  const defended = F.damageIslesPeopleV1(defence.state, farm, fermier, 500, {unseen: false});
  assert.equal(defended.fault, false); assert.equal(defended.honor, rules.code.provokedStruckHonor);
});

test('a lumberjack fights with his axe: he only strikes within reach of the blow', () => {
  const ground = openGround('2.7');
  const camp = {...alone, crews: {...CREWS, kinds: {...CREWS.kinds, pickup: {driver: 'bucheron', open: true}}}};
  const truck = vehicle({id: 'L#1', lineId: 'scierie', kind: 'pickup', x: ground.x, y: ground.y, z: ground.z, yaw: 0, length: 5.5, width: 2, height: 1.9});
  const watched = run(F.createIslesPeopleV1(SEED), camp, PER.reportSeconds + 3, () => ({x: ground.x, y: ground.y, z: ground.z + 10, cloaked: false, moving: false}), () => [truck]);
  assert.ok(watched.events.some(event => event.type === 'armed'));
  assert.equal(watched.events.filter(event => event.type === 'shot').length, 0, 'pas de coup à 10 m');
  const near = run(watched.state, camp, 3, () => ({x: ground.x, y: ground.y, z: ground.z + 3.5, cloaked: false, moving: false}), () => [truck]);
  assert.ok(near.events.some(event => event.type === 'shot'), 'un coup de hache à portée');
});

test('a dog scents the cloaked hunter through cover, barks the alarm and bites; killing it is neither honour nor fault', () => {
  const ground = openGround('2.7');
  const kennel = {...alone, crews: {...CREWS, kinds: {...CREWS.kinds, pickup: {driver: 'chien', open: true}}}};
  // A dog in the bed of a parked pick-up, the hunter cloaked and still behind it, within its scent.
  const truck = vehicle({id: 'D#1', lineId: 'chenil', kind: 'pickup', x: ground.x, y: ground.y, z: ground.z, yaw: 0, length: 5.5, width: 2, height: 1.9});
  const dog = 'v:D#1:d:0', behind = {x: ground.x, y: ground.y, z: ground.z - rules.types.chien.scent + 3, cloaked: true, moving: false};
  const scented = run(F.createIslesPeopleV1(SEED), kennel, PER.reportSeconds + 1, () => behind, () => [truck]);
  assert.ok(scented.events.some(event => event.type === 'report' && event.by === dog), 'le chien aboie : alerte');
  // A civilian would not see a cloaked hunter standing still behind him at that distance.
  const farm = {...alone, crews: {...CREWS, kinds: {...CREWS.kinds, pickup: {driver: 'citadin', open: true}}}};
  const blind = run(F.createIslesPeopleV1(SEED), farm, PER.reportSeconds + 1, () => behind, () => [truck]);
  assert.equal(blind.events.filter(event => event.type === 'report').length, 0);
  // Out of scent, the dog sleeps on; rain takes half of the scent.
  const far = run(F.createIslesPeopleV1(SEED), kennel, PER.reportSeconds + 1, () => ({...behind, z: ground.z - rules.types.chien.scent - 2}), () => [truck]);
  assert.equal(far.events.filter(event => event.type === 'report').length, 0);
  const wet = [];
  let state = F.createIslesPeopleV1(SEED);
  for (let i = 0; i < (PER.reportSeconds + 1) / STEP; i++) {
    const out = F.stepIslesPeopleV1(state, kennel, world, behind, NOON, {...CLEAR, noiseCover: 1}, STEP, [truck]);
    state = out.state; wet.push(...out.events);
  }
  assert.equal(wet.filter(event => event.type === 'report').length, 0, 'sous la pluie, le chien ne sent pas le chasseur à cette distance');
  // Close by, it bites.
  const at = scented.state.people.find(person => person.id === dog);
  const bite = run(scented.state, kennel, 3, () => ({...behind, x: at.x, z: at.z - 1.2}), () => [truck]);
  assert.ok(bite.events.some(event => event.type === 'shot' && event.by === dog));
  const killed = F.damageIslesPeopleV1(bite.state, kennel, dog, 500);
  assert.deepEqual([killed.killed, killed.fault, killed.honor], [true, false, rules.code.dogHonor]);
  // Dogs live with the shepherd, the farmers and the ranchers, and come with the police at level 2.
  assert.ok(rules.stamps.croft.day.chien && rules.stamps.farm.day.chien && rules.stamps.ranch.day.chien);
  assert.ok(rules.alert.responders.police['2'].chien && rules.alert.responders.armee['3'].chien);
});

test('drivers move their vehicles: a frightened one speeds away, one who fights or dies at the wheel stops it, a calm one catches up', () => {
  const ground = openGround('2.7');
  const bus = vehicle({x: ground.x, y: ground.y, z: ground.z, yaw: 0});
  // The hunter in front of the bus: the driver panics.
  const seen = run(F.createIslesPeopleV1(SEED), alone, 2, () => ({x: ground.x, y: ground.y, z: ground.z + 10, cloaked: false, moving: false}), () => [bus]);
  assert.deepEqual(F.islesDriverReactionsV1(seen.state), {'B1#1': 'flee'});
  // Killed at the wheel: the bus stops. The driver of the poachers' pick-up fights: it stops too.
  const dead = F.damageIslesPeopleV1(seen.state, alone, 'v:B1#1:d:0', 500).state;
  assert.deepEqual(F.islesDriverReactionsV1(dead), {'B1#1': 'stop'});
  const pickup = vehicle({id: 'P1#1', lineId: 'P1', kind: 'pickup', x: ground.x, y: ground.y, z: ground.z, length: 5.5, width: 2, height: 1.9});
  const fight = run(F.createIslesPeopleV1(SEED), alone, PER.reportSeconds + 1, () => ({x: ground.x, y: ground.y, z: ground.z + 10, cloaked: false, moving: false}), () => [pickup], MIDNIGHT);
  assert.equal(F.islesDriverReactionsV1(fight.state)['P1#1'], 'stop');
  // Unseen: no reaction.
  const calm = run(F.createIslesPeopleV1(SEED), alone, 1, () => ({x: ground.x, y: ground.y, z: ground.z - 80, cloaked: true, moving: false}), () => [bus]);
  assert.deepEqual(F.islesDriverReactionsV1(calm.state), {});

  // The delays: a held vehicle stays where it is while the timetable runs on, then catches up; a fleeing one runs ahead.
  const R = CREWS.reactions;
  let delays = {};
  for (let i = 0; i < 100; i++) delays = F.islesVehicleDelaysStepV1(delays, {'B1#1': 'stop'}, R, 0.1);
  assert.ok(Math.abs(delays['B1#1'].seconds - 10) < 1e-9 && delays['B1#1'].rate === 1);
  for (let i = 0; i < 100; i++) delays = F.islesVehicleDelaysStepV1(delays, {}, R, 0.1);
  assert.ok(Math.abs(delays['B1#1'].seconds - (10 - 10 * R.recoverFactor)) < 1e-9 && delays['B1#1'].rate === -R.recoverFactor);
  for (let i = 0; i < 1000 && delays['B1#1']; i++) delays = F.islesVehicleDelaysStepV1(delays, {}, R, 0.1);
  assert.deepEqual(delays, {}, 'revenu à l’heure, le retard est oublié');
  for (let i = 0; i < 50; i++) delays = F.islesVehicleDelaysStepV1(delays, {'B1#1': 'flee'}, R, 0.1);
  assert.ok(delays['B1#1'].seconds < 0 && delays['B1#1'].rate === -R.fleeFactor);
  // Never beyond the most a timetable may slip.
  let long = {};
  for (let i = 0; i < 20; i++) long = F.islesVehicleDelaysStepV1(long, {'B1#1': 'stop'}, R, R.maxSeconds / 10);
  assert.equal(long['B1#1'].seconds, R.maxSeconds);
  // The weather holds a vehicle at its stop for as long as it lasts, beyond that limit, and it catches up afterwards.
  let storm = {};
  for (let i = 0; i < 20; i++) storm = F.islesVehicleDelaysStepV1(storm, {'F1#1': 'hold'}, R, R.maxSeconds / 5);
  assert.equal(storm['F1#1'].seconds, 4 * R.maxSeconds);
  const after = F.islesVehicleDelaysStepV1(storm, {}, R, 10);
  assert.ok(after['F1#1'].seconds < storm['F1#1'].seconds && after['F1#1'].rate === -R.recoverFactor);

  // On the network: a vehicle held for 60 s is where it was 60 s earlier, and stands still; one fleeing goes further than on time.
  const network = F.createIslesTransportNetworkV1(living, source);
  const at = (time, delays) => F.islesVehiclesAtV1(network, time, undefined, {delays}).find(v => v.id === 'B1#1');
  const T0 = 4000;
  const held = at(T0 + 60, {'B1#1': {seconds: 60, rate: 1}}), before = at(T0);
  assert.ok(Math.abs(held.x - before.x) < 1e-9 && Math.abs(held.z - before.z) < 1e-9);
  assert.equal(held.speed, 0); assert.equal(held.stopped, true);
  const onTime = at(T0 + 60, {}), ahead = at(T0 + 60, {'B1#1': {seconds: -30, rate: -1}}), timetable = at(T0 + 90, {});
  assert.ok(Math.abs(ahead.x - timetable.x) < 1e-9 && Math.abs(ahead.z - timetable.z) < 1e-9 && ahead.speed === 2 * timetable.speed);
  assert.ok(onTime.id === 'B1#1');
  // A vehicle held at a stop does not move while the hold lasts: no jump, whatever the time.
  let stopTime = T0;
  while (!at(stopTime, {}).stopped || !at(stopTime, {}).stopId) stopTime += 1;
  const quay = at(stopTime, {});
  for (const later of [60, 600, 3600]) {
    const held = at(stopTime + later, {'B1#1': {seconds: later, rate: 1}});
    assert.ok(Math.hypot(held.x - quay.x, held.z - quay.z) < 1e-6 && held.stopped && held.stopId === quay.stopId);
  }
});

test('review: a blade or a bite needs the hunter within reach in height; struck first wins over a body found; an open deck carries its crew on top', () => {
  const ground = openGround('2.7');
  const camp = {...alone, crews: {...CREWS, kinds: {...CREWS.kinds, pickup: {driver: 'bucheron', open: true}}}};
  const truck = vehicle({id: 'L#1', lineId: 'scierie', kind: 'pickup', x: ground.x, y: ground.y, z: ground.z, yaw: 0, length: 5.5, width: 2, height: 1.9});
  const deck = ground.y + truck.height;
  // The hunter 20 m above the lumberjack (a roof, a tree): seen, but never struck.
  const above = run(F.createIslesPeopleV1(SEED), camp, PER.reportSeconds + 4, () => ({x: ground.x, y: deck + 20, z: ground.z + 2, cloaked: false, moving: false}), () => [truck]);
  assert.ok(above.events.some(event => event.type === 'armed'));
  assert.equal(above.events.filter(event => event.type === 'shot').length, 0, 'pas de coup de hache à 20 m de haut');
  const level = run(above.state, camp, 3, () => ({x: ground.x, y: deck, z: ground.z + 2, cloaked: false, moving: false}), () => [truck]);
  assert.ok(level.events.some(event => event.type === 'shot'), 'à hauteur, le coup part');

  // An open deck: the crew stands on it, where the hunter walks (the deck of islesVehicleDeckV1).
  const person = level.state.people.find(p => p.id === 'v:L#1:d:0');
  assert.equal(person.y, deck);
  const bus = vehicle({x: ground.x + 40, y: ground.y, z: ground.z, yaw: 0});
  const closed = run(F.createIslesPeopleV1(SEED), alone, 0.2, () => ({x: ground.x + 40, y: ground.y, z: ground.z - 80, cloaked: true, moving: false}), () => [bus]);
  assert.ok(closed.state.people.filter(p => p.aboard === bus.id).every(p => p.y === bus.y), 'dans un véhicule fermé, au plancher');

  // A farmer struck first who also finds a body in the same step defends himself: no honour.
  const farm = {...alone, crews: {...CREWS, kinds: {...CREWS.kinds, pickup: {driver: 'fermier', open: true}, taxi: {driver: 'citadin', open: true}}}};
  const mine = vehicle({id: 'F#1', lineId: 'ferme', kind: 'pickup', x: ground.x, y: ground.y, z: ground.z, yaw: 0, length: 5.5, width: 2, height: 1.9});
  // The other vehicle right ahead of the farmer, within the cone of his eyes.
  const other = vehicle({id: 'C#1', lineId: 'ville', kind: 'taxi', x: ground.x, y: ground.y, z: ground.z + 8, yaw: 0, length: 4.5, width: 1.8, height: 1.5});
  const hidden = () => ({x: ground.x, y: ground.y, z: ground.z - 60, cloaked: true, moving: false});
  let state = run(F.createIslesPeopleV1(SEED), farm, 0.2, hidden, () => [mine, other]).state;
  state = F.damageIslesPeopleV1(state, farm, 'v:C#1:d:0', 500).state;
  state = F.damageIslesPeopleV1(state, farm, 'v:F#1:d:0', 5).state;
  // He looks around in this very step: the blow and the body come together.
  state = {...state, people: state.people.map(p => p.id === 'v:F#1:d:0' ? {...p, lookTimer: 0} : p)};
  const after = run(state, farm, 1, hidden, () => [mine, other]);
  const armed = after.events.find(event => event.type === 'armed' && event.by === 'v:F#1:d:0');
  assert.ok(armed); assert.equal(armed.provoked, 'struck');
  assert.equal(F.damageIslesPeopleV1(after.state, farm, 'v:F#1:d:0', 500).honor, rules.code.provokedStruckHonor);
});

test('a dog follows its master: it keeps close, runs after him, and goes where he last saw the hunter', () => {
  const ground = openGround('2.7');
  // A farmer and a dog taken off a pick-up, set on foot 30 m apart.
  const farm = {...alone, crews: {...CREWS, kinds: {...CREWS.kinds, pickup: {driver: 'fermier', open: true}}}};
  const kennel = {...alone, crews: {...CREWS, kinds: {...CREWS.kinds, pickup: {driver: 'chien', open: true}}}};
  const truck = vehicle({id: 'F#1', lineId: 'ferme', kind: 'pickup', x: ground.x, y: ground.y, z: ground.z, yaw: 0, length: 5.5, width: 2, height: 1.9});
  const hidden = () => ({x: ground.x + 60, y: ground.y, z: ground.z + 60, cloaked: true, moving: false});
  const farmer = run(F.createIslesPeopleV1(SEED), farm, 0.2, hidden, () => [truck]).state.people.find(p => p.type === 'fermier');
  const dog = run(F.createIslesPeopleV1(SEED + 1), kennel, 0.2, hidden, () => [truck]).state.people.find(p => p.type === 'chien');
  const onFoot = (p, x, z, id) => ({...p, id, group: id, aboard: null, aboardOpen: false, driver: false, x, z, y: ground.y, homeX: x, homeZ: z, goalX: x, goalZ: z, state: 'idle', timer: 0});
  let state = {...F.createIslesPeopleV1(SEED), scanTimer: 1e9, people: [onFoot(farmer, ground.x, ground.z, 'm'), onFoot(dog, ground.x + 30, ground.z, 'd')]};
  const at = (s, id) => s.people.find(p => p.id === id);
  const gap = s => Math.hypot(at(s, 'm').x - at(s, 'd').x, at(s, 'm').z - at(s, 'd').z);
  const T = rules.types.chien;
  state = run(state, alone, 10, hidden, () => []).state;
  assert.ok(gap(state) <= 2 * T.followMeters + 1, 'le chien a rejoint son maître : ' + gap(state).toFixed(1));
  // Calm, it stays near him.
  const calm = run(state, alone, 30, hidden, () => []).state;
  assert.ok(gap(calm) <= 2 * T.followMeters + 1);
  // Out of reach of any master, it keeps to its own place.
  const lone = {...calm, people: [{...at(calm, 'd'), x: ground.x + 100, homeX: ground.x + 100}, at(calm, 'm')]};
  assert.equal(at(run(lone, alone, 2, hidden, () => []).state, 'd').state === 'search', false);
  // The master searches: the dog runs to where he last saw the hunter.
  // (The dog thinks first in this step, while the master is still searching.)
  const alarm = {...calm, people: [at(calm, 'd'), {...at(calm, 'm'), state: 'search', lastX: ground.x + 20, lastZ: ground.z + 20, mind: 99, timer: 99}]};
  const chased = run(alarm, alone, STEP, hidden, () => []).state;
  assert.deepEqual([at(chased, 'd').state, at(chased, 'd').lastX, at(chased, 'd').lastZ], ['search', ground.x + 20, ground.z + 20]);
});

test('every type of person names a model of the registry, and the new types have their own rigged model', async () => {
  const {readFile} = await import('node:fs/promises');
  const registry = JSON.parse(await readFile('app/game/data/islesModelsV1.json', 'utf8')).models;
  for (const [type, kind] of Object.entries(rules.types)) if (kind.model) assert.ok(registry[kind.model], type + ' : modèle ' + kind.model + ' absent du registre');
  for (const [type, model] of [['fermier', 'fermier'], ['berger', 'fermier'], ['bucheron', 'bucheron'], ['biker', 'biker'], ['detenu', 'detenu'], ['mutin', 'detenu']]) {
    assert.equal(rules.types[type].model, model);
    assert.ok(registry[model].runUrl, model + ' : clip de course');
  }
});

test('vehicles near a point: skipping the lines whose path stays far gives exactly the vehicles of the full list', () => {
  const network = F.createIslesTransportNetworkV1(living, source);
  const xs = network.stops.map(stop => stop.x), zs = network.stops.map(stop => stop.z);
  for (let k = 0; k < 40; k++) {
    const x = xs[k % xs.length] + (k % 7 - 3) * 300, z = zs[(k * 3) % zs.length] + (k % 5 - 2) * 300, time = 977 * k, radius = 150 + 60 * (k % 6);
    const near = F.islesVehiclesAtV1(network, time, {x, z, radius}).map(v => v.id).sort();
    const all = F.islesVehiclesAtV1(network, time).filter(v => Math.hypot(v.x - x, v.z - z) <= radius).map(v => v.id).sort();
    assert.deepEqual(near, all);
  }
});
