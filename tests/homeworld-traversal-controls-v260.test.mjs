import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/homeworldTraversalRiderV246';
export * from './app/game/homeworldTraversalProfilesV252';
export * from './app/game/hunterWorldMorphologyV1';
export * from './app/game/userHunterVariants';
export * from './app/game/hunterRig';
export {defaultSave} from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const base = m.defaultSave('2026-12-10T00:00:00.000Z').appearance;
const ids = ['clan_hoverbike', 'scout_grav_sled', 'trophy_carrier', 'swamp_skimmer', 'jungle_strider'];
const pointDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('only five previously drawn command stations opt into the original adjustable endpoints', () => {
  const registered = [251, 252, 253, 258].flatMap(version => JSON.parse(readFileSync(root
    + `app/game/data/homeworldTraversalProfilesV${version}.json`, 'utf8')).profiles);
  assert.deepEqual(registered.filter(profile => profile.adjustableHandgrips).map(profile => profile.id).sort(), [...ids].sort());
  for (const id of ids) {
    assert.equal(m.traversalTransportArtV246(id, 'vehicle').adjustableHandgrips, true);
    assert.match(registered.find(profile => profile.id === id).handgripFitProvenance, /original adjustment/);
  }
  for (const id of ['canopy_glider', 'hunt_deployment_skiff', 'escape_orb', 'arbiter_command_chariot',
    'grand_trophy_hauler', 'mobile_forge', 'trophy_thief_sled', 'cliff_crawler']) {
    const art = m.traversalTransportArtV246(id, 'vehicle');
    assert.equal(art.adjustableHandgrips, undefined, `${id}: no inferred flight control, cage pilot or movable cockpit rail`);
  }
  assert.equal(m.traversalTransportArtV246('ice_fang', 'mount').adjustableHandgrips, undefined, 'Mount reins keep their existing owner');
});

