#!/usr/bin/env node
/**
 * Story ISLES-LOT-Q — browser recipe of lot Q (fixes of the lot P recipe) on the same in-memory harness as
 * scripts/qa-isles-lot-p-20261215.mjs, whose header follows. Lot Q checks: a generated inside (LD4, islesInterieursGenresDuMondeV1)
 * entered by its door, banner « intérieur »; scene dialogue and subtitle clear of the context cards at 960x540 and 1280x720;
 * the clan drawer hidden under the open armoury; world markers whole in the screen; no affût on a road or building tile around
 * Maple Hollow; JS heap and world creation time (SwiftShader, indicative only).
 * Lot P header: Story ISLES-LOT-P-FINITIONS — browser recipe of lot P in the production IslesModeV1, bundled in memory with esbuild
 * (fixture tests/browser/isles-hud-aaa.fixture.tsx) and driven in headless Chromium, as scripts/qa-isles-recette-lots-20261215.mjs does.
 * Checks: the scene dialogue (I-SC-01) beside the « Fil de chasse » drawer (F5) and the armoury (F4 then « Armurerie »), at 960x540
 * and 1280x720; the place banner « intérieur » (Hollowpine high school) and « souterrain » (a cave); the civil reactions after
 * qaReveal(); the notch of a stand (perches()) in Bio-mask and normal sight; vie() before/after qaAdvanceEcoDays(3).
 * /game and /audio are served read-only from ISLES_ASSET_ROOT (default: the main checkout's public/). Nothing is written to disk but the
 * evidence. Usage: node scripts/qa-isles-lot-p-20261215.mjs [--output dir]. SwiftShader: no player performance is measured.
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
const out = resolve(root, at < 0 ? "production/qa/evidence/isles-lot-q-20261215" : args[at + 1]);
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-lot-q", logLevel: "silent", external: ["/game/*", "/audio/*"],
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

const report = {story: "ISLES-LOT-Q", startedAt: new Date().toISOString(), steps: [], errors: [],
  note: "SwiftShader (logiciel) : temps et tas JS indicatifs seulement, pas une mesure de performance joueur. Crochets QA existants (window.__islesV1) et touches/clics du joueur."};
let browser, page;
const q = (body, arg) => page.evaluate(([source, value]) => { try { return new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, value); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), arg]);
const cut = value => { const s = JSON.stringify(value ?? null); return s.length > 4000 ? JSON.parse(JSON.stringify(value, (k, v) => Array.isArray(v) && v.length > 12 ? v.slice(0, 12).concat(["…" + (v.length - 12)]) : v)) : value; };
/** The boxes on screen that matter here (scene dialogue, drawers, armoury, place chip, context cards), their overlaps and clipped text. */
const layout = () => page.evaluate(() => {
  const pick = (name, el) => { if (!el) return null; const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (!r.width || !r.height || cs.visibility === "hidden" || cs.display === "none") return null;
    return {name, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
      clipped: el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1, offscreen: r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight,
      text: (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 300)}; };
  const boxes = [pick("scene", document.querySelector("[data-isles-scene]")), pick("fil", document.querySelector("[data-isles-fil]")),
    pick("armurerie", document.querySelector("[data-isles-armurerie]") ?? (document.querySelector("[data-isles-armurerie-toggle][aria-expanded=true]")?.nextElementSibling ?? null)),
    pick("armurerie-toggle", document.querySelector("[data-isles-armurerie-toggle]")), pick("place", document.querySelector("[data-isles-place]")),
    ...[...document.querySelectorAll("[data-isles-hud-context-stack] > *")].map((el, i) => pick("context-" + i + ":" + [...el.attributes].map(a => a.name).find(n => n.startsWith("data-isles-")), el))].filter(Boolean);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j];
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 0 && oy > 0 && !(a.name === "armurerie" && b.name === "armurerie-toggle")) overlaps.push({a: a.name, b: b.name, px: ox * oy}); }
  return {viewport: innerWidth + "x" + innerHeight, vision: document.querySelector("[data-isles-vision]")?.getAttribute("data-isles-vision") ?? null, boxes, overlaps};
});
async function step(name, part, fn) {
  const entry = {name, part};
  try { entry.read = cut(await fn()); } catch (error) { entry.error = String(error?.message ?? error).slice(0, 400); }
  try { entry.layout = await layout(); await page.screenshot({path: resolve(out, name + ".png"), type: "png"}); entry.file = name + ".png"; await shrink(resolve(out, name + ".png")); entry.bytes = (await stat(resolve(out, name + ".png"))).size; }
  catch (error) { entry.shotError = String(error).slice(0, 200); }
  report.steps.push(entry); console.log(name, JSON.stringify(entry).slice(0, 900));
}
/** Keeps a PNG under 400 KB (palette quantisation with sharp when present; the size is kept). */
async function shrink(file) {
  if ((await stat(file)).size <= 400 * 1024) return;
  try { const sharp = (await import("sharp")).default; const buf = await sharp(file).png({palette: true, quality: 85, compressionLevel: 9}).toBuffer(); await writeFile(file, buf); } catch {}
}
const wait = ms => page.waitForTimeout(ms);
const near = (list, p) => list.slice().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
const sceneNow = () => page.evaluate(() => { const s = document.querySelector("[data-isles-scene]"); return s ? {id: s.getAttribute("data-isles-scene"), text: s.textContent.replace(/\s+/g, " ").slice(0, 300)} : null; });
const placeChip = () => page.evaluate(() => document.querySelector("[data-isles-place]")?.textContent ?? null);
async function leave(start) { if (await q(q => q.inside())) { await q(q => q.doorway()); await wait(1500); } if (await q(q => q.inside())) { await q((q, p) => q.place(p.x + 6, p.z + 6), start); await wait(1000); } }
async function enter(entrance) {
  await q((q, p) => q.travel(p.x, p.z), entrance); await wait(3000); await q(q => q.calm());
  await q((q, p) => q.place(p.x, p.z), entrance); await wait(800);
  const door = await q(q => q.doorway()); await wait(3000);
  return {entrance, door, inside: await q(q => q.inside()), origin: await q(q => q.interiorOrigin()), placeChip: await placeChip()};
}

