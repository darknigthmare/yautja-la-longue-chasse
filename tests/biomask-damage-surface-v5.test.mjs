import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BIOMASK_DAMAGE_CACHE_V5, biomaskDamageStageV5, measureBiomaskDamageAlphaV5,
  buildBiomaskDamagePixelsV5, biomaskDamageLensContoursV5, biomaskDamageSurfaceV5,
} from '../app/game/biomaskDamageSurfaceV5.ts';
import { drawBiomaskDamageV1 } from '../app/game/biomaskPresentationV1.ts';

const identity = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const alphaRect = (width, height, rect, value = 255) => {
  const alpha = new Uint8Array(width * height);
  for (let y = rect.y; y < rect.y + rect.height; y++) for (let x = rect.x; x < rect.x + rect.width; x++) alpha[y * width + x] = value;
  return alpha;
};
const inkCount = pixels => pixels ? pixels.filter((value, i) => i % 4 === 3 && value > 0).length : 0;

// This adapter exercises caching/source changes and the actual pure pixel
// generator. It is not a browser compositing or antialiasing substitute; those
// remain a separate Chromium proof using the exact runtime modules.
function withCanvasAdapter(run) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const stats = { reads: 0, sizes: [], creations: 0, unavailable: false };
  class Canvas {
    width = 300; height = 150; _data = null; tainted = false;
    get data() {
      if (!this._data || this._data.length !== this.width * this.height * 4) this._data = new Uint8ClampedArray(this.width * this.height * 4);
      return this._data;
    }
    getContext() {
      if (stats.unavailable) return null;
      return {
        canvas: this,
        drawImage: (source, ...args) => {
          if (source.tainted) throw new Error('source pixels unavailable');
          const sw = source.naturalWidth ?? source.width, sh = source.naturalHeight ?? source.height;
          let sx = 0, sy = 0, cropW = sw, cropH = sh, dx, dy, dw, dh;
          if (args.length === 8) [sx, sy, cropW, cropH, dx, dy, dw, dh] = args;
          else if (args.length === 4) [dx, dy, dw, dh] = args;
          else { [dx, dy] = args; dw = sw; dh = sh; }
          for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
            const sourceX = Math.min(sw - 1, Math.floor(sx + (x + .5) * cropW / dw));
            const sourceY = Math.min(sh - 1, Math.floor(sy + (y + .5) * cropH / dh));
            const rgba = source._sample ? source._sample(sourceX, sourceY) : source.data.subarray((sourceY * sw + sourceX) * 4, (sourceY * sw + sourceX + 1) * 4);
            this.data.set(rgba, ((dy + y) * this.width + dx + x) * 4);
          }
        },
        getImageData: (x, y, width, height) => {
          stats.reads++; stats.sizes.push([width, height]);
          assert.equal(x, 0); assert.equal(y, 0);
          return { width, height, data: this.data.slice() };
        },
        createImageData: (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
        putImageData: image => { this.data.set(image.data); },
      };
    }
  }
  const makeImage = (width = 96, height = 96, src = '/fixture-mask.png', sample = () => [170, 170, 170, 255]) => ({
    naturalWidth: width, naturalHeight: height, complete: true, src, currentSrc: src, _sample: sample,
  });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {
    baseURI: 'https://hunt.example/game',
    createElement(tag) { assert.equal(tag, 'canvas'); stats.creations++; return new Canvas(); },
  } });
  try { return run({ Canvas, makeImage, stats }); }
  finally {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else delete globalThis.document;
  }
}

test('damage stages retain the existing integrity thresholds without a clock', () => {
  for (const condition of [NaN, Infinity, 100, 75]) assert.equal(biomaskDamageStageV5(condition), null);
  assert.equal(biomaskDamageStageV5(74), 1);
  assert.equal(biomaskDamageStageV5(45), 1);
  assert.equal(biomaskDamageStageV5(44), 2);
  assert.equal(biomaskDamageStageV5(15), 2);
  assert.equal(biomaskDamageStageV5(14), 3);
  assert.equal(biomaskDamageStageV5(0), 3);
  assert.equal(biomaskDamageStageV5(-10), 3);
});

test('visible source bounds replace the full-atlas classic box', () => {
  const rect = { x: 180, y: 170, width: 70, height: 75 };
  const alpha = alphaRect(256, 256, rect);
  assert.deepEqual(measureBiomaskDamageAlphaV5(alpha, 256, 256), rect);
  const pixels = buildBiomaskDamagePixelsV5(alpha, 256, 256, 3);
  assert.ok(inkCount(pixels) > 30, 'a distant piece in a large transparent atlas receives real marks');
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    if (x < rect.x || x >= rect.x + rect.width || y < rect.y || y >= rect.y + rect.height) assert.equal(pixels[(y * 256 + x) * 4 + 3], 0);
  }
});

