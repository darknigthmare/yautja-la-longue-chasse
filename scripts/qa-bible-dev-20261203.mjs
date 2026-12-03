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
const domain = await build({ stdin: { contents: "export { orbitalSignalsInV175 } from './app/game/systems/orbitalSignalsV175';", resolveDir: root, loader: "ts" },
  bundle: true, platform: "node", format: "esm", write: false, logLevel: "silent" });
const { orbitalSignalsInV175 } = await import("data:text/javascript;base64," + Buffer.from(domain.outputFiles[0].contents).toString("base64"));
const report = { schema: "yautja.bible-dev-browser.v1", sourceCommit, sourceAppTree, status: "RUNNING",
  scope: "Actual compiled Next /dev, three browser viewports, native four-mode war, native orbital controls and memory-only reset. Explicit disposable admission fixture. No full mission victory, remote multiplayer, physical device or human art/canon approval.",
  checks: [], captures: [], errors: [], httpErrors: [], requestFailures: [], navigationCancellations: [],
  storageOperations: [], databaseOpens: [], servedScripts: [], servedAssets: [], layouts: [], sourceBefore, buildIdBefore,
  physicalController: false, physicalTouchDevice: false, nativeFullVictory: false, humanArtValidated: false, canonCertified: false };
let browser, server, currentCase = "setup", usingTouch = false;
async function activate(locator) { if (usingTouch) await locator.tap(); else await locator.click(); }
const pending = [], scripts = new Map(), assets = new Map();
const record = (name, detail = {}) => { report.checks.push({ name, status: "PASS", detail }); console.log("BIBLE_DEV_PASS", name); };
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
  assert.deepEqual(report.storageOperations, [], label + ": persistent storage mutation attempted");
  assert.deepEqual(report.databaseOpens, [], label + ": persistent IndexedDB opened");
}
async function observe(context, label) {
  await context.exposeBinding("__bibleDevStorageObserved", (_source, event) => {
    const entry = { viewport: label, case: currentCase, ...event };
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
    page.setDefaultTimeout(30000);
    page.on("pageerror", error => report.errors.push({ viewport: label, case: currentCase, message: error.message }));
    page.on("requestfailed", request => {
      if (!request.url().startsWith(origin.origin)) return;
      const item = { viewport: label, case: currentCase, url: request.url(), failure: request.failure()?.errorText };
      (item.failure === "net::ERR_ABORTED" ? report.navigationCancellations : report.requestFailures).push(item);
    });
    page.on("response", response => {
      const url = new URL(response.url());
      if (url.origin !== origin.origin || !(/^\/(?:game\/|_next\/|dev(?:\/|$))/.test(url.pathname))) return;
      const item = { viewport: label, case: currentCase, path: url.pathname, status: response.status() };
      if (response.status() >= 400) report.httpErrors.push(item);
      if (response.status() !== 200 || !["script", "image"].includes(response.request().resourceType())) return;
      if (url.pathname.startsWith("/_next/static/") && response.request().resourceType() === "script") pending.push((async () => {
        const bytes = await response.body(), file = path.join(root, ".next", decodeURIComponent(url.pathname.slice("/_next/".length)));
        const expected = await fs.readFile(file);
        assert.equal(digest(bytes), digest(expected), url.pathname + ": served script differs from compiled file");
        scripts.set(url.pathname, { path: url.pathname, bytes: bytes.length, sha256: digest(bytes) });
      })().catch(error => report.errors.push({ viewport: label, case: currentCase, message: error.message })));
      if (url.pathname.startsWith("/game/") && response.request().resourceType() === "image") pending.push((async () => {
        const type = response.headers()["content-type"] || "";
        assert(type.startsWith("image/"), url.pathname + ": image served with " + type);
        const file = path.join(root, "public", decodeURIComponent(url.pathname)), bytes = await response.body();
        const expected = await fs.readFile(file);
        assert.equal(digest(bytes), digest(expected), url.pathname + ": served artwork differs from mounted source");
        assets.set(url.pathname, { path: "public" + url.pathname, bytes: bytes.length, sha256: digest(bytes), contentType: type });
      })().catch(error => report.errors.push({ viewport: label, case: currentCase, message: error.message })));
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
  await open(page, "dev-war-operations");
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
      const start = native.getByRole("button", { name: "Commencer la chasse", exact: true }); await start.waitFor({ timeout: 90000 }); await start.click();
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
  const other = await context.newPage(); await other.goto("about:blank"); await other.bringToFront();
  await page.locator('[data-dev-session][data-dev-interactive="false"]').waitFor();
  await scene.locator('[data-suspended="true"]').waitFor();
  assert.equal(await select.isDisabled(), true, "System selection must be disabled while the host is suspended");
  for (const control of await scene.locator("[data-orbital-course], [data-orbital-order]").all()) assert.equal(await control.isDisabled(), true);
  await page.waitForTimeout(150);
  const flight = scene.locator("[data-flight-mode]");
  const position = async () => flight.evaluate(node => ({ x: node.getAttribute("data-flight-x"), y: node.getAttribute("data-flight-y"), mode: node.getAttribute("data-flight-mode") }));
  const paused = await position(); await page.waitForTimeout(400); assert.deepEqual(await position(), paused);
  await page.bringToFront(); await page.locator('[data-dev-session][data-dev-interactive="true"]').waitFor();
  await scene.locator('[data-suspended="false"]').waitFor(); await other.close();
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

try {
  await startServer();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  report.browserVersion = browser.version();
  for (const viewport of [{ name: "desktop-1440", width: 1440, height: 1000, touch: false }, { name: "touch-390", width: 390, height: 844, touch: true }, { name: "touch-320", width: 320, height: 844, touch: true }]) {
    usingTouch = viewport.touch;
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, hasTouch: viewport.touch, isMobile: viewport.touch, reducedMotion: "reduce" });
    await observe(context, viewport.name); const page = await context.newPage(); const before = await seed(page, context);
    currentCase = viewport.name + "-catalogue"; await page.goto(origin.href, { waitUntil: "domcontentloaded" }); await page.bringToFront();
    await page.locator("[data-dev-catalogue]").waitFor({ timeout: 90000 });
    assert.match(await page.locator('meta[name="robots"]').getAttribute("content"), /noindex/);
    await page.locator('[data-dev-category="exercises"]').click();
    for (const id of ["dev-war-operations", "dev-orbital-signals", "dev-warp-w05", "dev-warp-wgb"]) {
      await page.locator("[data-dev-search]").fill(id);
      assert.equal(await page.locator("[data-dev-card]").count(), 1);
      await page.locator('[data-dev-launch="' + id + '"]').waitFor();
    }
    await page.locator("[data-dev-search]").fill("");
    await page.locator('[data-dev-launch="dev-war-operations"]').focus(); await page.keyboard.press("Enter");
    await page.locator('[data-dev-session="dev-war-operations"]').waitFor(); await page.keyboard.press("F8"); await page.locator("[data-dev-catalogue]").waitFor();
    await layout(page, viewport.name + "-catalogue"); await capture(page, viewport.name + "-catalogue");
    await unchanged(page, before, currentCase);
    record(viewport.name + ": searchable source IDs, keyboard launch and noindex catalogue");
    await warJourney(page, before, viewport.name);
    await orbitalJourney(page, before, context, viewport.name);
    await unchanged(page, before, viewport.name + "-complete"); await context.close();
  }
  await Promise.all(pending);
  assert.deepEqual(report.errors, []); assert.deepEqual(report.httpErrors, []); assert.deepEqual(report.requestFailures, []);
  assert(scripts.size > 0, "No actual compiled Next script was verified"); assert(assets.size > 0, "No mounted native image was served");
  assert.deepEqual(await snapshot(), sourceBefore, "Sources changed during browser verification");
  assert.equal((await fs.readFile(path.join(root, ".next/BUILD_ID"), "utf8")).trim(), buildIdBefore);
  report.sourceAfter = await snapshot(); report.buildIdAfter = buildIdBefore; report.status = "PASS";
} catch (error) {
  report.status = "FAIL"; report.failure = error.stack; throw error;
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
