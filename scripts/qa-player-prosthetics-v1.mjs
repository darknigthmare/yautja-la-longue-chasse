/** Full development GameClient. A declared legacy campaign is the only seed;
 * station traversal, treatment, durable write and reload use the real UI. */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { createServer } from "vite";
import { chromium } from "playwright-core";
import { playerProstheticsBrowserHostV1 } from "./helpers/player-prosthetics-browser-host-v1.mjs";
import { comparePlayerMedicalReloadV1, fixtureExports, runClanMedicalQa } from "./helpers/player-prosthetics-clan-browser-v1.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.resolve(root, process.env.YAUTJA_PROSTHETICS_QA_OUTPUT ?? "outputs/qa-player-prosthetics-v1");
const runtimeKind = process.env.YAUTJA_PROSTHETICS_QA_RUNTIME ?? "vite";
const scenario = process.env.YAUTJA_PROSTHETICS_QA_SCOPE ?? "all";
const screenshotOption = process.env.YAUTJA_PROSTHETICS_QA_SCREENSHOTS ?? "1";
assert(["vite", "bundle"].includes(runtimeKind), "Choose vite or bundle for the local QA host");
assert(["all", "ship", "clan"].includes(scenario), "Choose all, ship or clan for the native medical scenario");
assert(["0", "1"].includes(screenshotOption), "Choose 0 or 1 for medical QA screenshots");
const screenshots = screenshotOption === "1";
await fs.mkdir(output, { recursive: true });
const report = { scope: `Original GameClient; requested medical scenario: ${scenario}. Serious torso injuries are declared campaign fixtures. Native station approach, treatment and full reload are attempted. This is not a played hunt or art certification.`,
  runtimeKind, scenario, screenshots, recordedAt: new Date().toISOString(), phase: "running", checks: [], errors: [], missingAssets: [], passed: false };
