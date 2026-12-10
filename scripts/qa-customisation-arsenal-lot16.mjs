/** Actual component interactions and campaign persistence in a local browser fixture. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, process.env.LOT16_BROWSER_REPORT_DIR || "production/customisation-lot16/browser");
const discovery = process.argv.includes("--discover-assets");
mkdirSync(out, { recursive: true });
const bundle = await build({
  absWorkingDir: root, entryPoints: ["tests/browser/customisation-arsenal-lot16.fixture.tsx"],
  bundle: true, write: false, jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/lot16-browser-bundle/fixture.js", logLevel: "silent",
  // These existing modules differ by both case and extension. Resolve the real
  // files explicitly; esbuild otherwise conflates the extensionless basenames.
  plugins: [{ name: "distinct-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
assert.ok(js);
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LOT16 component QA</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:24px;background:#0b1412;color:#edf6ee;font:16px Arial,sans-serif}button,input,select{font:inherit}button{padding:10px 14px;margin:3px;border:1px solid #6d8070;border-radius:5px;background:#24372c;color:#edf6ee;cursor:pointer}button:disabled{opacity:.55}button[aria-pressed=true]{border-color:#d6b971}a{color:#c3dfab}.fixture-header{border-bottom:1px solid #53634f;padding-bottom:15px}.fixture-columns{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(330px,1fr);gap:24px}aside{min-width:0}aside>section{margin-top:20px;padding:12px;border:1px solid #53634f;background:#132019}aside h2{font-size:18px}aside [data-lot16-rig]{min-width:0}aside [data-lot16-rig]>label{display:block;margin:10px 0}@media(max-width:800px){body{padding:12px}.fixture-columns{display:block}}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const missing = new Set();
const served = new Set();
const types = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const publicRoot = resolve(root, "public");
const server = createServer((request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
  if (pathname === "/native-proof") {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>LOT16 native alpha proof</title></head><body></body></html>');
    return;
  }
  if (pathname === "/") { response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); response.end(html); return; }
  if (pathname === "/fixture.js") { response.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" }); response.end(js.contents); return; }
  if (pathname === "/fixture.css") { response.writeHead(200, { "Content-Type": "text/css; charset=utf-8" }); response.end(css?.contents || ""); return; }
  if (pathname === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const path = resolve(publicRoot, "." + decodeURIComponent(pathname));
  if (path.startsWith(publicRoot + sep) && existsSync(path)) {
    served.add("public" + pathname);
    response.writeHead(200, { "Content-Type": types[extname(path)] || "application/octet-stream" });
    response.end(readFileSync(path));
  } else {
    missing.add("public" + pathname);
    response.writeHead(404); response.end();
  }
});
const results = [];
const errors = [];
const casterColorProof = [];
const framingProof = [];
const bowNockingProof = [];
let browser;
let failure;
let version;
let page;
let base;
const state = async () => JSON.parse(await page.locator("[data-lot16-state]").textContent());
const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function scenario(name, run) {
  try { await run(); results.push({ name, status: "PASS" }); console.log(JSON.stringify({ scenario: name, status: "PASS" })); }
  catch (error) { results.push({ name, status: "FAIL", error: String(error) }); throw error; }
}
async function reset(scenarioName = "") {
  await page.goto(base + "?reset=1&scenario=" + encodeURIComponent(scenarioName));
  await page.waitForSelector("[data-anatomy-morph]");
  await settle();
}
async function screen(id) { await page.locator('[data-lot16-screen="' + id + '"]').click(); await settle(); }
async function commitForge() {
  await page.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click();
  await settle();
  assert.equal(await page.locator("[data-lot16-write]").textContent(), "Campagne de contrôle enregistrée");
}
async function loaded(selector) {
  const element = page.locator(selector).first();
  await element.scrollIntoViewIfNeeded();
  if (!discovery) assert.equal(await element.evaluate(async image => {
    await image.decode(); return image.complete && image.naturalWidth > 0;
  }), true, selector);
}
async function capture(name) {
  if (!discovery) await page.screenshot({ path: resolve(out, name + ".png"), fullPage: true });
}
async function frameReady() {
  await page.locator('[data-lot16-frame] [data-hunter-rig][data-rig-frame-ready="true"]').waitFor({ state: "attached" });
  await settle();
}
async function frameSnapshot() {
  return await page.locator("[data-lot16-frame]").evaluate(frame => {
    const box = element => {
      const rect = element.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, right: rect.right, bottom: rect.bottom };
    };
    return { frame: box(frame), mode: frame.querySelector("[data-hunter-rig]")?.getAttribute("data-rig-framing"),
      images: [...frame.querySelectorAll('img[data-rig-slot^="produced-"], img[data-rig-slot="weapon-arrow"]')].map(element => ({
        slot: element.getAttribute("data-rig-slot"), src: element.getAttribute("src"),
        decoded: element.complete && element.naturalWidth > 0, ...box(element),
      })) };
  });
}
function assertContained(snapshot, label) {
  assert.ok(snapshot.frame.width > 0 && snapshot.frame.height > 0, label + " measurable frame");
  assert.ok(snapshot.images.length > 0, label + " produced equipment is actually rendered");
  for (const item of snapshot.images) {
    assert.ok(item.decoded, label + " decoded " + item.slot);
    assert.ok(item.width > 0 && item.height > 0, label + " visible size " + item.slot);
    assert.ok(item.x >= snapshot.frame.x - 1 && item.y >= snapshot.frame.y - 1
      && item.right <= snapshot.frame.right + 1 && item.bottom <= snapshot.frame.bottom + 1,
      label + " entire native rectangle contained: " + item.slot + " " + JSON.stringify({ item, frame: snapshot.frame }));
  }
}
async function equipCard(id, query, family) {
  await screen("arsenal");
  await page.getByLabel(/^Famille/).selectOption(family);
  await page.getByLabel("Rechercher un modèle", { exact: true }).fill(query);
  const card = page.locator('[data-produced-arsenal="' + id + '"]');
  await card.getByRole("button", { name: /^Équiper / }).click(); await settle();
  return card;
}
async function captureNativeBoard() {
  if (discovery) return;
  const nativeAssets = [
    { id: "yautja-bow-phg", label: "Arc Yautja PHG", src: "/assets/produced-arsenal/yautja-bow-phg.png", width: 1024, height: 1536 },
    { id: "handheld-plasma-caster-phg", label: "Handheld Plasma Caster PHG", src: "/assets/produced-arsenal/handheld-plasma-caster-phg.png", width: 1024, height: 1536 },
    { id: "cleopatra-phg", label: "Cleopatra PHG", src: "/assets/produced-bodies/huntress-balanced-cleopatra-equipped-three-quarter-lot16.png", width: 1024, height: 1536 },
  ];
  const backgrounds = [
    { label: "transparence", css: "repeating-conic-gradient(#4b594b 0% 25%,#29352a 0% 50%) 0 0/32px 32px" },
    { label: "fond clair", css: "#e8e4dc" },
    { label: "fond sombre", css: "#18221d" },
  ];
  const compositions = [];
  // Reuse the completed fixture page. Closing an extra isolated context on the
  // available single-process Chromium can also close the browser.
  const board = page;
  await board.setViewportSize({ width: 1600, height: 1040 });
  async function captureBoard(file, assets) {
    await board.goto(base + "native-proof");
    const dimensions = await board.evaluate(async items => {
      document.body.style.cssText = "margin:0;padding:24px;box-sizing:border-box;background:#101914;color:#e4eadf;font:16px Arial;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;";
      return await Promise.all(items.map(async item => {
        const figure = document.createElement("figure"); figure.style.margin = "0";
        const caption = document.createElement("figcaption"); caption.textContent = item.label; caption.style.cssText = "height:38px;line-height:28px;";
        const frame = document.createElement("div");
        frame.style.cssText = "height:950px;display:grid;place-items:center;background:" + item.background + ";";
        const image = new Image(); image.src = item.src; image.alt = item.label;
        image.style.cssText = "display:block;width:100%;height:950px;min-width:0;min-height:0;object-fit:contain;";
        frame.append(image); figure.append(caption, frame); document.body.append(figure);
        await image.decode();
        return { src: item.src, width: image.naturalWidth, height: image.naturalHeight };
      }));
    }, assets);
    for (let i = 0; i < assets.length; i++) {
      assert.equal(dimensions[i].width, assets[i].width);
      assert.equal(dimensions[i].height, assets[i].height);
    }
    await board.screenshot({ path: resolve(out, file), fullPage: true });
    compositions.push({ file, assets, decodedDimensions: dimensions });
  }
  for (const asset of nativeAssets) {
    await captureBoard(`native-alpha-${asset.id}.png`, backgrounds.map(background => ({
      ...asset, label: asset.label + " · " + background.label, background: background.css,
    })));
  }
  await captureBoard("native-alpha-compositing.png", nativeAssets.map(asset => ({
    ...asset, background: backgrounds[0].css,
  })));
  writeFileSync(resolve(out, "native-alpha-compositing.json"), JSON.stringify({
    date: "2026-12-05", method: "Chromium CSS compositing of exact native PNGs over checkerboard, light and dark backgrounds; no source pixel transformation",
    nativePixelsModified: false, uniqueNativeAssets: nativeAssets.length,
    backgroundProofCompositions: nativeAssets.length * backgrounds.length, overviewCompositions: nativeAssets.length,
    viewport: { width: 1600, height: 1040, deviceScaleFactor: 1 }, nativeAssets, backgrounds, compositions,
  }, null, 2) + "\n");
}
try {
  await new Promise((resolveListen, reject) => {
    server.once("error", reject); server.listen(0, "127.0.0.1", resolveListen);
  });
  base = "http://127.0.0.1:" + server.address().port + "/";
  const provider = process.env.LOT16_BROWSER_PROVIDER
    ? createRequire(import.meta.url)(process.env.LOT16_BROWSER_PROVIDER) : null;
  browser = await chromium.launch(provider
    ? { executablePath: await provider.executablePath(), args: provider.args, headless: true }
    : process.env.LOT16_CHROMIUM_PATH
      ? { executablePath: process.env.LOT16_CHROMIUM_PATH, headless: true }
      : { headless: true });
  version = browser.version();
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(30000);
  page.setDefaultNavigationTimeout(30000);
  page.on("pageerror", error => errors.push(error.message));

  await scenario("Forge clears Greyback from a Super draft before committing", async () => {
    await reset();
    const before = await state();
    assert.equal(before.preview.morphologyProfileIdV185, "elder-greyback-screen");
    await loaded('[data-lot16-study] img[data-produced-body-asset]');
    await page.locator("[data-anatomy-morph]").selectOption("super"); await settle();
    const after = await state();
    assert.equal(after.preview.bodyMorphId, "super");
    assert.equal(after.preview.morphologyProfileIdV185, undefined);
    assert.equal(after.appearance.morphologyProfileIdV185, "elder-greyback-screen", "draft remains uncommitted");
    assert.deepEqual(after.preview.piecesV146, before.preview.piecesV146);
    assert.deepEqual(after.preview.producedArsenalSelections, before.preview.producedArsenalSelections);
    assert.equal(await page.locator('[data-lot16-study] img[src*="greyback"]').count(), 0);
    await commitForge(); await page.reload(); await settle();
    assert.equal((await state()).appearance.bodyMorphId, "super");
    assert.equal((await state()).appearance.morphologyProfileIdV185, undefined);
  });
  await scenario("Super Colossus becomes Young with the default compatible build", async () => {
    await reset("super-colossal");
    assert.equal((await state()).preview.bodyBuildIdV180, "colossal");
    await page.locator("[data-anatomy-morph]").selectOption("young"); await settle();
    assert.equal((await state()).preview.bodyBuildIdV180, undefined);
    assert.equal((await state()).preview.morphologyProfileIdV185, undefined);
    await commitForge(); await screen("look");
    assert.equal(await page.getByLabel("Archétype de corpulence", { exact: true }).inputValue(), "balanced");
    assert.equal(await page.getByLabel("Gabarit anatomique", { exact: true }).inputValue(), "young");
  });
  await scenario("A compatible Powerful build survives the Feral to Classic choice", async () => {
    await reset("feral-powerful");
    await page.locator("[data-anatomy-morph]").selectOption("classic"); await settle();
    assert.equal((await state()).preview.bodyBuildIdV180, "powerful");
    assert.equal((await state()).preview.morphologyProfileIdV185, undefined);
  });
  await scenario("Explicit anatomy selection clears an unrelated PHG identity", async () => {
    await reset("phg");
    assert.equal((await state()).preview.phgBodyReferenceIdV177, "valkyrie");
    await page.locator("[data-anatomy-morph]").selectOption("classic"); await settle();
    assert.equal((await state()).preview.phgBodyReferenceIdV177, undefined);
  });
  await scenario("A PHG change resolves an incompatible Colossus build in the draft before persistence", async () => {
    await reset("super-colossal");
    const before = await state();
    assert.equal(before.appearance.bodyMorphId, "super");
    assert.equal(before.appearance.bodyBuildIdV180, "colossal");
    await page.getByRole("tab", { name: "Corpulences PHG", exact: true }).click();
    await page.locator("[data-phg-body-reference]").selectOption("valkyrie"); await settle();
    const changed = await state();
    assert.equal(changed.preview.bodyMorphId, "huntress");
    assert.equal(changed.preview.bodyBuildIdV180, undefined);
    assert.equal(changed.preview.phgBodyReferenceIdV177, "valkyrie");
    assert.equal(changed.preview.morphologyProfileIdV185, undefined);
    assert.deepEqual(changed.appearance, before.appearance, "the valid preview is still uncommitted");
    for (const key of ["piecesV146", "assembliesV188", "producedArsenalSelections"]) {
      assert.deepEqual(changed.preview[key], before.appearance[key], key + " preserved in draft");
    }
    const image = '[data-lot16-study] img[src="/assets/produced-bodies/huntress-balanced-valkyrie-equipped-three-quarter-lot14.png"]';
    await loaded(image);
    await capture("phg-colossus-to-valkyrie-draft");
    await commitForge(); await page.reload(); await settle();
    const restored = await state();
    assert.equal(restored.appearance.bodyMorphId, "huntress");
    assert.equal(restored.appearance.bodyBuildIdV180, undefined);
    assert.equal(restored.appearance.phgBodyReferenceIdV177, "valkyrie");
    assert.equal(restored.appearance.morphologyProfileIdV185, undefined);
    for (const key of ["piecesV146", "assembliesV188", "producedArsenalSelections"]) {
      assert.deepEqual(restored.appearance[key], before.appearance[key], key + " preserved after reload");
    }
    assert.deepEqual(restored.inventory, before.inventory);
    assert.deepEqual(restored.loadout, before.loadout);
    await loaded(image);
  });
  await scenario("A PHG change preserves a compatible Powerful build in both draft and saved appearance", async () => {
    await reset("feral-powerful");
    const before = await state();
    await page.getByRole("tab", { name: "Corpulences PHG", exact: true }).click();
    await page.locator("[data-phg-body-reference]").selectOption("cleopatra"); await settle();
    const changed = await state();
    assert.equal(changed.preview.bodyMorphId, "huntress");
    assert.equal(changed.preview.bodyBuildIdV180, "powerful");
    assert.equal(changed.preview.phgBodyReferenceIdV177, "cleopatra");
    assert.equal(changed.preview.morphologyProfileIdV185, undefined);
    assert.equal(await page.locator("[data-lot16-study] [data-produced-body-empty]").count(), 1);
    await commitForge(); await page.reload(); await settle();
    const restored = await state();
    assert.equal(restored.appearance.bodyBuildIdV180, "powerful");
    assert.equal(restored.appearance.phgBodyReferenceIdV177, "cleopatra");
    assert.deepEqual(restored.inventory, before.inventory);
    assert.deepEqual(restored.loadout, before.loadout);
    for (const key of ["piecesV146", "assembliesV188", "producedArsenalSelections"]) {
      assert.deepEqual(restored.appearance[key], before.appearance[key]);
    }
  });
  await scenario("Alpha is selected in the real lineage drawer, displayed and persisted", async () => {
    await reset(); await screen("look");
    await page.getByRole("tab", { name: /Lignée/ }).click();
    await page.getByLabel("Morphologie ou personnage de référence", { exact: true }).selectOption("alpha-neca-founder");
    await settle();
    assert.equal((await state()).appearance.morphologyProfileIdV185, "alpha-neca-founder");
    await loaded('[data-lot16-study] img[src="/assets/produced-bodies/classic-balanced-alpha-equipped-front-lot13.png"]');
    await page.reload(); await settle();
    assert.equal((await state()).appearance.morphologyProfileIdV185, "alpha-neca-founder");
  });
  await scenario("Alpha cannot leak into a different build or the Jungle profile", async () => {
    await screen("look");
    await page.getByLabel("Archétype de corpulence", { exact: true }).selectOption("powerful"); await settle();
    assert.equal(await page.locator("[data-lot16-study] [data-produced-body-empty]").count(), 1);
    await page.getByLabel("Archétype de corpulence", { exact: true }).selectOption("balanced");
    await page.getByRole("tab", { name: /Lignée/ }).click();
    await page.getByLabel("Morphologie ou personnage de référence", { exact: true }).selectOption("classic-jungle-screen");
    await settle();
    assert.equal(await page.locator("[data-lot16-study] [data-produced-body-empty]").count(), 1);
    assert.equal(await page.locator('[data-lot16-study] img[src*="alpha"]').count(), 0);
  });
  await scenario("Wristblade resizing preserves authored parts, colours and timings", async () => {
    await reset(); const before = (await state()).appearance.assembliesV188;
    await screen("look"); await page.getByRole("tab", { name: /Pièces/ }).click();
    await page.getByRole("button", { name: "Lames", exact: true }).click();
    await page.getByLabel(/^Avant-bras droit/).selectOption("4"); await settle();
    const expanded = (await state()).appearance.assembliesV188;
    const right = expanded.wristblades.find(mount => mount.side === "right");
    const prior = before.wristblades.find(mount => mount.side === "right");
    assert.equal(right.housingId, prior.housingId);
    assert.deepEqual(right.bladeIds.slice(0, 2), prior.bladeIds);
    assert.deepEqual(right.bladeStaggerMs, [35, 90, 0, 0]);
    assert.deepEqual(right.colors, prior.colors);
    assert.deepEqual(expanded.wristblades.find(mount => mount.side === "left"), before.wristblades.find(mount => mount.side === "left"));
    await page.getByLabel(/^Avant-bras droit/).selectOption("1"); await settle();
    const reduced = (await state()).appearance.assembliesV188.wristblades.find(mount => mount.side === "right");
    assert.deepEqual(reduced.bladeIds, [prior.bladeIds[0]]); assert.deepEqual(reduced.bladeStaggerMs, [35]);
    assert.deepEqual(reduced.colors, prior.colors);
    await page.reload(); await settle();
    assert.deepEqual((await state()).appearance.assembliesV188.wristblades.find(mount => mount.side === "right"), reduced);
    await screen("look"); await page.getByRole("tab", { name: /Pièces/ }).click();
    await page.getByRole("button", { name: "Lames", exact: true }).click();
    await page.getByLabel(/^Avant-bras droit/).selectOption("0"); await settle();
    const removed = (await state()).appearance.assembliesV188;
    assert.deepEqual(removed.wristblades, before.wristblades.filter(mount => mount.side === "left"));
    assert.deepEqual(removed.dreadColors, before.dreadColors);
  });
  await scenario("Valkyrie has a dedicated PHG study that persists without leaking to another identity or build", async () => {
    await reset();
    await page.getByRole("tab", { name: "Corpulences PHG", exact: true }).click();
    await page.locator("[data-phg-body-reference]").selectOption("valkyrie"); await settle();
    const src = "/assets/produced-bodies/huntress-balanced-valkyrie-equipped-three-quarter-lot14.png";
    await loaded('[data-lot16-study] img[src="' + src + '"]');
    assert.equal((await state()).preview.phgBodyReferenceIdV177, "valkyrie");
    assert.equal((await state()).preview.morphologyProfileIdV185, undefined);
    await commitForge(); await page.reload(); await settle();
    assert.equal((await state()).appearance.phgBodyReferenceIdV177, "valkyrie");
    await loaded('[data-lot16-study] img[src="' + src + '"]');
    await capture("valkyrie-equipped-study");
    await screen("look");
    await page.getByLabel("Archétype de corpulence", { exact: true }).selectOption("powerful"); await settle();
    assert.equal(await page.locator('[data-lot16-study] img[src="' + src + '"]').count(), 0);
    await page.getByLabel("Archétype de corpulence", { exact: true }).selectOption("balanced"); await settle();
    await loaded('[data-lot16-study] img[src="' + src + '"]');
    await screen("forge");
    await page.getByRole("tab", { name: "Corpulences PHG", exact: true }).click();
    await page.locator("[data-phg-body-reference]").selectOption("cleopatra"); await settle();
    assert.equal(await page.locator('[data-lot16-study] img[src="' + src + '"]').count(), 0);
  });
  await scenario("Cleopatra displays her dedicated complete PHG study and never substitutes another identity or build", async () => {
    await reset();
    const before = await state();
    await page.getByRole("tab", { name: "Corpulences PHG", exact: true }).click();
    await page.locator("[data-phg-body-reference]").selectOption("cleopatra"); await settle();
    const src = "/assets/produced-bodies/huntress-balanced-cleopatra-equipped-three-quarter-lot16.png";
    await loaded('[data-lot16-study] img[src="' + src + '"]');
    assert.equal((await state()).preview.phgBodyReferenceIdV177, "cleopatra");
    assert.equal((await state()).preview.bodyMorphId, "huntress");
    assert.equal((await state()).preview.morphologyProfileIdV185, undefined);
    assert.equal(await page.locator('[data-lot16-study] [data-produced-body-view="three-quarter"]').count(), 1);
    await commitForge(); await page.reload(); await settle();
    assert.equal((await state()).appearance.phgBodyReferenceIdV177, "cleopatra");
    assert.equal((await state()).appearance.bodyBuildIdV180 ?? "balanced", "balanced");
    assert.deepEqual((await state()).inventory, before.inventory);
    assert.deepEqual((await state()).loadout, before.loadout);
    await loaded('[data-lot16-study] img[src="' + src + '"]');
    await capture("cleopatra-equipped-study");
    await screen("look");
    await page.getByLabel("Archétype de corpulence", { exact: true }).selectOption("powerful"); await settle();
    assert.equal(await page.locator('[data-lot16-study] img[src="' + src + '"]').count(), 0);
    assert.equal(await page.locator("[data-lot16-study] [data-produced-body-empty]").count(), 1);
    await page.getByLabel("Archétype de corpulence", { exact: true }).selectOption("balanced"); await settle();
    await loaded('[data-lot16-study] img[src="' + src + '"]');
    await screen("forge");
    await page.getByRole("tab", { name: "Corpulences PHG", exact: true }).click();
    await page.locator("[data-phg-body-reference]").selectOption("samurai"); await settle();
    assert.equal((await state()).preview.phgBodyReferenceIdV177, "samurai");
    assert.equal((await state()).preview.bodyMorphId, "classic");
    assert.equal(await page.locator("[data-lot16-study] [data-produced-body-empty]").count(), 1);
    assert.equal(await page.locator('[data-lot16-study] img[src="' + src + '"]').count(), 0);
    await commitForge(); await page.reload(); await settle();
    assert.equal((await state()).appearance.phgBodyReferenceIdV177, "samurai");
    assert.equal(await page.locator("[data-lot16-study] [data-produced-body-empty]").count(), 1);
    await capture("samurai-study-unavailable");
  });
  await scenario("Feral uses the named Prey study and never substitutes another build or a generic Feral", async () => {
    await reset(); await screen("look");
    await page.getByRole("tab", { name: /Lignée/ }).click();
    await page.getByLabel("Morphologie ou personnage de référence", { exact: true }).selectOption("feral-prey-screen"); await settle();
    const src = "/assets/produced-bodies/feral-balanced-prey-equipped-front-lot14.png";
    await loaded('[data-lot16-study] img[src="' + src + '"]');
    await page.reload(); await settle();
    assert.equal((await state()).appearance.morphologyProfileIdV185, "feral-prey-screen");
    await loaded('[data-lot16-study] img[src="' + src + '"]');
    await capture("feral-equipped-study");
    await screen("look");
    await page.getByLabel("Archétype de corpulence", { exact: true }).selectOption("lean"); await settle();
    assert.equal(await page.locator('[data-lot16-study] img[src="' + src + '"]').count(), 0);
    await page.getByLabel("Archétype de corpulence", { exact: true }).selectOption("balanced");
    await page.getByRole("tab", { name: /Lignée/ }).click();
    await page.getByLabel("Morphologie ou personnage de référence", { exact: true }).selectOption(""); await settle();
    assert.equal((await state()).appearance.bodyMorphId, "feral");
    assert.equal(await page.locator('[data-lot16-study] img[src="' + src + '"]').count(), 0);
  });
  await scenario("Caster shoulder and part counts preserve authored selections through the real editor and save", async () => {
    await reset("assemblies"); const before = await state();
    const original = before.appearance.assembliesV188;
    await screen("look"); await page.getByRole("tab", { name: /Pièces/ }).click();
    await page.getByRole("button", { name: "Canon", exact: true }).click();
    await page.getByLabel(/^Montage/).selectOption("right"); await settle();
    assert.deepEqual((await state()).appearance.assembliesV188.caster, { ...original.caster, mountSide: "right" });
    await page.getByLabel(/^Articulations/).selectOption("3");
    await page.getByLabel(/^Segments de canon/).selectOption("4"); await settle();
    const expanded = (await state()).appearance.assembliesV188;
    assert.deepEqual(expanded.caster.articulationIds.slice(0, 2), original.caster.articulationIds);
    assert.deepEqual(expanded.caster.cannonSegmentIds.slice(0, 2), original.caster.cannonSegmentIds);
    assert.equal(new Set(expanded.caster.articulationIds).size, 3);
    assert.equal(new Set(expanded.caster.cannonSegmentIds).size, 4);
    assert.deepEqual(expanded.caster.colors, original.caster.colors);
    assert.deepEqual(expanded.backpack, original.backpack);
    await page.reload(); await settle();
    assert.deepEqual((await state()).appearance.assembliesV188, expanded);
    await screen("look"); await page.getByRole("tab", { name: /Pièces/ }).click();
    await page.getByRole("button", { name: "Canon", exact: true }).click();
    await page.getByLabel(/^Articulations/).selectOption("1");
    await page.getByLabel(/^Segments de canon/).selectOption("1"); await settle();
    const reduced = (await state()).appearance.assembliesV188.caster;
    assert.deepEqual(reduced.articulationIds, original.caster.articulationIds.slice(0, 1));
    assert.deepEqual(reduced.cannonSegmentIds, original.caster.cannonSegmentIds.slice(0, 1));
    await page.getByLabel(/^Montage/).selectOption(""); await settle();
    const cleared = await state();
    assert.equal(cleared.appearance.assembliesV188.caster, undefined);
    assert.deepEqual(cleared.appearance.assembliesV188.backpack, original.backpack);
    assert.deepEqual(cleared.inventory, before.inventory);
  });
  await scenario("Native caster pigments recolour only their own rendered layers and survive reload", async () => {
    await reset("assemblies"); const before = await state();
    await screen("look"); await page.getByRole("tab", { name: /Pièces/ }).click();
    await page.getByRole("button", { name: "Canon", exact: true }).click();
    const groups = {
      base: ["caster-mount"],
      articulation: ["caster-upper-arm", "caster-lower-arm", "caster-yoke"],
      cannon: ["caster-cannon", "caster-barrel", "caster-muzzle"],
    };
    const slots = Object.values(groups).flat();
    const selector = slot => '[data-lot16-rig] canvas[data-piece-zones-v148="caster"][data-rig-slot="' + slot + '"]';
    if (discovery) return; // Pixel assertions require the exact native sprites and zone masks.
    for (const slot of slots) await page.locator(selector(slot)).waitFor({ state: "attached" });
    const snapshot = async () => Object.fromEntries(await Promise.all(slots.map(async slot =>
      [slot, await page.locator(selector(slot)).evaluate(canvas => canvas.toDataURL())])));
    for (const [channel, label, colour] of [
      ["base", "Couleur du socle", "#cc3311"],
      ["articulation", "Couleur des articulations", "#22bb66"],
      ["cannon", "Couleur du canon", "#2255dd"],
    ]) {
      const previous = await snapshot();
      await page.getByLabel(label, { exact: true }).fill(colour); await settle();
      for (const slot of groups[channel]) await page.waitForFunction(({ query, old }) => {
        const canvas = document.querySelector(query);
        return canvas instanceof HTMLCanvasElement && canvas.toDataURL() !== old;
      }, { query: selector(slot), old: previous[slot] });
      const current = await snapshot();
      const changedSlots = slots.filter(slot => previous[slot] !== current[slot]);
      assert.deepEqual(changedSlots, groups[channel]);
      assert.equal((await state()).appearance.assembliesV188.caster.colors[channel], colour);
      casterColorProof.push({ channel, colour, changedSlots, hashes: Object.fromEntries(slots.map(slot => [slot, {
        before: createHash("sha256").update(previous[slot]).digest("hex"),
        after: createHash("sha256").update(current[slot]).digest("hex"),
      }])) });
    }
    await capture("caster-native-colours");
    const edited = await state();
    await page.reload(); await settle();
    assert.deepEqual((await state()).appearance.assembliesV188, edited.appearance.assembliesV188);
    for (const slot of slots) await page.locator(selector(slot)).waitFor({ state: "attached" });
    assert.deepEqual((await state()).inventory, before.inventory);
  });
  await scenario("Backpack changes preserve compatible choices without changing campaign inventory", async () => {
    await reset("assemblies"); const before = await state();
    const original = before.appearance.assembliesV188;
    await screen("look"); await page.getByRole("tab", { name: /Pièces/ }).click();
    await page.getByRole("button", { name: "Sac", exact: true }).click();
    await page.getByLabel(/^Modèle/).selectOption("survival-pack"); await settle();
    const changed = (await state()).appearance.assembliesV188;
    assert.deepEqual(changed.backpack, { ...original.backpack, modelId: "survival-pack", contents: { main: original.backpack.contents.main } });
    assert.deepEqual(changed.caster, original.caster);
    assert.equal(await page.getByLabel("Ouvert (matériel visible)", { exact: true }).isChecked(), true);
    await capture("backpack-preserved-settings");
    await page.reload(); await settle();
    assert.deepEqual((await state()).appearance.assembliesV188, changed);
    await screen("look"); await page.getByRole("tab", { name: /Pièces/ }).click();
    await page.getByRole("button", { name: "Sac", exact: true }).click();
    await page.getByLabel(/^Modèle/).selectOption("trophy-frame"); await settle();
    assert.deepEqual((await state()).appearance.assembliesV188.backpack,
      { ...original.backpack, modelId: "trophy-frame", state: "closed", contents: {} });
    await page.getByLabel(/^Modèle/).selectOption("none"); await settle();
    assert.equal((await state()).appearance.assembliesV188.backpack, undefined);
    assert.deepEqual((await state()).appearance.assembliesV188.caster, original.caster);
    assert.deepEqual((await state()).inventory, before.inventory);
  });
  for (const [id, query, family] of [
    ["viking-battle-axe-phg", "Viking", "heavy-melee"], ["valkyrie-norse-hammer-phg", "Valkyrie", "heavy-melee"],
    ["bad-blood-deluxe-sword-neca", "Bad Blood", "sword"], ["bad-blood-ultimate-spear-neca", "Bad Blood", "polearm"],
    ["yautja-bow-phg", "Yautja", "yautja-bow"], ["handheld-plasma-caster-phg", "Plasma Caster", "energy-rifle"],
  ]) {
    await scenario(id + " equips through the real arsenal and survives reload", async () => {
      await reset(); await screen("arsenal");
      await page.getByLabel(/^Famille/).selectOption(family);
      await page.getByLabel("Rechercher un modèle", { exact: true }).fill(query);
      const card = page.locator('[data-produced-arsenal="' + id + '"]');
      await card.getByRole("button", { name: /^Équiper / }).click(); await settle();
      const equipped = await state();
      assert.equal(equipped.appearance.producedArsenalSelections[family], id);
      assert.deepEqual(equipped.loadout.weaponIds, ["wristblades", family]);
      assert.equal(await card.getByRole("button", { name: /^Équiper / }).isDisabled(), true);
      await loaded('[data-lot16-rig] img[src="/assets/produced-arsenal/' + id + '.png"]');
      if (id.startsWith("bad-blood-") || id === "yautja-bow-phg" || id === "handheld-plasma-caster-phg") await capture(id + "-right");
      await page.locator("[data-lot16-facing]").click(); await settle();
      assert.equal((await state()).facing, -1);
      await loaded('[data-lot16-rig] img[src="/assets/produced-arsenal/' + id + '.png"]');
      if (id.startsWith("bad-blood-") || id === "yautja-bow-phg" || id === "handheld-plasma-caster-phg") await capture(id + "-left");
      await page.reload(); await settle();
      assert.equal((await state()).appearance.producedArsenalSelections[family], id);
      assert.deepEqual((await state()).appearance.piecesV146, equipped.appearance.piecesV146);
    });
  }
  await scenario("PHG Net Gun equips as gear, preserves the weapons and survives reload in both facings", async () => {
    await reset(); const before = await state();
    const card = await equipCard("net-gun-phg", "Net Gun", "netgun");
    const equipped = await state();
    assert.equal(equipped.appearance.producedArsenalSelections.netgun, "net-gun-phg");
    assert.equal(equipped.loadout.gearIds.filter(id => id === "netgun").length, 1);
    assert.deepEqual(equipped.loadout.weaponIds, before.loadout.weaponIds);
    assert.deepEqual(equipped.inventory, before.inventory);
    assert.equal(await card.getByRole("button", { name: /^Équiper / }).isDisabled(), true);
    const image = '[data-lot16-rig] img[src="/assets/produced-arsenal/net-gun-phg.png"]';
    await loaded(image); await frameReady();
    if (!discovery) assertContained(await frameSnapshot(), "Net Gun right");
    await capture("net-gun-phg-right");
    await page.locator("[data-lot16-facing]").click(); await settle();
    assert.equal((await state()).facing, -1);
    await loaded(image); await frameReady();
    if (!discovery) assertContained(await frameSnapshot(), "Net Gun left");
    await capture("net-gun-phg-left");
    await page.reload(); await settle();
    assert.equal((await state()).appearance.producedArsenalSelections.netgun, "net-gun-phg");
    assert.deepEqual((await state()).loadout, equipped.loadout);
    assert.deepEqual((await state()).appearance.piecesV146, equipped.appearance.piecesV146);
  });
  await scenario("The produced PHG bow keeps its nocked arrow when aiming in both facings and at both pitches", async () => {
    await reset(); await equipCard("yautja-bow-phg", "Yautja", "yautja-bow");
    const before = await state();
    const bow = '[data-lot16-rig] img[data-rig-slot="produced-weapon-yautja-bow"]';
    const arrow = '[data-lot16-rig] img[data-rig-slot="weapon-arrow"]';
    await loaded(bow);
    assert.equal(await page.locator(arrow).count(), 0, "no nocked arrow in the idle preview");
    await page.locator("[data-lot16-aiming]").check();
    for (const facing of [1, -1]) {
      if ((await state()).facing !== facing) await page.locator("[data-lot16-facing]").click();
      for (const pitch of [-0.45, 0.45]) {
        await page.locator("[data-lot16-aim-pitch]").selectOption(String(pitch));
        await loaded(bow); await loaded(arrow); await frameReady();
        assert.equal(await page.locator(arrow).count(), 1, "exactly one existing arrow sprite");
        const snapshot = await frameSnapshot();
        if (!discovery) assertContained(snapshot, `Native bow and arrow facing=${facing} pitch=${pitch}`);
        const matrices = await page.locator('[data-lot16-rig] img[data-rig-slot="produced-weapon-yautja-bow"], [data-lot16-rig] img[data-rig-slot="weapon-arrow"]')
          .evaluateAll(images => images.map(image => ({ slot: image.getAttribute("data-rig-slot"),
            src: image.getAttribute("src"), transform: getComputedStyle(image).transform })));
        const nocking = discovery ? null : await page.locator("[data-lot16-rig]").evaluate(rig => {
          // Project native-image landmarks through the actual CSS placement,
          // bone, aim and contain camera. Temporary zero-size markers have no
          // visual output and do not alter any source image or rig state.
          function landmark(slot, x, y) {
            const image = rig.querySelector(`img[data-rig-slot="${slot}"]`);
            if (!image?.naturalWidth) throw new Error("Missing landmark image " + slot);
            const style = getComputedStyle(image);
            const proxy = document.createElement("span");
            Object.assign(proxy.style, { position: "absolute", left: style.left, top: style.top,
              width: style.width, height: style.height, transform: style.transform,
              transformOrigin: style.transformOrigin, pointerEvents: "none" });
            const marker = document.createElement("span");
            Object.assign(marker.style, { position: "absolute", width: "0", height: "0",
              left: `${x / image.naturalWidth * 100}%`, top: `${y / image.naturalHeight * 100}%` });
            proxy.append(marker); image.parentElement.append(proxy);
            const rect = marker.getBoundingClientRect();
            const point = { x: rect.x, y: rect.y };
            proxy.remove(); return point;
          }
          const arrowNock = landmark("weapon-arrow", 124, 229);
          const bowString = landmark("produced-weapon-yautja-bow", 368, 775);
          return { arrowNock, bowString, distanceCssPixels: Math.hypot(
            arrowNock.x - bowString.x, arrowNock.y - bowString.y), toleranceCssPixels: 0.25,
            calibration: "Visual static landmarks; not canonical measurements or animated string draw" };
        });
        if (nocking) assert.ok(nocking.distanceCssPixels <= nocking.toleranceCssPixels,
          "Arrow nock meets the calibrated static bowstring " + JSON.stringify(nocking));
        bowNockingProof.push({ facing, pitch, worldAimAngle: facing === 1 ? pitch : Math.PI - pitch,
          arrowCount: 1, matrices, nocking, ...snapshot, status: discovery ? "DISCOVERY_ONLY" : "PASS" });
        if (!discovery && pitch === -0.45) await page.locator("[data-lot16-rig]")
          .screenshot({ path: resolve(out, `bow-nocked-${facing === 1 ? "right" : "left"}.png`) });
      }
    }
    await page.locator("[data-lot16-aiming]").uncheck(); await settle();
    assert.equal(await page.locator(arrow).count(), 0);
    assert.deepEqual((await state()).appearance, before.appearance);
    assert.deepEqual((await state()).loadout, before.loadout);
    assert.deepEqual((await state()).inventory, before.inventory);
  });
  await scenario("Equipment framing contains whole native images across widths, viewports and facings", async () => {
    for (const [id, query, family] of [
      ["bad-blood-deluxe-sword-neca", "Bad Blood", "sword"],
      ["bad-blood-ultimate-spear-neca", "Bad Blood", "polearm"],
      ["net-gun-phg", "Net Gun", "netgun"],
      ["yautja-bow-phg", "Yautja", "yautja-bow"],
      ["handheld-plasma-caster-phg", "Plasma Caster", "energy-rifle"],
    ]) {
      await page.setViewportSize({ width: 1440, height: 1100 });
      await reset(); await equipCard(id, query, family);
      await loaded('[data-lot16-rig] img[src="/assets/produced-arsenal/' + id + '.png"]');
      for (const viewportWidth of [1440, 390]) {
        await page.setViewportSize({ width: viewportWidth, height: 1100 });
        for (const frameWidth of ["220", "300", "auto"]) {
          await page.locator("[data-lot16-frame-width]").selectOption(frameWidth);
          for (const facing of [1, -1]) {
            if ((await state()).facing !== facing) await page.locator("[data-lot16-facing]").click();
            await frameReady(); const snapshot = await frameSnapshot();
            if (!discovery) assertContained(snapshot, `${id} viewport=${viewportWidth} frame=${frameWidth} facing=${facing}`);
            framingProof.push({ model: id, viewportWidth, frameWidth, facing, ...snapshot,
              status: discovery ? "DISCOVERY_ONLY" : "PASS" });
            if (!discovery && id === "bad-blood-ultimate-spear-neca" && viewportWidth === 1440 && frameWidth === "220" && facing === -1) {
              await page.locator("[data-lot16-rig]").screenshot({ path: resolve(out, "framing-spear-220-left.png") });
            }
            if (!discovery && id === "net-gun-phg" && viewportWidth === 390 && frameWidth === "auto" && facing === 1) {
              await page.locator("[data-lot16-rig]").screenshot({ path: resolve(out, "framing-netgun-mobile.png") });
            }
          }
        }
      }
    }
    await page.setViewportSize({ width: 1440, height: 1100 });
  });
  await scenario("Default actor placement stays unchanged while the explicit preview camera removes clipping", async () => {
    await reset(); await equipCard("bad-blood-ultimate-spear-neca", "Bad Blood", "polearm");
    await loaded('[data-lot16-rig] img[src="/assets/produced-arsenal/bad-blood-ultimate-spear-neca.png"]');
    await page.locator("[data-lot16-frame-width]").selectOption("300");
    const before = await state();
    await page.locator("[data-lot16-framing]").selectOption("none"); await settle();
    const actor = await frameSnapshot();
    assert.equal(actor.mode, "none");
    assert.equal(await page.locator("[data-lot16-frame] [data-hunter-rig-camera]").count(), 0);
    assert.ok(actor.images.some(item => item.x < actor.frame.x - 1 || item.right > actor.frame.right + 1),
      "The existing actor placement reproduces the observed long-weapon clipping in an inspection frame");
    await page.locator("[data-lot16-framing]").selectOption("contain"); await frameReady();
    const preview = await frameSnapshot();
    if (!discovery) assertContained(preview, "Explicit preview camera");
    assert.deepEqual((await state()).appearance, before.appearance);
    assert.deepEqual((await state()).loadout, before.loadout);
    framingProof.push({ case: "actor-default-versus-preview", actor, preview,
      defaultActorRepositioned: false, appearanceOrLoadoutChanged: false });
    await page.locator("[data-lot16-comparison-toggle]").click();
    await page.locator('[data-lot16-comparison-frame="contain"] [data-rig-frame-ready="true"]').waitFor({ state: "attached" });
    await settle();
    if (!discovery) await page.locator("[data-lot16-comparison]").screenshot({ path: resolve(out, "preview-framing-comparison.png") });
  });
  await captureNativeBoard();
  assert.deepEqual(errors, [], "browser exceptions");
  if (!discovery) assert.deepEqual([...missing], [], "required fixture assets must all be present");
} catch (error) {
  failure = error;
  if (page && !discovery) await page.screenshot({ path: resolve(out, "failure.png"), fullPage: true }).catch(() => {});
} finally {
  const report = {
    date: "2026-12-05", scope: "Production React components, native image compositing, real campaign writer and reload; not a full campaign, production build or FPS measurement",
    browser: version, viewport: { width: 1440, height: 1100, deviceScaleFactor: 1 },
    discovery, status: failure ? "FAIL" : "PASS", results, errors, casterColorProof, framingProof, bowNockingProof,
    missingAssets: [...missing].sort(), servedAssets: [...served].sort(),
    failure: failure ? String(failure) : null,
  };
  writeFileSync(resolve(out, discovery ? "asset-discovery.json" : "verification.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, browser: version, scenarios: results.length, missingAssetCount: report.missingAssets.length, errors, failure: report.failure }));
  await browser?.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
if (failure) process.exitCode = 1;
