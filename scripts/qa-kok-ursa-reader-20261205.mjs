// Real prepared KOK V0.5 reader. Chapter selection uses its existing QA API; this is not a campaign playthrough.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { APP_ORIGIN, documentPolicy } from "../desktop/protocol.mjs";
import { buildArchiveDlcFiles } from "./prepare-archive-dlc-runtime.mjs";
import { FILM_STATIC_PORTRAITS_20261204 } from "./lib/archive-film-visuals-20261204.mjs";
import { KOK_URSA_READER_PORTRAIT_20261205 as portrait } from "./lib/kok-ursa-profile-20261205.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const output = path.resolve(process.env.KOK_URSA_QA_OUTPUT || path.join(root, "production/kok-ursa-reader-20261205/browser"));
const catalogue = JSON.parse(await readFile(path.join(root, "app/game/data/archiveDlcCatalogue.json"), "utf8"));
const pack = catalogue.find(item => item.id === "killer-of-killers"), files = await buildArchiveDlcFiles(pack);
const digest = value => createHash("sha256").update(value).digest("hex");
const checks = [], errors = [], httpErrors = [], screenshots = [], inputs = [];
const mark = (name, details = {}) => { checks.push({ name, ...details }); console.log(JSON.stringify({ passed: true, name, ...details })); };
const selected = FILM_STATIC_PORTRAITS_20261204.filter(item => item.packId === pack.id);
for (const file of ["scripts/qa-kok-ursa-reader-20261205.mjs", "scripts/prepare-archive-dlc-runtime.mjs", "scripts/lib/archive-film-visuals-20261204.mjs", "scripts/lib/kok-ursa-profile-20261205.mjs", "desktop/protocol.mjs", "app/game/data/archiveDlcCatalogue.json", "app/game/data/kokUrsaPortraitRecovery20261205.json", portrait.provenancePath, "public" + portrait.src, ...portrait.sourceReferences.map(item => "public" + item.src), ...selected.map(item => "public" + item.src), ...["index.html", "src/game-v050.js", "src/game-v050.css", "src/asset-data-v050.js"].map(file => pack.sourceRoot + "/" + file)]) {
  const bytes = await readFile(path.join(root, file)); inputs.push({ path: file, bytes: bytes.length, sha256: digest(bytes) });
}
const report = {
  schema: "yautja.kok-ursa-reader.browser.20261205.v1", status: "FAIL",
  sourceCommit: "c452d231de2a7b9f6fc230d3723c43e55bad164e", inputs,
  preparedRuntime: JSON.parse(files.get("installed.json")), checks, screenshots, errors, httpErrors,
  scope: "Real prepared KOK V0.5 reader under the desktop CSP: Profile, gallery, original/reference links, exact protagonist changes, native combat sheets, unavailable portrait and delayed-load fallback. Authored later chapters are selected through the existing QA API. Profile remains hidden below 1200 px by the original stylesheet; gallery access is checked at 390 and 320 px. No campaign completion, new animation, human artistic approval or full desktop packaging is claimed.",
};
await mkdir(output, { recursive: true });
let origin;
const prefix = "/game/dlc/killer-of-killers/";
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".jpeg": "image/jpeg", ".svg": "image/svg+xml" };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (pathname === "/favicon.ico") { res.writeHead(204); res.end(); return; }
    let bytes;
    if (pathname.startsWith(prefix)) {
      bytes = files.get(pathname.slice(prefix.length)); if (bytes === undefined) throw Error("Missing prepared file");
    } else {
      const base = path.join(root, "public"), file = path.resolve(base, "." + pathname);
      if (!file.startsWith(base + path.sep)) { res.writeHead(403); res.end(); return; }
      bytes = await readFile(file);
    }
    if (pathname.endsWith(".html")) res.setHeader("Content-Security-Policy", documentPolicy(APP_ORIGIN + pathname).replaceAll(APP_ORIGIN, origin));
    res.setHeader("Content-Type", mime[path.extname(pathname)] || "application/octet-stream"); res.end(bytes);
  } catch { res.writeHead(404); res.end("missing"); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve)); origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ["--no-sandbox", ...JSON.parse(process.env.CHROMIUM_ARGS_JSON || "[]")], headless: true });
