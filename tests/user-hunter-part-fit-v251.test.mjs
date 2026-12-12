import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const root = new URL('../', import.meta.url).pathname;
const bundled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/userHunterVariants';
export * from './app/game/userHunterPartFitV251';
export * from './app/game/hunterRig';
export * from './app/game/homeworldTraversalAvatarV246';
export {HunterRigPreview} from './app/game/HunterRigPreview';
export {defaultSave,normalizeSave} from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', jsx: 'automatic', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundled.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const save = m.defaultSave('2026-12-08T00:00:00.000Z');
const bind = m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });
const selected = id => m.selectUserHunterVariant(save.appearance, id);
const origin = bone => m.transformPoint(bone, { x: 0, y: 0 });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const candidates = ['observations-spiked-tail', 'observations-hornhead', 'observations-bone-crown',
  'series02-rhino-rider', 'ref10-heavy-cannon-statue'];
const limbSlots = ['upper-arm-back', 'forearm-back', 'upper-arm-front', 'forearm-front',
  'thigh-back', 'shin-back', 'thigh-front', 'shin-front'];
function graft(targetId, sourceId) {
  let appearance = selected(targetId);
  for (const part of m.userHunterVariantParts(selected(sourceId)).filter(part => limbSlots.includes(part.slot)))
    appearance = m.selectUserHunterPart(appearance, part.slot, part.id);
  return appearance;
}

test('complete source kits retain their owner registration and linked shoulder contacts in both directions', () => {
  const sourceFrames = new Map(m.USER_HUNTER_VARIANTS.map(variant =>
    [variant.id, m.retargetUserHunterRigFrame(selected(variant.id), bind)]));
  const collections = new Set(m.USER_HUNTER_ACCESSORY_COLLECTIONS.map(collection => collection.id));
  let linkedContacts = 0, collectionParts = 0, rotated = 0, mirrored = 0;
  const measuredMasks = new Set();
  const point = (p, u, v) => ({ x: p.x + p.width * u, y: p.y + p.height * v });
  for (const variant of m.USER_HUNTER_VARIANTS) {
    const appearance = selected(variant.id);
    for (const facing of [-1, 1]) for (const pose of ['idle', 'walk', 'run', 'climb']) {
      const input = m.solveHunterRig({ pose, facing, phase: .37, speed: 170, scale: .8 });
      const frame = m.retargetUserHunterRigFrame(appearance, input);
      const layers = m.userHunterVariantLayers(appearance, input);
      for (const layer of layers) {
        // A linked equipment collection has the historical source rig, not
        // the recipient body's measured bind. Keep each part's real owner.
        const source = sourceFrames.get(layer.part.variantId) ?? bind;
        const label = variant.id + ':' + layer.part.slot;
        if (!sourceFrames.has(layer.part.variantId)) {
          assert.ok(collections.has(layer.part.variantId), label + ': admitted equipment owner');
          collectionParts++;
        }
        const registration = m.relativeBoneMatrix(frame, source, layer.part.bone);
        const anchor = layer.part.variantId === variant.equipmentCollectionId
          ? variant.linkedEquipmentAnchors?.[layer.part.id] : undefined;
        // Three non-collinear contacts constrain every component of an
        // affine transform, including the authored turn or reflection.
        const { id, placement, sourceRotation, sourceMirrorX } = layer.part;
        const contact = (from, to) => assert.ok(distance(m.transformPoint(layer.matrix, from),
          m.transformPoint(registration, to)) < 1e-8, label + ': registered source point');
        if (sourceRotation || sourceMirrorX) {
          assert.equal(anchor, undefined, label);
          if (sourceRotation) rotated++;
          if (sourceMirrorX) mirrored++;
          const { pivot, degrees } = sourceRotation ?? { pivot: { x: 0, y: 0 }, degrees: 0 };
          for (const [u, v] of [[0, 0], [1, 0], [0, 1]]) {
            const from = point(placement, u, v), p = point(placement, sourceMirrorX ? 1 - u : u, v);
            const dx = p.x - pivot.x, dy = p.y - pivot.y;
            const angle = Math.atan2(dy, dx) + degrees * Math.PI / 180, radius = Math.hypot(dx, dy);
            contact(from, { x: pivot.x + radius * Math.cos(angle), y: pivot.y + radius * Math.sin(angle) });
          }
          continue;
        }
        if (id === 'observations-hornhead-mask' || id === 'observations-spiked-tail-mask') {
          const head = layers.find(item => item.part.slot === 'head').part;
          assert.equal(head.variantId, layer.part.variantId);
          assert.equal(head.bone, layer.part.bone);
          measuredMasks.add(id);
          if (id === 'observations-hornhead-mask') {
            contact(point(placement, .3533, .592), point(head.placement, .35, .55));
            contact(point(placement, .7124, .592), point(head.placement, .66, .55));
            contact(point(placement, .53285, .985), point(head.placement, .505, .83));
          } else {
            const mouth = point(head.placement, .505, .694), centre = point(placement, .5, .52);
            for (const [x, y] of [[0, 0], [1, 0], [0, 1]])
              contact({ x: centre.x + x, y: centre.y + y }, { x: mouth.x + x, y: mouth.y + y });
          }
          continue;
        }
        if (!anchor) {
          assert.deepEqual(layer.matrix, registration, label);
          continue;
        }
        // A carried cannon retains its torso orientation/scale while its
        // authored attachment point follows the active shoulder. Verify that
        // geometric constraint instead of duplicating the offset formula.
        for (const key of ['a', 'b', 'c', 'd']) assert.equal(layer.matrix[key], registration[key], label + '.' + key);
        const attachment = m.HUNTER_RIG_BIND_POINTS[anchor];
        const local = m.transformPoint(m.invertAffine(source.bones[anchor]), attachment);
        const shoulder = m.transformPoint(frame.bones[anchor], local);
        assert.ok(distance(m.transformPoint(layer.matrix, attachment), shoulder) < 1e-8, label + ': shoulder contact');
        linkedContacts++;
      }
    }
  }
  assert.ok(rotated > 0 && mirrored > 0, 'The installed atlas includes authored turns and reflections.');
  assert.equal(measuredMasks.size, 2, 'Both V264 facial registrations are exercised.');
  assert.ok(collectionParts > 0, 'The fixture includes equipment authored independently of its recipient body.');
  assert.ok(linkedContacts > 0, 'The fixture exercises explicit shoulder attachments.');
});

