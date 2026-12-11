/** One sequential receipt; repeated exploratory passes never inflate the distinct test count. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url)), startedAt = new Date().toISOString();
const output = resolve(root, "production/freeroam-continuation-v265/clan-leader-shoulder/unit-tests");
const attempt = resolve(output, "attempts", startedAt.replace(/[:.]/g, "-")); mkdirSync(attempt, { recursive: true });
const suites = ["tests/hunter-official-arsenal-v251.test.mjs", "tests/hunter-official-arsenal-references-v260.test.mjs",
  "tests/hunter-official-arsenal-references-v263.test.mjs", "tests/clan-leader-wrist-mount-v264.test.mjs", "tests/clan-leader-shoulder-mount-v265.test.mjs",
  "tests/produced-arsenal-aim.test.mjs", "tests/produced-arsenal-save.test.mjs", "tests/produced-arsenal-wrist-side.test.mjs"];
const sources = ["app/game/hunterClanLeaderTentacleV265.ts", "app/game/hunterOfficialArsenalReferencesV265.ts", "app/game/hunterClanLeaderTentacleV264.ts", "app/game/hunterOfficialArsenalReferencesV264.ts",
  "app/game/hunterOfficialArsenalLinksV251.ts", "app/game/producedArsenal.ts", "app/game/save.ts", "app/game/types.ts",
  "app/game/HunterRigPreview.tsx", "app/game/HuntCanvas.tsx", "app/game/hunterMountedCarry.ts", "app/game/homeworldTraversalAvatarV246.ts",
  "app/game/data/producedArsenal.json", "app/game/data/modularWeaponKits.json", "app/game/data/officialArsenalReferenceLinksV263.json",
  "app/game/systems/weaponModelGameplay.ts", "app/game/systems/huntSystems.ts", "app/game/hunterRig.ts",
  "scripts/qa-clan-leader-shoulder-tests-v265.mjs", ...suites];
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceHashes = Object.fromEntries(sources.map(path => [path, sha(readFileSync(resolve(root, path)))]));
const args = ["--test", "--test-concurrency=1", "--test-reporter=tap", ...suites];
const run = spawnSync(process.execPath, args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const stdout = run.stdout ?? "", stderr = run.stderr ?? "";
writeFileSync(resolve(attempt, "tests.tap"), stdout); writeFileSync(resolve(attempt, "stderr.log"), stderr);
const counts = Object.fromEntries(["tests", "suites", "pass", "fail", "cancelled", "skipped", "todo"].map(key =>
  [key, Number(stdout.match(new RegExp(`^# ${key} (\\d+)$`, "m"))?.[1] ?? -1)]));
const names = [...stdout.matchAll(/^# Subtest: (.+)$/gm)].map(match => match[1]);
const changedSources = sources.filter(path => sha(readFileSync(resolve(root, path))) !== sourceHashes[path]);
const status = run.status === 0 && counts.fail === 0 && counts.tests > 0 && !changedSources.length ? "PASS" : "FAIL";
const report = { startedAt, finishedAt: new Date().toISOString(), status, command: [process.execPath, ...args], exitCode: run.status,
  signal: run.signal, error: run.error ? String(run.error) : null, counts, distinctTestNames: [...new Set(names)],
  countsMeaning: "Node test declarations in eight suites, each executed once in this receipt. Socket cases, browser views and prior reruns are not added to this test count.",
  sourceHashes, changedSources, output: { tap: resolve(attempt, "tests.tap"), tapSha256: sha(stdout), stderrSha256: sha(stderr) } };
writeFileSync(resolve(attempt, "report.json"), JSON.stringify(report, null, 2) + "\n");
writeFileSync(resolve(output, "latest-report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status, counts, uniqueNames: report.distinctTestNames.length, changedSources, exitCode: run.status }));
assert.equal(status, "PASS", stderr || "See the preserved TAP receipt");
assert.equal(report.distinctTestNames.length, counts.tests, "the final declaration count is distinct");
