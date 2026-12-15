import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";

const source = homeworldSceneSsrV78();
const { defaultSave, SAVE_STORAGE_KEY } = source.load("app/game/save.ts");
const { sealHeritageTestamentV152, receiveHeritageV152, advanceHeritageLineageV152 } = source.load("app/game/systems/heritageV152.ts");
const { GALAXY_NAVIGATION } = source.load("app/game/galaxyNavigation.ts");
const output = resolve("outputs/qa-heritage-field-v152");
const commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const report = {
  commit,
  setup: "A saved campaign with a sealed trophy provenance is prepared through the existing lineage commands. The insertion, traversal, reading and resumption use the unmodified GameClient.",
  checks: [],
  errors: [],
  passed: false,
};
await mkdir(output, { recursive: true });

const ancestor = defaultSave("2026-11-19T09:00:00.000Z");
ancestor.profile = { ...ancestor.profile, hunterName: "Kha’ra", honor: 1900, rankId: "elder" };
ancestor.appearance.biomaskId = "wolf";
ancestor.trophies.push({
  missionId: "jungle-vey", definitionId: "trophy-vey", targetName: "Commandante Vey", claimedAt: "2026-11-19T09:20:00.000Z",
});
const now = "2026-11-19T10:00:00.000Z";
const seal = sealHeritageTestamentV152(ancestor, { trigger: "elder-retirement", weaponId: "combistick" }, now);
assert.equal(seal.ok, true, seal.reason);
const received = receiveHeritageV152(defaultSave("2026-11-20T00:00:00.000Z"), seal.state.testament, new Set(), now);
assert.equal(received.ok, true, received.reason);
const heir = received.save;
for (const [post, position, answer] of [
  ["niche", 205, "wolf"], ["catalogue", 450, "jungle-vey"], ["archivist", 695, "file-evidence"],
]) {
  const result = advanceHeritageLineageV152(heir, { post, position, answer });
  assert.equal(result.ok, true, result.reason);
  heir.heritageV152 = result.state;
}
heir.settings.masterVolume = 0;
heir.settings.reducedGore = true;
heir.settings.screenShake = false;
const route = GALAXY_NAVIGATION.sectors.flatMap(sector => sector.systems.flatMap(system =>
  system.bodies.flatMap(body => body.missions.map(mission => ({ sector, system, body, mission })))))
  .find(item => item.mission.id === "jungle-vey");
assert.ok(route);