test('borrowed limbs reach both recipient joints through locomotion, airborne poses and mirrored world scaling', () => {
  let cases = 0, greatestOldGap = 0;
  for (const target of candidates) for (const donor of candidates.filter(id => id !== target)) {
    const appearance = graft(target, donor);
    const source = m.retargetUserHunterRigFrame(selected(donor), bind);
    for (const pose of ['idle', 'walk', 'run', 'jump', 'fall', 'climb', 'extract']) for (const facing of [-1, 1]) {
      const input = m.solveHunterRig({ pose, facing, phase: .31, speed: 180, verticalVelocity: -120,
        extractionProgress: .4, worldX: 310, worldY: -120, scale: 1.7 });
      const frame = m.retargetUserHunterRigFrame(appearance, input);
      for (const layer of m.userHunterVariantLayers(appearance, input).filter(layer => limbSlots.includes(layer.part.slot))) {
        const distal = m.USER_HUNTER_DISTAL_JOINTS_V251[layer.part.bone];
        const from = origin(source.bones[layer.part.bone]), end = origin(source.bones[distal]);
        const targetStart = origin(frame.bones[layer.part.bone]), targetEnd = origin(frame.bones[distal]);
        assert.ok(distance(m.transformPoint(layer.matrix, from), targetStart) < 1e-8, layer.part.id + ': proximal joint');
        assert.ok(distance(m.transformPoint(layer.matrix, end), targetEnd) < 1e-8, layer.part.id + ': distal joint');
        greatestOldGap = Math.max(greatestOldGap, distance(m.transformPoint(
          m.relativeBoneMatrix(frame, source, layer.part.bone), end), targetEnd));
        const determinant = layer.matrix.a * layer.matrix.d - layer.matrix.b * layer.matrix.c;
        assert.equal(Math.sign(determinant), facing, 'The geometry follows the recipient reflection');
        cases++;
      }
    }
  }
  assert.equal(cases, 2240);
  assert.ok(greatestOldGap > 20, 'The cases exercise real mismatched limb lengths, not identical fixtures');
});

