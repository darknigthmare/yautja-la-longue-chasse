/** Recompute current coverage and source-byte inventory. Old V255–257 proof is not reused. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "production/freeroam-recovery-v258/inventory");
const { outputFiles } = await build({ stdin: { contents: [
  'export { HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181.ts";',
  'export { hunterOfficialArsenalLinksV251 } from "./app/game/hunterOfficialArsenalLinksV251.ts";',
  'export { hunterOfficialPartArtStudyV215 } from "./app/game/hunterOfficialPartArtV215.ts";',
  'export { hunterCustomizationCoverageV249 } from "./app/game/hunterCustomizationCoverageV249.ts";',
  'export { PRODUCED_ARSENAL, PRODUCED_ARSENAL_ASSETS } from "./app/game/producedArsenal.ts";',
].join("\n"), resolveDir: root, loader: "ts" }, bundle: true, write: false,
  platform: "node", format: "esm", target: "es2022", logLevel: "silent", metafile: true });
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const references = [...new Map(api.references.map(reference => [reference.id, reference])).values()];
const coverage = api.hunterCustomizationCoverageV249();
const columns = ["referenceCount", "runtimeModuleCount", "modularReferenceCount", "arsenalReferenceCount", "accessoryReferenceCount",
  "tintStudyCount", "materialStudyCount", "referenceOnlyCount", "producedStudyCount", "missingArtCount"];
const totals = Object.fromEntries(columns.map(key => [key, coverage.reduce((sum, row) => sum + row[key], 0)]));
const isUnlinked = reference => api.hunterCustomizationCoverageV249([reference], []).some(row => row.referenceOnlyCount === 1);
const remaining = references.filter(reference => reference.integration === "reference-a-illustrer"
  && isUnlinked(reference) && !api.hunterOfficialPartArtStudyV215(reference.id));
assert.equal(remaining.length, totals.missingArtCount, "The per-reference inventory must reconcile with the actual workshop coverage");
const matches = new Map(remaining.map(reference => [reference.id, []]));
const listed = execFileSync("git", ["ls-tree", "-r", "--name-only", "HEAD", "app/game"], { cwd: root, encoding: "utf8" }).trim().split("\n");
const local = execFileSync("rg", ["--files", "app/game", "-g", "*.json"], { cwd: root, encoding: "utf8" }).trim().split("\n");
const manifests = [...new Set([...listed, ...local].filter(path => path.endsWith(".json")))].sort();
const receipts = [];
function inspect(value, file, location = "$", parents = []) {
  if (typeof value === "string" && matches.has(value)) {
    const owner = [...parents].reverse().find(item => !Array.isArray(item)
      && [item.src, item.rig, item.assetPath, item.file].some(path => typeof path === "string" && path.startsWith("/")));
    if (owner) matches.get(value).push({ manifest: file, location, ownerId: owner.id ?? owner.key ?? owner.assetId ?? null,
      src: owner.src ?? owner.rig ?? owner.assetPath ?? owner.file, role: owner.role ?? null });
  } else if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) inspect(nested, file, location + "." + key, [...parents, value]);
  }
}
for (const path of manifests) {
  const localPath = resolve(root, path);
  const bytes = existsSync(localPath) ? readFileSync(localPath)
    : execFileSync("git", ["show", `HEAD:${path}`], { cwd: root, maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
  receipts.push({ path, bytes: bytes.length, sha256: sha(bytes), readFrom: existsSync(localPath) ? "working-tree" : "git-HEAD" });
  inspect(JSON.parse(bytes.toString("utf8")), path);
}
const assetReceipts = new Map();
function sourceReceipt(src) {
  if (assetReceipts.has(src)) return assetReceipts.get(src);
  const localPath = resolve(root, "public", "." + src);
  let bytes = existsSync(localPath) ? readFileSync(localPath) : null;
  if (!bytes) {
    try { bytes = execFileSync("git", ["--no-lazy-fetch", "show", `HEAD:public${src}`],
      { cwd: root, maxBuffer: 64 * 1024 * 1024, timeout: 10000, stdio: ["ignore", "pipe", "ignore"] }); }
    catch { /* An unfetched object is reported explicitly, never called missing art. */ }
  }
  const gitEntry = bytes ? "" : execFileSync("git", ["ls-tree", "HEAD", "--", `public${src}`], { cwd: root, encoding: "utf8" }).trim();
  const png = bytes?.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  const receipt = bytes ? { available: true, bytes: bytes.length, sha256: sha(bytes),
    ...(png ? { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) } : {}),
    readFrom: existsSync(resolve(root, "public", "." + src)) ? "working-tree" : "git-HEAD" }
    : { available: false, gitTreeBlob: gitEntry.split(/\s+/)[2] ?? null,
      unavailableReason: gitEntry ? "git-object-not-materialized" : "path-not-present-in-current-tree" };
  assetReceipts.set(src, receipt);
  return receipt;
}
const rows = remaining.map(reference => ({ id: reference.id, label: reference.label, slot: reference.slot,
  sourceTitle: reference.sourceTitle, sourceUrl: reference.sourceUrl, media: reference.media,
  exactImageRecords: matches.get(reference.id).map(match => ({ ...match, ...sourceReceipt(match.src) })),
  nextStep: matches.get(reference.id).length
    ? "Verify the exact source's states, composition and body contacts before adding its own runtime binding."
    : "Locate or produce this distinct source-bound part. A similar label or another edition is insufficient.",
}));
const archive = JSON.parse(readFileSync(resolve(root, "app/game/data/archiveRecoveredSprites20261204.json"), "utf8"));
const archiveRows = archive.assets.filter(asset => asset.groupId?.startsWith("customisation-")).map(asset => {
  const actual = sourceReceipt(asset.src);
  if (actual.available) {
    assert.equal(actual.sha256, asset.sha256, asset.id + ": archive PNG bytes changed");
    assert.equal(actual.width, asset.width, asset.id + ": native width");
    assert.equal(actual.height, asset.height, asset.id + ": native height");
  }
  const exactArsenalAssets = api.PRODUCED_ARSENAL_ASSETS.filter(item => item.sha256 === asset.sha256).map(item => ({
    id: item.id, src: item.src, referenceIds: item.referenceIds,
    models: api.PRODUCED_ARSENAL.flatMap(entry => entry.visuals.filter(visual => visual.id === item.id)
      .map(visual => ({ entryId: entry.id, role: visual.role, state: visual.state, binding: entry.binding }))),
    workshopReferences: item.referenceIds.flatMap(id => {
      const reference = references.find(item => item.id === id);
      if (!reference) return [];
      return [{ id, label: reference.label, unlinked: isUnlinked(reference),
        exactArsenalChoices: api.hunterOfficialArsenalLinksV251(id).map(link => link.entry.id) }];
    }),
  }));
  return { id: asset.id, label: asset.label, groupId: asset.groupId, kind: asset.kind,
    src: asset.src, expectedSha256: asset.sha256, expectedWidth: asset.width, expectedHeight: asset.height,
    ...actual, sourceArchive: asset.sourceArchive, sourcePath: asset.sourcePath,
    producerStatus: asset.producerStatus, canonicalFidelity: asset.canonicalFidelity,
    rigReadyInArchive: asset.rigReady, humanArtValidated: asset.humanArtValidated,
    sourceNote: asset.sourceNote, exactArsenalAssets };
});
const linkedAliases = references.filter(reference => api.hunterOfficialArsenalLinksV251(reference.id).some(link => link.sourceReferenceId))
  .map(reference => ({ referenceId: reference.id, label: reference.label, links: api.hunterOfficialArsenalLinksV251(reference.id).map(link => ({
    sourceReferenceId: link.sourceReferenceId, entryId: link.entry.id,
    visuals: link.visuals.map(visual => ({ id: visual.id, src: visual.src, state: visual.state, sha256: visual.sha256 })),
  })) }));
