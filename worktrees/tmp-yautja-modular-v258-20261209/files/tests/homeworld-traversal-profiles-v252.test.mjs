import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/homeworldTraversalRiderV246';
export * from './app/game/homeworldTraversalProfilesV252';
export * from './app/game/hunterWorldMorphologyV1';
export * from './app/game/userHunterVariants';
export * from './app/game/hunterRig';
export {MOBILITY_CATALOGUE} from './app/game/systems/mobility/catalogue';
export {defaultSave} from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const base = m.defaultSave('2026-12-08T00:00:00.000Z').appearance;
const source = JSON.parse(readFileSync(root + 'app/game/data/homeworldTraversalProfilesV252.json', 'utf8'));
const previous = JSON.parse(readFileSync(root + 'app/game/data/homeworldTraversalProfilesV251.json', 'utf8'));
const successor = JSON.parse(readFileSync(root + 'app/game/data/homeworldTraversalProfilesV253.json', 'utf8'));
const revisions = JSON.parse(readFileSync(root + 'app/game/data/homeworldTraversalProfilesV254.json', 'utf8'));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function assetBytes(src) {
  try { return readFileSync(root + 'public' + src); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    // Sparse checkouts read the same tracked bytes without extracting all artwork.
    return execFileSync('git', ['show', 'HEAD:public' + src], { cwd: root, maxBuffer: 16 * 1024 * 1024 });
  }
}

test('thirteen new seats and the four previous stations retain exact source pixels and transport identity', async () => {
  assert.equal(source.profiles.length, 13);
  for (const profile of [...previous.profiles, ...source.profiles]) {
    const bytes = assetBytes(profile.src);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), profile.sourceSha256);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], profile.sourceDimensions);
    const [x, y] = profile.station;
    assert.ok(data[(y * info.width + x) * 4 + 3] > 128, `${profile.id}: station is on real artwork`);
    const art = m.traversalTransportArtV246(profile.id, profile.kind);
    assert.equal(art.src, profile.src);
    assert.equal(art.calibration, 'profile-sockets');
    assert.equal(art.vehicleStation, profile.kind === 'vehicle');
    assert.equal(m.traversalTransportArtV246(profile.id, profile.kind === 'vehicle' ? 'mount' : 'vehicle'), null);
    assert.ok(art.foreground.length > 0);
  }
});

test('all authored bodies retain their anatomy and seat contact on thirteen vehicles at both headings', () => {
  const actors = [
    ...['classic', 'elder', 'super', 'feral', 'huntress', 'young'].flatMap(bodyMorphId =>
      ['balanced', 'lean', 'colossal'].map(bodyBuildIdV180 => ({ id: `${bodyMorphId}-${bodyBuildIdV180}`, appearance: { ...base, bodyMorphId, bodyBuildIdV180 } }))),
    ...m.USER_HUNTER_VARIANTS.map(variant => ({ id: variant.id, appearance: m.selectUserHunterVariant(base, variant.id) })),
  ];
  let configurations = 0, worstFootError = 0, worstHandError = 0;
  for (const profile of source.profiles) for (const { id, appearance } of actors) {
    const before = JSON.stringify(appearance), size = m.hunterWorldMorphologyV1(appearance);
    const art = m.traversalTransportArtV246(profile.id, 'vehicle');
    const bind = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
    for (const heading of [0, Math.PI]) for (const speed of [0, 100, 200]) {
      const geometry = m.traversalTransportGeometryV246(art, 1536, 1024, heading, 1, { x: 100, y: 200 });
      const pose = m.traversalMountedPoseV246(appearance, art, geometry, speed, 137, false, size.heightScale, size.widthScale);
      const footError = Math.max(pose.contactError.footBack, pose.contactError.footFront);
      const handError = Math.max(pose.contactError.handBack, pose.contactError.handFront);
      assert.ok(footError < .01, `${profile.id}/${id}: foot error ${footError}`);
      assert.ok(distance(pose.contacts.saddle, geometry.point(art.saddle)) < 1e-8, `${profile.id}/${id}: pelvis stays on the visible cushion`);
      for (const bone of ['armBackLower', 'armFrontLower', 'handBack', 'handFront', 'legBackLower', 'legFrontLower', 'footBack', 'footFront'])
        assert.ok(Math.abs(Math.hypot(pose.frame.localMatrices[bone].e, pose.frame.localMatrices[bone].f)
          - Math.hypot(bind.localMatrices[bone].e, bind.localMatrices[bone].f)) < 1e-8, `${id}/${bone}: no limb stretch`);
      assert.ok(handError < 1e-5, `${profile.id}/${id}: both hands must reach the exact source controls; gap ${handError}`);
      assert.ok(pose.armSolve.fits <= 2 && pose.armSolve.reachEvaluations <= 61, `${profile.id}/${id}: bounded contact work`);
      configurations++; worstFootError = Math.max(worstFootError, footError); worstHandError = Math.max(worstHandError, handError);
    }
    assert.equal(JSON.stringify(appearance), before, 'rendering does not rewrite a selection');
  }
  assert.equal(configurations, source.profiles.length * actors.length * 6);
  console.log(JSON.stringify({ configurations, appearances: actors.length, worstFootError, worstHandError }));
});

