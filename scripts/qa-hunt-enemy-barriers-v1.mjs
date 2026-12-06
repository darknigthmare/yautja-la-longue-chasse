/**
 * Browser QA: hosted-level terrain barriers hold hostiles (huntTerrainEnemyBarriersV1 /
 * huntTerrainHoldBodyV1 in huntCustomRuntimeV1.ts, applied in HuntCanvas after the regular-enemy update).
 * Served from an esbuild bundle of tests/browser/homeworld-hunt-mounts-v1.fixture.tsx (a real regional hunt).
 * Scenario door: first-city-ruins seed 20261206, the seed's own closed sealed door (plate not pressed).
 * Staging through the QA hook (`__HUNT_QA_EXPOSE__`): the hunter is placed east of the door, one live
 * hostile is placed west of it with a patrol span crossing the door; all other hostiles are parked.
 * The hostile then walks under its own AI. Shot and report.json in
 * production/qa/evidence/homeworld-hunt-mounts-v1-20261206/barriers/ (QA_OUT overrides).
 * Usage: node scripts/qa-hunt-enemy-barriers-v1.mjs [door|ceiling]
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
const out = resolve(root, process.env.QA_OUT ?? "production/qa/evidence/homeworld-hunt-mounts-v1-20261206/barriers");
const SCENARIOS = {
  door: { region: "first-city-ruins", mount: "war_kha_rha", seed: 20261206, kinds: ["sealed-door"] },
  ceiling: { region: "thermal-caves", mount: "stoneback", seed: 20261206, kinds: ["low-ceiling"] },
};
const name = process.argv[2] ?? "door";
const sc = SCENARIOS[name];
assert.ok(sc, `unknown scenario ${name}`);
const { region, mount } = sc;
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

const CAP_MS = Number(process.env.QA_CAP_MS ?? 240000);
const t0 = Date.now();
const left = () => CAP_MS - (Date.now() - t0);
const reportPath = resolve(out, "report.json");
await mkdir(out, { recursive: true });
const all = existsSync(reportPath) ? JSON.parse(await readFile(reportPath, "utf8")) : { scenarios: {} };
const report = { startedAt: new Date().toISOString(), ...sc, staging: [], viewport: "1280x720, interaction at DPR 1, shots at DPR 2", steps: [], shots: [], errors: [] };
const save = async () => { all.scenarios[name] = report; all.updatedAt = new Date().toISOString(); await writeFile(reportPath, JSON.stringify(all, null, 2)); };
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(30000);
  page.on("pageerror", (error) => report.errors.push(error.message));
  await page.goto(`http://127.0.0.1:${port}/?region=${region}&mount=${mount}&seed=${sc.seed}`);
  const canvas = page.locator("canvas.hunt-canvas");
  await canvas.waitFor({ timeout: 90000 });
  await page.waitForFunction(() => document.querySelector("canvas.hunt-canvas")?.__huntQaState, null, { timeout: 90000 });
  const S = (fn, arg) => page.evaluate(`(() => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState; return (${fn})(s, ${JSON.stringify(arg ?? null)}); })()`);
  for (let i = 0; i < 60 && left() > 0; i += 1) {
    if (await S((s) => s.elapsed > 0.8)) break;
    if (await S((s) => s.paused)) await page.keyboard.press("Escape");
    const start = page.getByRole("button", { name: "Commencer la chasse" });
    if (await start.isVisible().catch(() => false)) await start.click();
    await canvas.focus();
    await page.waitForTimeout(500);
  }
  const cdp = await context.newCDPSession(page);
  const shot = async (file) => {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 2, mobile: false });
    await page.waitForTimeout(160);
    const box = await page.evaluate(() => { const r = document.querySelector("canvas.hunt-canvas").getBoundingClientRect();
      return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; });
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png", clip: { ...box, scale: 1 } });
    await writeFile(resolve(out, file), Buffer.from(data, "base64")); report.shots.push(file);
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await save();
  };
  const barrier = await S((s, kinds) => {
    const list = (s.customLevel?.terrain?.primitives ?? []).filter((p) => kinds.includes(p.kind));
    return list.find((p) => p.kind !== "low-ceiling" || p.clearance <= 200) ?? list[0] ?? null;
  }, sc.kinds);
  assert.ok(barrier, "no barrier primitive in this layout");
  report.barrier = barrier;
  // Staging: one hostile west of the barrier, patrol crossing it; the tallest one for a ceiling.
  const staged = await S((s, b) => {
    const live = s.enemies.filter((e) => e.alive);
    const pick = b.kind === "low-ceiling" ? [...live].sort((a, c) => c.height - a.height)[0] : live[0];
    for (const e of s.enemies) { e.x = 20; e.active = false; e.velocityX = 0; e.patrolLeft = 0; e.patrolRight = 60; }
    if (!pick) return null;
    s.player.x = b.x + b.width + 150; s.player.y = s.world.floorY - s.player.height; s.player.velocityX = 0; s.player.facing = -1;
    s.cameraX = Math.max(0, b.x + b.width / 2 - 640); s.cameraY = 0;
    const sizedFrom = pick.height;
    // No regular hostile of this region is taller than a low ceiling: the ceiling scenario stages one (labelled in report.json).
    if (b.kind === "low-ceiling" && pick.height <= b.clearance) pick.height = b.clearance + 40;
    pick.active = true; pick.x = b.x - pick.width - 100; pick.y = s.world.floorY - pick.height; pick.velocityX = 0;
    if (Number.isFinite(pick.knockbackRestY)) pick.knockbackRestY = pick.y;
    pick.patrolLeft = pick.x - 10; pick.patrolRight = b.x + b.width + 200;
    return { id: pick.id, kind: pick.kind ?? null, width: pick.width, height: pick.height, sizedFrom, x: pick.x };
  }, barrier);
  assert.ok(staged, "no live hostile");
  report.target = staged;
  report.staging.push(`hunter placed 150 px east of the barrier's east edge (the camera follows the hunter, so both stay on screen)`,
    `hostile ${staged.id} placed 100 px west of the barrier, patrol span ${Math.round(staged.x - 10)}–${barrier.x + barrier.width + 200} crossing it`,
    "every other hostile parked at x=20 (patrol 0–60) and deactivated",
    ...(staged.sizedFrom !== staged.height ? [`hostile height raised from ${staged.sizedFrom} to ${staged.height} px (clearance ${barrier.clearance}): no regular hostile of this region is that tall`] : []));
  await save();
  const look = () => S((s, a) => { const e = s.enemies.find((it) => it.id === a.id);
    s.cameraX = Math.max(0, a.bx - 640);
    return { t: +s.elapsed.toFixed(2), x: Math.round(e.x), right: Math.round(e.x + e.width), y: Math.round(e.y), h: Math.round(e.height), vx: Math.round(e.velocityX), alive: e.alive,
      hunterX: Math.round(s.player.x), barrierX: a.bx }; }, { id: staged.id, bx: barrier.x });
  let heldFor = 0, last = null;
  for (let i = 0; i < 200 && left() > 20000; i += 1) {
    const r = await look(); report.steps.push(r);
    if (Math.abs(r.right - barrier.x) <= 2) heldFor += 1; else heldFor = 0;
    last = r; if (heldFor >= 6) break;
    await page.waitForTimeout(400);
    if (i % 5 === 0) await save();
  }
  report.held = heldFor >= 6; report.final = last;
  await shot(name === "door" ? "01-enemy-held-at-sealed-door-first-city-ruins.png" : "02-tall-enemy-held-at-low-ceiling-thermal-caves.png");
  const after = await look(); report.afterShot = after;
} catch (error) {
  report.errors.push(String(error?.message ?? error));
} finally {
  report.finishedAt = new Date().toISOString();
  await save();
  await browser.close(); server.close();
  console.log(JSON.stringify({ held: report.held, final: report.final, target: report.target, errors: report.errors }));
}
