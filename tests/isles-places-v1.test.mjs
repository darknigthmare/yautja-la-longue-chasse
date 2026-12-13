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
  // ISLES-VIE-B : plus de lampadaire dans le virage d'un carrefour ; ceux du trottoir partent à pas fixe du coin.
  assert.deepEqual(draws({street: true, pave: 'corner', stamp: 'port', islandId: 'steelwater'}), {}, 'pas de lampadaire au coin d’un lieu éclairé sans feux');
  assert.deepEqual(draws({street: true, pave: 'walk', kerbside: true, kerbAlong: 4 + 14, kerbSide: 1, stamp: 'port', islandId: 'steelwater'}, 50).lamp, 50, 'lampadaire au pas du trottoir');
  assert.equal(draws({street: true, pave: 'walk', kerbside: true, kerbAlong: 4 + 7, kerbSide: 1, stamp: 'port', islandId: 'steelwater'}, 50).lamp, undefined, 'pas entre deux pas');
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
        // Cars side by side in the bays of a car park (mark 5) are the car park itself.
        if (other && t.mark === 5 && other.mark === 5) continue;
        if (other && other.prop && !FIXED.has(other.prop)) assert.fail(id + ' : ' + t.prop + ' contre ' + other.prop + ' en ' + t.x + ',' + t.z);
      }
    }
    assert.ok(drawn > 20, id + ' reste meublé : ' + drawn);
  }
});

// Rules of the street (islesPropFacingV1): directions are read back from the turn, front = (sin, cos), right = (-cos, sin) (y up).
const FACING = RULES.facing, sampleAt = (x, z) => map.sample(x, z);
// A carriageway: marks 2 to 4 (the car park of a town, mark 5, is a yard beside it).
const lane = (x, z) => { const t = map.sample(x, z); return t.kind === 'road' && (t.mark ?? 0) >= 2 && t.mark <= 4; };
// Where a road of the network or the square of a named place cuts the grid, the street is still a street: any road tile but a pavement.
const street = (x, z) => { const t = map.sample(x, z); return t.kind === 'road' && t.mark !== 1; };
const turnOf = t => A.islesPropFacingV1(FACING, sampleAt, t.x, t.z, t.prop, 0.37, true);
const front = angle => [Math.round(Math.sin(angle)), Math.round(Math.cos(angle))];
const right = angle => [Math.round(-Math.cos(angle)), Math.round(Math.sin(angle))];
const VEHICLES = new Set(['car', 'taxi', 'van', 'truck', 'bus', 'school-bus', 'motorbike']);

test('the data of the facing rules: known props, each in one rule only', () => {
  const known = new Set(KINDS), lists = [FACING.along, FACING.toRoad, FACING.oncoming, FACING.toWater, Object.keys(FACING.fixed)], all = lists.flat();
  for (const prop of all) assert.ok(known.has(prop), prop);
  assert.equal(new Set(all).size, all.length, 'un objet suit une seule règle');
  for (const prop of VEHICLES) assert.ok(FACING.along.includes(prop), prop + ' se gare le long de la chaussée');
  for (const prop of RULES.walk.kerbOnly) assert.ok(known.has(prop), prop);
});

test('parked vehicles: against a kerb, parallel to the street, the kerb on their right, never in a middle lane', () => {
  for (const id of ['4.3', '2.4']) {
    const parked = around(id).filter(t => VEHICLES.has(t.prop) && t.mark === 3);
    assert.ok(parked.length > 8, id + ' : ' + parked.length + ' véhicules garés');
    for (const t of parked) {
      const [rx, rz] = right(turnOf(t)), [fx, fz] = front(turnOf(t)), where = t.prop + ' en ' + t.x + ',' + t.z;
      // The pavement (or the block) is at most one tile to the right in a town street, right beside in a city street.
      const kerb = [1, 2].find(k => !lane(t.x + rx * k, t.z + rz * k));
      assert.ok(kerb, where + ' : pas de bordure à droite');
      // Parallel to the street: the carriageway goes on ahead and behind.
      assert.ok(lane(t.x + fx, t.z + fz) && lane(t.x - fx, t.z - fz), where + ' : en travers de la rue');
    }
  }
  // In the city the middle lanes stay clear: every parked vehicle touches a pavement.
  for (const t of around('4.3').filter(item => VEHICLES.has(item.prop) && item.mark === 3))
    assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => map.sample(t.x + dx, t.z + dz).mark === 1), t.prop + ' au milieu de la chaussée en ' + t.x + ',' + t.z);
});

