import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";

const source = homeworldSceneSsrV78();
const { defaultSave, SAVE_STORAGE_KEY } = source.load("app/game/save.ts");
const { createDefaultShipProgression, SHIP_PROGRESSION_STORAGE_KEY } = source.load("app/game/systems/progression.ts");
const save = defaultSave("2026-11-29T08:00:00.000Z");
save.profile = { ...save.profile, honor: 5_000, rankId: "elite", acquiredRankIdV166: "elite" };
const fleet = createDefaultShipProgression(save, save.createdAt);
assert.ok(fleet.unlockedShipIds.includes(fleet.selectedShipId));

const origin = "http://127.0.0.1:4198";
const out = resolve("outputs/qa-reserve-survey");
await mkdir(out, { recursive: true });
const log = createWriteStream(resolve(out, "next.log"));
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack", "--hostname", "127.0.0.1", "--port", "4198"], {
  env: { ...process.env, YAUTJA_NEXT_DIST_DIR: ".next-test-reserve-survey" },
});
server.stdout.pipe(log, { end: false });
server.stderr.pipe(log, { end: false });
let browser;
let page;
const errors = [];
const landscapes = [];
const report = { checks: [], errors, landscapes };

try {
  let ready = false;
  for (let attempt = 0; attempt < 170; attempt++) {
    if (server.exitCode !== null) throw new Error("Le serveur s’est arrêté.");
    try {
      if ((await fetch(origin, { signal: AbortSignal.timeout(3_000) })).ok) { ready = true; break; }
    } catch {}
    await new Promise(r => setTimeout(r, 800));
  }
  assert.equal(ready, true);
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 1280, height: 960 },
    storageState: { cookies: [], origins: [{ origin, localStorage: [
      { name: SAVE_STORAGE_KEY, value: JSON.stringify(save) },
      { name: SHIP_PROGRESSION_STORAGE_KEY, value: JSON.stringify(fleet) },
    ] }] },
  });
  page = await context.newPage();
  page.setDefaultTimeout(30_000);
  page.on("pageerror", e => errors.push(e.message));
  page.on("response", response => {
    if (/\/game\/backgrounds\/(volcanic-depth-v4|ice-depth-v4)\.webp/.test(response.url()))
      landscapes.push({ url: response.url(), status: response.status() });
  });
  const open = async () => {
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await page.locator('[data-menu-section="campaign"]').click();
    await page.locator('[data-menu-action="continue"]').click();
    await page.getByRole("button", { name: "Dossier de campagne", exact: true }).click();
    await page.getByRole("button", { name: "Mondes et réserves", exact: true }).click();
    return page.locator("[data-reserve-survey]");
  };
  let panel = await open();
  await panel.getByLabel("Secteur à reconnaître").selectOption("moraine");
  await panel.getByRole("button", { name: "Déposer la navette" }).click();
  let field = panel.locator("[data-reserve-survey-position]");
  await field.waitFor();
  const walk = async (position, keyboard) => {
    const current = Number(await field.getAttribute("data-reserve-survey-position"));
    const right = position > current;
    if (keyboard) await field.focus();
    for (let i = 0; i < Math.abs(position - current); i++) {
      if (keyboard) await field.press(right ? "ArrowRight" : "ArrowLeft");
      else await panel.getByRole("button", { name: right ? "Marcher à droite" : "Marcher à gauche" }).click();
    }
    assert.equal(Number(await field.getAttribute("data-reserve-survey-position")), position);
  };
  assert.equal(await panel.getByRole("button", { name: "Poser la balise" }).isDisabled(), true);
  await walk(3, true);
  await panel.getByRole("button", { name: "Poser la balise" }).click();
  await panel.getByText("1 / 3 balises relevées", { exact: false }).waitFor();
  report.checks.push("première balise au clavier");
  panel = await open();
  field = panel.locator("[data-reserve-survey-position]");
  await panel.getByText("1 / 3 balises relevées", { exact: false }).waitFor();
  assert.equal(Number(await field.getAttribute("data-reserve-survey-position")), 3);
  report.checks.push("rechargement à la dernière balise");
  await walk(8, false);
  await panel.getByRole("button", { name: "Poser la balise" }).click();
  await walk(13, true);
  await panel.getByRole("button", { name: "Poser la balise" }).click();
  await panel.getByText("3 / 3 balises relevées", { exact: false }).waitFor();
  await panel.screenshot({ path: resolve(out, "trois-balises.png") });
  await walk(0, true);
  await panel.getByRole("button", { name: "Rejoindre le vaisseau" }).click();
  await panel.getByRole("button", { name: "Archiver le rapport" }).click();
  await panel.getByText("Rapport de reconnaissance archivé.", { exact: false }).first().waitFor();
  panel = await open();
  await panel.locator("ul").getByText("Front du glacier").waitFor();
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_STORAGE_KEY);
  assert.equal(saved.reserveSurvey.phase, "archived");
  assert.equal(saved.reserveSurvey.ownerCreatedAt, save.createdAt);
  assert.equal(saved.profile.rankId, "elite");
  assert.equal(saved.gameReserveV66, null);
  assert.deepEqual(saved.reserveSurvey.markers, ["dalle", "sillon", "glacier"]);
  assert.ok(landscapes.some(entry => entry.url.endsWith("ice-depth-v4.webp") && [200, 304].includes(entry.status)));
  assert.deepEqual(errors, []);
  report.checks.push("retour à la navette, rapport persistant et rang inchangé");
  await panel.screenshot({ path: resolve(out, "rapport.png") });
} catch (error) {
  report.failure = String(error.stack ?? error);
  await page?.screenshot({ path: resolve(out, "echec.png") }).catch(() => {});
  throw error;
} finally {
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report));
  await browser?.close();
  server.kill();
  log.end();
}
