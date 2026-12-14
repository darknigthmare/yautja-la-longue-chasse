#!/usr/bin/env node
/**
 * ISLES-HUD-BIOMASK-V2 browser recipe: production IslesModeV1 (archipelago) bundled with esbuild, served
 * locally, driven in Chromium. JPEG captures (quality 80) at 1280×720, 1920×1080 and 844×390 (touch) into
 * production/qa/evidence/isles-hud-biomask-20261215/: default screen, contextual card, État and Contrats
 * drawers, ability bar, key help, full HUD. Assertions: no overlap between the elements visible by default,
 * at least 70 % of the 1280×720 screen clear (sum of the visible HUD rectangles), no page error.
 *
 * /game and /audio are served read-only from ISLES_ASSET_ROOT (default: ../yautja-la-longue-chasse/public),
 * because this worktree is a partial checkout.
 */
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile, mkdir, writeFile, stat} from "node:fs/promises";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {build} from "esbuild";

const require = createRequire(import.meta.url);
const {chromium} = require("playwright");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, process.env.ISLES_HUD_OUTPUT ?? "production/qa/evidence/isles-hud-biomask-20261215");
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? resolve(root, "../yautja-la-longue-chasse/public"));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-hud-v2", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".svg": "image/svg+xml", ".ktx2": "image/ktx2"};
const missing = new Set();
const server = createServer(async (req, res) => {
  const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const file = resolve(assets, "." + url);
    try { if (!(await stat(file)).isFile()) throw new Error("dir"); res.writeHead(200, {"content-type": types[extname(file)] ?? "application/octet-stream"}); res.end(await readFile(file)); }
    catch { missing.add(url); res.writeHead(404); res.end(); }
    return;
  }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"});
    res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000;color:#eee;font-family:system-ui}:root{--font-display:"Arial Narrow","Roboto Condensed",sans-serif;--font-body:Inter,system-ui,sans-serif}</style><div id="root"></div><script src="/fixture.js"></script>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;
const report = {story: "ISLES-HUD-BIOMASK-V2", startedAt: new Date().toISOString(), checks: [], captures: [], errors: []};
let browser, page, failure;
const check = async (name, run) => { const evidence = await run(); report.checks.push({name, status: "PASS", evidence}); console.log("PASS " + name, JSON.stringify(evidence).slice(0, 400)); };
const capture = async (target, name) => { await target.screenshot({path: resolve(out, name + ".jpg"), type: "jpeg", quality: 80}); report.captures.push(name + ".jpg"); };
const settle = (target, ms) => target.waitForTimeout(ms);
const canvas = target => target.locator('[data-isles-play-v1] > canvas[tabindex="0"]');

/** Visible HUD rectangles of the default screen, by stable hook, and the measures of the recipe. */
const measure = target => target.evaluate(() => {
  const pick = [
    ...document.querySelectorAll("[data-isles-play-v1] > header > *"),
    ...document.querySelectorAll("[data-isles-hud-v1] [data-group]"),
    ...document.querySelectorAll("[data-isles-hud-rail]"),
    ...document.querySelectorAll("[data-isles-hud-context-stack] > *"),
    ...document.querySelectorAll("[data-isles-fps-footer] > :not([data-isles-hud-context-stack]):not([aria-label='Commandes de chasse'])"),
    ...document.querySelectorAll("[data-isles-fps-footer] > [aria-label='Commandes de chasse'] > :not([data-isles-hud-ability-bar])"),
    ...document.querySelectorAll("[data-isles-fps-footer] [data-isles-hud-ability-bar], [data-isles-fps-footer] [data-isles-biomask-panel]"),
    ...document.querySelectorAll("[data-isles-play-v1] details[data-isles-hud-drawer-panel], [data-isles-bible], [data-isles-suite-toggle], [data-isles-suite-objective], [data-isles-suite-radio], [data-isles-suite-subtitle], [data-isles-suite-boss], [data-isles-suite-trial], [data-isles-scene], [data-isles-hud-caption], [data-isles-hud-banner], [data-isles-hud-notices], [data-isles-hud-abilities-toggle]"),
  ];
  const seen = new Set(), rects = [];
  for (const el of pick) {
    if (seen.has(el)) continue; seen.add(el);
    const style = getComputedStyle(el), r = el.getBoundingClientRect();
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0 || r.width < 1 || r.height < 1) continue;
    // A container whose children are measured on their own (fieldControls without a shown bar) is skipped when it is only padding.
    rects.push({name: (el.getAttribute("aria-label") ?? Object.keys(el.dataset ?? {})[0] ?? el.tagName) + ":" + (el.textContent ?? "").trim().slice(0, 24),
      left: r.left, top: r.top, width: r.width, height: r.height});
  }
  const vw = innerWidth, vh = innerHeight;
  let used = 0;
  for (const r of rects) { const w = Math.min(r.left + r.width, vw) - Math.max(r.left, 0), h = Math.min(r.top + r.height, vh) - Math.max(r.top, 0); if (w > 0 && h > 0) used += w * h; }
  const overlaps = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b = rects[j];
    if (a.left < b.left + b.width - 1 && b.left < a.left + a.width - 1 && a.top < b.top + b.height - 1 && b.top < a.top + a.height - 1) overlaps.push([a.name, b.name]);
  }
  // Centre of the screen around the hunter (40 % × 40 %): no HUD box may cross it (the visor reticle is decoration, not listed).
  const zone = {left: vw * 0.3, top: vh * 0.3, right: vw * 0.7, bottom: vh * 0.7};
  const centre = rects.filter(r => r.left < zone.right && zone.left < r.left + r.width && r.top < zone.bottom && zone.top < r.top + r.height).map(r => r.name);
  const play = document.querySelector("[data-isles-play-v1]");
  return {viewport: vw + "x" + vh, centre, clear: Math.round((1 - used / (vw * vh)) * 1000) / 10, rects: rects.map(r => r.name + " @" + [r.left, r.top, r.width, r.height].map(Math.round).join(",")), overlaps,
    layout: play?.dataset.islesHudLayout, drawer: play?.dataset.islesHudDrawer, abilities: play?.dataset.islesHudAbilities, device: play?.dataset.islesHudDevice};
});

