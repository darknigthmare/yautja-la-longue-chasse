import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/homeworldCanopyGliderV260';
export * from './app/game/homeworldTraversalRiderV246';
export * from './app/game/hunterWorldMorphologyV1';
export * from './app/game/userHunterVariants';
export * from './app/game/hunterRig';
export {defaultSave} from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const input = (tick, mounted, extra = {}) => ({ modelId: 'canopy_glider', tick, mounted, ...extra });

test('resume is already deployed or parked; idle never retracts an occupied glider', () => {
  const mounted = m.stepCanopyGliderPresentationV260(undefined, input(900, true));
  assert.equal(mounted.progress, 1);
  assert.equal(m.stepCanopyGliderPresentationV260(mounted, input(1400, true)).progress, 1);
  assert.equal(m.stepCanopyGliderPresentationV260(undefined, input(900, false)).progress, 0);
});

test('mount, pause, reversal and rewind follow the simulation tick without mutating state', () => {
  const parked = m.stepCanopyGliderPresentationV260(undefined, input(100, false));
  const opening = m.stepCanopyGliderPresentationV260(parked, input(101, true));
  assert.equal(opening.progress, 0);
  const half = m.stepCanopyGliderPresentationV260(opening, input(125, true));
  assert.equal(half.progress, .5);
  assert.deepEqual(m.stepCanopyGliderPresentationV260(half, input(125, true)), half, 'Pause does not advance the animation');
  const reversing = m.stepCanopyGliderPresentationV260(half, input(125, false));
  assert.equal(reversing.progress, half.progress, 'Direction change is continuous');
  assert.equal(m.stepCanopyGliderPresentationV260(reversing, input(173, false)).progress, 0);
  assert.equal(m.stepCanopyGliderPresentationV260(half, input(10, true)).progress, 1, 'Replayed or restored earlier tick snaps to its own state');
  assert.equal(parked.progress, 0); assert.equal(opening.progress, 0);
});

test('reduced motion, foreign model and invalid clocks cannot leak a prior transition', () => {
  const parked = m.stepCanopyGliderPresentationV260(undefined, input(0, false));
  assert.equal(m.stepCanopyGliderPresentationV260(parked, input(1, true, { reducedMotion: true })).progress, 1);
  const other = m.stepCanopyGliderPresentationV260(parked, input(1, true, { modelId: 'other' }));
  assert.equal(other.progress, 1); assert.equal(other.modelId, 'other');
  const malformed = m.stepCanopyGliderPresentationV260(parked, input(NaN, false));
  assert.equal(malformed.tick, 0); assert.equal(malformed.progress, 0);
});

test('four recovered PNGs are unchanged and blend weights keep a complete silhouette', () => {
  const source = JSON.parse(readFileSync(root + 'app/game/data/canopyGliderV260.json', 'utf8'));
  assert.equal(source.sourceClass, 'original-project-design');
  assert.equal(source.artStatus, 'generated-unvalidated');
  for (const frame of m.CANOPY_GLIDER_FRAMES_V260) {
    const bytes = readFileSync(root + 'public' + frame.src);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), frame.sha256);
    assert.equal(bytes.length, frame.bytes);
    assert.equal(bytes.readUInt32BE(16), 1536); assert.equal(bytes.readUInt32BE(20), 1024);
  }
  for (const progress of [NaN, -1, 0, .14, .28, .5, .66, .83, 1, 2]) {
    const blend = m.canopyGliderBlendV260(progress);
    assert.ok(blend.length >= 1 && blend.length <= 2);
    assert.ok(Math.abs(blend.reduce((sum, frame) => sum + frame.opacity, 0) - 1) < 1e-12);
    assert.ok(blend.every(frame => frame.index >= 0 && frame.index < 4 && frame.opacity >= 0));
  }
  assert.deepEqual(m.canopyGliderBlendV260(0), [{ index: 0, opacity: 1 }]);
  assert.deepEqual(m.canopyGliderBlendV260(1), [{ index: 3, opacity: 1 }]);
});

