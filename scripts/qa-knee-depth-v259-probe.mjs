/** Actual optional-equipment decoding, DOM failure and mounted pass recovery. */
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
const output = resolve(root, "production/freeroam-continuation-v259/knee-depth-probe");
const startedAt = new Date().toISOString(), attempt = resolve(output, "attempts", startedAt.replace(/[:.]/g, "-"));
await mkdir(attempt, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceHashes = {}, assets = new Map(), requests = [], unexpectedMissing = [], errors = [], results = [], captures = [];
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/equipment-readiness-v259.fixture.tsx"],
  bundle: true, write: false, format: "esm", jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/equipment-readiness-v259/fixture.js", logLevel: "silent",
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
const exec = promisify(execFile), cache = new Map(), waiters = [], outages = new Set();
let reads = 0, scenario = "";
const cityExterior = "/assets/official-equipment-v258/city-computer-lid-exterior.png";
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
let browser, server, page, failure, failureEvidence;
try {
  server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost"), path = decodeURIComponent(url.pathname);
    const entry = { scenario, path, status: null, intentionalOutage: outages.has(path) }; requests.push(entry);
    const send = (status, type, bytes) => { entry.status = status;
      if (!response.destroyed) { response.writeHead(status, { "content-type": type, "cache-control": "no-store" }); response.end(bytes); } };
    if (path === "/") return send(200, "text/html; charset=utf-8", '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Équipements indépendants V259</title><link rel="stylesheet" href="/qa.css"><style>body{margin:0;background:#09110f;color:#e5efde;font:14px system-ui}#root{max-width:1180px;margin:auto;padding:16px}h1{font-size:23px;margin:6px 0}main{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}article{background:#15231d;border:1px solid #35443b;border-radius:8px;overflow:hidden}h2{font-size:14px;margin:10px 12px}.portrait{position:relative;width:100%;height:650px}nav{padding:10px;display:flex;gap:12px}button{padding:7px;cursor:pointer}</style><div id="root"></div><script type="module" src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript; charset=utf-8", js);
    if (path === "/qa.css") return send(200, "text/css; charset=utf-8", css);
    if (path === "/favicon.ico") return send(204, "text/plain", "");
    const file = resolve(root, "public", "." + path);
    if (!/^\/(game|assets)\//.test(path) || path.includes("\\") || !file.startsWith(resolve(root, "public") + sep)) return send(400, "text/plain", "Invalid fixture source");
    if (entry.intentionalOutage) return send(503, "text/plain", "Controlled optional source outage");
    try { const bytes = await sourceBytes(path); assets.set(path, { bytes: bytes.length, sha256: sha(bytes) }); send(200, types[extname(path)] ?? "application/octet-stream", bytes); }
    catch { unexpectedMissing.push(path); send(404, "text/plain", "Missing native source"); }
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--single-process", "--disable-gpu"] });
  page = await browser.newPage({ viewport: { width: 1240, height: 1000 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(String(error))); page.setDefaultTimeout(30000);
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const count = selector => page.locator(selector).count();
  const ids = {
    boar: '[data-official-equipment-v258="boar-chest-v258-body"]',
    city: '[data-official-equipment-v258="city-wrist-computer-v258-body"]',
    left: '[data-official-equipment-v258="jungle-knee-left-v259-back"]',
    right: '[data-official-equipment-v258="jungle-knee-right-v259-front"]',
  };
  const wait = async (expected, failures = 0) => {
    await page.waitForFunction(({ selectors, expected, failures }) => Object.entries(expected)
      .every(([key, value]) => document.querySelectorAll(selectors[key]).length === value)
      && document.querySelectorAll('[data-official-equipment-error-v258]').length === failures,
    { selectors: ids, expected, failures });
    await page.waitForFunction(() => [...document.images].every(image => image.complete && image.naturalWidth > 0));
  };
  const observe = () => page.locator("article").evaluateAll(cards => cards.map(card => ({
    body: card.getAttribute("data-body"), bare: card.getAttribute("data-bare"),
    appearance: JSON.parse(card.querySelector("[data-appearance]").textContent),
    mountStatus: card.querySelector("[data-mounted-status]")?.getAttribute("data-mounted-status") ?? null,
    equipment: [...card.querySelectorAll("[data-official-equipment-v258]")].map(node => ({
      id: node.getAttribute("data-official-equipment-v258"), face: node.getAttribute("data-official-equipment-face-v258"),
      pass: node.closest("[data-mounted-pass]")?.getAttribute("data-mounted-pass") ?? "all",
      cssZIndex: getComputedStyle(node).zIndex, matrix: JSON.parse(node.getAttribute("data-official-equipment-matrix-v258")),
    })),
    slots: [...card.querySelectorAll("[data-rig-slot]")].map(node => node.getAttribute("data-rig-slot")),
    failures: card.querySelectorAll("[data-official-equipment-error-v258]").length,
  })));
  const record = async () => {
    const evidence = await observe(), bytes = await page.screenshot({ fullPage: true });
    const path = resolve(attempt, `${scenario}.png`); await writeFile(path, bytes);
    captures.push({ name: scenario, path: relative(root, path), sha256: sha(bytes) });
    results.push({ name: scenario, status: "PASS", evidence });
    console.log(JSON.stringify({ scenario, status: "PASS" }));
  };
  const recover = async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const before = await count("[data-official-equipment-retry-v258]"); if (!before) break;
      await page.locator("[data-official-equipment-retry-v258]").first().click();
      assert.equal(await count(ids.boar), 2, "healthy Boar stays visible during a source retry");
      await page.waitForFunction(previous => document.querySelectorAll("[data-official-equipment-retry-v258]").length < previous, before);
    }
  };
  scenario = "city-active-exterior-outage"; outages.add(cityExterior);
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  await wait({ boar: 2, city: 0, left: 2, right: 2 }, 2); await record();
  scenario = "city-open-uses-healthy-interior";
  await page.locator("[data-toggle-open]").click(); await wait({ boar: 2, city: 2, left: 2, right: 2 }, 2);
  assert.equal(await count('[data-official-equipment-face-v258="interior"]'), 2); await record();
  await page.locator("[data-toggle-open]").click(); await wait({ boar: 2, city: 0, left: 2, right: 2 }, 2);
  scenario = "city-closed-recovered"; outages.clear(); await recover();
  await wait({ boar: 2, city: 2, left: 2, right: 2 }); await record();
  await page.waitForLoadState("networkidle");
  const depthEvidence = await page.locator('[data-body="native"]').evaluate(card => {
    const knee = card.querySelector('[data-official-equipment-v258="jungle-knee-right-v259-front"]');
    const foot = card.querySelector('[data-rig-slot="body-foot-front"]');
    const footLayer = foot.closest('[data-rig-placement]') ?? foot;
    const rect = node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
    return { kneeZ: getComputedStyle(knee).zIndex, footZ: getComputedStyle(footLayer).zIndex,
      kneePrecedesFoot: !!(knee.compareDocumentPosition(footLayer) & Node.DOCUMENT_POSITION_FOLLOWING),
      footSource: foot.getAttribute("src"), footBounds: rect(foot), kneeImageBounds: rect(knee.querySelector("image")),
      matrix: JSON.parse(knee.getAttribute("data-official-equipment-matrix-v258")),
      placement: footLayer.getAttribute("style") };
  });
  assert.equal(depthEvidence.kneeZ, "42"); assert.equal(depthEvidence.footZ, "42");
  assert.equal(depthEvidence.kneePrecedesFoot, true);
  await writeFile(resolve(attempt, "depth-evidence.json"), JSON.stringify(depthEvidence, null, 2) + "\n");
  scenario = "native-front-depth43-dom-comparison";
  await page.locator('[data-body="native"] [data-official-equipment-v258="jungle-knee-right-v259-front"]').evaluate(node => { node.style.zIndex = "43"; });
  assert.equal(await page.locator('[data-body="native"] [data-official-equipment-v258="jungle-knee-right-v259-front"]').evaluate(node => getComputedStyle(node).zIndex), "43");
  await record();
  scenario = "native-front-depth43-without-foot";
  await page.locator('[data-body="native"] [data-rig-slot="body-foot-front"]').evaluate(node => { node.style.visibility = "hidden"; });
  await record();
  await page.locator('[data-body="native"] [data-rig-slot="body-foot-front"]').evaluate(node => { node.style.visibility = ""; });
  scenario = "native-front-depth43-without-front-arm";
  await page.locator('[data-body="native"] [data-rig-slot]').evaluateAll(nodes => nodes.filter(node => /(?:upper-arm|lower-arm|hand)-front$/.test(node.getAttribute("data-rig-slot"))).forEach(node => { node.style.visibility = "hidden"; }));
  await record();
  await page.locator('[data-body="native"] [data-rig-slot]').evaluateAll(nodes => nodes.filter(node => /(?:upper-arm|lower-arm|hand)-front$/.test(node.getAttribute("data-rig-slot"))).forEach(node => { node.style.visibility = ""; }));
  scenario = "native-front-depth60-dom-comparison";
  await page.locator('[data-body="native"] [data-official-equipment-v258="jungle-knee-right-v259-front"]').evaluate(node => { node.style.zIndex = "60"; });
  await record();
  await page.locator('[data-body="native"] [data-official-equipment-v258="jungle-knee-right-v259-front"]').evaluate(node => { node.style.zIndex = "43"; });
  for (const slot of ["body-upper-arm-front", "net-upper-arm-front", "body-lower-arm-front", "net-lower-arm-front", "body-hand-front", "net-hand-front"]) {
    const node = page.locator(`[data-body="native"] [data-rig-slot="${slot}"]`);
    if (!await node.count()) continue;
    scenario = `native-front-depth43-without-${slot}`;
    await node.evaluate(node => { node.style.visibility = "hidden"; }); await record();
    await node.evaluate(node => { node.style.visibility = ""; });
  }
  assert.deepEqual(errors, []); assert.deepEqual(unexpectedMissing, []);
} catch (error) {
  failure = String(error); process.exitCode = 1;
  if (page) {
    failureEvidence = await page.locator("article").evaluateAll(cards => cards.map(card => ({
      body: card.getAttribute("data-body"),
      mount: [...card.querySelectorAll("[data-mounted-status]")].map(node => ({ status: node.getAttribute("data-mounted-status"), error: node.getAttribute("data-mounted-load-error") })),
      equipment: [...card.querySelectorAll("[data-official-equipment-v258]")].map(node => node.getAttribute("data-official-equipment-v258")),
      failures: [...card.querySelectorAll("[data-official-equipment-error-v258], [data-user-variant-error]")].map(node => node.textContent),
      incompleteImages: [...card.querySelectorAll("img")].filter(image => !image.complete || !image.naturalWidth).map(image => image.src),
    })));
    const bytes = await page.screenshot({ fullPage: true }), path = resolve(attempt, "failure.png");
    await writeFile(path, bytes); captures.push({ name: "failure", path: relative(root, path), sha256: sha(bytes) });
  }
}
finally {
  await browser?.close(); server?.closeAllConnections(); if (server) await new Promise(done => server.close(done));
  const changedSources = [];
  for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) changedSources.push(path);
  const report = { scope: "Targeted depth diagnosis on actual HunterRigPreview; native front knee compared at original z42 and DOM-only z43. No production source changed by this probe.",
    startedAt, finishedAt: new Date().toISOString(), status: failure ? "FAIL" : "PASS", failure, failureEvidence,
    results, captures, errors, unexpectedMissing, requests, sourceHashes, changedSources, bundleSha256: sha(js), assets: Object.fromEntries(assets) };
  await writeFile(resolve(attempt, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await writeFile(resolve(output, "latest-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, scenarios: results.length, captures: captures.length,
    assets: assets.size, errors, unexpectedMissing, changedSources, failure }));
}
