import { assertProducedArsenalSourceCompositionV329 } from "./helpers/produced-arsenal-sources-v329.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { build } from "esbuild";

const source = JSON.parse(await readFile("production/phg-mimicry-arsenal-20261209/art/compiled-arsenal.json", "utf8"));
const review = JSON.parse(await readFile("production/phg-mimicry-arsenal-20261209/art/generation-review.json", "utf8"));
const manifest = JSON.parse(await readFile("app/game/data/producedArsenal.json", "utf8"));
const revisions = JSON.parse(await readFile("production/phg-mimicry-arsenal-20261210/v280/art/compiled-revisions.json", "utf8")).revisions;
const revisionById = Object.fromEntries(revisions.map(revision => [revision.modelId, revision]));
const bundle = await build({ stdin: { contents: `export * from "./app/game/producedArsenal";
  export * from "./app/game/hunterRig";`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const M = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const expected = {
  "alpha-sickle-phg": "sword", "elder-sword-phg": "sword", "city-wrist-launcher-phg": "wrist-cannon",
  "oni-chain-whip-phg": "whip", "feral-crossbolt-gun-phg": "spear-gun",
};

test("five PHG identities compile with their exact generated native bytes and additive source rows", async () => {
  assertProducedArsenalSourceCompositionV329(M);
  assert.equal(source.assets.length, 5);
  assert.equal(review.pixelEditsApplied, false);
  assert.deepEqual(Object.keys(expected).filter(id => revisionById[id]), ["elder-sword-phg", "feral-crossbolt-gun-phg"],
    "only Elder Sword and Feral Crossbolt change defaults among the five V275 identities");
  for (const [id, family] of Object.entries(expected)) {
    const entry = M.producedArsenalById(id), asset = manifest.assets.find(row => row.id === id);
    const historicalEntry = revisionById[id]?.baseEntry ?? manifest.entries.find(row => row.id === id);
    assert.equal(entry.binding.id, family);
    assert.equal(entry.defaultAssetId, revisionById[id]?.asset.id ?? id);
    assert.equal(M.producedArsenalEntryVisual(entry).id, entry.defaultAssetId);
    assert.equal(entry.canonicalFidelity, "not-certified-1-to-1");
    assert.equal(entry.artStatus, "generated-unvalidated");
    assert.deepEqual(historicalEntry, source.entries.find(row => row.id === id));
    assert.deepEqual(entry.binding, historicalEntry.binding);
    assert.deepEqual(asset, source.assets.find(row => row.id === id));
    const bytes = await readFile(`public${asset.src}`), receipt = review.images.find(row => row.id === id);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), receipt.sha256);
    assert.equal(asset.sha256, receipt.sha256);
    assert.equal(bytes.length, asset.bytes);
    assert.equal(bytes.readUInt32BE(16), asset.width); assert.equal(bytes.readUInt32BE(20), asset.height);
    assert.equal(receipt.byteIdenticalToGeneratedSource, true);
    assert.ok(receipt.pivotAlpha >= 128, "native attachment sits on the inspected opaque grip/housing");
  }
});

test("equipping a PHG model selects its functional family without granting or mutating inventory", () => {
  for (const [id, family] of Object.entries(expected)) {
    const save = { inventory: { unlockedWeaponIds: ["wristblades", "sword", "wrist-cannon", "whip", "spear-gun"],
      unlockedGearIds: ["motion-sensor", "audio-decoy"], armorUpgrades: { hunter: 3 } },
    loadout: { armorId: "hunter", weaponIds: ["wristblades", "combistick"], gearIds: ["motion-sensor", "audio-decoy"] },
    appearance: { presetId: "jungle-hunter" }, ownerMarker: "preserved" };
    const before = structuredClone(save), selected = M.equipProducedArsenal(save, id);
    assert.equal(selected.ok, true, id);
    assert.deepEqual(save, before);
    assert.strictEqual(selected.save.inventory, save.inventory);
    assert.equal(selected.save.ownerMarker, "preserved");
    assert.equal(M.selectedProducedArsenal(selected.save.appearance, family).id, id);
    assert.equal(M.producedArsenalVisualFor(selected.save.appearance, family).id, revisionById[id]?.asset.id ?? id);
    assert.deepEqual(M.normalizeProducedArsenalSelections(JSON.parse(JSON.stringify(selected.save.appearance.producedArsenalSelections))), { [family]: id });
    const locked = { ...save, inventory: { ...save.inventory, unlockedWeaponIds: ["wristblades"] } };
    assert.equal(M.equipProducedArsenal(locked, id).failure, "locked");
  }
});

test("the five added models preserve legacy family defaults and distinct source identities", () => {
  for (const [family, id] of Object.entries({ sword: "golden-angel-sword", whip: "dek-whip-neca",
    "wrist-cannon": "assassin-wrist-cannon-neca", "spear-gun": "feral-spear-gun-neca" })) {
    assert.equal(M.selectedProducedArsenal({}, family).id, id);
  }
  const oni = M.producedArsenalById("oni-chain-whip-phg");
  assert.equal(oni.visuals.length, 1);
  assert.equal(oni.visuals[0].state, "coiled");
  assert.equal(oni.visuals[0].registration.anchor, "wrist-gauntlet");
  assert.ok(!oni.visuals.some(visual => visual.role === "projectile"), "the complete housing must not become a thrown sprite");
  assert.equal(M.producedArsenalEntryVisual(M.producedArsenalById("city-wrist-launcher-phg")).registration.anchor, "wrist-cannon");
});

test("native grip, wrist attachment and muzzle transforms remain finite and reflected across actual rig poses", () => {
  const bind = M.solveHunterRig({ pose: "idle", facing: 1, phase: 0 });
  for (const asset of source.assets) {
    const fit = M.producedArsenalRigPlacement(asset);
    const ownPivot = M.transformPoint(fit.sourceToRig, asset.pivot);
    assert.ok(Math.hypot(ownPivot.x - fit.pivot.x, ownPivot.y - fit.pivot.y) < 1e-8, asset.id);
    for (const facing of [-1, 1]) for (const pose of ["idle", "walk", "climb"]) {
      const frame = M.solveHunterRig({ pose, facing, phase: .3 });
      const bone = asset.registration.anchor.startsWith("wrist") ? "armFrontLower" : "handFront";
      let mount = M.relativeBoneMatrix(frame, bind, bone);
      if (asset.registration.anchor === "wrist-cannon") mount = M.multiplyAffine(mount,
        M.producedArsenalWristCannonRegistration(asset, mount, "classic"));
      const full = M.multiplyAffine(mount, fit.sourceToRig);
      const pivot = M.transformPoint(full, asset.pivot), expectedPivot = M.transformPoint(mount, fit.pivot);
      assert.ok(Math.hypot(pivot.x - expectedPivot.x, pivot.y - expectedPivot.y) < 1e-8, asset.id);
      if (asset.muzzle) {
        const muzzle = M.producedArsenalMuzzlePoint(asset, mount);
        assert.deepEqual(muzzle, M.transformPoint(full, asset.muzzle));
        assert.ok(Number.isFinite(muzzle.x) && Number.isFinite(muzzle.y));
        assert.ok(Math.hypot(muzzle.x - pivot.x, muzzle.y - pivot.y) > 20, asset.id);
      }
    }
  }
});

test("the source builder verifies native alpha and merges only five rows, without a destructive sparse rebuild", () => {
  const result = JSON.parse(execFileSync("python3", ["-c", `
import copy, importlib.util, json, pathlib, tempfile
root=pathlib.Path.cwd()
spec=importlib.util.spec_from_file_location('builder',root/'scripts/build-produced-arsenal-manifest.py')
builder=importlib.util.module_from_spec(spec);spec.loader.exec_module(builder)
current=json.loads((root/'app/game/data/producedArsenal.json').read_text())
revisions=json.loads((root/'production/phg-mimicry-arsenal-20261210/v280/art/compiled-revisions.json').read_text())['revisions']
# V275 is still proved against its exact historical source. The V280 overlay
# has its own integration/byte tests and must not redefine these five records.
revised_ids={row['asset']['id'] for row in revisions}
bases={row['modelId']:row['baseEntry'] for row in revisions}
current['assets']=[row for row in current['assets'] if row['id'] not in revised_ids]
current['entries']=[copy.deepcopy(bases.get(row['id'],row)) for row in current['entries']]
source=json.loads((root/'production/phg-mimicry-arsenal-20261209/art/compiled-arsenal.json').read_text())
ids={row['id'] for row in source['entries']}
prior=copy.deepcopy(current)
for field in ('assets','entries'):prior[field]=[row for row in prior[field] if row['id'] not in ids]
before=copy.deepcopy(prior)
rebuilt=builder.include_phg_arsenal_v275(prior,root)
assert rebuilt==current
assert prior==before
assert builder.include_phg_arsenal_v275(rebuilt,root)==rebuilt
with tempfile.TemporaryDirectory(prefix='phg-v275-missing-source-') as name:
    partial=pathlib.Path(name);installed=partial/'app/game/data/producedArsenal.json'
    installed.parent.mkdir(parents=True);installed.write_text(json.dumps(current))
    try:builder.include_phg_arsenal_v275(prior,partial)
    except ValueError as error:assert 'Missing PHG V275' in str(error)
    else:raise AssertionError('Sparse source loss must not silently erase five installed models')
print(json.dumps({'nativeImagesVerified':len(source['assets']),'additions':len(ids),'preservedAssets':len(prior['assets']),'preservedEntries':len(prior['entries']),'idempotent':True,'missingSourceRejected':True}))
`], { encoding: "utf8" }));
  assert.deepEqual(result, { nativeImagesVerified: 5, additions: 5, preservedAssets: manifest.assets.length - revisions.length - 5,
    preservedEntries: manifest.entries.length - 5, idempotent: true, missingSourceRejected: true });
});

test("the additive PHG lot coexists with prior native models while final coverage and pixel integrity stay strict", () => {
  const result = JSON.parse(execFileSync("python3", ["-c", `
import copy, importlib.util, json, pathlib, shutil, tempfile
root=pathlib.Path.cwd()
spec=importlib.util.spec_from_file_location('builder',root/'scripts/build-produced-arsenal-manifest.py')
builder=importlib.util.module_from_spec(spec);spec.loader.exec_module(builder)
source=json.loads((root/'production/phg-mimicry-arsenal-20261209/art/compiled-arsenal.json').read_text())
with tempfile.TemporaryDirectory(prefix='phg-v275-mixed-native-') as name:
    fixture=pathlib.Path(name)
    art=fixture/'production/phg-mimicry-arsenal-20261209/art';art.mkdir(parents=True)
    for file in ('compiled-arsenal.json','generation-review.json'):
        shutil.copyfile(root/'production/phg-mimicry-arsenal-20261209/art'/file,art/file)
    directory=fixture/'public/assets/produced-arsenal';directory.mkdir(parents=True)
    for asset in source['assets']:
        shutil.copyfile(root/'public'/asset['src'].lstrip('/'),fixture/'public'/asset['src'].lstrip('/'))
    # The complete catalogue also carries the separately published supplemental
    # atlas: its pinned source and native PNGs belong to every full installation.
    data=fixture/'app/game/data';data.mkdir(parents=True)
    shutil.copyfile(root/builder.SUPPLEMENTAL_ARSENAL_V1,fixture/builder.SUPPLEMENTAL_ARSENAL_V1)
    for asset in json.loads((root/builder.SUPPLEMENTAL_ARSENAL_V1).read_text())['assets']:
        shutil.copyfile(root/'public'/asset['src'].lstrip('/'),fixture/'public'/asset['src'].lstrip('/'))
    # A prior model uses an unchanged native PNG in this isolated catalogue.
    # Its separate identity reproduces a complete installation, unlike the
    # manifest-only/PHG-only sparse checkout that concealed the original bug.
    historical=copy.deepcopy(source['assets'][0]);historical['id']='prior-native-model-fixture'
    historical['src']='/assets/produced-arsenal/'+historical['id']+'.png'
    shutil.copyfile(directory/(source['assets'][0]['id']+'.png'),directory/(historical['id']+'.png'))
    prior={'assets':[historical],'entries':[]};before=copy.deepcopy(prior)
    combined=builder.include_phg_arsenal_v275(prior,fixture)
    assert prior==before and combined['assets'][0]==historical
    assert len(combined['assets'])==6 and len(combined['entries'])==5
    verified=builder.verify_native_files(combined,fixture)
    assert verified['verifiedPngFiles']==6
    orphan=directory/'unregistered-native-fixture.png';shutil.copyfile(directory/(historical['id']+'.png'),orphan)
    try:builder.verify_native_files(combined,fixture)
    except ValueError as error:assert 'PNG coverage mismatch' in str(error) and 'unregistered-native-fixture' in str(error)
    else:raise AssertionError('The final complete catalogue must still reject an extra PNG')
    orphan.unlink()
    altered=directory/(source['assets'][0]['id']+'.png');original=altered.read_bytes();altered.write_bytes(original[:-1])
    try:builder.include_phg_arsenal_v275(prior,fixture)
    except ValueError as error:assert 'Native byte integrity mismatch' in str(error)
    else:raise AssertionError('The additive lot must still reject changed native bytes')
    altered.write_bytes(original)
    (directory/(historical['id']+'.png')).unlink()
    try:builder.verify_native_files(combined,fixture)
    except ValueError as error:assert 'PNG coverage mismatch' in str(error) and historical['id'] in str(error)
    else:raise AssertionError('The final complete catalogue must still reject missing historical PNGs')
print(json.dumps({'lotAdditions':5,'verifiedNativeModels':6,'priorRecordPreserved':True,'extraPngRejected':True,'missingPriorPngRejected':True,'alteredLotBytesRejected':True}))
`], { encoding: "utf8" }));
  assert.deepEqual(result, { lotAdditions: 5, verifiedNativeModels: 6, priorRecordPreserved: true,
    extraPngRejected: true, missingPriorPngRejected: true, alteredLotBytesRejected: true });
});
