// Real prepared players, original art and desktop CSP. Later-room positioning is an explicit QA fixture.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import { APP_ORIGIN, documentPolicy } from "../desktop/protocol.mjs";
import { prepareArchiveDlcRuntime } from "./prepare-archive-dlc-runtime.mjs";
import { FILM_READER_PORTRAITS } from "./lib/archive-film-visuals-20261204.mjs";

const output = process.env.FILM_VISUAL_QA_OUTPUT || "outputs/qa-film-static-portraits-20261204";
const ids = ["predator-2-1990", "killer-of-killers", "avp-2004-predator"];
const runtimeRoot = path.resolve(process.env.FILM_VISUAL_QA_RUNTIME || "public/game/dlc");
await prepareArchiveDlcRuntime({ ids, outputRoot: runtimeRoot }); await mkdir(output, { recursive: true });
const root = path.resolve("public"), inputs = [], checks = [], errors = [], httpErrors = [];
const inputFiles = new Map();
const digest = value => createHash("sha256").update(value).digest("hex");
async function pin(file, displayPath = file, kind = "repository") {
  const data = await readFile(file); inputs.push({ path: displayPath, kind, bytes: data.length, sha256: digest(data) }); inputFiles.set(displayPath, file);
}
async function pinTree(dir, displayDir) { for (const entry of await readdir(dir, { withFileTypes: true })) {
  const file = path.join(dir, entry.name), displayPath = path.join(displayDir, entry.name);
  if (entry.isDirectory()) await pinTree(file, displayPath); else if (entry.isFile()) await pin(file, displayPath, "prepared-runtime");
} }
for (const file of ["scripts/qa-film-visuals-20261204.mjs", "scripts/prepare-archive-dlc-runtime.mjs", "scripts/lib/archive-film-visuals-20261204.mjs", "scripts/lib/kok-ursa-profile-20261205.mjs", "scripts/lib/predator2-harrigan-portrait-20261205.mjs", "scripts/lib/avp-film-visuals-20261204.mjs", "app/game/data/archiveDlcCatalogue.json", "desktop/protocol.mjs", "dlc/predator-2-1990/recovered-art-v0.2.0/provenance.json", "dlc/killer-of-killers/recovered-art-through-v0.4.0/provenance.json", "dlc/killer-of-killers/recovered-art-through-v0.4.0/semantic-selection.json", "production/lost-assets-recovery-20261204/campaign-films/portrait-reuse.json", ...new Set(FILM_READER_PORTRAITS.map(portrait => portrait.provenancePath)), ...FILM_READER_PORTRAITS.map(portrait => "public" + portrait.src), ...FILM_READER_PORTRAITS.flatMap(portrait => (portrait.sourceReferences || []).map(reference => "public" + reference.src))]) await pin(file);
for (const id of ids) await pinTree(path.join(runtimeRoot, id), "public/game/dlc/" + id);
const report = { schema: "yautja.film-visual-recovery.browser.v1", status: "FAIL", inputs, checks, errors, httpErrors,
  preparedInputPaths: "Prepared-reader inputs use their public route as logical path, including when a temporary runtime root is supplied.",
  scope: "Real prepared Predator 2 V0.3, Killer of Killers V0.5 and AVP V0.5 players under desktop CSP. Three historical static portraits and the Ursa/Harrigan candidates loaded from their original public paths with response hashes verified. Real start/codex/buttons and movement; native drawImage calls observed. Later chapters/rooms use existing QA state access, not a campaign playthrough. Bridge owner storage/pause checked. Does not certify completed campaigns, film fidelity, or new artistic animation quality." };
let origin;
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml" };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (pathname === "/favicon.ico") { res.writeHead(204); res.end(); return; }
    const prepared = pathname.startsWith("/game/dlc/"), base = prepared ? runtimeRoot : root;
    const file = path.resolve(base, "." + (prepared ? pathname.slice("/game/dlc".length) : pathname));
    if (!file.startsWith(base + path.sep)) { res.writeHead(403); res.end(); return; }
    if (pathname.endsWith(".html")) res.setHeader("Content-Security-Policy", documentPolicy(APP_ORIGIN + pathname).replaceAll(APP_ORIGIN, origin));
    const bytes = await readFile(file); res.setHeader("Content-Type", mime[path.extname(file)] || "application/octet-stream"); res.end(bytes);
  } catch { res.writeHead(404); res.end("missing"); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve)); origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
