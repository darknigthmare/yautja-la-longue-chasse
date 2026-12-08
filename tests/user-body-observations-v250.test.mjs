import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import sharp from 'sharp';

const root = new URL('../', import.meta.url).pathname;
const bundled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: [
  "export * from './app/game/hunterMorphologyAssetsV250';",
  "export * from './app/game/hunterMorphologyProfilesV185';",
  "export * from './app/game/userHunterVariants';",
  "export * from './app/game/hunterAppearanceControlsV178';",
  "export * from './app/game/hunterRig';",
  "export * from './app/game/hunterWorldMorphologyV1';",
  "export * from './app/game/homeworldTraversalRiderV246';",
  "export * from './app/game/homeworldTraversalAvatarV246';",
  "export {defaultSave, normalizeSave} from './app/game/save';",
  "export {PRODUCED_ARSENAL} from './app/game/producedArsenal';",
].join('\n') }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' });
const m = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const records = ['spiked-tail', 'hornhead', 'bone-crown'].map(name => JSON.parse(readFileSync(
  root + 'production/user-body-observations-20261208/' + name + '/compiled/observations-' + name + '.json', 'utf8')));
const ids = new Set(records.map(record => record.variant.id));
const base = m.defaultSave('2026-12-08T00:00:00.000Z');
const hash = data => createHash('sha256').update(data).digest('hex');

test('three supplied references resolve to their own complete modular bodies and measured skeletons', () => {
  assert.equal(Object.keys(m.HUNTER_MORPHOLOGY_ASSETS_V250).length, 3);
  const bodyHashes = new Set();
  for (const [profileId, variantId] of Object.entries(m.HUNTER_MORPHOLOGY_ASSETS_V250)) {
    const variant = m.hunterMorphologyVariantV250(profileId);
    assert.ok(variant, profileId);
    assert.equal(variant.id, variantId);
    assert.ok(ids.has(variant.id));
    assert.equal(variant.artStatus, 'generated-unvalidated');
    assert.equal(m.hunterMorphologyProfileV185(profileId).assetStatus, 'generated-modular-awaiting-art-review');
    const appearance = m.applyHunterMorphologyProfileV185(base.appearance, profileId);
    const parts = m.userHunterVariantParts(appearance);
    const anatomy = parts.filter(part => m.USER_HUNTER_BODY_SLOTS.includes(part.slot));
    assert.deepEqual(new Set(anatomy.map(part => part.slot)), new Set(m.USER_HUNTER_BODY_SLOTS));
    assert.equal(anatomy.length, 15);
    assert.ok(anatomy.every(part => !part.removable && part.variantId === variantId));
    assert.ok(parts.some(part => part.slot === 'mask' && part.removable));
    assert.deepEqual(new Set(Object.keys(variant.bindPoints)), new Set(['root', ...anatomy.map(part => part.bone)]),
      'Every anatomy joint is measured; optional weapon bones retain their existing contract');
    assert.notDeepEqual(variant.bindPoints, m.HUNTER_RIG_BIND_POINTS, 'Measured joints must not use a generic renamed body');
    bodyHashes.add(hash(readFileSync(root + 'public/assets/user-variants/' + variantId + '/body-source.png')));
    for (const weaponId of variant.weaponEntryIds) assert.ok(m.PRODUCED_ARSENAL.some(entry => entry.id === weaponId), weaponId);
  }
  assert.equal(bodyHashes.size, 3, 'Each body keeps its own source drawing');
  for (const id of [null, {}, '__proto__', 'missing', 'assassin-upgrade-screen']) assert.equal(m.hunterMorphologyVariantV250(id), null);
  const concept = m.hunterMorphologyProfileV185('bone-crown-user-reference');
  assert.equal(concept.classType, 'user-reference-design');
  assert.equal(concept.sourceUrls.length, 0, 'No invented official origin for the supplied illustration');
});

test('actual exported PNGs retain transparency, anatomy and the exporter pixel evidence', async () => {
  for (const record of records) {
    assert.equal(record.verification.bodyPartCount, 15);
    assert.equal(record.verification.bodyReconstructionMaxRGBAError, 0);
    for (const src of [record.variant.fullBodySrc, record.variant.referenceSrc, ...record.parts.map(part => part.src)]) {
      assert.ok(existsSync(root + 'public' + src), src);
    }
    for (const part of record.parts) {
      const file = root + 'public' + part.src;
      const meta = await sharp(file).metadata();
      assert.ok(meta.width > 0 && meta.height > 0 && meta.hasAlpha, part.id);
      const stats = await sharp(file).stats();
      assert.equal(stats.channels.at(-1).min, 0, part.id + ': transparent margin');
      assert.ok(stats.channels.at(-1).max > 0, part.id + ': visible artwork');
      const evidence = record.verification.assets?.find(asset => asset.path === 'public' + part.src);
      if (evidence) assert.equal(hash(readFileSync(file)), evidence.sha256, part.id + ': exported pixels unchanged');
    }
  }
});

