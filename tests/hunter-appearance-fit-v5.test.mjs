import assert from "node:assert/strict";
import test from "node:test";
import { HUNTER_APPEARANCE_VIEWS_V3, captureHunterAppearanceChoicesV3 } from "../app/game/hunterAppearanceViewsV3.ts";
import {
  captureHunterPieceFitSourceV5, resolveHunterPieceFitV5, resolveHunterAppearanceFitViewV5,
  validateHunterPieceReuseProofsV5,
} from "../app/game/hunterAppearanceFitV5.ts";

// Contract fixtures only. No fictional review or body below is registered in
// the game's production art catalogue, and these URLs are never rendered.
const hash = digit => digit.repeat(64);
const body = { assetId: "fixture.classic.F", version: "1", sha256: hash("a"), width: 1024, height: 1536 };
const superBody = { assetId: "fixture.super.F", version: "1", sha256: hash("d"), width: 1152, height: 1728 };
const request = (extra = {}) => ({
  pieceId: "jungle", slot: "biomask", view: "F", pose: "idle", state: "equipped",
  frame: 0, morphId: "classic", anatomicalSide: "center", body, layer: "base", ...extra,
});
const superRequest = (extra = {}) => request({ morphId: "super", body: superBody, ...extra });
const piece = (extra = {}) => ({
  pieceId: "jungle", slot: "biomask", familyId: "biomask", asymmetric: false, mirrorable: false,
  compatibleMorphs: ["classic", "super"], zones: ["primary", "secondary", "accent"], visualCertified1to1: false,
  views: Object.fromEntries(HUNTER_APPEARANCE_VIEWS_V3.map(view => [view, {
    poses: ["idle"], layers: ["base"], status: "art-reviewed", hasZoneMask: true,
  }])), ...extra,
});
const mask = (extra = {}) => ({
  src: "/game/assets/fixtures/jungle-mask-zones.png", width: 120, height: 180, sha256: hash("c"),
  schema: "rgb-material-zones-v1", channels: { red: "primary", green: "secondary", blue: "accent", black: "fixed" },
  targetAssetSha256: hash("b"), targetAssetVersion: "1", review: "art-reviewed", ...extra,
});
const asset = (extra = {}) => ({
  ...request(), kind: "isolated-piece", assetId: "fixture.jungle-mask.classic.F", version: "1",
  src: "/game/assets/fixtures/jungle-mask-classic-F.png", width: 120, height: 180,
  sha256: hash("b"), status: "art-reviewed", offset: { x: 400, y: 90 }, zoneMask: mask(), ...extra,
});
const adapted = (extra = {}) => asset({
  ...superRequest(), assetId: "fixture.jungle-mask.super.F", version: "super-1",
  src: "/game/assets/fixtures/jungle-mask-super-F.png", width: 156, height: 190, sha256: hash("e"),
  offset: { x: 468, y: 102 }, zoneMask: mask({ src: "/game/assets/fixtures/jungle-mask-super-zones.png",
    width: 156, height: 190, sha256: hash("f"), targetAssetSha256: hash("e"), targetAssetVersion: "super-1" }), ...extra,
});
const registry = (assets = [asset()], pieces = [piece()]) => ({ assets, pieces });
const proof = (source = asset(), extra = {}) => ({
  proofId: "fixture.fit.jungle-mask.classic-to-super.F", version: "1", kind: "unchanged-pixels-fit", status: "art-reviewed",
  source: captureHunterPieceFitSourceV5(source), target: superRequest(), targetOffset: { x: 480, y: 102 },
  review: { reviewerId: "test-fixture", record: "fixture:fit-review-not-production",
    checks: { silhouette: true, anchors: true, articulationClearance: true, occlusion: true, materialAlignment: true, nativePixelScale: true } },
  ...extra,
});
const resolve = (reg = registry(), req = superRequest(), proofs = []) => resolveHunterPieceFitV5({ registry: reg, request: req, reuseProofs: proofs });

test("another morphology alone requires an adaptation or an explicitly reviewed reuse", () => {
  const reg = registry();
  const result = resolve(reg);
  assert.equal(result.status, "adaptation-required");
  assert.equal(result.reason, "adaptation-or-reviewed-reuse-required");
  assert.equal(result.request.pieceId, "jungle");
  assert.equal(result.asset, null);
  assert.equal(result.placement, null);
  assert.deepEqual(reg.pieces[0].compatibleMorphs, ["classic", "super"], "a category-level compatibility declaration does not certify the drawing");
});

test("an exact reviewed dedicated drawing wins over a valid reuse of the same logical mask", () => {
  const source = asset(), target = adapted();
  const result = resolve(registry([source, target]), superRequest({ tintRequested: true }), [proof(source)]);
  assert.equal(result.status, "ready");
  assert.equal(result.strategy, "dedicated");
  assert.equal(result.asset, target);
  assert.equal(result.asset.pieceId, source.pieceId);
  assert.notEqual(result.asset.assetId, source.assetId);
  assert.equal(result.reuseProof, null);
  assert.deepEqual(result.placement.offset, target.offset);
  assert.equal(result.tintable, true);
});

