/**
 * Browser QA for the regional hunt of the homeworld (HomeworldRegionHuntV1 +
 * real HuntCanvas), served from an esbuild bundle of
 * tests/browser/homeworld-region-hunt-v1.fixture.tsx.
 * Drives briefing → level (keyboard: climb the ledges, strike, cross the chasm,
 * enter the tunnel) → pause/abandon → debrief → onComplete, at 1440×900 (DPR 2).
 * Screenshots (six, no video or trace): production/qa/evidence/homeworld-region-hunt-v1-20261205/.
 * Usage: node scripts/qa-homeworld-region-hunt-v1.mjs
 *   QA_REGION_HUNT_SEED=<int>   seed (default 60: ledges, chasm then tunnel open the trail)
 *   QA_REGION_HUNT_OUT=<dir>    write somewhere else (exploration)
 *   QA_REGION_HUNT_REGIONS=all | <id,id,…>
 *                               survey mode: one run per region (data order for « all »),
 *                               ONE in-play screenshot each, default output
 *                               production/qa/evidence/homeworld-regions-all-v1-20261206/.
 *                               Without it: the six-step run of cold-crown (QA_REGION_HUNT_REGION=<id> to change).
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { build } from "esbuild";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = fileURLToPath(new URL("../", import.meta.url));
const publicRoot = resolve(root, "public");
const huntData = JSON.parse(await readFile(resolve(root, "app/game/data/homeworldRegionHuntV1.json"), "utf8"));
const authoredRegions = huntData.regions.map((item) => item.id);
const surveyList = process.env.QA_REGION_HUNT_REGIONS?.trim();
const surveyRegions = !surveyList ? null
  : surveyList === "all" ? authoredRegions : surveyList.split(",").map((id) => id.trim()).filter(Boolean);
for (const id of surveyRegions ?? []) assert.ok(authoredRegions.includes(id), `unknown region ${id}; authored: ${authoredRegions.join(", ")}`);
const out = resolve(root, process.env.QA_REGION_HUNT_OUT ?? (surveyRegions
  ? "production/qa/evidence/homeworld-regions-all-v1-20261206" : "production/qa/evidence/homeworld-region-hunt-v1-20261205"));
const seed = Number(process.env.QA_REGION_HUNT_SEED ?? 60);
const region = surveyRegions ? surveyRegions.join(",") : (process.env.QA_REGION_HUNT_REGION ?? "cold-crown");
assert.ok(surveyRegions || authoredRegions.includes(region), `unknown region ${region}`);
/** Exploration only: extra low-quality frames named after the runtime clock. Never set it for retained evidence. */
const tracing = process.env.QA_REGION_HUNT_TRACE === "1";
const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/homeworld-region-hunt-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "homeworld-region-hunt-v1.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.contents;
assert.ok(js && css);
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Chasse régionale V1</title><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/homeworld-region-hunt-v1.css"></head><body><div id="root"></div><script src="/homeworld-region-hunt-v1.js"></script></body></html>`;
const types = { ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/homeworld-region-hunt-v1.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/homeworld-region-hunt-v1.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
  const asset = bundle.outputFiles.find((file) => pathname.startsWith("/assets-qa/") && file.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("absent"); }
});

const report = { startedAt: new Date().toISOString(), region, seed, viewport: "1440x900@2", runs: [], errors: [] };
await mkdir(out, { recursive: true });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });
/**
 * Headless software rendering runs the hunt far below real time (about 3 frames
 * per second measured here), so every wait is counted on the runtime's own
 * clock (the "Détails · mm:ss" HUD timer), never on the wall clock.
 */
