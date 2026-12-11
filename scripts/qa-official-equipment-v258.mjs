/** Production DOM rig, original source bytes, exact equipment gates and real HTTP retry. */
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
const output = resolve(root, process.env.OFFICIAL_EQUIPMENT_QA_OUTPUT ?? "production/freeroam-continuation-v258/official-equipment");
const startedAt = new Date().toISOString(), attempt = resolve(output, "attempts", startedAt.replace(/[:.]/g, "-"));
await mkdir(attempt, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceHashes = {}, assets = new Map(), requests = [], unexpectedMissing = [], errors = [], results = [], captures = [];
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/official-equipment-v258.fixture.tsx"],
  bundle: true, write: false, format: "esm", jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/official-equipment-v258/fixture.js", logLevel: "silent",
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
let reads = 0, outage = false, scenario = "";
const failedSource = "/assets/official-equipment-v258/city-computer-lid-exterior.png";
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
const types = { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
let browser, server, failure;
try {
  server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost"), path = decodeURIComponent(url.pathname);
    const entry = { scenario, path, status: null, intentionalOutage: outage && path === failedSource }; requests.push(entry);
    const send = (status, type, bytes) => { entry.status = status;
      if (!response.destroyed) { response.writeHead(status, { "content-type": type, "cache-control": "no-store" }); response.end(bytes); } };
    if (path === "/") return send(200, "text/html; charset=utf-8", '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Équipements officiels V258</title><link rel="stylesheet" href="/qa.css"><style>body{margin:0;background:#09110f;color:#e5efde;font:14px system-ui}#root{max-width:1180px;margin:auto;padding:16px}h1{font-size:23px;margin:6px 0}main{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}article{background:#15231d;border:1px solid #35443b;border-radius:8px;overflow:hidden}h2{font-size:14px;margin:10px 12px}.portrait{position:relative;width:100%;height:440px}</style><div id="root"></div><script type="module" src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript; charset=utf-8", js);
    if (path === "/qa.css") return send(200, "text/css; charset=utf-8", css);
    if (path === "/favicon.ico") return send(204, "text/plain", "");
    const file = resolve(root, "public", "." + path);
    if (!/^\/(game|assets)\//.test(path) || path.includes("\\") || !file.startsWith(resolve(root, "public") + sep)) return send(400, "text/plain", "Invalid fixture source");
    if (entry.intentionalOutage) return send(503, "text/plain", "Controlled exterior source outage");
    try { const bytes = await sourceBytes(path); assets.set(path, { bytes: bytes.length, sha256: sha(bytes) }); send(200, types[extname(path)] ?? "application/octet-stream", bytes); }
    catch { unexpectedMissing.push(path); send(404, "text/plain", "Missing native source"); }
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--single-process", "--disable-gpu"] });
  const page = await browser.newPage({ viewport: { width: 1240, height: 1100 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(String(error))); page.setDefaultTimeout(90000);
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const capture = async name => {
    const bytes = await page.screenshot({ fullPage: true });
    const path = resolve(attempt, `${name}.png`); await writeFile(path, bytes);
    captures.push({ name, path: relative(root, path), sha256: sha(bytes) });
  };
  const observe = () => page.locator("article").evaluateAll(cards => cards.map(card => ({
    body: card.getAttribute("data-body"), mode: card.getAttribute("data-mode"),
    appearance: JSON.parse(card.querySelector("[data-appearance]").textContent),
    equipment: [...card.querySelectorAll("[data-official-equipment-v258]")].map(node => ({
      id: node.getAttribute("data-official-equipment-v258"), face: node.getAttribute("data-official-equipment-face-v258"),
      cssZIndex: getComputedStyle(node).zIndex,
      src: node.querySelector("image").getAttribute("href"), matrix: JSON.parse(node.getAttribute("data-official-equipment-matrix-v258")) })),
    slots: [...card.querySelectorAll("[data-rig-slot]")].map(node => node.getAttribute("data-rig-slot")),
    modularModels: [...card.querySelectorAll("[data-modular-model]")].map(node => node.getAttribute("data-modular-model")),
    handAssemblies: [...card.querySelectorAll('[data-modular-model="lasershot-cyber-claw"]')].map(node => ({
      cssZIndex: getComputedStyle(node).zIndex,
      partZIndexes: [...node.querySelectorAll('[data-rig-slot^="produced-wristblades-lasershot-cyber-claw-"]')]
        .map(part => getComputedStyle(part.parentElement).zIndex),
    })),
    errors: card.querySelectorAll("[data-user-variant-error], [data-official-equipment-error-v258], [data-lasershot-retry-v258]").length,
  })));
  for (const kind of ["boar", "jungle", "city", "lasershot", "feral"]) {
    scenario = kind; console.log(JSON.stringify({ stage: "DOM-equipment", kind }));
    await page.goto(`${origin}/?kind=${kind}`, { waitUntil: "domcontentloaded" });
    if (["boar", "jungle", "city"].includes(kind)) await page.waitForFunction(count =>
      document.querySelectorAll('[data-mode="closed"] [data-official-equipment-v258], [data-mode="open"] [data-official-equipment-v258]').length === count,
    kind === "boar" ? 4 : 8);
    if (kind === "lasershot") await page.waitForFunction(() => document.querySelectorAll('[data-modular-model="lasershot-cyber-claw"]').length === 4);
    await page.waitForFunction(() => [...document.images].every(image => image.complete && image.naturalWidth > 0));
    const evidence = await observe();
    for (const card of evidence) {
      assert.equal(card.errors, 0);
      if (card.mode === "baseline") { assert.equal(card.equipment.length, 0); continue; }
      if (["jungle", "city"].includes(kind)) {
        assert.equal(card.equipment.find(layer => layer.id.endsWith("-lid")).face, card.mode === "open" ? "interior" : "exterior");
        assert.ok(card.equipment.every(layer => /^\d+$/.test(layer.cssZIndex) && Number(layer.cssZIndex) >= 48), "source paint order must survive CSS parsing");
        assert.ok(!card.slots.includes("user-variant-gauntlet-front") && !card.slots.includes("gauntlet-base") && !card.slots.includes("gauntlet-lid"));
      }
      if (kind === "lasershot") {
        assert.ok(card.modularModels.includes("lasershot-cyber-claw"));
        assert.ok(!card.slots.some(slot => /(^|-)hand-back$|(^|-)glove-back$/.test(slot)), "old back hand/glove must be replaced");
        assert.equal(card.handAssemblies.length, 1);
        assert.equal(card.handAssemblies[0].cssZIndex, "31", "the articulated hand owns one valid depth group");
        assert.equal(card.handAssemblies[0].partZIndexes.length, 9);
        assert.ok(card.handAssemblies[0].partZIndexes.every(value => /^-?\d+$/.test(value)),
          "all nine piece depths must survive CSS parsing inside their hand group");
      }
      assert.equal(card.appearance.userVariant?.variantId ?? null, card.body === "native" ? null : "observations-spiked-tail");
    }
    await capture(kind); results.push({ name: kind, status: "PASS", evidence });
  }
  scenario = "boar-with-inactive-city-source-failure"; outage = true;
  await page.goto(`${origin}/?kind=boar&gate=jungle-hunter&inactiveCity=1`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelectorAll('[data-official-equipment-v258="boar-chest-v258-body"]').length === 4);
  await page.waitForFunction(() => [...document.images].every(image => image.complete && image.naturalWidth > 0));
  await page.waitForLoadState("networkidle");
  const independentEvidence = await observe();
  for (const card of independentEvidence.filter(card => card.mode !== "baseline")) {
    assert.equal(card.errors, 0, "an inactive source cannot block an active equipment choice");
    assert.deepEqual(card.equipment.map(layer => layer.id), ["boar-chest-v258-body"]);
    assert.equal(card.appearance.officialSelectionsV181.gauntlet, "v183-city-gauntlet-city-hunter-gauntlet-ouvrant");
    assert.equal(card.appearance.officialSelectionsV181["armure-piece"], "armure-piece-necaother-boar-plastron-amovible-neca");
    assert.ok(card.slots.includes(card.body === "native" ? "gauntlet-base" : "user-variant-gauntlet-front"),
      "the actually equipped Jungle or original modular wrist unit remains present");
  }
  const inactiveRequests = requests.filter(request => request.scenario === scenario &&
    (request.path.includes("city-wrist-computer") || request.path === failedSource));
  assert.deepEqual(inactiveRequests, [], "no City source is requested when only Boar is active");
  results.push({ name: scenario, status: "PASS", evidence: independentEvidence, inactiveSourceRequests: inactiveRequests });
  await capture(scenario); outage = false;
  scenario = "city-wrong-equipped-model";
  await page.goto(`${origin}/?kind=city&gate=jungle-hunter`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.images].every(image => image.complete && image.naturalWidth > 0));
  assert.equal(await page.locator("[data-official-equipment-v258]").count(), 0);
  results.push({ name: scenario, status: "PASS", evidence: await observe() }); await capture(scenario);
  scenario = "city-source-failure"; outage = true;
  await page.goto(`${origin}/?kind=city`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelectorAll("[data-official-equipment-error-v258]").length === 4);
  // V259: only the closed assembly needs the failed exterior. The open cuff
  // and its healthy interior stay visible, matching the Canvas readiness gate.
  await page.waitForFunction(() => document.querySelectorAll('[data-mode="open"] [data-official-equipment-v258]').length === 4);
  assert.equal(await page.locator("[data-official-equipment-v258]").count(), 4);
  const fallbackEvidence = await observe();
  for (const card of fallbackEvidence.filter(card => card.mode !== "baseline")) {
    const oldCuff = card.body === "native" ? "gauntlet-base" : "user-variant-gauntlet-front";
    if (card.mode === "closed") assert.ok(card.slots.includes(oldCuff),
      "the real prior piece stays present when its replacement exterior is unavailable");
    else {
      assert.equal(card.equipment.length, 2);
      assert.equal(card.equipment.find(layer => layer.id.endsWith("-lid")).face, "interior");
      assert.equal(card.slots.includes(oldCuff), false);
    }
  }
  results.push({ name: scenario, status: "PASS", evidence: fallbackEvidence }); await capture(scenario);
  outage = false; scenario = "city-source-retry";
  for (const card of await page.locator('article:not([data-mode="baseline"])').all()) {
    await card.locator("[data-official-equipment-retry-v258]").click();
  }
  // Healthy open assemblies remain mounted while their optional exterior
  // retries. Layer count alone no longer proves that every request settled.
  await page.waitForFunction(() => document.querySelectorAll("[data-official-equipment-v258]").length === 8
    && document.querySelectorAll("[data-official-equipment-error-v258]").length === 0);
  assert.equal(await page.locator("[data-official-equipment-error-v258]").count(), 0);
  results.push({ name: scenario, status: "PASS", evidence: await observe() }); await capture(scenario);
  assert.deepEqual(errors, []); assert.deepEqual(unexpectedMissing, []);
} catch (error) { failure = String(error); process.exitCode = 1; }
finally {
  await browser?.close(); server?.closeAllConnections(); if (server) await new Promise(done => server.close(done));
  const changedSources = [];
  for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) changedSources.push(path);
  const report = { scope: "Production HunterRigPreview on native and Spiked Tail bodies; real equipped gauntlet, both lid faces, independent active/inactive source loading, hand replacement and nine valid piece depths, real HTTP source failure/retry. No campaign or artistic 1:1 certification.",
    startedAt, finishedAt: new Date().toISOString(), status: failure ? "FAIL" : "PASS", failure,
    results, captures, errors, unexpectedMissing, requests, sourceHashes, changedSources, bundleSha256: sha(js), assets: Object.fromEntries(assets) };
  await writeFile(resolve(attempt, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await writeFile(resolve(output, "latest-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, scenarios: results.map(({ name, status }) => ({ name, status })),
    images: captures.length, assets: assets.size, errors, unexpectedMissing, changedSources, failure }));
}
