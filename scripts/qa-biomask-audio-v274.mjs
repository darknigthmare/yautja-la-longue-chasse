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
const out = resolve(root, process.env.BIOMASK_QA_OUTPUT ?? "production/hunt-feedback-v274/biomask");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/biomask-audio-v270.fixture.tsx"],
  bundle: true, write: false, metafile: true, jsx: "automatic", platform: "browser", target: "es2022", external: ["/game/*"],
  outfile: "/tmp/biomask-v274/fixture.js", logLevel: "silent" });
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Biomasque V274</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:24px;background:#090e10;color:#e3e5e3;font:15px Arial,sans-serif}main{max-width:880px;margin:auto}h1{font-size:23px;font-weight:600}p{color:#a7b0aa;line-height:1.55}.controls{display:flex;flex-wrap:wrap;margin:15px 0;gap:6px}button,select{font:inherit}button{border:1px solid #53675c;background:#15241f;color:#e0e9df;padding:8px 11px;border-radius:3px;cursor:pointer}button:disabled{opacity:.5}button[aria-pressed=true]{border-color:#ea8d75}output{display:block;color:#a6b0a7;margin-top:12px;font:12px monospace}@media(max-width:500px){body{padding:10px}}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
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

  const newPage = async () => {
    const context = await browser.newContext({ viewport: { width: 1080, height: 900 } });
    const page = await context.newPage(); debugPage = page;
    page.on("pageerror", error => report.errors.push(error.message));
    await page.goto(base);
    return { context, page, phase: value => page.locator(`[data-biomask-audio-phase="${value}"]`).waitFor(),
      audio: page.locator("audio"), hud: page.locator("[data-biomask-audio-phase]") };
  };
  const endFast = async page => {
    await page.waitForFunction(() => Number.isFinite(document.querySelector("audio").duration));
    await page.locator("audio").evaluate(audio => { audio.playbackRate = 4; });
  };
  {
    const { context, page, phase, audio, hud } = await newPage();
    await page.locator("[data-qa-capture]").click(); await phase("capturing");
    await endFast(page); await phase("stored");
    await page.route("**/releve-voix.mp3", route => route.fulfill({ status: 503, body: "temporary media outage" }));
    await page.getByRole("button", { name: "Écouter la phrase", exact: true }).click(); await phase("unavailable");
    assert.equal(await page.locator("[data-earth-voice-unavailable]").getAttribute("data-earth-voice-unavailable"), "releve");
    assert.equal(await page.locator("[data-qa-completed]").textContent(), "radios-a");
    await page.unroute("**/releve-voix.mp3");
    await page.getByRole("button", { name: "Écouter la phrase", exact: true }).click(); await phase("playing");
    await hud.locator("svg").waitFor(); await page.locator('[data-biomask-audio-sampled="true"]').waitFor();
    assert.equal(await page.locator("[data-earth-voice-unavailable]").count(), 0);
    await audio.evaluate(audio => { audio.playbackRate = 1; });
    await page.waitForFunction(() => document.querySelector("audio").currentTime > .45);
    await hud.screenshot({path:resolve(out,"01-retry-real-playback.png")});
    await endFast(page); await phase("finished");
    assert.equal(await page.locator("[data-qa-completed]").textContent(), "radios-a");
    report.checks.push("A real playback HTTP failure is recoverable: retry clears the unavailable clip, decodes the same original MP3 and finishes without changing recorded memory.");
    await context.close();
  }
  {
    const { context, page, phase, audio, hud } = await newPage();
    await page.locator("[data-qa-capture]").click(); await phase("capturing"); await endFast(page); await phase("stored");
    await page.route("**/guetteur-radio.mp3", route => route.fulfill({ status: 503, body: "temporary media outage" }));
    await page.locator("[data-qa-next]").click(); await page.locator("[data-qa-capture]").click();
    await page.waitForFunction(() => document.querySelector("audio").getAttribute("src")?.endsWith("pirogue-radio.mp3"));
    await endFast(page); await phase("stored");
    assert.equal(await page.locator("[data-earth-voice-unavailable]").getAttribute("data-earth-voice-unavailable"), "guetteur");
    assert.equal(await page.locator('input[value="guetteur"]').isChecked(), true);
    assert.equal(await hud.getAttribute("data-biomask-audio-sampled"), "false");
    assert.match(await page.locator("[data-qa-completed]").textContent(), /radios-a,radios-b/);
    await page.unroute("**/guetteur-radio.mp3");
    await page.getByLabel("Restitution").selectOption("radio");
    await page.getByRole("button", { name: "Écouter la phrase", exact: true }).click(); await phase("playing");
    await page.locator('[data-biomask-audio-sampled="true"]').waitFor();
    assert.match(await audio.getAttribute("src"), /guetteur-radio.mp3$/);
    assert.equal(await page.locator("[data-earth-voice-unavailable]").count(), 0);
    await page.waitForFunction(() => document.querySelector("audio").currentTime > .45);
    await hud.screenshot({path:resolve(out,"02-final-queue-recovery.png")});
    report.checks.push("Failure of the final B clip retains both native recordings, empties only its missing waveform, and can replay its restored original radio source without stale unavailable state.");
    await context.close();
  }
  {
    holdMedia = true;
    const { context, page, phase, audio, hud } = await newPage();
    await page.locator("[data-qa-capture]").click(); await phase("capturing"); await phase("buffering");
    await page.locator("[data-qa-next]").click(); await page.locator("[data-qa-capture]").click();
    await page.waitForFunction(() => document.querySelector("audio").getAttribute("src")?.endsWith("pirogue-radio.mp3"));
    await phase("capturing"); await page.locator('[data-biomask-audio-sampled="true"]').waitFor();
    await page.waitForFunction(() => document.querySelector("audio").currentTime > .45);
    await page.getByRole("button", { name: "Mettre l’écoute en pause", exact: true }).click(); await phase("paused");
    const before = await frame(page), source = await audio.getAttribute("src");
    releaseMedia(); await page.waitForTimeout(300);
    assert.deepEqual(await frame(page), before);
    assert.equal(await audio.getAttribute("src"), source); assert.equal(await audio.evaluate(audio => audio.paused), true);
    assert.match(await hud.textContent(), /La pirogue/);
    await hud.screenshot({path:resolve(out,"03-source-switch-paused.png")});
    await page.getByRole("button", { name: "Reprendre l’écoute", exact: true }).click(); await phase("capturing");
    await endFast(page);
    await page.waitForFunction(() => document.querySelector("audio").getAttribute("src")?.endsWith("guetteur-radio.mp3"));
    await endFast(page); await phase("stored");
    assert.equal(await page.locator("[data-earth-voice-unavailable]").count(), 0);
    assert.match(await page.locator("[data-qa-completed]").textContent(), /radios-a,radios-b/);
    report.checks.push("Switching from a genuinely stalled A stream into B rejects old bytes and envelope completion; pausing B stays frozen after A is released, then explicit resume completes both B clips.");
    await context.close();
  }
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
  report.sourceSha256["scripts/qa-biomask-audio-v274.mjs"] = hash(readFileSync(fileURLToPath(import.meta.url)));
  writeFileSync(resolve(out, "report.json"), JSON.stringify(report, null, 2));
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({ passed: report.passed, checks: report.checks, errors: report.errors, out }, null, 2));
