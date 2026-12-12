import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesPropsV1";
export * from "./app/game/isles/islesMapV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const scene = await readFile('app/game/isles/islesSceneV1.ts', 'utf8');
const world = A.createArchipelagoWorldV1(source, 900, living);
const {map} = world, RULES = living.props, KINDS = A.ISLES_PROP_KINDS_V1;
const SEED = 7, HALF = 110;
/** Every tile of a square around a named site. */
const around = (id, half = HALF) => {
  const site = world.sites.find(item => item.id === id), [cx, cz] = A.tileAtV1(map, site.x, site.z), tiles = [];
  for (let z = cz - half; z <= cz + half; z++) for (let x = cx - half; x <= cx + half; x++) tiles.push({x, z, ...world.tileAt(x, z)});
  return tiles;
};
const counts = tiles => tiles.reduce((all, t) => { if (t.prop) all[t.prop] = (all[t.prop] ?? 0) + 1; return all; }, {});
const ctx = more => ({tx: 10, tz: 12, seed: SEED, islandId: 'calder', stamp: 'city', roadEdge: 5, ...more});
/** The props a rule gives over many tiles of the same context. */
const draws = (more, n = 4000) => { const all = {}; for (let i = 0; i < n; i++) { const prop = A.islesPropAtV1(RULES, ctx({tx: i % 97, tz: Math.floor(i / 97) + 3, ...more})); if (prop) all[prop] = (all[prop] ?? 0) + 1; } return all; };

test('the data: every prop of a list is a known prop, every kind of place is a stamp of the people tables, and every prop has a shape to draw', () => {
  const known = new Set(KINDS);
  assert.equal(known.size, KINDS.length, 'aucun doublon');
  assert.ok(KINDS.length <= 255, 'un octet par tuile');
  for (const [id, set] of Object.entries(RULES.islands)) for (const prop of [...set.zone, ...(set.road ?? []), ...(set.wild ?? [])]) assert.ok(known.has(prop), id + ' : ' + prop);
  for (const [stamp, place] of Object.entries(RULES.stamps)) {
    assert.ok(living.people.stamps[stamp], 'type de lieu inconnu : ' + stamp);
    for (const prop of [...(place.zone ?? []), ...(place.road ?? []), ...(place.walk ?? [])]) assert.ok(known.has(prop), stamp + ' : ' + prop);
    assert.ok((place.zone ?? []).length > 0, stamp + ' a des objets sur son sol');
  }
  for (const prop of RULES.walk.props) assert.ok(known.has(prop), prop);
  assert.ok(RULES.placeShare > 0.5 && RULES.placeShare < 1);
  const table = scene.slice(scene.indexOf('const PROP_SHAPES'), scene.indexOf('const KIND_COLORS'));
  for (const prop of KINDS) assert.match(table, new RegExp('\\n  "?' + prop + '"?: \\{'), 'pas de volume pour ' + prop);
});

test('a kind of place gives its own props most of the time, the island the rest of the time', () => {
  const school = draws({islandId: 'hollowpine', stamp: 'school'}), place = new Set(RULES.stamps.school.zone), island = new Set(RULES.islands.hollowpine.zone);
  const own = Object.entries(school).filter(([prop]) => place.has(prop) && !island.has(prop)).reduce((n, [, c]) => n + c, 0), total = Object.values(school).reduce((a, b) => a + b, 0);
  assert.ok(total > 50);
  assert.ok(own / total > 0.5, 'une école est d’abord une école : ' + own + ' / ' + total);
  assert.ok(Object.keys(school).some(prop => island.has(prop) && !place.has(prop)), 'l’île reste lisible');
  for (const prop of Object.keys(school)) assert.ok(place.has(prop) || island.has(prop), prop);
  // A place without a list draws from the island only.
  const none = draws({islandId: 'hollowpine', stamp: 'inconnu'});
  for (const prop of Object.keys(none)) assert.ok(island.has(prop), prop);
});

test('a street of a town grid: nothing on a crossing, a signal at the corners of a city, furniture on the pavements, vehicles on the carriageway', () => {
  assert.deepEqual(draws({street: true, pave: 'crossing'}), {});
  assert.deepEqual(Object.keys(draws({street: true, pave: 'corner'})), ['traffic-light']);
  assert.deepEqual(draws({street: true, pave: 'corner', stamp: 'industrial', islandId: 'steelwater'}), {}, 'ni feu ni lampadaire au coin des entrepôts, qui ne sont pas éclairés');
  assert.deepEqual(Object.keys(draws({street: true, pave: 'corner', stamp: 'port', islandId: 'steelwater'})), ['lamp'], 'un lampadaire au coin d’un lieu éclairé sans feux');
  const walk = draws({street: true, pave: 'walk'}), furniture = new Set([...RULES.stamps.city.walk, 'lamp']);
  for (const prop of Object.keys(walk)) assert.ok(furniture.has(prop), prop + ' sur un trottoir');
  for (const prop of ['street-tree', 'hydrant', 'bench', 'lamp']) assert.ok(walk[prop] > 0, prop + ' sur les trottoirs');
  const total = Object.values(walk).reduce((a, b) => a + b, 0);
  assert.ok(total / 4000 > 0.1 && total / 4000 < 0.4, 'trottoirs meublés sans être encombrés : ' + total);
  const road = draws({street: true}), vehicles = new Set([...RULES.stamps.city.road, ...RULES.islands.calder.road]);
  for (const prop of Object.keys(road)) assert.ok(vehicles.has(prop), prop + ' sur la chaussée');
  assert.ok(Object.values(road).reduce((a, b) => a + b, 0) / 4000 < 0.08, 'la chaussée reste libre');
});

