import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesUndergroundV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesFaunaV1";
export * from "./app/game/isles/islesUndergroundRegistryV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));

/** A test room: a floor of 20 × 10 tiles with a wall ring, in the zone of the prison of Blackrock. */
const room = {id: 'test-room', kind: 'interior', label: 'Salle d’essai', island: 'blackrock', zone: 'B.1', size: [20, 10], spawn: [3, 5],
  entrances: [{zone: 'B.1', offset: [5, 0]}]};
const roomTile = (place, u, v) => u === 0 || v === 0 || u === place.size[0] - 1 || v === place.size[1] - 1
  ? {kind: 'wall', height: 4, base: 4, ground: 'wall'} : {kind: 'road', height: 0, base: 0, ground: 'road'};
const places = {list: [room], slotTiles: 400, perRow: 12, generators: {interior: roomTile}};

test('the band of places: south of the archipelago, outside its map; a slot per place, solid rock around', () => {
  const plainWorld = F.createArchipelagoWorldV1(source, 64, living), world = F.createArchipelagoWorldV1(source, 64, living, places);
  assert.equal(plainWorld.underground, null);
  assert.equal(plainWorld.map.depth, plainWorld.surfaceDepth);
  assert.equal(world.surfaceDepth, plainWorld.map.depth);
  assert.equal(world.map.depth, world.surfaceDepth + 400, 'une rangée d’emplacements');
  const origin = F.islesUndergroundOriginV1(world.underground, 0);
  assert.deepEqual(origin, {tx: 0, tz: world.surfaceDepth});
  assert.equal(world.tileAt(origin.tx + 5, origin.tz + 5).kind, 'road');
  assert.equal(world.tileAt(origin.tx, origin.tz + 5).kind, 'wall');
  assert.deepEqual(world.tileAt(origin.tx + 30, origin.tz + 5), F.ISLES_UNDERGROUND_ROCK_V1, 'hors de la salle : la roche');
  assert.deepEqual(world.tileAt(origin.tx + 500, origin.tz + 5), F.ISLES_UNDERGROUND_ROCK_V1, 'un emplacement vide : la roche');
  // The surface is unchanged.
  for (const [tx, tz] of [[100, 100], [9000, 12000], [12000, 24000]]) assert.deepEqual(world.tileAt(tx, tz), plainWorld.tileAt(tx, tz));
  assert.equal(world.map.sample(origin.tx + 5, origin.tz + 5).kind, 'road', 'la scène charge la bande comme le reste');
});

test('inside a place: its island and zone (people follow its tables), no wild animals; the entrance and the spawn in metres', () => {
  const world = F.createArchipelagoWorldV1(source, 64, living, places), TILE = world.map.tileMeters;
  const spawn = F.islesUndergroundSpawnV1(world.underground, 'test-room', TILE);
  const origin = F.islesUndergroundOriginV1(world.underground, 0);
  assert.deepEqual(spawn, {x: (origin.tx + 3.5) * TILE, z: (origin.tz + 5.5) * TILE});
  const place = world.placeAt(spawn.x, spawn.z);
  assert.deepEqual([place.islandId, place.underground, place.biome, place.zone.split(' ')[0]], ['blackrock', 'test-room', 'intérieur', 'B.1']);
  assert.equal(world.placeAt(spawn.x + 400 * TILE, spawn.z), null, 'un emplacement vide n’appartient à rien');
  const site = world.sites.find(item => item.id === 'B.1');
  const entrance = F.islesUndergroundEntrancesV1(world.underground, id => { const s = world.sites.find(item => item.id === id); return s ? {x: s.x, z: s.z} : null; });
  assert.deepEqual(entrance.map(item => [item.place.id, item.x, item.z, item.label]), [['test-room', site.x + 5, site.z, 'Salle d’essai']]);
  // The cells of the room take the people of the zone B.1; none of the fauna.
  const CELL = living.people.population.cellMeters, cx = Math.floor(spawn.x / CELL), cz = Math.floor(spawn.z / CELL);
  const groups = [];
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) groups.push(...F.islesPeopleCellV1(living.people, world, cx + dx, cz + dz, source.seed, {hour: 12, day: 0}));
  assert.ok(groups.every(group => group.zone === 'B.1'));
  const fauna = [];
  const FCELL = F.ISLES_FAUNA_TUNING_V1.cellMeters;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) fauna.push(...F.islesFaunaCellV1(living, world, Math.floor(spawn.x / FCELL) + dx, Math.floor(spawn.z / FCELL) + dz, source.seed, {hour: 12, day: 0}));
  assert.equal(fauna.length, 0);
});

