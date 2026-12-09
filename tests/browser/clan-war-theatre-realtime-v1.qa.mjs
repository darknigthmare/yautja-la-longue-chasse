/**
 * Browser QA (2026-12-06) for the detachment commanded remotely and the four Conquest theatre missions played
 * in real time. Same static server as clan-war-dispatch-and-legacy-v1.qa.mjs; fixture
 * tests/browser/clan-war-theatre-realtime-v1.fixture.tsx. At most six screenshots (1440×900, deviceScaleFactor 2),
 * no video or trace, in production/qa/evidence/clan-war-theatre-realtime-v1-20261206/ with report.json.
 * Usage: node tests/browser/clan-war-theatre-realtime-v1.qa.mjs
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../../", import.meta.url));
const publicRoot = resolve(root, "public");
const out = resolve(root, "production/qa/evidence/clan-war-theatre-realtime-v1-20261206");
const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/clan-war-theatre-realtime-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "field-action-v1.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*", "/art/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find(f => f.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find(f => f.path.endsWith(".css"))?.contents;
assert.ok(js && css);
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Action de terrain V1</title><style>html,body,#root{height:100%}body{margin:0;background:#020605;color:#f3fbf7;font:14px system-ui}</style><link rel="stylesheet" href="/field-action-v1.css"></head><body><div id="root"></div><script src="/field-action-v1.js"></script></body></html>`;
const types = { ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".glb": "model/gltf-binary" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/field-action-v1.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/field-action-v1.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
  const asset = bundle.outputFiles.find(f => pathname.startsWith("/assets-qa/") && f.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("absent"); }
});

const report = { startedAt: new Date().toISOString(), steps: [], errors: [] };
await mkdir(out, { recursive: true });
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const executablePath = process.env.AUDIT_CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ executablePath, headless: true, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const step = (name, data = {}) => { report.steps.push({ name, ...data }); console.log(JSON.stringify({ name, ...data })); };
let shots = 0;
const shot = async (page, file, opts = {}) => { assert.ok(++shots <= 6, "at most six screenshots"); await page.screenshot({ path: resolve(out, file), ...opts }); step("shot", { file }); };
const open = async search => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(60000);
  page.on("pageerror", error => report.errors.push(`${search}: ${error.message}`));
  await page.goto(`http://127.0.0.1:${port}/?${search}`, { waitUntil: "domcontentloaded" });
  return { context, page };
};
/** Opens the seeded clan's campaign, selects the seeded point and launches it (works on a page or a frame). */
const launchPoint = async target => {
  await target.waitForFunction(() => Boolean(window.__clanId && window.__pointId));
  const { clanId, pointId } = await target.evaluate(() => ({ clanId: window.__clanId, pointId: window.__pointId }));
  await target.locator(`[data-conquest-clan="${clanId}"]`).click();
  await target.locator("[data-conquest-open]").click();
  // Map pins may overlap in a small frame: activate the seeded pin itself.
  await target.locator(`[data-conquest-point="${pointId}"]`).evaluate(node => node.click());
  await target.locator("[data-conquest-launch]").click();
  return pointId;
};
/** Reads the hunt telemetry and the tracker HUD. */
const sample = page => page.evaluate(() => {
  const hunt = document.querySelector("[data-hunt-native-x]"); const tracker = document.querySelector("[data-field-action-tracker]");
  return { x: hunt?.getAttribute("data-hunt-native-x"), elapsed: hunt?.getAttribute("data-hunt-native-elapsed"),
    tracker: tracker?.getAttribute("data-field-action-tracker"), integrity: tracker?.getAttribute("data-field-action-tracker-integrity"),
    text: tracker?.textContent };
});
/** Briefing → hunt; walks east for `walkMs` while sampling the tracker. */
const playField = async (page, kind, walkMs) => {
  await page.locator('[data-conquest-theatre-mode="field"]').click();
  await page.locator(`[data-field-action="${kind}"][data-field-action-stage="briefing"]`).waitFor();
  const facts = await page.locator("[data-field-action-convoy-stages], [data-field-action-hold-points]").allTextContents();
  await page.locator("[data-field-action-launch]").click();
  await page.locator("[data-hunt-native-x]").first().waitFor();
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Commencer la chasse" }).click();
  await page.waitForTimeout(2000);
  const samples = [await sample(page)];
  await page.keyboard.down("ArrowRight");
  for (let t = 0; t < walkMs; t += 1500) { await page.waitForTimeout(1500); samples.push(await sample(page)); }
  await page.keyboard.up("ArrowRight");
  for (let i = 0; i < 4; i += 1) { await page.waitForTimeout(1000); samples.push(await sample(page)); }
  step(`${kind}-in-play`, { facts, samples });
};
try {
  // 1-2 — Dispatch: three options, then remote command of the detachment.
  { const { context, page } = await open("mode=v114-dispatch&clan=0");
    const pointId = await launchPoint(page);
    const choice = page.locator("[data-conquest-dispatch-choice]");
    await choice.waitFor();
    step("dispatch-choice", { pointId, buttons: await choice.locator("button strong").allTextContents() });
    await choice.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
    await shot(page, "01-dispatch-three-options.png");
    await page.locator("[data-conquest-dispatch-command]").click();
    await page.getByRole("button", { name: "Prendre le commandement" }).click();
    await page.waitForTimeout(4000);
    step("remote-command", { launcher: await page.locator("[data-conquest-launcher]").getAttribute("data-conquest-launcher"),
      header: await page.locator("[data-conquest-run] h3").first().textContent() });
    await shot(page, "02-dispatch-remote-command-in-play.png");
    await context.close(); }
  // 3 — The four theatre missions' launch choice (four real Conquest tables in iframes, one clan each).
  { const { context, page } = await open("scene=grid");
    await page.waitForTimeout(1500);
    const choices = {};
    for (const mode of ["assault-v106", "convoy-v105", "evacuation-v100", "canyon-m037"]) {
      const frame = page.frame({ url: new RegExp(`mode=${mode}`) });
      await launchPoint(frame);
      const group = frame.locator("[data-conquest-theatre-choice]");
      await group.waitFor();
      choices[mode] = await group.locator("button").allTextContents();
      await group.scrollIntoViewIfNeeded();
    }
    step("theatre-choices", { choices });
    await page.waitForTimeout(500);
    await shot(page, "03-four-theatre-missions-choice.png");
    await context.close(); }
  // 4 — Convoy V105 in real time: escort.
  { const { context, page } = await open("mode=convoy-v105&clan=1");
    await launchPoint(page);
    await playField(page, "escort", 9000);
    await shot(page, "04-convoy-escort-in-play.png");
    await context.close(); }
  // 5 — Evacuation V100 in real time: extraction.
  { const { context, page } = await open("mode=evacuation-v100&clan=2");
    await launchPoint(page);
    await playField(page, "extraction", 9000);
    await shot(page, "05-evacuation-extraction-in-play.png");
    await context.close(); }
  // 6 — Canyon M037 in real time after the tracker strip moved to the top-right (re-check that it clears the hunter).
  { const { context, page } = await open("mode=canyon-m037&clan=3");
    await launchPoint(page);
    await playField(page, "canyon", 6000);
    await shot(page, "06-canyon-in-play-tracker-top-right.png");
    await context.close(); }
} finally {
  await browser.close(); server.close();
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
  if (report.errors.length) console.log("PAGE ERRORS", report.errors);
}
