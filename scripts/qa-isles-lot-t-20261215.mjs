#!/usr/bin/env node
/**
 * Story ISLES-LOT-T — browser recipe of the legendaries of the fourteen islands and of the visual pass (grounds, facades, shores,
 * paths), in the production IslesModeV1 (archipelago) bundled with esbuild (tests/browser/isles-hud-aaa.fixture.tsx) and driven in
 * Chromium, as scripts/qa-isles-recette-lots-20261215.mjs does. Only the QA hooks (window.__islesV1) and the player's keys.
 * `--phase avant` captures the islands and measures the frame before the visual pass; `--phase apres` the same after it, then
 * the legendaries (forced near the hunter by the hook `forceLegendary`, the conduct of lot C and the routine of lot T running).
 * Measures: frame interval (requestAnimationFrame, SwiftShader: relative only, not player performance), draw calls, triangles,
 * instances, resources of the renderer, JS heap. /game is served read-only from ISLES_ASSET_ROOT (default: the main checkout).
 * Usage: node scripts/qa-isles-lot-t-20261215.mjs --phase avant|apres [--output dir] [--port n]
 */
import {createServer} from "node:http";
import {readFile, mkdir, writeFile, stat} from "node:fs/promises";
import {existsSync} from "node:fs";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), arg = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args[i + 1]; };
const phase = arg("--phase", "apres");
const out = resolve(root, arg("--output", "production/qa/evidence/isles-lot-t-20261215"));
const port = Number(arg("--port", String(41000 + Math.floor(Math.random() * 8000))));
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-lot-t", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".svg": "image/svg+xml", ".ktx2": "image/ktx2"};
const server = createServer(async (req, res) => {
  const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const file = resolve(assets, "." + url);
    try { if (!(await stat(file)).isFile()) throw new Error("dir"); res.writeHead(200, {"content-type": types[extname(file)] ?? "application/octet-stream"}); res.end(await readFile(file)); }
    catch { res.writeHead(404); res.end(); }
    return;
  }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"});
    res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000;color:#eee;font-family:system-ui}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(done => server.listen(port, "127.0.0.1", done));
const origin = `http://127.0.0.1:${port}`;

/** The places looked at on each island: a zone of the archipelago (its site), the hour, and what the pass is about there. */
const PLACES = [
  {zone: "1N.4", hour: 11, what: "Grayhaven, Ashgrove : façades et toits de ville morte, chaussée"},
  {zone: "1S.1", hour: 11, what: "Redmesa, canyons : sol de désert, transitions roche et sable"},
  {zone: "2.1", hour: 11, what: "Hollowpine, forêt de pins : sous-bois, sentiers"},
  {zone: "4.1", hour: 11, what: "Calder, Downtown : façades et toits, rues"},
  {zone: "6.4", hour: 11, what: "Eastbank, Gull Pier : rivage, eau, front de mer"},
  {zone: "9.3", hour: 11, what: "Verdant, le fleuve : berges, eau, jungle"},
  {zone: "12.1", hour: 11, what: "Saltmarsh, bayous : vase, roseaux, eau"},
  {zone: "13.1", hour: 11, what: "Frost Isle, Northwick : neige, toits"},
  {zone: "14.1", hour: 18, what: "Tallgrass, savane au crépuscule : herbe sèche, lumière"},
  {zone: "4.11", hour: 11, what: "Calder, Richou : maisons, toits en pente, rues résidentielles"},
  {zone: "2.4", hour: 11, what: "Hollowpine, Maple Hollow : bourg, façades, toits, chemins"},
  {zone: "11.1", hour: 11, what: "Solana, Porto Solana : port, façades, quais"},
];
const only = arg("--only", "") ? new Set(arg("--only", "").split(",")) : null;
/** Legendaries forced in the recipe: four of lot C made to live by lot T, and the human legendary of Calder. */
const LEGENDS = [
  {id: "bouc-de-basalte", zone: "3.1", hour: 11}, {id: "molosse-de-l-abattoir", zone: "5.3", hour: 23}, {id: "dent-de-corail", zone: "8.2", hour: 12},
  {id: "cendre", zone: "1N.4", hour: 13}, {id: "seize-cors", zone: "7.1", hour: 7}, {id: "boucher-de-calder", zone: "4.10", hour: 23},
];

const report = {story: "ISLES-LOT-T", phase, startedAt: new Date().toISOString(), viewport: "960x540@1", places: [], legendaries: [], errors: [],
  note: "SwiftShader (rendu logiciel) : intervalles d’image relatifs entre avant et après, pas une performance joueur. Seuls les crochets QA (window.__islesV1) sont utilisés."};
let browser, page;
const q = (body, value) => page.evaluate(([source, v]) => { try { return new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
async function shrink(file) {
  if ((await stat(file)).size <= 400 * 1024) return;
  try { const sharp = (await import("sharp")).default; await writeFile(file, await sharp(file).png({palette: true, quality: 90, compressionLevel: 9}).toBuffer()); } catch { /* sharp absent */ }
}
/** Frame intervals over `ms` (rAF), the scene numbers and the heap. */
async function measure(ms = 3000) {
  const frames = await page.evaluate(duration => new Promise(done => { const list = []; let last = performance.now(); const start = last;
    const tick = now => { list.push(now - last); last = now; if (now - start < duration) requestAnimationFrame(tick); else done(list); }; requestAnimationFrame(tick); }), ms);
  const sorted = frames.slice(1).sort((a, b) => a - b), mean = sorted.reduce((s, v) => s + v, 0) / Math.max(1, sorted.length);
  const stats = await q(q => { const s = q.stats(); return {drawCalls: s.drawCalls, renderTriangles: s.renderTriangles, terrainTriangles: s.terrainTriangles, instances: s.instances, zones: s.zones, resources: s.resources}; });
  const heap = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
  return {frames: sorted.length, meanMs: Math.round(mean * 10) / 10, p95Ms: Math.round((sorted[Math.floor(sorted.length * 0.95)] ?? 0) * 10) / 10, heapMB: heap, ...stats};
}
async function goTo(site) {
  await q((q, p) => q.travel(p.x, p.z), site); await wait(3000);
  await q((q, p) => q.place(p.x, p.z), site); await q(q => q.calm?.()); await wait(4500);
}

try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-precise-memory-info"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text().slice(0, 300)); });
  await page.goto(origin);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.(), null, {timeout: 120000});
  await wait(3000);
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  await q(q => q.forceWeather("clair"));
  const sites = (await q(q => q.archipelago().sites.map(s => ({id: s.id, label: s.label, x: s.x, z: s.z})))) ?? [];
  for (const place of PLACES.filter(item => !only || only.has(item.zone))) {
    const site = sites.find(s => s.id === place.zone);
    const entry = {...place, site: site?.label ?? null};
    if (!site) { entry.error = "zone absente"; report.places.push(entry); continue; }
    try {
      await q((q, h) => q.setHour(h), place.hour);
      await goTo(site);
      entry.measure = await measure();
      const file = `${phase}-${place.zone.replace(/\./g, "-")}.png`;
      await page.screenshot({path: resolve(out, file), type: "png"}); await shrink(resolve(out, file)); entry.file = file;
    } catch (error) { entry.error = String(error?.message ?? error).slice(0, 300); }
    report.places.push(entry); console.log(phase, place.zone, JSON.stringify(entry.measure ?? entry.error));
  }
  if (phase === "apres" && !only) for (const legend of LEGENDS) {
    const site = sites.find(s => s.id === legend.zone), entry = {...legend};
    try {
      await q((q, h) => q.setHour(h), legend.hour);
      await goTo(site);
      entry.forced = await q((q, id) => q.forceLegendary(id, 22), legend.id);
      // The hunter waits, then walks toward it: the conduct of lot C runs, the routine of lot T decides the start.
      await wait(1500);
      entry.before = await q((q, id) => { const m = q.legendMind(); return {phase: m.state[id]?.phase ?? null, start: m.starts[id] ?? null}; }, legend.id);
      if (entry.forced) { await q((q, p) => q.place(p.x + 9, p.z + 9), entry.forced); await wait(2500); }
      entry.after = await q((q, id) => { const m = q.legendMind(); return {phase: m.state[id]?.phase ?? null, memory: m.memory?.[id] ?? null, person: m.persons[id] ?? null}; }, legend.id);
      entry.log = (await q(q => q.living()?.log ?? []))?.slice?.(-8);
      const file = `legendaire-${legend.id}.png`;
      await page.screenshot({path: resolve(out, file), type: "png"}); await shrink(resolve(out, file)); entry.file = file;
    } catch (error) { entry.error = String(error?.message ?? error).slice(0, 300); }
    report.legendaries.push(entry); console.log("légendaire", legend.id, JSON.stringify(entry).slice(0, 600));
  }
} catch (error) {
  report.errors.push("recette : " + String(error?.message ?? error).slice(0, 400));
} finally {
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, `verification-${phase}${only ? "-" + [...only].join("_") : ""}.json`), JSON.stringify(report, null, 2));
  await browser?.close(); server.close();
}
