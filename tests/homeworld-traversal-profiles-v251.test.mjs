import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/homeworldTraversalRiderV246';
export * from './app/game/hunterWorldMorphologyV1';
export * from './app/game/userHunterVariants';
export * from './app/game/hunterRig';
export {defaultSave} from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const base = m.defaultSave('2026-12-08T00:00:00.000Z').appearance;
const source = JSON.parse(readFileSync(root + 'app/game/data/homeworldTraversalProfilesV251.json', 'utf8'));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// HEAD c8345f74 already has these explicit control extensions for this very
// short-armed source. Its 727-module HEAD/current comparison is recorded in
// production/freeroam-recovery-v258/transports/v251-baseline-comparison.json.
// Preserve the diagnostic and source-to-hand line instead of stretching anatomy
// or increasing the nine-pixel ceiling for every other actor/station.
const historicalScoutBoneCrownReach = { 0: 10.145988586998618, 100: 10.097464046284603, 200: 10.097929185966125 };

test('four calibrated stations retain exact source pixels and never accept the wrong transport kind', async () => {
  for (const profile of source.profiles) {
    const bytes = readFileSync(root + 'public' + profile.src);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), profile.sourceSha256);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], profile.sourceDimensions);
    const [x, y] = profile.station;
    assert.ok(data[(y * info.width + x) * 4 + 3] > 128, `${profile.id}: station is on real artwork`);
    const art = m.traversalTransportArtV246(profile.id, profile.kind);
    assert.equal(art.src, profile.src);
    assert.equal(art.calibration, 'profile-sockets');
    assert.equal(m.traversalTransportArtV246(profile.id, profile.kind === 'mount' ? 'vehicle' : 'mount'), null);
  }
});

test('standing feet stay on the deck and seated pelvis stays on the cushion across authored bodies and both headings', () => {
  const actors = [
    ...['classic', 'elder', 'super', 'feral', 'huntress', 'young'].flatMap(bodyMorphId =>
      ['balanced', 'lean', 'colossal'].map(bodyBuildIdV180 => ({ id: `${bodyMorphId}-${bodyBuildIdV180}`, appearance: { ...base, bodyMorphId, bodyBuildIdV180 } }))),
    ...m.USER_HUNTER_VARIANTS.map(variant => ({ id: variant.id, appearance: m.selectUserHunterVariant(base, variant.id) })),
  ];
  for (const profile of source.profiles) for (const { id, appearance } of actors) {
    const before = JSON.stringify(appearance), size = m.hunterWorldMorphologyV1(appearance);
    const art = m.traversalTransportArtV246(profile.id, profile.kind);
    const bind = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
    for (const heading of [0, Math.PI]) for (const speed of [0, 100, 200]) {
      const geometry = m.traversalTransportGeometryV246(art, 1536, 1024, heading, 1, { x: 100, y: 200 });
      const pose = m.traversalMountedPoseV246(appearance, art, geometry, speed, 137, false, size.heightScale, size.widthScale);
      for (const key of ['footBack', 'footFront']) assert.ok(pose.contactError[key] < .01, `${profile.id}/${id}/${key}: ${pose.contactError[key]}`);
      if (profile.posture === 'standing') {
        assert.ok(pose.contacts.saddle.y < geometry.point(art.saddle).y - 10, `${profile.id}/${id}: standing pelvis is ${geometry.point(art.saddle).y-pose.contacts.saddle.y} above the deck`);
        assert.ok(distance(pose.contacts.footFront, geometry.point(art.feet[0])) < .01);
        assert.ok(distance(pose.contacts.footBack, geometry.point(art.feet[1])) < .01);
      } else assert.ok(distance(pose.contacts.saddle, geometry.point(art.saddle)) < 1e-8, 'seated pelvis stays on its actual cushion');
      for (const bone of ['armBackLower', 'armFrontLower', 'handBack', 'handFront', 'legBackLower', 'legFrontLower', 'footBack', 'footFront'])
        assert.ok(Math.abs(Math.hypot(pose.frame.localMatrices[bone].e, pose.frame.localMatrices[bone].f)
          - Math.hypot(bind.localMatrices[bone].e, bind.localMatrices[bone].f)) < 1e-8, `${id}/${bone}: no limb stretch`);
      const handError = Math.max(pose.contactError.handFront, pose.contactError.handBack);
      if (profile.id === 'scout_grav_sled' && id === 'series03-bone-crown-lineart') {
        assert.ok(pose.gripFitV260?.converged, 'Explicit V260 command extensions reach their new targets');
        assert.ok(Math.abs(pose.gripFitV260.originalContactError - historicalScoutBoneCrownReach[speed]) < 1e-8,
          'The measured historical Scout/Couronne osseuse gap remains explicitly reported');
        assert.ok(handError < .00002, 'The same case now reaches its fitted command endpoint');
      } else assert.ok(handError < 9,
        `${profile.id}/${id}: bounded control extension, original reach error remains reported`);
    }
    assert.equal(JSON.stringify(appearance), before, 'rendering does not rewrite a selection');
  }
});

test('standing balance follows actual stature and freezes with reduced motion', () => {
  for (const model of ['scout_grav_sled', 'trophy_carrier']) {
    const art = m.traversalTransportArtV246(model, 'vehicle');
    const geometry = m.traversalTransportGeometryV246(art, 1536, 1024, Math.PI, 1, { x: 200, y: 250 });
    const poses = ['young', 'classic', 'super'].map(bodyMorphId => {
      const appearance = { ...base, bodyMorphId }, size = m.hunterWorldMorphologyV1(appearance);
      const first = m.traversalMountedPoseV246(appearance, art, geometry, 0, 0, true, size.heightScale, size.widthScale);
      const later = m.traversalMountedPoseV246(appearance, art, geometry, 250, 1280, true, size.heightScale, size.widthScale);
      assert.deepEqual(first, later);
      return first;
    });
    assert.ok(poses[0].contacts.saddle.y > poses[1].contacts.saddle.y);
    assert.ok(poses[1].contacts.saddle.y > poses[2].contacts.saddle.y);
    for (const key of ['footFront', 'footBack']) assert.ok(distance(poses[0].contacts[key], poses[2].contacts[key]) < .01);
  }
});
