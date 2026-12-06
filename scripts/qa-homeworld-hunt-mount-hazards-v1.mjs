/**
 * Browser QA for mount hazard reactions and forced dismounts in Homeworld region hunts
 * (homeworldHuntMountV1.ts in HuntCanvas), outside Cold Crown and with mounts other than ice_fang.
 * Served from an esbuild bundle of tests/browser/homeworld-hunt-mounts-v1.fixture.tsx.
 * Layouts are the seed's own (found by computation, no staged hazard). Staging through the QA hook
 * (`__HUNT_QA_EXPOSE__`) is limited to placing the hunter beside the mount post and parking the
 * hostiles near the zone; mounting, riding, climbing and waiting for the hazard cycle are real input/time.
 * Usage: node scripts/qa-homeworld-hunt-mount-hazards-v1.mjs <refusal|panic|climb|zone>
 * Shots and report.json in production/qa/evidence/homeworld-hunt-mounts-v1-20261206/hazards/ (QA_OUT overrides).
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
const out = resolve(root, process.env.QA_OUT ?? "production/qa/evidence/homeworld-hunt-mounts-v1-20261206/hazards");
const SCENARIOS = {
  refusal: { region: "luminous-marshes", mount: "kha_rha", seed: 20261206, hazard: "spore-cloud" },
  panic: { region: "storm-chain", mount: "forest_stalker_mount", seed: 20261206, hazard: "electrical-surge" },
  climb: { region: "pillar-jungle", mount: "forest_stalker_mount", seed: 20261206, climbable: "vine" },
  zone: { region: "luminous-marshes", mount: "kha_rha", seed: 20261206 },
};
const name = process.argv[2] ?? "refusal";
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
const report = { startedAt: new Date().toISOString(), ...sc, seedSource: "computed (scratchpad seed search): the seed's own layout puts the hazard/climbable inside the mount zone",
  staging: ["hunter placed 40 px east of the mount post, camera snapped", "every hostile parked at x=20 (patrol 0–60) and deactivated"],
  viewport: "1280x720, interaction at DPR 1, shots at DPR 2", steps: [], shots: [], errors: [] };
const save = async () => { all.scenarios[name] = report; all.updatedAt = new Date().toISOString(); await writeFile(reportPath, JSON.stringify(all, null, 2)); };
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(30000);
  page.on("pageerror", (error) => report.errors.push(error.message));
  page.on("response", (response) => { if (response.status() === 404) report.errors.push(`404: ${new URL(response.url()).pathname}`); });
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
  const ride = () => S((s) => { const m = s.mountV1?.state; return { t: +s.elapsed.toFixed(2), phase: m?.phase ?? null,
    forced: m?.lastForced ?? null, inside: m?.inside ?? [], exposures: m?.exposures ?? {}, x: Math.round(s.player.x + s.player.width / 2),
    mountX: m ? Math.round(m.mountX) : null, near: s.enemies.filter((e) => e.alive && Math.abs(e.x - s.player.x) < 700).map((e) => `${e.id}@${Math.round(e.x)}:${e.active}`), climbing: s.player.climbing, health: Math.round(s.player.health ?? 0), message: s.message ?? null }; });
  const step = async (label, extra = {}) => { report.steps.push({ step: label, ...(await ride()), ...extra }); await save(); };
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
  const tap = async (key, ms = 90) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };
  /** Polls `fn(state)` until truthy, capped by `ms` and the run cap. */
  const until = async (fn, ms, arg) => { const end = Date.now() + Math.min(ms, left()); while (Date.now() < end) { if (await S(fn, arg)) return true; await page.waitForTimeout(150); } return false; };
  const follow = () => S((s) => { s.cameraX = Math.max(0, s.player.x - 1280 * 0.45); });
  /** Ride with short key taps until the hunter centre passes `target` (or `stop(state)` holds). */
  const rideTo = async (target, stopFn) => {
    for (let i = 0; i < 80 && left() > 0; i += 1) {
      const r = await ride();
      if (stopFn && await S(stopFn)) return r;
      const d = target - r.x; if (Math.abs(d) < 18 || r.phase === "on-foot") return r;
      await tap(d > 0 ? "KeyD" : "KeyQ", Math.max(40, Math.min(220, Math.abs(d) / 465 * 1000)));
      await page.waitForTimeout(120);
    }
    return ride();
  };
  const qa = await page.evaluate(() => window.__qaMount);
  const level = await S((s) => ({ hazards: s.world.hazards.map((h) => ({ id: h.id, kind: h.kind, x: h.x, width: h.width, cycle: h.cycle })),
    climbables: s.world.climbables.map((c) => ({ id: c.id, kind: c.kind, x: c.x, width: c.width, y: c.y })) }));
  const within = (z, it) => it.x < z.x1 && it.x + it.width > z.x0;
  const zone = qa.mounts.zones.find((z) => (!sc.hazard || level.hazards.some((h) => h.kind === sc.hazard && within(z, h))) &&
    (!sc.climbable || level.climbables.some((c) => c.kind === sc.climbable && within(z, c)))) ?? qa.mounts.zones[0];
  report.zone = zone; report.rider = qa.rider;
  const hz = sc.hazard ? level.hazards.find((h) => h.kind === sc.hazard && within(zone, h)) : null;
  const cl = sc.climbable ? level.climbables.find((c) => c.kind === sc.climbable && within(zone, c)) : null;
  report.hazard = hz; report.climbableUsed = cl;
  await S((s, z) => { s.player.x = z.postX + 40 - s.player.width / 2; s.player.y = s.world.floorY - s.player.height; s.player.velocityX = 0; s.player.facing = -1;
    s.cameraX = Math.max(0, s.player.x - 1280 * 0.45); s.cameraY = 0;
    for (const e of s.enemies) { e.x = 20; e.active = false; e.velocityX = 0; e.patrolLeft = 0; e.patrolRight = 60; } }, zone);
  await page.waitForTimeout(600);
  for (let attempt = 0; attempt < 6 && left() > 0; attempt += 1) {
    await canvas.focus(); await tap("KeyE");
    await page.waitForTimeout(400);
    if (await S((s) => s.mountV1?.state.phase !== "on-foot")) break;
  }
  assert.ok(await until((s) => s.mountV1?.state.phase === "mounted", 20000), "never mounted");
  await step("mounted");

  if (name === "refusal") {
    // Ride until the body is inside the cloud's span; then wait for the cloud's own cycle.
    await rideTo(hz.x + hz.width / 2, (s) => (s.mountV1?.state.inside ?? []).length > 0);
    await follow(); await step("at-cloud");
    assert.ok(await until((s) => (s.mountV1?.state.inside ?? []).includes("toxic"), 30000), "cloud never active on the rider");
    await step("cloud-active");
    const from = (await ride()).x;
    await page.keyboard.down("KeyD"); await page.waitForTimeout(700);
    await follow(); await step("pushing-into-cloud", { from });
    await shot("01-refusal-kha_rha-spore-cloud-luminous-marshes.png");
    await page.keyboard.up("KeyD");
    await step("after", { movedWhileRefusing: (await ride()).x - from });
  } else if (name === "panic") {
    await rideTo(hz.x + hz.width / 2);
    await follow(); await step("in-surge-lane");
    assert.ok(await until((s) => (s.mountV1?.state.exposures?.explosions ?? 0) >= 1, 30000), "first surge never reached");
    await step("first-surge");
    await until((s) => (s.mountV1?.state.inside ?? []).length === 0, 20000);
    await step("first-surge-over");
    assert.ok(await until((s) => s.mountV1?.state.lastForced === "panic", 40000), "no panic on the second surge");
    await follow(); await step("panic");
    await shot("02-panic-forest_stalker-electrical-surge-storm-chain.png");
    await page.waitForTimeout(700); await step("after");
  } else if (name === "climb") {
    await rideTo(cl.x + cl.width / 2);
    await follow(); await step("at-vine");
    await page.keyboard.down("ArrowUp");
    assert.ok(await until((s) => s.mountV1?.state.lastForced === "climb", 15000), "no climb dismount");
    await step("forced-climb");
    await page.waitForTimeout(450);
    await follow(); await step("climbing");
    await shot("03-climb-dismount-forest_stalker-pillar-jungle.png");
    await page.keyboard.up("ArrowUp");
  } else if (name === "zone") {
    await page.keyboard.down("KeyQ");
    assert.ok(await until((s) => s.mountV1?.state.lastForced === "zone", 20000), "no zone dismount");
    await page.keyboard.up("KeyQ");
    await step("forced-zone");
    await page.waitForTimeout(250);
    await follow(); await step("dismounted");
    await shot("04-zone-exit-dismount-kha_rha-luminous-marshes.png");
  }
} catch (error) {
  report.errors.push(String(error?.message ?? error));
} finally {
  report.finishedAt = new Date().toISOString();
  await save();
  await browser.close(); server.close();
  console.log(JSON.stringify(report, null, 1));
}
