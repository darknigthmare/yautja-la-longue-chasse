/**
 * Evidence capture for the ClanWarSiegeV1 sprite-offset check (2026-12-05).
 * Mounts the real component (esbuild bundle, public/ served so the W3 sheets load),
 * records every canvas draw call of the last frame and compares each sprite's
 * visible feet (sheet `bounds`) with its logical ground point (health bar / ring).
 * Usage: node production/qa/evidence/clan-war-siege-sprites-20261205/capture.mjs <before|after>
 */
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { resolve, sep, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { build } from "esbuild";

const label = process.argv[2] ?? "after";
const out = dirname(fileURLToPath(import.meta.url));
const root = resolve(out, "../../../..");
const { chromium } = createRequire(resolve(root, "package.json"))("playwright");
const sheet = JSON.parse(await readFile(resolve(root, "app/game/data/clanWarUnitSprites.json"), "utf8"));
const publicRoot = resolve(root, "public");

const bundle = await build({ absWorkingDir: root, bundle: true, write: false, outfile: "siege.js", platform: "browser", format: "iife",
  jsx: "automatic", logLevel: "warning", define: { "process.env.NODE_ENV": '"production"' }, external: ["/game/*", "/audio/*"],
  stdin: { resolveDir: root, loader: "tsx", contents: `import { createRoot } from "react-dom/client";
import { ClanWarSiegeV1 } from "./app/game/ClanWarSiegeV1";
createRoot(document.getElementById("root")!).render(<ClanWarSiegeV1 seed={20261205} regionName="Marches de cendre" enemyClanName="Braise-Noire" onComplete={() => {}} onExit={() => {}} />);` } });
const js = bundle.outputFiles.find(f => f.path.endsWith(".js")).contents;
const css = bundle.outputFiles.find(f => f.path.endsWith(".css")).contents;
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#0a0c0f;font:14px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/siege.css"></head><body><div id="root"></div><script src="/siege.js"></script></body></html>`;
const types = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/siege.js") { res.writeHead(200, { "content-type": "text/javascript" }); res.end(js); return; }
  if (pathname === "/siege.css") { res.writeHead(200, { "content-type": "text/css" }); res.end(css); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(await readFile(path)); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
const origin = `http://127.0.0.1:${server.address().port}/`;

/** Fake clock (rAF-driven) so the siege can be fast-forwarded, plus a log of the last frame's draw calls. */
const instrument = () => {
  let fake = 0; window.__step = 16.7;
  performance.now = () => fake;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(() => { fake += window.__step; cb(fake); });
  const P = CanvasRenderingContext2D.prototype; let log = []; window.__draws = () => log;
  const clear = P.clearRect; P.clearRect = function (...a) { log = []; return clear.apply(this, a); };
  const di = P.drawImage; P.drawImage = function (...a) { log.push({ op: "image", src: a[0].src, a: a.slice(1), alpha: this.globalAlpha }); return di.apply(this, a); };
  const el = P.ellipse; P.ellipse = function (...a) { log.push({ op: "ellipse", a: a.slice(0, 4), stroke: this.strokeStyle, fill: this.fillStyle }); return el.apply(this, a); };
  const fr = P.fillRect; P.fillRect = function (...a) { if (a[3] === 5 && a[2] === 36) log.push({ op: "bar", a }); return fr.apply(this, a); };
};

function analyse(draws) {
  const units = [];
  draws.forEach((d, i) => {
    if (d.op !== "image") return;
    const [sx, sy, , , dx, dy, dw, dh] = d.a;
    const path = new URL(d.src).pathname;
    const entry = sheet.entries.find(e => e.src === path && e.sourceRect[0] === sx && e.sourceRect[1] === sy);
    const bar = draws.slice(i + 1).find(n => n.op === "bar");
    const hostile = path.includes("-left");
    const ground = { x: bar.a[0] + 18, y: bar.a[1] - (hostile ? 8 : 6) };
    const k = dw / entry.sourceRect[2];
    const feet = { x: dx + ((entry.bounds[0] + entry.bounds[2]) / 2) * k, y: dy + entry.bounds[3] * k };
    const centre = { x: feet.x, y: dy + ((entry.bounds[1] + entry.bounds[3]) / 2) * k };
    units.push({ unit: entry.unitId, facing: entry.facing, cell: [sx, sy], ground, feet, centre,
      offset: { x: +(feet.x - ground.x).toFixed(1), y: +(feet.y - ground.y).toFixed(1) } });
  });
  return units;
}

const browser = await chromium.launch({ headless: true });
const report = { label, runs: [], errors: [] };
try {
  for (const [vp, viewport] of [["1440x900", { width: 1440, height: 900 }], ["390x844", { width: 390, height: 844 }]]) {
    for (const dpr of [1, 2]) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: dpr, locale: "fr-FR" });
      const page = await context.newPage(); page.setDefaultTimeout(60000);
      page.on("pageerror", e => report.errors.push(`${vp}@${dpr}: ${e.message}`));
      page.on("response", r => { if (r.status() >= 400) report.errors.push(`${vp}@${dpr} ${r.status()}: ${new URL(r.url()).pathname}`); });
      await page.addInitScript(instrument);
      await page.goto(origin, { waitUntil: "networkidle" });
      const siege = page.locator('[data-testid="clan-war-siege-v1"]'), canvas = page.locator("canvas");
      await page.getByRole("button", { name: "Lancer l’assaut" }).click();
      for (const key of ["1", "a", "2", "a", "3", "a"]) await page.keyboard.press(key);
      const shot = async step => {
        await page.evaluate(() => { window.__step = 0; });
        await page.waitForTimeout(250);
        await canvas.scrollIntoViewIfNeeded();
        const file = `${label}-${vp}-dpr${dpr}-${step}.png`;
        await canvas.screenshot({ path: resolve(out, file) });
        const box = await canvas.evaluate(c => { const r = c.getBoundingClientRect(); return { cssW: r.width, cssH: r.height, backingW: c.width, backingH: c.height, dpr: devicePixelRatio }; });
        const units = analyse(await page.evaluate(() => window.__draws()));
        return { step, file, canvas: box, phase: await siege.getAttribute("data-phase"), units };
      };
      const run = { viewport: vp, dpr, shots: [] };
      await page.evaluate(() => { window.__step = 600; });
      await page.waitForTimeout(400);
      run.shots.push(await shot("01-approach"));
      await page.evaluate(() => { window.__step = 600; });
      await page.waitForFunction(() => document.querySelector('[data-testid="clan-war-siege-v1"]').dataset.phase !== "approche");
      await page.waitForTimeout(350);
      const breach = await shot("02-breach"); run.shots.push(breach);
      // Hit-area check: click the centre of where squad 2 (W3-U10) is DRAWN, then its logical body point.
      const squad = breach.units.find(u => u.unit === "W3-U10");
      if (squad) {
        const r = await canvas.boundingBox(); const k = r.width / 960;
        const pressed = () => page.locator('button[aria-pressed="true"]').first().innerText();
        await page.keyboard.press("1");
        await page.mouse.click(r.x + squad.centre.x * k, r.y + squad.centre.y * k);
        const afterDrawnClick = (await pressed()).split("\n")[0];
        await page.keyboard.press("1");
        await page.mouse.click(r.x + squad.ground.x * k, r.y + (squad.ground.y - 24) * k);
        run.hit = { clickOnDrawnSpriteSelects: afterDrawnClick, clickOnLogicalPointSelects: (await pressed()).split("\n")[0] };
      }
      report.runs.push(run);
      await context.close();
    }
  }
} catch (error) { report.errors.push(`fatal: ${error?.stack ?? error}`); }
finally { await browser.close(); server.close(); }
await writeFile(resolve(out, `${label}-report.json`), JSON.stringify(report, null, 1));
for (const run of report.runs) {
  console.log(`\n${run.viewport} dpr${run.dpr} canvas ${JSON.stringify(run.shots[0].canvas)} hit ${JSON.stringify(run.hit)}`);
  for (const s of run.shots) { console.log(` ${s.step} phase=${s.phase}`); for (const u of s.units) console.log(`  ${u.unit} ${u.facing} cell ${u.cell} ground (${u.ground.x.toFixed(1)},${u.ground.y.toFixed(1)}) feet-ground offset ${JSON.stringify(u.offset)}`); }
}
console.log("errors", report.errors);
if (report.errors.length) process.exitCode = 1;
