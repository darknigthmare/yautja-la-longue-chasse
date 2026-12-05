import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarDirectionalArtV236';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const directions = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
const worldAngle = direction => {
  const theta = directions.indexOf(direction) * Math.PI / 4;
  return Math.atan2(Math.sin(theta) / .38 - Math.cos(theta) / .74, Math.sin(theta) / .38 + Math.cos(theta) / .74);
};

test('both RTS roles resolve separately drawn walks in all eight projected headings', () => {
  for (const role of ['W3-U07', 'W3-U14']) for (const direction of directions) {
    const art = api.resolveDirectionalMotionV244(role, worldAngle(direction));
    assert.ok(art, role + ' ' + direction);
    assert.equal(art.direction, direction);
    assert.equal(art.motion, 'walk');
    assert.equal(art.frames.length, 4);
    assert.equal(new Set(art.frames.map(frame => frame.src)).size, 4);
    assert.ok(art.frames.every(frame => frame.src.includes('/v244/directions/')));
    assert.equal(api.resolveDirectionalArtV236(role, worldAngle(direction)).motion, 'idle');
  }
  assert.equal(api.resolveDirectionalMotionV244('W3-U02', 0), null, 'a fixed turnaround is not advertised as a walk');
  assert.equal(api.resolveDirectionalMotionV244('W3-U11', 0), null, 'unproduced roles keep their existing fallback');
});

test('walking phase follows real travel and reduced motion freezes its first frame', () => {
  const art = api.resolveDirectionalMotionV244('W3-U07', worldAngle('E'));
  for (let frame = 0; frame < 4; frame++) assert.equal(api.directionalTravelFrameV244(art, frame * 9).src, art.frames[frame].src);
  assert.equal(api.directionalTravelFrameV244(art, 36).src, art.frames[0].src);
  assert.equal(api.directionalTravelFrameV244(art, 27, true).src, art.frames[0].src);
  assert.equal(api.directionalTravelFrameV244(art, NaN).src, art.frames[0].src);
  assert.equal(api.directionalTravelFrameV244(art, -10).src, art.frames[0].src);
});

test('a waiting unit never accumulates a walking cycle from simulation time alone', () => {
  let pose = api.updateDirectionalTravelV244(undefined, { time: 0, x: 100, y: 120 });
  pose = api.updateDirectionalTravelV244(pose, { time: .2, x: 109, y: 120 });
  assert.equal(pose.distance, 9); assert.equal(pose.moving, true);
  const paused = api.updateDirectionalTravelV244(pose, { time: .2, x: 109, y: 120 });
  assert.equal(paused, pose, 'redrawing a paused frame preserves the phase');
  pose = api.updateDirectionalTravelV244(pose, { time: .4, x: 109, y: 120 });
  assert.equal(pose.distance, 9); assert.equal(pose.moving, false, 'a blocked path does not walk in place');
  pose = api.updateDirectionalTravelV244(pose, { time: .6, x: 118, y: 120 });
  assert.equal(pose.distance, 18); assert.equal(pose.moving, true);
});

test('rewind, level transitions and teleporting reset presentation without changing simulation', () => {
  const start = api.updateDirectionalTravelV244(undefined, { time: 1, x: 100, y: 120 });
  const moved = api.updateDirectionalTravelV244(start, { time: 1.2, x: 109, y: 120 });
  const input = { time: 1.4, x: 119, y: 120, level: 1 };
  const before = structuredClone(input);
  assert.equal(api.updateDirectionalTravelV244(moved, input).distance, 0);
  assert.deepEqual(input, before);
  assert.equal(api.updateDirectionalTravelV244(moved, { time: .1, x: 109, y: 120 }).distance, 0);
  assert.equal(api.updateDirectionalTravelV244(moved, { time: 1.4, x: 1000, y: 120 }).distance, 0);
  assert.equal(api.updateDirectionalTravelV244(moved, { time: 1.2, x: 150, y: 120 }).distance, 0);
});