test('complete machine review distinguishes the open Burrower from closed cabins and the uncrewed catalogue drone', () => {
  const machines = m.MOBILITY_CATALOGUE.filter(entry => entry.kind === 'machine');
  assert.deepEqual(source.vehicleSourceReview.map(entry => entry.id).sort(), machines.map(entry => entry.id).sort());
  const hidden = ['war_skiff', 'siege_crawler', 'medivac_scarab', 'drop_spear_capsule',
    'enforcer_interceptor', 'enforcer_prison_skiff', 'barrier_carrier'];
  for (const id of hidden) assert.equal(m.traversalTransportPilotVisibilityV252(id, 'vehicle'), 'occluded-interior');
  assert.equal(m.traversalTransportPilotVisibilityV252('burrower_tunnel_rig', 'vehicle'), 'visible');
  assert.equal(m.traversalTransportArtV246('burrower_tunnel_rig', 'vehicle').calibration, 'profile-sockets');
  assert.equal(m.traversalTransportPilotVisibilityV252('tracker_drone_sled', 'vehicle'), 'uncrewed');
  assert.equal(m.MOBILITY_CATALOGUE.find(entry => entry.id === 'tracker_drone_sled').acquisitionMode, 'non-pilotable');
  for (const entry of source.vehicleSourceReview) {
    if (entry.status === 'deferred' && entry.pilotVisibility === 'visible') {
      const revision = revisions.profiles.find(profile => profile.id === entry.id);
      const registeredLater = revision ?? successor.profiles.find(profile => profile.id === entry.id);
      const current = m.traversalTransportArtV246(entry.id, 'vehicle');
      assert.equal(current.calibration, registeredLater ? 'profile-sockets' : 'catalogue-preview');
      if (registeredLater) assert.equal(current.src, registeredLater.src);
      if (revision) assert.equal(revision.previousSrc, entry.src, 'A later generated edit retains the original source identity separately');
      else if (registeredLater) assert.equal(current.src, entry.src, 'An unchanged-source registration retains this historical source identity');
      assert.ok(entry.reason.length > 30, `${entry.id}: unresolved station remains explained`);
    }
    if (entry.status === 'source-excluded') assert.equal(m.traversalTransportArtV246(entry.id, 'vehicle'), null);
  }
  assert.equal(source.vehicleSourceReview.filter(entry => entry.status === 'deferred' && entry.pilotVisibility === 'visible').length, 7);
  assert.equal(m.traversalTransportPilotVisibilityV252('ice_fang', 'mount'), 'visible');
  assert.equal(m.traversalTransportPilotVisibilityV252('unknown', 'vehicle'), 'visible');
});
