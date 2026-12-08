import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

// Run from the repository root; the bundler erases real type-only imports.
const source = "app/game/phgCustomizationReferencesV177.ts";
const target = "app/game/hunterCustomizationV180.ts";
const result = await build({
  entryPoints: [source], bundle: true, write: false, platform: "node",
  format: "esm", target: "es2022", metafile: true, logLevel: "silent",
});
const graph = Object.fromEntries(Object.entries(result.metafile.inputs).map(([name, value]) =>
  [name, value.imports.filter(edge => !edge.external).map(edge => edge.path)]));
function pathTo(from, to, visited = new Set()) {
  if (from === to) return [from];
  if (visited.has(from)) return null;
  visited.add(from);
  for (const next of graph[from] ?? []) {
    const path = pathTo(next, to, visited);
    if (path) return [from, ...path];
  }
  return null;
}
const returnPath = pathTo(target, source);
const sha = path => createHash("sha256").update(readFileSync(path)).digest("hex");
const script = "production/customisation-lot16/runtime-check-imports.mjs";
const proof = {
  schemaVersion: 1,
  scope: "Runtime imports after actual TypeScript type erasure; new PHG-to-build-validator edge only.",
  command: `node ${script}`,
  verifier: { path: script, sha256: sha(script) },
  source: { path: source, sha256: sha(source) },
  target: { path: target, sha256: sha(target) },
  runtimeGraph: graph,
  newEdge: { from: source, to: target },
  returnPath,
  hasNewCycle: returnPath !== null,
};
writeFileSync("production/customisation-lot16/runtime-import-verification.json", JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof, null, 2));
if (returnPath) process.exitCode = 1;
