/** Real outbound/resume Handoff + HuntCanvas + campaign-owner/storage QA.
 *
 * CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-ship-boarding-v14.mjs
 * BOARDING_QA_OUTPUT optionally selects the report/screenshot directory.
 * Bundles stay in memory; absent local assets use exact Git blobs.
 * Run without simultaneous tsc/builds: decoded native art needs its renderer.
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
  : await fs.mkdtemp(path.join(os.tmpdir(), "yautja-boarding-v14-"));
const exec = promisify(execFile);
const startedAt = new Date().toISOString();
const sourceFiles = [
  "app/game/SpaceTravelBoardingHandoffV1.tsx", "app/game/ShipBoardingV1.tsx", "app/game/HuntCanvas.tsx",
  "app/game/GameClient.tsx", "app/game/ShipBoardingNativeHudV13.tsx", "app/game/ShipBoardingV1.module.css",
  "app/game/HuntCanvas.module.css",
  "app/game/systems/shipBoardingNativeSessionV13.ts", "app/game/systems/shipBoardingNativeSystemsV13.ts",
  "app/game/systems/shipBoardingNativeResumeV13.ts", "app/game/systems/shipBoardingNativeResumeV14.ts",
  "app/game/systems/shipBoardingCampaignCheckpointV14.ts", "app/game/systems/shipBoardingResumeV4.ts",
  "app/game/systems/shipBoardingResumeShapeV13.ts", "app/game/systems/shipBoardingResolutionV2.ts",
  "app/game/systems/spaceTravelBoardingV1.ts", "app/game/systems/spaceRoutesV159.ts", "app/game/save.ts",
  "scripts/fixtures/ship-boarding-v14.tsx", "scripts/qa-ship-boarding-v14.mjs",
];
const sourceSha256 = Object.fromEntries(await Promise.all(sourceFiles.map(async file =>
  [file, createHash("sha256").update(await fs.readFile(path.join(repo, file))).digest("hex")])));
const checkoutCommit = (await exec("git", ["rev-parse", "HEAD"], { cwd: repo })).stdout.trim();
await fs.mkdir(qaRoot, { recursive: true });
const built = await build({ entryPoints: [path.join(repo, "scripts/fixtures/ship-boarding-v14.tsx")], bundle: true,
  outfile: path.join(qaRoot, "harness.js"), write: false, format: "esm", platform: "browser", jsx: "automatic",
  nodePaths: [path.join(repo, "node_modules")], loader: { ".module.css": "local-css" },
  define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent" });
const bundles = new Map(built.outputFiles.map(file => ["/" + path.basename(file.path), file.contents]));
const html = `<!doctype html><html lang="fr"><meta charset="utf-8">
  <title>Native outbound boarding V14 QA</title><link rel="stylesheet" href="/harness.css">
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
const launchBrowser = () => chromium.launch({
  ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
  headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
let browser = await launchBrowser();
await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
const url = `http://127.0.0.1:${server.address().port}/`;
const errors = [], warnings = [], failures = [], results = [], screenshots = [];
let context, page, fixtureInfo = null;
async function freshPage() {
  // The atlas decoder/GPU process can retain the previous scene after a
  // context closes. A fresh browser releases that memory between independent
  // scenarios; each actual suspension/reload still keeps its original context.
  if (context) {
    await context.close();
    await browser.close();
    browser = await launchBrowser();
  }
  context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  page = await context.newPage();
  page.setDefaultTimeout(20_000);
  page.on("pageerror", error => errors.push(String(error)));
  page.on("console", message => { if (message.type() === "error") warnings.push(message.text()); });
  page.on("requestfailed", request => failures.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on("crash", () => failures.push({ url: page.url(), error: "Chromium renderer crashed" }));
}
const observe = () => page.evaluate(() => window.qa.observe());
const disk = () => page.evaluate(() => window.qa.disk());
const waitState = (predicate, timeout = 45_000) => page.waitForFunction(predicate, null, { timeout });
const identity = async () => assert.deepEqual(await page.evaluate(() => window.qa.identity()), { canvas: true, game: true },
  "the original DOM Canvas and original mutable GameState survive cloned parent props and native phases");
const physical = state => ({ elapsed: state.elapsed, player: state.player, arsenal: state.arsenal, enemies: state.enemies,
  projectiles: state.projectiles, crew: state.crew, captives: state.captives });
const actorHealth = actors => actors.map(actor => ({ id: actor.id, health: actor.health, status: actor.status }));
async function screenshot(name) {
  const destination = path.join(qaRoot, name + ".png");
  await page.screenshot({ path: destination, fullPage: true }); screenshots.push(destination);
}
async function open(scenario, { crew = false, start = true } = {}) {
  await freshPage();
  await page.goto(url + "?scenario=" + scenario, { waitUntil: "networkidle" });
  await page.locator('[data-ship-boarding-v1="briefing"]').waitFor();
  await page.locator('[data-boarding-approach="stealth"]').click();
  if (crew) {
    await page.locator('[data-boarding-crew-select="karhek"]').click();
    await page.locator('[data-boarding-crew-select="saketh"]').click();
  }
  await page.locator("[data-ship-boarding-start]").click();
  await page.getByRole("button", { name: "Commencer la chasse", exact: true }).waitFor({ timeout: 90_000 });
  await waitState(() => window.qa.samples.length > 0);
  await page.evaluate(() => window.qa.rememberIdentity());
  fixtureInfo = await page.evaluate(() => window.qa.fixture);
  assert.equal(fixtureInfo.shipReceipt.owned, true);
  if (start) {
    await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click();
    await waitState(() => window.qa.observe().elapsed > 0);
  }
  return fixtureInfo;
}
const pauseDialog = () => page.getByRole("dialog", { name: "Chasse en pause · Carte et sac" });
async function pause() {
  await page.getByRole("button", { name: "Mettre en pause, consulter la carte et le sac", exact: true }).click();
  await pauseDialog().waitFor();
  await waitState(() => window.qa.observe().paused);
}
async function resume() {
  await pauseDialog().getByRole("button", { name: "Reprendre", exact: true }).click();
  await waitState(() => !window.qa.observe().paused && !window.qa.observe().blocked);
}
async function moveRight(distance = 18) {
  await page.locator("canvas").first().focus();
  const start = (await observe()).player.x;
  await page.keyboard.down("ArrowRight");
  try {
    await page.waitForFunction(({ start, distance }) => window.qa.observe().player.x > start + distance,
      { start, distance }, { timeout: 45_000 });
  } finally { await page.keyboard.up("ArrowRight"); }
}
async function assertFrozen() {
  const before = physical(await observe());
  await page.waitForTimeout(500);
  assert.deepEqual(physical(await observe()), before, "a refused checkpoint freezes actual native actors and clock");
  return before;
}

let thrown = null, failureObservation = null;
try {
  console.log("V14: initial checkpoint refusal");
  await open("initial-refusal", { start: false });
  const initialRefusal = await page.evaluate(() => window.qa.samples.at(-1));
  assert.equal(initialRefusal.valid, true);
  assert.equal(initialRefusal.accepted, false);
  assert.equal(initialRefusal.failure, "write-failed");
  assert.equal((await observe()).elapsed, 0);
  assert.equal(await page.getByRole("button", { name: "Commencer la chasse", exact: true }).isEnabled(), false);
  assert.equal(await page.getByRole("button", { name: "Passer le briefing", exact: true }).isEnabled(), false);
  await waitState(() => document.activeElement?.hasAttribute("data-native-boarding-retry-v14") === true);
  assert.equal(await page.locator("#root").getAttribute("inert"), "", "the visible viewport dialog owns focus above the real Handoff");
  await assertFrozen();
  assert.equal((await disk()).checkpoint, null, "refused initial capture cannot become a durable boarding");
  await screenshot("01-initial-write-refused");
  await page.evaluate(() => window.qa.setWriteFailure(false));
  await page.locator("[data-native-boarding-retry-v14]").click();
  await waitState(() => window.qa.samples.at(-1)?.accepted === true);
  await waitState(() => document.activeElement?.textContent === "Commencer la chasse");
  await identity();
  assert.equal((await observe()).elapsed, 0, "successful initial retry keeps the original mission briefing");
  const initialDisk = await disk();
  assert.equal(initialDisk.checkpoint.version, 3);
  assert.equal(initialDisk.checkpoint.nativeV14.phase, "hunt");
  assert.equal(initialDisk.checkpoint.nativeV14.elapsed, 0);
  assert.equal(initialDisk.checkpoint.nativeV14.retryCheckpoint, null);
  assert.equal(initialDisk.checkpoint.baseResult, null);
  await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click();
  await waitState(() => window.qa.observe().elapsed > 0);
  assert.equal(await page.locator("#root").getAttribute("inert"), null);
  results.push({ test: "initial accepted campaign capture gates native combat; failed write/retry preserve original briefing and actors",
    status: "passed", initialRefusal, initialArchiveVersion: initialDisk.checkpoint.version, initialElapsed: 0 });

  console.log("V14: live combat, durable suspension, true reload and native transition");
  await open("outbound", { crew: true });
  const arranged = await page.evaluate(() => window.qa.stageCombat());
  await waitState(() => window.qa.observe().damageTaken >= 17);
  await moveRight(32);
  await page.waitForFunction(({ id, x }) => window.qa.observe().enemies.some(enemy => enemy.id === id && Math.abs(enemy.x - x) > 1),
    { id: arranged.guardId, x: arranged.guardX }, { timeout: 45_000 });
  await pause();
  const combat = await observe();
  assert.ok(["tracking", "target", "trophy"].includes(combat.phase));
  assert.equal(combat.session, null);
  assert.equal(combat.player.health, arranged.health - 17, "hurtPlayer applied the controlled hostile projectile");
  assert.equal(combat.crew.length, 2);
  assert.equal(combat.crew[0].health, combat.crew[0].maxHealth - 23);
  assert.equal(combat.captives[0].health, combat.captives[0].maxHealth - 11);
  assert.ok(combat.projectiles.some(shot => shot.id === 900_014), "a live native projectile remains in outbound combat");
  const combatArchive = (await disk()).checkpoint;
  assert.equal(combatArchive.nativeV14.phase, "hunt");
  assert.equal(combatArchive.baseResult, null);
  assert.equal(combatArchive.nativeV14.snapshot.checkpoint.player.health, combat.player.health);
  await identity();
  await screenshot("02-outbound-live-combat-saved");
  await resume();
  await moveRight(20);
  await page.evaluate(() => window.qa.setWriteFailure(true));
  await pause();
  await waitState(() => window.qa.observe().blocked);
  assert.equal(await pauseDialog().getByRole("button", { name: "Reprendre", exact: true }).isEnabled(), false);
  const refusedPhysical = await assertFrozen();
  assert.equal((await page.evaluate(() => window.qa.samples.at(-1))).failure, "write-failed");
  await page.evaluate(() => window.qa.setWriteFailure(false));
  await page.locator("[data-native-boarding-retry-v13]").click();
  await waitState(() => !window.qa.observe().blocked);
  assert.equal((await observe()).paused, true, "retry accepts the write without resuming combat");
  assert.deepEqual(physical(await observe()), refusedPhysical);
  await identity();
  await page.evaluate(() => window.qa.setWriteFailure(true));
  await pauseDialog().getByRole("button", { name: "Suspendre et sauvegarder", exact: true }).click();
  assert.equal(await page.evaluate(() => window.qa.suspended), 0);
  assert.equal(await page.locator('[data-space-travel-boarding="attack"]').count(), 1);
  await waitState(() => window.qa.observe().blocked);
  await assertFrozen();
  await screenshot("03-outbound-suspend-refused");
  await page.evaluate(() => window.qa.setWriteFailure(false));
  await page.locator("[data-native-boarding-retry-v13]").click();
  await waitState(() => !window.qa.observe().blocked);
  const beforeSuspend = await observe();
  await pauseDialog().getByRole("button", { name: "Suspendre et sauvegarder", exact: true }).click();
  await page.locator("[data-qa-suspended]").waitFor();
  assert.equal(await page.evaluate(() => window.qa.suspended), 1);
  const suspendedDisk = await disk();
  assert.equal(suspendedDisk.checkpoint.nativeV14.phase, "hunt");
  assert.equal(suspendedDisk.checkpoint.baseResult, null);
  assert.equal(suspendedDisk.pending.contactId, fixtureInfo.contact.contactId, "suspend does not settle the live contact");
  const savedConfiguration = suspendedDisk.checkpoint.configuration;
  await page.goto(url + "?scenario=resume", { waitUntil: "networkidle" });
  await page.locator('[data-ship-boarding-v1="hunt"]').waitFor({ timeout: 90_000 });
  await waitState(() => [...document.querySelectorAll("canvas")].some(canvas => !!canvas.__huntQaState));
  const restored = await observe();
  assert.equal(await page.evaluate(() => window.qa.loadedCampaign), true);
  assert.equal(restored.phase, beforeSuspend.phase);
  assert.equal(restored.session, null, "reload must not fabricate a decision or return session");
  assert.equal(restored.player.health, beforeSuspend.player.health);
  assert.equal(restored.damageTaken, beforeSuspend.damageTaken);
  assert.deepEqual(restored.player.weaponAmmo, beforeSuspend.player.weaponAmmo);
  assert.equal(restored.arsenal.difficultyId, savedConfiguration.difficulty);
  assert.deepEqual(actorHealth(restored.crew), actorHealth(beforeSuspend.crew));
  assert.deepEqual(actorHealth(restored.captives), actorHealth(beforeSuspend.captives));
  assert.ok(Math.abs(restored.player.x - beforeSuspend.player.x) <= 24, "reload restores the actual outbound body position");
  assert.ok(restored.elapsed >= beforeSuspend.elapsed && restored.elapsed <= beforeSuspend.elapsed + 2);
  assert.ok(restored.projectiles.some(shot => shot.id === 900_014));
  assert.deepEqual((await disk()).checkpoint.configuration, savedConfiguration,
    "archived hunt configuration stays authoritative when the new hunter preference is elder");
  await page.evaluate(() => window.qa.rememberIdentity());
  if (restored.paused) {
    if (await pauseDialog().count()) await resume();
    else if (await page.getByRole("button", { name: "Commencer la chasse", exact: true }).count())
      throw new Error("A live outbound archive must not reopen the initial mission briefing");
  }
  await screenshot("04-outbound-reloaded");
  console.log("V14: outbound reload verified; arranging the native objective within its displacement lease");
  await page.evaluate(() => window.qa.setDecisionWriteFailure(true));
  await waitState(() => window.qa.prepareExtraction());
  await page.locator("canvas").first().focus();
  await page.keyboard.press("e");
  await page.locator('[data-ship-boarding-v1="decision"]').waitFor();
  await identity();
  await page.locator("[data-boarding-decision-save-refused]").waitFor();
  await page.locator('[data-boarding-departure="leave"]').click();
  assert.equal(await page.locator('[data-ship-boarding-v1="escape"]').count(), 0);
  assert.equal((await observe()).session.phase, "decision");
  assert.equal((await disk()).checkpoint.nativeV14.phase, "hunt", "a refused decision cannot skip its campaign lease directly to return");
  await page.evaluate(() => window.qa.setDecisionWriteFailure(false));
  await page.locator('[data-boarding-departure="leave"]').click();
  await page.locator('[data-ship-boarding-v1="escape"] [data-boarding-native-hud-v13]').waitFor();
  await waitState(() => window.qa.observe().session?.phase === "return" && !window.qa.observe().paused);
  await identity();
  const returning = await observe();
  assert.ok(returning.elapsed >= restored.elapsed);
  assert.ok(returning.projectiles.some(shot => shot.id === 900_014));
  assert.deepEqual(actorHealth(returning.crew), actorHealth(restored.crew));
  await pause();
  const returnDisk = await disk();
  const decisionSample = await page.evaluate(() => window.qa.samples.find(sample => sample.phase === "decision" && sample.accepted));
  assert.ok(decisionSample, "retry persists the decision before it grants the native return");
  assert.equal(returnDisk.checkpoint.version, 3);
  assert.equal(returnDisk.checkpoint.nativeV14.phase, "return");
  assert.deepEqual(returnDisk.checkpoint.configuration, savedConfiguration);
  await screenshot("05-native-return-after-outbound-reload");
  results.push({ test: "live native movement, AI, projectile damage and wounded actors survive durable suspension and full campaign reload",
    status: "passed", resumedElapsed: restored.elapsed, savedElapsed: beforeSuspend.elapsed,
    playerHealth: restored.player.health, crew: actorHealth(restored.crew), captives: actorHealth(restored.captives),
    projectileId: 900_014, configurationDifficulty: savedConfiguration.difficulty });
  results.push({ test: "refused pause/suspend freeze; accepted retry remains paused; explicit native decision/return keeps the resumed Canvas and V3 configuration",
    status: "passed", decisionRefusalHeld: true,
    versions: [suspendedDisk.checkpoint.version, returnDisk.checkpoint.version],
    phases: [suspendedDisk.checkpoint.nativeV14.phase, decisionSample.phase, returnDisk.checkpoint.nativeV14.phase] });

  console.log("V14: foreign archive and stale campaign writer");
  await open("stale-campaign");
  await moveRight();
  await pause();
  const ownerRefusals = await page.evaluate(() => window.qa.verifyOwnerRefusals());
  for (const [name, refused] of Object.entries(ownerRefusals)) assert.equal(refused, true, name);
  assert.equal((await page.evaluate(() => window.qa.injectExternalWrite())).changed, true);
  await pauseDialog().getByRole("button", { name: "Suspendre et sauvegarder", exact: true }).click();
  await waitState(() => window.qa.observe().blocked);
  assert.equal((await page.evaluate(() => window.qa.samples.at(-1))).failure, "save-conflict");
  assert.equal(await page.evaluate(() => window.qa.suspended), 0);
  await assertFrozen();
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.locator("[data-native-boarding-retry-v13]").click();
    assert.equal((await page.evaluate(() => window.qa.samples.at(-1))).failure, "save-conflict");
    assert.equal(await page.evaluate(() => window.qa.externalWritePreserved()), true);
  }
  await screenshot("06-stale-campaign-refused");
  results.push({ test: "production owner rejects foreign/wrong/stale/configuration/settled checkpoints; confirmed newer campaign cannot be overwritten by suspend or retries",
    status: "passed", ownerRefusals, writeFailure: "save-conflict", retries: 2 });

  console.log("V14: native terminal death and durable result refusal/retry");
  await open("death");
  await page.evaluate(() => { window.qa.setWriteFailure(true); window.qa.fatalNativeHit(); });
  await page.locator("[data-boarding-result-save-refused]").waitFor();
  const terminalFirst = await page.evaluate(() => window.qa.terminalSamples[0]);
  assert.equal(terminalFirst.result.outcome, "lost");
  assert.equal(terminalFirst.accepted, false);
  assert.equal(terminalFirst.failure, "write-failed");
  assert.equal(terminalFirst.native.phase, "dead");
  assert.equal(terminalFirst.native.player.health, 0);
  assert.equal(terminalFirst.native.secondWindUsed, true);
  assert.equal(await page.getByRole("button", { name: /Recommencer la chasse|Reprendre au relais|Rejouer la chasse/ }).count(), 0);
  assert.equal(await page.locator("[data-ship-boarding-continue]").isEnabled(), false);
  await page.getByRole("button", { name: "Réessayer l’enregistrement du résultat", exact: true }).click();
  assert.equal(await page.evaluate(() => window.qa.terminalSamples.length), 2);
  assert.equal(await page.evaluate(() => window.qa.terminalSamples[1].accepted), false);
  await screenshot("07-native-death-result-refused");
  await page.evaluate(() => window.qa.setWriteFailure(false));
  await page.getByRole("button", { name: "Réessayer l’enregistrement du résultat", exact: true }).click();
  await waitState(() => window.qa.terminalSamples.at(-1)?.accepted === true);
  const settledDisk = await disk();
  assert.equal(settledDisk.checkpoint, null, "accepted fatal result removes the old living archive atomically");
  assert.equal(settledDisk.pending, null, "accepted fatal result advances the campaign contact");
  assert.equal(await page.locator('[data-ship-boarding-v1="departure"]').count(), 0,
    "outbound death does not invent an evacuation cinematic");
  await page.locator("[data-ship-boarding-continue]").click();
  assert.equal(await page.evaluate(() => window.qa.finished.length), 1);
  assert.equal(await page.evaluate(() => window.qa.terminalSamples.length), 3);
  await page.goto(url + "?scenario=settled", { waitUntil: "networkidle" });
  await page.locator('[data-qa-campaign-settled="true"]').waitFor();
  assert.equal((await disk()).checkpoint, null);
  assert.equal((await disk()).pending, null);
  assert.equal(await page.locator("canvas").count(), 0);
  await screenshot("08-fatal-result-survives-reload");
  results.push({ test: "real post-Second-Wind native death is terminal; two failed writes remain reviewable; accepted result clears the living archive and settles once across reload",
    status: "passed", outcome: terminalFirst.result.outcome, rejectedWrites: 2, acceptedWrites: 1,
    terminalPlayerHealth: terminalFirst.native.player.health, pendingAfterReload: null, checkpointAfterReload: null,
    clanMarksAfterResult: settledDisk.clanMarks });
  assert.deepEqual(errors, [], "no browser JavaScript errors");
  assert.deepEqual(warnings, [], "no console errors");
  assert.deepEqual(failures, [], "no failed native asset requests or renderer crashes");
  assert.deepEqual([...missing], [], "all requested game art is present in the checkout or exact Git blobs");
} catch (error) {
  thrown = error;
  try { failureObservation = await page?.evaluate(() => ({
    samples: window.qa?.samples, terminal: window.qa?.terminalSamples,
    native: [...document.querySelectorAll("canvas")].some(canvas => canvas.__huntQaState) ? window.qa.observe() : null,
    text: document.body.innerText.slice(0, 6500),
  })); } catch {}
  try { await screenshot("failure"); } catch {}
} finally {
  const imageStatus = page && !page.isClosed() ? await page.evaluate(() => ({
    total: document.images.length, loaded: [...document.images].filter(image => image.complete && image.naturalWidth > 0).length,
    missing: [...document.images].filter(image => !image.complete || !image.naturalWidth).map(image => image.currentSrc),
  })).catch(() => null) : null;
  const report = { schemaVersion: 1, startedAt, finishedAt: new Date().toISOString(), passed: thrown === null,
    checkoutCommit, sourceSha256, browser: await browser.version(), viewport: { width: 1440, height: 1100 },
    components: ["SpaceTravelBoardingHandoffV1", "ShipBoardingV1", "HuntCanvas", "ShipBoardingNativeHudV13"],
    productionOwnership: ["prepareShipBoardingNativeCheckpointV14", "writeSaveWithStatus", "loadSaveWithStatus", "resolveSpaceTravelContactV1"],
    fixture: fixtureInfo, results, errors, warnings, failures, missingAssets: [...missing],
    gitBlobAssetsServed: restoredAssets.size, imageStatus, screenshots,
    ...(thrown ? { failure: String(thrown), failureObservation } : {}),
    scope: "Real host/Handoff/native simulation and actual campaign checkpoint helper/storage. Ship acquisition and route reducers establish an actual contact. Controlled projectile/body/objective arrangements and explicitly supplied triad; native movement, AI, damage, initial briefing, pause, retries, suspend, reload, decision/return and death use production paths. Terminal fixture commits route/marks/checkpoint atomically with production reducers/writer; it does not mount GameClient or certify its complete journal, roster, recruitment/eligibility, campaign rewards, full played combat, gamepad/touch, final art/audio or measured performance. Historical V13 QA is unchanged.",
  };
  const resultPath = path.join(qaRoot, "result.json");
  await fs.writeFile(resultPath, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ passed: report.passed, result: resultPath, tests: results.length, screenshots: screenshots.length,
    errors: errors.length, warnings: warnings.length, failures: failures.length, missingAssets: missing.size,
    ...(thrown ? { failure: String(thrown) } : {}) }, null, 2));
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
if (thrown) throw thrown;
