/**
 * Browser QA for the Warp branches W-01 → W-05 played in real time
 * (WarpEpochsPanelV165 → WarpBranchActionChooserV1 → lazy WarpBranchActionHandoffV1 →
 * WarpBranchActionV1 canvas → writes through the button reducers), served from an
 * esbuild bundle of tests/browser/warp-branch-action-v1.fixture.tsx.
 * Keyboard only. At most 9 screenshots in production/qa/evidence/warp-realtime-v1-20261206/ (QA_OUT overrides the folder).
 * Usage: node scripts/qa-warp-branch-action-v1.mjs   (QA_SHOTS=03,04 re-shoots only those files)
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
const out = resolve(root, process.env.QA_OUT ?? "production/qa/evidence/warp-realtime-v1-20261206");
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/warp-branch-action-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "warp-action.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/audio/*", "/sprites/*", "/fonts/*"] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.contents ?? "";
assert.ok(js);
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><title>Warp temps réel V1</title><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}button{font:inherit;color:inherit;background:#18242a;border:1px solid #6f8f96;border-radius:4px;padding:4px 8px;cursor:pointer}button:disabled{opacity:.5}</style><link rel="stylesheet" href="/warp-action.css"></head><body><div id="root"></div><script src="/warp-action.js"></script></body></html>`;
const types = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/warp-action.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/warp-action.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
  const asset = bundle.outputFiles.find((file) => pathname.startsWith("/assets-qa/") && file.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("absent"); }
});

const report = { startedAt: new Date().toISOString(), viewport: "1100x760@2", steps: [], shots: [], errors: [] };
await mkdir(out, { recursive: true });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });
const deadline = Date.now() + 270000;
try {
  const context = await browser.newContext({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 2, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(30000);
  page.on("pageerror", (error) => report.errors.push(`${error.message}`));
  page.on("response", (response) => { if (response.status() === 404) report.errors.push(`404: ${new URL(response.url()).pathname}`); });
  const only = (process.env.QA_SHOTS ?? "").split(",").filter(Boolean);
  const shot = async (file, selector) => {
    if (only.length && !only.some((prefix) => file.startsWith(prefix))) return;
    const node = page.locator(selector).first(); await node.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700); await node.screenshot({ path: resolve(out, file) }); report.shots.push(file);
  };
  const live = page.locator("[data-warp-action-v1]");
  const x = async () => Number(await live.getAttribute("data-warp-action-x"));
  const writes = () => page.evaluate(() => window.__warpActionQa.writes.length);
  /** Holds a direction until the hint for `label` shows (or x reaches `at`), crouched if asked. */
  async function walkTo(at, { crouch = false, label } = {}) {
    if (crouch) await page.keyboard.down("KeyC");
    for (let i = 0; i < 80 && Date.now() < deadline; i += 1) {
      const now = await x();
      const hint = label ? await page.locator("[data-warp-action-hint]").filter({ hasText: label }).count() : 0;
      if (hint || (!label && now === at)) break;
      const key = now < at ? "ArrowRight" : now > at ? "ArrowLeft" : (i % 2 ? "ArrowRight" : "ArrowLeft");
      await page.keyboard.down(key); await page.waitForTimeout(now === at ? 120 : 380); await page.keyboard.up(key);
    }
    if (crouch) await page.keyboard.up("KeyC");
    return x();
  }
  async function open(scenario, sceneId) {
    await page.goto(`http://127.0.0.1:${port}/?scenario=${scenario}`, { waitUntil: "domcontentloaded" });
    await page.locator(`[data-warp-action-chooser="${sceneId}"]`).waitFor();
  }
  async function start(sceneId) {
    await page.locator(`[data-warp-action-chooser="${sceneId}"] [data-warp-action-mode="action"]`).click();
    await live.waitFor(); await page.waitForTimeout(1200);
  }

  // 1 + 2. W-01: chooser, then the cliff counter-hunt played live up to the duel.
  await open("w01-cliff", "cliff");
  report.steps.push({ step: "chooser", modes: await page.locator('[data-warp-action-chooser="cliff"] [data-warp-action-mode]').evaluateAll((n) => n.map((b) => b.textContent)),
    buttonSceneVisible: await page.locator("[data-warp-cliff]").count() });
  await shot("01-chooser-w01.png", "[data-warp-w01]");
  await start("cliff");
  await walkTo(4, { crouch: true, label: "traces" }); await page.keyboard.press("KeyE"); await page.waitForTimeout(900);
  await walkTo(6, { label: "mur" }); await page.keyboard.press("KeyE"); await page.waitForTimeout(900);
  await walkTo(10, { label: "cercle" }); await page.keyboard.press("KeyE"); await page.waitForTimeout(1500);
  const duelMode = await live.getAttribute("data-warp-action-mode-live");
  await shot("02-w01-cliff-duel.png", "[data-warp-action-v1]");
  await page.keyboard.press("KeyG"); await page.waitForTimeout(1500);
  report.steps.push({ step: "w01-cliff", duelMode, writes: await writes(),
    journal: await page.evaluate(() => window.__warpActionQa.writes.at(-1)?.branchVisitState["W-01"]?.cliffW01?.journal) });

  // 3. W-02 survey.
  await open("w02-survey", "survey"); await start("survey");
  await walkTo(4, { label: "repère" }); await page.keyboard.press("KeyE"); await page.waitForTimeout(900);
  await walkTo(6);
  await shot("03-w02-survey.png", "[data-warp-action-v1]");
  report.steps.push({ step: "w02-survey", x: await x(), survey: await page.evaluate(() => window.__warpActionQa.writes.at(-1)?.firstSurveyR2) });

  // 4. W-03 harbor.
  await open("w03-harbor", "harbor"); await start("harbor");
  await walkTo(4, { label: "Observer" }); await page.keyboard.press("KeyE"); await page.waitForTimeout(900);
  await walkTo(7, { crouch: true });
  await shot("04-w03-harbor.png", "[data-warp-action-v1]");
  report.steps.push({ step: "w03-harbor", x: await x(), harbor: await page.evaluate(() => window.__warpActionQa.writes.at(-1)?.branchVisitState["W-03"]?.harborW03) });

  // 5. W-04 plains: the coulée read crouched in the grass.
  await open("w04-plains", "plains"); await start("plains");
  await walkTo(12, { crouch: true, label: "empreintes" });
  await page.keyboard.down("KeyC"); await page.waitForTimeout(800);
  await shot("05-w04-plains.png", "[data-warp-action-v1]");
  await page.keyboard.press("KeyE"); await page.waitForTimeout(900); await page.keyboard.up("KeyC");
  report.steps.push({ step: "w04-plains", plains: await page.evaluate(() => window.__warpActionQa.writes.at(-1)?.branchVisitState["W-04"]?.plainsW04) });

  // 6. W-05: first gate in the low lane, then steer to the high lane the second gate asks for.
  await open("w05-flight", "airfield"); await start("airfield");
  await page.keyboard.press("ArrowDown"); await page.waitForTimeout(400);
  for (let i = 0; i < 40 && !(await writes()); i += 1) await page.waitForTimeout(500);
  const afterFirst = await page.evaluate(() => window.__warpActionQa.writes.at(-1)?.branchVisitState["W-05"]?.fieldSurvey);
  await page.keyboard.press("ArrowUp"); await page.waitForTimeout(300); await page.keyboard.press("ArrowUp"); await page.waitForTimeout(1500);
  await shot("06-w05-flight.png", "[data-warp-action-v1]");
  for (let i = 0; i < 40 && (await writes()) < 2; i += 1) await page.waitForTimeout(500);
  report.steps.push({ step: "w05-flight", mode: await live.getAttribute("data-warp-action-mode-live"), afterFirst,
    airfield: await page.evaluate(() => window.__warpActionQa.writes.at(-1)?.branchVisitState["W-05"]?.fieldSurvey) });

  // 7. W-03 quay duel (ground lanes).
  await open("w03-duel", "encounter"); await start("encounter");
  await walkTo(7, { label: "Engager" }); await page.keyboard.press("KeyE"); await page.waitForTimeout(1500);
  await page.keyboard.press("KeyG"); await page.waitForTimeout(1200);
  await shot("07-w03-duel.png", "[data-warp-action-v1]");
  report.steps.push({ step: "w03-duel", mode: await live.getAttribute("data-warp-action-mode-live"),
    encounter: await page.evaluate(() => window.__warpActionQa.writes.at(-1)?.branchVisitState["W-03"]?.branchEncounter) });

  // 8. W-04 plains duel: the hunter steps to the far flank so both depths show.
  if (!only.length || only.some((prefix) => "08-w04-duel.png".startsWith(prefix))) {
    await open("w04-duel", "encounter"); await start("encounter");
    await walkTo(8, { label: "Engager" }); await page.keyboard.press("KeyE"); await page.waitForTimeout(1500);
    await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(900);
    await shot("08-w04-duel.png", "[data-warp-action-v1]");
    report.steps.push({ step: "w04-duel", mode: await live.getAttribute("data-warp-action-mode-live"),
      encounter: await page.evaluate(() => window.__warpActionQa.writes.at(-1)?.branchVisitState["W-04"]?.branchEncounter) });
  }

  // 9. W-05 air duel (altitude lanes).
  if (!only.length || only.some((prefix) => "09-w05-duel.png".startsWith(prefix))) {
    await open("w05-duel", "encounter"); await start("encounter");
    await walkTo(8, { label: "Décoller" }); await page.keyboard.press("KeyE"); await page.waitForTimeout(1500);
    await page.keyboard.press("ArrowUp"); await page.waitForTimeout(900);
    await shot("09-w05-duel.png", "[data-warp-action-v1]");
    report.steps.push({ step: "w05-duel", mode: await live.getAttribute("data-warp-action-mode-live"),
      encounter: await page.evaluate(() => window.__warpActionQa.writes.at(-1)?.branchVisitState["W-05"]?.branchEncounter) });
  }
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
