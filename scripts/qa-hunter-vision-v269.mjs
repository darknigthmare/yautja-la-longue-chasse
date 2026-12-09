#!/usr/bin/env node
/** Native per-part spectra through the exact shared production compositor. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { createPinnedNativePublicServerV94 } from "./qa-native-public-server-v94-20261203.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = path.resolve(root, "production/continuity-20261208-v269/hunter-vision");
await mkdir(out, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex"), sources = {};
const built = await build({ absWorkingDir: root, entryPoints: ["tests/browser/hunter-vision-v269.fixture.tsx"], bundle: true, write: false,
  format: "esm", platform: "browser", jsx: "automatic", outfile: "fixture.js", logLevel: "silent", external: ["/game/*"], define: { "process.env.NODE_ENV": '"production"' },
  plugins: [{ name: "executed-source", setup(builder) { builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, async args => {
    if (!args.path.startsWith(root) || args.path.includes("/node_modules/")) return;
    const bytes = await readFile(args.path); sources[path.relative(root, args.path)] = sha(bytes);
    return { contents: bytes, loader: args.path.endsWith(".module.css") ? "local-css" : args.path.split(".").pop() };
  }); } }],
});
const js = built.outputFiles.find(file => file.path.endsWith(".js")), css = built.outputFiles.find(file => file.path.endsWith(".css"));
const native = createPinnedNativePublicServerV94({ root }), errors = [];
const report = { status: "RUNNING", scope: "Six real native modular morphologies in four spectra, mud, charge and residual heat. Authored signatures, no physical temperatures or artistic 1:1 certification.", sourceSha256: sources, bundleSha256: sha(js.contents), checks: [], captures: [], observed: [] };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost").pathname;
  if (url === "/fixture.js") { res.writeHead(200, { "content-type": "text/javascript" }); res.end(js.contents); }
  else if (url === "/fixture.css") { res.writeHead(200, { "content-type": "text/css" }); res.end(css?.contents ?? ""); }
  else if (url === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>
body{margin:0;background:#0d1715;color:#edf2eb;font:14px system-ui}main{max-width:1140px;margin:auto;padding:20px}h1{font-size:23px;margin:0 0 8px}p{color:#bac7bd}#sheets{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}figure{margin:0;background:#172521;border:1px solid #344d41;border-radius:8px;overflow:hidden}canvas{display:block;width:100%;height:auto}figcaption{padding:10px;min-height:34px;background:#1f302a;font-size:12px} @media(max-width:600px){#sheets{grid-template-columns:repeat(2,minmax(0,1fr))}main{padding:12px}}
</style><main><h1>Signatures par pièce du chasseur</h1><p>Sprites du jeu, mêmes pièces et même pose. La palette suit les matériaux et l’état de l’équipement.</p><div id="sheets"></div></main><script type="module" src="/fixture.js"></script>`); }
  else if (!await native.serve(req, res)) { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser, page;
try {
  for (const morph of ["classic", "elder", "super", "feral", "huntress", "young"]) {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH ?? "/tmp/chromium", args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
    page = await browser.newPage({ viewport: { width: 1180, height: 980 } });
    page.on("pageerror", error => errors.push(error.message)); native.observe(page, origin);
    await page.goto(`${origin}/?morph=${morph}`, { timeout: 120000 });
    await page.waitForFunction(() => window.hunterVisionV269?.ready, null, { timeout: 120000 });
    const state = await page.evaluate(() => window.hunterVisionV269);
    assert.equal(state.failure, undefined); const result = state.result;
    report.observed.push(result);
    assert.equal(result.morph, morph); assert.deepEqual(result.missingAssets, []);
    for (const [mode, alpha] of Object.entries(result.alphaComparisons)) {
      assert.ok(alpha.intersectionOverUnion > .99, `${morph}/${mode}: native silhouette must be preserved`);
      assert.ok(Math.abs(alpha.coverageRatio - 1) < .01 && alpha.normalizedError < .015, `${morph}/${mode}: bounded resampling may only change antialiased edge pixels`);
    }
    assert.equal(result.naturalRestored, true);
    assert.equal(result.noDoubleConversion, true); assert.equal(result.sourceUnchanged, true);
    assert.ok(result.summaries.thermal.warm > 500 && result.summaries.thermal.cold > 500);
    assert.ok(result.summaries.mud.warm < result.summaries.thermal.warm * .25);
    assert.ok(result.cooled.warm < result.summaries.thermal.warm * .1);
    assert.ok(result.summaries.unmasked.warm > 500, "An observed hunter removing its mask must not disable the observer's vision");
    assert.ok(result.chargePixels > 50 && result.residualPixels > 50);
    assert.ok(result.cache.pixels <= result.cache.budgetPixels);
    assert.deepEqual(result.disposedCanvas, [1, 1]);
    const file = `${morph}.png`, png = await page.locator("main").screenshot();
    await writeFile(path.join(out, file), png); report.captures.push({ file, sha256: sha(png) });
    report.checks.push({ name: morph, status: "PASS", evidence: result }); console.log("PASS " + morph);
    if (morph === "classic") {
      await page.setViewportSize({ width: 390, height: 844 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({ path: path.join(out, "mobile-390.png"), fullPage: true });
    }
    await browser.close(); browser = undefined;
  }
  assert.deepEqual(errors, []); native.assertSuccessful(); report.status = "PASS";
} catch (error) {
  report.status = "FAIL"; report.failure = String(error.stack ?? error); console.error(report.failure); process.exitCode = 1;
  await page?.screenshot({ path: path.join(out, "failure.png"), fullPage: true }).catch(() => {});
} finally {
  report.errors = errors; report.native = native.evidence();
  await writeFile(path.join(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
