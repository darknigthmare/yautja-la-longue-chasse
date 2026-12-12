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

test("arsenal CI includes the measured muzzle calibration consumed by the catalogue builder", () => {
  const source = readFileSync(join(root, "scripts/build-produced-arsenal-manifest.py"), "utf8");
  const calibration = source.match(/spec = json\.loads\(\(root \/ "([^"]*hunterMuzzleFlashV258\.json)"\)\.read_text\(\)\)/);
  assert.ok(calibration, "The regression follows the actual builder's calibration input");
  const inputs = [calibration[1]];
  const sparse = workflow.match(/^          sparse-checkout: \|\n((?:            .+\n)+)/m);
  assert.ok(sparse);
  assert.deepEqual(uncoveredInputs(inputs, sparse[1].trim().split("\n").map(line => line.trim())), [],
    "The builder must receive the measured muzzle calibration in its sparse checkout");
  const triggers = [...workflow.matchAll(/^    paths:\n((?:      - '[^']+'\n)+)/gm)];
  assert.equal(triggers.length, 2);
  for (const [index, trigger] of triggers.entries()) {
    const patterns = [...trigger[1].matchAll(/      - '([^']+)'/g)].map(match => match[1]);
    assert.deepEqual(uncoveredInputs(inputs, patterns), [], `Muzzle calibration omitted from CI trigger ${index + 1}`);
  }
});

test("arsenal CI covers each V280 revision source, receipt, current sprite and retained historical sprite", () => {
  const owner = "production/phg-mimicry-arsenal-20261210/v280/art";
  const payload = JSON.parse(readFileSync(join(root, owner, "compiled-revisions.json"), "utf8"));
  const installed = JSON.parse(readFileSync(join(root, "app/game/data/producedArsenal.json"), "utf8"));
  assert.deepEqual(payload.revisions.map(revision => revision.modelId).sort(), ["elder-sword-phg", "feral-crossbolt-gun-phg", "war-club-phg"]);
  const inputs = [`${owner}/compiled-revisions.json`, `${owner}/generation-review.json`,
    "scripts/build-produced-arsenal-manifest.py", "tests/phg-visual-revisions-v280.test.mjs",
    ...payload.revisions.flatMap(revision => {
      const historical = installed.assets.find(asset => asset.id === revision.previousAssetId);
      assert.ok(historical, `${revision.modelId}: the old sprite remains a CI input`);
      return [`public${revision.asset.src}`, `public${historical.src}`];
    })];
  const sparse = workflow.match(/^          sparse-checkout: \|\n((?:            .+\n)+)/m);
  assert.ok(sparse);
  assert.deepEqual(uncoveredInputs(inputs, sparse[1].trim().split("\n").map(line => line.trim())), [], "V280 revision inputs absent from CI checkout");
  const triggers = [...workflow.matchAll(/^    paths:\n((?:      - '[^']+'\n)+)/gm)];
  assert.equal(triggers.length, 2);
  for (const [index, trigger] of triggers.entries()) {
    const patterns = [...trigger[1].matchAll(/      - '([^']+)'/g)].map(match => match[1]);
    assert.deepEqual(uncoveredInputs(inputs, patterns), [], `V280 revision omitted from CI trigger ${index + 1}`);
  }
});


test("arsenal CI retains every pinned V264 body authority, native PNG and negative test", () => {
  const compositionPath = "production/workshop-v264/installed-body-composition-v1.json";
  const composition = JSON.parse(readFileSync(join(root, compositionPath), "utf8"));
  const { spikedTail, upgraded } = composition;
  assert.equal(spikedTail.variantId, "observations-spiked-tail");
  assert.equal(upgraded.variantId, "observations-upgraded");
  const generation = JSON.parse(readFileSync(join(root, spikedTail.headGeneration.path), "utf8"));
  const registration = JSON.parse(readFileSync(join(root, upgraded.registration.path), "utf8"));
  const art = JSON.parse(readFileSync(join(root, upgraded.artExport.path), "utf8"));
  const masters = art.receipts.filter(record => record.id === upgraded.sourceAssetId);
  assert.equal(masters.length, 1, "The body authority requires one identified native master");
  assert.equal(upgraded.runtimeParts.length, 16, "Retain fifteen body windows and detachable predlocks");
  const inputs = [...new Set([
    compositionPath, spikedTail.baseCompiled.path, spikedTail.headGeneration.path,
    upgraded.registration.path, upgraded.artExport.path,
    `public${generation.runtimeSrc}`, `public${registration.variant.fullBodySrc}`, `public${masters[0].src}`,
    ...upgraded.runtimeParts.map(part => `public${part.src}`),
    "app/game/data/userHunterVariants.json", "scripts/build-produced-arsenal-manifest.py",
    "tests/test_registered_bodies_v264.py",
  ])].sort();
  const sparse = workflow.match(/^          sparse-checkout: \|\n((?:            .+\n)+)/m);
  assert.ok(sparse);
  assert.deepEqual(uncoveredInputs(inputs, sparse[1].trim().split("\n").map(line => line.trim())), [],
    "Registered body evidence or its native images are absent from the CI checkout");
  const triggers = [...workflow.matchAll(/^    paths:\n((?:      - '[^']+'\n)+)/gm)];
  assert.equal(triggers.length, 2);
  for (const [index, trigger] of triggers.entries()) {
    const patterns = [...trigger[1].matchAll(/      - '([^']+)'/g)].map(match => match[1]);
    assert.deepEqual(uncoveredInputs(inputs, patterns), [], `V264 body input omitted from CI trigger ${index + 1}`);
  }
  const testCommand = workflow.indexOf("run: python3 tests/test_registered_bodies_v264.py");
  const checkCommand = workflow.indexOf("run: python3 scripts/build-produced-arsenal-manifest.py --check");
  assert.ok(testCommand >= 0 && checkCommand > testCommand,
    "Run the V264 source and rejection cases before admitting the completed arsenal manifest");
});


test("the retained City study sources and native geometry are included in both CI triggers and checkout", () => {
  const source = "production/freeroam-continuation-v261/city-support/integration-records.json";
  const records = JSON.parse(readFileSync(join(root, source), "utf8"));
  const inputs = [source, "production/freeroam-continuation-v261/city-support/native-extraction.json",
    "tests/test_city_short_mount_source_v261.py", `public${records.asset.src}`];
  const sparse = workflow.match(/^          sparse-checkout: \|\n((?:            .+\n)+)/m);
  assert.ok(sparse);
  assert.deepEqual(uncoveredInputs(inputs, sparse[1].trim().split("\n").map(line => line.trim())), []);
  const triggers = [...workflow.matchAll(/^    paths:\n((?:      - '[^']+'\n)+)/gm)];
  assert.equal(triggers.length, 2);
  for (const trigger of triggers) {
    const patterns = [...trigger[1].matchAll(/      - '([^']+)'/g)].map(match => match[1]);
    assert.deepEqual(uncoveredInputs(inputs, patterns), []);
  }
  assert.ok(workflow.includes("run: python3 tests/test_city_short_mount_source_v261.py"));
});

test("the separate Skinner atlas catalogue is checked with its complete native file set", () => {
  const source = "app/game/data/spidermanSkinnerArsenalV1.json";
  const manifest = JSON.parse(readFileSync(join(root, source), "utf8"));
  const inputs = [source, "tests/test_supplemental_arsenal_v1.py", ...manifest.assets.map(asset => `public${asset.src}`)];
  const sparse = workflow.match(/^          sparse-checkout: \|\n((?:            .+\n)+)/m);
  assert.ok(sparse);
  assert.deepEqual(uncoveredInputs(inputs, sparse[1].trim().split("\n").map(line => line.trim())), []);
  for (const trigger of workflow.matchAll(/^    paths:\n((?:      - '[^']+'\n)+)/gm)) {
    const patterns = [...trigger[1].matchAll(/      - '([^']+)'/g)].map(match => match[1]);
    assert.deepEqual(uncoveredInputs(inputs, patterns), []);
  }
  assert.ok(workflow.includes("run: python3 tests/test_supplemental_arsenal_v1.py"));
});

test("PHG source composition preserves historical records before exhaustive PNG validation", () => {
  const script = String.raw`
import copy, importlib.util, json, shutil, sys, tempfile
from pathlib import Path
root = Path(sys.argv[1])
spec = importlib.util.spec_from_file_location("produced_arsenal", root / "scripts/build-produced-arsenal-manifest.py")
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)
owner = Path("production/phg-mimicry-arsenal-20261209/art")
installed = json.loads((root / "app/game/data/producedArsenal.json").read_text())
revisions = json.loads((root / "production/phg-mimicry-arsenal-20261210/v280/art/compiled-revisions.json").read_text())["revisions"]
revised_ids = {row["asset"]["id"] for row in revisions}
bases = {row["modelId"]: row["baseEntry"] for row in revisions}
installed["assets"] = [row for row in installed["assets"] if row["id"] not in revised_ids]
installed["entries"] = [copy.deepcopy(bases.get(row["id"], row)) for row in installed["entries"]]
payload = json.loads((root / owner / "compiled-arsenal.json").read_text())
new_ids = {row["id"] for row in payload["assets"]}
historical = copy.deepcopy(installed)
for field in ("assets", "entries"):
    historical[field] = [row for row in historical[field] if row["id"] not in new_ids]
before = copy.deepcopy(historical)
with tempfile.TemporaryDirectory(prefix="phg-arsenal-composition-") as temporary:
    fixture = Path(temporary)
    (fixture / owner).mkdir(parents=True)
    for name in ("compiled-arsenal.json", "generation-review.json"):
        shutil.copyfile(root / owner / name, fixture / owner / name)
    catalogue_path = fixture / "app/game/data/producedArsenal.json"
    catalogue_path.parent.mkdir(parents=True)
    catalogue_path.write_text(json.dumps(installed))
    native = fixture / "public/assets/produced-arsenal"
    native.mkdir(parents=True)
    # The separate atlas catalogue is part of complete folder coverage, even
    # when this fixture intentionally omits most historical primary images.
    supplemental = json.loads((root / builder.SUPPLEMENTAL_ARSENAL_V1).read_text())
    shutil.copyfile(root / builder.SUPPLEMENTAL_ARSENAL_V1, fixture / builder.SUPPLEMENTAL_ARSENAL_V1)
    for asset in supplemental["assets"]:
        shutil.copyfile(root / "public" / asset["src"].lstrip("/"), native / (asset["id"] + ".png"))
    # The complete folder contains earlier lots too. A lot-level check must not
    # mistake their presence for unregistered files or erase their records.
    (native / (historical["assets"][0]["id"] + ".png")).write_bytes(b"historical-fixture")
    for asset in payload["assets"]:
        shutil.copyfile(root / "public" / asset["src"].lstrip("/"), native / (asset["id"] + ".png"))
    combined = builder.include_phg_arsenal_v275(historical, fixture)
    assert combined == installed, "The additive source must retain every installed record and its order"
    assert historical == before, "Composition must not mutate any historical row"
    # Full coverage remains strict at the completed-catalogue boundary. This
    # deliberately partial fixture must still be rejected by that final check.
    try:
        builder.verify_native_files(combined, fixture)
    except ValueError as error:
        assert "PNG coverage mismatch" in str(error)
    else:
        raise AssertionError("Final native coverage must reject missing historical PNGs")
`;
  const result = spawnSync("python3", ["-c", script, root], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});
