import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { bloodedTempleAdmissionV174, qa } from "../tests/helpers/blooded-temple-fixture-v174.mjs";

const saves = qa.load("app/game/save.ts");
const temple = qa.load("app/game/systems/bloodedTempleV174.ts");
const chronicles = qa.load("app/game/systems/clanChronicle.ts");
const output = resolve(process.env.BLOODED_TEMPLE_OUTPUT ?? "outputs/qa-blooded-temple-v174");
const report = { commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  admission: "Completed chapters V66–V90 and both M019 depositions are prepared using their existing reducers.",
  rooms: [], encounters: [], errors: [], passed: false };
const priorExportPath = process.env.BLOODED_TEMPLE_PREVIOUS_SAVE;
const previouslyPlayed = priorExportPath ? saves.parseSaveImport(await readFile(priorExportPath, "utf8")) : null;
if (previouslyPlayed) assert.ok(previouslyPlayed.save, previouslyPlayed.failure);
const seed = previouslyPlayed?.save ?? bloodedTempleAdmissionV174();
if (previouslyPlayed) {
  assert.equal(temple.templeAvailableV174(seed), true);
  assert.equal(seed.bloodedTempleV174 ?? null, null);
  const trial = seed.quatzaRij.expeditions.triad;
  assert.deepEqual([...trial.presentations].sort(), ["companions", "trophy"]);
  report.admission = "Export Chromium M019 : le même trio a remis sa preuve avant la reconnaissance.";
}
seed.settings.masterVolume = 0;
const checked = saves.parseSaveImport(saves.exportSave(seed));
assert.ok(checked.save, checked.failure);
const key = saves.SAVE_STORAGE_KEY;
await mkdir(output, { recursive: true });
let server, browser;
try {
  server = await createServer({ configFile: resolve("desktop/vite.config.ts"), server: { host: "127.0.0.1", port: 4217, strictPort: true } });
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox"] });
  const context = await browser.newContext({ viewport: { width: 1380, height: 1000 }, reducedMotion: "reduce" });
  await context.addInitScript(({ key, seed }) => {
    if (sessionStorage.getItem("bloodedTempleQA")) return;
    sessionStorage.setItem("bloodedTempleQA", "1");
    localStorage.setItem(key, JSON.stringify(seed));
  }, { key, seed: checked.save });
  const primaryPage = await context.newPage();
  const page = primaryPage;
  page.on("pageerror", error => report.errors.push(error.message));
  page.setDefaultTimeout(30000);
  const scene = page.locator("[data-blooded-temple-v174]");
  const read = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  async function openNavigation(player) {
    await player.locator("[data-homeworld-viewport]").waitFor({ timeout: 90000 });
    const wheel = player.locator("[data-homeworld-hub] [data-action-wheel-v201]");
    const hub = wheel.locator(":scope > button[aria-expanded]");
    if (await hub.getAttribute("aria-expanded") !== "true") await hub.click();
    await wheel.getByRole("button", { name: "Navigation", exact: true }).click();
  }
  async function openTemple(page = primaryPage) {
    await page.bringToFront();
    await page.locator("[data-campaign-menu]").waitFor({ timeout: 90000 });
    const campaign = page.locator('[data-menu-section="campaign"]');
    if (await campaign.isVisible()) await campaign.click();
    await page.locator('[data-menu-action="continue"]').click();
    await page.locator("[data-campaign-session]").waitFor({ timeout: 90000 });
    await openNavigation(page);
    await page.locator("[data-open-quatza-homeworld]").click({ timeout: 30000 });
    await page.locator("[data-open-blooded-temple-v174]").click();
    await page.locator("[data-blooded-temple-v174]").scrollIntoViewIfNeeded();
  }
  async function act(action) {
    const revision = (await read()).bloodedTempleV174?.events.length ?? 0;
    await scene.locator('[data-blooded-action="' + action + '"]').click();
    await page.waitForFunction(({ key, revision }) => JSON.parse(localStorage.getItem(key)).bloodedTempleV174?.events.length === revision + 1,
      { key, revision });
  }
  await page.goto("http://127.0.0.1:4217");
  await openTemple();
  await act("present");
  assert.equal((await read()).bloodedTempleV174.version, 2);
  const dossier = scene.locator("[data-blooded-hunt-record]");
  assert.equal(await dossier.locator('[data-blooded-hunt-confirmed="false"]').count(), 3);
  for (const [index, room] of temple.BLOODED_ROOMS.entries()) {
    assert.equal(await scene.getAttribute("data-blooded-room"), String(index));
    report.rooms.push(room.name);
    if (room.lane) await act("lane");
    await act("right"); await act("right"); await act("interact");
    if (index === 0) { await act("interact"); await act("lane"); }
    await act("right");
    if ("hunter" in room) {
      await scene.locator('[data-blooded-ally="' + room.support + '"]').waitFor();
      if (index === 1) {
        // Let the creature act without any player command. Then finish the usual three duels.
        await page.bringToFront();
        const prior = (await read()).bloodedTempleV174;
        const delay = temple.bloodedAttackDelayM017(temple.inspectBloodedTempleV174(prior, prior.owner).view, prior.version);
        assert.ok(delay > 0);
        await scene.locator("[data-temple-impact-seconds]").waitFor();
        await page.waitForFunction(({ key, count }) =>
          JSON.parse(localStorage.getItem(key)).bloodedTempleV174.events.length > count,
          { key, count: prior.events.length }, { timeout: delay + 15000 });
        const after = (await read()).bloodedTempleV174;
        assert.equal(after.events.length, prior.events.length + 1);
        assert.equal(after.events.at(-1).action, "xeno-impact");
        assert.ok(after.events.at(-1).at - prior.events.at(-1).at >= delay);
        const hit = temple.inspectBloodedTempleV174(after, after.owner);
        assert.equal(hit.view.vitality, 2);
        assert.deepEqual(hit.view.proofs, []);
        report.autonomousImpact = { room: room.name, vitality: hit.view.vitality, delay };
      }
      for (const [wave, attack] of room.attacks.entries()) {
        await page.locator('[data-blooded-opening="telegraph"][data-blooded-attack="' + attack + '"]').waitFor();
        assert.equal(await scene.locator('[data-blooded-action="signal"]').isEnabled(), false);
        await act(attack === "charge" ? "guard" : "dodge");
        await page.locator('[data-blooded-opening="covered"]').waitFor();
        assert.equal(await scene.locator("[data-temple-impact-seconds]").count(), 0);
        await act("signal");
        const placed = scene.locator('[data-blooded-ally="' + room.support + '"][data-blooded-ally-column="3"]');
        await placed.waitFor();
        if (room.hunter !== "joueur") {
          await scene.locator('[data-blooded-ally="' + room.hunter + '"][data-blooded-ally-column="4"]').waitFor();
        }
        if (index === 2 && wave === 0) {
          await page.reload();
          await openTemple();
          await page.locator('[data-blooded-opening="supported"]').waitFor();
          await placed.waitFor();
          await scene.screenshot({ path: resolve(output, "triade.png"), animations: "disabled" });
        }
        await act("strike");
        await dossier.locator('[data-blooded-hunt-role="' + room.hunter + '"][data-blooded-hunt-confirmed="' + (wave === 1) + '"]').waitFor();
      }
      report.encounters.push({ fighter: room.hunter, support: room.support, attacks: room.attacks });
    } else if (index === 4) {
      await act("interact");
      await scene.screenshot({ path: resolve(output, "purge.png"), animations: "disabled" });
    }
    await act("right"); await act("right"); await act("next");
    if (index === 2) {
      await page.reload();
      await openTemple();
      assert.equal(await scene.getAttribute("data-blooded-room"), "3");
      assert.equal(await dossier.locator('[data-blooded-hunt-confirmed="true"]').count(), 2);
    }
  }
  assert.equal(await scene.getAttribute("data-blooded-temple-v174"), "mark");
  report.individualHuntProofs = await dossier.locator('[data-blooded-hunt-confirmed="true"]').allTextContents();
  assert.equal(report.individualHuntProofs.length, 3);
  const roster = seed.quatzaRij.expeditions.triad.attempts.at(-1).roster;
  for (const hunter of roster === "yena-tov" ? ["Yena", "Tov"] : ["Saar", "Vek"]) await dossier.getByText(hunter, { exact: true }).waitFor();
  for (let side = 0; side < 2; side++) {
    for (const point of [0, 1, 4, 7]) await act("mark-" + point);
    await act("seal-mark");
  }
  await act("return-tools");
  assert.equal(await scene.getAttribute("data-blooded-temple-v174"), "complete");
  const complete = await read();
  assert.equal(chronicles.getChronicleRank(complete.prologue.chronicle), "blooded");
  assert.ok(saves.parseSaveImport(saves.exportSave(complete)).save);
  await scene.screenshot({ path: resolve(output, "reconnaissance.png"), animations: "disabled" });
  const alternateStorage = await context.storageState();
  const alternateContext = await browser.newContext({ viewport: { width: 1380, height: 1000 },
    reducedMotion: "reduce", storageState: alternateStorage });
  const alternate = await alternateContext.newPage();
  alternate.on("pageerror", error => report.errors.push(error.message));
  report.ceremonies = [];
  for (const [player, action, choice] of [[page, "celebrate-cohort", "cohort"], [alternate, "visit-quietly", "quiet"]]) {
    await player.bringToFront();
    if (player === alternate) {
      await player.goto("http://127.0.0.1:4217");
      await openTemple(player);
    }
    const court = player.locator("[data-blooded-ceremony]");
    await court.locator('[data-blooded-action="' + action + '"]').click();
    await court.locator('[data-blooded-action="right"]').press("ArrowRight");
    await player.locator('[data-blooded-court-position="1"]').waitFor();
    await player.reload();
    await openTemple(player);
    assert.equal(await court.getAttribute("data-blooded-ceremony"), choice);
    assert.equal(await court.getAttribute("data-blooded-court-position"), "1");
    await court.locator('[data-blooded-action="right"]').click();
    await court.locator('[data-blooded-action="greet-witness"]').click();
    await player.locator('[data-blooded-witness="true"]').waitFor();
    await player.locator('[data-blooded-hunt-record="active"]').waitFor();
    await court.locator('[data-blooded-action="present-hunt-record"]').click();
    await player.locator('[data-blooded-hunt-record="witnessed"]').waitFor();
    const played = await player.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
    assert.equal(temple.inspectBloodedTempleV174(played.bloodedTempleV174, played.createdAt).view.ceremony, choice);
    assert.deepEqual(played.prologue.chronicle.rites, complete.prologue.chronicle.rites);
    assert.ok(saves.parseSaveImport(saves.exportSave(played)).save);
    await court.screenshot({ path: resolve(output, "reconnaissance-" + choice + ".png"), animations: "disabled" });
    report.ceremonies.push({ choice, witness: true, resumedAt: 1 });
  }
  await page.bringToFront();
  await scene.getByRole("button", { name: "Revenir au dossier", exact: true }).click();
  await page.locator("[data-open-blooded-temple-v174]").waitFor();
  await page.locator('[data-blooded-hunt-record="witnessed"]').waitFor();
  const close = page.locator("[data-clan-chronicle]").getByRole("button", { name: "Retour", exact: true });
  await close.click();
  await openNavigation(page);
  await page.getByRole("button", { name: "Chantier naval · inspection", exact: true }).click();
  const dock = page.locator('[data-ship-acquisition="v89"]');
  await dock.waitFor();
  await dock.screenshot({ path: resolve(output, "chantier-naval.png"), animations: "disabled" });
  report.shipyardOpened = true;
  assert.deepEqual(report.errors, []);
  report.passed = true;
} finally {
  const page = browser?.contexts()[0]?.pages()[0];
  if (!report.passed && page) {
    report.visibleText = (await page.locator("body").innerText().catch(() => "")).slice(0, 2400);
    await page.screenshot({ path: resolve(output, "failure.png"), animations: "disabled" }).catch(() => {});
    console.log("BLOODED_BROWSER_STATE", JSON.stringify(report));
  }
  await browser?.close();
  await server?.close();
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
}
