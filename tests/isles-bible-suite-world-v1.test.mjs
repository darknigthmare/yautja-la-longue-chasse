import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBibleSuiteWorldV1";
export * from "./app/game/isles/islesBibleSuiteInteriorsV1";
export * from "./app/game/isles/islesBibleWorldZonesV1";
export * from "./app/game/isles/islesUndergroundInteriorsV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const W = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile(`app/game/data/${name}.json`, 'utf8'));
const source = await json('islesArchipelagoV1'), infra = await json('islesBibleWorldInfraV1'), bible = await json('islesBibleWorldV1'), nihon = await json('islesBibleWorldNihonV1');
const travel = await json('islesHunterTravelV1');
const existing = [...(await json('islesUndergroundCavesV1')).places, ...(await json('islesUndergroundMetroV1')).places, ...(await json('islesUndergroundInteriorsV1')).places];
const world = W.islesBibleWorldWithNihonV1(bible, nihon), merged = W.islesBibleSourceWithNihonV1(source, nihon);
const prepared = W.islesSuiteWorldPrepareV1(merged, world, infra);
const SEED = source.seed;

test('budgets: high keeps everything, medium less, low cuts the visual extras; unknown is medium', () => {
  const [h, m, l] = ['high', 'medium', 'low'].map(q => W.islesSuiteWorldBudgetV1(q));
  assert.ok(h.lamps.max > m.lamps.max && m.lamps.max > l.lamps.max && l.lamps.max === 0);
  assert.ok(h.lights.max > m.lights.max && l.lights.max === 0);
  assert.ok(h.far.rings.length > m.far.rings.length && m.far.rings.length > l.far.rings.length);
  assert.equal(l.far.maxLandmarks, 0);
  assert.deepEqual([l.stacks.rings, l.stacks.smoke, l.stacks.aviation], [false, false, false]);
  assert.ok(l.interiorLights >= 1, 'an interior is never pitch black');
  assert.equal(W.islesSuiteWorldBudgetV1('ultra').quality, 'medium');
  assert.equal(W.islesSuiteWorldBudgetV1(undefined).quality, 'medium');
});

test('frame: collision is the same at every quality, drawing shrinks with the quality, and it is deterministic', () => {
  assert.ok(prepared.stacks.length >= 1 && prepared.lights.length > 0 && prepared.landmarks.length > 0);
  const stack = prepared.stacks[0], hunter = {x: stack.x + 60, z: stack.z + 40};
  const routes = W.islesSuiteRoutesV1(infra, [{id: 'a', type: 'street', from: [hunter.x - 300, hunter.z - 200], to: [hunter.x + 300, hunter.z + 250]},
    {id: 'b', type: 'highway', from: [hunter.x - 800, hunter.z], to: [hunter.x + 800, hunter.z + 100]}], SEED);
  const frame = q => W.islesSuiteWorldFrameV1(prepared, infra, routes, {quality: q, hunter, hour: 23, time: 12.3});
  const [h, m, l] = ['high', 'medium', 'low'].map(frame);
  assert.deepEqual(h.collide, m.collide);
  assert.deepEqual(h.collide, l.collide);
  assert.ok(h.collide.stacks.every(s => s.rings.length > 0 && s.rings.at(-1).top));
  assert.ok(h.draw.lamps.length >= m.draw.lamps.length && m.draw.lamps.length > 0 && l.draw.lamps.length === 0);
  assert.ok(h.draw.lights.length >= m.draw.lights.length && l.draw.lights.length === 0);
  assert.ok(h.draw.landmarks.length >= m.draw.landmarks.length && m.draw.landmarks.length >= l.draw.landmarks.length);
  assert.ok(h.draw.stacks.every(s => s.rings.length > 0) && l.draw.stacks.every(s => s.rings.length === 0 && s.aviation.length === 0 && !s.smoke));
  assert.ok(h.draw.stacks.some(s => s.aviation.length > 0), 'red aviation lights at night');
  assert.deepEqual(frame('high'), h);
});

