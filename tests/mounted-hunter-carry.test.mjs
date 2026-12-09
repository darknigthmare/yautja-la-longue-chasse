import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import { readPublicAssetV252 } from '../scripts/lib/read-public-asset-v252.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const bundle = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
  export * from './app/game/hunterMountedCarry';
  export * from './app/game/hunterMountedPose';
  export * from './app/game/userHunterMountAnimations';
  export * from './app/game/userHunterVariants';
  export * from './app/game/producedArsenal';
  export {transformPoint} from './app/game/hunterRig';
  export {defaultSave} from './app/game/save';
  export {HunterRigPreview} from './app/game/HunterRigPreview';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', target: 'es2022', jsx: 'automatic',
  write: false, outfile: 'mounted-carry.cjs', logLevel: 'silent', external: ['/game/*', '/assets/*'] });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const appearance = m.defaultSave('2026-12-06T00:00:00.000Z').appearance;
const mount = m.USER_HUNTER_MOUNT_ANIMATIONS[0];
const pose = (current = appearance, currentMount = mount, extra = {}) => m.solveMountedHunterPose({ appearance: current,
  anchors: currentMount.clips[0].frames[0].anchors, riderScale: currentMount.riderScale,
  canvasWidth: currentMount.frameWidth, ...extra });
const handModels = m.PRODUCED_ARSENAL.filter(entry => entry.binding.kind === 'weapon' && m.isMountedHandWeapon(entry.binding.id));
const sourceCorners = ({ x, y, width, height }) => [{ x, y }, { x: x + width, y },
  { x: x + width, y: y + height }, { x, y: y + height }];

test('mounted carry uses every selected real model and only its existing folded or coiled visual', () => {
  const frame = pose().frame;
  for (const entry of handModels) {
    const current = { ...appearance, producedArsenalSelections: { [entry.binding.id]: entry.id } };
    const before = JSON.stringify(current);
    const [layer] = m.mountedHunterCarryLayers(current, [entry.binding.id], frame);
    const expected = m.producedArsenalEntryVisual(entry, entry.binding.id === 'whip' ? 'coiled' : 'folded');
    assert.equal(layer.assetId, expected.id, entry.id);
    assert.equal(layer.src, expected.src, entry.id);
    assert.equal(layer.state, expected.state, entry.id);
    assert.equal(layer.sourceScale, expected.registration.longSideRigPx / Math.max(expected.bounds.width, expected.bounds.height));
    assert.equal(JSON.stringify(current), before, 'visual carry does not alter a saved selection');
  }
});

test('loadout removal, duplicate IDs and invalid native model overrides do not create hidden inventory weapons', () => {
  const current = { ...appearance, producedArsenalSelections: { combistick: 'missing-model', 'smart-disc': 'golden-angel-sword' } };
  const frame = pose(current).frame;
  const ids = ['combistick', 'smart-disc', 'combistick', 'wristblades', 'plasma-caster', 'wrist-cannon'];
  const result = m.mountedHunterCarryLayers(current, ids, frame);
  assert.deepEqual(result.map(layer => layer.equipmentId), ['combistick', 'smart-disc']);
  assert.deepEqual(result.map(layer => layer.assetId), ['native-combistick-folded', 'native-smart-disc']);
  assert.equal(result[0].state, 'folded');
  assert.deepEqual(m.mountedHunterCarryLayers(current, [], frame), []);
  assert.deepEqual(m.mountedHunterCarryLayers(current, ['wristblades', 'plasma-caster', 'wrist-cannon'], frame), []);
  assert.deepEqual(m.mountedHunterCarryLayers(current, ['smart-disc'], frame).map(layer => layer.equipmentId), ['smart-disc']);
});