const simClock = async (page) => {
  const text = await page.getByText(/Détails · \d\d:\d\d/).first().innerText().catch(() => "");
  const match = /(\d\d):(\d\d)/.exec(text);
  return match ? Number(match[1]) * 60 + Number(match[2]) : -1;
};
const simWait = async (page, seconds) => {
  const start = await simClock(page);
  const deadline = Date.now() + 240000;
  while (Date.now() < deadline && (await simClock(page)) - start < seconds) await page.waitForTimeout(250);
};
const hold = async (page, code, seconds) => { await page.keyboard.down(code); await simWait(page, seconds); await page.keyboard.up(code); };
/** Walk east while jumping: climbs a staircase of ledges or hops a chain of saillies. */
const hopEast = async (page, hops) => {
  await page.keyboard.down("KeyD");
  for (let index = 0; index < hops; index += 1) { await page.keyboard.press("Space"); await simWait(page, 1); }
  await page.keyboard.up("KeyD");
};
const strike = async (page, blows) => { for (let index = 0; index < blows; index += 1) { await page.keyboard.press("KeyJ"); await page.waitForTimeout(1500); } };
/**
 * Survey of one region: briefing → start → a few runtime seconds of walking and
 * climbing → ONE in-play screenshot (canvas centred) → close. No video or trace.
 */
