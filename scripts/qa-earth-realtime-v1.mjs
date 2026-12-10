/**
 * Browser QA for the Earth missions in real time (V1): the choosers next to the button
 * versions and each mission's level in play (EarthOkavangoV171 → lazy EarthRealtimeHandoffV1 →
 * EarthRealtimeV1 + real HuntCanvas), served from an esbuild bundle of
 * tests/browser/earth-realtime-v1.fixture.tsx. Interaction at deviceScaleFactor 1 (headless
 * runs slowly at 2); each screenshot is taken at 2 through a CDP metrics override.
 * At most 7 screenshots: production/qa/evidence/earth-realtime-v1-20261206/.
 * Usage: node scripts/qa-earth-realtime-v1.mjs   (QA_PLAY_MS per level, default 25000)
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
const out = resolve(root, "production/qa/evidence/earth-realtime-v1-20261206");
const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/earth-realtime-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "earth-realtime-v1.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.contents;
assert.ok(js && css);
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Terre temps réel V1</title><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}.alien-button,.ghost-button{font:inherit;color:inherit;border-radius:4px;cursor:pointer;border:1px solid #6f8f96;background:transparent;padding:6px 10px;margin:3px}.alien-button{background:#fbd481;color:#1b1608;border-color:#fbd481}button:disabled{opacity:.5}.eyebrow{opacity:.7;text-transform:uppercase;font-size:12px}</style><link rel="stylesheet" href="/earth-realtime-v1.css"></head><body><div id="root"></div><script src="/earth-realtime-v1.js"></script></body></html>`;
const types = { ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/earth-realtime-v1.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/earth-realtime-v1.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
  const asset = bundle.outputFiles.find((file) => pathname.startsWith("/assets-qa/") && file.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("absent"); }
});

const only = process.env.QA_ONLY;
const report = { startedAt: new Date().toISOString(), viewport: "1100x700 (interact @1, shots @2)", steps: [], shots: [], errors: [] };
await mkdir(out, { recursive: true });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });
const hold = async (page, code, ms) => { await page.keyboard.down(code); await page.waitForTimeout(ms); await page.keyboard.up(code); };
const playMs = Number(process.env.QA_PLAY_MS ?? 25000);

async function session(start, run) {
  if (only && only !== start) return;
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: 1, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(45000);
  page.on("pageerror", (error) => report.errors.push(`${start}: ${error.message}`));
  page.on("response", (response) => { if (response.status() === 404) report.errors.push(`${start} 404: ${new URL(response.url()).pathname}`); });
  const cdp = await context.newCDPSession(page);
  const shot = async (file, locator) => {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1100, height: 700, deviceScaleFactor: 2, mobile: false });
    await page.waitForTimeout(400);
    if (locator) await locator.screenshot({ path: resolve(out, file) }); else await page.screenshot({ path: resolve(out, file) });
    await cdp.send("Emulation.clearDeviceMetricsOverride");
    report.shots.push(file);
  };
  const native = () => page.evaluate(() => {
    const node = document.querySelector("[data-hunt-native-x]");
    return node ? { x: Number(node.getAttribute("data-hunt-native-x")), health: Number(node.getAttribute("data-hunt-native-health")) } : null;
  });
  const playLevel = async (file) => {
    await page.locator("[data-earth-realtime-start]").click();
    const canvas = page.locator('[data-earth-realtime-v1="hunt"] canvas').first();
    await canvas.waitFor();
    await page.waitForTimeout(3500);
    const begin = page.getByRole("button", { name: /Commencer la chasse/ }).first();
    if (await begin.isVisible().catch(() => false)) { await begin.click(); await page.waitForTimeout(2000); }
    await canvas.click({ position: { x: 40, y: 40 } }).catch(() => {});
    const began = Date.now();
    const track = [];
    for (let leg = 0; Date.now() - began < playMs; leg += 1) {
      await hold(page, "KeyD", 1000);
      await page.keyboard.press("KeyV"); await page.waitForTimeout(200);
      if (leg % 3 === 1) { await page.keyboard.press("KeyJ"); await page.waitForTimeout(150); }
      track.push(await native());
    }
    await shot(file, canvas);
    report.steps.push({ step: `${start}-play`, track: track.slice(-4),
      hud: (await page.locator('[data-earth-realtime-v1="hunt"]').innerText()).replace(/\s+/g, " ").slice(0, 600) });
  };
  try {
    await page.goto(`http://127.0.0.1:${port}/?start=${start}`, { waitUntil: "domcontentloaded" });
    await run(page, shot, playLevel);
  } catch (error) {
    report.errors.push(`fatal ${start}: ${error?.stack ?? error}`);
  } finally { await context.close(); }
}

try {
  await session("okavango", async (page, shot, playLevel) => {
    await page.locator('[data-okavango-zone="papyrus"]').click();
    await page.locator('[data-earth-realtime-choice="okavango"]').waitFor();
    report.steps.push({ step: "okavango-chooser", buttons: await page.locator('[data-earth-realtime-choice="okavango"] button').allInnerTexts() });
    await shot("01-okavango-chooser.png");
    await page.locator('[data-earth-realtime-zone="papyrus"]').click();
    await page.locator('[data-earth-realtime-v1="plan"]').waitFor();
    await playLevel("02-okavango-in-play.png");
  });
  await session("contract", async (page, shot, playLevel) => {
    const card = page.locator('[data-earth-field-card="T-CT-04B-chasse"]');
    await page.locator('[data-earth-field-region="Kimberley"] > summary').click();
    await card.scrollIntoViewIfNeeded();
    report.steps.push({ step: "contract-chooser", buttons: await card.locator("button").allInnerTexts() });
    await shot("03-contract-chooser.png");
    await card.locator("[data-earth-realtime-contract]").click();
    await page.locator('[data-earth-realtime-v1="plan"]').waitFor();
    await playLevel("04-contract-fitzroy-in-play.png");
  });
  await session("argos", async (page, shot, playLevel) => {
    await page.locator('[data-earth-realtime-choice="argos"]').waitFor();
    report.steps.push({ step: "argos-chooser", text: (await page.locator('[data-earth-realtime-choice="argos"]').innerText()).slice(0, 300) });
    await shot("05-argos-chooser.png");
    await page.locator('[data-earth-realtime-choice="argos"] button').click();
    await page.locator('[data-earth-realtime-v1="plan"]').waitFor();
    await playLevel("06-argos-in-play.png");
  });
} finally {
  await browser.close(); server.close();
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
if (report.errors.some((error) => error.startsWith("fatal"))) process.exitCode = 1;
