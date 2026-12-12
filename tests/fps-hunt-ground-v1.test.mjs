import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { huntFirstPersonCameraV1, projectHuntFirstPersonV1 } from '../app/game/fps/huntFirstPersonV1.ts';
import { drawHuntGroundV1, huntGroundRowV1 } from '../app/game/fps/huntGroundV1.ts';

const player = { x: 200, y: 520, width: 42, height: 104, facing: 1 };
const camera = huntFirstPersonCameraV1(player, 1280, 720);
const floorY = 624;
test('the native floor uses the same world location when moving, jumping, turning around or changing optics', () => {
  const coordinates = [];
  for (const [x, y, facing] of [[200, 520, 1], [302, 470, 1], [1248, 520, -1]]) {
    for (const zoom of [1, 2, 4]) {
      const c = huntFirstPersonCameraV1({ ...player, x, y, facing }, 1280, 720, zoom);
      const screen = projectHuntFirstPersonV1(c, { x: 830, y: floorY }, facing * 90);
      const row = huntGroundRowV1(c, floorY, screen.y);
      assert.ok(Math.abs(row.depth - screen.depth) < 1e-8);
      coordinates.push([row.du * (screen.x - c.width / 2), row.v]);
      const next = huntGroundRowV1(c, floorY, screen.y + .001);
      assert.ok(Math.abs((next.v - row.v) / .001 - row.dv) < .00001);
    }
  }
  for (const [u, v] of coordinates) assert.ok(Math.hypot(u - coordinates[0][0], v - coordinates[0][1]) < 1e-9);
  for (const y of [0, camera.horizon, camera.horizon + 1, 100000]) assert.equal(huntGroundRowV1(camera, floorY, y), null);
  assert.equal(huntGroundRowV1(camera, camera.eyeY, camera.height), null);
});

test('the passage retains the aspect ratio of its own background, including while the floor is missing', () => {
  const draws = [];
  const ctx = { save() {}, restore() {}, fillRect() {}, drawImage(...args) { draws.push(args); } };
  const backdrop = { naturalWidth: 1400, naturalHeight: 900 };
  for (const zoom of [1, 2, 4]) {
    const c = huntFirstPersonCameraV1(player, 390, 844, zoom);
    drawHuntGroundV1(ctx, { camera: c, floorY, backdrop, palette: { ground: '#887766' } });
    const [image, left, top, width, height] = draws.at(-1);
    assert.equal(image, backdrop);
    assert.ok(left <= 0 && top <= 0 && width >= c.width && height >= c.height);
    assert.ok(Math.abs(width / height - 14 / 9) < 1e-9);
    assert.equal(Math.round(top + height * .44), Math.round(c.horizon));
  }
});

test('the ground uses the registered original and the fixed camera reuses its projection', async () => {
  const record = JSON.parse(await readFile('production/fps-materials-20261212/terrain.json', 'utf8'));
  const bytes = await readFile('public' + record.src);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), record.sha256);
  const { width, height } = await sharp(bytes).metadata();
  assert.deepEqual([width, height], [record.width, record.height]);
  let bands = 0, patterns = 0, frames = 0;
  const tile = { complete: true, naturalWidth: width, naturalHeight: height };
  const paint = {
    createPattern(image, repeat) { patterns++; assert.equal(image, tile); assert.equal(repeat, 'repeat'); return {}; },
    setTransform(...args) { bands++; assert.ok(args.every(Number.isFinite)); },
    save() {}, resetTransform() {}, fillRect() {}, restore() {}, createLinearGradient: () => ({ addColorStop() {} }),
  };
  const layer = { getContext: () => paint };
  const ctx = { canvas: { ownerDocument: { createElement: () => layer } }, save() {}, restore() {},
    drawImage(image) { frames++; assert.equal(image, layer); } };
  const frame = { camera, floorY, groundTexture: tile, palette: { ground: '#887766' } };
  drawHuntGroundV1(ctx, frame);
  const initial = bands;
  assert.ok(initial > 0 && initial <= 300);
  drawHuntGroundV1(ctx, { ...frame, seconds: 15 });
  assert.equal(bands, initial);
  drawHuntGroundV1(ctx, { ...frame, camera: { ...camera, x: camera.x + 1 } });
  assert.equal(bands, initial * 2);
  assert.equal(frames, 3);
  assert.equal(patterns, 1);
});
