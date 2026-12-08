/** Actual workshop draft, native masks, modular skin motifs and durable saves. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "production/freeroam-modular-presence-20261208/official-native-parts-v251");
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/customisation-arsenal-lot16.fixture.tsx"],
  bundle: true, write: false, jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/official-native-parts-v251-fixture.js", logLevel: "silent",
  plugins: [{ name: "distinct-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const publicRoot = resolve(root, "public"), missing = new Set(), errors = [], results = [];
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Masques natifs et motifs modulaires V251</title><link rel="stylesheet" href="/fixture.css"><style>body{padding:24px;background:#101816;color:#edf0e8;font:16px Arial}button,input,select{font:inherit}button{padding:6px;color:inherit;background:#25342e;border:1px solid #79917f}a{color:#d6bd82}.fixture-columns{display:grid;grid-template-columns:1fr 320px;gap:24px}aside{min-width:0}output[hidden]{display:none}@media(max-width:800px){.fixture-columns{display:block}body{padding:10px}}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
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
const masks = [
  ["Viper", "v182-viper-masque-accessoire-viper-biomask-amovible", "neca-viper-series-12"],
  ["Scavage", "v182-kenner13-masque-accessoire-scavage-biomask-amovible", "neca-scavage-series-13-2015"],
  ["Spiked Tail", "v185-spiked-tail-kenner-masque-accessoire-spiked-tail-biomask-orne-de-pointes", "neca-spiked-tail-series-16-2016"],
  ["Stalker", "v185-stalker-kenner-glow-masque-accessoire-stalker-kenner-biomask-amovible", "neca-stalker-kenner-series-16"],
  ["Ghost", "v185-ghost-kenner-series16-masque-accessoire-ghost-kenner-biomask-amovible", "neca-ghost-series-16-2016"],
];
let browser, page, failure;
try {
  await new Promise((done, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", done); });
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  page.on("pageerror", error => errors.push(String(error)));
  page.setDefaultTimeout(20000);
  const state = async () => JSON.parse(await page.locator("[data-lot16-state]").textContent());
  const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const confirm = async () => { await page.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click(); await settle(); };
  const cancel = async () => { await page.getByRole("button", { name: "Annuler", exact: true }).click(); await settle(); };
  const motifLayers = id => page.locator(`[data-lot16-rig] [data-skin-pattern-v146="${id}"]`);
  const motifReady = id => page.waitForFunction(pattern => {
    const surfaces = [...document.querySelectorAll(`[data-lot16-rig] [data-skin-pattern-v146="${pattern}"]`)];
    return surfaces.length > 0 && surfaces.every(surface => surface.dataset.userPaintedSurfaceV251 === "ready");
  }, id);
  const catalogue = async () => {
    await page.getByRole("tab", { name: "Catalogue des pièces", exact: true }).click();
    await page.getByLabel("État graphique").selectOption("reuse-module"); await settle();
  };
  const maskCard = async ([label, id]) => {
    await page.getByLabel("Rechercher une pièce ou un personnage", { exact: true }).fill(label); await settle();
    return page.locator(`[data-official-reference-v251="${id}"]`);
  };
  const actualMask = edition => page.locator(`[data-lot16-rig] img[src="/game/customisation/biomasks/archives/${edition}/b-rig.png"]`);
  const decodedMask = async edition => {
    const image = actualMask(edition);
    await image.waitFor({ state: "attached" });
    await image.evaluate(image => image.decode());
    assert.ok(await image.evaluate(image => image.naturalWidth > 0));
  };
  await page.goto(`http://127.0.0.1:${server.address().port}/?reset=1&scenario=v251-native-masks`);
  await page.waitForSelector("[data-anatomy-profile]");
  const original = await state();
  await page.locator("[data-anatomy-profile]").selectOption("hornhead-life-and-death"); await settle();
  assert.equal((await state()).preview.userVariant.variantId, "observations-hornhead");
  await confirm();
  const modular = await state();

  await page.getByRole("tab", { name: "Motifs et marques", exact: true }).click();
  const patternGroup = page.locator('[data-user-skin-pattern-v251="supported"]');
  assert.equal(await patternGroup.getByRole("radio", { name: "Taches", exact: true }).isEnabled(), true);
  assert.equal(await patternGroup.getByRole("radio", { name: "Marbrures", exact: true }).isEnabled(), true);
  for (const locked of ["Rayures (à gagner)", "Écailles (à gagner)", "Bandes (à gagner)"])
    assert.equal(await patternGroup.getByRole("radio", { name: locked, exact: true }).isDisabled(), true);
  await patternGroup.getByRole("radio", { name: "Taches", exact: true }).check(); await settle();
  await motifReady("spots");
  assert.ok(await motifLayers("spots").count() > 0);
  assert.equal((await state()).preview.userVariant.variantId, "observations-hornhead");
  await confirm(); await page.reload(); await page.waitForSelector("[data-anatomy-profile]");
  assert.equal((await state()).appearance.skinPatternIdV146, "spots");
  await motifReady("spots");
  assert.ok(await motifLayers("spots").count() > 0);
  assert.deepEqual((await state()).appearance.userVariant, modular.appearance.userVariant);
  results.push("unlocked spots applies to real skin-pattern layers on the modular body, saves and reloads; three locked motifs stay disabled");

  await page.getByRole("tab", { name: "Motifs et marques", exact: true }).click();
  await patternGroup.getByRole("radio", { name: "Marbrures", exact: true }).check(); await settle();
  await motifReady("marbled");
  assert.ok(await motifLayers("marbled").count() > 0);
  assert.equal(await motifLayers("spots").count(), 0);
  await cancel();
  assert.equal((await state()).preview.skinPatternIdV146, "spots");
  await motifReady("spots");
  assert.ok(await motifLayers("spots").count() > 0);
  assert.equal(await motifLayers("marbled").count(), 0);
  await page.locator("[data-lot16-frame]").screenshot({ path: resolve(out, "modular-hornhead-spots.png") });
  results.push("a different unlocked motif changes the modular preview and cancel restores the saved skin pattern");

  const withPattern = await state();
  await catalogue();
  const first = await maskCard(masks[0]);
  assert.equal(await first.locator("[data-official-native-body-switch-v251]").count(), 1);
  assert.match(await first.getByRole("button").innerText(), /^Appliquer ce masque au corps natif « .+ »$/);
  await first.screenshot({ path: resolve(out, "viper-explicit-native-switch.png") });
  await first.getByRole("button").click(); await settle();
  let current = await state();
  assert.equal(current.preview.userVariant, undefined);
  assert.equal(current.preview.morphologyProfileIdV185, undefined);
  assert.equal(current.preview.bodyMorphId, withPattern.appearance.bodyMorphId);
  assert.equal(current.appearance.userVariant.variantId, "observations-hornhead");
  await decodedMask(masks[0][2]);
  await cancel();
  current = await state();
  assert.deepEqual(current.preview.userVariant, withPattern.appearance.userVariant);
  assert.equal(current.preview.morphologyProfileIdV185, "hornhead-life-and-death");
  assert.equal(current.preview.skinPatternIdV146, "spots");
  assert.equal(await actualMask(masks[0][2]).count(), 0);
  results.push("mask button explicitly names native-body conversion; draft removes incompatible modular profile and cancel restores the complete modular appearance");

  await first.getByRole("button").click(); await confirm();
  await page.reload(); await page.waitForSelector("[data-anatomy-profile]");
  current = await state();
  assert.equal(current.appearance.userVariant, undefined);
  assert.equal(current.appearance.morphologyProfileIdV185, undefined);
  assert.equal(current.appearance.biomaskId, `mask-edition-archive-${masks[0][2]}-archive-b`);
  assert.equal(current.appearance.skinPatternIdV146, "spots");
  assert.deepEqual(current.appearance.piecesV146, withPattern.appearance.piecesV146);
  assert.deepEqual(current.appearance.producedArsenalSelections, withPattern.appearance.producedArsenalSelections);
  await decodedMask(masks[0][2]);
  await page.locator("[data-lot16-frame]").screenshot({ path: resolve(out, "native-viper-equipped.png") });
  results.push("explicit native mask conversion survives real campaign save/reload and preserves colors, arsenal model and skin motif");

  await catalogue();
  for (const mask of masks.slice(1)) {
    const card = await maskCard(mask);
    assert.equal(await card.locator("[data-official-native-body-switch-v251]").count(), 0);
    await card.getByRole("button").click(); await settle();
    assert.equal((await state()).preview.biomaskId, `mask-edition-archive-${mask[2]}-archive-b`);
    await decodedMask(mask[2]);
    await page.locator("[data-lot16-frame]").screenshot({ path: resolve(out, `native-${mask[0].toLowerCase().replaceAll(" ", "-")}-equipped.png`) });
    assert.equal(await card.getByRole("button", { name: "Pièce native déjà en place", exact: true }).isDisabled(), true);
    await confirm();
  }
  await page.reload(); await page.waitForSelector("[data-anatomy-profile]");
  current = await state();
  assert.equal(current.appearance.biomaskId, `mask-edition-archive-${masks.at(-1)[2]}-archive-b`);
  assert.equal(current.appearance.userVariant, undefined);
  assert.deepEqual(current.loadout, original.loadout);
  assert.deepEqual(current.inventory, original.inventory);
  results.push("all five exact native mask images decode in the equipped rig, native selection stays reversible, and no inventory or loadout changes occur");
  assert.deepEqual(errors, []);
  assert.deepEqual([...missing], []);
} catch (error) {
  failure = String(error);
  if (page) await page.screenshot({ path: resolve(out, "failure.png"), fullPage: true }).catch(() => {});
  throw error;
} finally {
  writeFileSync(resolve(out, "interaction-report.json"), JSON.stringify({ status: failure ? "FAIL" : "PASS", results,
    failure, errors, missingLocalAssets: [...missing].sort(), viewport: { width: 1440, height: 1100 },
    scope: "Production workshop, archive, actual rig, durable save writer and isolated LOT16 campaign with 150 honor and fixture equipment. Native mask registration only; no overlay onto unregistered modular skulls. No full-game or 1:1 art certification.",
  }, null, 2) + "\n");
  await browser?.close(); await new Promise(done => server.close(done));
  console.log(JSON.stringify({ status: failure ? "FAIL" : "PASS", scenarios: results.length, missingLocalAssets: missing.size }));
}
