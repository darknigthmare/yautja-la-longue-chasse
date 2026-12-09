import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
  export * from './app/game/userHunterMountAnimations';
  export * from './app/game/hunterMountedPose';
  export * from './app/game/hunterRig';
  export * from './app/game/userHunterVariants';
  export * from './app/game/systems/animalAppearance';
  export {defaultSave,normalizeSave} from './app/game/save';
  export {HunterRigPreview} from './app/game/HunterRigPreview';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', target: 'es2022', jsx: 'automatic',
  write: false, outfile: 'mounted.cjs', logLevel: 'silent', external: ['/game/*', '/assets/*'] });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', compiled.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const appearance = m.defaultSave('2026-12-06T00:00:00.000Z').appearance;
const anchors = { ground: { x: 256, y: 480 }, saddle: { x: 220, y: 250 },
  handBack: { x: 260, y: 200 }, handFront: { x: 280, y: 200 }, footBack: { x: 205, y: 330 }, footFront: { x: 270, y: 340 } };
const manifest = () => ({ schemaVersion: 1, artStatus: 'generated-unvalidated', mounts: [{ id: 'series02-rhino-rider',
  name: 'Monture de contrôle', fidelityNote: 'Repères de contrôle, aucune certification artistique.', sourceFacing: 'right',
  frameWidth: 512, frameHeight: 512, riderScale: 1, registration: { ground: anchors.ground, scaleMode: 'shared-per-mount' },
  clips: ['idle', 'walk', 'run'].map(id => ({ id, fps: 10, loop: true, frames: [0, 1, 2].map(index => ({
    id: `${id}-${index}`, src: `/assets/user-variants/series02-rhino-rider/mount-animations/${id}/${index}.png`,
    width: 512, height: 512, durationMs: 100, contactSource: 'authored-interpreted', anchors,
  })) })) }] });
const solve = (extra = {}) => m.solveMountedHunterPose({ appearance, anchors, riderScale: 1, canvasWidth: 512, ...extra });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('incomplete or displaced animation cycles cannot become a selected visual pack', () => {
  assert.equal(m.compileUserHunterMountAnimations(manifest()).length, 1);
  for (const breakIt of [
    raw => { raw.artStatus = 'validated'; },
    raw => { raw.mounts[0].clips.pop(); },
    raw => { raw.mounts[0].clips[0].frames[1].width = 300; },
    raw => { raw.mounts[0].clips[0].frames[1].src = '/outside.png'; },
    raw => { raw.mounts[0].clips[0].frames[1].anchors = { ...anchors, ground: { x: 255, y: 480 } }; },
    raw => { raw.mounts[0].clips[0].frames[1].anchors = { ...anchors, saddle: { x: NaN, y: 250 } }; },
  ]) { const raw = manifest(); breakIt(raw); assert.equal(m.compileUserHunterMountAnimations(raw).length, 0); }
});

test('frame time wraps exactly and shares one fixed camera in both directions', () => {
  const mount = m.compileUserHunterMountAnimations(manifest())[0];
  assert.equal(m.sampleUserMountAnimation(mount, 'walk', 0).frameIndex, 0);
  assert.equal(m.sampleUserMountAnimation(mount, 'walk', 100).frameIndex, 1);
  assert.equal(m.sampleUserMountAnimation(mount, 'walk', 299).frameIndex, 2);
  assert.equal(m.sampleUserMountAnimation(mount, 'walk', 300).frameIndex, 0);
  assert.equal(m.sampleUserMountAnimation(mount, 'walk', -80).frameIndex, 0);
  const left = m.mountedCompositionBounds(mount, -1), right = m.mountedCompositionBounds(mount, 1);
  assert.equal(left.width, right.width); assert.equal(left.height, right.height);
  assert.equal(left.ground.x + right.ground.x, left.width);
  assert.equal(left.ground.y, right.ground.y);
  const slower = manifest();
  for (const clip of slower.mounts[0].clips) for (const frame of clip.frames) frame.durationMs = 250;
  const slowMount = m.compileUserHunterMountAnimations(slower)[0];
  const step = m.advanceMountedFrame(m.createMountedPlayback(), slowMount);
  assert.equal(m.sampleUserMountAnimation(slowMount, 'idle', step.cycleMs).frameIndex, 1);
});

