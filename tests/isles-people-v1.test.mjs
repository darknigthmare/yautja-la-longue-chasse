import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesMapV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
// The module reads the `people` section only; the world is the one the game streams (the living data carries its relief).
const rules = living.people;
const world = F.createArchipelagoWorldV1(source, 900, living);
const T = F.ISLES_PEOPLE_TUNING_V1, POP = rules.population, PER = rules.perception, CELL = POP.cellMeters, TILE = world.map.tileMeters, SEED = source.seed;
const NOON = {hour: 12, day: 0}, MIDNIGHT = {hour: 0, day: 0}, CLEAR = living.weatherTypes.clair;
const STEP = 0.1, WARM_UP = 1, FAR_AWAY = 1200;
/** Columns nobody may stand on, and the tall ones that hide a body. */
const OBSTACLES = new Set(['tree', 'pine', 'palm', 'cactus', 'deadtree', 'wall', 'roof', 'pillar', 'building', 'crate', 'ruin', 'lava']);
const WALLS = new Set(['building', 'roof', 'wall']);
const WET = new Set(['water', 'ford']);

const siteOf = id => { const site = world.sites.find(item => item.id === id); assert.ok(site, 'le site ' + id + ' existe'); return site; };
const tileOf = (x, z) => world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE));
const kindAt = (x, z) => tileOf(x, z).kind;
const groundAt = (x, z) => tileOf(x, z).height;
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const hunter = (x, z, more = {}) => ({x, y: Math.max(0, groundAt(x, z)), z, cloaked: false, moving: false, ...more});
const hidden = (x, z) => hunter(x, z, {cloaked: true, moving: false});
const periodOf = clock => F.islesPeopleDayV1(clock.hour) ? 'day' : 'night';
const civil = group => group.role === 'civil';

const memo = new Map();
/** Groups of every cell (64 m) whose centre is within `radius` of a point. Computed once per place and half of the day. */
function around(at, radius, clock = NOON) {
  const key = Math.round(at.x) + ':' + Math.round(at.z) + ':' + radius + ':' + clock.hour;
  if (!memo.has(key)) {
    const cells = [];
    for (let cz = Math.floor((at.z - radius) / CELL); cz <= Math.floor((at.z + radius) / CELL); cz++) for (let cx = Math.floor((at.x - radius) / CELL); cx <= Math.floor((at.x + radius) / CELL); cx++) {
      const x = (cx + 0.5) * CELL, z = (cz + 0.5) * CELL;
      if (Math.hypot(x - at.x, z - at.z) <= radius) cells.push({cx, cz, x, z, groups: F.islesPeopleCellV1(rules, world, cx, cz, SEED, clock)});
    }
    memo.set(key, cells);
  }
  return memo.get(key);
}
const groupsAround = (at, radius, clock) => around(at, radius, clock).flatMap(cell => cell.groups);
const heads = groups => groups.reduce((sum, group) => sum + group.members.length, 0);
/** Centre of every cell of the bounding box of an island that lies on that island. */
function landCells(id) {
  const island = source.islands.find(item => item.id === id), perKm = source.scale * 1000;
  const points = [island.outline, ...(island.parts ?? [])].flat();
  const xs = points.map(p => p[0] * perKm), zs = points.map(p => p[1] * perKm), cells = [];
  for (let cz = Math.floor(Math.min(...zs) / CELL); cz <= Math.floor(Math.max(...zs) / CELL); cz++) for (let cx = Math.floor(Math.min(...xs) / CELL); cx <= Math.floor(Math.max(...xs) / CELL); cx++) {
    const x = (cx + 0.5) * CELL, z = (cz + 0.5) * CELL;
    if (world.placeAt(x, z)?.islandId === id) cells.push({cx, cz, x, z});
  }
  return cells;
}
/** Cells of an island further than `metres` from every anchor: the wild. At most `count`, spread evenly. */
function wildCells(id, metres, count) {
  const wild = landCells(id).filter(cell => world.sites.every(site => far(site, cell) > metres));
  return wild.length <= count ? wild : Array.from({length: count}, (_, i) => wild[Math.floor(i * wild.length / count)]);
}

/** A starting place: finite, in its cell, on the ground, neither in water nor on a building or a tree. */
function assertStart(group, member) {
  const kind = kindAt(member.x, member.z), where = group.type + ' sur ' + kind + ' (' + group.key + ')';
  assert.ok([member.x, member.y, member.z].every(Number.isFinite), where);
  assert.ok(Math.abs(member.x - (group.cellX + 0.5) * CELL) <= CELL && Math.abs(member.z - (group.cellZ + 0.5) * CELL) <= CELL, 'près de sa cellule : ' + where);
  assert.ok(!WET.has(kind), 'dans l’eau : ' + where);
  assert.ok(!OBSTACLES.has(kind), 'sur un obstacle : ' + where);
  assert.ok(F.isWalkableV1(world.map, Math.floor(member.x / TILE), Math.floor(member.z / TILE)), 'tuile praticable : ' + where);
  assert.ok(Math.abs(member.y - groundAt(member.x, member.z)) < 1e-6, 'au sol : ' + where);
}
/** A person of the running state stays on the ground people can walk on. */
function assertLive(person) {
  const where = person.type + ' ' + person.id + ' (' + person.state + ')', kind = kindAt(person.x, person.z);
  assert.ok([person.x, person.y, person.z, person.yaw, person.health, person.seen, person.timer].every(Number.isFinite), where);
  assert.ok(!WET.has(kind) && !OBSTACLES.has(kind), where + ' sur ' + kind);
  assert.ok(Math.abs(person.y - groundAt(person.x, person.z)) < 1e-6, where + ' au sol');
}
/** Runs the people for `seconds`; `playerAt(time)` gives the hunter. Returns the last state and every event (stamped with its time). */
function run(state, seconds, playerAt, clock = NOON, weather = CLEAR, each = () => {}) {
  const events = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const out = F.stepIslesPeopleV1(state, rules, world, playerAt(i * STEP), clock, weather, STEP);
    state = out.state; events.push(...out.events.map(event => ({...event, time: i * STEP}))); each(state, out.events, i * STEP);
  }
  return {state, events};
}
const personOf = (state, id) => state.people.find(person => person.id === id);
/** Tiles under the straight line between two points. */
function lineTiles(from, to) {
  const steps = Math.max(1, Math.ceil(far(from, to) / (TILE / 4)));
  return Array.from({length: steps + 1}, (_, i) => tileOf(from.x + (to.x - from.x) * i / steps, from.z + (to.z - from.z) * i / steps));
}
/** Open, level ground all along a line: nothing hides, nothing blocks. */
const openLine = (from, to) => { const tiles = lineTiles(from, to); return tiles.every(tile => !WET.has(tile.kind) && !OBSTACLES.has(tile.kind) && tile.kind !== 'bush' && tile.kind !== 'reed' && tile.kind !== 'crop' && Math.abs(tile.height - tiles[0].height) < 0.5); };
/** The same over a corridor three lines wide. */
function openCorridor(from, to) {
  const d = far(from, to), sideX = (to.z - from.z) / d * TILE, sideZ = -(to.x - from.x) / d * TILE;
  return [-1, 0, 1].every(k => openLine({x: from.x + sideX * k, z: from.z + sideZ * k}, {x: to.x + sideX * k, z: to.z + sideZ * k}));
}
const ahead = (person, metres) => ({x: person.x + Math.sin(person.yaw) * metres, z: person.z + Math.cos(person.yaw) * metres});
/** People loaded and one second old, the hunter cloaked and still at `watch`. */
const warmUp = (watch, clock = NOON) => run(F.createIslesPeopleV1(SEED), WARM_UP, () => hidden(watch.x, watch.z), clock).state;
/** Every starting member of the groups around a point, with its group and its id. */
const membersAround = (at, radius, clock) => groupsAround(at, radius, clock).flatMap(group => group.members.map((member, index) => ({...member, id: group.key + ':' + index, group})));
/** A watching place `metres` from a member where the hunter stays further than `clear` from everybody else's starting point. */
function watchPlace(member, others, metres, clear) {
  for (let turn = 0; turn < 16; turn++) {
    const angle = turn * Math.PI / 8, at = {x: member.x + Math.sin(angle) * metres, z: member.z + Math.cos(angle) * metres};
    if (others.every(other => other.id === member.id || far(other, at) > clear)) return at;
  }
  return null;
}

