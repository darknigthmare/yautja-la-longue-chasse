/**
 * Browser QA of the five-act Homeworld campaign (V1), served from an esbuild
 * bundle of tests/browser/homeworld-campaign-acts-v1.fixture.tsx (synthetic
 * progress, real panel, real regional hunt + HuntCanvas). Four screenshots in
 * production/qa/evidence/homeworld-campaign-acts-v1-20261206/:
 *  1. act panel on a new homeworld (Act I, first step);
 *  2. Act III accusation choice after clicking an option (decision written);
 *  3. campaign briefing of the Act I hunt (Ash Marches);
 *  4. the Act I hunt started on the real-time engine (in play);
 *  5. the final choice of Act V.
 * Usage: node scripts/qa-homeworld-campaign-acts-v1.mjs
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
const out = resolve(root, process.env.QA_CAMPAIGN_OUT ?? "production/qa/evidence/homeworld-campaign-acts-v1-20261206");
const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/homeworld-campaign-acts-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "campaign.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.contents;
assert.ok(js && css);
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><title>Campagne V1</title><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/campaign.css"></head><body><div id="root"></div><script src="/campaign.js"></script></body></html>`;
const types = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".svg": "image/svg+xml" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/campaign.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/campaign.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
  const asset = bundle.outputFiles.find((file) => pathname.startsWith("/assets-qa/") && file.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("absent"); }
});
await mkdir(out, { recursive: true });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });
const report = { startedAt: new Date().toISOString(), viewport: "1440x900@1 (panels) / @2 (hunt)", shots: [], checks: [], errors: [] };
const open = async (query, scale = 1) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: scale, locale: "fr-FR" });
  const page = await context.newPage();
  page.on("pageerror", (error) => report.errors.push(`${query}: ${error.message}`));
  await page.goto(`http://127.0.0.1:${port}/?${query}`);
  return { context, page };
};
const shot = async (page, file) => { await page.screenshot({ path: resolve(out, file) }); report.shots.push(file); };
try {
  { // 1. new homeworld: Act I, first step
    const { context, page } = await open("view=start");
    await page.waitForSelector("[data-homeworld-campaign-acts-v1='impossible-trophy']");
    report.checks.push({ start: await page.getAttribute("[data-homeworld-campaign-acts-v1]", "data-homeworld-campaign-step") });
    await shot(page, "1-act-panel-act1.png"); await context.close();
  }
  { // 2. Act III choice: click an option, the decision is written and the next step shows
    const { context, page } = await open("view=choice");
    await page.waitForSelector("[data-homeworld-campaign-option='galeries']");
    await page.click("[data-homeworld-campaign-option='galeries']");
    await page.waitForSelector("[data-homeworld-campaign-step='act3-archives-scellees']");
    report.checks.push({ afterChoice: await page.getAttribute("[data-homeworld-campaign-acts-v1]", "data-homeworld-campaign-step"),
      commits: await page.evaluate(() => window.__campaignActsQa.commits) });
    await shot(page, "2-act3-choice-written.png"); await context.close();
  }
  { // 3 + 4. Act I hunt: campaign briefing, then the trail starts on the engine
    const { context, page } = await open("view=hunt&step=act1-flanc-marque&seed=7", 2);
    await page.waitForSelector("[data-homeworld-campaign-hunt='act1-flanc-marque']", { timeout: 60_000 });
    await shot(page, "3-campaign-hunt-briefing.png");
    await page.click("[data-homeworld-region-hunt-start]");
    await page.waitForSelector("[data-homeworld-region-hunt-v1='hunt'] canvas", { timeout: 120_000 });
    await page.waitForTimeout(8000);
    await shot(page, "4-campaign-hunt-in-play.png"); await context.close();
  }
  { // 5. Act V final choice
    const { context, page } = await open("view=verdict");
    await page.waitForSelector("[data-homeworld-campaign-step='act5-verdict']");
    await shot(page, "5-act5-final-choice.png"); await context.close();
  }
} catch (error) {
  report.errors.push(`fatal: ${error?.stack ?? error}`);
} finally {
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close(); server.close();
  console.log(JSON.stringify(report, null, 2));
}
