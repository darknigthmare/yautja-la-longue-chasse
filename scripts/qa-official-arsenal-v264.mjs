/** Real Forge choices, draft confirmation, persisted appearance and decoded DOM kits. */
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
const output = resolve(root, process.env.OFFICIAL_ARSENAL_QA_OUTPUT ?? "outputs/qa-bible-continuation-20261210/sprites-v264-browser");
const startedAt = new Date().toISOString(), attempt = resolve(output, "attempts", startedAt.replace(/[:.]/g, "-"));
await mkdir(attempt, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceHashes = {}, assets = new Map(), missing = [], errors = [], httpFailures = [], results = [], captures = [];
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/official-arsenal-v264.fixture.tsx"],
  bundle: true, write: false, format: "esm", jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/official-arsenal-v260/fixture.js", logLevel: "silent",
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
const records = JSON.parse(await readFile(resolve(root, "app/game/data/officialArsenalReferenceLinksV264.json"), "utf8")).links;
const cases = records;
assert.equal(cases.length, 2, "V264 has exactly two reviewed source choices");
assert.deepEqual(cases.map(spec => spec.referenceId).sort(), [
  "arme-phganubis-anubis-eye-of-ra",
  "v183-ahab-arme-secondaire-ahab-gauntlet-a-3-lames",
].sort(), "the browser must exercise V264 rather than a previous reference lot");
const historicalRecordsV263 = JSON.parse(await readFile(resolve(root, "app/game/data/officialArsenalReferenceLinksV263.json"), "utf8")).links;
const composedBundle = await build({ stdin: { contents:
  'export { hunterOfficialArsenalLinksV251 } from "./app/game/hunterOfficialArsenalLinksV251.ts";',
  resolveDir: root, loader: "ts" }, bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent" });
const composedApi = await import("data:text/javascript;base64," + Buffer.from(composedBundle.outputFiles[0].text).toString("base64"));
const sourcePinFields = ["referenceId", "slot", "modelId", "assetId", "assetSha256", "sourceReferenceId",
  "referenceSourceUrl", "assetSourceUrl", "primaryEvidenceUrl", "weaponId", "state"];
const composedSourceBindings = cases.map(spec => {
  const links = composedApi.hunterOfficialArsenalLinksV251(spec.referenceId);
  assert.equal(links.length, 1, "Each reviewed V264 reference resolves exactly once in the composed catalogue");
  assert.equal(links[0].entry.id, spec.modelId);
  const current = links[0].sourceLinkV260;
  assert.ok(current, "The composed model keeps its real source binding");
  for (const field of sourcePinFields) assert.equal(current[field], spec[field], `${spec.referenceId}: historical ${field}`);
  const authored = [...historicalRecordsV263, ...records].find(record =>
    sourcePinFields.every(field => record[field] === current[field]) && record.note === current.note);
  assert.ok(authored, "The composed note must come from an unchanged source record with the same eleven identity pins");
  assert.equal(typeof current.note, "string");
  assert.ok(current.note.length > 0);
  return { referenceId: spec.referenceId, modelId: spec.modelId,
    sourcePins: Object.fromEntries(sourcePinFields.map(field => [field, current[field]])), note: current.note };
});
const displayNotes = new Map(composedSourceBindings.map(record => [record.referenceId, record.note]));
const manifest = JSON.parse(await readFile(resolve(root, "app/game/data/producedArsenal.json"), "utf8"));
const types = { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
let browser, context, server, page, failure, scenario = "", failureEvidence;
const capture = async name => {
  const bytes = await page.screenshot({ type: "jpeg", quality: 78, fullPage: false });
  const path = resolve(attempt, `${name}.jpg`); await writeFile(path, bytes);
  captures.push({ name, path: relative(root, path), sha256: sha(bytes) });
};
const observe = () => page.locator("[data-rig-inspection]").evaluate(node => ({
  rigSlots: [...node.querySelectorAll("[data-rig-slot]")].map(item => item.getAttribute("data-rig-slot")),
  kits: [...node.querySelectorAll("[data-modular-model]")].map(group => ({
    modelId: group.getAttribute("data-modular-model"),
    groupZIndex: getComputedStyle(group).zIndex,
    layers: [...group.querySelectorAll("[data-rig-slot]")].map(layer => ({
      slot: layer.getAttribute("data-rig-slot"), zIndex: getComputedStyle(layer).zIndex,
      parentZIndex: getComputedStyle(layer.parentElement).zIndex,
    })),
  })),
  failures: [...node.querySelectorAll("[data-user-variant-error], [data-official-equipment-error-v258]")].map(item => item.textContent),
}));
try {
  server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
    const send = (status, type, bytes) => { if (!response.destroyed) {
      response.writeHead(status, { "content-type": type, "cache-control": "no-store" }); response.end(bytes);
    } };
    if (path === "/") return send(200, "text/html; charset=utf-8", '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Forge et arsenal V264</title><link rel="stylesheet" href="/qa.css"><style>body{margin:0;background:#09110f;color:#e5efde;font:14px system-ui}#root{max-width:1280px;margin:auto;padding:16px}h1{font-size:23px;margin:6px 0}main{display:grid;grid-template-columns:380px 1fr;gap:18px}.portrait{position:sticky;top:8px;width:380px;height:690px;background:#15231d;border:1px solid #35443b;border-radius:8px}button{cursor:pointer}section[data-real-forge]{min-width:0}</style><div id="root"></div><script type="module" src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript; charset=utf-8", js);
    if (path === "/qa.css") return send(200, "text/css; charset=utf-8", css);
    if (path === "/favicon.ico") return send(204, "text/plain", "");
    const file = resolve(root, "public", "." + path);
    if (!/^\/(game|assets)\//.test(path) || path.includes("\\") || !file.startsWith(resolve(root, "public") + sep)) return send(400, "text/plain", "Invalid source");
    try { const bytes = await sourceBytes(path); assets.set(path, { bytes: bytes.length, sha256: sha(bytes) }); send(200, types[extname(path)] ?? "application/octet-stream", bytes); }
    catch { missing.push({ scenario, path }); send(404, "text/plain", "Missing native source"); }
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? chromium.executablePath(), headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--disable-gpu"] });
  context = await browser.newContext({ viewport: { width: 1340, height: 980 }, deviceScaleFactor: 1 });
  page = await context.newPage();
  page.on("pageerror", error => errors.push(String(error)));
  page.on("response", response => { if (response.status() >= 400) httpFailures.push({
    scenario, path: new URL(response.url()).pathname, status: response.status(),
  }); });
  page.setDefaultTimeout(45000);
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
  for (const body of ["native", "modular"]) for (const spec of cases) {
    scenario = `${body}-${spec.referenceId}`;
    console.log(JSON.stringify({ scenario, stage: "start" }));
    await page.goto(`${origin}/?body=${body}&reference=${encodeURIComponent(spec.referenceId)}`, { waitUntil: "domcontentloaded" });
    const before = await saved();
    const card = await openCatalogue(spec);
    assert.match(await card.textContent(), /Modèle d’arsenal disponible/);
    assert.ok((await card.textContent()).includes(displayNotes.get(spec.referenceId)));
    const button = card.locator(`[data-official-arsenal-model-v251="${spec.modelId}"] button`);
    const wasSelected = await button.isDisabled();
    if (!wasSelected) {
      await button.click();
      // HunterPieceForgeV146 publishes the preview from an effect after the click.
      await page.waitForFunction(({ family, model }) => {
        const node = document.querySelector("[data-preview]");
        return node && JSON.parse(node.textContent).producedArsenalSelections?.[family] === model;
      }, { family: spec.weaponId, model: spec.modelId });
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
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.deepEqual(await saved(), after, "the confirmed campaign-shaped save survives a real page reload");
    const restoredCard = await openCatalogue(spec);
    assert.equal(await restoredCard.locator(`[data-official-arsenal-model-v251="${spec.modelId}"] button`).isDisabled(), true);
    await page.waitForFunction(() => [...document.querySelectorAll("[data-rig-inspection] img")]
      .every(image => image.complete && image.naturalWidth > 0));
    const expected = spec.assetId;
    await page.waitForFunction(id => [...document.querySelectorAll("[data-rig-inspection] img")]
      .some(image => image.getAttribute("src")?.includes(`/modular-weapons/${id}/`) || image.getAttribute("src")?.endsWith(`/${id}.png`)), expected);
    const evidence = await observe();
    assert.equal(evidence.kits.filter(kit => kit.modelId === spec.assetId).length, 1,
      "each supported V264 master mounts on its one existing rendered owner");
    assert.deepEqual(evidence.failures, []);
    assert.equal(evidence.rigSlots.some(slot => slot.startsWith("armor-") || /user-variant-(chest|shoulder|knee|greave)/.test(slot)), false,
      "equipment is reviewed without covering armor");
    for (const kit of evidence.kits) {
      assert.match(kit.groupZIndex, /^-?\d+$/, `group depth for ${kit.modelId}`);
      assert.ok(kit.layers.every(layer => /^-?\d+$/.test(layer.parentZIndex)), `integer internal depth for ${kit.modelId}`);
    }
    await page.locator("[data-rig-inspection]").scrollIntoViewIfNeeded(); await capture(`${scenario}-rig`);
    await restoredCard.scrollIntoViewIfNeeded(); await capture(`${scenario}-catalogue`);
    results.push({ name: scenario, status: "PASS", referenceId: spec.referenceId, modelId: spec.modelId,
      body, didApply: !wasSelected, inventoryUnchanged: true, loadoutUnchanged: true, survivedReload: true, evidence });
    console.log(JSON.stringify({ scenario, status: "PASS" }));
  }
  assert.equal(results.length, 4, "each V264 source must pass once on the native body and once on Hornhead");
  assert.equal(captures.length, 8, "every passed case keeps its rig and catalogue capture");
  assert.deepEqual(errors, []); assert.deepEqual(missing, []); assert.deepEqual(httpFailures, []);
} catch (error) {
  failure = String(error); process.exitCode = 1;
  if (page) { failureEvidence = await observe().catch(() => null); await capture("failure").catch(() => {}); }
} finally {
  await browser?.close(); server?.closeAllConnections(); if (server) await new Promise(done => server.close(done));
  const changedSources = [];
  for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) changedSources.push(path);
  if (changedSources.length) { failure ??= "Production sources changed during the browser run"; process.exitCode = 1; }
  const report = { scope: "Actual HunterPieceForgeV146 catalogue action and confirmation, exact arsenal source selection, localStorage-backed normalized SaveGame after reload, native and Hornhead body previews through the existing V260 inspection appearance, with native armor disabled through the unchanged inspection policy. Two V264 references: Anubis Eye of Ra and Ahab three-blade wrist weapon. Exalted remains reference-only because its complete pair is unconfirmed. Isolated component recipe, not full campaign or human artistic 1:1 validation.",
    startedAt, finishedAt: new Date().toISOString(), status: failure ? "FAIL" : "PASS", scenario, failure, failureEvidence,
    results, captures, errors, missing, httpFailures, sourceHashes, changedSources, composedSourceBindings, bundleSha256: sha(js), assets: Object.fromEntries(assets) };
  await writeFile(resolve(attempt, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await writeFile(resolve(output, "latest-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, scenarios: results.length, captures: captures.length,
    assets: assets.size, errors, missing, httpFailures, changedSources, failure }));
}