/** Lot Q: the story line (scene, subtitle) against the context cards, the clan drawer under the armoury, the world markers. */
const lotQ = () => page.evaluate(() => {
  const box = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return {x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), shown: !!(r.width && r.height) && cs.display !== "none" && cs.visibility !== "hidden",
      text: (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 160)}; };
  const story = [...document.querySelectorAll("[data-isles-scene],[data-isles-suite-subtitle]")].map(el => ({name: el.hasAttribute("data-isles-scene") ? "scene" : "subtitle", ...box(el)})).filter(b => b.shown);
  const cards = [...document.querySelectorAll("[data-isles-hud-context-stack] > *")].map((el, i) => ({name: "context-" + i, ...box(el)})).filter(b => b.shown);
  const overlaps = [];
  for (const a of story) for (const b of cards) { const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 0 && oy > 0) overlaps.push({a: a.name, b: b.name + " « " + b.text.slice(0, 40) + " »", px: ox * oy}); }
  const bible = document.querySelector("[data-isles-hud-drawer-panel=clan] [data-isles-bible]"), armoury = document.querySelector("[data-isles-armurerie-panel]");
  const layer = document.querySelector("canvas")?.parentElement?.querySelector("div[aria-hidden=true]");
  const labels = [...document.querySelectorAll("div[aria-hidden=true] > span[data-tone]")].filter(s => !s.hidden && s.textContent.trim())
    .map(s => ({text: s.textContent.trim().slice(0, 30), ...box(s)})).filter(b => b.shown).map(({text, x, y, w, h}) => ({text, x, y, w, h, inside: x >= 0 && y >= 0 && x + w <= innerWidth && y + h <= innerHeight}));
  return {viewport: innerWidth + "x" + innerHeight, story, cards, overlaps, clan: bible ? box(bible) : null, armoury: armoury ? box(armoury) : null, labels, layerFound: !!layer};
});
const memory = () => page.evaluate(() => performance.memory ? {usedMB: Math.round(performance.memory.usedJSHeapSize / 1048576), totalMB: Math.round(performance.memory.totalJSHeapSize / 1048576)} : null);
async function cdpHeap() { try { const s = await page.context().newCDPSession(page); const r = await s.send("Runtime.getHeapUsage"); await s.detach(); return {usedMB: Math.round(r.usedSize / 1048576), totalMB: Math.round(r.totalSize / 1048576)}; } catch (e) { return {error: String(e).slice(0, 120)}; } }
const allLabels = [];
const sampleLabels = async where => { const l = (await lotQ()).labels; for (const label of l) allLabels.push({where, ...label}); return l.length; };

