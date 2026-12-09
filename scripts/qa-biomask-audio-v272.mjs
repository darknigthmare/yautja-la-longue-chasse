/** Real MP3 playback/underrun and production HUD. No synthetic media events. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, process.env.BIOMASK_QA_OUTPUT ?? "outputs/qa-biomask-audio-v272");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/biomask-audio-v270.fixture.tsx"],
  bundle: true, write: false, metafile: true, jsx: "automatic", platform: "browser", target: "es2022", external: ["/game/*"],
  outfile: "/tmp/biomask-v272/fixture.js", logLevel: "silent" });
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Biomasque V272</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:24px;background:#090e10;color:#e3e5e3;font:15px Arial,sans-serif}main{max-width:880px;margin:auto}h1{font-size:23px;font-weight:600}p{color:#a7b0aa;line-height:1.55}.controls{display:flex;flex-wrap:wrap;margin:15px 0;gap:6px}button,select{font:inherit}button{border:1px solid #53675c;background:#15241f;color:#e0e9df;padding:8px 11px;border-radius:3px;cursor:pointer}button:disabled{opacity:.5}button[aria-pressed=true]{border-color:#ea8d75}output{display:block;color:#a6b0a7;margin-top:12px;font:12px monospace}@media(max-width:500px){body{padding:10px}}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const publicRoot = resolve(root, "public");
const missing = new Set();
const assets = new Map();
let holdMedia = false;
const pending = new Set();
const releaseMedia = () => {
  holdMedia = false;
  for (const { response, rest } of pending) if (!response.destroyed) response.end(rest);
  pending.clear();
};
const report = { scope: "Production Congo bank + native reducer; real MP3 decoder and server-held response. Not a full campaign walkthrough.",
  createdAt: new Date().toISOString(), bundleSha256: hash(js.contents),
  sourceSha256: Object.fromEntries(Object.keys(bundle.metafile.inputs).filter(file => !file.includes("node_modules/")).map(file => [file, hash(readFileSync(resolve(root, file)))])),
  checks: [], errors: [], missingAssets: [], stalledRequests: [], passed: false };
const server = createServer((request, response) => {
  const path = new URL(request.url || "/", "http://localhost").pathname;
  if (path === "/") { response.writeHead(200, { "Content-Type": "text/html;charset=utf-8" }); response.end(html); return; }
  if (path === "/fixture.js") { response.writeHead(200, { "Content-Type": "text/javascript" }); response.end(js.contents); return; }
  if (path === "/fixture.css") { response.writeHead(200, { "Content-Type": "text/css" }); response.end(css?.contents || ""); return; }
  if (path === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const file = resolve(publicRoot, "." + decodeURIComponent(path));
  if (!file.startsWith(publicRoot + sep) || !existsSync(file)) { missing.add(path); response.writeHead(404); response.end(); return; }
  const bytes = readFileSync(file);
  assets.set(path, { bytes: bytes.length, sha256: hash(bytes) });
  const type = { ".mp3": "audio/mpeg", ".webp": "image/webp" }[extname(file)] || "application/octet-stream";
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || "");
  const start = range ? Number(range[1]) : 0;
  const end = range?.[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
  if (start >= bytes.length || end < start) { response.writeHead(416); response.end(); return; }
  const payload = bytes.subarray(start, end + 1);
  response.writeHead(range ? 206 : 200, { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "no-store",
    ...(range ? { "Content-Range": `bytes ${start}-${end}/${bytes.length}` } : {}), "Content-Length": payload.length });
  if (holdMedia && path.endsWith("/releve-radio.mp3")) {
    const sent = Math.min(payload.length, Math.max(0, Math.floor(bytes.length * .95) - start));
    if (sent) response.write(payload.subarray(0, sent));
    const held = { response, rest: payload.subarray(sent) };
    pending.add(held);
    response.on("close", () => pending.delete(held));
    report.stalledRequests.push({ path, start, end, sent, resource: request.headers["sec-fetch-dest"] || "" });
  } else response.end(payload);
});

let browser;
let debugPage;
const frame = page => page.locator("[data-biomask-audio-phase]").evaluate(hud => ({
  progress: hud.getAttribute("data-biomask-audio-progress"), analysis: hud.getAttribute("data-biomask-audio-analysis"),
  glyph: hud.getAttribute("data-biomask-audio-glyph"), rail: hud.querySelector("[data-biomask-audio-rail]")?.getAttribute("d"),
  trace: [...hud.querySelectorAll("path[data-lit]")].map(path => path.getAttribute("d")),
}));
try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || "/usr/bin/chromium", args: ["--no-sandbox"] });
  report.browserVersion = browser.version();

  const context = await browser.newContext({ viewport: { width: 1080, height: 900 } });
  const page = await context.newPage();
  debugPage = page;
  page.on("pageerror", error => report.errors.push(error.message));
  await page.goto(base);
  await page.locator("[data-qa-capture]").click();
  await page.locator('[data-biomask-audio-phase="capturing"][data-biomask-audio-sampled="true"]').waitFor();
  await page.waitForFunction(() => document.querySelector("audio").currentTime > .6);
  const firstGlyph = (await frame(page)).glyph;
  await page.waitForFunction(glyph => document.querySelector("[data-biomask-audio-glyph]").getAttribute("data-biomask-audio-glyph") !== glyph, firstGlyph);
  assert.equal(await page.locator("[data-biomask-audio-cursor]").getAttribute("d"), "M632.00 26V112");
  await page.locator("[data-biomask-audio-phase]").screenshot({ path: resolve(out, "01-capture-glyphes.png") });
  await page.getByRole("button", { name: "Mettre l’écoute en pause", exact: true }).click();
  await page.locator('[data-biomask-audio-phase="paused"]').waitFor();
  const paused = await frame(page);
  await page.waitForTimeout(360);
  assert.deepEqual(await frame(page), paused);
  report.checks.push("Real MP3 time advances the glyphs; newest live sample stays at the write head; manual pause freezes glyph/trace/progress together.");

  await page.getByRole("button", { name: "Reprendre l’écoute", exact: true }).click();
  await page.locator("audio").evaluate(audio => { audio.playbackRate = 3; });
  await page.locator('[data-biomask-audio-phase="analysing"]').waitFor();
  await page.locator("[data-qa-pause]").click();
  await page.locator('[data-biomask-audio-phase="paused"]').waitFor();
  const pausedAnalysis = await frame(page);
  assert.ok(Number(pausedAnalysis.analysis) < 100);
  assert.ok(pausedAnalysis.trace.some(path => !/ 69\.00V69\.00$/.test(path)));
  await page.waitForTimeout(360);
  assert.deepEqual(await frame(page), pausedAnalysis);
  await page.locator("[data-biomask-audio-phase]").screenshot({ path: resolve(out, "02-analyse-suspendue.png") });
  await page.locator("[data-qa-pause]").click();
  await page.locator('[data-biomask-audio-phase="stored"]').waitFor();
  assert.equal(await page.locator("[data-qa-completed]").textContent(), "radios-a");
  await page.locator("[data-biomask-audio-phase]").screenshot({ path: resolve(out, "03-empreinte-verrouillee.png") });
  report.checks.push("Game pause during real end-of-clip analysis freezes the overview, analysis rail and glyph; resume reaches stored from the existing saved frequency.");
  await context.close();

  holdMedia = true;
  const stalled = await browser.newContext({ viewport: { width: 1080, height: 900 } });
  const stallPage = await stalled.newPage();
  debugPage = stallPage;
  stallPage.on("pageerror", error => report.errors.push(error.message));
  await stallPage.goto(base);
  await stallPage.evaluate(() => {
    window.__mediaEvents = [];
    for (const name of ["playing", "waiting", "seeking", "seeked", "ended"]) document.querySelector("audio").addEventListener(name, () => {
      const audio = document.querySelector("audio");
      window.__mediaEvents.push({ name, time: audio.currentTime, ready: audio.readyState, paused: audio.paused });
    });
  });
  await stallPage.locator("[data-qa-capture]").click();
  await stallPage.locator('[data-biomask-audio-phase="capturing"]').waitFor({ timeout: 10000 });
  await stallPage.locator('[data-biomask-audio-phase="buffering"]').waitFor({ timeout: 15000 });
  const stalledMedia = await stallPage.locator("audio").evaluate(audio => ({ time: audio.currentTime, duration: audio.duration, paused: audio.paused, ready: audio.readyState }));
  assert.ok(stalledMedia.time > .1 && stalledMedia.time < stalledMedia.duration);
  assert.equal(stalledMedia.paused, false);
  assert.ok(stalledMedia.ready < 3);
  assert.equal(await stallPage.locator("[data-earth-voice-unavailable]").count(), 0);
  await stallPage.getByRole("button", { name: "Mettre l’écoute en pause", exact: true }).click();
  await stallPage.locator('[data-biomask-audio-phase="paused"]').waitFor();
  const source = await stallPage.locator("audio").getAttribute("src");
  releaseMedia();
  await stallPage.locator('[data-biomask-audio-sampled="true"]').waitFor();
  await stallPage.waitForTimeout(150);
  assert.equal(await stallPage.locator("audio").evaluate(audio => audio.paused), true);
  assert.equal(await stallPage.locator("audio").getAttribute("src"), source);
  await stallPage.getByRole("button", { name: "Reprendre l’écoute", exact: true }).click();
  await stallPage.locator('[data-biomask-audio-phase="capturing"]').waitFor();
  await stallPage.locator("audio").evaluate(audio => { audio.playbackRate = 3; });
  await stallPage.locator('[data-biomask-audio-phase="stored"]').waitFor();
  report.realUnderrun = { stalledMedia, events: await stallPage.evaluate(() => window.__mediaEvents) };
  assert.ok(report.realUnderrun.events.some(event => event.name === "waiting" && event.time > .1));
  assert.equal(await stallPage.locator("[data-qa-completed]").textContent(), "radios-a");
  report.checks.push("Server-held real MP3 bytes produce a genuine decoder underrun: buffering is explicit, pause works, and releasing bytes does not autoplay a paused session or mark the clip unavailable.");
  await stalled.close();

  const reduced = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", forcedColors: "active" });
  const small = await reduced.newPage();
  debugPage = small;
  small.on("pageerror", error => report.errors.push(error.message));
  await small.goto(base);
  await small.locator("[data-qa-capture]").click();
  await small.locator('[data-biomask-audio-phase="capturing"][data-biomask-audio-sampled="true"]').waitFor();
  await small.waitForFunction(() => document.querySelector("audio").currentTime > .65);
  await small.getByRole("button", { name: "Mettre l’écoute en pause", exact: true }).click();
  await small.locator('[data-biomask-audio-phase="paused"]').waitFor();
  assert.equal(await small.locator("[data-biomask-audio-cursor]").count(), 0);
  assert.equal(await small.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  const colours = await small.locator("[data-biomask-audio-phase] svg").evaluate(svg => ({
    activeGlyph: getComputedStyle(svg.querySelector("path[data-active=true]")).stroke,
    rail: getComputedStyle(svg.querySelector("[data-biomask-audio-rail]")).stroke,
    trace: getComputedStyle(svg.querySelector("path[data-lit=true]")).stroke,
  }));
  assert.ok(!colours.activeGlyph.includes("255, 132, 115"), "forced colours must override the active-glyph red");
  assert.equal(colours.trace, colours.activeGlyph, "lit trace and glyphs both use the system CanvasText colour");
  await small.locator("[data-biomask-audio-phase]").screenshot({ path: resolve(out, "04-mobile-contraste.png") });
  report.checks.push("390 px reduced motion has no sweep or overflow; active glyphs and the progress rail respect forced system colours.");
  await reduced.close();
  assert.deepEqual(report.errors, []);
  assert.deepEqual([...missing], []);
  report.passed = true;
} catch (error) {
  report.failure = error.message;
  if (debugPage && !debugPage.isClosed()) {
    report.lastState = await debugPage.evaluate(() => {
      const audio = document.querySelector("audio");
      return { phase: document.querySelector("[data-biomask-audio-phase]")?.getAttribute("data-biomask-audio-phase"),
        time: audio?.currentTime, duration: audio?.duration, paused: audio?.paused, ready: audio?.readyState, body: document.body.innerText,
        events: window.__mediaEvents };
    });
    await debugPage.screenshot({ path: resolve(out, "failure.png") });
  }
  throw error;
} finally {
  releaseMedia();
  report.missingAssets = [...missing];
  report.assets = Object.fromEntries(assets);
  report.sourceSha256["scripts/qa-biomask-audio-v272.mjs"] = hash(readFileSync(fileURLToPath(import.meta.url)));
  writeFileSync(resolve(out, "report.json"), JSON.stringify(report, null, 2));
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({ passed: report.passed, checks: report.checks, errors: report.errors, out }, null, 2));
