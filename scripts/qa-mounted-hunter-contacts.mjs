/** Geometry checks on every actual exported image, native body and user anatomy in both directions. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
 export * from './app/game/hunterMountedPose';
 export * from './app/game/userHunterVariants';
 export * from './app/game/userHunterMountAnimations';
 export {defaultSave} from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
assert.equal(m.USER_HUNTER_MOUNT_ANIMATIONS.length, 2, 'Complete real atlas required');
const appearance = m.defaultSave().appearance;
const riders = [...['classic', 'elder', 'super', 'feral', 'huntress', 'young'].map(bodyMorphId => ({ id: `native-${bodyMorphId}`,
  appearance: { ...appearance, bodyMorphId } })),
...m.USER_HUNTER_VARIANTS.map(variant => ({ id: variant.id, appearance: m.selectUserHunterVariant(appearance, variant.id) }))];
let cases = 0;
const failures = [], worst = {}, frames = [];
for (const mount of m.USER_HUNTER_MOUNT_ANIMATIONS) for (const clip of mount.clips) {
  const duration = m.userMountClipDuration(clip);
  let frameStart = 0;
  for (const source of clip.frames) {
    let maximum = 0;
    for (const within of [0, .5, .999]) {
      const sample = m.sampleUserMountAnimation(mount, clip.id, frameStart + source.durationMs * within);
      assert.equal(sample.frame.id, source.id);
      for (const rider of riders) for (const facing of [1, -1]) {
        const phase = (frameStart + source.durationMs * within) / duration;
        const posed = m.solveMountedHunterPose({ appearance: rider.appearance, anchors: sample.anchors,
          riderScale: mount.riderScale, canvasWidth: mount.frameWidth, action: clip.id,
          phase, hurtAmount: clip.id === 'hurt' ? Math.sin(phase * Math.PI) : 0, facing });
        const error = Math.max(...Object.values(posed.contactError));
        cases++;
        maximum = Math.max(maximum, error);
        worst[mount.id] = Math.max(worst[mount.id] ?? 0, error);
        if (!Number.isFinite(error) || error > .05) failures.push({ mount: mount.id, clip: clip.id, frame: source.id,
          rider: rider.id, facing, within, error, contacts: posed.contactError });
      }
    }
    frames.push({ mount: mount.id, clip: clip.id, frame: source.id, maximumError: maximum, status: maximum <= .05 ? 'PASS' : 'FAIL' });
    frameStart += source.durationMs;
  }
}
const output = resolve(root, process.env.MOUNT_QA_OUTPUT ?? 'production/mount-animations-20261206/browser');
mkdirSync(output, { recursive: true });
const report = { status: failures.length ? 'FAIL' : 'PASS', cases, riders: riders.length, frames: frames.length,
  thresholdSourcePixels: .05, worst, failures, measurements: frames,
  artStatus: 'generated-unvalidated', limitation: 'Contact geometry only. Does not certify 1:1 art, anatomy silhouettes or animation quality.' };
writeFileSync(resolve(output, 'contact-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: report.status, cases, riders: riders.length, frames: frames.length, worst,
  failures: failures.length, examples: failures.slice(0, 5) }, null, 2));
assert.equal(failures.length, 0, 'See actual frame/limb errors in contact-report.json');
