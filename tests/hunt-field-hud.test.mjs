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
  stdin: { contents: 'export * from "./HuntFieldHud"; export {EQUIPPABLE_BIOMASK_EDITIONS} from "./biomaskEditions.ts"; export * from "./systems/huntAccessibilityV112"; export {defaultSave, parseSaveImport} from "./save";', resolveDir: dir },
  bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime"], logLevel: "silent",
});
const box = { exports: {} };
runInNewContext(compiled.outputFiles[0].text, { module: box, exports: box.exports, require: createRequire(import.meta.url), TextEncoder, TextDecoder });
const { HuntFieldReadout, normalizeHuntAccessibilityV112, defaultSave, parseSaveImport } = box.exports;
const render = patch => renderToStaticMarkup(createElement(HuntFieldReadout, {
  classic: false, maskOn: true, maskId: "jungle", cloaked: false, clock: "02:18",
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
  assert.match(render({ maskId: "city" }), /v213\/biomasks\/city\.webp/);
  assert.match(render({ maskId: "clan-cuivre-remparts" }), /v3\/actors\/yautja\/hunter\/masks\/city\.webp/);
  const wrist = render({ maskOn: false, cloaked: true });
  assert.match(wrist, /data-readout="wristcomp"/);
  assert.match(wrist, /data-field-glyph="mask-off"/);
  assert.match(wrist, /data-field-glyph="cloak-on"/);
  assert.match(wrist, /02:18/);
  assert.match(render({ maskId: null }), /Sans biomask/);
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

test("fourteen equipped reference masks each use their own compact alpha portrait", async () => {
  const { REFERENCE_BIOMASKS_V62 } = await import("../app/game/biomaskCatalogueV62.ts");
  const signatures = new Set();
  for (const { id } of REFERENCE_BIOMASKS_V62) {
    const relative = "game/interface/v213/biomasks/" + id + ".webp";
    assert.ok(render({ maskId: id }).includes(relative), id);
    const path = fileURLToPath(new URL("../public/" + relative, import.meta.url));
    const image = sharp(path);
    const { width, height, hasAlpha } = await image.metadata();
    assert.deepEqual([width, height, hasAlpha], [80, 80, true]);
    const { data } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(data[3], 0);
    signatures.add(data.toString("base64"));
  }
  assert.equal(signatures.size, 14);
});

test("pack facing follows the leader, the two flanks look inward, and cover lowers the silhouette", async () => {
  const { earthPackSprite } = await import("../app/game/earthPackSprites.ts");
  for (const [order, station, leader, returning, pose] of [
    ["suivre", 2, 3, false, "pas-est"], ["suivre", 3, 2, false, "pas-ouest"],
    ["suivre", 1, 1, true, "pas-ouest"], ["encercler", 3, 4, false, "pas-est"],
    ["encercler", 4, 4, false, "pas-ouest"], ["cacher", 3, 4, false, "couvert-est"],
    ["cacher", 3, 2, false, "couvert-ouest"],
  ]) {
    const path = earthPackSprite(order, station, leader, returning);
    assert.equal(path, "/game/interface/v213/pack/" + pose + ".webp");
    const pixels = sharp(fileURLToPath(new URL("../public" + path, import.meta.url)));
    assert.equal((await pixels.metadata()).height, 310);
    const { info } = await pixels.trim({ threshold: 12 }).raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.height < 240, order === "cacher");
  }
});


test("every wearable edition has its own transparent cell in the field HUD", async () => {
  const editions = box.exports.EQUIPPABLE_BIOMASK_EDITIONS;
  const slots = new Set();
  const pages = new Map();
  for (const edition of editions) {
    const html = render({ maskId: edition.key });
    const slot = Number(html.match(/data-field-edition-slot="(\d+)"/)?.[1]);
    assert.ok(Number.isInteger(slot), edition.key);
    assert.ok(!slots.has(slot), edition.key);
    slots.add(slot);
    const page = String(Math.floor(slot / 32)).padStart(2, "0");
    assert.ok(html.includes("/v214/biomasks/page-" + page + ".webp"), edition.key);
    assert.ok(html.includes('role="img"'), edition.key);
    if (!pages.has(page)) {
      const path = fileURLToPath(new URL("../public/game/interface/v214/biomasks/page-" + page + ".webp", import.meta.url));
      const {data, info} = await sharp(path).ensureAlpha().raw().toBuffer({resolveWithObject: true});
      assert.deepEqual([info.width, info.height, info.channels], [640, 320, 4]);
      pages.set(page, data);
    }
    const pixels = pages.get(page);
    const x = (slot % 8) * 80, y = (Math.floor(slot / 8) % 4) * 80;
    let visible = 0;
    for (let row = y; row < y + 80; row++) {
      for (let col = x; col < x + 80; col++) {
        const opacity = pixels[(row * 640 + col) * 4 + 3];
        if (opacity > 24) visible++;
        if (row === y || row === y+79 || col === x || col === x+79) assert.equal(opacity, 0, edition.key);
      }
    }
    assert.ok(visible > 100, edition.key);
  }
  assert.equal(slots.size, editions.length);
  assert.doesNotMatch(render({ maskId: editions[0].key, maskOn: false }), /data-field-edition-slot/);
});
