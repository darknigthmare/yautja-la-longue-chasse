/** Browser proof of the production workshop, real harvest/reducers and actual art. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, process.env.CONSERVATION_QA_OUTPUT ?? "outputs/qa-trophy-conservation-v271");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/trophy-conservation-v271.fixture.tsx"],
  bundle: true, write: false, metafile: true, platform: "browser", target: "es2022", jsx: "automatic",
  outfile: "/tmp/trophy-conservation-v271/fixture.js", logLevel: "silent" });
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Atelier V271</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:20px;background:#09110f;color:#e4e9dc;font:15px Arial,sans-serif}main{max-width:980px;margin:auto}h1{font-size:23px}.controls{display:flex;flex-wrap:wrap;gap:8px}button{font:inherit;background:#20372c;color:#e6ead9;border:1px solid #72856c;padding:9px;cursor:pointer}output{display:block;max-height:80px;overflow:auto;font:11px monospace;overflow-wrap:anywhere;color:#96ae9a}@media(max-width:500px){body{padding:10px}}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const publicRoot = resolve(root, "public"), assets = new Map(), missing = new Set();
const server = createServer((request, response) => {
  const path = new URL(request.url || "/", "http://localhost").pathname;
  if (path === "/") { response.writeHead(200, { "Content-Type": "text/html;charset=utf-8" }); response.end(html); return; }
  if (path === "/fixture.js") { response.writeHead(200, { "Content-Type": "text/javascript" }); response.end(js.contents); return; }
  if (path === "/fixture.css") { response.writeHead(200, { "Content-Type": "text/css" }); response.end(css?.contents || ""); return; }
  if (path === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const file = resolve(publicRoot, "." + decodeURIComponent(path));
  if (!file.startsWith(publicRoot + sep) || !existsSync(file)) { missing.add(path); response.writeHead(404); response.end(); return; }
  const bytes = readFileSync(file); assets.set(path, { bytes: bytes.length, sha256: hash(bytes) });
  response.writeHead(200, { "Content-Type": { ".png": "image/png", ".webp": "image/webp" }[extname(file)] || "application/octet-stream" }); response.end(bytes);
});
const report = { scope: "Production conservation panel, harvest and conservation reducers, real local test-save round trips; not a full campaign walkthrough.",
  createdAt: new Date().toISOString(), bundleSha256: hash(js.contents),
  sourceSha256: Object.fromEntries([...Object.keys(bundle.metafile.inputs).filter(file => !file.includes("node_modules/")), "scripts/qa-trophy-conservation-v271.mjs"]
    .map(file => [file, hash(readFileSync(resolve(root, file)))])), checks: [], errors: [], missingAssets: [], passed: false };
let browser;
try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || "/tmp/chromium", args: ["--no-sandbox"] });
  const context = await browser.newContext({ viewport: { width: 1080, height: 1000 } });
  const page = await context.newPage();
  page.on("pageerror", error => report.errors.push(error.message));
  await page.goto(base + "?detailed=1");
  const card = page.locator("[data-specimen-id-v112]"), art = page.locator('[data-specimen-art="human-skull"]');
  const ledger = async () => JSON.parse(await page.locator("[data-qa-ledger]").textContent());
  await art.waitFor();
  report.decodedArt = await art.locator("image").evaluateAll(async nodes => Promise.all(
    [...new Set(nodes.map(node => node.getAttribute("href")))].map(async src => {
      const image = new Image(); image.src = src; await image.decode();
      return { src, width: image.naturalWidth, height: image.naturalHeight };
    })));
  assert.deepEqual(report.decodedArt.map(art => [art.width, art.height]).sort((a, b) => a[0] - b[0]), [[256, 384], [1254, 1254]]);
  assert.equal(await art.locator("[data-conservation-vertebra]").count(), 8);
  assert.equal((await ledger()).specimens[0].speciesId, "owlf-commando");
  assert.equal(await page.locator('[data-conservation-step="cleaned"]').getAttribute("data-step-status"), "ready");
  await card.screenshot({ path: resolve(out, "01-prise-brute.png") });
  report.checks.push("A real extracted/returned human skull uses the dedicated measured head and eight registered spine slices; the first real preparation step is ready.");

  await page.getByRole("button", { name: "Nettoyer · 2 marques · Crâne et colonne", exact: true }).click();
  const before = await ledger(); assert.equal(before.marks, 98); assert.equal(before.jobs[0].unitsDone, 0);
  await page.locator("[data-qa-reject]").click();
  await page.getByRole("button", { name: "Effectuer un geste · Crâne et colonne", exact: true }).click();
  assert.deepEqual(await ledger(), before); assert.equal(await page.locator("[data-conservation-gesture]").count(), 0);
  assert.match(await page.locator('p[role="status"]').textContent(), /Sauvegarde refusée/);
  report.checks.push("A rejected write advances neither the persisted specimen/job nor the preparation markers and starts no successful work effect.");

  await page.locator("[data-qa-reject]").click();
  const work = page.getByRole("button", { name: "Effectuer un geste · Crâne et colonne", exact: true });
  await work.focus(); await page.keyboard.press("Enter");
  assert.equal((await ledger()).jobs[0].unitsDone, 1);
  await page.locator('[data-conservation-gesture][data-preparation="cleaned"]').waitFor();
  const accepted = await ledger();
  await page.getByRole("button", { name: "Suspendre sans perte · Crâne et colonne", exact: true }).click();
  assert.equal(await page.locator('[data-conservation-step="cleaned"]').getAttribute("data-step-status"), "paused");
  await page.reload();
  await page.getByRole("button", { name: "Reprendre sans frais · Crâne et colonne", exact: true }).click();
  assert.equal((await ledger()).marks, accepted.marks); assert.equal((await ledger()).jobs[0].unitsDone, 1);
  report.checks.push("Keyboard confirmation emits one accepted cleaning effect; pausing, a real storage reload and resuming preserve paid marks and completed gestures.");

  const jobs = [{ to: "cleaned", remaining: 2 }, { to: "treated", remaining: 4, start: "Traiter · 4 marques · Crâne et colonne" },
    { to: "dried", remaining: 5, start: "Sécher · 3 marques · Crâne et colonne" }, { to: "mounted", remaining: 3, start: "Monter · 5 marques · Crâne et colonne" }];
  for (const job of jobs) {
    if (job.start) await page.getByRole("button", { name: job.start, exact: true }).click();
    for (let i = 0; i < job.remaining; i++) await page.getByRole("button", { name: "Effectuer un geste · Crâne et colonne", exact: true }).click();
    assert.equal((await ledger()).specimens[0].stage, job.to);
    assert.equal(await page.locator(`[data-conservation-step="${job.to}"]`).getAttribute("data-step-status"), "complete");
    await page.reload(); await art.waitFor();
    assert.equal((await ledger()).specimens[0].stage, job.to);
  }
  assert.equal((await ledger()).marks, 86); assert.equal(await page.locator("[data-conservation-mounted]").count(), 1);
  await card.screenshot({ path: resolve(out, "02-prise-montee.png") });
  await page.getByRole("button", { name: "Ranger en réserve · Crâne et colonne", exact: true }).click();
  assert.equal((await ledger()).specimens.length, 0); assert.equal((await ledger()).archive[0].count, 1);
  assert.equal(await page.locator('[data-compact="true"][data-specimen-art="human-skull"]').count(), 1);
  await page.reload(); await page.locator('[data-compact="true"]').waitFor();
  assert.equal((await ledger()).archive[0].count, 1);
  await page.locator("[class*='reserve']").screenshot({ path: resolve(out, "03-reserve.png") });
  report.checks.push("All 15 real conservation gestures and four paid stages survive reloads; the mounted original enters the illustrated reserve once for a total of 14 marks.");
  await context.close();

  const quietContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const quiet = await quietContext.newPage(), quietArtRequests = [];
  quiet.on("pageerror", error => report.errors.push(error.message));
  quiet.on("request", request => { if (/human-skull\.png|trophy-spine\.webp/.test(request.url())) quietArtRequests.push(request.url()); });
  await quiet.goto(base + "?reduced=1"); await quiet.locator('[data-specimen-art="reduced"]').waitFor();
  assert.equal(await quiet.locator("svg image").count(), 0); assert.equal(quietArtRequests.length, 0);
  await quiet.getByRole("button", { name: "Nettoyer · 2 marques · Crâne et colonne", exact: true }).click();
  await quiet.getByRole("button", { name: "Effectuer un geste · Crâne et colonne", exact: true }).click();
  assert.equal(await quiet.locator("[data-conservation-gesture]").count(), 0);
  assert.equal(JSON.parse(await quiet.locator("[data-qa-ledger]").textContent()).jobs[0].unitsDone, 1);
  assert.ok(await quiet.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await quiet.locator("[data-specimen-id-v112]").screenshot({ path: resolve(out, "04-mobile-reduit.png") });
  report.checks.push("At 390 px the reduced-violence preview makes no anatomical asset request; reduced motion preserves real preparation feedback without an animation or horizontal overflow.");
  await quietContext.close();

  const osContext = await browser.newContext({ viewport: { width: 700, height: 900 }, reducedMotion: "reduce" });
  const os = await osContext.newPage(); os.on("pageerror", error => report.errors.push(error.message));
  await os.goto(base); await os.getByRole("button", { name: "Nettoyer · 2 marques · Crâne et colonne", exact: true }).click();
  await os.getByRole("button", { name: "Effectuer un geste · Crâne et colonne", exact: true }).click();
  assert.equal(await os.locator("[data-conservation-gesture]").evaluate(node => getComputedStyle(node).animationName), "none");
  report.checks.push("The OS reduced-motion preference suppresses the cosmetic work animation even when the explicit game prop is false.");
  await osContext.close();

  const failedContext = await browser.newContext({ viewport: { width: 700, height: 900 } });
  const failed = await failedContext.newPage(); failed.on("pageerror", error => report.errors.push(error.message));
  await failed.route("**/game/rituals/v270/human-skull.png", route => route.fulfill({ status: 404, body: "Deliberately missing test art" }));
  await failed.goto(base + "?detailed=1"); await failed.getByText("Illustration indisponible", { exact: true }).waitFor();
  assert.equal(await failed.locator("svg image").count(), 0);
  await failed.getByRole("button", { name: "Nettoyer · 2 marques · Crâne et colonne", exact: true }).click();
  await failed.getByRole("button", { name: "Effectuer un geste · Crâne et colonne", exact: true }).click();
  assert.equal(JSON.parse(await failed.locator("[data-qa-ledger]").textContent()).jobs[0].unitsDone, 1);
  report.checks.push("A deliberately missing human image falls back to a named symbolic preview while the real conservation actions remain usable.");
  await failedContext.close();

  const boneContext = await browser.newContext({ viewport: { width: 700, height: 900 } });
  const bone = await boneContext.newPage(), boneArtRequests = [];
  bone.on("pageerror", error => report.errors.push(error.message));
  bone.on("request", request => { if (/human-skull\.png|trophy-spine\.webp/.test(request.url())) boneArtRequests.push(request.url()); });
  await bone.goto(base + "?bone=1&detailed=1"); await bone.locator('[data-specimen-art="symbol"]').waitFor();
  assert.equal(await bone.locator("svg image").count(), 0); assert.equal(boneArtRequests.length, 0);
  assert.equal(JSON.parse(await bone.locator("[data-qa-ledger]").textContent()).specimens[0].partId, "bone");
  report.checks.push("A real xenomorph bone harvest retains its own symbolic identity and never requests or displays human anatomy.");
  await boneContext.close();
  report.missingAssets = [...missing]; assert.deepEqual(report.missingAssets, []); assert.deepEqual(report.errors, []);
  report.passed = true;
} catch (error) { report.failure = error instanceof Error ? error.message : String(error); throw error; }
finally {
  report.assets = Object.fromEntries(assets);
  writeFileSync(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  if (browser) await browser.close(); await new Promise(resolve => server.close(resolve));
  console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, errors: report.errors, missing: report.missingAssets, out }));
}
