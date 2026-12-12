import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url).pathname;
const bundled = await build({
  stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/userHunterVariants';
export * from './app/game/hunterRig';
export * from './app/game/biomaskFitProfilesV1';
` },
  bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent',
});
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundled.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const selected = variantId => ({ userVariant: { variantId, partOverrides: {} } });
const native = selected('observations-spiked-tail');
const frame = m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });
const settings = { offsetX: 5.5, offsetY: -3.25, scaleX: 1.12, scaleY: .87,
  rotationDeg: 13, pivotU: .2, pivotV: .8, depthOffset: 8 };
const corrected = (appearance, values = settings) => {
  const fit = m.userHunterBiomaskFitV1(appearance);
  assert.ok(fit, 'The fixture has a head and a worn mask.');
  return { ...appearance, biomaskFitsV1: { ...appearance.biomaskFitsV1, [fit.key]: { ...values } } };
};
const maskLayer = (appearance, input = frame, worn = true) =>
  m.userHunterVariantLayers(appearance, input, worn).find(layer => layer.part.slot === 'mask');
const near = (a, b, label) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-8, label);

test('a modular fit identifies the actually selected mask, head and body preset', () => {
  const fit = m.userHunterBiomaskFitV1(native);
  assert.equal(fit.maskPartId, 'observations-spiked-tail-mask');
  assert.equal(fit.headPartId, 'observations-spiked-tail-head');
  assert.equal(fit.variantId, 'observations-spiked-tail');
  assert.equal(fit.key, m.modularBiomaskFitKeyV1(fit.maskPartId, fit.headPartId, fit.variantId));
  assert.equal(fit.status, 'inherited');
  assert.deepEqual(fit.placement, maskLayer(native).part.placement);
  assert.equal(m.userHunterBiomaskFitV1({}), null);
  assert.equal(m.userHunterBiomaskFitV1(selected('missing-body')), null);
});

test('source mask registration preserves all other anatomical and equipment bone registrations exactly', () => {
  for (const id of ['observations-spiked-tail', 'observations-hornhead']) {
    const appearance = selected(id);
    const source = m.retargetUserHunterRigFrame(appearance, frame);
    for (const facing of [-1, 1]) for (const pose of ['idle', 'run']) {
      const input = m.solveHunterRig({ pose, facing, phase: .37, speed: 170, scale: .8 });
      const target = m.retargetUserHunterRigFrame(appearance, input);
      for (const layer of m.userHunterVariantLayers(appearance, input)) {
        if (layer.part.slot === 'mask') continue; // V264 registers lenses/mouth against the installed face.
        assert.deepEqual(layer.matrix, m.relativeBoneMatrix(target, source, layer.part.bone), layer.part.id);
        assert.equal(layer.part, m.USER_HUNTER_PARTS.find(part => part.id === layer.part.id));
      }
    }
  }
});

test('changing a modular head, mask or body selects independent fit records', () => {
  const fitted = corrected(native);
  const first = m.userHunterBiomaskFitV1(fitted);
  assert.equal(first.status, 'adjusted');
  const foreignHead = { ...fitted, userVariant: { ...fitted.userVariant,
    partOverrides: { head: 'observations-hornhead-head' } } };
  const foreignMask = { ...fitted, userVariant: { ...fitted.userVariant,
    partOverrides: { mask: 'observations-hornhead-mask' } } };
  const foreignBody = { ...fitted, userVariant: { variantId: 'observations-bone-crown',
    partOverrides: { head: first.headPartId, mask: first.maskPartId } } };
  for (const candidate of [foreignHead, foreignMask, foreignBody]) {
    const fit = m.userHunterBiomaskFitV1(candidate);
    assert.notEqual(fit.key, first.key);
    assert.equal(fit.status, 'inherited');
    const custom = corrected(candidate, { ...settings, offsetX: -4 });
    assert.equal(m.userHunterBiomaskFitV1(custom).settings.offsetX, -4);
    assert.equal(custom.biomaskFitsV1[first.key].offsetX, 5.5, 'The old pair keeps its correction.');
    const restored = { ...fitted, biomaskFitsV1: custom.biomaskFitsV1 };
    assert.equal(m.userHunterBiomaskFitV1(restored).key, first.key);
    assert.equal(m.userHunterBiomaskFitV1(restored).settings.offsetX, 5.5);
  }
});

test('source pivot, rotation and non-uniform scale follow the head in both directions and poses', () => {
  // A borrowed mask exercises a distinct source bind as well as a target body.
  const source = { ...native, userVariant: { ...native.userVariant,
    partOverrides: { mask: 'observations-hornhead-mask' } } };
  const fitted = corrected(source);
  for (const facing of [-1, 1]) for (const pose of ['idle', 'run']) {
    const input = m.solveHunterRig({ pose, facing, phase: .37, speed: 170,
      worldX: 213, worldY: -47, scale: .8 });
    const before = maskLayer(source, input);
    const after = maskLayer(fitted, input);
    const p = before.part.placement;
    const pivot = { x: p.x + p.width * settings.pivotU, y: p.y + p.height * settings.pivotV };
    const radians = settings.rotationDeg * Math.PI / 180;
    for (const point of [pivot, { x: p.x, y: p.y }, { x: p.x + p.width, y: p.y + p.height }]) {
      const dx = (point.x - pivot.x) * settings.scaleX;
      const dy = (point.y - pivot.y) * settings.scaleY;
      const local = { x: pivot.x + settings.offsetX + Math.cos(radians) * dx - Math.sin(radians) * dy,
        y: pivot.y + settings.offsetY + Math.sin(radians) * dx + Math.cos(radians) * dy };
      near(m.transformPoint(after.matrix, point), m.transformPoint(before.matrix, local), `${pose}, facing ${facing}`);
    }
    assert.equal(Math.sign(after.matrix.a * after.matrix.d - after.matrix.b * after.matrix.c), facing);
    const beforeOthers = m.userHunterVariantLayers(source, input).filter(layer => layer.part.slot !== 'mask');
    const afterOthers = m.userHunterVariantLayers(fitted, input).filter(layer => layer.part.slot !== 'mask');
    assert.deepEqual(afterOthers, beforeOthers, 'A mask correction never changes the head, body or other equipment.');
  }
});

test('depth reorders the worn layer without mutating catalogue parts or another character', () => {
  const cataloguePart = m.USER_HUNTER_PARTS.find(part => part.id === 'observations-spiked-tail-mask');
  const snapshot = structuredClone(cataloguePart);
  const fitted = corrected(native, { ...settings, depthOffset: -8 });
  const layers = m.userHunterVariantLayers(fitted, frame);
  const mask = layers.find(layer => layer.part.slot === 'mask');
  assert.equal(mask.part.z, cataloguePart.z - 8);
  assert.notEqual(mask.part, cataloguePart);
  assert.deepEqual(cataloguePart, snapshot);
  assert.equal(maskLayer(native).part, cataloguePart);
  for (let i = 1; i < layers.length; i++) assert.ok(layers[i - 1].part.z <= layers[i].part.z);
});

test('removing and re-equipping a mask keeps the pair profile and the selected head', () => {
  const fitted = corrected(native);
  const key = m.userHunterBiomaskFitV1(fitted).key;
  assert.equal(maskLayer(fitted, frame, false), undefined);
  assert.ok(m.userHunterVariantLayers(fitted, frame, false).some(layer => layer.part.slot === 'head'));
  const removed = { ...fitted, userVariant: { ...fitted.userVariant, partOverrides: { mask: null } } };
  assert.equal(m.userHunterBiomaskFitV1(removed), null);
  assert.equal(maskLayer(removed), undefined);
  assert.deepEqual(removed.biomaskFitsV1[key], fitted.biomaskFitsV1[key]);
  assert.deepEqual(maskLayer({ ...removed, userVariant: native.userVariant }), maskLayer(fitted));
});

test('the Canvas draw call receives the same fitted layer matrix and source rectangle', () => {
  const layer = maskLayer(corrected(native), m.solveHunterRig({ pose: 'run', facing: -1, phase: .4 }));
  const calls = [];
  const context = {
    save: () => calls.push(['save']), restore: () => calls.push(['restore']),
    transform: (...values) => calls.push(['transform', ...values]),
    drawImage: (...values) => calls.push(['drawImage', ...values]),
  };
  const image = {};
  assert.equal(m.drawUserHunterVariantLayer(context, image, layer), true);
  const { a, b, c, d, e, f } = layer.matrix;
  const { x, y, width, height } = layer.part.placement;
  assert.deepEqual(calls, [['save'], ['transform', a, b, c, d, e, f],
    ['drawImage', image, x, y, width, height], ['restore']]);
});
