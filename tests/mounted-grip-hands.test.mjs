import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
  export * from './app/game/mountedGripHands';
  export * from './app/game/hunterMountedPose';
  export * from './app/game/hunterRig';
  export * from './app/game/userHunterVariants';
  export * from './app/game/userHunterMountAnimations';
  export {defaultSave} from './app/game/save';
  export {HunterRigPreview} from './app/game/HunterRigPreview';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', jsx: 'automatic', write: false,
  outfile: 'mounted-grip.cjs', logLevel: 'silent', external: ['/game/*', '/assets/*'] });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const appearance = m.defaultSave('2026-12-06T00:00:00.000Z').appearance;
const natives = ['classic', 'elder', 'super', 'feral', 'huntress', 'young'];
const riders = [...natives.map(bodyMorphId => ({ id: bodyMorphId, appearance: { ...appearance, bodyMorphId } })),
  ...['series02-rhino-rider', 'series02-biomech-rider'].map(id => ({ id, appearance: m.selectUserHunterVariant(appearance, id) }))];
const bind = m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0, aimAngle: 0 });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const markup = (current, pose, mountedGripHands) => renderToStaticMarkup(createElement(m.HunterRigPreview,
  { appearance: current, armorId: 'hunter', weaponIds: [], gearIds: [], rigFrame: pose.frame, mountedGripHands }));

