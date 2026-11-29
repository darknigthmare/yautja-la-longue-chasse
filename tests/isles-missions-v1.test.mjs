import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMissionsV1";
export * from "./app/game/isles/islesEventsV1";
export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const M = JSON.parse(await readFile('app/game/data/islesMissionsV1.json', 'utf8'));
const BOSSES = JSON.parse(await readFile('app/game/data/islesBossesV1.json', 'utf8'));
const INTERIORS = JSON.parse(await readFile('app/game/data/islesUndergroundInteriorsV1.json', 'utf8'));
const PEOPLE = living.people, SEED = source.seed;
const missionOf = id => M.list.find(mission => mission.id === id);
const zonesOf = islandId => [...source.islands, ...source.islets].find(island => island.id === islandId)?.zones.map(zone => zone.id) ?? [];
/** Zone centres of a small test world: each zone at a known point. */
const CENTRES = {'14.2': {x: 1000, z: 1000}, '2.2': {x: 5000, z: 5000}, '4.1': {x: 9000, z: 9000}, '1S.3': {x: 13000, z: 13000}, '3.4': {x: 17000, z: 17000}};
const zoneAt = id => CENTRES[id] ?? null;
const ctx = (more = {}) => ({hunter: {x: 0, y: 0, z: 0}, islandId: '', night: false, interact: false, interactHeld: false, dt: 0.25, zoneAt,
  killed: [], civilianHurt: false, alert: 0, reported: false, target: null, ...more});
/** Runs steps of the mission engine with a context built for each step. */
function run(state, reputation, done, steps) {
  const events = [];
  let honor = 0;
  for (const more of steps) {
    const out = F.stepIslesMissionV1(M, state, reputation, done, ctx(more));
    state = out.state; events.push(...out.events); honor += out.honor;
  }
  return {state, events, honor};
}

test('the data: every mission names its island, zones of that island, known people and an earlier mission to follow', () => {
  const ids = M.list.map(mission => mission.id);
  assert.deepEqual(ids, ['I-MP-02', 'I-MP-03', 'I-MP-04', 'I-MP-05', 'I-MP-06', 'I-MP-07', 'I-MP-08']);
  for (const mission of M.list) {
    assert.ok(PEOPLE.islands[mission.island], mission.id + ' : île');
    assert.ok(mission.opens.reputation !== undefined || ids.includes(mission.opens.after), mission.id + ' : ouverture');
    assert.ok(mission.reward.honor > 0 && mission.reward.codex && mission.brief && mission.steps.length && mission.objectives.length);
    for (const step of mission.steps) {
      assert.ok(zonesOf(mission.island).includes(step.zone), mission.id + ' : zone ' + step.zone);
      assert.ok(['reach', 'clue', 'hold', 'listen', 'target', 'leave', 'boss', 'choice'].includes(step.kind) && step.text);
      if (step.kind === 'boss' || step.kind === 'choice') assert.equal(BOSSES.bosses[step.boss]?.mission, mission.id, mission.id + ' : boss ' + step.boss);
      if (step.kind === 'choice') assert.deepEqual([...step.options].sort(), Object.keys(BOSSES.bosses[step.boss].choice.options).sort());
      if (step.place) {
        const place = INTERIORS.places.find(item => item.id === step.place);
        assert.ok(place && place.island === mission.island && place.zone === step.zone, mission.id + ' : lieu ' + step.place);
        if (step.tile) assert.ok(step.tile[0] < place.size[0] && step.tile[1] < place.size[1]);
      }
      if (step.kind === 'target') assert.ok(PEOPLE.types[step.type]?.armed, mission.id + ' : cible ' + step.type);
      if (step.kind === 'clue') assert.ok(step.read);
    }
    for (const [zone, table] of Object.entries(mission.population ?? {})) {
      assert.ok(zonesOf(mission.island).includes(zone));
      for (const type of [...Object.keys(table.day ?? {}), ...Object.keys(table.night ?? {})]) assert.ok(PEOPLE.types[type], type);
    }
  }
});

