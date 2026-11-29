import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const output = process.env.LOOK_QA_OUTPUT ?? "outputs/qa-hunter-look";
await mkdir(output, { recursive: true });
const buildResult = await build({
  stdin: {
    contents: [
      "export { defaultSave, SAVE_STORAGE_KEY, parseSaveImport } from './app/game/save';",
      "export { appearanceForPreset, loadoutForPreset } from './app/game/hunterLore';",
    ].join("\n"),
    resolveDir: process.cwd(),
  },
  bundle: true, platform: "node", format: "esm", write: false, logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(buildResult.outputFiles[0].text).toString("base64"));
const source = api.defaultSave("2026-11-29T16:00:00.000Z");
source.profile.hunterName = "QA tenue native";
source.settings.masterVolume = 0;
source.loadout = api.loadoutForPreset("alpha");
source.appearance = api.appearanceForPreset("alpha");
source.appearance.dreadStyleId = "classic";
source.appearance.skinId = "ochre-mottle";
source.appearance.armorStyleId = "classic";
source.appearance.armorTintId = "gunmetal";
source.appearance.chromaticsV113 = {
  ...source.appearance.chromaticsV113, maskOriginId: "alpha", dreadHex: "#774422", armorHex: "#715577",
};
const dreads = { primary: "#993333", secondary: "#224466", accent: "#ccaa44", light: null };
source.appearance.piecesV146 = {
  dreads,
  chest: { primary: "#666111", secondary: "#224466", accent: null, light: null },
};
const admitted = api.parseSaveImport(JSON.stringify(source));
assert.equal(admitted.failure, null);
assert.equal(admitted.save.appearance.chromaticsV113.maskOriginId, "alpha");

const report = { sourceCommit: process.env.ASSET_RACCORDS_SOURCE_COMMIT, input: "clavier natif Chromium", checks: [] };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, headless: true, args: ["--no-sandbox"] });
const context = await browser.newContext({ viewport: { width: 1360, height: 1000 }, reducedMotion: "reduce" });
await context.addInitScript(({ key, save }) => {
  if (sessionStorage.getItem("look-qa-initialized")) return;
  localStorage.setItem(key, JSON.stringify(save));
  sessionStorage.setItem("look-qa-initialized", "true");
}, { key: api.SAVE_STORAGE_KEY, save: source });
const page = await context.newPage();
page.setDefaultTimeout(45000);
page.on("pageerror", error => console.error(error.message));
const openForge = async () => {
  if (await page.locator("[data-campaign-menu]").isVisible()) {
    const section = page.locator('[data-menu-section="campaign"]');
    if (await section.isVisible()) await section.click();
    await page.locator('[data-menu-action="continue"]').click();
  }
  await page.locator("[data-campaign-session]").waitFor({ timeout: 90000 });
  const overview = page.getByRole("region", { name: "Tenue du chasseur", exact: true });
  if (await overview.isVisible()) return overview;
  const consoleButton = page.getByRole("button", { name: "Console du vaisseau", exact: true });
  if (await consoleButton.isVisible()) await consoleButton.click();
  const ship = page.locator("[data-ship-room]");
  await ship.waitFor();
  await ship.getByRole("navigation", { name: "Salles du vaisseau" })
    .getByRole("button", { name: "Armurerie", exact: true }).click();
  await ship.getByRole("button", { name: /Personnaliser le chasseur/ }).click();
  await overview.waitFor();
  return overview;
};
let overview;
const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), api.SAVE_STORAGE_KEY);
const focus = label => overview.getByLabel(label, { exact: true });
const pressValue = async (label, value, field) => {
  const select = focus(label);
  const keysDown = await select.locator("option").evaluateAll(
    (options, val) => options.findIndex(option => option.value === val), value,
  );
  assert.ok(keysDown >= 0);
  await select.focus();
  await page.keyboard.press("Home");
  for (let i = 0; i < keysDown; i++) await page.keyboard.press("ArrowDown");
  assert.equal(await select.inputValue(), value, label);
  await page.waitForFunction(
    ({ storageKey, field, value }) => JSON.parse(localStorage.getItem(storageKey))?.appearance?.[field] === value,
    { storageKey: api.SAVE_STORAGE_KEY, field, value: value === "" ? null : value },
  );
  report.checks.push({ control: label, value, keyboardSteps: keysDown });
  console.log("PASS keyboard", label, value);
};
try {
  await page.goto(process.env.LOOK_QA_URL ?? "http://127.0.0.1:3134", { waitUntil: "domcontentloaded" });
  await page.locator("[data-campaign-menu]").waitFor({ timeout: 90000 });
  overview = await openForge();
  await focus("Coiffure").focus();
  await page.keyboard.press("Tab");
  assert.equal(await focus("Teinte des dreadlocks").evaluate(element => element === document.activeElement), true);
  await page.keyboard.press("Tab");
  const restore = overview.getByRole("button", { name: "Rétablir la teinte de base des dreadlocks", exact: true });
  assert.equal(await restore.evaluate(element => element === document.activeElement), true);
  await page.keyboard.press("Enter");
  await restore.waitFor({ state: "hidden" });
  assert.equal(await focus("Teinte des dreadlocks").evaluate(element => element === document.activeElement), true);
  assert.deepEqual((await stored()).appearance.piecesV146.dreads, { ...dreads, primary: null });

  await pressValue("Coiffure", "ringed", "dreadStyleId");
  await pressValue("Teinte des dreadlocks", "ashen", "dreadTintId");
  await pressValue("Pigmentation de base", "ashen-mottle", "skinId");
  await pressValue("Biomask", "", "biomaskId");
  await pressValue("Famille d’armure", "city", "armorStyleId");
  await pressValue("Métal de l’armure", "bronze", "armorTintId");
  const after = await stored();
  assert.equal(after.appearance.chromaticsV113.maskOriginId, "alpha");
  assert.equal(after.appearance.chromaticsV113.armorHex, null);
  assert.equal(after.appearance.piecesV146.chest.primary, null);
  assert.equal(after.appearance.piecesV146.chest.secondary, "#224466");
  assert.equal(after.appearance.piecesV146.dreads.accent, "#ccaa44");
  assert.deepEqual(after.loadout, admitted.save.loadout);

  const summary = overview.getByRole("status");
  assert.match(await summary.innerText(), /Annelées.*Cendre froide.*Visage découvert.*City/);
  const editor = overview.getByRole("link", { name: "Anneaux et plaques par pièce", exact: true });
  await editor.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.activeElement.id === "customization-piece-editor");
  assert.ok(await page.locator('[data-hunter-pieces-v146]').isVisible());
  report.checks.push({ control: "Atelier de pièces", focusedAnchor: "customization-piece-editor" });

  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("[data-campaign-menu]").waitFor({ timeout: 90000 });
  overview = await openForge();
  assert.equal(await focus("Coiffure").inputValue(), "ringed");
  assert.equal(await focus("Pigmentation de base").inputValue(), "ashen-mottle");
  assert.equal(await focus("Biomask").inputValue(), "");
  assert.equal(await focus("Métal de l’armure").inputValue(), "bronze");
  await overview.screenshot({ path: `${output}/choix-natifs-clavier.png` });
  report.checks.push({ control: "Rechargement campagne", savedAppearance: (await stored()).appearance });
  console.log(JSON.stringify({ hunterLookKeyboard: report.checks.map(item => item.control) }));
} catch(error) {
  report.error = String(error.stack ?? error);
  await page.screenshot({ path: `${output}/failure.png` }).catch(() => {});
  throw error;
} finally {
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2) + "\n");
  await browser.close();
}
