/** Audit the intentional scalar-hit -> geometric-shot change against the V2
 * commit. This script keeps the historical checks; it never edits test values. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";

const root = process.cwd(), base = "338ffbe9115c41ee667c5ebb62f08b7e0ca78757";
const output = path.join(root, "production/biomask-lifecycle-v3/isles/contact-digests");
await mkdir(output, { recursive: true });
const hash = data => createHash("sha256").update(data).digest("hex");
const digest = value => hash(JSON.stringify(value)).slice(0, 16);
const baselineSources = {}, currentSources = {};
const pinned = file => {
  const data = execFileSync("git", ["show", `${base}:${file}`], { cwd: root, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  baselineSources[file] = hash(data); return data;
};
const source = `export * from './app/game/isles/islesMapV1';
export * from './app/game/isles/islesMovementV1';
export * from './app/game/isles/islesReverseHuntV1';
export * from './app/game/isles/islesReverseHuntMapsV1';`;
async function load(baseline) {
  const result = await build({ stdin: { contents: source, resolveDir: root, loader: "ts" }, bundle: true, write: false,
    platform: "node", format: "esm", logLevel: "silent", plugins: [{ name: "record-executed-sources", setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|json)$/ }, async args => {
        const file = path.relative(root, args.path);
        if (!file.startsWith("app/game/")) return;
        const contents = baseline ? pinned(file) : await readFile(args.path, "utf8");
        if (!baseline) currentSources[file] = hash(contents);
        return { contents, loader: file.endsWith(".json") ? "json" : file.endsWith(".tsx") ? "tsx" : "ts" };
      });
    } }] });
  return { runtime: await import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64")), bundle: hash(result.outputFiles[0].text) };
}
const before = await load(true), after = await load(false);
async function json(name) {
  const file = `app/game/data/${name}.json`, now = await readFile(file, "utf8"), old = pinned(file);
  assert.equal(now, old, "this comparison changes combat, not map/rule data: " + file);
  currentSources[file] = hash(now); return JSON.parse(now);
}
const tuning = await json("islesTuningV1"), rulesBase = await json("islesReverseHuntV1"), definitions = await json("islesReverseHuntMapsV1");
const historic = {
  verdant: ["fa026a0a213d7d8f", "d93f63809427585c", "6c21ca6ae60e4f1d"],
  tallgrass: ["924a0ea58ac35544", "a719a8236df10eb8", "0fff64ab02897d73"],
  saltmarsh: ["a7152dc887d260ea", "0afc12547ec84294", "75de000dce1b3865"],
  hollowpine: ["a3e50c73619d66aa", "9337a937c9c5fd81", "1abdd59009e71b68"],
};
const DT = .05, ticks = 20 * 240, plain = { movement: tuning.movement, cloak: tuning.cloak };
const input = (r, i) => { const phase = Math.floor(i * DT / 8) % 4; return { ...r.NO_MOVE_INPUT_V1,
  moveX: [1, 0, -1, 0][phase], moveZ: [0, 1, 0, -1][phase], run: phase === 1, cloak: i === 40, jump: false,
  strike: i % 30 === 0, plasma: i % 97 === 0, trophyHeld: false, selfDestruct: false, acceptDuel: false }; };
function differences(a, b, prefix = "") {
  if (typeof a === "function" || typeof b === "function" || Object.is(a, b)) return [];
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return [{ path: prefix, before: a, after: b }];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(key => differences(a[key], b[key], prefix ? `${prefix}.${key}` : key));
}
const report = { schema: 1, baselineCommit: base, startedAt: new Date().toISOString(), scope: "Four established Reverse maps, three fixed seeds, original 240-second input replay. Only human shot resolution intentionally changes.",
  scenarios: [], currentFrozen: {}, baselineSources, currentSources, baselineBundle: before.bundle, currentBundle: after.bundle };
for (const [id, oldDigests] of Object.entries(historic)) {
  const sourceMap = await json(definitions.maps[id].mapData);
  const oldMap = before.runtime.parseIslesMapV1(sourceMap, tuning.tileMeters), newMap = after.runtime.parseIslesMapV1(sourceMap, tuning.tileMeters);
  const oldRules = before.runtime.reverseMapRulesV1(rulesBase, definitions.maps[id]), newRules = after.runtime.reverseMapRulesV1(rulesBase, definitions.maps[id]);
  assert.deepEqual(oldRules, newRules); report.currentFrozen[id] = [];
  for (const [n, seed] of [3, 77, 2026].entries()) {
    const old = before.runtime.createReverseHuntV1(oldMap, oldRules, plain, seed), now = after.runtime.createReverseHuntV1(newMap, newRules, plain, seed);
    let oldHits = [], newHits = [], firstDifference = null;
    old.mitigateDamageV268 = (amount, by) => { oldHits.push({ amount, by }); return amount; };
    now.mitigateDamageV268 = (amount, by, contact) => { newHits.push({ amount, by, contact }); return amount; };
    assert.equal(digest(old), digest(now), "same departure state");
    for (let i = 0; i < ticks; i++) {
      oldHits = []; newHits = [];
      before.runtime.stepReverseHuntV1(old, input(before.runtime, i), oldMap, oldRules, plain, DT);
      after.runtime.stepReverseHuntV1(now, input(after.runtime, i), newMap, newRules, plain, DT);
      if (!firstDifference && JSON.stringify(old) !== JSON.stringify(now)) firstDifference = { tick: i + 1, seconds: (i + 1) * DT,
        differences: differences(old, now), sameRng: old.rng === now.rng,
        sameHumanCadences: JSON.stringify(old.humans.map(h => h.fireTimer)) === JSON.stringify(now.humans.map(h => h.fireTimer)),
        previousScalarHits: oldHits, currentGeometricHits: newHits };
    }
    const baselineDigest = digest(old), currentDigest = digest(now);
    assert.equal(baselineDigest, oldDigests[n], "historical digest must still reproduce");
    const repeat = after.runtime.createReverseHuntV1(newMap, newRules, plain, seed);
    for (let i = 0; i < ticks; i++) after.runtime.stepReverseHuntV1(repeat, input(after.runtime, i), newMap, newRules, plain, DT);
    assert.equal(digest(repeat), currentDigest, "the new geometry remains deterministic");
    assert.ok(!("city" in now) && !("arrival" in now), "old maps retain their content boundaries");
    report.currentFrozen[id].push(currentDigest);
    report.scenarios.push({ map: id, seed, baselineDigest, currentDigest, repeatDigest: digest(repeat), firstDifference });
    console.log(id, seed, baselineDigest === currentDigest ? "unchanged" : "combat changed", firstDifference?.differences.map(d => d.path).join(",") ?? "");
  }
}
report.changedDuringRun = [];
for (const [file, expected] of Object.entries(currentSources)) if (hash(await readFile(file)) !== expected) report.changedDuringRun.push(file);
report.status = report.changedDuringRun.length === 0 && report.scenarios.every(s => !s.firstDifference ||
  s.firstDifference.sameRng && s.firstDifference.sameHumanCadences && s.firstDifference.differences.every(d => d.path === "yautja.health"))
  ? "DETERMINISTIC_GEOMETRIC_COMBAT_CHANGE" : "REVIEW_REQUIRED";
report.finishedAt = new Date().toISOString();
await writeFile(path.join(output, "comparison.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, currentFrozen: report.currentFrozen, output }));
if (report.status !== "DETERMINISTIC_GEOMETRIC_COMBAT_CHANGE") process.exitCode = 1;