test('opening: by rank of reputation, or once the mission before is done', () => {
  const open = (reputation, done) => F.islesMissionsOpenV1(M, reputation, done).map(mission => mission.id);
  assert.deepEqual(open(1, {}), []);
  assert.deepEqual(open(2, {}), ['I-MP-02']);
  assert.deepEqual(open(4, {'I-MP-02': 'done'}), ['I-MP-03']);
  assert.deepEqual(open(4, {'I-MP-02': 'done', 'I-MP-03': 'done'}), ['I-MP-04']);
  assert.deepEqual(open(6, {'I-MP-02': 'done', 'I-MP-03': 'done', 'I-MP-04': 'done'}), ['I-MP-05']);
  assert.deepEqual(open(9, {'I-MP-02': 'done', 'I-MP-03': 'done', 'I-MP-04': 'done', 'I-MP-05': 'done'}), ['I-MP-06', 'I-MP-07']);
  // I-MP-07 opens at reputation 8; I-MP-08 once I-MP-07 is done.
  assert.ok(!open(7, {}).includes('I-MP-07') && open(8, {}).includes('I-MP-07'));
  assert.ok(!open(10, {}).includes('I-MP-08') && open(10, {'I-MP-07': 'done'}).includes('I-MP-08'));
});

test('I-MP-02 from start to end: it starts on its island, the clue needs G at hand, and the honour counts the objective kept', () => {
  const lodge = CENTRES['14.2'];
  // Not on another island; on Tallgrass it starts.
  assert.equal(run(F.createIslesMissionStateV1(), 2, {}, [{islandId: 'calder'}]).state.id, null);
  // The archives are a room of the lodge (a place below or inside): its tiles have their own coordinates.
  const placeAt = (place, u, v) => place === 'halcyon-lodge' ? {x: 50000 + u * 2 + 1, z: 50000 + v * 2 + 1} : null;
  const archives = placeAt('halcyon-lodge', 10, 54), inLodge = {islandId: 'tallgrass', inside: 'halcyon-lodge', placeAt};
  const steps = [
    {islandId: 'tallgrass', hunter: {x: lodge.x + 500, y: 0, z: lodge.z}},
    {islandId: 'tallgrass', hunter: {x: lodge.x + 30, y: 0, z: lodge.z}},
    // At the door, not yet in: nothing.
    {islandId: 'tallgrass', hunter: {x: lodge.x + 3, y: 0, z: lodge.z}, interact: true},
    {...inLodge, hunter: {x: 50081, y: 0, z: 50093}},
    // G in the lodge, far from the archives: nothing.
    {...inLodge, hunter: {x: 50081, y: 0, z: 50093}, interact: true},
    {...inLodge, hunter: {x: archives.x + 2, y: 0, z: archives.z}, interact: true},
    // Out again, at the door: the lodge is not left yet; then 320 m away.
    {islandId: 'tallgrass', hunter: {x: lodge.x + 3, y: 0, z: lodge.z}},
    {islandId: 'tallgrass', hunter: {x: lodge.x + 320, y: 0, z: lodge.z}},
  ];
  const clean = run(F.createIslesMissionStateV1(), 2, {}, steps);
  assert.deepEqual(clean.events.filter(event => event.type === 'step').map(event => event.step), [0, 1, 2, 3]);
  assert.deepEqual(F.islesMissionPointV1(missionOf('I-MP-02').steps[2], {...clean.state, id: 'I-MP-02', step: 2}, zoneAt, placeAt), archives);
  assert.ok(clean.events.some(event => event.type === 'read' && event.text.includes('1997')));
  const done = clean.events.find(event => event.type === 'done');
  assert.deepEqual([done.mission, done.kept, done.codex], ['I-MP-02', 1, 'Les archives de Hale']);
  assert.equal(clean.honor, Math.round(700 * (1 + M.objectiveBonus)));
  assert.equal(clean.state.id, null, 'la mission finie laisse la place');
  // Seen once: the objective is lost, the honour is the plain reward.
  const seen = run(F.createIslesMissionStateV1(), 2, {}, steps.map((step, i) => i === 1 ? {...step, reported: true} : step));
  assert.ok(seen.events.some(event => event.type === 'objectiveLost'));
  assert.equal(seen.honor, 700);
});

