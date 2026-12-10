/** Run native PHG/mimicry and campaign-write regressions serially. No art
 * hydration, production build or browser is hidden inside this gate. */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const tests = [
  "tests/mimicry-traps-v275.test.mjs",
  "tests/mimicry-program-v275.test.mjs",
  "tests/motion-detector-v275.test.mjs",
  "tests/mimicry-audio-v275.test.mjs",
  "tests/mimicry-captured-goals-v275.test.mjs",
  "tests/hunt-mimicry-native-v275.test.mjs",
  "tests/mimicry-profile-v276.test.mjs",
  "tests/mimicry-captured-history-v276.test.mjs",
  "tests/hunt-device-recovery-v276.test.mjs",
  "tests/hunt-mimicry-native-v276.test.mjs",
  "tests/mimicry-campaign-write-v276.test.mjs",
  "tests/hunt-weapon-effects-v276.test.mjs",
  "tests/hunt-weapon-effects-native-v276.test.mjs",
  "tests/mimicry-preview-v277.test.mjs",
  "tests/mimicry-qa-diagnostics-v282.test.mjs",
  "tests/phg-disc-recovery-native-v277.test.mjs",
  "tests/phg-device-flight-native-v278.test.mjs",
  "tests/mimicry-occlusion-v278.test.mjs",
  "tests/phg-device-contact-native-v279.test.mjs",
  "tests/mimicry-lifecycle-v279.test.mjs",
  "tests/phg-projectile-boundaries-native-v280.test.mjs",
  "tests/phg-cover-breakage-native-v280.test.mjs",
  "tests/phg-exalted-paired-render-native-v280.test.mjs",
  "tests/phg-crossbolt-projector-native-v280.test.mjs",
  "tests/phg-crossbolt-native-v282.test.mjs",
  "tests/phg-oni-chain-render-v280.test.mjs",
  "tests/phg-device-lifecycle-native-v281.test.mjs",
  "tests/phg-carried-mimicry-native-v282.test.mjs",
  "tests/hunt-carcass-transport-v277.test.mjs",
  "tests/hunt-projectile-runtime.test.mjs",
  "tests/isles-audio-continuity-v280.test.mjs",
  "tests/isles-face-continuity-v280.test.mjs",
  "tests/yautja-face-timeline-v282.test.mjs",
  "tests/hunt-face-actor-lifecycle-v283.test.mjs",
  "tests/isles-phg-models-v283.test.mjs",
  "tests/isles-projectile-collision-v283.test.mjs",
  "tests/isles-vocal-occlusion-v281.test.mjs",
  "tests/isles-remote-audio-v270.test.mjs",
  "tests/phg-arsenal-v275.test.mjs",
  "tests/phg-arsenal-native-v275.test.mjs",
  "tests/phg-produced-arsenal-v275.test.mjs",
  "tests/phg-visual-revisions-v280.test.mjs",
  "tests/scene-audio.test.mjs",
  "tests/yautja-spatial-vocal-v270.test.mjs",
  "tests/yautja-vocal-restoration.test.mjs",
  "tests/yautja-live-mask-v283.test.mjs",
  "tests/game-client-ship-flow.test.mjs",
];
const result = spawnSync(process.execPath, ["--test", "--test-reporter=spec", "--test-concurrency=1", ...tests], {
  cwd: fileURLToPath(new URL("../", import.meta.url)), stdio: "inherit",
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
