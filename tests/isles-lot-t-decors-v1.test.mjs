/** Story ISLES-LOT-T — the Isles: settings of the overview finish (islesTerrainLookV1 `overview`): ground detail per finish,
 * colours of the built volumes drawn per building, and the grouping of built cells into buildings. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesTerrainSurfaceV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const S = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const look = JSON.parse(await readFile('app/game/data/islesTerrainLookV1.json', 'utf8'));
const HEX = /^#[0-9a-f]{6}$/i;
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

test('the ground details are bounded and cover the open grounds', () => {
  const ground = look.overview.ground;
  assert.deepEqual(Object.keys(ground).sort(), ['grass', 'mud', 'road', 'rock', 'sand']);
  for (const [name, d] of Object.entries(ground)) {
    assert.ok(d.mottle >= 0 && d.mottle <= 0.3, name); assert.ok(d.meters >= 0.5 && d.meters <= 10, name);
    assert.ok(d.stain >= 0 && d.stain <= 0.4, name); assert.ok(d.verge >= 0 && d.verge <= 0.5, name);
  }
  // Paths read: the road carries the strongest verge.
  assert.ok(ground.road.verge >= Math.max(...Object.values(ground).map(d => d.verge)));
  const uniform = S.islesGroundDetailUniformV1(look.overview);
  assert.equal(uniform.length, 9);
  assert.deepEqual(uniform[2], [ground.road.mottle, ground.road.meters, ground.road.stain, ground.road.verge]);
  assert.deepEqual(uniform[4], [0, 1, 0, 0], 'les bâtiments gardent leur finition');
  assert.deepEqual(S.islesGroundDetailUniformV1(undefined)[1], [0, 1, 0, 0]);
});

test('the built palettes: valid colours, facades never read as tiled roofs', () => {
  const built = look.overview.built;
  for (const list of [built.facades, built.flatRoofs, built.roofs]) { assert.ok(list.length >= 4); for (const hex of list) assert.match(hex, HEX); }
  // The overview shader draws tile courses where red > 1.6 × blue: a facade or a flat roof must stay under it.
  for (const hex of [...built.facades, ...built.flatRoofs]) { const [r, , b] = rgb(hex); assert.ok(r <= b * 1.6, hex); }
  assert.ok(built.roofs.some(hex => { const [r, , b] = rgb(hex); return r > b * 1.6; }), 'des toits de tuiles restent');
  assert.ok(built.maxCells >= 256 && built.maxCells <= 16384);
});

test('built cells group into buildings: same kind, same height for a flat one, any height for a pitched roof', () => {
  // Two flat buildings side by side (heights 12 and 18), a pitched roof of two heights, ground around.
  const grid = {
    '0:0': {kind: 'building', top: 12}, '1:0': {kind: 'building', top: 12}, '2:0': {kind: 'building', top: 18}, '3:0': {kind: 'building', top: 18},
    '0:1': {kind: 'building', top: 12}, '5:0': {kind: 'roof', top: 5}, '5:1': {kind: 'roof', top: 6.5}, '6:1': {kind: 'roof', top: 5},
  };
  let calls = 0;
  const groups = S.createIslesBuiltGroupsV1((x, z) => { calls++; return grid[x + ':' + z] ?? null; }, 4096);
  assert.deepEqual(groups(1, 0), [0, 0]); assert.deepEqual(groups(0, 1), [0, 0]);
  assert.deepEqual(groups(3, 0), [2, 0]);
  assert.deepEqual(groups(6, 1), [5, 0]);
  const before = calls; groups(0, 0); assert.equal(calls, before, 'mémorisé');
  // Bounded walk.
  const huge = S.createIslesBuiltGroupsV1((x, z) => Math.abs(x) < 1000 && Math.abs(z) < 1000 ? {kind: 'building', top: 10} : null, 64);
  assert.ok(Array.isArray(huge(0, 0)));
  // The hash is stable and in [0, 1).
  const h = S.islesBuiltHashV1(12, 40);
  assert.equal(h, S.islesBuiltHashV1(12, 40)); assert.ok(h >= 0 && h < 1); assert.notEqual(h, S.islesBuiltHashV1(40, 12));
});