test('all transparent holes and padding remain empty; partial alpha is never exceeded', () => {
  const width = 160, height = 160, alpha = alphaRect(width, height, { x: 20, y: 12, width: 120, height: 140 }, 127);
  for (let y = 45; y < 88; y++) for (let x = 79; x < 104; x++) alpha[y * width + x] = 0;
  const untouched = alpha.slice(), pixels = buildBiomaskDamagePixelsV5(alpha, width, height, 3);
  assert.ok(inkCount(pixels) > 30);
  for (let i = 0; i < alpha.length; i++) {
    assert.ok(pixels[i * 4 + 3] <= alpha[i]);
    if (!alpha[i]) assert.equal(pixels[i * 4 + 3], 0);
  }
  assert.deepEqual(alpha, untouched, 'no hole or source colour is manufactured or repainted');
});

test('only overlay ink is excluded from a measured lens contour', () => {
  const alpha = new Uint8Array(100 * 100).fill(255), before = alpha.slice();
  const polygon = [[53, 25], [66, 25], [66, 60], [53, 60]];
  const bare = buildBiomaskDamagePixelsV5(alpha, 100, 100, 3);
  const protectedPixels = buildBiomaskDamagePixelsV5(alpha, 100, 100, 3, [polygon]);
  let removed = 0;
  for (let y = 25; y < 60; y++) for (let x = 53; x < 66; x++) {
    const offset = (y * 100 + x) * 4 + 3;
    if (bare[offset]) removed++;
    assert.equal(protectedPixels[offset], 0);
  }
  assert.ok(removed > 20); assert.ok(inkCount(protectedPixels) > 0);
  assert.deepEqual(alpha, before, 'lens protection cannot change source opacity or brightness');
});

test('existing fracture branches stay deterministic and cumulative within the same piece', () => {
  const alpha = new Uint8Array(128 * 128).fill(255);
  const levels = [1, 2, 3].map(stage => buildBiomaskDamagePixelsV5(alpha, 128, 128, stage));
  assert.ok(inkCount(levels[0]) < inkCount(levels[1])); assert.ok(inkCount(levels[1]) < inkCount(levels[2]));
  for (let i = 3; i < levels[0].length; i += 4) { assert.ok(levels[1][i] >= levels[0][i]); assert.ok(levels[2][i] >= levels[1][i]); }
  assert.deepEqual(buildBiomaskDamagePixelsV5(alpha, 128, 128, 3), levels[2]);
});

test('empty, invalid or unbounded pixel inputs cannot produce ghost marks', () => {
  assert.equal(buildBiomaskDamagePixelsV5(new Uint8Array(100), 10, 10, 3), null);
  assert.equal(buildBiomaskDamagePixelsV5(new Uint8Array(100).fill(255), 11, 10, 3), null);
  assert.equal(buildBiomaskDamagePixelsV5(new Uint8Array(100).fill(255), 10, 10, 4), null);
  assert.equal(measureBiomaskDamageAlphaV5(new Uint8Array(513).fill(255), 513, 1), null);
  assert.equal(measureBiomaskDamageAlphaV5(new Uint8Array(1).fill(255), NaN, 1), null);
});

test('opaque optics are protected only for the exact existing local registration', () => {
  const local = '/game/sprites/v62/masks/jungle.png', base = 'https://hunt.example/game';
  assert.equal(biomaskDamageLensContoursV5(local).length, 2);
  assert.deepEqual(biomaskDamageLensContoursV5(`https://hunt.example${local}`, base), biomaskDamageLensContoursV5(local));
  for (const url of [`https://other.example${local}`, `${local}?transform=other`, `${local}#other`, '/game/sprites/v62/masks/feral.png', '/unregistered/jungle.png']) {
    assert.deepEqual(biomaskDamageLensContoursV5(url, base), []);
  }
});

test('SSR and an explicit missing source never enter the legacy geometric fallback', () => {
  assert.equal(typeof document, 'undefined');
  assert.equal(biomaskDamageSurfaceV5({ image: {} }, 0), null);
  const context = new Proxy({}, { get: (_, property) => { throw new Error(`unexpected draw ${String(property)}`); } });
  drawBiomaskDamageV1(context, identity, { x: 0, y: 0, width: 100, height: 100 }, 0, null);
});