test("a dedicated candidate remains unreviewed without falling back to another morphology", () => {
  const source = asset(), candidate = adapted({ status: "generated" });
  const result = resolve(registry([source, candidate]), superRequest(), [proof(source)]);
  assert.equal(result.status, "unreviewed");
  assert.equal(result.strategy, "dedicated");
  assert.equal(result.candidate, candidate);
  assert.equal(result.asset, null);
  assert.equal(result.placement, null);
});

test("reviewed reuse retains the original PNG, dimensions, material mask and source body", () => {
  const source = asset(), reviewed = proof(source), reg = registry([source]);
  const before = JSON.stringify({ reg, reviewed });
  const req = superRequest({ tintRequested: true });
  const result = resolve(reg, req, [reviewed]);
  assert.equal(result.status, "ready");
  assert.equal(result.strategy, "reused");
  assert.equal(result.asset, source);
  assert.equal(result.asset.src, source.src);
  assert.equal(result.asset.width, 120);
  assert.equal(result.asset.height, 180);
  assert.equal(result.asset.body, body, "source art is not relabelled as a new body drawing");
  assert.equal(result.placement.body, req.body);
  assert.equal(result.placement.morphId, "super");
  assert.deepEqual(result.placement.offset, { x: 480, y: 102 });
  assert.equal(result.placement.transform, "translation-only");
  assert.equal(result.tintable, true);
  assert.equal(JSON.stringify({ reg, reviewed }), before);
});

test("source capture is independent and binds the exact asset, source body and alpha-zone registration", () => {
  const source = asset(), stamp = captureHunterPieceFitSourceV5(source);
  assert.notEqual(stamp.body, source.body);
  assert.notEqual(stamp.zoneMask, source.zoneMask);
  stamp.body.sha256 = hash("0");
  stamp.zoneMask.channels.red = "fixed";
  assert.equal(source.body.sha256, hash("a"));
  assert.equal(source.zoneMask.channels.red, "primary");
});

test("a source asset, body, offset or material revision change invalidates the reuse certificate", () => {
  const source = asset(), reviewed = proof(source);
  for (const change of [
    { version: "2" }, { sha256: hash("0") }, { src: "/game/assets/fixtures/replaced.png" },
    { width: 119 }, { offset: { x: 401, y: 90 } },
    { body: { ...body, version: "2" } }, { body: { ...body, sha256: hash("0") } },
    { zoneMask: mask({ sha256: hash("1") }) },
    { zoneMask: mask({ targetAssetVersion: "2" }) },
  ]) {
    const result = resolve(registry([asset(change)]), superRequest(), [reviewed]);
    assert.equal(result.status, "incompatible", JSON.stringify(change));
    assert.equal(result.asset, null);
    assert.equal(result.placement, null);
  }
});

test("a certificate for another target body revision never authorizes reuse", () => {
  const source = asset(), reg = registry([source]);
  for (const change of [{ version: "2" }, { sha256: hash("0") }, { width: 1153 }, { assetId: "other.super.body" }]) {
    const result = resolve(reg, superRequest({ body: { ...superBody, ...change } }), [proof(source)]);
    assert.equal(result.status, "adaptation-required");
    assert.equal(result.asset, null);
  }
});

test("reuse needs a review record and all fit checks, including silhouette, clearance and native scale", () => {
  const source = asset(), reg = registry([source]), reviewed = proof(source);
  const draft = resolve(reg, superRequest(), [{ ...reviewed, status: "draft", review: undefined }]);
  assert.equal(draft.status, "unreviewed");
  assert.equal(draft.reason, "reuse-proof-not-reviewed");
  assert.equal(draft.candidate, source);
  assert.equal(draft.asset, null);
  for (const key of Object.keys(reviewed.review.checks)) {
    const result = resolve(reg, superRequest(), [{ ...reviewed, review: { ...reviewed.review,
      checks: { ...reviewed.review.checks, [key]: false } } }]);
    assert.equal(result.reason, "reuse-review-evidence-missing", key);
    assert.equal(result.status, "incompatible");
  }
  assert.equal(resolve(reg, superRequest(), [{ ...reviewed, review: { ...reviewed.review, record: "" } }]).status, "incompatible");
});

test("no unreviewed source, fake transformation or undeclared morphology becomes reusable", () => {
  const candidate = asset({ status: "generated" });
  assert.equal(resolve(registry([candidate]), superRequest(), [proof(candidate)]).status, "unreviewed");
  assert.equal(resolve(registry(), superRequest(), [proof(asset(), { kind: "scale-to-fit" })]).reason, "reuse-proof-invalid");
  const incompatible = resolve(registry([asset()], [piece({ compatibleMorphs: ["classic"] })]), superRequest(), [proof()]);
  assert.equal(incompatible.status, "incompatible");
  assert.equal(incompatible.reason, "reuse-target-morph-not-declared");
});