test('the three native carry source registrations match actual opaque pixels without cutting or resizing them', async () => {
  const frame = pose().frame;
  for (const layer of m.mountedHunterCarryLayers(appearance, ['combistick', 'smart-disc', 'yautja-bow'], frame)) {
    const { data, info } = await sharp(readPublicAssetV252(root, layer.src)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let left = info.width, top = info.height, right = -1, bottom = -1;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 64) {
      left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
    }
    assert.deepEqual(layer.placement, { x: 0, y: 0, width: info.width, height: info.height });
    assert.deepEqual(layer.sourceBounds, { x: left, y: top, width: right - left + 1, height: bottom - top + 1 });
    assert.equal(layer.sourceScale, 1, 'native registered pixels retain their ordinary rig scale');
  }
});

test('the real shared renderer has exactly one stowed copy per selected model and no hand-carried copy', () => {
  const current = m.selectUserHunterVariant(appearance, 'series02-rhino-rider');
  const frame = pose(current).frame;
  for (const entry of handModels) {
    const selected = { ...current, producedArsenalSelections: { [entry.binding.id]: entry.id } };
    const render = pass => renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance: selected,
      armorId: 'hunter', weaponIds: [entry.binding.id, entry.binding.id], gearIds: [], rigFrame: frame,
      mountedCarry: true, layerVisibility: pass }));
    const far = render('far'), near = render('near'), grip = render('grip');
    assert.equal([...far.matchAll(/data-mounted-carry=/g)].length, 0, entry.id);
    assert.equal([...grip.matchAll(/data-mounted-carry=/g)].length, 0, 'grip foreground must not duplicate a stowed weapon');
    const expected = m.producedArsenalEntryVisual(entry, entry.binding.id === 'whip' ? 'coiled' : 'folded');
    if (entry.id === 'golden-angel-sword') {
      assert.equal([...near.matchAll(/data-mounted-carry=/g)].length, 0, 'Golden uses its measured source sheath rather than a second generic carry');
      assert.equal([...near.matchAll(/data-scabbard-layer-v252="sheath"/g)].length, 1);
      assert.equal([...near.matchAll(/data-scabbard-layer-v252="stowed-hilt"/g)].length, 1);
      assert.equal([...`${far}${grip}`.matchAll(/data-scabbard-layer-v252=/g)].length, 0, 'the torso pass owns both dorsal images');
      assert.equal([...near.matchAll(new RegExp(`<image\\b[^>]*href="${expected.src}"`, 'g'))].length, 1,
        'the complete source sword is referenced once through its measured hilt clip');
    } else {
      assert.equal([...near.matchAll(/data-mounted-carry=/g)].length, 1, entry.id);
      assert.equal([...`${far}${near}${grip}`.matchAll(new RegExp(`src="${expected.src}"`, 'g'))].length, 1, entry.id);
      assert.ok(near.includes(`data-equipment-id="${entry.binding.id}"`));
      assert.ok(near.includes(`data-asset-id="${expected.id}"`));
    }
    assert.doesNotMatch(`${far}${near}`, /data-rig-slot="produced-weapon-/);
    assert.doesNotMatch(`${far}${near}`, /(?:matrix|left|top|width|height)[^"<]*(?:NaN|Infinity)/);
  }
  const onFoot = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance,
    armorId: 'hunter', weaponIds: ['combistick'], gearIds: [] }));
  assert.doesNotMatch(onFoot, /data-mounted-carry=/);
  assert.match(onFoot, /data-rig-slot="weapon-combistick"/);
});