test('saddle, both hands and feet remain at reachable registered contacts throughout seated cycles', () => {
  for (const action of ['idle', 'walk', 'run', 'hurt']) for (const phase of [0, .125, .5, .875, 1]) {
    const result = solve({ action, phase, hurtAmount: action === 'hurt' ? .3 : 0 });
    for (const [contact, error] of Object.entries(result.contactError)) assert.ok(error < .001, `${action}/${phase}/${contact}: ${error}`);
    assert.equal(result.frame.pose, 'idle', 'mounted solver does not borrow an unrelated run silhouette');
  }
});

test('left-facing rider is the exact reflection and retains the near/far identity of each limb', () => {
  const right = solve(), left = solve({ facing: -1 });
  for (const key of Object.keys(right.contacts)) {
    assert.ok(Math.abs(left.contacts[key].x + right.contacts[key].x - 512) < 1e-8);
    assert.ok(Math.abs(left.contacts[key].y - right.contacts[key].y) < 1e-8);
  }
  for (const bone of m.HUNTER_RIG_BONE_ORDER) {
    assert.equal(Number(m.hunterMountedBoneVisible(bone, 'far')) + Number(m.hunterMountedBoneVisible(bone, 'near')) + Number(m.hunterMountedBoneVisible(bone, 'grip')), 1);
    assert.equal(m.hunterMountedBoneVisible(bone, 'all'), true);
  }
  assert.equal(m.MOUNTED_CONTACT_BONES.footFront, 'footBack', 'the visible left-source leg reaches the near flank');
  assert.equal(m.hunterMountedBoneVisible('footFront', 'far'), true, 'the opposite complete leg remains behind the mount');
  assert.equal(m.hunterMountedBoneVisible('footBack', 'near'), true, 'the near foot is rendered with its complete near leg');
  assert.equal(m.hunterMountedBoneVisible('handBack', 'grip'), true, 'the near hand sits over the saddle rim');
});

