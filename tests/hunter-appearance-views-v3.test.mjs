import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { HUNTER_VIEWS_V187 } from "../app/game/hunterPartViewsV187.ts";
import {
  HUNTER_APPEARANCE_VIEWS_V3, HUNTER_APPEARANCE_VIEW_LABELS_V3,
  JUNGLE_HUNTER_MASTERS_V3, jungleHunterMasterForViewV3,
  captureHunterAppearanceChoicesV3, resolveHunterAppearanceViewV3,
  resolveHunterPieceViewV3, validateHunterAppearanceRegistryV3,
  hunterPieceHasMaterialMaskV3,
} from "../app/game/hunterAppearanceViewsV3.ts";

const hash = digit => digit.repeat(64);
const body = { assetId: "fixture.body.F", version: "1", sha256: hash("a"), width: 256, height: 384 };
const request = (extra = {}) => ({
  pieceId: "jungle", slot: "biomask", view: "F", pose: "idle", state: "equipped",
  frame: 0, morphId: "classic", anatomicalSide: "center", body, layer: "base", ...extra,
});
const piece = (extra = {}) => ({
  pieceId: "jungle", slot: "biomask", familyId: "biomask", asymmetric: false, mirrorable: false,
  compatibleMorphs: ["classic"], zones: ["primary", "secondary", "accent"], visualCertified1to1: false,
  views: Object.fromEntries(HUNTER_APPEARANCE_VIEWS_V3.map(view => [view, {
    poses: ["idle"], layers: ["base"], status: "art-reviewed", hasZoneMask: true,
  }])), ...extra,
});
const asset = (extra = {}) => ({
  ...request(), kind: "isolated-piece", assetId: "fixture.biomask.F.v1", version: "1",
  src: "/game/assets/fixture/biomask-F.png", width: 256, height: 384,
  sha256: hash("b"), status: "art-reviewed", offset: { x: 0, y: 0 }, ...extra,
});
const mask = (extra = {}) => ({
  src: "/game/assets/fixture/biomask-F-zones.png", width: 256, height: 384, sha256: hash("c"),
  schema: "rgb-material-zones-v1", channels: { red: "primary", green: "secondary", blue: "accent", black: "fixed" },
  targetAssetSha256: hash("b"), targetAssetVersion: "1", review: "art-reviewed", ...extra,
});
const registry = (assets = [asset()], pieces = [piece()]) => ({ assets, pieces });
const appearance = () => ({
  presetId: "custom", bodyMorphId: "classic", biomaskId: "jungle", skinId: "jungle",
  dreadStyleId: "classic", dreadTintId: "black", armorStyleId: "classic", armorTintId: "silver", trophyAdornmentId: "none",
  userVariant: { variantId: "ref01-comic-blue-dreads", partOverrides: { head: "ref01-comic-blue-dreads-head", "shoulder-front": null },
    slotColors: { "shoulder-front": null, "gauntlet-back": { primary: "#123456", secondary: null, accent: null } } },
  producedArsenalSelections: { "plasma-caster": "selected-produced-caster-model" },
  chromaticsV113: { skinHex: "#445566" },
  piecesV146: { biomask: { primary: "#123456", secondary: "#345678", accent: null, light: null } },
  lightsV146: { laser: "#ff2200" },
});
const loadout = () => ({ armorId: "hunter", weaponIds: ["wristblades", "plasma-caster"], gearIds: ["medicomp", "energy-cell"] });

test("17 view IDs preserve the V187 contract and keep both FPS contexts explicit", () => {
  assert.deepEqual(HUNTER_APPEARANCE_VIEWS_V3.slice(0, 15), HUNTER_VIEWS_V187);
  assert.deepEqual(HUNTER_APPEARANCE_VIEWS_V3.slice(15), ["FPS-PLAYER", "FPS-OBSERVED"]);
  assert.equal(new Set(HUNTER_APPEARANCE_VIEWS_V3).size, 17);
  for (const view of HUNTER_APPEARANCE_VIEWS_V3) assert.ok(HUNTER_APPEARANCE_VIEW_LABELS_V3[view]);
});

