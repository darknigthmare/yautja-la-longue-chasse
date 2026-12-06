/**
 * Browser QA for mounted sections of the Homeworld region hunts (homeworldHuntMountV1.ts in HuntCanvas),
 * served from an esbuild bundle of tests/browser/homeworld-hunt-mounts-v1.fixture.tsx.
 * Staging through the QA state hook (`__HUNT_QA_EXPOSE__`): the hunter is placed beside the mount post
 * and one live hostile is placed ahead of the rider; every action after that is a real key press.
 * Shots (4) in production/qa/evidence/homeworld-hunt-mounts-v1-20261206/ (QA_OUT overrides).
 * Usage: node scripts/qa-homeworld-hunt-mounts-v1.mjs [region] [mount]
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
const out = resolve(root, process.env.QA_OUT ?? "production/qa/evidence/homeworld-hunt-mounts-v1-20261206");
const region = process.argv[2] ?? "cold-crown", mount = process.argv[3] ?? "ice_fang";
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/homeworld-hunt-mounts-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "mounts.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/audio/*", "/sprites/*", "/fonts/*"] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.contents ?? "";
assert.ok(js);
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><title>Montures V1</title><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}</style><link rel="stylesheet" href="/mounts.css"></head><body><div id="root"></div><script src="/mounts.js"></script></body></html>`;
const types = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/mounts.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/mounts.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
  const asset = bundle.outputFiles.find((file) => pathname.startsWith("/assets-qa/") && file.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("absent"); }
});

const report = { startedAt: new Date().toISOString(), region, mount, viewport: "1280x720, interaction at DPR 1, shots at DPR 2", steps: [], shots: [], errors: [] };
await mkdir(out, { recursive: true });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(30000);
  page.on("pageerror", (error) => report.errors.push(error.message));
  page.on("response", (response) => { if (response.status() === 404) report.errors.push(`404: ${new URL(response.url()).pathname}`); });
  await page.goto(`http://127.0.0.1:${port}/?region=${region}&mount=${mount}`);
  const canvas = page.locator("canvas.hunt-canvas");
  await canvas.waitFor();
  await page.waitForFunction(() => document.querySelector("canvas.hunt-canvas")?.__huntQaState, null, { timeout: 60000 });
  await canvas.focus();
  for (let i = 0; i < 40; i += 1) {
    const live = await page.evaluate(() => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState;
      return { elapsed: s.elapsed, paused: s.paused, phase: s.phase }; });
    if (live.elapsed > 0.5) break;
    if (i === 0 || i === 39) report.steps.push({ step: "boot", ...live, text: (await page.locator("body").innerText()).slice(0, 300) });
    if (live.paused) await page.keyboard.press("Escape");
    const start = page.getByRole("button", { name: "Commencer la chasse" });
    if (await start.isVisible().catch(() => false)) await start.click();
    await canvas.focus();
    await page.waitForTimeout(500);
  }
  const ride = () => page.evaluate(() => {
    const s = document.querySelector("canvas.hunt-canvas").__huntQaState;
    return { phase: s.mountV1?.state.phase ?? null, forced: s.mountV1?.state.lastForced ?? null, x: Math.round(s.player.x),
      height: s.player.height, velocityX: Math.round(s.player.velocityX), cloaked: s.player.cloaked, message: s.message ?? null,
      image: !!s.mountV1?.image };
  });
  const cdp = await context.newCDPSession(page);
  /** Shots at DPR 2 only: switch the page to DPR 2, let the canvas redraw, capture, then back to DPR 1. */
  const shot = async (file) => {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 2, mobile: false });
    await page.waitForTimeout(160);
    // CDP clips are in document coordinates: canvas rect plus the page scroll, measured under DPR 2.
    const box = await page.evaluate(() => { const r = document.querySelector("canvas.hunt-canvas").getBoundingClientRect();
      return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; });
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png",
      clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: 1 } });
    await writeFile(resolve(out, file), Buffer.from(data, "base64")); report.shots.push(file);
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  };
  const tap = async (key, ms = 90) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };
  const qa = await page.evaluate(() => window.__qaMount);
  const zone = qa.mounts.zones[0];
  report.zone = zone; report.rider = qa.rider;
  // Staging: hunter beside the post, camera snapped, hostiles parked far behind.
  await page.evaluate((z) => {
    const s = document.querySelector("canvas.hunt-canvas").__huntQaState;
    s.player.x = z.postX + 60; s.player.y = s.world.floorY - s.player.height; s.player.velocityX = 0; s.player.facing = -1;
    s.cameraX = Math.max(0, s.player.x - 1280 * 0.38); s.cameraY = 0;
    for (const e of s.enemies) if (Math.abs(e.x - z.postX) < 1600) { e.x = 20; e.active = false; }
  }, zone);
  await page.waitForTimeout(1200);
  report.steps.push({ step: "at-post", ...(await ride()) });
  await shot("01-at-post-before-mounting.png");
  await tap("KeyE");
  await page.waitForTimeout(220);
  report.steps.push({ step: "mounting", ...(await ride()) });
  await page.waitForFunction(() => document.querySelector("canvas.hunt-canvas").__huntQaState.mountV1?.state.phase === "mounted", null, { timeout: 15000 });
  report.steps.push({ step: "mounted", ...(await ride()) });
  const ridingFrom = (await ride()).x;
  await page.keyboard.down("KeyD");
  await page.waitForFunction((from) => document.querySelector("canvas.hunt-canvas").__huntQaState.player.x > from + 160, ridingFrom, { timeout: 15000 });
  report.steps.push({ step: "riding", ...(await ride()) });
  await shot("02-riding.png");
  await page.keyboard.up("KeyD");
  await page.waitForTimeout(150);
  // One live hostile placed ahead of the rider (staging), then a real charge (melee key).
  const target = await page.evaluate((z) => {
    const s = document.querySelector("canvas.hunt-canvas").__huntQaState;
    const e = s.enemies.find((item) => item.alive) ?? null;
    if (!e) return null;
    s.player.x = z.x0 + 120; s.cameraX = Math.max(0, s.player.x - 1280 * 0.38); s.player.facing = 1;
    e.active = true; e.x = s.player.x + s.player.width + 60; e.y = s.world.floorY - e.height; e.velocityX = 0;
    e.patrolLeft = e.x - 40; e.patrolRight = e.x + 40;
    return { id: e.id, health: e.health, x: e.x };
  }, zone);
  await page.waitForTimeout(150);
  report.target = target;
  await tap("KeyJ");
  await page.waitForTimeout(260);
  const afterHit = await page.evaluate((id) => {
    const s = document.querySelector("canvas.hunt-canvas").__huntQaState;
    const e = s.enemies.find((item) => item.id === id);
    return e ? { health: e.health, alive: e.alive, x: Math.round(e.x), y: Math.round(e.y), h: e.height,
      playerY: Math.round(s.player.y), hits: s.mountV1?.state.chargeHits ?? [] } : null;
  }, target?.id);
  report.steps.push({ step: "charge", ...(await ride()), target: afterHit });
  await shot("03-charge-hit.png");
  await page.waitForTimeout(900);
  // Forced dismount: activate the cloak while riding.
  report.steps.push({ step: "before-cloak", ...(await ride()) });
  await tap("KeyC");
  await page.waitForFunction(() => document.querySelector("canvas.hunt-canvas").__huntQaState.mountV1?.state.phase === "on-foot", null, { timeout: 15000 });
  report.steps.push({ step: "forced", ...(await ride()) });
  await shot("04-forced-dismount-cloak.png");
  await page.waitForTimeout(800);
  report.steps.push({ step: "on-foot", ...(await ride()) });
} finally {
  await browser.close(); server.close();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 1));
}