test('limb armour uses the same fit as its borrowed anatomy; head and torso keep their source registration', () => {
  let appearance = graft('observations-spiked-tail', 'observations-hornhead');
  const donor = m.userHunterVariantParts(selected('observations-hornhead'));
  for (const part of donor.filter(part => ['gauntlet-front', 'greave-front', 'chest', 'head'].includes(part.slot)))
    appearance = m.selectUserHunterPart(appearance, part.slot, part.id);
  const frame = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose: 'run', facing: -1, phase: .2, speed: 220 }));
  const source = m.retargetUserHunterRigFrame(selected('observations-hornhead'), bind);
  const layers = m.userHunterVariantLayers(appearance, frame);
  for (const [armour, anatomy] of [['gauntlet-front', 'forearm-front'], ['greave-front', 'shin-front']]) {
    assert.deepEqual(layers.find(layer => layer.part.slot === armour).matrix,
      layers.find(layer => layer.part.slot === anatomy).matrix);
  }
  for (const slot of ['chest', 'head']) {
    const layer = layers.find(layer => layer.part.slot === slot);
    assert.deepEqual(layer.matrix, m.relativeBoneMatrix(frame, source, layer.part.bone));
  }
});

test('a saved mixed body keeps its selection and both production renderers consume the fitted transforms', () => {
  const appearance = graft('observations-bone-crown', 'observations-spiked-tail');
  const restored = m.normalizeSave(JSON.parse(JSON.stringify({ ...save, appearance })));
  assert.deepEqual(restored.appearance.userVariant, appearance.userVariant);
  assert.deepEqual(restored.inventory, save.inventory);
  assert.deepEqual(restored.loadout, save.loadout);
  const input = m.solveHunterRig({ pose: 'run', facing: -1, phase: .34, speed: 240 });
  const layers = m.userHunterVariantLayers(appearance, input);
  const canvas = m.traversalAvatarLayersV246({ appearance, armorId: 'hunter', weaponIds: [] }, input);
  const html = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance, armorId: 'hunter',
    weaponIds: [], gearIds: [], pose: 'run', facing: -1, phase: .34, speed: 240, size: 256, maskWorn: true }));
  for (const layer of layers) {
    assert.deepEqual(canvas.find(item => item.id === layer.part.id).matrix, layer.matrix);
    const wrapper = html.match(new RegExp(`<span[^>]*data-rig-placement="user-variant-${layer.part.slot}"[^>]*>`));
    assert.ok(wrapper, layer.part.slot);
    const css = wrapper[0].match(/transform:translate\(([-.\d]+)%, ([-.\d]+)%\) matrix\(([-.\d, ]+)\)/);
    assert.ok(css, wrapper[0]);
    const [a, b, c, d] = css[3].split(',').map(Number);
    for (const [key, value] of Object.entries({ a, b, c, d, e: Number(css[1]) * 2.56, f: Number(css[2]) * 3.84 }))
      assert.ok(Math.abs(value - layer.matrix[key]) < .000003, layer.part.id + '.' + key);
  }
});

test('degenerate foreign segment measurements keep a finite legacy registration', () => {
  const source = structuredClone(bind);
  source.bones.handFront = { ...source.bones.armFrontLower };
  const result = m.fitUserHunterForeignPartV251(bind, source, 'armFrontLower');
  assert.deepEqual(result, m.relativeBoneMatrix(bind, source, 'armFrontLower'));
  assert.ok(Object.values(result).every(Number.isFinite));
});
