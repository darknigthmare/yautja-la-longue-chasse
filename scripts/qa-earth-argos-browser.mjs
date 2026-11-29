import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { admittedEarthArgosFixture, argos, captureOrders, earth, earthArgosCampaign } from "../tests/helpers/earth-argos-fixture.mjs";
import { saves } from "../tests/helpers/earth-okavango-fixture-v171.mjs";

const base = process.env.QA_BASE_URL ?? process.env.BASE_URL ?? "http://127.0.0.1:3000";
const output = resolve("outputs/qa-earth-argos");
await mkdir(output, { recursive: true });
const campaign = earthArgosCampaign({ fixture: admittedEarthArgosFixture(), admitted: true });
const key = saves.SAVE_STORAGE_KEY;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox"] });
try {
  const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, reducedMotion: "reduce" });
  await context.addInitScript(({ save, fleet, fleetKey, key }) => {
    if (sessionStorage.getItem("qaEarthArgos")) return;
    sessionStorage.setItem("qaEarthArgos", "1");
    localStorage.setItem(key, JSON.stringify(save));
    localStorage.setItem(fleetKey, JSON.stringify(fleet));
  }, { save: { ...campaign.save, earthV171: campaign.state }, fleet: campaign.fleet, fleetKey: campaign.fleetKey, key });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(25000);
  const deck = page.locator(".physical-deck-screen").filter({ visible: true });
  async function resume() {
    await page.locator("[data-campaign-menu]").waitFor({ timeout: 90000 });
    const tab = page.locator('[data-menu-section="campaign"]');
    if (await tab.isVisible()) await tab.click();
    await page.locator('[data-menu-action="continue"]').click();
    await deck.locator("[data-ship-interior]").waitFor({ timeout: 45000 });
    const quick = deck.getByRole("button", { name: "Accès rapide aux installations", exact: true });
    if (await quick.getAttribute("aria-expanded") !== "true") await quick.click();
    const shortcuts = deck.locator("[data-ship-shortcuts]");
    if (await shortcuts.getAttribute("open") === null) await shortcuts.locator("summary").click();
    await shortcuts.locator('[data-ship-shortcut="galaxy-map"]').click();
    await page.locator("[data-galaxy-sol]").click();
    await page.locator("[data-earth-okavango]").waitFor();
  }
  const read = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  const domain = async () => earth.inspectEarthOkavangoV171((await read()).earthV171, campaign.owner).view.field.argos;
  const action = kind => page.locator('[data-earth-argos-action="' + kind + '"]').click();
  const room = name => page.locator('[data-earth-argos-room="' + name + '"]');
  async function go(next) {
    const current = (await domain()).operation;
    if ((current.room === "passage" || next === "passage") && argos.earthArgosPatrolAtPassage(current) && !current.covered) {
      await action("hide");
    }
    await page.locator('[data-earth-argos-go="' + next + '"]').click();
    await room(next).waitFor();
  }
  await page.goto(base);
  await resume();
  const region = page.locator('[data-earth-field-region="Norilsk"]');
  await region.locator("summary").first().click();
  await region.locator('[data-earth-field-prepare="T-CT-19A"]').click();
  await page.locator('[data-earth-argos-health="100"]').waitFor();
  const field = page.locator('[data-earth-field-active="T-CT-19A"]');
  for (const { command } of captureOrders()) {
    const selector = command.kind === "move" ? '[data-earth-field-move="' + command.direction + '"]' :
      "[data-earth-field-" + command.kind + "]";
    await field.locator(selector).click();
  }
  await room("cell").waitFor();
  assert.equal(await page.locator('[data-earth-argos-go="passage"]').count(), 0);
  await action("unbind");
  await go("passage");
  await go("lockers");
  await page.locator('[data-earth-argos-locker="mask"]').click();
  await page.locator('[data-earth-argos-clock="15"]').waitFor();
  await page.locator("[data-earth-argos]").screenshot({ path: resolve(output, "captivite.png"), animations: "disabled" });
  await page.reload();
  await resume();
  await room("lockers").waitFor();
  assert.equal(await page.locator('[data-earth-argos-locker="mask"]').isDisabled(), true);
  assert.ok((await domain()).operation.seconds >= 15);
  await page.locator('[data-earth-argos-locker="gauntlet"]').click();
  await page.locator('[data-earth-argos-locker="arsenal"]').click();
  await go("lab");
  await page.locator('[data-earth-argos-captive="hunter"]').click();
  await go("passage");
  await go("control");
  assert.equal(await page.locator('[data-earth-argos-go="roof"]').isDisabled(), true);
  await action("door");
  await go("roof");
  const honor = (await read()).profile.honor;
  await action("exit");
  await page.locator('[data-earth-argos-report="escaped"]').waitFor();
  assert.equal((await read()).profile.honor, honor);
  assert.deepEqual((await domain()).report.captives, ["hunter"]);
  assert.deepEqual((await domain()).report.abandoned, []);
  assert.deepEqual(errors, []);
  console.log("EARTH_ARGOS_BROWSER", JSON.stringify({ base, owner: campaign.owner, captured: true, reloaded: true, honor, errors }));
} finally {
  await browser.close();
}