test("all 17 views receive one immutable appearance, equipment and color snapshot", () => {
  const original = appearance();
  const choices = captureHunterAppearanceChoicesV3(original, loadout(), {
    identity: { version: 1, actorInstanceId: "player:fixture", appearanceProfileId: "profile:fixture" }, visualSignature: "same-state",
    gauntletVariantId: "fixture-wrist-unit", heavyWearV146: { chest: 2 },
  });
  const plans = HUNTER_APPEARANCE_VIEWS_V3.map(view => resolveHunterAppearanceViewV3({
    choices, view, pieces: [request()], registry: registry(),
  }));
  original.piecesV146.biomask.primary = "#ffffff";
  for (const plan of plans) {
    assert.equal(plan.choices, choices);
    assert.equal(plan.choices.appearance.piecesV146.biomask.primary, "#123456");
    assert.equal(plan.choices.appearance.userVariant.partOverrides["shoulder-front"], null);
    assert.equal(plan.choices.appearance.userVariant.slotColors["shoulder-front"], null);
    assert.equal(plan.choices.appearance.producedArsenalSelections["plasma-caster"], "selected-produced-caster-model");
    assert.deepEqual(plan.choices.loadout.weaponIds, ["wristblades", "plasma-caster"]);
    assert.equal(plan.choices.identity.actorInstanceId, "player:fixture");
    assert.equal(plan.choices.visualSignature, "same-state");
    assert.equal(plan.choices.gauntletVariantId, "fixture-wrist-unit");
    assert.deepEqual(plan.choices.heavyWearV146, { chest: 2 });
    assert.equal(plan.pieces[0].request.pieceId, "jungle");
    assert.equal(plan.pieces[0].request.view, plan.view);
  }
  assert.throws(() => { choices.appearance.piecesV146.biomask.primary = "#ffffff"; }, TypeError);
  assert.deepEqual(JSON.parse(JSON.stringify(choices)), choices);
});

test("two actors using the same preset keep independent colors and identities", () => {
  const source = appearance();
  const one = captureHunterAppearanceChoicesV3(source, loadout(), { identity: { version: 1, actorInstanceId: "npc:one", appearanceProfileId: "look:one" } });
  source.piecesV146.biomask.primary = "#ff9900";
  const two = captureHunterAppearanceChoicesV3(source, loadout(), { identity: { version: 1, actorInstanceId: "npc:two", appearanceProfileId: "look:two" } });
  assert.equal(one.appearance.piecesV146.biomask.primary, "#123456");
  assert.equal(two.appearance.piecesV146.biomask.primary, "#ff9900");
  assert.notEqual(one.identity.actorInstanceId, two.identity.actorInstanceId);
  assert.notEqual(one.appearance, two.appearance);
});

test("an inspection may remove equipment without inventing items to fill campaign tuples", () => {
  const inspection = { armorId: "hunter", weaponIds: ["wristblades"], gearIds: [] };
  const choices = captureHunterAppearanceChoicesV3(appearance(), inspection);
  inspection.weaponIds.push("plasma-caster");
  assert.deepEqual(choices.loadout.weaponIds, ["wristblades"]);
  assert.deepEqual(choices.loadout.gearIds, []);
  assert.equal(captureHunterAppearanceChoicesV3(appearance()).loadout, null);
});

test("exact reviewed piece resolves without changing its logical ID", () => {
  const result = resolveHunterPieceViewV3(registry(), request());
  assert.equal(result.status, "ready");
  assert.equal(result.request.pieceId, "jungle");
  assert.equal(result.asset.assetId, "fixture.biomask.F.v1");
  assert.notEqual(result.asset.assetId, result.request.pieceId);
  assert.equal(result.tintable, false);
});

test("view, pose, state and frame are exact: a front image never pretends to be a missing view", () => {
  for (const change of [{ view: "B" }, { view: "FPS-OBSERVED" }, { pose: "run" }, { state: "unequipped" }, { frame: 1 }]) {
    const result = resolveHunterPieceViewV3(registry(), request(change));
    assert.equal(result.status, "missing");
    assert.equal(result.asset, null);
    assert.equal(result.candidate, null);
    assert.equal(result.request.pieceId, "jungle");
  }
  assert.equal(resolveHunterPieceViewV3(registry(), request({ pieceId: "unregistered-equipment" })).status, "missing");
});

