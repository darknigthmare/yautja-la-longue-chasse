/** Actual HuntCanvas art/navigation check. Controlled initial poses isolate
 * the authored static route; native release, movement, return and carry run
 * unchanged. Raster review is reported separately from human art approval.
 * CHROMIUM_EXECUTABLE=/tmp/chromium BOARDING_QA_SOFTWARE_RENDERING=1 node scripts/qa-ship-boarding-v16.mjs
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
const qaRoot = process.env.BOARDING_QA_OUTPUT ? path.resolve(process.env.BOARDING_QA_OUTPUT)
  : await fs.mkdtemp(path.join(os.tmpdir(), "yautja-boarding-v16-"));
await fs.mkdir(qaRoot, { recursive: true });
const exec = promisify(execFile), startedAt = new Date().toISOString();
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const catalogue = JSON.parse(await fs.readFile(path.join(repo, "app/game/data/shipBoardingArtV16.json"), "utf8"));
const sourceFiles = ["app/game/HuntCanvas.tsx", "app/game/ShipBoardingV1.tsx", "app/game/shipBoardingArtV16.ts",
  "app/game/data/shipBoardingArtV16.json", "app/game/systems/shipBoardingDeckNavigationV16.ts",
  "app/game/systems/shipBoardingFollowerNavigationV12.ts", "app/game/systems/huntInsertion.ts",
  "app/game/systems/shipBoardingCaptivesV10.ts", "app/game/systems/shipBoardingV1.ts",
  "app/game/systems/shipBoardingNativeSessionV13.ts", "app/game/systems/shipBoardingNativeSystemsV13.ts",
  "app/game/systems/shipBoardingReturnPhysicsV7.ts", "app/game/systems/shipBoardingResolutionV2.ts",
  "app/game/systems/shipBoardingNativeResumeV13.ts", "app/game/systems/shipBoardingNativeResumeV14.ts",
  "app/game/systems/platformCollision.ts", "app/game/ShipBoardingNativeHudV13.tsx",
  "app/game/ShipBoardingV1.module.css", "app/game/HuntCanvas.module.css",
  "scripts/fixtures/ship-boarding-v13.tsx", "scripts/fixtures/ship-boarding-v16.tsx", "scripts/qa-ship-boarding-v16.mjs",
  ...catalogue.assets.map(asset => "public" + asset.runtimeUrl)];
const sourceSha256 = Object.fromEntries(await Promise.all(sourceFiles.map(async file =>
  [file, sha(await fs.readFile(path.join(repo, file)))])));
const checkoutCommit = (await exec("git", ["rev-parse", "HEAD"], { cwd: repo })).stdout.trim();
const built = await build({ entryPoints: [path.join(repo, "scripts/fixtures/ship-boarding-v16.tsx")], bundle: true,
  outfile: path.join(qaRoot, "harness.js"), write: false, format: "esm", platform: "browser", jsx: "automatic",
  nodePaths: [path.join(repo, "node_modules")], loader: { ".module.css": "local-css" },
  define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent" });
const bundles = new Map(built.outputFiles.map(file => ["/" + path.basename(file.path), file.contents]));
const bundleSha256 = Object.fromEntries([...bundles].map(([name, bytes]) => [name, sha(bytes)]));
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Abordage V16 · contrôle natif</title>
  <link rel="stylesheet" href="/harness.css"><link rel="icon" href="data:,">
  <style>body{margin:0;padding:16px;background:#090c10;color:#e9e2d2;font-family:system-ui,sans-serif}main{max-width:1280px;margin:auto}*{box-sizing:border-box}</style>
  <div id="root"></div><script type="module" src="/harness.js"></script></html>`;
const mime = { ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp",
  ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json", ".wav": "audio/wav", ".mp3": "audio/mpeg", ".ogg": "audio/ogg" };
const cache = new Map(), missing = new Set(), restoredAssets = new Set(), requested = new Set();
async function asset(urlPath) {
  requested.add(urlPath);
  if (!cache.has(urlPath)) cache.set(urlPath, (async () => {
    const relative = urlPath.replace(/^\/+/, "");
    if (relative.split("/").includes("..")) return null;
    try { return await fs.readFile(path.join(repo, "public", relative)); } catch {}
    try {
      const { stdout } = await exec("git", ["show", "HEAD:public/" + relative],
        { cwd: repo, encoding: "buffer", maxBuffer: 25 * 1024 * 1024, timeout: 15_000 });
      restoredAssets.add(urlPath); return stdout;
    } catch { missing.add(urlPath); return null; }
  })());
  return cache.get(urlPath);
}
const server = http.createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const bytes = urlPath === "/" ? html : bundles.get(urlPath) ?? await asset(urlPath);
    if (!bytes) { res.writeHead(404); res.end("Unavailable native asset"); return; }
    res.writeHead(200, { "Content-Type": urlPath === "/" ? "text/html" : mime[path.extname(urlPath)] ?? "application/octet-stream" });
    res.end(bytes);
  } catch (error) { res.writeHead(500); res.end(String(error)); }
});
await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
const softwareRendering = process.env.BOARDING_QA_SOFTWARE_RENDERING === "1";
const launchOptions = { headless: true, ignoreDefaultArgs: ["--disable-dev-shm-usage"],
  args: ["--no-sandbox", ...(softwareRendering ? ["--disable-gpu"] : [])] };
let browser, context, page, thrown = null;
const errors = [], warnings = [], failures = [], results = [], screenshots = [], journeySamples = [], holds = [];
let artDraws = {}, nativeArtDrawsBeforeGallery = {}, fixture = null, failureObservation = null;
const observe = () => page.evaluate(() => window.qa16.observe());
const waitState = (predicate, timeout = 45_000) => page.waitForFunction(predicate, null, { timeout });
const screenshot = async (name, target = page) => {
  const file = path.join(qaRoot, name + ".png");
  await target.screenshot({ path: file, ...(target === page ? { fullPage: true } : {}) }); screenshots.push(file);
};
async function holdUntil(intent, predicate) {
  const control = page.locator(`[data-native-intent="${intent}"]`); await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox(); assert.ok(box);
  const before = await page.evaluate(() => window.qa.observe().elapsed);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
  // Software rendering advances simulation time much more slowly than wall
  // time. Keep the native 5.5-second uninterrupted hold; only its QA deadline
  // is longer, with an observation before releasing the real pointer.
  try { await waitState(predicate, 120_000); } finally {
    holds.push(await page.evaluate(({ intent, before }) => {
      const current = window.qa.observe(), escape = current.session?.escape;
      return { intent, startElapsed: before, endElapsed: current.elapsed,
        paused: current.paused, playerHealth: current.player.health,
        sabotageArmed: escape?.sabotageArmed, reactorDisarmed: escape?.reactorDisarmedV5,
        disarmSeconds: escape?.disarmHoldSecondsV5, hatchSealed: escape?.hatchSealed };
    }, { intent, before }));
    await page.mouse.up();
  }
}
try {
  console.log("V16: launching one Chromium renderer");
  browser = await chromium.launch({ ...launchOptions,
    ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}) });
  context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    const original = CanvasRenderingContext2D.prototype.drawImage;
    window.__boardingArtDrawsV16 = {};
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      const url = typeof image?.src === "string" ? new URL(image.src).pathname : "";
      if (url.includes("/boarding-v16/") || /\/door-(frame|leaf)\.webp$/.test(url)) {
        const record = window.__boardingArtDrawsV16[url] ??= { draws: 0, lastArgs: [] };
        record.draws++; record.lastArgs = args;
      }
      return original.call(this, image, ...args);
    };
  });
  page = await context.newPage(); page.setDefaultTimeout(25_000);
  page.on("pageerror", error => errors.push(String(error)));
  page.on("console", message => { if (message.type() === "error") warnings.push(message.text()); });
  page.on("requestfailed", request => failures.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on("crash", () => failures.push({ error: "Chromium renderer crashed" }));
  await page.goto(`http://127.0.0.1:${server.address().port}/?scenario=art-v16`, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await page.locator('[data-ship-boarding-v1="briefing"]').waitFor();
  await page.locator('[data-boarding-approach="stealth"]').click();
  for (const id of ["karhek", "saketh"]) await page.locator(`[data-boarding-crew-select="${id}"]`).click();
  await page.locator("[data-ship-boarding-start]").click();
  await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click({ timeout: 90_000 });
  await waitState(() => window.qa.observe().elapsed > 0);
  await page.evaluate(() => { window.qa.rememberIdentity(); window.qa16.arrangeRestrained(); });
  await waitState(() => window.__boardingArtDrawsV16["/game/ships/boarding-v16/captive-restrained.png"]?.draws > 0);
  await screenshot("01-native-restrained-and-airlock");
  await page.locator("canvas").first().focus(); await page.keyboard.press("e");
  await waitState(() => window.qa16.observe().person.status === "freed");
  // The actual mission gate still restricts the player before the target is
  // resolved. Arrange those disclosed prerequisites once, then let all bodies
  // run through the production simulation. Do not disable the gate in code.
  fixture = await page.evaluate(() => { window.qa.prepareExtraction(); return window.qa16.arrangeDeckJourney(); });
  console.log("V16: following the actual separate catwalks");
  let sawUp = false, sawDown = false, sawFloor = false, capturedClimb = false, reached = false;
  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline) {
    const value = await observe(); journeySamples.push(value);
    if (value.climbing && value.person.velocityY < 0) sawUp = true;
    if (value.climbing && value.person.velocityY > 0) sawDown = true;
    if (value.person.grounded && Math.abs(value.person.y + value.person.height - 624) < .01) sawFloor = true;
    if (value.climbing && value.person.velocityY < 0 && !capturedClimb) {
      await screenshot("02-native-captive-on-authored-ladder"); capturedClimb = true;
    }
    if (value.person.grounded && Math.abs(value.person.y + value.person.height - fixture.to.y) < .01 &&
        value.person.x > fixture.to.x && value.crew[0].x + value.crew[0].width / 2 > fixture.to.x &&
        value.crew[0].grounded && Math.abs(value.crew[0].y + value.crew[0].height - fixture.to.y) < .01) { reached = true; break; }
    await page.waitForTimeout(100);
  }
  assert.ok(reached && sawDown && sawUp && sawFloor, JSON.stringify({ reached, sawDown, sawUp, sawFloor, last: journeySamples.at(-1) }));
  assert.ok(journeySamples.every((value, index) => value.sameActor && value.person.health > 0 &&
    value.person.health <= (journeySamples[index - 1]?.person.health ?? value.person.maxHealth)),
  "native hazard exposure can injure the same captive; this route never heals or replaces them");
  await page.evaluate(() => window.qa16.focusCaptive()); await screenshot("03-native-arrival-on-second-catwalk");
  results.push({ test: "actual native crew and captive descend, cross the real lower hull and climb a separate authored ladder", status: "passed",
    setup: "controlled initial positions/objective prerequisites, enemies disabled, hazards preserved, camera focused for captures; native release input and subsequent production simulation",
    sawUp, sawDown, sawFloor, samples: journeySamples.length, captiveHealthAtArrival: journeySamples.at(-1).person.health });

  console.log("V16: reactor, pressure valve, native injury and carry");
  await page.evaluate(() => window.qa16.arrangeExtractionPoint());
  await page.locator("canvas").first().focus(); await page.keyboard.press("e");
  await page.locator('[data-ship-boarding-v1="decision"]').waitFor();
  await page.locator('[data-boarding-departure="sabotage"]').click();
  await waitState(() => window.qa.observe().session?.phase === "return" && !window.qa.observe().paused);
  await page.evaluate(() => window.qa.placePlayer("console"));
  await holdUntil("interact", () => window.qa.observe().session?.escape?.sabotageArmed === true);
  await waitState(() => window.__boardingArtDrawsV16["/game/ships/boarding-v16/pressure-valve.png"]?.draws > 0);
  await screenshot("04-native-armed-reactor-and-pressure-valve");
  await holdUntil("disarm", () => window.qa.observe().session?.escape?.reactorDisarmedV5 === true);
  await page.evaluate(() => { window.qa.placeCaptiveNearPlayer(); window.qa16.woundCaptive(); });
  await waitState(() => window.__boardingArtDrawsV16["/game/ships/boarding-v16/captive-downed.png"]?.draws > 0);
  await screenshot("05-native-wounded-captive");
  await page.locator('[data-native-intent="carry-captive"]').click();
  await waitState(() => window.qa.observe().session?.escape?.captivesV10?.[0]?.status === "carried");
  await waitState(() => window.__boardingArtDrawsV16["/game/ships/boarding-v16/captive-carried.png"]?.draws > 0);
  const carried = await observe(); assert.equal(carried.person.health, 0); assert.equal(carried.sameActor, true);
  assert.equal(carried.pose.spriteId, "captive-carried");
  assert.deepEqual(await page.evaluate(() => window.qa.identity()), { canvas: true, game: true });
  await screenshot("06-native-captive-carried-over-hunter");
  results.push({ test: "actual arm/disarm states drive console and pressure valve; native carry keeps the same wounded body and foreground art", status: "passed", carried });
  await page.evaluate(() => { window.qa.placePlayer("hatch"); window.qa16.arrangeCrewAtHatch(); });
  await holdUntil("interact", () => window.qa.observe().session?.escape?.hatchSealed === true);
  const sealed = await page.evaluate(() => window.qa.observe());
  assert.equal(sealed.session.escape.captivesV10[0].status, "embarked");
  await screenshot("07-native-airlock-sealed-after-embarkation");
  results.push({ test: "real hatch hold drives the reused frame and sliding panel to their sealed visual state", status: "passed",
    setup: "player and crew staged at their actual insertion origin; carried captive remains attached by native simulation",
    hatchSeconds: sealed.session.escape.hatchSeconds, captiveStatus: sealed.session.escape.captivesV10[0].status });
  artDraws = await page.evaluate(() => window.__boardingArtDrawsV16);
  nativeArtDrawsBeforeGallery = structuredClone(artDraws);
  for (const id of ["captive-restrained", "captive-walk-01", "captive-walk-02", "captive-walk-03", "captive-walk-04",
    "captive-climb-01", "captive-climb-02", "captive-downed", "captive-carried", "reactor-console", "pressure-valve", "airlock-frame", "airlock-leaf"]) {
    const sprite = catalogue.assets.find(asset => asset.id === id); assert.ok(sprite, id);
    assert.ok(artDraws[sprite.runtimeUrl]?.draws > 0, id + " must be drawn by the live native Canvas before the isolated review sheet");
  }
  const gallery = await page.evaluate(() => window.qa16.gallery());
  assert.ok(gallery.every(asset => asset.loaded));
  await screenshot("08-generated-pose-family-in-native-renderer", page.locator("[data-boarding-art-gallery-v16]"));
  results.push({ test: "complete catalogue decodes and native pose renderer produces a review sheet", status: "passed", gallery,
    artisticApproval: "pending-human-review", canonicalOneToOneCertified: false });
  assert.deepEqual(errors, []); assert.deepEqual(warnings, []); assert.deepEqual(failures, []); assert.deepEqual([...missing], []);
  assert.ok(catalogue.assets.every(asset => requested.has(asset.runtimeUrl)), "all catalogue URLs are served");
} catch (error) {
  thrown = error;
  try { failureObservation = await page?.evaluate(() => ({ actual: window.qa16?.observe(), native: window.qa?.observe(), samples: window.qa?.samples })); } catch {}
  try { if (page) await screenshot("failure"); } catch {}
} finally {
  try { if (page) artDraws = await page.evaluate(() => window.__boardingArtDrawsV16); } catch {}
  const report = { version: 16, status: thrown ? "failed" : "passed", startedAt, completedAt: new Date().toISOString(),
    checkoutCommit, sourceSha256, bundleSha256, fixture, softwareRendering, launchOptions,
    browser: browser?.version() ?? null, viewport: { width: 1440, height: 1100, deviceScaleFactor: 1 },
    results, journeySamples, screenshots, artDraws, nativeArtDrawsBeforeGallery, holds, errors, warnings, failures,
    restoredAssets: [...restoredAssets], missingAssets: [...missing], requestedAssets: [...requested],
    failureObservation, error: thrown ? String(thrown.stack ?? thrown) : null,
    limitations: ["Controlled initial body/objective poses and enemies disabled isolate navigation/art; camera is positioned for captive captures.",
      "Injury calls the actual damage helper directly; this browser check does not qualify weapon collision or combat difficulty.",
      "Near-hatch player/crew positions are staged for closure art; the separate navigation suite tests the full physical walk back to the hatch.",
      "Not an entire campaign played from its beginning.",
      "Software rendering is disclosed; no hardware performance or human artistic approval is claimed."] };
  await fs.writeFile(path.join(qaRoot, "result.json"), JSON.stringify(report, null, 2) + "\n");
  await context?.close(); await browser?.close(); await new Promise(resolve => server.close(resolve));
  console.log(JSON.stringify({ status: report.status, groups: results.length, output: qaRoot, error: report.error }, null, 2));
}
if (thrown) process.exitCode = 1;
