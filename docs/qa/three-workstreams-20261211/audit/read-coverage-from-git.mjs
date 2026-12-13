/** Read-only source metrics: bundle every project input from one immutable Git commit. */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";

const repo = "/workspace/scratch/51b6b89c6452/yautja-integration";
const revision = process.argv[2];
const output = process.argv[3];
if (!revision || !output) throw new Error("Usage: node read-coverage-from-git.mjs COMMIT OUTPUT.json");
const require = createRequire(repo + "/package.json");
const { build, stop } = require("esbuild");
const env = { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0" };
const git = (...args) => execFileSync("git", ["--no-optional-locks", "-C", repo, ...args], { env, maxBuffer: 32 * 1024 * 1024 });
const commit = git("rev-parse", "--verify", revision + "^{commit}").toString().trim();
const files = new Set(git("ls-tree", "-r", "--name-only", "-z", commit).toString().split("\0"));
const inputs = new Map();
const plugin = {
  name: "immutable-git-snapshot",
  setup(api) {
    api.onResolve({ filter: /.*/ }, args => {
      if (args.path === "snapshot-entry") return { path: args.path, namespace: "snapshot-entry" };
      if (!args.path.startsWith(".")) throw new Error(`Unexpected external runtime import: ${args.path}`);
      const directory = args.namespace === "snapshot-entry" ? "" : path.posix.dirname(args.importer);
      const base = path.posix.normalize(path.posix.join(directory, args.path));
      const found = [base, base + ".ts", base + ".tsx", base + ".json", base + ".mjs", base + "/index.ts"].find(p => files.has(p));
      if (!found) throw new Error(`Unresolved snapshot import: ${args.importer} -> ${args.path}`);
      return { path: found, namespace: "git" };
    });
    api.onLoad({ filter: /.*/, namespace: "snapshot-entry" }, () => ({ loader: "ts", contents: [
      'export * from "./app/game/hunterCustomizationCoverageV249";',
      'export { HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181";',
      'export { HUNTER_OFFICIAL_PART_ART_STUDIES_V215 as studies } from "./app/game/hunterOfficialPartArtV215";',
      'export { PRODUCED_ARSENAL as arsenal } from "./app/game/producedArsenal";',
    ].join("\n") }));
    api.onLoad({ filter: /.*/, namespace: "git" }, args => {
      const bytes = git("show", commit + ":" + args.path);
      inputs.set(args.path, { path: args.path, bytes: bytes.length,
        git_blob_sha1: createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex"),
        sha256: createHash("sha256").update(bytes).digest("hex") });
      const ext = path.posix.extname(args.path).slice(1);
      return { contents: bytes.toString("utf8"), loader: ext === "json" ? "json" : ext === "tsx" ? "tsx" : "ts" };
    });
  },
};
try {
  const result = await build({ entryPoints: ["snapshot-entry"], plugins: [plugin], bundle: true, write: false,
    platform: "node", format: "esm", target: "es2022", logLevel: "silent" });
  const api = await import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64"));
  const uniqueReferences = [...new Map(api.references.map(row => [row.id, row])).values()];
  const totals = api.hunterCustomizationCoverageTotalsV258();
  const rows = api.hunterCustomizationCoverageV249();
  const unlinked = uniqueReferences.filter(row => api.hunterCustomizationCoverageTotalsV258([row]).referenceOnlyCount === 1);
  const studies = unlinked.filter(row => api.hunterCustomizationCoverageTotalsV258([row]).producedStudyCount === 1);
  const report = { commit, mode: "source-evaluation-from-immutable-git-objects", browser_executed: false,
    totals, rows, reference_ids: uniqueReferences.map(row => row.id),
    arsenal_reference_ids: uniqueReferences.filter(row => api.hunterCustomizationCoverageTotalsV258([row]).arsenalReferenceCount === 1).map(row => row.id),
    unlinked_reference_ids: unlinked.map(row => row.id),
    remaining_studies: studies.map(row => ({ reference: row, study: api.studies.find(study => study.referenceId === row.id) })),
    total_study_records: api.studies.length, technical_arsenal_record_count: api.arsenal.length,
    inputs: [...inputs.values()].sort((a, b) => a.path.localeCompare(b.path)) };
  await writeFile(output, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ commit, totals, remaining_studies: studies.map(row => row.id),
    technical_arsenal_record_count: api.arsenal.length, input_count: inputs.size, output }, null, 2));
} finally {
  stop();
}
