/**
 * Browser QA for the in-game star chart HUD (Story ATLAS-STELLAIRE-AAA).
 * Opens the real GalaxyMapPanel (fixture tests/browser/stellar-atlas-aaa-v1.fixture.tsx,
 * esbuild bundle served in-process), hovers then locks a chart node, opens the
 * "Relevé" drawer from the compact card, stacks the bottom "Couloirs" drawer,
 * closes both with Escape (latest first), drives a drawer from the keyboard,
 * and checks the page never scrolls. Screenshots (DPR 1) at 1280×720,
 * 1920×1080 and a phone in landscape:
 * production/qa/evidence/atlas-stellaire-aaa-20261213/.
 * Usage: node scripts/qa-atlas-stellaire-aaa-20261213.mjs
 * Art: set ATLAS_QA_PUBLIC_ROOT to a full `public/` folder when the checkout is sparse.
 */
import assert from "node:assert/strict";
import { fixtureGlobalCssV94 } from "./lib/fixture-global-css-v94.mjs";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
import { playShipAcquisitionV161 } from "../tests/helpers/ship-receipt-v161.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = fileURLToPath(new URL("../", import.meta.url));
const publicRoot = resolve(process.env.ATLAS_QA_PUBLIC_ROOT ?? resolve(root, "public"));
const out = resolve(root, "production/qa/evidence/atlas-stellaire-aaa-20261213");

const qa = homeworldSceneSsrV78();
const saves = qa.load("app/game/save.ts");
const routes = qa.load("app/game/systems/spaceRoutesV159.ts");
const plain = saves.defaultSave("2026-12-13T09:00:00.000Z");
plain.profile.honor = 250; plain.profile.rankId = "blooded"; plain.profile.clanMarks = 200;
const save = playShipAcquisitionV161(qa, plain);
assert.ok(routes.spacePersonalShipV159(save).owned, "the QA save owns its ship");

