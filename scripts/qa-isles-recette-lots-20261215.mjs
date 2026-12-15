#!/usr/bin/env node
/**
 * Story ISLES-RECETTE-LOTS-20261215 — browser recipe of the merged lots A, F, H, K, L, M, N and the rumours in the production
 * IslesModeV1 (archipelago), bundled with esbuild (fixture tests/browser/isles-hud-aaa.fixture.tsx) and driven in Chromium,
 * as scripts/qa-isles-lot-d-20261215.mjs does. Only the existing QA hooks (window.__islesV1) and the player's keys are used.
 * /game and /audio are served read-only from ISLES_ASSET_ROOT (default: the main checkout's public/, this worktree being partial).
 * Usage: node scripts/qa-isles-recette-lots-20261215.mjs [--output dir]. SwiftShader: no player performance is measured.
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
const out = resolve(root, at < 0 ? "production/qa/evidence/isles-recette-lots-20261215" : args[at + 1]);
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-recette-lots", logLevel: "silent", external: ["/game/*", "/audio/*"],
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

const report = {story: "ISLES-RECETTE-LOTS-20261215", startedAt: new Date().toISOString(), viewport: "960x540@1", steps: [], errors: [],
  note: "SwiftShader (logiciel) : aucune mesure de performance joueur. Seuls les crochets QA existants (window.__islesV1) et les touches du joueur sont utilisés."};
let browser, page;
const q = (body, arg) => page.evaluate(([source, value]) => { try { return new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, value); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), arg]);
const cut = value => { const s = JSON.stringify(value ?? null); return s.length > 3000 ? JSON.parse(JSON.stringify(value, (k, v) => Array.isArray(v) && v.length > 12 ? v.slice(0, 12).concat(["…" + (v.length - 12)]) : v)) : value; };
const dom = () => page.evaluate(() => ({vision: document.querySelector("[data-isles-vision]")?.getAttribute("data-isles-vision"),
  souterrain: document.querySelector("[data-isles-souterrain]")?.textContent ?? null, fil: document.querySelector("[data-isles-fil]")?.textContent?.slice(0, 600) ?? null,
  armurerie: document.querySelector("[data-isles-armurerie-toggle]") ? (document.querySelector("[aria-label*='rmurerie'], [data-isles-armurerie]")?.textContent?.slice(0, 600) ?? "toggle-only") : null,
  notice: [...document.querySelectorAll("[data-isles-notice], [role=status]")].map(n => n.textContent).join(" | ").slice(0, 400)}));
async function step(name, lot, fn) {
  const entry = {name, lot};
  try { entry.read = cut(await fn()); } catch (error) { entry.error = String(error?.message ?? error).slice(0, 400); }
  try { entry.dom = await dom(); entry.log = cut(await q(q => q.living()?.log)); await page.screenshot({path: resolve(out, name + ".png"), type: "png"}); entry.file = name + ".png"; await shrink(resolve(out, name + ".png")); }
  catch (error) { entry.shotError = String(error).slice(0, 200); }
  report.steps.push(entry); console.log(name, JSON.stringify(entry).slice(0, 700));
}
/** Keeps a PNG under 400 KB (palette quantisation with sharp when present; the size stays 960x540). */
async function shrink(file) {
  if ((await stat(file)).size <= 400 * 1024) return;
  try { const sharp = (await import("sharp")).default; const buf = await sharp(file).png({palette: true, quality: 90, compressionLevel: 9}).toBuffer(); await writeFile(file, buf); } catch {}
}
const wait = ms => page.waitForTimeout(ms);
const near = (list, p) => list.slice().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
async function biomaskVision() {
  for (let i = 0; i < 4; i++) { const v = (await dom()).vision; if (v && v !== "normal") return v; await page.keyboard.press("KeyX"); await wait(500); }
  return (await dom()).vision;
}
async function normalVision() { for (let i = 0; i < 5; i++) { if ((await dom()).vision === "normal") return; await page.keyboard.press("KeyX"); await wait(400); } }

