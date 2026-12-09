/** Terminal media continuity through real controls and original MP3 playback. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, process.env.BIOMASK_QA_OUTPUT ?? "production/hunt-feedback-v277/biomask");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/biomask-audio-v270.fixture.tsx"],
  bundle: true, write: false, metafile: true, jsx: "automatic", platform: "browser", target: "es2022", external: ["/game/*"],
  outfile: "/tmp/biomask-v277/fixture.js", logLevel: "silent" });
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Biomasque V277</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:24px;background:#090e10;color:#e3e5e3;font:15px Arial,sans-serif}main{max-width:880px;margin:auto}h1{font-size:23px;font-weight:600}p{color:#a7b0aa;line-height:1.55}.controls{display:flex;flex-wrap:wrap;margin:15px 0;gap:6px}button,select{font:inherit}button{border:1px solid #53675c;background:#15241f;color:#e0e9df;padding:8px 11px;border-radius:3px;cursor:pointer}button:disabled{opacity:.5}button[aria-pressed=true]{border-color:#ea8d75}output{display:block;color:#a6b0a7;margin-top:12px;font:12px monospace}@media(max-width:500px){body{padding:10px}}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const publicRoot = resolve(root, "public");
const assets = new Map(), missing = new Set();
const report = { scope: "Production voice bank and native field reducer in the V270 isolated browser fixture. Original MP3 playback, native ended events and normal UI controls; no full campaign or film-fidelity claim.",
  createdAt: new Date().toISOString(), bundleSha256: hash(js.contents),
  sourceSha256: Object.fromEntries([...Object.keys(bundle.metafile.inputs).filter(file => !file.includes("node_modules/")),
    "scripts/qa-biomask-continuity-v277.mjs"].map(file => [file, hash(readFileSync(resolve(root, file)))])),
  checks: [], errors: [], observations: {}, missingAssets: [], changedSources: [], passed: false };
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
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || "");
  const start = range ? Number(range[1]) : 0;
  const end = range?.[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
  if (start >= bytes.length || end < start) { response.writeHead(416); response.end(); return; }
  const payload = bytes.subarray(start, end + 1);
  response.writeHead(range ? 206 : 200, { "Content-Type": { ".mp3": "audio/mpeg", ".webp": "image/webp" }[extname(file)] || "application/octet-stream",
    "Accept-Ranges": "bytes", "Cache-Control": "no-store", "Content-Length": payload.length,
    ...(range ? { "Content-Range": `bytes ${start}-${end}/${bytes.length}` } : {}) });
  response.end(payload);
});

let browser;
let debugPage;
const snapshot = page => page.locator("[data-biomask-audio-phase]").evaluate(hud => {
  const audio = document.querySelector("audio");
  return { phase: hud.getAttribute("data-biomask-audio-phase"), progress: hud.getAttribute("data-biomask-audio-progress"),
    analysis: hud.getAttribute("data-biomask-audio-analysis"), glyph: hud.getAttribute("data-biomask-audio-glyph"),
    motion: hud.getAttribute("data-biomask-audio-motion"), muted: hud.getAttribute("data-biomask-audio-muted"),
    rail: hud.querySelector("[data-biomask-audio-rail]")?.getAttribute("d"),
    trace: [...hud.querySelectorAll("path[data-lit]")].map(path => path.getAttribute("d")),
    status: hud.querySelector('[role="status"]')?.textContent, source: audio.getAttribute("src"),
    time: audio.currentTime, duration: audio.duration, ended: audio.ended, paused: audio.paused,
    volume: audio.volume, memory: document.querySelector("[data-qa-completed]").textContent };
});
const record = async (name, check) => {
  try { await check(); report.checks.push({ name, passed: true }); }
  catch (error) { report.checks.push({ name, passed: false, failure: error.message }); }
};
try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || "/usr/bin/chromium", args: ["--no-sandbox"] });
  report.browserVersion = browser.version();
  const newPage = async (reduced = false) => {
    const context = await browser.newContext({ viewport: { width: reduced ? 390 : 1080, height: 900 }, reducedMotion: reduced ? "reduce" : "no-preference" });
    const page = await context.newPage(); debugPage = page;
    page.on("pageerror", error => report.errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    return { context, page, phase: value => page.locator(`[data-biomask-audio-phase="${value}"]`).waitFor(),
      audio: page.locator("audio"), hud: page.locator("[data-biomask-audio-phase]") };
  };
  const speedUp = async page => {
    await page.waitForFunction(() => Number.isFinite(document.querySelector("audio").duration));
    await page.locator("audio").evaluate(audio => { audio.playbackRate = 4; });
  };
  {
    const { context, page, phase, audio, hud } = await newPage();
    await page.locator("[data-qa-capture]").click(); await phase("capturing"); await speedUp(page); await phase("stored");
    const captured = await snapshot(page);
    await hud.screenshot({ path: resolve(out, "01-capture-complete.png") });
    await page.getByLabel("Restitution").selectOption("radio");
    const captureChoice = await snapshot(page);
    report.observations.captureOutputChange = { before: captured, after: captureChoice };
    await hud.screenshot({ path: resolve(out, "02-capture-output-choice.png") });
    await record("A completed capture keeps its stored phase and full PCM overview when the next output is selected.", () => assert.deepEqual(captureChoice, captured));

    await page.getByRole("button", { name: "Écouter la phrase", exact: true }).click(); await phase("playing");
    await speedUp(page); await phase("finished");
    const finished = await snapshot(page);
    await page.getByLabel("Restitution").selectOption("voix");
    const playbackChoice = await snapshot(page);
    report.observations.playbackOutputChange = { before: finished, after: playbackChoice };
    await hud.screenshot({ path: resolve(out, "03-playback-output-choice.png") });
    await record("A naturally finished playback remains finished after changing the next output; it is not labelled interrupted.", () => assert.deepEqual(playbackChoice, finished));

    await page.locator("[data-qa-next]").click(); await page.locator("[data-qa-capture]").click();
    await phase("capturing"); await speedUp(page); await phase("stored");
    const queued = await snapshot(page);
    await page.locator("label").filter({ has: page.locator('input[value="releve"]') }).click();
    const phraseChoice = await snapshot(page);
    report.observations.phraseChange = { before: queued, after: phraseChoice };
    await record("Selecting another recorded phrase preserves the completed B source and overview until a new playback begins.", async () => {
      assert.deepEqual(phraseChoice, queued);
      assert.equal(queued.memory, "radios-a,radios-b");
      assert.match(queued.source, /guetteur-radio\.mp3$/);
      assert.equal(await page.locator('input[value="releve"]').isChecked(), true);
      assert.equal(await hud.getByText("Le guetteur · 2/2", { exact: true }).count(), 1);
    });
    assert.equal(await page.locator('input[value="releve"]').isChecked(), true);

    await page.getByRole("button", { name: "Écouter la phrase", exact: true }).click(); await phase("playing");
    await audio.evaluate(audio => { audio.playbackRate = 1; });
    await page.waitForFunction(() => document.querySelector("audio").currentTime > .4);
    await page.getByLabel("Restitution").selectOption("radio"); await phase("interrupted");
    const interrupted = await snapshot(page);
    await page.waitForTimeout(180);
    await record("Changing output during live playback still interrupts it, freezes time and preserves native voice memory.", async () => {
      assert.deepEqual(await snapshot(page), interrupted);
      assert.equal(interrupted.paused, true); assert.equal(interrupted.ended, false);
      assert.equal(interrupted.memory, "radios-a,radios-b");
    });

    await page.getByRole("button", { name: "Écouter la phrase", exact: true }).click(); await phase("playing");
    await page.waitForFunction(() => document.querySelector("audio").currentTime > .4);
    await page.getByRole("button", { name: "Mettre l’écoute en pause", exact: true }).click(); await phase("paused");
    const paused = await snapshot(page);
    await page.getByLabel("Restitution").selectOption("voix"); await phase("interrupted");
    const pausedChoice = await snapshot(page);
    report.observations.pausedChoice = { before: paused, after: pausedChoice };
    await record("A different output selected during manual pause still interrupts the unfinished session without resuming its audio.", () => {
      assert.equal(pausedChoice.source, paused.source); assert.equal(pausedChoice.time, paused.time);
      assert.equal(pausedChoice.paused, true); assert.equal(pausedChoice.ended, false);
      assert.equal(pausedChoice.memory, paused.memory);
    });

    await page.route("**/releve-voix.mp3", route => route.fulfill({ status: 503, body: "temporary media outage" }));
    await page.getByRole("button", { name: "Écouter la phrase", exact: true }).click(); await phase("unavailable");
    const failed = await snapshot(page);
    await page.locator("label").filter({ has: page.locator('input[value="pirogue"]') }).click();
    const failedChoice = await snapshot(page);
    report.observations.failedChoice = { before: failed, after: failedChoice };
    await record("A failed session remains attributed to its original source after another phrase is selected; only explicit playback opens the new source.", async () => {
      assert.deepEqual(failedChoice, failed);
      assert.equal(await page.locator('input[value="pirogue"]').isChecked(), true);
      assert.equal(await page.locator("[data-earth-voice-unavailable]").getAttribute("data-earth-voice-unavailable"), "releve");
      await page.getByLabel("Restitution").selectOption("radio");
      await page.unroute("**/releve-voix.mp3");
      await page.getByRole("button", { name: "Écouter la phrase", exact: true }).click(); await phase("playing");
      assert.match(await audio.getAttribute("src"), /pirogue-radio\.mp3$/);
      assert.equal(await page.locator("[data-earth-voice-unavailable]").count(), 0);
      assert.equal(await hud.getByText("La pirogue", { exact: true }).count(), 1);
      assert.equal(await page.locator("[data-qa-completed]").textContent(), failed.memory);
    });
    await context.close();
  }
  {
    const { context, page, phase, hud } = await newPage(true);
    await page.locator("[data-qa-mute]").click();
    await page.locator("[data-qa-capture]").click(); await phase("capturing"); await speedUp(page); await phase("stored");
    const before = await snapshot(page);
    await page.getByLabel("Restitution").selectOption("radio");
    const after = await snapshot(page);
    report.observations.reducedMuted = { before, after };
    await hud.screenshot({ path: resolve(out, "04-reduced-muted-output-choice.png") });
    await record("At 390 px with reduced motion and muted audio, a terminal choice retains the same static trace without overflow or a sweep.", async () => {
      assert.deepEqual(after, before); assert.equal(after.motion, "reduced"); assert.equal(after.muted, "true");
      assert.equal(after.volume, 0); assert.equal(await hud.locator("[data-biomask-audio-cursor]").count(), 0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    });
    await context.close();
  }
  {
    const { context, page, phase } = await newPage();
    await page.locator("[data-qa-capture]").click(); await phase("capturing"); await speedUp(page); await phase("analysing");
    const before = await snapshot(page);
    await page.getByLabel("Restitution").selectOption("radio");
    const after = await snapshot(page);
    report.observations.analysisChoice = { before, after };
    await record("Choosing the next output after audio ended lets the existing analysis finish exactly once from its confirmed recording.", async () => {
      assert.equal(after.phase, "analysing"); assert.equal(after.source, before.source);
      assert.equal(after.time, before.time); assert.equal(after.ended, true);
      assert.ok(Number(after.analysis) >= Number(before.analysis));
      await page.locator('[data-biomask-audio-phase="stored"]').waitFor({ timeout: 2500 });
      assert.equal(await page.locator("[data-qa-completed]").textContent(), "radios-a");
    });
    await context.close();
  }
  assert.deepEqual(report.errors, []); assert.deepEqual([...missing], []);
  report.passed = report.checks.every(check => check.passed);
} catch (error) {
  report.failure = error.message;
  if (debugPage && !debugPage.isClosed()) await debugPage.screenshot({ path: resolve(out, "failure.png") });
} finally {
  report.missingAssets = [...missing]; report.assets = Object.fromEntries(assets);
  report.changedSources = Object.entries(report.sourceSha256).filter(([file, sha]) => hash(readFileSync(resolve(root, file))) !== sha).map(([file]) => file);
  if (report.changedSources.length) report.passed = false;
  writeFileSync(resolve(out, "report.json"), JSON.stringify(report, null, 2));
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({ passed: report.passed, checks: report.checks, failure: report.failure, errors: report.errors, out }, null, 2));
if (!report.passed) process.exitCode = 1;
