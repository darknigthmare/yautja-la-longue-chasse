/**
 * Browser QA for the on-foot ship boarding (ShipBoardingV1 + real HuntCanvas),
 * served from an esbuild bundle of tests/browser/ship-boarding-v1.fixture.tsx.
 * Drives briefing → level (keyboard: move, strike, cloak, jump) → pause/abandon →
 * debrief → onComplete, for attack and defence, at 1440×900 and 390×844 (DPR 2).
 * Screenshots: production/qa/evidence/ship-boarding-v1-20261205/.
 * Usage: node scripts/qa-ship-boarding-v1.mjs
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
const out = resolve(root, process.env.QA_BOARDING_OUT ?? "production/qa/evidence/ship-boarding-v1-20261205");
const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/ship-boarding-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "ship-boarding-v1.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.contents;
assert.ok(js && css);
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Abordage V1</title><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/ship-boarding-v1.css"></head><body><div id="root"></div><script src="/ship-boarding-v1.js"></script></body></html>`;
const types = { ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/ship-boarding-v1.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/ship-boarding-v1.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
  const asset = bundle.outputFiles.find((file) => pathname.startsWith("/assets-qa/") && file.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("absent"); }
});

const report = { startedAt: new Date().toISOString(), runs: [], errors: [] };
await mkdir(out, { recursive: true });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });
const hold = async (page, code, ms) => { await page.keyboard.down(code); await page.waitForTimeout(ms); await page.keyboard.up(code); };
const SCENARIOS = (process.env.QA_BOARDING_SCENARIOS ?? "attack:barge-ecorcheuse:20261205,defence:fregate-braise:7,attack:rodeur-epine:42")
  .split(",").map((item) => { const [direction, cls, seed] = item.split(":"); return { direction, cls, seed }; });
try {
  for (const [label, viewport] of [["1440x900", { width: 1440, height: 900 }], ["390x844", { width: 390, height: 844 }]]) {
    for (const scenario of SCENARIOS) {
      const name = `${label}-${scenario.direction}-${scenario.cls}`;
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2, locale: "fr-FR", hasTouch: label === "390x844" });
      const page = await context.newPage(); page.setDefaultTimeout(45000);
      page.on("pageerror", (error) => report.errors.push(`${name}: ${error.message} @ ${(error.stack ?? "").split("\n").slice(1, 5).join(" < ").slice(0, 500)}`));
      page.on("response", (response) => { if (response.status() === 404) report.errors.push(`${name} 404: ${new URL(response.url()).pathname}`); });
      const shots = [];
      const shot = async (step) => { const file = `${name}-${step}.png`; await page.screenshot({ path: resolve(out, file) }); shots.push(file); };
      await page.goto(`http://127.0.0.1:${port}/?direction=${scenario.direction}&class=${scenario.cls}&seed=${scenario.seed}`, { waitUntil: "domcontentloaded" });
      await page.locator('[data-ship-boarding-v1="briefing"]').waitFor();
      const levelId = await page.locator("[data-ship-boarding-v1]").getAttribute("data-level-id");
      await shot("01-briefing");
      await page.locator("[data-ship-boarding-start]").click();
      await page.locator('[data-ship-boarding-v1="hunt"] canvas').first().waitFor();
      await page.waitForTimeout(6000);
      await page.locator('[data-ship-boarding-v1="hunt"] canvas').first().click({ position: { x: 40, y: 40 } }).catch(() => {});
      await shot("02-insertion");
      // Play: advance east, jump, strike, cloak, advance to the first contact.
      await hold(page, "KeyD", 2200);
      await page.keyboard.press("Space"); await page.waitForTimeout(500);
      await hold(page, "KeyD", 1600);
      await page.keyboard.press("KeyJ"); await page.waitForTimeout(350); await page.keyboard.press("KeyJ");
      await page.waitForTimeout(500);
      await shot("03-corridor-strike");
      await page.keyboard.press("KeyC"); await page.waitForTimeout(700);
      await hold(page, "KeyD", 1800);
      await page.keyboard.press("KeyJ"); await page.waitForTimeout(300);
      await shot("04-cloak-advance");
      await hold(page, "KeyD", 2500);
      await page.keyboard.press("KeyK"); await page.waitForTimeout(400);
      await shot("05-deeper");
      // Leave through the game's own pause menu (abandon), then the debrief.
      await page.keyboard.press("Escape"); await page.waitForTimeout(800);
      await shot("06-pause");
      const abandon = page.getByRole("button", { name: /abandon|quitter|repli|extraction/i }).first();
      if (!(await abandon.isVisible().catch(() => false))) throw new Error(`no abandon button; buttons=${JSON.stringify(await page.getByRole("button").allInnerTexts())}`);
      const pauseButtons = await page.getByRole("button").allInnerTexts();
      await abandon.click();
      const confirm = page.getByRole("button", { name: /confirm|abandonner|oui/i }).first();
      if (await confirm.isVisible().catch(() => false)) await confirm.click();
      await page.locator('[data-ship-boarding-v1="debrief"]').waitFor({ timeout: 20000 });
      const outcome = await page.locator("[data-ship-boarding-v1]").getAttribute("data-outcome");
      await shot("07-debrief");
      await page.locator("[data-ship-boarding-continue]").click();
      await page.locator("[data-ship-boarding-qa-done]").waitFor();
      const log = await page.evaluate(() => window.__shipBoardingQa);
      report.runs.push({ name, levelId, outcome, log, pauseButtons, shots });
      await context.close();
    }
  }
} catch (error) {
  report.errors.push(`fatal: ${error?.stack ?? error}`);
} finally {
  await browser.close(); server.close();
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
if (report.errors.some((error) => error.startsWith("fatal"))) process.exitCode = 1;