try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text()); });
  await page.goto(origin);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.() && window.__islesV1.saison, null, {timeout: 120000});
  await wait(3000);
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  await q(q => q.setHour(11));
  const sites = (await q(q => q.archipelago().sites)) ?? [];
  report.siteKinds = [...new Set(sites.map(s => s.kind ?? s.type ?? "?"))];
  const entrances = (await q(q => q.entrances())) ?? [];
  report.entranceKinds = [...new Set(entrances.map(e => e.kind))];
  report.souterrainsAtStart = cut(await q(q => q.souterrains()));
  const start = await q(q => ({x: q.actor().x, z: q.actor().z}));

  const town = sites.find(s => /Maple Hollow/i.test(s.label)) ?? sites.find(s => /town|village/.test(s.stamp) && s.island !== "Grayhaven" && !/abandonn/i.test(s.label)) ?? near(sites, start)[0];
  report.townChosen = town;
  // N — the drawer « Fil de chasse » (F5).
  await step("01-lot-n-fil-de-chasse", "N", async () => { await page.keyboard.press("F5"); await wait(1500); return (await dom()).fil; });
  await page.keyboard.press("F5"); await wait(400);

  // L — the armoury panel (button « Armurerie », shown when the profile and the Bible suite are there).
  await step("02-lot-l-armurerie", "L", async () => {
    const toggle = page.locator("[data-isles-armurerie-toggle]");
    if (!(await toggle.count())) return {toggle: false};
    await toggle.first().dispatchEvent("click"); await wait(1200);
    return {toggle: true, panel: await page.evaluate(() => document.querySelector("[data-isles-armurerie-toggle]")?.nextElementSibling?.textContent?.slice(0, 800) ?? null)};
  });
  if (await page.locator("[data-isles-armurerie-toggle][aria-expanded=true]").count()) { await page.locator("[data-isles-armurerie-toggle]").first().dispatchEvent("click"); await wait(400); }
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});

  // K — the companions called by function (supportCommand: convoquer), then the support panel (Q).
  await step("03-lot-k-chien-pister", "K", async () => {
    await q(q => q.supportCommand({type: "convoquer", fonction: "pister"})); await wait(2500);
    return {support: (await q(q => { const s = q.support(); return {message: s?.message}; })), hud: await q(q => q.hud?.()?.world?.support ?? null)};
  });
  await step("04-lot-k-clan-couvrir", "K", async () => {
    await q(q => q.supportCommand({type: "convoquer", fonction: "couvrir"})); await wait(2500);
    await page.keyboard.press("KeyQ"); await wait(1200);
    const panel = await page.evaluate(() => [...document.querySelectorAll("section,aside,div")].find(n => /chien|clan|compagnon/i.test(n.getAttribute("aria-label") ?? ""))?.textContent?.slice(0, 800) ?? null);
    return {support: await q(q => q.support()?.message), panel, subjects: (await q(q => q.subjects().filter(s => /compagnon/.test(s.id)))) };
  });
  await page.keyboard.press("KeyQ"); await wait(300);

  // A — interiors: the nearest building entrance (G via the doorway hook), then the generated interior.
  const building = near(entrances.filter(e => !/grotte|cave|tunnel|metro|lava|lave|mine|egout|sewer|souterrain/i.test(e.kind + " " + e.place)), start)[0];
  await step("05-lot-a-interieur-fait-main-chutes", "A", async () => {
    if (!building) return {building: null};
    await q((q, p) => q.travel(p.x, p.z), building); await wait(3500);
    await q((q, p) => q.place(p.x, p.z), building); await wait(800);
    const door = await q(q => q.doorway()); await wait(2500);
    return {building, door, inside: await q(q => q.inside())};
  });
  await q(q => q.doorway()); await wait(1500);
  if (await q(q => q.inside())) { await q((q, p) => q.place(p.x + 6, p.z + 6), start); await wait(1000); }

  await step("05b-lot-a-interieur-genere-bourg", "A", async () => {
    await q((q, p) => q.travel(p.x, p.z), town); await wait(3500); await q(q => q.calm());
    const facades = (await q(q => q.facades())) ?? [];
    const here = await q(q => ({x: q.actor().x, z: q.actor().z}));
    const tried = [];
    for (const f of near(facades, here).slice(0, 8)) {
      for (const [dx, dz] of [[0, 0], [Math.sin(f.yaw) * 3, Math.cos(f.yaw) * 3], [-Math.sin(f.yaw) * 3, -Math.cos(f.yaw) * 3]]) {
        await q((q, p) => q.place(p.x, p.z), {x: f.x + dx, z: f.z + dz}); await wait(300);
        const door = await q(q => q.doorway()); await wait(1200);
        const inside = await q(q => q.inside());
        tried.push({id: f.id, door, inside: !!inside});
        if (inside) { await wait(2000); return {facade: f, inside, tried}; }
      }
    }
    return {facades: facades.length, tried};
  });
  if (await q(q => q.inside())) { await q(q => q.doorway()); await wait(1500); }
  if (await q(q => q.inside())) { await q((q, p) => q.place(p.x + 6, p.z + 6), start); await wait(1000); }

  // A — the notches of the stands and the contextual cues: the same spot in normal sight, then through the Bio-mask.
  const hunting = sites.find(s => /hunt|chasse|affut|forest|foret|bois/i.test((s.kind ?? "") + " " + s.id)) ?? sites[Math.min(3, sites.length - 1)];
  await step("06-lot-a-affut-vision-normale", "A", async () => {
    await q((q, p) => q.travel(p.x, p.z), hunting); await wait(3500); await normalVision();
    return {site: hunting, vision: (await dom()).vision};
  });
  await step("07-lot-a-affut-vision-biomask", "A", async () => ({site: hunting, vision: await biomaskVision()}));

  // M — a way in of an underground network V2 (Bio-mask mark), then below ground (HUD « Sous terre »).
  const under = near(entrances.filter(e => /grotte|cave|tunnel|metro|lava|lave|mine|egout|sewer|souterrain|under/i.test(e.kind + " " + e.place)), start)[0];
  await step("08-lot-m-acces-souterrain", "M", async () => {
    if (!under) return {under: null};
    await q((q, p) => q.travel(p.x, p.z), under); await wait(3500); await q((q, p) => q.place(p.x, p.z), under); await wait(800);
    await biomaskVision();
    return {under, souterrains: await q(q => q.souterrains())};
  });
  await step("09-lot-m-sous-terre", "M", async () => {
    const door = await q(q => q.doorway()); await wait(3500);
    return {door, inside: await q(q => q.inside()), souterrains: await q(q => q.souterrains())};
  });
  await q(q => q.doorway()); await wait(1500); await normalVision();

  // H — the ecosystem around the hunter (vie(): days of the populations, the animals near and their prey).
  await step("10-lot-h-ecosysteme", "H", async () => {
    await q((q, p) => q.travel(p.x, p.z), hunting); await wait(6000);
    const vie = await q(q => q.vie());
    const fauna = await q(q => q.fauna().map(a => ({id: a.id, species: a.species, state: a.state})).slice(0, 30));
    return {vie: vie && {keys: Object.keys(vie), pop: vie.pop ?? vie.days ?? null, animals: (vie.animals ?? []).slice(0, 10)}, fauna};
  });

  // F + rumours — a town in daylight: the people near, their states (flee, call, film, freeze) and the alert, the scan lines.
  await step("11-lot-f-civils-bourg", "F", async () => {
    await q((q, p) => q.travel(p.x, p.z), town); await q(q => q.calm()); await q(q => q.setHour(11)); await wait(6000);
    const people = await q(q => q.people().filter(p => !p.dead).map(p => ({type: p.type, state: p.state, armed: p.armed, seeing: p.seeing, minor: p.minor})));
    return {town, alert: await q(q => q.alert()), states: people && Object.entries(people.reduce((m, p) => (m[p.state] = (m[p.state] ?? 0) + 1, m), {})), count: people?.length};
  });
  await step("12-lot-f-rumeurs-reactions", "F+R", async () => {
    // The hunter is shown (unchanged if already visible) and waits in the street; the reactions are read every second.
    const seen = {};
    for (let i = 0; i < 20; i++) {
      await wait(1000);
      const people = await q(q => q.people().filter(p => !p.dead).map(p => ({type: p.type, state: p.state})));
      for (const p of people ?? []) seen[p.state] = (seen[p.state] ?? 0) + 1;
    }
    const lines = await q(q => { for (const k of ["vie", "residents", "world"]) { const v = q[k]?.(); if (v?.lines) return v.lines; } return null; });
    return {seenStates: seen, lines, alert: await q(q => q.alert()), types: [...new Set(((await q(q => q.people())) ?? []).map(p => p.type))]};
  });
} catch (error) {
  report.failure = String(error?.stack ?? error); console.error(error);
} finally {
  await browser?.close(); server.close();
}
report.missingAssets = [...missing].slice(0, 40);
await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(report.failure ? "FAILURE" : "DONE", report.errors.length ? "page errors: " + report.errors.length : "no page error");
if (report.failure) process.exitCode = 1;
