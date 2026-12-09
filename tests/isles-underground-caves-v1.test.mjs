import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesUndergroundV1";
export * from "./app/game/isles/islesUndergroundCavesV1";
export * from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const caves = JSON.parse(await readFile('app/game/data/islesUndergroundCavesV1.json', 'utf8'));
const tuning = JSON.parse(await readFile('app/game/data/islesTuningV1.json', 'utf8'));

const generators = {cave: F.islesUndergroundCavesTileV1, lava: F.islesUndergroundCavesTileV1};
const places = {list: caves.places, slotTiles: 400, perRow: 12, generators};
/** One step from a tile to the next, in metres (the rule of the brief: a step of 1 m at most). */
const STEP = 1;
const STRUCTURES = new Set(['crate', 'wall', 'roof', 'pillar', 'ruin', 'building']);
const TREES = new Set(['tree', 'pine', 'palm', 'cactus', 'deadtree']);
/** Ground one walks on: neither solid rock, a structure, a tree, deep water nor lava (deadly, to be avoided). */
const walkable = tile => tile !== null && !STRUCTURES.has(tile.kind) && !TREES.has(tile.kind) && tile.kind !== 'water' && tile.kind !== 'lava';
/** Ground of the surface at an entrance: walkable, and neither lava nor a ford. */
const surfaceWalkable = tile => !STRUCTURES.has(tile.kind) && !TREES.has(tile.kind) && !['water', 'ford', 'lava'].includes(tile.kind);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Every tile of a place for a seed. */
function grid(place, seed) {
  const [W, H] = place.size, tiles = new Array(W * H);
  for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) tiles[v * W + u] = F.islesUndergroundCavesTileV1(place, u, v, seed);
  return tiles;
}
/** Flood fill from the spawn by the 1 m rule over walkable tiles; `pass` may narrow the walkable set further. */
function flood(place, tiles, pass = walkable) {
  const [W, H] = place.size, seen = new Uint8Array(W * H), start = place.spawn[1] * W + place.spawn[0];
  if (!pass(tiles[start])) return seen;
  seen[start] = 1;
  const queue = [start];
  while (queue.length) {
    const i = queue.pop(), u = i % W, v = (i - u) / W, h = tiles[i].height;
    for (const [du, dv] of N4) {
      const x = u + du, y = v + dv, j = y * W + x;
      if (x < 0 || y < 0 || x >= W || y >= H || seen[j] || !pass(tiles[j]) || Math.abs(tiles[j].height - h) > STEP) continue;
      seen[j] = 1;
      queue.push(j);
    }
  }
  return seen;
}

test('caves and lava tunnels: valid data (islands, zones, sizes, rooms, tunnels)', () => {
  assert.equal(caves.places.length, 3);
  assert.deepEqual(caves.places.map(place => place.id), ['ember-lava-tubes', 'verdant-caves', 'redmesa-underground']);
  const zones = new Map(source.islands.flatMap(island => island.zones.map(zone => [zone.id, island.id])));
  assert.equal(new Set(caves.places.map(place => place.id)).size, caves.places.length, 'des clés uniques');
  for (const place of caves.places) {
    assert.ok(['cave', 'lava'].includes(place.kind), place.id);
    assert.ok(place.label.length > 3);
    assert.ok(source.islands.some(island => island.id === place.island), place.id + ' : île ' + place.island);
    assert.equal(zones.get(place.zone), place.island, place.id + ' : la zone ' + place.zone + ' est sur son île');
    assert.ok(place.size[0] <= 400 && place.size[1] <= 400 && place.size.every(n => Number.isInteger(n) && n > 0));
    assert.ok(place.spawn[0] >= 0 && place.spawn[1] >= 0 && place.spawn[0] < place.size[0] && place.spawn[1] < place.size[1]);
    assert.ok(place.entrances.length >= 1);
    for (const entrance of place.entrances) assert.equal(zones.get(entrance.zone), place.island, place.id + ' : entrée sur son île (' + entrance.zone + ')');
    const ids = place.layout.rooms.map(room => room.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const tunnel of place.layout.tunnels) assert.ok(ids.includes(tunnel.from) && ids.includes(tunnel.to), place.id + ' : ' + tunnel.from + ' → ' + tunnel.to);
    assert.ok(place.layout.rooms.filter(room => room.big).length >= 3, place.id + ' : au moins trois grandes salles');
  }
  assert.deepEqual(caves.places.map(place => [place.kind, place.island, place.zone]), [['lava', 'ember', '3.1'], ['cave', 'verdant', '9.8'], ['cave', 'redmesa', '1S.6']]);
  assert.deepEqual(caves.places[0].entrances.map(entrance => entrance.zone), ['3.2', '3.1'], 'Ember : Sulfur Springs, puis le flanc du volcan');
});

