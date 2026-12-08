/** Production workshop archive -> shared draft -> real campaign writer -> reload.
 * Uses the existing isolated LOT16 fixture, not a second selection implementation. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "production/freeroam-modular-presence-20261208/official-arsenal-v251");
const emissaryOnly = process.argv.includes("--emissary-only");
const startedAt = new Date().toISOString();
const reportName = emissaryOnly ? "emissary-interaction-report.json" : "interaction-report.json";
const launchArgs = ["--no-sandbox", "--disable-dev-shm-usage",
  ...(emissaryOnly ? ["--no-zygote", "--single-process", "--disable-gpu"] : [])];
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/customisation-arsenal-lot16.fixture.tsx"],
  bundle: true, write: false, jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/official-arsenal-v251-fixture.js", logLevel: "silent",
  plugins: [{ name: "distinct-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const publicRoot = resolve(root, "public"), missing = new Set(), errors = [], results = [];
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Références et arsenal V251</title><link rel="stylesheet" href="/fixture.css"><style>body{padding:24px;background:#101816;color:#edf0e8;font:16px Arial}button,input,select{font:inherit}button{padding:6px;color:inherit;background:#25342e;border:1px solid #79917f}a{color:#d6bd82}.fixture-columns{display:grid;grid-template-columns:1fr 320px;gap:24px}aside{min-width:0}output[hidden]{display:none}@media(max-width:800px){.fixture-columns{display:block}body{padding:10px}}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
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
let browser, page, failure, browserProcesses = 0, stage = "fixture launch";
try {
  await new Promise((done, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", done); });
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", headless: true,
    args: launchArgs });
  browserProcesses += 1;
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  page.on("pageerror", error => errors.push(String(error)));
  page.setDefaultTimeout(20000);
  const state = async () => JSON.parse(await page.locator("[data-lot16-state]").textContent());
  const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const catalogue = async () => { await page.getByRole("tab", { name: "Catalogue des pièces", exact: true }).click(); await settle(); };
  const search = async text => { await page.getByLabel("Rechercher une pièce ou un personnage", { exact: true }).fill(text); await settle(); };
  const modelButton = id => page.locator(`[data-official-arsenal-model-v251="${id}"]`).getByRole("button");
  await page.goto(`http://127.0.0.1:${server.address().port}/?reset=1`);
  await page.waitForSelector("[data-anatomy-profile]");
  const original = await state();
  if (!emissaryOnly) {
    stage = "forced source gallery decoding";
    await catalogue();
    await page.getByLabel("État graphique").selectOption("arsenal-model-v251");
    while (await page.locator("[data-official-arsenal-reference-v251]").count() < 43)
      await page.getByRole("button", { name: /^Voir les \d+ références suivantes$/ }).click();
    assert.equal(await page.locator("[data-official-arsenal-reference-v251]").count(), 43);
    assert.equal(await page.locator("[data-official-arsenal-model-v251]").count(), 44);
    await page.locator("[data-official-arsenal-asset-v251]").evaluateAll(images => images.forEach(image => { image.loading = "eager"; }));
    await page.waitForFunction(() => [...document.querySelectorAll("[data-official-arsenal-asset-v251]")]
      .every(image => image.complete && image.naturalWidth > 0));
    assert.equal(await page.locator("[data-official-arsenal-asset-v251]").count(), 45);
    results.push("43 exact source references, 44 explicit choices and 45 source-matched main/paired images loaded");

    // This resource audit intentionally overrides lazy loading for every source
    // illustration. Release its renderer before the interaction scenarios instead
    // of combining that forced full-gallery decode with the separate armory.
    const campaignStorage = await page.context().storageState();
    await browser.close();
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", headless: true,
      args: launchArgs });
    browserProcesses += 1;
    page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, storageState: campaignStorage });
    page.on("pageerror", error => errors.push(String(error)));
    page.setDefaultTimeout(20000);
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForSelector("[data-anatomy-profile]");
    await catalogue();
    await page.getByLabel("État graphique").selectOption("arsenal-model-v251");

    stage = "existing arsenal archive interactions";
    await search("Warrior");
    await modelButton("warrior-battle-axe-neca").click(); await settle();
    assert.equal((await state()).preview.producedArsenalSelections["heavy-melee"], "warrior-battle-axe-neca");
    assert.equal((await state()).appearance.producedArsenalSelections["heavy-melee"], "scarface-maul");
    assert.equal(await page.locator('[data-lot16-rig] img[src="/assets/produced-arsenal/warrior-battle-axe-neca.png"]').count(), 1);
    await modelButton("warrior-flail-neca").click(); await settle();
    assert.equal(await modelButton("warrior-battle-axe-neca").isEnabled(), true);
    assert.equal(await modelButton("warrior-flail-neca").isDisabled(), true);
    assert.equal(await page.locator('[data-lot16-rig] img[src="/assets/produced-arsenal/warrior-flail-neca-r2.png"]').count(), 1);
    await page.getByRole("button", { name: "Annuler", exact: true }).click(); await settle();
    assert.equal((await state()).preview.producedArsenalSelections["heavy-melee"], "scarface-maul");
    results.push("axe/flail selection changes the real equipped rig in draft; cancel restores the saved model");

    await modelButton("warrior-flail-neca").click();
    await page.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click(); await settle();
    assert.equal((await state()).appearance.producedArsenalSelections["heavy-melee"], "warrior-flail-neca");
    assert.deepEqual((await state()).loadout, original.loadout);
    assert.deepEqual((await state()).inventory, original.inventory);
    await page.reload(); await page.waitForSelector("[data-anatomy-profile]");
    assert.equal((await state()).appearance.producedArsenalSelections["heavy-melee"], "warrior-flail-neca");
    assert.equal((await state()).appearance.morphologyProfileIdV185, original.appearance.morphologyProfileIdV185);
    assert.deepEqual((await state()).appearance.piecesV146, original.appearance.piecesV146);
    results.push("shared workshop confirmation survives actual durable save/reload without changing body, colors, inventory or loadout");

    await catalogue();
    await page.getByLabel("État graphique").selectOption("arsenal-model-v251");
    await search("Warrior");
    await page.locator("[data-workshop-catalogue-v249]").screenshot({ path: resolve(out, "warrior-model-choices.png") });
    await page.locator("[data-lot16-rig]").screenshot({ path: resolve(out, "warrior-flail-equipped.png") });

    await search("Hornhead");
    await modelButton("hornhead-champion-sword-neca").click(); await settle();
    assert.equal((await state()).preview.producedArsenalSelections.sword, "hornhead-champion-sword-neca");
    assert.deepEqual((await state()).loadout, original.loadout);
    assert.equal(await page.locator('[data-lot16-rig] img[src="/assets/produced-arsenal/hornhead-champion-sword-neca.png"]').count(), 0);
    assert.ok((await page.locator('[data-official-arsenal-choices-v251="v185-hornhead-life-and-death-arme-hornhead-epee-de-champion"]').innerText())
      .includes("lorsque l’équipement correspondant est porté"));
    results.push("a different family is a cosmetic selection; it does not silently replace the equipped weapon");

    await search("City Hunter");
    const folded = page.locator('[data-official-arsenal-reference-v251="v183-city-arme-secondaire-city-hunter-lance-repliee"]');
    assert.equal(await folded.locator('[data-official-arsenal-asset-v251="city-combistick-collapsed"]').count(), 1);
    assert.ok((await folded.innerText()).includes("ne fixe pas cette pose en jeu"));
    await folded.getByRole("button").click(); await settle();
    assert.equal((await state()).preview.producedArsenalSelections.combistick, "city-combistick");
    results.push("folded source previews keep their exact image and select the shared model without forcing its pose");

    await page.getByLabel("État graphique").selectOption("reference-a-illustrer");
    await search("Golden Angel");
    assert.equal(await page.locator('[data-official-reference-v251="v182-golden-dos-ornement-golden-angel-fourreau-dorsal"]').count(), 1);
    assert.equal(await page.locator("[data-official-arsenal-model-v251]").count(), 0);
    await page.getByLabel("État graphique").selectOption("modular-part-v250");
    await search("");
    assert.equal(await page.locator("[data-modular-part-v250]").count(), 6);
    results.push("unmounted sheath references stay unavailable; six V250 body-part links remain intact");
  }

  stage = "Emissary #2 draft, cancel, save and reload";
  await catalogue();
  await page.getByLabel("État graphique").selectOption("arsenal-model-v251");
  await search("Emissary #2");
  const model2 = "emissary2-neca-rifle-view";
  await modelButton(model2).click(); await settle();
  assert.equal((await state()).preview.producedArsenalSelections.rifle, model2);
  assert.deepEqual((await state()).loadout, original.loadout);
  await page.getByRole("button", { name: "Annuler", exact: true }).click(); await settle();
  assert.equal((await state()).preview.producedArsenalSelections.rifle, undefined);
  await modelButton(model2).click();
  await page.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click();
  await page.reload(); await page.waitForSelector("[data-anatomy-profile]");
  assert.equal((await state()).appearance.producedArsenalSelections.rifle, model2);
  assert.deepEqual((await state()).loadout, original.loadout);
  results.push("Emissary #2 is an explicit cosmetic choice with draft/cancel/save/reload, without silently equipping rifle");

  stage = "normal rifle equipment and reversible return to #1";
  await page.locator('[data-lot16-screen="arsenal"]').click();
  await page.getByRole("combobox", { name: /^Famille/ }).selectOption("rifle");
  await page.locator(`[data-produced-arsenal="${model2}"]`).getByRole("button").click(); await settle();
  assert.ok((await state()).loadout.weaponIds.includes("rifle"));
  assert.deepEqual((await state()).inventory, original.inventory);
  const actualImage = id => page.locator(`[data-lot16-rig] img[src="/assets/produced-arsenal/${id}.png"]`);
  await actualImage("emissary2-rifle-packout-view-neca").evaluate(image => image.decode());
  await page.locator("[data-lot16-aiming]").check();
  await page.locator("[data-lot16-aim-pitch]").selectOption("-0.45"); await settle();
  await page.locator("[data-lot16-frame]").screenshot({ path: resolve(out, "emissary2-equipped-aim-right.png") });
  await page.locator("[data-lot16-facing]").click();
  await page.locator("[data-lot16-aim-pitch]").selectOption("0.45"); await settle();
  await page.locator("[data-lot16-frame]").screenshot({ path: resolve(out, "emissary2-equipped-aim-left.png") });
  assert.equal(await actualImage("emissary2-rifle-packout-view-neca").count(), 1);
  await page.locator('[data-lot16-screen="forge"]').click(); await catalogue();
  await page.getByLabel("État graphique").selectOption("arsenal-model-v251");
  await search("Emissary #1");
  const oldCard = page.locator('[data-official-reference-v251="v183-emissary1-arme-emissary-1-rifle"]');
  await oldCard.getByRole("button").click(); await settle();
  assert.equal(await actualImage("emissary1-rifle-packout-view-neca").count(), 1);
  await page.getByRole("button", { name: "Annuler", exact: true }).click(); await settle();
  assert.equal(await actualImage("emissary2-rifle-packout-view-neca").count(), 1);
  await oldCard.getByRole("button").click();
  await page.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click();
  await page.reload(); await page.waitForSelector("[data-anatomy-profile]");
  assert.equal((await state()).appearance.producedArsenalSelections.rifle, "emissary-neca-rifle");
  assert.equal(await actualImage("emissary1-rifle-packout-view-neca").count(), 1);
  assert.deepEqual((await state()).inventory, original.inventory);
  results.push("normal arsenal equip uses the exact #2 image in both aim directions; old #1 selection, cancel and saved reload remain intact");
  assert.deepEqual(errors, []);
  assert.deepEqual([...missing], []);
  stage = "completed";
} catch (error) {
  failure = String(error);
  if (page) {
    mkdirSync("/tmp/yautja-v251-qa-failures", { recursive: true });
    await page.screenshot({ path: resolve("/tmp/yautja-v251-qa-failures", `${startedAt.replace(/[:.]/g, "-")}.png`), fullPage: true }).catch(() => {});
  }
  throw error;
} finally {
  const report = JSON.stringify({ status: failure ? "FAIL" : "PASS", results,
    startedAt, mode: emissaryOnly ? "emissary-only" : "complete", lastStage: stage,
    failure, errors, missingLocalAssets: [...missing].sort(), viewport: { width: 1440, height: 1100 },
    browserProcesses, launchArgs,
    isolation: emissaryOnly
      ? "Only the Emissary selection/equipment/persistence scenarios are run; no forced gallery decoding."
      : "The resource audit and interactions are intended to use separate processes, retaining campaign localStorage. The recorded process count and last stage show how far this attempt reached. Earlier cumulative attempts crashed and are not certified as passing.",
    scope: "Production workshop, archive, actual rig, durable save writer and isolated LOT16 campaign. Fixture grants its own equipment; unlock refusal is verified separately by the V251 unit suite. No full-game or 1:1 art certification.",
  }, null, 2) + "\n";
  writeFileSync(resolve(out, reportName), report);
  writeFileSync(resolve(out, `${startedAt.replace(/[:.]/g, "-")}-${reportName}`), report);
  await browser?.close(); await new Promise(done => server.close(done));
  console.log(JSON.stringify({ status: failure ? "FAIL" : "PASS", scenarios: results.length, missingLocalAssets: missing.size }));
}
