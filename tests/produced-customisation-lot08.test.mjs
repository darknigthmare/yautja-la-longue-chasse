import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const bundle = await build({
  stdin: { contents: `
    export * from "./app/game/hunterOfficialPartArtV215.ts";
    export { default as Preview } from "./app/game/HunterOfficialPartArtPreviewV215.tsx";
    export { HUNTER_OFFICIAL_VARIANTS_V181, applyHunterOfficialVariantV181 } from "./app/game/hunterOfficialVariantsV181.ts";
    export { defaultSave } from "./app/game/save.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", platform: "node", format: "cjs", target: "es2022",
  jsx: "automatic", loader: { ".css": "empty" }, outfile: "part-study-test.cjs", write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const referenceId = "v183-city-main-alternative-city-hunter-cinq-mains-alternatives";

test("the retained City hand belongs only to its existing five-hand reference and remains a read-only study", () => {
  const study = m.hunterOfficialPartArtStudyV215(referenceId);
  assert.ok(study);
  assert.equal(study.src, "/assets/produced-customisation/city-hand-open-lot08-r2.png");
  assert.equal(study.slot, "main-alternative");
  assert.equal(study.rigReady, false);
  assert.equal(study.humanArtValidated, false);
  const owners = m.HUNTER_OFFICIAL_PART_ART_STUDIES_V215.filter(item => item.src === study.src);
  assert.deepEqual(owners.map(item => item.referenceId), [referenceId]);
  assert.equal(m.hunterOfficialPartArtStudyV215("city-hand-open"), null);
  const markup = renderToStaticMarkup(createElement(m.Preview, { referenceId }));
  assert.ok(markup.includes(`src="${study.src}"`));
  assert.match(markup, /Une pose de main ouverte illustrée parmi les cinq/);
  assert.match(markup, /Aperçu du composant uniquement/);
  assert.equal(renderToStaticMarkup(createElement(m.Preview, { referenceId: "nonexistent-city-hand" })), "");
  const appearance = m.defaultSave().appearance;
  const selected = m.applyHunterOfficialVariantV181(appearance, referenceId);
  assert.equal(selected.officialSelectionsV181["main-alternative"], referenceId);
  const variant = m.HUNTER_OFFICIAL_VARIANTS_V181.find(item => item.id === referenceId);
  assert.equal(variant.integration, "reference-a-illustrer");
  assert.equal(variant.native, undefined);
  assert.equal(selected.bodyMorphId, appearance.bodyMorphId);
  assert.equal(selected.producedArsenalSelections, appearance.producedArsenalSelections);
});

test("the City preview preserves the corrected native PNG and never publishes the rejected six-digit attempt", () => {
  const study = m.hunterOfficialPartArtStudyV215(referenceId);
  const bytes = readFileSync(root + "public" + study.src);
  const review = JSON.parse(readFileSync(root + "production/customisation-lot08/city-hand-open-r2-review.json", "utf8"));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), "dfe6c51bcbd0efed315b6d037735783cb80153e27367e1ed0b6fe7f46e353cd9");
  assert.equal(createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex"), study.sourceGitBlob);
  assert.equal(study.sourceGitBlob, review.gitBlobSha);
  assert.equal(bytes.readUInt32BE(16), 1199);
  assert.equal(bytes.readUInt32BE(20), 1312);
  assert.equal(study.sourceWidth, 1199);
  assert.equal(study.sourceHeight, 1312);
  assert.deepEqual(study.crop, { x: 0, y: 0, width: 1199, height: 1312 });
  assert.ok(review.reviewFr.some(note => note.includes("Cinq extrémités griffues")));
  assert.ok(m.HUNTER_OFFICIAL_PART_ART_STUDIES_V215.every(item => !item.src.includes("exec-f0d4e5a2")));
  const manifest = JSON.parse(readFileSync(root + "app/game/data/hunterOfficialPartArtV215.json", "utf8"));
  assert.equal(manifest.pixelAudit.nativeGitBlob, "095d9d544c483a4eaaf851df08a14fb02947d459", "historic Ahab evidence is unchanged");
});