for (const place of caves.places) {
  test(`${place.id}: every walkable tile joins the spawn by steps of 1 m at most, for several seeds; high rock all around`, () => {
    for (const seed of [source.seed, 7, 99991]) {
      const tiles = grid(place, seed), seen = flood(place, tiles), [W, H] = place.size;
      assert.ok(walkable(tiles[place.spawn[1] * W + place.spawn[0]]), 'le spawn est marchable');
      let total = 0, lost = null;
      for (let i = 0; i < tiles.length; i++) if (walkable(tiles[i])) { total++; if (!seen[i] && !lost) lost = [i % W, Math.floor(i / W), tiles[i]]; }
      assert.equal(lost, null, `seed ${seed} : tuile isolée ${JSON.stringify(lost)}`);
      assert.ok(total > 5000, 'un vrai réseau de galeries : ' + total);
      // The edge of the place is solid rock, and floors stay well under the rock of the band.
      for (let u = 0; u < W; u++) assert.ok(tiles[u] === null && tiles[(H - 1) * W + u] === null);
      for (let v = 0; v < H; v++) assert.ok(tiles[v * W] === null && tiles[v * W + W - 1] === null);
      for (const tile of tiles) if (tile) assert.ok(tile.height < F.ISLES_UNDERGROUND_ROCK_V1.height - 10 && tile.base === tile.height);
    }
  });

  test(`${place.id}: a way from the spawn to every great room without crossing lava; relief, ledges to climb`, () => {
    const tiles = grid(place, source.seed), [W] = place.size;
    const noLava = tile => walkable(tile) && tile.kind !== 'lava';
    const seen = flood(place, tiles, noLava);
    for (const room of place.layout.rooms.filter(item => item.big)) {
      let reached = false;
      for (let dv = -4; dv <= 4 && !reached; dv++) for (let du = -4; du <= 4 && !reached; du++) {
        const u = Math.floor(room.at[0]) + du, v = Math.floor(room.at[1]) + dv;
        reached = seen[v * W + u] === 1;
      }
      assert.ok(reached, room.label + ' atteinte sans lave');
    }
    // Relief: many floor heights, by steps; ledges whose face is a climb (more than a step, within the climb).
    const heights = new Set(), floors = tiles.filter(walkable);
    for (const tile of floors) heights.add(tile.height);
    assert.ok(heights.size >= 12, 'des paliers : ' + heights.size);
    const span = Math.max(...heights) - Math.min(...heights);
    assert.ok(span >= 12, 'de la verticalité : ' + span + ' m');
    let cliffs = 0;
    for (let i = 0; i < tiles.length; i++) {
      if (!walkable(tiles[i])) continue;
      const u = i % W, j = i + 1, k = i + W;
      for (const n of [u + 1 < W ? j : -1, k < tiles.length ? k : -1]) {
        if (n < 0 || !walkable(tiles[n])) continue;
        const drop = Math.abs(tiles[n].height - tiles[i].height);
        if (drop >= 4 && drop <= tuning.movement.climbMaxHeight) cliffs++;
      }
    }
    assert.ok(cliffs >= 10, 'des corniches à escalader : ' + cliffs);
  });
}