test('loaded image pixels are read once across opacity changes and all three cached stages', () => withCanvasAdapter(({ makeImage, stats }) => {
  const image = makeImage(), source = { image };
  const first = biomaskDamageSurfaceV5(source, 70);
  assert.ok(first); assert.equal(stats.reads, 1);
  assert.equal(biomaskDamageSurfaceV5(source, 60), first);
  const second = biomaskDamageSurfaceV5(source, 30), third = biomaskDamageSurfaceV5(source, 0);
  assert.notEqual(first, second); assert.notEqual(second, third);
  for (let i = 0; i < 10; i++) assert.equal(biomaskDamageSurfaceV5(source, 5), third);
  assert.equal(stats.reads, 1);
}));

test('currentSrc, readiness, dimensions and explicit revision prevent stale source reuse', () => withCanvasAdapter(({ makeImage, stats }) => {
  const image = makeImage(), initial = biomaskDamageSurfaceV5({ image }, 0), frozen = initial.data.slice();
  image.complete = false;
  assert.equal(biomaskDamageSurfaceV5({ image }, 0), null); assert.equal(stats.reads, 1);
  image.complete = true; image.currentSrc = '/replacement-mask.png';
  const replacement = biomaskDamageSurfaceV5({ image }, 0);
  assert.notEqual(replacement, initial); assert.equal(stats.reads, 2);
  image.naturalWidth = 80;
  assert.notEqual(biomaskDamageSurfaceV5({ image }, 0), replacement); assert.equal(stats.reads, 3);
  biomaskDamageSurfaceV5({ image, revision: 'new-content-at-same-url' }, 0);
  assert.equal(stats.reads, 4); assert.deepEqual(initial.data, frozen);
}));

test('mutable canvases require a nonempty revision, and a new revision samples their new pixels', () => withCanvasAdapter(({ Canvas, stats }) => {
  const image = new Canvas(); image.width = image.height = 96;
  image.data.fill(255);
  assert.equal(biomaskDamageSurfaceV5({ image }, 0), null);
  assert.equal(biomaskDamageSurfaceV5({ image, revision: '' }, 0), null);
  assert.equal(stats.reads, 0);
  const surface = biomaskDamageSurfaceV5({ image, revision: 'one' }, 0), frozen = surface.data.slice();
  assert.equal(biomaskDamageSurfaceV5({ image, revision: 'one' }, 0), surface);
  image.data.fill(0);
  assert.equal(biomaskDamageSurfaceV5({ image, revision: 'two' }, 0), null);
  assert.equal(stats.reads, 2); assert.deepEqual(surface.data, frozen);
}));

test('source crops match the complete destination placement and have separate cache identities', () => withCanvasAdapter(({ makeImage, stats }) => {
  const image = makeImage(128, 64, '/two-pieces.png', x => [120, 120, 120, x < 64 ? 255 : 0]);
  const a = biomaskDamageSurfaceV5({ image, crop: { x: 0, y: 0, width: 64, height: 64 } }, 0);
  assert.ok(a); assert.equal(a.width, 64); assert.equal(a.height, 64);
  assert.equal(biomaskDamageSurfaceV5({ image, crop: { x: 64, y: 0, width: 64, height: 64 } }, 0), null);
  for (const crop of [{ x: -1, y: 0, width: 64, height: 64 }, { x: 64, y: 0, width: 65, height: 64 }, { x: 0, y: 0, width: NaN, height: 64 }]) {
    assert.equal(biomaskDamageSurfaceV5({ image, crop }, 0), null);
  }
  assert.equal(stats.reads, 2);
}));

test('unreadable image failures are cached but recover after a source revision', () => withCanvasAdapter(({ makeImage, stats }) => {
  const image = makeImage(); image.tainted = true;
  const before = stats.creations;
  assert.equal(biomaskDamageSurfaceV5({ image }, 0), null);
  assert.equal(biomaskDamageSurfaceV5({ image }, 0), null);
  assert.equal(stats.creations - before, 1, 'a failing read is not retried on every frame');
  image.tainted = false;
  assert.ok(biomaskDamageSurfaceV5({ image, revision: 'readable' }, 0));
  stats.unavailable = true;
  assert.equal(biomaskDamageSurfaceV5({ image: makeImage() }, 0), null);
}));

