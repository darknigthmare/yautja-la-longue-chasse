/** Real ShipBoardingV1 + HuntCanvas + native HUD browser regressions.
 *
 * CHROMIUM_EXECUTABLE=/path/to/chromium node scripts/qa-ship-boarding-v13.mjs
 * BOARDING_QA_OUTPUT optionally selects the report/screenshot directory.
 * Bundles stay in memory; absent local assets are served from exact Git blobs.
 * This controlled component fixture does not establish a completed campaign.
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
  : await fs.mkdtemp(path.join(os.tmpdir(), "yautja-boarding-v13-"));
const exec = promisify(execFile);
const startedAt = new Date().toISOString();
const sourceFiles = [
  "app/game/ShipBoardingV1.tsx", "app/game/HuntCanvas.tsx", "app/game/ShipBoardingNativeHudV13.tsx",
  "app/game/ShipBoardingV1.module.css", "app/game/systems/shipBoardingNativeSessionV13.ts",
  "app/game/systems/shipBoardingNativeSystemsV13.ts", "app/game/systems/shipBoardingNativeResumeV13.ts",
  "app/game/systems/shipBoardingResumeV4.ts", "app/game/systems/shipBoardingResumeShapeV13.ts",
  "app/game/systems/shipBoardingResolutionV2.ts", "scripts/fixtures/ship-boarding-v13.tsx",
  "scripts/qa-ship-boarding-v13.mjs",
];
const sourceSha256 = Object.fromEntries(await Promise.all(sourceFiles.map(async file =>
  [file, createHash("sha256").update(await fs.readFile(path.join(repo, file))).digest("hex")])));
const checkoutCommit = (await exec("git", ["rev-parse", "HEAD"], { cwd: repo })).stdout.trim();
await fs.mkdir(qaRoot, { recursive: true });
const built = await build({ entryPoints: [path.join(repo, "scripts/fixtures/ship-boarding-v13.tsx")], bundle: true,
  outfile: path.join(qaRoot, "harness.js"), write: false, format: "esm", platform: "browser", jsx: "automatic",
  nodePaths: [path.join(repo, "node_modules")], loader: { ".module.css": "local-css" },
  define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent" });
const bundles = new Map(built.outputFiles.map(file => ["/" + path.basename(file.path), file.contents]));
const html = `<!doctype html><html lang="fr"><meta charset="utf-8">
  <title>Native boarding V13 QA</title><link rel="stylesheet" href="/harness.css">
  <link rel="icon" href="data:,">
  <style>body{margin:0;padding:16px;background:#090c10;color:#e9e2d2;font-family:system-ui,sans-serif}main{max-width:1280px;margin:auto}*{box-sizing:border-box}</style>
  <div id="root"></div><script type="module" src="/harness.js"></script></html>`;
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png",
  ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json",
  ".wav": "audio/wav", ".mp3": "audio/mpeg", ".ogg": "audio/ogg" };
const assetCache = new Map(), missing = new Set(), restoredAssets = new Set();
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
  try {
    const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const bytes = urlPath === "/" || urlPath === "/index.html" ? html
      : bundles.has(urlPath) ? bundles.get(urlPath) : await asset(urlPath);
    if (!bytes) { res.writeHead(404); res.end("Asset unavailable in this checkout"); return; }
    res.writeHead(200, { "Content-Type": mime[path.extname(urlPath)] ?? (urlPath === "/" ? "text/html" : "application/octet-stream") });
    res.end(bytes);
  } catch (error) { res.writeHead(500); res.end(String(error)); }
});
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
  headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
const url = `http://127.0.0.1:${server.address().port}/`;
const errors = [], warnings = [], failures = [], results = [], screenshots = [];
let context, page;
async function freshPage() {
  // Each independent scenario owns a renderer/context so the previous native
  // scene's decoded atlases can be released. The reload test keeps its context.
  if (context) await context.close();
  context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  page = await context.newPage();
  page.setDefaultTimeout(20_000);
  page.on("pageerror", error => errors.push(String(error)));
  page.on("console", message => { if (message.type() === "error") warnings.push(message.text()); });
  page.on("requestfailed", request => failures.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on("crash", () => failures.push({ url: page.url(), error: "Chromium renderer crashed" }));
}
const observe = () => page.evaluate(() => window.qa.observe());
const identity = async () => assert.deepEqual(await page.evaluate(() => window.qa.identity()), { canvas: true, game: true },
  "the original DOM Canvas and original mutable GameState survive every handoff and cloned parent props");
const waitState = (predicate, timeout = 20_000) => page.waitForFunction(predicate, null, { timeout });
async function screenshot(name) {
  const destination = path.join(qaRoot, name + ".png");
  await page.screenshot({ path: destination, fullPage: true }); screenshots.push(destination);
}
async function whileHolding(intent, action) {
  const button = page.locator(`[data-native-intent="${intent}"]`);
  await button.scrollIntoViewIfNeeded();
  const box = await button.boundingBox(); assert.ok(box);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  try { return await action(); } finally { await page.mouse.up(); }
}
async function hold(intent, milliseconds) {
  return whileHolding(intent, async () => { await page.waitForTimeout(milliseconds); return observe(); });
}
// Software-rendered CI can take longer than wall time to accumulate the real
// fixed-step hold. Assert the native duration; do not make a performance claim.
async function holdUntil(intent, predicate, timeout = 45_000) {
  await whileHolding(intent, () => waitState(predicate, timeout));
}
async function open(scenario, crew = false) {
  await freshPage();
  await page.goto(url + "?scenario=" + scenario, { waitUntil: "networkidle" });
  await page.locator('[data-ship-boarding-v1="briefing"]').waitFor();
  await page.locator('[data-boarding-approach="stealth"]').click();
  if (crew) {
    await page.locator('[data-boarding-crew-select="karhek"]').click();
    await page.locator('[data-boarding-crew-select="saketh"]').click();
  }
  await page.locator("[data-ship-boarding-start]").click();
  // A filtered checkout may retrieve the native Canvas's exact art blobs on
  // first use. This only extends the initial asset gate, never gameplay holds.
  await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click({ timeout: 90_000 });
  await waitState(() => [...document.querySelectorAll("canvas")].some(canvas => canvas.__huntQaState?.elapsed > 0));
  await page.evaluate(() => { window.qa.rememberIdentity(); window.qa.prepareExtraction(); });
  await page.locator("canvas").first().focus();
  await page.keyboard.press("e");
  await page.locator('[data-ship-boarding-v1="decision"]').waitFor();
  await identity();
  const checkpoint = await page.evaluate(() => window.qa.samples.at(-1));
  assert.ok(checkpoint?.valid && checkpoint.accepted, "the real native decision envelope is accepted");
  assert.ok(await page.evaluate(() => window.qa.clonedPropRenders > 0));
  return page.evaluate(() => window.qa.fixture);
}
async function choose(decision) {
  await page.locator(`[data-boarding-departure="${decision}"]`).click();
  await page.locator('[data-ship-boarding-v1="escape"] [data-boarding-native-hud-v13]').waitFor();
  await waitState(() => window.qa.observe().session?.phase === "return" && !window.qa.observe().paused);
  await identity();
}
async function assertNativePauseContent() {
  const dialog = page.getByRole("dialog", { name: "Chasse en pause · Carte et sac", exact: true });
  await dialog.waitFor();
  assert.equal(await dialog.locator("[data-pilot-map], [data-ice-exploration-map], [data-expansion-exploration-map], [data-exploration-map], [data-hunt-map-scale]").count(), 0,
    "boarding pause never renders a planetary exploration map or its legend");
  assert.doesNotMatch(await dialog.innerText(), /Forge secondaire du Brasier|Vue régionale · secteurs du trajet|Plan local · salles, étages et passages/,
    "boarding cannot inherit the template mission's planetary navigation instructions");
  const wristcomp = dialog.locator("[data-hunt-wristcomp]");
  assert.equal(await wristcomp.count(), 1, "the native field journal remains available in pause");
  assert.equal(await wristcomp.isVisible(), true);
  assert.notEqual(await wristcomp.getAttribute("open"), null);
}
async function pause() {
  await page.getByRole("button", { name: "Mettre en pause, consulter la carte et le sac", exact: true }).click();
  await waitState(() => window.qa.observe().paused);
  await assertNativePauseContent();
}
async function resume() {
  await page.getByRole("button", { name: "Reprendre", exact: true }).click();
  await waitState(() => !window.qa.observe().paused);
}
function pausedProjection(value) {
  return { elapsed: value.elapsed, player: value.player, enemies: value.enemies, projectiles: value.projectiles,
    crew: value.crew, captives: value.captives, session: value.session };
}

try {
  const fixture = await open("continuity");
  const decision = await observe();
  assert.equal(decision.native, true);
  assert.equal(decision.paused, true);
  await page.waitForTimeout(450);
  assert.deepEqual(pausedProjection(await observe()), pausedProjection(decision), "the decision freezes every observed native clock and actor");
  await choose("sabotage");
  const began = await observe();
  await page.waitForTimeout(500);
  const live = await observe();
  assert.ok(live.elapsed > began.elapsed + .1);
  const oldShot = began.projectiles.find(shot => shot.id === 900_013);
  const liveShot = live.projectiles.find(shot => shot.id === 900_013);
  assert.ok(oldShot && liveShot && liveShot.x > oldShot.x && liveShot.life < oldShot.life,
    "an actual native projectile continues after the host decision");
  const guard = began.enemies.find(enemy => enemy.active && enemy.alive);
  assert.ok(guard && live.enemies.find(enemy => enemy.id === guard.id)?.attackCooldown < guard.attackCooldown,
    "the existing enemy agent keeps ticking during return");
  await pause();
  const paused = await observe();
  await page.keyboard.down("d"); await page.waitForTimeout(450); await page.keyboard.up("d");
  assert.deepEqual(pausedProjection(await observe()), pausedProjection(paused), "pause freezes player, enemies, projectiles and return systems");
  await screenshot("native-return-paused");
  await resume();
  await identity();
  await hold("interact", 350);
  assert.equal((await observe()).session.escape.armingSeconds, 0, "the extraction point cannot arm a remote console");
  await page.evaluate(() => window.qa.placePlayer("console"));
  const interrupted = await hold("interact", 700);
  assert.ok(interrupted.session.escape.armingSeconds > 0 && !interrupted.session.escape.sabotageArmed);
  await page.waitForTimeout(150);
  assert.equal((await observe()).session.escape.armingSeconds, 0, "release cancels an incomplete arm hold");
  await holdUntil("interact", () => window.qa.observe().session?.escape?.sabotageArmed === true);
  const armed = await observe();
  assert.equal(armed.session.escape.sabotageArmed, true);
  await identity();
  await pause();
  const frozenArmed = await observe();
  await page.waitForTimeout(500);
  assert.deepEqual(pausedProjection(await observe()), pausedProjection(frozenArmed), "an armed reactor countdown also pauses");
  await resume();
  await holdUntil("disarm", () => window.qa.observe().session?.escape?.reactorDisarmedV5 === true);
  const disarmed = await observe();
  assert.equal(disarmed.session.decision, "leave");
  assert.equal(disarmed.session.escape.mission, "return");
  assert.equal(disarmed.session.escape.sabotageArmed, false);
  assert.equal(disarmed.session.escape.secondsLeft, 0);
  assert.equal(disarmed.session.escape.disarmHoldSecondsV5, 5.5);
  await identity();
  await screenshot("native-reactor-disarmed");

  await page.evaluate(() => window.qa.placePlayer("hatch"));
  await hold("interact", 350);
  assert.equal((await observe()).session.escape.hatchSealed, false);
  await page.evaluate(() => window.qa.placeCaptiveNearPlayer());
  await page.locator('[data-native-intent="release"]').click();
  await waitState(() => window.qa.observe().session.escape.captivesV10[0].status === "freed");
  await hold("interact", 150);
  await waitState(() => window.qa.observe().session.escape.captivesV10[0].status === "embarked");
  await page.locator("canvas").first().focus();
  const airborne = await whileHolding("interact", async () => {
    // Scroll/focus is complete before jumping; observe the actual airborne
    // frame, not a later frame after the short native jump has landed.
    await page.keyboard.down("Space");
    try { await waitState(() => !window.qa.observe().player.grounded, 3000); return await observe(); }
    finally { await page.keyboard.up("Space"); }
  });
  assert.equal(airborne.player.grounded, false, "the real native jump leaves the floor");
  assert.equal(airborne.session.escape.hatchSeconds, 0, "an airborne hunter cannot close the physical hatch");
  assert.equal(airborne.session.escape.hatchSealed, false);
  await waitState(() => window.qa.observe().player.grounded);
  await holdUntil("interact", () => window.qa.observe().session?.escape?.hatchSealed === true);
  const sealed = await observe();
  assert.equal(sealed.session.escape.status, "running");
  assert.equal(sealed.session.escape.shipSeparation, 0);
  assert.equal(await page.evaluate(() => window.qa.finished.length), 0);
  await page.waitForTimeout(400);
  assert.equal((await observe()).session.escape.shipSeparation, 0, "sealing the hatch does not invent a piloted departure");
  await identity();
  await screenshot("native-hatch-sealed");
  await holdUntil("thrust", () => !!document.querySelector('[data-ship-boarding-v1="departure"]'));
  const terminalBeforeDebrief = await page.evaluate(() => window.qa.terminalSamples);
  assert.equal(terminalBeforeDebrief.length, 1, "the physical finish requests its durable result before the vignette");
  assert.equal(terminalBeforeDebrief[0].accepted, true);
  assert.equal(await page.evaluate(() => window.qa.finished.length), 0, "opening the vignette is separate from the final UI callback");
  assert.equal(await page.locator("canvas").count(), 0);
  await page.locator("[data-boarding-cinematic-continue]").click();
  await page.locator("[data-ship-boarding-continue]").click();
  await page.locator("[data-ship-boarding-continue]").click();
  const finished = await page.evaluate(() => window.qa.finished);
  assert.equal(finished.length, 1, "the real host reports exactly one final result");
  assert.equal(finished[0].reactorDisarmedV5, true);
  assert.equal(finished[0].shipFate, "spared");
  assert.equal(finished[0].boardingCaptivesOutcomeV10.rescued.length, 1);
  assert.deepEqual(finished[0], terminalBeforeDebrief[0].result);
  assert.equal(await page.evaluate(() => window.qa.terminalSamples.length), 1, "final report clicks cannot commit a second result");
  results.push({ test: "same Canvas/state, live actors, ship-only pause with Wristcomp, physical arm/disarm, rescue, airborne hatch refusal and manual departure",
    status: "passed", fixture, initialElapsed: began.elapsed, liveElapsed: live.elapsed,
    armedHoldSeconds: armed.session.escape.armingSeconds, disarmHoldSeconds: disarmed.session.escape.disarmHoldSecondsV5,
    finalOutcome: finished[0].outcome, clonedParentProps: await page.evaluate(() => window.qa.clonedPropRenders),
    planetaryMapsInBoardingPause: false, wristcompPreserved: true });

  for (const first of ["crew", "captive"]) {
    await open("carry-" + first, true);
    await choose("leave");
    await page.evaluate(() => window.qa.placeCaptiveNearPlayer());
    await page.locator(`[data-native-intent="carry-${first}"]`).click();
    await waitState(() => window.qa.observe().session.escape.crewV6.some(actor => actor.status === "carried") ||
      window.qa.observe().session.escape.captivesV10.some(actor => actor.status === "carried"));
    await page.locator(`[data-native-intent="carry-${first === "crew" ? "captive" : "crew"}"]`).click();
    await page.waitForTimeout(200);
    const carried = await observe(), escape = carried.session.escape;
    assert.equal(escape.crewV6.filter(actor => actor.status === "carried").length, first === "crew" ? 1 : 0);
    assert.equal(escape.captivesV10.filter(actor => actor.status === "carried").length, first === "captive" ? 1 : 0);
    const source = first === "crew" ? carried.crew[0] : carried.captives[0];
    assert.equal(source.health, 0, "carrying never heals the actual wounded body");
    assert.ok(Math.abs(source.x + source.width / 2 - carried.player.x - carried.player.width / 2) < .01);
    assert.ok(Math.abs(source.y + source.height - carried.player.y - carried.player.height) < .01);
    assert.match(escape.event, /portes déjà un blessé/);
    await identity();
    assert.equal(await page.evaluate(() => window.qa.samples.every(sample => sample.valid)), true);
    await screenshot("native-carry-" + first);
    results.push({ test: first + " pickup preserves the actual wounded body and prevents a second passenger", status: "passed" });
  }

  await open("checkpoint");
  await choose("leave");
  await page.evaluate(() => { window.qa.placeCaptiveNearPlayer(); window.qa.accept = false; });
  await page.locator('[data-native-intent="release"]').click();
  const blockedDialog = page.getByRole("dialog", { name: "Chasse en pause · Carte et sac", exact: true });
  const retryCheckpoint = blockedDialog.getByRole("button", { name: "Réessayer la sauvegarde", exact: true });
  await retryCheckpoint.waitFor();
  await assertNativePauseContent();
  await blockedDialog.getByRole("alert").filter({ hasText: "point de reprise" }).waitFor();
  assert.equal(await blockedDialog.getByRole("button", { name: "Reprendre", exact: true }).isEnabled(), false);
  await waitState(() => window.qa.observe().blocked && window.qa.observe().paused);
  const refused = await observe();
  const refusedSample = await page.evaluate(() => window.qa.samples.at(-1));
  assert.equal(refusedSample.valid, true, "the refusal is a persistence refusal, not an invalid fixture");
  assert.equal(refusedSample.accepted, false);
  await page.waitForTimeout(500);
  assert.deepEqual(pausedProjection(await observe()), pausedProjection(refused), "refused durable actions suspend the whole native simulation");
  await screenshot("native-checkpoint-refused");
  await page.evaluate(() => { window.qa.accept = true; });
  await retryCheckpoint.click();
  await retryCheckpoint.waitFor({ state: "hidden" });
  assert.equal(await blockedDialog.isVisible(), true);
  assert.equal(await blockedDialog.getByRole("button", { name: "Reprendre", exact: true }).isEnabled(), true);
  assert.equal((await observe()).paused, true, "a successful retry leaves an explicit pause");
  await identity();
  await resume();
  await page.waitForTimeout(250);
  await pause();
  const saved = await page.evaluate(() => window.qa.saveForReload());
  assert.equal(saved.version, 2);
  assert.equal(saved.nativeV13.phase, "return");
  assert.ok(saved.nativeV13.snapshot.checkpoint.projectiles.some(shot => shot.id === 900_013));
  await page.goto(url + "?scenario=resume", { waitUntil: "networkidle" });
  await page.locator('[data-ship-boarding-v1="escape"] [data-boarding-native-hud-v13]').waitFor();
  await waitState(() => [...document.querySelectorAll("canvas")].some(canvas => canvas.__huntQaState?.boardingReturnV13));
  const restored = await observe(), cp = saved.nativeV13.snapshot.checkpoint;
  assert.equal(restored.paused, true);
  assert.equal(restored.elapsed, cp.elapsed);
  assert.equal(restored.player.x, cp.player.x);
  assert.equal(restored.player.y, cp.player.y);
  assert.equal(restored.player.health, cp.player.health);
  assert.deepEqual(restored.enemies, cp.enemies, "native enemy bodies and timers survive a real page reload");
  assert.deepEqual(restored.projectiles, cp.projectiles, "in-flight projectiles survive a real page reload");
  assert.deepEqual(restored.session, cp.boardingReturnV13);
  await assertNativePauseContent();
  await screenshot("native-checkpoint-resumed-paused");
  await resume();
  await page.waitForTimeout(350);
  const continued = await observe();
  assert.ok(continued.elapsed > restored.elapsed + .1);
  assert.ok(continued.projectiles.find(shot => shot.id === 900_013).x > restored.projectiles.find(shot => shot.id === 900_013).x);
  await page.evaluate(() => {
    window.qa.placePlayer("hatch"); window.qa.placeCaptiveNearPlayer(); window.qa.terminalAccepted = false;
  });
  await holdUntil("interact", () => window.qa.observe().session?.escape?.hatchSealed === true);
  await holdUntil("thrust", () => !!document.querySelector("[data-boarding-result-save-refused]"));
  const firstRefusedResult = await page.evaluate(() => window.qa.terminalSamples);
  assert.equal(firstRefusedResult.length, 1);
  assert.equal(firstRefusedResult[0].accepted, false);
  assert.equal(await page.locator("[data-ship-boarding-continue]").isEnabled(), false);
  assert.equal(await page.locator("canvas").count(), 0, "a refused terminal receipt cannot reactivate the completed native simulation");
  assert.equal(await page.evaluate(() => window.qa.finished.length), 0);
  await screenshot("native-terminal-result-refused");
  const resultRetry = page.getByRole("button", { name: "Réessayer l’enregistrement du résultat", exact: true });
  await resultRetry.click();
  assert.equal(await page.evaluate(() => window.qa.terminalSamples.length), 2);
  assert.equal(await page.locator("[data-ship-boarding-continue]").isEnabled(), false);
  await page.evaluate(() => { window.qa.terminalAccepted = true; });
  await resultRetry.click();
  await page.locator('[data-ship-boarding-v1="departure"]').waitFor();
  const terminalAttempts = await page.evaluate(() => window.qa.terminalSamples);
  assert.deepEqual(terminalAttempts.map(attempt => attempt.accepted), [false, false, true]);
  for (const attempt of terminalAttempts) assert.deepEqual(attempt.result, firstRefusedResult[0].result,
    "each retry proposes the exact same already-finished result");
  assert.equal(await page.locator("canvas").count(), 0);
  await page.locator("[data-boarding-cinematic-continue]").click();
  await page.locator("[data-ship-boarding-continue]").click();
  await page.locator("[data-ship-boarding-continue]").click();
  assert.equal(await page.evaluate(() => window.qa.finished.length), 1);
  assert.equal(await page.evaluate(() => window.qa.terminalSamples.length), 3);
  results.push({ test: "refused checkpoint freezes, retry retains explicit pause, native archive reloads enemies/shots; terminal receipt retries identically without replay",
    status: "passed", savedElapsed: cp.elapsed, resumedElapsed: continued.elapsed, nativeArchiveVersion: saved.version,
    terminalAttempts: terminalAttempts.length, acceptedTerminalReceipts: terminalAttempts.filter(attempt => attempt.accepted).length });
} catch (error) {
  const diagnostic = await page.evaluate(() => ({
    body: document.body.innerText.slice(0, 8000),
    samples: window.qa?.samples.slice(-8),
    canvas: [...document.querySelectorAll("canvas")].map(canvas => ({ width: canvas.width, height: canvas.height,
      exposed: !!canvas.__huntQaState, elapsed: canvas.__huntQaState?.elapsed,
      phase: canvas.__huntQaState?.phase, paused: canvas.__huntQaState?.paused,
      native: canvas.__huntQaState?.boardingReturnV13 })),
  })).catch(() => null);
  results.push({ test: "browser run", status: "failed", error: String(error), stack: error.stack, diagnostic });
  await screenshot("failure").catch(() => {});
  process.exitCode = 1;
} finally {
  const imageStatus = await page.locator("img").evaluateAll(images => ({ total: images.length,
    loaded: images.filter(image => image.complete && image.naturalWidth > 0).length,
    missing: images.filter(image => image.complete && image.naturalWidth === 0).map(image => image.src) })).catch(() => null);
  const passed = results.length === 4 && results.every(result => result.status === "passed") && errors.length === 0;
  if (!passed) process.exitCode = 1;
  const report = { schemaVersion: 1, startedAt, finishedAt: new Date().toISOString(), passed,
    checkoutCommit, sourceSha256, browser: browser.version(), viewport: { width: 1440, height: 1100 },
    components: ["ShipBoardingV1", "HuntCanvas", "ShipBoardingNativeHudV13"], results, errors, warnings, failures,
    missingAssets: [...missing], gitBlobAssetsServed: restoredAssets.size, imageStatus, screenshots,
    scope: "Real host, native Canvas and native HUD with production checkpoint capture. Controlled body/objective poses in the unchanged generated ship, actual DOM buttons and keyboard. Parent inventory/loadout/appearance/control bindings cloned after each accepted checkpoint. No completed campaign, GameClient reward transaction, gamepad, touch, final art, audio or performance validation." };
  await fs.writeFile(path.join(qaRoot, "result.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await context.close(); await browser.close();
  await new Promise(resolve => server.close(resolve));
}