let page;
const mark = (name, details = {}) => { checks.push({ name, ...details }); console.log(JSON.stringify({ passed: true, name, ...details })); };
async function fresh(id) {
  if (page) await page.close();
  page = await context.newPage(); page.setDefaultTimeout(15000);
  page.on("pageerror", error => errors.push({ id, message: error.message }));
  page.on("console", message => { if (message.type() === "error") errors.push({ id, message: message.text() }); });
  page.on("response", response => { if (response.status() >= 400) httpErrors.push({ id, path: new URL(response.url()).pathname, status: response.status() }); });
  await page.addInitScript(() => {
    window.__filmDraws = [];
    const original = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
      if (image?.src) {
        window.__filmDraws.push({ src: new URL(image.src).pathname, args, width: image.naturalWidth, height: image.naturalHeight });
        if (window.__filmDraws.length > 2000) window.__filmDraws.splice(0, 1000);
      }
      return original.call(this, image, ...args);
    };
  });
  await page.goto(`${origin}/game/dlc/${id}/index.html?owner=film-art-qa-owner`);
  await page.waitForFunction(() => window.YautjaArchiveHost?.ready);
}
async function drawn(suffix) { await page.waitForFunction(path => window.__filmDraws.some(draw => draw.src.endsWith(path)), suffix); }
async function clearDraws() { await page.evaluate(() => { window.__filmDraws.length = 0; }); }
async function screenshot(name) { await page.screenshot({ path: path.join(output, name + ".png"), fullPage: false }); }
async function fixedPortraits(packId) {
  const selected = FILM_READER_PORTRAITS.filter(portrait => portrait.packId === packId);
  const section = page.locator("[data-archive-film-portraits]"); assert.equal(await section.count(), 1);
  assert.equal(await section.locator("[data-archive-film-portrait]").count(), selected.length);
  for (const portrait of selected) {
    const figure = section.locator(`[data-archive-film-portrait="${portrait.id}"]`), image = figure.locator("img");
    await image.scrollIntoViewIfNeeded();
    await page.waitForFunction(id => {
      const image = document.querySelector(`[data-archive-film-portrait="${id}"] img`); return image?.complete && image.naturalWidth > 0;
    }, portrait.id);
    assert.deepEqual(await image.evaluate(image => [image.naturalWidth, image.naturalHeight]), [portrait.width, portrait.height]);
    assert.equal(await image.getAttribute("src"), portrait.src);
    assert.equal(await figure.getAttribute("data-source-sha256"), portrait.sha256);
    assert.equal(await figure.getByRole("link", { name: "Image source", exact: true }).getAttribute("href"), portrait.src);
    assert.equal(await figure.getByRole("link", { name: portrait.referenceLabel, exact: true }).getAttribute("href"), portrait.referenceUrl);
    const response = await page.request.get(origin + portrait.src); assert.equal(response.status(), 200);
    assert.equal(digest(await response.body()), portrait.sha256);
    mark("existing-static-portrait-loads-original-pixels", { packId, id: portrait.id, src: portrait.src, width: portrait.width, height: portrait.height, sha256: portrait.sha256 });
  }
  assert.match(await section.innerText(), /Fidélité artistique 1:1 non certifiée/);
  assert.equal(await page.evaluate(() => window.__filmDraws.some(draw => /\/game\/sprites\/(?:v5\/film-plates|v44\/user-hunters)\//.test(draw.src))), false,
    "The consultation portraits never become a combat animation or a wounded actor");
  await section.scrollIntoViewIfNeeded(); await screenshot(packId + "-existing-static-portraits");
}
async function kokRoom(selector) {
  const selected = await page.evaluate(selector => {
    const api = window.__KOK_TEST__, campaign = api.CONTENT.campaigns.find(campaign => campaign.id === (selector.campaign || "human"));
    for (let ci = 0; ci < campaign.chapters.length; ci++) {
      const chapter = campaign.chapters[ci];
      const ri = chapter.rooms.findIndex(room => selector.boss ? room.boss === selector.boss && room.mode !== "flight" : room.theme === selector.theme);
      if (ri < 0) continue;
      api.state.campaign = campaign.id; api.state.chapterIndex = ci; api.state.roomIndex = ri; api.state.started = true; api.state.paused = false;
      api.loadRoom(); return { chapter: chapter.id, room: chapter.rooms[ri].id, theme: chapter.rooms[ri].theme };
    }
    throw new Error("No authored QA room " + JSON.stringify(selector));
  }, selector);
  await clearDraws(); return selected;
}
async function ownerAndPause(id) {
  await page.evaluate(() => { window.YautjaArchiveHost.storage.setItem("visual-qa-sentinel", "owner-A"); window.YautjaArchiveHost.setPaused(true); });
  const before = await page.evaluate(() => document.querySelector("canvas").toDataURL());
  await page.waitForTimeout(140); assert.equal(await page.evaluate(() => document.querySelector("canvas").toDataURL()), before);
  await page.evaluate(() => window.YautjaArchiveHost.setPaused(false));
  const other = await page.context().newPage();
  await other.goto(`${origin}/game/dlc/${id}/index.html?owner=film-art-other-owner`);
  await other.waitForFunction(() => window.YautjaArchiveHost?.ready);
  assert.equal(await other.evaluate(() => window.YautjaArchiveHost.storage.getItem("visual-qa-sentinel")), null);
  await other.evaluate(() => window.YautjaArchiveHost.storage.clear()); await other.close();
  assert.equal(await page.evaluate(() => window.YautjaArchiveHost.storage.getItem("visual-qa-sentinel")), "owner-A");
  mark(id + "-host-pause-and-owner-storage-isolation");
}

try {
  await fresh("predator-2-1990");
  await page.locator('[data-archive-action="start-human"]').click(); await page.locator('[data-archive-action="begin"]').click();
  const x = await page.evaluate(() => window.__predator2.state.player.x);
  await page.keyboard.down("ArrowRight"); await page.waitForTimeout(120); await page.keyboard.up("ArrowRight");
  assert.ok(await page.evaluate(start => window.__predator2.state.player.x > start + 5, x));
  await page.keyboard.press("KeyR"); await drawn("/assets/props/harrigan-shotgun.svg");
  mark("predator2-real-start-movement-and-selected-weapon-card");
  assert.equal(await page.evaluate(() => window.__filmDraws.some(draw => /\/assets\/(sprites|environment)\//.test(draw.src))), false);
  await screenshot("predator2-native-scene-inventory-card");
  mark("predator2-original-world-rendering-preserved-no-proxy-substitution");
  await page.keyboard.press("Escape"); await page.locator('[data-archive-action="codex"]').click();
  assert.match(await page.locator("#overlay .card > p").first().innerText(), /Les dessins historiques sont originaux et schématiques/);
  await fixedPortraits("predator-2-1990");
  await page.locator('[data-archive-action="menu"]').click(); await page.locator('[data-archive-action="codex"]').click();
  assert.equal(await page.locator('[data-archive-film-portrait="city-hunter"]').count(), 1);
  assert.match(await page.locator('[data-archive-film-portrait="city-hunter"]').innerText(), /adaptation NECA/);
  assert.equal(await page.locator('[data-archive-film-portrait="harrigan"]').count(), 1);
  mark("predator2-codex-reopens-neca-and-harrigan-portraits-with-source-provenance");
  await page.locator("[data-predator2-recovered-art] summary").click();
  const recovered = page.locator("[data-predator2-recovered-art] img"); assert.equal(await recovered.count(), 46);
  for (const image of await recovered.all()) await image.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => [...document.querySelectorAll("[data-predator2-recovered-art] img")].every(image => image.complete && image.naturalWidth > 0));
  await page.locator("[data-predator2-recovered-art] summary").scrollIntoViewIfNeeded(); await screenshot("predator2-recovered-source-gallery");
  mark("predator2-all-46-source-images-visible-in-codex"); await ownerAndPause("predator-2-1990");

  await fresh("killer-of-killers"); await page.locator("#startBtn").click();
  if (await page.locator("#sceneContinue").isVisible()) await page.locator("#sceneContinue").click();
  await drawn("/assets/support/anders_walk.png");
  const supportCrop = await page.evaluate(() => window.__filmDraws.find(draw => draw.src.endsWith("/anders_walk.png")));
  assert.equal(supportCrop.width, 512); assert.equal(supportCrop.height, 128); assert.deepEqual(supportCrop.args.slice(2, 4), [128, 128]);
  const kx = await page.evaluate(() => window.__KOK_TEST__.state.player.x);
  await page.keyboard.down("ArrowRight"); await page.waitForTimeout(100); await page.keyboard.up("ArrowRight");
  assert.ok(await page.evaluate(start => window.__KOK_TEST__.state.player.x > start + 3, kx));
  mark("kok-real-start-movement-and-native-support-animation", { frameWidth: 128, frames: 4 });
  for (const [boss, slug, frameWidth] of [["Grendel", "grendel", 192], ["Oni", "oni", 192], ["Back Biter", "backbiter", 128], ["Warlord", "warlord", 192]]) {
    const selected = await kokRoom({ boss });
    await page.waitForFunction(slug => window.__filmDraws.some(draw => new RegExp("/" + slug + "_(idle|walk|attack|hurt)\\.png$").test(draw.src)), slug);
    const draw = await page.evaluate(slug => window.__filmDraws.find(draw => new RegExp("/" + slug + "_(idle|walk|attack|hurt)\\.png$").test(draw.src)), slug);
    assert.deepEqual(draw.args.slice(2, 4), [frameWidth, frameWidth]);
    if (slug === "grendel" || slug === "backbiter") await screenshot("kok-" + slug + "-existing-art");
    mark("kok-named-ground-boss-uses-delivered-art", { boss, ...selected, frameWidth });
  }
  for (const [theme, asset] of [["snow_tower", "zoran_fortress"], ["japan_garden", "japan_garden"], ["japan_dawn", "kawakami_day"]]) {
    const selected = await kokRoom({ theme }); await drawn(`/assets/backgrounds/${asset}.svg`);
    mark("kok-room-specific-existing-background", { ...selected, asset });
  }
  await kokRoom({ theme: "yautja_vault" });
  for (const id of ["naru", "harrigan", "dutch"]) await drawn(`/assets/support/${id}.png`);
  await screenshot("kok-cryo-existing-portraits"); mark("kok-three-cryo-stills-and-original-fourth-placeholder");
  const rewards = await page.evaluate(() => JSON.stringify(window.__KOK_TEST__.state.gallery));
  await page.locator("#galleryBtn").click(); await fixedPortraits("killer-of-killers");
  await page.locator("#galleryClose").click(); await page.locator("#galleryBtn").click();
  assert.equal(await page.locator('[data-archive-film-portrait="oni"]').count(), 1);
  assert.equal(await page.locator('[data-archive-film-portrait="warlord"]').count(), 1);
  assert.equal(await page.locator('[data-archive-film-portrait="ursa"]').count(), 1);
  assert.equal(await page.evaluate(() => JSON.stringify(window.__KOK_TEST__.state.gallery)), rewards);
  mark("kok-gallery-reopens-three-fixed-portraits-without-adding-rewards");
  await page.locator("[data-kok-recovered-art] summary").click();
  const kokSources = page.locator("[data-kok-recovered-art] img"); assert.equal(await kokSources.count(), 56);
  for (const image of await kokSources.all()) await image.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => [...document.querySelectorAll("[data-kok-recovered-art] img")].every(image => image.complete && image.naturalWidth > 0));
  await page.locator("[data-kok-recovered-art] summary").scrollIntoViewIfNeeded(); await screenshot("kok-recovered-source-gallery");
  mark("kok-56-final-source-files-for-28-omitted-subjects-visible-in-gallery");
  await ownerAndPause("killer-of-killers");

  await fresh("avp-2004-predator"); await page.locator("#menu-codex").click();
  const gallery = page.locator("[data-archive-avp-visuals]"); assert.equal(await gallery.count(), 1);
  for (const details of await gallery.locator("details").all()) {
    await details.locator("summary").click(); await page.waitForTimeout(100); assert.equal(await details.getAttribute("open"), "");
    for (const image of await details.locator("img").all()) await image.scrollIntoViewIfNeeded();
  }
  assert.equal(await gallery.locator("img").count(), 68);
  await page.waitForFunction(() => [...document.querySelectorAll("[data-archive-avp-visuals] img")].every(image => image.complete && image.naturalWidth > 0));
  await gallery.locator("summary").first().scrollIntoViewIfNeeded(); await screenshot("avp-recovered-source-gallery");
  mark("avp-real-codex-opens-68-existing-studies-under-desktop-csp");
  await ownerAndPause("avp-2004-predator");

  for (const input of inputs) assert.equal(digest(await readFile(inputFiles.get(input.path))), input.sha256, "Input changed during QA: " + input.path);
  assert.deepEqual(errors, []); assert.deepEqual(httpErrors, []); report.status = "PASS";
} catch (error) {
  report.failure = String(error.stack || error); if (page) await screenshot("failure").catch(() => {}); throw error;
} finally {
  await writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close(); await new Promise(resolve => server.close(resolve));
}
