/** Real Forge choice for the existing City PHG master, confirmation, persisted appearance and decoded DOM layer. */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(root, process.env.OFFICIAL_ARSENAL_QA_OUTPUT ?? "production/freeroam-continuation-v262/city-assassin/browser");
const startedAt = new Date().toISOString(), attempt = resolve(output, "attempts", startedAt.replace(/[:.]/g, "-"));
await mkdir(attempt, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceHashes = {}, assets = new Map(), missing = [], errors = [], results = [], captures = [], views = [];
const memoryObservations = [];
const observeMemory = stage => memoryObservations.push({ stage, ...process.memoryUsage() });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/city-reference-v262.fixture.tsx"],
  bundle: true, write: false, format: "esm", jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/city-reference-v262/fixture.js", logLevel: "silent",
  plugins: [{ name: "fingerprint-production-sources", setup(builder) {
    builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
      if (!args.path.startsWith(root) || args.path.includes("/node_modules/")) return;
      const bytes = readFileSync(args.path); sourceHashes[relative(root, args.path)] = sha(bytes);
      const extension = extname(args.path).slice(1);
      return { contents: bytes.toString(), loader: extension === "css" ? (args.path.endsWith(".module.css") ? "local-css" : "css") : extension };
    });
  } }, { name: "case-sensitive-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
      args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")) }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"))?.contents ?? "";
