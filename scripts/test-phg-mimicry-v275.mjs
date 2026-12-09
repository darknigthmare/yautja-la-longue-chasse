/** Focused regression gate: no browser launch or generated asset bundle. */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const tests = [
  "tests/mimicry-traps-v275.test.mjs",
  "tests/mimicry-program-v275.test.mjs",
  "tests/motion-detector-v275.test.mjs",
  "tests/mimicry-audio-v275.test.mjs",
  "tests/mimicry-captured-goals-v275.test.mjs",
  "tests/hunt-mimicry-native-v275.test.mjs",
];
const result = spawnSync(process.execPath, ["--test", ...tests], {
  cwd: fileURLToPath(new URL("../", import.meta.url)), stdio: "inherit",
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
