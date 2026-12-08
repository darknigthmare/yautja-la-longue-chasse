/** Interaction proof for the production workshop, using the existing isolated
 * campaign fixture. Missing local art is reported separately, never certified.
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, process.env.WORKSHOP_V249_REPORT_DIR ?? "production/freeroam-modular-presence-20261208/workshop");
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/customisation-arsenal-lot16.fixture.tsx"],
  bundle: true, write: false, jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/workshop-v249-fixture.js", logLevel: "silent",
  plugins: [{ name: "distinct-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const publicRoot = resolve(root, "public");
const missing = new Set(), errors = [], results = [];
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Atelier V249 — contrôle</title><link rel="stylesheet" href="/fixture.css"><style>body{padding:24px;background:#101816;color:#edf0e8;font:16px Arial}button,input,select{font:inherit}button{padding:6px;color:inherit;background:#25342e;border:1px solid #79917f}a{color:#d6bd82}.fixture-columns{display:grid;grid-template-columns:1fr 320px;gap:24px}aside{min-width:0}output[hidden]{display:none}@media(max-width:800px){.fixture-columns{display:block}body{padding:10px}}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const server = createServer((request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
  const staticResponse = pathname === "/" ? ["text/html", html] : pathname === "/fixture.js" ? ["text/javascript", js.contents]
    : pathname === "/fixture.css" ? ["text/css", css?.contents ?? ""] : null;
  if (staticResponse) { response.writeHead(200, { "Content-Type": staticResponse[0] + "; charset=utf-8" }); response.end(staticResponse[1]); return; }
  if (pathname === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const path = resolve(publicRoot, "." + decodeURIComponent(pathname));
  if (path.startsWith(publicRoot + sep) && existsSync(path)) {
    response.writeHead(200, { "Content-Type": ({ ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg" })[extname(path)] ?? "application/octet-stream" });
    response.end(readFileSync(path));
  } else { missing.add(pathname); response.writeHead(404); response.end(); }
});
let browser, page, failure;
try {
  await new Promise((done, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", done); });
  browser = await chromium.launch({ executablePath: process.env.WORKSHOP_V249_CHROMIUM ?? "/usr/bin/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  page.on("pageerror", error => errors.push(String(error)));
  page.setDefaultTimeout(20000);
  const state = async () => JSON.parse(await page.locator("[data-lot16-state]").textContent());
  const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const tab = async name => { await page.getByRole("tab", { name, exact: true }).click(); await settle(); };
  const confirm = async () => { await page.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click(); await settle(); };
  await page.goto(`http://127.0.0.1:${server.address().port}/?reset=1`);
  await page.waitForSelector("[data-anatomy-profile]");
  const before = await state();
  await page.locator("[data-anatomy-profile]").selectOption("assassin-upgrade-screen");
  await page.locator("[data-anatomy-build]").selectOption("colossal");
  await settle();
  assert.equal((await state()).preview.morphologyProfileIdV185, "assassin-upgrade-screen");
  assert.notEqual((await state()).appearance.morphologyProfileIdV185, "assassin-upgrade-screen");
  await confirm();
  await page.reload();
  await page.waitForSelector("[data-anatomy-profile]");
  assert.equal((await state()).appearance.morphologyProfileIdV185, "assassin-upgrade-screen");
  assert.equal((await state()).appearance.bodyBuildIdV180, "colossal");
  results.push("named morphology and compatible body build persist after reload");

  await page.locator("[data-anatomy-profile]").selectOption("city-hunter-screen");
  await settle();
  assert.equal((await state()).preview.bodyBuildIdV180, undefined);
  await page.getByRole("button", { name: "Annuler", exact: true }).click(); await settle();
  assert.equal((await state()).preview.morphologyProfileIdV185, "assassin-upgrade-screen");
  results.push("incompatible build clears on draft and cancel restores saved identity");

  await tab("Équipements composés");
  await page.getByRole("button", { name: "Sac", exact: true }).click();
  await page.locator("[data-assembly-backpack-model]").selectOption("field-pack");
  await page.locator('[data-assembly-backpack-compartment="main"]').first().selectOption("medicomp");
  await page.locator('[data-assembly-backpack-compartment="main"]').nth(1).selectOption("tool");
  await page.getByRole("button", { name: "Ceinture", exact: true }).click();
  await page.locator('[data-assembly-belt-mount="hip-left"][data-assembly-belt-index="0"]').selectOption("medicomp");
  await page.locator('[data-assembly-belt-mount="hip-left"][data-assembly-belt-index="1"]').selectOption("pouch");
  await page.locator('[data-assembly-belt-mount="hip-left"][data-assembly-belt-index="0"]').selectOption("knife");
  await confirm();
  await page.reload(); await page.waitForSelector("[data-anatomy-profile]");
  const savedAssemblies = (await state()).appearance.assembliesV188;
  assert.deepEqual(savedAssemblies.backpack.contents.main.map(item => item.kind), ["medicomp", "tool"]);
  assert.deepEqual(savedAssemblies.belt.items.filter(item => item.mount === "hip-left").map(item => item.kind), ["knife", "pouch"]);
  assert.deepEqual((await state()).inventory, before.inventory); assert.deepEqual((await state()).loadout, before.loadout);
  results.push("backpack compartments and two belt objects round-trip without inventory changes");

  await tab("Visage, dos et prothèses");
  assert.equal(await page.locator("[data-anatomy-cyber]").count(), 6);
  await page.locator('[data-anatomy-cyber="leftArm"]').selectOption("bionic-hunter");
  await confirm();
  assert.equal((await state()).appearance.cyberneticsV180.leftArm, "bionic-hunter");
  results.push("six independent reconstruction selections are reachable and persisted");

  await tab("Variantes modulaires");
  assert.ok(await page.locator("[data-user-variant-select] option").count() > 40);
  results.push("existing modular collection is reachable from the shared workshop draft");
  await tab("Catalogue des pièces");
  await page.getByText("Couverture de toutes les catégories", { exact: true }).click();
  assert.equal(await page.locator("[data-workshop-coverage-slot]").count(), 34);
  await page.locator("[data-workshop-catalogue-v249]").screenshot({ path: resolve(out, "catalogue-controls.png") });
  results.push("all 34 official source categories and truthful readiness counts are reachable");
  await tab("Corps et tête");
  for (const [profile, variant] of [
    ["spiked-tail-kenner", "observations-spiked-tail"],
    ["hornhead-life-and-death", "observations-hornhead"],
    ["bone-crown-user-reference", "observations-bone-crown"],
  ]) {
    await page.locator("[data-anatomy-profile]").selectOption(profile);
    await settle();
    const draft = (await state()).preview;
    assert.equal(draft.userVariant.variantId, variant);
    assert.equal(await page.locator("[data-anatomy-morph]").inputValue(), "__modular-current");
    assert.ok(await page.locator("[data-anatomy-mask]").isDisabled());
    await page.locator("[data-anatomy-profile-details]").evaluate(element => { element.open = true; });
    assert.ok(await page.locator("[data-active-morphology-body-v250]").isVisible());
    await confirm();
    await page.reload();
    await page.waitForSelector("[data-anatomy-profile]");
    assert.equal((await state()).appearance.userVariant.variantId, variant);
    assert.deepEqual((await state()).inventory, before.inventory);
    assert.deepEqual((await state()).loadout, before.loadout);
    results.push(profile + " selects its own modular body and persists without granting equipment");
  }
  await page.locator("[data-anatomy-morph]").selectOption("classic");
  await settle();
  assert.equal((await state()).preview.userVariant, undefined);
  assert.equal((await state()).preview.morphologyProfileIdV185, undefined);
  assert.ok(await page.locator("[data-anatomy-mask]").isEnabled());
  await page.getByRole("button", { name: "Annuler", exact: true }).click(); await settle();
  assert.equal((await state()).preview.userVariant.variantId, "observations-bone-crown");
  results.push("native-body choice replaces modular anatomy and cancel restores the saved body");
  assert.deepEqual(errors, []);
  assert.deepEqual([...missing], [], "All assets requested by the verified workshop flow must exist");
} catch (error) {
  failure = String(error);
  if (page) {
    await page.screenshot({ path: resolve(out, "failure.png"), fullPage: true }).catch(() => {});
    writeFileSync(resolve(out, "failure-body.txt"), await page.locator("body").innerText().catch(() => "unavailable"));
  }
  throw error;
}
finally {
  writeFileSync(resolve(out, "interaction-report.json"), JSON.stringify({ status: failure ? "FAIL" : "PASS", results,
    failure, errors, missingLocalAssets: [...missing].sort(),
    scope: "Production component interactions and campaign persistence in an isolated fixture; no artistic or in-game animation certification.",
  }, null, 2) + "\n");
  await browser?.close(); await new Promise(done => server.close(done));
  console.log(JSON.stringify({ status: failure ? "FAIL" : "PASS", scenarios: results.length, missingLocalAssets: missing.size }));
}