test("morph, slot, body version and body SHA mismatches fail explicitly", () => {
  for (const change of [
    { morphId: "feral" }, { slot: "gauntlet" },
    { body: { ...body, assetId: "another-body" } }, { body: { ...body, version: "2" } }, { body: { ...body, sha256: hash("d") } },
  ]) {
    const result = resolveHunterPieceViewV3(registry(), request(change));
    assert.equal(result.status, "incompatible");
    assert.equal(result.asset, null);
  }
});

test("a near/far rig slot cannot imply anatomical left or right", () => {
  const record = asset({ slot: "gauntlet-front", anatomicalSide: "unspecified" });
  const r = registry([record], [piece({ slot: "gauntlet-front" })]);
  for (const side of ["left", "right"]) {
    assert.equal(resolveHunterPieceViewV3(r, request({ slot: "gauntlet-front", anatomicalSide: side })).status, "incompatible");
  }
  assert.equal(resolveHunterPieceViewV3(r, request({ slot: "gauntlet-front", anatomicalSide: "unspecified" })).status, "ready");
});

test("detachable crops retain integer offsets on the exact native body canvas", () => {
  const crop = asset({ width: 60, height: 40, offset: { x: 100, y: 20 } });
  assert.equal(resolveHunterPieceViewV3(registry([crop]), request()).status, "ready");
  for (const offset of [{ x: -1, y: 0 }, { x: 200, y: 0 }, { x: 100.5, y: 20 }, { x: 100, y: 350 }]) {
    assert.equal(resolveHunterPieceViewV3(registry([asset({ ...crop, offset })]), request()).reason, "invalid-canvas-offset");
  }
});

test("generated or merely technically tested candidates await artistic review", () => {
  for (const status of ["planned", "generated", "integrated", "tech-tested"]) {
    const candidate = asset({ status });
    const result = resolveHunterPieceViewV3(registry([candidate]), request());
    assert.equal(result.status, "unreviewed");
    assert.equal(result.asset, null);
    assert.equal(result.candidate, candidate);
    assert.equal(result.tintable, false);
  }
  const manifest = piece(); manifest.views.F.status = "tech-tested";
  assert.equal(resolveHunterPieceViewV3(registry([asset()], [manifest]), request()).status, "unreviewed");
});

test("recoloring requires an authored material mask tied to the exact layer", () => {
  assert.equal(resolveHunterPieceViewV3(registry(), request({ tintRequested: true })).reason, "authored-material-zone-mask-required");
  const tinted = asset({ zoneMask: mask() });
  const ready = resolveHunterPieceViewV3(registry([tinted]), request({ tintRequested: true }));
  assert.equal(ready.status, "ready");
  assert.equal(ready.tintable, true);
  for (const change of [
    { schema: "luminance-derived" }, { width: 128 }, { height: 128 }, { targetAssetSha256: hash("e") },
    { targetAssetVersion: "2" }, { review: "generated" },
    { channels: { red: "primary", green: "secondary", blue: "accent", black: "primary" } },
  ]) {
    const invalid = asset({ zoneMask: mask(change) });
    assert.equal(hunterPieceHasMaterialMaskV3(invalid), false);
    assert.equal(resolveHunterPieceViewV3(registry([invalid]), request({ tintRequested: true })).status, "incompatible");
  }
});

test("an asymmetric piece cannot use a mirrored image or equal left/right source hashes", () => {
  const p = piece({ asymmetric: true, mirrorable: false });
  const mirrored = asset({ mirroredFromAssetId: "some-opposite-view" });
  assert.equal(resolveHunterPieceViewV3(registry([mirrored], [p]), request()).reason, "mirrored-asymmetric-piece");
  const sr = asset({ assetId: "fixture.SR", view: "SR" });
  const sl = asset({ assetId: "fixture.SL", view: "SL" });
  const r = registry([sr, sl], [p]);
  assert.ok(validateHunterAppearanceRegistryV3(r).some(issue => issue.code === "identical-asymmetric-profiles"));
  assert.equal(resolveHunterPieceViewV3(r, request({ view: "SL" })).status, "incompatible");
});

