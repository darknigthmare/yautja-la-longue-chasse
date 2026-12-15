/** Real production /dev journeys for isolated clan war and orbital signals.
 * Only the one setup document is fulfilled. Scenes, assets, controls, reducers,
 * timers and storage methods keep their production implementations. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const origin = new URL(process.env.BIBLE_DEV_QA_URL || "http://127.0.0.1:4196/dev");
assert.equal(origin.pathname.replace(/\/$/, ""), "/dev");
assert(["localhost", "127.0.0.1"].includes(origin.hostname));
origin.search = ""; origin.hash = "";
const output = path.resolve(root, process.env.BIBLE_DEV_QA_OUTPUT || "outputs/qa-bible-dev-20261203");
await fs.mkdir(output, { recursive: true });
const git = args => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }).trim();
const digest = value => createHash("sha256").update(value).digest("hex");
const sourceCommit = git(["rev-parse", "HEAD"]);
if (process.env.BIBLE_DEV_SOURCE_COMMIT) assert.equal(sourceCommit, process.env.BIBLE_DEV_SOURCE_COMMIT);
const sourceAppTree = git(["rev-parse", "HEAD:app"]);
const sourceFiles = [...(await fs.readdir(path.join(root, "app/dev"))).filter(file => /\.(tsx?|css)$/.test(file)).map(file => "app/dev/" + file),
  "app/game/ClanWarOperationsV115.tsx", "app/game/GalaxyMapPanel.tsx",
  "app/game/systems/orbitalSignalsV175.ts", "app/game/systems/spaceRoutesV159.ts",
  "app/game/ShipBoardingV1.tsx", "app/game/HuntCanvas.tsx", "app/game/ShipBoardingNativeHudV13.tsx",
  "app/game/HomeworldOpenWorldV225.tsx", "app/game/OriginCompanionsPanelO6M27.tsx",
  "app/game/systems/shipBoardingV1.ts", "app/game/systems/shipBoardingLayoutV14.ts",
  "app/game/systems/originCompanionsO6M27.ts", "app/game/systems/homeworldOpenWorldV225.ts",
  "app/game/HunterOfficialPartArtPreviewV215.tsx", "app/game/HunterOfficialPartArtPreviewV215.module.css",
  "app/game/hunterOfficialPartArtV215.ts", "app/game/data/hunterOfficialPartArtV215.json",
  "scripts/qa-bible-dev-20261203.mjs"].sort();
const snapshot = async () => Object.fromEntries(await Promise.all(sourceFiles.map(async file => [file, digest(await fs.readFile(path.join(root, file)))])));
const sourceBefore = await snapshot();
const buildIdBefore = (await fs.readFile(path.join(root, ".next/BUILD_ID"), "utf8")).trim();
const bundle = await build({ stdin: { contents: [
  "export { defaultSave, SAVE_STORAGE_KEY } from './app/game/save';",
  "export { migrateLegacyCampaignSlot } from './app/game/systems/campaignSlots';",
  "export { orbitalSignalsInV175 } from './app/game/systems/orbitalSignalsV175';",
].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, platform: "browser", format: "iife", globalName: "__bibleDevQaSetup", write: false, logLevel: "silent" });
const domain = await build({ stdin: { contents: "export { orbitalSignalsInV175 } from './app/game/systems/orbitalSignalsV175'; export { lifePoiPositionV227 } from './app/game/systems/homeworldOpenWorldV225'; export { HUNTER_OFFICIAL_PART_ART_STUDIES_V215 } from './app/game/hunterOfficialPartArtV215';", resolveDir: root, loader: "ts" },
  bundle: true, platform: "node", format: "esm", write: false, logLevel: "silent" });
const { orbitalSignalsInV175, lifePoiPositionV227, HUNTER_OFFICIAL_PART_ART_STUDIES_V215 } = await import("data:text/javascript;base64," + Buffer.from(domain.outputFiles[0].contents).toString("base64"));
const report = { schema: "yautja.bible-dev-browser.v1", sourceCommit, sourceAppTree, status: "RUNNING",
  scope: "Twenty-one independent seeded browser contexts (seven named journeys in each of three viewports) preserve every failed assertion, network error and attempted write; no dirty context is reset, and any failure keeps the overall result FAIL. Actual compiled Next /dev in three browser viewports: native four-mode war, orbital flight/journal, live 2D boarding on attack and defence with controlled withdrawal and defeat, partial/successful O6-M27 choices and native V225 vehicle/foot travel to a V227 Cartographers living place, plus five generated Ahab studies with measured native crops, zoom focus and unchanged campaign storage. These visual studies remain unequippable and not canonically/human validated. Prerequisites are explicit disposable admissions; every runtime action is actual keyboard/touch and no outcome is injected. No full campaign/HuntCanvas victory, remote multiplayer, physical device or human art/canon approval.",
  checks: [], captures: [], errors: [], httpErrors: [], requestFailures: [], navigationCancellations: [],
  storageOperations: [], databaseOpens: [], referenceStudyChecks: [], servedScripts: [], servedAssets: [], layouts: [], contexts: [], focusObservations: [], sourceBefore, buildIdBefore,
  physicalController: false, physicalTouchDevice: false, nativeFullVictory: false, humanArtValidated: false, canonCertified: false };
let browser, server, lastPage, currentCase = "setup", currentContextId = null, usingTouch = false;
const pageContexts = new WeakMap();
async function activate(locator) { if (usingTouch) await locator.tap(); else await locator.click(); }
const pending = [], scripts = new Map(), assets = new Map();
const record = (name, detail = {}) => { report.checks.push({ name, status: "PASS", contextId: currentContextId, detail }); console.log("BIBLE_DEV_PASS", name); };
async function startServer() {
  if (process.env.BIBLE_DEV_EXTERNAL_SERVER === "1") return;
  const log = await fs.open(path.join(output, "next.log"), "w");
  try { server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", origin.hostname, "--port", origin.port || "4196"],
    { cwd: root, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", log.fd, log.fd] }); }
  finally { await log.close(); }
  for (let count = 0; count < 180; count++) {
    if (server.exitCode !== null) throw new Error("Next stopped before /dev readiness.");
    try { if ((await fetch(origin, { signal: AbortSignal.timeout(3000) })).status === 200) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error("Next did not serve /dev.");
}
async function storage(page) {
  return page.evaluate(() => {
    const read = area => Object.fromEntries(Object.keys(area).sort().map(key => [key, area.getItem(key)]));
    return { local: read(localStorage), session: read(sessionStorage) };
  });
}
async function unchanged(page, before, label) {
  assert.deepEqual(await storage(page), before, label + ": storage bytes changed");
  const contextId = pageContexts.get(page);
  assert(contextId, "A storage witness must belong to its own disposable context");
  assert.deepEqual(report.storageOperations.filter(item => item.contextId === contextId), [], label + ": persistent storage mutation attempted");
  assert.deepEqual(report.databaseOpens.filter(item => item.contextId === contextId), [], label + ": persistent IndexedDB opened");
}
async function observe(context, label, contextId) {
  await context.exposeBinding("__bibleDevStorageObserved", (_source, event) => {
    const entry = { viewport: label, contextId, case: currentCase, ...event };
    (event.operation === "indexedDB.open" ? report.databaseOpens : report.storageOperations).push(entry);
  });
  await context.addInitScript(() => {
    const active = () => location.pathname.replace(/\/$/, "") === "/dev";
    for (const operation of ["setItem", "removeItem", "clear"]) {
      const original = Storage.prototype[operation];
      Storage.prototype[operation] = function (...args) {
        if (active()) void window.__bibleDevStorageObserved({ operation, area: this === localStorage ? "local" : "session", key: operation === "clear" ? null : String(args[0]) });
        return Reflect.apply(original, this, args);
      };
    }
    const original = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (...args) {
      if (active()) void window.__bibleDevStorageObserved({ operation: "indexedDB.open", key: String(args[0]) });
      return Reflect.apply(original, this, args);
    };
  });
  context.on("page", page => {
    pageContexts.set(page, contextId);
    page.setDefaultTimeout(30000);
    page.on("pageerror", error => report.errors.push({ viewport: label, contextId, case: currentCase, message: error.message }));
    page.on("requestfailed", request => {
      if (!request.url().startsWith(origin.origin)) return;
      const item = { viewport: label, contextId, case: currentCase, url: request.url(), failure: request.failure()?.errorText };
      (item.failure === "net::ERR_ABORTED" ? report.navigationCancellations : report.requestFailures).push(item);
    });
    page.on("response", response => {
      const url = new URL(response.url());
      if (url.origin !== origin.origin || !(/^\/(?:game\/|_next\/|dev(?:\/|$))/.test(url.pathname))) return;
      const item = { viewport: label, contextId, case: currentCase, path: url.pathname, status: response.status() };
      if (response.status() >= 400) report.httpErrors.push(item);
      if (response.status() !== 200 || !["script", "image"].includes(response.request().resourceType())) return;
      if (url.pathname.startsWith("/_next/static/") && response.request().resourceType() === "script") pending.push((async () => {
        const bytes = await response.body(), file = path.join(root, ".next", decodeURIComponent(url.pathname.slice("/_next/".length)));
        const expected = await fs.readFile(file);
        assert.equal(digest(bytes), digest(expected), url.pathname + ": served script differs from compiled file");
        scripts.set(url.pathname, { path: url.pathname, bytes: bytes.length, sha256: digest(bytes) });
      })().catch(error => report.errors.push({ viewport: label, contextId, case: currentCase, message: error.message })));
      if (url.pathname.startsWith("/game/") && response.request().resourceType() === "image") pending.push((async () => {
        const type = response.headers()["content-type"] || "";
        assert(type.startsWith("image/"), url.pathname + ": image served with " + type);
        const file = path.join(root, "public", decodeURIComponent(url.pathname).slice(1)), bytes = await response.body();
        const expected = await fs.readFile(file);
        assert.equal(digest(bytes), digest(expected), url.pathname + ": served artwork differs from mounted source");
        assets.set(url.pathname, { path: "public" + url.pathname, bytes: bytes.length, sha256: digest(bytes), contentType: type });
      })().catch(error => report.errors.push({ viewport: label, contextId, case: currentCase, message: error.message })));
    });
  });
}
async function seed(page, context) {
  const url = new URL("/__bible-dev-setup", origin).href;
  await context.route(url, route => route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>Disposable QA setup</title>" }));
  await page.goto(url);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const result = await page.evaluate(async () => {
    const api = window.__bibleDevQaSetup, save = api.defaultSave("2026-12-03T00:00:00.000Z");
    save.profile.hunterName = "Campagne QA à conserver"; save.profile.playTimeSeconds = 987;
    save.settings.masterVolume = 0;
    const raw = JSON.stringify(save);
    localStorage.setItem(api.SAVE_STORAGE_KEY, raw); localStorage.setItem(api.SAVE_STORAGE_KEY + ".backup", raw);
    const migrated = await api.migrateLegacyCampaignSlot();
    localStorage.setItem("qa.bible-dev.unrelated", "à conserver");
    sessionStorage.setItem("qa.bible-dev.session", "onglet existant");
    return { ok: migrated.ok, message: migrated.message, slot: migrated.slotId };
  });
  assert.equal(result.ok, true, result.message); assert.equal(result.slot, 1);
  await context.unroute(url);
  return storage(page);
}
async function layout(page, label, modal = null) {
  const sample = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
  assert(sample.document <= sample.viewport + 1 && sample.body <= sample.viewport + 1, label + ": horizontal overflow " + JSON.stringify(sample));
  if (modal) {
    const box = await modal.boundingBox(), viewport = page.viewportSize();
    assert(box && box.x >= -1 && box.x + box.width <= viewport.width + 1 && box.y >= -1 && box.y + box.height <= viewport.height + 1, label + ": clipped dialog " + JSON.stringify(box));
    sample.modal = box;
  }
  report.layouts.push({ label, ...sample });
}
async function capture(page, label) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const bytes = await page.screenshot({ fullPage: false, animations: "disabled" });
  await fs.writeFile(path.join(output, label + ".png"), bytes);
  report.captures.push({ file: label + ".png", bytes: bytes.length, sha256: digest(bytes), viewport: page.viewportSize() });
}
async function open(page, id) {
  const url = new URL(origin); url.searchParams.set("lieu", id);
  await Promise.all(pending);
  await page.goto(url.href, { waitUntil: "domcontentloaded" });
  await page.bringToFront();
  await page.locator('[data-dev-session="' + id + '"][data-dev-interactive="true"]').waitFor({ timeout: 90000 });
}
async function reset(page) {
  await page.locator("[data-dev-reset]").click();
  await page.locator('[data-dev-session][data-dev-interactive="true"]').waitFor();
}
async function modalServices(page, ops, label) {
  for (const command of ["recruitment", "medical", "reports", "archive", "outer"]) {
    await activate(ops.locator('[data-war-command="' + command + '"]'));
    const modal = page.locator("dialog[data-command-overlay][open]"); await modal.waitFor();
    await layout(page, label + "-" + command, modal);
    await page.keyboard.press("Escape"); await modal.waitFor({ state: "hidden" });
    await page.waitForFunction(name => document.querySelector('[data-war-command="' + name + '"]') === document.activeElement, command);
  }
  record(label + ": five native service dossiers open, fit and restore focus");
}
async function launchWar(page, ops, mode, native = false) {
  await activate(ops.locator('[data-war-mode-card="' + mode + '"]'));
  const dialog = page.getByRole("dialog", { name: "Préparer un mandat", exact: true }); await dialog.waitFor();
  if (native) {
    await dialog.locator('[data-war-briefing-step-button="mode"]').click();
    const choice = dialog.locator('[data-war-hero-choice="native"]'); assert.equal(await choice.isEnabled(), true); await choice.check();
  }
  await dialog.locator('[data-war-briefing-step-button="target"]').click();
  if (!native) await dialog.getByRole("combobox", { name: "Territoire de la Bible V6", exact: true }).selectOption("W3-K02");
  await dialog.locator('[data-war-briefing-step-button="teams"]').click();
  const choices = dialog.locator('[data-war-briefing-panel="teams"] input[type="checkbox"]');
  for (const choice of await choices.all()) if (await choice.isChecked()) await choice.uncheck();
  const available = [];
  for (const choice of await choices.all()) if (await choice.isEnabled()) available.push(choice);
  assert(available.length > 0); await available[0].check();
  const launch = dialog.getByRole("button", { name: /^Lancer :/ }); assert.equal(await launch.isEnabled(), true); await activate(launch);
  await dialog.waitFor({ state: "hidden" });
}
async function combatFreeze(page, ops, mode, label) {
  const battle = ops.locator('[aria-label="Mission jouable active"][data-mode="' + mode + '"]'); await battle.waitFor();
  await ops.locator('[data-war-command="medical"]').click();
  const modal = page.getByRole("dialog", { name: "Triage du clan", exact: true }); await modal.waitFor();
  const tick = async () => (await battle.getByRole("heading", { level: 4 }).locator("..").locator("span").first().innerText());
  const before = await tick(); await page.waitForTimeout(1250); assert.equal(await tick(), before, "Native combat tick advanced during its service modal");
  await layout(page, label + "-combat-pause", modal); await page.keyboard.press("Escape"); await modal.waitFor({ state: "hidden" });
  record(label + ": " + mode + " stays on the same tick during its medical dossier", { tick: before });
}
async function warJourney(page, before, label) {
  // Exercise an actual catalogue launch so F8 has a real invoking control to restore.
  const catalogueUrl = new URL(origin); catalogueUrl.search = ""; catalogueUrl.hash = "";
  await page.goto(catalogueUrl.href, { waitUntil: "domcontentloaded" });
  await page.locator("[data-dev-catalogue]").waitFor();
  await page.getByRole("searchbox", { name: "Rechercher un lieu ou un essai", exact: true }).fill("dev-war-operations");
  const launch = page.locator('[data-dev-launch="dev-war-operations"]');
  await launch.waitFor(); await activate(launch);
  await page.locator('[data-dev-session="dev-war-operations"][data-dev-interactive="true"]').waitFor({ timeout: 90000 });
  const ops = page.getByTestId("clan-operations-v115"); await ops.waitFor();
  assert.equal(await page.locator("[data-dev-war-operations]").count(), 1);
  assert.equal(await ops.getAttribute("data-war-campaign-write"), "none");
  assert.equal(await ops.locator("[data-war-mode-card]").count(), 4);
  await modalServices(page, ops, label);
  for (const mode of ["assault", "rts", "outer", "stealth"]) {
    currentCase = label + "-" + mode;
    if (mode !== "assault") { await reset(page); await ops.locator("[data-war-mode-card]").first().waitFor(); }
    await launchWar(page, ops, mode, mode === "stealth");
    if (mode === "assault" || mode === "rts") await combatFreeze(page, ops, mode, label);
    if (mode === "outer") {
      const dock = ops.locator("[data-war-outer-dock]"); await dock.waitFor();
      assert.equal(await ops.locator("[data-war-outer-progress]").count(), 1);
      await ops.locator('[data-war-command="outer"]').click();
      const dossier = page.getByRole("dialog", { name: "Transmissions des détachements", exact: true }); await dossier.waitFor();
      await dossier.locator("[data-war-outer-active-dossier]").waitFor();
      await layout(page, label + "-outer-dossier", dossier);
      await capture(page, label + "-war-outer"); await page.keyboard.press("Escape"); await dossier.waitFor({ state: "hidden" });
    }
    if (mode === "stealth") {
      const native = page.locator("[data-war-native-hunt-v116]"); await native.waitFor({ timeout: 90000 });
      // HuntCanvas portals its opening dialog to document.body, outside this native host.
      const opening = page.locator("[data-mission-opening-v78]");
      const start = opening.getByRole("button", { name: "Commencer la chasse", exact: true }); await start.waitFor({ timeout: 90000 }); await activate(start);
      await opening.waitFor({ state: "hidden" });
      const screen = native.locator(".hunt-screen"); await screen.waitFor(); await screen.focus();
      const beforeX = Number(await screen.getAttribute("data-hunt-native-x"));
      await page.keyboard.down("ArrowRight");
      try { await page.waitForFunction(x => Number(document.querySelector("[data-war-native-hunt-v116] .hunt-screen")?.getAttribute("data-hunt-native-x")) > x, beforeX); }
      finally { await page.keyboard.up("ArrowRight"); }
      await capture(page, label + "-war-native");
      record(label + ": native raid starts with its actual imported hunter and moves in HuntCanvas");
    }
    await unchanged(page, before, currentCase); await layout(page, currentCase);
    record(label + ": " + mode + " launches through its actual mandate");
  }
  await reset(page); await ops.locator("[data-war-mode-card]").first().waitFor();
  assert.equal(await ops.getAttribute("data-war-operation-active"), "false");
  assert.equal(await ops.locator("[data-war-outer-progress]").count(), 0);
  await unchanged(page, before, label + "-war-reset");
  await page.keyboard.press("F8"); await page.locator("[data-dev-catalogue]").waitFor();
  await page.waitForFunction(() => document.querySelector('[data-dev-launch="dev-war-operations"]') === document.activeElement);
  record(label + ": reset discards the in-memory operation and F8 restores catalogue focus");
}
async function orbitalJourney(page, before, context, label) {
  currentCase = label + "-orbital";
  await open(page, "dev-orbital-signals");
  const scene = page.locator("[data-dev-orbital-signals]"), select = page.locator("[data-dev-orbital-system-select]");
  await scene.waitFor(); assert.equal(await select.locator("option").count(), 12);
  const ids = await select.locator("option").evaluateAll(options => options.map(option => option.value));
  for (const id of ids) {
    await select.selectOption(id); await scene.and(page.locator('[data-dev-orbital-system="' + id + '"]')).waitFor();
    await scene.locator('[data-galaxy-v10-level="system"]').waitFor();
    assert.equal(await scene.locator("[data-orbital-receipt]").count(), orbitalSignalsInV175(id).length);
  }
  await select.selectOption("system-oseris");
  const stage = scene.locator('[data-galaxy-v10-level="system"]'); await stage.waitFor();
  const signal = orbitalSignalsInV175("system-oseris")[0], receipt = scene.locator('[data-orbital-receipt="' + signal.id + '"]');
  for (let index = 0; index < signal.steps.length; index++) {
    const action = receipt.locator('[data-orbital-order="' + signal.steps[index].order + '"]');
    assert.equal(await action.isDisabled(), true, "Orbital gesture must require actual flight into range");
    await activate(receipt.locator("[data-orbital-course]"));
    await page.waitForFunction(({ id, order }) => document.querySelector('[data-orbital-receipt="' + id + '"] [data-orbital-order="' + order + '"]')?.disabled === false,
      { id: signal.id, order: signal.steps[index].order });
    await activate(action);
    await receipt.and(page.locator('[data-orbital-progress="' + (index + 1) + '"]')).waitFor();
    if (index === 0) {
      await select.selectOption("system-nivalis"); await select.selectOption("system-oseris");
      await receipt.and(page.locator('[data-orbital-progress="1"]')).waitFor();
      record(label + ": partial orbital observation survives a system switch before the second real gesture");
    }
  }
  await receipt.getByText(signal.report, { exact: true }).waitFor();
  await capture(page, label + "-orbital-report");
  await select.selectOption("system-nivalis"); await select.selectOption("system-oseris");
  await receipt.and(page.locator('[data-orbital-progress="3"]')).waitFor();
  record(label + ": twelve real systems and an earned three-step report survive an in-memory system switch", { signal: signal.id });
  const next = orbitalSignalsInV175("system-oseris")[1];
  await activate(scene.locator('[data-orbital-receipt="' + next.id + '"] [data-orbital-course]'));
  const resume = await hostBlur(page, context, '[data-suspended="true"]');
  assert.equal(await select.isDisabled(), true, "System selection must be disabled while the host is suspended");
  for (const control of await scene.locator("[data-orbital-course], [data-orbital-order]").all()) assert.equal(await control.isDisabled(), true);
  await page.waitForTimeout(150);
  const flight = scene.locator("[data-flight-mode]");
  const position = async () => flight.evaluate(node => ({ x: node.getAttribute("data-flight-x"), y: node.getAttribute("data-flight-y"), mode: node.getAttribute("data-flight-mode") }));
  const paused = await position(); await page.waitForTimeout(400); assert.deepEqual(await position(), paused);
  await resume(); await scene.locator('[data-suspended="false"]').waitFor();
  await receipt.and(page.locator('[data-orbital-progress="3"]')).waitFor();
  record(label + ": genuine focus loss suspends the same flight without losing its memory journal", paused);
  await reset(page); await scene.waitFor();
  assert.equal(await scene.getAttribute("data-dev-orbital-system"), "system-oseris");
  await scene.locator('[data-galaxy-v10-level="system"]').waitFor();
  for (const entry of await scene.locator("[data-orbital-receipt]").all()) assert.equal(await entry.getAttribute("data-orbital-progress"), "0");
  await layout(page, label + "-orbital"); await unchanged(page, before, label + "-orbital-reset");
  await page.reload(); await scene.waitFor();
  for (const entry of await scene.locator("[data-orbital-receipt]").all()) assert.equal(await entry.getAttribute("data-orbital-progress"), "0");
  await unchanged(page, before, label + "-orbital-reload");
  await page.keyboard.press("F8"); await page.locator("[data-dev-catalogue]").waitFor();
  record(label + ": reset and reload produce a fresh orbital ledger while campaign storage stays byte-identical");
}


async function focusObservation(page, phase) {
  const sample = await page.evaluate(() => ({
    visible: document.visibilityState, focused: document.hasFocus(), activeTag: document.activeElement?.tagName ?? null,
    interactive: document.querySelector("[data-dev-session]")?.getAttribute("data-dev-interactive") ?? null,
  }));
  report.focusObservations.push({ contextId: pageContexts.get(page), case: currentCase, phase, ...sample });
  return sample;
}
async function hostBlur(page, context, pausedSelector) {
  // Playwright 1.63 enables focused-page emulation on every target. Remove
  // that override only; focus changes below still come from real tab activation.
  // Never replace document.hasFocus/visibilityState or dispatch game events.
  const ownerSession = await context.newCDPSession(page);
  await ownerSession.send("Emulation.setFocusEmulationEnabled", { enabled: false });
  await page.bringToFront();
  await focusObservation(page, "owner-before-switch");
  await page.waitForFunction(() => document.visibilityState === "visible" && document.hasFocus(), null, { polling: 25 });
  const other = await context.newPage(); await other.goto("about:blank");
  const otherSession = await context.newCDPSession(other);
  await otherSession.send("Emulation.setFocusEmulationEnabled", { enabled: false });
  await other.bringToFront();
  await focusObservation(other, "other-after-switch");
  await focusObservation(page, "owner-after-switch");
  await other.waitForFunction(() => document.visibilityState === "visible" && document.hasFocus(), null, { polling: 25 });
  await page.waitForFunction(() => document.visibilityState !== "visible" || !document.hasFocus(), null, { polling: 25 });
  await page.waitForFunction(() => document.querySelector("[data-dev-session]")?.getAttribute("data-dev-interactive") === "false", null, { polling: 25 });
  await page.waitForFunction(selector => document.querySelector(selector) !== null, pausedSelector, { polling: 25 });
  await focusObservation(page, "owner-native-suspension");
  return async () => {
    await page.bringToFront();
    await page.waitForFunction(() => document.visibilityState === "visible" && document.hasFocus(), null, { polling: 25 });
    await page.waitForFunction(() => document.querySelector("[data-dev-session]")?.getAttribute("data-dev-interactive") === "true", null, { polling: 25 });
    await focusObservation(page, "owner-native-resume");
    await ownerSession.detach(); await otherSession.detach(); await other.close();
  };
}
async function boardingJourney(page, before, context, label) {
  currentCase = label + "-boarding-realtime";
  await open(page, "dev-space-boarding");
  const wrapper = page.locator("[data-dev-space-boarding]"), select = wrapper.locator("[data-dev-boarding-kind]");
  const field = wrapper.locator("[data-hunt-native-x]");
  const canvas = field.locator("canvas.hunt-canvas");
  const position = () => field.evaluate(node => ({
    x: Number(node.dataset.huntNativeX), elapsed: Number(node.dataset.huntNativeElapsed),
  }));
  async function held(key, wait, target = canvas) {
    await target.focus();
    await page.keyboard.down(key);
    try { await wait(); } finally { await page.keyboard.up(key); }
  }
  await wrapper.waitFor();
  assert.equal(await select.locator("option").count(), 2);
  for (const kind of ["attack", "defence"]) {
    await select.selectOption(kind);
    await activate(wrapper.locator("[data-dev-boarding-open]"));
    const briefing = wrapper.locator('[data-ship-boarding-v1="briefing"][data-direction="' + kind + '"]');
    await briefing.waitFor();
    await activate(briefing.locator("[data-boarding-interior-v5] summary"));
    if (kind === "attack") {
      await briefing.locator('[data-interior-room="cargo"]').first().waitFor();
      await activate(briefing.locator('[data-boarding-approach="stealth"]'));
    } else {
      await briefing.locator('[data-interior-room="crew"]').first().waitFor();
      assert.equal(await briefing.locator("[data-boarding-approach]").count(), 0);
    }
    await layout(page, currentCase + "-" + kind + "-briefing");
    await activate(briefing.locator("[data-ship-boarding-start]"));
    const hunt = wrapper.locator('[data-ship-boarding-v1="hunt"][data-direction="' + kind + '"]');
    await hunt.waitFor();
    assert.equal(await hunt.getAttribute("data-approach"), kind === "attack" ? "stealth" : "assault");
    const begin = page.locator("[data-mission-opening-v78]").getByRole("button", { name: "Commencer la chasse" });
    await begin.waitFor({ timeout: 90000 });
    const start = await position();
    assert(start.x > 0, "The briefing must have mounted the real hunter");
    await activate(begin);
    await canvas.waitFor();
    assert.equal(await field.getAttribute("data-hunt-first-person-v1"), "classic");
    await canvas.scrollIntoViewIfNeeded();
    await capture(page, label + "-boarding-" + kind + "-hunt");
    await held("ArrowRight", () => page.waitForFunction(x =>
      Number(document.querySelector("[data-hunt-native-x]")?.dataset.huntNativeX) > x + 120, start.x));
    const resume = await hostBlur(page, context, '[data-hunt-host-paused="true"]');
    const frozen = await position();
    assert(frozen.x > start.x + 120 && frozen.elapsed > start.elapsed);
    await page.waitForTimeout(300);
    assert.deepEqual(await position(), frozen);
    await resume();
    const pause = page.locator('[role="dialog"][aria-labelledby="hunt-pause-title"]');
    await pause.waitFor();
    assert.deepEqual(await position(), frozen, "The hunter stays paused until explicit resume");
    await activate(pause.getByRole("button", { name: "Reprendre", exact: true }));
    await held("ArrowLeft", () => page.waitForFunction(x =>
      Number(document.querySelector("[data-hunt-native-x]")?.dataset.huntNativeX) < x + 45, start.x));
    await page.keyboard.press("Escape");
    await pause.waitFor();
    assert((await position()).elapsed > frozen.elapsed, "Real time advances after resume");
    await activate(pause.getByRole("button", { name: /Décrocher et regagner le sas/ }));
    if (kind === "attack") {
      await activate(wrapper.getByRole("button", { name: "Retraite physique vers le sas" }));
      const hud = wrapper.locator("[data-boarding-native-hud-v13]");
      await hud.waitFor();
      await activate(hud.locator("summary"));
      await activate(hud.getByRole("button", { name: /Laisser les captifs restants/ }));
      await activate(hud.getByRole("button", { name: "Confirmer cet abandon" }));
      await hud.getByRole("button", { name: /Laisser les captifs restants/ }).waitFor({ state: "hidden" });
      await held("Space", () => hud.locator('[data-native-intent="thrust"]').waitFor(),
        hud.locator('[data-native-intent="interact"]'));
      await held("ArrowRight", () => wrapper.locator("[data-boarding-cinematic-continue]").waitFor());
      await activate(wrapper.locator("[data-boarding-cinematic-continue]"));
    }
    const outcome = kind === "attack" ? "withdrawn" : "lost";
    const debrief = wrapper.locator('[data-ship-boarding-v1="debrief"][data-outcome="' + outcome + '"]');
    await debrief.waitFor();
    await layout(page, currentCase + "-" + kind);
    await capture(page, label + "-boarding-" + kind);
    await activate(debrief.locator("[data-ship-boarding-continue]"));
    const result = wrapper.locator('[data-dev-boarding-result="' + outcome + '"]');
    await result.waitFor();
    if (kind === "attack") assert.equal(await result.getAttribute("data-dev-boarding-returned"), "true");
    await unchanged(page, before, currentCase + "-" + kind);
    record(label + ": " + kind + " real-time movement, tab pause, explicit resume and native debrief", { start, frozen, outcome });
    await activate(wrapper.locator("[data-dev-boarding-reset]"));
    await briefing.waitFor();
    await reset(page);
    await select.waitFor();
    assert.equal(await wrapper.locator("[data-dev-boarding-result]").count(), 0);
  }
  await unchanged(page, before, currentCase + "-reset");
  await page.keyboard.press("F8"); await page.locator("[data-dev-catalogue]").waitFor();
}
async function companionsJourney(page, before, context, label) {
  currentCase = label + "-o6-companions"; await open(page, "dev-origin-companions");
  const wrapper = page.locator("[data-dev-origin-companions]"), receipt = wrapper.locator("[data-dev-origin-companions-receipt]");
  await wrapper.waitFor(); await layout(page, currentCase + "-native-controls"); assert.equal(await receipt.getAttribute("data-resolved"), "false");
  assert.equal(await receipt.getAttribute("data-saar-unlocked"), "false");
  assert.equal(await wrapper.locator('[data-o6-m27-choice="B"]').isDisabled(), true);
  const resume = await hostBlur(page, context, '[data-dev-session][data-dev-interactive="false"]');
  assert.equal(await wrapper.locator('[data-o6-m27-step="yena"]').isDisabled(), true);
  assert.equal(await receipt.getAttribute("data-resolved"), "false"); await resume();
  await activate(wrapper.locator('[data-o6-m27-step="yena"]'));
  await activate(wrapper.locator('[data-o6-m27-choice="B"]'));
  await receipt.and(page.locator('[data-resolved="true"][data-success="false"][data-choice="B"][data-saar-unlocked="true"]')).waitFor();
  assert.equal(await wrapper.locator("[data-origin-o6-m27]").count(), 0);
  await unchanged(page, before, currentCase + "-partial");
  record(label + ": accompanying Yena alone produces the actual partial O6-M27 outcome and opens Saar without a successful companion agreement");
  await reset(page); await receipt.and(page.locator('[data-resolved="false"]')).waitFor();
  await activate(wrapper.locator('[data-o6-m27-step="yena"]')); await activate(wrapper.locator('[data-o6-m27-step="tov"]'));
  await activate(wrapper.locator('[data-o6-m27-choice="B"]'));
  await receipt.and(page.locator('[data-resolved="true"][data-success="true"][data-choice="B"][data-saar-unlocked="true"]')).waitFor();
  await layout(page, currentCase); await capture(page, label + "-o6-companions");
  await unchanged(page, before, currentCase + "-complete");
  record(label + ": both native workshop gestures produce the successful O6 agreement; result/choice/resolution remain separate");
  await page.keyboard.press("F8"); await page.locator("[data-dev-catalogue]").waitFor();
}
async function worldJourney(page, before, context, label) {
  currentCase = label + "-open-world-v225-v227"; await open(page, "dev-homeworld-open");
  const wrapper = page.locator("[data-dev-homeworld-open]"), select = wrapper.locator("[data-dev-open-world-model]");
  await wrapper.waitFor(); await select.selectOption("sand_skimmer");
  const field = wrapper.locator("[data-homeworld-open-world-v225]"), canvas = field.locator("canvas");
  await field.and(page.locator('[data-open-world-paused="false"]')).waitFor();
  await layout(page, currentCase + "-native-controls");
  const initial = { x: Number(await field.getAttribute("data-open-world-x")), y: Number(await field.getAttribute("data-open-world-y")) };
  const initialPixels = await canvas.evaluate(node => node.toDataURL());
  async function held(control, wait) {
    const button = field.locator('[data-open-world-control="' + control + '"]');
    if (usingTouch) {
      await button.scrollIntoViewIfNeeded(); const box = await button.boundingBox(); assert(box);
      const cdp = await context.newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }] });
      try { await wait(); }
      finally { await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await cdp.detach(); }
    } else {
      const key = { forward: "ArrowUp", reverse: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", brake: "Space", boost: "Shift", interact: "Enter" }[control];
      await canvas.focus(); await page.keyboard.down(key);
      try { await wait(); } finally { await page.keyboard.up(key); }
    }
  }
  const village = lifePoiPositionV227("ruines-cartographes");
  assert(Math.abs(initial.x - village.x) < 160, "The declared real Forge departure must align with the existing Cartographers approach");
  await held("forward", () => page.waitForFunction(y => Number(document.querySelector("[data-homeworld-open-world-v225]")?.getAttribute("data-open-world-y")) >= y - 70,
    village.y, { timeout: 30000 }));
  await held("brake", () => page.waitForFunction(() => Math.abs(Number(document.querySelector("[data-homeworld-open-world-v225]")?.getAttribute("data-open-world-speed"))) < 0.000001));
  assert(Number(await field.getAttribute("data-open-world-distance")) > 100);
  assert.notEqual(await canvas.evaluate(node => node.toDataURL()), initialPixels, "The real travel Canvas did not render its played displacement");
  await held("interact", () => page.waitForTimeout(80));
  await field.getByText(/Cour des Cartographes/).first().waitFor();
  await capture(page, label + "-open-world-cartographers");
  record(label + ": native vehicle controls leave the Forges, reach a real V227 living place and interact within range", { initial, poi: village, touchInput: usingTouch ? "CDP real touchStart/touchEnd to held buttons" : "Actual keyboard down/up", discoveredPlace: "ruines-cartographes" });
  // The actual exit button owns arrows while focused.
  const exit = field.getByRole("button", { name: "Rentrer à la capitale", exact: true });
  await exit.focus();
  const guarded = { x: await field.getAttribute("data-open-world-x"), y: await field.getAttribute("data-open-world-y") };
  await page.keyboard.down("ArrowUp"); try { await page.waitForTimeout(250); } finally { await page.keyboard.up("ArrowUp"); }
  assert.deepEqual({ x: await field.getAttribute("data-open-world-x"), y: await field.getAttribute("data-open-world-y") }, guarded);
  const beforeHeldDistance = Number(await field.getAttribute("data-open-world-distance"));
  await held("forward", async () => {
    await page.waitForFunction(distance => Number(document.querySelector("[data-homeworld-open-world-v225]")?.getAttribute("data-open-world-distance")) > distance + 5, beforeHeldDistance);
    const resume = await hostBlur(page, context, '[data-open-world-paused="true"]');
    await page.waitForTimeout(150);
    const paused = { x: await field.getAttribute("data-open-world-x"), y: await field.getAttribute("data-open-world-y"), tick: await field.getAttribute("data-open-world-tick") };
    for (const control of await field.locator("[data-open-world-control]").all()) assert.equal(await control.isDisabled(), true);
    await page.waitForTimeout(350);
    assert.deepEqual({ x: await field.getAttribute("data-open-world-x"), y: await field.getAttribute("data-open-world-y"), tick: await field.getAttribute("data-open-world-tick") }, paused);
    await resume(); await field.and(page.locator('[data-open-world-paused="false"]')).waitFor();
    // Keep the original physical key/finger down across focus loss. Neutral
    // input after resume must come from the production cleanup, not QA release.
    await page.waitForFunction(() => Math.abs(Number(document.querySelector("[data-homeworld-open-world-v225]")?.getAttribute("data-open-world-speed"))) < 0.000001, null, { timeout: 5000 });
    record(label + ": genuine blur clears held native keyboard/touch input before QA sends keyup/touchEnd", paused);
  });
  await activate(exit); const receipt = wrapper.locator('[data-dev-open-world-receipt][data-region="capital"]'); await receipt.waitFor();
  const metrics = await receipt.locator("dl").evaluate(node => Object.fromEntries([...node.querySelectorAll("dt")].map(dt => [dt.textContent.trim(), dt.nextElementSibling?.textContent.trim()])));
  assert(Number(metrics["Distance jouée"]) > 100); assert(Number(metrics["Lieux découverts"]) > 0);
  await unchanged(page, before, currentCase + "-vehicle"); await layout(page, currentCase);
  record(label + ": native world pauses its tick on real blur, confines keyboard ownership and returns an earned travel/POI receipt without campaign writes");
  await activate(wrapper.locator("[data-dev-open-world-reset]")); await field.waitFor();
  assert.equal(await field.getAttribute("data-open-world-distance"), "0");
  await select.selectOption("foot"); await field.and(page.locator('[data-homeworld-open-world-v225="foot"]')).waitFor();
  await held("forward", () => page.waitForFunction(() => Number(document.querySelector("[data-homeworld-open-world-v225]")?.getAttribute("data-open-world-distance")) > 2));
  await held("brake", () => page.waitForFunction(() => Math.abs(Number(document.querySelector("[data-homeworld-open-world-v225]")?.getAttribute("data-open-world-speed"))) < 0.000001));
  await capture(page, label + "-open-world-foot"); await unchanged(page, before, currentCase + "-foot");
  record(label + ": the same real world also accepts foot controls and resets to a fresh native departure");
  await page.keyboard.press("F8"); await page.locator("[data-dev-catalogue]").waitFor();
}


async function referencePartsJourney(page, before, label) {
  currentCase = label + "-reference-parts-v215"; await open(page, "dev-reference-parts");
  const wrapper = page.locator("[data-dev-reference-parts-v215]"), catalogue = wrapper.locator("section").first();
  await wrapper.waitFor();
  assert.equal(HUNTER_OFFICIAL_PART_ART_STUDIES_V215.length, 5);
  assert.equal(await wrapper.locator("[data-reference-part-open]").count(), 5);
  assert.equal(await wrapper.locator("[data-official-art-study-v215]").count(), 5);
  const observedSources = new Set();
  for (const study of HUNTER_OFFICIAL_PART_ART_STUDIES_V215) {
    assert.equal(study.rigReady, false); assert.equal(study.humanArtValidated, false);
    assert.equal(study.canonicalFidelity, "not-certified-1-to-1");
    if (observedSources.has(study.src)) continue;
    const bytes = await fs.readFile(path.join(root, "public", study.src.slice(1)));
    assert.equal(createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex"), study.sourceGitBlob);
    observedSources.add(study.src);
  }
  async function imageGeometry(figure, study, phase) {
    await figure.scrollIntoViewIfNeeded();
    const image = figure.locator("img");
    const result = await image.evaluate(async (node, expected) => {
      await node.decode();
      if (new URL(node.currentSrc, location.href).pathname !== expected.src) throw new Error("Wrong generated-study source URL");
      if (node.naturalWidth !== expected.sourceWidth || node.naturalHeight !== expected.sourceHeight) throw new Error("Native study dimensions differ from their source record");
      const crop = expected.crop, parent = node.parentElement, frame = parent.getBoundingClientRect(), shown = node.getBoundingClientRect();
      if (!(frame.width > 0 && frame.height > 0)) throw new Error("Study has no visible frame");
      const within = (value, wanted) => Math.abs(value - wanted) <= 1.5;
      if (!within(frame.height, frame.width * crop.height / crop.width) ||
          !within(shown.width, frame.width * expected.sourceWidth / crop.width) ||
          !within(shown.height, frame.height * expected.sourceHeight / crop.height) ||
          !within(shown.x, frame.x - frame.width * crop.x / crop.width) ||
          !within(shown.y, frame.y - frame.height * crop.y / crop.height)) throw new Error("Rendered crop geometry differs from the declared measured source rectangle");
      const canvas = document.createElement("canvas");
      canvas.width = crop.width; canvas.height = crop.height;
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Study inspection canvas unavailable");
      ctx.drawImage(node, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
      const data = ctx.getImageData(0, 0, crop.width, crop.height).data;
      let visible = 0, transparent = 0;
      for (let index = 3; index < data.length; index += 4) {
        if (data[index] >= 16) visible++; if (data[index] === 0) transparent++;
      }
      if (visible <= 200 || transparent <= crop.width * crop.height * .1) throw new Error("Native study lacks visible source pixels or actual transparent margins");
      return { src: expected.src, naturalWidth: node.naturalWidth, naturalHeight: node.naturalHeight,
        crop: expected.crop, frame: { x: frame.x, y: frame.y, width: frame.width, height: frame.height },
        visiblePixels: visible, transparentPixels: transparent };
    }, study);
    report.referenceStudyChecks.push({ viewport: label, phase, referenceId: study.referenceId, sourceGitBlob: study.sourceGitBlob,
      ...result, scope: "Exact served native study and measured browser crop only; no human/canonical fidelity or equippable rig approval." });
    return result;
  }
  for (const [index, study] of HUNTER_OFFICIAL_PART_ART_STUDIES_V215.entries()) {
    const opener = wrapper.locator('[data-reference-part-open="' + study.referenceId + '"]');
    const card = opener.locator(".."), figure = card.locator('[data-official-art-study-v215="' + study.referenceId + '"]');
    const small = await imageGeometry(figure, study, "catalogue");
    await layout(page, currentCase + "-card-" + index);
    const originalOverflow = await page.evaluate(() => document.body.style.overflow);
    await activate(opener);
    const dialog = page.locator('[data-reference-part-dialog="' + study.referenceId + '"]'); await dialog.waitFor();
    assert.equal(await dialog.evaluate(node => node.parentElement?.parentElement === document.body), true, "The modal overlay must use the viewport outside the transformed dev scene");
    assert.equal(await dialog.getAttribute("aria-modal"), "true");
    assert.equal(await catalogue.evaluate(node => node.inert), true);
    const close = dialog.getByRole("button", { name: "Fermer l’agrandissement", exact: true });
    await page.waitForFunction(id => document.querySelector('[data-reference-part-dialog="' + id + '"] button[aria-label="Fermer l’agrandissement"]') === document.activeElement, study.referenceId, { polling: 25 });
    const large = await imageGeometry(dialog.locator("[data-official-art-study-v215]"), study, "zoom");
    assert(large.frame.width + 1 >= small.frame.width, "Zoom should not shrink the real study");
    const link = dialog.getByRole("link", { name: "Voir la référence", exact: true });
    assert.equal(await link.getAttribute("href"), study.sourceUrl);
    assert.equal(await link.getAttribute("target"), "_blank"); assert.match(await link.getAttribute("rel"), /noopener/);
    await close.focus(); await page.keyboard.press("Shift+Tab");
    assert.equal(await link.evaluate(node => node === document.activeElement), true);
    await page.keyboard.press("Tab");
    assert.equal(await close.evaluate(node => node === document.activeElement), true);
    await layout(page, currentCase + "-zoom-" + index, dialog);
    await capture(page, label + "-reference-part-" + (index + 1));
    await page.keyboard.press("Escape"); await dialog.waitFor({ state: "hidden" });
    await page.waitForFunction(id => document.querySelector('[data-reference-part-open="' + id + '"]') === document.activeElement, study.referenceId, { polling: 25 });
    assert.equal(await catalogue.evaluate(node => node.inert), false);
    assert.equal(await page.evaluate(() => document.body.style.overflow), originalOverflow);
    await unchanged(page, before, currentCase + "-" + index);
  }
  await layout(page, currentCase + "-catalogue"); await capture(page, label + "-reference-parts-catalogue");
  record(label + ": five generated Ahab studies decode with exact source pixels/dimensions, measured crops and real modal focus/return",
    { studies: 5, nativeFiles: observedSources.size, runtimeEquipmentGranted: false, humanArtValidated: false, canonCertified: false });
  await page.keyboard.press("F8"); await page.locator("[data-dev-catalogue]").waitFor();
  await unchanged(page, before, currentCase + "-exit");
}

async function catalogueJourney(page, before, _context, label) {
  currentCase = label + "-catalogue"; await page.goto(origin.href, { waitUntil: "domcontentloaded" }); await page.bringToFront();
  await page.locator("[data-dev-catalogue]").waitFor({ timeout: 90000 });
  assert.match(await page.locator('meta[name="robots"]').getAttribute("content"), /noindex/);
  await page.locator('[data-dev-category="exercises"]').click();
  for (const id of ["dev-war-operations", "dev-orbital-signals", "dev-warp-w05", "dev-warp-wgb", "dev-space-boarding", "dev-origin-companions", "dev-homeworld-open", "dev-reference-parts"]) {
    await page.locator("[data-dev-search]").fill(id);
    assert.equal(await page.locator("[data-dev-card]").count(), 1);
    await page.locator('[data-dev-launch="' + id + '"]').waitFor();
  }
  await page.locator("[data-dev-search]").fill("");
  await page.locator('[data-dev-launch="dev-war-operations"]').focus(); await page.keyboard.press("Enter");
  await page.locator('[data-dev-session="dev-war-operations"]').waitFor(); await page.keyboard.press("F8"); await page.locator("[data-dev-catalogue]").waitFor();
  await layout(page, label + "-catalogue"); await capture(page, label + "-catalogue");
  await unchanged(page, before, currentCase);
  record(label + ": searchable source IDs, keyboard launch and noindex catalogue");
}
function ownContextErrors(contextId) {
  return [...report.errors, ...report.httpErrors, ...report.requestFailures].filter(item => item.contextId === contextId);
}
async function runJourney(viewport, exercise, action) {
  usingTouch = viewport.touch;
  const contextId = viewport.name + "-" + exercise;
  const result = { contextId, viewport: viewport.name, exercise, status: "RUNNING", checksStart: report.checks.length };
  report.contexts.push(result); currentContextId = contextId; currentCase = contextId;
  let context, page, before;
  try {
    context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height },
      hasTouch: viewport.touch, isMobile: viewport.touch, reducedMotion: "reduce" });
    await observe(context, viewport.name, contextId);
    page = await context.newPage(); lastPage = page;
    before = await seed(page, context);
    await action(page, before, context, viewport.name);
    await Promise.all(pending);
    await unchanged(page, before, contextId + "-postcondition");
    assert.deepEqual(ownContextErrors(contextId), [], contextId + ": browser or network errors");
    result.status = "PASS";
  } catch (error) {
    result.status = "FAIL"; result.failure = error.stack ?? String(error);
    if (page && !page.isClosed()) {
      await Promise.all(pending);
      if (before) {
        try { await unchanged(page, before, contextId + "-failed-postcondition"); }
        catch (storageError) { result.persistenceFailure = storageError.stack ?? String(storageError); }
      }
      result.failureContext = { case: currentCase, url: page.url(),
        visibleText: (await page.locator("body").innerText({ timeout: 3000 }).catch(() => "")).slice(0, 12000) };
      const filename = contextId + "-failure.png";
      await page.screenshot({ path: path.join(output, filename), animations: "disabled", timeout: 5000 }).then(async () => {
        const bytes = await fs.readFile(path.join(output, filename));
        report.captures.push({ file: filename, bytes: bytes.length, sha256: digest(bytes), case: currentCase, contextId });
      }).catch(() => {});
    }
    console.error("BIBLE_DEV_CASE_FAIL", JSON.stringify({ contextId, case: currentCase, failure: result.failure }));
  } finally {
    if (context) {
      try { await context.close(); }
      catch (error) { result.status = "FAIL"; result.cleanupFailure = error.stack ?? String(error); }
    }
    await Promise.all(pending);
    const errors = ownContextErrors(contextId);
    if (errors.length) { result.status = "FAIL"; result.browserErrors = errors; }
    result.checksEnd = report.checks.length;
    result.storageMutationAttempts = report.storageOperations.filter(item => item.contextId === contextId).length;
    result.databaseOpenAttempts = report.databaseOpens.filter(item => item.contextId === contextId).length;
    if (result.storageMutationAttempts || result.databaseOpenAttempts) result.status = "FAIL";
    lastPage = undefined; currentContextId = null;
  }
}
try {
  await startServer();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  report.browserVersion = browser.version();
  const journeys = [
    ["catalogue", catalogueJourney], ["war", (page, before, _context, label) => warJourney(page, before, label)],
    ["orbital", orbitalJourney], ["boarding", boardingJourney], ["companions", companionsJourney],
    ["world", worldJourney], ["reference-parts", (page, before, _context, label) => referencePartsJourney(page, before, label)],
  ];
  for (const viewport of [{ name: "desktop-1440", width: 1440, height: 1000, touch: false }, { name: "touch-390", width: 390, height: 844, touch: true }, { name: "touch-320", width: 320, height: 844, touch: true }]) {
    for (const [exercise, action] of journeys) await runJourney(viewport, exercise, action);
  }
  await Promise.all(pending);
  assert.deepEqual(report.errors, []); assert.deepEqual(report.httpErrors, []); assert.deepEqual(report.requestFailures, []);
  assert.deepEqual(report.storageOperations, [], "Any attempted persistent storage write in any context invalidates the suite");
  assert.deepEqual(report.databaseOpens, [], "Any persistent database open in any context invalidates the suite");
  assert(scripts.size > 0, "No actual compiled Next script was verified"); assert(assets.size > 0, "No mounted native image was served");
  assert.deepEqual(await snapshot(), sourceBefore, "Sources changed during browser verification");
  assert.equal((await fs.readFile(path.join(root, ".next/BUILD_ID"), "utf8")).trim(), buildIdBefore);
  report.sourceAfter = await snapshot(); report.buildIdAfter = buildIdBefore;
  assert.equal(report.contexts.length, 21, "All twenty-one independent journeys must be attempted");
  const failedContexts = report.contexts.filter(item => item.status !== "PASS");
  assert.deepEqual(failedContexts.map(item => ({ contextId: item.contextId, status: item.status, failure: item.failure ?? item.cleanupFailure ?? "Retained browser or storage errors" })), [], "Every independent journey must pass; partial successes do not qualify the suite");
  report.status = "PASS";
} catch (error) {
  report.status = "FAIL"; report.failure = error.stack;
  if (lastPage && !lastPage.isClosed()) {
    report.failureContext = { case: currentCase, url: lastPage.url(),
      visibleText: (await lastPage.locator("body").innerText({ timeout: 3000 }).catch(() => "")).slice(0, 12000) };
    const file = path.join(output, "failure.png");
    await lastPage.screenshot({ path: file, animations: "disabled", timeout: 5000 }).then(async () => {
      const bytes = await fs.readFile(file);
      report.captures.push({ file: "failure.png", bytes: bytes.length, sha256: digest(bytes), case: currentCase });
    }).catch(() => {});
  }
  throw error;
} finally {
  await Promise.all(pending);
  report.servedScripts = [...scripts.values()].sort((a, b) => a.path.localeCompare(b.path));
  report.servedAssets = [...assets.values()].sort((a, b) => a.path.localeCompare(b.path));
  await fs.writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log("BIBLE_DEV_FINAL", JSON.stringify({ status: report.status, checks: report.checks.length, captures: report.captures.length, sourceCommit, sourceAppTree }));
  await browser?.close();
  if (server && server.exitCode === null) {
    server.kill("SIGTERM");
    await new Promise(resolve => { const timer = setTimeout(() => { server.kill("SIGKILL"); resolve(); }, 5000); server.once("exit", () => { clearTimeout(timer); resolve(); }); });
  }
}
