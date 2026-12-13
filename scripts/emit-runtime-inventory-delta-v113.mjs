#!/usr/bin/env node
/** Strict public inventory metadata only. Never emit source contents or arbitrary fields. */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import path from "node:path";
import { TextDecoder } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";

export const RUNTIME_INVENTORY_SCOPE_V113 = "All current application sources and unchanged original native inputs; complete inherited Homeworld/Pit recipes plus declared V113 qualification sources and their real relative imports; explicit native assets and original provenance. Historical V112/R7 publications remain distinct. Generated V113 reports, captures, freeze and workbooks are excluded.";
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const ROOT_KEYS = ["scope", "baseline", "files", "bytes", "entries"];
const ROW_KEYS = ["path", "bytes", "sha256"];
const REPORT_KEYS = ["schemaVersion", "status", "sourceCommit", "base", "candidate", "unchangedCount", "added", "changed", "removed"];
const MAX_ROWS = 10000, MAX_DELTAS = 2048, MAX_JSON_BYTES = 8 * 1024 * 1024, MAX_REPORT_BYTES = 4 * 1024 * 1024;
const STATUS = "STRICT_RUNTIME_INVENTORY_DELTA_METADATA_ONLY";
const canonical = value => Buffer.from(JSON.stringify(value, null, 2) + "\n");
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const gitBlob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");

function requireMetadata(condition, code) {
  if (!condition) throw new Error("Invalid inventory metadata: " + code);
}
function exactKeys(value, keys, code) {
  requireMetadata(value !== null && typeof value === "object" && !Array.isArray(value), code);
  requireMetadata(JSON.stringify(Object.keys(value)) === JSON.stringify(keys), code);
}
function safePath(value) {
  requireMetadata(typeof value === "string" && value.length > 0 && Buffer.byteLength(value) <= 512 &&
    value === value.trim() && !/^[a-z]:/i.test(value) && !/[\\\x00-\x1f\x7f*?\[\]]/.test(value) &&
    value.split("/").every(part => part && part !== "." && part !== ".." && part.toLowerCase() !== ".git"),
  "UNSAFE_PATH");
  return value;
}
function count(value, maximum = Number.MAX_SAFE_INTEGER) {
  requireMetadata(Number.isSafeInteger(value) && value >= 0 && value <= maximum, "COUNT_OR_LIMIT");
}
function row(value) {
  exactKeys(value, ROW_KEYS, "ROW_SCHEMA");
  safePath(value.path); count(value.bytes);
  requireMetadata(typeof value.sha256 === "string" && /^[a-f0-9]{64}$/.test(value.sha256), "ROW_SHA256");
}
function parseInventory(raw) {
  requireMetadata(Buffer.isBuffer(raw) && raw.length <= MAX_JSON_BYTES, "INVENTORY_BYTE_LIMIT");
  let value;
  try { value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw)); }
  catch { throw new Error("Invalid inventory metadata: JSON_ENCODING"); }
  exactKeys(value, ROOT_KEYS, "ROOT_SCHEMA");
  requireMetadata(value.scope === RUNTIME_INVENTORY_SCOPE_V113, "UNRECOGNIZED_SCOPE");
  row(value.baseline);
  count(value.files, MAX_ROWS); count(value.bytes);
  requireMetadata(Array.isArray(value.entries) && value.entries.length <= MAX_ROWS, "ROW_LIMIT");
  requireMetadata(value.files === value.entries.length, "FILE_COUNT");
  let previous = null, bytes = 0;
  for (const entry of value.entries) {
    row(entry);
    requireMetadata(previous === null || previous < entry.path, "UNSORTED_OR_DUPLICATE_PATH");
    previous = entry.path; bytes += entry.bytes; count(bytes);
  }
  requireMetadata(bytes === value.bytes, "ENTRY_BYTE_SUM");
  requireMetadata(canonical(value).equals(raw), "NON_CANONICAL_OR_DUPLICATE_JSON_KEYS");
  return value;
}
function git(root, args) {
  return execFileSync("git", ["--literal-pathspecs", ...args], {
    cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"],
  });
}
function headFiles(root, files) {
  const entries = new Map();
  for (let index = 0; index < files.length; index += 100) {
    const part = files.slice(index, index + 100);
    const text = git(root, ["ls-tree", "-r", "-z", "--full-tree", "HEAD", "--", ...part]);
    for (const item of text.split("\0").filter(Boolean)) {
      const at = item.indexOf("\t");
      requireMetadata(at > 0, "GIT_TREE_RECORD");
      const [mode, type, object] = item.slice(0, at).split(" ");
      entries.set(item.slice(at + 1), { mode, type, object });
    }
  }
  for (const file of files) {
    const entry = entries.get(file);
    requireMetadata(entry?.type === "blob" && ["100644", "100755"].includes(entry.mode) &&
      /^[a-f0-9]{40}$/.test(entry.object), "NON_REGULAR_HEAD_PATH");
  }
  return entries;
}
async function regularBytes(root, file, maxBytes = Number.MAX_SAFE_INTEGER) {
  safePath(file);
  const parts = file.split("/");
  let target = root;
  for (let index = 0; index < parts.length; index++) {
    target = path.join(target, parts[index]);
    const stat = await lstat(target);
    requireMetadata(!stat.isSymbolicLink() && (index === parts.length - 1 ? stat.isFile() : stat.isDirectory()),
      "NON_REGULAR_WORKTREE_PATH");
    if (index === parts.length - 1) requireMetadata(stat.size <= maxBytes, "INVENTORY_BYTE_LIMIT");
  }
  requireMetadata(await realpath(target) === path.join(root, file), "WORKTREE_PATH_ESCAPE");
  return readFile(target);
}
function metadataDiff(base, candidate) {
  const before = new Map(base.entries.map(entry => [entry.path, entry]));
  const after = new Map(candidate.entries.map(entry => [entry.path, entry]));
  const added = [], changed = [], removed = [];
  let unchangedCount = 0;
  for (const file of [...new Set([...before.keys(), ...after.keys()])].sort()) {
    const old = before.get(file), next = after.get(file);
    if (!old) added.push(next);
    else if (!next) removed.push(old);
    else if (old.bytes === next.bytes && old.sha256 === next.sha256) unchangedCount++;
    else changed.push({ before: old, after: next });
  }
  requireMetadata(added.length + changed.length + removed.length <= MAX_DELTAS, "DELTA_LIMIT");
  return { unchangedCount, added, changed, removed };
}
function reconstruct(base, report) {
  const rows = new Map(base.entries.map(entry => [entry.path, entry]));
  for (const entry of report.removed) rows.delete(entry.path);
  for (const entry of report.changed) rows.set(entry.after.path, entry.after);
  for (const entry of report.added) rows.set(entry.path, entry);
  return canonical({
    scope: base.scope, baseline: base.baseline, files: report.candidate.files, bytes: report.candidate.entryBytes,
    entries: [...rows.values()].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0),
  });
}

