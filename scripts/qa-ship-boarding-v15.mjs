/** Real native return, complete campaign settlement and ordered two-page conflict QA.
 *
 * CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-ship-boarding-v15.mjs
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
  : await fs.mkdtemp(path.join(os.tmpdir(), "yautja-boarding-v15-"));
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
  "app/game/systems/shipBoardingCampaignSettlementV15.ts", "app/game/systems/shipBoardingCrewEligibilityV6.ts",
  "app/game/systems/shipBoardingCrewV6.ts", "app/game/systems/shipBoardingCaptivesV10.ts",
  "app/game/systems/shipBoardingCargoLogV19.ts", "app/game/shipBoardingArtV16.ts",
  "app/game/systems/shipBoardingV1.ts", "app/game/systems/shipBoardingJournalV2.ts", "app/game/systems/planetInsertion.ts",
  "app/game/systems/companionResidence.ts", "scripts/fixtures/ship-boarding-campaign-v15.ts",
  "scripts/fixtures/ship-boarding-v15.tsx", "scripts/qa-ship-boarding-v15.mjs",
];
const sourceSha256 = Object.fromEntries(await Promise.all(sourceFiles.map(async file =>
  [file, createHash("sha256").update(await fs.readFile(path.join(repo, file))).digest("hex")])));
const checkoutCommit = (await exec("git", ["rev-parse", "HEAD"], { cwd: repo })).stdout.trim();
await fs.mkdir(qaRoot, { recursive: true });
const built = await build({ entryPoints: [path.join(repo, "scripts/fixtures/ship-boarding-v15.tsx")], bundle: true,
  outfile: path.join(qaRoot, "harness.js"), write: false, format: "esm", platform: "browser", jsx: "automatic",
  // Preserve public URLs in the CSS. The harness serves them from the checkout.
  plugins: [{ name: "public-assets", setup(context) {
    context.onResolve({ filter: /^\/game\// }, args => ({ path: args.path, external: true }));
  } }],
  nodePaths: [path.join(repo, "node_modules")], loader: { ".module.css": "local-css" },
  define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent" });
const bundles = new Map(built.outputFiles.map(file => ["/" + path.basename(file.path), file.contents]));
const html = `<!doctype html><html lang="fr"><meta charset="utf-8">
  <title>Native boarding campaign settlement V15 QA</title><link rel="stylesheet" href="/harness.css">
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
const softwareRendering = process.env.BOARDING_QA_SOFTWARE_RENDERING === "1";
const chromiumLaunch = { ignoreDefaultArgs: ["--disable-dev-shm-usage"],
  args: ["--no-sandbox", ...(softwareRendering ? ["--disable-gpu"] : [])] };
const launchBrowser = () => chromium.launch({
  ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
  // This executor has a full-size /dev/shm while /tmp is a shared, crowded
  // artifact volume. Keep Chromium IPC on its actual shared-memory filesystem.
  headless: true, ...chromiumLaunch,
});
let browser = await launchBrowser();
await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
const url = `http://127.0.0.1:${server.address().port}/`;
const errors = [], warnings = [], failures = [], results = [], screenshots = [];
let context, page, peer = null, fixtureInfo = null;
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
  page.on("console", message => {
    if (message.type() === "error") warnings.push(message.text());
    if (message.text().startsWith("V15 checkpoint refusal")) console.log(message.text());
  });
  page.on("requestfailed", request => failures.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on("crash", () => failures.push({ url: page.url(), error: "Chromium renderer crashed" }));
}
const observe = () => page.evaluate(() => window.qa.observe());
const disk = () => page.evaluate(() => window.qa.disk());
const waitState = (predicate, timeout = 45_000) => page.waitForFunction(predicate, null, { timeout });
const identity = async () => assert.deepEqual(await page.evaluate(() => window.qa.identity()), { canvas: true, game: true });
async function screenshot(name, target = page) {
  const destination = path.join(qaRoot, name + ".png");
  await target.screenshot({ path: destination, fullPage: true }); screenshots.push(destination);
}
async function open(scenario) {
  await freshPage();
  await page.goto(url + "?scenario=" + scenario, { waitUntil: "networkidle" });
  await page.locator('[data-ship-boarding-v1="briefing"]').waitFor();
  fixtureInfo = await page.evaluate(() => window.qa.fixture);
  assert.equal(fixtureInfo.shipReceipt.owned, true);
  assert.deepEqual(fixtureInfo.initial.eligible, ["karhek", "saketh"]);
  assert.equal(fixtureInfo.initial.residence.revision, 6);
  assert.ok(fixtureInfo.initial.presence.every(member => member.serviceAvailable && member.location === "aboard"));
  assert.equal(fixtureInfo.initial.clanMarks, 60, "two real refits debit their 20 marks before the encounter");
  await page.locator('[data-boarding-approach="stealth"]').click();
  await page.locator('[data-boarding-crew-select="karhek"]').click();
  await page.locator('[data-boarding-crew-select="saketh"]').click();
  await page.locator("[data-ship-boarding-start]").click();
  await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click({ timeout: 90_000 });
  await waitState(() => window.qa.observe().elapsed > 0);
  await page.evaluate(() => window.qa.rememberIdentity());
  assert.equal((await observe()).crew.length, 2);
}
async function whileHolding(intent, predicate, timeout = 45_000) {
  const button = page.locator(`[data-native-intent="${intent}"]`);
  await button.scrollIntoViewIfNeeded();
  const box = await button.boundingBox(); assert.ok(box);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  try { await waitState(predicate, timeout); } finally { await page.mouse.up(); }
}
async function reloadDuringPressure() {
  const inventory = () => page.evaluate(() => JSON.parse(window.qa.durableBytes()).inventory);
  const initialInventory = await inventory();
  await waitState(() => window.qa.arrangeFloorStop("console"));
  await whileHolding("interact", () => window.qa.observe().session.escape.sabotageArmed, 120_000);
  await page.locator('[data-native-intent="disarm"]').waitFor();
  await whileHolding("disarm", () => window.qa.observe().session.escape.reactorDisarmedV5, 180_000);
  const disarmed = await observe();
  assert.equal(disarmed.session.escape.breaches[0].kind, "vacuum");
  assert.equal(disarmed.session.escape.sealedBreaches.length, 0);
  await waitState(() => window.qa.arrangeFloorStop("breach"));
  await page.waitForFunction(health => {
    const { player, session } = window.qa.observe();
    return player.health < health && session.escape.oxygenPercent < 96;
  }, disarmed.player.health, { timeout: 60_000 });
  await page.getByRole("button", { name: "Mettre en pause, consulter la carte et le sac", exact: true }).click();
  await waitState(() => window.qa.observe().paused);
  const frozen = await observe(), saved = await disk();
  assert.equal(frozen.blocked, false);
  assert.equal(saved.checkpoint.version, 3);
  assert.equal(saved.checkpoint.contactId, fixtureInfo.contact.contactId);
  const cp = saved.checkpoint.nativeV14.snapshot.checkpoint;
  assert.deepEqual(cp.boardingReturnV13, frozen.session);
  assert.ok(cp.boardingReturnV13.escape.cargoLogV19.copiedAt > 0);
  assert.equal(cp.player.health, frozen.player.health);
  await screenshot("09-v3-vacuum-paused");
  await page.goto(url + "?scenario=resume", { waitUntil: "networkidle", timeout: 120_000 });
  await page.locator("[data-boarding-native-hud-v13]").waitFor({ timeout: 120_000 });
  await waitState(() => [...document.querySelectorAll("canvas")].some(c => c.__huntQaState?.boardingReturnV13));
  const restored = await observe();
  assert.equal(restored.paused, true);
  assert.equal(restored.elapsed, cp.elapsed);
  assert.deepEqual(restored.session, cp.boardingReturnV13);
  assert.deepEqual(restored.captives, cp.boardingCaptivesV10);
  assert.equal(restored.player.health, cp.player.health);
  assert.deepEqual(restored.player.weaponAmmo, cp.player.weaponAmmo);
  assert.equal(restored.player.medicomps, cp.player.medicomps);
  const loaded = await page.evaluate(() => window.qa.memory());
  assert.deepEqual(loaded.pending, saved.pending);
  assert.deepEqual(loaded.routes, saved.routes);
  assert.deepEqual(loaded.checkpoint.configuration.inventory, saved.checkpoint.configuration.inventory);
  assert.deepEqual(await inventory(), initialInventory);
  await screenshot("10-v3-vacuum-restored");
  await page.evaluate(() => window.qa.rememberIdentity());
  await page.getByRole("button", { name: "Reprendre", exact: true }).click();
  await page.waitForFunction(health => window.qa.observe().player.health < health,
    restored.player.health, { timeout: 60_000 });
  results.push({ test: "SYS02-R1-QA-037 route archive restores the original contact under vacuum damage",
    status: "passed", version: saved.checkpoint.version, tripId: saved.checkpoint.tripId,
    contactId: saved.checkpoint.contactId, health: restored.player.health,
    oxygen: restored.session.escape.oxygenPercent, elapsed: restored.elapsed,
    copiedAt: restored.session.escape.cargoLogV19.copiedAt, sameInventory: true });
}

async function reachReturn(copyCargo = false, vacuum = false) {
  await waitState(() => window.qa.prepareExtraction());
  await page.locator("canvas").first().focus();
  await page.keyboard.press("e");
  await page.locator('[data-ship-boarding-v1="decision"]').waitFor();
  assert.equal((await disk()).checkpoint.nativeV14.phase, "decision");
  await page.locator(vacuum ? '[data-boarding-departure="sabotage"]' : '[data-boarding-departure="leave"]').click();
  await page.locator('[data-ship-boarding-v1="escape"] [data-boarding-native-hud-v13]').waitFor();
  await waitState(() => window.qa.observe().session?.phase === "return" && !window.qa.observe().paused);
  await identity();
  const before = await disk();
  assert.ok((await observe()).session.escape.cargoLogV19);
  if (copyCargo) {
    await waitState(() => window.qa.arrangeFloorStop("reader"));
    await page.locator('[data-native-intent="copy-cargo-log"]').waitFor();
    await screenshot(vacuum ? "08b-native-reader-before-breach" : "00-native-cargo-log-reader");
    await whileHolding("copy-cargo-log", () => window.qa.observe().session.escape.cargoLogV19.copiedAt !== null);
    const copied = await disk();
    const log = copied.checkpoint.nativeV14.snapshot.checkpoint.boardingReturnV13.escape.cargoLogV19;
    assert.ok(log.copiedAt > 0);
    assert.deepEqual(copied.journal, before.journal);
    assert.deepEqual(copied.routes, before.routes);
    assert.equal((await observe()).blocked, false);
    await identity();
  }
  if (vacuum) await reloadDuringPressure();
  console.log("V15: confirmed native return; waiting for physical arrangement within elapsed bound");
  await waitState(() => window.qa.arrangeHatch());
  console.log("V15: hatch pose reached; using native captive release and embarkation");
  await fs.writeFile(path.join(qaRoot, "diagnostic-pre-release.json"), JSON.stringify(await page.evaluate(() => ({
    samples: window.qa.samples, native: window.qa.observe(), disk: window.qa.disk(), lastRefusal: window.qa.lastRefusal,
  })), null, 2));
  await screenshot("diagnostic-before-native-release-" + (await page.evaluate(() => window.qa.scenario)));
  await page.locator('[data-native-intent="release"]').click();
  await waitState(() => window.qa.observe().session?.escape?.captivesV10?.[0]?.status === "freed");
  assert.equal((await observe()).blocked, false, "native captive release keeps its actual checkpoint accepted");
  await whileHolding("interact", () => window.qa.observe().session?.escape?.hatchSealed === true);
  const sealed = await observe();
  assert.deepEqual(sealed.session.escape.crewV6.map(actor => actor.status), ["embarked", "embarked"]);
  assert.equal(sealed.session.escape.captivesV10[0].status, "embarked");
  assert.equal(sealed.session.escape.status, "running");
  assert.equal(sealed.session.escape.shipSeparation, 0);
  const atHatch = await disk();
  assert.equal(atHatch.checkpoint.nativeV14.phase, "return");
  assert.deepEqual(atHatch.journal, before.journal);
  assert.deepEqual(atHatch.routes, before.routes);
  assert.equal(await page.evaluate(() => window.qa.terminalSamples.length), 0);
  assert.equal(sealed.session.escape.cargoLogV19.copiedAt !== null, copyCargo);
  await identity();
  return sealed;
}
async function finishRefused() {
  await page.evaluate(() => window.qa.setWriteFailure(true));
  const before = await disk();
  const bytes = await page.evaluate(() => window.qa.durableBytes());
  await whileHolding("thrust", () => !!document.querySelector("[data-boarding-result-save-refused]"));
  const first = await page.evaluate(() => window.qa.terminalSamples[0]);
  assert.equal(first.accepted, false);
  assert.equal(first.failure, "write-failed");
  assert.equal(first.result.returnedToAirlock, true);
  assert.equal(first.result.outcome, "extracted");
  assert.deepEqual(first.result.boardingCrewOutcomeV6.extracted, ["karhek", "saketh"]);
  assert.deepEqual(first.result.boardingCrewOutcomeV6.injured, ["karhek"]);
  assert.equal(first.result.boardingCaptivesOutcomeV10.rescued.length, 1);
  assert.equal(await page.evaluate(() => window.qa.durableBytes()), bytes, "failed terminal write changes no campaign field");
  assert.equal(await page.locator("[data-ship-boarding-continue]").isEnabled(), false);
  return { before, first };
}
const retryResult = () => page.getByRole("button", { name: "Réessayer l’enregistrement du résultat", exact: true }).click();
function assertSettled(value, before, receipt, { loss = false } = {}) {
  assert.equal(value.checkpoint, null);
  assert.equal(value.pending, null);
  assert.equal(value.journal.entries.length, (before.journal?.entries.length ?? 0) + 1);
  const entry = value.journal.entries.at(-1);
  assert.equal(entry.outcome, receipt.outcome);
  assert.equal(entry.tripId, fixtureInfo.contact.tripId);
  assert.equal(entry.contactId, fixtureInfo.contact.contactId);
  assert.equal(value.clanMarks, before.clanMarks + entry.marksDelta);
  assert.equal(value.roster.settledRunIds.filter(id => id === receipt.boardingCrewOutcomeV6.runId).length, 1);
  assert.deepEqual(value.roster.members.map(member => ({ id: member.id, availability: member.availability })),
    loss ? [{ id: "karhek", availability: "missing" }, { id: "saketh", availability: "missing" }]
      : [{ id: "karhek", availability: "recovering" }, { id: "saketh", availability: "ready" }]);
  assert.deepEqual(value.eligible, loss ? [] : ["saketh"]);
  assert.equal(entry.crewExtractedV6, loss ? 0 : 2);
  assert.equal(entry.crewMissingV6, loss ? 2 : 0);
  assert.equal(entry.captivesRescuedV10, loss ? 0 : 1);
  assert.equal(entry.captivesMissingV10, loss ? 1 : 0);
  assert.deepEqual(value.residence, before.residence, "berths remain installed; medical availability derives from the actual roster");
  return entry;
}
async function reloadSettled(expected) {
  await page.goto(url + "?scenario=settled", { waitUntil: "networkidle" });
  await page.locator('[data-qa-campaign-settled="true"]').waitFor();
  assert.equal(await page.evaluate(() => window.qa.loadedCampaign), true);
  assert.deepEqual(await page.evaluate(() => window.qa.memory()), expected, "all confirmed settlement fields survive the real campaign parser/load");
  assert.equal(await page.locator("canvas").count(), 0);
}

let thrown = null, failureObservation = null;
try {
  console.log("V15: eligible crew and native physical return; complete campaign write refusal and reconciliation");
  await open("success");
  const sealed = await reachReturn(true);
  await screenshot("01-native-return-passengers-embarked");
  const { before, first } = await finishRefused();
  await retryResult();
  assert.equal(await page.evaluate(() => window.qa.terminalSamples.length), 2);
  assert.equal((await page.evaluate(() => window.qa.terminalSamples.at(-1))).failure, "write-failed");
  assert.deepEqual(await disk(), before);
  await screenshot("02-campaign-result-write-refused");
  await page.evaluate(() => { window.qa.setWriteFailure(false); window.qa.failNextVerification(); });
  const writesBefore = await page.evaluate(() => window.qa.writeCount());
  await retryResult();
  const unconfirmed = await page.evaluate(() => window.qa.terminalSamples.at(-1));
  assert.equal(unconfirmed.accepted, false);
  assert.equal(unconfirmed.failure, "write-failed");
  assert.equal(unconfirmed.primaryWrites, writesBefore + 1, "the primary was actually written before its verification read threw");
  assert.deepEqual(await page.evaluate(() => window.qa.memory()), before, "owner has not acknowledged the unverified write");
  const writtenButUnconfirmed = await disk();
  const successEntry = assertSettled(writtenButUnconfirmed, before, first.result);
  assert.equal(successEntry.cargoReceptionV19.copiedAt, sealed.session.escape.cargoLogV19.copiedAt);
  assert.equal(successEntry.cargoReceptionV19.separation, sealed.session.escape.requiredSeparation);
  assert.equal(successEntry.cargoReceptionV19.captiveHealth, sealed.session.escape.captivesV10[0].health);
  const confirmationBytes = await page.evaluate(() => window.qa.durableBytes());
  await retryResult();
  const confirmed = await page.evaluate(() => window.qa.terminalSamples.at(-1));
  assert.equal(confirmed.accepted, true);
  assert.equal(confirmed.reconciled, true);
  assert.equal(confirmed.primaryWrites, writesBefore + 1, "exact receipt confirmation performs no second primary write");
  assert.equal(await page.evaluate(() => window.qa.durableBytes()), confirmationBytes);
  assert.deepEqual(await page.evaluate(() => window.qa.memory()), writtenButUnconfirmed);
  assert.ok((await page.evaluate(() => window.qa.terminalSamples)).every(sample => JSON.stringify(sample.result) === JSON.stringify(first.result)));
  await page.locator('[data-ship-boarding-v1="departure"]').waitFor();
  await screenshot("03-return-confirmed-after-read-recovery");
  await page.locator("[data-boarding-cinematic-continue]").click();
  assert.match(await page.locator("[data-boarding-cargo-reception-v19]").innerText(), /Copie du registre reçue/);
  await page.locator("[data-ship-boarding-continue]").click();
  await page.locator("[data-qa-campaign-summary]").waitFor();
  assert.equal(await page.evaluate(() => window.qa.finished.length), 1);
  assert.equal(await page.evaluate(() => window.qa.terminalSamples.length), 4);
  const once = await disk();
  assert.equal(await page.evaluate(result => window.qa.retryOutcome(result), first.result), false);
  assert.deepEqual(await disk(), once, "duplicate terminal command cannot settle or credit the encounter again");
  await reloadSettled(once);
  await screenshot("04-successful-campaign-after-reload");
  results.push({ test: "SYS02-R1-QA-020 / SYS19 native route contact only settles cargo log and passenger after real thrust",
    status: "passed", cargo: successEntry.cargoReceptionV19, contactId: successEntry.contactId,
    checkpointBeforeSeparation: sealed.session.escape.shipSeparation });
  results.push({ test: "actual eligible and installed triad, native passenger embarkation and manual thrust settle route, marks, journal, roster and checkpoint together",
    status: "passed", crewAtHatch: sealed.session.escape.crewV6.map(actor => ({ id: actor.id, health: actor.health, status: actor.status })),
    captiveAtHatch: sealed.session.escape.captivesV10[0].status, journal: successEntry, marksBefore: before.clanMarks,
    marksAfter: once.clanMarks, eligibleAfter: once.eligible, rosterAfter: once.roster.members });
  results.push({ test: "two failed writes keep all previous bytes; post-write verification failure reconciles the exact receipt without writing twice; duplicate result and reload preserve one settlement",
    status: "passed", refusedBeforeWrite: 2, primaryWrittenButUnconfirmed: 1, exactReceiptConfirmed: 1,
    repeatedPrimaryWriteOnConfirmation: false, journalEntriesAfterReload: once.journal.entries.length });

  console.log("V15: genuine second page commits native result; stale first owner is refused");
  await open("race");
  await reachReturn();
  const racing = await finishRefused();
  const staleMemory = await page.evaluate(() => window.qa.memory());
  peer = await context.newPage();
  peer.setDefaultTimeout(20_000);
  peer.on("pageerror", error => errors.push("peer: " + error));
  peer.on("console", message => { if (message.type() === "error") warnings.push("peer: " + message.text()); });
  peer.on("requestfailed", request => failures.push({ url: request.url(), error: request.failure()?.errorText }));
  await peer.goto(url + "?scenario=peer", { waitUntil: "networkidle" });
  await peer.locator("[data-qa-peer-settle]").waitFor();
  assert.deepEqual(await peer.evaluate(() => window.qa.memory()), staleMemory, "second realm independently loads the same pending campaign");
  assert.equal(await peer.evaluate(() => window.qa.writeCount()), 0);
  await peer.evaluate(result => window.qa.supplyPeerReceipt(result), racing.first.result);
  await peer.locator("[data-qa-peer-settle]").click();
  const winner = await peer.evaluate(() => window.qa.terminalSamples.at(-1));
  assert.equal(winner.accepted, true, winner.message);
  assert.equal(winner.primaryWrites, 1);
  const settledInPeer = await peer.evaluate(() => window.qa.disk());
  assertSettled(settledInPeer, racing.before, racing.first.result);
  await peer.locator("[data-qa-peer-route]").click();
  const onward = await peer.evaluate(() => window.qa.routeSamples.at(-1));
  assert.equal(onward.accepted, true, onward.message);
  assert.equal(onward.primaryWrites, 2);
  const winnerDisk = await peer.evaluate(() => window.qa.disk());
  const winnerBytes = await peer.evaluate(() => window.qa.durableBytes());
  assert.notDeepEqual(winnerDisk.routes, settledInPeer.routes, "the second owner has genuinely continued the voyage");
  assertSettled(winnerDisk, racing.before, racing.first.result);
  await screenshot("05-second-page-confirms-complete-return", peer);
  await waitState(() => window.qa.storageEvents.length >= 2);
  await page.bringToFront();
  await page.evaluate(() => window.qa.setWriteFailure(false));
  for (let attempt = 0; attempt < 2; attempt++) {
    await retryResult();
    const refused = await page.evaluate(() => window.qa.terminalSamples.at(-1));
    assert.equal(refused.accepted, false);
    assert.equal(refused.failure, "save-conflict");
    assert.equal(await page.evaluate(() => window.qa.durableBytes()), winnerBytes);
    assert.deepEqual(await page.evaluate(() => window.qa.memory()), staleMemory);
  }
  assert.equal(await page.locator("[data-ship-boarding-continue]").isEnabled(), false);
  await screenshot("06-stale-first-page-cannot-overwrite-return");
  const observedEvents = await page.evaluate(() => window.qa.storageEvents);
  assert.equal(await peer.evaluate(result => window.qa.retryOutcome(result), racing.first.result), false);
  assert.equal(await peer.evaluate(() => window.qa.durableBytes()), winnerBytes);
  await peer.close(); peer = null;
  await reloadSettled(winnerDisk);
  results.push({ test: "two same-origin pages load independent campaign owners; second page commits the genuine native receipt and continues the route; stale first page retries receive save-conflict and preserve exact onward progress",
    status: "passed", secondPagePrimaryWrites: 2, onwardRouteAction: onward, staleRetries: 2, storageEvents: observedEvents,
    journalEntriesAfterReload: winnerDisk.journal.entries.length, marksAfterReload: winnerDisk.clanMarks,
    simultaneousCompareAndSwapClaimed: false });

  console.log("V15: actual terminal projectile and missing crew/captive campaign outcomes");
  await open("death");
  const beforeDeath = await disk();
  await page.evaluate(() => { window.qa.setWriteFailure(true); window.qa.fatalNativeHit(); });
  await page.locator("[data-boarding-result-save-refused]").waitFor();
  const death = await page.evaluate(() => window.qa.terminalSamples[0]);
  assert.equal(death.result.outcome, "lost");
  assert.equal(death.native.phase, "dead");
  assert.equal(death.native.player.health, 0);
  assert.equal(death.failure, "write-failed");
  assert.deepEqual(await disk(), beforeDeath);
  assert.deepEqual(death.result.boardingCrewOutcomeV6.leftBehind, ["karhek", "saketh"]);
  assert.equal(death.result.boardingCaptivesOutcomeV10.missing.length, 1);
  await screenshot("07-native-death-campaign-write-refused");
  await page.evaluate(() => window.qa.setWriteFailure(false));
  await retryResult();
  await waitState(() => window.qa.terminalSamples.at(-1)?.accepted === true);
  const lostDisk = await disk();
  const lostEntry = assertSettled(lostDisk, beforeDeath, death.result, { loss: true });
  assert.equal(await page.locator('[data-ship-boarding-v1="departure"]').count(), 0);
  await page.locator("[data-ship-boarding-continue]").click();
  assert.equal(await page.evaluate(() => window.qa.finished.length), 1);
  await reloadSettled(lostDisk);
  await screenshot("08-fatal-campaign-result-after-reload");
  results.push({ test: "native fatal projectile after a consumed Second Wind settles crew missing and captive missing with journal, route, marks and archive removal; reload cannot resurrect the encounter",
    status: "passed", playerHealth: death.native.player.health, journal: lostEntry,
    rosterAfter: lostDisk.roster.members, eligibleAfter: lostDisk.eligible });

  console.log("V15: resume the same V3 route while exposed and return to the original hatch");
  await open("pressure");
  const shelter = await reachReturn(true, true);
  assert.equal(shelter.session.escape.reactorDisarmedV5, true);
  assert.equal(shelter.session.escape.sealedBreaches.length, 0);
  await page.waitForFunction(elapsed => window.qa.observe().elapsed > elapsed + .5,
    shelter.elapsed, { timeout: 60_000 });
  const protectedShip = await observe();
  assert.equal(protectedShip.player.health, shelter.player.health);
  assert.equal(protectedShip.session.escape.oxygenPercent, shelter.session.escape.oxygenPercent);
  assert.deepEqual(protectedShip.crew, shelter.crew);
  assert.deepEqual(protectedShip.captives, shelter.captives);
  await screenshot("11-v3-vacuum-sheltered");
  await whileHolding("thrust", () => window.qa.terminalSamples.length > 0);
  const safe = await page.evaluate(() => window.qa.terminalSamples[0]);
  assert.equal(safe.accepted, true, safe.message);
  assert.equal(safe.result.reactorDisarmedV5, true);
  const departure = await disk();
  assert.equal(departure.checkpoint, null);
  assert.equal(departure.pending, null);
  assert.equal(departure.journal.entries.at(-1).cargoReceptionV19.copiedAt, shelter.session.escape.cargoLogV19.copiedAt);
  results.push({ test: "SYS02-R1-QA-023 sealed native hatch protects passengers while the vacuum breach remains open",
    status: "passed", healthAtHatch: shelter.player.health, healthAfter: protectedShip.player.health,
    openBreaches: shelter.session.escape.breaches.length, protectedSeconds: protectedShip.elapsed - shelter.elapsed,
    receipt: departure.journal.entries.at(-1) });

  assert.deepEqual(errors, [], "no browser JavaScript errors");
  assert.deepEqual(warnings, [], "no console errors");
  assert.deepEqual(failures, [], "no failed native asset requests or renderer crashes");
  assert.deepEqual([...missing], [], "all requested game art is present in the checkout or exact Git blobs");
} catch (error) {
  thrown = error;
  try { failureObservation = await page?.evaluate(() => ({
    samples: window.qa?.samples, terminal: window.qa?.terminalSamples,
    native: [...document.querySelectorAll("canvas")].some(canvas => canvas.__huntQaState) ? window.qa.observe() : null,
    lastRefusal: window.qa?.lastRefusal, memory: window.qa?.memory(), disk: window.qa?.disk(), text: document.body.innerText.slice(0, 6500),
  })); } catch {}
  try { await screenshot("failure"); } catch {}
} finally {
  const report = { schemaVersion: 1, startedAt, finishedAt: new Date().toISOString(), passed: thrown === null,
    checkoutCommit, sourceSha256, browser: await browser.version(), softwareRendering, chromiumLaunch, viewport: { width: 1440, height: 1100 },
    components: ["SpaceTravelBoardingHandoffV1", "ShipBoardingV1", "HuntCanvas", "ShipBoardingNativeHudV13"],
    productionOwnership: ["prepareShipBoardingNativeCheckpointV14", "prepareSpaceTravelContactSettlementV15",
      "writeSaveWithStatus", "loadSaveWithStatus", "reconcileSaveWrite", "eligibleShipBoardingCrewV6"],
    fixture: fixtureInfo, results, errors, warnings, failures, missingAssets: [...missing],
    gitBlobAssetsServed: restoredAssets.size, screenshots,
    ...(thrown ? { failure: String(thrown), failureObservation } : {}),
    scope: "Actual Handoff, native Canvas and shared production settlement/checkpoint/eligibility functions plus real writer, loader and exact receipt reconciliation. Campaign setup uses real ship, route, triad recruitment and berth refit reducers. Controlled objective, reader, console, breach, hatch and health poses respect real elapsed movement bounds. Cargo copy, captive release, embarkation, hatch, thrust, fatal projectile and terminal UI use production code. Second page independently loads shared localStorage and commits the exact native receipt from the first and a real onward route action; this is ordered conflict validation with two owner realms and one played Canvas, not a simultaneous compare-and-swap proof or two complete campaigns played at once. The fixture owner mirrors the relevant GameClient receipt adapter; full GameClient closure integration is tested separately, not rendered here. No recruitment UI walkthrough, performance, touch/gamepad or artistic certification.",
  };
  const resultPath = path.join(qaRoot, "result.json");
  await fs.writeFile(resultPath, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ passed: report.passed, result: resultPath, tests: results.length, screenshots: screenshots.length,
    errors: errors.length, warnings: warnings.length, failures: failures.length, missingAssets: missing.size,
    ...(thrown ? { failure: String(thrown) } : {}) }, null, 2));
  await browser.close();
  if (thrown) console.error({ missing: [...missing].slice(0, 10), errors: errors.slice(0, 4), warnings: warnings.slice(0, 4) });
  await new Promise(resolve => server.close(resolve));
}
if (thrown) throw thrown;