test('one failed or wrong-sized image retains the legacy assembly as one complete unit', () => {
  const ready = Array.from({ length: 4 }, () => ({ complete: true, naturalWidth: 1536, naturalHeight: 1024 }));
  assert.equal(m.canopyGliderFamilyReadyV260(ready), true);
  for (let index = 0; index < 4; index++) {
    assert.equal(m.canopyGliderFamilyReadyV260(ready.map((image, i) => i === index ? null : image)), false);
    assert.equal(m.canopyGliderFamilyReadyV260(ready.map((image, i) => i === index ? { ...image, naturalWidth: 0 } : image)), false);
    assert.equal(m.canopyGliderFamilyReadyV260(ready.map((image, i) => i === index ? { ...image, complete: false } : image)), false);
  }
  assert.equal(m.canopyGliderFamilyReadyV260([]), false);
});

test('the suspended harness fits every registered body without stretching its bones', () => {
  const base = m.defaultSave('2026-12-10T00:00:00.000Z').appearance;
  const actors = [
    ...['classic', 'elder', 'super', 'feral', 'huntress', 'young'].flatMap(bodyMorphId =>
      ['balanced', 'lean', 'powerful', 'colossal'].map(bodyBuildIdV180 => ({ id: `${bodyMorphId}-${bodyBuildIdV180}`,
        appearance: { ...base, bodyMorphId, bodyBuildIdV180 } }))),
    ...m.USER_HUNTER_VARIANTS.map(variant => ({ id: variant.id, appearance: m.selectUserHunterVariant(base, variant.id) })),
  ];
  const art = m.CANOPY_GLIDER_ART_V260; let configurations = 0, worstHand = 0, worstFoot = 0, worstSupportShift = 0;
  for (const actor of actors) {
    const before = JSON.stringify(actor.appearance), size = m.hunterWorldMorphologyV1(actor.appearance);
    const bind = m.retargetUserHunterRigFrame(actor.appearance, m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
    for (const heading of [0, Math.PI]) for (const speed of [0, 100, 200]) for (const zoom of [.6, 1, 1.8]) {
      const geometry = m.traversalTransportGeometryV246(art, 1536, 1024, heading, zoom, { x: 300, y: 300 });
      const pose = m.traversalMountedPoseV246(actor.appearance, art, geometry, speed, 137, false, size.heightScale, size.widthScale);
      assert.ok(pose.gripFitV260.converged, actor.id);
      const hand = Math.max(pose.contactError.handFront, pose.contactError.handBack);
      const foot = Math.max(pose.contactError.footFront, pose.contactError.footBack);
      assert.ok(hand < .00002, actor.id + ': handles'); assert.ok(foot < 1e-8, actor.id + ': stirrups');
      assert.ok(pose.contactError.saddle < 1e-8, actor.id + ': seat');
      for (const bone of ['armBackLower', 'armFrontLower', 'handBack', 'handFront', 'legBackLower', 'legFrontLower', 'footBack', 'footFront'])
        assert.ok(Math.abs(Math.hypot(pose.frame.localMatrices[bone].e, pose.frame.localMatrices[bone].f)
          - Math.hypot(bind.localMatrices[bone].e, bind.localMatrices[bone].f)) < 1e-8, actor.id + ': bone length');
      worstHand = Math.max(worstHand, hand); worstFoot = Math.max(worstFoot, foot);
      worstSupportShift = Math.max(worstSupportShift, pose.supportFitV258.maximumDisplacement / zoom); configurations++;
    }
    assert.equal(JSON.stringify(actor.appearance), before, 'Save appearance unchanged');
  }
  console.log(JSON.stringify({ configurations, appearances: actors.length, worstHand, worstFoot, worstSupportShiftAtZoom1: worstSupportShift }));
  assert.equal(configurations, actors.length * 18);
});
