import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";

const dir = fileURLToPath(new URL("../app/game", import.meta.url));
const compiled = await build({
  stdin: { contents: 'export * from "./HuntFieldHud"; export * from "./systems/huntAccessibilityV112"; export {defaultSave, parseSaveImport} from "./save";', resolveDir: dir },
  bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime"], logLevel: "silent",
});
const box = { exports: {} };
runInNewContext(compiled.outputFiles[0].text, { module: box, exports: box.exports, require: createRequire(import.meta.url), TextEncoder, TextDecoder });
const { HuntFieldReadout, normalizeHuntAccessibilityV112, defaultSave, parseSaveImport } = box.exports;
const render = patch => renderToStaticMarkup(createElement(HuntFieldReadout, {
  classic: false, maskOn: true, maskEquipped: true, cloaked: false, clock: "02:18",
  missionId: "jungle-vey", playerX: 3000, visits: [], pin: null, ...patch,
}));

test("old profiles default to biomask, classic survives export and invalid values normalize", () => {
  assert.equal(normalizeHuntAccessibilityV112({ version: 1 }).hudStyle, "biomask");
  assert.equal(normalizeHuntAccessibilityV112({ version: 1, hudStyle: "unknown" }).hudStyle, "biomask");
  const save = defaultSave();
  save.settings.huntAccessibility = normalizeHuntAccessibilityV112({ version: 1, hudStyle: "classic" });
  assert.equal(parseSaveImport(JSON.stringify(save)).save.settings.huntAccessibility.hudStyle, "classic");
});

test("mask removal, camouflage and elapsed time follow real inputs", () => {
  assert.match(render({}), /data-readout="biomask"/);
  assert.doesNotMatch(render({}), /data-field-minimap/);
  const wrist = render({ maskOn: false, cloaked: true });
  assert.match(wrist, /data-readout="wristcomp"/);
  assert.match(wrist, /data-field-glyph="mask-off"/);
  assert.match(wrist, /data-field-glyph="cloak-on"/);
  assert.match(wrist, /02:18/);
  assert.match(render({ maskEquipped: false }), /Sans biomask/);
});

test("the classic minimap shows the player, discovered sectors, and only an actual pin", () => {
  const first = render({ classic: true });
  assert.match(first, /data-field-minimap="jungle-vey"/);
  assert.match(first, /data-field-glyph="map-hunter"/);
  assert.equal((first.match(/data-current="true"/g) ?? []).length, 1);
  assert.doesNotMatch(first, /data-field-glyph="map-pin"/);
  const pinned = render({ classic: true, pin: { x: 0, label: "Trace d’essai" } });
  assert.match(pinned, /data-field-glyph="map-pin"/);
  assert.match(pinned, /Trace d’essai/);
  assert.notEqual(first, render({ classic: true, playerX: 8200 }));
});

test("all 24 field glyphs have editable geometry and a transparent 128-pixel runtime image", async () => {
  const webp = new URL("../public/game/hud/field/", import.meta.url);
  const vectors = new URL("../art-source/hud-field/glyphs/", import.meta.url);
  const files = (await readdir(webp)).sort();
  assert.equal(files.length, 24);
  assert.deepEqual(files.map(name => name.replace(".webp", ".svg")), (await readdir(vectors)).sort());
  for (const file of files) {
    const image = sharp(fileURLToPath(new URL(file, webp)));
    const { width, height, format, hasAlpha } = await image.metadata();
    assert.deepEqual([width, height, format, hasAlpha], [128, 128, "webp", true], file);
    const alpha = (await image.stats()).channels[3];
    assert.deepEqual([alpha.min, alpha.max], [0, 255], file);
  }
});
