import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/homeworldTraversalRiderV246';
export * from './app/game/homeworldTraversalAvatarV246';
export * from './app/game/hunterWorldMorphologyV1';
export * from './app/game/hunterRig';
export * from './app/game/hunterMountedPose';
export * from './app/game/userHunterVariants';
export * from './app/game/hunterVisuals';
export {defaultSave} from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', compiled.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const base = m.defaultSave('2026-12-08T00:00:00.000Z').appearance;
const visual = appearance => ({ appearance, armorId: 'berserker', weaponIds: ['wristblades', 'plasma-caster', 'combistick'], gauntletVariantId: 'city-hunter' });
const bind = m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });
const morphs = ['classic', 'elder', 'super', 'feral', 'huntress', 'young'];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('all six bodies retain their own anatomy, worn mask, registered armour and selected wrist computer', () => {
  for (const bodyMorphId of morphs) {
    const appearance = { ...base, bodyMorphId, biomaskId: 'jungle' };
    const layers = m.traversalAvatarLayersV246(visual(appearance), bind);
    const body = layers.filter(layer => layer.id.startsWith('body-'));
    assert.equal(body.length, 15, bodyMorphId);
    for (const layer of body) {
      const part = layer.id.slice(5);
      assert.equal(layer.src, m.hunterBodyPartPath(bodyMorphId, part, appearance.headStyleId, appearance.biomaskId));
      assert.deepEqual(layer.placement, m.hunterBodyPartPlacement(bodyMorphId, part, appearance.headStyleId));
    }
    assert.equal(layers.find(layer => layer.id === 'biomask').src, m.hunterMaskRigPath('jungle'));
    assert.ok(layers.some(layer => layer.src.includes('/city-hunter/base.svg')));
    assert.ok(layers.some(layer => layer.id.endsWith('-wrap') && layer.maskSrc), 'limb plates wrap their body silhouette');
  }
});

test('user cutouts and a removed mask survive free-roam and mounted selection without a native body substitute', () => {
  for (const id of ['series02-rhino-rider', 'series02-biomech-rider']) {
    let appearance = m.selectUserHunterVariant(base, id);
    appearance = { ...appearance, biomaskId: null };
    const userMask = m.userHunterVariantParts(appearance).find(part => part.slot === 'mask');
    if (userMask) assert.ok(m.traversalAvatarLayersV246(visual(appearance), bind).some(layer => layer.id === userMask.id),
      'A selected user mask does not depend on the unrelated native biomask ID');
    appearance = m.selectUserHunterPart(appearance, 'mask', null);
    const before = JSON.stringify(appearance);
    for (const mounted of [false, true]) {
      const layers = m.traversalAvatarLayersV246(visual(appearance), bind, mounted);
      const selected = m.userHunterVariantParts(appearance);
      assert.ok(layers.some(layer => selected.some(part => part.id === layer.id)), id);
      assert.ok(!layers.some(layer => layer.id.startsWith('body-')));
      assert.ok(!layers.some(layer => layer.id.includes('-mask')));
      assert.equal(JSON.stringify(appearance), before);
    }
  }
});

test('transport art belongs to the selected identity; unsupported IDs never borrow Kha-rha or skimmer', () => {
  assert.equal(m.traversalTransportArtV246('not-a-mount', 'mount'), null);
  assert.equal(m.traversalTransportArtV246('not-a-vehicle', 'vehicle'), null);
  assert.ok(m.traversalTransportArtV246('ice_fang', 'mount').src.includes('ice_fang'));
  assert.equal(m.traversalTransportArtV246('ice_fang', 'mount').calibration, 'profile-sockets');
  assert.equal(m.traversalTransportArtV246('sand_skimmer', 'vehicle').calibration, 'native-sockets');
});

test('seat and both feet stay attached across six bodies, builds, speeds and 16 transport headings', () => {
  let worstHandError = 0;
  for (const bodyMorphId of morphs) for (const bodyBuildIdV180 of ['balanced', 'lean', 'colossal']) {
    const appearance = { ...base, bodyMorphId, bodyBuildIdV180 }, size = m.hunterWorldMorphologyV1(appearance);
    for (const model of ['sand_skimmer', 'kha_rha']) for (let turn = 0; turn < 16; turn++) for (const speed of [0, 100, 200]) {
      const art = m.traversalTransportArtV246(model, model === 'kha_rha' ? 'mount' : 'vehicle');
      const geometry = m.traversalTransportGeometryV246(art, model === 'kha_rha' ? 683 : 960, 1024, turn * Math.PI / 8, 1, { x: 100, y: 200 });
      const pose = m.traversalMountedPoseV246(appearance, art, geometry, speed, 0, false, size.heightScale, size.widthScale);
      assert.ok(distance(pose.contacts.saddle, geometry.point(art.saddle)) < 1e-8, `${bodyMorphId}/${model}/${turn}: pelvis`);
      for (const key of ['footBack', 'footFront']) assert.ok(pose.contactError[key] < .4, `${bodyMorphId}/${model}/${turn}: ${key}`);
      worstHandError = Math.max(worstHandError, pose.contactError.handBack, pose.contactError.handFront);
      assert.ok(pose.contactError.handBack < 2.1 && pose.contactError.handFront < 2.1, `${bodyMorphId}/${model}/${turn}: grips`);
    }
  }
  // Error is a measured tolerance, not a claim that the original 3/4 art has an overhead view.
  assert.ok(worstHandError > 0);
});

test('body, armour and grip layers belong to exactly one mounted depth pass', () => {
  for (const bodyMorphId of morphs) {
    const layers = m.traversalAvatarLayersV246(visual({ ...base, bodyMorphId }), bind, true);
    for (const layer of layers) assert.equal(['near', 'far', 'grip'].filter(pass => m.hunterMountedBoneVisible(layer.bone, pass)).length, 1, layer.id);
    assert.ok(layers.some(layer => m.hunterMountedBoneVisible(layer.bone, 'grip')));
    assert.ok(layers.some(layer => m.hunterMountedBoneVisible(layer.bone, 'far')));
  }
});

test('selected trophy adornments remain attached to the pelvis during traversal', () => {
  const appearance = { ...base, trophyAdornmentId: 'skull-spine' };
  for (const mounted of [false, true]) {
    const layers = m.traversalAvatarLayersV246(visual(appearance), bind, mounted).filter(layer => layer.id.startsWith('trophy-'));
    assert.deepEqual(layers.map(layer => layer.id), ['trophy-spine', 'trophy-skull', 'trophy-bindings']);
    assert.ok(layers.every(layer => layer.bone === 'pelvis'));
  }
});

test('reduced motion is deterministic and does not change the stored appearance', () => {
  const appearance = { ...base, bodyMorphId: 'super', bodyBuildIdV180: 'colossal' }, before = JSON.stringify(appearance);
  const art = m.traversalTransportArtV246('kha_rha', 'mount');
  const geometry = m.traversalTransportGeometryV246(art, 683, 1024, 2.3, 1, { x: 80, y: 130 });
  const size = m.hunterWorldMorphologyV1(appearance);
  const idle = m.traversalMountedPoseV246(appearance, art, geometry, 0, 0, true, size.heightScale, size.widthScale);
  const later = m.traversalMountedPoseV246(appearance, art, geometry, 200, 820, true, size.heightScale, size.widthScale);
  assert.deepEqual(idle, later); assert.equal(JSON.stringify(appearance), before);
});
