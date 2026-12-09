#!/usr/bin/env node
/** Actual Canvas paint semantics, black-backed sprite sheets and spectral scopes. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = path.resolve(root, process.env.YAUTJA_VISION_PAINT_OUTPUT ?? "production/continuity-20261208-v271/vision-paint");
await mkdir(out, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex"), sources = {};
const built = await build({ absWorkingDir: root, entryPoints: ["tests/browser/vision-paint-v271.fixture.ts"], bundle: true, write: false,
  format: "esm", platform: "browser", outfile: "fixture.js", logLevel: "silent",
  plugins: [{ name: "executed-source", setup(builder) { builder.onLoad({ filter: /\.tsx?$/ }, async args => {
    if (!args.path.startsWith(root) || args.path.includes("/node_modules/")) return;
    const bytes = await readFile(args.path); sources[path.relative(root, args.path)] = sha(bytes);
    return { contents: bytes, loader: args.path.endsWith("tsx") ? "tsx" : "ts" };
  }); } }],
});
const js = built.outputFiles[0], errors = [];
const report = { schema: 1, startedAt: new Date().toISOString(), status: "RUNNING",
  scope: "Actual Chromium Canvas: CSS paint alpha, material scopes, native gradient geometry, source preservation, black-backed additive sprite cache and shadows. Deterministic fixtures; not a new artwork, franchise fidelity or GPU performance certification.",
  sourceSha256: sources, bundleSha256: sha(js.contents), checks: [], captures: [] };
const server = createServer((req, res) => {
  if (new URL(req.url, "http://localhost").pathname === "/fixture.js") {
    res.writeHead(200, { "content-type": "text/javascript" }); res.end(js.contents);
  } else {
    res.writeHead(200, { "content-type": "text/html;charset=utf-8" });
    res.end(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contrôle des matériaux de vision V271</title><style>
body{margin:0;background:#0b1413;color:#e9f1ea;font:14px system-ui}main{max-width:1000px;margin:auto;padding:20px}h1{font-size:23px;margin:0 0 8px}p{color:#afc4b8}#sheets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}figure{margin:0;background:#192723;border:1px solid #3c574a;border-radius:6px;overflow:hidden}canvas{display:block;width:100%;height:auto;background:repeating-conic-gradient(#17271f 0 25%,#304739 0 50%) 0/14px 14px}figcaption{padding:10px;font-size:12px;min-height:32px}@media(max-width:600px){main{padding:12px}#sheets{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style><main><h1>Matériaux de vision : peinture, transparence et effets</h1><p>Primitives et pixels de contrôle dans le compositeur du jeu. La signature de l’objet fournit le signal ; sa couleur conserve le détail.</p><div id="sheets"></div></main><script type="module" src="/fixture.js"></script>`);
  }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser, page;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH ?? "/tmp/chromium", args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
  page = await browser.newPage({ viewport: { width: 1080, height: 900 } });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}`, { timeout: 60000 });
  await page.waitForFunction(() => window.visionPaintV271?.ready, null, { timeout: 30000 });
  const state = await page.evaluate(() => window.visionPaintV271);
  report.checks = state.checks ?? []; assert.equal(state.error, undefined, state.error);
  assert.equal(report.checks.length, 6); assert.ok(report.checks.every(check => check.status === "PASS"));
  for (const check of report.checks) console.log("PASS " + check.name);
  const desktop = await page.locator("main").screenshot();
  await writeFile(path.join(out, "paint-materials-desktop.png"), desktop);
  report.captures.push({ file: "paint-materials-desktop.png", sha256: sha(desktop) });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const mobile = await page.screenshot({ fullPage: true });
  await writeFile(path.join(out, "paint-materials-mobile-390.png"), mobile);
  report.captures.push({ file: "paint-materials-mobile-390.png", sha256: sha(mobile) });
  assert.deepEqual(errors, []); report.status = "PASS";
} catch (error) {
  report.status = "FAIL"; report.failure = String(error.stack ?? error); console.error(report.failure); process.exitCode = 1;
  await page?.screenshot({ path: path.join(out, "failure.png"), fullPage: true }).catch(() => {});
} finally {
  report.errors = errors; report.changedDuringCheck = [];
  for (const [file, digest] of Object.entries(sources)) if (sha(await readFile(path.join(root, file))) !== digest) report.changedDuringCheck.push(file);
  if (report.changedDuringCheck.length) { report.status = "FAIL"; process.exitCode = 1; }
  report.finishedAt = new Date().toISOString();
  await writeFile(path.join(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
