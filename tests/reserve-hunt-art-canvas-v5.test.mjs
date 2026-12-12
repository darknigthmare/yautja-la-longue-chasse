import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const modules = homeworldSceneSsrV78();
const { drawReserveHuntArtV5, preloadReserveHuntArtV5 } = modules.load('app/game/systems/reserveHuntArtCanvasV5.ts');
const { resolveReserveHuntArtPresentationV5, reserveHuntArtPresentationSourcesV5 } = modules.load('app/game/systems/reserveHuntArtPresentationV5.ts');
const { reserveCaptureDefinitionV2 } = modules.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const marine = reserveCaptureDefinitionV2('hunt-legacy-v7', 'colonial-marine');
const image = (width = 1536, height = 192) => ({ complete: true, naturalWidth: width, naturalHeight: height });
const body = Object.freeze({ x: 120, y: 210, width: 66, height: 94, alpha: .8 });
function context() {
  const calls = [];
  return { calls, globalAlpha: 1, save() { calls.push(['save']); }, restore() { calls.push(['restore']); },
    translate(...args) { calls.push(['translate', ...args]); }, scale(...args) { calls.push(['scale', ...args]); },
    drawImage(...args) { calls.push(['drawImage', ...args]); } };
}
const input = pose => ({ art: marine.art, pose, facing: 1, tick: 30, poseOverrides: {} });

test('a living restrained source body selects a living cell and keeps the native pixel aspect ratio', () => {
  const raw = JSON.stringify(marine), bank = { [marine.art.src]: image() };
  for (const pose of ['restrained', 'stasis']) {
    const ctx = context(), result = drawReserveHuntArtV5(ctx, input(pose), bank, body);
    assert.equal(result.frameIndex, 4);
    assert.deepEqual(result.source, [1024, 0, 256, 192]);
    assert.equal(result.destination[2] / result.destination[3], 256 / 192);
    assert.deepEqual(ctx.calls.find(row => row[0] === 'translate'), ['translate', 153, 304]);
    assert.equal(ctx.calls.at(-1)[0], 'restore');
  }
  assert.equal(JSON.stringify(marine), raw, 'rendering does not modify the source definition');
});

test('death remains a separate cell and physical image resolution is accounted for', () => {
  const result = drawReserveHuntArtV5(context(), input('dead'), { [marine.art.src]: image(3072, 384) }, body);
  assert.equal(result.frameIndex, 5);
  assert.deepEqual(result.source, [2560, 0, 512, 384]);
  assert.equal(result.destination[2] / result.destination[3], 512 / 384);
});

test('a new pose keeps the original living body until its own exact image has loaded', () => {
  const newPath = '/game/reserve-v5/test-only-alive-pose.png';
  const configured = { ...input('stasis'), poseOverrides: { [marine.art.src]: { poses: {
    stasis: { src: newPath, sourceWidth: 1024, sourceHeight: 512, rect: [512, 0, 512, 512],
      pivot: [250, 480], referenceBodyHeight: 640 },
  } } } };
  const before = JSON.stringify(configured), ctx = context();
  const bank = { [marine.art.src]: image(), [newPath]: { complete: false, naturalWidth: 0, naturalHeight: 0 } };
  const held = drawReserveHuntArtV5(ctx, configured, bank, body);
  assert.equal(held.src, marine.art.src); assert.equal(held.frameIndex, 4);
  assert.equal(held.fallback, 'living-native-hurt');
  bank[newPath] = image(1024, 512);
  const loaded = drawReserveHuntArtV5(context(), configured, bank, body);
  assert.equal(loaded.src, newPath); assert.deepEqual(loaded.source, [512, 0, 512, 512]);
  assert.equal(loaded.scale, 94 / 640);
  assert.equal(loaded.destination[1], -480 * 94 / 640);
  assert.equal(JSON.stringify(configured), before);
});

