/**
 * Browser QA for the Queen Hunt Descent played on foot (QueenDescentScene chooser →
 * QueenDescentActionV1 + real HuntCanvas → receipt → Descent register), served from an
 * esbuild bundle of tests/browser/queen-descent-action-v1.fixture.tsx.
 * Drives: chooser → plan → level (keyboard: move, scan, jump, climb, strike) → pause/abandon →
 * receipt → register line, at 1100×700 (DPR 2; a small viewport keeps the canvas playable on a loaded machine). At most 6 screenshots, no video or trace.
 * Screenshots: production/qa/evidence/queen-descent-action-v1-20261205/.
 * Usage: node scripts/qa-queen-descent-action-v1.mjs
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
const out = resolve(root, "production/qa/evidence/queen-descent-action-v1-20261205");
const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/queen-descent-action-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "queen-descent-action-v1.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.contents;
assert.ok(js && css);
// The fixture has no app shell: the two global button classes the scene uses get a neutral stand-in here.
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Descente V1</title><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}.primary-button,.ghost-button{font:inherit;color:inherit;border-radius:4px;cursor:pointer;border:1px solid #6f8f96;background:transparent}.primary-button{background:#9ef0d0;color:#0b1512;border-color:#9ef0d0}button:disabled{opacity:.5}</style><link rel="stylesheet" href="/queen-descent-action-v1.css"></head><body><div id="root"></div><script src="/queen-descent-action-v1.js"></script></body></html>`;
const types = { ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/queen-descent-action-v1.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/queen-descent-action-v1.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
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
try {
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: 2, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(45000);
  page.on("pageerror", (error) => report.errors.push(`${error.message} @ ${(error.stack ?? "").split("\n").slice(1, 5).join(" < ").slice(0, 500)}`));
  page.on("response", (response) => { if (response.status() === 404) report.errors.push(`404: ${new URL(response.url()).pathname}`); });
  const shot = async (file) => { await page.screenshot({ path: resolve(out, file) }); report.shots.push(file); };
  const native = () => page.evaluate(() => {
    const node = document.querySelector("[data-hunt-native-x]");
    return node ? { x: Number(node.getAttribute("data-hunt-native-x")), y: Number(node.getAttribute("data-hunt-native-y")),
      health: Number(node.getAttribute("data-hunt-native-health")) } : null;
  });
  await page.goto(`http://127.0.0.1:${port}/?owner=${encodeURIComponent(process.env.QA_DESCENT_OWNER ?? "2026-12-06T10:00:00.000Z")}`, { waitUntil: "domcontentloaded" });

  // 1. The chooser: both versions side by side where the descent starts.
  await page.locator("[data-queen-descent-choice]").waitFor();
  const choices = await page.locator("[data-queen-descent-mode]").evaluateAll((nodes) => nodes.map((node) => [node.getAttribute("data-queen-descent-mode"), node.querySelector("strong")?.textContent, node.disabled]));
  report.steps.push({ step: "chooser", choices });
  assert.deepEqual(choices.map(([mode]) => mode), ["action", "buttons"]);
  await shot("01-chooser.png");

  // 2. « Descendre soi-même » → plan of the hive (lazy hand-off).
  await page.locator('[data-queen-descent-mode="action"]').click();
  await page.locator('[data-queen-descent-action-v1="plan"]').waitFor();
  const levelId = await page.locator("[data-queen-descent-action-v1]").getAttribute("data-level-id");
  report.steps.push({ step: "plan", levelId, text: (await page.locator('[data-queen-descent-action-v1="plan"]').innerText()).slice(0, 1500) });
  await shot("02-plan.png");

  // 3. The level, played with the keyboard.
  await page.locator("[data-queen-descent-action-start]").click();
  const canvas = page.locator('[data-queen-descent-action-v1="hunt"] canvas').first();
  await canvas.waitFor();
  await page.waitForTimeout(4000);
  // The runtime opens on its own mission briefing dialog; start the hunt through it.
  const begin = page.getByRole("button", { name: /Commencer la chasse/ }).first();
  const opening = await begin.isVisible().catch(() => false);
  if (opening) { await begin.click(); await page.waitForTimeout(2500); }
  report.steps.push({ step: "runtime-opening-dialog", shown: opening });
  await canvas.click({ position: { x: 40, y: 40 } }).catch(() => {});
  const start = await native();
  const dialogs = [];
  const track = [];
  let midShot = false;
  // Walk the gallery east within a real-time budget, pulsing the scan (palier 1 = the three traces),
  // striking and jumping on the way. The first three-passage crossing of this seed stands at x ≈ 940.
  const budgetMs = Number(process.env.QA_DESCENT_PLAY_MS ?? 230000);
  const began = Date.now();
  for (let leg = 0; Date.now() - began < budgetMs; leg += 1) {
    await hold(page, "KeyD", 1100);
    await page.keyboard.press("KeyV"); await page.waitForTimeout(250);
    if (leg % 3 === 1) { await page.keyboard.press("KeyJ"); await page.waitForTimeout(200); }
    if (leg % 4 === 2) { await page.keyboard.press("Space"); await page.waitForTimeout(350); }
    const at = await native();
    track.push(at);
    if (process.env.QA_DESCENT_VERBOSE) console.error(`leg ${leg}`, JSON.stringify(at), Date.now() - began);
    if (await page.getByText("SIGNAL VITAL PERDU").count()) { dialogs.push({ leg, text: "death dialog" }); break; }
    if (!midShot && at && at.x > 560) { midShot = true; await shot("03-descent-three-passages.png"); }
    // Stop once palier 1 is secured and a creature or two has been fought, or at the end of the second chamber.
    const palierTwo = await page.getByText(/Palier 2 · Vider le couvain/).count();
    if ((palierTwo && at && at.x > 1300) || (at && at.x > 2100)) break;
  }
  if (!midShot) await shot("03-descent-three-passages.png");
  for (let burst = 0; burst < 2; burst += 1) { await page.keyboard.press("KeyJ"); await page.waitForTimeout(250); }
  await page.waitForTimeout(600);
  await shot("04-descent-in-play.png");
  const end = await native();
  report.steps.push({ step: "play", start, end, legs: track.length, dialogs,
    hud: (await page.locator('[data-queen-descent-action-v1="hunt"]').innerText()).replace(/\s+/g, " ").slice(0, 900) });

  // 4. Climb back: the runtime's own pause menu → abandon → receipt.
  if (!(await page.locator('[role="dialog"]').count())) { await page.keyboard.press("Escape"); await page.waitForTimeout(800); }
  const pauseButtons = await page.getByRole("button").allInnerTexts();
  const abandon = page.getByRole("button", { name: /abandon|quitter|repli|extraction/i }).first();
  if (!(await abandon.isVisible().catch(() => false))) throw new Error(`no abandon button; buttons=${JSON.stringify(pauseButtons)}`);
  await abandon.click();
  const confirm = page.getByRole("button", { name: /confirm|abandonner|oui/i }).first();
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
  await page.locator('[data-queen-descent-action-v1="receipt"]').waitFor({ timeout: 20000 });
  const receipt = { outcome: await page.locator("[data-queen-descent-action-v1]").getAttribute("data-outcome"),
    cleared: Number(await page.locator("[data-queen-descent-action-v1]").getAttribute("data-cleared")) };
  report.steps.push({ step: "receipt", receipt, pauseButtons });
  await shot("05-receipt.png");

  // 5. Back on the panel: the register shows what the buttons would have written.
  await page.locator("[data-queen-descent-action-continue]").click();
  await page.locator("[data-queen-descent-last]").waitFor();
  const log = await page.evaluate(() => window.__queenDescentQa);
  const last = await page.locator("[data-queen-descent-last]").innerText();
  const record = await page.locator("[data-queen-descent-record]").innerText();
  report.steps.push({ step: "register", last, record, receipts: log.receipts, messages: log.messages, descent: log.register?.descent });
  assert.deepEqual(log.receipts, [receipt], "onComplete fired exactly once with the receipt shown");
  assert.deepEqual(log.register.descent.last, receipt, "the register's last receipt is the on-foot receipt");
  assert.equal(log.register.descent.run, null);
  assert.equal(await page.locator("[data-queen-descent-choice]").count(), 1, "the chooser is offered again");
  await shot("06-register-after.png");
  await context.close();
} catch (error) {
  report.errors.push(`fatal: ${error?.stack ?? error}`);
} finally {
  await browser.close(); server.close();
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
if (report.errors.some((error) => error.startsWith("fatal"))) process.exitCode = 1;
