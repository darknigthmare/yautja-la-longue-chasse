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
  workingTreeAtStart: execFileSync("git", ["status", "--porcelain", "--untracked-files=normal"], { cwd: root, encoding: "utf8" }).trim(),
  recordedAt: new Date().toISOString(), scope: "One declared pre-impact checkpoint; native loss and actual Canvas omission, return, missing-arm reload, physical medical approach, reconstruction and second reload.",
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
  page.on("response", response => { if (response.status() === 404 && /\/(game|assets)\//.test(response.url())) report.missingAssets.push(new URL(response.url()).pathname); });
  // The only game-state write is initialization before first admission.
  // Image-call observation below records renderer output without modifying it.
  // Every subsequent result and resumed document is produced by the real UI.
  await page.addInitScript(({ save, sidecar }) => {
    const observeDraws = !sessionStorage.getItem("medical-hunt-fixture-loaded");
    if (observeDraws) {
      localStorage.setItem("yautja-long-hunt.save", JSON.stringify(save));
      localStorage.setItem("yautja-long-hunt.active-hunt", JSON.stringify(sidecar));
      sessionStorage.setItem("medical-hunt-fixture-loaded", "true");
    }
    if (!observeDraws) return;
    const lineage = new WeakMap();
    const drawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(source, ...args) {
      const result = drawImage.call(this, source, ...args);
      const sourceUrl = source instanceof HTMLImageElement && source.src ? new URL(source.src, location.href) : null;
      const sources = sourceUrl ? sourceUrl.origin === location.origin ? [sourceUrl.pathname] : [] : lineage.get(source);
      if (sources) {
        let own = lineage.get(this.canvas);
        if (!own) { own = new Set(); lineage.set(this.canvas, own); }
        for (const src of sources) own.add(src);
        if (this.canvas.matches?.("canvas.hunt-canvas")) {
          const trace = this.canvas.__clinicalDrawsV1 ?? (this.canvas.__clinicalDrawsV1 = []);
          const at = performance.now();
          for (const src of sources) trace.push({ src, at });
          if (trace.length > 12000) trace.splice(0, trace.length - 12000);
        }
      }
      return result;
    };
    const clearRect = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function(x, y, width, height) {
      if (x <= 0 && y <= 0 && width >= this.canvas.width && height >= this.canvas.height) lineage.delete(this.canvas);
      return clearRect.call(this, x, y, width, height);
    };
    window.__stopClinicalDrawObservationV1 = () => {
      CanvasRenderingContext2D.prototype.drawImage = drawImage;
      CanvasRenderingContext2D.prototype.clearRect = clearRect;
      for (const canvas of document.querySelectorAll('canvas.hunt-canvas')) delete canvas.__clinicalDrawsV1;
      delete window.__stopClinicalDrawObservationV1;
    };
  }, { save: fixture.save, sidecar: fixture.sidecar });
  const disk = () => page.evaluate(() => JSON.parse(localStorage.getItem("yautja-long-hunt.save")));
  const sidecar = () => page.evaluate(() => JSON.parse(localStorage.getItem("yautja-long-hunt.active-hunt")));
  const capture = async name => {
    const bytes = await page.screenshot({ fullPage: true });
    await writeFile(path.join(output, name + ".png"), bytes);
    report.captures.push({ file: name + ".png", sha256: hash(bytes) }); checkpointReport();
  };
  const observeReconstruction = async (container, ownerCreatedAt) => {
    const rig = container.locator('[data-hunter-rig][data-prosthesis-owner]').first();
    await rig.waitFor();
    await rig.locator('[data-prosthesis-arm="right-arm"] img').first().waitFor();
    await page.waitForFunction(element => {
      const images = [...element.querySelectorAll('[data-prosthesis-arm="right-arm"] img')];
      return images.length === 3 && images.every(image => image.complete && image.naturalWidth > 0);
    }, await rig.elementHandle());
    return rig.evaluate((element, owner) => {
      const parts = [...element.querySelectorAll('[data-prosthesis-arm="right-arm"]')].map(part => {
        const image = part.querySelector('img');
        const box = image?.getBoundingClientRect();
        return { sourcePart: part.getAttribute('data-prosthesis-source-part'), src: image?.getAttribute('src'),
          loaded: !!image?.complete && image.naturalWidth > 0, visibleArea: (box?.width ?? 0) * (box?.height ?? 0) };
      });
      const expected = ['upper-arm-back', 'forearm-back', 'hand-back'];
      return { ownerMatches: element.getAttribute('data-prosthesis-owner') === owner,
        status: element.getAttribute('data-prosthesis-visual-status'), parts,
        correctParts: expected.every(part => parts.some(item => item.sourcePart === 'ref12-crowned-cyber-hunter-' + part)),
        biologicalDuplicates: element.querySelectorAll('[data-rig-slot="body-upper-arm-back"], [data-rig-slot="body-lower-arm-back"], [data-rig-slot="body-hand-back"]').length,
        oppositeArmReplaced: element.querySelectorAll('[data-prosthesis-arm="left-arm"]').length,
        loadError: !!element.querySelector('[data-prosthesis-asset-error]') };
    }, ownerCreatedAt);
  };
  const observeMissingArm = async (container, ownerCreatedAt) => {
    const rig = container.locator('[data-hunter-rig][data-prosthesis-missing-arms="right-arm"]').first();
    await rig.waitFor();
    // Read the three live segments atomically. V148 replaces the initially
    // decoded image with a tinted skin canvas carrying the same registration.
    const observation = await page.waitForFunction(({ element, owner }) => {
      const segments = new Set();
      const intactArm = [];
      for (const part of element.querySelectorAll('[data-rig-slot]')) {
        const slot = part.getAttribute('data-rig-slot');
        const match = /^(?:body|user-variant)-(upper-arm|lower-arm|forearm|hand)-front$/.exec(slot);
        if (!match) continue;
        const segment = match[1] === 'forearm' ? 'lower-arm' : match[1];
        if (segments.has(segment)) throw new Error('Duplicate intact arm segment: ' + segment);
        segments.add(segment);
        const box = part.getBoundingClientRect();
        const loaded = part.matches('canvas[data-piece-zones-v148="skin"]')
          ? part.width === 256 && part.height === 384 &&
            part.getContext('2d')?.getImageData(0, 0, part.width, part.height).data.some((v, i) => i % 4 === 3 && v > 0)
          : part.matches('img') && part.complete && part.naturalWidth > 0 && part.naturalHeight > 0;
        if (!loaded || !box.width || !box.height) return false;
        intactArm.push({ slot, surface: part.tagName, loaded, visibleArea: box.width * box.height });
      }
      if (segments.size !== 3) return false;
      return {
        ownerMatches: element.getAttribute('data-prosthesis-owner') === owner,
        missingArms: element.getAttribute('data-prosthesis-missing-arms'),
        remainingBackArm: [...element.querySelectorAll('[data-rig-slot]')].map(part => part.getAttribute('data-rig-slot'))
          .filter(slot => /^(?:body|net|user-variant)-(?:upper-arm|lower-arm|forearm|hand|upper-arm-net|gauntlet)-back$/.test(slot)
            || slot === 'blade-housing' || slot === 'wristblades'),
        fittedParts: element.querySelectorAll('[data-prosthesis-arm]').length,
        intactArm,
      };
    }, { element: await rig.elementHandle(), owner: ownerCreatedAt });
    try { return await observation.jsonValue(); }
    finally { await observation.dispose(); }
  };
  const missingArmIsVisible = observation => observation.ownerMatches && observation.missingArms === 'right-arm'
    && observation.remainingBackArm.length === 0 && observation.fittedParts === 0 && observation.intactArm.length >= 3
    && observation.intactArm.every(part => part.loaded && part.visibleArea > 0);
  const canvasImageSources = () => page.locator("canvas.hunt-canvas").evaluate(canvas =>
    [...new Set((canvas.__clinicalDrawsV1 ?? []).filter(item => item.at >= performance.now() - 400).map(item => item.src))].sort());
  const isArmSource = (src, side) => new RegExp('/(?:upper-arm|lower-arm|forearm|hand)-' + side + '\\.(?:png|webp)$').test(src);
  const reconstructionIsVisible = observation => observation.ownerMatches && observation.correctParts &&
    observation.status === 'generated-unvalidated' && observation.parts.length === 3 &&
    observation.parts.every(part => part.loaded && part.visibleArea > 0) &&
    observation.biologicalDuplicates === 0 && observation.oppositeArmReplaced === 0 && !observation.loadError;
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
  await page.waitForFunction(() => (document.querySelector("canvas.hunt-canvas")?.__clinicalDrawsV1 ?? [])
    .some(item => item.at > performance.now() - 400 && /\/hand-back\.(?:png|webp)$/.test(item.src)));
  const beforeImpactSources = await canvasImageSources();
  report.beforeImpactDrawSources = beforeImpactSources;
  const absentArmSources = beforeImpactSources.filter(src => isArmSource(src, "back") || /\/wristblades\//.test(src));
  check("The real hunt canvas draws both intact arms before the declared impact",
    beforeImpactSources.filter(src => isArmSource(src, "back")).length >= 3 &&
    beforeImpactSources.filter(src => isArmSource(src, "front")).length >= 3, { absentArmSources, beforeImpactSources });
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
  await page.waitForFunction(() => document.querySelector('.hunt-screen')?.getAttribute('data-hunt-missing-arms') === 'right-arm');
  await page.waitForFunction(absent => {
    const trace = document.querySelector('canvas.hunt-canvas')?.__clinicalDrawsV1 ?? [];
    const recent = trace.filter(item => item.at > performance.now() - 400);
    return recent.some(item => /\/hand-front\.(?:png|webp)$/.test(item.src)) && !recent.some(item => absent.includes(item.src));
  }, absentArmSources);
  const afterImpactSources = await canvasImageSources();
  const huntAbsence = { ownerMatches: await page.locator('.hunt-screen').getAttribute('data-hunt-prosthesis-owner') === fixture.save.createdAt,
    missingArms: await page.locator('.hunt-screen').getAttribute('data-hunt-missing-arms'), absentArmSources, afterImpactSources,
    remainingLostArmSources: afterImpactSources.filter(src => absentArmSources.includes(src)) };
  check("The actual hunt canvas omits the severed arm and its attached artwork after the live impact",
    huntAbsence.ownerMatches && huntAbsence.missingArms === "right-arm" && huntAbsence.remainingLostArmSources.length === 0 &&
    afterImpactSources.filter(src => isArmSource(src, "front")).length >= 3, huntAbsence);
  // Read the real pixels, since a locator screenshot still includes overlays above the Canvas.
  const injuryCanvas = Buffer.from(await page.locator('canvas.hunt-canvas').evaluate(canvas =>
    canvas.toDataURL('image/png').split(',')[1]), 'base64');
  await page.evaluate(() => window.__stopClinicalDrawObservationV1?.());
  await writeFile(path.join(output, '01a-missing-arm-native-canvas.png'), injuryCanvas);
  report.captures.push({ file: '01a-missing-arm-native-canvas.png', sha256: hash(injuryCanvas) }); checkpointReport();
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
  const returnedVisual = await observeMissingArm(ship.locator('[data-ship-actor]'), returned.createdAt);
  check("The returned playable ship actor omits the missing arm before care", missingArmIsVisible(returnedVisual), returnedVisual);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('[data-campaign-menu="main"]').waitFor();
  const injuredReload = await disk();
  const injuredReloadComparison = comparePlayerMedicalReloadV1(returned, injuredReload);
  await enterCampaign();
  await ship.waitFor(); await page.bringToFront();
  const injuredReloadVisual = await observeMissingArm(ship.locator('[data-ship-actor]'), injuredReload.createdAt);
  check("The missing arm and exact clinical loss survive reload before treatment",
    injuredReloadComparison.passed && missingArmIsVisible(injuredReloadVisual), { comparison: injuredReloadComparison, visual: injuredReloadVisual });
  check("Ship residents do not inherit the player missing arm",
    await ship.locator('[data-prosthesis-missing-arms="right-arm"]').count() === 1);
  await capture("02a-missing-arm-ship-after-reload");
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
  const beforeCareVisual = await observeMissingArm(workshop, injuredReload.createdAt);
  check("The physical medical panel omits the lost arm before reconstruction", missingArmIsVisible(beforeCareVisual), beforeCareVisual);
  await capture("02b-missing-arm-at-physical-station");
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
  const clinicalVisual = await observeReconstruction(workshop, treated.createdAt);
  check("The installed right arm is visibly reconstructed in the actual medical panel",
    reconstructionIsVisible(clinicalVisual), clinicalVisual);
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
  const reloadedVisual = await observeReconstruction(ship.locator('[data-ship-actor]'), reloaded.createdAt);
  check("The same visible reconstruction survives reload on the playable ship actor",
    reconstructionIsVisible(reloadedVisual), reloadedVisual);
  check("Ship residents do not inherit the player reconstruction",
    await ship.locator('[data-prosthesis-owner]').count() === 1);
  const before = await ship.getAttribute("data-player-x");
  await page.keyboard.down("ArrowRight");
  await page.waitForFunction(before => document.querySelector('[data-ship-interior]')?.getAttribute("data-player-x") !== before, before);
  await page.keyboard.up("ArrowRight");
  check("The recovered hunter resumes actual movement after reload", await ship.getAttribute("data-player-x") !== before);
  await capture("04-visible-reconstruction-after-reload");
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
