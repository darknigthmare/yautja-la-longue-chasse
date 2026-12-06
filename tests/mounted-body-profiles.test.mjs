import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
 export * from './app/game/mountedBodyProfiles';
 export * from './app/game/hunterMountedPose';
 export * from './app/game/userHunterMountAnimations';
 export * from './app/game/userHunterVariants';
 export * from './app/game/hunterRig';
 export * from './app/game/hunterMountedCarry';
 export {defaultSave,normalizeSave} from './app/game/save';
 export {HunterRigPreview} from './app/game/HunterRigPreview';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', jsx: 'automatic', write: false,
  outfile: 'profiles.cjs', logLevel: 'silent', external: ['/game/*', '/assets/*'] });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const raw = JSON.parse(readFileSync(root + 'app/game/data/mountedHunterBodyProfiles.json', 'utf8'));
const appearance = m.defaultSave('2026-12-06T00:00:00.000Z').appearance;
const selected = m.selectUserHunterVariant(appearance, 'series02-biomech-rider');
const solve = (mount, source, extras = {}) => m.solveMountedHunterPose({ appearance: selected, anchors: source.anchors,
  riderScale: mount.riderScale, canvasWidth: mount.frameWidth, ...extras });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('only the complete delivered owner profile activates and every cut has its real dimensions and alpha', async () => {
  assert.deepEqual(m.MOUNTED_BODY_PROFILES.map(profile => profile.ownerId), ['series02-biomech-rider']);
  const profile = m.MOUNTED_BODY_PROFILES[0];
  assert.equal(profile.layers.length, 8);
  for (const layer of profile.layers) {
    const { data, info } = await sharp(root + 'public' + layer.src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, layer.width); assert.equal(info.height, layer.height);
    let opaque = 0;
    for (let pixel = 3; pixel < data.length; pixel += 4) if (data[pixel] > 128) opaque++;
    assert.ok(opaque > 10, `${layer.sourcePartId} cannot be blank`);
    assert.ok(Math.abs(layer.placement.width / info.width - layer.placement.height / info.height) < .00005);
  }
  for (const breakIt of [candidate => candidate.profiles[0].layers.pop(),
    candidate => { candidate.profiles[0].layers[0].sourcePartId = 'series02-rhino-rider-torso'; },
    candidate => { candidate.profiles[0].layers[0].placement.width *= 1.15; },
    candidate => { candidate.profiles[0].sourceBindPoints.pelvis.x += 3; },
    candidate => { candidate.profiles[0].sourceBindPoints.armBackUpper.x = NaN; },
    candidate => { candidate.profiles[0].layers[0].src = '/assets/mounted-body-profiles/other/torso.png'; }]) {
    const candidate = structuredClone(raw); breakIt(candidate);
    assert.equal(m.compileMountedBodyProfiles(candidate).length, 0, 'a broken bundle cannot become a partial projection');
  }
});

test('missing profiles and unsupported borrowed pieces retain the entire original view without changing save selections', () => {
  const profile = m.mountedBodyProfileFor(selected);
  assert.ok(profile);
  for (const bodyMorphId of ['classic', 'elder', 'super', 'feral', 'huntress', 'young'])
    assert.equal(m.mountedBodyProfileFor({ ...appearance, bodyMorphId }), null);
  assert.equal(m.mountedBodyProfileFor(m.selectUserHunterVariant(appearance, 'series02-rhino-rider')), null);
  let removed = selected;
  for (const slot of ['chest', 'belt', 'shoulder-back', 'shoulder-front']) removed = m.selectUserHunterPart(removed, slot, null);
  assert.ok(m.mountedBodyProfileFor(removed), 'removed clothing is optional when the full source bundle exists');
  const forbidden = m.selectUserHunterPart(selected, 'chest', 'series02-rhino-rider-chest');
  const falmer = m.USER_HUNTER_PARTS.find(part => part.slot === 'mask' && part.id.includes('falmer'));
  assert.ok(falmer);
  for (const current of [forbidden, m.selectUserHunterPart(selected, 'mask', falmer.id)]) {
    const before = JSON.stringify(current);
    assert.equal(m.mountedBodyProfileFor(current), null);
    assert.deepEqual(m.mountedBodyProfileAssets(current), []);
    assert.equal(JSON.stringify(current), before);
  }
  assert.equal(removed.userVariant.partOverrides.chest, null);
  assert.equal(forbidden.userVariant.partOverrides.chest, 'series02-rhino-rider-chest');
});