test('weapons keep uniform arsenal scale, follow their owner and reflect with the whole rider without touching IK', () => {
  const current = m.selectUserHunterVariant(appearance, 'series02-biomech-rider');
  const equipped = { ...current, producedArsenalSelections: { polearm: 'user-series02-rhino-rider-weapon-1' } };
  const ids = ['combistick', 'smart-disc', 'polearm'];
  for (const currentMount of m.USER_HUNTER_MOUNT_ANIMATIONS) for (const action of ['idle', 'run', 'hurt', 'mount', 'dismount']) {
    const right = pose(equipped, currentMount, { action, hurtAmount: .5, seatAmount: action === 'dismount' ? .35 : 1 });
    const before = JSON.stringify(right);
    const left = pose(equipped, currentMount, { action, facing: -1, hurtAmount: .5, seatAmount: action === 'dismount' ? .35 : 1 });
    const layers = m.mountedHunterCarryLayers(equipped, ids, right.frame);
    const reflected = m.mountedHunterCarryLayers(equipped, ids, left.frame);
    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i], mirror = reflected[i];
      assert.ok(Math.abs(Math.hypot(layer.matrix.a, layer.matrix.b) - layer.sourceScale * currentMount.riderScale) < 1e-10);
      assert.ok(Math.abs(Math.hypot(layer.matrix.c, layer.matrix.d) - layer.sourceScale * currentMount.riderScale) < 1e-10);
      assert.ok(Math.abs(layer.matrix.a * layer.matrix.c + layer.matrix.b * layer.matrix.d) < 1e-10, 'no shear');
      for (const source of sourceCorners(layer.sourceBounds)) {
        const a = m.transformPoint(layer.matrix, source), b = m.transformPoint(mirror.matrix, source);
        assert.ok(Math.abs(a.x + b.x - currentMount.frameWidth) < 1e-8);
        assert.ok(Math.abs(a.y - b.y) < 1e-8);
      }
    }
    assert.equal(JSON.stringify(right), before, 'carry cannot change limbs, contacts, rider scale or targets');
  }
});

test('every available hand weapon stays inside the fixed mount camera across body rigs and representative transition poses', () => {
  const anatomies = ['classic', 'elder', 'super', 'feral', 'huntress', 'young'].map(bodyMorphId => ({ ...appearance, bodyMorphId }))
    .concat(m.USER_HUNTER_VARIANTS.map(variant => m.selectUserHunterVariant(appearance, variant.id)));
  const selections = handModels.map(entry => ({ equipmentId: entry.binding.id, modelId: entry.id }));
  selections.push(...['combistick', 'smart-disc', 'yautja-bow'].map(equipmentId => ({ equipmentId, modelId: undefined })));
  const overflow = { left: 0, right: 0, top: 0, bottom: 0 };
  const examples = {};
  for (const currentMount of m.USER_HUNTER_MOUNT_ANIMATIONS) {
    for (const facing of [1, -1]) {
    const camera = m.mountedCompositionBounds(currentMount, facing);
    for (const current of anatomies) for (const [action, seatAmount] of [['idle', 1], ['run', 1], ['hurt', 1], ['dismount', .5], ['dismount', 0]]) {
      const { frame } = pose(current, currentMount, { action, seatAmount, facing, hurtAmount: action === 'hurt' ? .7 : 0 });
      for (const { equipmentId, modelId } of selections) {
        const selected = { ...current, producedArsenalSelections: modelId ? { [equipmentId]: modelId } : undefined };
        // Also occupy the first back position, exercising both legal loadout slots.
        const loadouts = [[equipmentId], [equipmentId === 'yautja-bow' ? 'sword' : 'yautja-bow', equipmentId]];
        for (const ids of loadouts) for (const layer of m.mountedHunterCarryLayers(selected, ids, frame)) for (const source of sourceCorners(layer.sourceBounds)) {
          const point = m.transformPoint(layer.matrix, source);
          const excess = { left: -(point.x + camera.padX), right: point.x + camera.padX - camera.width,
            top: -(point.y + camera.padTop), bottom: point.y + camera.padTop - camera.height };
          for (const side of Object.keys(overflow)) if (excess[side] > overflow[side]) {
            overflow[side] = excess[side];
            examples[side] = `${currentMount.id}/${current.userVariant?.variantId ?? current.bodyMorphId}/${action}/${seatAmount}/${facing}/${layer.assetId}`;
          }
        }
      }
    }
    }
  }
  assert.deepEqual(overflow, { left: 0, right: 0, top: 0, bottom: 0 }, JSON.stringify(examples));
});
