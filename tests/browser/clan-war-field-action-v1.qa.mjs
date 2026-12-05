/**
 * Browser QA for ClanWarFieldActionV1 (fixture tests/browser/clan-war-field-action-v1.fixture.tsx):
 * briefing → real HuntCanvas on the generated level (keyboard play) → debrief, for the three kinds,
 * at 1440×900 and 390×844 (deviceScaleFactor 2). Screenshots and report.json go to
 * production/qa/evidence/clan-war-field-action-v1-20261205/.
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
const out = resolve(root, "production/qa/evidence/clan-war-field-action-v1-20261205");
const explore = process.argv[2] === "explore";
const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/clan-war-field-action-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "field-action-v1.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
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

const CASES = [
  { kind: "assault", biome: "volcanic", seed: 7, region: "Crête des Cendres", clan: "Korthas" },
  { kind: "front", biome: "tundra", seed: 19, region: "Plaine de Sel", clan: "Vaelk" },
  { kind: "stealth", biome: "jungle", seed: 42, region: "Canopée d'Oseris", clan: "Maisons du Givre" },
];
const VIEWPORTS = [["1440x900", { width: 1440, height: 900 }], ["390x844", { width: 390, height: 844 }]];
const report = { startedAt: new Date().toISOString(), runs: [], errors: [] };
await mkdir(out, { recursive: true });
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const executablePath = process.env.AUDIT_CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ executablePath, headless: true, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const native = page => page.locator("[data-hunt-native-x]").first();
const telemetry = async page => native(page).evaluate(node => ({ x: Number(node.dataset.huntNativeX), y: Number(node.dataset.huntNativeY),
  elapsed: Number(node.dataset.huntNativeElapsed), health: Number(node.dataset.huntNativeHealth) }));
/** Hold right and hop: a human-like push east through the level. */
async function push(page, ms, { jumpEvery = 900, strike = false, heights = [] } = {}) {
  await page.keyboard.down("ArrowRight");
  for (let spent = 0; spent < ms; spent += jumpEvery) {
    await page.waitForTimeout(jumpEvery);
    heights.push(Math.round((await telemetry(page)).y));
    // The runtime cuts a tapped jump short: hold it for the full arc.
    await page.keyboard.down("Space");
    for (let slice = 0; slice < 2; slice += 1) {
      await page.waitForTimeout(190);
      heights.push(Math.round((await telemetry(page)).y));
    }
    await page.keyboard.up("Space");
    if (strike) await page.keyboard.press("KeyJ");
  }
  await page.keyboard.up("ArrowRight");
}
try {
  for (const [label, viewport] of explore ? VIEWPORTS.slice(0, 1) : VIEWPORTS) {
    for (const [index, item] of (explore ? CASES.slice(0, 1) : CASES).entries()) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2, locale: "fr-FR" });
      const page = await context.newPage(); page.setDefaultTimeout(60000);
      page.on("pageerror", error => report.errors.push(`${label}/${item.kind}: ${error.message}`));
      const shots = [];
      const shot = async name => {
        // The hunt HUD stacks above the playfield: bring the canvas into view for in-level captures.
        await page.evaluate(() => document.querySelector("[data-field-action-stage=hunt] canvas")?.scrollIntoView({ block: "center" })); const file = `${label}-${item.kind}-${name}.png`; await page.screenshot({ path: resolve(out, file) }); shots.push(file); };
      const query = new URLSearchParams({ kind: item.kind, seed: String(item.seed), biome: item.biome, region: item.region, clan: item.clan });
      await page.goto(`http://127.0.0.1:${port}/?${query}`, { waitUntil: "domcontentloaded" });
      const slate = page.locator(`[data-field-action="${item.kind}"][data-field-action-stage="briefing"]`);
      await slate.waitFor();
      const levelId = await slate.getAttribute("data-field-action-level");
      await page.waitForTimeout(400);
      await shot("01-briefing");
      await page.locator("[data-field-action-launch]").click();
      await native(page).waitFor();
      await page.waitForTimeout(1200);
      await shot("02-insertion-brief");
      await page.getByRole("button", { name: "Commencer la chasse" }).click();
      await page.waitForTimeout(3000);
      if (explore) {
        console.log(await page.evaluate(() => [...document.querySelectorAll("dialog[open],[role=dialog],button")].map(node => `${node.tagName}:${(node.textContent || "").trim().slice(0, 50)}`).join("\n")));
      }
      const start = await telemetry(page);
      const heights = [];
      await shot("02b-insertion");
      await push(page, 6500, { strike: true, heights });
      const mid = await telemetry(page);
      await shot("03-approach");
      await page.keyboard.press("KeyV");
      await push(page, 9000, { strike: true, heights });
      await page.keyboard.down("ArrowUp"); await page.waitForTimeout(700); await page.keyboard.up("ArrowUp");
      const far = await telemetry(page);
      await shot("04-deeper");
      // Hunter body centre: 566 on the floor; a lower value seen on two samples means standing on a platform.
      const highestY = Math.min(...heights);
      const stoodOn = [...new Set(heights.filter((y, i) => y < 560 && heights.indexOf(y) !== i))];
      const run = { viewport: label, ...item, levelId, start, mid, far, highestY, platformRestHeights: stoodOn, shots };
      // One full debrief per viewport: pause, abandon, acknowledge.
      if (index === 0 && !explore) {
        await page.keyboard.press("Escape");
        await page.waitForTimeout(600);
        await shot("05-pause");
        const abandon = page.getByRole("button", { name: /abandon/i }).first();
        await abandon.click();
        const confirm = page.getByRole("button", { name: /confirm|abandonner/i }).last();
        if (await confirm.isVisible().catch(() => false)) await confirm.click().catch(() => {});
        await page.locator('[data-field-action-stage="debrief"]').waitFor();
        await page.waitForTimeout(400);
        await shot("06-debrief");
        run.debriefOutcome = await page.locator("[data-field-action-outcome]").getAttribute("data-field-action-outcome");
        await page.locator("[data-field-action-acknowledge]").click();
        await page.locator("[data-fixture-done]").waitFor();
        run.completed = await page.evaluate(() => window.__fieldActionV1.completed);
        assert.deepEqual(run.completed, ["retreat"], "onComplete fired exactly once with the retreat");
      }
      assert.ok(mid.x > start.x + 150, `${label}/${item.kind}: the hunter moved east (${start.x} → ${mid.x})`);
      report.runs.push(run);
      console.log(JSON.stringify({ label, kind: item.kind, levelId, x: [start.x, mid.x, far.x].map(Math.round), health: far.health, highestY, stoodOn, debrief: run.debriefOutcome }));
      await context.close();
    }
  }
} finally {
  await browser.close(); server.close();
  report.finishedAt = new Date().toISOString();
  if (!explore) await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
  if (report.errors.length) console.log("PAGE ERRORS", report.errors);
}