test('a cell is a pure function of the cell, the seed, the world and the half of the day', () => {
  const midtown = siteOf('4.3'), cells = around(midtown, 200), again = F.createArchipelagoWorldV1(source, 900, living);
  let groups = 0, otherSeed = 0, otherNight = 0;
  for (const cell of cells) {
    assert.deepEqual(F.islesPeopleCellV1(rules, world, cell.cx, cell.cz, SEED, NOON), cell.groups);
    assert.deepEqual(F.islesPeopleCellV1(rules, again, cell.cx, cell.cz, SEED, NOON), cell.groups);
    // The hour only matters through the half of the day.
    assert.deepEqual(F.islesPeopleCellV1(rules, world, cell.cx, cell.cz, SEED, {hour: 15.5}), cell.groups);
    groups += cell.groups.length;
    for (const group of cell.groups) { assert.equal(group.period, 'day'); assert.equal(group.key, cell.cx + ':' + cell.cz + ':d:' + group.index); }
    if (JSON.stringify(F.islesPeopleCellV1(rules, world, cell.cx, cell.cz, SEED + 1, NOON)) !== JSON.stringify(cell.groups)) otherSeed++;
    if (JSON.stringify(F.islesPeopleCellV1(rules, world, cell.cx, cell.cz, SEED, MIDNIGHT)) !== JSON.stringify(cell.groups)) otherNight++;
  }
  assert.ok(groups > 0 && otherSeed > 0 && otherNight > 0, groups + ' groupes ; autre graine : ' + otherSeed + ' cellules ; nuit : ' + otherNight);
  assert.deepEqual([5.9, 6, 12, 19.9, 20, 0, 24 + 12].map(hour => F.islesPeopleDayV1(hour)), [false, true, true, true, false, false, true]);
});

test('Midtown is crowded with civilians by day and much emptier at night', () => {
  const midtown = siteOf('4.3'), day = groupsAround(midtown, 200, NOON), night = groupsAround(midtown, 200, MIDNIGHT);
  const civilians = heads(day.filter(civil)), cells = around(midtown, 200).length;
  assert.ok(civilians > 0, civilians + ' civils à Midtown de jour');
  assert.ok(civilians > heads(day.filter(group => !civil(group))), 'plus de civils que d’armés');
  assert.ok(heads(day) > heads(night) * 1.5, 'jour ' + heads(day) + ' personnes, nuit ' + heads(night) + ' sur ' + cells + ' cellules');
  assert.ok(heads(night) > 0, 'la ville ne se vide pas la nuit');
  for (const cell of around(midtown, 200)) assert.ok(heads(cell.groups) <= T.cellMost, 'au plus ' + T.cellMost + ' personnes par cellule');
  for (const group of [...day, ...night]) { assert.equal(group.zone, '4.3'); assert.equal(group.stamp, 'city'); assert.equal(group.islandId, 'calder'); }
});

test('nobody lives in the deep savanna of Tallgrass, and only rare hikers pass in the wilds of Hollowpine by day', () => {
  const savanna = wildCells('tallgrass', T.zoneMeters + CELL, 1200);
  assert.ok(savanna.length >= 100, savanna.length + ' cellules de savane loin de toute ancre');
  for (const cell of savanna) for (const clock of [NOON, MIDNIGHT]) assert.deepEqual(F.islesPeopleCellV1(rules, world, cell.cx, cell.cz, SEED, clock), []);
  const forest = wildCells('hollowpine', T.zoneMeters + CELL, 3000);
  assert.ok(forest.length >= 500, forest.length + ' cellules de forêt loin de toute ancre');
  let peopled = 0;
  for (const cell of forest) {
    const groups = F.islesPeopleCellV1(rules, world, cell.cx, cell.cz, SEED, NOON);
    if (groups.length) peopled++;
    for (const group of groups) {
      assert.deepEqual([group.type, group.role, group.zone, group.stamp, group.members.length], [T.wildType, 'civil', null, null, 1]);
      assertStart(group, group.members[0]);
    }
    assert.deepEqual(F.islesPeopleCellV1(rules, world, cell.cx, cell.cz, SEED, MIDNIGHT), []);
  }
  const share = peopled / forest.length;
  assert.ok(peopled > 0 && share < T.wildShare * 3, 'passants : ' + peopled + ' cellules sur ' + forest.length);
});