let server, browser, page;
try {
  const port = 4279;
  server = await createServer({
    configFile: resolve("desktop/vite.config.ts"),
    server: { host: "127.0.0.1", port, strictPort: true },
  });
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const session = await browser.newContext({ viewport: { width: 1390, height: 980 }, reducedMotion: "reduce" });
  await session.addInitScript(({ save, key }) => {
    if (sessionStorage.getItem("lineageQA")) return;
    sessionStorage.setItem("lineageQA", "1");
    localStorage.setItem(key, JSON.stringify(save));
  }, { save: heir, key: SAVE_STORAGE_KEY });
  page = await session.newPage();
  page.setDefaultTimeout(45000);
  page.on("pageerror", error => report.errors.push(error.message));
  await page.goto("http://127.0.0.1:" + port);
  await page.bringToFront();

  const campaign = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_STORAGE_KEY);
  const field = () => page.locator("[data-heritage-field-marker]");
  const continueCampaign = async () => {
    await page.locator("[data-campaign-menu]").waitFor({ timeout: 90000 });
    const menu = page.locator('[data-menu-section="campaign"]');
    if (await menu.isVisible()) await menu.click();
    await page.locator('[data-menu-action="continue"]').click();
  };
  await continueCampaign();
  const deck = page.locator(".physical-deck-screen").filter({ visible: true });
  const quick = deck.getByRole("button", { name: "Accès rapide aux installations", exact: true });
  if (await quick.getAttribute("aria-expanded") !== "true") await quick.click();
  const shortcuts = deck.locator("[data-ship-shortcuts]");
  if (await shortcuts.getAttribute("open") === null) await shortcuts.locator("summary").click();
  await shortcuts.locator('[data-ship-shortcut="galaxy-map"]').click();
  await page.locator("[data-galaxy-v10-level]").waitFor();
  const galaxy = page.locator('nav[aria-label="Position galactique"] button').first();
  if (await galaxy.isEnabled()) await galaxy.click();
  for (const label of [route.sector.name, route.system.name, route.body.name]) {
    await page.locator(".galaxy-v10-spatial-map button").filter({ hasText: label }).first().click();
    await page.getByRole("button", { name: "Entrer", exact: true }).click();
  }
  await page.getByRole("button", { name: route.mission.title, exact: false }).first().click();
  await page.getByRole("button", { name: /^Préparer (la chasse|cette revisite)$/ }).click();
  assert.match(await page.locator("[data-lineage-field-briefing]").innerText(), /Kha’ra.*Oseris-IV/i);
  report.checks.push("La carte et le briefing ordinaire ouvrent le terrain issu du legs.");

  await page.getByRole("button", { name: "Départ rapide", exact: true }).click();
  await page.getByRole("button", { name: /^Passer l’arrivée/ }).click();
  await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click();
  await page.locator("[data-heritage-field-marker=away]").waitFor();
  await page.locator("canvas.hunt-canvas").focus();
  await page.keyboard.press("KeyE");
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal((await campaign()).heritageV152.inheritance.lineageField, undefined);
  report.checks.push("L’interaction à l’insertion ne produit aucune preuve.");

  await page.keyboard.down("ArrowRight");
  try {
    await page.locator("[data-heritage-field-marker=near]").waitFor({ timeout: 12000 });
  } finally {
    await page.keyboard.up("ArrowRight");
  }
  await page.screenshot({ path: resolve(output, "01-balise-oseris.png"), animations: "disabled" });
  await page.keyboard.press("KeyE");
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).heritageV152.inheritance.lineageField?.stage === "observed", SAVE_STORAGE_KEY);
  const saved = await campaign();
  const observation = { missionId: "jungle-vey", definitionId: "trophy-vey", stage: "observed" };
  assert.deepEqual(saved.heritageV152.inheritance.lineageField, observation);
  assert.deepEqual(saved.trophies, heir.trophies);
  assert.equal(saved.profile.honor, heir.profile.honor);
  report.checks.push("Le chasseur rejoint le repère et le lit. Le registre conserve sa provenance sans attribuer de trophée.");

  const pause = page.getByRole("button", { name: "Mettre en pause, consulter la carte et le sac", exact: true });
  await pause.click();
  await page.getByRole("button", { name: "Reprendre", exact: true }).waitFor();
  await page.reload();
  await continueCampaign();
  const reprise = page.getByRole("button", { name: /^Reprendre la chasse :/ });
  await reprise.or(page.getByRole("button", { name: "Reprendre", exact: true })).first().waitFor();
  if (await reprise.isVisible()) await reprise.click();
  const reprendre = page.getByRole("button", { name: "Reprendre", exact: true });
  await reprendre.click();
  await page.locator("canvas.hunt-canvas").waitFor();
  assert.deepEqual((await campaign()).heritageV152.inheritance.lineageField, observation);
  assert.equal(await field().count(), 0);
  report.checks.push("Un rechargement à froid conserve la lecture sans reproposer la balise.");
  assert.deepEqual(report.errors, []);
  report.passed = true;
} catch (error) {
  report.failure = error instanceof Error ? error.message : String(error);
  report.screen = page ? await page.locator("body").innerText().then(text => text.slice(-2500)).catch(() => "") : "";
  throw error;
} finally {
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log("HERITAGE_FIELD_BROWSER", JSON.stringify(report));
  await browser?.close();
  await server?.close();
}
