// The Isles V1 · drawn ground (owner's request of 12 December 2026: less cubic, more natural terrain).
// app/game/isles/islesTerrainSurfaceV1.ts and its tuning app/game/data/islesTerrainLookV1.json: rendering only.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const load = async file => {
  const bundled = await build({stdin: {contents: 'export * from "./' + file + '";', resolveDir: process.cwd(), loader: 'ts'},
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
  return import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
};
const S = await load('app/game/isles/islesTerrainSurfaceV1');
const look = JSON.parse(await readFile(new URL('../app/game/data/islesTerrainLookV1.json', import.meta.url), 'utf8'));

const CLIFF = look.cliffMeters, TERRACE = 3;
/** A grid of cells from rows of [kind, top]; anything outside is a hard sea bed. */
const grid = rows => (ix, iz) => {
  const cell = rows[iz]?.[ix];
  return cell ? {kind: cell[0], top: cell[1], soft: S.isOpenGroundV1(cell[0], true)} : {kind: 'water', top: -1.2, soft: false};
};
const field = (width, depth, at) => Array.from({length: depth}, (_, z) => Array.from({length: width}, (_, x) => at(x, z)));

test('flat open ground of one kind stays flat and is drawn as one quad', () => {
  const surface = S.createIslesSurfaceV1(grid(field(5, 5, () => ['grass', 6])), CLIFF);
  assert.deepEqual(surface.lattice(2, 2), Array(9).fill(6));
  assert.equal(surface.flat(2, 2), true);
  assert.equal(surface.heightAt(2.3, 2.9), 6);
});

test('a terrace step becomes a slope: no drop between neighbours, and the drawn ground stays near the rule height', () => {
  const surface = S.createIslesSurfaceV1(grid(field(12, 5, x => ['grass', x < 6 ? 0 : TERRACE])), CLIFF);
  for (let x = 1; x < 11; x++) {
    const here = surface.lattice(x, 2), next = surface.lattice(x + 1, 2);
    // The three points of the shared edge agree on both sides: the mesh has no crack and no sheer face there.
    for (const j of [0, 1, 2]) assert.ok(Math.abs(here[j * 3 + 2] - next[j * 3]) < 1e-9, `edge ${x}/${x + 1} row ${j}`);
    assert.ok(Math.abs(surface.centre(x, 2) - (x < 6 ? 0 : TERRACE)) <= TERRACE / 4 + 1e-9, 'centre within a quarter of the step');
  }
  // The slope rises steadily from the low terrace to the high one.
  let previous = -Infinity;
  for (let u = 3; u <= 9; u += 0.25) { const h = surface.heightAt(u, 2.5); assert.ok(h >= previous - 1e-9, `rising at ${u}`); previous = h; }
  assert.equal(surface.heightAt(3.5, 2.5), 0);
  assert.equal(surface.heightAt(8.5, 2.5), TERRACE);
});

test('a drop higher than the cliff threshold and a built tile keep a sheer face', () => {
  const cliff = S.createIslesSurfaceV1(grid(field(8, 3, x => ['grass', x < 4 ? 0 : CLIFF + 2])), CLIFF);
  assert.deepEqual(cliff.lattice(3, 1), Array(9).fill(0));
  assert.deepEqual(cliff.lattice(4, 1), Array(9).fill(CLIFF + 2));
  assert.equal(cliff.joined(3, 1, 4, 1), false);
  const built = S.createIslesSurfaceV1(grid(field(8, 3, x => x === 4 ? ['building', 5] : ['road', 0])), CLIFF);
  assert.deepEqual(built.lattice(4, 1), Array(9).fill(5));
  assert.deepEqual(built.lattice(3, 1), Array(9).fill(0), 'the street next to a building stays level');
});

test('the height read at a point is the height of the eight drawn triangles', () => {
  const lattice = [0, 1, 2, 1, 2, 3, 2, 3, 5];
  assert.equal(S.islesLatticeHeightV1(lattice, 0.5, 0.5), 2);
  assert.equal(S.islesLatticeHeightV1(lattice, 0, 0), 0);
  assert.equal(S.islesLatticeHeightV1(lattice, 1, 1), 5);
  assert.equal(S.islesLatticeHeightV1(lattice, 1, 0.5), 3);
  assert.equal(S.islesLatticeHeightV1(lattice, 0.5, 0), 1);
  // Midway between the centre (2) and the far corner (5), on the diagonal shared by the two triangles of the quadrant.
  assert.equal(S.islesLatticeHeightV1(lattice, 0.75, 0.75), 3.5);
});

test('rock slopes only where the caller says it is open ground; walls never do', () => {
  assert.equal(S.isOpenGroundV1('rock', true), true);
  assert.equal(S.isOpenGroundV1('rock', false), false);
  for (const kind of ['building', 'wall', 'roof', 'pillar', 'crate', 'ruin']) assert.equal(S.isOpenGroundV1(kind, true), false, kind);
  for (const kind of ['grass', 'jungle', 'sand', 'snow', 'savanna', 'mud', 'road', 'water', 'ford']) assert.equal(S.isOpenGroundV1(kind), true, kind);
});

test('bare earth appears with the slope, between the two thresholds of the data', () => {
  assert.equal(S.islesBareShareV1(0, look), 0);
  assert.equal(S.islesBareShareV1(look.bareFrom, look), 0);
  assert.equal(S.islesBareShareV1(look.bareTo, look), 1);
  const mid = S.islesBareShareV1((look.bareFrom + look.bareTo) / 2, look);
  assert.ok(mid > 0 && mid < 1);
  assert.equal(S.islesSteepnessV1(1), 0);
  assert.equal(S.islesSteepnessV1(0), 1);
});

test('ground cover is repeatable, gathers in drifts and stays near the share of the data', () => {
  const cover = look.cover.grass[0], tiles = 200;
  let grown = 0;
  for (let z = 0; z < tiles; z++) for (let x = 0; x < tiles; x++) {
    const count = S.islesCoverCountV1(cover, x, z, 2, 20);
    assert.equal(count, S.islesCoverCountV1(cover, x, z, 2, 20));
    if (count) { assert.equal(count, cover.count ?? 1); grown++; }
  }
  const share = grown / (tiles * tiles);
  assert.ok(share > cover.share * 0.4 && share < cover.share * 1.6, `share ${share} around ${cover.share}`);
  // Drifts: some 16 × 16 blocks are far denser than others.
  const block = (bx, bz) => { let n = 0; for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (S.islesCoverCountV1(cover, bx * 16 + x, bz * 16 + z, 2, 20)) n++; return n; };
  const blocks = []; for (let b = 0; b < 12; b++) for (let c = 0; c < 12; c++) blocks.push(block(b, c));
  assert.ok(Math.max(...blocks) >= Math.min(...blocks) + 40, 'dense drifts and clearings');
});

test('the look data names only known shapes and grounds, with colours in hex', () => {
  const shapes = new Set(['tuft', 'fern', 'stone', 'flower', 'shrub']), hex = /^#[0-9a-f]{6}$/;
  for (const [ground, covers] of Object.entries(look.cover)) {
    assert.ok(S.isOpenGroundV1(ground, true), ground);
    for (const cover of covers) {
      assert.ok(shapes.has(cover.shape), cover.shape);
      assert.ok(cover.share > 0 && cover.share <= 0.5 && cover.clump >= 0 && cover.clump <= 1);
      assert.ok(cover.size[0] > 0 && cover.size[1] >= cover.size[0]);
      for (const color of cover.colors) assert.match(color, hex);
    }
  }
  for (const colors of Object.values(look.trees.crowns)) { assert.ok(colors.length >= 2); for (const color of colors) assert.match(color, hex); }
  for (const color of Object.values(look.bare)) assert.match(color, hex);
  assert.ok(look.spriteFacing >= 0 && look.spriteFacing <= 1);
});
