import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { materializeDeclaredRuntimeInputsV113 } from "../scripts/materialize-declared-runtime-inputs-v113.mjs";

const declarationPath = "scripts/runtime-v113-inputs.json";
const admissionPath = "docs/qa/current-integration-20261208/admission.json";
const runtimePath = "docs/qa/current-integration-20261208/runtime-inputs.json";
const oldRuntimePath = "docs/qa/current-integration-20261103/runtime-inputs.json";

function git(root, args, options = {}) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], ...options }).trim();
}
async function put(root, name, contents) {
  await mkdir(path.dirname(path.join(root, name)), { recursive: true });
  await writeFile(path.join(root, name), contents);
}
const manifest = inputs => JSON.stringify({ schemaVersion: 1, release: "V113", sourceInputs: inputs }, null, 2) + "\n";
async function fixture(t, inputs = ["visible.ts", "new-source/input.json"], sparse = true) {
  const root = await mkdtemp(path.join(tmpdir(), "yautja-declared-inputs-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  git(root, ["init", "--object-format=sha1"]);
  git(root, ["config", "user.name", "Declared input fixture"]);
  git(root, ["config", "user.email", "fixture@example.invalid"]);
  git(root, ["config", "commit.gpgsign", "false"]);
  git(root, ["config", "core.hooksPath", path.join(root, "empty-hooks")]);
  await mkdir(path.join(root, "empty-hooks"));
  await put(root, declarationPath, manifest(inputs));
  await put(root, "visible.ts", "export const fixture = 1;\n");
  await put(root, "new-source/input.json", '{"source":"committed","identity":7}\n');
  await put(root, admissionPath, '{"status":"historical-admission","source":"original"}\n');
  await put(root, runtimePath, '{"scope":"current-original","entries":[]}\n');
  await put(root, oldRuntimePath, '{"scope":"November-immutable","entries":[]}\n');
  git(root, ["add", "."]);
  git(root, ["commit", "-m", "Fixture"]);
  if (sparse) git(root, ["sparse-checkout", "set", "--no-cone", "--stdin"], {
    input: ["/scripts/", "/visible.ts", "/docs/"].join("\n") + "\n",
  });
  return root;
}
async function history(root) {
  return Promise.all([admissionPath, runtimePath, oldRuntimePath].map(file => readFile(path.join(root, file), "utf8")));
}
async function sparsePatterns(root) {
  try { return await readFile(path.join(root, ".git/info/sparse-checkout"), "utf8"); }
  catch (error) { if (error.code === "ENOENT") return null; throw error; }
}

test("hydrates a new regular sparse source from HEAD and preserves both historic inventories and local unrelated admission bytes", async t => {
  const root = await fixture(t);
  await assert.rejects(readFile(path.join(root, "new-source/input.json")), { code: "ENOENT" });
  await put(root, admissionPath, '{"status":"historical-admission","local-note":"keep exactly"}\n');
  const before = await history(root), head = git(root, ["rev-parse", "HEAD"]);
  const result = await materializeDeclaredRuntimeInputsV113({ root });
  assert.equal(await readFile(path.join(root, "new-source/input.json"), "utf8"),
    git(root, ["show", "HEAD:new-source/input.json"]) + "\n");
  assert.equal(result.sourceCommit, head);
  assert.equal(result.materializedFiles, 1);
  assert.equal(result.declaredFiles, 2);
  assert.equal(result.verifiedFiles, 3);
  assert.equal(result.runtimeExecuted, false);
  assert.match(result.inventorySha256, /^[a-f0-9]{64}$/);
  assert.deepEqual(await history(root), before);
  assert.equal(git(root, ["rev-parse", "HEAD"]), head);
  const repeated = await materializeDeclaredRuntimeInputsV113({ root });
  assert.equal(repeated.materializedFiles, 0);
  assert.equal(repeated.inventorySha256, result.inventorySha256);
});

test("refuses a locally modified declared source before any hydration", async t => {
  const root = await fixture(t), patterns = await sparsePatterns(root), before = await history(root);
  await put(root, "visible.ts", "export const fixture = 'local-work';\n");
  await assert.rejects(materializeDeclaredRuntimeInputsV113({ root }), /local or staged changes|differ from HEAD/);
  assert.equal(await readFile(path.join(root, "visible.ts"), "utf8"), "export const fixture = 'local-work';\n");
  await assert.rejects(readFile(path.join(root, "new-source/input.json")), { code: "ENOENT" });
  assert.equal(await sparsePatterns(root), patterns);
  assert.deepEqual(await history(root), before);
});

test("refuses staged work even if working bytes were restored to the HEAD version", async t => {
  const root = await fixture(t), headBytes = await readFile(path.join(root, "visible.ts"));
  await put(root, "visible.ts", "export const fixture = 'staged-work';\n");
  git(root, ["add", "visible.ts"]);
  await writeFile(path.join(root, "visible.ts"), headBytes);
  const staged = git(root, ["show", ":visible.ts"]);
  await assert.rejects(materializeDeclaredRuntimeInputsV113({ root }), /local or staged changes/);
  assert.equal(git(root, ["show", ":visible.ts"]), staged);
  assert.deepEqual(await readFile(path.join(root, "visible.ts")), headBytes);
});

test("a local deletion is not treated as an absent sparse source", async t => {
  const root = await fixture(t);
  await rm(path.join(root, "visible.ts"));
  await assert.rejects(materializeDeclaredRuntimeInputsV113({ root }), /local or staged changes/);
  await assert.rejects(readFile(path.join(root, "visible.ts")), { code: "ENOENT" });
});

test("refuses unsafe and duplicate HEAD declarations without changing sparse patterns or admissions", async t => {
  const unsafe = ["../outside", "/absolute", "a//b", "a/./b", "a/../b", ".git/config",
    "a\\b", "a*glob", "a?glob", "a[glob]", "a\nb", "a\0b", "C:/absolute", "a ", " a", " "];
  for (const name of unsafe) {
    const root = await fixture(t, [name]), patterns = await sparsePatterns(root), before = await history(root);
    await assert.rejects(materializeDeclaredRuntimeInputsV113({ root }), /Unsafe declared source path/);
    assert.equal(await sparsePatterns(root), patterns, JSON.stringify(name));
    assert.deepEqual(await history(root), before, JSON.stringify(name));
  }
  const root = await fixture(t, ["visible.ts", "visible.ts"]);
  await assert.rejects(materializeDeclaredRuntimeInputsV113({ root }), /Duplicate declared source path/);
});

test("an untracked file cannot substitute for a declared HEAD source", async t => {
  const root = await fixture(t, ["visible.ts", "untracked.txt"]);
  await put(root, "untracked.txt", "untracked content must stay\n");
  const before = await history(root), patterns = await sparsePatterns(root);
  await assert.rejects(materializeDeclaredRuntimeInputsV113({ root }), /not a regular HEAD blob/);
  assert.equal(await readFile(path.join(root, "untracked.txt"), "utf8"), "untracked content must stay\n");
  assert.equal(await sparsePatterns(root), patterns);
  assert.deepEqual(await history(root), before);
});

test("refuses a HEAD symlink instead of following it", { skip: process.platform === "win32" }, async t => {
  const root = await fixture(t, ["visible.ts"], false);
  await symlink("visible.ts", path.join(root, "head-link.ts"));
  await put(root, declarationPath, manifest(["head-link.ts"]));
  git(root, ["add", "."]); git(root, ["commit", "-m", "Declared symlink"]);
  await assert.rejects(materializeDeclaredRuntimeInputsV113({ root }), /not a regular HEAD blob/);
  assert.equal(await readFile(path.join(root, "visible.ts"), "utf8"), "export const fixture = 1;\n");
});

test("refuses a local ancestor symlink without modifying its external target", { skip: process.platform === "win32" }, async t => {
  const root = await fixture(t), elsewhere = await mkdtemp(path.join(tmpdir(), "yautja-declared-target-"));
  t.after(() => rm(elsewhere, { recursive: true, force: true }));
  await put(elsewhere, "input.json", "external bytes must stay\n");
  await symlink(elsewhere, path.join(root, "new-source"));
  await assert.rejects(materializeDeclaredRuntimeInputsV113({ root }), /non-regular worktree path|local or staged changes/);
  assert.equal(await readFile(path.join(elsewhere, "input.json"), "utf8"), "external bytes must stay\n");
});

test("refuses a dirty local declaration even though canonical inputs are read from Git", async t => {
  const root = await fixture(t), before = await history(root);
  const local = manifest(["visible.ts"]);
  await put(root, declarationPath, local);
  await assert.rejects(materializeDeclaredRuntimeInputsV113({ root }), /local or staged changes|differ from HEAD/);
  assert.equal(await readFile(path.join(root, declarationPath), "utf8"), local);
  await assert.rejects(readFile(path.join(root, "new-source/input.json")), { code: "ENOENT" });
  assert.deepEqual(await history(root), before);
});
