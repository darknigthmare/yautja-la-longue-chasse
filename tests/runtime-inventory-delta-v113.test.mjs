import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { buildRuntimeInventoryDeltaV113, emitRuntimeInventoryDeltaV113,
  RUNTIME_INVENTORY_SCOPE_V113 } from "../scripts/emit-runtime-inventory-delta-v113.mjs";

const BASE = "docs/qa/current-integration-20261208/runtime-inputs.json";
const CANDIDATE = "outputs/runtime-inputs.candidate.json";
const OUTPUT = "outputs/runtime-inputs.delta.json";
const SCRIPT = "scripts/emit-runtime-inventory-delta-v113.mjs";
const canonical = value => Buffer.from(JSON.stringify(value, null, 2) + "\n");
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const blob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
function git(root, args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}
async function put(root, name, bytes) {
  await mkdir(path.dirname(path.join(root, name)), { recursive: true });
  await writeFile(path.join(root, name), bytes);
}
async function entry(root, name) {
  const bytes = await readFile(path.join(root, name));
  return { path: name, bytes: bytes.length, sha256: digest(bytes) };
}
function inventory(baseline, entries) {
  entries = [...entries].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return { scope: RUNTIME_INVENTORY_SCOPE_V113, baseline, files: entries.length,
    bytes: entries.reduce((n, row) => n + row.bytes, 0), entries };
}
async function fixture(t, { unchanged = false, quoted = false } = {}) {
  const root = await mkdtemp(path.join(tmpdir(), "yautja-runtime-delta-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  git(root, ["init", "--object-format=sha1"]);
  for (const [name, value] of [["user.name", "Metadata fixture"], ["user.email", "fixture@example.invalid"],
    ["commit.gpgsign", "false"], ["core.autocrlf", "false"], ["core.hooksPath", path.join(root, "empty-hooks")]]) {
    git(root, ["config", name, value]);
  }
  await mkdir(path.join(root, "empty-hooks"));
  await put(root, ".gitignore", "outputs/\n");
  await put(root, SCRIPT, await readFile(new URL("../scripts/emit-runtime-inventory-delta-v113.mjs", import.meta.url)));
  await put(root, "docs/baseline.json", '{"historic":"fixed"}\n');
  await put(root, "app/a.ts", "original\n");
  await put(root, "app/retained.ts", "retained\n");
  await put(root, "app/removed.ts", "removed-from-scope-but-still-in-Git\n");
  const quotedPath = quoted ? "app/" + '"'.repeat(240) + "/" + '"'.repeat(240) + ".ts" : null;
  if (quotedPath) await put(root, quotedPath, "old\n");
  const baseline = await entry(root, "docs/baseline.json");
  const oldPaths = ["app/a.ts", "app/retained.ts", "app/removed.ts", ...(quotedPath ? [quotedPath] : [])];
  const base = inventory(baseline, await Promise.all(oldPaths.map(name => entry(root, name))));
  const baseRaw = canonical(base);
  await put(root, BASE, baseRaw);
  git(root, ["add", "."]); git(root, ["commit", "-m", "Admitted fixture metadata"]);
  let candidate = base;
  if (!unchanged) {
    await put(root, "app/a.ts", "changed\n");
    await put(root, "app/new.ts", "new\n");
    if (quotedPath) await put(root, quotedPath, "new version\n");
    git(root, ["add", "."]); git(root, ["commit", "-m", "Current fixture source"]);
    candidate = inventory(baseline, await Promise.all(["app/a.ts", "app/new.ts", "app/retained.ts",
      ...(quotedPath ? [quotedPath] : [])].map(name => entry(root, name))));
  }
  const candidateRaw = canonical(candidate);
  await put(root, CANDIDATE, candidateRaw);
  const receipt = '{"status":"CANDIDATE_GENERATED_NOT_ADMITTED","preserve":"original"}\n';
  await put(root, "outputs/runtime-generator-receipt.json", receipt);
  return { root, base, baseRaw, candidate, candidateRaw, receipt };
}
function reconstruct(base, report) {
  const rows = new Map(base.entries.map(row => [row.path, row]));
  for (const row of report.removed) rows.delete(row.path);
  for (const change of report.changed) rows.set(change.after.path, change.after);
  for (const row of report.added) rows.set(row.path, row);
  return canonical(inventory(base.baseline, [...rows.values()]));
}
function parseLines(text) {
  const lines = text.trim().split("\n");
  assert.ok(lines.every(line => Buffer.byteLength(line) < 2000));
  assert.match(lines[0], /^RUNTIME_INVENTORY_DELTA_HEADER /);
  assert.match(lines.at(-1), /^RUNTIME_INVENTORY_DELTA_END /);
  const header = JSON.parse(lines[0].slice("RUNTIME_INVENTORY_DELTA_HEADER ".length));
  const rows = lines.slice(1, -1).map(line => {
    assert.match(line, /^RUNTIME_INVENTORY_DELTA_ROW /);
    return JSON.parse(line.slice("RUNTIME_INVENTORY_DELTA_ROW ".length));
  });
  const end = JSON.parse(lines.at(-1).slice("RUNTIME_INVENTORY_DELTA_END ".length));
  const report = { schemaVersion: 1, status: header.status, sourceCommit: header.sourceCommit,
    base: header.base, candidate: header.candidate, unchangedCount: header.unchangedCount,
    added: [], changed: [], removed: [] };
  for (const row of rows) {
    if (row.kind === "added") report.added.push(row.after);
    else if (row.kind === "changed") report.changed.push({ before: row.before, after: row.after });
    else if (row.kind === "removed") report.removed.push(row.before);
    else assert.fail("Unknown metadata row kind");
  }
  assert.equal(rows.length, header.addedCount + header.changedCount + header.removedCount);
  assert.equal(end.rows, rows.length);
  assert.equal(end.reportBytes, canonical(report).length);
  assert.equal(end.reportSha256, digest(canonical(report)));
  return report;
}

test("the actual CLI emits only bounded metadata, reconstructs candidate bytes exactly, and preserves the original receipt/base", async t => {
  const f = await fixture(t);
  const text = execFileSync(process.execPath, [path.join(f.root, SCRIPT), BASE, CANDIDATE, OUTPUT], {
    cwd: f.root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  });
  const report = parseLines(text);
  assert.equal(report.sourceCommit, git(f.root, ["rev-parse", "HEAD"]));
  assert.equal(report.unchangedCount, 1);
  assert.deepEqual(report.added.map(row => row.path), ["app/new.ts"]);
  assert.deepEqual(report.changed.map(row => row.after.path), ["app/a.ts"]);
  assert.deepEqual(report.removed.map(row => row.path), ["app/removed.ts"]);
  assert.deepEqual(reconstruct(f.base, report), f.candidateRaw);
  assert.equal(report.candidate.sha256, digest(f.candidateRaw));
  assert.equal(report.candidate.gitBlob, blob(f.candidateRaw));
  assert.equal(report.base.sha256, digest(f.baseRaw));
  assert.deepEqual(await readFile(path.join(f.root, OUTPUT)), canonical(report));
  assert.deepEqual(await readFile(path.join(f.root, BASE)), f.baseRaw);
  assert.equal(await readFile(path.join(f.root, "outputs/runtime-generator-receipt.json"), "utf8"), f.receipt);
  assert.equal(Object.hasOwn(report, "scope"), false, "arbitrary scope text is not a report field");
  assert.equal(Object.hasOwn(report, "content"), false);
});

test("unchanged inventories have zero rows and retain the complete count", async t => {
  const f = await fixture(t, { unchanged: true });
  const result = await emitRuntimeInventoryDeltaV113({ root: f.root, basePath: BASE, candidatePath: CANDIDATE, outputPath: OUTPUT });
  assert.equal(result.lines.length, 2);
  assert.equal(result.report.unchangedCount, f.base.files);
  assert.deepEqual(result.report.added, []); assert.deepEqual(result.report.changed, []); assert.deepEqual(result.report.removed, []);
  assert.deepEqual(reconstruct(f.base, result.report), f.candidateRaw);
});

test("unknown content/source fields at the root or row are refused before an artifact is written", async t => {
  const f = await fixture(t);
  for (const mutate of [
    value => { value.content = "not-inventory-data"; },
    value => { value.source = "not-inventory-data"; },
    value => { value.entries[0].content = "not-inventory-data"; },
    value => { value.baseline.extra = "not-inventory-data"; },
  ]) {
    const changed = structuredClone(f.candidate); mutate(changed);
    await put(f.root, CANDIDATE, canonical(changed));
    await assert.rejects(emitRuntimeInventoryDeltaV113({ root: f.root, basePath: BASE, candidatePath: CANDIDATE, outputPath: OUTPUT }), /SCHEMA/);
    await assert.rejects(readFile(path.join(f.root, OUTPUT)), { code: "ENOENT" });
  }
});

test("unsafe, duplicate and unsorted paths are not emitted", async t => {
  const f = await fixture(t);
  for (const name of ["../escape", "/absolute", ".git/config", "a//b", "a/./b", "a/../b",
    "a\\b", "a\nb", "C:/absolute", "name ", "name*", "x".repeat(513)]) {
    const changed = structuredClone(f.candidate); changed.entries[0].path = name;
    await assert.rejects(buildRuntimeInventoryDeltaV113({ root: f.root, baseRaw: f.baseRaw, candidateRaw: canonical(changed) }), /UNSAFE_PATH/);
  }
  const duplicate = structuredClone(f.candidate);
  duplicate.entries[1].path = duplicate.entries[0].path;
  await assert.rejects(buildRuntimeInventoryDeltaV113({ root: f.root, baseRaw: f.baseRaw, candidateRaw: canonical(duplicate) }), /UNSORTED_OR_DUPLICATE_PATH/);
  const unsorted = structuredClone(f.candidate); unsorted.entries.reverse();
  await assert.rejects(buildRuntimeInventoryDeltaV113({ root: f.root, baseRaw: f.baseRaw, candidateRaw: canonical(unsorted) }), /UNSORTED_OR_DUPLICATE_PATH/);
});

test("scope, baseline, aggregate sums, file counts and row hashes must match their contracts", async t => {
  const f = await fixture(t);
  for (const [mutate, message] of [
    [value => { value.scope += " "; }, /SCOPE/],
    [value => { value.baseline.bytes++; }, /BASELINE_CHANGED/],
    [value => { value.bytes++; }, /ENTRY_BYTE_SUM/],
    [value => { value.files++; }, /FILE_COUNT/],
    [value => { value.entries[0].sha256 = "0".repeat(64); }, /CURRENT_SOURCE_DIGEST/],
    [value => { value.entries[0].sha256 = "A".repeat(64); }, /ROW_SHA256/],
  ]) {
    const changed = structuredClone(f.candidate); mutate(changed);
    await assert.rejects(buildRuntimeInventoryDeltaV113({ root: f.root, baseRaw: f.baseRaw, candidateRaw: canonical(changed) }), message);
  }
});

test("noncanonical bytes, duplicate JSON keys, invalid UTF-8 and oversized metadata are refused", async t => {
  const f = await fixture(t);
  const duplicated = f.candidateRaw.toString().replace('  "scope": ',
    '  "scope": ' + JSON.stringify(RUNTIME_INVENTORY_SCOPE_V113) + ',\n  "scope": ');
  for (const raw of [
    Buffer.from(JSON.stringify(f.candidate)), Buffer.from(duplicated), Buffer.from([0xff]),
    Buffer.alloc(8 * 1024 * 1024 + 1, 32),
  ]) {
    await assert.rejects(buildRuntimeInventoryDeltaV113({ root: f.root, baseRaw: f.baseRaw, candidateRaw: raw }),
      /NON_CANONICAL|JSON_ENCODING|INVENTORY_BYTE_LIMIT/);
  }
});

test("row and delta limits are enforced before any broad filesystem query", async t => {
  const f = await fixture(t);
  const rows = count => Array.from({ length: count }, (_, index) => ({
    path: "app/limit-" + String(index).padStart(5, "0") + ".ts", bytes: 0, sha256: "0".repeat(64),
  }));
  const tooManyRows = inventory(f.base.baseline, rows(10001));
  await assert.rejects(buildRuntimeInventoryDeltaV113({ root: f.root, baseRaw: f.baseRaw, candidateRaw: canonical(tooManyRows) }), /LIMIT/);
  const empty = inventory(f.base.baseline, []);
  const tooManyDeltas = inventory(f.base.baseline, rows(2049));
  await assert.rejects(buildRuntimeInventoryDeltaV113({ root: f.root, baseRaw: canonical(empty), candidateRaw: canonical(tooManyDeltas) }), /DELTA_LIMIT/);
});

test("untracked paths, dirty candidate bytes and a locally altered admitted alias are refused", async t => {
  const f = await fixture(t);
  const untracked = structuredClone(f.candidate); untracked.entries[0].path = "app/aaa-untracked.ts";
  await put(f.root, "app/aaa-untracked.ts", "changed\n");
  await assert.rejects(buildRuntimeInventoryDeltaV113({ root: f.root, baseRaw: f.baseRaw, candidateRaw: canonical(untracked) }), /NON_REGULAR_HEAD_PATH/);
  await put(f.root, "app/a.ts", "local modification\n");
  const dirty = inventory(f.candidate.baseline, await Promise.all(f.candidate.entries.map(row => entry(f.root, row.path))));
  await assert.rejects(buildRuntimeInventoryDeltaV113({ root: f.root, baseRaw: f.baseRaw, candidateRaw: canonical(dirty) }), /CURRENT_SOURCE_GIT_BLOB/);
  await put(f.root, "app/a.ts", "changed\n");
  await put(f.root, BASE, canonical({ ...f.base, source: "not-inventory-data" }));
  await assert.rejects(emitRuntimeInventoryDeltaV113({ root: f.root, basePath: BASE, candidatePath: CANDIDATE, outputPath: OUTPUT }), /BASE_ALIAS_DIFFERS_FROM_HEAD/);
});

test("a nonmetadata candidate gives no stdout, no source dump and no output artifact", async t => {
  const f = await fixture(t);
  await put(f.root, CANDIDATE, canonical({ ...f.candidate, content: "not-inventory-data" }));
  let failure;
  try {
    execFileSync(process.execPath, [path.join(f.root, SCRIPT), BASE, CANDIDATE, OUTPUT], {
      cwd: f.root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) { failure = error; }
  assert.ok(failure);
  assert.equal(failure.stdout, "");
  assert.equal(failure.stderr, "RUNTIME_INVENTORY_DELTA_REFUSED ROOT_SCHEMA\n");
  await assert.rejects(readFile(path.join(f.root, OUTPUT)), { code: "ENOENT" });
});

test("generated artifacts cannot overwrite tracked sources or an existing output", async t => {
  const f = await fixture(t);
  await assert.rejects(emitRuntimeInventoryDeltaV113({ root: f.root, basePath: BASE, candidatePath: CANDIDATE,
    outputPath: "app/a.ts" }), /GENERATED_OUTPUT_PATHS/);
  await put(f.root, OUTPUT, "keep existing output\n");
  await assert.rejects(emitRuntimeInventoryDeltaV113({ root: f.root, basePath: BASE, candidatePath: CANDIDATE, outputPath: OUTPUT }), { code: "EEXIST" });
  assert.equal(await readFile(path.join(f.root, OUTPUT), "utf8"), "keep existing output\n");
  git(f.root, ["add", "-f", OUTPUT]); git(f.root, ["commit", "-m", "A tracked output is not writable"]);
  await assert.rejects(emitRuntimeInventoryDeltaV113({ root: f.root, basePath: BASE, candidatePath: CANDIDATE, outputPath: OUTPUT }), /OUTPUT_MUST_BE_UNTRACKED/);
});

test("symlink sources and symlink artifact ancestors cannot escape the worktree",
  { skip: process.platform === "win32" }, async t => {
    const f = await fixture(t);
    const outside = await mkdtemp(path.join(tmpdir(), "yautja-delta-external-"));
    t.after(() => rm(outside, { recursive: true, force: true }));
    await put(outside, "same.ts", "new\n");
    await rm(path.join(f.root, "app/new.ts"));
    await symlink(path.join(outside, "same.ts"), path.join(f.root, "app/new.ts"));
    await assert.rejects(buildRuntimeInventoryDeltaV113({ root: f.root, baseRaw: f.baseRaw, candidateRaw: f.candidateRaw }), /NON_REGULAR_WORKTREE_PATH/);
    await rm(path.join(f.root, "app/new.ts")); await put(f.root, "app/new.ts", "new\n");
    await symlink(outside, path.join(f.root, "outputs/link"));
    await assert.rejects(emitRuntimeInventoryDeltaV113({ root: f.root, basePath: BASE, candidatePath: CANDIDATE,
      outputPath: "outputs/link/delta.json" }), /OUTPUT_PARENT_NOT_REGULAR/);
    await assert.rejects(readFile(path.join(outside, "delta.json")), { code: "ENOENT" });
});

test("a JSONL row that would exceed the byte bound is refused before any artifact is written",
  { skip: process.platform === "win32" }, async t => {
    const f = await fixture(t, { quoted: true });
    await assert.rejects(emitRuntimeInventoryDeltaV113({ root: f.root, basePath: BASE, candidatePath: CANDIDATE, outputPath: OUTPUT }), /JSONL_LINE_LIMIT/);
    await assert.rejects(readFile(path.join(f.root, OUTPUT)), { code: "ENOENT" });
});