test('the poachers’ camp of Verdant holds armed poachers and nobody else', () => {
  const camp = siteOf('9.4');
  for (const clock of [NOON, MIDNIGHT]) {
    const groups = groupsAround(camp, T.smallZoneMeters, clock).filter(group => group.zone === '9.4');
    assert.ok(heads(groups) >= 3, heads(groups) + ' braconniers au camp');
    for (const group of groups) assert.deepEqual([group.type, group.role, group.islandId, group.stamp], ['braconnier', 'armed', 'verdant', 'camp']);
  }
  assert.equal(rules.types.braconnier.armed, true);
});

test('every zone holds only the types of its stamp and of its island, standing on walkable ground, never in water nor on a building', () => {
  let seen = 0;
  const zones = new Set();
  for (const site of world.sites) for (const clock of [NOON, MIDNIGHT]) {
    const period = periodOf(clock);
    for (const cell of around(site, 130, clock)) for (const group of cell.groups) {
      seen += group.members.length;
      const kind = rules.types[group.type], where = group.type + ' en ' + group.zone + ' (' + group.islandId + ', ' + period + ')';
      assert.ok(kind, 'type connu : ' + where);
      assert.equal(group.role, kind.armed ? 'armed' : 'civil');
      assert.ok(group.members.length >= 1 && group.members.length <= T.cellMost);
      for (const member of group.members) assertStart(group, member);
      if (group.zone === null) { assert.deepEqual([group.type, period], [T.wildType, 'day']); continue; }
      zones.add(group.zone);
      // The zone is the nearest anchor on the land under the cell, within its radius.
      const home = siteOf(group.zone), place = world.placeAt(cell.x, cell.z);
      assert.equal(group.stamp, home.stamp);
      assert.ok(far(home, cell) <= (T.smallStamps.includes(home.stamp) ? T.smallZoneMeters : T.zoneMeters), 'dans le rayon de sa zone : ' + where);
      if (place) { assert.equal(place.zone.split(' ')[0], group.zone); assert.equal(place.islandId, group.islandId); }
      const allowed = new Set([...Object.keys(rules.stamps[home.stamp]?.[period] ?? {}), ...Object.keys(rules.islands[group.islandId].zones[group.zone]?.[period] ?? {})]);
      assert.ok(allowed.has(group.type), 'hors liste : ' + where + ' ; prévus : ' + [...allowed].join(', '));
    }
  }
  assert.ok(seen > 500 && zones.size > 40, seen + ' personnes dans ' + zones.size + ' zones');
});

test('120 s around Midtown: at most 36 people, all of them on ground they can walk on; the same walk gives the same people', () => {
  const midtown = siteOf('4.3');
  // The hunter walks a loop through the streets (cloaked for a while), firing once on the way: people appear, flee, report, leave.
  const playerAt = time => hunter(midtown.x + Math.sin(time / 19) * 110, midtown.z + Math.sin(time / 31) * 110, {moving: true, cloaked: time > 70 && time < 100, noise: Math.abs(time - 60) < STEP / 2 ? 80 : 0});
  const everybody = new Set(), rises = [];
  let most = 0, highest = 0, level = 0;
  const first = run(F.createIslesPeopleV1(SEED), 120, playerAt, NOON, CLEAR, (state, events, time) => {
    most = Math.max(most, state.people.length); highest = Math.max(highest, state.alert.level);
    if (state.alert.level > level) rises.push(time);
    level = state.alert.level;
    assert.ok(state.people.length <= POP.maxActive, state.people.length + ' personnes actives');
    for (const person of state.people) { assertLive(person); everybody.add(person.id); assert.ok(far(person, playerAt(0)) < 1000); }
    assert.equal(new Set(state.people.map(person => person.id)).size, state.people.length, 'personne en double');
    assert.ok(state.alert.level >= 0 && state.alert.level <= rules.alert.max && Number.isFinite(state.alert.quiet));
  });
  assert.ok(most > 10 && everybody.size > most, most + ' à la fois, ' + everybody.size + ' en tout');
  assert.ok(highest >= 1 && first.events.filter(event => event.type === 'report').length > rises.length, 'un chasseur à découvert en ville est signalé par plusieurs personnes');
  // How far the alert climbs depends on who happens to stand where: over six other draws of the crowd, most reach level 2.
  let climbed = 0;
  for (let draw = 1; draw <= 6; draw++) {
    let top = 0;
    run(F.createIslesPeopleV1(SEED + draw), 120, playerAt, NOON, CLEAR, state => { top = Math.max(top, state.alert.level); });
    if (top >= 2) climbed++;
  }
  assert.ok(climbed >= 4, climbed + ' tirages sur 6 atteignent le niveau 2');
  // Whoever reports, the alert rises one level at most every 8 s.
  for (let i = 1; i < rises.length; i++) assert.ok(rises[i] - rises[i - 1] >= T.raiseSeconds - STEP - 1e-6, 'montées à ' + rises[i - 1].toFixed(1) + ' s et ' + rises[i].toFixed(1) + ' s');
  const view = F.islesPeopleViewV1(first.state);
  assert.equal(view.length, first.state.people.length);
  for (const item of view) {
    assert.deepEqual(Object.keys(item).sort(), ['aboard', 'armed', 'dead', 'health01', 'id', 'label', 'model', 'seeing', 'state', 'type', 'x', 'y', 'yaw', 'z']);
    assert.equal(item.label, rules.types[item.type].label); assert.equal(item.model, rules.types[item.type].model ?? item.type);
    assert.equal(item.armed, rules.types[item.type].armed); assert.equal(item.health01, 1); assert.equal(typeof item.seeing, 'boolean');
    assert.ok(['idle', 'walk', 'flee', 'alert', 'combat', 'search'].includes(item.state), item.state);
  }
  const alert = F.islesPeopleAlertV1(first.state);
  assert.deepEqual(Object.keys(alert).sort(), ['level', 'searchRadius', 'x', 'z']);
  assert.equal(alert.searchRadius, rules.alert.searchRadius[alert.level]);
  const second = run(F.createIslesPeopleV1(SEED), 120, playerAt);
  assert.deepEqual(second.state, first.state);
  assert.deepEqual(second.events, first.events);
  assert.deepEqual(JSON.parse(JSON.stringify(first.state)), first.state);
});

