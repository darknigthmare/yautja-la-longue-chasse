/** Native hunt browser check in emulated device profiles. No physical-device or novice attestation. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, devices, webkit } from "playwright-core";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";

const origin = new URL(process.env.HUNT_MOBILE_QA_URL ?? "http://127.0.0.1:3121");
assert.equal(origin.hostname, "127.0.0.1");
const commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
if (process.env.HUNT_MOBILE_QA_COMMIT) assert.equal(commit, process.env.HUNT_MOBILE_QA_COMMIT);
const buildId = (await readFile(".next/BUILD_ID", "utf8")).trim();
assert(buildId);
const engine = process.env.HUNT_MOBILE_QA_ENGINE ?? "chromium";
assert(["chromium", "webkit"].includes(engine));
const profile = engine === "webkit" ? "iPhone 13" : "Pixel 7";
const options = devices[profile];
assert(options);
const folder = join(process.env.HUNT_MOBILE_QA_OUTPUT ?? "outputs/qa-hunt-mobile-remaining-v112", engine);
await mkdir(folder, { recursive: true });

const qa = homeworldSceneSsrV78();
const saves = qa.load("app/game/save.ts");
const { ACTIVE_HUNT_STORAGE_KEY } = qa.load("app/game/systems/activeHuntSave.ts");
const { GALAXY_NAVIGATION } = qa.load("app/game/galaxyNavigation.ts");
const initial = saves.defaultSave("2026-11-29T13:00:00.000Z");
initial.profile.hunterName = "Recette chasse tactile";
initial.settings.masterVolume = 0;
const report = {
  commit, buildId, engine, deviceEmulation: profile, checkpoints: [], commands: [], errors: [], passed: false,
  scope: "Campagne adulte préparée. Chasse de Vey lancée par la carte. Touches natives du moteur émulé, rotation par changement du viewport et événement blur injecté. Appareils et participants humains requis.",
};
const browser = await (engine === "webkit" ? webkit : chromium).launch(engine === "webkit"
  ? { headless: true } : { headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined });
try {
  report.browserVersion = browser.version();
  const page = await browser.newPage({
    ...options, reducedMotion: "reduce",
    storageState: { cookies: [], origins: [{ origin: origin.origin, localStorage: [{ name: saves.SAVE_STORAGE_KEY, value: JSON.stringify(initial) }] }] },
  });
  page.setDefaultTimeout(35000);
  page.on("pageerror", error => report.errors.push(error.message));
  await page.addInitScript(() => {
    window.__qaTouchV112 = [];
    for (const type of ["pointerdown", "pointerup", "pointercancel"]) {
      document.addEventListener(type, event => {
        if (event.pointerType !== "touch" || !event.isTrusted) return;
        const action = event.target.closest("button")?.getAttribute("aria-label");
        if (action) window.__qaTouchV112.push({ type, action, pointerId: event.pointerId });
      }, true);
    }
  });
  const snapshot = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), ACTIVE_HUNT_STORAGE_KEY);
  const point = async label => {
    const save = await snapshot();
    assert(save?.snapshot?.checkpoint, "La chasse écrit un relevé natif");
    assert.equal(save.missionId, "jungle-vey");
    const { elapsed, player } = save.snapshot.checkpoint;
    const state = {
      label, runId: save.runId, ownerSaveCreatedAt: save.ownerSaveCreatedAt, encounterRun: save.encounterRun,
      startedAt: save.startedAt, sequence: save.sequence, elapsed, x: player.x, y: player.y, health: player.health,
    };
    report.checkpoints.push(state);
    return state;
  };
  const screenshot = name => page.screenshot({ path: join(folder, name + ".png"), animations: "disabled" });
  const openCampaign = async () => {
    await page.waitForSelector("[data-campaign-menu], [data-campaign-session]");
    if (await page.locator("[data-campaign-menu]").isVisible()) {
      const campaign = page.locator('[data-menu-section="campaign"]');
      if (await campaign.isVisible()) await campaign.tap();
      await page.locator('[data-menu-action="continue"]').tap();
      await page.locator("[data-campaign-session]").waitFor({ timeout: 90000 });
    }
  };
  const fieldGuide = page.locator("[data-field-guide-v112]");
  const canvas = page.locator("canvas.hunt-canvas");
  const start = page.getByRole("button", { name: "Commencer la chasse", exact: true });
  const paused = page.getByRole("dialog", { name: /^Chasse en pause/ });
  const resume = paused.getByRole("button", { name: "Reprendre", exact: true });
  const onBlur = async () => {
    await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    await paused.waitFor();
  };

  const response = await page.goto(origin.href, { waitUntil: "domcontentloaded" });
  assert(response?.ok() && (await response.text()).includes(buildId));
  await openCampaign();
  const play = page.getByRole("button", { name: "Jouer", exact: true });
  if (await play.isVisible()) await play.tap();
  const board = page.locator('[data-ship-interior="2.5d"][data-ship-room="galaxy-map"][data-suspended="false"]');
  await board.waitFor();
  const plan = board.locator("[data-ship-plan-toggle]");
  if (await plan.getAttribute("aria-expanded") === "false") await plan.tap();
  await board.locator('[data-ship-guide="galaxy-map"]').tap();
  await board.and(page.locator('[data-ship-nearby="galaxy-map"]')).waitFor();
  await board.locator("[data-ship-interact]").tap();
  const routes = GALAXY_NAVIGATION.sectors.flatMap(sector => sector.systems.flatMap(system =>
    system.bodies.flatMap(body => body.missions.map(mission => ({ sector, system, body, mission })))));
  const hunt = routes.find(item => item.mission.id === "jungle-vey");
  assert(hunt);
  const galaxyRoot = page.locator('nav[aria-label="Position galactique"] button').first();
  if (await galaxyRoot.isEnabled()) await galaxyRoot.tap();
  for (const destination of [hunt.sector, hunt.system, hunt.body]) {
    await page.locator(".galaxy-v10-spatial-map button").filter({ hasText: destination.name }).first().tap();
    await page.getByRole("button", { name: "Entrer", exact: true }).tap();
  }
  await page.getByRole("button", { name: hunt.mission.title, exact: false }).first().tap();
  await page.getByRole("button", { name: /^Préparer (la chasse|cette revisite)$/ }).tap();
  await page.getByRole("button", { name: "Départ rapide", exact: true }).tap();
  await page.getByRole("button", { name: /^Passer l’arrivée/ }).tap({ timeout: 90000 });
  await start.tap({ timeout: 90000 });
  if (await paused.isVisible()) await resume.tap();
  await canvas.waitFor();
  await fieldGuide.getByText("Apprendre les gestes et annulations", { exact: true }).tap();
  const guidance = fieldGuide.locator("[data-guide-touch-v112]");
  await guidance.waitFor();
  assert.match(await guidance.innerText(), /⇧ pour grimper.*⤒ pour sauter/s);
  assert.match(await guidance.innerText(), /Examiner la proie vaincue.*À la balise, touche « Interagir »/s);
  await screenshot("01-guide-portrait");
  await fieldGuide.getByText("Apprendre les gestes et annulations", { exact: true }).tap();

  await page.waitForTimeout(260);
  await onBlur();
  const before = await point("avant la commande tactile");
  await resume.tap();
  const jump = page.getByRole("button", { name: /^Sauter — maintenir/ });
  const right = page.getByRole("button", { name: "Aller à droite", exact: true });
  for (const control of [jump, right]) {
    const box = await control.boundingBox();
    assert(box && box.width >= 43.9 && box.height >= 43.9);
  }

  if (engine === "chromium") {
    const cdp = await page.context().newCDPSession(page);
    await right.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await right.boundingBox();
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [
      { x: x + width / 3, y: y + height / 2, id: 1 },
      { x: x + width * 2 / 3, y: y + height / 2, id: 2 },
    ] });
    await page.waitForTimeout(650);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
    await page.waitForTimeout(200);
    await onBlur();
    const after = await point("déplacement puis annulation des pointeurs");
    assert(after.x > before.x + 10, "La pression tactile a déplacé le chasseur");
    const events = await page.evaluate(() => window.__qaTouchV112);
    const movement = events.filter(event => event.action === "Aller à droite");
    assert.equal(new Set(movement.filter(event => event.type === "pointerdown").map(event => event.pointerId)).size, 2);
    assert.equal(new Set(movement.filter(event => event.type === "pointercancel").map(event => event.pointerId)).size, 2);
    report.commands.push(...movement);
  } else {
    await jump.tap();
    await page.waitForTimeout(150);
    await onBlur();
    const after = await point("saut tactile WebKit");
    assert(after.y < before.y - 8, "Le chasseur est monté après le bouton tactile");
    const events = await page.evaluate(() => window.__qaTouchV112);
    const jumping = events.filter(event => event.action.startsWith("Sauter"));
    assert.deepEqual(jumping.map(event => event.type), ["pointerdown", "pointerup"]);
    report.commands.push(...jumping);
  }
  const beforeRotation = await point("chasse en pause");
  const portrait = page.viewportSize();
  const landscape = { width: portrait.height, height: portrait.width };
  await page.setViewportSize(landscape);
  await paused.waitFor();
  const dialog = await paused.boundingBox();
  assert(dialog && dialog.width <= landscape.width && dialog.height <= landscape.height);
  await screenshot("02-pause-paysage");
  assert.deepEqual((await snapshot()).snapshot.checkpoint.elapsed, beforeRotation.elapsed, "La rotation ne reprend pas la chasse");
  report.viewports = { portrait, landscape };

  await resume.tap();
  await page.waitForTimeout(400);
  await onBlur();
  const resumed = await point("retour après perte de focus");
  assert(resumed.elapsed > beforeRotation.elapsed);
  assert(Math.abs(resumed.x - beforeRotation.x) < 36, "La reprise ne répète pas le maintien tactile");
  await paused.getByRole("button", { name: "Suspendre et sauvegarder", exact: true }).tap();
  await canvas.waitFor({ state: "detached" });
  const suspended = await point("chasse suspendue sur disque");
  assert.equal(suspended.runId, before.runId);
  await page.reload({ waitUntil: "domcontentloaded" });
  await openCampaign();
  // A completed planet arrival with its saved hunt opens the checkpoint at startup.
  await canvas.waitFor({ timeout: 90000 });
  if (await paused.isVisible()) await resume.tap();
  await page.waitForTimeout(250);
  await onBlur();
  const restored = await point("reprise à froid de la même chasse");
  assert.notEqual(restored.runId, suspended.runId, "La reprise réclame une nouvelle identité d’écriture");
  assert.equal(restored.ownerSaveCreatedAt, suspended.ownerSaveCreatedAt);
  assert.equal(restored.encounterRun, suspended.encounterRun);
  assert.equal(restored.startedAt, suspended.startedAt);
  assert(restored.elapsed >= suspended.elapsed);
  assert(Math.abs(restored.x - suspended.x) < 36, "Le chasseur reprend près du point enregistré");
  await screenshot("03-reprise-chasse");
  assert.deepEqual(report.errors, []);
  report.passed = true;
} catch (error) {
  report.failure = String(error.stack ?? error);
  throw error;
} finally {
  await browser.close();
  await writeFile(join(folder, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report));
}