const surveyRegion = async (regionId) => {
  const name = `1440x900-${regionId}`;
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: "fr-FR" });
  const errorsBefore = report.errors.length;
  try {
    const page = await context.newPage(); page.setDefaultTimeout(45000);
    page.on("pageerror", (error) => report.errors.push(`${name}: ${error.message} @ ${(error.stack ?? "").split("\n").slice(1, 5).join(" < ").slice(0, 500)}`));
    page.on("response", (response) => { if (response.status() === 404) report.errors.push(`${name} 404: ${new URL(response.url()).pathname}`); });
    await page.goto(`http://127.0.0.1:${port}/?region=${regionId}&seed=${seed}`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-homeworld-region-hunt-v1="briefing"]').waitFor();
    const levelId = await page.locator("[data-homeworld-region-hunt-v1]").getAttribute("data-level-id");
    await page.locator("[data-homeworld-region-hunt-start]").click();
    const canvas = page.locator('[data-homeworld-region-hunt-v1="hunt"] canvas').first();
    await canvas.waitFor();
    await page.waitForTimeout(6000);
    const begin = page.getByRole("button", { name: /commencer la chasse/i }).first();
    if (await begin.isVisible().catch(() => false)) await begin.click();
    await page.waitForTimeout(1500);
    // Walk onto the head segment's danger and first ledge, so the region's own floor, cover and fauna are in frame.
    await hold(page, "KeyD", 2);
    await hopEast(page, 2);
    await canvas.evaluate((node) => node.scrollIntoView({ block: "center" })); await page.waitForTimeout(300);
    const file = `${name}-in-play.png`;
    await page.screenshot({ path: resolve(out, file) });
    report.runs.push({ name, region: regionId, levelId, simSeconds: await simClock(page), shots: [file],
      errors: report.errors.slice(errorsBefore) });
  } catch (error) {
    report.errors.push(`fatal ${regionId}: ${error?.stack ?? error}`);
  } finally {
    await context.close();
  }
};
try {
  if (surveyRegions) {
    for (const regionId of surveyRegions) await surveyRegion(regionId);
    throw Object.assign(new Error("survey complete"), { surveyDone: true });
  }
  const name = `1440x900-${region}`;
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(45000);
  page.on("pageerror", (error) => report.errors.push(`${name}: ${error.message} @ ${(error.stack ?? "").split("\n").slice(1, 5).join(" < ").slice(0, 500)}`));
  page.on("response", (response) => { if (response.status() === 404) report.errors.push(`${name} 404: ${new URL(response.url()).pathname}`); });
  const shots = [];
  const shot = async (step) => { const file = `${name}-${step}.png`; await page.screenshot({ path: resolve(out, file) }); shots.push(file); };
  await page.goto(`http://127.0.0.1:${port}/?region=${region}&seed=${seed}`, { waitUntil: "domcontentloaded" });
  await page.locator('[data-homeworld-region-hunt-v1="briefing"]').waitFor();
  const handoff = await page.locator("[data-homeworld-region-hunt-handoff]").getAttribute("data-homeworld-region-hunt-handoff");
  const levelId = await page.locator("[data-homeworld-region-hunt-v1]").getAttribute("data-level-id");
  await shot("01-briefing");
  await page.locator("[data-homeworld-region-hunt-start]").click();
  const canvas = page.locator('[data-homeworld-region-hunt-v1="hunt"] canvas').first();
  await canvas.waitFor();
  await page.waitForTimeout(6000);
  const openingButtons = await page.getByRole("button").allInnerTexts();
  // The runtime's own opening slate: start the hunt through its button.
  const begin = page.getByRole("button", { name: /commencer la chasse/i }).first();
  if (await begin.isVisible().catch(() => false)) await begin.click();
  await page.waitForTimeout(1500);
  const frame = async () => { await canvas.evaluate((node) => node.scrollIntoView({ block: "center" })); await page.waitForTimeout(300); };
  const trace = async (step) => { if (!tracing) return; await frame(); await page.screenshot({ path: resolve(out, `trace-${step}-t${await simClock(page)}.jpg`), type: "jpeg", quality: 45, scale: "css" }); };
  // Moraine → corniches: walk to the first ledge, then climb the staircase of four tiers.
  await hold(page, "KeyD", 2); await trace("a-walk");
  await hopEast(page, 2); await trace("b-hop2");
  await hopEast(page, 2); await trace("c-hop4");
  await frame(); await shot("02-ledges");
  // The pack reaches the hunter: hold the ground and strike.
  await strike(page, 4); await trace("d-strike");
  await simWait(page, 1); await strike(page, 4);
  await frame(); await shot("03-fight");
  await strike(page, 4); await trace("e-strike");
  // Crevasse: cross on its saillies.
  await hold(page, "KeyD", 2); await trace("f-walk");
  await hopEast(page, 3); await trace("g-hop");
  await frame(); await shot("04-crevasse");
  // Galerie: walk under the roof.
  await hopEast(page, 2); await trace("h-hop");
  await hold(page, "KeyD", 3); await trace("i-walk");
  await frame(); await shot("05-tunnel");
  // Leave through the game's own pause menu (abandon), then the debrief.
  await page.keyboard.press("Escape"); await page.waitForTimeout(800);
  const abandon = page.getByRole("button", { name: /abandon|quitter|repli|extraction/i }).first();
  if (!(await abandon.isVisible().catch(() => false))) throw new Error(`no abandon button; buttons=${JSON.stringify(await page.getByRole("button").allInnerTexts())}`);
  const pauseButtons = await page.getByRole("button").allInnerTexts();
  await abandon.click();
  const confirm = page.getByRole("button", { name: /confirm|abandonner|oui/i }).first();
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
  await page.locator('[data-homeworld-region-hunt-v1="debrief"]').waitFor({ timeout: 20000 });
  const outcome = await page.locator("[data-homeworld-region-hunt-v1]").getAttribute("data-outcome");
  await page.locator('[data-homeworld-region-hunt-v1="debrief"]').evaluate((node) => node.scrollIntoView({ block: "center" }));
  await shot("06-debrief");
  await page.locator("[data-homeworld-region-hunt-continue]").click();
  await page.locator("[data-homeworld-region-hunt-qa-done]").waitFor();
  const log = await page.evaluate(() => window.__homeworldRegionHuntQa);
  report.runs.push({ name, handoff, levelId, outcome, log, openingButtons, pauseButtons, shots });
  await context.close();
} catch (error) {
  if (!error?.surveyDone) report.errors.push(`fatal: ${error?.stack ?? error}`);
} finally {
  await browser.close(); server.close();
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
if (report.errors.some((error) => error.startsWith("fatal"))) process.exitCode = 1;
