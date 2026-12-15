#!/usr/bin/env node
/**
 * Story ISLES-LOT-D — browser recipe of the in-game seasons (GD8) and the playable ground (LD8) in the production IslesModeV1
 * (archipelago), bundled with esbuild (fixture tests/browser/isles-hud-aaa.fixture.tsx) and driven in Chromium, as
 * scripts/qa-isles-scent-v3.mjs does. For each scenario the play time of the seasons is set (QA hook setSaisonSeconds) and a
 * weather is forced (forceWeather: the ground then remembers that weather for its whole history); the season, the ground under
 * the hunter, the HUD line and the tint layer are read back and a small JPEG is kept.
 * Game side only QA hooks: travel, place, mapTileAt, forceWeather, setSaisonSeconds, saison (read-only), living (read-only).
 * /game and /audio are served read-only from ISLES_ASSET_ROOT (default: the main checkout's public/, this worktree being partial).
 * Usage: node scripts/qa-isles-lot-d-20261215.mjs [--output dir]. SwiftShader: no player performance is measured.
 */
import {createServer} from "node:http";
import {readFile, mkdir, writeFile, stat} from "node:fs/promises";
import {existsSync} from "node:fs";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), at = args.indexOf("--output");
const out = resolve(root, at < 0 ? "production/qa/evidence/isles-lot-d-20261215" : args[at + 1]);
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
const saisons = JSON.parse(await readFile(resolve(root, "app/game/data/islesMeteoSaisonsV1.json"), "utf8"));
const PER = saisons.cycle.secondsPerSeason;
/** Soft tiles the mud and the snow both touch: the hunter is moved onto one for the recipe. */
const SOFT = ["grass", "savanna", "bush", "crop"];
const SCENARIOS = [
  {name: "01-printemps-clair", seconds: PER * 0.2, weather: "clair", season: "printemps", ground: "sec"},
  {name: "02-automne-pluie-boue", seconds: PER * 2.5, weather: "pluie", season: "automne", ground: "boue"},
  {name: "03-hiver-neige", seconds: PER * 3.5, weather: "neige", season: "hiver", ground: "neige"},
  {name: "04-ete-brouillard", seconds: PER * 1.5, weather: "brouillard", season: "ete", ground: "sec"},
];
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-lot-d", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".svg": "image/svg+xml", ".ktx2": "image/ktx2"};
const missing = new Set();
const server = createServer(async (req, res) => {
  const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const file = resolve(assets, "." + url);
    try { if (!(await stat(file)).isFile()) throw new Error("dir"); res.writeHead(200, {"content-type": types[extname(file)] ?? "application/octet-stream"}); res.end(await readFile(file)); }
    catch { missing.add(url); res.writeHead(404); res.end(); }
    return;
  }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"});
    res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000;color:#eee;font-family:system-ui}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;

const report = {story: "ISLES-LOT-D", decisions: ["LD8", "GD8"], startedAt: new Date().toISOString(), viewport: "960x540@1", scenarios: [], errors: [],
  note: "SwiftShader (logiciel) : aucune mesure de performance joueur. Météo forcée par le crochet QA ; le sol relit alors cette météo sur tout son historique."};
let browser, page;
const q = (body, arg) => page.evaluate(([source, value]) => new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, value), [body.toString(), arg]);
try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text()); });
  await page.goto(origin);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.() && window.__islesV1.saison, null, {timeout: 120000});
  await page.waitForTimeout(2000);
  // A soft tile near a site of the archipelago, so that the mud and the snow can show under the hunter.
  const sites = (await q(q => q.archipelago().sites)) ?? [];
  let spot = null;
  for (const site of sites.slice(0, 40)) {
    for (let r = 0; r < 60 && !spot; r += 6) for (const [dx, dz] of [[r, 0], [0, r], [-r, 0], [0, -r]]) {
      const tile = await q((q, p) => q.mapTileAt(p.x, p.z), {x: site.x + dx, z: site.z + dz});
      if (tile && SOFT.includes(tile.kind)) { spot = {x: site.x + dx, z: site.z + dz, kind: tile.kind, site: site.id}; break; }
    }
    if (spot) break;
  }
  report.spot = spot;
  if (spot) { await q((q, p) => q.travel(p.x, p.z), spot); await page.waitForTimeout(4000); }
  /** The fast travel lands on the nearest way: the hunter is set back on the soft tile before each reading. */
  const onSpot = () => spot ? q((q, p) => { const h = q.mapTileAt(p.x, p.z); q.place(p.x, p.z, h.height); }, spot) : null;
  for (const s of SCENARIOS) {
    await onSpot();
    await q((q, v) => { q.setSaisonSeconds(v.seconds); q.forceWeather(v.weather); }, s);
    await page.waitForTimeout(2500);
    const state = await q(q => { const s = q.saison(); return {id: s.id, label: s.label, seconds: Math.round(s.seconds), sol: s.sol, effet: s.solEffet, weather: q.living().weather?.type}; });
    const dom = await page.evaluate(() => ({hud: document.querySelector("[data-isles-weather]")?.textContent ?? "",
      tint: document.querySelector("[data-isles-saison]")?.getAttribute("style") ?? null, tintSeason: document.querySelector("[data-isles-saison]")?.getAttribute("data-isles-saison") ?? null}));
    await page.screenshot({path: resolve(out, s.name + ".jpg"), type: "jpeg", quality: 55});
    const tile = await q(q => q.mapTileAt(q.actor().x, q.actor().z));
    const entry = {...s, file: s.name + ".jpg", read: state, dom, tileUnderHunter: tile?.kind ?? null,
      seasonOk: state.id === s.season, groundOk: state.effet?.state === s.ground, hudShowsSeason: dom.hud.includes(state.label)};
    report.scenarios.push(entry); console.log(JSON.stringify({name: s.name, season: state.id, ground: state.effet?.state, tile: entry.tileUnderHunter, hud: dom.hud}));
  }
} catch (error) {
  report.failure = String(error?.stack ?? error); console.error(error);
} finally {
  await browser?.close(); server.close();
}
report.missingAssets = [...missing].slice(0, 40);
await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
const failed = report.scenarios.filter(s => !s.seasonOk || !s.groundOk || !s.hudShowsSeason);
console.log(report.failure ? "FAILURE" : failed.length ? "MISMATCH: " + failed.map(s => s.name).join(", ") : "DONE", report.errors.length ? "page errors: " + report.errors.length : "no page error");
if (report.failure || failed.length) process.exitCode = 1;