test('the eight supported owners each have two registered, uniformly scaled painted grip hands', async () => {
  assert.equal(m.MOUNTED_GRIP_HANDS.length, 16, 'all native bodies and the two associated riders need their own pair');
  for (const rider of riders) {
    const selected = m.mountedGripHandSelections(rider.appearance);
    assert.equal(selected.length, 2, rider.id);
    for (const { asset } of selected) {
      assert.equal(asset.ownerId, rider.id);
      const { data, info } = await sharp(root + 'public' + asset.src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      assert.equal(info.width, asset.width); assert.equal(info.height, asset.height);
      const x = Math.floor(asset.contactSource.x), y = Math.floor(asset.contactSource.y);
      assert.ok(data[(y * info.width + x) * 4 + 3] > 64, `${asset.id}: the contact must lie on a real painted finger`);
      assert.ok(Math.abs(asset.placement.width / info.width - asset.placement.height / info.height) < .00005);
    }
  }
  const valid = { schemaVersion: 1, artStatus: 'generated-unvalidated', hands: [m.MOUNTED_GRIP_HANDS[0]] };
  assert.equal(m.compileMountedGripHands(valid).length, 1);
  for (const breakIt of [raw => { raw.hands[0].contactSource.x = -1; },
    raw => { raw.hands[0].placement.width *= 1.2; }, raw => { raw.hands[0].contactOffset.y += 1; },
    raw => { raw.hands[0].ownerId = 'unregistered-owner'; }, raw => { raw.hands[0].src = '/outside.png'; }]) {
    const raw = structuredClone(valid); breakIt(raw);
    assert.equal(m.compileMountedGripHands(raw).length, 0, 'invalid optional art must retain the selected original hand');
  }
});

test('the rendered finger pixels, not only the solver joints, touch their near and far saddle anchors in both directions', () => {
  for (const rider of riders) for (const mount of m.USER_HUNTER_MOUNT_ANIMATIONS)
    for (const clip of mount.clips) for (const [index, source] of clip.frames.entries()) for (const facing of [1, -1]) {
      const phase = index / clip.frames.length;
      const pose = m.solveMountedHunterPose({ appearance: rider.appearance, anchors: source.anchors,
        riderScale: mount.riderScale, canvasWidth: mount.frameWidth, action: clip.id, phase, facing,
        hurtAmount: clip.id === 'hurt' ? Math.sin(phase * Math.PI) : 0 });
      for (const { asset, bone } of m.mountedGripHandSelections(rider.appearance)) {
        const matrix = asset.sourcePartId
          ? m.userHunterVariantLayers(rider.appearance, pose.frame).find(layer => layer.part.id === asset.sourcePartId).matrix
          : m.relativeBoneMatrix(pose.frame, bind, bone);
        const pixel = { x: asset.placement.x + asset.contactSource.x / asset.width * asset.placement.width,
          y: asset.placement.y + asset.contactSource.y / asset.height * asset.placement.height };
        const rendered = m.transformPoint(matrix, pixel);
        const contact = bone === m.MOUNTED_CONTACT_BONES.handFront ? 'handFront' : 'handBack';
        assert.ok(distance(rendered, pose.targets[contact]) < .05,
          `${rider.id}/${mount.id}/${clip.id}/${source.id}/${facing}/${asset.slot}: painted contact misses by ${distance(rendered, pose.targets[contact])} px`);
      }
    }
});

test('closed hands replace only mounted hands and preserve native pigmentation and the original source slots', () => {
  for (const rider of riders) {
    const current = natives.includes(rider.id) ? { ...rider.appearance, chromaticsV113: { skinHex: '#427b4d' }, skinPatternIdV146: 'spots' } : rider.appearance;
    const mount = m.USER_HUNTER_MOUNT_ANIMATIONS[0], source = mount.clips[0].frames[0];
    const pose = m.solveMountedHunterPose({ appearance: current, anchors: source.anchors,
      riderScale: mount.riderScale, canvasWidth: mount.frameWidth });
    const before = JSON.stringify(current), closed = markup(current, pose, true), open = markup(current, pose, false);
    for (const { asset } of m.mountedGripHandSelections(current)) {
      assert.ok(closed.includes(`src="${asset.src}"`), `${asset.id}: actual visible image`);
      assert.ok(!open.includes(asset.src), `${asset.id}: standing/ungripped art stays original`);
      if (natives.includes(rider.id)) {
        assert.ok(closed.includes(`data-rig-slot="body-${asset.slot}"`));
        assert.ok(closed.includes(`mask-image:url(&quot;${asset.src}&quot;)`), 'the new native silhouette still receives its skin color mask');
        assert.ok(closed.includes(`<image href="${asset.src}"`), 'the new native silhouette still receives its skin pattern mask');
      }
    }
    if (rider.id === 'series02-rhino-rider') {
      assert.ok(!closed.includes('data-rig-slot="user-variant-hand-back"'), 'open anatomy cannot protrude beneath its closed glove');
      assert.ok(open.includes('data-rig-slot="user-variant-hand-back"'));
    }
    assert.equal(JSON.stringify(current), before, 'rendering does not rewrite equipment or pigment selections');
  }
  assert.equal(m.mountedHunterUsesGrip(0), false);
  assert.equal(m.mountedHunterUsesGrip(.59), false);
  assert.equal(m.mountedHunterUsesGrip(1), true);
});

test('removed and borrowed gloves keep their actual owner and fallback while supported borrowed hands use their own bind', () => {
  let current = m.selectUserHunterVariant(appearance, 'series02-rhino-rider');
  for (const side of ['back', 'front']) current = m.selectUserHunterPart(current, `glove-${side}`, null);
  assert.equal(m.mountedGripHandSelections(current).length, 0, 'a removed glove cannot return as a grip');
  for (const side of ['back', 'front']) current = m.selectUserHunterPart(current, `hand-${side}`, `series02-biomech-rider-hand-${side}`);
  const before = JSON.stringify(current), mount = m.USER_HUNTER_MOUNT_ANIMATIONS[0];
  const pose = m.solveMountedHunterPose({ appearance: current, anchors: mount.clips[0].frames[0].anchors,
    riderScale: mount.riderScale, canvasWidth: mount.frameWidth });
  assert.equal(m.mountedGripHandSelections(current).length, 2);
  for (const { asset, bone } of m.mountedGripHandSelections(current)) {
    assert.equal(asset.ownerId, 'series02-biomech-rider');
    const layer = m.userHunterVariantLayers(current, pose.frame).find(layer => layer.part.id === asset.sourcePartId);
    const painted = m.transformPoint(layer.matrix, { x: asset.placement.x + asset.contactSource.x / asset.width * asset.placement.width,
      y: asset.placement.y + asset.contactSource.y / asset.height * asset.placement.height });
    assert.ok(distance(painted, pose.targets[bone === 'handBack' ? 'handFront' : 'handBack']) < .05);
  }
  assert.equal(JSON.stringify(current), before);
  const foreignGlove = m.USER_HUNTER_PARTS.find(part => part.slot === 'glove-back'
    && !m.MOUNTED_GRIP_HANDS.some(asset => asset.sourcePartId === part.id));
  assert.ok(foreignGlove, 'the catalogue has an existing borrowed-glove fallback to exercise');
  current = m.selectUserHunterPart(current, 'glove-back', foreignGlove.id);
  assert.ok(!m.mountedGripHandSelections(current).some(hand => hand.bone === 'handBack'), 'the selected foreign glove blocks a bare grip below it');
  assert.equal(current.userVariant.partOverrides['glove-back'], foreignGlove.id);
});
