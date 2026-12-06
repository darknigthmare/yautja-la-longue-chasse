import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const directory = dirname(fileURLToPath(import.meta.url));
const root = resolve(directory, "../../..");
const files = JSON.parse(readFileSync(resolve(directory, "runtime-test-files.json"), "utf8"));
const inputs = [...files, "app/game/HuntCanvas.tsx", "app/game/HunterRigPreview.tsx",
  "app/game/userHunterVariants.ts", "app/game/producedArsenal.ts", "app/game/save.ts",
  "app/game/data/userHunterVariants.json", "app/game/data/producedArsenal.json",
  "scripts/build-produced-arsenal-manifest.py", "scripts/build-user-variants-20261205.py"];
const hashes = () => Object.fromEntries(inputs.map(path => [path,
  createHash("sha256").update(readFileSync(resolve(root, path))).digest("hex")]));
const before = hashes();
const startedAt = new Date().toISOString();
const command = ["--test", "--test-reporter=tap", "--test-concurrency=1", ...files];
const result = spawnSync(process.execPath, command, { cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
const output = (result.stdout ?? "") + (result.stderr ?? "");
writeFileSync(resolve(directory, "runtime-tests.log"), output);
const totals = Object.fromEntries([...output.matchAll(/^# (tests|suites|pass|fail|cancelled|skipped|todo) (\d+)$/gm)]
  .map(match => [match[1], Number(match[2])]));
const after = hashes();
const changedInputs = inputs.filter(path => before[path] !== after[path]);
const passed = result.status === 0 && totals.tests > 0 && totals.fail === 0 && changedInputs.length === 0;
const report = { schemaVersion: 1, startedAt, finishedAt: new Date().toISOString(),
  nodeVersion: process.version, command: ["node", ...command], files, inputSha256: before,
  changedInputs, totals, exitCode: result.status, signal: result.signal, passed,
  log: "runtime-tests.log", baseline: "d351b99fe70e43692714ef9e720a93b8c1b62eca",
  scope: "One combined run of the recovered variants and LOT16 runtime, preservation, save, mask, bow, framing and arsenal tests. Earlier reports are not added to these totals." };
writeFileSync(resolve(directory, "runtime-verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ passed, files: files.length, totals, changedInputs, exitCode: result.status }));
if (!passed) console.log(output.slice(-6500));
process.exitCode = passed ? 0 : 1;
