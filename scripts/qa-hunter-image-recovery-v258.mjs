/** Actual rig retry, real PNGs and controllable loopback HTTP failures. */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(root, process.env.HUNTER_RECOVERY_REPORT_DIR ?? "production/freeroam-continuation-v258/image-recovery");
await mkdir(output, { recursive: true });
const startedAt = new Date().toISOString();
const attempt = resolve(output, "attempts", startedAt.replace(/[:.]/g, "-")); await mkdir(attempt, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/hunter-image-recovery-v258.fixture.tsx"],
  bundle: true, write: false, platform: "browser", format: "iife", jsx: "automatic", target: "es2022", logLevel: "silent",
  metafile: true, outfile: "/tmp/yautja-image-recovery-v258/fixture.js", external: ["/game/*", "/assets/*"] });
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceHashes = Object.fromEntries(await Promise.all(Object.keys(bundle.metafile.inputs)
  .filter(path => !path.startsWith("node_modules/")).map(async path => [path, sha(await readFile(resolve(root, path)))])));
const exec = promisify(execFile), cache = new Map(), waiters = [], requests = [], unexpectedMissing = [], errors = [], results = [], captures = [];
let reads = 0, target = "", mode = "missing", releaseHeld;
async function sourceBytes(path) {
  let pending = cache.get(path);
  if (!pending) {
    pending = readFile(resolve(root, "public", "." + path)).catch(async () => {
      if (reads >= 2) await new Promise(done => waiters.push(done)); else reads++;
      try {
        return (await exec("git", ["show", `HEAD:public${path}`], { cwd: root, encoding: "buffer", maxBuffer: 32 * 1024 * 1024 })).stdout;
      } finally { const next = waiters.shift(); if (next) next(); else reads--; }
    });
    cache.set(path, pending);
  }
  return pending;
}
let browser, server, failure;
try {
  server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost"), path = decodeURIComponent(url.pathname);
    const entry = { path, query: url.search, status: null, target: path === target, mode }; requests.push(entry);
    const send = (status, type, bytes) => {
      entry.status = status;
      if (!response.destroyed) { response.writeHead(status, { "content-type": type, "cache-control": "no-store" }); response.end(bytes); }
    };
    if (path === "/") return send(200, "text/html; charset=utf-8", '<!doctype html><meta charset="utf-8"><title>Hunter recovery V258</title><link rel="stylesheet" href="/qa.css"><style>body{background:#15251d;color:#eef8e9;font:16px Arial;margin:24px}button,select{font:inherit;margin:6px;padding:8px} [data-hunter-rig]{display:block;background:#24382e;border:1px solid #769080}output[hidden]{display:none}</style><div id="root"></div><script src="/qa.js"></script>');
    if (path === "/qa.js") return send(200, "text/javascript; charset=utf-8", js.contents);
    if (path === "/qa.css") return send(200, "text/css; charset=utf-8", css?.contents ?? "");
    if (path === "/favicon.ico") return send(204, "text/plain", "");
    const file = resolve(root, "public", "." + path);
    if (!file.startsWith(resolve(root, "public") + sep)) return send(400, "text/plain", "");
    if (path === target && mode === "missing") return send(503, "text/plain", "Controlled outage");
    if (path === target && mode === "hold") {
      await new Promise(done => { releaseHeld = done; });
      if (response.destroyed) return;
    }
    try { send(200, ({ ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" })[extname(path)] ?? "application/octet-stream", await sourceBytes(path)); }
    catch { unexpectedMissing.push(path); send(404, "text/plain", "Missing native source"); }
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--single-process", "--disable-gpu"] });
  const page = await browser.newPage({ viewport: { width: 850, height: 900 } });
  page.on("pageerror", error => errors.push(String(error))); page.setDefaultTimeout(60000);
  for (const body of ["observations-spiked-tail", "observations-hornhead"]) {
    console.log(JSON.stringify({ stage: "real-rig-retry", body }));
    target = `/assets/user-variants/${body}/torso.png`; mode = "missing";
    await page.goto(`${origin}/?body=${body}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.locator('[data-user-variant-status="asset-error-legacy-fallback"]').waitFor();
    // Let the fallback's own network work finish before testing an explicit
    // retry. Sparse Git hydration is not part of the production HTTP deadline.
    await page.locator("[data-hunter-rig] img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
    const appearance = await page.locator("[data-appearance]").textContent();
    const before = requests.length; mode = "ready";
    await page.locator("[data-user-variant-retry]").click();
    await page.locator('[data-user-variant-status="modular"]').waitFor();
    await page.locator('[data-rig-slot="user-variant-torso"]').evaluate(async image => {
      await image.decode(); if (!image.naturalWidth || !image.naturalHeight) throw new Error("Empty torso after retry");
    });
    assert.equal(await page.locator("[data-appearance]").textContent(), appearance);
    assert.ok(requests.slice(before).some(request => request.path === target && request.status === 200 && !request.query));
    assert.ok(requests.filter(request => request.path === target).every(request => request.query === ""));
    const capture = resolve(attempt, `${body}-recovered.png`); await page.screenshot({ path: capture });
    captures.push({ path: relative(root, capture), sha256: sha(await readFile(capture)) });
    results.push({ name: `${body}: actual fallback, HTTP retry, decoded torso, selection preserved`, status: "PASS" });
  }

  console.log(JSON.stringify({ stage: "selection-cancels-pending-recovery" }));
  target = "/assets/user-variants/observations-spiked-tail/torso.png"; mode = "missing";
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  await page.locator('[data-user-variant-status="asset-error-legacy-fallback"]').waitFor();
  await page.locator("[data-hunter-rig] img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
  mode = "hold"; await page.locator("[data-user-variant-retry]").click();
  await page.locator('[data-user-variant-retry-status="loading"]').waitFor();
  const heldDeadline = Date.now() + 20000;
  while (!releaseHeld && Date.now() < heldDeadline) await new Promise(done => setTimeout(done, 10));
  assert.ok(releaseHeld, "the deliberate retry must reach the held source before its resource deadline");
  await page.locator("[data-body]").selectOption("observations-hornhead");
  await page.locator('[data-user-variant="observations-hornhead"][data-user-variant-status="modular"]').waitFor();
  releaseHeld(); mode = "ready";
  await page.locator('[data-rig-slot="user-variant-torso"]').evaluate(image => image.decode());
  assert.equal(await page.locator('[data-user-variant-status="asset-error-legacy-fallback"]').count(), 0);
  results.push({ name: "Changing body cancels pending recovery without contaminating the new rig", status: "PASS" });
  assert.deepEqual(errors, []); assert.deepEqual(unexpectedMissing, []);
} catch (error) { failure = String(error); process.exitCode = 1; }
finally {
  releaseHeld?.(); await browser?.close();
  server?.closeAllConnections(); if (server) await new Promise(done => server.close(done));
  const changedSources = [];
  for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) changedSources.push(path);
  const report = { scope: "Actual HunterRigPreview, native sources, explicit HTTP outage/recovery. Not full-game or artistic 1:1 validation.",
    startedAt, finishedAt: new Date().toISOString(), status: failure ? "FAIL" : "PASS", failure, results,
    captures, errors, unexpectedMissing, requests, sourceHashes, changedSources };
  await writeFile(resolve(attempt, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await writeFile(resolve(output, "latest-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, results, errors, unexpectedMissing, changedSources, failure }));
}