observeMemory("bundle-ready");
const exec = promisify(execFile), cache = new Map(), waiters = [];
let reads = 0;
async function sourceBytes(path) {
  let pending = cache.get(path);
  if (!pending) {
    pending = readFile(resolve(root, "public", "." + path)).catch(async () => {
      if (reads >= 2) await new Promise(done => waiters.push(done)); else reads++;
      try { return (await exec("git", ["show", `HEAD:public${path}`], { cwd: root, encoding: "buffer", maxBuffer: 32 * 1024 * 1024, timeout: 90000 })).stdout; }
      finally { const next = waiters.shift(); if (next) next(); else reads--; }
    }); cache.set(path, pending);
  }
  return pending;
}
const records = [{ referenceId: "v182-illfonic-gauntlet-city-hunter-97-wrist-launcher", modelId: "city-wrist-launcher-phg", slot: "gauntlet", weaponId: "wrist-cannon", assetId: "city-wrist-launcher-phg", note: "Une seule vue est disponible ; aucune articulation ni nouvelle forme fermée n’est ajoutée." }];
const cases = records;
const manifest = JSON.parse(await readFile(resolve(root, "app/game/data/producedArsenal.json"), "utf8"));
const types = { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
let browser, context, server, page, failure, scenario = "", failureEvidence;
const capture = async name => {
  const bytes = await page.screenshot({ type: "jpeg", quality: 78, fullPage: false });
  const path = resolve(attempt, `${name}.jpg`); await writeFile(path, bytes);
  captures.push({ name, path: relative(root, path), sha256: sha(bytes) });
};
const observe = () => page.locator("[data-rig-inspection]").evaluate(node => {
  const visibility = item => {
    const hiddenBy = [];
    for (let ancestor = item; ancestor && ancestor !== node.parentElement; ancestor = ancestor.parentElement) {
      const style = getComputedStyle(ancestor);
      if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse" || Number(style.opacity) === 0) {
        hiddenBy.push({ tag: ancestor.tagName.toLowerCase(), display: style.display, visibility: style.visibility, opacity: style.opacity });
      }
    }
    const rect = item.getBoundingClientRect(), style = getComputedStyle(item);
    return { slot: item.getAttribute("data-rig-slot"), display: style.display,
      width: rect.width, height: rect.height, hiddenBy,
      visible: hiddenBy.length === 0 && rect.width > 0 && rect.height > 0 };
  };
  const layers = [...node.querySelectorAll("[data-rig-slot]")].map(visibility);
  const anatomySlots = JSON.parse(document.querySelector("[data-inspection-anatomy-slots]").textContent);
  return {
  rigSlots: layers.map(layer => layer.slot),
  visibleRigSlots: layers.filter(layer => layer.visible).map(layer => layer.slot),
  hiddenRigLayers: layers.filter(layer => !layer.visible),
  forbiddenVisibleLayers: layers.filter(layer => layer.visible &&
    (/^(?:armor-|net-|gauntlet-)/.test(layer.slot) || layer.slot.startsWith("user-variant-") && !anatomySlots.includes(layer.slot.slice("user-variant-".length)))),
  netLayers: layers.filter(layer => layer.slot.startsWith("net-")),
  kits: [...node.querySelectorAll("[data-modular-model]")].map(group => ({
    modelId: group.getAttribute("data-modular-model"),
    groupZIndex: getComputedStyle(group).zIndex,
    layers: [...group.querySelectorAll("[data-rig-slot]")].map(layer => ({
      slot: layer.getAttribute("data-rig-slot"), zIndex: getComputedStyle(layer).zIndex,
      parentZIndex: getComputedStyle(layer.parentElement).zIndex,
    })),
  })),
  failures: [...node.querySelectorAll("[data-user-variant-error], [data-official-equipment-error-v258]")].map(item => item.textContent),
  };
});
const assertInspection = evidence => {
  assert.deepEqual(evidence.forbiddenVisibleLayers, [], "no armor, net, gauntlet or modular equipment obscures the inspected anatomy");
  assert.ok(evidence.netLayers.every(layer => !layer.visible && layer.display === "none" && layer.width === 0 && layer.height === 0),
    "native net nodes remain documented in the DOM but contribute no rendered pixels");
  assert.equal(evidence.rigSlots.some(slot => /^(?:armor-|gauntlet-)/.test(slot)), false,
    "armor and gauntlet layers are not emitted by this preview");
};
try {
  server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
    const send = (status, type, bytes) => { if (!response.destroyed) {
      response.writeHead(status, { "content-type": type, "cache-control": "no-store" }); response.end(bytes);
    } };
    if (path === "/") return send(200, "text/html; charset=utf-8", '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Wrist Launcher City PHG V262</title><link rel="stylesheet" href="/qa.css"><style>body{margin:0;background:#09110f;color:#e5efde;font:14px system-ui}#root{max-width:1280px;margin:auto;padding:16px}h1{font-size:23px;margin:6px 0}main{display:grid;grid-template-columns:380px 1fr;gap:18px}.portrait{position:sticky;top:8px;width:380px;height:690px;background:#15231d;border:1px solid #35443b;border-radius:8px}button{cursor:pointer}section[data-real-forge]{min-width:0}</style><div id="root"></div><script type="module" src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript; charset=utf-8", js);
    if (path === "/qa.css") return send(200, "text/css; charset=utf-8", css);
    if (path === "/favicon.ico") return send(204, "text/plain", "");
    const file = resolve(root, "public", "." + path);
    if (!/^\/(game|assets)\//.test(path) || path.includes("\\") || !file.startsWith(resolve(root, "public") + sep)) return send(400, "text/plain", "Invalid source");
    try { const bytes = await sourceBytes(path); assets.set(path, { bytes: bytes.length, sha256: sha(bytes) }); send(200, types[extname(path)] ?? "application/octet-stream", bytes); }
    catch { missing.push({ scenario, path }); send(404, "text/plain", "Missing native source"); }
    finally { cache.delete(path); } // Keep fingerprints, not decoded-source buffers, between page reloads.
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--disable-gpu"] });
  context = await browser.newContext({ viewport: { width: 1340, height: 980 }, deviceScaleFactor: 1 });
  page = await context.newPage();
  page.on("pageerror", error => errors.push(String(error))); page.setDefaultTimeout(45000);
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const saved = async () => JSON.parse(await page.locator("[data-saved]").textContent());
  const preview = async () => JSON.parse(await page.locator("[data-preview]").textContent());
  const openCatalogue = async spec => {
    await page.getByRole("tab", { name: "Catalogue des pièces", exact: true }).click();
    const archive = page.locator("[data-hunter-official-parts-v181]");
    await archive.locator("label").filter({ hasText: "Partie du Yautja" }).locator("select").selectOption(spec.slot);
    const entry = manifest.entries.find(item => item.id === spec.modelId);
    await archive.getByRole("searchbox").fill(entry.character.replace(" (PHG)", ""));
    const card = archive.locator(`[data-official-reference-v251="${spec.referenceId}"]`);
    await card.scrollIntoViewIfNeeded();
    return card;
  };
  for (const body of ["native", "super", "modular"]) for (const spec of cases) {
    scenario = `${body}-${spec.referenceId}`;
    console.log(JSON.stringify({ scenario, stage: "start" }));
    await page.goto(`${origin}/?body=${body}&reference=${encodeURIComponent(spec.referenceId)}`, { waitUntil: "domcontentloaded" });
    const before = await saved();
    const card = await openCatalogue(spec);
    assert.match(await card.textContent(), /Modèle d’arsenal disponible/);
    if (spec.note) assert.ok((await card.textContent()).includes(spec.note));
    const button = card.locator(`[data-official-arsenal-model-v251="${spec.modelId}"] button`);
    const wasSelected = await button.isDisabled();
    if (!wasSelected) {
      await button.click();
      assert.deepEqual(await saved(), before, "catalogue remains draft-only before Forge confirmation");
      assert.equal((await preview()).producedArsenalSelections[spec.weaponId], spec.modelId);
      await page.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click();
      await page.waitForFunction(() => document.querySelector("main[data-commits]").getAttribute("data-commits") === "1");
    }
    const after = await saved();
    assert.equal(after.appearance.producedArsenalSelections[spec.weaponId], spec.modelId);
    if (!wasSelected) assert.equal(after.appearance.officialSelectionsV181[spec.slot], spec.referenceId);
    assert.deepEqual(after.inventory, before.inventory);
    assert.deepEqual(after.loadout, before.loadout);
    assert.deepEqual(after.appearance.userVariant, before.appearance.userVariant);
    assert.equal(after.appearance.morphologyProfileIdV185, before.appearance.morphologyProfileIdV185);
    const inspection = JSON.parse(await page.locator("[data-inspection-appearance]").textContent());
    assert.equal(inspection.producedArsenalSelections[spec.weaponId], spec.modelId, "the presentation copy retains the inspected cannon");
    assert.deepEqual(await preview(), after.appearance, "the logical Forge preview remains the original saved appearance");
    observeMemory(`${scenario}:before-reload`);
    await page.reload({ waitUntil: "domcontentloaded" });
    observeMemory(`${scenario}:after-reload`);
    assert.deepEqual(await saved(), after, "the confirmed campaign-shaped save survives a real page reload");
    const restoredCard = await openCatalogue(spec);
    assert.equal(await restoredCard.locator(`[data-official-arsenal-model-v251="${spec.modelId}"] button`).isDisabled(), true);
    await page.waitForFunction(() => [...document.querySelectorAll("[data-rig-inspection] img")]
      .every(image => image.complete && image.naturalWidth > 0));
    const modelAssets = manifest.entries.find(item => item.id === spec.modelId).visuals;
    const expected = modelAssets.find(item => item.role === "main").assetId;
    await page.waitForFunction(id => [...document.querySelectorAll("[data-rig-inspection] img")]
      .some(image => image.getAttribute("src")?.includes(`/modular-weapons/${id}/`) || image.getAttribute("src")?.endsWith(`/${id}.png`)), expected);
    const evidence = await observe();
    assert.deepEqual(evidence.failures, []);
    assertInspection(evidence);
    for (const kit of evidence.kits) {
      assert.match(kit.groupZIndex, /^-?\d+$/, `group depth for ${kit.modelId}`);
      assert.ok(kit.layers.every(layer => /^-?\d+$/.test(layer.parentZIndex)), `integer internal depth for ${kit.modelId}`);
    }
    await restoredCard.scrollIntoViewIfNeeded(); await capture(scenario);
    results.push({ name: scenario, status: "PASS", referenceId: spec.referenceId, modelId: spec.modelId,
      body, didApply: !wasSelected, inventoryUnchanged: true, loadoutUnchanged: true, survivedReload: true, evidence });
    console.log(JSON.stringify({ scenario, status: "PASS" }));
  }
  for (const body of ["native", "super", "modular"]) for (const facing of [-1, 1]) for (const pose of ["run", "climb"]) {
    scenario = `${body}-${pose}-${facing}`;
    const aim = facing > 0 ? -.4 : Math.PI + .4;
    const query = new URLSearchParams({ body, reference: records[0].referenceId, facing: String(facing), pose, aim: String(aim) });
    await page.goto(`${origin}/?${query}`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-rig-slot="produced-wrist-cannon"]').waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll("[data-rig-inspection] img")].every(image => image.complete && image.naturalWidth > 0));
    const evidence = await observe();
    assert.deepEqual(evidence.failures, []);
    assertInspection(evidence);
    assert.equal(evidence.rigSlots.some(slot => /^caster-(mount|upper-arm|lower-arm|yoke)$/.test(slot)), false);
    assert.equal(evidence.kits.length, 0, "this source is a single master, not an articulated kit");
    assert.equal(evidence.visibleRigSlots.filter(slot => slot === "produced-wrist-cannon").length, 1);
    assert.equal(evidence.rigSlots.some(slot => slot.startsWith("produced-caster")), false);
    await capture(scenario); views.push({ name: scenario, body, facing, pose, aim, evidence, status: "PASS" });
  }
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
} catch (error) {
  failure = String(error); process.exitCode = 1;
  if (page) { failureEvidence = await observe().catch(() => null); await capture("failure").catch(() => {}); }
} finally {
  await browser?.close(); server?.closeAllConnections(); if (server) await new Promise(done => server.close(done));
  const changedSources = [];
  for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) changedSources.push(path);
  if (changedSources.length) { failure ??= "Production sources changed during the browser run"; process.exitCode = 1; }
  const report = { scope: "Actual HunterPieceForgeV146 catalogue action and confirmation, exact arsenal source selection, localStorage-backed normalized SaveGame after reload. Preview-only V260 inspection appearance removes modular equipment; armor and gauntlet props are disabled; a documented portrait-only CSS filter hides native net nodes without changing bone transforms or dimensions. Original logical appearance and save are preserved, with the selected cannon retained. One exact City PHG Wrist Launcher reference selects its existing single master; no new model or articulated kit is added. Three morphologies, plus twelve run/climb visibility views. Climb views do not claim firing permission. Isolated component recipe, not full campaign or human artistic 1:1 validation.",
    inspectionPresentation: { previewOnly: true, appearanceHelper: "traversalInspectionAppearanceV260", showArmor: false,
      showNativeArmor: false, showGauntlet: false, nativeNet: "DOM nodes retained; portrait-only display:none; effective visibility and zero bounds asserted",
      savedAppearanceModified: false, inspectedCannonRetained: true },
    startedAt, finishedAt: new Date().toISOString(), status: failure ? "FAIL" : "PASS", scenario, failure, failureEvidence,
    results, views, captures, errors, missing, sourceHashes, changedSources, bundleSha256: sha(js), assets: Object.fromEntries(assets),
    harnessMemory: { nodeExecArgv: process.execArgv, explicitSharedContext: true, singleProcess: false,
      assetBytesRetainedBetweenReloads: false, observations: memoryObservations } };
  await writeFile(resolve(attempt, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await writeFile(resolve(output, "latest-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, scenarios: results.length, views: views.length, captures: captures.length,
    assets: assets.size, errors, missing, changedSources, failure }));
}
