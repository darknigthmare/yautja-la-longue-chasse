#!/usr/bin/env node
/**
 * Story ISLES-LOT-AJ — browser recipe of the drawn buttes of the islets (shape `mound` with a plateau, tiers, a vent, a ramp), of the wreck of
 * Les Brisants (shape `hull`, `wreck`), of the two moored hulls (gunwale without windows) and of perches corrected by the measured audit
 * (scripts/audit-isles-perchoirs-v1.mjs), in the production IslesModeV1 (archipelago) bundled with esbuild
 * (tests/browser/isles-hud-aaa.fixture.tsx) and driven in Chromium, as scripts/qa-isles-lot-ah-20261219.mjs does. Only the QA hooks
 * (window.__islesV1) are used: the hunter is carried next to each place and the isometric view is captured by day. SwiftShader software
 * rendering: the captures show what is built and where, not the player's performance. Assets missing from the sparse checkout are served
 * from `git show HEAD:public/...`.
 * Usage: node scripts/qa-isles-lot-aj-20261220.mjs [place ids, e.g. 3.3-caboteur,PE.1-aiguille]
 */
import {createServer} from "node:http";
import {readFile, writeFile, stat, mkdir} from "node:fs/promises";
import {dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {resolve, extname} from "node:path";
import {createRequire} from "node:module";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."), req = createRequire(root + "/package.json");
const {build} = req("esbuild"); const {chromium} = req("playwright-core");
const only = process.argv[2] ? new Set(process.argv[2].split(",")) : null;
const out = resolve(root, "production/qa/evidence/isles-lot-aj-20261220");
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(f => f.path.endsWith(".js")), css = bundle.outputFiles.find(f => f.path.endsWith(".css"));
await mkdir(out, {recursive: true});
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
const bibleWorld = JSON.parse(await readFile(resolve(root, "app/game/data/islesBibleWorldV1.json"), "utf8"));
// Places captured: the id of a place of islesBibleWorldV1.json; the hunter stands `back` metres south-east of its centre.
// `dx`, `dz` (metres east and south of the centre) replace `back` for a second view of the same place, saved as `shot`.
const PLACES = [{place: "PE.1-aiguille", back: 9}, {place: "PE.1-aiguille", dx: -14, dz: 12, shot: "PE.1-aiguille-rampe"}, {place: "CE.1-bouche", back: 15},
  {place: "CE.1-bouche", dx: 2, dz: 2, shot: "CE.1-bouche-fond"}, {place: "GR.1-rocher", back: 17}, {place: "GR.1-rocher", dx: 0, dz: 0, shot: "GR.1-rocher-sommet"},
  {place: "BR.1-rocher-nord", back: 17}, {place: "BR.1-rocher-sud", back: 12}, {place: "BR.1-epave", back: 12}, {place: "BR.1-epave", dx: -4, dz: 0, shot: "BR.1-epave-pont"},
  {place: "3.3-caboteur", back: 16}, {place: "3.3-caboteur", dx: 12, dz: -6, shot: "3.3-caboteur-poupe"}, {place: "13.1-chalutier", back: 14},
  {place: "11.1-campanile", back: 14}, {place: "5.3-cheminee-grande", back: 20}, {place: "13.2-dome", back: 34}, {place: "10.3-mats", back: 44}];
const report = {story: "ISLES-LOT-AJ", startedAt: new Date().toISOString(), viewport: "960x540@1", places: [], errors: [],
  note: "SwiftShader (rendu logiciel) : captures de ce qui est construit, pas une mesure de performance."};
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
  await q(q => q.forceWeather("clair")); await q(q => q.setHour(11));
  const sites = await q(q => q.archipelago().sites.map(s => ({id: s.id, x: s.x, z: s.z})));
  for (const p of PLACES.filter(p => !only || only.has(p.shot ?? p.place))) {
    const zoneId = Object.keys(bibleWorld.zones).find(id => bibleWorld.zones[id].places.some(item => item.id === p.place));
    const place = bibleWorld.zones[zoneId].places.find(item => item.id === p.place), site = sites.find(s => s.id === zoneId);
    const e = {place: p.place, name: place.name, zone: zoneId, shape: place.shape, h: place.h ?? null};
    try {
      const at = {x: site.x + place.at[0] + (p.dx ?? p.back * 0.7), z: site.z + place.at[1] + (p.dz ?? p.back * 0.7)}; // the camera looks north-west: stand south-east of the place
      e.at = at;
      await q((q, s) => q.travel(s.x, s.z), at); await wait(2500); await q((q, s) => q.place(s.x, s.z), at); await q(q => q.calm?.()); await wait(4000);
      e.fallen = await fallen();
      e.shot = (p.shot ?? p.place) + ".jpg";
      await page.screenshot({path: resolve(out, e.shot), type: "jpeg", quality: 70});
    } catch (err) { e.error = String(err?.message ?? err).slice(0, 300); }
    report.places.push(e); console.log(JSON.stringify(e));
  }
} catch (err) { report.errors.push(String(err?.message ?? err).slice(0, 300)); }
finally { await writeFile(resolve(out, `verification${only ? "-" + [...only].join("_") : ""}.json`), JSON.stringify(report, null, 2)); await browser?.close(); server.close(); }