try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-precise-memory-info"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text()); });
  await page.goto(origin);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  const t0 = Date.now();
  await page.waitForFunction(() => window.__islesV1?.living?.() && window.__islesV1.saison, null, {timeout: 120000});
  report.perf = {worldReadyMs: Date.now() - t0, heapAtReady: await memory(), cdpHeapAtReady: await cdpHeap(), timing: await q(q => q.timing())};

  // 2) Scene dialogue and subtitle against the « En cours » context cards, 960x540 then 1280x720 (scene of the start).
  await page.waitForSelector("[data-isles-scene],[data-isles-suite-subtitle]", {timeout: 20000}).catch(() => {});
  await step("q2a-dialogue-contexte-960", "2", async () => lotQ());
  await page.setViewportSize({width: 1280, height: 720}); await wait(900);
  await step("q2b-dialogue-contexte-1280", "2", async () => lotQ());
  await page.setViewportSize({width: 960, height: 540}); await wait(800);
  report.storySamples = [];
  for (let i = 0; i < 6; i++) { const l = await lotQ(); report.storySamples.push({t: i, viewport: l.viewport, story: l.story.map(s => s.name + "@" + s.x + "," + s.y + " " + s.w + "x" + s.h), cards: l.cards.map(c => c.x + "," + c.y + " " + c.w + "x" + c.h + " " + c.text.slice(0, 30)), overlaps: l.overlaps}); await wait(1500); }

  // 3) The armoury over the clan drawer (F4, then a real click on « Armurerie »).
  await step("q3a-tiroir-clan-ouvert", "3", async () => { await page.keyboard.press("F4"); await wait(1000); return lotQ(); });
  await step("q3b-armurerie-ouverte-clan-masque", "3", async () => {
    const toggle = page.locator("[data-isles-armurerie-toggle]");
    if (!(await toggle.count())) return {toggle: false, ...(await lotQ())};
    let click = "ok"; await toggle.first().click({timeout: 5000}).catch(e => { click = String(e.message).split("\n")[0]; }); await wait(1200);
    return {toggle: true, click, expanded: await toggle.first().getAttribute("aria-expanded"), ...(await lotQ())};
  });
  if (await page.locator("[data-isles-armurerie-panel]").count()) { await page.locator("[data-isles-armurerie-toggle]").first().click({timeout: 3000}).catch(() => {}); await wait(600); }
  report.clanAfterArmouryClosed = (await lotQ()).clan;
  await page.keyboard.press("F4"); await wait(400);
  for (let i = 0; i < 6 && (await sceneNow()); i++) { await page.keyboard.press("Slash"); await wait(700); }

  await q(q => q.setHour(11));
  const start = await q(q => ({x: q.actor().x, z: q.actor().z}));
  const sites = (await q(q => q.archipelago().sites)) ?? [];
  const entrances = (await q(q => q.entrances())) ?? [];
  const generated = entrances.filter(e => String(e.place).startsWith("interieur-genere:"));
  report.entrances = {total: entrances.length, generated: generated.length, sample: generated.slice(0, 6)};
  await sampleLabels("depart");

  // 1) A generated inside entered by its door: banner « intérieur », interiorOrigin = genere.
  const tryDoors = near(generated, start).slice(0, 3);
  for (const [i, door] of tryDoors.entries()) {
    let res = null;
    await step("q1-interieur-genere-" + (i + 1), "1", async () => { res = await enter(door); return {...res, origin: res.origin, heap: await memory()}; });
    await leave(start);
    if (res?.inside) break;
  }

  // 5) Affûts around Maple Hollow: the tile under each notch (road, rail, building, roof or wall is a defect).
  const town = sites.find(s => /Maple Hollow/i.test(s.label)) ?? null;
  await step("q5-affuts-maple-hollow", "5", async () => {
    if (!town) return {town: null};
    await q((q, p) => q.travel(p.x, p.z), town); await q(q => q.calm()); await wait(4000);
    await sampleLabels("maple-hollow");
    // 2 again, with the « En cours : battue » and « Cordon d'ARGOS » cards of Maple Hollow up, at both sizes.
    report.mapleStory = {"960": await lotQ()}; await page.screenshot({path: resolve(out, "q2c-dialogue-en-cours-960.png")}); await shrink(resolve(out, "q2c-dialogue-en-cours-960.png"));
    await page.setViewportSize({width: 1280, height: 720}); await wait(900);
    report.mapleStory["1280"] = await lotQ(); await page.screenshot({path: resolve(out, "q2d-dialogue-en-cours-1280.png")}); await shrink(resolve(out, "q2d-dialogue-en-cours-1280.png"));
    await page.setViewportSize({width: 960, height: 540}); await wait(600);
    const list = (await q(q => q.perches(1500))) ?? [];
    const checked = [];
    for (const perch of list.filter(p => p.kind === "affut" || /chasse/.test(p.id)).slice(0, 12)) {
      const tiles = [];
      for (const n of perch.entailles) tiles.push((await q((q, p) => q.ground(p.x, p.z), n))?.kind ?? null);
      checked.push({id: perch.id, x: Math.round(perch.x), z: Math.round(perch.z), distanceToHunter: perch.distance, distanceToTown: Math.round(Math.hypot(perch.x - town.x, perch.z - town.z)), tiles});
    }
    const bad = checked.filter(c => c.tiles.some(t => ["road", "rail", "building", "roof", "wall"].includes(t)));
    return {town: {label: town.label, x: town.x, z: town.z}, perchesNear: list.length, kinds: [...new Set(list.map(p => p.kind))], chasse23: checked.find(c => c.id.includes("chasse-2.3")) ?? null, checked, bad};
  });

  // 4) World markers: every sampled label whole inside the viewport, the leftmost noted; a few camera turns to push one to the edge.
  for (const [i, key] of ["KeyA", "KeyA", "KeyD", "KeyD", "KeyD", "KeyD", "KeyW", "KeyS"].entries()) { await page.keyboard.down(key); await wait(700); await page.keyboard.up(key); await wait(400); await sampleLabels("pas-" + i + "-" + key); }
  await step("q4-marqueurs-bord-ecran", "4", async () => { await sampleLabels("capture"); const l = (await lotQ()).labels; return {labels: l}; });
  report.labels = {sampled: allLabels.length, outside: allLabels.filter(l => !l.inside), leftmost: allLabels.slice().sort((a, b) => a.x - b.x).slice(0, 5)};

  report.perf.heapAtEnd = await memory(); report.perf.cdpHeapAtEnd = await cdpHeap();
} catch (error) {
  report.failure = String(error?.stack ?? error); console.error(error);
} finally {
  await browser?.close(); server.close();
}
report.missingAssets = [...missing].slice(0, 40);
await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(report.failure ? "FAILURE" : "DONE", report.errors.length ? "page errors: " + report.errors.length : "no page error");
if (report.failure) process.exitCode = 1;