test('hold and listen: the time counts only while the hunter stays (and holds G); it starts again when he leaves', () => {
  const radar = CENTRES['3.4'], mission = missionOf('I-MP-06'), hold = mission.steps[1], at = {x: radar.x + hold.offset[0], y: 1200, z: radar.z + hold.offset[1]};
  let state = {...F.createIslesMissionStateV1(), id: 'I-MP-06', step: 1};
  const holdSteps = n => Array.from({length: n}, () => ({islandId: 'ember', hunter: at, interactHeld: true}));
  // Released halfway: the count starts again.
  state = run(state, 9, {}, [...holdSteps(8), {islandId: 'ember', hunter: at}, ...holdSteps(8)]).state;
  assert.equal(state.step, 1);
  state = run(state, 9, {}, holdSteps(8)).state;
  assert.equal(state.step, 2, 'G tenu 4 s au pied du mât');
  const out = run(state, 9, {}, Array.from({length: 24}, () => ({islandId: 'ember', hunter: {x: radar.x + 10, y: 1200, z: radar.z}})));
  assert.ok(out.events.some(event => event.type === 'read' && event.text.includes('cordon')));
  assert.ok(out.events.some(event => event.type === 'done' && event.mission === 'I-MP-06'));
});

test('a target: killed by its id, or spared with G at its side while it does not fight', () => {
  const mission = missionOf('I-MP-03'), id = F.islesMissionTargetIdV1(mission, 2), at = CENTRES['2.2'];
  const base = {...F.createIslesMissionStateV1(), id: 'I-MP-03', step: 2};
  const hunter = {x: at.x, y: 0, z: at.z};
  // Another death is not the target's.
  assert.equal(run(base, 4, {}, [{islandId: 'hollowpine', hunter, killed: [{id: 'other', type: 'guide-vance'}]}]).state.step, 2);
  const killed = run(base, 4, {}, [{islandId: 'hollowpine', hunter, killed: [{id, type: 'guide-vance'}]}]);
  assert.equal(killed.events.find(event => event.type === 'done').spared, false);
  // Spared: calm and within reach; not while it fights, not from afar.
  const target = (more = {}) => ({id, x: at.x + 2, z: at.z, calm: true, dead: false, ...more});
  assert.equal(run(base, 4, {}, [{islandId: 'hollowpine', hunter, interact: true, target: target({calm: false})}]).state.step, 2);
  assert.equal(run(base, 4, {}, [{islandId: 'hollowpine', hunter, interact: true, target: target({x: at.x + 20})}]).state.step, 2);
  const spared = run(base, 4, {}, [{islandId: 'hollowpine', hunter, interact: true, target: target()}]);
  const done = spared.events.find(event => event.type === 'done');
  assert.ok(done.spared && spared.events.some(event => event.type === 'read' && event.text.includes('Hale')));
});

