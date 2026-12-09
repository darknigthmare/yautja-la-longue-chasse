#!/usr/bin/env node
/** One declared pre-impact Guardian checkpoint; the original GameClient plays
 * the injury, return, physical medical approach, reconstruction and reload. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { playerProstheticsBrowserHostV1 } from "./helpers/player-prosthetics-browser-host-v1.mjs";
import { playerProstheticsHuntFixtureV1 } from "./helpers/player-prosthetics-hunt-fixture-v1.mjs";
import { comparePlayerMedicalReloadV1 } from "./helpers/player-prosthetics-clan-browser-v1.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.resolve(root, process.env.YAUTJA_PROSTHETICS_HUNT_QA_OUTPUT ?? "outputs/qa-player-prosthetics-hunt-return-v1");
await mkdir(output, { recursive: true });
const hash = value => createHash("sha256").update(value).digest("hex");
const report = { version: 1, sourceCommit: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
  recordedAt: new Date().toISOString(), scope: "One declared pre-impact checkpoint; original native hunt, return, physical medical approach, treatment and browser reload.",
  phase: "running", passed: false, checks: [], errors: [], missingAssets: [], captures: [] };
const checkpointReport = () => writeFileSync(path.join(output, "report.json"), JSON.stringify(report, null, 2));
const check = (name, value, detail) => { report.checks.push({ name, passed: !!value, detail }); checkpointReport(); assert(value, name); console.log("PASS " + name); };
checkpointReport();
let server, browser, page;
try {
  console.log("Preparing the declared uninjured Guardian checkpoint");
  const fixture = await playerProstheticsHuntFixtureV1(root);
  report.fixture = { setup: fixture.setup, source: fixture.source, limits: fixture.limits,
    campaignSha256: hash(JSON.stringify(fixture.save)), sidecarSha256: hash(JSON.stringify(fixture.sidecar)) };
  await writeFile(path.join(output, "initial-fixture.json"), JSON.stringify(fixture, null, 2));
  check("The initial campaign and native checkpoint contain no anatomical trauma",
    fixture.save.prostheticsV1.traumas.length === 0 && !fixture.sidecar.snapshot.checkpoint.playerAnatomicalTraumaV1 &&
    !fixture.sidecar.snapshot.checkpoint.secondWindUsed, fixture.setup);
  check("The declared pre-impact bodies produce real vacuum contact with no structural barrier",
    fixture.setup.guardianSignal?.kind === "contact" && fixture.setup.structuralBarrier === false, fixture.setup);
  console.log("Building the original GameClient host");
  server = await playerProstheticsBrowserHostV1(root, output);
  const runtimeModule = process.env.YAUTJA_QA_CHROMIUM_PACKAGE ? createRequire(import.meta.url)(process.env.YAUTJA_QA_CHROMIUM_PACKAGE) : null;
  const runtime = runtimeModule?.default ?? runtimeModule;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? "/usr/bin/chromium", headless: true,
    args: runtime?.args ?? ["--no-sandbox", "--disable-dev-shm-usage", "--mute-audio"] });
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(45000);
  page.on("pageerror", error => { report.errors.push(error.message); checkpointReport(); });
  page.on("response", response => { if (response.status() === 404 && /\/game\//.test(response.url())) report.missingAssets.push(new URL(response.url()).pathname); });
  // The only write from the recipe is initialization before first admission.
  // Every subsequent result and resumed document is produced by the real UI.
  await page.addInitScript(({ save, sidecar }) => {
    if (!sessionStorage.getItem("medical-hunt-fixture-loaded")) {
      localStorage.setItem("yautja-long-hunt.save", JSON.stringify(save));
      localStorage.setItem("yautja-long-hunt.active-hunt", JSON.stringify(sidecar));
      sessionStorage.setItem("medical-hunt-fixture-loaded", "true");
    }
  }, { save: fixture.save, sidecar: fixture.sidecar });
  const disk = () => page.evaluate(() => JSON.parse(localStorage.getItem("yautja-long-hunt.save")));
  const sidecar = () => page.evaluate(() => JSON.parse(localStorage.getItem("yautja-long-hunt.active-hunt")));
  const capture = async name => {
    const bytes = await page.screenshot({ fullPage: true });
    await writeFile(path.join(output, name + ".png"), bytes);
    report.captures.push({ file: name + ".png", sha256: hash(bytes) }); checkpointReport();
  };
  const enterCampaign = async () => {
    await page.locator('[data-campaign-menu="main"]').waitFor();
    await page.locator('[data-menu-section="campaign"]').click();
    await page.locator('[data-menu-action="continue"]').click();
  };
  await page.goto(server.origin, { waitUntil: "domcontentloaded", timeout: 45000 });
  await enterCampaign();
  const resume = page.getByRole("button", { name: /^Reprendre la chasse :/ });
  if (await resume.count()) await resume.click();
  await page.getByRole("button", { name: "Reprendre", exact: true }).waitFor();
  await page.getByText("Synchronisation du biomask…", { exact: true }).waitFor({ state: "hidden", timeout: 60000 });
  const admitted = await sidecar();
  report.admittedSidecar = admitted;
  check("GameClient admits and claims the uninjured native checkpoint",
    admitted?.missionId === fixture.setup.missionId && admitted.runId !== fixture.sidecar.runId &&
    !admitted.snapshot.checkpoint.playerAnatomicalTraumaV1 && !admitted.snapshot.checkpoint.secondWindUsed);
  await page.bringToFront();
  await page.getByRole("button", { name: "Reprendre", exact: true }).click();
  await page.locator("canvas").last().focus();
  // Wait on a result announced by the original damage handler, never a timer
  // or a fixture-created event. Pausing then flushes the native checkpoint.
  await page.getByText(/Bras d’arme perdu/).first().waitFor({ timeout: 45000 });
  await page.getByRole("button", { name: "Mettre en pause, consulter la carte et le sac", exact: true }).click();
  await page.getByRole("button", { name: "Abandonner la chasse", exact: true }).waitFor();
  const hit = await sidecar();
  report.playedImpactSidecar = hit;
  const trauma = hit?.snapshot.checkpoint.playerAnatomicalTraumaV1;
  check("The live Guardian strike spends Second Wind and records the right arm",
    trauma?.slot === "right-arm" && trauma.attackId === "guardian-blade" && trauma.severity === "severed" &&
    trauma.observedAtSeconds > fixture.setup.elapsedSeconds && trauma.healthBefore === 8 &&
    hit.snapshot.checkpoint.secondWindUsed && hit.snapshot.checkpoint.player.medicomps === 0, trauma);
  await capture("01-played-injury-paused");
  await page.getByRole("button", { name: "Abandonner la chasse", exact: true }).click();
  await page.locator(".debrief-screen").waitFor();
  const returned = await disk();
  report.returnedMedical = returned.prostheticsV1;
  check("The native return atomically settles exactly one wound and one mission attempt",
    returned.missionProgress[fixture.setup.missionId].attempts === 1 && returned.prostheticsV1.traumas.length === 1 &&
    returned.prostheticsV1.traumas[0].sessionId === hit.runId &&
    returned.prostheticsV1.limbs["right-arm"].condition === "missing" &&
    returned.prostheticsV1.limbs.torso.condition === "sound" && await sidecar() === null, returned.prostheticsV1);
  check("The actual serious injury is repairable with no money", returned.profile.clanMarks === 0);
  await capture("02-native-return");
  await page.locator(".debrief-screen").getByRole("button", { name: "Retour au vaisseau", exact: true }).click();
  const ship = page.locator('[data-ship-interior="2.5d"]');
  await ship.waitFor(); await page.bringToFront();
  await page.locator('[data-ship-plan-toggle]').click();
  await page.locator('[data-ship-guide="medical-bay"]').click();
  await ship.focus();
  for (let step = 0; step < 8 && await ship.getAttribute("data-ship-room") !== "medical-bay"; step++) {
    await page.waitForFunction(() => {
      const scene = document.querySelector('[data-ship-interior]');
      return scene?.getAttribute("data-ship-nearby") === "door" && scene.getAttribute("data-ship-navigation") === "false";
    });
    await page.locator('[data-ship-interact]').click();
  }
  check("Native walking and confirmed doors carry the injured hunter to the medical bay",
    await ship.getAttribute("data-ship-room") === "medical-bay");
  await page.bringToFront(); await ship.focus();
  if (await ship.getAttribute("data-ship-nearby") !== "medical-bay") await page.locator('[data-ship-approach-service]').click();
  await page.waitForFunction(() => {
    const scene = document.querySelector('[data-ship-interior]');
    return scene?.getAttribute("data-ship-nearby") === "medical-bay" && scene.getAttribute("data-ship-navigation") === "false";
  });
  const workshop = page.locator('[data-player-prosthetics-workshop="v1"]');
  if (!await workshop.isVisible()) await page.locator('[data-ship-interact]').click();
  await workshop.waitFor();
  await workshop.getByRole("button", { name: /Bras droit/ }).click();
  const restore = workshop.getByRole("button", { name: "Poser une reconstruction · gratuit", exact: true });
  check("The real physician offers reconstruction for the same missing arm at zero marks", await restore.isEnabled());
  await restore.click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("yautja-long-hunt.save")).prostheticsV1.limbs["right-arm"].prosthesis?.reason === "medical");
  const treated = await disk();
  report.treatedMedical = treated.prostheticsV1;
  check("Reconstruction preserves the anatomical loss and restores function without cultural or financial loss",
    treated.prostheticsV1.limbs["right-arm"].condition === "missing" &&
    treated.prostheticsV1.limbs["right-arm"].prosthesis?.damaged === false &&
    treated.prostheticsV1.traditionalistStanding === 0 && treated.profile.clanMarks === returned.profile.clanMarks &&
    treated.profile.honor === returned.profile.honor && treated.profile.rankId === returned.profile.rankId &&
    treated.prostheticsV1.traumas.length === 1 && treated.prostheticsV1.receipts.length === 2,
    treated.prostheticsV1);
  await capture("03-reconstructed-at-physical-station");
  await page.locator('[data-station-screen="medbay"]').getByRole("button", { name: "← Retour au pont · Échap", exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-ship-interior]')?.getAttribute("data-suspended") === "false");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('[data-campaign-menu="main"]').waitFor();
  const reloaded = await disk();
  const reloadComparison = comparePlayerMedicalReloadV1(treated, reloaded);
  check("The exact played wound and free medical receipt survive a full document reload", reloadComparison.passed, reloadComparison);
  await enterCampaign();
  await ship.waitFor(); await page.bringToFront(); await ship.focus();
  const before = await ship.getAttribute("data-player-x");
  await page.keyboard.down("ArrowRight");
  await page.waitForFunction(before => document.querySelector('[data-ship-interior]')?.getAttribute("data-player-x") !== before, before);
  await page.keyboard.up("ArrowRight");
  check("The recovered hunter resumes actual movement after reload", await ship.getAttribute("data-player-x") !== before);
  check("No browser runtime exception during injury, return, treatment and reload", report.errors.length === 0, report.errors);
  report.passed = true;
} catch (error) {
  report.failure = error.stack ?? error.message;
  if (page && !page.isClosed()) {
    report.bodyAtFailure = (await page.locator("body").innerText().catch(() => "")).slice(0, 18000);
    report.savedAtFailure = await page.evaluate(() => ({ campaign: JSON.parse(localStorage.getItem("yautja-long-hunt.save")),
      sidecar: JSON.parse(localStorage.getItem("yautja-long-hunt.active-hunt")) })).catch(() => null);
    await page.screenshot({ path: path.join(output, "failure.png"), fullPage: true }).catch(() => {});
  }
  process.exitCode = 1;
} finally {
  report.phase = report.passed ? "passed" : "failed";
  report.missingAssets = [...new Set(report.missingAssets)];
  const files = ["scripts/qa-player-prosthetics-hunt-return-v1.mjs", "scripts/helpers/player-prosthetics-hunt-fixture-v1.mjs"];
  report.recipeSha256 = Object.fromEntries(await Promise.all(files.map(async file => [file, hash(await readFile(path.join(root, file)))])));
  checkpointReport();
  console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, failure: report.failure,
    errors: report.errors, report: path.join(output, "report.json") }));
  await browser?.close(); await server?.close();
}
