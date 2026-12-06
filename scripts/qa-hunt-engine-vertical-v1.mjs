/**
 * Browser QA for the hunt engine V1 extensions on the cold-crown regional hunt
 * (real HomeworldRegionHuntV1 + HuntCanvas + assets), served from an esbuild
 * bundle of tests/browser/hunt-engine-vertical-v1.fixture.tsx, 1440×900 DPR 2.
 * Three runs: the trail from insertion (thin ice, solid cover, the region's
 * snow trackers, a fall into the crevasse pit), the tall climb (fixture moves
 * the insertion to the corniche), the Alpha's cirque (fixture moves insertion
 * into the cirque and wakes the Alpha). At most six screenshots, no video or trace:
 * production/qa/evidence/hunt-engine-vertical-v1-20261206/.
 * Usage: node scripts/qa-hunt-engine-vertical-v1.mjs   (QA_VERTICAL_OUT=<dir> to write elsewhere)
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
const out = resolve(root, process.env.QA_VERTICAL_OUT ?? "production/qa/evidence/hunt-engine-vertical-v1-20261206");
const seed = 62;
const region = "cold-crown";
const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/hunt-engine-vertical-v1.fixture.tsx"], bundle: true,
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

const report = { startedAt: new Date().toISOString(), region, seed, viewport: "1440x900@2", staging: "runs 2 and 3 move the insertion point and set the hunt objective to 0 in the QA fixture only", runs: [], errors: [] };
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
const _strike = async (page, blows) => { for (let index = 0; index < blows; index += 1) { await page.keyboard.press("KeyJ"); await page.waitForTimeout(1500); } };
const hopWest = async (page, hops) => {
  await page.keyboard.down("KeyA");
  for (let index = 0; index < hops; index += 1) { await page.keyboard.press("Space"); await simWait(page, 1); }
  await page.keyboard.up("KeyA");
};
const announced = async (page, pattern) => (await page.locator("body").innerText()).match(pattern)?.[0] ?? null;
const open = async (query, name, runSeed = seed) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(45000);
  page.on("pageerror", (error) => report.errors.push(`${name}: ${error.message}`));
  page.on("response", (response) => { if (response.status() === 404) report.errors.push(`${name} 404: ${new URL(response.url()).pathname}`); });
  await page.goto(`http://127.0.0.1:${port}/?seed=${runSeed}${query}`, { waitUntil: "domcontentloaded" });
  await page.locator('[data-homeworld-region-hunt-v1="briefing"]').waitFor();
  await page.locator("[data-homeworld-region-hunt-start]").click();
  const canvas = page.locator('[data-homeworld-region-hunt-v1="hunt"] canvas').first();
  await canvas.waitFor();
  await page.waitForTimeout(6000);
  const begin = page.getByRole("button", { name: /commencer la chasse/i }).first();
  if (await begin.isVisible().catch(() => false)) await begin.click();
  await page.waitForTimeout(1500);
  await canvas.evaluate((node) => node.scrollIntoView({ block: "center" }));
  return { context, page };
};
const shots = [];
const shot = async (page, file) => { await page.waitForTimeout(300); await page.screenshot({ path: resolve(out, file) }); shots.push(file); };
try {
  // Run 1 (seed 62): the trail from insertion: thin ice, then the solid ice block that stops the walk.
  {
    const { context, page } = await open("", "trail");
    await hold(page, "KeyD", 0.5);
    await shot(page, "01-thin-ice-solid-cover-snow-trackers.png");
    report.runs.push({ name: "trail", clock: await simClock(page) });
    await context.close();
  }
  // Run 2 (seed 62): insertion staged past the block, walk east off the lip into the crevasse pit.
  {
    const { context, page } = await open("&spawnX=700", "fall");
    let fall = null;
    await page.keyboard.down("KeyD");
    for (let tick = 0; tick < 40 && !fall; tick += 1) { await page.waitForTimeout(400); fall = await announced(page, /Chute dans la crevasse[^\n]*/); }
    await page.keyboard.up("KeyD");
    await shot(page, "02-fall-into-crevasse-pit.png");
    report.runs.push({ name: "fall", seed, fallAnnouncement: fall, clock: await simClock(page) });
    await context.close();
  }
  // Run 3 (seed 1): insertion staged at the foot of the tall rope (top y -136); hold Up to climb it.
  {
    const { context, page } = await open("&spawnX=740", "climb", 1);
    await hold(page, "ArrowUp", 6);
    await shot(page, "03-camera-scrolled-up-tall-climb.png");
    report.runs.push({ name: "climb", seed: 1, clock: await simClock(page) });
    await context.close();
  }
  // Run 4 (seed 3): insertion staged 1100 px before the cirque, Alpha woken; walk in.
  {
    const { context, page } = await open("&spawnX=4240&huntTarget=0", "cirque", 3);
    await hold(page, "KeyD", 3);
    const alpha = await announced(page, /Cible détectée[^\n]*/);
    await shot(page, "04-alpha-beast-boss-species.png");
    await hold(page, "KeyD", 1);
    await shot(page, "05-alpha-close.png");
    report.runs.push({ name: "cirque", seed: 3, alphaAnnouncement: alpha, clock: await simClock(page) });
    await context.close();
  }
} catch (error) {
  report.errors.push(`fatal: ${error?.stack ?? error}`);
} finally {
  await browser.close(); server.close();
  report.shots = shots;
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
if (report.errors.some((error) => error.startsWith("fatal"))) process.exitCode = 1;
