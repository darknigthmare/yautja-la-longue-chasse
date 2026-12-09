/**
 * Browser QA — gamepad V1 (docs/MANETTE_20261206.md). A MOCKED standard pad (init script replacing
 * `navigator.getGamepads`, no device) drives:
 *   hunt   : ClanWarFieldActionV1 → HuntCanvas: stick right moves, A jumps, LB scans, Start pauses,
 *            d-pad moves focus in the pause menu, B resumes (same as Échap).
 *   battle : ClanShipSpaceEncounter « Piloter soi-même » → briefing confirmed with A (menu pad),
 *            stick + RT steer, A fires the plasma battery, Start pauses, B resumes.
 * Reuses tests/browser/space-battle-boarding-chain-v1.fixture.tsx (esbuild bundle, local server on
 * port 3320 — a Vite dev server is not needed for these two components). Screenshots: CDP
 * Page.captureScreenshot under Emulation.setDeviceMetricsOverride (DPR 2).
 * Evidence: production/qa/evidence/gamepad-v1-20261206/ (PNG + report.json).
 * Usage: timeout 290 node scripts/qa-gamepad-v1.mjs   (QA_ONLY=hunt|battle)
 */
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
const out = resolve(root, "production/qa/evidence/gamepad-v1-20261206");
const PORT = Number(process.env.QA_PORT ?? 3320);
const only = process.env.QA_ONLY ?? "";
const say = (...parts) => console.log(new Date().toISOString().slice(11, 19), ...parts);

const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/space-battle-boarding-chain-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "pad-v1.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.contents;
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Manette V1</title><style>html,body,#root{min-height:100%}body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/pad-v1.css"></head><body><div id="root"></div><script src="/pad-v1.js"></script></body></html>`;
const types = { ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/pad-v1.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/pad-v1.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
  const asset = bundle.outputFiles.find((file) => pathname.startsWith("/assets-qa/") && file.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("absent"); }
});
await mkdir(out, { recursive: true });
await new Promise((ok) => server.listen(PORT, "127.0.0.1", ok));
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });

/** MOCKED standard pad; the script sets `window.__qaPad`. */
const installMockPad = () => {
  window.__HUNT_QA_EXPOSE__ = true;
  const pad = { axes: [0, 0, 0, 0], pressed: Array.from({ length: 17 }, () => false) };
  window.__qaPad = pad;
  Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => [{
    id: "QA mocked pad (not a device)", index: 0, connected: true, mapping: "standard", timestamp: performance.now(),
    axes: [...pad.axes], buttons: pad.pressed.map((pressed) => ({ pressed, touched: pressed, value: pressed ? 1 : 0 })),
  }, null, null, null] });
  // Headless pages never hold OS focus; the pad loops require document.hasFocus().
  document.hasFocus = () => true;
};
const report = { startedAt: new Date().toISOString(), note: "MOCKED pad (navigator.getGamepads replaced); no physical device.", checks: [], shots: [], pageErrors: [] };
const check = (label, ok, detail = "") => { report.checks.push({ label, result: ok ? "passed" : "failed", detail: String(detail) }); say(`[${ok ? "passed" : "FAILED"}] ${label} ${detail}`); };

async function session() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(60000);
  await page.addInitScript(installMockPad);
  page.on("pageerror", (error) => report.pageErrors.push(error.message));
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 2, mobile: false });
  const shot = async (file, what) => {
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
    await writeFile(resolve(out, file), Buffer.from(data, "base64"));
    report.shots.push({ file, what }); say("shot", file);
  };
  const pad = (change) => page.evaluate((next) => { for (const [i, v] of Object.entries(next.buttons ?? {})) window.__qaPad.pressed[i] = v; if (next.axes) window.__qaPad.axes = next.axes; }, change);
  /** Press then release, holding long enough for a ~2 fps headless frame to see both. */
  const tap = async (index, ms = 900) => { await pad({ buttons: { [index]: true } }); await page.waitForTimeout(ms); await pad({ buttons: { [index]: false } }); await page.waitForTimeout(ms); };
  const until = async (fn, ms) => { const end = Date.now() + ms; let v; while (Date.now() < end) { v = await fn(); if (v) return v; await page.waitForTimeout(300); } return v; };
  return { context, page, shot, pad, tap, until };
}