test("reuse cannot substitute another view, pose, state, frame, anatomical side, layer, slot or piece", () => {
  const source = asset();
  for (const change of [
    { view: "B" }, { pose: "attack" }, { state: "broken" }, { frame: 1 },
    { anatomicalSide: "left" }, { layer: "emissive" }, { slot: "gauntlet" }, { pieceId: "city" },
  ]) {
    const target = superRequest(change), forged = proof(source, { target });
    const result = resolve(registry([source]), target, [forged]);
    assert.notEqual(result.status, "ready", JSON.stringify(change));
    assert.equal(result.asset, null);
  }
  const absent = resolve(registry(), superRequest({ view: "FPS-OBSERVED" }), [proof()]);
  assert.equal(absent.status, "missing");
});

test("the target placement must preserve an integer unchanged pixel rectangle inside its body canvas", () => {
  const source = asset(), reg = registry([source]);
  for (const offset of [{ x: 480.5, y: 102 }, { x: -1, y: 0 }, { x: 1100, y: 102 }, { x: 480, y: 1600 }]) {
    const result = resolve(reg, superRequest(), [proof(source, { targetOffset: offset })]);
    assert.equal(result.reason, "reuse-placement-invalid");
    assert.equal(result.asset, null);
  }
});

test("tinting a reused drawing still requires its exact authored material map", () => {
  const source = asset({ zoneMask: undefined }), reg = registry([source]), reviewed = proof(source);
  assert.equal(resolve(reg, superRequest(), [reviewed]).status, "ready");
  const tint = resolve(reg, superRequest({ tintRequested: true }), [reviewed]);
  assert.equal(tint.status, "incompatible");
  assert.equal(tint.reason, "authored-material-zone-mask-required");
  assert.equal(tint.asset, null);
  const staleMap = asset({ zoneMask: mask({ targetAssetSha256: hash("0") }) });
  assert.equal(resolve(registry([staleMap]), superRequest(), [proof(staleMap)]).status, "incompatible");
});

test("duplicate or ambiguous proofs fail closed, while an obsolete source proof cannot override a current one", () => {
  const source = asset(), reg = registry([source]), reviewed = proof(source);
  assert.equal(validateHunterPieceReuseProofsV5(reg, [reviewed, reviewed])[0].code, "duplicate-reuse-proof-id");
  assert.equal(resolve(reg, superRequest(), [reviewed, reviewed]).status, "incompatible");
  const alternative = { ...reviewed, proofId: "fixture.second-proof", targetOffset: { x: 481, y: 102 } };
  assert.equal(resolve(reg, superRequest(), [reviewed, alternative]).reason, "ambiguous-reviewed-reuse");
  const obsolete = { ...reviewed, proofId: "fixture.obsolete-proof", source: { ...reviewed.source, version: "old" } };
  assert.equal(resolve(reg, superRequest(), [obsolete, reviewed]).reuseProof, reviewed);
});

test("all camera plans preserve the exact common model, skin, pigments and actor snapshot", () => {
  const appearance = { presetId: "custom", bodyMorphId: "super", biomaskId: "jungle",
    chromaticsV113: { skinHex: "#224466" }, piecesV146: { biomask: { primary: "#aabbcc", secondary: "#334455", accent: null, light: null } },
    producedArsenalSelections: { "plasma-caster": "selected-cannon-model" },
    weaponSkinsV5: { "plasma-caster": "clan-ochre", wristblades: null } };
  const choices = captureHunterAppearanceChoicesV3(appearance, { armorId: "hunter", weaponIds: ["plasma-caster"], gearIds: [] }, {
    identity: { version: 1, actorInstanceId: "fixture.actor", appearanceProfileId: "fixture.profile" },
  });
  const before = JSON.stringify(choices), source = asset(), reg = registry([source]);
  for (const view of HUNTER_APPEARANCE_VIEWS_V3) {
    const plan = resolveHunterAppearanceFitViewV5({ choices, view, pieces: [superRequest()], registry: reg, reuseProofs: [proof(source)] });
    assert.equal(plan.choices, choices);
    assert.equal(plan.pieces[0].request.pieceId, "jungle");
    assert.equal(plan.pieces[0].request.view, view);
    assert.equal(JSON.stringify(plan.choices), before);
    assert.equal(plan.pieces[0].status, view === "F" ? "ready" : "missing");
  }
});

test("missing or malformed targets stay explicit; no production body or source is fabricated", () => {
  assert.equal(resolve({ pieces: [], assets: [] }).reason, "piece-not-registered");
  for (const change of [{ body: null }, { body: { ...superBody, sha256: "unknown" } }, { view: "invented" }, { frame: -1 }, { tintRequested: "yes" }]) {
    const result = resolve(registry(), superRequest(change), [proof()]);
    assert.equal(result.reason, "invalid-fit-request");
    assert.equal(result.asset, null);
  }
  assert.equal(resolve(registry(), superRequest(), [proof(asset(), { source: null })]).reason, "reuse-proof-invalid");
  assert.equal(resolve(registry(), superRequest(), [proof(asset(), { source: { ...captureHunterPieceFitSourceV5(asset()), zoneMask: undefined } })]).reason,
    "reuse-material-mask-revision-mismatch");
});
