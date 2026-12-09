/** Actual component interactions and campaign persistence in a local browser fixture. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, process.env.LOT13_BROWSER_REPORT_DIR || "production/customisation-lot13/browser");
const discovery = process.argv.includes("--discover-assets");
mkdirSync(out, { recursive: true });
const bundle = await build({
  absWorkingDir: root, entryPoints: ["tests/browser/customisation-arsenal-lot13.fixture.tsx"],
  bundle: true, write: false, jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/lot13-browser-bundle/fixture.js", logLevel: "silent",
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
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LOT13 component QA</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:24px;background:#0b1412;color:#edf6ee;font:16px Arial,sans-serif}button,input,select{font:inherit}button{padding:10px 14px;margin:3px;border:1px solid #6d8070;border-radius:5px;background:#24372c;color:#edf6ee;cursor:pointer}button:disabled{opacity:.55}button[aria-pressed=true]{border-color:#d6b971}a{color:#c3dfab}.fixture-header{border-bottom:1px solid #53634f;padding-bottom:15px}.fixture-columns{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(330px,1fr);gap:24px}aside{min-width:0}aside>section{margin-top:20px;padding:12px;border:1px solid #53634f;background:#132019}aside h2{font-size:18px}aside [data-lot13-rig]{overflow:visible}@media(max-width:800px){body{padding:12px}.fixture-columns{display:block}}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const missing = new Set();
const served = new Set();
const types = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const publicRoot = resolve(root, "public");
const server = createServer((request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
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
let browser;
let failure;
let version;
let page;
let base;
const state = async () => JSON.parse(await page.locator("[data-lot13-state]").textContent());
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
async function screen(id) { await page.locator('[data-lot13-screen="' + id + '"]').click(); await settle(); }
async function commitForge() {
  await page.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click();
  await settle();
  assert.equal(await page.locator("[data-lot13-write]").textContent(), "Campagne de contrôle enregistrée");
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
try {
  await new Promise((resolveListen, reject) => {
    server.once("error", reject); server.listen(0, "127.0.0.1", resolveListen);
  });
  base = "http://127.0.0.1:" + server.address().port + "/";
  const provider = process.env.LOT13_BROWSER_PROVIDER
    ? createRequire(import.meta.url)(process.env.LOT13_BROWSER_PROVIDER) : null;
  browser = await chromium.launch(provider
    ? { executablePath: await provider.executablePath(), args: provider.args, headless: true }
    : process.env.LOT13_CHROMIUM_PATH
      ? { executablePath: process.env.LOT13_CHROMIUM_PATH, headless: true }
      : { headless: true });
  version = browser.version();
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(10000);
  page.on("pageerror", error => errors.push(error.message));

  await scenario("Forge clears Greyback from a Super draft before committing", async () => {
    await reset();
    const before = await state();
    assert.equal(before.preview.morphologyProfileIdV185, "elder-greyback-screen");
    await loaded('[data-lot13-study] img[data-produced-body-asset]');
    await page.locator("[data-anatomy-morph]").selectOption("super"); await settle();
    const after = await state();
    assert.equal(after.preview.bodyMorphId, "super");
    assert.equal(after.preview.morphologyProfileIdV185, undefined);
    assert.equal(after.appearance.morphologyProfileIdV185, "elder-greyback-screen", "draft remains uncommitted");
    assert.deepEqual(after.preview.piecesV146, before.preview.piecesV146);
    assert.deepEqual(after.preview.producedArsenalSelections, before.preview.producedArsenalSelections);
    assert.equal(await page.locator('[data-lot13-study] img[src*="greyback"]').count(), 0);
    await commitForge(); await page.reload(); await settle();
    assert.equal((await state()).appearance.bodyMorphId, "super");
    assert.equal((await state()).appearance.morphologyProfileIdV185, undefined);
    await capture("anatomy-super");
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
  await scenario("Alpha is selected in the real lineage drawer, displayed and persisted", async () => {
    await reset(); await screen("look");
    await page.getByRole("tab", { name: /Lignée/ }).click();
    await page.getByLabel("Morphologie ou personnage de référence", { exact: true }).selectOption("alpha-neca-founder");
    await settle();
    assert.equal((await state()).appearance.morphologyProfileIdV185, "alpha-neca-founder");
    await loaded('[data-lot13-study] img[src="/assets/produced-bodies/classic-balanced-alpha-equipped-front-lot13.png"]');
    await capture("alpha-equipped-study");
    await page.reload(); await settle();
    assert.equal((await state()).appearance.morphologyProfileIdV185, "alpha-neca-founder");
  });
  await scenario("Alpha cannot leak into a different build or the Jungle profile", async () => {
    await screen("look");
    await page.getByLabel("Archétype de corpulence", { exact: true }).selectOption("powerful"); await settle();
    assert.equal(await page.locator("[data-lot13-study] [data-produced-body-empty]").count(), 1);
    await page.getByLabel("Archétype de corpulence", { exact: true }).selectOption("balanced");
    await page.getByRole("tab", { name: /Lignée/ }).click();
    await page.getByLabel("Morphologie ou personnage de référence", { exact: true }).selectOption("classic-jungle-screen");
    await settle();
    assert.equal(await page.locator("[data-lot13-study] [data-produced-body-empty]").count(), 1);
    assert.equal(await page.locator('[data-lot13-study] img[src*="alpha"]').count(), 0);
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
  for (const [id, query] of [["viking-battle-axe-phg", "Viking"], ["valkyrie-norse-hammer-phg", "Valkyrie"]]) {
    await scenario(id + " equips through the real arsenal and survives reload", async () => {
      await reset(); await screen("arsenal");
      await page.getByLabel(/^Famille/).selectOption("heavy-melee");
      await page.getByLabel("Rechercher un modèle", { exact: true }).fill(query);
      const card = page.locator('[data-produced-arsenal="' + id + '"]');
      await card.getByRole("button", { name: /^Équiper / }).click(); await settle();
      const equipped = await state();
      assert.equal(equipped.appearance.producedArsenalSelections["heavy-melee"], id);
      assert.deepEqual(equipped.loadout.weaponIds, ["wristblades", "heavy-melee"]);
      assert.equal(await card.getByRole("button", { name: /^Équiper / }).isDisabled(), true);
      await loaded('[data-lot13-rig] img[src="/assets/produced-arsenal/' + id + '.png"]');
      await capture(id + "-right");
      await page.locator("[data-lot13-facing]").click(); await settle();
      assert.equal((await state()).facing, -1);
      await loaded('[data-lot13-rig] img[src="/assets/produced-arsenal/' + id + '.png"]');
      await capture(id + "-left");
      await page.reload(); await settle();
      assert.equal((await state()).appearance.producedArsenalSelections["heavy-melee"], id);
      assert.deepEqual((await state()).appearance.piecesV146, equipped.appearance.piecesV146);
    });
  }
  assert.deepEqual(errors, [], "browser exceptions");
  if (!discovery) assert.deepEqual([...missing], [], "required fixture assets must all be present");
} catch (error) {
  failure = error;
  if (page && !discovery) await page.screenshot({ path: resolve(out, "failure.png"), fullPage: true }).catch(() => {});
} finally {
  const report = {
    date: "2026-12-05", scope: "Production React components, native image compositing, real campaign writer and reload; not a full campaign, production build or FPS measurement",
    browser: version, viewport: { width: 1440, height: 1100, deviceScaleFactor: 1 },
    discovery, status: failure ? "FAIL" : "PASS", results, errors,
    missingAssets: [...missing].sort(), servedAssets: [...served].sort(),
    failure: failure ? String(failure) : null,
  };
  writeFileSync(resolve(out, discovery ? "asset-discovery.json" : "verification.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, browser: version, scenarios: results.length, missingAssetCount: report.missingAssets.length, errors, failure: report.failure }));
  await browser?.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
if (failure) process.exitCode = 1;
