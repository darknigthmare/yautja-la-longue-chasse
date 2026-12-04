import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.resolve(process.argv[2] ?? path.join(root, "production/customisation-lot09/body-runtime-coverage.json"));
const manifestBytes = await readFile(path.join(root, "app/game/data/producedBodyStudies.json"));
const manifest = JSON.parse(manifestBytes);
const bundle = await build({
  entryPoints: [path.join(root, "app/game/producedBodyStudies.ts")], bundle: true, write: false,
  format: "esm", platform: "node", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
assert.equal(api.PRODUCED_BODY_STUDIES.length, manifest.assets.length, "every published row must pass the runtime catalogue validator");
const assets = [];
for (const asset of api.PRODUCED_BODY_STUDIES) {
  const bytes = await readFile(path.join(root, "public", asset.src));
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const image = sharp(bytes);
  const metadata = await image.metadata();
  const { data, info } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(sha256, asset.sha256, asset.id + ": native bytes");
  assert.equal(info.width, asset.width, asset.id + ": width");
  assert.equal(info.height, asset.height, asset.id + ": height");
  assert.equal(metadata.format, "png", asset.id + ": PNG required");
  assert.equal(metadata.hasAlpha, true, asset.id + ": native alpha required");
  let transparent = 0, core = 0;
  for (let pixel = 3; pixel < data.length; pixel += info.channels) {
    if (data[pixel] === 0) transparent++;
    if (data[pixel] >= 128) core++;
  }
  assert.ok(transparent > 0 && core > 0, asset.id + ": nonempty subject and actual transparent pixels");
  assets.push({ id: asset.id, studyId: asset.studyId, bodyMorphId: asset.bodyMorphId, buildId: asset.buildId,
    bodyRole: asset.bodyRole, view: asset.view, profileIds: asset.profileIds, matchWithoutProfile: asset.matchWithoutProfile,
    src: asset.src, width: info.width, height: info.height, bytes: bytes.length, sha256,
    alphaZeroPixels: transparent, alphaCorePixels: core, nativePixelsModified: false });
}
const requiredViews = ["front", "profile-left", "profile-right", "rear"];
const archetypes = api.PRODUCED_BODY_ARCHETYPES.map(archetype => {
  const matched = assets.filter(asset => asset.bodyMorphId === archetype.bodyMorphId && asset.buildId === archetype.buildId);
  const genericStudies = api.producedBodyStudiesFor({ bodyMorphId: archetype.bodyMorphId, bodyBuildIdV180: archetype.buildId });
  const studies = [...new Set(matched.map(asset => asset.studyId))].map(id => {
    const views = matched.filter(asset => asset.studyId === id);
    return { id, bodyRole: views[0].bodyRole, views: views.map(asset => asset.view), assetIds: views.map(asset => asset.id),
      fullDirectionalSet: requiredViews.every(view => views.some(asset => asset.view === view)) };
  });
  return { ...archetype, hasAnyStudy: matched.length > 0, assetCount: matched.length,
    genericStudyIds: genericStudies.map(study => study.id), studies,
    equippedStudyCount: studies.filter(study => study.bodyRole === "equipped-study").length,
    workingTemplateCount: studies.filter(study => study.bodyRole === "neutral-working-template").length,
    completeWorkingTemplateStudyCount: studies.filter(study => study.bodyRole === "neutral-working-template" && study.fullDirectionalSet).length };
});
const report = {
  schemaVersion: 1, project: "Yautja — La Longue Chasse", scope: "Produced body studies: runtime identity and native image metrology",
  manifest: "app/game/data/producedBodyStudies.json", manifestSha256: createHash("sha256").update(manifestBytes).digest("hex"),
  summary: { assets: assets.length, studies: new Set(assets.map(asset => asset.studyId)).size, declaredArchetypes: archetypes.length,
    archetypesWithAnyStudy: archetypes.filter(item => item.hasAnyStudy).length,
    archetypesWithWorkingTemplate: archetypes.filter(item => item.workingTemplateCount > 0).length,
    completeWorkingTemplateStudies: archetypes.reduce((sum, item) => sum + item.completeWorkingTemplateStudyCount, 0),
    missingArchetypes: archetypes.filter(item => !item.hasAnyStudy).map(item => item.key) },
  countingRules: ["A new view is a new image, not a new archetype or animation.",
    "Equipped studies and working templates are counted separately.",
    "A complete angle set requires front, left profile, right profile and rear in the same study; three-quarter does not replace them.",
    "A complete angle set does not establish a rig, animation or human artistic validation."],
  assets, archetypes, humanArtValidated: false, canonicalFidelity: "not-certified-1-to-1", gameplayRigModified: false,
};
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ output, ...report.summary }));
