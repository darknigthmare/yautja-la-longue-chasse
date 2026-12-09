/** Browser proof for the production palette browser, local editor and save owner. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const outIndex = process.argv.indexOf("--out");
const out = resolve(root, outIndex >= 0 ? process.argv[outIndex + 1] : "production/yautja-colors-20261207/qa/library-ui");
await mkdir(out, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const metadata = await build({ stdin: { contents: 'export * from "./app/game/hunterColorCatalog.ts"; export * from "./app/game/userHunterVariants.ts";',
  resolveDir: root, loader: "ts" }, bundle: true, packages: "external", format: "cjs", platform: "node", write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", metadata.outputFiles[0].text)(require, loaded, loaded.exports);
const api = loaded.exports;
const ids = ["series03-black-panther-horned-leader", "series03-ivory-mask-red-slits"];
for (const id of ids) assert.ok(api.USER_HUNTER_VARIANTS.some(variant => variant.id === id), id);
const fullPalette = api.HUNTER_COLOR_PALETTES.find(palette => palette.variantId === ids[1]);
assert.ok(fullPalette && Object.keys(fullPalette.channels).length >= 4);
const hydra = api.searchHunterColorPalettes("Hydra")[0], waves = api.searchHunterColorPalettes("Waves")[0];
assert.ok(hydra && hydra.samples[0].channel === "skin"); assert.ok(waves);
const archiveReference = api.HUNTER_COLOR_PALETTES.find(palette => palette.origin === "project-archive"
  && palette.samples.some(sample => sample.channel === "reference"));
const arsenalReference = api.hunterColorPalette("arsenal-city-combistick");
assert.ok(archiveReference, "a connected archival reference palette is required");
assert.ok(arsenalReference?.samples.length > 1, "a produced model with distinct source states is required");
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/hunter-color-library.fixture.tsx"],
  bundle: true, write: false, metafile: true, jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/hunter-colour-ui/fixture.js", logLevel: "silent",
  plugins: [{ name: "case-sensitive-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const sourceFiles = Object.keys(bundle.metafile.inputs).filter(path => !path.includes("node_modules") && existsSync(resolve(root, path)));
sourceFiles.push("scripts/qa-hunter-color-library.mjs");
const sources = Object.fromEntries(sourceFiles.map(path => [path, sha(readFileSync(resolve(root, path)))]));
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Nuancier Yautja · vérification</title><link rel="stylesheet" href="/fixture.css"><style>
  *{box-sizing:border-box}body{margin:0;background:#0b1410;color:#e3eddd;font:16px system-ui}main{max-width:1450px;margin:auto;padding:22px}
  h1{font-size:23px;margin:0 0 16px}h2{font-size:18px}button,input,select{font:inherit}button{cursor:pointer}
  .fixture-header{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-bottom:24px}.fixture-header h1{flex-basis:100%}
  .fixture-header label{display:flex;align-items:center;gap:8px;max-width:100%;font-size:13px}.fixture-header select{min-width:0;max-width:420px;color:inherit;background:#182a1d;padding:8px;border:1px solid #72856c}
  .fixture-columns{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:28px;align-items:start}
  .fixture-columns>*,.fixture-preview{min-width:0}.fixture-preview{position:sticky;top:14px}.fixture-rig{width:100%;height:560px;background:radial-gradient(ellipse,#344333,#0b1711);border:1px solid #4d6148;border-radius:10px}
  .fixture-preview>p{font-size:13px;line-height:1.5}.fixture-preview>details{border:1px solid #596a4c;padding:12px;border-radius:6px;margin-top:12px}
  .fixture-preview>details>summary{cursor:pointer;margin-bottom:12px}.fixture-header :focus-visible{outline:2px solid #e8ca85;outline-offset:3px}
  @media(max-width:850px){main{padding:14px}.fixture-columns{grid-template-columns:minmax(0,1fr)}.fixture-preview{position:static}.fixture-rig{height:480px}.fixture-header label{flex-wrap:wrap}.fixture-header select{max-width:100%}}
  </style><div id="root"></div><script src="/fixture.js"></script></html>`;
const publicRoot = resolve(root, "public"), missing = new Set(), servedAssets = new Map(), historical = new Map();
const exec = promisify(execFile);
const mime = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
  if (["/", "/fixture.js", "/fixture.css"].includes(pathname)) {
    response.writeHead(200, { "content-type": pathname === "/" ? "text/html; charset=utf-8" : pathname.endsWith(".js") ? "text/javascript" : "text/css" });
    response.end(pathname === "/" ? html : pathname.endsWith(".js") ? js.contents : css?.contents ?? ""); return;
  }
  if (pathname === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const path = resolve(publicRoot, "." + decodeURIComponent(pathname));
  let bytes;
  if (path.startsWith(publicRoot + sep) && existsSync(path)) bytes = readFileSync(path);
  else if (/^\/(?:game|assets)\/[a-zA-Z0-9._/-]+$/.test(pathname) && !pathname.includes("..")) {
    if (!historical.has(pathname)) historical.set(pathname, exec("git", ["show", `HEAD:public${pathname}`],
      { cwd: root, maxBuffer: 8 * 1024 * 1024, timeout: 45000, encoding: "buffer" }).then(result => result.stdout, () => null));
    bytes = await historical.get(pathname);
  }
  if (bytes) {
    servedAssets.set("public" + pathname, { sha256: sha(bytes), bytes: bytes.length });
    response.writeHead(200, { "content-type": mime[extname(path)] ?? "application/octet-stream" }); response.end(bytes);
  } else { missing.add("public" + pathname); response.writeHead(404); response.end(); }
});
await new Promise(resolveListen => server.listen(0, "127.0.0.1", resolveListen));
let browser, page, failure;
const results = [], errors = [], warnings = [];
async function scenario(name, run) {
  try { const evidence = await run(); results.push({ name, status: "pass", ...(evidence ? { evidence } : {}) }); console.log(`PASS ${name}`); }
  catch (error) { results.push({ name, status: "fail", error: String(error) }); throw error; }
}
const state = async () => JSON.parse(await page.locator("[data-fixture-state]").textContent());
const library = () => page.locator("[data-fixture-library] [data-hunter-color-library]");
const geometry = value => {
  const { userVariant } = value.appearance;
  const rest = Object.fromEntries(Object.entries(value.appearance)
    .filter(([key]) => !["chromaticsV113", "piecesV146", "presetId", "userVariant"].includes(key)));
  return { appearance: rest, variantId: userVariant?.variantId, partOverrides: userVariant?.partOverrides,
    parts: value.parts, loadout: value.loadout, inventory: value.inventory };
};
async function ready() {
  try {
    await page.waitForFunction(() => {
      const root = document.querySelector("[data-fixture-rig]"), state = document.querySelector("[data-fixture-state]");
      if (!root?.querySelector('[data-user-variant-status="modular"]') || !state) return false;
      const expected = JSON.parse(state.getAttribute("data-expected-painted-slots") || "null");
      if (!Array.isArray(expected)) return false;
      const surfaces = [...root.querySelectorAll("canvas[data-user-painted-surface-v251]")];
      const actual = surfaces.map(canvas => canvas.getAttribute("data-rig-slot")).sort();
      return surfaces.every(canvas => canvas.getAttribute("data-user-painted-surface-v251") === "ready"
        && canvas.width > 0 && canvas.height > 0)
        && JSON.stringify(actual) === JSON.stringify(expected);
    });
  } catch (error) {
    const diagnostic = await page.evaluate(() => {
      const root = document.querySelector("[data-fixture-rig]"), state = document.querySelector("[data-fixture-state]");
      return { variantStatus: root?.querySelector("[data-user-variant-status]")?.getAttribute("data-user-variant-status"),
        expectedSlots: state?.getAttribute("data-expected-painted-slots"),
        surfaces: [...(root?.querySelectorAll("canvas[data-user-painted-surface-v251]") ?? [])].map(canvas => ({
          slot: canvas.getAttribute("data-rig-slot"), state: canvas.getAttribute("data-user-painted-surface-v251"),
          width: canvas.width, height: canvas.height })),
        images: [...(root?.querySelectorAll("img") ?? [])].map(image => ({ src: image.getAttribute("src"),
          loaded: image.complete && image.naturalWidth > 0 })) };
    });
    await writeFile(resolve(out, "readiness-failure.json"), JSON.stringify(diagnostic, null, 2) + "\n");
    throw new Error("The production V251 painted surfaces did not match their expected slots: " + JSON.stringify(diagnostic), { cause: error });
  }
  assert.ok(await page.locator("[data-fixture-rig] img").evaluateAll(async images =>
    (await Promise.all(images.map(image => image.decode().then(() => image.naturalWidth > 0, () => false)))).every(Boolean)));
  await page.evaluate(() => new Promise(resolveFrame => requestAnimationFrame(() => requestAnimationFrame(resolveFrame))));
}
async function search(query, origin = "all", channel = "all") {
  await library().locator("[data-palette-origin]").selectOption(origin);
  await library().locator("[data-palette-source-channel]").selectOption(channel);
  await library().locator("[data-palette-search]").fill(query);
}
async function selectPalette(palette) {
  await search(palette.id);
  await library().locator(`[data-palette-id="${palette.id}"]`).click();
  assert.equal(await library().locator("[data-selected-palette]").getAttribute("data-selected-palette"), palette.id);
}
async function pixels(slot) {
  return await page.locator(`[data-fixture-rig] [data-rig-slot="user-variant-${slot}"]`).evaluate(async element => {
    const width = element instanceof HTMLImageElement ? element.naturalWidth : element.width;
    const height = element instanceof HTMLImageElement ? element.naturalHeight : element.height;
    const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
    const context = canvas.getContext("2d"); context.drawImage(element, 0, 0);
    const bytes = context.getImageData(0, 0, width, height).data;
    const alpha = new Uint8Array(width * height); for (let i = 0; i < alpha.length; i++) alpha[i] = bytes[i * 4 + 3];
    const digest = async data => [...new Uint8Array(await crypto.subtle.digest("SHA-256", data))].map(b => b.toString(16).padStart(2, "0")).join("");
    const rect = element.getBoundingClientRect();
    return { width, height, rgba: await digest(bytes), alpha: await digest(alpha), rect: { width: rect.width, height: rect.height } };
  });
}

let browserVersion;
try {
  browser = await chromium.launch({ executablePath: process.env.YAUTJA_COLORS_CHROMIUM_PATH || "/tmp/chromium",
    args: ["--no-sandbox", "--disable-dev-shm-usage"], headless: true });
  browserVersion = browser.version();
  page = await browser.newPage({ viewport: { width: 1400, height: 1100 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(25000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") warnings.push(message.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/?reset=1&variant=${ids[0]}`);
  await ready();
  const baseline = await state(), baselineGeometry = geometry(baseline), sourceChest = await pixels("chest");
  await scenario("Hydra, Waves and comic references are searchable in the real catalogue", async () => {
    await search("Hydra", "phg", "skin");
    assert.ok(await library().locator(`[data-palette-id="${hydra.id}"]`).count());
    await search("Waves", "phg", "skin");
    assert.ok(await library().locator(`[data-palette-id="${waves.id}"]`).count());
    await search("Ahab", "comic");
    assert.equal(await library().locator('[data-palette-id="preset-ahab"]').count(), 1);
    assert.equal((await state()).changeCalls, 0, "browsing never changes the character");
    return { hydra: hydra.id, waves: api.searchHunterColorPalettes("Waves").map(palette => palette.id), comic: "preset-ahab" };
  });
  await scenario("a skin reference pigment paints the three armour zones and keeps geometry and alpha", async () => {
    await selectPalette(hydra);
    await library().locator("[data-palette-destination]").selectOption("chest");
    const applied = {};
    for (const zone of ["primary", "secondary", "accent"]) {
      const hex = hydra.samples[0].colors[zone] ?? hydra.samples[0].colors.primary;
      await library().locator("[data-palette-zone]").selectOption(zone);
      await library().locator(`[data-selected-palette] [data-pigment="${hex}"]`).first().click();
      await ready(); applied[zone] = hex;
      assert.equal((await state()).appearance.piecesV146.chest[zone], hex);
    }
    const now = await state(), painted = await pixels("chest");
    assert.deepEqual(geometry(now), baselineGeometry);
    assert.equal(painted.alpha, sourceChest.alpha); assert.notEqual(painted.rgba, sourceChest.rgba);
    assert.deepEqual(painted.rect, sourceChest.rect);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: resolve(out, "01-hydra-on-armour.png") });
    return { applied, source: sourceChest, painted };
  });
  await scenario("a complete palette borrows colours without selecting its source character", async () => {
    await selectPalette(fullPalette);
    await library().locator("[data-apply-hunter-palette]").click(); await ready();
    const now = await state(); assert.deepEqual(geometry(now), baselineGeometry);
    assert.equal(now.appearance.userVariant.variantId, ids[0]);
    assert.notEqual(fullPalette.variantId, now.appearance.userVariant.variantId);
    for (const [channel, colors] of Object.entries(fullPalette.channels)) {
      const key = { skin: "skinHex", dreads: "dreadHex", outfit: "outfitHex", armor: "armorHex", biomask: "maskHex" }[channel];
      assert.equal(now.appearance.chromaticsV113[key], colors.primary);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: resolve(out, "02-complete-palette.png") });
    return { sourcePalette: fullPalette.id, characterStillSelected: now.appearance.userVariant.variantId };
  });
  await scenario("local slot pigments and original colours remain when harmonisation is unchecked", async () => {
    await page.locator("[data-fixture-editor] > summary").click();
    const editor = page.locator("[data-fixture-editor] [data-user-hunter-variants]");
    const local = editor.locator('[data-user-part-colors="chest"]');
    await local.locator(":scope > summary").click();
    const picker = local.locator("[data-hunter-pigment-picker]").first();
    await picker.locator(":scope > summary").click();
    await picker.locator("[data-palette-search]").fill("Hydra");
    const hex = hydra.samples[0].colors.accent ?? hydra.samples[0].colors.primary;
    await picker.locator(`[data-pigment="${hex}"]`).first().click(); await ready();
    assert.equal((await state()).appearance.userVariant.slotColors.chest.primary, hex);
    const mask = editor.locator('[data-user-part-colors="mask"]');
    await mask.locator(":scope > summary").click();
    await mask.locator('[data-user-color-original="mask"]').click(); await ready();
    const before = (await state()).appearance.userVariant.slotColors;
    await library().locator("[data-palette-replace-local]").uncheck();
    await selectPalette(fullPalette);
    await library().locator("[data-apply-hunter-palette]").click(); await ready();
    assert.deepEqual((await state()).appearance.userVariant.slotColors, before);
    assert.equal((await state()).appearance.userVariant.slotColors.mask, null);
    return { preserved: before };
  });
  await scenario("harmonisation clears targeted local exceptions and visibly repaints the mask", async () => {
    const before = await pixels("mask");
    await library().locator("[data-palette-replace-local]").check();
    await library().locator("[data-apply-hunter-palette]").click(); await ready();
    const now = await state(), after = await pixels("mask");
    assert.equal(now.appearance.userVariant.slotColors?.chest, undefined);
    assert.equal(now.appearance.userVariant.slotColors?.mask, undefined);
    assert.notEqual(after.rgba, before.rgba); assert.equal(after.alpha, before.alpha);
    assert.deepEqual(geometry(now), baselineGeometry);
    return { before, after };
  });
  await scenario("the real save writer and reload preserve the complete coloured appearance", async () => {
    const saved = await state(); assert.ok(saved.storage);
    await page.reload(); await ready();
    assert.deepEqual((await state()).appearance, saved.appearance);
    assert.deepEqual((await state()).parts, saved.parts);
    assert.deepEqual((await state()).loadout, saved.loadout);
  });
  await scenario("reset restores the original pigment pixels while preserving the chosen character and loadout", async () => {
    await library().locator("[data-reset-hunter-pigments]").click(); await ready();
    const reset = await state(), chest = await pixels("chest");
    assert.deepEqual(geometry(reset), baselineGeometry);
    assert.equal(chest.rgba, sourceChest.rgba);
    assert.equal(chest.alpha, sourceChest.alpha);
    assert.equal(reset.appearance.userVariant.slotColors, undefined);
    for (const key of ["skinHex", "dreadHex", "outfitHex", "armorHex", "maskHex"]) assert.equal(reset.appearance.chromaticsV113[key], null);
    return { originalChestRestored: chest.rgba };
  });
  await scenario("an archival reference pigment paints one mask zone without applying a body preset", async () => {
    const before = await state(), maskBefore = await pixels("mask");
    await search(archiveReference.id, "project-archive", "reference");
    await library().locator(`[data-palette-id="${archiveReference.id}"]`).click();
    assert.equal(await library().locator("[data-apply-hunter-palette]").count(), 0);
    await library().locator("[data-palette-destination]").selectOption("biomask");
    await library().locator("[data-palette-zone]").selectOption("secondary");
    const sample = archiveReference.samples.find(sample => sample.channel === "reference"), hex = sample.colors.primary;
    await library().locator(`[data-selected-palette] [data-pigment="${hex}"]`).first().click(); await ready();
    const after = await state(), maskAfter = await pixels("mask");
    assert.equal(after.appearance.piecesV146.biomask.secondary, hex);
    assert.deepEqual(geometry(after), geometry(before));
    assert.deepEqual(after.appearance.chromaticsV113, before.appearance.chromaticsV113);
    assert.equal(maskAfter.alpha, maskBefore.alpha); assert.notEqual(maskAfter.rgba, maskBefore.rgba);
    assert.deepEqual(maskAfter.rect, maskBefore.rect);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: resolve(out, "05-archive-pigment.png") });
    return { paletteId: archiveReference.id, sampleId: sample.id, pigment: hex, before: maskBefore, after: maskAfter };
  });
  await scenario("a produced weapon alternate-state pigment is reusable on one armour zone", async () => {
    const before = await state(), chestBefore = await pixels("chest");
    await search(arsenalReference.id, "produced-arsenal", "reference");
    await library().locator(`[data-palette-id="${arsenalReference.id}"]`).click();
    assert.equal(await library().locator("[data-apply-hunter-palette]").count(), 0);
    await library().locator("[data-palette-destination]").selectOption("chest");
    await library().locator("[data-palette-zone]").selectOption("accent");
    const sample = arsenalReference.samples[1], hex = sample.colors.accent;
    const stateSwatches = library().locator(`[data-palette-triplet="${sample.id}"]`).locator("..");
    await stateSwatches.locator(`[data-pigment="${hex}"]`).first().click(); await ready();
    const after = await state(), chestAfter = await pixels("chest");
    assert.equal(after.appearance.piecesV146.chest.accent, hex);
    assert.deepEqual(geometry(after), geometry(before));
    assert.deepEqual(after.appearance.chromaticsV113, before.appearance.chromaticsV113);
    assert.equal(chestAfter.alpha, chestBefore.alpha); assert.notEqual(chestAfter.rgba, chestBefore.rgba);
    assert.deepEqual(chestAfter.rect, chestBefore.rect);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: resolve(out, "06-arsenal-state-pigment.png") });
    return { paletteId: arsenalReference.id, sampleId: sample.id, pigment: hex, before: chestBefore, after: chestAfter };
  });
  await scenario("a second installed variant receives the same skin palette on its own anatomy", async () => {
    await page.locator("[data-fixture-variant]").selectOption(ids[1]); await ready();
    const before = await state(), torsoBefore = await pixels("torso");
    await selectPalette(waves);
    await library().locator("[data-apply-hunter-palette]").click(); await ready();
    const after = await state(), torsoAfter = await pixels("torso");
    assert.deepEqual(geometry(after), geometry(before));
    assert.equal(after.appearance.userVariant.variantId, ids[1]);
    assert.notEqual(torsoAfter.rgba, torsoBefore.rgba); assert.equal(torsoAfter.alpha, torsoBefore.alpha);
    return { variantId: ids[1], before: torsoBefore, after: torsoAfter };
  });
  await scenario("all source pieces remain accessible through sample pagination and a named part search", async () => {
    await selectPalette(fullPalette);
    const additional = fullPalette.samples.find(sample => sample.partId && sample.id.includes("foot-front"));
    assert.ok(additional, "an independently sampled foot is available");
    assert.equal(await library().locator("[data-palette-sample]").count(), 12);
    await library().locator("[data-palette-more-samples]").click();
    assert.equal(await library().locator("[data-palette-sample]").count(), Math.min(24, fullPalette.samples.length));
    await library().locator("[data-palette-sample-search]").fill(additional.id);
    const source = library().locator(`[data-palette-sample="${additional.id}"]`);
    assert.equal(await source.count(), 1);
    const before = await state();
    await library().locator("[data-palette-destination]").selectOption("chest");
    await library().locator("[data-palette-zone]").selectOption("secondary");
    await source.locator(`[data-pigment="${additional.colors.primary}"]`).first().click(); await ready();
    const after = await state();
    assert.equal(after.appearance.piecesV146.chest.secondary, additional.colors.primary);
    assert.deepEqual(geometry(after), geometry(before));
    await source.scrollIntoViewIfNeeded();
    await page.screenshot({ path: resolve(out, "07-all-source-pieces.png") });
    return { paletteId: fullPalette.id, sourcePartId: additional.partId, sampleCount: fullPalette.samples.length };
  });
  await scenario("a supplementary source accent is selectable on an unrelated piece and persists after reload", async () => {
    const sample = archiveReference.samples.find(sample => api.hunterSampleAdditionalPigments(archiveReference.id, sample.id).length);
    assert.ok(sample);
    const pigment = api.hunterSampleAdditionalPigments(archiveReference.id, sample.id)[0].hex;
    assert.ok(!Object.values(sample.colors).includes(pigment));
    await selectPalette(archiveReference);
    const source = library().locator(`[data-palette-sample="${sample.id}"]`);
    await source.locator("[data-extra-pigments] > summary").click();
    const before = await state(), maskBefore = await pixels("mask");
    await library().locator("[data-palette-destination]").selectOption("biomask");
    await library().locator("[data-palette-zone]").selectOption("accent");
    await source.locator(`[data-extra-pigment][data-pigment="${pigment}"]`).click(); await ready();
    const after = await state(), maskAfter = await pixels("mask");
    assert.equal(after.appearance.piecesV146.biomask.accent, pigment);
    assert.deepEqual(geometry(after), geometry(before));
    assert.equal(maskAfter.alpha, maskBefore.alpha); assert.notEqual(maskAfter.rgba, maskBefore.rgba);
    await source.scrollIntoViewIfNeeded();
    await page.screenshot({ path: resolve(out, "08-supplementary-pigments.png") });
    await page.reload(); await ready();
    assert.deepEqual((await state()).appearance, after.appearance);
    return { paletteId: archiveReference.id, sampleId: sample.id, pigment, before: maskBefore, after: maskAfter };
  });
  await scenario("a named PHG capture exposes its additional pigments and can paint another hunter's equipment", async () => {
    const palette = api.hunterColorPalette("phg-continuation-gator-smash-capture");
    assert.ok(palette?.evidence === "sampled-reference-art");
    await search("Smash", "phg", "skin");
    assert.equal(await library().locator(`[data-palette-id="${palette.id}"]`).count(), 1);
    await library().locator(`[data-palette-id="${palette.id}"]`).click();
    const sample = palette.samples.find(item => api.hunterSampleAdditionalPigments(palette.id, item.id).length);
    assert.ok(sample);
    const pigment = api.hunterSampleAdditionalPigments(palette.id, sample.id)[0].hex;
    const source = library().locator(`[data-palette-sample="${sample.id}"]`);
    const before = await state(), chestBefore = await pixels("chest");
    await library().locator("[data-palette-destination]").selectOption("chest");
    await library().locator("[data-palette-zone]").selectOption("primary");
    await source.locator("[data-extra-pigments] > summary").click();
    await source.locator(`[data-extra-pigment][data-pigment="${pigment}"]`).click(); await ready();
    const after = await state(), chestAfter = await pixels("chest");
    assert.equal(after.appearance.piecesV146.chest.primary, pigment);
    assert.deepEqual(geometry(after), geometry(before));
    assert.equal(chestAfter.alpha, chestBefore.alpha); assert.notEqual(chestAfter.rgba, chestBefore.rgba);
    await source.scrollIntoViewIfNeeded();
    await page.screenshot({ path: resolve(out, "09-phg-named-capture.png") });
    return { paletteId: palette.id, referenceIds: palette.referenceIds, pigment, before: chestBefore, after: chestAfter };
  });
  await scenario("comic illustrations and AvP 2010 palettes remain distinct and reusable without changing the character", async () => {
    const comic = api.hunterColorPalette("eu-reference-lefty");
    const licensed = api.hunterColorPalette("eu-mask-legacy-biomask-avp2010-claw-avp-2010-jeu");
    assert.ok(comic?.channels.skin); assert.ok(licensed?.channels.biomask);
    await search("Lefty", "comic", "skin");
    assert.equal(await library().locator(`[data-palette-id="${comic.id}"]`).count(), 1);
    await library().locator(`[data-palette-id="${comic.id}"]`).click();
    const before = await state();
    await library().locator("[data-apply-hunter-palette]").click(); await ready();
    assert.equal((await state()).appearance.chromaticsV113.skinHex, comic.channels.skin.primary);
    assert.deepEqual(geometry(await state()), geometry(before));
    await search("Claw", "licensed-game", "biomask");
    assert.equal(await library().locator(`[data-palette-id="${licensed.id}"]`).count(), 1);
    await library().locator(`[data-palette-id="${licensed.id}"]`).click();
    await library().locator("[data-apply-hunter-palette]").click(); await ready();
    const after = await state();
    assert.equal(after.appearance.chromaticsV113.maskHex, licensed.channels.biomask.primary);
    assert.equal(after.appearance.chromaticsV113.skinHex, comic.channels.skin.primary);
    assert.deepEqual(geometry(after), geometry(before));
    await page.reload(); await ready();
    assert.deepEqual((await state()).appearance, after.appearance);
    return { comic: comic.id, licensedGame: licensed.id, characterStillSelected: after.appearance.userVariant.variantId };
  });
  await scenario("keyboard activation applies a pigment and keeps a visible focus ring", async () => {
    await selectPalette(hydra);
    await library().locator("[data-palette-destination]").selectOption("chest");
    await library().locator("[data-palette-zone]").selectOption("accent");
    const button = library().locator("[data-selected-palette] [data-pigment]").first();
    const hex = await button.getAttribute("data-pigment");
    await library().locator("[data-palette-search]").focus(); await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("data-palette-origin") !== null), true);
    await button.focus(); await page.keyboard.press("Enter"); await ready();
    assert.equal((await state()).appearance.piecesV146.chest.accent, hex);
    assert.ok(await button.evaluate(element => parseFloat(getComputedStyle(element).outlineWidth) >= 2));
    return { appliedByKeyboard: hex };
  });
  await scenario("disabled catalogue and local controls block all writes while filters remain usable", async () => {
    await page.locator("[data-fixture-disabled]").check();
    const before = await state();
    await search("Hydra");
    const swatches = library().locator("[data-pigment]");
    assert.ok(await swatches.count());
    assert.ok(await swatches.evaluateAll(buttons => buttons.every(button => button.disabled)));
    for (const selector of ["[data-pigment]", "[data-apply-hunter-palette]", "[data-reset-hunter-pigments]"]) {
      const button = library().locator(selector).first(); assert.equal(await button.isDisabled(), true);
      await button.evaluate(element => element.click());
    }
    await page.locator("[data-fixture-editor] > summary").click();
    const local = page.locator('[data-fixture-editor] [data-user-part-colors="chest"]');
    await local.locator(":scope > summary").click();
    const picker = local.locator("[data-hunter-pigment-picker]").first();
    await picker.locator(":scope > summary").click();
    await picker.locator("[data-palette-search]").fill("Hydra");
    assert.ok(await picker.locator("[data-pigment]").count());
    assert.ok(await picker.locator("[data-pigment]").evaluateAll(buttons => buttons.every(button => button.disabled)));
    assert.ok(await local.locator("[data-user-color-zone]").evaluateAll(inputs => inputs.length === 3 && inputs.every(input => input.disabled)));
    for (const selector of ["[data-pigment]", "[data-palette-triplet]", '[data-user-color-original="chest"]', '[data-user-color-inherit="chest"]']) {
      const button = local.locator(selector).first(); assert.equal(await button.isDisabled(), true);
      await button.evaluate(element => element.click());
    }
    const after = await state();
    assert.equal(after.changeCalls, before.changeCalls); assert.equal(after.storage, before.storage);
    assert.deepEqual(after.appearance, before.appearance);
    await page.locator("[data-fixture-editor] > summary").click();
    await page.locator("[data-fixture-disabled]").uncheck();
  });
  await scenario("390px layout remains within the viewport with catalogue, selected pigments and local editor", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await selectPalette(fullPalette); await ready();
    await page.evaluate(() => window.scrollTo(0, 0));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
    await page.screenshot({ path: resolve(out, "03-mobile-library.png") });
    await page.locator("[data-fixture-editor] > summary").click();
    const chest = page.locator('[data-fixture-editor] [data-user-part-colors="chest"]');
    await chest.locator(":scope > summary").click();
    await chest.locator("[data-hunter-pigment-picker] > summary").first().click();
    await chest.locator("[data-palette-search]").first().fill("Hydra");
    await chest.scrollIntoViewIfNeeded();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
    await page.screenshot({ path: resolve(out, "04-mobile-local-pigments.png") });
    return { viewport: { width: 390, height: 844 }, scrollWidth: await page.evaluate(() => document.documentElement.scrollWidth) };
  });
  assert.deepEqual(errors, []); assert.deepEqual([...missing], []);
} catch (error) {
  failure = error;
  if (page) await page.screenshot({ path: resolve(out, "failure.png"), fullPage: false }).catch(() => {});
} finally {
  await browser?.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
const changedDuringRun = Object.entries(sources).filter(([path, hash]) => !existsSync(resolve(root, path)) || sha(readFileSync(resolve(root, path))) !== hash).map(([path]) => path);
if (changedDuringRun.length && !failure) failure = new Error("Runtime sources changed during browser verification: " + changedDuringRun.join(", "));
const dependencies = Object.fromEntries(["react", "react-dom", "esbuild", "playwright-core"].map(name => [name, require(name + "/package.json").version]));
const report = { status: failure ? "fail" : "pass", browserVersion, checkedAt: new Date().toISOString(),
  scope: "Production colour components and durable campaign serializer on an isolated fixture; two installed variants, not a complete campaign run or human artistic validation.",
  fixture: "tests/browser/hunter-color-library.fixture.tsx", variants: ids, paletteCount: api.HUNTER_COLOR_PALETTES.length,
  scenarios: results, error: failure ? String(failure) : null, browserErrors: errors, consoleErrors: warnings,
  missingAssets: [...missing], assets: Object.fromEntries(servedAssets), sources, changedDuringRun, dependencies };
await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, scenarios: results.length, passed: results.filter(row => row.status === "pass").length,
  servedAssets: servedAssets.size, missingAssets: missing.size, changedDuringRun, report: resolve(out, "report.json") }, null, 2));
if (failure) throw failure;