test('native left-facing source art follows the logical direction without a double mirror', () => {
  const art = { src: '/game/reserve-v5/test-only-native-left.png', kind: 'image', nativeFacing: -1 };
  const bank = { [art.src]: image(200, 300) };
  for (const facing of [-1, 1]) {
    const result = drawReserveHuntArtV5(context(), { art, facing, pose: 'idle', tick: 0 }, bank, body);
    assert.equal(result.flipX, -facing);
    assert(Math.abs(result.destination[2] / result.destination[3] - 2 / 3) < 1e-12);
  }
});

test('the exact war-unit source resolves its own native left and right walk frames from the simulation tick', () => {
  const profile = reserveCaptureDefinitionV2('war-unit-v6', 'W3-U01');
  const source = { art: profile.art, pose: 'walk', facing: -1, tick: 0 };
  const first = resolveReserveHuntArtPresentationV5(source);
  const paths = reserveHuntArtPresentationSourcesV5(source);
  assert(paths.includes(first.art.src));
  const bank = Object.fromEntries(paths.map(src => [src, image(1536, 1024)]));
  const left = drawReserveHuntArtV5(context(), source, bank, body);
  const right = drawReserveHuntArtV5(context(), { ...source, facing: 1 }, bank, body);
  assert.notEqual(left.src, right.src);
  assert.equal(left.flipX, 1); assert.equal(right.flipX, 1);
  assert(left.clipId.includes('W3-U01:left:walk'));
  const sampled = new Set(Array.from({ length: 30 }, (_, tick) =>
    drawReserveHuntArtV5(context(), { ...source, tick }, bank, body).src));
  assert(sampled.size > 1, 'real native walking PNGs are sampled');
  const reduced = new Set(Array.from({ length: 30 }, (_, tick) =>
    drawReserveHuntArtV5(context(), { ...source, tick, reducedMotion: true }, bank, body).src));
  assert.equal(reduced.size, 1, 'reduced motion holds a native frame');
});

test('an unavailable or invalid crop is refused without drawing a different creature', () => {
  const ctx = context();
  assert.equal(drawReserveHuntArtV5(ctx, input('stasis'), {}, body), null);
  assert.equal(ctx.calls.length, 0);
  const broken = { ...input('idle'), art: { src: 'broken', kind: 'image',
    nativeFrame: { sourceWidth: 100, sourceHeight: 100, rect: [90, 0, 50, 80] } } };
  assert.equal(drawReserveHuntArtV5(ctx, broken, { broken: image(100, 100) }, body), null);
  assert.equal(ctx.calls.length, 0);
});

test('an optional pose request cannot hold the required source preload or replace its living fallback early', async () => {
  const pending = new Map(), bank = {}, requested = [];
  let publishedOptional;
  const optionalReady = new Promise(resolve => { publishedOptional = resolve; });
  const source = { art: marine.art, pose: 'stasis', facing: 1, tick: 0 };
  const startup = preloadReserveHuntArtV5(source, src => {
    requested.push(src); return new Promise(resolve => pending.set(src, resolve));
  }, (src, loaded) => { bank[src] = loaded; if (src !== marine.art.src) publishedOptional(); });
  await Promise.resolve();
  assert(requested.includes(marine.art.src));
  const extension = resolveReserveHuntArtPresentationV5(source);
  assert(pending.has(extension.art.src));
  pending.get(marine.art.src)(image());
  // Only the source resolves: awaiting startup would hang if an optional PNG
  // were still included in the mandatory assetsReady barrier.
  await startup;
  const held = drawReserveHuntArtV5(context(), source, bank, body);
  assert.equal(held.src, marine.art.src); assert.equal(held.frameIndex, 4);
  assert.equal(bank[extension.art.src], undefined);
  pending.get(extension.art.src)(image(1536, 1024));
  await optionalReady;
  const loaded = drawReserveHuntArtV5(context(), source, bank, body);
  assert.equal(loaded.src, extension.art.src);
  assert.equal(loaded.origin, 'generated-native-reference');
});

test('a failed source preload reports only that identity as unavailable', async () => {
  const published = [];
  await preloadReserveHuntArtV5({ ...input('idle'), poseOverrides: {} }, async () => { throw new Error('source unavailable'); },
    (src, loaded) => published.push({ src, loaded }));
  assert.deepEqual(published, [{ src: marine.art.src, loaded: null }]);
});
