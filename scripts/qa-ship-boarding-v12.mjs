/** Isolated browser QA of the real boarding-return component. No public app
 * route, campaign write, replacement artwork or user browser session.
 *
 * CHROMIUM_EXECUTABLE=/path/to/chromium node scripts/qa-ship-boarding-v12.mjs
 * BOARDING_QA_OUTPUT optionally selects the report/screenshot directory;
 * otherwise a fresh temporary directory is created and printed.
 */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const repo = fileURLToPath(new URL("../", import.meta.url));
const qaRoot = process.env.BOARDING_QA_OUTPUT
  ? path.resolve(process.env.BOARDING_QA_OUTPUT)
  : await fs.mkdtemp(path.join(os.tmpdir(), "yautja-boarding-v12-"));
const exec = promisify(execFile);
const startedAt = new Date().toISOString();
const sourceFiles = [
  "app/game/ShipBoardingEscapeV2.tsx", "app/game/ShipBoardingV1.module.css",
  "app/game/systems/shipBoardingResolutionV2.ts", "app/game/systems/shipBoardingReturnPhysicsV7.ts",
  "app/game/systems/shipBoardingCaptivesV10.ts", "app/game/systems/shipBoardingCaptiveNavigationV11.ts",
  "app/game/systems/shipBoardingFollowerNavigationV12.ts",
  "app/game/systems/shipBoardingCrewV6.ts", "app/game/systems/shipBoardingCrewPhysicsV8.ts",
  "app/game/systems/shipBoardingResumeV4.ts",
  "scripts/fixtures/ship-boarding-v12.tsx", "scripts/qa-ship-boarding-v12.mjs",
];
const sourceSha256 = Object.fromEntries(await Promise.all(sourceFiles.map(async file =>
  [file, createHash("sha256").update(await fs.readFile(path.join(repo, file))).digest("hex")])));