test('what each place holds: lava rivers and bridges at Ember, a river and fords at Verdant, timbers and crates at Redmesa', () => {
  const kinds = place => { const count = {}; for (const tile of grid(place, source.seed)) if (tile) count[tile.kind] = (count[tile.kind] ?? 0) + 1; return count; };
  const [ember, verdant, redmesa] = caves.places.map(kinds);
  assert.ok(ember.lava > 1000 && ember.wall > 10 && ember.road > 1000 && ember.pillar > 0, JSON.stringify(ember));
  assert.ok(verdant.water > 300 && verdant.ford > 10 && verdant.pillar >= 12 && verdant.ruin > 12, JSON.stringify(verdant));
  assert.ok(redmesa.pillar > 40 && redmesa.crate > 5 && redmesa.rail > 100 && redmesa.water > 10, JSON.stringify(redmesa));
  // Water lies at the level of the swimming rule, fords at the wading depth; lava is sunk under its banks.
  for (const place of caves.places) for (const tile of grid(place, source.seed)) {
    if (tile?.kind === 'water') assert.equal(tile.height, F.ISLES_CAVE_TUNING_V1.waterHeight);
    if (tile?.kind === 'ford') assert.equal(tile.height, F.ISLES_CAVE_TUNING_V1.fordHeight);
  }
});

test('in the world: the spawn is the tile of the generator, each entrance falls on walkable ground of the surface', () => {
  const world = F.createArchipelagoWorldV1(source, 64, living, places), TILE = world.map.tileMeters;
  const zoneAt = id => { const site = world.sites.find(item => item.id === id); return site ? {x: site.x, z: site.z} : null; };
  const entrances = F.islesUndergroundEntrancesV1(world.underground, zoneAt);
  assert.equal(entrances.length, caves.places.reduce((sum, place) => sum + place.entrances.length, 0), 'chaque zone d’entrée existe');
  for (const entrance of entrances) {
    const tx = Math.floor(entrance.x / TILE), tz = Math.floor(entrance.z / TILE), tile = world.tileAt(tx, tz);
    assert.ok(tz < world.surfaceDepth, entrance.label + ' : en surface');
    assert.ok(surfaceWalkable(tile), entrance.label + ' : ' + JSON.stringify(tile));
    for (const [dx, dz] of N4) assert.ok(Math.abs(world.tileAt(tx + dx, tz + dz).height - tile.height) <= STEP, entrance.label + ' : sol plat autour');
    assert.equal(world.placeAt(entrance.x, entrance.z)?.underground ?? null, null);
  }
  caves.places.forEach((place, index) => {
    const origin = F.islesUndergroundOriginV1(world.underground, index), spawn = F.islesUndergroundSpawnV1(world.underground, place.id, TILE);
    assert.deepEqual(world.tileAt(origin.tx + place.spawn[0], origin.tz + place.spawn[1]), F.islesUndergroundCavesTileV1(place, place.spawn[0], place.spawn[1], source.seed));
    const at = world.placeAt(spawn.x, spawn.z);
    assert.deepEqual([at.underground, at.islandId], [place.id, place.island]);
  });
});

test('deterministic and pure: the same seed gives the same tiles, another seed moves outlines but not the plan', () => {
  for (const place of caves.places) {
    const a = grid(place, source.seed), b = grid(place, source.seed), c = grid(place, source.seed + 1);
    assert.deepEqual(a, b);
    assert.notDeepEqual(a, c);
    assert.ok(walkable(c[place.spawn[1] * place.size[0] + place.spawn[0]]));
  }
  assert.equal(F.islesUndergroundCavesTileV1(caves.places[0], -1, 5, 1), null);
  assert.equal(F.islesUndergroundCavesTileV1(caves.places[0], 400, 5, 1), null);
});