async function huntScenario() {
  const { context, page, shot, pad, tap, until } = await session();
  const hunt = () => page.evaluate(() => { const g = document.querySelector(".hunt-screen canvas")?.__huntQaState; return g ? { x: g.player.x, y: g.player.y, vy: g.player.vy, grounded: g.player.grounded, paused: g.paused, scanPulse: g.scanPulse, phase: g.phase, scans: g.scans } : null; });
  try {
    await page.goto(`http://127.0.0.1:${PORT}/?view=field&kind=assault&seed=7&biome=volcanic&difficulty=young-blood`, { waitUntil: "domcontentloaded" });
    await page.locator("[data-field-action-launch]").click();
    await page.locator("[data-hunt-native-x]").first().waitFor();
    check("hunt root advertises pad ownership", await page.locator('[data-gamepad-scene-v1="hunt"]').count() === 1);
    const begin = page.getByRole("button", { name: "Commencer la chasse" });
    if (await until(() => begin.isVisible().catch(() => false), 8000)) {
      // Opening dialog: A activates the focused button (existing hunt dialog path).
      await page.waitForTimeout(800); await tap(0);
      if (await begin.isVisible().catch(() => false)) await begin.click();
    }
    await until(async () => (await hunt())?.phase && !(await hunt()).paused, 10000);
    await page.evaluate(() => document.querySelector(".hunt-screen canvas")?.scrollIntoView({ block: "center" }));
    const start = await hunt();
    await pad({ axes: [1, 0, 0, 0] }); await page.waitForTimeout(3000);
    const moved = await hunt();
    await shot("hunt-01-stick-move.png", "Stick gauche à droite : le chasseur avance");
    await pad({ axes: [0, 0, 0, 0] });
    check("hunt: left stick moves the hunter", moved.x - start.x > 20, `x ${start.x.toFixed(0)} → ${moved.x.toFixed(0)}`);
    await page.waitForTimeout(800);
    const ground = await hunt();
    await pad({ buttons: { 0: true } });
    const air = await until(async () => { const h = await hunt(); return h.y < ground.y - 10 ? h : null; }, 3000);
    await shot("hunt-02-jump.png", "A : saut");
    await pad({ buttons: { 0: false } });
    check("hunt: A jumps", Boolean(air), air ? `y ${ground.y.toFixed(0)} → ${air.y.toFixed(0)}` : "no rise seen");
    await page.waitForTimeout(1500);
    const preScan = await hunt();
    await pad({ buttons: { 4: true } });
    const scanned = await until(async () => { const h = await hunt(); return h.scanPulse > 0 || h.scans !== preScan.scans ? h : null; }, 3000);
    await shot("hunt-03-scan.png", "LB : impulsion d’analyse (vision)");
    await pad({ buttons: { 4: false } });
    check("hunt: LB scans", Boolean(scanned), scanned ? `scanPulse=${scanned.scanPulse.toFixed(2)}` : "no scan pulse");
    await page.waitForTimeout(800);
    await tap(9);
    const paused = await until(async () => (await hunt()).paused, 4000);
    check("hunt: Start opens the hunt pause", Boolean(paused));
    await page.waitForTimeout(600);
    const focus = () => page.evaluate(() => document.activeElement?.textContent?.trim().slice(0, 40) ?? "");
    const f0 = await focus();
    await tap(15);
    const f1 = await focus();
    await shot("hunt-04-pause-dpad.png", "Pause : la croix déplace le focus");
    check("hunt pause: d-pad right moves focus", f0 !== f1, `« ${f0} » → « ${f1} »`);
    await tap(1);
    const resumed = await until(async () => !(await hunt()).paused, 4000);
    await shot("hunt-05-b-resumes.png", "B : reprise de la chasse (comme Échap)");
    check("hunt pause: B resumes like Échap", Boolean(resumed));
  } catch (error) { check("hunt scenario ran to its end", false, error?.stack ?? error); await shot("hunt-99-error.png", "erreur").catch(() => {}); }
  await context.close();
}

