/**
 * Browser QA for the Black God trial and the Elite clan rites played in real time, served from an esbuild
 * bundle of tests/browser/black-god-elite-rites-action-v1.fixture.tsx (real panels, HuntCanvas, arena runtime).
 * At most 6 screenshots (DPR 2), no video or trace, in production/qa/evidence/black-god-elite-rites-action-v1-20261206/.
 * Usage: node scripts/qa-black-god-elite-rites-action-v1.mjs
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
const out = resolve(root, "production/qa/evidence/black-god-elite-rites-action-v1-20261206");
const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/black-god-elite-rites-action-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "qa.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.contents;
assert.ok(js && css);
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><title>Black God / rites V1</title><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}button{font:inherit;color:inherit;border-radius:4px;cursor:pointer;border:1px solid #6f8f96;background:#141a1d;padding:8px 10px}button:disabled{opacity:.5}</style><link rel="stylesheet" href="/qa.css"></head><body><div id="root"></div><script src="/qa.js"></script></body></html>`;
const types = { ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/qa.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/qa.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
  const asset = bundle.outputFiles.find((file) => pathname.startsWith("/assets-qa/") && file.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("absent"); }
});

const report = { startedAt: new Date().toISOString(), viewport: "1100x700@2", steps: [], shots: [], errors: [] };
await mkdir(out, { recursive: true });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });
const hold = async (page, code, ms) => { await page.keyboard.down(code); await page.waitForTimeout(ms); await page.keyboard.up(code); };
async function open(mode) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: 2, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(45000);
  page.on("pageerror", (error) => report.errors.push(`${mode}: ${error.message}`));
  page.on("response", (response) => { if (response.status() === 404) report.errors.push(`${mode} 404: ${new URL(response.url()).pathname}`); });
  await page.goto(`http://127.0.0.1:${port}/?mode=${mode}`, { waitUntil: "domcontentloaded" });
  return { context, page, shot: async (file) => { await page.screenshot({ path: resolve(out, file) }); report.shots.push(file); } };
}
try {
  // ---------------- Black God ----------------
  if (process.env.QA_ONLY !== "elite") {
    const { context, page, shot } = await open("black-god");
    await page.locator("[data-black-god-choice]").waitFor();
    report.steps.push({ step: "bg-chooser", modes: await page.locator("[data-black-god-mode]").evaluateAll((n) => n.map((b) => b.getAttribute("data-black-god-mode"))) });
    await shot("01-black-god-chooser.png");
    await page.locator('[data-black-god-mode="action"]').click();
    await page.locator('[data-black-god-action-v1="brief"]').waitFor();
    report.steps.push({ step: "bg-brief", levelId: await page.locator("[data-black-god-action-v1]").getAttribute("data-level-id") });
    await page.locator("[data-black-god-action-start]").click();
    const canvas = page.locator('[data-black-god-action-v1="hunt"] canvas').first();
    await canvas.waitFor();
    await page.waitForTimeout(4000);
    const begin = page.getByRole("button", { name: /Commencer la chasse/ }).first();
    if (await begin.isVisible().catch(() => false)) { await begin.click(); await page.waitForTimeout(2500); }
    await canvas.click({ position: { x: 40, y: 40 } }).catch(() => {});
    // The headless machine renders a few frames per second and the runtime clamps each frame's step, so
    // game time runs slower than wall time: the budget is long. Walk east until something wounds the hunter,
    // then hold the ground striking until the hunt ends in a death (the retreat to record).
    const nat = () => page.evaluate(() => { const n = document.querySelector("[data-hunt-native-x]");
      return n ? { x: Number(n.getAttribute("data-hunt-native-x")), health: Number(n.getAttribute("data-hunt-native-health")) } : null; });
    let died = false, shotPlay = false, firstHit = null;
    const track = [];
    const began = Date.now();
    for (let leg = 0; Date.now() - began < Number(process.env.QA_BG_PLAY_MS ?? 300000); leg += 1) {
      const at = await nat();
      if (leg % 10 === 0) track.push({ t: Math.round((Date.now() - began) / 1000), ...at });
      if (at && at.health < 160 && !firstHit) firstHit = { t: Math.round((Date.now() - began) / 1000), ...at };
      if (!firstHit && at && at.x < 3200) { await hold(page, "KeyD", 1500); await page.keyboard.press("KeyJ"); }
      else { await page.keyboard.press("KeyJ"); await page.waitForTimeout(800); }
      if (!shotPlay && firstHit && Date.now() - began > firstHit.t * 1000 + 8000) { shotPlay = true; await shot("02-black-god-in-play.png"); }
      if (await page.getByText("SIGNAL VITAL PERDU").count()) { died = true; break; }
    }
    report.steps.push({ step: "bg-track", firstHit, track });
    if (!shotPlay) await shot("02-black-god-in-play.png");
    report.steps.push({ step: "bg-play", died, hud: (await page.locator('[data-black-god-action-v1="hunt"]').innerText()).replace(/\s+/g, " ").slice(0, 600) });
    if (!died && !(await page.locator('[role="dialog"]').count())) { await page.keyboard.press("Escape"); await page.waitForTimeout(800); }
    const abandon = page.getByRole("button", { name: /abandon|quitter|repli/i }).first();
    await abandon.click();
    const confirm = page.getByRole("button", { name: /confirm|abandonner|oui/i }).first();
    if (await confirm.isVisible().catch(() => false)) await confirm.click();
    await page.locator('[data-black-god-action-v1="debrief"]').waitFor({ timeout: 20000 });
    const outcome = await page.locator("[data-black-god-action-v1]").getAttribute("data-outcome");
    await page.locator("[data-black-god-action-continue]").click();
    await page.waitForTimeout(500);
    const record = page.locator("[data-black-god-record]");
    if (await record.count()) await record.click();
    await page.waitForTimeout(500);
    const log = await page.evaluate(() => window.__qa);
    report.steps.push({ step: "bg-outcome", outcome, writes: log.writes, panel: (await page.locator("[data-black-god-v162]").innerText()).replace(/\s+/g, " ").slice(0, 700) });
    if (outcome === "defaite") assert.equal(log.writes[0]?.state.failedAttempts, 1);
    if (outcome === "quitte") assert.equal(log.writes.length, 0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot("03-black-god-outcome.png");
    await context.close();
  }
  // ---------------- Elite rites ----------------
  {
    const { context, page, shot } = await open("elite");
    await page.locator("[data-elite-clan-choice]").waitFor();
    await page.locator('[data-elite-clan-mode="action"]').click();
    const arena = page.locator("[data-elite-rites-action-v1]");
    await arena.waitFor();
    await page.waitForTimeout(800);
    await shot("04-elite-rites-chooser-and-arena.png");
    await arena.focus();
    // Vestibule (4,5) → row 4 → column 2 → blades post (2,3). 250 px/s, 96 px tiles.
    await hold(page, "ArrowUp", 384); await hold(page, "ArrowLeft", 768); await hold(page, "ArrowUp", 384);
    await page.waitForTimeout(200);
    const post = await arena.getAttribute("data-post");
    report.steps.push({ step: "elite-walk", post });
    assert.equal(post, "blades");
    await page.keyboard.press("KeyE");
    const keyFor = { "Pas à gauche": "ArrowLeft", "Pas à droite": "ArrowRight", "Tailler": "KeyJ", "Parer": "KeyK" };
    let answered = 0, midShot = false;
    const until = Date.now() + 40000;
    let lastCue = "";
    while (Date.now() < until) {
      const state = await arena.getAttribute("data-elite-rites-action-v1");
      if (state === "walk" && answered > 0) break;
      // Read the cue and its progress line in one evaluation, so both belong to the same render.
      const { cue, progress } = await page.evaluate(() => ({ cue: document.querySelector("[data-elite-rites-cue]")?.textContent ?? null,
        progress: document.querySelector("[data-elite-rites-hud]")?.textContent ?? "" }));
      if (cue && progress !== lastCue) {
        lastCue = progress;
        await page.waitForTimeout(150);
        if (answered === 4 && !midShot) { midShot = true; await shot("05-elite-rites-trial-live.png"); }
        await page.keyboard.press(keyFor[cue.trim()] ?? "KeyJ");
        answered += 1;
        report.steps.push({ step: "elite-cue", cue: cue.trim(), key: keyFor[cue.trim()] ?? "KeyJ" });
      } else await page.waitForTimeout(60);
    }
    await page.waitForTimeout(600);
    const log = await page.evaluate(() => window.__qa);
    const arenaMessage = await page.locator("[data-elite-rites-message]").textContent().catch(() => null);
    report.steps.push({ step: "elite-blades", answered, arenaMessage, messages: log.messages, writes: log.writes.map((w) => ({ position: w.command.position, id: w.command.operation.id, trials: w.state.trials?.map((t) => [t.id, t.trace.length]) })) });
    await shot("06-elite-rites-recorded.png");
    assert.equal(log.writes.length, 1, "the blades trial is written to the register");
    await context.close();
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
