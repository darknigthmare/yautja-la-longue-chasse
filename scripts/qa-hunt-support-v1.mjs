/** Native Chromium art check. Run after the final manifest has been imported:
 * node scripts/qa-hunt-support-v1.mjs
 * --build-only compiles the isolated harness without reading unfinished art. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const artifactDirectory = path.join(root, "docs/gameplay");
const workDirectory = path.join(root, "work-local/hunt-support-v1-browser");
const previewPath = path.join(artifactDirectory, "hunt-support-v1-preview.png");
const gameScalePath = path.join(artifactDirectory, "hunt-support-v1-game-scale.png");
const reportPath = path.join(artifactDirectory, "hunt-support-v1-browser-qa.json");
const required = [
  "falconer-flight-right", "falconer-flight-left", "witch-scout-drone-phg",
  "clan-wing-scout-flight-right", "clan-wing-scout-flight-down-right", "clan-wing-scout-perched-right",
  ...["tracker-hound-2010", "assassin-hound-2018"].flatMap(prefix => ["idle-right", "stride-a-right", "stride-b-right", "bite-right"].map(pose => `${prefix}-${pose}`)),
  "chain-link", "chain-clasp", "hound-collar", "wolf-cleaner", "wolf-trace-syringe",
];
const report = {
  schemaVersion: 1,
  scope: "Isolated native Canvas art fixture, real manifest assets and game renderers; not a campaign or canonical-fidelity certification.",
  alphaDiagnosticScope: "Near-pure red/yellow pixel counts are diagnostics only. Transparent RGB and antialiasing can affect counts; inspect composited PNGs at game scale.",
  status: "RUNNING", browser: null, requiredAssets: required, checkedFiles: [], browserErrors: [], failedRequests: [],
};
let server, browser;
await fs.mkdir(workDirectory, { recursive: true });
const bundle = await build({
  absWorkingDir: root, entryPoints: ["scripts/qa-hunt-support-v1.client.ts"], bundle: true, format: "iife",
  globalName: "HuntSupportReviewV1", platform: "browser", target: "es2022", write: false,
});
await fs.writeFile(path.join(workDirectory, "review.js"), bundle.outputFiles[0].text);
if (process.argv.includes("--build-only")) {
  console.log("Hunt support harness compiled; no art or campaign validation was run.");
} else {
  try {
    const manifestBytes = await fs.readFile(path.join(root, "app/game/data/huntSupportArtV1.json"));
    const manifest = JSON.parse(manifestBytes.toString("utf8"));
    report.manifestSha256 = createHash("sha256").update(manifestBytes).digest("hex");
    assert.equal(manifest.schemaVersion, 1);
    assert.ok(Array.isArray(manifest.assets) && manifest.assets.length, "Art manifest is empty");
    const ids = new Set(manifest.assets.map(asset => asset.id));
    assert.equal(ids.size, manifest.assets.length, "Duplicate asset IDs");
    for (const id of required) assert.ok(ids.has(id), `Missing required art: ${id}`);
    const routes = new Map();
    for (const asset of manifest.assets) {
      assert.match(asset.src, /^\/(?!\/)/, `${asset.id}: expected a local public URL`);
      const file = path.resolve(root, "public", `.${asset.src}`);
      assert.ok(file.startsWith(path.join(root, "public") + path.sep), `${asset.id}: invalid public path`);
      assert.ok(Number.isInteger(asset.width) && asset.width > 0 && Number.isInteger(asset.height) && asset.height > 0, `${asset.id}: invalid dimensions`);
      const b = asset.bounds;
      assert.ok(b && [b.x, b.y, b.width, b.height].every(Number.isFinite) && b.x >= 0 && b.y >= 0 && b.width > 0 && b.height > 0 &&
        b.x + b.width <= asset.width && b.y + b.height <= asset.height, `${asset.id}: invalid alpha crop`);
      const bytes = await fs.readFile(file);
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      assert.equal(sha256, asset.sha256, `${asset.id}: PNG differs from recorded manifest`);
      routes.set(asset.src, bytes);
      report.checkedFiles.push({ id: asset.id, sha256, bytes: bytes.length });
    }
    const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,"><title>Revue technique — éclaireurs et molosses</title>
      <style>*{box-sizing:border-box}body{margin:0;background:#f6f5f0;color:#25383a;font:14px/1.45 Arial,sans-serif}main{width:1376px;margin:28px auto}h1{font-size:27px;margin:0 0 7px}h2{font-size:19px;margin:20px 0 5px}h3{font-size:12px;font-weight:600;margin:9px 0 6px}p{margin:5px 0 12px}.eyebrow{letter-spacing:.13em;font-size:10px;font-weight:bold;text-transform:uppercase}.status{border-left:3px solid #6b8f74;padding:8px 12px;background:#e8eee7}canvas{display:block;border:0}.asset-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.asset-card{border:1px solid #c8d0ca;border-radius:4px;padding:8px 9px;background:#fff}.asset-card h3{font-size:10px;overflow-wrap:anywhere;min-height:15px;margin:0 0 7px}.asset-card p{font-size:10px;margin:6px 0 0}.scope{font-size:12px;color:#516165;margin-top:18px;border-top:1px solid #bac5be;padding-top:12px}#game-scale>article{margin-top:8px}</style></head>
      <body><main><p class="eyebrow">Yautja · La Longue Chasse · contrôle des sprites</p><h1>Éclaireurs, molosses et chaîne physique</h1><p>Vrais PNG, vrais renderers Canvas — galerie de revue séparée du jeu.</p><div id="review"></div></main><script src="/review.js"></script></body></html>`;
    server = createServer((request, response) => {
      const pathname = new URL(request.url, "http://127.0.0.1").pathname;
      const asset = routes.get(pathname);
      if (pathname === "/") { response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); response.end(html); }
      else if (pathname === "/review.js") { response.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" }); response.end(bundle.outputFiles[0].text); }
      else if (asset) { response.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "no-store" }); response.end(asset); }
      else { response.writeHead(404); response.end("Not found"); }
    });
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
    const origin = `http://127.0.0.1:${server.address().port}`;
    report.browserExecutable = process.env.CHROMIUM_EXECUTABLE_PATH ?? "/usr/bin/chromium";
    browser = await chromium.launch({ executablePath: report.browserExecutable,
      headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    report.browser = browser.version();
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
    page.on("pageerror", error => report.browserErrors.push(error.message));
    page.on("requestfailed", request => report.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
    await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort("blockedbyclient"));
    await page.goto(origin, { waitUntil: "load" });
    const rendered = await page.evaluate(() => window.HuntSupportReviewV1.renderHuntSupportReviewV1());
    report.rendered = rendered;
    assert.equal(rendered.assets.length, manifest.assets.length);
    for (const asset of rendered.assets) assert.ok(asset.alpha.translucent + asset.alpha.opaque > 0, `${asset.id}: empty alpha image`);
    for (const draw of rendered.draws) assert.equal(draw.drawn, true, `Body not rendered: ${draw.actor}`);
    for (const chain of rendered.chains) {
      assert.deepEqual(chain.missingIds, [], `Missing chain art on ${chain.surface}`);
      assert.equal(chain.linksDrawn, 24, `Chain segment count on ${chain.surface}`);
    }
    for (const scale of rendered.gameScale) {
      assert.equal(scale.canvasWidth, scale.cssWidth, `Game scene was resized on ${scale.surface}`);
      assert.equal(scale.devicePixelRatio, 1);
    }
    for (const scopes of rendered.observationScopes) {
      assert.equal(scopes.scoutShadowBlur, 0, `Scout observation shadow leaked on ${scopes.surface}`);
      assert.equal(scopes.gadgetShadowBlur, 0, `Gadget observation shadow leaked on ${scopes.surface}`);
    }
    assert.deepEqual(report.browserErrors, []);
    assert.deepEqual(report.failedRequests, []);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "Review page overflows its viewport");
    await fs.mkdir(artifactDirectory, { recursive: true });
    await page.screenshot({ path: previewPath, fullPage: true });
    await page.locator("#game-scale").screenshot({ path: gameScalePath });
    report.preview = path.relative(root, previewPath);
    report.gameScalePreview = path.relative(root, gameScalePath);
    report.status = "PASS";
    report.visualReview = "See docs/gameplay/hunt-support-v1-visual-review.md for the separately recorded image inspection; automated PASS covers loading, dimensions, hashes and draw calls only.";
  } catch (error) {
    report.status = "FAIL"; report.error = error instanceof Error ? error.message : String(error); process.exitCode = 1;
  } finally {
    await browser?.close();
    if (server) await new Promise(resolve => server.close(resolve));
    await fs.mkdir(artifactDirectory, { recursive: true });
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2) + "\n");
  }
  console.log(JSON.stringify({ status: report.status, assets: report.checkedFiles.length, browser: report.browser,
    preview: report.preview, gameScalePreview: report.gameScalePreview, report: path.relative(root, reportPath), error: report.error }, null, 2));
}
