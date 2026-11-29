import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { okavangoAdmissionV171, qa, saves } from "../tests/helpers/earth-okavango-fixture-v171.mjs";

const output = resolve("outputs/qa-orbital-signals-v175");
await mkdir(output, { recursive: true });
const report = { commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  admission: "Les réducteurs M021/M023 préparent la coque. Tous les trajets et gestes orbitaux sont joués au navigateur.",
  checks: [], errors: [], passed: false };
const { GALAXY_NAVIGATION } = qa.load("app/game/galaxyNavigation.ts");
const { orbitalSignalsInV175 } = qa.load("app/game/systems/orbitalSignalsV175.ts");
const storageKey = saves.SAVE_STORAGE_KEY;
let server, browser;
try {
  server = await createServer({ configFile: resolve("desktop/vite.config.ts"),
    server: { host: "127.0.0.1", port: 4279, strictPort: true } });
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox"] });
  const context = await browser.newContext({ viewport: { width: 1390, height: 980 }, reducedMotion: "reduce" });
  await context.addInitScript(({ save, fleet, fleetKey, storageKey }) => {
    if (sessionStorage.getItem("qaOrbitalV175")) return;
    sessionStorage.setItem("qaOrbitalV175", "1");
    localStorage.setItem(storageKey, JSON.stringify(save));
    localStorage.setItem(fleetKey, JSON.stringify(fleet));
  }, { ...okavangoAdmissionV171(), storageKey });
  const page = await context.newPage();
  await page.bringToFront();
  page.setDefaultTimeout(35000);
  page.on("pageerror", error => report.errors.push(error.message));
  await page.goto("http://127.0.0.1:4279");
  const deck = () => page.locator(".physical-deck-screen").filter({ visible: true });
  const stage = () => page.locator("[data-galaxy-v10-level]");
  const routes = () => page.locator("[data-space-routes-v159]");
  const read = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);

  async function continueToMap() {
    await page.locator("[data-campaign-menu]").waitFor({ timeout: 90000 });
    const menu = page.locator('[data-menu-section="campaign"]');
    if (await menu.isVisible()) await menu.click();
    await page.locator('[data-menu-action="continue"]').click();
    await deck().locator("[data-ship-interior]").waitFor({ timeout: 45000 });
    const quick = deck().getByRole("button", { name: "Accès rapide aux installations", exact: true });
    if (await quick.getAttribute("aria-expanded") !== "true") await quick.click();
    const shortcuts = deck().locator("[data-ship-shortcuts]");
    if (await shortcuts.getAttribute("open") === null) await shortcuts.locator("summary").click();
    await shortcuts.locator('[data-ship-shortcut="galaxy-map"]').click();
    await stage().waitFor();
  }
  async function selectDestination(name, nextLevel) {
    await stage().locator(".galaxy-v10-node").filter({ has: page.getByText(name, { exact: true }) }).click();
    await stage().locator(".galaxy-v10-travel-button").filter({ hasText: "Entrer dans la destination" }).click();
    await page.locator('[data-galaxy-v10-level="' + nextLevel + '"]').waitFor();
  }
  async function openSystem(id) {
    const sector = GALAXY_NAVIGATION.sectors.find(entry => entry.systems.some(system => system.id === id));
    const system = sector.systems.find(entry => entry.id === id);
    const level = await stage().getAttribute("data-galaxy-v10-level");
    if (level === "system") await page.getByRole("button", { name: sector.name, exact: true }).click();
    if (level === "galaxy") await selectDestination(sector.name, "sector");
    await selectDestination(system.name, "system");
  }
  const receipt = id => page.locator('[data-orbital-receipt="' + id + '"]');
  const marker = id => page.locator('[data-orbital-marker="' + id + '"]');
  async function playStep(signal, step) {
    const action = receipt(signal.id).locator('[data-orbital-order="' + signal.steps[step].order + '"]');
    assert(await action.isDisabled(), "Le geste est refusé depuis le repère précédent.");
    if (signal.id === "oseris-sonde" && step === 0) await marker(signal.id).click();
    else await receipt(signal.id).locator("[data-orbital-course]").click();
    assert(await stage().evaluate(element => element === document.activeElement), "Le pilote conserve le focus de la carte.");
    await stage().locator('[data-flight-mode="manual"]').waitFor();
    await page.waitForFunction(({ id, order }) =>
      document.querySelector('[data-orbital-receipt="' + id + '"] [data-orbital-order="' + order + '"]')?.disabled === false,
    { id: signal.id, order: signal.steps[step].order });
    await action.click();
    await page.locator('[data-orbital-receipt="' + signal.id + '"][data-orbital-progress="' + (step + 1) + '"]').waitFor();
    const durable = (await read()).spaceRoutesV159.orbitalSignals.find(entry => entry.signalId === signal.id);
    assert.equal(durable.observations.length, step + 1);
    return durable;
  }
  await continueToMap();
  await openSystem("system-oseris");
  const [probe, distress] = orbitalSignalsInV175("system-oseris");
  const first = await playStep(probe, 0);
  await page.reload();
  await continueToMap();
  await openSystem("system-oseris");
  assert.deepEqual((await read()).spaceRoutesV159.orbitalSignals[0], first);
  await playStep(probe, 1);
  await playStep(probe, 2);
  await receipt(probe.id).getByText(probe.report, { exact: true }).waitFor();
  assert.equal(await marker(probe.id).count(), 0);
  report.checks.push("Sonde d’Oseris rejointe, relevé repris après rechargement et module ramené à bord.");
  for (let i = 0; i < distress.steps.length; i += 1) await playStep(distress, i);
  await page.getByRole("region", { name: "Signaux orbitaux" }).screenshot({ path: resolve(output, "01-releves-oseris.png") });
  report.checks.push("Capsule d’Oseris guidée et position transmise depuis trois vrais repères de vol.");

  const next = routes().locator('[data-route-id="route-oseris-nivalis"]');
  await next.getByRole("button", { name: "Engager la route", exact: true }).click();
  for (let index = 0; index < 10; index += 1) {
    if ((await read()).spaceRoutesV159.currentSystemId === "system-nivalis") break;
    const incident = routes().locator('[data-incident-id] button[data-choice="0"]');
    if (await incident.count()) await incident.click();
    else await routes().getByRole("button", { name: /Parcourir l’étape suivante|Achever le trajet/ }).click();
  }
  await page.locator('[data-space-routes-v159][data-current-system="system-nivalis"]').waitFor();
  await openSystem("system-nivalis");
  const [winterProbe] = orbitalSignalsInV175("system-nivalis");
  await playStep(winterProbe, 0);
  await stage().screenshot({ path: resolve(output, "02-signal-nivalis.png") });
  assert.equal((await read()).spaceRoutesV159.orbitalSignals.length, 3);
  report.checks.push("Le trajet normal mène à Nivalis et expose sa propre sonde avec les rapports d’Oseris conservés.");
  assert.deepEqual(report.errors, []);
  report.passed = true;
} catch (error) {
  report.error = error.stack;
  throw error;
} finally {
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log("ORBITAL_SIGNALS_V175_BROWSER " + JSON.stringify(report));
  await browser?.close();
  await server?.close();
}