export async function buildRuntimeInventoryDeltaV113({ root, baseRaw, candidateRaw }) {
  root = await realpath(root);
  const base = parseInventory(baseRaw), candidate = parseInventory(candidateRaw);
  requireMetadata(base.scope === candidate.scope &&
    canonical(base.baseline).equals(canonical(candidate.baseline)), "SCOPE_OR_BASELINE_CHANGED");
  const delta = metadataDiff(base, candidate);
  const sourceCommit = git(root, ["rev-parse", "HEAD"]).trim();
  requireMetadata(/^[a-f0-9]{40}$/.test(sourceCommit) &&
    git(root, ["rev-parse", "--show-object-format"]).trim() === "sha1", "GIT_SOURCE_IDENTITY");
  const paths = [...new Set([base.baseline.path, ...base.entries.map(entry => entry.path),
    ...candidate.entries.map(entry => entry.path)])].sort();
  const head = headFiles(root, paths);
  // Old changed rows belong to the admitted base, not the new HEAD. Their
  // metadata is preserved; current candidate bytes are checked directly.
  const verify = async entry => {
    const bytes = await regularBytes(root, entry.path);
    requireMetadata(bytes.length === entry.bytes && sha256(bytes) === entry.sha256, "CURRENT_SOURCE_DIGEST");
    requireMetadata(gitBlob(bytes) === head.get(entry.path).object, "CURRENT_SOURCE_GIT_BLOB");
  };
  await verify(candidate.baseline);
  for (const entry of candidate.entries) await verify(entry);
  requireMetadata(git(root, ["rev-parse", "HEAD"]).trim() === sourceCommit, "HEAD_CHANGED");
  const report = {
    schemaVersion: 1, status: STATUS, sourceCommit,
    base: { sha256: sha256(baseRaw), bytes: baseRaw.length, files: base.files },
    candidate: { sha256: sha256(candidateRaw), gitBlob: gitBlob(candidateRaw), bytes: candidateRaw.length,
      files: candidate.files, entryBytes: candidate.bytes },
    ...delta,
  };
  requireMetadata(reconstruct(base, report).equals(candidateRaw), "EXACT_RECONSTRUCTION");
  return report;
}

