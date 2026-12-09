/** Current Git evidence must not rewrite or weaken the historical verifier. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, copyFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";

const project = fileURLToPath(new URL("../", import.meta.url));
const sha = value => createHash("sha256").update(value).digest("hex");
test("current input mode proves exact HEAD bytes while historical mode and dirty-source rejection stay strict", () => {
  const root = mkdtempSync(path.join(tmpdir(), "p0p1-current-inputs-"));
  const git = args => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  try {
    const selection = "production/p0p1-20261109/qa/root/test-selection-current.json";
    const manifestFile = "production/p0p1-20261109/qa/ci/runtime-file-inputs.json";
    for (const dir of ["scripts", "docs", path.dirname(selection), path.dirname(manifestFile)]) mkdirSync(path.join(root, dir), { recursive: true });
    for (const name of ["include-p0p1-ci-inputs-20261109.mjs", "build-audio-manifest.mjs"]) copyFileSync(path.join(project, "scripts", name), path.join(root, "scripts", name));
    const selected = Buffer.from('["tests/example.test.mjs"]\n'), old = Buffer.from("historical");
    writeFileSync(path.join(root, selection), selected);
    writeFileSync(path.join(root, "docs/input.json"), old);
    const seed = JSON.stringify({ schemaVersion: 1, selection, selectionSha256: sha(selected), scope: "Historical fixed input evidence",
      files: [{ path: "docs/input.json", bytes: old.length, sha256: sha(old) }] }, null, 2) + "\n";
    writeFileSync(path.join(root, manifestFile), seed);
    git(["init", "-q"]); git(["add", "."]);
    git(["-c", "user.name=QA", "-c", "user.email=qa@example.invalid", "commit", "-qm", "historical"]);
    const current = Buffer.from("current source with a deliberate evolution");
    writeFileSync(path.join(root, "docs/input.json"), current);
    git(["add", "."]); git(["-c", "user.name=QA", "-c", "user.email=qa@example.invalid", "commit", "-qm", "current"]);
    const commit = git(["rev-parse", "HEAD"]).trim();
    const run = args => spawnSync(process.execPath, ["scripts/include-p0p1-ci-inputs-20261109.mjs", ...args],
      { cwd: root, encoding: "utf8", env: { ...process.env, P0P1_CI_MANIFEST: manifestFile, P0P1_CI_OUTPUT: "outputs/current-proof" } });
    assert.notEqual(run(["--check"]).status, 0, "Historical mode must reject changed bytes");
    const verified = run(["--check", "--current-inputs"]);
    assert.equal(verified.status, 0, verified.stderr); assert.equal(JSON.parse(verified.stdout).sourceCommit, commit);
    git(["sparse-checkout", "init", "--no-cone"]); git(["sparse-checkout", "set", "--no-cone", "/*"]);
    const included = run(["--include", "--current-inputs"]);
    assert.equal(included.status, 0, included.stderr);
    const evidence = JSON.parse(readFileSync(path.join(root, "outputs/current-proof/current-runtime-file-inputs-20261203.json"), "utf8"));
    assert.equal(evidence.schemaVersion, 2); assert.equal(evidence.sourceCommit, commit);
    assert.equal(evidence.historicalSeed.sha256, sha(seed)); assert.equal(evidence.files[0].sha256, sha(current));
    assert.equal(evidence.files[0].changedFromHistoricalSeed, true);
    assert.equal(readFileSync(path.join(root, manifestFile), "utf8"), seed, "Historical pins must remain byte-identical");
    writeFileSync(path.join(root, "docs/input.json"), "dirty replacement");
    const dirty = run(["--check", "--current-inputs"]);
    assert.notEqual(dirty.status, 0); assert.match(dirty.stderr, /differs from current Git source/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