test('an island that keeps to its own lists has no props of the kinds of place and no traffic lights', () => {
  assert.equal(RULES.islands.grayhaven.ownOnly, true);
  const own = new Set([...RULES.islands.grayhaven.zone, ...RULES.islands.grayhaven.road, 'lamp']);
  for (const more of [{}, {street: true}, {street: true, pave: 'walk'}, {street: true, pave: 'corner'}, {roadEdge: 1}]) {
    for (const prop of Object.keys(draws({islandId: 'grayhaven', stamp: 'town', ...more}))) assert.ok(own.has(prop), prop + ' à Ashgrove');
  }
});

test('Calder Midtown: pavements along the blocks, crossings at the junctions, traffic lights at their corners', () => {
  const tiles = around('4.3'), roads = tiles.filter(t => t.kind === 'road');
  const walk = roads.filter(t => t.mark === 1).length, crossing = roads.filter(t => t.mark === 2).length;
  assert.ok(walk / roads.length > 0.15 && walk / roads.length < 0.6, 'trottoirs : ' + walk + ' / ' + roads.length);
  assert.ok(crossing > 40, 'passages piétons : ' + crossing);
  for (const t of tiles) if (t.mark) assert.equal(t.kind, 'road', 'une marque est de la peinture sur la rue');
  // A crossing lies on the carriageway: it has carriageway on both sides along the street, and it is never isolated paint.
  const at = new Map(tiles.map(t => [t.x + ':' + t.z, t]));
  for (const t of roads.filter(item => item.mark === 2)) {
    const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => at.get((t.x + dx) + ':' + (t.z + dz))).filter(Boolean);
    assert.ok(beside.some(o => o.kind === 'road' && o.mark === 3), 'passage hors de la chaussée en ' + t.x + ',' + t.z);
    assert.equal(t.prop, undefined);
  }
  const seen = counts(tiles);
  assert.ok(seen['traffic-light'] > 10, 'feux : ' + seen['traffic-light']);
  for (const prop of ['street-tree', 'lamp', 'hydrant', 'bench', 'car']) assert.ok(seen[prop] > 0, prop + ' à Midtown');
  // Traffic lights stand on pavement corners only.
  for (const t of tiles) if (t.prop === 'traffic-light') assert.equal(t.mark, 1);
});

test('the cache gives the same marks as the direct computation', () => {
  for (const t of around('4.3', 30)) assert.equal(map.sample(t.x, t.z).mark, t.mark);
});

test('places carry their own props: a school, a farm, a harbour, warehouses, a small town', () => {
  const expects = {'2.5': ['playground', 'goal', 'flagpole', 'school-bus', 'picnic-table'], '2.7': ['tractor', 'hay', 'scarecrow', 'trough'],
    '13.1': ['net-rack', 'buoy', 'drying-rack'], '5.1': ['forklift', 'crate-stack', 'container'], '2.4': ['street-tree', 'mailbox', 'traffic-light']};
  for (const [id, wanted] of Object.entries(expects)) {
    const seen = counts(around(id));
    assert.ok(wanted.filter(prop => seen[prop] > 0).length >= wanted.length - 1, id + ' : ' + JSON.stringify(seen));
  }
  // Coherence: no school bus on the docks, no forklift at school, no playground in the warehouses.
  assert.equal(counts(around('5.1'))['playground'] ?? 0, 0);
  assert.equal(counts(around('2.7'))['traffic-light'] ?? 0, 0, 'pas de feu à la ferme');
  // A paved yard is the ground of its place: the stalls of the fair stand on its tarmac, not only vans.
  const fair = around('6.3', 40), yard = fair.filter(t => t.kind === 'road' && !t.mark), onYard = counts(yard);
  assert.ok(yard.length > 500, 'la foire a une place pavée : ' + yard.length);
  assert.ok(['market-stall', 'kiosk', 'tent', 'umbrella'].filter(prop => onYard[prop] > 0).length >= 3, 'foire : ' + JSON.stringify(onYard));
  assert.ok(Object.values(onYard).reduce((sum, n) => sum + n, 0) / yard.length > 0.02, 'la place de la foire est meublée');
  const ashgrove = counts(around('1N.4'));
  for (const prop of ['car', 'taxi', 'traffic-light', 'street-tree', 'bus-stop']) assert.equal(ashgrove[prop] ?? 0, 0, prop + ' dans la ville abandonnée');
});

test('two drawn props never stand on neighbouring tiles, and a long one keeps two tiles clear', () => {
  const FIXED = new Set(['lamp', 'traffic-light']), LONG = new Set(['bus', 'school-bus', 'truck', 'container', 'boat', 'pipe-stack', 'canoe', 'fallen-log']);
  for (const id of ['4.16', '14.3', '5.2', '6.6', '2.5']) {
    const tiles = around(id, 60), at = new Map(tiles.map(t => [t.x + ':' + t.z, t]));
    let drawn = 0;
    for (const t of tiles) {
      if (!t.prop || FIXED.has(t.prop)) continue;
      drawn++;
      const reach = LONG.has(t.prop) ? 2 : 1;
      for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
        const other = (dx || dz) && at.get((t.x + dx) + ':' + (t.z + dz));
        if (other && other.prop && !FIXED.has(other.prop)) assert.fail(id + ' : ' + t.prop + ' contre ' + other.prop + ' en ' + t.x + ',' + t.z);
      }
    }
    assert.ok(drawn > 20, id + ' reste meublé : ' + drawn);
  }
});
