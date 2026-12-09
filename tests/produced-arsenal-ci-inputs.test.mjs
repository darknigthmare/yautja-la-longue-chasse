import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const workflow = readFileSync(join(root, ".github/workflows/produced-arsenal-assets.yml"), "utf8");

function accessoryInputs() {
  const inputs = new Set();
  for (const directory of readdirSync(join(root, "production"), { withFileTypes: true })) {
    if (!directory.isDirectory() || !directory.name.startsWith("user-variants-")) continue;
    const owner = `production/${directory.name}`;
    let files;
    try { files = readdirSync(join(root, owner, "accessory-compiled")); }
    catch (error) { if (error.code === "ENOENT") continue; throw error; }
    for (const file of files.filter(name => name.endsWith(".json"))) {
      const path = `${owner}/accessory-compiled/${file}`;
      const compiled = JSON.parse(readFileSync(join(root, path), "utf8"));
      const proof = compiled.verification;
      inputs.add(path);
      inputs.add(`${owner}/reference-inventory.json`);
      for (const key of ["sourceKitPath", "layoutPath", "sourceReferencePath"]) {
        assert.equal(typeof proof[key], "string", `${path}: missing ${key}`);
        inputs.add(proof[key]);
      }
      inputs.add(`public${compiled.collection.referenceSrc}`);
      for (const source of Object.keys(proof.equipmentSources ?? {})) inputs.add(`${owner}/${source}`);
      for (const asset of proof.assets) inputs.add(asset.path);
    }
  }
  assert.ok(inputs.size > 0, "The regression must inspect installed standalone equipment inputs");
  return [...inputs].sort();
}

function uncoveredInputs(inputs, patterns) {
  // Git's native matcher handles the same anchored paths and directory patterns
  // used by non-cone sparse checkout. No asset bytes or catalogue are rewritten.
  const temporary = mkdtempSync(join(tmpdir(), "produced-arsenal-ci-inputs-"));
  const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
  try {
    const init = spawnSync("git", ["init", "--quiet", "--initial-branch=ci-inputs", temporary], { env, encoding: "utf8" });
    assert.equal(init.status, 0, init.stderr);
    assert.ok(patterns.every(pattern => !pattern.startsWith("!")), "Review matcher semantics if CI adds exclusions");
    writeFileSync(join(temporary, ".git/info/exclude"), patterns.map(pattern => `/${pattern.replace(/^\//, "")}`).join("\n") + "\n");
    const result = spawnSync("git", ["-C", temporary, "-c", "core.excludesFile=/dev/null", "check-ignore", "--no-index", "-z", "--stdin"], {
      env, encoding: "utf8", input: inputs.join("\0") + "\0",
    });
    assert.ok(result.status === 0 || result.status === 1, result.stderr);
    const covered = new Set(result.stdout.split("\0").filter(Boolean));
    return inputs.filter(path => !covered.has(path));
  } finally { rmSync(temporary, { recursive: true, force: true }); }
}

function modularInputs() {
  const owner = "production/modular-weapons-20261207";
  const spec = JSON.parse(readFileSync(join(root, owner, "spec.json"), "utf8"));
  const kits = JSON.parse(readFileSync(join(root, "app/game/data/modularWeaponKits.json"), "utf8"));
  const inputs = new Set([
    `${owner}/spec.json`, `${owner}/compiled-arsenal.json`, `${owner}/verification.json`,
    "app/game/data/modularWeaponKits.json", "scripts/build-modular-weapons.mjs",
  ]);
  for (const weapon of spec.weapons) {
    inputs.add(weapon.source);
    for (const view of weapon.views ?? []) inputs.add(view.source);
  }
  for (const kit of kits.kits) {
    inputs.add(`public${kit.masterSrc}`);
    for (const part of kit.parts) inputs.add(`public${part.src}`);
  }
  assert.ok(spec.weapons.length > 0 && kits.kits.length > 0, "The modular regression must inspect native masters and pieces");
  return [...inputs].sort();
}

function huntSupportInputs() {
  const source = "production/hunt-support-v1/compiled-arsenal.json";
  const payload = JSON.parse(readFileSync(join(root, source), "utf8"));
  const bindingsSource = "production/hunt-support-v1/arsenal-bindings.json";
  const bindings = JSON.parse(readFileSync(join(root, bindingsSource), "utf8"));
  const nativeManifest = bindings.sourceManifest;
  assert.equal(nativeManifest, "app/game/data/huntSupportArtV1.json");
  const native = JSON.parse(readFileSync(join(root, nativeManifest), "utf8"));
  const expected = ["clan-wing-scout-original", "wolf-cleaner", "wolf-trace-syringe"];
  assert.deepEqual(payload.entries.map(entry => entry.id).sort(), expected);
  assert.deepEqual(payload.assets.map(asset => asset.id).sort(), expected);
  assert.deepEqual(bindings.entries.map(entry => entry.id).sort(), expected);
  const nativeInputs = bindings.entries.map(binding => {
    const records = native.assets.filter(asset => asset.id === binding.sourceAssetId);
    assert.equal(records.length, 1, `Missing or duplicated native support source: ${binding.sourceAssetId}`);
    return `public${records[0].src}`;
  });
  return [source, bindingsSource, nativeManifest, "app/game/data/producedArsenal.json", "scripts/build-produced-arsenal-manifest.py",
    ...nativeInputs, ...payload.assets.map(asset => `public${asset.src}`)].sort();
}

