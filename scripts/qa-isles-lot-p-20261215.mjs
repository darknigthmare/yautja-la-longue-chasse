#!/usr/bin/env node
/**
 * Story ISLES-LOT-P-FINITIONS — browser recipe of lot P in the production IslesModeV1, bundled in memory with esbuild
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
const out = resolve(root, at < 0 ? "production/qa/evidence/isles-lot-p-20261215" : args[at + 1]);
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-lot-p", logLevel: "silent", external: ["/game/*", "/audio/*"],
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

const report = {story: "ISLES-LOT-P-FINITIONS", startedAt: new Date().toISOString(), steps: [], errors: [],
  note: "SwiftShader (logiciel) : aucune mesure de performance joueur. Seuls les crochets QA existants (window.__islesV1) et les touches/clics du joueur sont utilisés."};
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
const vision = async () => (await layout()).vision;
async function biomaskVision() { for (let i = 0; i < 4; i++) { const v = await vision(); if (v && v !== "normal") return v; await page.keyboard.press("KeyX"); await wait(500); } return vision(); }
async function normalVision() { for (let i = 0; i < 5; i++) { const v = await vision(); if (v === "normal") return v; await page.keyboard.press("KeyX"); await wait(400); } return vision(); }
const sceneNow = () => page.evaluate(() => { const s = document.querySelector("[data-isles-scene]"); return s ? {id: s.getAttribute("data-isles-scene"), text: s.textContent.replace(/\s+/g, " ").slice(0, 300)} : null; });
const placeChip = () => page.evaluate(() => document.querySelector("[data-isles-place]")?.textContent ?? null);
async function leave(start) { if (await q(q => q.inside())) { await q(q => q.doorway()); await wait(1500); } if (await q(q => q.inside())) { await q((q, p) => q.place(p.x + 6, p.z + 6), start); await wait(1000); } }
async function enter(entrance) {
  await q((q, p) => q.travel(p.x, p.z), entrance); await wait(3000); await q(q => q.calm());
  await q((q, p) => q.place(p.x, p.z), entrance); await wait(800);
  const door = await q(q => q.doorway()); await wait(3000);
  return {entrance, door, inside: await q(q => q.inside()), origin: await q(q => q.interiorOrigin()), placeChip: await placeChip()};
}
const vieSummary = v => v && {keys: Object.keys(v), days: cut(v.days), tracks: Array.isArray(v.tracks) ? v.tracks.length : cut(v.tracks), track: cut(v.track),
  animals: Array.isArray(v.animals) ? v.animals.length : null, animalStates: Array.isArray(v.animals) ? Object.entries(v.animals.reduce((m, a) => (m[a.state ?? a.species ?? "?"] = (m[a.state ?? a.species ?? "?"] ?? 0) + 1, m), {})) : null};

try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text()); });
  await page.goto(origin);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.() && window.__islesV1.saison, null, {timeout: 120000});
  report.sceneWait = await page.waitForSelector("[data-isles-scene]", {timeout: 20000}).then(() => "shown").catch(() => "absent after 20 s");
  report.sceneAtStart = await sceneNow();

  // a) The scene dialogue beside the « Fil de chasse » drawer (F5), then the armoury (F4, then a real click on « Armurerie »).
  await step("a1-scene-fil-de-chasse-960", "a", async () => { await page.keyboard.press("F5"); await wait(1500); return {scene: await sceneNow()}; });
  await page.keyboard.press("F5"); await wait(500);
  await step("a2-scene-armurerie-960", "a", async () => {
    await page.keyboard.press("F4"); await wait(1000);
    const toggle = page.locator("[data-isles-armurerie-toggle]");
    if (!(await toggle.count())) return {toggle: false, scene: await sceneNow()};
    let click = "ok"; await toggle.first().click({timeout: 5000}).catch(e => { click = String(e.message).split("\n").slice(0, 3).join(" "); }); await wait(1200);
    return {toggle: true, click, expanded: await toggle.first().getAttribute("aria-expanded"), scene: await sceneNow()};
  });
  if (await page.locator("[data-isles-armurerie-toggle][aria-expanded=true]").count()) { await page.locator("[data-isles-armurerie-toggle]").first().click({timeout: 3000}).catch(() => {}); await wait(400); }
  await page.keyboard.press("F4"); await wait(400);
  await page.setViewportSize({width: 1280, height: 720}); await wait(1200);
  await step("a3-scene-fil-de-chasse-1280", "a", async () => { await page.keyboard.press("F5"); await wait(1500); return {scene: await sceneNow()}; });
  await page.keyboard.press("F5"); await wait(400);
  await page.setViewportSize({width: 960, height: 540}); await wait(800);
  // The scene is left to run out (or skipped with « / ») so that it does not cover the following captures.
  for (let i = 0; i < 6 && (await sceneNow()); i++) { await page.keyboard.press("Slash"); await wait(700); }
  report.sceneAfterSkip = await sceneNow();

  await q(q => q.setHour(11));
  const start = await q(q => ({x: q.actor().x, z: q.actor().z}));
  const sites = (await q(q => q.archipelago().sites)) ?? [];
  const entrances = (await q(q => q.entrances())) ?? [];
  report.entranceKinds = [...new Set(entrances.map(e => e.kind))];

  // b) The place banner: « intérieur » in the Hollowpine high school, « souterrain » in a cave.
  const lycee = entrances.find(e => e.place === "interieur-lycee-hollowpine");
  await step("b1-bandeau-interieur-lycee-hollowpine", "b", async () => lycee ? enter(lycee) : {lycee: null, places: entrances.map(e => e.place).slice(0, 40)});
  await leave(start);
  const cave = near(entrances.filter(e => /grotte|cave/i.test(e.kind + " " + e.place + " " + e.label)), start)[0];
  await step("b2-bandeau-souterrain-grotte", "b", async () => cave ? enter(cave) : {cave: null});
  await leave(start);

  // c) Civil reactions in a town in daylight (Maple Hollow) after qaReveal().
  const town = sites.find(s => /Maple Hollow/i.test(s.label)) ?? null;
  await step("c1-reactions-civiles-maple-hollow", "c", async () => {
    if (!town) return {town: null};
    await q((q, p) => q.travel(p.x, p.z), town); await q(q => q.calm()); await q(q => q.setHour(11)); await wait(4000);
    const states = list => list && Object.entries(list.reduce((m, p) => (m[p.state] = (m[p.state] ?? 0) + 1, m), {}));
    const before = await q(q => q.people().filter(p => !p.dead).map(p => ({type: p.type, state: p.state})));
    const reveal = await q(q => q.qaReveal());
    const samples = [];
    for (let i = 0; i < 5; i++) { await wait(1000); samples.push(states(await q(q => q.people().filter(p => !p.dead).map(p => ({state: p.state}))))); }
    const people = await q(q => { const a = q.actor(); return q.people().filter(p => !p.dead).map(p => ({type: p.type, state: p.state, armed: p.armed, seeing: p.seeing, minor: p.minor,
      distance: Math.round(Math.hypot(p.x - a.x, p.z - a.z))})); });
    return {actor: await q(q => ({x: q.actor().x, z: q.actor().z, cloaked: q.actor().cloaked})), town: {label: town.label, x: town.x, z: town.z}, hour: await q(q => q.hour?.() ?? null), before: states(before), reveal, samples, after: states(people), count: people?.length,
      alert: await q(q => q.alert()), people: people?.slice(0, 20)};
  });

  // d) The notch of a stand: perches(), the hunter placed on the first one, Bio-mask then normal sight.
  const perches = (await q(q => q.perches())) ?? [];
  report.perches = cut(Array.isArray(perches) ? perches.slice(0, 8) : perches);
  const first = Array.isArray(perches) ? perches[0] : null;
  await step("d1-entaille-affut-biomask", "d", async () => {
    if (!first) return {perch: null};
    await q((q, p) => q.travel(p.x, p.z), first); await wait(2500); await q((q, p) => q.place(p.x + 2, p.z + 2), first); await q(q => q.calm()); await wait(2000);
    return {perch: first, actor: await q(q => ({x: q.actor().x, z: q.actor().z})), vision: await biomaskVision(), near: cut(await q(q => q.perches(30)))};
  });
  await step("d2-entaille-affut-vision-normale", "d", async () => ({perch: first, vision: await normalVision()}));

  // e) The ecosystem: vie() before and after qaAdvanceEcoDays(3) (measures only).
  const before = await q(q => q.vie());
  const advance = await q(q => q.qaAdvanceEcoDays(3)); await wait(5000);
  const after = await q(q => q.vie());
  report.eco = {before: vieSummary(before), advance, after: vieSummary(after)};
  console.log("eco", JSON.stringify(report.eco).slice(0, 800));
} catch (error) {
  report.failure = String(error?.stack ?? error); console.error(error);
} finally {
  await browser?.close(); server.close();
}
report.missingAssets = [...missing].slice(0, 40);
await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(report.failure ? "FAILURE" : "DONE", report.errors.length ? "page errors: " + report.errors.length : "no page error");
if (report.failure) process.exitCode = 1;
