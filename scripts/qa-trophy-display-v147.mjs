import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { installTrophy, original, owner, preparedTrophy, qa, saves, styled } from "../tests/helpers/trophy-display-v147-fixture.mjs";
import { playShipAcquisitionV161 } from "../tests/helpers/ship-receipt-v161.mjs";

const { shipInterior25dRoomRoute } = qa.load("app/game/systems/shipInterior25d.ts");
let seed = saves.defaultSave(owner);
seed.profile = { ...seed.profile, honor: 2000, rankId: "blooded", acquiredRankIdV166: "blooded" };
seed = installTrophy(preparedTrophy(seed));
seed = playShipAcquisitionV161(qa, seed);
seed.settings.masterVolume = 0;
const output = resolve(process.env.TROPHY_DISPLAY_OUTPUT ?? "outputs/qa-trophy-display-v147");
const report = { commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  passages: [], checks: [], errors: [], passed: false };
const key = saves.SAVE_STORAGE_KEY;
const checked = saves.parseSaveImport(saves.exportSave(seed));
assert.ok(checked.save, checked.failure);
await mkdir(output, { recursive: true });
let server, browser, page;
try {
  server = await createServer({ configFile: resolve("desktop/vite.config.ts"),
    server: { host: "127.0.0.1", port: 4217, strictPort: true } });
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox"] });
  const context = await browser.newContext({ viewport: { width: 1380, height: 1000 }, reducedMotion: "reduce" });
  await context.addInitScript(({ key, save }) => {
    if (sessionStorage.getItem("trophyDisplayV147QA")) return;
    sessionStorage.setItem("trophyDisplayV147QA", "1");
    localStorage.setItem(key, JSON.stringify(save));
  }, { key, save: checked.save });
  page = await context.newPage();
  page.on("pageerror", error => report.errors.push(error.message));
  page.setDefaultTimeout(30000);
  const ship = page.locator("[data-ship-interior]:visible");
  const read = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  const button = (scope, name) => scope.getByRole("button", { name, exact: true });

  async function reachHall() {
    await page.locator("[data-campaign-menu]").waitFor({ timeout: 90000 });
    const campaign = page.locator('[data-menu-section="campaign"]');
    if (await campaign.isVisible()) await campaign.click();
    await page.locator('[data-menu-action="continue"]').click();
    const play = button(page, "Jouer");
    await play.or(ship).first().waitFor({ timeout: 90000 });
    if (await play.isVisible()) await play.click();
    await ship.waitFor({ timeout: 90000 });
    const before = await ship.getAttribute("data-ship-room");
    const route = shipInterior25dRoomRoute(before, "trophy-hall");
    assert.ok(route.length, before);
    await ship.locator("[data-ship-plan-toggle]").click();
    await ship.locator('[data-ship-guide="trophy-hall"]').click();
    for (const [index, next] of route.slice(1).entries()) {
      const from = route[index];
      await page.locator('[data-ship-interior][data-ship-room="' + from + '"][data-ship-nearby="door"][data-ship-navigation="false"]:visible').waitFor();
      await ship.locator("[data-ship-interact]").click();
      await page.locator('[data-ship-interior][data-ship-room="' + next + '"]:visible').waitFor();
      report.passages.push({ from, next });
    }
    await page.locator('[data-ship-interior][data-ship-room="trophy-hall"][data-ship-nearby="trophy-hall"]:visible').waitFor();
  }
  async function openPost() {
    await ship.locator("[data-ship-interact]").click();
    await page.getByRole("heading", { name: "Mur des trophées" }).waitFor();
  }


  const exhibit = ship.locator('[data-ship-trophy-display="' + original + '"]');
  const editor = page.locator('[data-trophy-display-editor="' + original + '"]');
  const stored = async () => (await read()).trophyUsagesV147.assignments[original].presentation;
  async function verifyExhibit() {
    await exhibit.locator("img").evaluate(image => image.decode());
    assert.equal(await exhibit.getAttribute("data-ship-trophy-mount"), styled.mount);
    const drawing = await exhibit.evaluate(element => {
      const [light, mount, patina] = element.querySelectorAll("i");
      return { light: getComputedStyle(light).backgroundImage, mount: mount.getBoundingClientRect().width,
        patina: getComputedStyle(patina).maskImage,
        colors: ["--trophy-patina", "--trophy-support", "--trophy-light"]
          .map(zone => element.style.getPropertyValue(zone).trim()) };
    });
    assert.deepEqual(drawing.colors, [styled.patina, styled.support, styled.lighting]);
    assert.match(drawing.light, /radial-gradient/);
    assert.ok(drawing.mount > 0);
    assert.match(drawing.patina, /url\("/);
  }

  await page.goto("http://127.0.0.1:4217");
  await reachHall();
  assert.equal(await exhibit.getAttribute("data-ship-trophy-mount"), null);
  await openPost();
  await editor.waitFor();
  for (const zone of ["patina", "support", "lighting"]) {
    await editor.locator('[data-trophy-display-color="' + zone + '"]').fill(styled[zone]);
  }
  await editor.locator("[data-trophy-display-mount-choice]").selectOption(styled.mount);
  assert.equal(await stored(), undefined, "draft input may not change the campaign without confirmation");
  await editor.locator("[data-trophy-display-save]").click();
  await page.waitForFunction(({ key, original, color }) => JSON.parse(localStorage.getItem(key))
    .trophyUsagesV147.assignments[original].presentation?.lighting === color, { key, original, color: styled.lighting });
  assert.deepEqual(await stored(), styled);
  await editor.screenshot({ path: resolve(output, "01-editor.png") });
  await button(page, "← Retour").click();
  await verifyExhibit();
  await ship.screenshot({ path: resolve(output, "02-installation.png") });
  report.checks.push("Three color controls and the support were applied to the original placed in the real deck interior.");
  await page.reload();
  await reachHall();
  await verifyExhibit();
  assert.deepEqual(await stored(), styled);
  report.checks.push("The visible mount, tint and lighting survived a full campaign reload.");
  await openPost();
  await button(editor, "Rétablir l’apparence d’origine").click();
  await editor.locator('[data-trophy-display-color="patina"]').fill(styled.patina);
  await editor.locator("[data-trophy-display-save]").click();
  await page.waitForFunction(({ key, original, mount }) => JSON.parse(localStorage.getItem(key))
    .trophyUsagesV147.assignments[original].presentation?.mount === mount, { key, original, mount: "wall" });
  await button(page, "← Retour").click();
  const localLayers = await exhibit.evaluate(element => ({
    mount: element.hasAttribute("data-ship-trophy-mount"), lamp: element.hasAttribute("data-ship-trophy-light"),
    patina: [...element.querySelectorAll("i")].filter(layer => getComputedStyle(layer).maskImage !== "none").length,
  }));
  assert.deepEqual(localLayers, { mount: false, lamp: false, patina: 1 });
  report.checks.push("An edit confined to patina leaves the original support and light in place.");
  assert.deepEqual(report.errors, []);
  report.presentation = styled;
  report.passed = true;
} catch (error) {
  report.failure = String(error);
  if (page) await page.screenshot({ path: resolve(output, "failure.png") }).catch(() => {});
  throw error;
} finally {
  await browser?.close();
  await server?.close();
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
}