test('sight: light, weather, the cloak and thermal sights', () => {
  const plain = rules.types.policier, thermal = rules.types.swat, shown = {cloaked: false, moving: true}, still = {cloaked: true, moving: false}, sneaking = {cloaked: true, moving: true};
  const sight = (type, clock, player, weather = CLEAR) => F.islesPeopleSightV1(rules, type, clock, weather, player);
  assert.equal(sight(plain, NOON, shown), PER.dayRange);
  assert.equal(sight(plain, MIDNIGHT, shown), PER.nightRange);
  assert.equal(sight(plain, NOON, still), PER.cloakedStill);
  assert.equal(sight(plain, NOON, sneaking), PER.cloakedMoving);
  assert.ok(Math.abs(sight(plain, NOON, shown, living.weatherTypes.brouillard) - PER.dayRange * living.weatherTypes.brouillard.humanSight) < 1e-9);
  assert.equal(thermal.thermal, true);
  assert.equal(sight(thermal, NOON, still), PER.thermalCloaked);
  assert.equal(sight(thermal, NOON, {...still, thermalVisible: false}), PER.cloakedStill);
  assert.equal(sight(thermal, NOON, shown), PER.dayRange);
});

/** A civilian of a police island, the open place 8 m in front of them where the hunter shows itself, and the state one second old. */
function civilianInTheOpen() {
  for (const id of ['4.13', '4.16', '6.5', '4.4', '2.3', '11.1', '4.11', '4.3']) {
    const site = siteOf(id), everybody = membersAround(site, 260);
    for (const member of everybody.filter(item => civil(item.group) && far(item, site) < 150)) {
      const watch = watchPlace(member, everybody, 20, 34);
      if (!watch) continue;
      const state = warmUp(watch), person = personOf(state, member.id);
      if (!person || person.state === 'flee' || state.alert.level > 0) continue;
      const spot = ahead(person, 8), beyond = ahead(person, -18);
      // Nobody else may come within sight of a cloaked hunter there: civilians stroll 8 m from home, armed people patrol 22 m.
      const alone = everybody.every(other => other.id === member.id || far(other, spot) > (civil(other.group) ? PER.cloakedStill + T.wanderMeters + 5 : PER.cloakedStill + T.patrolMeters + 7));
      if (alone && openCorridor(spot, beyond)) return {site, state, person, spot};
    }
  }
  return null;
}

test('a civilian who sees the hunter 8 m away panics, runs, gives the alarm, and the police arrives; cloaked and still, the hunter goes unreported', () => {
  const found = civilianInTheOpen();
  assert.ok(found, 'un civil devant un terrain dégagé sur une île de police');
  const {state, person, spot} = found, player = hunter(spot.x, spot.z);
  assert.ok(Math.abs(far(person, player) - 8) < 0.01 && far(person, player) < PER.civilianPanicRange);
  const seenRun = run(state, 6, () => player);
  const after = personOf(seenRun.state, person.id);
  const panic = seenRun.events.find(event => event.type === 'panic');
  assert.ok(panic && panic.time < 0.2 && panic.count >= 1, 'panique dès qu’il voit le chasseur');
  assert.ok(far(after, player) > far(person, player) + 10, 'il s’éloigne : ' + far(person, player).toFixed(1) + ' → ' + far(after, player).toFixed(1) + ' m');
  const reports = seenRun.events.filter(event => event.type === 'report');
  const mine = reports.find(event => event.by === person.id);
  assert.ok(mine, 'le civil donne l’alerte');
  assert.ok(mine.time >= PER.reportSeconds - STEP - 1e-6 && mine.time < PER.reportSeconds + 1, 'après ' + PER.reportSeconds + ' s de vue : ' + mine.time.toFixed(1) + ' s');
  assert.equal(mine.level, 1);
  assert.ok(reports.every(event => event.time >= PER.reportSeconds - STEP - 1e-6), 'personne ne signale avant ' + PER.reportSeconds + ' s');
  // One level at most per 8 s, whoever reports.
  assert.equal(seenRun.state.alert.level, 1);
  assert.deepEqual(F.islesPeopleAlertV1(seenRun.state), {level: 1, x: seenRun.state.alert.x, z: seenRun.state.alert.z, searchRadius: rules.alert.searchRadius[1]});
  assert.ok(far(seenRun.state.alert, player) < 0.01, 'l’alerte est au dernier point connu');
  const sent = seenRun.events.filter(event => event.type === 'reinforcements');
  assert.deepEqual(sent.map(({service, level, count}) => [service, level, count]), [['police', 1, rules.alert.responders.police['1'].policier]]);
  const squad = seenRun.state.people.filter(item => item.id.startsWith('r'));
  assert.equal(squad.length, sent[0].count);
  for (const officer of squad) { assert.equal(officer.type, 'policier'); assert.equal(officer.armed, true); assertLive(officer); }
  // They appeared 60 to 90 m from the last known point and converge on it.
  const arrival = run(state, sent[0].time + STEP, () => player).state.people.filter(item => item.id.startsWith('r'));
  assert.equal(arrival.length, squad.length);
  for (const officer of arrival) assert.ok(far(officer, player) > T.responderMin - 3 && far(officer, player) < T.responderMax + 3, 'renfort apparu à ' + far(officer, player).toFixed(0) + ' m');
  const later = run(seenRun.state, 8, () => player).state.people.filter(item => item.id.startsWith('r'));
  assert.ok(later.some(officer => far(officer, player) < T.responderMin - 10), 'les renforts convergent');

  // Cloaked and still at the same place: 5 m of sight, nobody notices, nobody is called.
  const ghost = run(state, 8, () => hidden(spot.x, spot.z));
  assert.deepEqual(ghost.events, []);
  assert.equal(ghost.state.alert.level, 0);
  assert.notEqual(personOf(ghost.state, person.id).state, 'flee');
  assert.ok(ghost.state.people.every(item => !item.seeing && !item.id.startsWith('r')));
});

/** A police officer in a town, the open place 12 m in front of them, and a place nearby with a building in between. */
function officerInTown() {
  for (const id of ['4.3', '4.5', '4.1', '4.2', '4.6', '2.4', '1S.3']) {
    const site = siteOf(id), everybody = membersAround(site, 260);
    for (const member of everybody.filter(item => item.group.type === 'policier' && far(item, site) < 150)) {
      const watch = watchPlace(member, everybody, 26, 12);
      if (!watch) continue;
      const state = warmUp(watch), person = personOf(state, member.id);
      if (!person || state.alert.level > 0 || (person.state !== 'idle' && person.state !== 'walk')) continue;
      const spot = ahead(person, 12);
      if (!openCorridor(person, spot)) continue;
      // Somewhere to hide within reach of the officer's eyes: a tile to stand on whose line to the officer crosses a building.
      for (let turn = 0; turn < 24; turn++) for (const metres of [10, 14, 18]) {
        const angle = turn * Math.PI / 12, cover = {x: person.x + Math.sin(angle) * metres, z: person.z + Math.cos(angle) * metres};
        if (OBSTACLES.has(kindAt(cover.x, cover.z)) || WET.has(kindAt(cover.x, cover.z))) continue;
        if (lineTiles(person, cover).filter(tile => WALLS.has(tile.kind) && tile.height > groundAt(person.x, person.z) + 6).length >= 2) return {state, person, spot, cover};
      }
    }
  }
  return null;
}

