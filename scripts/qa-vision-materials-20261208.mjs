#!/usr/bin/env node
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { createPinnedNativePublicServerV94 } from "./qa-native-public-server-v94-20261203.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = path.resolve(root, "production/restoration-20261208/vision");
await mkdir(out, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex"), sources = {};
const built = await build({ absWorkingDir: root, entryPoints: ["tests/browser/vision-materials.fixture.tsx"], bundle: true, write: false,
  format: "esm", platform: "browser", jsx: "automatic", outfile: "fixture.js", logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' },
  plugins: [{ name: "executed-source", setup(builder) { builder.onLoad({ filter: /\.(tsx?|css)$/ }, async args => {
    if (!args.path.startsWith(root) || args.path.includes("/node_modules/")) return;
    const bytes = await readFile(args.path); sources[path.relative(root, args.path)] = sha(bytes);
    return { contents: bytes, loader: args.path.endsWith(".module.css") ? "local-css" : args.path.endsWith(".css") ? "css" : args.path.endsWith(".tsx") ? "tsx" : "ts" };
  }); } }],
});
const js = built.outputFiles.find(file => file.path.endsWith(".js")), css = built.outputFiles.find(file => file.path.endsWith(".css"));
const native = createPinnedNativePublicServerV94({ root }), errors = [];
const report = { status: "RUNNING", scope: "Canvas spectral adapter and six real native sprites; no film or hardware certification", sourceSha256: sources, bundleSha256: sha(js.contents), checks: [], captures: [] };
const server = createServer(async (req, res) => {
  if (await native.serve(req, res)) return;
  const url = new URL(req.url, "http://localhost").pathname;
  if (url === "/fixture.js") { res.writeHead(200, { "content-type": "text/javascript" }); res.end(js.contents); }
  else if (url === "/fixture.css") { res.writeHead(200, { "content-type": "text/css" }); res.end(css.contents); }
  else { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}*{box-sizing:border-box}</style><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script type="module" src="/fixture.js"></script>'); }
});
server.listen(0, "127.0.0.1"); await once(server, "listening");
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH ?? "/tmp/chromium", args: ["--no-sandbox", "--disable-dev-shm-usage", "--in-process-gpu", "--no-zygote", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1240, height: 980 } });
page.on("pageerror", error => errors.push(error.message)); native.observe(page, origin);
const pass = (name, evidence) => { report.checks.push({ name, status: "PASS", evidence }); console.log("PASS " + name); };
try {
  await page.goto(origin); await page.getByText("Six sprites du jeu chargés.", { exact: true }).waitFor();
  native.assertSuccessful(); pass("six native source sprites loaded", { count: native.evidence().assets.length });
  const probe = await page.evaluate(() => window.visionQA.probe());
  const alpha = values => values.filter((_, i) => i % 4 === 3);
  assert.deepEqual(alpha(probe.cold), alpha(probe.original)); assert.deepEqual(alpha(probe.warm), alpha(probe.original));
  assert.deepEqual(probe.restored, probe.original); assert.equal(probe.sourceUnchanged, true);
  pass("source transparency and exact natural view are preserved", { alpha: alpha(probe.cold) });
  assert.ok(probe.cold[2] > probe.cold[0] * 2); assert.ok(probe.warm[0] > probe.warm[2] * 3);
  assert.deepEqual(probe.crop.slice(0, 4), probe.cold.slice(4, 8)); assert.deepEqual(probe.crop.slice(4, 8), probe.cold.slice(0, 4));
  pass("cold white vegetation, warm beings, cropping and mirrored drawing agree");
  assert.ok(probe.afterCache.cacheHits >= 1); assert.equal(probe.afterCache.rasterizations, probe.afterCulling.rasterizations);
  assert.ok(probe.afterCulling.culledImages >= 1); assert.ok(alpha(probe.outsideComposite).every(value => value === 0));
  assert.ok(probe.finalStats.pixels <= probe.finalStats.budgetPixels);
  pass("cache is bounded and offscreen culling preserves compositing semantics", probe.finalStats);
  assert.notDeepEqual(probe.liveBefore, probe.liveAfter); assert.deepEqual(probe.once.slice(0, 4), [0,0,0,255]);
  pass("live canvases update and an already converted layer is not converted twice");
  for (const mode of ["normal", "thermal", "electro", "predtech"]) {
    await page.locator(`[data-vision-choice="${mode}"]`).click(); await page.locator(`[data-vision-lab="${mode}"]`).waitFor();
    const png = await page.locator("canvas").screenshot(); await writeFile(path.join(out, mode + ".png"), png);
    report.captures.push({ file: mode + ".png", sha256: sha(png) });
  }
  pass("four spectra render the same six native sprites");
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: path.join(out, "mobile-390.png"), fullPage: true });
  pass("vision workshop fits a 390px viewport");
  assert.deepEqual(errors, []); native.assertSuccessful(); report.status = "PASS";
} catch (error) {
  report.status = "FAIL"; report.failure = String(error.stack ?? error); console.error(report.failure); process.exitCode = 1;
  await page.screenshot({ path: path.join(out, "failure.png"), fullPage: true }).catch(() => {});
} finally {
  report.errors = errors; report.native = native.evidence(); await writeFile(path.join(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close(); await new Promise(resolve => server.close(resolve));
}