test('a mission of the night waits for the night; the guard is watched from a roof, then the safe is read inside the flat', () => {
  const done = {'I-MP-02': 'done', 'I-MP-03': 'done'}, tower = CENTRES['4.1'];
  const placeAt = (place, u, v) => place === 'hale-penthouse' ? {x: 60000 + u * 2 + 1, z: 60000 + v * 2 + 1} : null;
  const safe = placeAt('hale-penthouse', 13, 6), flat = {islandId: 'calder', night: true, inside: 'hale-penthouse', placeAt};
  assert.equal(run(F.createIslesMissionStateV1(), 4, done, [{islandId: 'calder', night: false}]).state.id, null, 'pas de jour');
  let state = run(F.createIslesMissionStateV1(), 4, done, [{islandId: 'calder', night: true}]).state;
  assert.equal(state.id, 'I-MP-04');
  // In the streets of Downtown: not high enough.
  state = run(state, 4, done, [{islandId: 'calder', night: true, hunter: {x: tower.x + 100, y: 20, z: tower.z}}]).state;
  assert.equal(state.step, 0);
  state = run(state, 4, done, [{islandId: 'calder', night: true, hunter: {x: tower.x + 240, y: 309, z: tower.z - 80}}]).state;
  assert.equal(state.step, 1);
  // Up the private lift: inside the flat.
  state = run(state, 4, done, [{...flat, hunter: {x: 60059, y: 0, z: 60091}}]).state;
  assert.equal(state.step, 2);
  assert.deepEqual(F.islesMissionPointV1(missionOf('I-MP-04').steps[2], state, zoneAt, placeAt), safe);
  // By day the mission pauses: the safe cannot be read.
  assert.equal(run(state, 4, done, [{...flat, night: false, hunter: {x: safe.x, y: 0, z: safe.z}, interact: true}]).state.step, 2);
  const out = run(state, 4, done, [{...flat, hunter: {x: safe.x, y: 0, z: safe.z}, interact: true, alert: 2}]);
  const end = out.events.find(event => event.type === 'done');
  assert.equal(end.kept, 1, 'alerte au-dessus de 1 : un objectif manqué');
});

test('in the world: the guards of a mission people its zone, and its target is placed once on ground one can stand on', () => {
  const world = F.createArchipelagoWorldV1(source, 900, living), CELL = PEOPLE.population.cellMeters;
  const site = world.sites.find(item => item.id === '14.2'), noon = {hour: 12, day: 0};
  const groups = rules => {
    const found = [];
    for (let cz = Math.floor((site.z - 300) / CELL); cz <= Math.floor((site.z + 300) / CELL); cz++) for (let cx = Math.floor((site.x - 300) / CELL); cx <= Math.floor((site.x + 300) / CELL); cx++) {
      found.push(...F.islesPeopleCellV1(rules, world, cx, cz, SEED, noon));
    }
    return found.filter(group => group.zone === '14.2');
  };
  const mission = {...F.createIslesMissionStateV1(), id: 'I-MP-02'}, extra = F.islesMissionPopulationV1(M, mission);
  const rules = F.islesPeopleRulesWithEventsV1(PEOPLE, [{rule: {id: 'mission', island: extra.island, zones: extra.zones}, from: 0, to: 0, forced: true}]);
  assert.ok(groups(rules).length > 0 && groups(rules).every(group => group.type === 'chasseur'), 'des chasseurs engagés gardent le lodge');
  assert.equal(F.islesMissionPopulationV1(M, F.createIslesMissionStateV1()), null);
  // The named target: once, on a tile one can stand on.
  const vance = world.sites.find(item => item.id === '2.2');
  let state = F.createIslesPeopleV1(SEED);
  state = F.islesPeopleSpawnNamedV1(state, PEOPLE, world, {id: 'm:I-MP-03:2', type: 'guide-vance', x: vance.x, z: vance.z});
  state = F.islesPeopleSpawnNamedV1(state, PEOPLE, world, {id: 'm:I-MP-03:2', type: 'guide-vance', x: vance.x, z: vance.z});
  const placed = state.people.filter(person => person.id === 'm:I-MP-03:2');
  assert.equal(placed.length, 1);
  assert.deepEqual([placed[0].type, placed[0].label, placed[0].armed], ['guide-vance', 'Garrett Vance', true]);
  assert.ok(Math.hypot(placed[0].x - vance.x, placed[0].z - vance.z) < 100);
  const tile = world.tileAt(Math.floor(placed[0].x / world.map.tileMeters), Math.floor(placed[0].z / world.map.tileMeters));
  assert.ok(!['water', 'ford', 'lava', 'building', 'wall', 'roof', 'pillar'].includes(tile.kind), 'sur un sol praticable : ' + tile.kind);
});