test('a police officer who sees the hunter reports, then fires; a building or the cloak at a distance makes them lose the trail and search', () => {
  const found = officerInTown();
  assert.ok(found, 'un policier devant une rue dégagée, avec un bâtiment à proximité');
  const {state, person, spot, cover} = found, type = rules.types.policier, player = hunter(spot.x, spot.z);
  const byOfficer = events => events.filter(event => event.by === person.id);
  const moods = [];
  const fight = run(state, 9, () => player, NOON, CLEAR, next => moods.push(personOf(next, person.id).state));
  assert.equal(moods[0], 'alert', 'il regarde d’abord');
  assert.ok(moods.includes('combat') && fight.state.alert.level >= 1);
  const report = byOfficer(fight.events).find(event => event.type === 'report'), shots = byOfficer(fight.events).filter(event => event.type === 'shot');
  assert.ok(report && Math.abs(report.time - (PER.reportSeconds - STEP)) < 2 * STEP, 'signalement après ' + PER.reportSeconds + ' s');
  assert.ok(shots.length >= 3, shots.length + ' tirs en 9 s');
  assert.ok(shots[0].time >= report.time, 'aucun tir avant le signalement');
  for (let i = 1; i < shots.length; i++) assert.ok(shots[i].time - shots[i - 1].time >= type.fireSeconds - 1e-6, 'cadence de tir');
  for (const shot of shots) assert.equal(shot.damage, shot.hit ? type.damage : 0);
  const officer = personOf(fight.state, person.id);
  assert.deepEqual([officer.state, officer.seeing], ['combat', true]);
  assert.ok(far(officer, person) < 0.01, 'à portée, il tient sa position');
  assert.ok(far(officer, player) <= type.range);

  // Behind a building, still within range of the eyes: not seen, not fired at.
  const behind = hunter(cover.x, cover.z);
  assert.ok(far(officer, behind) < PER.dayRange);
  const blocked = F.stepIslesPeopleV1(fight.state, rules, world, behind, NOON, CLEAR, STEP);
  assert.equal(personOf(blocked.state, person.id).seeing, false, 'le bâtiment cache le chasseur');
  assert.deepEqual(byOfficer(blocked.events), []);
  assert.equal(F.islesPeopleViewV1(blocked.state).find(item => item.id === person.id).seeing, false);

  // Cloaked and still 70 m away: the officer runs to the last known point, loses the trail after 8 s, searches, then gives up.
  const gone = hidden(person.x + Math.sin(person.yaw + Math.PI) * 70, person.z + Math.cos(person.yaw + Math.PI) * 70), trail = [];
  const lost = run(fight.state, T.loseSeconds + 4, () => gone, NOON, CLEAR, (next, events, time) => trail.push({time, state: personOf(next, person.id)?.state}));
  assert.deepEqual(byOfficer(lost.events), [], 'plus un tir, plus un signalement');
  assert.ok(trail.filter(item => item.time < T.loseSeconds - 0.5).every(item => item.state === 'combat'), 'il le cherche encore du regard pendant 8 s');
  assert.ok(trail.filter(item => item.time > T.loseSeconds + 0.5).every(item => item.state === 'search'), 'puis il fouille');
  const searcher = personOf(lost.state, person.id);
  assert.ok(far(searcher, player) < T.searchMeters + 4, 'autour du dernier point connu : ' + far(searcher, player).toFixed(1) + ' m');
  assert.equal(searcher.seeing, false);
});

/** A civilian and an armed person of the same place, loaded while the hunter watches cloaked from a distance. */
function pairAt(ids, armedType) {
  for (const id of ids) {
    const site = siteOf(id), everybody = membersAround(site, 260);
    for (const member of everybody.filter(item => civil(item.group) && far(item, site) < 120)) {
      const watch = watchPlace(member, everybody, 22, 12);
      if (!watch) continue;
      const state = warmUp(watch), victim = personOf(state, member.id), fighter = state.people.find(item => item.type === armedType);
      // Children are never wounded (islesPeopleV1): the victim of the code is an adult.
      if (victim && !rules.types[victim.type]?.child && fighter && state.alert.level === 0 && state.people.every(item => !item.seeing)) return {state, victim, fighter, watch: hidden(watch.x, watch.z)};
    }
  }
  return null;
}

