#!/usr/bin/env node
import { build } from "esbuild";
import sharp from "sharp";
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicRoot = path.join(root, "public");
const args = process.argv.slice(2);
const check = args.includes("--check");
const reportIndex = args.indexOf("--report");
if (reportIndex >= 0 && !args[reportIndex + 1])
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

const validUrl = value => typeof value === "string" &&
  /^\/game\/[A-Za-z0-9._/-]+\.(png|webp)$/i.test(value) &&
  !value.split("/").includes("..") && !value.includes("//") &&
  !value.includes("\\");
async function inspectFile(url) {
  if (!validUrl(url)) return {path:url,status:"invalid-path"};
  const absolute = path.resolve(publicRoot, "." + url);
  if (!absolute.startsWith(publicRoot + path.sep))
    return {path:url,status:"invalid-path"};
  let disk;
  try { disk = await lstat(absolute); }
  catch (error) {
    if (error?.code === "ENOENT") return {path:url,status:"missing"};
    return {path:url,status:"unreadable",reason:String(error?.code ?? "unknown")};
  }
  if (disk.isSymbolicLink()) return {path:url,status:"unsafe-symlink"};
  if (!disk.isFile() || disk.size <= 0) return {path:url,status:"invalid-file"};
  try {
    const bytes = await readFile(absolute);
    const metadata = await sharp(bytes, {failOn:"error"}).metadata();
    if (!metadata.width || !metadata.height || metadata.width < 8 || metadata.height < 8)
      return {path:url,status:"invalid-image"};
    return {path:url,status:metadata.hasAlpha ? "present-alpha" : "present-no-alpha",
      sha256:createHash("sha256").update(bytes).digest("hex"),
      bytes:bytes.length,width:metadata.width,height:metadata.height,
      hasAlpha:!!metadata.hasAlpha,format:metadata.format};
  } catch (error) {
    return {path:url,status:"invalid-image",reason:String(error?.message ?? "decode")};
  }
}

const cache = new Map();
async function inspect(url) {
  if (!cache.has(url)) cache.set(url, await inspectFile(url));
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
  schemaVersion:1,
  auditName:"yautja-biomask-customization-v24",
  createdAt:new Date().toISOString(),
  catalogue:api.BIOMASK_PRODUCTION_COUNTS_V24,
  trackedMasks:records.length,
  uniquePaths:fileEntries.length,
  statusCounts,
  missingPaths:fileEntries.filter(item=>item.status==="missing").map(item=>item.path),
  invalidPaths:fileEntries.filter(item=>!["missing","present-alpha","present-no-alpha"].includes(item.status)),
  masks:records,
  disclaimer:"File exists + alpha + checksum is only technical evidence, never verified 1:1 silhouette, permission, animation or new unlocked mask.",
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
