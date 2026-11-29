import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const root = process.cwd();
const output = resolve(process.env.KENNEL_QA_OUTPUT ?? "outputs/qa-hound-kennel");
await mkdir(output, { recursive: true });
const sources = [
  "save.ts", "systems/homeworldStreetContactsV100.ts",
  "systems/homeworldResidentContactsV110.ts", "systems/homeworldWorldV77.ts",
  "systems/homeworldLocationV77.ts", "systems/houndKennelV147.ts", "systems/huntingHoundsV147.ts",
  "systems/companionResidence.ts", "systems/clanShipDocking.ts", "systems/shipInterior25d.ts", "systems/progression.ts", "data.ts",
];
const fixture = await build({
  stdin: { contents: sources.map(file => 'export * from "./app/game/' + file + '";').join("\n"), resolveDir: root },
  bundle: true, format: "esm", platform: "node", write: false, logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(fixture.outputFiles[0].text).toString("base64"));
const campaignSetup = await build({
  stdin: { contents: 'export * from "./app/game/systems/campaignSlots.ts";', resolveDir: root },
  bundle: true, format: "iife", platform: "browser", globalName: "__houndProofCampaign", write: false, logLevel: "silent",
});
const seed = api.defaultSave("2026-11-28T10:00:00.000Z");
seed.profile.clanMarks = api.HOUND_KENNEL_ADOPTION_PRICE_V147;
seed.settings.masterVolume = 0;
const candidates = api.HOUND_CATALOGUE_V147;
const roster = api.emptyHuntingHoundsV147();
const old = api.recruitHoundV147(roster, { id: "ancien-pisteur", name: "Piste d’Aube", catalogueId: candidates[1].id }).state;
const wounded = api.woundHoundV147(old, "ancien-pisteur", seed.createdAt).state;
const beforeLoss = api.recruitHoundV147(wounded, { id: "ancien-tombe", name: "Cendre", catalogueId: candidates[2].id }).state;
seed.houndsV147 = api.killHoundV147(beforeLoss, "ancien-tombe", seed.createdAt).state;
const owner = seed.createdAt;
const kennelContacts = api.HOUND_KENNEL_CONTACT_IDS_V147.map(id => api.homeworldStreetContactV100(id));
const possibleStarts = kennelContacts.flatMap(contact => {
  const origin = api.homeworldResidentPoseV77(contact, 0);
  return Array.from({ length: 16 }, (_, i) => i * Math.PI / 8)
    .flatMap(angle => [30, 44, 58, 72].map(r => ({
      x: Math.round(origin.x + Math.cos(angle) * r), y: Math.round(origin.y + Math.sin(angle) * r), levelId: contact.levelId,
    })));
});
const seconds = [0, 0.5, 1, 2, 4, 6, 8];
const start = possibleStarts.find(({ x, y, levelId }) => {
  const actor = { ...api.createHomeworldWorldActorV77(), x, y };
  if (api.nearestHomeworldPointV77(levelId, actor) || api.nearestHomeworldDoorV77(levelId, actor) ||
      api.nearestHomeworldConnectorV77(levelId, actor)) return false;
  return seconds.every(second => {
    const context = { actor, levelId, seconds: second, ownerCreatedAt: owner, currentOwnerCreatedAt: owner, active: true };
    if (api.nearestHomeworldResidentContactV110(context)) return false;
    return api.isHoundKennelContactV147(api.nearestHomeworldStreetContactV100(context)?.id);
  }) && api.resolveHomeworldLocationV77(api.createHomeworldCheckpointV77(owner, levelId, actor, null, actor), owner).restored;
});
assert(start, "Find a walkable, unobstructed starting checkpoint in speaking range of a native kennel handler");
console.log("HOUND_KENNEL_START", JSON.stringify(start));
const actor = { ...api.createHomeworldWorldActorV77(), ...start };
seed.homeworld.locationV77 = api.createHomeworldCheckpointV77(owner, start.levelId, actor, null, actor);
const campaignKey = api.SAVE_STORAGE_KEY;

function preparedResident(id, shipId) {
  let save = structuredClone(seed);
  const proof = (missionId, hour) => {
    const mission = api.MISSION_BY_ID[missionId];
    return { missionId, difficultyId: "hunter", outcome: "success", score: 80, scans: 3, elapsedSeconds: 240,
      completedObjectiveIds: mission.objectives.filter(item => item.required || item.kind === "extract").map(item => item.id),
      honorEvents: [], trophyQuality: "elite", trophyClaims: [{ id: missionId + "-resident-proof", definitionId: mission.trophy.id,
        targetName: mission.targetName, targetKind: mission.targetKind, partId: mission.trophy.partId, condition: "pristine", quality: "elite" }],
      kills: 3, secondWindUsed: false, completedAt: "2026-11-28T" + hour + ":00:00.000Z" };
  };
  for (const [mission, hour] of [["jungle-vey", "11"], ["ice-cryostalker", "12"], ["volcano-bad-blood", "13"]]) {
    save = api.applyMissionResult(save, proof(mission, hour));
  }
  let dock = api.createClanShipDockingState(owner, shipId);
  for (const type of ["approach", "dock"]) {
    const result = api.actClanShipDocking(dock, { type }, { ownerCreatedAt: owner, personalShipId: shipId });
    assert.equal(result.accepted, true, result.message);
    dock = result.state;
  }
  save = { ...save, clanShipDocking: dock };
  const at = (action, roomId = "clan-archives") => {
    const result = api.actCompanionResidence({ ...action, ownerCreatedAt: owner, expectedRevision: save.companionResidence?.revision ?? 0 }, {
      save, selectedShipId: shipId, ownedShipIds: [shipId], active: true, site: "personal",
      observation: { site: "personal", roomId, ...api.SHIP_INTERIOR_25D_ROOMS[roomId].station.approach },
    });
    assert.equal(result.accepted, true, result.message);
    save = { ...save, companionResidence: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
  };
  const { missionId, steps } = api.companionRecruitmentDefinition(id);
  at({ type: "discover" });
  at({ type: "accept-contact", id });
  const encounterRun = save.missionProgress[missionId].attempts;
  const bound = api.bindCompanionResidenceMission(save, { ownerCreatedAt: owner, missionId, encounterRun, shipId,
    insertion: { version: 1, method: "ship", team: "solo" } });
  assert.equal(bound.accepted, true, bound.message);
  save = { ...save, companionResidence: bound.state };
  const result = proof(missionId, "14"), progressed = api.applyMissionResult(save, result);
  const returned = api.settleCompanionResidenceMission(save, progressed, result, { ownerSaveCreatedAt: owner, missionId, encounterRun });
  assert.equal(returned.accepted, true, returned.message);
  save = { ...progressed, companionResidence: returned.state };
  for (const step of steps) {
    at({ type: "prepare-contact", id, stepId: step.id, choiceId: step.choices.find(choice => choice.accepted).id }, step.personalRoom);
  }
  at({ type: "recruit", id });
  at({ type: "plan-refit", id, host: { kind: "personal", shipId } });
  at({ type: "fund-refit", id }, "launch-airlock");
  at({ type: "complete-refit", id }, "launch-airlock");
  save.homeworld.locationV77 = seed.homeworld.locationV77;
  const parsed = api.parseSaveImport(JSON.stringify(save));
  assert(parsed.save && !parsed.failure, "resident campaign export: " + parsed.failure);
  save = parsed.save;
  assert.deepEqual(api.residentKennelAdmissionsV147(save, shipId), [id]);
  // The original hull needs no sidecar. The carrier fixture writes a canonical
  // one against the final campaign, after the return adds its trophy.
  if (shipId === "classic-predator-spaceship") return { save, progression: null };
  const state = api.createDefaultShipProgression(save);
  const choice = api.selectShip({ ...state, unlockedShipIds: [...new Set([...state.unlockedShipIds, shipId])] }, shipId);
  const keys = new Map([[api.SAVE_STORAGE_KEY, JSON.stringify(save)]]);
  const storage = { getItem: key => keys.get(key) ?? null, setItem: (key, value) => keys.set(key, value) };
  const written = api.writeShipProgressionWithStatus(choice, save, storage);
  assert(written.persisted, "carrier sidecar: " + written.failure);
  const progression = JSON.parse(keys.get(api.SHIP_PROGRESSION_STORAGE_KEY));
  assert(api.validateCanonicalShipProgression(progression, save), "carrier sidecar must match the final receipt");
  assert.equal(api.loadShipProgression(save, storage).selectedShipId, shipId);
  return { save, progression };
}


const harnessPath = "/__hound-proof";
const harnessId = "virtual:hound-proof";
const statusKey = "hound-proof-runtime";
const sourceFile = file => JSON.stringify(join(root, "app/game", file));
const mount = [
  'import React from "react";',
  'import { createRoot } from "react-dom/client";',
  "import HuntCanvas from " + sourceFile("HuntCanvas.tsx") + ";",
  "import { MISSION_BY_ID } from " + sourceFile("data.ts") + ";",
  "import { activeHoundV147 } from " + sourceFile("systems/huntingHoundsV147.ts") + ";",
  'const save = JSON.parse(localStorage.getItem(' + JSON.stringify(campaignKey) + '));',
  'const key = ' + JSON.stringify(statusKey) + ';',
  'const resume = JSON.parse(sessionStorage.getItem(key));',
  'const mission = MISSION_BY_ID["jungle-vey"];',
  'createRoot(document.getElementById("hound-proof")).render(React.createElement(HuntCanvas, {',
  '  mission, encounterRun: save.missionProgress[mission.id].attempts, loadout: save.loadout, inventory: save.inventory,',
  '  difficulty: save.settings.difficultyId, appearance: save.appearance, reducedGore: save.settings.reducedGore,',
  '  screenShake: false, highContrastVision: false, controlBindings: save.settings.controlBindings,',
  '  houndV147: activeHoundV147(save.houndsV147), resumeSnapshot: resume?.snapshot ?? null,',
  '  resumeRetryCheckpoint: resume?.retryCheckpoint ?? null,',
  '  onPersistHunt: payload => sessionStorage.setItem(key, JSON.stringify(payload)),',
  '  onResumeFailure: () => { document.body.dataset.houndProofResume = "failed"; },',
  '  onFinish: () => {}, onAbort: () => {},',
  '}));',
].join("\n");
const plugin = {
  name: "hound-proof-harness",
  resolveId: id => id === harnessId ? "\0" + harnessId : null,
  load: id => id === "\0" + harnessId ? mount : null,
  configureServer(server) {
    server.middlewares.use(async (request, response, next) => {
      if (request.url !== harnessPath) return next();
      try {
        const html = '<!doctype html><html><head><meta name="viewport" content="width=device-width"></head>' +
          '<body><div id="hound-proof"></div><script type="module" src="/@id/' + harnessId + '"></script></body></html>';
        response.setHeader("Content-Type", "text/html; charset=utf-8");
        response.end(await server.transformIndexHtml(harnessPath, html));
      } catch (error) {
        next(error);
      }
    });
  },
};
const report = {
  commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  setup: "Sauvegarde historique avec deux chiens V147, le montant exact d’une adoption et un point de départ praticable à portée du dresseur. HOMEWORLD et sa sauvegarde sont joués dans GameClient. Pour la commande en chasse, un banc monte HuntCanvas avec la campagne enregistrée et conserve son checkpoint natif dans la session navigateur.",
  start, checks: [], errors: [], passed: false,
};
const url = "http://127.0.0.1:4291";
let server, browser, page;

try {
  server = await createServer({ configFile: resolve("desktop/vite.config.ts"), plugins: [plugin],
    server: { host: "127.0.0.1", port: 4291, strictPort: true } });
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox"] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  page = await context.newPage();
  page.setDefaultTimeout(40_000);
  page.on("pageerror", error => report.errors.push(error.message));
  const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), campaignKey);
  const kennel = page.locator('[data-hound-kennel-v147="CITY-28"]');
  const home = page.locator('[data-homeworld-hub][data-homeworld-motion-ready="true"]');
  const screenshot = name => page.screenshot({ path: join(output, name + ".png"), animations: "disabled" });
  async function openKennel() {
    await page.locator("[data-campaign-menu]").waitFor({ timeout: 90_000 });
    const campaign = page.locator('[data-menu-section="campaign"]');
    if (await campaign.isVisible()) await campaign.click();
    await page.locator('[data-menu-action="continue"]').click();
    await home.waitFor({ timeout: 90_000 });
    await home.locator("[data-homeworld-viewport]").focus();
    await page.keyboard.press("KeyE");
    await kennel.waitFor();
  }
  await page.goto(url, { waitUntil: "networkidle" });
  await page.addScriptTag({ content: campaignSetup.outputFiles[0].text });
  await page.evaluate(async ({ key, initial }) => {
    const setup = window.__houndProofCampaign;
    localStorage.setItem(key, JSON.stringify(initial));
    const migration = await setup.migrateLegacyCampaignSlot();
    if (!migration.ok) throw new Error(migration.message);
    const slot = setup.loadCampaignSlots().slots.find(entry => entry.id === migration.slotId);
    const prepared = await setup.saveCampaignCheckpoint(slot.id, { kind: "manual", index: 1, location: "homeworld", expectedRevision: slot.revision });
    if (!prepared.ok) throw new Error(prepared.message);
  }, { key: campaignKey, initial: seed });
  await page.reload();
  await openKennel();
  assert.equal(await kennel.locator('[data-hound-kennel-candidate="' + candidates[2].id + '"]').count(), 0);
  await kennel.locator("[data-hound-kennel-archive] > summary").click();
  assert(await kennel.locator('[data-hound-id="ancien-tombe"][data-condition="dead"]').isVisible());
  assert.equal(await kennel.locator('[data-hound-kennel-candidate="breche"]').count(), 0);
  for (const [id, role] of [[candidates[4].id, "tracker"], [candidates[6].id, "driver"], [candidates[0].id, "guard"]]) {
    await kennel.locator('[data-hound-kennel-candidate="' + id + '"]').click();
    await kennel.locator('[data-hound-kennel-aptitude="' + role + '"]').waitFor();
  }
  report.checks.push("Le prérequis de Brèche et les trois aptitudes apparaissent dans le vrai chenil.");
  await kennel.locator("input").fill("Trace-de-Cendre");
  const portrait = kennel.locator("figure img");
  await portrait.waitFor();
  await portrait.evaluate(image => image.decode());
  await screenshot("01-adoption");
  await kennel.locator('[data-hound-kennel-action="recruit"]').click();
  const adopted = await saved();
  assert.equal(adopted.profile.clanMarks, 0);
  assert.equal(adopted.houndsV147.activeHoundId, candidates[0].id);
  assert.equal(adopted.houndsV147.hounds.find(item => item.id === candidates[0].id).name, "Trace-de-Cendre");
  assert.equal(await kennel.locator('[data-hound-kennel-action="recruit"]').count(), 0);
  await kennel.locator("[data-hound-kennel-candidate]").first().click();
  assert(await kennel.locator('[data-hound-kennel-action="recruit"]').isDisabled());
  await kennel.locator('[data-hound-id="ancien-pisteur"] [data-hound-kennel-action="heal"]').click();
  const cared = await saved();
  assert.equal(cared.profile.clanMarks, 0);
  assert.equal(cared.houndsV147.hounds.find(item => item.id === "ancien-pisteur").condition, "ready");
  await kennel.locator('[data-hound-id="ancien-pisteur"] [data-hound-kennel-action="choose"]').click();
  assert.equal((await saved()).houndsV147.activeHoundId, "ancien-pisteur");
  await kennel.locator('[data-hound-id="' + candidates[0].id + '"] [data-hound-kennel-action="choose"]').click();
  const editor = kennel.locator('[data-hound-id="' + candidates[0].id + '"] [data-animal-appearance-editor]');
  const preview = editor.locator("[data-animal-appearance-preview]");
  const readPreview = () => preview.evaluate(canvas => canvas.toDataURL());
  async function waitForPaint(previous) {
    await page.waitForFunction(({ houndId, original }) => {
      const canvas = document.querySelector('[data-hound-id="' + houndId + '"] [data-animal-appearance-preview]');
      return canvas?.height === 192 && canvas.toDataURL() !== original;
    }, { houndId: candidates[0].id, original: previous });
    return readPreview();
  }
  await editor.getByText("Personnaliser", { exact: true }).click();
  const originalPreview = await waitForPaint(null);
  const paint = { coat: "#735AC0", marking: "bands", harness: "#43CDA2" };
  await editor.getByLabel("Teinter le pelage").check();
  await editor.getByLabel("Couleur du pelage").fill(paint.coat.toLowerCase());
  const coatPreview = await waitForPaint(originalPreview);
  await editor.getByLabel("Motif", { exact: true }).selectOption(paint.marking);
  const markingPreview = await waitForPaint(coatPreview);
  await editor.getByLabel("Teinter le harnais").check();
  await editor.getByLabel("Couleur du harnais").fill(paint.harness.toLowerCase());
  const paintedPreview = await waitForPaint(markingPreview);
  assert.equal((await saved()).houndsV147.hounds.find(item => item.id === candidates[0].id).appearance, undefined);
  await editor.getByRole("button", { name: "Enregistrer l’apparence", exact: true }).click();
  assert.deepEqual((await saved()).houndsV147.hounds.find(item => item.id === candidates[0].id).appearance, paint);
  await page.reload();
  await openKennel();
  assert.equal((await saved()).houndsV147.activeHoundId, candidates[0].id);
  assert.equal((await saved()).profile.clanMarks, 0);
  report.checks.push("Adoption au vrai chenil, débit exact, solde insuffisant, registre des morts, soins gratuits et reprise du chien choisi.");
  await editor.getByText("Personnaliser", { exact: true }).click();
  assert.equal(await waitForPaint(null), paintedPreview);
  assert.deepEqual((await saved()).houndsV147.hounds.find(item => item.id === candidates[0].id).appearance, paint);
  assert.equal((await saved()).houndsV147.hounds.find(item => item.id === "ancien-pisteur").appearance, undefined);
  await screenshot("02-chenil-repris");

  // Record the actual small canvases drawn by the hunt harness. No hook in the
  // production renderer is needed to tie the portrait to the in-world actor.
  await page.addInitScript(() => {
    const seen = new WeakSet();
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    window.__houndProofSprites = [];
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...coordinates) {
      if (image instanceof HTMLCanvasElement && image.height === 192 && image.width < 768 && !seen.has(image)) {
        seen.add(image);
        window.__houndProofSprites.push(image.toDataURL());
      }
      return draw.call(this, image, ...coordinates);
    };
  });
  await page.goto(url + harnessPath);
  const briefing = page.getByRole("button", { name: "Commencer la chasse", exact: true });
  await briefing.click();
  const commands = page.locator("[data-hound-current-order]");
  await commands.waitFor();
  await page.waitForFunction(expected => window.__houndProofSprites.includes(expected), paintedPreview);
  assert.equal(await commands.getAttribute("data-hound-orders-completed"), "0");
  assert(await commands.locator('[data-hound-field-order="track"]').isDisabled());
  const signature = commands.locator('[data-hound-field-order="signature"]');
  assert(await signature.isDisabled());
  assert.match(await signature.innerText(), /Charge courte/);
  await commands.locator('[data-hound-field-order="recall"]').click();
  await page.locator('[data-hound-current-order="recall"][data-hound-orders-completed="1"]').waitFor();
  await screenshot("03-rappel");
  await page.getByRole("button", { name: "Mettre en pause, consulter la carte et le sac", exact: true }).click();
  const checkpoint = await page.evaluate(key => JSON.parse(sessionStorage.getItem(key)), statusKey);
  const field = checkpoint.snapshot.checkpoint.houndFieldV147;
  assert.equal(field.ordersCompleted, 1);
  assert.equal(field.houndId, candidates[0].id);
  assert.equal(field.version, 2);
  assert.equal(field.aptitude, "guard");
  assert.equal(field.maxHealth, 78);
  await page.reload();
  const resume = page.getByRole("dialog", { name: "Chasse en pause · Carte et sac" })
    .getByRole("button", { name: "Reprendre", exact: true });
  await resume.or(commands).first().waitFor();
  if (await resume.isVisible()) await resume.click();
  await page.locator('[data-hound-current-order="recall"][data-hound-orders-completed="1"]').waitFor();
  assert.equal(await page.locator('[data-hound-proof-resume="failed"]').count(), 0);
  assert.match(await signature.innerText(), /Charge courte/);
  await page.waitForFunction(expected => window.__houndProofSprites.includes(expected), paintedPreview);
  report.checks.push("Les trois couches modifient l’aperçu, la sauvegarde reprend le même chien et HuntCanvas dessine exactement le même sprite après insertion et après reprise.");
  report.checks.push("Le chien adopté rejoint HuntCanvas. Le bouton de rappel exécute l’ordre, le pistage attend le lien requis et le rappel revient après rechargement du checkpoint.");

  for (const [id, name, shipId, role, order] of [
    ["silex", "Silex", "classic-predator-spaceship", "guard", "Charge courte"],
    ["rhazor", "Rhazor", "lost-tribe-spaceship", "driver", "Rabattage serré"],
  ]) {
    const { save: initial, progression } = preparedResident(id, shipId);
    const residentContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
    const residentPage = await residentContext.newPage();
    residentPage.setDefaultTimeout(40_000);
    residentPage.on("pageerror", error => report.errors.push(error.message));
    const residentKennel = residentPage.locator('[data-hound-kennel-v147="CITY-28"]');
    const expected = residentKennel.locator('[data-hound-kennel-candidate="' + id + '"]');
    const disk = () => residentPage.evaluate(key => JSON.parse(localStorage.getItem(key)), campaignKey);
    const open = async () => {
      await residentPage.locator("[data-campaign-menu]").waitFor({ timeout: 90_000 });
      const campaign = residentPage.locator('[data-menu-section="campaign"]');
      if (await campaign.isVisible()) await campaign.click();
      await residentPage.locator('[data-menu-action="continue"]').click();
      const world = residentPage.locator('[data-homeworld-hub][data-homeworld-motion-ready="true"]');
      await world.waitFor({ timeout: 90_000 });
      await world.locator("[data-homeworld-viewport]").focus();
      await residentPage.keyboard.press("KeyE");
      await residentKennel.waitFor();
    };
    try {
      await residentPage.goto(url, { waitUntil: "networkidle" });
      await residentPage.addScriptTag({ content: campaignSetup.outputFiles[0].text });
      await residentPage.evaluate(async ({ key, initial, progression, shipKey }) => {
        const setup = window.__houndProofCampaign;
        localStorage.setItem(key, JSON.stringify(initial));
        if (progression) localStorage.setItem(shipKey, JSON.stringify(progression));
        const migration = await setup.migrateLegacyCampaignSlot();
        if (!migration.ok) throw new Error(migration.message);
        const slot = setup.loadCampaignSlots().slots.find(entry => entry.id === migration.slotId);
        const checkpoint = await setup.saveCampaignCheckpoint(slot.id, { kind: "manual", index: 1, location: "homeworld", expectedRevision: slot.revision });
        if (!checkpoint.ok) throw new Error(checkpoint.message);
      }, { key: campaignKey, initial, progression, shipKey: api.SHIP_PROGRESSION_STORAGE_KEY });
      await residentPage.reload();
      await open();
      await expected.click();
      await residentKennel.locator('[data-hound-kennel-aptitude="' + role + '"]').waitFor();
      const residentPortrait = residentKennel.locator("figure img");
      assert.equal(await residentPortrait.getAttribute("src"), "/game/companions/actors-v1/" + id + ".png");
      await residentPortrait.evaluate(image => image.decode());
      assert.equal(await residentKennel.locator("input").count(), 0);
      await residentPage.screenshot({ path: join(output, "04-portrait-" + id + ".png"), animations: "disabled" });
      await residentKennel.locator('[data-hound-kennel-action="recruit"]').click();
      const houndId = "resident-" + id;
      await residentKennel.locator('[data-hound-id="' + houndId + '"][data-chosen="true"]').waitFor();
      assert.equal((await disk()).profile.clanMarks, initial.profile.clanMarks);
      await residentPage.reload();
      await open();
      assert.equal(await expected.count(), 0);
      const saved = await disk();
      assert.equal(saved.houndsV147.activeHoundId, houndId);
      assert.equal(saved.houndsV147.hounds.find(hound => hound.id === houndId).name, name);
      await residentPage.goto(url + harnessPath);
      await residentPage.getByRole("button", { name: "Commencer la chasse", exact: true }).click();
      const animal = residentPage.locator("[data-hound-current-order]");
      await animal.waitFor();
      assert.match(await animal.locator('[data-hound-field-order="signature"]').innerText(), new RegExp(order));
      await animal.locator('[data-hound-field-order="recall"]').click();
      await residentPage.locator('[data-hound-current-order="recall"][data-hound-orders-completed="1"]').waitFor();
      await residentPage.getByRole("button", { name: "Mettre en pause, consulter la carte et le sac", exact: true }).click();
      const residentCheckpoint = await residentPage.evaluate(key => JSON.parse(sessionStorage.getItem(key)), statusKey);
      assert.equal(residentCheckpoint.snapshot.checkpoint.houndFieldV147.houndId, houndId);
      report.checks.push(name + " : accord et habitat préparés par les règles, inscription sans second débit au vrai chenil, portrait original décodé, chien repris et rappel exécuté dans HuntCanvas.");
    } catch (error) {
      report.residentScreen = (await residentPage.locator("body").innerText().catch(() => "")).slice(0, 2400);
      await residentPage.screenshot({ path: join(output, "failure-" + id + ".png") }).catch(() => {});
      throw error;
    } finally {
      await residentContext.close();
    }
  }
  assert.deepEqual(report.errors, []);
  report.passed = true;
} finally {
  if (!report.passed && page) {
    report.screen = (await page.locator("body").innerText().catch(() => "")).slice(0, 2400);
    await page.screenshot({ path: join(output, "failure.png") }).catch(() => {});
  }
  await writeFile(join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close();
  await server?.close();
  console.log("HOUND_KENNEL_QA", JSON.stringify(report));
}