test('the code: killing a civilian is a fault (honour − 100, alert + 2), killing an armed person by the blade and unseen pays × 1.25 × 1.2', () => {
  const found = pairAt(['4.13', '4.16', '4.3', '4.4'], 'policier');
  assert.ok(found, 'un civil et un policier au même endroit');
  const {state, victim, fighter, watch} = found, honor = rules.types.policier.honor;
  // A wound is no fault, but the civilian runs and gives the alarm.
  const wound = F.damageIslesPeopleV1(state, rules, victim.id, 10, {});
  assert.deepEqual((({killed, honor: paid, fault, type, label}) => [killed, paid, fault, type, label])(wound), [false, 0, false, victim.type, rules.types[victim.type].label]);
  assert.equal(F.islesPeopleViewV1(wound.state).find(item => item.id === victim.id).health01, (victim.maxHealth - 10) / victim.maxHealth);
  assert.equal(personOf(state, victim.id).health, victim.maxHealth, 'l’état d’origine n’est pas modifié');
  assert.equal(wound.state.alert.level, 0);
  const cry = run(wound.state, 2 * STEP, () => watch);
  assert.ok(cry.events.some(event => event.type === 'panic'));
  assert.ok(cry.events.some(event => event.type === 'report' && event.by === victim.id && event.level === 1), 'le blessé donne l’alerte');
  assert.equal(personOf(cry.state, victim.id).state, 'flee');
  // The kill.
  const kill = F.damageIslesPeopleV1(state, rules, victim.id, 9999, {blade: true, unseen: true});
  assert.deepEqual((({killed, honor: paid, fault, type}) => [killed, paid, fault, type])(kill), [true, rules.code.faultHonor, true, victim.type]);
  assert.equal(kill.honor, -100);
  assert.ok(kill.state.alert.level >= 2 && kill.state.alert.level === Math.min(rules.alert.max, rules.code.faultAlert));
  assert.ok(far(kill.state.alert, victim) < 0.01, 'l’alerte part du corps');
  const body = F.islesPeopleViewV1(kill.state).find(item => item.id === victim.id);
  assert.deepEqual([body.dead, body.state, body.health01, body.seeing], [true, 'dead', 0, false]);
  assert.deepEqual(F.damageIslesPeopleV1(kill.state, rules, victim.id, 50, {}), {state: kill.state, killed: false, honor: 0, fault: false, type: victim.type, label: victim.label});
  assert.deepEqual(F.damageIslesPeopleV1(kill.state, rules, 'nobody', 50, {}), {state: kill.state, killed: false, honor: 0, fault: false, type: null, label: null});
  // The reinforcements of both levels come with the next step.
  const answer = F.stepIslesPeopleV1(kill.state, rules, world, watch, NOON, CLEAR, STEP);
  assert.deepEqual(answer.events.filter(event => event.type === 'reinforcements').map(({service, level, count}) => [service, level, count]),
    // Every head of the table of the level comes: officers, and the dogs of level 2.
    [1, 2].map(level => ['police', level, Object.values(rules.alert.responders.police[String(level)]).reduce((sum, n) => sum + n, 0)]));
  assert.ok(answer.state.people.length <= POP.maxActive);

  // An armed person: plain honour seen and shot, × 1.25 by the blade, × 1.2 unseen.
  const scratch = F.damageIslesPeopleV1(state, rules, fighter.id, 10, {});
  assert.deepEqual([scratch.killed, scratch.honor, scratch.fault], [false, 0, false]);
  const paid = context => { const out = F.damageIslesPeopleV1(state, rules, fighter.id, 9999, context); assert.deepEqual([out.killed, out.fault, out.type, out.state.alert.level], [true, false, 'policier', 0]); return out.honor; };
  assert.equal(paid({blade: false, unseen: false}), honor);
  assert.equal(paid({blade: true, unseen: false}), Math.round(honor * 1.25 + 1e-6));
  assert.equal(paid({blade: false, unseen: true}), Math.round(honor * 1.2 + 1e-6));
  assert.equal(paid({blade: true, unseen: true}), Math.round(honor * 1.25 * 1.2 + 1e-6));
  assert.ok(paid({blade: true, unseen: true}) > honor * 1.45);
  // Without `unseen`, the module looks at who is watching: here nobody.
  assert.equal(paid({blade: true}), paid({blade: true, unseen: true}));
  // A wounded officer knows where the blow came from and engages.
  const struck = run(scratch.state, 2 * STEP, () => watch);
  assert.equal(personOf(struck.state, fighter.id).state, 'combat');
});

test('on Tallgrass nobody answers an alert, and it falls back to 0 once the hunter stays hidden long enough', () => {
  assert.equal(rules.islands.tallgrass.responder, 'aucun');
  const found = pairAt(['14.3', '14.5'], 'chasseur');
  assert.ok(found, 'un civil au safari-camp de Tallgrass');
  const kill = F.damageIslesPeopleV1(found.state, rules, found.victim.id, 9999, {});
  assert.equal(kill.fault, true);
  const level = kill.state.alert.level;
  assert.equal(level, 2);
  // The hunter goes to ground cloaked in the empty savanna, out of the search radius.
  const refuge = wildCells('tallgrass', T.zoneMeters + POP.activeRadius + 2 * CELL, 1)[0];
  assert.ok(refuge, 'un coin de savane sans personne à 150 m');
  assert.ok(far(refuge, kill.state.alert) > rules.alert.searchRadius[rules.alert.max]);
  const levels = [];
  const hide = run(kill.state, rules.alert.decaySeconds * level + 5, () => hidden(refuge.x, refuge.z), NOON, CLEAR, (state, events, time) => levels.push({time, level: state.alert.level}));
  assert.ok(hide.events.every(event => event.type !== 'reinforcements'), 'aucun renfort sur Tallgrass');
  assert.ok(hide.state.people.every(item => !item.id.startsWith('r')));
  assert.deepEqual(hide.events.filter(event => event.type === 'lost').length, 1);
  const lost = hide.events.find(event => event.type === 'lost');
  assert.ok(Math.abs(lost.time - (rules.alert.decaySeconds * level - STEP)) < 3 * STEP, 'retombée à ' + lost.time.toFixed(1) + ' s');
  assert.ok(levels.filter(item => item.time < rules.alert.decaySeconds - 1).every(item => item.level === level), 'un niveau toutes les ' + rules.alert.decaySeconds + ' s');
  assert.ok(levels.filter(item => item.time > rules.alert.decaySeconds + 1 && item.time < rules.alert.decaySeconds * 2 - 1).every(item => item.level === level - 1));
  assert.deepEqual(F.islesPeopleAlertV1(hide.state), {level: 0, x: hide.state.alert.x, z: hide.state.alert.z, searchRadius: 0});
  // In plain view inside the search radius, the alert does not fall.
  const stay = run(kill.state, rules.alert.decaySeconds + 5, () => hunter(found.watch.x, found.watch.z));
  assert.ok(stay.state.alert.level >= level && stay.events.every(event => event.type !== 'lost' && event.type !== 'reinforcements'));
});

