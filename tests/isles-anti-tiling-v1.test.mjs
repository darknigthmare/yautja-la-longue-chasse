/** Story ISLES-LOT-AA — the Isles: settings and pure helpers of the ground anti-tiling (islesAntiTilingV1). Deterministic. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesAntiTilingV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const raw = JSON.parse(await readFile('app/game/data/islesAntiTilingV1.json', 'utf8'));
const clone = () => structuredClone(raw);

test('the project settings are valid, high by default, with five detail finishes', () => {
  const s = A.parseIslesAntiTilingV1(raw);
  assert.equal(s.quality, 'high');
  assert.deepEqual([...A.ISLES_ANTI_TILING_FINISHES_V1], ['grass', 'road', 'rock', 'sand', 'mud']);
  assert.deepEqual(A.ISLES_ANTI_TILING_FINISHES_V1.map(f => s.detail.finishes[f].code), [1, 2, 6, 7, 8]);
  assert.ok(A.islesAntiTilingFetchesV1(s, 'off') < A.islesAntiTilingFetchesV1(s, 'low'));
  assert.ok(A.islesAntiTilingFetchesV1(s, 'low') <= A.islesAntiTilingFetchesV1(s, 'high'));
});

test('faulty settings are refused with the field name', () => {
  const bad = clone(); bad.quality = 'ultra';
  assert.throws(() => A.parseIslesAntiTilingV1(bad), /quality/);
  const far = clone(); far.distance.far = far.distance.near;
  assert.throws(() => A.parseIslesAntiTilingV1(far), /distance\.far/);
  const mean = clone(); mean.detail.finishes.sand.mean = [0, 0.5, 0.5];
  assert.throws(() => A.parseIslesAntiTilingV1(mean), /sand\.mean/);
  const code = clone(); code.levels.low.code = 2;
  assert.throws(() => A.parseIslesAntiTilingV1(code), /levels\.low/);
});

test('a valid override wins, anything else falls back to the configured level', () => {
  const s = A.parseIslesAntiTilingV1(raw);
  assert.equal(A.islesAntiTilingLevelV1(s, 'off'), 'off');
  assert.equal(A.islesAntiTilingLevelV1(s, 'nope'), 'high');
  assert.equal(A.islesAntiTilingLevelV1(s), 'high');
});

test('finish codes map to their shader slot; buildings have none', () => {
  const s = A.parseIslesAntiTilingV1(raw);
  assert.equal(A.islesAntiTilingSlotV1(s, 1), 0); assert.equal(A.islesAntiTilingSlotV1(s, 6), 2); assert.equal(A.islesAntiTilingSlotV1(s, 8), 4);
  assert.equal(A.islesAntiTilingSlotV1(s, 4), -1);
});

test('uniform values follow the level and the loaded textures', () => {
  const s = A.parseIslesAntiTilingV1(raw);
  const off = A.islesAntiTilingUniformValuesV1(s, 'off'), high = A.islesAntiTilingUniformValuesV1(s, 'high', [true, false, true, false, false]);
  assert.equal(off.main[0], 0); assert.equal(high.main[0], 2);
  assert.deepEqual(high.detail.map(d => d[2]), [1, 0, 1, 0, 0]);
  assert.equal(high.detail[3][0], s.detail.finishes.sand.meters);
  assert.equal(high.grit, 0.19, 'the grit keeps the scale of the old fetch');
});

test('hex grid: three vertices, weights non-negative and summing to one, continuous across the plane', () => {
  for (let i = 0; i < 400; i++) {
    const x = (i * 0.0731) % 5 - 2.5, y = (i * 0.1173) % 5 - 2.5;
    const {weights, vertices} = A.islesHexGridV1(x, y);
    assert.equal(vertices.length, 3);
    assert.ok(weights.every(w => w >= -1e-9 && w <= 1 + 1e-9));
    assert.ok(Math.abs(weights[0] + weights[1] + weights[2] - 1) < 1e-9);
  }
  // Moving a hair across a triangle edge: the vertex that changes has (almost) no weight on either side.
  const weightOf = (p, v) => { const g = A.islesHexGridV1(...p); const k = g.vertices.findIndex(u => u[0] === v[0] && u[1] === v[1]); return k < 0 ? 0 : g.weights[k]; };
  for (let i = 0; i < 200; i++) {
    const p = [(i * 0.0377) % 3, (i * 0.0619) % 3], q = [p[0] + 1e-7, p[1] + 1e-7];
    for (const v of [...A.islesHexGridV1(...p).vertices, ...A.islesHexGridV1(...q).vertices]) assert.ok(Math.abs(weightOf(p, v) - weightOf(q, v)) < 1e-4);
  }
});

test('the sharpened blend stays normalised and favours the nearest vertex', () => {
  const w = A.islesHexBlendV1([0.6, 0.3, 0.1], 5);
  assert.ok(Math.abs(w[0] + w[1] + w[2] - 1) < 1e-12); assert.ok(w[0] > 0.6);
  assert.deepEqual(A.islesHexBlendV1([0, 0, 0], 5), [1 / 3, 1 / 3, 1 / 3]);
});

test('the shader text declares the uniforms the surface binds, and the off path is the old fetch', () => {
  for (const name of ['uIslesAT', 'uIslesATMacro', 'uIslesATDist', 'uIslesATGrit', 'uIslesATDetail[5]', 'uIslesATMean[5]', 'uIslesATDetailTex', 'islesViewDistance'])
    assert.ok(A.ISLES_ANTI_TILING_GLSL_V1.includes(name), name);
  assert.match(A.ISLES_ANTI_TILING_GLSL_V1, /if \(uIslesAT\.x < 0\.5\) return texture\(tex, uv\);/);
});