test('fitted hands, source requests and rigid anatomy across every body, build, heading, speed and zoom', () => {
  const actors = [
    ...['classic', 'elder', 'super', 'feral', 'huntress', 'young'].flatMap(bodyMorphId =>
      ['balanced', 'lean', 'powerful', 'colossal'].map(bodyBuildIdV180 => ({ id: `${bodyMorphId}-${bodyBuildIdV180}`,
        appearance: { ...base, bodyMorphId, bodyBuildIdV180 } }))),
    ...m.USER_HUNTER_VARIANTS.map(variant => ({ id: variant.id, appearance: m.selectUserHunterVariant(base, variant.id) })),
  ];
  let configurations = 0, adjustedConfigurations = 0, maximumPasses = 0, worstHandError = 0;
  let worstOriginalError = 0, maximumAdjustmentAtZoom1 = 0, worstFootError = 0;
  for (const id of ids) {
    const art = m.traversalTransportArtV246(id, 'vehicle'), sourceArt = JSON.stringify(art);
    for (const actor of actors) {
      const appearanceBefore = JSON.stringify(actor.appearance), size = m.hunterWorldMorphologyV1(actor.appearance);
      const bind = m.retargetUserHunterRigFrame(actor.appearance, m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
      for (const heading of [0, Math.PI]) for (const speed of [0, 100, 200]) for (const zoom of [.6, 1, 1.8]) {
        const geometry = m.traversalTransportGeometryV246(art, 1536, 1024, heading, zoom, { x: 100, y: 200 });
        const pose = m.traversalMountedPoseV246(actor.appearance, art, geometry, speed, 137, false, size.heightScale, size.widthScale);
        const fit = pose.gripFitV260;
        assert.ok(fit.converged, `${id}/${actor.id}/${heading}/${speed}/${zoom}: ${fit.remainingContactError}`);
        assert.ok(fit.remainingContactError < .00002);
        assert.deepEqual(fit.sourceHandgrips, art.hands.map(point => geometry.point(point)));
        for (const [index, hand] of ['handFront', 'handBack'].entries()) {
          assert.ok(pointDistance(pose.targets[hand], fit.fittedHandgrips[index]) < 1e-8, 'Fitted target belongs to the real solver');
          assert.ok(pointDistance(pose.contacts[hand], fit.fittedHandgrips[index]) < .00002, 'Actual hand touches the fitted endpoint');
        }
        assert.equal(fit.maximumDisplacement, Math.max(...fit.fittedHandgrips.map((point, index) => pointDistance(point, fit.sourceHandgrips[index]))));
        assert.equal(fit.maximumAdjustment, Math.max(...fit.fittedHandgrips.map((point, index) => pointDistance(point, fit.requestedHandgrips[index]))));
        const footError = Math.max(pose.contactError.footBack, pose.contactError.footFront);
        assert.ok(footError < .01, 'Controls never move the feet off their supports');
        assert.ok(pose.contactError.saddle < 1e-8);
        if (art.posture === 'seated') assert.ok(pointDistance(pose.contacts.saddle, geometry.point(art.saddle)) < 1e-8);
        for (const bone of ['armBackLower', 'armFrontLower', 'handBack', 'handFront', 'legBackLower', 'legFrontLower', 'footBack', 'footFront'])
          assert.ok(Math.abs(Math.hypot(pose.frame.localMatrices[bone].e, pose.frame.localMatrices[bone].f)
            - Math.hypot(bind.localMatrices[bone].e, bind.localMatrices[bone].f)) < 1e-8, `${id}/${actor.id}/${bone}: original segment length`);
        if (heading === 0 && zoom === 1) {
          const original = m.traversalMountedPoseV246(actor.appearance, { ...art, adjustableHandgrips: false }, geometry,
            speed, 137, false, size.heightScale, size.widthScale);
          for (const name of ['saddle', 'footFront', 'footBack']) assert.deepEqual(pose.contacts[name], original.contacts[name], 'Seat and feet remain byte-identical');
          assert.equal(fit.originalContactError, Math.max(original.contactError.handFront, original.contactError.handBack));
          if (fit.passes) assert.ok(fit.maximumAdjustment > 0, 'Correction moves the target instead of relabelling an error');
        }
        configurations++; if (fit.passes) adjustedConfigurations++;
        maximumPasses = Math.max(maximumPasses, fit.passes); worstHandError = Math.max(worstHandError, fit.remainingContactError);
        worstOriginalError = Math.max(worstOriginalError, fit.originalContactError / zoom);
        maximumAdjustmentAtZoom1 = Math.max(maximumAdjustmentAtZoom1, fit.maximumAdjustment / zoom);
        worstFootError = Math.max(worstFootError, footError);
      }
      assert.equal(JSON.stringify(actor.appearance), appearanceBefore, 'The saved appearance remains intact');
    }
    assert.equal(JSON.stringify(art), sourceArt, 'The next rider must not inherit another rider’s fitted coordinates');
  }
  assert.equal(configurations, ids.length * actors.length * 18);
  assert.ok(adjustedConfigurations > 0);
  assert.ok(worstOriginalError > 10, 'Matrix includes the real Scout/Couronne osseuse defect');
  console.log(JSON.stringify({ configurations, appearances: actors.length, adjustedConfigurations, maximumPasses,
    worstHandError, worstOriginalErrorAtZoom1: worstOriginalError, maximumAdjustmentAtZoom1, worstFootError }));
});

test('reduced motion is stable, mirror controls remain symmetric and opted-out vehicles are unchanged', () => {
  const appearance = m.selectUserHunterVariant(base, 'series03-bone-crown-lineart');
  const size = m.hunterWorldMorphologyV1(appearance);
  for (const id of ids) {
    const art = m.traversalTransportArtV246(id, 'vehicle');
    const geometry = heading => m.traversalTransportGeometryV246(art, 1536, 1024, heading, 1, { x: 200, y: 250 });
    const resolvePose = (heading, speed, distance) => m.traversalMountedPoseV246(appearance, art, geometry(heading),
      speed, distance, true, size.heightScale, size.widthScale);
    const left = resolvePose(Math.PI, 0, 0), right = resolvePose(0, 200, 1250);
    assert.deepEqual(left, resolvePose(Math.PI, 200, 1250));
    for (const hand of ['handFront', 'handBack']) {
      assert.ok(Math.abs(left.contacts[hand].x + right.contacts[hand].x - 400) < 1e-8);
      assert.ok(Math.abs(left.contacts[hand].y - right.contacts[hand].y) < 1e-8);
    }
  }
  for (const id of ['canopy_glider', 'hunt_deployment_skiff', 'escape_orb', 'arbiter_command_chariot']) {
    const art = m.traversalTransportArtV246(id, 'vehicle');
    const geometry = m.traversalTransportGeometryV246(art, 1536, 1024, 0, 1, { x: 100, y: 200 });
    const actual = m.traversalMountedPoseV246(appearance, art, geometry, 100, 137, false, size.heightScale, size.widthScale);
    const explicit = m.traversalMountedPoseV246(appearance, { ...art, adjustableHandgrips: false }, geometry,
      100, 137, false, size.heightScale, size.widthScale);
    assert.deepEqual(actual, explicit);
    assert.equal(actual.gripFitV260, undefined);
  }
});