test('a killed poacher does not come back before 20 game minutes', () => {
  const camp = siteOf('9.4'), everybody = membersAround(camp, 300);
  const prey = everybody.find(item => item.group.type === 'braconnier' && far(item, camp) < 150 && watchPlace(item, everybody, 80, 40));
  assert.ok(prey, 'un braconnier au camp');
  const watch = watchPlace(prey, everybody, 80, 40), home = hidden(watch.x, watch.z), away = hidden(watch.x, watch.z + FAR_AWAY);
  const at = minutes => ({hour: 12 + minutes / 60, day: 0});
  let state = run(F.createIslesPeopleV1(SEED), 2, () => home, at(0)).state;
  assert.ok(personOf(state, prey.id), 'le braconnier est apparu à 80 m');
  const kill = F.damageIslesPeopleV1(state, rules, prey.id, 9999, {blade: true});
  assert.deepEqual([kill.killed, kill.fault, kill.type, kill.state.alert.level], [true, false, 'braconnier', 0]);
  assert.ok(kill.honor >= rules.types.braconnier.honor);
  // The body stays where it fell while the hunter is around.
  state = run(kill.state, 2, () => home, at(1)).state;
  assert.equal(personOf(state, prey.id).dead, true);
  // The hunter leaves (the body is forgotten) and returns ten minutes later: nobody took the place.
  state = run(state, 1, () => away, at(5)).state;
  assert.ok(state.people.every(person => far(person, away) <= POP.despawnRadius) && !personOf(state, prey.id), 'loin : le corps est oublié');
  state = run(state, 2, () => home, at(10)).state;
  assert.ok(state.people.length > 0 && !personOf(state, prey.id), 'dix minutes après : toujours mort pour sa cellule');
  state = run(state, 1, () => away, at(19)).state;
  state = run(state, 2, () => home, at(19.5)).state;
  assert.ok(!personOf(state, prey.id), 'à 19 minutes 30 : toujours personne');
  // After twenty minutes, away then back: the cell has its poacher again.
  state = run(state, 1, () => away, at(24)).state;
  state = run(state, 2, () => home, at(26)).state;
  const back = personOf(state, prey.id);
  assert.ok(back && !back.dead && back.health === rules.types.braconnier.health, 'vingt minutes après : de retour');
  assert.deepEqual(state.killed, {});
  assert.equal(POP.respawnMinutes, 20);
});

test('five levels as in the mode: the army at 4, ARGOS at 5; level 5 never falls by itself, a lair clears it, a death brings it back to 3', () => {
  assert.equal(rules.alert.max, 5);
  assert.equal(rules.alert.searchRadius.length, rules.alert.max + 1);
  for (const service of ['police', 'armee']) {
    assert.ok(Object.keys(rules.alert.responders[service]['4']).every(type => type === 'militaire'), service + ' : l’armée au niveau 4');
    assert.ok(Object.keys(rules.alert.responders[service]['5']).includes('argos'), service + ' : ARGOS au niveau 5');
  }
  for (const level of ['1', '2', '3', '4', '5']) assert.deepEqual(rules.alert.responders.aucun[level], {}, 'aucun renfort sur les îles sans service');
  // Calder answers through the police: three faults in a row climb to 5 and bring the soldiers, then ARGOS.
  const found = pairAt(['4.3', '4.5', '4.7'], 'policier');
  assert.ok(found, 'des civils et un policier à Calder');
  let state = found.state;
  const civilians = state.people.filter(item => !item.armed && !item.dead);
  for (const victim of civilians.slice(0, 3)) state = F.damageIslesPeopleV1(state, rules, victim.id, 9999, {}).state;
  assert.equal(state.alert.level, 5);
  const called = run(state, 2, () => found.watch);
  const sent = called.events.filter(event => event.type === 'reinforcements');
  assert.deepEqual(sent.map(event => event.level), [1, 2, 3, 4, 5]);
  const responders = called.state.people.filter(item => item.responder).map(item => item.type);
  assert.ok(responders.includes('militaire') && responders.includes('argos'), 'soldats et ARGOS arrivés : ' + [...new Set(responders)].join(', '));
  // Hidden far away, far longer than the decay: level 5 stays.
  const refuge = wildCells('calder', T.zoneMeters + POP.activeRadius + 2 * CELL, 1)[0];
  assert.ok(refuge, 'un coin sans personne sur Calder');
  const held = run(called.state, rules.alert.decaySeconds * 3, () => hidden(refuge.x, refuge.z));
  assert.equal(held.state.alert.level, 5);
  assert.ok(held.events.every(event => event.type !== 'lost'));
  // A lair clears every mark; a death at 5 comes back at 3, a death below 5 at 0.
  assert.equal(F.islesPeopleClearAlertV1(held.state, rules).alert.level, 0);
  assert.equal(F.islesPeopleAfterDeathV1(held.state, rules).alert.level, rules.alert.respawn.to);
  const four = {...held.state, alert: {...held.state.alert, level: 4}};
  assert.equal(F.islesPeopleAfterDeathV1(four, rules).alert.level, 0);
  // Level 4 still falls once the hunter is out of the search zone.
  const falls = run(F.islesPeopleAfterDeathV1(held.state, rules), rules.alert.decaySeconds * 3 + 5, () => hidden(refuge.x, refuge.z));
  assert.equal(falls.state.alert.level, 0);
});

test('every island but the islets has a lair, and each lair is a zone of its island', () => {
  const islandOf = new Map(world.sites.map(site => [site.id, site.island]));
  const lairs = Object.keys(rules.lairs.zones);
  for (const id of lairs) assert.ok(islandOf.has(id), 'le repaire ' + id + ' est une zone');
  const withLair = new Set(lairs.map(id => islandOf.get(id)));
  for (const island of source.islands.filter(item => !['halcyon-cay'].includes(item.id))) assert.ok(withLair.has(island.name), island.name + ' a un repaire');
});

test('restricted zones raise the alert at once, without a witness; Ironhook holds a garrison and ARGOS', () => {
  const restricted = rules.restricted.zones;
  for (const id of Object.keys(restricted)) siteOf(id);
  assert.equal(restricted['I.1'], 3, 'entrer à Ironhook met l’alerte à 3');
  const quiet = F.createIslesPeopleV1(SEED);
  const base = siteOf('I.1');
  const raised = F.islesPeopleTrespassV1(quiet, rules, restricted['I.1'], base.x, base.z);
  assert.equal(raised.alert.level, 3);
  assert.equal(raised.alert.x, base.x);
  // Never lowers a higher alert.
  const five = F.islesPeopleTrespassV1({...raised, alert: {...raised.alert, level: 5}}, rules, 3, base.x, base.z);
  assert.equal(five.alert.level, 5);
  // The islet is held by soldiers by day and ARGOS at its laboratory; no civilian lives there.
  const people = ['I.1', 'I.2', 'I.3', 'I.4'].flatMap(id => groupsAround(siteOf(id), 120));
  const types = new Set(people.map(group => group.type));
  assert.ok(types.has('militaire') && types.has('argos'), 'garnison d’Ironhook : ' + [...types].join(', '));
  for (const type of types) assert.ok(['militaire', 'argos', 'ouvrier', 'chercheur', 'pilote'].includes(type), type + ' à Ironhook');
  assert.equal(rules.islands.ironhook.responder, 'armee');
});