test('medium lights do not blink and turning beams glow steady', () => {
  const m = W.islesSuiteWorldBudgetV1('medium'), still = {...m, lights: {...m.lights, blink: false}};
  const beacon = [{id: 'phare', name: 'phare', zone: 'x', x: 0, z: 0, height: 30, light: 'beacon-red'}];
  const at = t => W.islesSuiteNightLightsV1(infra, beacon, {x: 100, z: 0}, 23, t, still)[0]?.level;
  assert.equal(at(0), at(1));
  assert.equal(at(0), 1);
  const beam = [{id: 'phare', name: 'phare', zone: 'x', x: 0, z: 0, height: 30, light: 'lighthouse'}];
  const lb = t => W.islesSuiteNightLightsV1(infra, beam, {x: 100, z: 0}, 23, t, m)[0]?.level;
  assert.equal(lb(0), lb(3.7));
  assert.equal(W.islesSuiteNightLightsV1(infra, beam, {x: 100, z: 0}, 12, 0, m).length, 0, 'no lighthouse by day');
});

test('zone points: every kind has an effect, fires once, meat comes back after its cooldown', () => {
  const points = W.islesSuiteZonePointsV1(merged, world);
  assert.ok(points.length > 50);
  for (const kind of Object.keys(W.ISLES_SUITE_POINT_RULES_V1)) assert.ok(points.some(p => p.kind === kind), kind);
  const lairByZone = Object.fromEntries(travel.lairs.map(l => [l.zone, l.id]));
  const view = points.find(p => p.kind === 'viewpoint'), state0 = W.createIslesSuitePointStateV1();
  assert.equal(W.islesSuitePointStateSaveV1(state0), null);
  const first = W.islesSuiteZonePointsStepV1(state0, [view], {x: view.x, z: view.z}, 10, SEED, lairByZone);
  assert.equal(first.effects.length, 1);
  assert.equal(first.effects[0].reveal.radius, 1200);
  assert.deepEqual(state0, {found: {}, used: {}}, 'input state is not changed');
  assert.equal(W.islesSuiteZonePointsStepV1(first.state, [view], {x: view.x, z: view.z}, 20, SEED).effects.length, 0);
  const meat = points.find(p => p.kind === 'meat');
  let s = W.islesSuiteZonePointsStepV1(state0, [meat], {x: meat.x, z: meat.z}, 0, SEED).state;
  assert.equal(W.islesSuiteZonePointsStepV1(s, [meat], {x: meat.x, z: meat.z}, 100, SEED).effects.length, 0);
  const again = W.islesSuiteZonePointsStepV1(s, [meat], {x: meat.x, z: meat.z}, 1000, SEED);
  assert.equal(again.effects[0].heal, 0.25);
  s = again.state;
  assert.deepEqual(W.createIslesSuitePointStateV1(JSON.parse(JSON.stringify(W.islesSuitePointStateSaveV1(s)))), s);
  const fragment = points.find(p => p.kind === 'fragment');
  assert.deepEqual([W.islesSuitePointEffectV1(fragment, SEED).honour, W.islesSuitePointEffectV1(fragment, SEED).fragments], [1, 1]);
  const lair = points.find(p => p.kind === 'lair' && lairByZone[p.zone]);
  if (lair) assert.equal(W.islesSuitePointEffectV1(lair, SEED, lairByZone).lair, lairByZone[lair.zone]);
  assert.deepEqual(W.islesSuitePointEffectV1(points.find(p => p.kind === 'cache'), SEED).loot, W.islesSuitePointEffectV1(points.find(p => p.kind === 'cache'), SEED).loot);
  assert.ok(points.filter(p => p.kind === 'transport').every(p => W.islesSuitePointEffectV1(p, SEED).fastTravel === p.id));
});

