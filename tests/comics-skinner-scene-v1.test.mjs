import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('app/game/data/comicsSkinnerSceneArtV1.json', root), 'utf8'));
const built = await build({ entryPoints: [fileURLToPath(new URL('app/game/comicsSkinnerSceneV1.ts', root))],
  bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
function runtime(ready = true) {
  let requests = 0;
  class TestImage {
    complete = ready; naturalWidth = 0; naturalHeight = 0;
    constructor() { requests++; }
    set src(value) { const asset = manifest.assets.find(asset => asset.src === value);
      assert.ok(asset, `registered image ${value}`); this.naturalWidth = asset.width; this.naturalHeight = asset.height; }
  }
  const module = { exports: {} };
  runInNewContext(built.outputFiles[0].text, { module, exports: module.exports, Image: TestImage });
  return { r: module.exports, requests: () => requests };
}
const options = { levelId: 'earth-field-t-ny-skinner', worldWidth: 6000, floorY: 624,
  elapsed: 3, cameraX: 0, cameraY: 0, viewWidth: 6000, viewHeight: 720,
  layer: 'back', reducedGore: false, reducedMotion: true, poweredAt: () => true };
function context() {
  const calls = [], stack = [];
  const ctx = { globalAlpha: .7, save() { stack.push(this.globalAlpha); },
    restore() { assert.ok(stack.length); this.globalAlpha = stack.pop(); },
    drawImage(...args) { calls.push(['drawImage', ...args]); },
    translate(...args) { calls.push(['translate', ...args]); }, scale(...args) { calls.push(['scale', ...args]); } };
  return { ctx, calls, depth: () => stack.length };
}

test('only the authored New York level requests scenery; culling avoids offscreen loads', () => {
  const { r, requests } = runtime(), { ctx } = context();
  r.drawComicsSkinnerSceneV1(ctx, { ...options, levelId: 'legacy-level' });
  r.drawComicsSkinnerSceneV1(ctx, { ...options, cameraX: -4000, viewWidth: 800 });
  assert.equal(requests(), 0);
  assert.equal(r.comicsSkinnerScenePlanV1({ ...options, worldWidth: NaN }).length, 0);
});

test('throne, canopy and bone mural remain separate; only the delivered empty rack is placed', () => {
  const { r } = runtime();
  const normal = r.comicsSkinnerScenePlanV1(options).map(item => item.assetId);
  for (const id of ['bone-throne', 'hide-canopy', 'bone-wall', 'trophy-rack', 'lair-background']) assert.ok(normal.includes(id));
  assert.ok(!normal.includes('hanging-trophies'), 'incorrect or refused art is never silently integrated');
  const reduced = r.comicsSkinnerScenePlanV1({ ...options, reducedGore: true });
  assert.ok(reduced.every(item => !item.humanRemains));
  assert.ok(reduced.some(item => item.assetId === 'bone-throne'));
});

test('camouflage stays stable with reduced motion and is independent of city supply', () => {
  const { r } = runtime(), ship = opts => r.comicsSkinnerScenePlanV1(opts).find(item => item.assetId === 'ship-cloaked');
  assert.equal(ship(options).opacity, ship({ ...options, elapsed: 300 }).opacity);
  assert.equal(ship(options).opacity, ship({ ...options, poweredAt: () => false }).opacity);
  for (const elapsed of [0, 3, 10, 300]) {
    const opacity = ship({ ...options, elapsed, reducedMotion: false }).opacity;
    assert.ok(opacity >= .235 && opacity <= .325);
  }
});

test('loading art returns to native renderer without retry loops or context damage', () => {
  const { r, requests } = runtime(false), { ctx, calls, depth } = context();
  const boss = { x: 10, y: 20, width: 60, height: 160, facing: -1, alive: true };
  for (let frame = 0; frame < 5; frame++) assert.equal(r.drawComicsSkinnerBossV1(ctx, boss, options), false);
  assert.equal(requests(), 1); assert.equal(calls.length, 0); assert.equal(depth(), 0); assert.equal(ctx.globalAlpha, .7);
});

test('boss art preserves aspect ratio, feet and caller alpha; scenery also restores state', () => {
  const { r } = runtime(), { ctx, calls, depth } = context();
  assert.equal(r.drawComicsSkinnerBossV1(ctx, { x: 10, y: 20, width: 60, height: 160, facing: -1, alive: true }, options), true);
  assert.deepEqual(calls.find(call => call[0] === 'translate'), ['translate', 40, 180]);
  const draw = calls.find(call => call[0] === 'drawImage');
  const asset = manifest.assets.find(asset => asset.id === 'skinner-full-v3');
  assert.equal(draw[7], -160);
  assert.ok(Math.abs(draw[8] / draw[9] - asset.bounds.width / asset.bounds.height) < 1e-8);
  r.drawComicsSkinnerSceneV1(ctx, options);
  assert.equal(depth(), 0); assert.equal(ctx.globalAlpha, .7);
});

test('displayed scene assets exist and source bounds remain inside their real PNG', () => {
  const { r } = runtime();
  const ids = new Set([...r.comicsSkinnerScenePlanV1(options), ...r.comicsSkinnerScenePlanV1({ ...options, layer: 'front' })].map(item => item.assetId));
  for (const id of ids) {
    const asset = manifest.assets.find(asset => asset.id === id); assert.ok(asset, `${id} metadata`);
    const path = new URL(`public${asset.src}`, root); assert.ok(existsSync(path), `${id} PNG`);
    const buffer = readFileSync(path);
    assert.equal(buffer.readUInt32BE(16), asset.width); assert.equal(buffer.readUInt32BE(20), asset.height);
    const b = asset.bounds; assert.ok(b.x >= 0 && b.y >= 0 && b.width > 0 && b.height > 0 &&
      b.x + b.width <= asset.width && b.y + b.height <= asset.height);
  }
});