test('explicit profile selection replaces an unrelated body and persists without granting combat items', () => {
  const unrelated = m.selectUserHunterVariant(base.appearance, 'series02-rhino-rider');
  const previous = JSON.stringify(unrelated);
  for (const [profileId, variantId] of Object.entries(m.HUNTER_MORPHOLOGY_ASSETS_V250)) {
    const selected = m.applyHunterMorphologyProfileV185(unrelated, profileId);
    assert.equal(selected.userVariant.variantId, variantId);
    assert.deepEqual(selected.userVariant.partOverrides, {});
    const restored = m.normalizeSave(JSON.parse(JSON.stringify({ ...base, appearance: selected })));
    assert.equal(restored.appearance.morphologyProfileIdV185, profileId);
    assert.deepEqual(restored.appearance.userVariant, selected.userVariant);
    assert.deepEqual(restored.inventory, base.inventory);
    assert.deepEqual(restored.loadout, base.loadout);
    const native = m.applyHunterMorphologyProfileV185(selected, 'super-berserker-screen');
    assert.equal(native.userVariant, undefined);
    assert.equal(native.bodyMorphId, 'super');
  }
  assert.equal(JSON.stringify(unrelated), previous);
});

test('native anatomy selection becomes visible and old saves keep their original art until an explicit choice', () => {
  const oldAppearance = { ...m.selectUserHunterVariant(base.appearance, 'series02-rhino-rider'),
    morphologyProfileIdV185: 'spiked-tail-kenner' };
  const restored = m.normalizeSave(JSON.parse(JSON.stringify({ ...base, appearance: oldAppearance })));
  assert.equal(restored.appearance.userVariant.variantId, 'series02-rhino-rider');
  const selected = m.applyHunterMorphologyProfileV185(base.appearance, 'spiked-tail-kenner');
  for (const bodyMorphId of ['classic', 'super', 'young']) {
    const native = m.selectHunterBodyV178(selected, bodyMorphId);
    assert.equal(native.userVariant, undefined);
    assert.equal(native.morphologyProfileIdV185, undefined);
    assert.equal(native.bodyMorphId, bodyMorphId);
    assert.equal(native.biomaskId, selected.biomaskId);
  }
  assert.equal(m.selectHunterBodyV178(selected, 'missing'), selected);
});

test('mask and armour can be removed without losing the underlying body or its mounted anatomy', () => {
  const frame = m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });
  for (const profileId of Object.keys(m.HUNTER_MORPHOLOGY_ASSETS_V250)) {
    let appearance = m.applyHunterMorphologyProfileV185(base.appearance, profileId);
    for (const slot of m.USER_HUNTER_EQUIPMENT_SLOTS) appearance = m.selectUserHunterPart(appearance, slot, null);
    assert.equal(m.userHunterVariantParts(appearance).length, 15);
    assert.equal(m.selectUserHunterPart(appearance, 'head', null), appearance);
    for (const mounted of [false, true]) {
      const layers = m.traversalAvatarLayersV246({ appearance, armorId: 'scout', weaponIds: [] }, frame, mounted);
      for (const part of m.userHunterVariantParts(appearance)) assert.ok(layers.some(layer => layer.id === part.id), part.id);
      assert.ok(!layers.some(layer => layer.id.startsWith('body-') || layer.id.endsWith('-mask')));
      for (const layer of layers) assert.ok(Object.values(layer.matrix).every(Number.isFinite), layer.id);
    }
  }
});

test('new body proportions retain saddle, hands and feet through transport turns and animation phases', () => {
  for (const profileId of Object.keys(m.HUNTER_MORPHOLOGY_ASSETS_V250)) {
    const appearance = m.applyHunterMorphologyProfileV185(base.appearance, profileId);
    const size = m.hunterWorldMorphologyV1(appearance);
    for (const modelId of ['sand_skimmer', 'kha_rha']) for (let turn = 0; turn < 16; turn++) for (const speed of [0, 100, 200]) {
      const art = m.traversalTransportArtV246(modelId, modelId === 'kha_rha' ? 'mount' : 'vehicle');
      const geometry = m.traversalTransportGeometryV246(art, modelId === 'kha_rha' ? 683 : 960, 1024, turn * Math.PI / 8, 1, { x: 100, y: 200 });
      const pose = m.traversalMountedPoseV246(appearance, art, geometry, speed, turn * 13, false, size.heightScale, size.widthScale);
      const saddle = geometry.point(art.saddle);
      assert.ok(Math.hypot(pose.contacts.saddle.x - saddle.x, pose.contacts.saddle.y - saddle.y) < 1e-8);
      for (const key of ['footBack', 'footFront']) assert.ok(pose.contactError[key] < .4, profileId + '/' + modelId + '/' + turn + ':' + key);
      for (const key of ['handBack', 'handFront']) assert.ok(pose.contactError[key] < 3.5, profileId + '/' + modelId + '/' + turn + ':' + key + '=' + pose.contactError[key]);
    }
  }
});
