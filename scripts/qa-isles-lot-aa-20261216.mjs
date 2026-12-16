#!/usr/bin/env node
/**
 * Story ISLES-LOT-AA — browser recipe of the ground without repetition, in the production IslesModeV1 (archipelago) bundled with
 * esbuild (tests/browser/isles-hud-aaa.fixture.tsx) and driven in Chromium. Only the QA hooks (window.__islesV1,
 * window.__islesAntiTilingV1) and the player's keys/buttons. At four spots: the overview (unchanged by lot AA), then the eye-level
 * view looking down and toward the horizon, captured and measured with the anti-tiling `off` (the look before lot AA, "avant")
 * and `high` ("apres"), same camera, same frame. Frame intervals: SwiftShader software rendering, relative only, not player
 * performance. Assets missing from the sparse checkout are served from `git show HEAD:public/...`.
 * Usage: node scripts/qa-isles-lot-aa-20261216.mjs [zones, e.g. 1S.1,14.1]
 */
import {createServer} from "node:http";
import {readFile, writeFile, stat} from "node:fs/promises";
import {dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {resolve, extname} from "node:path";
import {createRequire} from "node:module";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."), req = createRequire(root + "/package.json");
const {build} = req("esbuild"); const {chromium} = req("playwright-core");
const phase = "recette", only = process.argv[2] ? new Set(process.argv[2].split(",")) : null;
const out = resolve(root, "production/qa/evidence/isles-lot-aa-20261216");
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(f => f.path.endsWith(".js")), css = bundle.outputFiles.find(f => f.path.endsWith(".css"));
const cache = new Map();
async function asset(url) {
  const local = resolve(root, "public." + url);
  try { if ((await stat(local)).isFile()) return readFile(local); } catch {}
  if (cache.has(url)) return cache.get(url);
  let data = null; try { data = execFileSync("git", ["-C", root, "show", "HEAD:public" + url], {maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"]}); } catch {}
  cache.set(url, data); return data;
}
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary"};
const server = createServer(async (rq, res) => {
  const url = decodeURIComponent((rq.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const data = await asset(url); if (!data) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {"content-type": types[extname(url)] ?? "application/octet-stream"}); res.end(data); return; }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"}); res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return; }
  res.writeHead(404); res.end();
});
const port = 43000 + Math.floor(Math.random() * 5000);
await new Promise(d => server.listen(port, "127.0.0.1", d));
const PLACES = [{zone: "1S.1"}, {zone: "2.1"}, {zone: "4.1"}, {zone: "14.1"}];
const report = {story: "ISLES-LOT-AA", startedAt: new Date().toISOString(), viewport: "960x540@1", places: [], errors: [],
  note: "SwiftShader (rendu logiciel) : intervalles d’image relatifs entre off et high, pas une performance joueur."};
const at = level => page.evaluate(l => window.__islesAntiTilingV1?.set(l), level);
// A capture under the fall screen says nothing about the ground: noted in the report, not hidden.
const fallen = async () => (await page.locator("text=LE CHASSEUR EST TOMBÉ").count()) > 0;
const atState = () => page.evaluate(() => window.__islesAntiTilingV1?.state() ?? null);
let browser, page;
const q = (body, value) => page.evaluate(([s, v]) => { try { return new Function("q", "arg", "return (" + s + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
async function measure(ms = 2500) {
  const f = await page.evaluate(d => new Promise(done => { const l = []; let last = performance.now(); const s = last; const t = n => { l.push(n - last); last = n; if (n - s < d) requestAnimationFrame(t); else done(l); }; requestAnimationFrame(t); }), ms);
  const s = f.slice(1).sort((a, b) => a - b), m = s.reduce((a, b) => a + b, 0) / Math.max(1, s.length);
  const st = await q(q => { const s = q.stats(); return {drawCalls: s.drawCalls, tris: s.renderTriangles}; });
  return {frames: s.length, meanMs: Math.round(m * 10) / 10, p95Ms: Math.round((s[Math.floor(s.length * .95)] ?? 0) * 10) / 10, ...st};
}
const shot = async name => { await page.screenshot({path: resolve(out, name + ".jpg"), type: "jpeg", quality: 62}); return name + ".jpg"; };
async function view(label) {
  const btn = page.locator("button", {hasText: label}).first();
  // DOM clicks: a HUD notice can sit over the buttons after a travel.
  if (!(await btn.isVisible().catch(() => false))) { await page.locator("[data-isles-pause]").first().evaluate(b => b.click()); await wait(400); }
  if ((await btn.getAttribute("aria-pressed")) !== "true") await btn.evaluate(b => b.click()); await wait(300);
  if (await page.locator("text=Chasse en pause").isVisible().catch(() => false)) { await page.keyboard.press("Escape"); await wait(300); }
  if (await page.locator("text=Chasse en pause").isVisible().catch(() => false)) { const r = page.locator("button", {hasText: /Reprendre/}).first(); await r.click().catch(() => {}); }
  report.views ??= []; report.views.push(await q(q => q.firstPerson().mode));
}
try {
  browser = await chromium.launch({executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", e => report.errors.push(e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) report.errors.push(m.text().slice(0, 200)); });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.(), null, {timeout: 120000});
  await wait(2500);
  await q(q => q.forceWeather("clair")); await q(q => q.setHour(11));
  const sites = await q(q => q.archipelago().sites.map(s => ({id: s.id, x: s.x, z: s.z})));
  for (const p of PLACES.filter(p => !only || only.has(p.zone))) {
    const site = sites.find(s => s.id === p.zone), e = {...p};
    try {
      await view("Vue isométrique");
      await q((q, s) => q.travel(s.x, s.z), site); await wait(2500); await q((q, s) => q.place(s.x, s.z), site); await q(q => q.calm?.()); await wait(3500);
      const tag = p.zone.replace(/\./g, "-");
      e.iso = await measure(); e.isoShot = await shot(`iso-${tag}`);
      await view("FPS mobile"); await wait(2500);
      const c = page.locator("canvas").first(), b = await c.boundingBox();
      void b; for (let i = 0; i < 8; i++) { const f = await q(q => q.firstPerson().pitch); if (f <= -0.45) break; await page.keyboard.down("ArrowDown"); await wait(250); await page.keyboard.up("ArrowDown"); } await wait(800);
      e.fpsPose = await q(q => { const f = q.firstPerson(); return {mode: f.mode, pitch: f.pitch, yaw: f.yaw}; });
      await at("high"); await page.waitForFunction(() => (window.__islesAntiTilingV1?.state().detailLoaded ?? []).every(Boolean), null, {timeout: 20000}).catch(() => {});
      e.antiTiling = await atState();
      for (const level of ["off", "low", "high"]) { await q(q => q.calm?.()); await at(level); await wait(600); e[level] = await measure(); e[level + "Fallen"] = await fallen(); e[level + "Shot"] = await shot(`${level === "off" ? "avant" : level === "low" ? "apres-low" : "apres"}-${tag}-sol`); }
      for (let i = 0; i < 8; i++) { const f = await q(q => q.firstPerson().pitch); if (f >= -0.12) break; await page.keyboard.down("ArrowUp"); await wait(250); await page.keyboard.up("ArrowUp"); } await wait(800);
      for (const level of ["off", "high"]) { await q(q => q.calm?.()); await at(level); await wait(600); e[level + "Horizon"] = await measure(); e[level + "HorizonFallen"] = await fallen(); e[level + "HorizonShot"] = await shot(`${level === "off" ? "avant" : "apres"}-${tag}-horizon`); }
      await at("high");
    } catch (err) { e.error = String(err?.message ?? err).slice(0, 300); }
    report.places.push(e); console.log(JSON.stringify(e));
  }
} catch (err) { report.errors.push(String(err?.message ?? err).slice(0, 300)); }
finally { await writeFile(resolve(out, `verification-${phase}${only ? "-" + [...only].join("_") : ""}.json`), JSON.stringify(report, null, 2)); await browser?.close(); server.close(); }
