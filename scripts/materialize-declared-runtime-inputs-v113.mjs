#!/usr/bin/env node
/** Materialize only declared, regular HEAD sources without replacing local work. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DECLARATION = "scripts/runtime-v113-inputs.json";
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const digest = (algorithm, bytes) => createHash(algorithm).update(bytes).digest("hex");
const gitBlob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
const chunks = values => Array.from({ length: Math.ceil(values.length / 100) }, (_, index) => values.slice(index * 100, index * 100 + 100));

function sourcePath(value) {
  assert.equal(typeof value, "string", "Declared source path must be a string");
  assert.ok(value.length > 0 && value.length <= 4096 && value === value.trim() && !/^[a-z]:/i.test(value) &&
    !/[\\\x00-\x1f\x7f*?\[\]]/.test(value) &&
    value.split("/").every(part => part && part !== "." && part !== ".." && part.toLowerCase() !== ".git"),
  "Unsafe declared source path: " + JSON.stringify(value));
  return value;
}

function git(root, args, options = {}) {
  return execFileSync("git", ["--literal-pathspecs", ...args], {
    cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024, stdio: ["pipe", "pipe", "pipe"], ...options,
  });
}

function headFiles(root, files) {
  const entries = new Map();
  for (const batch of chunks(files)) {
    for (const item of git(root, ["ls-tree", "-r", "-z", "--full-tree", "HEAD", "--", ...batch]).split("\0").filter(Boolean)) {
      const at = item.indexOf("\t");
      assert.ok(at > 0, "Invalid Git tree record");
      const [mode, type, object] = item.slice(0, at).split(" ");
      entries.set(item.slice(at + 1), { mode, type, object });
    }
  }
  for (const file of files) {
    const entry = entries.get(file);
    assert.ok(entry?.type === "blob" && ["100644", "100755"].includes(entry.mode),
      "Declared source is not a regular HEAD blob: " + file);
    assert.match(entry.object, /^[a-f0-9]{40}$/);
  }
  return entries;
}

async function existingBytes(root, file) {
  const parts = file.split("/");
  let current = root;
  for (let index = 0; index < parts.length; index++) {
    current = path.join(current, parts[index]);
    let stat;
    try { stat = await lstat(current); }
    catch (error) { if (error.code === "ENOENT") return null; throw error; }
    assert.ok(!stat.isSymbolicLink() && (index === parts.length - 1 ? stat.isFile() : stat.isDirectory()),
      "Declared source traverses a non-regular worktree path: " + file);
  }
  assert.equal(await realpath(current), path.join(root, file), "Declared source escapes the worktree: " + file);
  return readFile(current);
}

function rejectScopedChanges(root, files) {
  for (const batch of chunks(files)) {
    for (const args of [
      ["diff", "--cached", "--quiet", "--no-ext-diff", "--no-textconv", "HEAD", "--", ...batch],
      ["diff", "--quiet", "--no-ext-diff", "--no-textconv", "--", ...batch],
    ]) {
      try { git(root, args); }
      catch (error) {
        if (error.status === 1) throw new Error("Declared sources contain local or staged changes");
        throw error;
      }
    }
  }
}

export async function materializeDeclaredRuntimeInputsV113({ root = ROOT } = {}) {
  root = await realpath(root);
  const sourceCommit = git(root, ["rev-parse", "HEAD"]).trim();
  assert.match(sourceCommit, /^[a-f0-9]{40}$/);
  assert.equal(git(root, ["rev-parse", "--show-object-format"]).trim(), "sha1",
    "This source materializer requires the repository's SHA-1 Git object format");
  const declarationEntry = headFiles(root, [DECLARATION]).get(DECLARATION);
  const declarationBytes = git(root, ["cat-file", "blob", declarationEntry.object], { encoding: null });
  const declaration = JSON.parse(declarationBytes.toString("utf8"));
  assert.equal(declaration.schemaVersion, 1);
  assert.equal(declaration.release, "V113");
  assert.ok(Array.isArray(declaration.sourceInputs) && declaration.sourceInputs.length > 0);
  const declared = declaration.sourceInputs.map(sourcePath);
  assert.equal(new Set(declared).size, declared.length, "Duplicate declared source path");
  const files = [...new Set([DECLARATION, ...declared])].sort();
  const entries = headFiles(root, files);
  rejectScopedChanges(root, files);
  const missing = [];
  for (const file of files) {
    const bytes = await existingBytes(root, file);
    if (bytes === null) missing.push(file);
    else assert.equal(gitBlob(bytes), entries.get(file).object,
      "Declared worktree bytes differ from HEAD: " + file);
  }
  assert.equal(git(root, ["rev-parse", "HEAD"]).trim(), sourceCommit, "HEAD changed during source preflight");
  if (missing.length) {
    assert.equal(git(root, ["config", "--bool", "core.sparseCheckout"]).trim(), "true",
      "Missing declared sources require an existing sparse checkout");
    let cone = "";
    try { cone = git(root, ["config", "--bool", "core.sparseCheckoutCone"]).trim(); }
    catch (error) { if (error.status !== 1) throw error; }
    assert.notEqual(cone, "true", "Declared exact paths require the existing non-cone sparse checkout");
    git(root, ["sparse-checkout", "add", "--stdin"], { input: files.map(file => "/" + file).join("\n") + "\n" });
  }
  const verified = [];
  for (const file of files) {
    const bytes = await existingBytes(root, file);
    assert.ok(bytes !== null, "Declared source is still absent after materialization: " + file);
    const object = gitBlob(bytes);
    assert.equal(object, entries.get(file).object, "Materialized source differs from HEAD: " + file);
    verified.push({ path: file, bytes: bytes.length, gitBlob: object, sha256: digest("sha256", bytes) });
  }
  rejectScopedChanges(root, files);
  assert.equal(git(root, ["rev-parse", "HEAD"]).trim(), sourceCommit, "HEAD changed during source materialization");
  return {
    schemaVersion: 1, status: "PASS_DECLARED_RUNTIME_INPUTS_MATERIALIZED", sourceCommit,
    declaredFiles: declared.length, verifiedFiles: files.length, materializedFiles: missing.length,
    bytes: verified.reduce((sum, entry) => sum + entry.bytes, 0),
    inventorySha256: digest("sha256", Buffer.from(JSON.stringify(verified, null, 2) + "\n")),
    scope: "Exact regular HEAD declaration and sourceInputs only; local/staged work is refused. This is source materialization, not gameplay or inventory admission.",
    runtimeExecuted: false,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.equal(process.argv.length, 2, "Usage: node scripts/materialize-declared-runtime-inputs-v113.mjs");
  console.log(JSON.stringify(await materializeDeclaredRuntimeInputsV113()));
}