test('bus shelters, benches and lamp posts of a pavement face the carriageway; shelters, hydrants and lamps stand at the kerb', () => {
  for (const id of ['4.3', '2.4']) {
    const tiles = around(id).filter(t => t.mark === 1 && t.prop);
    const facing = tiles.filter(t => ['bus-stop', 'bench', 'lamp', 'mailbox'].includes(t.prop));
    assert.ok(facing.length > 10, id);
    let lost = 0;
    for (const t of facing) {
      const [fx, fz] = front(turnOf(t)), where = t.prop + ' en ' + t.x + ',' + t.z;
      // A pond or a cliff may cut the street away from a pavement: with no carriageway on any side, the rule has nothing to turn to.
      const reach = Array.from({length: FACING.roadReach}, (_, k) => k + 1);
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => reach.some(k => lane(t.x + dx * k, t.z + dz * k)))) { lost++; continue; }
      // Within the reach of the rule: the hall of a station may stand on the nearest tiles of the street.
      assert.ok(Array.from({length: FACING.roadReach}, (_, k) => k + 1).some(k => street(t.x + fx * k, t.z + fz * k)), where + ' tourne le dos à la chaussée');
    }
    for (const t of tiles.filter(item => ['bus-stop', 'hydrant', 'lamp', 'street-tree'].includes(item.prop)))
      // At the kerb: the next tile is the street (or the pond, or the railway, that took its place at the edge of the town:
      // since the park of Maple Hollow moved on land at step B, the line of Hollowpine runs along a pavement of 2.4).
      assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => street(t.x + dx, t.z + dz) || ['water', 'rail'].includes(map.sample(t.x + dx, t.z + dz).kind)), t.prop + ' loin de la bordure en ' + t.x + ',' + t.z);
    assert.ok(tiles.some(t => t.prop === 'bus-stop'), id + ' a des abribus');
    assert.ok(lost < facing.length / 10, id + ' : ' + lost + ' objets sans chaussée autour');
  }
});

test('traffic lights: one per corner, each facing the drivers who reach the junction with it on their right', () => {
  const lights = around('4.3').filter(t => t.prop === 'traffic-light');
  assert.ok(lights.length > 10);
  const seen = new Set();
  let odd = 0;
  for (const t of lights) {
    const [fx, fz] = front(turnOf(t)), where = 'feu en ' + t.x + ',' + t.z;
    // The light looks along a street: the driver it faces comes towards it on the carriageway beside the light.
    const [bx, bz] = [-fx, -fz], sides = [[bz, -bx], [-bz, bx]].filter(([sx, sz]) => lane(t.x + sx, t.z + sz)), side = sides[0];
    assert.ok(side, where + ' : pas de chaussée à côté');
    // A road of the network that runs against the corner puts carriageway on both sides: no single lane to check.
    if (sides.length > 1) { odd++; continue; }
    // That driver moves along (bx, bz); the light must be on his right: with y up the right of the front (sin, cos) is
    // (-cos, sin), so the right of heading (bx, bz) is (-bz, bx).
    assert.deepEqual([-side[0], -side[1]], [-bz, bx], where + ' : du mauvais côté de sa voie');
    seen.add(fx + ':' + fz);
  }
  assert.equal(seen.size, 4, 'les quatre approches d’un carrefour ont leur feu');
  assert.ok(odd < lights.length / 5, 'feux contre une route du réseau : ' + odd + ' / ' + lights.length);
  // Same street, same side: lights look the same way and stand in one line.
  const row = lights.filter(t => t.z === lights[0].z && front(turnOf(t))[1] === 0);
  if (row.length > 1) assert.equal(new Set(row.map(t => front(turnOf(t)).join(':'))).size, 1, 'feux alignés d’une même rue : même sens');
});

