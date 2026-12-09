import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
  export * from './app/game/userFalmerMaskAnimation';
  export * from './app/game/userHunterVariants';
  export {defaultSave,normalizeSave} from './app/game/save';
  export {HunterRigPreview} from './app/game/HunterRigPreview';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', target: 'es2022', jsx: 'automatic',
  write: false, outfile: 'falmer.cjs', logLevel: 'silent', external: ['/game/*', '/assets/*'] });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', compiled.outputFiles.find(file => file.path.endsWith('.cjs')).text)(require, loaded, loaded.exports);
const m = loaded.exports;
const frames = m.FALMER_MASK_ANIMATION.frames;
const appearance = m.selectUserHunterPart(m.selectUserHunterVariant(m.defaultSave('2026-12-06T00:00:00Z').appearance,
  'series02-rhino-rider'), 'mask', 'series02-mask-falmer-covered');

test('eight distinct authored images preserve both original endpoint files and registrations', () => {
  assert.equal(frames.length, 8);
  assert.equal(new Set(frames.map(frame => frame.sha256)).size, 8);
  assert.equal(frames.filter(frame => frame.kind === 'generated-inbetween').length, 6);
  for (const [index, sha] of [[0, 'aecc5f0e7d73ac462ae82a7f4276086f77973067'], [7, '908c428e2a436f97a85daae3948f0585d4a5f657']]) {
    const frame = frames[index], bytes = readFileSync(root + 'public' + frame.src);
    assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'), sha);
    const original = m.USER_HUNTER_PARTS.find(part => part.id === m.FALMER_MASK_ANIMATION.partIds[index ? 1 : 0]);
    assert.equal(frame.src, original.src);
    assert.deepEqual(frame.placement, original.placement);
  }
  for (const frame of frames) assert.equal(createHash('sha256').update(readFileSync(root + 'public' + frame.src)).digest('hex'), frame.sha256);
});

test('opening and closing visit every raster frame and finish on the exact selected endpoint', () => {
  let state = m.requestFalmerMotion(m.createFalmerPlayback(), 'open');
  const seen = [state.frameIndex];
  for (let i = 0; i < 7; i++) { state = m.advanceFalmerPlayback(state, 125); seen.push(state.frameIndex); }
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(state.playing, false);
  assert.strictEqual(m.advanceFalmerPlayback(state, 1000), state);
  state = m.requestFalmerMotion(state, 'close');
  const closed = [];
  for (let i = 0; i < 7; i++) { state = m.advanceFalmerPlayback(state, 125); closed.push(state.frameIndex); }
  assert.deepEqual(closed, [6, 5, 4, 3, 2, 1, 0]);
  assert.equal(state.playing, false);
});

test('pause, reduced-motion gate and direction reversal preserve the currently visible image', () => {
  let state = m.advanceFalmerPlayback(m.requestFalmerMotion(m.createFalmerPlayback(), 'open'), 375);
  assert.equal(state.frameIndex, 3);
  assert.strictEqual(m.advanceFalmerPlayback(state, 2000, true), state);
  assert.strictEqual(m.advanceFalmerPlayback(state, Number.NaN), state);
  state = m.requestFalmerMotion(state, 'close');
  assert.equal(state.frameIndex, 3);
  assert.equal(m.advanceFalmerPlayback(state, 125).frameIndex, 2);
  const step = m.stepFalmerFrame(state);
  assert.equal(step.frameIndex, 2);
  assert.equal(step.playing, false);
});

test('loop holds each endpoint and manual stepping stays inside the authored range', () => {
  let state = m.requestFalmerMotion(m.createFalmerPlayback(), 'cycle');
  state = m.advanceFalmerPlayback(state, 624);
  assert.equal(state.frameIndex, 0);
  state = m.advanceFalmerPlayback(state, 1);
  assert.equal(state.frameIndex, 1);
  state = m.advanceFalmerPlayback(state, 6 * 125);
  assert.equal(state.frameIndex, 7);
  state = m.advanceFalmerPlayback(state, 624);
  assert.equal(state.frameIndex, 7);
  state = m.advanceFalmerPlayback(state, 1);
  assert.equal(state.frameIndex, 6);
  for (let i = 0; i < 40; i++) {
    state = m.stepFalmerFrame(state);
    assert.ok(state.frameIndex >= 0 && state.frameIndex < 8);
  }
});

test('a temporary frame changes only the actually equipped mask visual and never its save identity', () => {
  const saved = JSON.stringify(appearance), part = m.selectedFalmerMask(appearance);
  assert.equal(part.id, 'series02-mask-falmer-covered');
  const props = { appearance, armorId: 'hunter', weaponIds: [], gearIds: [], maskWorn: true, phase: 0 };
  const normal = renderToStaticMarkup(createElement(m.HunterRigPreview, props));
  const animated = renderToStaticMarkup(createElement(m.HunterRigPreview,
    { ...props, userMaskFrame: m.falmerMaskFrameOverride(part.id, 4) }));
  assert.ok(animated.includes(frames[4].src));
  assert.ok(!animated.includes(frames[0].src));
  assert.ok(animated.includes('data-rig-user-mask="series02-mask-falmer-covered"') || animated.includes('series02-mask-falmer-covered'));
  const ignored = renderToStaticMarkup(createElement(m.HunterRigPreview,
    { ...props, userMaskFrame: m.falmerMaskFrameOverride('series02-mask-falmer-open', 4) }));
  assert.equal(ignored, normal, 'override for another equipped identity must be ignored');
  const removed = m.selectUserHunterPart(appearance, 'mask', null);
  assert.equal(m.selectedFalmerMask(removed), null);
  const absent = renderToStaticMarkup(createElement(m.HunterRigPreview,
    { ...props, appearance: removed, userMaskFrame: m.falmerMaskFrameOverride(part.id, 4) }));
  assert.ok(!absent.includes(frames[4].src));
  assert.equal(JSON.stringify(appearance), saved);
  assert.equal(m.falmerMaskFrameOverride('unrelated-mask', 1), undefined);
});
