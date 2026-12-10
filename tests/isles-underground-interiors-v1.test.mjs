import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesUndergroundV1";
export * from "./app/game/isles/islesUndergroundInteriorsV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export {isWalkableV1} from "./app/game/isles/islesMapV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const interiors = JSON.parse(await readFile('app/game/data/islesUndergroundInteriorsV1.json', 'utf8'));
const places = {list: interiors.places, slotTiles: 400, perRow: 12, generators: {interior: F.islesUndergroundInteriorsTileV1}};
const world = F.createArchipelagoWorldV1(source, 64, living, places), TILE = world.map.tileMeters;

/** Kinds no one walks on (islesMapV1.ts, isWalkableV1 for a streamed world), plus water. */
const BLOCKING = new Set(['crate', 'wall', 'roof', 'pillar', 'ruin', 'building', 'tree', 'pine', 'palm', 'cactus', 'deadtree', 'water']);
const walkable = tile => tile !== null && !BLOCKING.has(tile.kind);
const STEP = 1;
const EXPECTED = {'blackrock-prison': 'B.1', 'halcyon-lodge': '14.2', 'hale-penthouse': '4.1', 'halcyon-manor': '8.1'};

/** The tiles of a place by its generator, and the walkable ones reached from the spawn (4 neighbours, steps of 1 m). */
function survey(place, seed = source.seed) {
  const [w, h] = place.size, tiles = [];
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) tiles.push(F.islesUndergroundInteriorsTileV1(place, u, v, seed));
  const at = (u, v) => (u < 0 || v < 0 || u >= w || v >= h) ? null : tiles[v * w + u];
  const seen = new Set([place.spawn[1] * w + place.spawn[0]]), queue = [place.spawn];
  while (queue.length) {
    const [u, v] = queue.pop(), here = at(u, v);
    for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nu = u + du, nv = v + dv, next = at(nu, nv), key = nv * w + nu;
      if (!walkable(next) || seen.has(key) || Math.abs(next.height - here.height) > STEP) continue;
      seen.add(key); queue.push([nu, nv]);
    }
  }
  return {tiles, at, seen, w, h};
}

test('interiors: the four places, valid data (islands, zones, sizes) and the people of their zone', () => {
  assert.deepEqual(Object.fromEntries(interiors.places.map(place => [place.id, place.zone])), EXPECTED);
  for (const place of interiors.places) {
    assert.equal(place.kind, 'interior');
    assert.ok(place.size[0] <= 400 && place.size[1] <= 400, place.id + ' : taille');
    assert.ok(living.people.islands[place.island]?.zones?.[place.zone], place.id + ' : zone de peuplement ' + place.island + ' / ' + place.zone);
    assert.ok(world.sites.some(site => site.id === place.zone), place.id + ' : zone sur la carte');
    assert.ok(place.entrances.length >= 1 && place.entrances.every(entrance => world.sites.some(site => site.id === entrance.zone)));
    for (const op of place.layout.ops) {
      const [u0, v0, u1, v1] = op.r;
      assert.ok(u0 >= 1 && v0 >= 1 && u1 <= place.size[0] - 2 && v1 <= place.size[1] - 2 && u0 <= u1 && v0 <= v1, place.id + ' : ' + op.n + ' dans le lieu, murs autour');
    }
    // Inside the place: its island and zone; the people follow the tables of that zone.
    const spawn = F.islesUndergroundSpawnV1(world.underground, place.id, TILE), here = world.placeAt(spawn.x, spawn.z);
    assert.deepEqual([here.islandId, here.underground, here.zone.split(' ')[0]], [place.island, place.id, place.zone]);
  }
});

test('interiors: spawn walkable, every walkable tile reached from it with steps of at most 1 m, full walls around', () => {
  for (const place of interiors.places) {
    const {tiles, at, seen, w, h} = survey(place);
    assert.ok(walkable(at(...place.spawn)), place.id + ' : spawn marchable');
    const walkableCount = tiles.filter(walkable).length;
    assert.equal(seen.size, walkableCount, place.id + ' : toutes les tuiles marchables reliées au spawn');
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
      if (!walkable(at(u, v))) continue;
      for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]])
        assert.ok(at(u + du, v + dv) !== null, place.id + ' : roche contre une tuile marchable en ' + [u, v]);
    }
    // In the world: the spawn tile is the generator's, and the place is closed by walls in the band.
    const origin = F.islesUndergroundOriginV1(world.underground, interiors.places.indexOf(place));
    assert.deepEqual(world.tileAt(origin.tx + place.spawn[0], origin.tz + place.spawn[1]), at(...place.spawn));
  }
});

test('interiors: two levels (or three) where the plan announces them, reached by stairs', () => {
  const levels = {'blackrock-prison': [0, 4], 'halcyon-lodge': [0, 4], 'hale-penthouse': [0], 'halcyon-manor': [-4, 0, 4]};
  for (const place of interiors.places) {
    assert.deepEqual(place.layout.levels, levels[place.id]);
    const {tiles, seen} = survey(place);
    for (const level of place.layout.levels) {
      const count = [...seen].filter(key => tiles[key].height === level).length;
      assert.ok(count >= 40, place.id + ' : niveau ' + level + ' m atteint depuis le spawn (' + count + ' tuiles)');
    }
  }
  // The trophy room of the manor is the lower landing; the inner watchtower of the prison stands at 6 m.
  const manor = survey(interiors.places.find(place => place.id === 'halcyon-manor'));
  assert.equal(manor.at(69, 62).height, -4);
  const prison = survey(interiors.places.find(place => place.id === 'blackrock-prison'));
  assert.equal(prison.at(60, 43).height, 6);
  assert.ok(prison.seen.has(43 * prison.w + 60), 'le mirador est atteint par son échelle');
});

test('interiors: each entrance on the surface falls on a walkable tile (not a building, not the water)', () => {
  const zoneAt = id => { const site = world.sites.find(item => item.id === id); return site ? {x: site.x, z: site.z} : null; };
  const entrances = F.islesUndergroundEntrancesV1(world.underground, zoneAt);
  assert.equal(entrances.length, interiors.places.reduce((sum, place) => sum + place.entrances.length, 0));
  for (const entrance of entrances) {
    const tile = world.tileAt(Math.floor(entrance.x / TILE), Math.floor(entrance.z / TILE));
    assert.ok(walkable(tile) && tile.kind !== 'ford', entrance.place.id + ' : ' + entrance.label + ' sur ' + tile.kind);
    assert.ok(F.isWalkableV1(world.map, Math.floor(entrance.x / TILE), Math.floor(entrance.z / TILE)));
  }
});

test('interiors: deterministic and pure (same tiles for the same place, whatever the seed or a copy of the data)', () => {
  for (const place of interiors.places) {
    const copy = JSON.parse(JSON.stringify(place));
    const a = survey(place, 1).tiles, b = survey(copy, 987654).tiles;
    assert.deepEqual(a, b, place.id);
  }
  assert.equal(F.islesUndergroundInteriorsTileV1(interiors.places[0], -1, 0, 0), null);
  assert.equal(F.islesUndergroundInteriorsTileV1(interiors.places[0], 0, 0, 0), null, 'le coin : la roche');
});
