import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export { solveTrophySpineV270 } from './systems/huntRitualPresentationV270.ts';",
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'ts' },
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const { solveTrophySpineV270 } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const floorY = 621, length = 40.92, segmentLength = length / 8;
function chain(anchorY, elapsed = 0, facing = 1, rotation = -.14, reducedMotion = false, floor = floorY) {
  return solveTrophySpineV270({ anchor: { x: 350, y: anchorY }, length, elapsed,
    progress: 1, facing, rotation: facing * rotation, reducedMotion, floorY: floor });
}
function geometry(result, anchorY) {
  assert.ok(result);
  assert.deepEqual(result.root, { x: 350, y: anchorY });
  const points = [...result.joints, result.tip];
  for (let i = 0; i < result.joints.length; i++) {
    assert.ok(Math.abs(distance(points[i], points[i + 1]) - segmentLength) < 1e-9, 'segment length remains unchanged');
    assert.ok(points[i].y <= floorY + 1e-9, 'joint remains above the real floor');
  }
  assert.ok(result.tip.y <= floorY + 1e-9, 'distal endpoint stays above the real floor');
}

test('floor approach and first contact are continuous across epsilon on both sides', () => {
  for (const facing of [-1, 1]) for (const rotation of [-.62, -.14, 0, .35, .70]) {
    const boundaries = [floorY - segmentLength * 2, floorY - segmentLength,
      floorY - Math.cos(rotation) * segmentLength,
      floorY - Math.cos(.18) * segmentLength];
    for (const boundary of boundaries) {
      const a = chain(boundary - 1e-6, 0, facing, rotation, true);
      const b = chain(boundary + 1e-6, 0, facing, rotation, true);
      geometry(a, boundary - 1e-6); geometry(b, boundary + 1e-6);
      for (let i = 0; i < a.joints.length; i++) {
        assert.ok(distance(a.joints[i], b.joints[i]) < 1e-4,
          `${facing}/${rotation}/${boundary}: joint ${i} jumps at approach/contact`);
        assert.ok(Math.abs(a.joints[i].angle - b.joints[i].angle) < 1e-4, 'joint angle remains continuous');
      }
      assert.ok(distance(a.tip, b.tip) < 1e-4, 'tip remains continuous at contact');
    }
  }
});

test('resting distal joints do not flip when the temporal sway or wrist rotation crosses zero', () => {
  for (const facing of [-1, 1]) for (const anchorY of [590, 600, 610, 618, 621]) {
    let previous;
    for (let step = 0; step <= 1920; step++) {
      const elapsed = step / 240, rotation = Math.sin(elapsed * 1.7) * .24;
      const current = chain(anchorY, elapsed, facing, rotation);
      geometry(current, anchorY);
      if (previous) {
        for (let i = 0; i < current.joints.length; i++)
          assert.ok(distance(previous.joints[i], current.joints[i]) < .2,
            `${facing}/${anchorY}/${elapsed}: time-varying sway moved joint ${i} discontinuously`);
        assert.ok(distance(previous.tip, current.tip) < .2, 'resting tip follows the continuous input');
      }
      previous = current;
    }
  }
});

test('floor bending preserves facing reflection, reduced motion and the unchanged free chain', () => {
  for (const anchorY of [590, 600, 618, 621]) for (const elapsed of [0, .7, 2.4]) {
    const right = chain(anchorY, elapsed, 1), left = chain(anchorY, elapsed, -1);
    for (let i = 0; i < right.joints.length; i++) {
      assert.ok(Math.abs(right.joints[i].x + left.joints[i].x - 700) < 1e-9);
      assert.ok(Math.abs(right.joints[i].y - left.joints[i].y) < 1e-9);
    }
    assert.deepEqual(chain(anchorY, 0, 1, -.14, true), chain(anchorY, 23, 1, -.14, true),
      'reduced-motion chain has no independent idle clock');
    const highFloor = chain(anchorY, elapsed, 1, -.14, false, 1000);
    const absentFloor = solveTrophySpineV270({ anchor: { x: 350, y: anchorY }, length, elapsed,
      progress: 1, facing: 1, rotation: -.14, reducedMotion: false });
    assert.deepEqual(highFloor, absentFloor, 'a distant floor does not change the V270 free chain');
  }
});