async function enterWorld(target) {
  await target.goto(origin);
  await target.locator("[data-isles-start=world]").click({timeout: 60000});
  await target.waitForFunction(() => window.__islesV1?.kind === "world" && document.querySelector("[data-isles-hud-v1]"), null, {timeout: 120000});
  await target.locator("[data-isles-place]").waitFor({timeout: 60000});
  await settle(target, 3000);
}

try {
  browser = await chromium.launch();
  const context = await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1});
  page = await context.newPage();
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource|WebGL|GPU stall/.test(message.text())) report.errors.push(message.text()); });
  await enterWorld(page);
  await canvas(page).click({position: {x: 640, y: 400}});
  await settle(page, 1500);

  await check("1280×720 default Bio-mask screen: no overlap, ≥ 70 % clear", async () => {
    const m = await measure(page);
    assert.equal(m.layout, "biomask"); assert.equal(m.drawer, "none"); assert.equal(m.abilities, "hidden");
    assert.deepEqual(m.overlaps, [], "default elements do not overlap");
    assert.ok(m.clear >= 70, "clear " + m.clear + " %");
    assert.deepEqual(m.centre, [], "centre of the screen free of HUD boxes");
    assert.equal(await page.locator("[data-isles-action]").first().isVisible(), false, "ability buttons hidden on keyboard");
    assert.equal(await page.locator("aside[aria-label='État du chasseur']").isVisible(), false, "État drawer closed");
    await capture(page, "1280-01-defaut");
    return m;
  });

  await check("contextual card or prompt appears while it serves", async () => {
    // The archipelago opens on the Verdant altar: its contracts prompt is contextual. Otherwise a target card: leap aim.
    let card = await page.locator("[data-isles-hud-context-stack] > *").first().isVisible().catch(() => false);
    if (!card) { await page.keyboard.down("b"); await settle(page, 700); card = await page.locator("[data-isles-hud-context-stack] > *").first().isVisible().catch(() => false); }
    const texts = await page.locator("[data-isles-hud-context-stack] > *").allTextContents();
    assert.ok(card, "a contextual card is visible");
    await capture(page, "1280-02-contextuel");
    await page.keyboard.up("b").catch(() => {});
    await settle(page, 600);
    return {texts};
  });

  await check("État drawer (F2) shows the detailed status, then closes with Escape", async () => {
    await page.keyboard.press("F2");
    await page.locator("aside[aria-label='État du chasseur']").waitFor({timeout: 5000});
    assert.ok(await page.locator("[data-isles-weather]").isVisible());
    assert.ok(await page.locator("[data-isles-biomask-panel]").isVisible());
    assert.ok(await page.locator("[data-isles-position]").isVisible());
    await settle(page, 300);
    await capture(page, "1280-03-tiroir-etat");
    const m = await measure(page);
    await page.keyboard.press("Escape");
    await settle(page, 300);
    const after = await page.evaluate(() => ({drawer: document.querySelector("[data-isles-play-v1]").dataset.islesHudDrawer, paused: document.querySelector("[data-isles-play-v1]").dataset.islesPaused}));
    assert.deepEqual(after, {drawer: "none", paused: "false"}, "Escape closes the drawer before pausing");
    return {drawer: m.drawer, after};
  });

  await check("Contrats drawer (F3) and the rail button", async () => {
    await page.locator("[data-isles-hud-drawer-toggle=contrats]").click();
    await page.locator("[data-isles-hunt-board]").waitFor({timeout: 5000});
    assert.equal(await page.locator("[data-isles-hud-drawer-toggle=contrats]").getAttribute("aria-expanded"), "true");
    await settle(page, 300);
    await capture(page, "1280-04-tiroir-contrats");
    await page.keyboard.press("F3");
    await settle(page, 200);
    assert.equal(await page.locator("[data-isles-hunt-board]").isVisible(), false);
    return {board: (await page.locator("[data-isles-hunt-board]").textContent()).slice(0, 120)};
  });

  await check("ability bar shows while ² (Backquote) is held, and its buttons act", async () => {
    await canvas(page).click({position: {x: 640, y: 400}});
    await page.keyboard.down("Backquote");
    await page.locator("[data-isles-action=KeyX]").waitFor({timeout: 3000});
    await settle(page, 250);
    await capture(page, "1280-05-aptitudes");
    const count = await page.locator("[data-isles-hud-ability-bar] button:visible").count();
    const before = await page.evaluate(() => window.__islesV1.vision?.());
    await page.locator("[data-isles-action=KeyX]").click();
    await page.waitForFunction(was => window.__islesV1.vision?.() !== was, before, {timeout: 5000});
    const after = await page.evaluate(() => window.__islesV1.vision?.());
    await page.keyboard.up("Backquote");
    await settle(page, 200);
    assert.equal(await page.locator("[data-isles-action=KeyX]").isVisible(), false);
    return {visibleButtons: count, vision: [before, after]};
  });

  await check("key help (F1)", async () => {
    await page.keyboard.press("F1");
    await page.locator("[data-isles-hud-help]").waitFor({timeout: 3000});
    assert.ok(await page.locator("[data-isles-fps-footer] p kbd").first().isVisible());
    await capture(page, "1280-06-aide-touches");
    await page.keyboard.press("F1");
    return {help: (await page.locator("[data-isles-hud-help]").textContent()).trim()};
  });

  await check("1920×1080 default screen", async () => {
    await page.setViewportSize({width: 1920, height: 1080});
    await settle(page, 1200);
    const m = await measure(page);
    assert.deepEqual(m.overlaps, []);
    assert.deepEqual(m.centre, [], "centre of the screen free of HUD boxes");
    await capture(page, "1920-01-defaut");
    return {clear: m.clear, overlaps: m.overlaps, centre: m.centre};
  });

  await check("full HUD preference from the pause menu", async () => {
    await page.setViewportSize({width: 1280, height: 720});
    await page.keyboard.press("Escape");
    await page.locator("[data-isles-hud-settings] input[value=full]").check();
    await page.getByRole("button", {name: "Reprendre la chasse"}).click();
    await settle(page, 1200);
    const m = await measure(page);
    assert.equal(m.layout, "full"); assert.equal(m.abilities, "shown");
    assert.ok(await page.locator("aside[aria-label='État du chasseur']").isVisible());
    await capture(page, "1280-07-hud-complet");
    const stored = await page.evaluate(() => localStorage.getItem("yautja.isles.hud.v1"));
    assert.match(stored, /"layout":"full"/);
    await page.keyboard.press("Escape");
    await page.locator("[data-isles-hud-settings] input[value=biomask]").check();
    await page.getByRole("button", {name: "Reprendre la chasse"}).click();
    return {clear: m.clear, stored};
  });
  await context.close();

  await check("844×390 touch: ability bar and move pad visible, drawers by the rail", async () => {
    const touch = await browser.newContext({viewport: {width: 844, height: 390}, deviceScaleFactor: 1, hasTouch: true, isMobile: true});
    const p = await touch.newPage();
    p.on("pageerror", error => report.errors.push(error.message));
    await enterWorld(p);
    await p.locator("[data-isles-hud-rail]").waitFor();
    await settle(p, 800);
    const m = await measure(p);
    assert.equal(m.device, "touch"); assert.equal(m.abilities, "shown");
    assert.deepEqual(m.overlaps, [], "no overlap at 844×390");
    assert.ok(m.clear >= 60, "clear " + m.clear + " %");
    assert.ok(await p.locator("[data-isles-hud-abilities-toggle]").isVisible(), "folded ability bar has its button");
    assert.equal(await p.locator("[data-isles-action=KeyE]").isVisible(), false, "ability bar folded by default");
    assert.ok(await p.getByRole("button", {name: "Déplacement ↑", exact: true}).isVisible());
    await capture(p, "844-01-defaut-tactile");
    await p.locator("[data-isles-hud-abilities-toggle]").tap();
    await p.locator("[data-isles-action=KeyE]").waitFor({timeout: 3000});
    await settle(p, 250);
    await capture(p, "844-03-aptitudes-ouvertes");
    await p.locator("[data-isles-hud-abilities-toggle]").tap();
    await p.locator("[data-isles-hud-drawer-toggle=etat]").tap();
    await p.locator("aside[aria-label='État du chasseur']").waitFor({timeout: 5000});
    await settle(p, 300);
    await capture(p, "844-02-tiroir-etat");
    await touch.close();
    return {clear: m.clear, overlaps: m.overlaps};
  });
  assert.deepEqual(report.errors, []);
} catch (error) { failure = error; report.failure = String(error?.stack ?? error); console.error(report.failure); await capture(page, "zz-echec").catch(() => {}); }
finally {
  report.missingAssets = [...missing].slice(0, 40); report.status = failure ? "FAIL" : "PASS"; report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close(); await new Promise(done => server.close(done));
}
if (failure) process.exitCode = 1;
