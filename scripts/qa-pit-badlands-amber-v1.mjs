/** Actual PIT preview, native PNG decoding and missing-image recovery in Chromium.
 * Component bundle only: this does not certify a full duel, Next delivery or art.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.resolve(process.env.PIT_BADLANDS_QA_OUTPUT ?? path.join(root, "outputs/qa-pit-badlands-20261209"));
mkdirSync(output, { recursive: true });
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceCommit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
const report = { schemaVersion: 1, sourceCommit, passed: false, checks: [], sourceHashes: {}, http: [], pageErrors: [], consoleErrors: [],
  scope: "Actual PitStagePreview and combat arena renderer with the committed PNG over HTTP. No full duel, Next routing, artistic review or 1:1 certification.",
  artisticQualification: false };
const persist = () => writeFileSync(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
persist();
let browser, server, page, deliverImage = true;
try {
  if (process.env.BADLANDS_QA_SOURCE_SHA) assert.equal(sourceCommit, process.env.BADLANDS_QA_SOURCE_SHA);
  const assetPath = "/game/badlands-codex-20261209/amber-cave.png";
  const declarationPath = "dlc/predator-badlands/runtime/new-backdrops.json";
  const declaration = JSON.parse(readFileSync(path.join(root, declarationPath), "utf8")).find(item => item.path === assetPath);
  assert.ok(declaration, "The exact native panorama must be declared");
  assert.equal(declaration.status, "generated-review-pending");
  const native = readFileSync(path.join(root, "public", assetPath));
  assert.equal(digest(native), declaration.sha256);
  report.asset = { path: assetPath, bytes: native.length, sha256: digest(native), status: declaration.status };
  const crystalPath = "/game/badlands-expansion-20261209/amber-stalactite.png";
  const crystalDeclarationPath = "dlc/predator-badlands/runtime/expansion-sprites-20261209.json";
  const crystalDeclaration = JSON.parse(readFileSync(path.join(root, crystalDeclarationPath), "utf8")).sprites.find(item => item.path === crystalPath);
  assert.ok(crystalDeclaration, "The exact crystal required by the arena bank must be declared");
  assert.equal(crystalDeclaration.status, "generated-review-pending");
  const crystal = readFileSync(path.join(root, "public", crystalPath));
  assert.equal(crystal.length, crystalDeclaration.bytes);
  assert.equal(digest(crystal), crystalDeclaration.sha256);
  report.requiredAssets = [report.asset, { path: crystalPath, bytes: crystal.length, sha256: digest(crystal), status: crystalDeclaration.status }];
  const fixture = "tests/browser/pit-badlands-preview-v1.fixture.tsx";
  const bundle = await build({ absWorkingDir: root, entryPoints: [fixture], bundle: true, write: false, outdir: "out",
    jsx: "automatic", platform: "browser", target: "es2022", metafile: true,
    external: ["/game/*"], loader: { ".module.css": "local-css" }, define: { "process.env.NODE_ENV": '"production"' },
  });
  const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
  const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
  assert.ok(js && css);
  const sourcePaths = [...new Set(["scripts/qa-pit-badlands-amber-v1.mjs", declarationPath, crystalDeclarationPath,
    ...Object.keys(bundle.metafile.inputs).filter(file => !file.startsWith("node_modules/"))])].sort();
  report.sourceHashes = Object.fromEntries(sourcePaths.map(file => [file, digest(readFileSync(path.join(root, file)))]));
  report.bundleSha256 = digest(js.contents);
  const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="/fixture.css"><title>Native Badlands preview qualification</title></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
  server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
    const data = url === "/" ? html : url === "/fixture.js" ? js.contents : url === "/fixture.css" ? css.contents
      : url === assetPath && deliverImage ? native : url === crystalPath ? crystal : null;
    const status = data === null ? 404 : 200;
    report.http.push({ path: url, status, bytes: data?.length ?? 0 });
    response.writeHead(status, { "Cache-Control": "no-store", "Content-Type": url.endsWith(".png") ? "image/png"
      : url.endsWith(".js") ? "text/javascript" : url.endsWith(".css") ? "text/css" : "text/html; charset=utf-8" });
    response.end(data ?? "Not found");
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.PIT_QA_CHROMIUM || undefined });
  report.browser = browser.version();
  page = await browser.newPage({ viewport: { width: 1100, height: 720 } });
  page.on("pageerror", error => report.pageErrors.push(String(error)));
  page.on("console", message => {
    if (message.type() !== "error") return;
    const intentionalMissingImage = !deliverImage && message.location().url === base + assetPath && /404/.test(message.text());
    if (!intentionalMissingImage) report.consoleErrors.push(message.text());
  });
  assert.equal((await page.goto(base)).status(), 200);
  const canvas = page.locator('[data-pit-stage-preview="arena-badlands-amber-cave"]');
  await page.waitForFunction(() => document.querySelector("[data-pit-stage-preview]")?.dataset.previewStatus === "ready");
  assert.equal(await canvas.getAttribute("data-preview-planes"), "P0,P4");
  assert.equal(report.http.filter(row => row.status === 200 && row.path === crystalPath).length, 1);
  const pixels = await canvas.evaluate(element => {
    const values = element.getContext("2d").getImageData(0, 0, element.width, element.height).data;
    const colors = new Set(); let opaque = 0;
    for (let i = 0; i < values.length; i += 4 * 97) {
      if (values[i + 3]) opaque++;
      colors.add(`${values[i]},${values[i + 1]},${values[i + 2]},${values[i + 3]}`);
    }
    return { distinctSamples: colors.size, opaqueSamples: opaque };
  });
  assert.ok(pixels.distinctSamples > 64 && pixels.opaqueSamples > 100);
  await canvas.screenshot({ path: path.join(output, "native-panorama.png") });
  report.checks.push({ name: "Both required native PNGs decode over HTTP and the match preview draws exactly P0 and P4", passed: true, pixels });
  deliverImage = false;
  await page.reload();
  await page.waitForFunction(() => document.querySelector("[data-pit-stage-preview]")?.dataset.previewStatus === "failed");
  assert.equal(await canvas.getAttribute("data-preview-planes"), null);
  assert.equal(await page.getByRole("button", { name: "Réessayer l’aperçu" }).isVisible(), true);
  assert.equal(report.http.filter(row => row.status === 404 && row.path === assetPath).length, 1);
  report.checks.push({ name: "The missing native panorama refuses readiness without another arena or a substitute image", passed: true });
  deliverImage = true;
  await page.getByRole("button", { name: "Réessayer l’aperçu" }).click();
  await page.waitForFunction(() => document.querySelector("[data-pit-stage-preview]")?.dataset.previewStatus === "ready");
  assert.equal(await canvas.getAttribute("data-preview-planes"), "P0,P4");
  assert.equal(report.http.filter(row => row.status === 200 && row.path === assetPath).length, 2);
  // The successful crystal can remain in the document's decoded-image cache on retry.
  assert.ok(report.http.filter(row => row.status === 200 && row.path === crystalPath).length >= 2);
  assert.deepEqual(report.http.filter(row => row.status >= 400 && row.path !== assetPath), []);
  assert.deepEqual(report.pageErrors, []); assert.deepEqual(report.consoleErrors, []);
  report.checks.push({ name: "The real retry button reloads the exact panorama and restores native readiness", passed: true });
  report.passed = true;
} catch (error) {
  report.failure = error?.stack ?? String(error);
  if (page) await page.screenshot({ path: path.join(output, "failure.png") }).catch(() => {});
  throw error;
} finally {
  persist();
  await browser?.close();
  if (server?.listening) await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, sourceCommit, report: path.join(output, "report.json") }));