function jsonl(report) {
  exactKeys(report, REPORT_KEYS, "REPORT_SCHEMA");
  const reportRaw = canonical(report);
  requireMetadata(reportRaw.length <= MAX_REPORT_BYTES, "REPORT_BYTE_LIMIT");
  const header = {
    schemaVersion: 1, status: STATUS, sourceCommit: report.sourceCommit, base: report.base, candidate: report.candidate,
    unchangedCount: report.unchangedCount, addedCount: report.added.length,
    changedCount: report.changed.length, removedCount: report.removed.length,
  };
  const rows = [
    ...report.added.map(after => ({ kind: "added", after })),
    ...report.changed.map(change => ({ kind: "changed", ...change })),
    ...report.removed.map(before => ({ kind: "removed", before })),
  ].sort((a, b) => {
    const ap = (a.after ?? a.before).path, bp = (b.after ?? b.before).path;
    return ap < bp ? -1 : ap > bp ? 1 : 0;
  });
  const lines = [
    "RUNTIME_INVENTORY_DELTA_HEADER " + JSON.stringify(header),
    ...rows.map(entry => "RUNTIME_INVENTORY_DELTA_ROW " + JSON.stringify(entry)),
    "RUNTIME_INVENTORY_DELTA_END " + JSON.stringify({ schemaVersion: 1, rows: rows.length,
      reportBytes: reportRaw.length, reportSha256: sha256(reportRaw) }),
  ];
  requireMetadata(lines.every(line => Buffer.byteLength(line) < 2000), "JSONL_LINE_LIMIT");
  return { reportRaw, lines };
}

export async function emitRuntimeInventoryDeltaV113({ root = ROOT, basePath, candidatePath, outputPath }) {
  root = await realpath(root);
  [basePath, candidatePath, outputPath].forEach(safePath);
  requireMetadata(candidatePath.startsWith("outputs/") && outputPath.startsWith("outputs/") &&
    new Set([basePath, candidatePath, outputPath]).size === 3, "GENERATED_OUTPUT_PATHS");
  const baseRaw = await regularBytes(root, basePath, MAX_JSON_BYTES), candidateRaw = await regularBytes(root, candidatePath, MAX_JSON_BYTES);
  const baseHead = headFiles(root, [basePath]).get(basePath);
  requireMetadata(gitBlob(baseRaw) === baseHead.object, "BASE_ALIAS_DIFFERS_FROM_HEAD");
  const trackedOutput = git(root, ["ls-tree", "-r", "-z", "HEAD", "--", outputPath]);
  requireMetadata(trackedOutput === "", "OUTPUT_MUST_BE_UNTRACKED");
  const report = await buildRuntimeInventoryDeltaV113({ root, baseRaw, candidateRaw });
  const inventory = parseInventory(candidateRaw);
  requireMetadata(!inventory.entries.some(entry => [basePath, candidatePath, outputPath].includes(entry.path)),
    "INVENTORY_SELF_REFERENCE");
  const { reportRaw, lines } = jsonl(report);
  const parts = outputPath.split("/");
  let parent = root;
  for (const component of parts.slice(0, -1)) {
    parent = path.join(parent, component);
    try { await mkdir(parent); } catch (error) { if (error.code !== "EEXIST") throw error; }
    const stat = await lstat(parent);
    requireMetadata(stat.isDirectory() && !stat.isSymbolicLink(), "OUTPUT_PARENT_NOT_REGULAR");
  }
  try {
    const stat = await lstat(path.join(root, outputPath));
    requireMetadata(stat.isFile() && !stat.isSymbolicLink(), "OUTPUT_NOT_REGULAR");
  } catch (error) { if (error.code !== "ENOENT") throw error; }
  await writeFile(path.join(root, outputPath), reportRaw, { flag: "wx" });
  return { report, reportRaw, lines };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    requireMetadata(process.argv.length === 5, "USAGE_BASE_CANDIDATE_OUTPUT");
    const result = await emitRuntimeInventoryDeltaV113({
      basePath: process.argv[2], candidatePath: process.argv[3], outputPath: process.argv[4],
    });
    process.stdout.write(result.lines.join("\n") + "\n");
  } catch (error) {
    const code = /^Invalid inventory metadata: ([A-Z0-9_]+)$/.exec(error.message)?.[1] ?? "IO_OR_GIT_VALIDATION_FAILED";
    process.stderr.write("RUNTIME_INVENTORY_DELTA_REFUSED " + code + "\n");
    process.exitCode = 1;
  }
}
