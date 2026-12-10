import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import sharp from 'sharp';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readPublicAssetV252 } from '../scripts/lib/read-public-asset-v252.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
  export * from './app/game/hunterKneeGuardsV259';
  export * from './app/game/hunterRig';
  export * from './app/game/hunterOfficialEquipmentV258';
  export * from './app/game/hunterEquipmentReadinessV258';
  export { USER_HUNTER_VARIANTS, selectUserHunterVariant, retargetUserHunterRigFrame } from './app/game/userHunterVariants';
  export { HUNTER_NATIVE_EQUIPMENT_MEASUREMENTS } from './app/game/hunterNativeEquipmentFit';
  export { defaultSave, normalizeSave, normalizeHunterAppearanceV146 } from './app/game/save';
  export { emptyCustomizationV146, saveOutfitV146, assignModeOutfitV146, outfitForModeV146,
    encodeOutfitShareCodeV146, decodeOutfitShareCodeV146 } from './app/game/systems/hunterCustomizationV146';
  export { default as KneeChoice } from './app/game/HunterKneeGuardChoiceV259';
  export { default as EquipmentLayers } from './app/game/OfficialEquipmentLayersV258';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, jsx: 'automatic', logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundled.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const save = m.defaultSave('2026-12-10T10:00:00.000Z');
const [left, right] = m.HUNTER_KNEE_GUARDS_V259;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('both original knee sources preserve archive identity, complete pixels and honest art status', async t => {
  const archive = JSON.parse(readFileSync(root + 'app/game/data/archiveRecoveredSprites20261204.json', 'utf8'));
  assert.equal(m.HUNTER_KNEE_GUARDS_V259.length, 2);
  for (const spec of m.HUNTER_KNEE_GUARDS_V259) {
    const records = archive.assets.filter(entry => entry.id === spec.source.id);
    assert.equal(records.length, 1);
    const original = records[0], bytes = readPublicAssetV252(root, spec.source.src);
    for (const key of ['src', 'width', 'height', 'bytes', 'sha256', 'canonicalFidelity']) assert.equal(spec.source[key], original[key]);
    assert.equal(bytes.length, spec.source.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), spec.source.sha256);
    assert.equal(spec.source.artStatus, 'generated-unvalidated');
    assert.equal(original.humanArtValidated, false); assert.equal(original.rigReady, false);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, 1312); assert.equal(info.height, 1199);
    let minX = info.width, minY = info.height, maxX = -1, maxY = -1, visible = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] >= 8) {
      minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); visible++;
    }
    assert.ok(visible > 200000);
    assert.deepEqual(spec.sourceVisibleBounds, { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 });
    const pivot = spec.registrationPoint;
    assert.ok(data[(Math.floor(pivot.y) * info.width + Math.floor(pivot.x)) * 4 + 3] >= 128);
    t.diagnostic(`${spec.source.id}: ${visible} visible pixels; source unchanged`);
  }
});

test('normalization admits exact source IDs and own side keys only; older appearances gain no field', () => {
  for (const raw of [undefined, null, 2, [], {}, { front: left.id }, { left: left.source.id },
    { front: 'jungle' }, { front: null }, Object.create({ front: left.source.id })])
    assert.equal(m.normalizeHunterKneeGuardsV259(raw), undefined);
  assert.deepEqual(m.normalizeHunterKneeGuardsV259({ back: left.source.id, front: right.source.id, head: left.source.id }),
    { back: left.source.id, front: right.source.id });
  assert.equal(m.normalizeSave(save).appearance.kneeGuardsV259, undefined);
  const malicious = { ...save, appearance: { ...save.appearance, kneeGuardsV259: { back: '/bad.png', front: right.source.id } } };
  assert.deepEqual(m.normalizeSave(malicious).appearance.kneeGuardsV259, { front: right.source.id });
});

