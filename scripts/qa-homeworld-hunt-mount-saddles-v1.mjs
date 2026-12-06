/**
 * Saddle contact sheet: every catalogue mount ridden in the real fixture (seat anchors, scale, foot line).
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
const out = resolve(root, process.env.QA_OUT ?? "production/qa/evidence/homeworld-hunt-mounts-v1-20261206/saddles");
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

const tuning = JSON.parse(await readFile(resolve(root, "app/game/data/homeworldHuntMountV1.json"), "utf8"));
const mounts = (process.env.QA_MOUNTS ?? Object.keys(tuning.sprites).join(",")).split(",");
const report = { startedAt: new Date().toISOString(), region, viewport: "1280x720, interaction at DPR 1, crops at DPR 2", mounts: [], errors: [] };
await mkdir(out, { recursive: true });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });
const crops = [];
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: "fr-FR" });
  for (const id of mounts) {
    const page = await context.newPage(); page.setDefaultTimeout(30000);
    page.on("pageerror", (error) => report.errors.push(`${id}: ${error.message}`));
    await page.goto(`http://127.0.0.1:${port}/?region=${region}&mount=${id}`);
    const canvas = page.locator("canvas.hunt-canvas"); await canvas.waitFor();
    await page.waitForFunction(() => document.querySelector("canvas.hunt-canvas")?.__huntQaState, null, { timeout: 60000 });
    const start = page.getByRole("button", { name: "Commencer la chasse" });
    if (await start.isVisible().catch(() => false)) await start.click();
    await canvas.focus();
    const zone = (await page.evaluate(() => window.__qaMount)).mounts.zones[0];
    await page.evaluate((z) => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState;
      s.player.x = z.postX + 40; s.player.y = s.world.floorY - s.player.height; s.player.facing = -1;
      s.cameraX = Math.max(0, z.postX - 640); s.cameraY = 0;
      for (const e of s.enemies) if (Math.abs(e.x - z.postX) < 1600) { e.x = 20; e.active = false; } }, zone);
    // The insertion briefing can appear late: keep starting the hunt until its clock runs.
    for (let attempt = 0; attempt < 40; attempt += 1) {
      if (await page.evaluate(() => document.querySelector("canvas.hunt-canvas").__huntQaState.elapsed > 0.8)) break;
      const begin = page.getByRole("button", { name: "Commencer la chasse" });
      if (await begin.isVisible().catch(() => false)) await begin.click();
      await page.waitForTimeout(500);
    }
    // Retry E until the ride starts: the first press can land before the canvas has focus.
    for (let attempt = 0; attempt < 6; attempt += 1) {
      await canvas.focus();
      await page.keyboard.down("KeyE"); await page.waitForTimeout(90); await page.keyboard.up("KeyE");
      await page.waitForTimeout(400);
      if (await page.evaluate(() => document.querySelector("canvas.hunt-canvas").__huntQaState.mountV1?.state.phase !== "on-foot")) break;
    }
    await page.waitForFunction(() => document.querySelector("canvas.hunt-canvas").__huntQaState.mountV1?.state.phase === "mounted", null, { timeout: 15000 });
    // Face right (travel direction) with one short step, then stand still for the crop.
    await page.keyboard.down("KeyD"); await page.waitForTimeout(120); await page.keyboard.up("KeyD"); await page.waitForTimeout(500);
    const info = await page.evaluate(() => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState;
      const r = document.querySelector("canvas.hunt-canvas").getBoundingClientRect();
      return { x: s.player.x + s.player.width / 2 - s.cameraX, scale: r.width / 1280, top: r.top + scrollY, left: r.left + scrollX,
        height: s.player.height, phase: s.mountV1.state.phase, facing: s.player.facing }; });
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 2, mobile: false });
    await page.waitForTimeout(200);
    const k = info.scale, w = 420 * k, h = 330 * k;
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png", clip: {
      x: info.left + (info.x - 210) * k, y: info.top + (624 - 300) * k, width: w, height: h, scale: 1 } });
    await writeFile(resolve(out, `${id}.png`), Buffer.from(data, "base64"));
    crops.push({ id, data });
    report.mounts.push({ id, ...info });
    await page.close();
  }
  // Contact sheet: 4 × 4 crops with labels.
  const sheet = await context.newPage();
  await sheet.setContent("<canvas id=c></canvas>");
  const png = await sheet.evaluate(async (items) => {
    const cw = 420, ch = 330, c = document.getElementById("c"); c.width = cw * 4; c.height = ch * Math.ceil(items.length / 4);
    const g = c.getContext("2d"); g.fillStyle = "#111"; g.fillRect(0, 0, c.width, c.height);
    for (const [i, it] of items.entries()) {
      const img = new Image(); img.src = "data:image/png;base64," + it.data; await img.decode();
      const x = (i % 4) * cw, y = Math.floor(i / 4) * ch; g.drawImage(img, x, y, cw, ch);
      g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(x, y, cw, 22); g.fillStyle = "#fff"; g.font = "15px sans-serif"; g.fillText(`${i + 35} ${it.id}`, x + 6, y + 16);
      g.strokeStyle = "#555"; g.strokeRect(x, y, cw, ch);
    }
    return c.toDataURL("image/png").split(",")[1];
  }, await Promise.all(Object.keys(tuning.sprites).filter((id) => existsSync(resolve(out, `${id}.png`)))
    .map(async (id) => ({ id, data: (await readFile(resolve(out, `${id}.png`))).toString("base64") }))));
  await writeFile(resolve(out, "contact-sheet.png"), Buffer.from(png, "base64"));
} finally {
  await browser.close(); server.close();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ mounts: report.mounts.map((m) => `${m.id}:${m.phase}:${m.height}`), errors: report.errors }));
}
