/** Native Canvas/HUD V17 qualification. The controlled host is inherited from
 * V13; poses are disclosed, while holds, damage, pause, reload and projectile
 * collision run through the production game. No campaign-wide claim follows.
 * CHROMIUM_EXECUTABLE=/path/to/chromium BOARDING_QA_SOFTWARE_RENDERING=1 node scripts/qa-ship-boarding-v17.mjs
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
  : await fs.mkdtemp(path.join(os.tmpdir(), "yautja-boarding-v17-"));
await fs.mkdir(qaRoot, { recursive: true });
const exec = promisify(execFile), startedAt = new Date().toISOString();
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const catalogue = JSON.parse(await fs.readFile(path.join(repo, "app/game/data/shipBoardingArtV17.json"), "utf8"));
const sourceFiles = ["app/game/HuntCanvas.tsx", "app/game/ShipBoardingV1.tsx", "app/game/ShipBoardingNativeHudV13.tsx",
  "app/game/ShipBoardingV1.module.css", "app/game/shipBoardingArtV16.ts", "app/game/shipBoardingArtV17.ts",
  "app/game/data/shipBoardingArtV17.json", "app/game/systems/shipBoardingAtmosphereV17.ts",
  "app/game/systems/shipBoardingProtectionV17.ts", "app/game/systems/shipBoardingCaptivesV10.ts",
  "app/game/systems/shipBoardingNativeSessionV13.ts", "app/game/systems/shipBoardingNativeSystemsV13.ts",
  "app/game/systems/shipBoardingNativeResumeV13.ts", "app/game/systems/shipBoardingNativeResumeV14.ts",
  "app/game/systems/shipBoardingDeckNavigationV16.ts", "app/game/systems/shipBoardingResolutionV2.ts",
  "scripts/fixtures/ship-boarding-v13.tsx", "scripts/fixtures/ship-boarding-v17.tsx", "scripts/qa-ship-boarding-v17.mjs",
  ...catalogue.assets.map(asset => "public" + asset.runtimeUrl)];
const sourceSha256 = Object.fromEntries(await Promise.all(sourceFiles.map(async file =>
  [file, sha(await fs.readFile(path.join(repo, file)))])));
const checkoutCommit = (await exec("git", ["rev-parse", "HEAD"], { cwd: repo })).stdout.trim();
const built = await build({ entryPoints: [path.join(repo, "scripts/fixtures/ship-boarding-v17.tsx")], bundle: true,
  outfile: path.join(qaRoot, "harness.js"), write: false, format: "esm", platform: "browser", jsx: "automatic",
  // Preserve public URLs in the CSS. The harness serves them from the checkout.
  plugins: [{ name: "public-assets", setup(context) {
    context.onResolve({ filter: /^\/game\// }, args => ({ path: args.path, external: true }));
  } }],
  nodePaths: [path.join(repo, "node_modules")], loader: { ".module.css": "local-css" },
  define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent" });
const bundles = new Map(built.outputFiles.map(file => ["/" + path.basename(file.path), file.contents]));
const bundleSha256 = Object.fromEntries([...bundles].map(([name, bytes]) => [name, sha(bytes)]));
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Abordage V17 · atmosphère et protection</title>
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
        { cwd: repo, encoding: "buffer", maxBuffer: 25 * 1024 * 1024, timeout: 20_000 });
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
const url = `http://127.0.0.1:${server.address().port}/`;
const softwareRendering = process.env.BOARDING_QA_SOFTWARE_RENDERING === "1";
const errors = [], warnings = [], failures = [], results = [], screenshots = [], holds = [], preparations = [];
let browser, context, page, thrown = null, lastNativeObservation = null;
const observe = () => page.evaluate(() => window.qa17.observe());
const waitState = (predicate, timeout = 60_000) => page.waitForFunction(predicate, null, { timeout });
const draws = () => page.evaluate(() => structuredClone(window.__boardingArtDrawsV17));
const protectionDrawCount = () => page.evaluate(() => Object.entries(window.__boardingArtDrawsV17)
  .filter(([src]) => src.includes("captive-brace-")).reduce((total, [, item]) => total + item.draws, 0));
async function waitNativeFrame() {
  const before = await observe();
  await page.waitForFunction(elapsed => window.qa17.observe().elapsed > elapsed, before.elapsed, { timeout: 60_000 });
}
async function captureActiveProtection(name, beforeDraws) {
  await page.waitForFunction(count => Object.entries(window.__boardingArtDrawsV17)
    .filter(([src]) => src.includes("captive-brace-")).reduce((total, [, item]) => total + item.draws, 0) > count,
  beforeDraws, { timeout: 60_000 });
  assert.equal((await observe()).paused, false, "protective art capture shows the active scene");
  await screenshot(name);
}
const screenshot = async name => {
  const file = path.join(qaRoot, name + ".png");
  await page.screenshot({ path: file, fullPage: true }); screenshots.push(file);
};
function freezeView(value) {
  return { elapsed: value.elapsed, player: value.player, captive: value.captive,
    crew: value.crew, session: value.session, projectiles: value.projectiles };
}
async function pause() {
  await page.getByRole("button", { name: "Mettre en pause, consulter la carte et le sac", exact: true }).click();
  await waitState(() => window.qa17.observe().paused);
}
async function resume() {
  await page.getByRole("button", { name: "Reprendre", exact: true }).click();
  await waitState(() => !window.qa17.observe().paused);
}
async function holdUntil(intent, predicate) {
  const control = page.locator(`[data-native-intent="${intent}"]`); await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox(); assert.ok(box);
  const before = await observe();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
  console.log("V17: holding " + intent + " at native " + before.elapsed.toFixed(2));
  let probing = false;
  const probe = setInterval(async () => {
    if (probing) return;
    probing = true;
    try {
      lastNativeObservation = await observe();
      const escape = lastNativeObservation.session?.escape;
      console.log(JSON.stringify({ hold: intent, elapsed: lastNativeObservation.elapsed,
        paused: lastNativeObservation.paused, health: lastNativeObservation.player.health,
        arm: escape?.armingSeconds, disarm: escape?.disarmHoldSecondsV5, valve: escape?.valveSeconds }));
    } catch {} finally { probing = false; }
  }, 5000);
  try { await waitState(predicate, 180_000); }
  finally {
    clearInterval(probe);
    const after = await observe().catch(() => null);
    if (after) lastNativeObservation = after;
    holds.push({ intent, beforeElapsed: before.elapsed, after });
    await page.mouse.up().catch(() => {});
  }
}
async function open(method = "overload") {
  if (context) await context.close();
  if (browser) await browser.close();
  // Release decoded native atlases between independent methods. Keep normal
  // Playwright shared-memory handling; source images remain byte-identical.
  browser = await chromium.launch({ headless: true,
    args: ["--no-sandbox", ...(softwareRendering ? ["--disable-gpu"] : [])],
    ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}) });
  context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    const original = CanvasRenderingContext2D.prototype.drawImage;
    window.__boardingArtDrawsV17 = {};
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      const src = typeof image?.src === "string" ? new URL(image.src).pathname : "";
      if (src.includes("/boarding-v17/")) {
        const record = window.__boardingArtDrawsV17[src] ??= { draws: 0, lastArgs: [] };
        record.draws++; record.lastArgs = args;
      }
      return original.call(this, image, ...args);
    };
  });
  page = await context.newPage(); page.setDefaultTimeout(30_000);
  page.on("pageerror", error => errors.push(String(error)));
  page.on("console", message => { if (message.type() === "error") warnings.push(message.text()); });
  page.on("requestfailed", request => failures.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on("crash", () => failures.push({ error: "Chromium renderer crashed" }));
  await page.goto(url + "?scenario=atmosphere-v17", { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.locator('[data-ship-boarding-v1="briefing"]').waitFor();
  await page.locator('[data-boarding-approach="stealth"]').click();
  await page.locator("[data-ship-boarding-start]").click();
  await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click({ timeout: 120_000 });
  await waitState(() => window.qa17.observe().elapsed > 0);
  console.log("V17: native scene started");
  await page.evaluate(() => { window.qa.rememberIdentity(); window.qa.prepareExtraction(); window.qa17.quiet(); });
  await page.locator("canvas").first().focus(); await page.keyboard.press("e");
  await page.locator('[data-ship-boarding-v1="decision"]').waitFor();
  if (method !== "overload") await page.getByRole("button", {
    name: method === "charges" ? "Charges de démolition" : "Surcharge différée", exact: true }).click();
  await page.locator('[data-boarding-departure="sabotage"]').click();
  await page.locator("[data-boarding-native-hud-v13]").waitFor();
  await waitState(() => window.qa17.observe().session?.phase === "return" && !window.qa17.observe().paused);
  await page.evaluate(() => window.qa.placePlayer("console"));
  await holdUntil("interact", () => window.qa17.observe().session?.escape?.sabotageArmed === true);
  assert.equal(await page.locator("[data-boarding-native-hud-v13]").getAttribute("data-boarding-open-breaches"), "1");
  await holdUntil("disarm", () => window.qa17.observe().session?.escape?.reactorDisarmedV5 === true);
  const value = await observe();
  assert.equal(value.session.escape.sabotageArmed, false);
  assert.equal(value.session.escape.secondsLeft, 0);
  assert.equal(value.session.decision, "leave");
  assert.equal(await page.locator("[data-boarding-native-hud-v13]").getAttribute("data-boarding-open-breaches"), "1",
    "reactor disarm cannot hide a still-open breach");
  return value;
}
async function sealCurrentValve(effectUrl) {
  await page.evaluate(() => window.qa17.placeValve());
  await holdUntil("interact", () => window.qa17.observe().session?.escape?.sealedBreaches.length === 1);
  await waitState(() => document.querySelector("[data-boarding-native-hud-v13]")?.getAttribute("data-boarding-open-breaches") === "0");
  const afterSeal = await observe();
  assert.equal(afterSeal.session.escape.sealedBreaches.length, 1);
  const beforeDraws = (await draws())[effectUrl]?.draws ?? 0;
  preparations.push(await page.evaluate(() => window.qa17.placeExposure()));
  const safe = await observe();
  await page.waitForFunction(elapsed => window.qa17.observe().elapsed >= elapsed + .45, safe.elapsed, { timeout: 60_000 });
  const after = await observe();
  assert.equal(after.player.health, safe.player.health, "sealed native compartment cannot inflict pressure damage");
  assert.ok(after.session.escape.oxygenPercent >= safe.session.escape.oxygenPercent);
  assert.equal((await draws())[effectUrl]?.draws ?? 0, beforeDraws, "a sealed breach no longer draws an active hazard texture");
  return { afterSeal, after };
}

try {
  for (const [method, kind, file] of [["overload", "vacuum", "breach-vacuum.png"],
    ["charges", "fire", "breach-fire.png"], ["delayed", "coolant", "breach-cryo.png"]]) {
    console.log("V17: native " + kind + " arm, disarm and valve");
    const effectUrl = "/game/ships/boarding-v17/" + file;
    await open(method);
    preparations.push(await page.evaluate(() => window.qa17.placeExposure()));
    const entered = await observe();
    await page.waitForFunction(health => window.qa17.observe().player.health < health - 1,
      entered.player.health, { timeout: 60_000 });
    await page.waitForFunction(src => (window.__boardingArtDrawsV17[src]?.draws ?? 0) > 0, effectUrl, { timeout: 60_000 });
    const damaged = await observe();
    assert.ok(damaged.session.escape.oxygenPercent < 100);
    assert.equal(await page.locator("[data-boarding-breach-v17]").first().getAttribute("data-breach-kind"), kind);
    assert.match(await page.locator("[data-boarding-atmosphere-v17]").innerText(), /brèche|fuite|incendie|dépressur|compartiment/i);
    await screenshot("01-" + kind + "-open-after-disarm");
    await pause();
    const frozen = await observe();
    await page.waitForTimeout(500);
    assert.deepEqual(freezeView(await observe()), freezeView(frozen), "native pause freezes atmosphere and every observed actor");
    let reload = null;
    if (method === "overload") {
      const saved = await page.evaluate(() => window.qa.saveForReload());
      assert.equal(saved.version, 2, "the historical native-host envelope remains loadable");
      const cp = saved.nativeV13.snapshot.checkpoint;
      assert.equal(cp.player.health, frozen.player.health);
      assert.deepEqual(cp.boardingReturnV13.escape, frozen.session.escape);
      await page.goto(url + "?scenario=resume", { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.locator("[data-boarding-native-hud-v13]").waitFor();
      await waitState(() => window.qa17.observe().session?.escape?.reactorDisarmedV5 === true);
      const restored = await observe();
      assert.equal(restored.paused, true);
      assert.equal(restored.elapsed, cp.elapsed);
      assert.equal(restored.player.health, cp.player.health);
      assert.deepEqual(restored.session, cp.boardingReturnV13);
      assert.deepEqual(restored.captive, cp.boardingCaptivesV10[0]);
      await screenshot("02-vacuum-checkpoint-restored-paused");
      reload = { archiveVersion: saved.version, elapsed: restored.elapsed, health: restored.player.health };
    }
    await resume();
    if (method === "overload") await screenshot("02-vacuum-checkpoint-resumed");
    const continued = await observe();
    await page.waitForFunction(health => window.qa17.observe().player.health < health,
      continued.player.health, { timeout: 60_000 });
    const sealed = await sealCurrentValve(effectUrl);
    await screenshot("03-" + kind + "-valve-sealed");
    results.push({ test: kind + " native disarm, persistent exposure, pause, visible texture, sealed valve", status: "passed",
      enteredHealth: entered.player.health, damagedHealth: damaged.player.health, reload, sealed, artDraws: await draws() });
  }

  console.log("V17: captive behind original cargo cover and exposed head shot");
  const geometry = await page.evaluate(() => window.qa17.arrangeProtection()); preparations.push(geometry);
  await waitNativeFrame();
  await page.locator('[data-native-intent="release"]').click();
  await waitState(() => window.qa17.observe().captive.status === "freed");
  let beforeProtectionDraws = await protectionDrawCount();
  const chest = await page.evaluate(() => window.qa17.shootAtProtection("chest")); preparations.push(chest);
  assert.ok(["shelter", "seek-cover"].includes(chest.before.protection?.kind), "the real crate shields this native chest trajectory");
  await captureActiveProtection("04-captive-sheltering-behind-original-crate", beforeProtectionDraws);
  await page.waitForFunction(id => !window.qa17.observe().projectiles.some(shot => shot.id === id), chest.shot.id, { timeout: 60_000 });
  const covered = await observe();
  assert.equal(covered.captive.health, chest.before.captive.health, "the original cover consumes the chest shot before the real captive");
  console.log("V17: chest projectile consumed by original crate");
  // Preparations occur while active. A genuine native frame projects the
  // changed pose before any checkpoint; paused teleports would correctly fail
  // the existing save invariant and are not a valid resume test.
  preparations.push(await page.evaluate(() => window.qa17.arrangeProtection()));
  await waitNativeFrame();
  beforeProtectionDraws = await protectionDrawCount();
  const head = await page.evaluate(() => window.qa17.shootAtProtection("head")); preparations.push(head);
  assert.ok(head.shot.y + head.shot.radius < head.cover.y, "this second shot truly clears the unchanged crate");
  assert.equal(head.before.protection?.kind, "brace", "the exposed head trajectory cannot claim geometric shelter");
  await captureActiveProtection("05-captive-bracing-head-exposed", beforeProtectionDraws);
  await page.waitForFunction(health => window.qa17.observe().captive.health < health, head.before.captive.health, { timeout: 60_000 });
  const exposed = await observe();
  assert.equal(exposed.captive.health, head.before.captive.health - head.shot.damage,
    "protective art is not invulnerability or a smaller collider");
  await screenshot("06-captive-uncovered-angle-hurt");
  console.log("V17: exposed head received actual projectile damage; seeking cover next");
  preparations.push(await page.evaluate(() => window.qa17.arrangeSeekProtection()));
  await waitNativeFrame();
  const seeking = await page.evaluate(() => window.qa17.shootAtProtection("seek")); preparations.push(seeking);
  assert.equal(seeking.before.protection?.kind, "seek-cover");
  assert.ok(seeking.before.protection.centerX > seeking.before.captive.x + seeking.before.captive.width / 2);
  assert.ok(seeking.before.player.x + seeking.before.player.width < seeking.before.captive.x,
    "the ordinary escort goal is opposite the cover approach");
  await page.waitForFunction(x => window.qa17.observe().captive.x > x + 5, seeking.before.captive.x, { timeout: 60_000 });
  const moving = await observe();
  const movedDistance = moving.captive.x - seeking.before.captive.x;
  assert.ok(movedDistance > 5 && movedDistance <= 115 * (moving.elapsed - seeking.before.elapsed) + .01,
    "real captive movement approaches cover at the unchanged native speed");
  assert.equal(moving.captive.y + moving.captive.height, geometry.cover.y + geometry.cover.height,
    "the captive stays on the native deck");
  await screenshot("07-captive-seeking-original-cover");
  await page.waitForFunction(id => !window.qa17.observe().projectiles.some(shot => shot.id === id), seeking.shot.id, { timeout: 60_000 });
  const approached = await observe();
  assert.equal(approached.captive.health, seeking.before.captive.health - seeking.shot.damage,
    "moving toward cover does not prevent a projectile hitting before arrival");
  await pause();
  const archived = await observe();
  assert.equal(archived.checkpointBlocked, false, "native checkpoint accepts the actual moved and injured captive");
  const finalCheckpoint = await page.evaluate(() => window.qa.saveForReload());
  assert.deepEqual(finalCheckpoint.nativeV13.snapshot.checkpoint.boardingCaptivesV10[0], archived.captive);
  results.push({ test: "original captive cover reaction, native approach, projectile occlusion and vulnerable uncovered angle", status: "passed",
    coverId: geometry.cover.id, coveredHealth: covered.captive.health, exposedHealth: exposed.captive.health,
    seek: { before: seeking.before, moving, approached, movedDistance }, acceptedCaptiveCheckpoint: archived.captive,
    artDraws: await draws() });
  assert.equal(errors.length, 0, "no native browser exception");
  assert.equal(warnings.length, 0, "no console error");
  assert.equal(failures.length, 0, "no failed native asset request");
  assert.equal(missing.size, 0, "no missing native image or sound");
} catch (error) {
  thrown = error;
  results.push({ test: "browser qualification", status: "failed", error: String(error), stack: error.stack,
    observation: await observe().catch(() => null), lastNativeObservation,
    checkpointSamples: await page?.evaluate(() => window.qa.samples).catch(() => null),
    body: await page?.locator("body").innerText().catch(() => null) });
  await screenshot("failure").catch(() => {});
} finally {
  const sourceSha256After = Object.fromEntries(await Promise.all(sourceFiles.map(async file =>
    [file, sha(await fs.readFile(path.join(repo, file)))])));
  const unchanged = JSON.stringify(sourceSha256After) === JSON.stringify(sourceSha256);
  const passed = !thrown && results.length === 4 && results.every(result => result.status === "passed") && unchanged;
  const report = { schemaVersion: 1, startedAt, finishedAt: new Date().toISOString(), passed,
    checkoutCommit, sourceSha256, sourceSha256After, sourcesUnchanged: unchanged,
    bundleSha256, browser: browser?.version(), softwareRendering, viewport: { width: 1440, height: 1100 },
    results, preparations, holds, errors, consoleErrors: warnings, requestFailures: failures,
    requestedAssets: [...requested].sort(), exactGitAssets: [...restoredAssets].sort(), missingAssets: [...missing].sort(), screenshots,
    limits: ["Controlled objective and initial body poses; not a whole campaign playthrough.",
      "Browser reload uses historical V2 envelope; the companion Node test executes V3 inspector/decoder/restore.",
      "Software rendering is not a GPU performance benchmark.",
      "drawImage observation and inspected captures do not certify canonical 1:1 art or human artistic approval."] };
  await fs.writeFile(path.join(qaRoot, "result.json"), JSON.stringify(report, null, 2) + "\n");
  if (context) await context.close();
  if (browser) await browser.close();
  if (thrown) console.error({ missing: [...missing].slice(0, 10), errors: errors.slice(0, 4), warnings: warnings.slice(0, 4) });
  await new Promise(resolve => server.close(resolve));
  console.log(JSON.stringify({ passed, report: path.join(qaRoot, "result.json"), groups: results.length,
    screenshots: screenshots.length, errors: errors.length, missing: missing.size }));
  if (!passed) process.exitCode = 1;
}
