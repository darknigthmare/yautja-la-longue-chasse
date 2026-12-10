// Real prepared Predator 2 V0.3 Codex; this does not certify a campaign playthrough or artistic fidelity.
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
import { PREDATOR2_HARRIGAN_READER_PORTRAIT_20261205 as portrait } from "./lib/predator2-harrigan-portrait-20261205.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const output = path.resolve(process.env.HARRIGAN_READER_QA_OUTPUT || path.join(root, "production/kok-ursa-reader-20261205/predator2-browser"));
const catalogue = JSON.parse(await readFile(path.join(root, "app/game/data/archiveDlcCatalogue.json"), "utf8"));
const pack = catalogue.find(item => item.id === "predator-2-1990"), files = await buildArchiveDlcFiles(pack);
const city = FILM_STATIC_PORTRAITS_20261204.find(item => item.id === "city-hunter");
const digest = value => createHash("sha256").update(value).digest("hex"), checks = [], inputs = [], errors = [], httpErrors = [], screenshots = [];
const mark = (name, details = {}) => { checks.push({ name, ...details }); console.log(JSON.stringify({ passed: true, name, ...details })); };
for (const file of ["scripts/qa-predator2-harrigan-reader-20261205.mjs", "scripts/prepare-archive-dlc-runtime.mjs", "scripts/lib/archive-film-visuals-20261204.mjs", "scripts/lib/predator2-harrigan-portrait-20261205.mjs", "desktop/protocol.mjs", "app/game/data/archiveDlcCatalogue.json", "app/game/data/predator2HarriganPortraitRecovery20261205.json", portrait.provenancePath, "public" + portrait.src, "public" + portrait.sourceReferences[0].src, "public" + city.src, pack.sourceRoot + "/" + pack.entry]) {
  const bytes = await readFile(path.join(root, file)); inputs.push({ path: file, bytes: bytes.length, sha256: digest(bytes) });
}
const report = { schema: "yautja.predator2-harrigan-reader.browser.20261205.v1", status: "FAIL", inputs,
  preparedRuntime: JSON.parse(files.get("installed.json")), checks, screenshots, errors, httpErrors,
  scope: "Real prepared Predator 2 V0.3 reader under desktop CSP: human start/movement, original weapon card, Codex candidate and exact reference links, unchanged City Hunter, reopen without save writes, and Codex at 390/320 px. Harrigan remains a static head-and-shoulders candidate; no combat actor, weapon, new animation, human artistic approval or completed campaign is claimed.",
};
await mkdir(output, { recursive: true });
let origin;
const prefix = "/game/dlc/predator-2-1990/", mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpeg": "image/jpeg" };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (pathname === "/favicon.ico") { res.writeHead(204); res.end(); return; }
    let bytes;
    if (pathname.startsWith(prefix)) { bytes = files.get(pathname.slice(prefix.length)); if (bytes === undefined) throw Error("Missing prepared file"); }
    else {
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
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage();
page.setDefaultTimeout(15000);
page.on("pageerror", error => errors.push(error.message));
page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
page.on("response", response => { if (response.status() >= 400) httpErrors.push({ path: new URL(response.url()).pathname, status: response.status() }); });
await page.addInitScript(() => {
  window.__harriganDraws = [];
  const draw = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
    if (image?.src) { window.__harriganDraws.push(new URL(image.src).pathname); if (window.__harriganDraws.length > 2000) window.__harriganDraws.splice(0, 1000); }
    return draw.call(this, image, ...args);
  };
});
async function capture(name) { const file = name + ".png"; await page.screenshot({ path: path.join(output, file) }); screenshots.push({ file, viewport: page.viewportSize() }); }
const storage = () => page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage).sort())));

