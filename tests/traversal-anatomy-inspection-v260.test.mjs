import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/homeworldTraversalAvatarV246';
export * from './app/game/userHunterVariants';
export * from './app/game/hunterRig';
export * from './app/game/hunterVisuals';
export * from './app/game/mountedGripHands';
export {defaultSave} from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const base = m.defaultSave('2026-12-10T00:00:00.000Z').appearance;
const visual = appearance => ({ appearance, armorId: 'berserker', weaponIds: ['wristblades', 'plasma-caster', 'combistick'], gearIds: ['medicomp'] });
const frame = m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });

test('all six native anatomies retain complete head, dreads and grip hands without armour, mask or net', () => {
  for (const bodyMorphId of ['classic', 'elder', 'super', 'feral', 'huntress', 'young']) {
    const appearance = { ...base, bodyMorphId }, before = JSON.stringify(appearance), v = visual(appearance);
    const ordinary = m.traversalAvatarLayersV246(v, frame, true);
    assert.ok(ordinary.some(layer => layer.id.startsWith('armor-')));
    assert.deepEqual(ordinary, m.traversalAvatarLayersV246({ ...v, inspectionHideEquipmentV260: false }, frame, true));
    const bare = m.traversalAvatarLayersV246({ ...v, inspectionHideEquipmentV260: true }, frame, true);
    assert.equal(bare.filter(layer => layer.id.startsWith('body-')).length, 15);
    assert.ok(bare.some(layer => layer.id.startsWith('dread-')));
    assert.ok(bare.every(layer => layer.id.startsWith('body-') || layer.id.startsWith('dread-')));
    assert.equal(bare.find(layer => layer.id === 'body-head').src,
      m.hunterBodyPartPath(bodyMorphId, 'head', appearance.headStyleId, null), 'Unmasked head includes the real mandibles');
    for (const side of ['back', 'front']) assert.equal(bare.find(layer => layer.id === 'body-hand-' + side).src,
      m.nativeMountedGripHand(bodyMorphId, 'hand-' + side)?.src ?? m.hunterBodyPartPath(bodyMorphId, 'hand-' + side));
    assert.equal(JSON.stringify(appearance), before, 'Inspection does not mutate the saved loadout');
  }
});

test('every modular body keeps all anatomy slots and bare hands after hiding its gloves and other equipment', () => {
  const allowed = new Set([...m.USER_HUNTER_BODY_SLOTS, 'dreads', 'facial-tendrils', 'tail']);
  for (const variant of m.USER_HUNTER_VARIANTS) {
    const appearance = m.selectUserHunterVariant(base, variant.id), before = JSON.stringify(appearance);
    const bareAppearance = m.traversalInspectionAppearanceV260(appearance);
    assert.equal(bareAppearance.biomaskId, null);
    assert.deepEqual(m.traversalInspectionAppearanceV260(bareAppearance), bareAppearance, 'Repeated inspection is idempotent');
    const bare = m.traversalAvatarLayersV246({ ...visual(appearance), inspectionHideEquipmentV260: true }, frame, true);
    assert.deepEqual(bare.filter(layer => m.USER_HUNTER_BODY_SLOTS.includes(layer.userPartSlot)).map(layer => layer.userPartSlot).sort(),
      [...m.USER_HUNTER_BODY_SLOTS].sort(), variant.id + ': gloves must not remove the anatomical hands');
    assert.ok(bare.every(layer => allowed.has(layer.userPartSlot)), variant.id + ': no equipment changes the inspected silhouette');
    for (const layer of bare.filter(item => item.userPartSlot.startsWith('hand-'))) {
      const owner = m.mountedGripHandSelections(bareAppearance).find(item => item.bone === layer.bone);
      if (owner) assert.equal(layer.src, owner.asset.src, 'Grip belongs to the selected anatomical hand');
    }
    assert.equal(JSON.stringify(appearance), before, 'Inspection does not change per-piece selections');
  }
  console.log(JSON.stringify({ nativeBodies: 6, modularBodies: m.USER_HUNTER_VARIANTS.length, maskAndEquipmentHidden: true }));
});