test('weather: a shimmering cloak is seen from further away (never further than in the open), and the thermal contrast scales thermal sights', () => {
  const rain = living.weatherTypes.pluie, factor = living.weatherRules.cloakFlickerSight;
  assert.equal(rain.cloakFlicker, true);
  const still = {cloaked: true, moving: false}, police = rules.types.policier, swat = rules.types.swat;
  const dry = F.islesPeopleSightV1(rules, police, NOON, {humanSight: rain.humanSight, noiseCover: 0}, still);
  const wet = F.islesPeopleSightV1(rules, police, NOON, {humanSight: rain.humanSight, noiseCover: 0, cloakSight: factor}, still);
  assert.ok(Math.abs(wet - dry * factor) < 1e-9, 'camouflage vu ' + factor + ' fois plus loin');
  const open = F.islesPeopleSightV1(rules, police, NOON, {humanSight: rain.humanSight, noiseCover: 0}, {cloaked: false, moving: false});
  assert.ok(F.islesPeopleSightV1(rules, police, NOON, {humanSight: 1, noiseCover: 0, cloakSight: 99}, still) <= open / rain.humanSight + 1e-9, 'jamais plus loin qu’à découvert');
  // Cold sharpens a warm body for thermal sights, heat blurs it.
  const snow = living.weatherTypes.neige.thermalContrast, heat = living.weatherTypes.canicule.thermalContrast;
  const cold = F.islesPeopleSightV1(rules, swat, MIDNIGHT, {humanSight: 1, noiseCover: 0, thermalContrast: snow}, still);
  const hot = F.islesPeopleSightV1(rules, swat, MIDNIGHT, {humanSight: 1, noiseCover: 0, thermalContrast: heat}, still);
  assert.ok(Math.abs(cold - PER.thermalCloaked * snow) < 1e-9 && cold > hot, 'thermique : ' + cold + ' m par la neige, ' + hot + ' m par la canicule');
});

test('a death from another hunter of the room: the person is dead here too, without fault nor alarm, and remembered', () => {
  const state = F.islesPeopleSpawnNamedV1(F.createIslesPeopleV1(SEED), rules, world, {id: 'mp:test', type: 'guide-vance', x: siteOf('14.2').x, z: siteOf('14.2').z});
  const dead = F.islesPeopleRemoteDeathV1(state, 'mp:test');
  const body = dead.people.find(p => p.id === 'mp:test');
  assert.ok(body.dead && body.state === 'dead' && body.health === 0 && 'mp:test' in dead.killed);
  assert.equal(F.islesPeopleAlertV1(dead).level, F.islesPeopleAlertV1(state).level);
  assert.equal(F.islesPeopleRemoteDeathV1(dead, 'mp:test'), dead);
  assert.ok('far:1' in F.islesPeopleRemoteDeathV1(state, 'far:1').killed);
});

test('people on foot keep off the traffic: nobody starts on a carriageway, and a calm minute in Midtown leaves the strollers on the pavements', () => {
  const midtown = siteOf('4.3'), CALM_SECONDS = 60, STRAY_SHARE = 0.03;
  const onRoad = at => F.islesCarriagewayV1(world.map, Math.floor(at.x / TILE), Math.floor(at.z / TILE));
  for (const id of ['4.3', '2.4']) {
    const members = membersAround(siteOf(id), 200, NOON);
    assert.ok(members.length > 10, id + ' : ' + members.length + ' personnes');
    for (const member of members) assert.ok(!onRoad(member), id + ' : ' + member.id + ' démarre sur la chaussée');
  }
  // The hunter stays cloaked and still: nobody is alarmed, everybody strolls.
  let seen = 0, strays = 0, walked = 0;
  run(F.createIslesPeopleV1(SEED), CALM_SECONDS, () => hidden(midtown.x, midtown.z), NOON, CLEAR, state => {
    for (const person of state.people) {
      if (person.aboard || (person.state !== 'idle' && person.state !== 'walk')) continue;
      seen++; if (onRoad(person)) strays++; if (person.state === 'walk') walked++;
    }
  });
  assert.ok(seen > 1000 && walked > 100, seen + ' relevés, ' + walked + ' en marche');
  if (process.env.ISLES_DEBUG) console.log('strays', strays, 'seen', seen, 'walked', walked);
  assert.ok(strays <= seen * STRAY_SHARE, strays + ' relevés sur la chaussée sur ' + seen);
});

test('a crossing can be walked from pavement to pavement: its bare tiles between the stripes are not traffic ground', () => {
  const midtown = siteOf('4.3'), SPAN = 60, cx = Math.floor(midtown.x / TILE), cz = Math.floor(midtown.z / TILE);
  const mark = (tx, tz) => world.tileAt(tx, tz).mark;
  let crossings = 0, bare = 0, lanes = 0;
  for (let tz = cz - SPAN; tz <= cz + SPAN; tz++) for (let tx = cx - SPAN; tx <= cx + SPAN; tx++) {
    if (mark(tx, tz) !== 2) continue;
    // Follow the crossing along each axis from this stripe until the pavement: no tile of it stops a walker.
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      if (mark(tx - dx, tz - dz) !== 1) continue;
      let length = 0, walkable = true, bareHere = 0;
      while (mark(tx + dx * length, tz + dz * length) === 2 || mark(tx + dx * length, tz + dz * length) === 3) {
        if (mark(tx + dx * length, tz + dz * length) === 3) bareHere++;
        if (F.islesCarriagewayV1(world.map, tx + dx * length, tz + dz * length)) walkable = false;
        if (++length > 20) break;
      }
      if (length > 20 || mark(tx + dx * length, tz + dz * length) !== 1 || !bareHere) continue;
      crossings++; bare += bareHere;
      assert.ok(walkable, 'passage en ' + tx + ',' + tz + ' : une tuile nue arrête le piéton');
    }
  }
  assert.ok(crossings > 4 && bare > crossings, crossings + ' passages, ' + bare + ' tuiles nues');
  // The lanes away from a crossing stay traffic ground.
  for (let tz = cz - SPAN; tz <= cz + SPAN; tz++) for (let tx = cx - SPAN; tx <= cx + SPAN; tx++)
    if (mark(tx, tz) === 3 && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => mark(tx + dx, tz + dz) === 2)) {
      lanes++; assert.ok(F.islesCarriagewayV1(world.map, tx, tz), 'chaussée en ' + tx + ',' + tz);
    }
  assert.ok(lanes > 100, lanes + ' tuiles de chaussée');
});
