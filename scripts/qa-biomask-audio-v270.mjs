/** Browser proof with the real Congo MP3 files; no microphone, oscillator or fake media events. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "outputs/qa-biomask-audio-v270");
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/biomask-audio-v270.fixture.tsx"],
  bundle: true, write: false, jsx: "automatic", platform: "browser", target: "es2022", external: ["/game/*"], outfile: "/tmp/biomask-v270/fixture.js", logLevel: "silent" });
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Biomasque V270</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:24px;background:#090e10;color:#e3e5e3;font:15px Arial,sans-serif}main{max-width:880px;margin:auto}h1{font-size:23px;font-weight:600}p{color:#a7b0aa;line-height:1.55}.controls{display:flex;flex-wrap:wrap;margin:15px 0;gap:6px}button,select{font:inherit}button{border:1px solid #53675c;background:#15241f;color:#e0e9df;padding:8px 11px;border-radius:3px;cursor:pointer}button:disabled{opacity:.5}button[aria-pressed=true]{border-color:#ea8d75}output{display:block;color:#a6b0a7;margin-top:12px;font:12px monospace}@media(max-width:500px){body{padding:10px}}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const publicRoot = resolve(root, "public");
const missing = new Set();
const server = createServer((request, response) => {
  const path = new URL(request.url || "/", "http://localhost").pathname;
  if (path === "/") { response.writeHead(200, { "Content-Type": "text/html;charset=utf-8" }); response.end(html); return; }
  if (path === "/fixture.js") { response.writeHead(200, { "Content-Type": "text/javascript" }); response.end(js.contents); return; }
  if (path === "/fixture.css") { response.writeHead(200, { "Content-Type": "text/css" }); response.end(css?.contents || ""); return; }
  if (path === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const file = resolve(publicRoot, "." + decodeURIComponent(path));
  if (!file.startsWith(publicRoot + sep) || !existsSync(file)) { missing.add(path); response.writeHead(404); response.end(); return; }
  const bytes = readFileSync(file);
  const type = { ".mp3": "audio/mpeg", ".webp": "image/webp" }[extname(file)] || "application/octet-stream";
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || "");
  if (range) {
    const start = Number(range[1]);
    const end = range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
    response.writeHead(206, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Range": `bytes ${start}-${end}/${bytes.length}`, "Content-Length": end - start + 1 });
    response.end(bytes.subarray(start, end + 1));
  } else { response.writeHead(200, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Length": bytes.length }); response.end(bytes); }
});

const report = { scope: "Production voice-bank component + native field reducer in an isolated fixture; no full campaign run.",
  checks: [], errors: [], missingAssets: [], passed: false };
let browser;
let debugPage;
try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || "/usr/bin/chromium", args: ["--no-sandbox"] });
  const context = await browser.newContext({ viewport: { width: 1080, height: 900 } });
  const page = await context.newPage();
  debugPage = page;
  page.on("pageerror", error => report.errors.push(error.message));
  await page.goto(base);
  const hud = page.locator("[data-biomask-audio-phase]");
  const player = page.locator("[data-earth-voice-audio]");
  const phase = async value => page.locator(`[data-biomask-audio-phase="${value}"]`).waitFor();
  const finishClip = async () => {
    await page.waitForFunction(() => Number.isFinite(document.querySelector("audio").duration));
    // Let the real decoder reach ended. A 3x test rate avoids manufacturing completion events.
    await player.evaluate(audio => { audio.playbackRate = 3; });
  };
  await page.locator("[data-qa-refuse]").click();
  await page.locator("[data-qa-capture]").click();
  assert.equal(await hud.count(), 0);
  assert.equal(await player.getAttribute("src"), null);
  assert.equal(await page.locator("[data-qa-completed]").textContent(), "");
  report.checks.push("Rejected save starts no playback, waveform, memory or success state.");
  await page.locator("[data-qa-refuse]").click();
  await page.locator("[data-qa-capture]").click();
  await phase("capturing");
  await page.waitForFunction(() => document.querySelector("[data-biomask-audio-sampled]")?.getAttribute("data-biomask-audio-sampled") === "true");
  assert.equal(await page.locator("[data-qa-completed]").textContent(), "radios-a");
  await page.waitForFunction(() => document.querySelector("audio").currentTime > 0.9);
  await hud.screenshot({ path: resolve(out, "01-capture-reelle.png") });
  report.checks.push("Accepted native radio A order plays its real MP3 and produces a PCM-derived trace.");
  await page.locator("[data-qa-pause]").click();
  await phase("paused");
  const pausedTime = await player.evaluate(audio => audio.currentTime);
  const pausedProgress = await hud.getAttribute("data-biomask-audio-progress");
  await page.waitForTimeout(220);
  assert.ok(Math.abs((await player.evaluate(audio => audio.currentTime)) - pausedTime) < 0.01);
  assert.equal(await hud.getAttribute("data-biomask-audio-progress"), pausedProgress);
  await page.locator("[data-qa-pause]").click();
  await page.getByRole("button", { name: "Reprendre l’écoute", exact: true }).click();
  await phase("capturing");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await phase("paused");
  const hiddenTime = await player.evaluate(audio => audio.currentTime);
  await page.waitForTimeout(200);
  assert.equal(await player.evaluate(audio => audio.currentTime), hiddenTime);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.getByRole("button", { name: "Reprendre l’écoute", exact: true }).click();
  await phase("capturing");
  await finishClip();
  await phase("analysing");
  await phase("stored");
  await hud.screenshot({ path: resolve(out, "02-empreinte-memorisee.png") });
  report.checks.push("Game pause and simulated visibilitychange stop playback/progress; explicit resume finishes analysis then confirms saved memory.");
  await page.getByRole("button", { name: "Écouter la phrase", exact: true }).click();
  await phase("playing");
  await player.evaluate(audio => { audio.currentTime = 0; });
  await finishClip();
  await phase("finished");
  assert.equal(await page.locator("[data-qa-completed]").textContent(), "radios-a");
  report.checks.push("Replaying and seeking finish as restitution, never as a new capture.");
  await page.reload();
  assert.equal(await hud.count(), 0);
  assert.equal(await page.locator("[data-qa-completed]").textContent(), "radios-a");
  report.checks.push("Reload restores the recorded phrase without replaying capture feedback.");
  await page.locator("[data-qa-next]").click();
  await page.locator("[data-qa-capture]").click();
  await phase("capturing");
  assert.match(await player.getAttribute("src"), /pirogue-radio\.mp3$/);
  await finishClip();
  await page.waitForFunction(() => document.querySelector("audio").getAttribute("src")?.endsWith("guetteur-radio.mp3"));
  await finishClip();
  await phase("stored");
  report.checks.push("Radio B captures the two real phrases sequentially before the final memory acknowledgement.");
  await context.close();

  const reduced = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const small = await reduced.newPage();
  small.on("pageerror", error => report.errors.push(error.message));
  await small.goto(base);
  await small.locator("[data-qa-mute]").click();
  await small.locator("[data-qa-capture]").click();
  await small.locator('[data-biomask-audio-phase="capturing"]').waitFor();
  assert.equal(await small.locator("[data-biomask-audio-motion]").getAttribute("data-biomask-audio-motion"), "reduced");
  assert.equal(await small.locator("[data-biomask-audio-cursor]").count(), 0);
  assert.equal(await small.locator("audio").evaluate(audio => audio.volume), 0);
  assert.equal(await small.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await small.locator("[data-biomask-audio-phase]").screenshot({ path: resolve(out, "03-mobile-mouvement-reduit.png") });
  await small.getByRole("button", { name: "Interrompre l’écoute", exact: true }).click();
  await small.locator('[data-biomask-audio-phase="interrupted"]').waitFor();
  assert.match(await small.locator("[data-qa-completed]").textContent(), /radios-a/);
  report.checks.push("390 px reduced-motion view has no sweep/overflow; muted playback and interruption preserve the confirmed memory.");
  await reduced.close();

  const unavailable = await browser.newContext();
  const missingPage = await unavailable.newPage();
  missingPage.on("pageerror", error => report.errors.push(error.message));
  await missingPage.route("**/releve-radio.mp3", route => route.fulfill({ status: 404, body: "" }));
  await missingPage.goto(base);
  await missingPage.locator("[data-qa-capture]").click();
  await missingPage.locator('[data-biomask-audio-phase="stored"]').waitFor();
  assert.equal(await missingPage.locator("[data-biomask-audio-sampled]").getAttribute("data-biomask-audio-sampled"), "false");
  assert.ok(await missingPage.getByText("Audio indisponible · transcription conservée", { exact: true }).isVisible());
  report.checks.push("Missing media keeps an empty trace and explicit transcript fallback; confirmed gameplay memory survives.");
  await unavailable.close();
  assert.deepEqual(report.errors, []);
  report.passed = true;
} catch (error) {
  report.failure = error.message;
  if (debugPage && !debugPage.isClosed()) {
    report.lastState = await debugPage.evaluate(() => {
      const audio = document.querySelector("audio");
      return { phase: document.querySelector("[data-biomask-audio-phase]")?.getAttribute("data-biomask-audio-phase"),
        time: audio?.currentTime, duration: audio?.duration, paused: audio?.paused, ended: audio?.ended, ready: audio?.readyState,
        mediaError: audio?.error?.message, body: document.body.innerText };
    });
    await debugPage.screenshot({ path: resolve(out, "failure.png") });
  }
  throw error;
} finally {
  report.missingAssets = [...missing];
  writeFileSync(resolve(out, "report.json"), JSON.stringify(report, null, 2));
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify(report, null, 2));
