import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import sharp from "sharp";

const root = process.cwd();
const out = resolve(root, process.env.WORKSHOP_V264_REPORT_DIR ?? "production/reserve-anatomie-etabli-20261211/workshop");
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/hunter-workshop-v264.fixture.tsx"],
  bundle: true, write: false, platform: "browser", target: "es2022", jsx: "automatic", outfile: "/tmp/workshop-v264-fixture.js",
  alias: { react: resolve(root, "node_modules/react"), "react-dom": resolve(root, "node_modules/react-dom") },
  external: ["/game/*", "/assets/*"], logLevel: "silent", plugins: [{ name: "case-sensitive-biomask", setup(b) {
    b.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
      args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")) }));
  } }] });
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const publicRoot = resolve(root, "public");
const missing = new Set(), errors = [], checks = [];
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#080e0e;color:#eee;font:16px Arial}main{max-width:1180px;margin:auto;padding:16px}*{box-sizing:border-box}button,input,select{font:inherit}output[hidden]{display:none}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const server = createServer((request, response) => {
  const path = new URL(request.url ?? "/", "http://localhost").pathname;
  const known = path === "/" ? ["text/html", html] : path === "/fixture.js" ? ["text/javascript", js.contents]
    : path === "/fixture.css" ? ["text/css", css?.contents ?? ""] : null;
  if (known) { response.writeHead(200, { "Content-Type": known[0] }); response.end(known[1]); return; }
  if (path === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const file = resolve(publicRoot, "." + decodeURIComponent(path));
  if (file.startsWith(publicRoot + sep) && existsSync(file)) {
    response.writeHead(200, { "Content-Type": ({ ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg" })[extname(file)] ?? "application/octet-stream" });
    response.end(readFileSync(file));
  } else { missing.add(path); response.writeHead(404); response.end(); }
});
let browser, failure;
const pixelsChanged = async (before, after) => {
  const a = await sharp(before).ensureAlpha().raw().toBuffer();
  const b = await sharp(after).ensureAlpha().raw().toBuffer();
  assert.equal(a.length, b.length);
  let changed = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) changed++;
  return changed;
};
try {
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1200 } });
  page.on("pageerror", error => errors.push(String(error)));
  page.setDefaultTimeout(15000);
  const state = async () => JSON.parse(await page.locator("[data-workshop-state]").textContent());
  const inspection = page.locator('[data-workshop-inspection-v264]');
  const settle = async () => { await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))); };
  const tab = async name => { await page.getByRole("tab", { name, exact: false }).click(); await settle(); };
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.getByLabel("Famille anatomique", { exact: true }).waitFor();
  const initial = await state();
  for (const [id, variant] of [["hornhead", "observations-hornhead"], ["spiked", "observations-spiked-tail"], ["upgraded", "observations-upgraded"]]) {
    await tab("Corps"); await page.getByLabel("Famille anatomique", { exact: true }).selectOption(id); await settle();
    assert.equal((await state()).appearance.userVariant.variantId, variant);
    assert.ok(await page.locator("[data-workshop-inspection-v264] canvas, [data-workshop-inspection-v264] img").count() > 0);
    await page.reload(); await page.getByLabel("Famille anatomique", { exact: true }).waitFor();
    assert.equal((await state()).appearance.userVariant.variantId, variant);
    await inspection.getByRole("button", { name: "Dos", exact: true }).click(); await settle();
    await page.waitForFunction(() => { const image = document.querySelector('[data-workshop-view="rear"] > img'); return image?.complete && image.naturalWidth > 0; });
    await page.locator('[data-workshop-inspection-v264]').screenshot({ path: resolve(out, `workshop-${id}-rear.png`) });
    await page.getByRole("button", { name: "Côté droit", exact: true }).click(); await settle();
    await page.locator('[data-workshop-inspection-v264] [data-hunter-face-surface][data-ready="true"]').waitFor();
    await page.locator('[data-workshop-inspection-v264]').screenshot({ path: resolve(out, `workshop-${id}-body.png`) });
    checks.push(`${id}: direct family selects real kit and survives reload`);
    checks.push(`${id}: matching reconstructed rear view is actually decoded`);
  }
  await tab("Variantes");
  await page.locator('[data-user-part-slot="mask"]').selectOption("observations-hornhead-mask"); await settle();
  assert.equal((await state()).appearance.userVariant.partOverrides.mask, "observations-hornhead-mask");
  await page.getByLabel("Biomask porté dans l’aperçu", { exact: true }).check();
  await page.getByRole("button", { name: "Visage et raccord", exact: true }).click(); await settle();
  await page.locator('[data-workshop-inspection-v264] [data-rig-slot="user-variant-mask"]').first().waitFor();
  await page.locator('[data-workshop-inspection-v264]').screenshot({ path: resolve(out, "workshop-upgraded-borrowed-mask.png") });
  await page.reload(); await page.getByLabel("Famille anatomique", { exact: true }).waitFor();
  assert.equal((await state()).appearance.userVariant.partOverrides.mask, "observations-hornhead-mask");
  checks.push("Upgraded keeps its anatomy and its borrowed Hornhead mask through reload");
  await tab("Dreads");
  await page.locator('[data-workshop-hair="ref01-comic-blue-dreads-dreads"]').click(); await settle();
  await page.getByLabel("Teinte des dreadlocks", { exact: true }).selectOption("copper");
  await page.getByLabel("Parure des mèches", { exact: true }).selectOption("bone-bands"); await settle();
  await page.locator('[data-workshop-inspection-v264] [data-user-painted-surface-v251="ready"][data-rig-slot="user-variant-dreads"]').waitFor();
  assert.equal((await state()).appearance.userVariant.partOverrides.dreads, "ref01-comic-blue-dreads-dreads");
  assert.ok(await page.locator('[data-workshop-inspection-v264] [data-dread-adornment-v264="bone-bands"]').count() > 0);
  await page.locator('[data-workshop-inspection-v264]').screenshot({ path: resolve(out, "workshop-modular-hair.png") });
  checks.push("independent modular hair, copper tint and bone ornaments are rendered together");
  await tab("Corps");
  for (const id of ["classic", "super", "feral", "huntress", "young", "elder"]) {
    await page.getByLabel("Famille anatomique", { exact: true }).selectOption(id); await settle();
    await inspection.getByRole("button", { name: "Dos", exact: true }).click(); await settle();
    await page.waitForFunction(() => { const image = document.querySelector('[data-workshop-view="rear"] > img'); return image?.complete && image.naturalWidth > 0; });
    assert.ok((await page.locator('[data-workshop-view="rear"] > img').getAttribute("src")).includes(`${id}-balanced-workshop-rear-v264.png`));
  }
  checks.push("all six native families have independently loaded reconstructed rear views");
  await page.getByLabel("Famille anatomique", { exact: true }).selectOption("classic"); await settle();
  await page.getByLabel("Corpulence", { exact: true }).selectOption("powerful"); await settle();
  assert.ok(await page.getByText(/Référence arrière du gabarit équilibré/).count() > 0);
  checks.push("a non-balanced build is explicitly labelled as a balanced rear reference");
  await page.getByRole("button", { name: "Côté droit", exact: true }).click(); await settle();
  await tab("Dreads");
  for (const style of ["thick", "thin", "swept", "crest"]) {
    await page.getByLabel("Coiffure", { exact: true }).selectOption(style); await settle();
    assert.equal((await state()).appearance.dreadStyleId, style);
  }
  checks.push("four additional strand arrangements are selectable through the real drawer");
  await page.getByLabel("Parure des mèches", { exact: true }).selectOption("bronze-rings"); await settle();
  assert.ok(await page.locator('[data-dread-adornment-v264="bronze-rings"]').count() > 0);
  checks.push("independent ornament images are mounted on the actual dread layers");
  await tab("Peau");
  await page.getByLabel("Pigmentation de base", { exact: true }).selectOption("jade-mottle"); await settle();
  assert.equal((await state()).appearance.skinId, "jade-mottle");
  assert.equal(await page.getByRole("group", { name: "Pigmentations de base", exact: true }).getByRole("button").count(), 16);
  checks.push("sixteen base pigments exposed and jade choice committed");
  await tab("Visage");
  await page.getByRole("button", { name: "Visage et raccord", exact: true }).click(); await settle();
  const stage = page.locator('[data-workshop-view="right"]');
  await stage.locator('[data-hunter-face-surface][data-ready="true"]').waitFor();
  await page.getByLabel("Forme des crocs", { exact: true }).selectOption("natural"); await settle();
  const natural = await stage.screenshot();
  await page.getByLabel("Forme des crocs", { exact: true }).selectOption("long"); await settle();
  const long = await stage.screenshot();
  const changed = await pixelsChanged(natural, long);
  assert.ok(changed > 10, `Expected visible tusk change, received ${changed} changed pixels`);
  checks.push(`tusk selection changes ${changed} rendered pixels`);
  await page.getByRole("button", { name: "Rugir", exact: true }).click();
  await page.waitForTimeout(400);
  const roar = await stage.screenshot();
  assert.ok(await pixelsChanged(long, roar) > 10);
  checks.push("interactive roar changes the facial raster without changing the save");
  await page.waitForTimeout(1900);
  await page.getByLabel("Anatomie crânienne", { exact: true }).selectOption("legacy-clan"); await settle();
  for (const label of ["Mandibules", "Forme des crocs", "Yeux et cicatrices"])
    assert.ok(await page.getByLabel(label, { exact: true }).isDisabled(), `${label} has no renderer on the historical head`);
  for (const name of ["Observer", "Cliqueter", "Rugir"])
    assert.ok(await inspection.getByRole("button", { name, exact: true }).isDisabled());
  assert.equal((await state()).appearance.headStyleId, "legacy-clan");
  assert.equal((await state()).appearance.faceTusksIdV264, "long", "unavailable controls preserve their saved choice");
  await page.getByLabel("Anatomie crânienne", { exact: true }).selectOption("reference"); await settle();
  for (const label of ["Mandibules", "Forme des crocs", "Yeux et cicatrices"])
    assert.ok(await page.getByLabel(label, { exact: true }).isEnabled());
  for (const name of ["Observer", "Cliqueter", "Rugir"])
    assert.ok(await inspection.getByRole("button", { name, exact: true }).isEnabled());
  await stage.locator('[data-hunter-face-surface][data-ready="true"]').waitFor();
  assert.equal((await state()).appearance.faceTusksIdV264, "long");
  checks.push("historical static head disables facial controls; reference head restores them without losing saved choices");
  await page.screenshot({ path: resolve(out, "workshop-desktop.png"), fullPage: true });
  await inspection.getByRole("button", { name: "Dos", exact: true }).click(); await settle();
  await page.screenshot({ path: resolve(out, "workshop-rear.png"), fullPage: true });
  assert.deepEqual((await state()).loadout, initial.loadout);
  checks.push("view and expression tools preserve the equipped loadout");
  await page.setViewportSize({ width: 390, height: 844 }); await settle();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.screenshot({ path: resolve(out, "workshop-mobile.png"), fullPage: true });
  checks.push("mobile 390px has no horizontal overflow");
  assert.deepEqual(errors, []);
} catch (error) { failure = error; }
finally {
  await browser?.close(); await new Promise(done => server.close(done));
  writeFileSync(resolve(out, "report.json"), JSON.stringify({ status: failure ? "failed" : "passed", checks,
    errors, missingAssets: [...missing], failure: failure ? String(failure.stack ?? failure) : null,
    scope: "Real HunterLookBasics in an isolated browser save fixture; not the full GameClient campaign." }, null, 2) + "\n");
}
if (failure) throw failure;
console.log(JSON.stringify({ checks: checks.length, errors: errors.length, missingAssets: missing.size, report: out }));