test('a named target exists once: its type is never in the population tables of a mission, only placed by its target step', () => {
  const missions = JSON.parse(readFileSync('app/game/data/islesMissionsV1.json', 'utf8'));
  const named = new Set(missions.list.flatMap(m => m.steps.filter(s => s.kind === 'target').map(s => s.type)));
  assert.ok(named.has('guide-vance') && named.has('moreau'));
  for (const mission of missions.list) for (const [zone, table] of Object.entries(mission.population ?? {})) {
    for (const part of ['day', 'night']) for (const type of Object.keys(table[part] ?? {})) assert.ok(!named.has(type), mission.id + ' ' + zone + ' : ' + type);
  }
});

/** Centres of the zones of Halcyon Cay and Frost Isle, and the tile centres of the manor (2 m tiles from a corner). */
const BOSS_CENTRES = {'8.1': {x: 21000, z: 21000}, '8.2': {x: 21300, z: 21000}, '13.2': {x: 25000, z: 25000}, '13.3': {x: 25600, z: 25000}};
const MANOR = {x: 0, z: 40000};
const bossZoneAt = id => BOSS_CENTRES[id] ?? null;
const placeAt = (place, u, v) => place === 'halcyon-manor' ? {x: MANOR.x + (u + 0.5) * 2, z: MANOR.z + (v + 0.5) * 2} : null;
const bossCtx = (more = {}) => ctx({zoneAt: bossZoneAt, placeAt, ...more});
function runBoss(state, reputation, done, steps) {
  const events = [];
  let honor = 0;
  for (const more of steps) {
    const out = F.stepIslesMissionV1(M, state, reputation, done, bossCtx(more));
    state = out.state; events.push(...out.events); honor += out.honor;
  }
  return {state, events, honor};
}

test('I-MP-07: by sea to the beach, the gardens, into the manor, the trophy room read inside, then Kost', () => {
  const beach = BOSS_CENTRES['8.2'], manor = BOSS_CENTRES['8.1'], isle = 'halcyon-cay';
  const showcase = placeAt('halcyon-manor', 69, 66);
  let out = runBoss(F.createIslesMissionStateV1(), 8, {}, [
    {islandId: isle, hunter: {x: beach.x + 50, y: 0, z: beach.z}},
    {islandId: isle, hunter: {x: manor.x + 10, y: 0, z: manor.z}},
    // At the steps, not inside yet: the manor is not entered.
    {islandId: isle, hunter: {x: manor.x - 6, y: 0, z: manor.z}},
  ]);
  assert.deepEqual([out.state.id, out.state.step], ['I-MP-07', 2]);
  // Inside the manor (the hunter is in the band of places): entered; G away from the show-case reads nothing.
  out = runBoss(out.state, 8, {}, [
    {islandId: '', inside: 'halcyon-manor', hunter: {x: MANOR.x + 89, y: 0, z: MANOR.z + 127}},
    {islandId: '', inside: 'halcyon-manor', hunter: {x: MANOR.x + 89, y: 0, z: MANOR.z + 127}, interact: true},
  ]);
  assert.equal(out.state.step, 3);
  // The same point on the surface is not inside the place.
  assert.equal(runBoss(out.state, 8, {}, [{islandId: isle, hunter: {x: showcase.x, y: -4, z: showcase.z}, interact: true}]).state.step, 3);
  out = runBoss(out.state, 8, {}, [{islandId: '', inside: 'halcyon-manor', hunter: {x: showcase.x + 1, y: -4, z: showcase.z}, interact: true}]);
  assert.ok(out.events.some(event => event.type === 'read' && event.text.includes('YAUTJA')));
  assert.equal(out.state.step, 4);
  assert.deepEqual(F.islesMissionBossV1(M, out.state), {mission: 'I-MP-07', step: 4, kind: 'boss', boss: 'kost', zone: '8.1', offset: [0, 0], place: 'halcyon-manor', tile: [69, 62]});
  // Another boss or none: the fight goes on; Kost defeated: the mission is done.
  assert.equal(runBoss(out.state, 8, {}, [{inside: 'halcyon-manor', bossDefeated: ['hale']}]).state.step, 4);
  const end = runBoss(out.state, 8, {}, [{inside: 'halcyon-manor', bossDefeated: ['kost']}]);
  const done = end.events.find(event => event.type === 'done');
  assert.deepEqual([done.mission, done.codex, done.kept, 'choice' in done], ['I-MP-07', 'La salle des trophées', 1, false]);
  assert.equal(end.honor, Math.round(missionOf('I-MP-07').reward.honor * (1 + M.objectiveBonus)));
});