test('independent selection and removal survive real save normalization without replacing Boar, anatomy or inventory', () => {
  const boar = m.HUNTER_OFFICIAL_EQUIPMENT_V258.find(spec => spec.kind === 'chest');
  const prior = m.selectHunterOfficialEquipmentV258(m.selectUserHunterVariant(save.appearance, 'observations-hornhead'), boar.referenceId);
  const snapshot = structuredClone(prior), selected = m.selectJungleKneePairV259(prior);
  assert.deepEqual(prior, snapshot);
  assert.deepEqual(selected.kneeGuardsV259, { back: left.source.id, front: right.source.id });
  assert.strictEqual(m.selectJungleKneePairV259(selected), selected);
  const restored = m.normalizeSave(JSON.parse(JSON.stringify({ ...save, appearance: selected })));
  assert.deepEqual(restored.appearance.kneeGuardsV259, selected.kneeGuardsV259);
  assert.deepEqual(restored.appearance.officialSelectionsV181, prior.officialSelectionsV181);
  assert.deepEqual(restored.appearance.userVariant, prior.userVariant);
  for (const field of ['inventory', 'loadout', 'gauntletV134']) assert.deepEqual(restored[field], save[field]);
  const removedBack = m.clearHunterKneeGuardV259(restored.appearance, 'back');
  assert.deepEqual(removedBack.kneeGuardsV259, { front: right.source.id });
  assert.strictEqual(m.clearHunterKneeGuardV259(removedBack, 'back'), removedBack);
  assert.equal(m.clearHunterKneeGuardV259(removedBack).kneeGuardsV259, undefined);
  assert.deepEqual(m.clearHunterKneeGuardV259(removedBack).officialSelectionsV181, prior.officialSelectionsV181);
  assert.strictEqual(m.selectHunterKneeGuardV259(prior, 'front', 'unknown'), prior);
  assert.strictEqual(m.selectHunterKneeGuardV259(prior, 'head', left.source.id), prior);
});

test('each source can occupy either stable rig side; hidden armor requests no assets and duplicate sources load once', () => {
  const frame = m.solveHunterRig({ pose: 'idle', facing: -1 });
  for (const spec of [left, right]) for (const side of ['back', 'front']) {
    const chosen = m.selectHunterKneeGuardV259(save.appearance, side, spec.source.id);
    const layers = m.hunterKneeGuardLayersV259(chosen, frame);
    assert.equal(layers.length, 1); assert.equal(layers[0].visual.id, spec.source.id);
    assert.equal(layers[0].ownerBone, side === 'back' ? 'legBackLower' : 'legFrontLower');
    assert.deepEqual(layers[0].replacesUserSlots, [`knee-${side}`]);
    assert.deepEqual(layers[0].replacesNativeSlots, side === 'front' ? ['knee'] : []);
    assert.deepEqual(m.hunterKneeGuardAssetsV259(chosen, { showArmor: false }), []);
    assert.deepEqual(m.hunterKneeGuardLayersV259(chosen, frame, { showArmor: false }), []);
    const twice = m.selectHunterKneeGuardV259(chosen, side === 'back' ? 'front' : 'back', spec.source.id);
    assert.equal(m.hunterKneeGuardAssetsV259(twice).length, 1);
    assert.equal(m.hunterKneeGuardLayersV259(twice, frame).length, 2);
  }
});

test('outfits, mode assignment and share codes preserve both guards through their existing normalization', () => {
  const appearance = m.selectJungleKneePairV259(save.appearance);
  let state = m.saveOutfitV146(m.emptyCustomizationV146(), 0, 'Jungle genoux', appearance, '2026-12-10T10:00:00.000Z');
  state = m.assignModeOutfitV146(state, 'campaign', 0);
  const restored = m.normalizeSave(JSON.parse(JSON.stringify({ ...save, customizationV146: state })));
  assert.deepEqual(m.outfitForModeV146(restored.customizationV146, 'campaign').appearance.kneeGuardsV259, appearance.kneeGuardsV259);
  const decoded = m.decodeOutfitShareCodeV146(m.encodeOutfitShareCodeV146(appearance), m.normalizeHunterAppearanceV146, []);
  assert.equal(decoded.ok, true);
  assert.deepEqual(decoded.appearance.kneeGuardsV259, appearance.kneeGuardsV259);
});