test('the lairs inside caves stand on the floor of their place, and each belongs to a place of the registry', () => {
  const all = F.islesUndergroundPlacesV1(), world = F.createArchipelagoWorldV1(source, 900, living, all);
  const lairs = Object.entries(living.people.lairs.places ?? {});
  assert.ok(lairs.length >= 2);
  for (const [placeId, lair] of lairs) {
    const index = all.list.findIndex(place => place.id === placeId);
    assert.ok(index >= 0, placeId);
    const origin = F.islesUndergroundOriginV1(world.underground, index), tile = world.tileAt(origin.tx + lair.tile[0], origin.tz + lair.tile[1]);
    assert.ok(['road', 'grass', 'mud', 'sand', 'rock', 'snow', 'ford'].includes(tile.kind) && tile.height < 30, placeId + ' : ' + JSON.stringify(tile));
    assert.equal(world.placeAt((origin.tx + lair.tile[0] + 0.5) * world.map.tileMeters, (origin.tz + lair.tile[1] + 0.5) * world.map.tileMeters).underground, placeId);
  }
});

test('every tile a mission names inside a place (archives, safe, showcase, arena) is floor of that place, not a wall nor rock', () => {
  const all = F.islesUndergroundPlacesV1(), world = F.createArchipelagoWorldV1(source, 900, living, all);
  const missions = JSON.parse(readFileSync('app/game/data/islesMissionsV1.json', 'utf8'));
  let checked = 0;
  for (const mission of missions.list) for (const step of mission.steps) {
    if (!step.place) continue;
    const index = all.list.findIndex(place => place.id === step.place);
    assert.ok(index >= 0, mission.id + ' : ' + step.place);
    if (!step.tile) continue;
    const origin = F.islesUndergroundOriginV1(world.underground, index), tile = world.tileAt(origin.tx + step.tile[0], origin.tz + step.tile[1]);
    assert.ok(['road', 'grass', 'mud', 'sand', 'rock', 'snow'].includes(tile.kind) && tile.height < 20, mission.id + ' ' + step.kind + ' ' + step.tile + ' : ' + JSON.stringify(tile));
    checked++;
  }
  assert.ok(checked >= 4, checked + ' cases');
});

test('the place banner says « intérieur » inside a building on the surface, « souterrain » for caves, tunnels, metro and cellars', () => {
  const label = (kind, text) => F.islesUndergroundBiomeLabelV1({kind, label: text});
  assert.equal(label('interior', 'Lycée de Hollowpine'), 'intérieur');
  assert.equal(label('interior', 'Lodge Halcyon'), 'intérieur');
  for (const kind of ['cave', 'lava', 'metro']) assert.equal(label(kind, 'Réseau quelconque'), 'souterrain', kind);
  assert.equal(label('interior', 'Vieux bunker souterrain'), 'souterrain');
  assert.equal(label('interior', 'Parking de la tour'), 'souterrain');
  // In the world: the built interior of the Hollowpine high school is a building, its banner says « intérieur ».
  const world = F.createArchipelagoWorldV1(source, 64, living, F.islesUndergroundPlacesV1 ? F.islesUndergroundPlacesV1() : places);
  const lycee = world.underground.places.find(place => place.id === 'interieur-lycee-hollowpine');
  if (lycee) {
    const at = F.islesUndergroundSpawnV1(world.underground, lycee.id, world.map.tileMeters);
    assert.equal(world.placeAt(at.x, at.z).biome, 'intérieur');
  }
});