test('reads are bounded to 512 pixels per side and entry eviction never mutates completed surfaces', () => withCanvasAdapter(({ makeImage, stats }) => {
  const image = makeImage(4096, 2048), first = biomaskDamageSurfaceV5({ image }, 0), frozen = first.data.slice();
  assert.equal(first.width, 512); assert.equal(first.height, 256); assert.deepEqual(stats.sizes[0], [512, 256]);
  for (let i = 0; i <= BIOMASK_DAMAGE_CACHE_V5.maxEntries; i++) biomaskDamageSurfaceV5({ image: makeImage(24, 24, `/piece-${i}.png`) }, 0);
  const before = stats.reads;
  assert.notEqual(biomaskDamageSurfaceV5({ image }, 0), first);
  assert.equal(stats.reads, before + 1); assert.deepEqual(first.data, frozen);
}));

test('pixel budget evicts large overlays before the entry-count limit is reached', () => withCanvasAdapter(({ makeImage, stats }) => {
  const image = makeImage(512, 512), first = biomaskDamageSurfaceV5({ image }, 70), frozen = first.data.slice();
  biomaskDamageSurfaceV5({ image }, 30); biomaskDamageSurfaceV5({ image }, 0);
  // Nine alpha rasters with three surfaces each exceed 8,388,608 cached pixel
  // slots while remaining well below the independent 32-entry ceiling.
  for (let i = 0; i < 8; i++) {
    const another = makeImage(512, 512);
    for (const condition of [70, 30, 0]) biomaskDamageSurfaceV5({ image: another }, condition);
  }
  const before = stats.reads;
  assert.notEqual(biomaskDamageSurfaceV5({ image }, 70), first);
  assert.equal(stats.reads, before + 1); assert.deepEqual(first.data, frozen);
}));

function targetContext(throwOnDraw = false) {
  const stack = [], draws = [], transforms = [];
  const context = { globalAlpha: .7, globalCompositeOperation: 'source-atop', filter: 'blur(0px)',
    save() { stack.push([this.globalAlpha, this.globalCompositeOperation, this.filter]); },
    restore() { [this.globalAlpha, this.globalCompositeOperation, this.filter] = stack.pop(); },
    transform(...matrix) { transforms.push(matrix); },
    drawImage(...args) { draws.push({ args, alpha: this.globalAlpha, composite: this.globalCompositeOperation }); if (throwOnDraw) throw new Error('draw failure'); },
  };
  return { context, stack, draws, transforms };
}

test('worn, carried and ground placements reuse one immutable pattern and preserve caller compositing', () => withCanvasAdapter(({ makeImage, stats }) => {
  const image = makeImage(), source = { image }, placement = { x: 0, y: 0, width: 256, height: 384 };
  const target = targetContext(), before = structuredClone(placement);
  for (const matrix of [identity, { a: 1, b: 0, c: 0, d: 1, e: 72, f: 51 }, { a: .8, b: .6, c: -.6, d: .8, e: 160, f: 120 }]) {
    drawBiomaskDamageV1(target.context, matrix, placement, 0, source);
  }
  assert.equal(target.draws.length, 3); assert.equal(stats.reads, 1);
  assert.ok(target.draws.every(draw => draw.args[0] === target.draws[0].args[0]));
  assert.ok(target.draws.every(draw => draw.composite === 'source-atop'));
  assert.deepEqual(target.draws[0].args.slice(1), [0, 0, 256, 384], 'full-atlas registration stays intact');
  assert.ok(Math.abs(target.draws[0].alpha - .7 * .85) < 1e-12);
  assert.deepEqual(placement, before); assert.equal(target.stack.length, 0); assert.equal(target.context.globalAlpha, .7);
  assert.equal(target.context.globalCompositeOperation, 'source-atop'); assert.equal(target.context.filter, 'blur(0px)');
}));

test('target context is balanced even when a draw throws, and invalid placements draw nothing', () => withCanvasAdapter(({ makeImage }) => {
  const source = { image: makeImage() }, placement = { x: 0, y: 0, width: 100, height: 100 }, target = targetContext(true);
  assert.throws(() => drawBiomaskDamageV1(target.context, identity, placement, 0, source), /draw failure/);
  assert.equal(target.stack.length, 0); assert.equal(target.context.globalAlpha, .7);
  const blank = targetContext();
  drawBiomaskDamageV1(blank.context, identity, { ...placement, width: 0 }, 0, source);
  drawBiomaskDamageV1(blank.context, { ...identity, e: NaN }, placement, 0, source);
  assert.equal(blank.draws.length, 0); assert.equal(blank.stack.length, 0);
}));