test('all native morphs and modular anatomies keep rigid guards attached through poses, mirroring and world scale', t => {
  const native = ['classic', 'elder', 'super', 'feral', 'huntress', 'young'].map(bodyMorphId => ({ ...save.appearance, bodyMorphId }));
  const appearances = [...native, ...m.USER_HUNTER_VARIANTS.map(v => m.selectUserHunterVariant(save.appearance, v.id))];
  let cases = 0, maximumError = 0;
  for (const prior of appearances) for (const pose of ['idle', 'walk', 'run', 'jump', 'fall', 'climb', 'extract', 'mounted'])
    for (const facing of [-1, 1]) for (const scale of [.6, 1.7]) {
      const appearance = m.selectJungleKneePairV259(prior);
      const frame = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose, facing, phase: .37,
        speed: 170, extractionProgress: .4, scale, worldX: 211, worldY: -82 }));
      const before = JSON.stringify(frame), layers = m.hunterKneeGuardLayersV259(appearance, frame);
      assert.equal(layers.length, 2);
      for (const layer of layers) {
        const spec = m.hunterKneeGuardV259(layer.visual.id), { a, b, c, d } = layer.matrix;
        const error = gap(m.transformPoint(layer.matrix, spec.registrationPoint), layer.attachment);
        maximumError = Math.max(maximumError, error); assert.ok(error < 1e-8);
        assert.ok(Math.abs(Math.hypot(a, b) - layer.sourceScale * scale) < 1e-10);
        assert.ok(Math.abs(Math.hypot(c, d) - layer.sourceScale * scale) < 1e-10);
        assert.ok(Math.abs(a * c + b * d) < 1e-10);
        assert.equal(Math.sign(a * d - b * c), facing);
        assert.deepEqual(layer.clip, [{ x: 0, y: 0 }, { x: 1312, y: 0 }, { x: 1312, y: 1199 }, { x: 0, y: 1199 }]);
      }
      assert.equal(JSON.stringify(frame), before);
      assert.deepEqual(m.hunterKneeGuardLayersV259(appearance, structuredClone(frame)), layers);
      cases++;
    }
  assert.equal(cases, appearances.length * 8 * 2 * 2);
  t.diagnostic(`${cases} final-frame cases, ${cases * 2} rigid guards; maximum attachment error ${maximumError}px`);
});

test('native front patella keeps the measured six-body registration, separate from the skeleton pivot', () => {
  const bind = m.solveHunterRig({ pose: 'idle', facing: 1 });
  for (const bodyMorphId of ['classic', 'elder', 'super', 'feral', 'huntress', 'young']) {
    const appearance = m.selectHunterKneeGuardV259({ ...save.appearance, bodyMorphId }, 'front', right.source.id);
    const [layer] = m.hunterKneeGuardLayersV259(appearance, bind);
    const desired = m.HUNTER_NATIVE_EQUIPMENT_MEASUREMENTS[bodyMorphId].knee;
    const local = { x: desired.x - 169, y: desired.y - 283 };
    assert.ok(gap(layer.attachment, m.transformPoint(bind.bones.legFrontLower, local)) < 1e-8);
  }
  const broken = structuredClone(bind); broken.localMatrices.footBack.e = NaN;
  const layers = m.hunterKneeGuardLayersV259(m.selectJungleKneePairV259(save.appearance), broken);
  assert.equal(layers.length, 1); assert.equal(layers[0].ownerBone, 'legFrontLower');
});

test('ready sides are independent and reuse the real Canvas/SVG adapters without changing camouflage alpha', () => {
  const appearance = m.selectJungleKneePairV259(save.appearance), frame = m.solveHunterRig({ pose: 'walk', facing: -1, phase: .6 });
  const layers = m.hunterKneeGuardLayersV259(appearance, frame), ready = { naturalWidth: 1312, naturalHeight: 1199, complete: true };
  const available = m.readyOfficialEquipmentLayersV258(layers, source => source.id === right.source.id ? ready : null);
  assert.equal(available.length, 1); assert.equal(available[0].visual.id, right.source.id);
  assert.deepEqual(available[0].replacesUserSlots, ['knee-front']);
  const events = [], stack = [], ctx = { globalAlpha: .31,
    save() { stack.push(this.globalAlpha); }, restore() { this.globalAlpha = stack.pop(); },
    transform(...values) { events.push(values); }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {},
    drawImage() { assert.equal(this.globalAlpha, .31); events.push('draw'); } };
  assert.equal(m.drawHunterOfficialEquipmentLayerV258(ctx, layers[0], null), false);
  assert.equal(events.length, 0);
  assert.equal(m.drawHunterOfficialEquipmentLayerV258(ctx, available[0], ready), true);
  assert.equal(ctx.globalAlpha, .31); assert.equal(stack.length, 0);
  const svg = renderToStaticMarkup(createElement(m.EquipmentLayers, { layers }));
  for (const layer of layers) { assert.ok(svg.includes(layer.visual.src)); assert.ok(svg.includes(`z-index:${layer.z}`)); }
  const controls = renderToStaticMarkup(createElement(m.KneeChoice, { appearance, disabled: true, onChange() {} }));
  assert.ok(controls.includes('fieldset disabled=""')); assert.ok(controls.includes('data-knee-guard-side-v259="back"'));
  assert.ok(controls.includes('data-knee-guard-side-v259="front"'));
});