async function battleScenario() {
  const { context, page, shot, pad, tap, until } = await session();
  const battle = () => page.evaluate(() => {
    const s = window.__qaFind?.((v) => v.player && v.enemy && v.scan && typeof v.tick === "number", (v) => v.tick);
    return s ? { time: s.time, px: s.player.x, py: s.player.y, pa: s.player.angle, energy: s.player.energy, eShield: s.enemy.shield, eHull: s.enemy.hull, shots: (s.projectiles ?? s.shots ?? []).length } : null;
  });
  await page.addInitScript(() => {
    window.__qaFind = (matches, rank) => {
      let best = null; const el = document.getElementById("root"); const key = Object.keys(el).find((n) => n.startsWith("__reactContainer$"));
      const stack = [el[key]]; const seen = new Set();
      while (stack.length) { const f = stack.pop(); if (!f || seen.has(f)) continue; seen.add(f);
        let h = f.memoizedState, g = 0;
        while (h && typeof h === "object" && g++ < 400) { const v = h.memoizedState;
          try { for (const c of [v, v?.current]) if (c && typeof c === "object" && matches(c) && (!best || rank(c) > rank(best))) best = c; } catch { /* foreign */ }
          h = h.next; }
        if (f.child) stack.push(f.child); if (f.sibling) stack.push(f.sibling); }
      return best;
    };
  });
  try {
    await page.goto(`http://127.0.0.1:${PORT}/?view=chain&kind=interception&seed=1&difficulty=young-blood`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-clan-space-mode-choice="pilot"]').click();
    const root = page.locator('[data-testid="clan-ship-space-battle-v1"]');
    await root.waitFor();
    check("battle root advertises pad ownership", await root.getAttribute("data-gamepad-scene-v1") === "space-battle");
    // Briefing with the pad only: d-pad / A until « Prendre la barre » has focus, then A.
    const focusedStart = () => page.evaluate(() => document.activeElement?.hasAttribute("data-space-battle-start") ?? false);
    await tap(0);
    for (let i = 0; i < 12 && !(await focusedStart()); i += 1) await tap(13, 500);
    await shot("battle-01-briefing-focus.png", "Briefing : focus manette sur « Prendre la barre »");
    check("battle briefing: d-pad reaches « Prendre la barre »", await focusedStart());
    await tap(0);
    const playing = await until(async () => (await root.getAttribute("data-stage")) === "play", 5000);
    check("battle briefing: A takes the helm", Boolean(playing));
    const b0 = await until(battle, 3000);
    await pad({ axes: [0.8, -1, 0, 0], buttons: { 7: true } }); await page.waitForTimeout(3000);
    const b1 = await battle();
    await pad({ axes: [0, 0, 0, 0], buttons: { 7: false } });
    check("battle: stick + RT steer and thrust", Math.hypot(b1.px - b0.px, b1.py - b0.py) > 80 && Math.abs(b1.pa - b0.pa) > 0.3,
      `moved ${Math.hypot(b1.px - b0.px, b1.py - b0.py).toFixed(0)} u, heading ${b0.pa.toFixed(2)} → ${b1.pa.toFixed(2)}`);
    await pad({ buttons: { 0: true } }); await page.waitForTimeout(2500);
    const b2 = await battle();
    await shot("battle-02-fire.png", "A tenu : batterie à plasma");
    await pad({ buttons: { 0: false } });
    check("battle: A fires the plasma battery", b2.energy < b1.energy - 1 || b2.shots > 0, `energy ${b1.energy.toFixed(1)} → ${b2.energy.toFixed(1)}, projectiles ${b2.shots}`);
    await tap(9);
    const paused = await until(async () => (await root.getAttribute("data-paused")) === "true", 4000);
    await shot("battle-03-pause.png", "Start : pause du combat");
    check("battle: Start pauses", Boolean(paused));
    await tap(1);
    const resumed = await until(async () => (await root.getAttribute("data-paused")) === "false", 4000);
    check("battle pause: B resumes like Échap", Boolean(resumed));
    await page.waitForTimeout(800);
    await shot("battle-04-b-resumes.png", "B : reprise du combat");
  } catch (error) { check("battle scenario ran to its end", false, error?.stack ?? error); await shot("battle-99-error.png", "erreur").catch(() => {}); }
  await context.close();
}

try {
  if (!only || only === "hunt") await huntScenario();
  if (!only || only === "battle") await battleScenario();
} finally {
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
  await browser.close(); server.close();
}
const failed = report.checks.filter((c) => c.result !== "passed");
say(`${report.checks.length - failed.length}/${report.checks.length} checks passed; page errors: ${report.pageErrors.length}`);
process.exitCode = failed.length ? 1 : 0;