report.browserVersion = browser.version();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
async function newPage(scenario) {
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  page.on("pageerror", error => errors.push({ scenario, message: error.message }));
  page.on("console", message => { if (message.type() === "error") errors.push({ scenario, message: message.text() }); });
  page.on("response", response => { if (response.status() >= 400) httpErrors.push({ scenario, path: new URL(response.url()).pathname, status: response.status() }); });
  await page.addInitScript(() => {
    window.__ursaDraws = [];
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
      if (image?.src) { window.__ursaDraws.push({ src: new URL(image.src).pathname, args }); if (window.__ursaDraws.length > 2000) window.__ursaDraws.splice(0, 1000); }
      return draw.call(this, image, ...args);
    };
  });
  return page;
}
async function open(page, owner) {
  await page.goto(`${origin}${prefix}index.html?owner=${owner}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.YautjaArchiveHost?.ready);
}
async function loaded(page, selector, expected) {
  await page.waitForFunction(selector => { const image = document.querySelector(selector); return image?.complete && image.naturalWidth > 0; }, selector);
  assert.deepEqual(await page.locator(selector).evaluate(image => [image.naturalWidth, image.naturalHeight]), [expected.width, expected.height]);
  assert.equal(await page.locator(selector).getAttribute("src"), expected.src);
}
async function capture(page, name) { const file = name + ".png"; await page.screenshot({ path: path.join(output, file) }); screenshots.push({ file, viewport: page.viewportSize() }); }
async function chapter(page, protagonist) {
  return page.evaluate(protagonist => {
    const api = window.__KOK_TEST__;
    for (const campaign of api.CONTENT.campaigns) {
      const index = campaign.chapters.findIndex(item => item.protagonist === protagonist);
      if (index < 0) continue;
      api.state.campaign = campaign.id; api.state.chapterIndex = index; api.state.roomIndex = 0;
      api.loadRoom(); return { campaign: campaign.id, chapter: campaign.chapters[index].id };
    }
    throw Error("No authored chapter for " + protagonist);
  }, protagonist);
}
const banks = page => page.evaluate("JSON.stringify({images:Object.fromEntries(Object.entries(images).map(([k,v])=>[k,v.src])),animations:Object.fromEntries(Object.entries(animImages).map(([k,v])=>[k,v.src])),support:Object.fromEntries(Object.entries(supportImages).map(([k,v])=>[k,v.src]))})");
const storage = page => page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage).sort())));

try {
  const page = await newPage("healthy"); await open(page, "ursa-reader-healthy");
  await page.waitForFunction(() => document.querySelector("[data-kok-ursa-profile-source]")?.dataset.loadState === "ready");
  await loaded(page, "#portrait", portrait);
  const panel = page.locator("[data-kok-ursa-profile-source]");
  assert.match(await panel.innerText(), /portrait candidat/); assert.match(await panel.innerText(), /validation artistique humaine ouvertes/);
  assert.equal(await panel.locator("a").count(), 5);
  const provenance = `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${portrait.provenanceCommit}/${portrait.provenancePath}`;
  assert.equal(await panel.getByRole("link", { name: "Provenance", exact: true }).getAttribute("href"), provenance);
  mark("profile-displays-native-ursa-candidate-with-immutable-provenance", { width: portrait.width, height: portrait.height, sha256: portrait.sha256, provenance });
  await capture(page, "ursa-profile-desktop");
  const beforeBanks = await banks(page), beforeStorage = await storage(page);
  await page.evaluate("window.YautjaArchiveHost.setPaused(true); window.__ursaStateBefore = JSON.stringify(window.__KOK_TEST__.state); for(let n=0;n<4;n++)renderIntel();");
  assert.equal(await page.evaluate(() => JSON.stringify(window.__KOK_TEST__.state)), await page.evaluate(() => window.__ursaStateBefore));
  assert.equal(await storage(page), beforeStorage); assert.equal(await banks(page), beforeBanks);
  await page.evaluate(() => window.YautjaArchiveHost.setPaused(false));
  assert.equal(await panel.count(), 1); mark("profile-refresh-preserves-simulation-image-banks-and-owner-save");

  for (const item of [{ label: "Image originale", ...portrait }, ...portrait.sourceReferences]) {
    const response = await page.request.get(origin + item.src); assert.equal(response.status(), 200); assert.equal(digest(await response.body()), item.sha256);
    const popupPromise = page.waitForEvent("popup"); await panel.getByRole("link", { name: item.id ? "Image originale" : item.label, exact: true }).click();
    const popup = await popupPromise; await popup.waitForLoadState("domcontentloaded");
    assert.equal(new URL(popup.url()).pathname, item.src);
    await popup.waitForFunction(() => document.querySelector("img")?.naturalWidth > 0);
    assert.deepEqual(await popup.locator("img").evaluate(image => [image.naturalWidth, image.naturalHeight]), [item.width, item.height]);
    await popup.close(); mark("profile-link-opens-exact-native-image", { src: item.src, sha256: item.sha256, width: item.width, height: item.height });
  }
  await page.bringToFront();
  await chapter(page, "Kenji"); assert.equal(await panel.count(), 0);
  assert.ok((await page.locator("#portrait").getAttribute("src")).endsWith("/assets/sprites/kenji.png"));
  assert.equal(await page.locator("#portrait").getAttribute("alt"), null);
  await chapter(page, "Oni"); assert.equal(await panel.count(), 0); assert.ok((await page.locator("#portrait").getAttribute("src")).endsWith("/assets/sprites/oni.png"));
  await chapter(page, "Warlord"); assert.equal(await panel.count(), 0); assert.ok((await page.locator("#portrait").getAttribute("src")).endsWith("/assets/sprites/warlord.png"));
  await chapter(page, "Ursa"); await loaded(page, "#portrait", portrait); assert.equal(await panel.count(), 1);
  mark("profile-switches-ursa-kenji-oni-warlord-without-leaking-portrait-or-alt");

  await page.locator("#startBtn").click(); if (await page.locator("#sceneContinue").isVisible()) await page.locator("#sceneContinue").click();
  await page.waitForFunction(() => window.__ursaDraws.some(draw => /\/assets\/animations\/ursa_(idle|walk)\.png$/.test(draw.src)));
  const ur = await page.evaluate(() => window.__ursaDraws.find(draw => /\/assets\/animations\/ursa_(idle|walk)\.png$/.test(draw.src)));
  assert.deepEqual(ur.args.slice(2, 4), [192, 192]);
  assert.equal(await page.evaluate(src => window.__ursaDraws.some(draw => draw.src === src), portrait.src), false);
  assert.equal(await banks(page), beforeBanks);
  mark("real-ursa-combat-retains-native-six-frame-sheet-without-portrait-substitution", { src: ur.src, frameWidth: 192 });
  const rewards = await page.evaluate(() => JSON.stringify(window.__KOK_TEST__.state.gallery)), saved = await storage(page);
  await page.locator("#galleryBtn").click();
  for (const item of [...selected, portrait]) {
    const selector = `[data-archive-film-portrait="${item.id}"] img`; await page.locator(selector).scrollIntoViewIfNeeded(); await loaded(page, selector, item);
    const response = await page.request.get(origin + item.src); assert.equal(digest(await response.body()), item.sha256);
    const figure = page.locator(`[data-archive-film-portrait="${item.id}"]`);
    const commit = item.provenanceCommit || "55814456bd4751b6a36c6f98aca3b09566f3b978";
    assert.equal(await figure.getByRole("link", { name: "Provenance", exact: true }).getAttribute("href"), `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${commit}/${item.provenancePath}`);
    mark("gallery-displays-exact-existing-portrait-and-provenance", { id: item.id, sha256: item.sha256, commit });
  }
  await capture(page, "ursa-gallery-desktop");
  await page.locator("#galleryClose").click(); await page.locator("#galleryBtn").click();
  assert.equal(await page.locator("[data-archive-film-portrait]").count(), 3);
  assert.equal(await page.evaluate(() => JSON.stringify(window.__KOK_TEST__.state.gallery)), rewards); assert.equal(await storage(page), saved);
  mark("gallery-reopens-without-duplicates-rewards-or-save-writes");
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const figure = page.locator('[data-archive-film-portrait="ursa"]'); await figure.scrollIntoViewIfNeeded();
    assert.equal(await figure.locator("a").count(), 5);
    const bounds = await figure.boundingBox(); assert.ok(bounds.width > 0 && bounds.x >= -1 && bounds.x + bounds.width <= width + 1);
    await capture(page, "ursa-gallery-" + width); mark("narrow-gallery-keeps-ursa-source-links-inside-viewport", { width, portraitWidth: bounds.width });
  }
  await page.setViewportSize({ width: 1440, height: 900 }); await page.locator("#galleryClose").click();
  await page.evaluate(() => window.YautjaArchiveHost.setPaused(true));
  const paused = await page.evaluate(() => window.__KOK_TEST__.state.time); await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => window.__KOK_TEST__.state.time), paused); await page.evaluate(() => window.YautjaArchiveHost.setPaused(false));
  await page.evaluate(() => window.YautjaArchiveHost.storage.setItem("ursa-qa-sentinel", "owner-a"));
  const other = await newPage("owner-isolation"); await open(other, "ursa-reader-other");
  assert.equal(await other.evaluate(() => window.YautjaArchiveHost.storage.getItem("ursa-qa-sentinel")), null);
  await other.close(); await page.bringToFront(); mark("reader-preserves-host-pause-and-owner-storage-isolation");
  await page.locator("#portrait").dispatchEvent("error");
  assert.equal(await panel.getAttribute("data-load-state"), "error"); assert.ok((await page.locator("#portrait").getAttribute("src")).endsWith("/assets/sprites/ursa.png"));
  mark("display-image-error-restores-delivered-v050-portrait"); await page.close();

  const broken = await newPage("invalid-png-fallback");
  await broken.route("**" + portrait.src, route => route.fulfill({ status: 200, contentType: "image/png", body: "intentional invalid PNG for fallback QA" }));
  await open(broken, "ursa-reader-invalid-png");
  await broken.waitForFunction(() => document.querySelector("[data-kok-ursa-profile-source]")?.dataset.loadState === "error");
  assert.ok((await broken.locator("#portrait").getAttribute("src")).endsWith("/assets/sprites/ursa.png"));
  await broken.waitForFunction(() => document.querySelector("#portrait").naturalWidth > 0);
  assert.match(await broken.locator("[data-kok-ursa-profile-status]").innerText(), /image V0.5 conservée/);
  assert.equal(await broken.locator("[data-kok-ursa-profile-source] a").count(), 5);
  assert.equal(await broken.evaluate(() => window.YautjaArchiveHost.ready), true);
  await capture(broken, "ursa-invalid-png-fallback"); mark("invalid-png-keeps-native-profile-and-source-links-without-failing-reader"); await broken.close();

  const slow = await newPage("delayed-portrait-identity"); let release, requested;
  const requestStarted = new Promise(resolve => { requested = resolve; });
  const wait = new Promise(resolve => { release = resolve; });
  await slow.route("**" + portrait.src, async route => { requested(); await wait; await route.fulfill({ status: 200, contentType: "image/png", body: await readFile(path.join(root, "public" + portrait.src)) }); });
  await open(slow, "ursa-reader-delayed"); await requestStarted;
  assert.equal(await slow.locator("[data-kok-ursa-profile-source]").getAttribute("data-load-state"), "loading");
  assert.ok((await slow.locator("#portrait").getAttribute("src")).endsWith("/assets/sprites/ursa.png"));
  await chapter(slow, "Kenji"); release(); await slow.waitForTimeout(100);
  assert.equal(await slow.locator("[data-kok-ursa-profile-source]").count(), 0);
  assert.ok((await slow.locator("#portrait").getAttribute("src")).endsWith("/assets/sprites/kenji.png"));
  await chapter(slow, "Ursa"); await slow.waitForFunction(() => document.querySelector("[data-kok-ursa-profile-source]")?.dataset.loadState === "ready");
  await loaded(slow, "#portrait", portrait); mark("delayed-load-never-applies-ursa-to-a-different-current-protagonist"); await slow.close();

  assert.deepEqual(errors, []); assert.deepEqual(httpErrors, []); report.status = "PASS";
} catch (error) { report.failure = error.stack || String(error); throw error; }
finally {
  await writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close(); await new Promise(resolve => server.close(resolve));
}