// Persist observed progress before any later browser/host resource failure.
// A killed process leaves passed:false and phase:running, never an old result.
const checkpointReport = () => writeFileSync(path.join(output, "report.json"), JSON.stringify(report, null, 2));
checkpointReport();
const check = (name, value, detail) => { report.checks.push({ name, passed: !!value, detail }); checkpointReport(); assert(value, name); console.log("PASS " + name); };
console.log("Preparing declared native campaign fixtures");
const bundle = await build({ stdin: { contents: `
  export { defaultSave, normalizeSave, parseSaveImport, SAVE_STORAGE_KEY } from './app/game/save';
  export { playerTraumaFromFailedHuntV1, recordPlayerSevereInjuryV1 } from './app/game/systems/playerProstheticsV1';
  ${fixtureExports}`, resolveDir: root, loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node", target: "es2022", logLevel: "silent" });
console.log("Loading compiled fixture builders");
const q = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"))
  .catch(error => { throw new Error(error.message); });
const declared = q.defaultSave("2026-12-08T10:00:00.000Z");
declared.profile.hunterName = "Reconstruction QA"; declared.profile.clanMarks = 80; declared.settings.masterVolume = 0;
const trauma = q.playerTraumaFromFailedHuntV1({ missionId: "jungle-vey", outcome: "failed", secondWindUsed: true,
  completedAt: "2026-12-08T11:00:00.000Z" }, "declared-browser-fixture");
declared.prostheticsV1 = q.recordPlayerSevereInjuryV1(undefined, declared.createdAt, trauma,
  { confirmedSevere: true, protectedEncounter: false }).state;
const initial = q.normalizeSave(declared);
assert(q.parseSaveImport(JSON.stringify(initial)).save, "Declared campaign must be valid");
if (scenario !== "clan") report.fixture = { owner: initial.createdAt, marks: initial.profile.clanMarks, honor: initial.profile.honor,
  rank: initial.profile.rankId, medicalRevision: initial.prostheticsV1.revision };
let server, browser, page;
const observeShipNavigation = async (label = null) => {
  if (!page || page.isClosed()) return null;
  return page.evaluate(label => {
    if (label) window.__playerMedicalNavigationTraceV1?.mark(label);
    const scene = document.querySelector('[data-ship-interior="2.5d"]');
    if (!scene) return null;
    return { room: scene.dataset.shipRoom, x: Number(scene.dataset.playerX), y: Number(scene.dataset.playerY),
      nearby: scene.dataset.shipNearby, navigation: scene.dataset.shipNavigation, suspended: scene.dataset.suspended,
      actorMoving: scene.querySelector('[data-ship-actor]')?.getAttribute('data-actor-moving'),
      documentFocused: document.hasFocus(), viewportFocused: scene.contains(document.activeElement),
      visibility: document.visibilityState, focusedTag: document.activeElement?.tagName,
      status: scene.querySelector('[role="status"]')?.textContent };
  }, label).catch(() => null);
};
try {
  console.log("Preparing " + runtimeKind + " GameClient host");
  if (runtimeKind === "bundle") server = await playerProstheticsBrowserHostV1(root, output);
  else {
    server = await createServer({ configFile: path.join(root, "desktop/vite.config.ts"), configLoader: "runner",
      cacheDir: path.join(output, "vite-cache"),
      server: { host: "127.0.0.1", port: 4116, strictPort: true }, logLevel: "error" });
    await server.listen();
  }
  const runtimeModule = process.env.YAUTJA_QA_CHROMIUM_PACKAGE ? createRequire(import.meta.url)(process.env.YAUTJA_QA_CHROMIUM_PACKAGE) : null;
  const runtime = runtimeModule?.default ?? runtimeModule;
  console.log("Launching browser against " + (server.origin ?? "http://127.0.0.1:4116"));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? "/usr/bin/chromium", headless: true,
    args: runtime?.args ?? ["--no-sandbox", "--disable-dev-shm-usage", "--mute-audio"] });
  if (scenario !== "clan") {
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(45000);
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("response", response => { if (response.status() === 404 && /\/game\//.test(response.url())) report.missingAssets.push(new URL(response.url()).pathname); });
  report.browserPagesAtShipStart = browser.contexts().map(context => context.pages().map(entry => entry.url()));
  // Read-only, bounded observation of the original page. No input, route,
  // animation frame, focus, timeout, save writer or game callback is replaced.
  await page.addInitScript(() => {
    const limit = 512, events = [];
    let sequence = 0, dropped = 0, previous = null;
    const describe = element => {
      if (!(element instanceof Element)) return null;
      const markers = ["data-ship-interior", "data-ship-approach-service", "data-ship-interact",
        "data-ship-guide", "data-ship-direction", "data-ship-door-target", "data-ship-plan-toggle",
        "data-companion-residence-panel", "data-cradle-return-panel", "data-station-screen"];
      return { tag: element.tagName, role: element.getAttribute("role"),
        label: element.getAttribute("aria-label"),
        markers: Object.fromEntries(markers.filter(name => element.hasAttribute(name)).map(name => [name, element.getAttribute(name)])) };
    };
    const observe = () => {
      const scene = document.querySelector('[data-ship-interior="2.5d"]');
      return { room: scene?.getAttribute("data-ship-room") ?? null,
        x: scene ? Number(scene.getAttribute("data-player-x")) : null,
        y: scene ? Number(scene.getAttribute("data-player-y")) : null,
        navigation: scene?.getAttribute("data-ship-navigation") ?? null,
        moving: scene?.querySelector('[data-ship-actor]')?.getAttribute("data-actor-moving") ?? null,
        suspended: scene?.getAttribute("data-suspended") ?? null,
        nearby: scene?.getAttribute("data-ship-nearby") ?? null,
        documentFocused: document.hasFocus(), viewportFocused: !!scene?.contains(document.activeElement),
        visibility: document.visibilityState, activeElement: describe(document.activeElement),
        status: scene?.querySelector('[role="status"]')?.textContent ?? null };
    };
    const signature = value => value && JSON.stringify({ ...value, x: undefined, y: undefined });
    const record = (kind, detail = null, force = true) => {
      const after = observe(), before = previous;
      previous = after;
      if (!force && signature(before) === signature(after)) return;
      events.push({ sequence: ++sequence, atMs: performance.now(), kind, detail, before, after });
      if (events.length > limit) { events.shift(); dropped++; }
    };
    window.__playerMedicalNavigationTraceV1 = {
      mark: label => record("recipe-observation", { label }),
      read: () => ({ limit, dropped, observedEvents: sequence, current: observe(), events: [...events] }),
    };
    for (const type of ["focus", "blur", "focusin", "focusout", "visibilitychange", "pagehide", "pageshow",
      "keydown", "keyup", "pointerdown", "pointerup", "pointercancel", "click"]) {
      const target = type === "visibilitychange" ? document : window;
      target.addEventListener(type, event => record(type, {
        target: describe(event.target), relatedTarget: describe(event.relatedTarget), trusted: event.isTrusted,
        key: event.key, code: event.code, repeat: event.repeat, button: event.button,
        clientX: event.clientX, clientY: event.clientY,
      }), { capture: true, passive: true });
    }
    const observer = new MutationObserver(records => {
      const transitions = records.filter(record => record.type === "attributes" &&
        !["data-player-x", "data-player-y"].includes(record.attributeName))
        .map(record => ({ attribute: record.attributeName, oldValue: record.oldValue,
          value: record.target.getAttribute(record.attributeName) }));
      record("dom-transition", transitions, transitions.length > 0);
    });
    const attach = () => {
      observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true,
        attributeOldValue: true, attributeFilter: ["data-ship-room", "data-player-x", "data-player-y",
          "data-ship-navigation", "data-actor-moving", "data-suspended", "data-ship-nearby"] });
      record("observer-attached");
    };
    if (document.documentElement) attach();
    else document.addEventListener("DOMContentLoaded", attach, { once: true });
  });
  await page.addInitScript(({key, campaign}) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, campaign);
  }, { key: q.SAVE_STORAGE_KEY, campaign: JSON.stringify(initial) });
  await page.goto(server.origin ?? "http://127.0.0.1:4116", { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.locator('[data-campaign-menu="main"]').waitFor();
  const disk = () => page.evaluate(() => JSON.parse(localStorage.getItem("yautja-long-hunt.save")));
  await page.locator('[data-menu-section="campaign"]').click();
  await page.locator('[data-menu-action="continue"]').click();
  const ship = page.locator('[data-ship-interior="2.5d"]');
  await ship.waitFor(); await page.bringToFront();
  check("The real GameClient opens the declared ship campaign", await ship.getAttribute("data-ship-room") === "galaxy-map");

  // The actual plan walks to a threshold; each native interaction crosses it.
  await page.locator('[data-ship-plan-toggle]').click();
  await page.locator('[data-ship-guide="medical-bay"]').click();
  await ship.focus();
  report.navigation = [];
  for (let step = 0; step < 8 && await ship.getAttribute("data-ship-room") !== "medical-bay"; step++) {
    report.navigation.push(await observeShipNavigation());
    console.log("Native medical itinerary", JSON.stringify(report.navigation.at(-1)));
    await page.waitForFunction(() => {
      const scene = document.querySelector('[data-ship-interior]');
      return scene?.getAttribute("data-ship-nearby") === "door" && scene.getAttribute("data-ship-navigation") === "false";
    });
    await page.locator('[data-ship-interact]').click();
  }
  check("Native walking and confirmed doors reach the medical room", await ship.getAttribute("data-ship-room") === "medical-bay");
  // The native itinerary may stop on loss of focus after a threshold. Use the
  // same visible approach control available to the player; never inject a path
  // or a position. It can also open the service if arrival precedes the click.
  await page.bringToFront(); await ship.focus();
  report.stationApproach = { before: await observeShipNavigation("before-medical-approach"), requested: false };
  if (report.stationApproach.before?.nearby !== "medical-bay") {
    report.stationApproach.requested = true;
    checkpointReport();
    await page.locator('[data-ship-approach-service]').click();
  }
  report.stationApproach.afterAction = await observeShipNavigation("after-medical-approach");
  checkpointReport();
  await page.waitForFunction(() => {
    const scene = document.querySelector('[data-ship-interior]');
    return scene?.getAttribute("data-ship-nearby") === "medical-bay" && scene.getAttribute("data-ship-navigation") === "false";
  });
  report.station = await ship.evaluate(element => ({ room: element.dataset.shipRoom, x: Number(element.dataset.playerX), y: Number(element.dataset.playerY) }));
  const workshop = page.locator('[data-player-prosthetics-workshop="v1"]');
  if (!await workshop.isVisible()) await page.locator('[data-ship-interact]').click();
  await workshop.waitFor();
  check("The physical medical station opens the real reconstruction panel", await workshop.getByText("Infirmerie du vaisseau", { exact: true }).isVisible(), report.station);
  check("The overlay preserves the ship observation while suspending movement", await ship.getAttribute("data-suspended") === "true");
  await workshop.getByRole("button", { name: /Tronc/ }).click();
  const restore = workshop.getByRole("button", { name: "Restaurer les fonctions · gratuit", exact: true });
  check("The existing injury has a free usable medical treatment", await restore.isEnabled());
  await restore.click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("yautja-long-hunt.save")).prostheticsV1.limbs.torso.condition === "sound");
  const treated = await disk();
  check("Treatment and receipt persist without charging marks or honor", treated.profile.clanMarks === report.fixture.marks &&
    treated.profile.honor === report.fixture.honor && treated.profile.rankId === report.fixture.rank &&
    treated.prostheticsV1.receipts.length === 1 && treated.prostheticsV1.receipts[0].locationId === "ship-medbay", treated.prostheticsV1);
  await workshop.getByRole("button", { name: /Bras gauche/ }).click();
  // Isolate the location restriction from the independent consent requirement.
  await workshop.getByRole("checkbox", { name: "Je choisis cette transformation et accepte ses conséquences.", exact: true }).check();
  check("Ship medical care cannot perform a consented elective clan operation",
    await workshop.getByRole("button", { name: "Poser · 40 marques", exact: true }).isDisabled() &&
    await workshop.getByText("Rejoignez l’atelier de la Maison des soins pour une transformation volontaire.", { exact: true }).isVisible());
  if (screenshots) await page.screenshot({ path: path.join(output, "physical-treatment.png"), fullPage: true });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('[data-campaign-menu="main"]').waitFor();
  const reloaded = await disk();
  const reloadComparison = comparePlayerMedicalReloadV1(treated, reloaded);
  check("The medical result survives a complete browser reload", reloadComparison.passed, reloadComparison);
  await page.close(); page = null;
  }
  if (scenario !== "ship") await runClanMedicalQa({ browser, origin: server.origin ?? "http://127.0.0.1:4116", q, check, report, output, screenshots });
  check("No browser runtime exception", report.errors.length === 0, report.errors);
  report.passed = true;
} catch (error) {
  report.failure = error.message;
  if (page) {
    report.navigationTrace = await page.evaluate(() => {
      const trace = window.__playerMedicalNavigationTraceV1;
      trace?.mark("first-failure");
      return trace?.read() ?? null;
    }).catch(error => ({ unavailable: error.message }));
    report.browserPagesAtFailure = browser.contexts().map(context => context.pages().map(entry => entry.url()));
    report.shipFailureNavigation = await observeShipNavigation();
    report.body = (await page.locator("body").innerText().catch(() => "")).slice(0,12000);
    if (screenshots) await page.screenshot({ path: path.join(output, "failure.png"), fullPage: true }).catch(() => {}); }
  process.exitCode = 1;
} finally {
  report.phase = report.passed ? "passed" : "failed";
  report.missingAssets = [...new Set(report.missingAssets)];
  await fs.writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, failure: report.failure, errors: report.errors,
    missingAssets: report.missingAssets.length, report: path.join(output, "report.json") }));
  await browser?.close(); await server?.close();
}