test("duplicate IDs and ambiguous registrations never pick whichever array entry comes first", () => {
  const one = asset();
  const duplicate = asset({ view: "B" });
  assert.ok(validateHunterAppearanceRegistryV3(registry([one, duplicate])).some(issue => issue.code === "duplicate-asset-id"));
  assert.equal(resolveHunterPieceViewV3(registry([one, duplicate]), request()).status, "incompatible");
  assert.equal(resolveHunterPieceViewV3(registry([one, asset({ assetId: "another-image-same-key" })]), request()).reason, "ambiguous-asset-registration");
  assert.equal(resolveHunterPieceViewV3(registry([one], [piece(), piece()]), request()).reason, "piece-slot-conflict");
});

test("Jungle Hunter masters remain individual unreviewed studies, never tintable equipment", () => {
  assert.equal(JUNGLE_HUNTER_MASTERS_V3.length, 13);
  assert.equal(new Set(JUNGLE_HUNTER_MASTERS_V3.map(item => item.assetId)).size, 13);
  for (const master of JUNGLE_HUNTER_MASTERS_V3) {
    assert.equal(master.designId, "character.yautja.jungle_hunter");
    assert.equal(master.kind, "flattened-study");
    assert.equal(master.status, "unreviewed");
    assert.equal(master.tintable, false);
    assert.equal(master.visualCertified1to1, false);
    assert.equal(master.independentMaster, true);
    assert.equal(master.resampled, false);
    assert.equal(master.bodyRegistration, null);
    assert.match(master.sha256, /^[a-f0-9]{64}$/);
    assert.match(master.src, /^\/game\/assets\/jh87-standard-v3\/masters\/.+\.png$/);
    assert.ok(master.width >= 1024 && master.height >= 941);
  }
  assert.equal(jungleHunterMasterForViewV3("F").sourceAssetId, "v2_img_F_r4");
  assert.equal(jungleHunterMasterForViewV3("F").sha256, "ddd4c75dba679a54567b7d79379a5c265fe8a5105177e1375639d38f1a2a6db8");
  assert.equal(jungleHunterMasterForViewV3("FPS-PLAYER").width, 1672);
  assert.equal(jungleHunterMasterForViewV3("CU-FACE").sourceVersion, "independent-v3-20261211");
  for (const view of ["PF", "F34R", "B34L", "B34R", "FPS-OBSERVED"]) {
    assert.equal(jungleHunterMasterForViewV3(view), null);
  }
});

test("the 13 copied master files preserve their registered SHA, native pixels and CU-FACE alpha", async () => {
  for (const master of JUNGLE_HUNTER_MASTERS_V3) {
    const bytes = readFileSync(new URL("../public" + master.src, import.meta.url));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), master.sha256, master.assetId);
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], master.assetId);
    assert.equal(bytes.readUInt32BE(16), master.width, master.assetId);
    assert.equal(bytes.readUInt32BE(20), master.height, master.assetId);
  }
  const face = jungleHunterMasterForViewV3("CU-FACE");
  const bytes = readFileSync(new URL("../public" + face.src, import.meta.url));
  const metadata = await sharp(bytes).metadata();
  const statistics = await sharp(bytes).stats();
  assert.equal(metadata.width, 1254);
  assert.equal(metadata.height, 1254);
  assert.equal(metadata.hasAlpha, true);
  assert.equal(statistics.channels.length, 4);
  assert.equal(statistics.channels[3].max, 255);
  const { data, info } = await sharp(bytes).raw().toBuffer({ resolveWithObject: true });
  let alpha252 = 0, alpha255 = 0;
  for (let index = 3; index < data.length; index += info.channels) {
    if (data[index] === 252) alpha252++;
    if (data[index] === 255) alpha255++;
  }
  assert.equal(alpha252, 878924, "the dominant native alpha must not be normalized to 255");
  assert.equal(alpha255, 1042);
});