const checkoutCommit = (await exec("git", ["rev-parse", "HEAD"], { cwd: repo })).stdout.trim();
await fs.mkdir(qaRoot, { recursive: true });
const built = await build({ entryPoints: [path.join(repo, "scripts/fixtures/ship-boarding-v12.tsx")], bundle: true,
  outfile: path.join(qaRoot, "harness.js"), write: false, format: "esm", platform: "browser", jsx: "automatic",
  nodePaths: [path.join(repo, "node_modules")], loader: { ".module.css": "local-css" },
  define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent" });
const bundles = new Map(built.outputFiles.map(file => ["/" + path.basename(file.path), file.contents]));
const html = `<!doctype html><html lang="fr"><meta charset="utf-8">
  <title>Boarding component QA</title><link rel="stylesheet" href="/harness.css">
  <style>body{margin:0;padding:24px;background:#090c10;color:#e9e2d2;font-family:system-ui,sans-serif}main{max-width:1280px;margin:auto}*{box-sizing:border-box}</style>
  <div id="root"></div><script type="module" src="/harness.js"></script></html>`;

const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png",
  ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const assetCache = new Map();
const missing = new Set();
const restoredAssets = new Set();
async function asset(urlPath) {
  if (assetCache.has(urlPath)) return assetCache.get(urlPath);
  const task = (async () => {
    const relative = urlPath.replace(/^\/+/, "");
    if (relative.split("/").includes("..")) return null;
    try { return await fs.readFile(path.join(repo, "public", relative)); } catch {}
    try {
      const { stdout } = await exec("git", ["show", "HEAD:public/" + relative],
        { cwd: repo, encoding: "buffer", maxBuffer: 25 * 1024 * 1024, timeout: 15_000 });
      restoredAssets.add(urlPath);
      return stdout;
    } catch { missing.add(urlPath); return null; }
  })();
  assetCache.set(urlPath, task);
  return task;
}
const server = http.createServer(async (req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  try {
    let bytes;
    if (urlPath === "/" || urlPath === "/index.html") bytes = html;
    else if (bundles.has(urlPath)) bytes = bundles.get(urlPath);
    else bytes = await asset(urlPath);
    if (!bytes) { res.writeHead(404); res.end("Asset unavailable in this checkout"); return; }
    res.writeHead(200, { "Content-Type": mime[path.extname(urlPath)] ?? (urlPath === "/" ? "text/html" : "application/octet-stream") });
    res.end(bytes);
  } catch (error) { res.writeHead(500); res.end(String(error)); }
});
// Launch first so a missing executable cannot leave a listening server behind.
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
  headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
await new Promise((resolve, reject) => {
  server.once("error", reject); server.listen(0, "127.0.0.1", resolve);
});
const url = `http://127.0.0.1:${server.address().port}/`;
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [], warnings = [], failures = [], results = [], screenshots = [];
page.on("pageerror", error => errors.push(String(error)));
page.on("console", message => { if (message.type() === "error") warnings.push(message.text()); });
page.on("requestfailed", request => failures.push({ url: request.url(), error: request.failure()?.errorText }));
async function open(scenario) {
  await page.goto(url + "?scenario=" + scenario, { waitUntil: "networkidle" });
  await page.locator('[data-ship-boarding-v2="escape"]').waitFor();
  const fixture = await page.evaluate(() => window.qa.fixture);
  assert.equal(fixture.checkpointValid, true);
  assert.equal(fixture.authoredRouteValid, true);
  return fixture;
}
async function sample() {
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  const value = await page.evaluate(() => window.qa.samples.at(-1));
  assert.ok(value);
  assert.equal(value.valid, true, "real running checkpoint validator accepts observed state");
  return value.state;
}
async function hold(key, milliseconds) {
  await page.keyboard.down(key);
  await page.waitForTimeout(milliseconds);
  await page.keyboard.up(key);
  await page.waitForTimeout(100);
}
async function snap(name) {
  const destination = path.join(qaRoot, name + ".png");
  await page.screenshot({ path: destination, fullPage: true });
  screenshots.push(destination);
}

try {
  const fixture = await open("release");
  assert.equal(await page.locator('[data-boarding-captives-v10] [data-captive-status="restrained"]').count(), 1);
  await hold("t", 180);
  assert.equal(await page.locator('[data-boarding-captives-v10] [data-captive-status="freed"]').count(), 1);
  const released = await sample();
  await hold("d", 420);
  await page.locator("[data-escape-pause]").click();
  await page.waitForTimeout(150);
  assert.equal(await page.locator("[data-ship-boarding-v2]").getAttribute("data-escape-paused"), "true");
  const paused = await sample();
  assert.ok(paused.progress > released.progress + 50);
  await hold("d", 450);
  const stillPaused = await sample();
  assert.equal(stillPaused.progress, paused.progress);
  assert.equal(stillPaused.nativeElapsedV5, paused.nativeElapsedV5);
  await snap("release-paused");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(250);
  assert.equal(await page.locator("[data-ship-boarding-v2]").getAttribute("data-escape-paused"), "false");
  const resumed = await sample();
  assert.equal(resumed.progress, paused.progress, "resume does not retain a stale held key");
  await hold("d", 600);
  const atHatch = await sample();
  assert.equal(atHatch.progress, atHatch.distance);
  assert.equal(atHatch.hatchSealed, false);
  const hatchInstructions = await page.locator("[data-boarding-airlock-interlock]").innerText();
  assert.match(hatchInstructions, /désamarrer/);
  assert.doesNotMatch(hatchInstructions, /explosion|compte à rebours|réacteur/i);
  await hold("e", 3500);
  const sealed = await sample();
  assert.equal(sealed.captivesV10[0].status, "embarked");
  assert.equal(sealed.hatchSealed, true);
  assert.equal(sealed.status, "running");
  assert.equal(await page.evaluate(() => window.qa.finished.length), 0);
  const thrustInstructions = await page.locator("[data-boarding-escape-thrust]").innerText();
  assert.match(thrustInstructions, /quitter l'amarrage/);
  assert.doesNotMatch(thrustInstructions, /explosion|compte à rebours|réacteur|débris/i);
  const departureLabel = await page.locator("[data-escape-ship-distance]").getAttribute("aria-label");
  assert.match(departureLabel, /Désamarrage/);
  assert.doesNotMatch(departureLabel, /sabot|explosion|débris/i);
  assert.doesNotMatch(sealed.event, /explosion|compte à rebours|réacteur/i);
  await snap("hatch-sealed-before-thrust");
  await hold("d", 8000);
  const finished = await page.evaluate(() => window.qa.finished);
  assert.equal(finished.length, 1);
  assert.equal(finished[0].status, "docked");
  assert.ok(finished[0].shipSeparation >= finished[0].requiredSeparation);
  results.push({ test: "release, movement, pause/resume, real hatch, thrust and single finish", status: "passed", fixture,
    initialProgress: released.progress, pausedProgress: paused.progress, finalSeparation: finished[0].shipSeparation });

  await open("carry");
  await page.keyboard.down("g"); await page.keyboard.down("h");
  await page.waitForTimeout(200);
  await page.keyboard.up("g"); await page.keyboard.up("h");
  await page.waitForTimeout(100);
  const crewFirst = await sample();
  assert.equal(crewFirst.crewV6.filter(actor => actor.status === "carried").length, 1);
  assert.equal(crewFirst.captivesV10[0].status, "downed");
  assert.match(crewFirst.event, /portes déjà un blessé/);
  await page.locator("[data-escape-pause]").click();
  await snap("single-body-carry-interlock");
  results.push({ test: "simultaneous G/H preserves one carried body", status: "passed" });

  await open("carry-captive-first");
  await hold("h", 160);
  await hold("g", 160);
  const captiveFirst = await sample();
  assert.equal(captiveFirst.captivesV10[0].status, "carried");
  assert.equal(captiveFirst.crewV6.filter(actor => actor.status === "carried").length, 0);
  assert.match(captiveFirst.event, /portes déjà un blessé/);
  results.push({ test: "carried captive prevents a second companion pickup", status: "passed" });

  await open("hatch");
  await page.waitForTimeout(200);
  const floor = await sample();
  assert.equal(floor.progress, floor.distance);
  assert.equal(floor.returnBodyV7.grounded, true);
  await hold("w", 100);
  await page.keyboard.down("e");
  await page.waitForTimeout(160);
  const airborne = await sample();
  assert.equal(airborne.returnBodyV7.grounded, false);
  assert.equal(airborne.hatchSeconds, 0);
  assert.equal(airborne.hatchSealed, false);
  assert.equal(await page.locator("[data-boarding-airlock-interlock]").count(), 0);
  await page.keyboard.up("e");
  await page.waitForTimeout(1100);
  const landed = await sample();
  assert.equal(landed.returnBodyV7.grounded, true);
  await page.evaluate(() => { window.qa.accept = false; });
  await page.locator("[data-escape-pause]").click();
  await page.getByRole("alert").filter({ hasText: "Point de reprise non enregistré" }).waitFor();
  await snap("checkpoint-refusal-visible");
  await page.evaluate(() => { window.qa.accept = true; });
  await page.locator("[data-escape-pause]").click();
  await page.waitForTimeout(150);
  await page.locator("[data-escape-pause]").click();
  assert.equal(await page.getByRole("alert").count(), 0);
  results.push({ test: "airborne hatch refuses closure; landing and checkpoint acceptance/refusal remain observable", status: "passed" });
} catch (error) {
  results.push({ test: "browser run", status: "failed", error: String(error), stack: error.stack });
  await snap("failure").catch(() => {});
  process.exitCode = 1;
} finally {
  const imageStatus = await page.locator("img").evaluateAll(images => ({ total: images.length,
    loaded: images.filter(image => image.complete && image.naturalWidth > 0).length,
    missing: images.filter(image => image.complete && image.naturalWidth === 0).map(image => image.src) })).catch(() => null);
  const passed = results.length === 4 && results.every(result => result.status === "passed") && errors.length === 0;
  if (!passed) process.exitCode = 1;
  const report = { schemaVersion: 1, startedAt, finishedAt: new Date().toISOString(), passed,
    checkoutCommit, sourceSha256, browser: browser.version(), viewport: { width: 1440, height: 1000 },
    component: "ShipBoardingEscapeV2", results, errors, warnings, failures,
    missingAssets: [...missing], gitBlobAssetsServed: restoredAssets.size, imageStatus, screenshots,
    scope: "Isolated real component + production physics/checkpoint validator. Controlled poses in the unchanged generated ship, no completed campaign encounter. No GameClient campaign, gamepad, touch, final art or audio validation." };
  await fs.writeFile(path.join(qaRoot, "result.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await context.close(); await browser.close();
  await new Promise(resolve => server.close(resolve));
}