test('user anatomy lengths and equipment overrides survive mounted retargeting exactly once', () => {
  for (const variant of m.USER_HUNTER_VARIANTS) {
    const selected = m.selectUserHunterVariant(appearance, variant.id);
    const withRemovedMask = m.selectUserHunterPart(selected, 'mask', null);
    const original = JSON.stringify(withRemovedMask);
    const bind = m.retargetUserHunterRigFrame(withRemovedMask, m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
    const posed = solve({ appearance: withRemovedMask });
    for (const bone of m.HUNTER_RIG_BONE_ORDER.filter(bone => bone !== 'root')) {
      if (posed.bodyProfileId && ['head', 'armBackUpper', 'armFrontUpper', 'legBackUpper', 'legFrontUpper', 'casterShoulderMount'].includes(bone)) continue;
      assert.equal(posed.frame.localMatrices[bone].e, bind.localMatrices[bone].e, `${variant.id}/${bone}/x`);
      assert.equal(posed.frame.localMatrices[bone].f, bind.localMatrices[bone].f, `${variant.id}/${bone}/y`);
    }
    assert.strictEqual(m.retargetUserHunterRigFrame(withRemovedMask, posed.frame), posed.frame, 'must not retarget twice');
    const layers = m.userHunterVariantLayers(withRemovedMask, posed.frame);
    assert.ok(layers.length >= 15);
    assert.ok(!layers.some(layer => layer.part.slot === 'mask'));
    assert.equal(JSON.stringify(withRemovedMask), original);
    assert.ok(posed.contactError.saddle < 1e-8);
  }
});

test('unreachable anchors report a fitting error without stretching anatomical segments', () => {
  const result = solve({ anchors: { ...anchors, handFront: { x: 500, y: 10 } } });
  assert.ok(result.contactError.handFront > 100);
  const length = distance(result.frame.bones.armFrontUpper && { x: result.frame.bones.armFrontUpper.e, y: result.frame.bones.armFrontUpper.f },
    { x: result.frame.bones.armFrontLower.e, y: result.frame.bones.armFrontLower.f });
  assert.ok(Math.abs(length - Math.hypot(24, 35)) < 1e-8);
});

test('borrowed near and far feet put their actual opaque sole pixels on the contacts using their source-owner bind', async () => {
  for (const [side, contact] of [['back', 'footFront'], ['front', 'footBack']]) {
    let selected = m.selectUserHunterVariant(appearance, 'series02-rhino-rider');
    selected = m.selectUserHunterPart(selected, `foot-armor-${side}`, null);
    selected = m.selectUserHunterPart(selected, `foot-${side}`, `series02-biomech-rider-foot-${side}`);
    const preserved = JSON.stringify(selected);
    const posed = solve({ appearance: selected });
    const layer = m.userHunterVariantLayers(selected, posed.frame).find(layer => layer.part.id === `series02-biomech-rider-foot-${side}`);
    assert.ok(layer, 'the selected borrowed anatomy is really rendered');
    const { data, info } = await sharp(root + 'public' + layer.part.src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let row = info.height - 1, xs = [];
    while (row >= 0) {
      xs = [];
      for (let x = 0; x < info.width; x++) if (data[(row * info.width + x) * 4 + 3] > 64) xs.push(x);
      if (xs.length) break;
      row--;
    }
    assert.ok(xs.length);
    const p = layer.part.placement;
    const pixel = { x: p.x + (xs[Math.floor(xs.length / 2)] + .5) / info.width * p.width,
      y: p.y + (row + .5) / info.height * p.height };
    const paintedContact = m.transformPoint(layer.matrix, pixel);
    assert.ok(distance(paintedContact, posed.targets[contact]) < .001,
      `Borrowed ${side} foot alpha pixel is ${distance(paintedContact, posed.targets[contact])} pixels from its support`);
    assert.equal(JSON.stringify(selected), preserved, 'inspection cannot rewrite the chosen body or its overrides');
  }
});

test('rhino near calves descend along the flank instead of folding inward beneath the saddle', () => {
  const mount = m.USER_HUNTER_MOUNT_ANIMATIONS.find(item => item.id === 'series02-rhino-rider');
  const riders = [...['classic', 'elder', 'super', 'feral', 'huntress', 'young'].map(bodyMorphId => ({ ...appearance, bodyMorphId })),
    ...m.USER_HUNTER_VARIANTS.map(variant => m.selectUserHunterVariant(appearance, variant.id))];
  for (const current of riders) for (const clip of mount.clips) for (const frame of clip.frames) {
    const pose = m.solveMountedHunterPose({ appearance: current, anchors: frame.anchors, riderScale: mount.riderScale,
      canvasWidth: mount.frameWidth, action: clip.id });
    const hip = pose.frame.bones.legBackUpper, knee = pose.frame.bones.legBackLower, ankle = pose.frame.bones.footBack;
    assert.ok(knee.f > hip.f && ankle.f > knee.f, 'near knee and ankle descend in source space');
    const tibiaSlant = Math.abs(Math.atan2(ankle.e - knee.e, ankle.f - knee.f));
    assert.ok(tibiaSlant < .62, `calf folded too far inward: ${tibiaSlant * 180 / Math.PI} degrees`);
  }
});

test('the rhino far kneecap is occluded by real mount pixels throughout every authored action', async () => {
  const mount = m.USER_HUNTER_MOUNT_ANIMATIONS.find(item => item.id === 'series02-rhino-rider');
  const current = m.selectUserHunterVariant(appearance, mount.id);
  const knee = m.userHunterVariantParts(current).find(part => part.slot === 'knee-front');
  const painted = await sharp(root + 'public' + knee.src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const clip of mount.clips) for (const [index, frame] of clip.frames.entries()) {
    const pose = m.solveMountedHunterPose({ appearance: current, anchors: frame.anchors, riderScale: mount.riderScale,
      canvasWidth: mount.frameWidth, action: clip.id, phase: index / clip.frames.length });
    const layer = m.userHunterVariantLayers(current, pose.frame).find(layer => layer.part.id === knee.id);
    const raster = await sharp(root + 'public' + frame.src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let exposed = 0;
    for (let y = 0; y < painted.info.height; y++) for (let x = 0; x < painted.info.width; x++) {
      if (painted.data[(y * painted.info.width + x) * 4 + 3] < 128) continue;
      const point = m.transformPoint(layer.matrix, {
        x: knee.placement.x + (x + .5) / painted.info.width * knee.placement.width,
        y: knee.placement.y + (y + .5) / painted.info.height * knee.placement.height,
      });
      const xx = Math.floor(point.x), yy = Math.floor(point.y);
      if (xx < 0 || xx >= raster.info.width || yy < 0 || yy >= raster.info.height
        || raster.data[(yy * raster.info.width + xx) * 4 + 3] < 128) exposed++;
    }
    assert.equal(exposed, 0, `${clip.id}/${frame.id}: ${exposed} painted knee pixels float beyond the mount silhouette`);
  }
});

test('the mounted cannon stays above the crest while its rigid shoulder supports follow the torso', () => {
  for (const action of ['idle', 'walk', 'run', 'attack', 'hurt']) for (const phase of [0, .3, .5, .8]) {
    const pose = solve({ action, phase, hurtAmount: action === 'hurt' ? Math.sin(phase * Math.PI) : 0 });
    const yoke = pose.frame.bones.casterYoke;
    assert.ok(Math.abs(Math.atan2(yoke.b, yoke.a) + .6) < 1e-8, 'the yoke compensates torso lean');
    for (const bone of ['casterShoulderMount', 'casterUpperArm', 'casterLowerArm']) {
      assert.equal(pose.frame.localMatrices[bone].b, 0, 'the unarticulated support links cannot detach');
    }
  }
});

test('mount/dismount reversal is continuous and pause advances neither phase nor seat', () => {
  let state = m.createMountedPlayback('mount');
  for (let index = 0; index < 5; index++) state = m.advanceMountedPlayback(state, 100);
  assert.ok(state.seatAmount > 0 && state.seatAmount < 1);
  assert.strictEqual(m.advanceMountedPlayback(state, 1000, true), state);
  const reversed = m.requestMountedAction(state, 'dismount');
  assert.equal(reversed.seatAmount, state.seatAmount);
  assert.equal(reversed.cycleMs, state.cycleMs);
  let descended = reversed;
  for (let index = 0; index < 11; index++) descended = m.advanceMountedPlayback(descended, 100);
  assert.equal(descended.seatAmount, 0);
  const remount = m.requestMountedAction(descended, 'mount');
  let seated = remount;
  for (let index = 0; index < 11; index++) seated = m.advanceMountedPlayback(seated, 100);
  assert.equal(seated.seatAmount, 1);
  assert.equal(m.userMountGaitFromSpeed(0, 100), 'idle');
  assert.equal(m.userMountGaitFromSpeed(80, 100), 'walk');
  assert.equal(m.userMountGaitFromSpeed(130, 100), 'run');
  assert.equal(m.userMountGaitFromSpeed(-35, 100), 'walk');
});

test('dismounted stance retains source left and right feet instead of crossing the legs', () => {
  for (const facing of [1, -1]) {
    const posed = solve({ seatAmount: 0, facing });
    const leftSourceFoot = posed.frame.bones.footBack, rightSourceFoot = posed.frame.bones.footFront;
    assert.ok((rightSourceFoot.e - leftSourceFoot.e) * facing > 20);
    assert.ok(Math.abs(posed.contacts.footFront.y - anchors.ground.y) < .001);
    assert.ok(Math.abs(posed.contacts.footBack.y - anchors.ground.y) < .001);
  }
});

test('visual-only appearance survives normalization while the original unpainted shape stays compatible', () => {
  const original = { coat: null, marking: 'none', harness: null };
  assert.deepEqual(m.normalizeAnimalAppearance(original), original);
  assert.equal(m.hasAnimalAppearance(original), false);
  for (const ridingVisual of ['series02-rhino-rider', 'series02-biomech-rider']) {
    const saved = { ...original, ridingVisual };
    assert.deepEqual(m.normalizeAnimalAppearance(JSON.parse(JSON.stringify(saved))), saved);
    assert.equal(m.hasAnimalAppearance(saved), true);
  }
  assert.equal(m.normalizeAnimalAppearance({ ...original, ridingVisual: 'unregistered-species' }), null);
});

test('the shared renderer splits native and modular rider parts without losing or duplicating slots', () => {
  for (const current of [appearance, m.selectUserHunterVariant(appearance, 'series02-rhino-rider')]) {
    const pose = solve({ appearance: current });
    const slots = pass => [...renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance: current, armorId: 'hunter',
      weaponIds: [], gearIds: [], rigFrame: pose.frame, layerVisibility: pass })).matchAll(/data-rig-slot="([^"]+)"/g)].map(match => match[1]).sort();
    const all = slots('all'), far = slots('far'), near = slots('near'), grip = slots('grip');
    assert.deepEqual([...far, ...near, ...grip].sort(), all);
    assert.ok(far.some(slot => slot.includes('front')));
    assert.ok(grip.some(slot => slot.includes('hand')));
    assert.ok(near.some(slot => slot.includes('head')));
  }
});