test('I-MP-08: the empty station, Hale on the glacier, and the final choice carried to the end of the mission', () => {
  const station = BOSS_CENTRES['13.2'], done = {'I-MP-07': 'done'}, isle = 'frost-isle';
  let out = runBoss(F.createIslesMissionStateV1(), 9, done, [
    {islandId: isle, hunter: {x: station.x + 20, y: 0, z: station.z}},
    {islandId: isle, hunter: {x: station.x + 2, y: 0, z: station.z}, interact: true},
  ]);
  assert.deepEqual([out.state.id, out.state.step], ['I-MP-08', 2]);
  assert.ok(out.events.some(event => event.type === 'read' && event.text.includes('glacier')));
  assert.deepEqual(F.islesMissionBossV1(M, out.state), {mission: 'I-MP-08', step: 2, kind: 'boss', boss: 'hale', zone: '13.3', offset: [0, 0]});
  out = runBoss(out.state, 9, done, [{islandId: isle, bossDefeated: ['hale']}]);
  assert.equal(out.state.step, 3);
  assert.equal(F.islesMissionBossV1(M, out.state).kind, 'choice');
  // No choice, or an unknown one: it waits.
  assert.equal(runBoss(out.state, 9, done, [{islandId: isle}, {islandId: isle, choice: 'spare'}]).state.step, 3);
  for (const choice of ['finish', 'cold', 'argos']) {
    const end = runBoss(out.state, 9, done, [{islandId: isle, choice}]);
    const last = end.events.find(event => event.type === 'done');
    assert.deepEqual([last.mission, last.choice], ['I-MP-08', choice]);
    assert.equal(end.state.id, null);
  }
  // The station is emptied and nobody walks the glacier while the mission lasts.
  const population = F.islesMissionPopulationV1(M, {...F.createIslesMissionStateV1(), id: 'I-MP-08'});
  assert.deepEqual(Object.values(population.zones).map(zone => [zone.replace, Object.keys(zone.day).length]), [[true, 0], [true, 0]]);
});

test('the missions before the bosses have no boss nor choice (I-MP-02 and 04 go into places), and the boss helper is null for them', () => {
  for (const id of ['I-MP-02', 'I-MP-03', 'I-MP-04', 'I-MP-05', 'I-MP-06']) {
    const mission = missionOf(id);
    assert.ok(mission.steps.every(step => step.kind !== 'boss' && step.kind !== 'choice'), id);
    assert.equal(mission.steps.some(step => step.place), id === 'I-MP-02' || id === 'I-MP-04', id + ' : lieux');
    mission.steps.forEach((_, step) => assert.equal(F.islesMissionBossV1(M, {...F.createIslesMissionStateV1(), id, step}), null));
  }
  // The new fields of the context are optional: a context without them behaves as before.
  const lodge = CENTRES['14.2'];
  const out = run(F.createIslesMissionStateV1(), 2, {}, [{islandId: 'tallgrass', hunter: {x: lodge.x + 30, y: 0, z: lodge.z}}]);
  assert.deepEqual([out.state.step, 'choice' in out.state], [1, false]);
});
