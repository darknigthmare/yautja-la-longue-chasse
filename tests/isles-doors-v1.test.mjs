import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesDoorsV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesMapV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const RULES = JSON.parse(await readFile('app/game/data/islesTerrainLookV1.json', 'utf8')).doors;
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const WALL_HEIGHT = 6, PAVEMENT = 1, ASPHALT = 3;

/** A small world drawn in text: `#` wall, `.` pavement, `=` carriageway, `,` grass, `~` water. */
function plan(rows) {
  const tiles = {'#': {kind: 'building', height: WALL_HEIGHT, base: WALL_HEIGHT}, '.': {kind: 'road', height: 0, base: 0, mark: PAVEMENT},
    '=': {kind: 'road', height: 0, base: 0, mark: ASPHALT}, ',': {kind: 'grass', height: 0, base: 0}, '~': {kind: 'water', height: -1, base: -1}};
  const sample = (x, z) => tiles[rows[z]?.[x] ?? '~'];
  const doors = [];
  rows.forEach((row, z) => [...row].forEach((_, x) => { for (const [dx, dz] of A.islesDoorSidesV1(RULES, sample, x, z)) doors.push({x, z, dx, dz}); }));
  return doors;
}

test('the data: a door is narrower than a tile, lower than the least wall that takes it, and coloured in hex', () => {
  assert.ok(RULES.width < 2 && RULES.height < RULES.minWall);
  assert.ok(RULES.every >= 3 && RULES.reach > RULES.every);
  assert.ok(RULES.colors.length > 1);
  for (const color of [...RULES.colors, RULES.frameColor]) assert.match(color, /^#[0-9a-f]{6}$/);
});

test('a house between a pavement and a carriageway: one door, in the middle of the wall on the pavement, none on the road', () => {
  const doors = plan([
    '.........',
    '..#####..',
    '..#####..',
    '=========']);
  const north = doors.filter(d => d.dz === -1);
  assert.deepEqual(north, [{x: 4, z: 1, dx: 0, dz: -1}]);
  assert.equal(doors.filter(d => d.dz === 1).length, 0, 'aucune porte sur la chaussée');
  assert.equal(doors.filter(d => d.dx).length, 2, 'une porte par pignon sur le trottoir');
});

test('a long facade: doors spread evenly, about one per stretch of `every` tiles', () => {
  const wide = RULES.every * 3;
  const doors = plan(['.'.repeat(wide + 2), '.' + '#'.repeat(wide) + '.', '='.repeat(wide + 2)]).filter(d => d.dz === -1);
  assert.equal(doors.length, 3);
  const xs = doors.map(d => d.x), gaps = [xs[1] - xs[0], xs[2] - xs[1]];
  assert.deepEqual(gaps, [RULES.every, RULES.every]);
});

test('a cabin in a meadow opens to the south only; a low wall or a wall over water takes no door', () => {
  const doors = plan([
    ',,,,,,,',
    ',,###,,',
    ',,###,,',
    ',,,,,,,']);
  assert.deepEqual(doors, [{x: 3, z: 2, dx: 0, dz: 1}]);
  assert.equal(plan(['~~~~~', '~###~', '~~~~~']).length, 0);
});

test('in the streamed world: every door stands on walkable ground off the carriageway, and Calder, a town and a school have doors', async () => {
  const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
  const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
  const world = A.createArchipelagoWorldV1(source, 900, living), HALF = 60;
  for (const id of ['4.3', '2.4', '2.5']) {
    const site = world.sites.find(item => item.id === id), [cx, cz] = A.tileAtV1(world.map, site.x, site.z);
    let doors = 0;
    for (let z = cz - HALF; z <= cz + HALF; z++) for (let x = cx - HALF; x <= cx + HALF; x++) for (const [dx, dz] of A.islesDoorSidesV1(RULES, world.tileAt, x, z)) {
      const out = world.tileAt(x + dx, z + dz);
      assert.ok(SIDES.some(([sx, sz]) => sx === dx && sz === dz));
      assert.ok(out.kind === 'road' ? ![2, 3, 4].includes(out.mark ?? 0) : ['grass', 'sand', 'mud', 'snow', 'savanna'].includes(out.kind), id + ' : porte sur ' + out.kind + ' marque ' + out.mark);
      doors++;
    }
    assert.ok(doors >= 4, id + ' : ' + doors + ' portes');
  }
});