mkdirSync(out, { recursive: true });
const report = { schema: "yautja.current-modular-inventory.v258", generatedAt: new Date().toISOString(),
  repositoryHead: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
  scope: "Current catalogue and working-tree manifests, with exact Git fallback for sparse files. Counts describe source links, not human artistic validation or the total number of images still to generate.",
  historicalV257ProofReused: false, canonicalFidelity: "not-certified-1-to-1", totals, coverage,
  remaining: rows.length, exactImageReferences: rows.filter(row => row.exactImageRecords.length).length,
  referencesWithoutExactImageRecord: rows.filter(row => !row.exactImageRecords.length).length,
  linkedAliases, scannedManifests: receipts, rows };
writeFileSync(resolve(out, "current-remaining-inventory.json"), JSON.stringify(report, null, 2) + "\n");
writeFileSync(resolve(out, "archive-customisation-sources.json"), JSON.stringify({
  schema: "yautja.archive-customisation-sources.v258", scope: "All current customisation archive rows. Available PNGs are verified byte-for-byte; unfetched Git objects are listed explicitly. Exact SHA matches identify duplicate arsenal sources, not automatic attachment or artistic validity.",
  verifiedSources: archiveRows.filter(row => row.available).length,
  unmaterializedSources: archiveRows.filter(row => !row.available).map(row => ({ src: row.src, gitTreeBlob: row.gitTreeBlob, reason: row.unavailableReason })),
  sourceCount: archiveRows.length, groupCount: new Set(archiveRows.map(row => row.groupId)).size,
  withExactArsenalAsset: archiveRows.filter(row => row.exactArsenalAssets.length).length,
  withoutExactArsenalAsset: archiveRows.filter(row => !row.exactArsenalAssets.length).length,
  rows: archiveRows,
}, null, 2) + "\n");
const csv = value => '"' + String(value ?? "").replaceAll('"', '""') + '"';
writeFileSync(resolve(out, "remaining-references.csv"), [
  ["referenceId", "slot", "label", "sourceTitle", "sourceUrl", "exactImageRecords", "exactImageSources", "nextStep"].map(csv).join(","),
  ...rows.map(row => [row.id, row.slot, row.label, row.sourceTitle, row.sourceUrl, row.exactImageRecords.length,
    [...new Set(row.exactImageRecords.map(match => match.src))].join(" | "), row.nextStep].map(csv).join(",")),
].join("\n") + "\n");
console.log(JSON.stringify({ output: relative(root, out), totals, remaining: rows.length,
  exactImageReferences: report.exactImageReferences, scannedManifests: receipts.length,
  archiveSources: archiveRows.length, verifiedArchiveSources: archiveRows.filter(row => row.available).length,
  unmaterializedSources: archiveRows.filter(row => !row.available).map(row => ({ src: row.src, blob: row.gitTreeBlob })), archiveGroups: new Set(archiveRows.map(row => row.groupId)).size,
  archiveWithoutExactArsenalAsset: archiveRows.filter(row => !row.exactArsenalAssets.length).length,
  exactAliases: linkedAliases.length }, null, 2));
