import assert from 'node:assert/strict';
import test from 'node:test';
import { build, stop } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..'), temporary = await mkdtemp(join(tmpdir(), 'canopy-compact-test-'));
const output = join(temporary, 'rig.cjs');
await build({ absWorkingDir: root, entryPoints: ['app/game/canopyCompactRigV263.ts'], bundle: true,
  platform: 'node', format: 'cjs', minify: true, outfile: output, logLevel: 'silent' }); stop();
const rig = createRequire(import.meta.url)(output), near = (a, b, epsilon = 1e-7) => assert.ok(Math.abs(a - b) <= epsilon, `${a} != ${b}`);
try {
  await test('V263 native arm geometry has no global scale reduction', () => {
    assert.equal(rig.CANOPY_COMPACT_RIG_V263.worldWidth, 220);
    for (let step = 0; step <= 100; step++) for (let arm = 0; arm < 2; arm++) {
      const m = rig.canopyCompactArmV263(arm, step / 100);
      near(Math.hypot(m.a, m.b), 1); near(Math.hypot(m.c, m.d), 1); near(m.a * m.d - m.b * m.c, 1);
      assert.ok(Object.values(m).every(Number.isFinite));
    }
  });
  await test('V263 wing joints retain every native radial rib length through the complete fold', () => {
    const hinges = [{ x: 408, y: 246 }, { x: 960, y: 337 }]; let triangles = 0;
    for (let step = 0; step <= 100; step++) for (let wing = 0; wing < 2; wing++) {
      const h = rig.canopyCompactTransformV263(rig.canopyCompactArmV263(wing, step / 100), hinges[wing]);
      for (const t of rig.canopyCompactWingMeshV263(wing, step / 100)) {
        triangles++;
        for (let p = 0; p < 3; p++) { const a = t.source[p], b = t.target[p];
          assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y));
          near(Math.hypot(a.x - hinges[wing].x, a.y - hinges[wing].y), Math.hypot(b.x - h.x, b.y - h.y)); }
        const [a, b, c] = t.target; assert.ok((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0);
      }
    }
    assert.equal(triangles, 2828);
  });
  await test('V263 suspension folds retain their two half-lengths and seat endpoints', () => {
    for (let step = 0; step <= 100; step++) for (let strap = 0; strap < 2; strap++) {
      const p = rig.canopyCompactStrapV263(strap, step / 100);
      near(p.excess, 0); near(Math.hypot(p.start.x - p.middle.x, p.start.y - p.middle.y), p.length / 2);
      near(Math.hypot(p.to.x - p.middle.x, p.to.y - p.middle.y), p.length / 2);
      const actual = rig.canopyCompactTransformV263(p.matrices[1], p.to); near(actual.x, p.to.x); near(actual.y, p.to.y);
      for (const m of p.matrices) { near(m.a * m.d - m.b * m.c, 1); assert.ok(Object.values(m).every(Number.isFinite)); }
    }
  });
  await test('V263 readiness is atomic and invalid progress remains finite', () => {
    const valid = { complete: true, naturalWidth: 1536, naturalHeight: 1024 };
    assert.equal(rig.canopyCompactSourcesReadyV263(valid, valid), true);
    for (const invalid of [null, { ...valid, complete: false }, { ...valid, naturalWidth: 768 }, { ...valid, naturalHeight: 1023 }]) {
      assert.equal(rig.canopyCompactSourcesReadyV263(valid, invalid), false);
      assert.equal(rig.canopyCompactSourcesReadyV263(invalid, valid), false);
    }
    for (const p of [NaN, Infinity, -Infinity, -1, 2]) for (let arm = 0; arm < 2; arm++)
      assert.ok(Object.values(rig.canopyCompactArmV263(arm, p)).every(Number.isFinite));
  });
} finally { await rm(temporary, { recursive: true, force: true }); }
