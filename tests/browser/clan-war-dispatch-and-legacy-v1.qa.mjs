/**
 * Browser QA (2026-12-06) for the detached-operation raid in Conquest and the real-time choice on the
 * V114 panel / V115 console. Copied from clan-war-field-action-v1.qa.mjs (same static server).
 * Original header: Browser QA for ClanWarFieldActionV1 (fixture tests/browser/clan-war-dispatch-and-legacy-v1.fixture.tsx):
 * briefing → real HuntCanvas on the generated level (keyboard play) → debrief, for the three kinds,
 * at 1440×900 and 390×844 (deviceScaleFactor 2). Screenshots and report.json go to
 * production/qa/evidence/clan-war-dispatch-and-legacy-v1-20261206/.
 * Usage: node tests/browser/clan-war-field-action-v1.qa.mjs [explore]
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
const out = resolve(root, "production/qa/evidence/clan-war-dispatch-and-legacy-v1-20261206");
const explore = process.argv[2] === "explore";
const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/clan-war-dispatch-and-legacy-v1.fixture.tsx"], bundle: true,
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
const open = async scene => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(60000);
  page.on("pageerror", error => report.errors.push(`${scene}: ${error.message}`));
  await page.goto(`http://127.0.0.1:${port}/?scene=${scene}`, { waitUntil: "domcontentloaded" });
  return { context, page };
};
try {
  // 1 — Conquest: the dispatch point now offers « Mener le raid » beside « Envoyer le détachement ».
  { const { context, page } = await open("conquest");
    await page.locator("[data-conquest-open]").click();
    const pointId = await page.evaluate(() => window.__dispatchPointId);
    await page.locator(`[data-conquest-point="${pointId}"]`).click();
    await page.locator("[data-conquest-launch]").click();
    const choice = page.locator("[data-conquest-dispatch-choice]");
    await choice.waitFor();
    step("dispatch-choice", { pointId, buttons: await choice.locator("button strong").allTextContents() });
    await choice.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await shot(page, "01-conquest-dispatch-point-choice.png");
    // 2 — The raid: briefing → hunt engine with the extraction clock.
    await page.locator("[data-conquest-raid]").click();
    const slate = page.locator('[data-field-action="raid"][data-field-action-stage="briefing"]');
    await slate.waitFor();
    step("raid-briefing", { limit: await page.locator("[data-field-action-deadline-limit]").getAttribute("data-field-action-deadline-limit"),
      launch: await page.locator("[data-field-action-launch]").textContent() });
    await page.locator("[data-field-action-launch]").click();
    await page.locator("[data-hunt-native-x]").first().waitFor();
    await page.waitForTimeout(1200);
    await page.getByRole("button", { name: "Commencer la chasse" }).click();
    await page.waitForTimeout(2500);
    await page.keyboard.down("ArrowRight"); await page.waitForTimeout(3500); await page.keyboard.up("ArrowRight");
    const samples = [];
    for (let i = 0; i < 6; i += 1) {
      samples.push(await page.evaluate(() => ({ elapsed: document.querySelector("[data-hunt-native-elapsed]")?.getAttribute("data-hunt-native-elapsed"),
        clock: document.querySelector("[data-field-action-deadline]")?.getAttribute("data-field-action-deadline-seconds"),
        stage: document.querySelector("[data-field-action-stage]")?.getAttribute("data-field-action-stage"), hidden: document.hidden })));
      await page.waitForTimeout(1000);
    }
    step("clock-samples", { samples });
    if (process.env.PROBE) throw new Error("probe stop");
    const clock = page.locator("[data-field-action-deadline]");
    const first = await clock.getAttribute("data-field-action-deadline-seconds").catch(() => null);
    await page.waitForTimeout(2500);
    const second = await clock.getAttribute("data-field-action-deadline-seconds").catch(() => null);
    const x = await page.locator("[data-hunt-native-x]").first().getAttribute("data-hunt-native-x");
    step("raid-in-play", { clockSeconds: [first, second], phase: await clock.getAttribute("data-field-action-deadline").catch(() => null), hunterX: x });
    await page.evaluate(() => document.querySelector("[data-field-action-stage=hunt] canvas")?.scrollIntoView({ block: "center" }));
    await shot(page, "02-raid-in-play-with-clock.png");
    // 3 — Leave the raid (pause → abandon), acknowledge, record on the table; the point keeps the dispatch result path.
    await page.keyboard.press("Escape"); await page.waitForTimeout(600);
    await page.getByRole("button", { name: /abandon/i }).first().click();
    const confirm = page.getByRole("button", { name: /confirm|abandonner/i }).last();
    if (await confirm.isVisible().catch(() => false)) await confirm.click().catch(() => {});
    await page.locator('[data-field-action-stage="debrief"]').waitFor();
    step("raid-debrief", { outcome: await page.locator("[data-field-action-outcome]").getAttribute("data-field-action-outcome") });
    await page.locator("[data-field-action-acknowledge]").click();
    await page.locator("[data-conquest-record]").click();
    await page.locator(`[data-conquest-point="${pointId}"]`).click();
    const briefing = page.locator(`[data-conquest-briefing="${pointId}"]`);
    await briefing.waitFor();
    const stored = await page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.includes("conquest")).map(([k, v]) => {
      try { const c = JSON.parse(v); const p = (c.campaign ?? c).regions?.flatMap(r => r.points).find(item => item.id === window.__dispatchPointId); return { k, attempts: p?.attempts, dispatch: p?.dispatch, status: p?.status, mode: p?.modeId }; } catch { return { k }; } }));
    step("recorded", { notice: await page.locator("[role=status]").first().textContent().catch(() => null), briefing: await briefing.textContent(), stored });
    await page.locator("details").first().evaluate(node => { node.open = true; });
    await briefing.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
    await shot(page, "03-conquest-raid-outcome-recorded.png");
    await context.close(); }
  // 4 — Standalone V114 panel: line mandate with the real-time choice beside the original grid launch.
  { const { context, page } = await open("v114");
    const launch = page.locator("[data-war-v114-launch]");
    await launch.waitFor();
    step("v114", { buttons: await launch.locator("button").allTextContents(),
      choices: await (async () => { const list = []; for (const [mode, i] of [["line", 0], ["stealth", 2], ["rts", 3]]) {
        await page.locator("nav button").nth(i).click(); await page.waitForTimeout(150);
        list.push({ mode, choice: await page.locator("[data-war-realtime-choice]").getAttribute("data-war-realtime-kind").catch(() => null),
          disabled: await page.locator("[data-war-realtime-choice]").isDisabled().catch(() => null),
          target: await page.locator("select").nth(2).inputValue().catch(() => null), warning: await page.locator("article p").nth(3).textContent().catch(() => null) }); } return list; })() });
    await page.locator("nav button").nth(0).click();
    await launch.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
    await shot(page, "04-v114-panel-realtime-choice.png");
    await context.close(); }
  // 5 — V115 console: open an assault mandate, the active mission offers « Mener soi-même · temps réel ».
  { const { context, page } = await open("v115");
    await page.locator("[data-war-mode-card=assault]").first().click().catch(() => {});
    await page.locator('[data-war-briefing-step-button="teams"]').click();
    const boxes = page.locator('[data-war-briefing-panel="teams"] input[type=checkbox]:not([disabled])');
    await boxes.first().check();
    await page.getByRole("button", { name: /^Lancer :/ }).click();
    const offer = page.locator("[data-war-realtime-offer]");
    await offer.waitFor();
    step("v115", { offer: await offer.getAttribute("data-war-realtime-offer"), label: await offer.locator("[data-war-realtime-choice]").textContent().catch(() => null),
      disabled: await offer.locator("[data-war-realtime-choice]").isDisabled().catch(() => null) });
    await offer.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
    await shot(page, "05-v115-console-realtime-choice.png");
    await context.close(); }
} finally {
  await browser.close(); server.close();
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
  if (report.errors.length) console.log("PAGE ERRORS", report.errors);
}