test('deckchairs face the sea, graves and solar panels all look the same way', () => {
  const chairs = around('4.13', 80).filter(t => t.prop === 'deckchair');
  assert.ok(chairs.length > 2, 'des transats sur la plage : ' + chairs.length);
  for (const t of chairs) {
    const angle = turnOf(t), fx = Math.sin(angle), fz = Math.cos(angle);
    let wet = false;
    for (let k = 1; k <= FACING.waterReach && !wet; k++) { const kind = map.sample(Math.round(t.x + fx * k), Math.round(t.z + fz * k)).kind; wet = kind === 'water' || kind === 'ford'; }
    assert.ok(wet, 'transat dos à la mer en ' + t.x + ',' + t.z);
  }
  assert.equal(A.islesPropFacingV1(FACING, sampleAt, 10, 10, 'grave', 0.1, true), A.islesPropFacingV1(FACING, sampleAt, 500, 77, 'grave', 0.9, true));
  // Without rules, or for a prop in no rule, the own turn of the tile is kept: quarter turns when it lines up.
  assert.equal(A.islesPropFacingV1(undefined, sampleAt, 10, 10, 'car', 0.5, true), Math.PI);
  assert.equal(A.islesPropFacingV1(FACING, sampleAt, 10, 10, 'barrel', 0.25, false), Math.PI / 2);
});

test('lamp posts of a road: one line on one side, on the first tile off the carriageway, at a steady step', () => {
  const lit = RULES.litStamps[0], step = RULES.lampEvery;
  const at = more => A.islesPropAtV1(RULES, ctx({stamp: lit, roadEdge: 0.5, roadAlong: step * 3 + 0.4, roadSide: 1, ...more}));
  assert.equal(at({}), 'lamp');
  assert.notEqual(at({roadSide: -1}), 'lamp', 'un lampadaire de l’autre côté de la route');
  assert.notEqual(at({roadEdge: 1.5}), 'lamp', 'un second rang de lampadaires');
  for (let i = 1; i < step; i++) assert.notEqual(at({roadAlong: step * 3 + i + 0.4}), 'lamp', `un lampadaire hors du pas (${i})`);
  // In the world: along the roads outside the town grids, no two lamp posts within two tiles of each other.
  let lamps = 0;
  for (const id of ['2.5', '4.13', '2.4']) {
    const tiles = around(id).filter(t => t.prop === 'lamp' && map.sample(t.x, t.z).kind !== 'road');
    lamps += tiles.length;
    for (const a of tiles) for (const b of tiles) if (a !== b) assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) > 1, `deux lampadaires collés en ${a.x},${a.z} et ${b.x},${b.z}`);
  }
  assert.ok(lamps > 0);
});

test('off the streets: a bench turns its back to the wall behind it, a skip runs along it', () => {
  // A lone wall east of the tile, no carriageway anywhere.
  const yard = (x, z) => ({kind: x === 12 && z === 12 ? 'building' : 'grass'});
  const bench = A.islesPropFacingV1(FACING, yard, 11, 12, 'bench', 0.37, true);
  assert.deepEqual(front(bench), [-1, 0], 'le banc regarde à l’opposé du mur');
  const skip = A.islesPropFacingV1(FACING, yard, 10, 12, 'dumpster', 0.37, true);
  assert.deepEqual(right(skip), [1, 0], 'la benne longe le mur, le mur à sa droite');
  // Too far from any wall: the own draw of the tile.
  assert.equal(A.islesPropFacingV1(FACING, yard, 5, 5, 'bench', 0.25, true), Math.PI / 2);
});
