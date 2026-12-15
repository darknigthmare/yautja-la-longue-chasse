/** Production browser recipe for modular plates, tints and the equipped armor. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";

const origin = new URL(process.env.ARMOR_QA_URL ?? "http://127.0.0.1:3121");
assert.equal(origin.hostname, "127.0.0.1");
const commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
if (process.env.ARMOR_QA_COMMIT) assert.equal(commit, process.env.ARMOR_QA_COMMIT);
const buildId = (await readFile(".next/BUILD_ID", "utf8")).trim();
assert(buildId);
const output = process.env.ARMOR_QA_OUTPUT ?? "outputs/qa-hunter-armor-plates";
await mkdir(output, { recursive: true });

const qa = homeworldSceneSsrV78();
const saves = qa.load("app/game/save.ts");
const { GALAXY_NAVIGATION } = qa.load("app/game/galaxyNavigation.ts");
const initial = saves.defaultSave("2026-11-29T10:00:00.000Z");
initial.profile.hunterName = "Recette plaques";
initial.settings.masterVolume = 0;
initial.appearance.armorStyleId = "classic";
initial.inventory.unlockedArmorIds = [...new Set([...initial.inventory.unlockedArmorIds, "hunter"])];
initial.loadout.armorId = "hunter";
const report = { commit, buildId, passed: false, errors: [], fixture: "Adulte et armure hunter déjà acquise. Les variantes et couleurs sont choisies dans l’atelier du vaisseau." };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce",
    storageState: { cookies: [], origins: [{ origin: origin.origin, localStorage: [{ name: saves.SAVE_STORAGE_KEY, value: JSON.stringify(initial) }] }] },
  });
  page.setDefaultTimeout(45000);
  page.on("pageerror", error => report.errors.push(error.message));
  // Observe registered bitmap provenance through the real tint canvases. The
  // wrapper forwards the source, arguments, return value and context unchanged.
  await page.addInitScript(() => {
    const sources = new WeakMap();
    const drawnInHunt = window.__armorDrawnInHunt = {};
    const paint = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (source, ...coordinates) {
      const result = paint.call(this, source, ...coordinates);
      const id = source instanceof HTMLImageElement
        ? /\/armor\/registered\/([a-z-]+)\.webp$/.exec(source.currentSrc || source.src)?.[1] : sources.get(source);
      if (id) {
        if (this.canvas.closest(".hunt-screen")) drawnInHunt[id] = { composed: source instanceof HTMLCanvasElement };
        else sources.set(this.canvas, id);
      }
      return result;
    };
  });
  const openSave = async () => {
    await page.waitForSelector("[data-campaign-menu], [data-campaign-session]");
    if (await page.locator("[data-campaign-menu]").isVisible()) {
      const campaign = page.locator('[data-menu-section="campaign"]');
      if (await campaign.isVisible()) await campaign.click();
      await page.locator('[data-menu-action="continue"]').click();
      await page.locator("[data-campaign-session]").waitFor({ timeout: 90000 });
    }
    const play = page.getByRole("button", { name: "Jouer", exact: true });
    if (await play.isVisible()) await play.click();
  };
  const board = page.locator('[data-ship-interior="2.5d"][data-suspended="false"]');
  const appearancePanel = page.locator("[data-hunter-pieces-v146]");
  const preview = page.locator(".customization-rig-stage [data-hunter-rig]");
  const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saves.SAVE_STORAGE_KEY);
  const screenshot = (name, subject) => subject.screenshot({ path: join(output, name + ".png"), animations: "disabled" });

  const response = await page.goto(origin.href, { waitUntil: "domcontentloaded" });
  assert(response?.ok() && (await response.text()).includes(buildId));
  await openSave();
  await board.waitFor();
  const motion = qa.load("app/game/systems/shipInterior25d.ts");
  const visit = async station => {
    const route = motion.shipInterior25dRoomRoute(await board.getAttribute("data-ship-room"), station);
    const plan = board.locator("[data-ship-plan-toggle]");
    if (await plan.getAttribute("aria-expanded") === "false") await plan.click();
    await board.locator('[data-ship-guide="' + station + '"]').click();
    for (let i = 1; i < route.length; i++) {
      const next = route[i];
      const door = motion.SHIP_INTERIOR_25D_ROOMS[route[i - 1]].doors.find(item => item.targetRoomId === next);
      assert(door);
      await board.locator('[data-ship-door="' + door.id + '"][data-door-ready="true"]').waitFor({ state: "attached" });
      await board.locator("[data-ship-interact]").click();
      await page.locator('[data-ship-interior="2.5d"][data-ship-room="' + next + '"]').waitFor();
    }
    await board.and(page.locator('[data-ship-nearby="' + station + '"]')).waitFor();
    await board.locator("[data-ship-interact]").click();
    return route;
  };
  report.forgeRoute = await visit("appearance-forge");
  await appearancePanel.waitFor();
  await preview.locator('[data-rig-slot="armor-chest-classic"]').waitFor();
  const openPiece = name => appearancePanel.getByRole("button", { name, exact: true }).click();
  await appearancePanel.locator('[data-armor-plate="chest"]').selectOption("chest-city");
  await appearancePanel.getByLabel(/^Principale : Plaques/).fill("#e735b5");
  await openPiece("Épaulette");
  const shoulder = appearancePanel.locator('[data-armor-plate="shoulder"]');
  await shoulder.selectOption("shoulder-feral");
  await preview.locator('[data-rig-slot="armor-shoulder-feral"]').waitFor();
  await shoulder.selectOption("");
  await preview.locator('[data-rig-slot="armor-shoulder-classic"]').waitFor();
  await preview.locator('canvas[data-rig-slot="armor-chest-city"]').waitFor();
  await shoulder.selectOption("shoulder-feral");

  await openPiece("Cuissard");
  await appearancePanel.getByLabel(/^Principale : Plaque/).fill("#35e7ad");
  await preview.locator('canvas[data-rig-slot="armor-thigh"]').waitFor();
  assert.equal((await stored()).appearance.armorPlateStyles, undefined);
  await screenshot("01-aperçu-en-brouillon", preview);
  await appearancePanel.getByRole("button", { name: "Confirmer les plaques et les couleurs", exact: true }).click();
  const committed = await stored();
  const selected = { chest: "chest-city", shoulder: "shoulder-feral" };
  assert.deepEqual(committed.appearance.armorPlateStyles, selected);
  assert.equal(committed.appearance.piecesV146.chest.primary, "#e735b5");
  assert.equal(committed.appearance.piecesV146.thigh.primary, "#35e7ad");
  assert.deepEqual(committed.loadout, initial.loadout);
  assert.deepEqual(committed.inventory.armorUpgrades, initial.inventory.armorUpgrades);

  await page.reload({ waitUntil: "domcontentloaded" });
  await openSave();
  await board.waitFor();
  const actor = board.locator("[data-ship-actor]");
  for (const layer of ["chest-city", "shoulder-feral", "thigh"]) {
    await actor.locator('[data-rig-slot="armor-' + layer + '"]').waitFor();
  }
  assert.deepEqual((await stored()).appearance.armorPlateStyles, selected);
  report.selected = selected;
  report.loadout = committed.loadout;
  await screenshot("02-armure-portée-vaisseau", actor.locator("[data-hunter-rig]"));

  report.navigationRoute = await visit("galaxy-map");
  const routes = GALAXY_NAVIGATION.sectors.flatMap(sector => sector.systems.flatMap(system =>
    system.bodies.flatMap(body => body.missions.map(mission => ({ sector, system, body, mission })))));
  const hunt = routes.find(item => item.mission.id === "jungle-vey");
  assert(hunt);
  const galaxyRoot = page.locator('nav[aria-label="Position galactique"] button').first();
  if (await galaxyRoot.isEnabled()) await galaxyRoot.click();
  for (const destination of [hunt.sector, hunt.system, hunt.body]) {
    await page.locator(".galaxy-v10-spatial-map button").filter({ hasText: destination.name }).first().click();
    await page.getByRole("button", { name: "Entrer", exact: true }).click();
  }
  await page.getByRole("button", { name: hunt.mission.title, exact: false }).first().click();
  await page.getByRole("button", { name: /^Préparer (la chasse|cette revisite)$/ }).click();
  await page.getByRole("button", { name: "Départ rapide", exact: true }).click();
  await page.getByRole("button", { name: /^Passer l’arrivée/ }).click({ timeout: 90000 });
  await page.locator("[data-mission-opening-v78]").getByRole("button", { name: "Commencer la chasse", exact: true }).click({ timeout: 90000 });
  await page.waitForFunction(() => {
    const draws = window.__armorDrawnInHunt;
    return draws["chest-city"]?.composed && draws["shoulder-feral"] && draws.thigh?.composed;
  });
  const canvas = page.locator(".hunt-screen canvas");
  await screenshot("03-armure-portée-chasse", canvas);
  report.draws = await page.evaluate(() => window.__armorDrawnInHunt);
  assert.equal(report.draws["chest-classic"], undefined);
  assert.deepEqual(report.errors, []);
  report.passed = true;
} catch (error) {
  report.failure = String(error.stack ?? error);
  throw error;
} finally {
  await browser.close();
  await writeFile(join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report));
}
