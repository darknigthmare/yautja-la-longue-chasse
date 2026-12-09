#!/usr/bin/env node
import { build } from "esbuild";
import sharp from "sharp";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const execFileAsync = promisify(execFile);

const validUrl = value => typeof value === "string" &&
  /^\/game\/[A-Za-z0-9._/-]+\.(png|webp)$/i.test(value) &&
  !value.split("/").includes("..") && !value.includes("//") &&
  !value.includes("\\");
/** HEAD is independent of sparse checkout and makes the evidence reproducible. */
export async function readBiomaskGitInventoryV24(repositoryRoot) {
  try {
    const { stdout: head } = await execFileAsync("git", ["rev-parse", "--verify", "HEAD"],
      { cwd: repositoryRoot, encoding: "utf8" });
    const commit = head.trim();
    const { stdout } = await execFileAsync("git", ["ls-tree", "-r", "-z", "--name-only", commit, "--", "public/"],
      { cwd: repositoryRoot, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
    return { status: "available", commit, paths: new Set(stdout.split("\0").filter(Boolean)) };
  } catch (error) {
    return { status: "unavailable", commit: null, paths: null,
      reason: String(error?.code ?? "git-unavailable") };
  }
}

export async function inspectBiomaskFileV24(url, { publicRoot, gitInventory }) {
  if (!validUrl(url)) return {path:url,status:"invalid-path"};
  const absolute = path.resolve(publicRoot, "." + url);
  if (!absolute.startsWith(publicRoot + path.sep))
    return {path:url,status:"invalid-path"};
  let disk;
  try { disk = await lstat(absolute); }
  catch (error) {
    if (error?.code === "ENOENT") {
      const tracked = gitInventory?.paths?.has("public" + url) ?? null;
      return { path: url,
        status: tracked === true ? "tracked-not-materialized" : tracked === false ? "missing" : "missing-unverified",
        gitTracked: tracked,
      };
    }
    return {path:url,status:"unreadable",reason:String(error?.code ?? "unknown")};
  }
  if (disk.isSymbolicLink()) return {path:url,status:"unsafe-symlink"};
  if (!disk.isFile() || disk.size <= 0) return {path:url,status:"invalid-file"};
  try {
    const bytes = await readFile(absolute);
    const metadata = await sharp(bytes, {failOn:"error"}).metadata();
    if (!metadata.width || !metadata.height || metadata.width < 8 || metadata.height < 8)
      return {path:url,status:"invalid-image"};
    // Metadata alone can succeed on a damaged pixel payload or an empty alpha image.
    const stats = await sharp(bytes, {failOn:"error"}).stats();
    if (metadata.hasAlpha && stats.channels.at(-1)?.max === 0)
      return {path:url,status:"invalid-image",reason:"fully-transparent"};
    return {path:url,status:metadata.hasAlpha ? "present-alpha" : "present-no-alpha",
      sha256:createHash("sha256").update(bytes).digest("hex"),
      bytes:bytes.length,width:metadata.width,height:metadata.height,
      hasAlpha:!!metadata.hasAlpha,format:metadata.format,pixelsDecoded:true,hasVisiblePixels:true};
  } catch (error) {
    return {path:url,status:"invalid-image",reason:String(error?.message ?? "decode")};
  }
}

async function main() {
const publicRoot = path.join(root, "public");
const args = process.argv.slice(2);
const check = args.includes("--check");
const requireMaterialized = args.includes("--require-materialized");
const reportIndex = args.indexOf("--report");
if (reportIndex >= 0 && (!args[reportIndex + 1] || args[reportIndex + 1].startsWith("--")))
  throw new Error("--report expects a file path");

/** Use the live TS registers, never a manually-copied list of known masks. */
const bundle = await build({
  stdin: { contents:
    'export { CURRENT_BIOMASK_PRODUCTION_V24, BIOMASK_PRODUCTION_COUNTS_V24 } from "./app/game/systems/biomaskProductionV24.ts";',
    resolveDir: root, loader: "ts",
  },
  bundle: true, platform: "node", format: "esm", write: false, logLevel: "silent",
});
const moduleText = Buffer.from(bundle.outputFiles[0].text).toString("base64");
const api = await import("data:text/javascript;base64," + moduleText);
const original = api.CURRENT_BIOMASK_PRODUCTION_V24;
if (original.length !== new Set(original.map(item => item.id)).size)
  throw new Error("Two selectable masks share an identity");

// Anchored literal patterns hydrate only the live catalogue's exact image files.
if (args.includes("--list-sparse-paths")) {
  const paths = [...new Set(original.flatMap(mask => [mask.thumbnailPath, mask.rigPath]))].sort();
  if (!paths.every(validUrl)) throw new Error("Cannot hydrate an invalid biomask path");
  process.stdout.write(paths.map(url => "/public" + url).join("\n") + "\n");
  return;
}

const gitInventory = await readBiomaskGitInventoryV24(root);
const cache = new Map();
async function inspect(url) {
  if (!cache.has(url)) cache.set(url, await inspectBiomaskFileV24(url, { publicRoot, gitInventory }));
  return cache.get(url);
}
const records=[];
for (const mask of original) {
  const thumbnail=await inspect(mask.thumbnailPath);
  const rig=await inspect(mask.rigPath);
  records.push({
    id:mask.id,label:mask.label,sourceWork:mask.sourceWork,
    sourceUrl:mask.sourceUrl,sourceEdition:mask.sourceEdition,
    provenance:mask.provenance,evidence:mask.evidence,
    originalSharedShapeId:mask.originalSharedShapeId,
    usedByPresetIds:mask.usedByPresetIds,multiplePresetUsers:mask.multiplePresetUsers,
    thumbnail,rig,
    sourceFidelityCertified:false,
    distinctShapeCertified:false,
    animationCertified:false,
  });
}
const fileEntries=[...cache.values()];
const statusCounts=Object.fromEntries([...new Set(fileEntries.map(x=>x.status))].sort().map(status =>
  [status,fileEntries.filter(x=>x.status===status).length]));
const report={
  schemaVersion:2,
  auditName:"yautja-biomask-customization-v24",
  createdAt:new Date().toISOString(),
  catalogue:api.BIOMASK_PRODUCTION_COUNTS_V24,
  trackedMasks:records.length,
  uniquePaths:fileEntries.length,
  statusCounts,
  repository: { status: gitInventory.status, commit: gitInventory.commit,
    ...(gitInventory.reason ? { reason: gitInventory.reason } : {}) },
  missingPaths:fileEntries.filter(item=>item.status==="missing").map(item=>item.path),
  trackedNotMaterializedPaths:fileEntries.filter(item=>item.status==="tracked-not-materialized").map(item=>item.path),
  unverifiedMissingPaths:fileEntries.filter(item=>item.status==="missing-unverified").map(item=>item.path),
  invalidPaths:fileEntries.filter(item=>!["missing","missing-unverified","tracked-not-materialized","present-alpha","present-no-alpha"].includes(item.status)),
  masks:records,
  disclaimer:"File exists + alpha + checksum is only technical evidence, never verified 1:1 silhouette, permission, animation or new unlocked mask. Tracked-not-materialized means absent on disk but present in the recorded Git tree; its bytes are not verified. Missing means absent on disk and from that Git tree; missing-unverified means Git evidence is unavailable.",
};
if (reportIndex>=0) {
  const dest=path.resolve(root,args[reportIndex+1]);
  await mkdir(path.dirname(dest),{recursive:true});
  await writeFile(dest,JSON.stringify(report,null,2)+"\n","utf8");
}
process.stdout.write(JSON.stringify({
  masks:report.trackedMasks,uniquePaths:report.uniquePaths,
  statuses:statusCounts,invalid:report.invalidPaths.length,report:reportIndex>=0?args[reportIndex+1]:null,
})+"\n");
if (check && report.invalidPaths.length)
  process.exitCode=1; // Missing is reported as work, not silently granted or an automatic build failure.
if (requireMaterialized && fileEntries.some(item=>!["present-alpha","present-no-alpha"].includes(item.status)))
  process.exitCode=1; // CI hydration must actually supply decodable bytes for every registered path.
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await main();
