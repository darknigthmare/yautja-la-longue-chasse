import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import sharp from 'sharp';
import { readPublicAssetV252 } from '../scripts/lib/read-public-asset-v252.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
  export * from './app/game/feralMedicompV258';
  export * from './app/game/systems/medicompPresentationV270';
  export * from './app/game/hunterRig';
  export { USER_HUNTER_VARIANTS, selectUserHunterVariant, retargetUserHunterRigFrame } from './app/game/userHunterVariants';
  export { defaultSave, normalizeSave } from './app/game/save';
  export { applyHunterOfficialVariantV181 } from './app/game/hunterOfficialVariantsV181';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports, spec = m.FERAL_MEDICOMP_V258;
const save = m.defaultSave('2026-12-10T09:00:00.000Z');
const appearance = m.selectFeralMedicompV258(save.appearance, spec.referenceId);
const sampleAt = seconds => m.sampleMedicompV270(seconds <= .65
  ? { phase: 'preparation', remainingSeconds: .65 - seconds, interrupted: false }
  : { phase: 'application', remainingSeconds: 1.9 - seconds, interrupted: false });
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('Feral medical image keeps its exact source, visible grip and contact; no false artistic promotion', async () => {
  const image = m.feralMedicompSourceV258(), bytes = readPublicAssetV252(root, image.src);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), spec.source.sha256);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.width, image.width); assert.equal(info.height, image.height);
  for (const point of [spec.source.grip, spec.source.contact])
    assert.ok(data[(point.y * info.width + point.x) * 4 + 3] >= 128, 'attachment is on a visible source pixel');
  for (const patch of [{ sha256: '0'.repeat(64) }, { referenceIds: [] }, { width: 1 }, { artStatus: 'validated' }])
    assert.equal(m.feralMedicompSourceV258([{ ...image, ...patch }]), null);
  assert.equal(m.feralMedicompSourceV258([image, image]), null);
  assert.equal(image.canonicalFidelity, 'not-certified-1-to-1');
});

test('real official selection survives save/reload and removal without medicine or inventory mutation', () => {
  const selected = m.applyHunterOfficialVariantV181(save.appearance, spec.referenceId);
  assert.deepEqual(selected, appearance);
  const restored = m.normalizeSave({ ...save, appearance: selected });
  assert.ok(m.feralMedicompSelectedV258(restored.appearance));
  assert.deepEqual(restored.loadout, save.loadout);
  assert.deepEqual(restored.inventory, save.inventory);
  assert.deepEqual(restored.appearance.userVariant, save.appearance.userVariant);
  assert.deepEqual(restored.appearance.biomaskFitsV1, save.appearance.biomaskFitsV1);
  assert.deepEqual(m.feralMedicompAssetsV258(save.appearance), []);
  assert.equal(m.feralMedicompAssetsV258(restored.appearance).length, 1);
  assert.equal(m.feralMedicompSelectedV258(m.clearFeralMedicompV258(restored.appearance)), false);
  assert.strictEqual(m.selectFeralMedicompV258(save.appearance, 'unrelated'), save.appearance);
});

test('120-frame treatment on every current body keeps source rigid, attached and deterministic', t => {
  const appearances = [appearance, ...m.USER_HUNTER_VARIANTS.map(v => m.selectUserHunterVariant(appearance, v.id))];
  let cases = 0, maximumGripGap = 0, maximumContactGap = 0;
  for (const current of appearances) for (const facing of [-1, 1]) for (let index = 0; index < 120; index++) {
    const sample = sampleAt(index / 119 * 1.9), input = { pose: 'idle', facing, phase: 0, scale: .7, worldX: 211, worldY: 83 };
    const frame = m.solveMedicompRigV270(input, sample, f => m.retargetUserHunterRigFrame(current, f));
    const before = JSON.stringify(frame), layer = m.feralMedicompLayerV258(current, sample, frame);
    assert.ok(layer);
    const actualGrip = m.transformPoint(layer.matrix, spec.source.grip);
    maximumGripGap = Math.max(maximumGripGap, gap(actualGrip, frame.anchors.handGrip));
    assert.ok(gap(actualGrip, frame.anchors.handGrip) < 1e-8);
    const { a, b, c, d } = layer.matrix;
    assert.ok(Math.abs(Math.hypot(a, b) - Math.hypot(c, d)) < 1e-10, 'uniform scale');
    assert.ok(Math.abs(a * c + b * d) < 1e-10, 'no shear');
    assert.equal(Math.sign(a * d - b * c), facing);
    assert.equal(JSON.stringify(frame), before);
    assert.deepEqual(m.feralMedicompLayerV258(current, structuredClone(sample), frame), layer, 'pause/reload is deterministic');
    if (sample.contact === 1) maximumContactGap = Math.max(maximumContactGap, gap(layer.contact, m.medicompWoundAnchorV270(frame)));
    cases++;
  }
  // Contact follows the actual solved anatomy. This detects a missed retarget
  // instead of stretching the image to conceal an unreachable point.
  assert.ok(maximumContactGap < .02, `medical contact gap ${maximumContactGap}`);
  t.diagnostic(`${cases} complete treatment frames; grip ${maximumGripGap}px, contact ${maximumContactGap}px`);
});

test('loaded cosmetic replaces only the tool, respects owner alpha; failed image retains default clamp', () => {
  const sample = sampleAt(1.05), frame = m.solveMedicompRigV270({ pose: 'idle', facing: -1 }, sample);
  const correct = { width: spec.source.width, height: spec.source.height };
  function recorder() {
    const values = { globalAlpha: .31 }, calls = [], stack = [];
    const ctx = new Proxy({ save() { stack.push({ ...values }); }, restore() { Object.assign(values, stack.pop()); } }, {
      get(o, key) { if (key in o) return o[key]; if (key in values) return values[key];
        return (...args) => calls.push([key, values.globalAlpha, ...args]); },
      set(o, key, value) { values[key] = value; return true; },
    });
    return { ctx, calls, stack, values };
  }
  for (const [image, expected] of [[correct, true], [null, false], [{ width: 2, height: 2 }, false]]) {
    const r = recorder();
    m.drawMedicompV270(r.ctx, sample, frame, { blood: false,
      drawTool: (ctx, treatment, rig) => m.drawFeralMedicompV258(ctx, appearance, treatment, rig, image) });
    assert.equal(r.calls.some(([name]) => name === 'drawImage'), expected);
    assert.equal(r.calls.some(([name, , x, y]) => name === 'ellipse' && x === -4 && y === 0), !expected);
    assert.equal(r.values.globalAlpha, .31); assert.equal(r.stack.length, 0);
    if (expected) assert.ok(Math.abs(r.calls.find(([name]) => name === 'drawImage')[1] - .31 * sample.settle * sample.toolVisibility) < 1e-12);
  }
  assert.equal(m.sampleMedicompV270({ phase: 'application', remainingSeconds: .8, interrupted: true }), null);
});