try {
  await page.goto(`${origin}${prefix}index.html?owner=harrigan-reader-qa`);
  await page.waitForFunction(() => window.YautjaArchiveHost?.ready);
  await page.locator('[data-archive-action="start-human"]').click(); await page.locator('[data-archive-action="begin"]').click();
  const x = await page.evaluate(() => window.__predator2.state.player.x);
  await page.keyboard.down("ArrowRight"); await page.waitForTimeout(120); await page.keyboard.up("ArrowRight");
  assert.ok(await page.evaluate(x => window.__predator2.state.player.x > x + 5, x));
  await page.keyboard.press("KeyR"); await page.waitForFunction(() => window.__harriganDraws.some(src => src.endsWith("/assets/props/harrigan-shotgun.svg")));
  assert.equal(await page.evaluate(src => window.__harriganDraws.includes(src), portrait.src), false);
  mark("human-start-movement-and-native-weapon-card-preserved-without-portrait-in-combat"); await capture("predator2-native-weapon-card");
  await page.keyboard.press("Escape"); const saved = await storage();
  await page.locator('[data-archive-action="codex"]').click();
  assert.equal(await page.locator("[data-archive-film-portrait]").count(), 2);
  for (const item of [city, portrait]) {
    const figure = page.locator(`[data-archive-film-portrait="${item.id}"]`), image = figure.locator("img"); await image.scrollIntoViewIfNeeded();
    await page.waitForFunction(id => { const image = document.querySelector(`[data-archive-film-portrait="${id}"] img`); return image?.complete && image.naturalWidth > 0; }, item.id);
    assert.deepEqual(await image.evaluate(image => [image.naturalWidth, image.naturalHeight]), [item.width, item.height]);
    assert.equal(await image.getAttribute("src"), item.src); assert.equal(await figure.getAttribute("data-source-sha256"), item.sha256);
    const response = await page.request.get(origin + item.src); assert.equal(response.status(), 200); assert.equal(digest(await response.body()), item.sha256);
    mark("codex-portrait-loads-native-source", { id: item.id, src: item.src, sha256: item.sha256, width: item.width, height: item.height });
  }
  const card = page.locator('[data-archive-film-portrait="harrigan"]');
  assert.match(await card.innerText(), /Portrait candidat · nouvelle génération/); assert.match(await card.innerText(), /Validation artistique humaine et fidélité 1:1 ouvertes/);
  assert.equal(await card.getByRole("link", { name: "Provenance", exact: true }).count(), 0);
  assert.equal(await card.locator('[data-provenance-status="source-fingerprint"]').getAttribute("open"), null);
  await card.getByText("Identité et provenance", { exact: true }).click(); assert.match(await card.innerText(), new RegExp(portrait.sha256));
  await card.getByText("Identité et provenance", { exact: true }).click();
  const cityLink = page.locator('[data-archive-film-portrait="city-hunter"]').getByRole("link", { name: "Provenance", exact: true });
  assert.equal(await cityLink.getAttribute("href"), "https://github.com/darknigthmare/yautja-la-longue-chasse/blob/55814456bd4751b6a36c6f98aca3b09566f3b978/" + city.provenancePath);
  mark("candidate-status-and-collapsed-fingerprint-shown-without-invented-git-provenance");
  await card.scrollIntoViewIfNeeded(); await capture("harrigan-codex-desktop");
  for (const item of [{ ...portrait, label: "Image source" }, ...portrait.sourceReferences]) {
    const response = await page.request.get(origin + item.src); assert.equal(digest(await response.body()), item.sha256);
    const popupPromise = page.waitForEvent("popup"); await card.getByRole("link", { name: item.label, exact: true }).click();
    const popup = await popupPromise; await popup.waitForLoadState("domcontentloaded"); assert.equal(new URL(popup.url()).pathname, item.src);
    await popup.waitForFunction(() => document.querySelector("img")?.naturalWidth > 0);
    assert.deepEqual(await popup.locator("img").evaluate(image => [image.naturalWidth, image.naturalHeight]), [item.width, item.height]);
    await popup.close(); mark("codex-link-opens-native-original-or-film-reference", { src: item.src, sha256: item.sha256 });
  }
  assert.equal(await card.getByRole("link", { name: portrait.referenceLabel, exact: true }).getAttribute("href"), portrait.referenceUrl);
  await page.bringToFront(); await page.locator('[data-archive-action="menu"]').click(); await page.locator('[data-archive-action="codex"]').click();
  assert.equal(await page.locator('[data-archive-film-portrait="harrigan"]').count(), 1);
  assert.equal(await page.locator('[data-archive-film-portrait="city-hunter"]').count(), 1); assert.equal(await storage(), saved);
  mark("codex-reopens-without-duplicate-portraits-or-save-writes");
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 }); await card.scrollIntoViewIfNeeded();
    const bounds = await card.boundingBox(); assert.ok(bounds.width > 0 && bounds.x >= -1 && bounds.x + bounds.width <= width + 1);
    assert.equal(await card.locator("a").count(), 3); await capture("harrigan-codex-" + width);
    await card.getByText("Identité et provenance", { exact: true }).scrollIntoViewIfNeeded(); await capture("harrigan-codex-sources-" + width);
    mark("narrow-codex-keeps-portrait-and-source-links-inside-viewport", { width, portraitWidth: bounds.width });
  }
  assert.equal(await page.evaluate(src => window.__harriganDraws.includes(src), portrait.src), false);
  assert.deepEqual(errors, []); assert.deepEqual(httpErrors, []); report.status = "PASS";
} catch (error) { report.failure = error.stack || String(error); throw error; }
finally { await writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n"); await browser.close(); await new Promise(resolve => server.close(resolve)); }