test("arsenal CI triggers and sparse checkout cover every installed standalone equipment evidence file", () => {
  const inputs = accessoryInputs();
  const sparse = workflow.match(/^          sparse-checkout: \|\n((?:            .+\n)+)/m);
  assert.ok(sparse, "The workflow must declare its sparse checkout explicitly");
  const sparsePatterns = sparse[1].trim().split("\n").map(line => line.trim());
  assert.deepEqual(uncoveredInputs(inputs, sparsePatterns), [], "Standalone equipment evidence missing from CI sparse checkout");

  const triggers = [...workflow.matchAll(/^    paths:\n((?:      - '[^']+'\n)+)/gm)];
  assert.equal(triggers.length, 2, "Check both pull_request and push path filters");
  for (const [index, trigger] of triggers.entries()) {
    const patterns = [...trigger[1].matchAll(/      - '([^']+)'/g)].map(match => match[1]);
    assert.deepEqual(uncoveredInputs(inputs, patterns), [], `Standalone equipment changes omitted from CI trigger ${index + 1}`);
  }
});

test("arsenal CI triggers and sparse checkout cover every modular master, piece and build receipt", () => {
  const inputs = modularInputs();
  const sparse = workflow.match(/^          sparse-checkout: \|\n((?:            .+\n)+)/m);
  assert.ok(sparse, "The workflow must declare its sparse checkout explicitly");
  assert.deepEqual(uncoveredInputs(inputs, sparse[1].trim().split("\n").map(line => line.trim())), [], "Modular inputs missing from CI sparse checkout");
  const triggers = [...workflow.matchAll(/^    paths:\n((?:      - '[^']+'\n)+)/gm)];
  assert.equal(triggers.length, 2);
  for (const [index, trigger] of triggers.entries()) {
    const patterns = [...trigger[1].matchAll(/      - '([^']+)'/g)].map(match => match[1]);
    assert.deepEqual(uncoveredInputs(inputs, patterns), [], `Modular changes omitted from CI trigger ${index + 1}`);
  }
});

test("arsenal CI retains the generated support receipt, primary bindings, image manifest and native source copies", () => {
  const inputs = huntSupportInputs();
  const sparse = workflow.match(/^          sparse-checkout: \|\n((?:            .+\n)+)/m);
  assert.ok(sparse, "The workflow must include the support production handoff in its sparse checkout");
  assert.deepEqual(uncoveredInputs(inputs, sparse[1].trim().split("\n").map(line => line.trim())), [],
    "Support production records or native images are missing from the CI checkout");
  const triggers = [...workflow.matchAll(/^    paths:\n((?:      - '[^']+'\n)+)/gm)];
  assert.equal(triggers.length, 2);
  for (const [index, trigger] of triggers.entries()) {
    const patterns = [...trigger[1].matchAll(/      - '([^']+)'/g)].map(match => match[1]);
    assert.deepEqual(uncoveredInputs(inputs, patterns), [], `Support changes omitted from CI trigger ${index + 1}`);
  }
});

test("arsenal CI retains all five PHG V275 PNGs and their additive production source", () => {
  const owner = "production/phg-mimicry-arsenal-20261209/art";
  const payload = JSON.parse(readFileSync(join(root, owner, "compiled-arsenal.json"), "utf8"));
  assert.equal(payload.assets.length, 5);
  const inputs = [`${owner}/compiled-arsenal.json`, `${owner}/generation-review.json`,
    ...payload.assets.map(asset => `public${asset.src}`)];
  const sparse = workflow.match(/^          sparse-checkout: \|\n((?:            .+\n)+)/m);
  assert.ok(sparse);
  assert.deepEqual(uncoveredInputs(inputs, sparse[1].trim().split("\n").map(line => line.trim())), []);
  const triggers = [...workflow.matchAll(/^    paths:\n((?:      - '[^']+'\n)+)/gm)];
  assert.equal(triggers.length, 2);
  for (const [index, trigger] of triggers.entries()) {
    const patterns = [...trigger[1].matchAll(/      - '([^']+)'/g)].map(match => match[1]);
    assert.deepEqual(uncoveredInputs(inputs, patterns), [], `PHG V275 changes omitted from CI trigger ${index + 1}`);
  }
});