test('all profile poses preserve limb lengths, reach the same contacts and keep the cannon support attached', () => {
  const attachments = new Set(['head', 'armBackUpper', 'armFrontUpper', 'legBackUpper', 'legFrontUpper', 'casterShoulderMount']);
  for (const mount of m.USER_HUNTER_MOUNT_ANIMATIONS) for (const clip of mount.clips)
    for (const [index, source] of clip.frames.entries()) for (const facing of [1, -1]) {
      const phase = index / clip.frames.length;
      const extra = { action: clip.id, phase, facing, hurtAmount: clip.id === 'hurt' ? Math.sin(phase * Math.PI) : 0 };
      const original = solve(mount, source, { ...extra, bodyProfile: false });
      const posed = solve(mount, source, extra);
      assert.equal(posed.bodyProfileAmount, 1);
      assert.ok(Math.max(...Object.values(posed.contactError)) < .05, `${mount.id}/${clip.id}/${index}/${facing}`);
      for (const bone of m.HUNTER_RIG_BONE_ORDER.filter(bone => bone !== 'root' && !attachments.has(bone))) {
        assert.equal(posed.frame.localMatrices[bone].e, original.frame.localMatrices[bone].e, `${bone}: source x preserved`);
        assert.equal(posed.frame.localMatrices[bone].f, original.frame.localMatrices[bone].f, `${bone}: source y preserved`);
      }
      for (const axis of ['e', 'f']) assert.ok(Math.abs(
        (posed.frame.localMatrices.casterShoulderMount[axis] - original.frame.localMatrices.casterShoulderMount[axis])
        - (posed.frame.localMatrices.armBackUpper[axis] - original.frame.localMatrices.armBackUpper[axis])) < 1e-8);
      for (const joint of ['armBackLower', 'handBack', 'armFrontLower', 'handFront', 'legBackLower', 'footBack', 'legFrontLower', 'footFront'])
        assert.equal(Math.hypot(posed.frame.localMatrices[joint].e, posed.frame.localMatrices[joint].f),
          Math.hypot(original.frame.localMatrices[joint].e, original.frame.localMatrices[joint].f));
    }
});

test('low-A source pivots align once with the live profile skeleton and selected weapons retain model identity', () => {
  const mount = m.USER_HUNTER_MOUNT_ANIMATIONS[1], source = mount.clips[0].frames[0];
  const pose = solve(mount, source), original = solve(mount, source, { bodyProfile: false });
  const profile = m.mountedBodyProfileFor(selected);
  const layers = m.mountedBodyProfileLayers(m.userHunterVariantLayers(selected, pose.frame), pose.frame, profile, 1);
  for (const layer of layers.filter(layer => layer.part.src.startsWith('/assets/mounted-body-profiles/'))) {
    const pivot = profile.sourceBindPoints[layer.part.bone];
    const projected = m.transformPoint(layer.matrix, pivot);
    const target = pose.frame.bones[layer.part.bone];
    assert.ok(distance(projected, { x: target.e, y: target.f }) < 1e-6, layer.part.id);
    assert.equal(layer.opacity, 1);
    assert.ok(layer.part.id.startsWith(profile.ownerId), 'the visible slot retains its original owner identity');
  }
  const before = m.mountedHunterCarryLayers(selected, ['combistick', 'smart-disc'], original.frame);
  const after = m.mountedHunterCarryLayers(selected, ['combistick', 'smart-disc'], pose.frame);
  assert.deepEqual(after.map(({ equipmentId, assetId, state, sourceScale }) => ({ equipmentId, assetId, state, sourceScale })),
    before.map(({ equipmentId, assetId, state, sourceScale }) => ({ equipmentId, assetId, state, sourceScale })));
});