const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/stellar-atlas-aaa-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "stellar-atlas-aaa-v1.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const moduleCss = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.text;
assert.ok(js && moduleCss);
const globals = fixtureGlobalCssV94(await readFile(resolve(root, "app/globals.css"), "utf8"));
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Carte stellaire AAA</title><link rel="stylesheet" href="/fixture.css"></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>`;
const types = { ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".json": "application/json" };
const misses = new Set();
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/fixture.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/fixture.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(globals + moduleCss); return; }
  if (pathname === "/favicon.ico") { res.writeHead(204); res.end(); return; }
  const asset = bundle.outputFiles.find((file) => pathname.startsWith("/assets-qa/") && file.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { misses.add(pathname); res.writeHead(404); res.end("absent"); }
});
await mkdir(out, { recursive: true });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const browser = await chromium.launch();
const report = { startedAt: new Date().toISOString(), publicRoot, runs: [], errors: [] };

const drawerOpen = (page, id) => page.locator(`[data-stellar-drawer="${id}"]`).getAttribute("data-open");
const focusedSelector = (page) => page.evaluate(() => {
  const el = document.activeElement;
  return el ? [el.tagName, el.getAttribute("data-stellar-rail"), el.id].filter(Boolean).join("#") : null;
});
const noPageScroll = (page) => page.evaluate(() => {
  const s = document.scrollingElement;
  const root = document.querySelector("[data-stellar-hud-v1]");
  const shell = root?.querySelector(".galaxy-v10-shell");
  return s.scrollHeight <= innerHeight + 1 && s.scrollWidth <= innerWidth + 1 &&
    root.scrollLeft === 0 && root.scrollTop === 0 && shell.scrollLeft === 0 && shell.scrollTop === 0;
});
/** Index of the first chart node whose centre is not covered by a HUD layer. */
const freeNodeIndex = (page) => page.locator(".galaxy-v10-node").evaluateAll(nodes => nodes.findIndex(node => {
  if (node.getAttribute("aria-current") === "true") return false; // hover a node other than the locked one
  const box = node.getBoundingClientRect();
  const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  return !!hit && node.contains(hit);
}));

async function run(name, viewport, full) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: "fr-FR" });
  await context.addInitScript(({ key, data }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, data); },
    { key: saves.SAVE_STORAGE_KEY, data: JSON.stringify(save) });
  const page = await context.newPage(); page.setDefaultTimeout(30000);
  page.on("pageerror", (error) => report.errors.push(`${name}: ${error.message}`));
  const shots = []; const checks = {};
  const shot = async (step) => { const file = `${name}-${step}.png`; await page.screenshot({ path: resolve(out, file) }); shots.push(file); };
  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    await page.locator("[data-stellar-hud-v1]").waitFor();
    await page.locator(".galaxy-v10-node").first().waitFor();
    await page.waitForTimeout(600);
    checks.noScrollAtStart = await noPageScroll(page);
    assert.ok(checks.noScrollAtStart, "the chart fits the game view");
    for (const id of ["releve", "capteurs", "chasses", "theatres", "cap", "couloirs"]) {
      assert.equal(await drawerOpen(page, id), "false", `${id} closed by default`);
    }
    checks.railTargetsPx = await page.locator("[data-stellar-rail]").evaluateAll(nodes =>
      nodes.map(node => { const box = node.getBoundingClientRect(); return [node.dataset.stellarRail, Math.round(box.width), Math.round(box.height)]; }));
    assert.ok(checks.railTargetsPx.every(([, w, h]) => w >= 40 && h >= 40), "rail targets ≥ 40 px");
    await shot("01-carte-systeme");

    // Hover → compact preview card without actions.
    const nodes = page.locator(".galaxy-v10-node");
    checks.nodeCount = await nodes.count();
    const freeIndex = await freeNodeIndex(page);
    assert.ok(freeIndex >= 0, "at least one node is reachable by pointer");
    checks.nodeIndex = freeIndex;
    const target = nodes.nth(freeIndex);
    await target.hover();
    const card = page.locator("[data-stellar-context-card]");
    await card.waitFor();
    checks.hoverPreview = await card.getAttribute("data-preview");
    assert.equal(checks.hoverPreview, "true", "hovering another node shows a preview card");
    if (full) await shot("02-survol-fiche");

    // Click → route traced, locked card with actions; Détails opens Relevé.
    await target.click();
    await page.mouse.move(5, viewport.height / 2);
    await page.waitForTimeout(300);
    checks.lockedActions = await card.locator("[data-stellar-card-action]").evaluateAll(n => n.map(b => b.dataset.stellarCardAction));
    assert.ok(checks.lockedActions.includes("details"), "locked card offers Détails");
    await card.locator('[data-stellar-card-action="details"]').click();
    await page.waitForTimeout(400);
    assert.equal(await drawerOpen(page, "releve"), "true");
    checks.focusAfterOpen = await focusedSelector(page);
    await shot("03-tiroir-releve");

    // Bottom drawer stacks with the side drawer; Escape closes the latest first.
    await page.locator('[data-stellar-rail="couloirs"]').click();
    await page.waitForTimeout(400);
    assert.equal(await drawerOpen(page, "couloirs"), "true");
    assert.equal(await drawerOpen(page, "releve"), "true");
    checks.noScrollWithDrawers = await noPageScroll(page);
    assert.ok(checks.noScrollWithDrawers, "opening drawers never shifts the view");
    await shot("04-releve-et-couloirs");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(350);
    checks.afterFirstEscape = { releve: await drawerOpen(page, "releve"), couloirs: await drawerOpen(page, "couloirs") };
    assert.deepEqual(checks.afterFirstEscape, { releve: "true", couloirs: "false" });
    checks.focusAfterFirstEscape = await focusedSelector(page);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(350);
    assert.equal(await drawerOpen(page, "releve"), "false");

    // Keyboard only: focus the Capteurs rail button, open with Enter, close with Escape.
    await page.locator('[data-stellar-rail="capteurs"]').focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);
    assert.equal(await drawerOpen(page, "capteurs"), "true");
    checks.keyboardFocusInDrawer = await focusedSelector(page);
    await page.keyboard.press("Tab");
    checks.tabTarget = await page.evaluate(() => document.activeElement?.closest("[data-stellar-drawer]")?.getAttribute("data-stellar-drawer") ?? null);
    await shot("05-tiroir-capteurs-clavier");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(350);
    assert.equal(await drawerOpen(page, "capteurs"), "false");
    checks.focusReturnedTo = await focusedSelector(page);
    assert.equal(checks.focusReturnedTo, "BUTTON#capteurs");

    if (full) {
      await page.locator('[data-stellar-rail="theatres"]').click();
      await page.locator("[data-stellar-drawer=theatres] [data-interstellar-atlas-v2], [data-stellar-drawer=theatres] section").first().waitFor();
      await page.waitForTimeout(800);
      checks.noScrollWithTheatres = await noPageScroll(page);
      assert.ok(checks.noScrollWithTheatres);
      await shot("06-tiroir-theatres");
      // Click on empty chart space closes every drawer.
      await page.mouse.click(Math.round(viewport.width * 0.62), Math.round(viewport.height * 0.5));
      await page.waitForTimeout(350);
      checks.theatresOpenAfterOutsideClick = await drawerOpen(page, "theatres");
      assert.equal(checks.theatresOpenAfterOutsideClick, "false");
      await page.locator('[data-stellar-rail="cap"]').click();
      await page.waitForTimeout(400);
      await shot("07-tiroir-cap");
      await page.keyboard.press("Escape");
      await page.goto(`http://127.0.0.1:${port}/?level=galaxy`, { waitUntil: "domcontentloaded" });
      await page.locator(".galaxy-v10-node").first().waitFor();
      await page.waitForTimeout(600);
      await shot("08-carte-galaxie");
    }
    report.runs.push({ name, viewport, checks, shots });
  } finally { await context.close(); }
}

try {
  await run("1280x720", { width: 1280, height: 720 }, true);
  await run("1920x1080", { width: 1920, height: 1080 }, true);
  await run("mobile-paysage-844x390", { width: 844, height: 390 }, false);
} finally {
  await browser.close();
  server.close();
  report.missingAssets = [...misses].slice(0, 20);
  report.missingAssetCount = misses.size;
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
if (report.errors.length) process.exitCode = 1;
