// The built world as the game plays it (ISLES-VIE-B, tranche 3): the buildings one walks into, the road signs of the
// streets, lamp posts at a steady step off the junctions, and props kept apart as the rulebook asks.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export {islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";
export {islesBuiltSewersTileV1} from "./app/game/isles/islesBuiltSewersV1";
export {islesUndergroundOriginV1} from "./app/game/isles/islesUndergroundV1";
export {islesBuiltInteriorV1, islesBuiltInteriorIssuesV1} from "./app/game/isles/islesBuiltInteriorsV1";
export {islesBuiltBuildingV1} from "./app/game/isles/islesBuiltVolumesV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export {tileAtV1} from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesVieTrafficV1";
export {ISLES_CAR_PARK_ROWS_V1} from "./app/game/isles/islesPropsV1";`, resolveDir: process.cwd(), loader: 'ts', sourcefile: 'entry.ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', loader: {'.json': 'json'}});
const V = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => readFile('app/game/data/' + name, 'utf8').then(JSON.parse);
const [archipelago, living, interiors, volumes, traffic] = await Promise.all(['islesArchipelagoV1.json', 'islesLivingWorldV1.json', 'islesBuiltInteriorsV1.json', 'islesBuiltVolumesV1.json', 'islesTrafficV1.json'].map(json));
const world = V.createArchipelagoWorldV1(archipelago, 900, living, V.islesUndergroundPlacesV1()), tile = world.map.tileMeters;

test('the buildings one walks into: school, house, block of flats, shop, police station and the six places of the bible', () => {
  const places = V.islesUndergroundPlacesV1().list, types = new Set();
  for (const site of interiors.sites) {
    const place = places.find(item => item.id === site.id);
    assert.ok(place && place.kind === 'interior', site.id);
    types.add(site.type);
    // Every room, door and floor can be reached from the door.
    const plan = V.islesBuiltInteriorV1(interiors, V.islesBuiltBuildingV1(volumes, site.type, {x: 0, z: 0, yaw: 0, seed: site.seed}));
    assert.deepEqual(V.islesBuiltInteriorIssuesV1(interiors, plan), [], site.id);
    assert.ok(plan.rooms.length >= 3, site.id + ' a des pièces');
    // The door is on open ground against a wall of the real map.
    const zone = world.sites.find(item => item.id === site.zone), x = zone.x + site.offset[0], z = zone.z + site.offset[1];
    const [tx, tz] = V.tileAtV1(world.map, x, z), ground = world.tileAt(tx, tz);
    assert.ok(!['building', 'roof', 'water', 'wall'].includes(ground.kind), site.id + ' : porte sur ' + ground.kind);
    assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => ['building', 'roof'].includes(world.tileAt(tx + dx, tz + dz).kind)), site.id + ' : porte contre un mur');
  }
  for (const type of ['school', 'house', 'apartment', 'shop', 'police-station', 'factory', 'hospital', 'market-hall', 'station', 'fire-station']) assert.ok(types.has(type), type);
});

test('road signs: give way at the minor approach of a give-way junction, on the kerb to the right, facing its drivers', () => {
  // A wide avenue along x and a lane of two tiles along z: the lane gives way (as in isles-traffic-map-v1).
  const drawn = (tx, tz) => (tz >= 20 && tz < 26) || (tx >= 90 && tx < 92) ? {kind: 'road', height: 0, mark: (tx >= 90 && tx < 92) && !(tz >= 20 && tz < 26) ? 4 : 3} : {kind: 'grass', height: 0};
  const map = {tileMeters: 2, width: 120, depth: 80, sample: drawn};
  const road = V.stepIslesVieRoadV1(V.createIslesVieRoadV1(), traffic.road, map, {x: 182, z: 46}, {seed: 3, hour: 10, dt: 0.1}).road;
  const signs = V.islesVieRoadSignsV1(road, traffic.road, {x: 182, z: 46});
  const giveWay = signs.filter(sign => sign.kind === 'cedez');
  assert.equal(giveWay.length, 2, 'les deux bouts de la ruelle');
  for (const sign of giveWay) {
    const [tx, tz] = [Math.floor(sign.x / 2), Math.floor(sign.z / 2)];
    assert.equal(drawn(tx, tz).kind, 'grass', 'hors de la chaussée');
    // It faces the drivers who come to it: its front looks back along the lane, against their way.
    const front = [Math.sin(sign.yaw), Math.cos(sign.yaw)], towardJunction = [182 - sign.x, 46 - sign.z];
    assert.ok(front[0] * towardJunction[0] + front[1] * towardJunction[1] < 0, sign.id);
  }
  assert.deepEqual(V.islesVieRoadSignsV1(road, traffic.road, {x: 182, z: 46}), signs, 'déterministe');
});

const around = (id, half = 70) => {
  const site = world.sites.find(item => item.id === id), [cx, cz] = V.tileAtV1(world.map, site.x, site.z), tiles = [];
  for (let z = cz - half; z <= cz + half; z++) for (let x = cx - half; x <= cx + half; x++) tiles.push({x, z, ...world.tileAt(x, z)});
  return tiles;
};

test('street furniture of a town grid: no lamp in the turn of a junction, lamps at a steady step, hydrants and shelters kept apart', () => {
  for (const id of ['4.3', '2.4', '1N.4']) {
    const tiles = around(id);
    const lamps = tiles.filter(t => t.prop === 'lamp');
    assert.ok(lamps.length > 4, id + ' : ' + lamps.length + ' lampadaires');
    // A lamp lights a pavement or a car park (mark 5), never a carriageway.
    for (const t of lamps) assert.ok(t.kind !== 'road' || (t.mark ?? 0) < 2 || t.mark === 5, id + ' : lampadaire sur la chaussée en ' + t.x + ',' + t.z);
    for (const kind of Object.keys(living.props.spacingTiles)) {
      const list = tiles.filter(t => t.prop === kind);
      // The middle windows of the cells keep two windows apart; two props of one window may still stand closer (a known
      // limit, counted by scripts/audit-isles-built-v1.mjs): never more than one pair in five.
      let close = 0;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++)
        if (Math.hypot(list[i].x - list[j].x, list[i].z - list[j].z) < living.props.spacingTiles[kind]) close++;
      assert.ok(close <= Math.max(1, list.length / 5), id + ' : ' + close + ' paires de ' + kind + ' trop proches sur ' + list.length);
    }
    // The carriageway is marks 2 to 4; the car park of a town (mark 5) is a yard.
    for (const t of tiles.filter(item => item.kind === 'road' && (item.mark ?? 0) >= 2 && item.mark <= 4 && item.prop))
      assert.ok(['car', 'wreck-car', 'van', 'truck', 'bus', 'school-bus', 'taxi', 'motorbike', 'tractor', 'cart', 'forklift', 'snowmobile', 'cone', 'barrier'].includes(t.prop), id + ' : ' + t.prop + ' sur la chaussée');
  }
  assert.ok(tile === 2);
});

test('sewers: galleries under the streets of Downtown and Maple Hollow, entered by manholes on the carriageway', async () => {
  const sewers = await json('islesBuiltSewersV1.json'), places = V.islesUndergroundPlacesV1().list;
  for (const site of sewers.sites) {
    const place = places.find(item => item.id === site.id);
    assert.ok(place && place.layout.type === 'sewer', site.id);
    assert.ok(place.entrances.length >= 2, site.id + ' a des plaques');
    // The landing under the first manhole is open; a gallery tile has its channel (a ford) and its walls.
    const kinds = new Map();
    for (let v = 0; v < place.size[1]; v++) for (let u = 0; u < place.size[0]; u++) { const t = V.islesBuiltSewersTileV1(place, u, v, 1); if (t) kinds.set(t.kind, (kinds.get(t.kind) ?? 0) + 1); }
    assert.ok(V.islesBuiltSewersTileV1(place, place.spawn[0], place.spawn[1], 1), site.id + ' : arrivée ouverte');
    for (const kind of ['road', 'ford', 'wall']) assert.ok(kinds.get(kind) > 20, site.id + ' : ' + kind);
    // Every manhole opens on a street of the real map.
    const zone = world.sites.find(item => item.id === site.zone);
    for (const door of place.entrances) {
      const [tx, tz] = V.tileAtV1(world.map, zone.x + door.offset[0], zone.z + door.offset[1]);
      const near = [-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dz => world.tileAt(tx + dx, tz + dz).kind));
      assert.ok(near.includes('road'), site.id + ' : plaque hors de la rue en ' + door.offset);
    }
  }
});

test('furniture of the insides: drawn pieces kept by the streamed map with their turn, in every kind of building', () => {
  const places = V.islesUndergroundPlacesV1(), wanted = {
    'interieur-lycee-hollowpine': ['school-desk', 'blackboard', 'locker'], 'interieur-maison-richou': ['bed', 'kitchen-counter', 'bathtub'],
    'interieur-commissariat-downtown': ['reception-desk', 'office-desk', 'cell-bars', 'cell-bunk'], 'interieur-hopital-uptown': ['hospital-bed'],
    'interieur-marche-old-harbor': ['indoor-stall'], 'interieur-gare-centrale': ['station-bench', 'ticket-counter', 'platform-edge'],
    'interieur-caserne-maple': ['fire-truck', 'locker-bench'], 'interieur-usine-steelwater': ['machine', 'conveyor'], 'interieur-quincaillerie-maple': ['shelf', 'checkout']};
  for (const [id, kinds] of Object.entries(wanted)) {
    const place = places.list.find(item => item.id === id);
    const seen = new Map();
    for (let v = 0; v < place.size[1]; v++) for (let u = 0; u < place.size[0]; u++) {
      const t = places.generators.interior(place, u, v, 1);
      if (t?.prop) seen.set(t.prop, t);
    }
    for (const kind of kinds) assert.ok(seen.has(kind), id + ' : ' + kind + ' (vu : ' + [...seen.keys()].join(', ') + ')');
    for (const t of seen.values()) { assert.equal(typeof t.facing, 'number', id + ' ' + t.prop + ' tourné'); assert.ok(t.base <= t.height, id + ' ' + t.prop + ' posé au sol'); }
  }
  // The streamed map (what the scene reads) keeps the piece and its turn.
  const registry = world.underground, index = registry.places.findIndex(item => item.id === 'interieur-lycee-hollowpine');
  const origin = V.islesUndergroundOriginV1(registry, index), place = registry.places[index];
  let kept = 0;
  for (let v = 0; v < place.size[1]; v++) for (let u = 0; u < place.size[0]; u++) {
    const raw = places.generators.interior(place, u, v, 1), streamed = world.map.sample(origin.tx + u, origin.tz + v);
    if (!raw?.prop) continue;
    assert.equal(streamed.prop, raw.prop);
    assert.ok(Math.abs(Math.cos(streamed.facing) - Math.cos(raw.facing)) < 0.05 && Math.abs(Math.sin(streamed.facing) - Math.sin(raw.facing)) < 0.05, 'tour gardé');
    kept++;
  }
  assert.ok(kept > 20, 'pièces gardées : ' + kept);
});

test('the open yard of a town is a marked car park (mark 5): no traffic lane, vehicles only on paved ground', () => {
  const tiles = around('1N.4');
  const park = tiles.filter(t => t.kind === 'road' && t.mark === 5);
  assert.ok(park.length > 40, '1N.4 : ' + park.length + ' tuiles de parking');
  assert.ok(living.props.carParkStamps.includes('town'));
  // A parked car never stands on bare sand, grass or mud.
  for (const t of tiles.filter(item => ['car', 'taxi', 'van', 'truck', 'bus', 'school-bus', 'motorbike'].includes(item.prop))) assert.equal(t.kind, 'road', t.prop + ' sur ' + t.kind);
});

test('a car park keeps its vehicles in the bays (row 1, along the bay) and nothing else lies on it', () => {
  const {ISLES_CAR_PARK_ROWS_V1} = V;
  const tiles = around('1N.4').filter(t => t.kind === 'road' && t.mark === 5 && t.prop);
  let parked = 0;
  for (const t of tiles) {
    const row = ((t.z % ISLES_CAR_PARK_ROWS_V1) + ISLES_CAR_PARK_ROWS_V1) % ISLES_CAR_PARK_ROWS_V1;
    if (t.prop === 'lamp') { assert.equal(row, ISLES_CAR_PARK_ROWS_V1 - 1, 'lampadaire hors de l\'allée en ' + t.x + ',' + t.z); continue; }
    assert.ok(['car', 'wreck-car', 'taxi', 'van', 'motorbike'].includes(t.prop), t.prop + ' sur le parking en ' + t.x + ',' + t.z);
    assert.equal(row, 1, t.prop + ' hors des places en ' + t.x + ',' + t.z);
    assert.ok(Math.abs(Math.sin(t.facing)) < 0.05, t.prop + ' de travers en ' + t.x + ',' + t.z);
    parked++;
  }
  assert.ok(parked > 3, 'voitures garées : ' + parked);
});
