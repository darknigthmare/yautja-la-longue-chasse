#!/usr/bin/env node
/**
 * Story ISLES-LOT-AE — browser recipe of the level-design grid in play (islesLevelDesignPlayV1), in the production IslesModeV1
 * (archipelago) bundled with esbuild (tests/browser/isles-hud-aaa.fixture.tsx) and driven in Chromium, adapted from
 * scripts/qa-isles-lot-ac-20261219.mjs. Only the QA hooks (window.__islesV1) are used: the hunter is carried to a point of the
 * grid of Halcyon Cay (hook `grille`, read-only), the simulation settles, and the view is captured with the contextual line
 * of the HUD (`[data-isles-grille]`). What the grid reads there is written in verification.json beside each capture.
 * SwiftShader software rendering: the captures show the feature, not the player's performance. Assets missing from the
 * sparse checkout are served from `git show HEAD:public/...`.
 * Usage: node scripts/qa-isles-lot-ae-20261219.mjs [scene ids, e.g. perchoir,alarme]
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
const only = process.argv[2] ? new Set(process.argv[2].split(",")) : null;
const out = resolve(root, "production/qa/evidence/isles-lot-ae-20261219");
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
// Scenes: a point of the grid (id), where the hunter stands from its centre (metres), the height he is dropped from, the hour.
const SCENES = [
  {id: "perchoir", point: "hc-corniche-haut", edge: -8, drop: 80, hour: 11, want: "perchoir"},
  {id: "alarme", point: "hc-chenil", dx: 14, dz: 10, drop: 0, hour: 11, want: "alarme"},
  {id: "extraction", point: "hc-bateau", dx: 0, dz: 0, drop: 0, hour: 11, want: "extraction"},
  {id: "traversee", point: "hc-corniche", mid: true, drop: 0, hour: 11, want: "traversee"},
  {id: "nuit-projecteur", point: "8.1-poste", dx: 16, dz: 12, drop: 0, hour: 23, want: "alarme"},
  {id: "nuit-perchoir", point: "hc-corniche-haut", edge: -8, drop: 80, hour: 23, want: "perchoir"}];
const report = {story: "ISLES-LOT-AE", startedAt: new Date().toISOString(), viewport: "960x540@1", scenes: [], errors: [],
  note: "SwiftShader (rendu logiciel) : captures de la fonction, pas une mesure de performance."};
let browser, page;
const q = (body, value) => page.evaluate(([s, v]) => { try { return new Function("q", "arg", "return (" + s + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
const fallen = async () => (await page.locator("text=LE CHASSEUR EST TOMBÉ").count()) > 0;
try {
  browser = await chromium.launch({executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", e => report.errors.push(e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) report.errors.push(m.text().slice(0, 200)); });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.(), null, {timeout: 120000});
  await wait(2500);
  await q(q => q.forceWeather("clair"));
  const points = await q(q => q.grille().points);
  report.points = {total: points.length, halcyon: points.filter(p => p.island === "halcyon-cay").map(p => ({rubrique: p.rubrique, id: p.id, x: Math.round(p.x), z: Math.round(p.z), joue: p.joue}))};
  for (const s of SCENES.filter(s => !only || only.has(s.id))) {
    const e = {scene: s.id, point: s.point, hour: s.hour, want: s.want};
    try {
      const p = points.find(item => item.id === s.point);
      // Where he stands: a given offset; the middle of a line; or `edge` metres inside the south edge of a rectangle.
      const at = s.mid && p.ligne ? {x: (p.ligne[0].x + p.ligne[1].x) / 2, z: (p.ligne[0].z + p.ligne[1].z) / 2}
        : s.edge !== undefined ? {x: p.x, z: p.z + (p.demi ? p.demi[1] : p.rayon) + s.edge} : {x: p.x + (s.dx ?? 0), z: p.z + (s.dz ?? 0)};
      e.at = at;
      await q((q, h) => q.setHour(h), s.hour);
      await q((q, a) => q.travel(a.x, a.z), at); await wait(2500);
      await q((q, a) => q.place(a.x, a.z, a.y), {...at, y: s.drop}); await q(q => q.calm?.()); await wait(4500);
      const read = await q(q => { const g = q.grille(), a = q.actor(); return {here: g.here, ligne: g.ligne, lecture: g.lecture, embuscade: g.embuscade, alert: g.alert, y: a.y, grounded: a.grounded}; });
      Object.assign(e, read);
      e.hud = await page.locator("[data-isles-grille]").first().textContent({timeout: 1500}).catch(() => null);
      e.ok = !!read.here?.[s.want] && !!e.hud;
      e.fallen = await fallen();
      e.shot = s.id + ".jpg";
      await page.screenshot({path: resolve(out, e.shot), type: "jpeg", quality: 72});
    } catch (err) { e.error = String(err?.message ?? err).slice(0, 300); }
    report.scenes.push(e); console.log(JSON.stringify(e));
  }
} catch (err) { report.errors.push(String(err?.message ?? err).slice(0, 300)); }
finally { await writeFile(resolve(out, `verification${only ? "-" + [...only].join("_") : ""}.json`), JSON.stringify(report, null, 2)); await browser?.close(); server.close(); }
