/** Same production DOM/Canvas graph, with only V265 vs V266 native clip source swapped. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { readPublicAssetV252 } from "./lib/read-public-asset-v252.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)), base = "d64af65411c8f13e2387e2b73c522072e3abfc6f";
const startedAt = new Date().toISOString(), focus = process.argv.includes("--focus");
const output = resolve(root, "production/freeroam-continuation-v266/young-artifact/browser");
const attempt = resolve(output, "attempts", startedAt.replace(/[:.]/g, "-")); await mkdir(attempt, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex"), sourceHashes = {}, assets = {}, captures = [], comparisons = [];
const errors = [], missing = [], clipPath = "app/game/hunterHeadArtV62.ts";
const beforeClip = execFileSync("git", ["show", `${base}:${clipPath}`], { cwd: root });
sourceHashes["scripts/qa-young-limb-browser-v266.mjs"] = sha(readFileSync(fileURLToPath(import.meta.url)));
const bundles = {};
for (const mode of ["before", "after"]) {
  const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/young-limb-clipping-v266.fixture.tsx"],
    bundle: true, write: false, minify: true, format: "esm", jsx: "automatic", platform: "browser", target: "es2022",
    external: ["/game/*", "/assets/*"], outfile: "/tmp/yautja-young-v266/qa.js", logLevel: "silent",
    plugins: [{ name: "exact-source-receipt", setup(builder) { builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
      if (!args.path.startsWith(root) || args.path.includes("/node_modules/")) return;
      const path = relative(root, args.path), bytes = readFileSync(args.path), digest = sha(bytes);
      assert.ok(!sourceHashes[path] || sourceHashes[path] === digest, `Source changed between bundles: ${path}`);
      sourceHashes[path] = digest;
      const extension = extname(args.path).slice(1);
      return { contents: (mode === "before" && path === clipPath ? beforeClip : bytes).toString(),
        loader: extension === "css" ? args.path.endsWith(".module.css") ? "local-css" : "css" : extension };
    }); } }, { name: "biomask-casing", setup(builder) { builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")) })); } }],
  });
  bundles[mode] = { js: bundle.outputFiles.find(file => file.path.endsWith(".js")).contents,
    css: bundle.outputFiles.find(file => file.path.endsWith(".css"))?.contents ?? "" };
}
stop();
const bodies = focus ? ["young"] : ["young", "classic", "elder", "super", "feral", "huntress", "hornhead-life-and-death", "spiked-tail-kenner"];
let browser, page, server, failure, failureEvidence, scenario;
const baselines = new Map();
const viewCases = body => [
  ...["idle", "walk", "climb"].flatMap(pose => [-1, 1].map(facing => ({ pose, facing, phase: .42, mounted: false, tentacle: true }))),
  ...[-1, 1].map(facing => ({ pose: "climb", facing, phase: .42, mounted: true, tentacle: true })),
  ...(body === "young" && !focus ? [0, .25, .5, .75].flatMap(phase => [-1, 1].map(facing => ({ pose: "climb", facing, phase, mounted: false, tentacle: false }))) : []),
];
const capture = async name => {
  const bytes = await page.screenshot({ type: "jpeg", quality: 85 });
  const path = resolve(attempt, name + ".jpg"); await writeFile(path, bytes);
  captures.push({ name, path: relative(root, path), sha256: sha(bytes), bytes: bytes.length });
};
const pixelDifference = async (before, after) => {
  const a = await sharp(before).ensureAlpha().raw().toBuffer(), b = await sharp(after).ensureAlpha().raw().toBuffer();
  assert.equal(a.length, 600 * 650 * 4); assert.equal(a.length, b.length);
  let count = 0, minX = 600, minY = 650, maxX = -1, maxY = -1;
  for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) {
    count++; const x = i / 4 % 600, y = Math.floor(i / 4 / 600);
    minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
  }
  return { changedPixels: count, bbox: count ? [minX, minY, maxX + 1, maxY + 1] : null };
};
try {
  server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost"), path = decodeURIComponent(url.pathname);
    const send = (status, type, content) => { response.writeHead(status, { "content-type": type, "cache-control": "no-store" }); response.end(content); };
    if (path === "/") {
      const mode = url.searchParams.get("clip") === "before" ? "before" : "after";
      return send(200, "text/html; charset=utf-8", `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Young V266</title><link rel="stylesheet" href="/${mode}.css"><style>body{margin:0;background:#0b1411;color:#e6eddf;font:14px system-ui}#root{padding:10px}h1{font-size:21px;margin:0}p{margin:9px 0 12px}main{display:grid;grid-template-columns:600px 600px;gap:12px}.portrait{position:relative;background:#17271f;border:1px solid #465342;border-radius:8px;height:650px;overflow:hidden}.portrait h2{position:absolute;top:8px;left:8px;right:8px;font-size:15px;margin:0;text-align:center;z-index:100}.native-dom{position:absolute;left:174px;top:150px;width:256px;height:384px}.portrait canvas[data-canvas-v266]{display:block;width:600px;height:650px}</style><div id="root"></div><script type="module" src="/${mode}.js"></script></html>`);
    }
    const match = path.match(/^\/(before|after)\.(js|css)$/);
    if (match) return send(200, match[2] === "js" ? "text/javascript" : "text/css", bundles[match[1]][match[2]]);
    if (path === "/favicon.ico") return send(204, "text/plain", "");
    if (!/^\/(game|assets)\//.test(path)) return send(400, "text/plain", "Invalid path");
    const bytes = readPublicAssetV252(root, path);
    if (!bytes) { missing.push({ scenario, path }); return send(404, "text/plain", "Missing original source"); }
    assets[path] = { bytes: bytes.length, sha256: sha(bytes) };
    return send(200, { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg" }[extname(path)] ?? "application/octet-stream", bytes);
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/yautja-v266-browser/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
  for (const body of bodies) for (const mode of ["before", "after"]) {
    scenario = `${body}-${mode}`; console.log(JSON.stringify({ scenario, stage: "start" }));
    const context = await browser.newContext({ viewport: { width: 1240, height: 760 }, deviceScaleFactor: 1 });
    page = await context.newPage(); page.setDefaultTimeout(45000); page.on("pageerror", error => errors.push({ scenario, error: String(error) }));
    await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(`${origin}/?body=${body}&clip=${mode}`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof window.setYoungViewV266 === "function");
    for (const view of viewCases(body)) {
      await page.evaluate(view => window.setYoungViewV266(view), view);
      await page.waitForFunction(view => {
        const evidence = JSON.parse(document.querySelector("[data-evidence]").textContent ?? "null");
        return evidence && JSON.stringify(evidence.view) === JSON.stringify(view) && evidence.readiness.ready === evidence.readiness.selected
          && (!view.tentacle || evidence.tentacleParts === 7);
      }, view);
      await page.waitForFunction(() => [...document.querySelectorAll("[data-dom-v266] img")].every(img => img.complete && img.naturalWidth > 0));
      const evidence = JSON.parse(await page.locator("[data-evidence]").textContent());
      const dom = await page.locator("[data-dom-v266]").evaluate(panel => ["lower-arm-front", "lower-arm-back", "hand-front", "hand-back"].map(part => {
        const img = panel.querySelector(`img[data-rig-slot="body-${part}"]`);
        return { part, src: img ? new URL(img.src).pathname : null, clip: img ? getComputedStyle(img).clipPath : null };
      }));
      for (const row of dom.filter(row => row.src)) assert.equal(row.src, evidence.layers.find(layer => layer.id === "body-" + row.part)?.src, `${scenario}: matched DOM/Canvas native or grip hand sources`);
      if (body === "young" && mode === "after") for (const part of ["lower-arm-front", "lower-arm-back"]) assert.ok(dom.find(row => row.part === part)?.clip.startsWith("polygon("));
      const png = Buffer.from((await page.locator("[data-canvas-v266]").evaluate(canvas => canvas.toDataURL("image/png"))).split(",")[1], "base64");
      const key = JSON.stringify({ body, view }), matrices = evidence.layers.map(layer => [layer.id, layer.src, layer.matrix]);
      if (mode === "before") baselines.set(key, { png, matrices });
      else {
        const before = baselines.get(key); assert.ok(before); assert.deepEqual(matrices, before.matrices, `${body}: body/equipment matrices unchanged`);
        const difference = await pixelDifference(before.png, png);
        if (body !== "young") assert.equal(difference.changedPixels, 0, `${body}: untouched anatomy render remains byte-identical`);
        if (body === "young" && view.pose === "climb" && view.phase === .42) assert.ok(difference.changedPixels > 0, "Original climbing artifacts are actually affected");
        comparisons.push({ body, view, status: "PASS", beforeCanvasSha256: sha(before.png), afterCanvasSha256: sha(png), difference,
          matricesUnchanged: true, ready: evidence.readiness, nativePartClips: evidence.nativePartClips, dom });
      }
      const youngClimb = body === "young" && view.pose === "climb" && view.phase === .42;
      const otherClimb = body !== "young" && mode === "after" && view.pose === "climb" && view.facing === 1 && !view.mounted;
      const youngIdle = body === "young" && mode === "after" && view.pose === "idle" && view.facing === 1;
      if (youngClimb || otherClimb || youngIdle) await capture(`${body}-${mode}-${view.pose}-${view.facing}-${view.mounted ? "grip" : "native"}`);
    }
    await context.close(); console.log(JSON.stringify({ scenario, status: "PASS" }));
  }
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
} catch (error) {
  failure = String(error); process.exitCode = 1;
  if (page) {
    failureEvidence = await page.locator("[data-evidence]").textContent().catch(() => null);
    await capture("failure").catch(() => {});
  }
}
finally {
  const browserVersion = browser ? await browser.version() : null; await browser?.close();
  server?.closeAllConnections(); if (server) await new Promise(done => server.close(done));
  const changedSources = []; for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) changedSources.push(path);
  if (changedSources.length) { failure ??= "Source changed during visual comparison"; process.exitCode = 1; }
  const report = { schemaVersion: 1, version: 266, startedAt, finishedAt: new Date().toISOString(), status: failure ? "FAIL" : "PASS",
    failure, failureEvidence, focus, baseCommit: base, browserVersion, viewport: { width: 1240, height: 760 },
    scope: "Actual HunterRigPreview and traversal Canvas, using the same poses and native/grip hand choices. Before and after bundles differ only in the native clip source module. Original art is served unchanged. Compare unchanged anatomy pixels, source matrices, and visible Young artifacts; no new animation or human 1:1 certification.",
    baselineClipSha256: sha(beforeClip), finalClipSha256: sourceHashes[clipPath], sourceHashes, assets,
    bundleSha256: Object.fromEntries(Object.entries(bundles).map(([key, value]) => [key, sha(value.js)])),
    comparisons, captures, errors, missing, changedSources };
  await writeFile(resolve(attempt, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await writeFile(resolve(output, focus ? "exploratory-report.json" : "latest-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, comparisons: comparisons.length, captures: captures.length, errors, missing, changedSources, failure }));
}