test('the original on-foot state is exact and the art/attachment blend is continuous at both ends', () => {
  const mount = m.USER_HUNTER_MOUNT_ANIMATIONS[1], source = mount.clips[0].frames[0];
  const ground = solve(mount, source, { seatAmount: 0 });
  assert.deepEqual(ground, solve(mount, source, { seatAmount: 0, bodyProfile: false }));
  for (const threshold of [0, .03, .06, .62, 1]) {
    const left = solve(mount, source, { seatAmount: Math.max(0, threshold - 1e-7) });
    const right = solve(mount, source, { seatAmount: Math.min(1, threshold + 1e-7) });
    assert.ok(Math.abs(left.bodyProfileAmount - right.bodyProfileAmount) < 1e-6);
    for (const bone of m.HUNTER_RIG_BONE_ORDER) assert.ok(Math.hypot(left.frame.bones[bone].e - right.frame.bones[bone].e,
      left.frame.bones[bone].f - right.frame.bones[bone].f) < .001, `${threshold}/${bone}: no skeleton snap`);
  }
  const pose = solve(mount, source, { seatAmount: .8 });
  const weight = pose.bodyProfileAmount;
  const html = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance: selected, armorId: 'hunter',
    weaponIds: [], gearIds: [], rigFrame: pose.frame, mountedBodyProfileAmount: weight }));
  assert.ok(html.includes('series02-biomech-rider-torso:original'));
  assert.ok(html.includes('series02-biomech-rider-torso:mounted-three-quarter'));
  assert.ok(weight > 0 && weight < 1);
  assert.equal(selected.userVariant.variantId, 'series02-biomech-rider');
});

test('the far elbow passes through true extension before gripping and reverses the same path without stretching', () => {
  for (const mount of m.USER_HUNTER_MOUNT_ANIMATIONS) for (const clip of mount.clips) for (const source of clip.frames) {
    const origin = solve(mount, source, { seatAmount: 0 });
    const expectedLengths = ['armFrontLower', 'handFront'].map(bone => Math.hypot(
      origin.frame.localMatrices[bone].e, origin.frame.localMatrices[bone].f) * mount.riderScale);
    const poses = [0, .015, .03, .045, .06, .3, .6, 1].map(seatAmount => solve(mount, source, { seatAmount }));
    const full = poses[2].frame.bones;
    assert.ok(Math.abs(Math.hypot(full.handFront.e - full.armFrontUpper.e, full.handFront.f - full.armFrontUpper.f)
      - expectedLengths[0] - expectedLengths[1]) < 1e-6, 'The branches meet only at a genuinely straight arm');
    for (const pose of poses) {
      const { armFrontUpper: shoulder, armFrontLower: elbow, handFront: wrist } = pose.frame.bones;
      assert.ok(Math.abs(Math.hypot(elbow.e - shoulder.e, elbow.f - shoulder.f) - expectedLengths[0]) < 1e-6);
      assert.ok(Math.abs(Math.hypot(wrist.e - elbow.e, wrist.f - elbow.f) - expectedLengths[1]) < 1e-6);
      assert.ok(pose.contactError.handBack < .05);
      assert.deepEqual(solve(mount, source, { seatAmount: pose.seatAmount, action: 'dismount' }).frame.bones,
        solve(mount, source, { seatAmount: pose.seatAmount, action: 'mount' }).frame.bones, 'Installation path is reversible');
      if (pose.seatAmount >= .6) assert.deepEqual(pose.targets.handBack, source.anchors.handBack, 'The closed far hand remains on its original anchor');
    }
    const final = poses.at(-1).frame.bones;
    const upperAngle = Math.atan2(final.armFrontLower.f - final.armFrontUpper.f, final.armFrontLower.e - final.armFrontUpper.e);
    const lowerAngle = Math.atan2(final.handFront.f - final.armFrontLower.f, final.handFront.e - final.armFrontLower.e);
    assert.ok(Math.atan2(Math.sin(lowerAngle - upperAngle), Math.cos(lowerAngle - upperAngle)) < 0, 'Far elbow bends down beside the torso');
  }
});