const context = {lairs: travel.lairs.map(l => ({id: l.id, zone: l.zone})), align: infra.underground.align,
  places: [...existing.map(p => p.id), ...infra.underground.places.map(p => p.id)]};

test('interiors: every lair, every todo and every new place below has one, and all of them are valid', () => {
  assert.deepEqual(W.islesSuiteInteriorsValidateV1(W.ISLES_SUITE_INTERIORS_V1, context), []);
  const todo = infra.underground.align.filter(a => a.status === 'todo');
  assert.equal(todo.length, 19); // lot AC : l’aven de Halcyon Cay (8.3)
  assert.ok(W.ISLES_SUITE_INTERIORS_V1.some(i => i.lair === 'nihon-poudriere'));
  for (const item of W.ISLES_SUITE_INTERIORS_V1) assert.ok(item.encounters.every(e => !/enfant|lycéen/i.test(e.who)));
});

test('interiors: each new layout becomes a place the interior generator paints, the hunter appears on a floor', () => {
  for (const item of W.ISLES_SUITE_INTERIORS_V1) {
    const place = W.islesSuiteInteriorPlaceV1(item);
    if (item.place) { assert.equal(place, null); continue; }
    assert.equal(place.kind, 'interior');
    const tile = W.islesUndergroundInteriorsTileV1(place, place.spawn[0], place.spawn[1], SEED);
    assert.ok(tile && (tile.kind === 'road' || tile.kind === 'ford'), item.id + ' : ' + tile?.kind);
    assert.equal(tile.height, 0, item.id);
    const lair = item.rooms.find(r => r.id === 'repaire');
    if (lair) { const t = W.islesUndergroundInteriorsTileV1(place, lair.r[2], lair.r[3] - 1, SEED); assert.ok(t && t.kind !== 'wall', item.id); }
    assert.equal(W.islesSuiteInteriorLightsV1(item, 1).length, 1);
    assert.ok(W.islesSuiteInteriorLightsV1(item, 12).length <= item.lights.length);
  }
});

test('interiors: the validator refuses a child, a targetable civilian, a cut-off room and a fight in a claimed lair', () => {
  const ring = W.ISLES_SUITE_INTERIORS_V1.find(i => i.id === 'calder-ring');
  const bad = {...ring, id: 'bad', encounters: [...ring.encounters, {id: 'x', room: 'salle', who: 'enfant', faction: 'civil', count: 1, hostile: false, targetable: true, when: 'always'}],
    rooms: [...ring.rooms, {id: 'ile', name: 'pièce isolée', r: [40, 30, 44, 34], h: -4}]};
  const errors = W.islesSuiteInteriorsValidateV1([bad], {lairs: [], align: [], places: []}).join(' | ');
  assert.match(errors, /enfant/);
  assert.match(errors, /jamais une cible/);
  assert.match(errors, /inaccessible.*ile/);
  const lair = W.ISLES_SUITE_INTERIORS_V1.find(i => i.id === 'shallows-meridian');
  const fight = {...lair, encounters: lair.encounters.map(e => ({...e, when: 'always'}))};
  assert.match(W.islesSuiteInteriorsValidateV1([fight], {lairs: [], align: [], places: []}).join(' | '), /avant sa prise/);
  const now = W.islesSuiteInteriorEncountersV1(lair, {night: false, claimed: true});
  assert.equal(now.length, 0);
  assert.equal(W.islesSuiteInteriorEncountersV1(lair, {night: false, claimed: false}).length, 1);
  const bank = W.ISLES_SUITE_INTERIORS_V1.find(i => i.id === 'calder-banque');
  assert.ok(W.islesSuiteInteriorEncountersV1(bank, {night: true, events: ['braquage-en-cours']}).some(e => e.id === 'braqueurs'));
  assert.ok(!W.islesSuiteInteriorEncountersV1(bank, {night: true}).some(e => e.id === 'braqueurs'));
});
