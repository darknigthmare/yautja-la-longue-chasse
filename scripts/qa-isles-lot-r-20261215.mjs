#!/usr/bin/env node
/**
 * Story ISLES-LOT-R — browser recipe of the missions of each island (app/game/data/islesMissionsIlesV1.json) in the production
 * IslesModeV1 (archipelago), bundled with esbuild (fixture tests/browser/isles-hud-aaa.fixture.tsx) and driven in Chromium as
 * scripts/qa-isles-lot-d-20261215.mjs does. Three missions on three islands: the hunter is brought to the cue of the mission,
 * the Bio-mask is put on (O) with a vision (X), the cue is read with G, then each step is played to the end.
 * Game side QA hooks: travel, place, mapTileAt, forceWeather, setHour, profilePatch, quietCordon, missionCuesAll, missionCues,
 * missionState, missionFound, missionPoint, missionKillPrey, missionKillTarget (the kill of the prey or the target is told).
 * Usage: node scripts/qa-isles-lot-r-20261215.mjs [--output dir]. SwiftShader: no player performance is measured.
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
const out = resolve(root, at < 0 ? "production/qa/evidence/isles-lot-r-20261215" : args[at + 1]);
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-lot-r", logLevel: "silent", external: ["/game/*", "/audio/*"],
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
await new Promise(done => server.listen(41000 + Math.floor(Math.random() * 8000), "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;


const ILES = JSON.parse(await readFile(resolve(root, "app/game/data/islesMissionsIlesV1.json"), "utf8"));
/** Every mission id of the other data (Hale arc, story, siege): marked done so that no older mission starts on landing. */
const { readdir } = await import("node:fs/promises");
const others = new Set();
for (const file of await readdir(resolve(root, "app/game/data"))) if (file.startsWith("isles") && file.endsWith(".json") && file !== "islesMissionsIlesV1.json")
  for (const m of (await readFile(resolve(root, "app/game/data", file), "utf8")).matchAll(/"(I-[A-Z]{2}-\d{2})"/g)) others.add(m[1]);
/** Three missions on three islands, chosen in the game among the islands the cordon of ARGOS leaves open (a closed island shows no cue). */
const WANT = [
  {id: "I-IL-TG-02", weather: "clair"}, {id: "I-IL-HL-01", weather: "brouillard"}, {id: "I-IL-CA-02", weather: "clair"},
  {id: "I-IL-SO-01", weather: "canicule"}, {id: "I-IL-SM-01", weather: "brouillard"}, {id: "I-IL-HP-01", weather: "clair"}, {id: "I-IL-EB-01", weather: "orage"},
  {id: "I-IL-VD-02", weather: "pluie"}, {id: "I-IL-RM-01", weather: "tempete-de-sable"}, {id: "I-IL-GH-01", weather: "cendres"},
];
let PICK = [];
const report = {story: "ISLES-LOT-R", decisions: ["LD7", "LD8", "LD10", "GD7", "GD10"], startedAt: new Date().toISOString(), viewport: "960x540@1", missions: [], errors: [],
  note: "SwiftShader (logiciel) : aucune mesure de performance. Déplacements par les crochets QA travel/place ; mise à mort de la proie et de la cible signalée par les crochets missionKillPrey/missionKillTarget (lame)."};
let browser, page;
const q = (body, arg) => page.evaluate(([source, value]) => new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, value), [body.toString(), arg]);
const text = () => page.evaluate(() => document.body.innerText);
const groundAt = async (x, z) => (await q((q, p) => q.mapTileAt(p.x, p.z), {x, z}))?.height ?? 0;
const goTo = async (x, z) => { await q((q, p) => q.travel(p.x, p.z), {x, z}); await page.waitForTimeout(1500); await q((q, p) => q.place(p.x, p.z, p.y), {x, z, y: await groundAt(x, z)}); await page.waitForTimeout(600); };
/** Bio-mask on (O) then a vision of the mask (X), until the game reports both (LD10). */
const maskOn = async () => {
  for (let i = 0; i < 6; i++) {
    const m = await q(q => q.missionMask());
    if (m.masked) return m;
    await press(m.maskWorn ? "x" : "o"); await page.waitForTimeout(700);
  }
  return q(q => q.missionMask());
};
const press = async key => { await page.keyboard.down(key); await page.waitForTimeout(160); await page.keyboard.up(key); await page.waitForTimeout(250); };
try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text()); });
  await page.goto(origin);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.() && window.__islesV1.missionCuesAll, null, {timeout: 120000});
  await page.waitForTimeout(2000);
  const done = Object.fromEntries([...others].map(id => [id, "done"]));
  await q((q, d) => { q.profilePatch({honor: 999999, reputationPenalty: 0, missions: {...q.profile().missions, ...d}}); q.quietCordon(true); q.setHour(12); q.cordonRefresh(); }, done);
  report.cordon = await q(q => ({stage: q.cordon().stage, closed: q.cordon().closed}));
  // Bio-mask on, then a vision (LD10: the cues show only through a vision of the mask).
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  for (const want of WANT) {
    const island = ILES.list.find(m => m.id === want.id).island;
    if (PICK.length < 3 && !PICK.some(p => p.island === island)) {
      await q((q, w) => q.forceWeather(w), want.weather);
      if ((await q((q, i) => q.missionCuesAll(i), island)).some(c => c.id === want.id)) PICK.push({...want, island});
      else report.closed = [...(report.closed ?? []), want.id];
    }
  }
  report.picked = PICK.map(p => p.id);
  for (const pick of PICK) {
    const def = ILES.list.find(m => m.id === pick.id), entry = {id: def.id, island: def.island, title: def.title, steps: [], shots: []};
    report.missions.push(entry);
    await q((q, w) => q.forceWeather(w), pick.weather);
    const cues = await q((q, i) => q.missionCuesAll(i), def.island);
    const cue = cues.find(c => c.id === def.id);
    entry.cue = cue ?? null;
    if (!cue) { entry.error = "repère introuvable"; continue; }
    await goTo(cue.x + 4, cue.z + 3);
    await page.waitForTimeout(1200);
    const near = await q(q => q.missionCues());
    entry.cueNear = near.map(c => c.id);
    entry.mask = await maskOn();
    entry.hudCue = (await text()).split("\n").find(line => line.includes("Repère Bio-mask")) ?? null;
    const shot1 = def.id + "-1-repere.jpg"; await page.screenshot({path: resolve(out, shot1), type: "jpeg", quality: 60}); entry.shots.push(shot1);
    // A card of the Bible (scene) may hold the screen: it is passed (/) before G, and G is tried again at the cue.
    let state = null;
    entry.attempts = 0;
    for (let tries = 0; tries < 4 && state?.id !== def.id; tries++) {
      entry.attempts++;
      if (tries) { await press("/"); await goTo(cue.x + 4, cue.z + 3); await maskOn(); }
      await press("g"); await page.waitForTimeout(800);
      state = await q(q => q.missionState());
    }
    entry.afterG = {state, log: await q(q => q.living().log.slice(-4)).catch(() => null)};
    entry.started = state?.id === def.id; entry.found = (await q(q => q.missionFound())).includes(def.id);
    const shot2 = def.id + "-2-lancee.jpg"; await page.screenshot({path: resolve(out, shot2), type: "jpeg", quality: 60}); entry.shots.push(shot2);
    entry.hudStart = (await text()).split("\n").find(line => line.includes(def.id)) ?? null;
    for (let guard = 0; guard < 12 && state?.id === def.id; guard++) {
      const step = def.steps[state.step];
      const point = await q(q => q.missionPoint());
      entry.steps.push({step: state.step, kind: step.kind, point});
      if (step.kind === "reach" || step.kind === "clue" || step.kind === "hold" || step.kind === "listen") { if (point) await goTo(point.x + 1, point.z + 1); }
      if (step.kind === "clue") await press("g");
      if (step.kind === "hold") { await page.keyboard.down("g"); await page.waitForTimeout(step.seconds * 1000 + 1500); await page.keyboard.up("g"); }
      if (step.kind === "listen") await page.waitForTimeout(step.seconds * 1000 + 1500);
      if (step.kind === "prey") { await q((q, s) => q.missionKillPrey(s, "blade"), step.species); }
      if (step.kind === "target") {
        const z = await q(q => q.missionPoint());
        const centre = await q((q, id) => q.archipelago().sites.find(s => s.id === id), step.zone);
        await goTo(centre.x + 20, centre.z + 20); await page.waitForTimeout(1500);
        entry.targetSpawned = await q((q, id) => JSON.stringify(q.people?.() ?? null).includes(id), "m:" + def.id + ":" + state.step);
        const shotT = def.id + "-3-cible.jpg"; await page.screenshot({path: resolve(out, shotT), type: "jpeg", quality: 60}); entry.shots.push(shotT);
        void z; await q(q => q.missionKillTarget("blade"));
      }
      if (step.kind === "leave") { const c = await q((q, id) => q.archipelago().sites.find(s => s.id === id), step.zone); await goTo(c.x + step.meters + 40, c.z); }
      await page.waitForTimeout(900);
      state = await q(q => q.missionState());
    }
    await page.waitForTimeout(500);
    const profile = await q((q, id) => ({done: q.profile().missions[id], codex: q.profile().codex.slice(-3)}), def.id);
    entry.done = profile.done === "done"; entry.codex = profile.codex;
    const log = await q(q => q.living().log.slice(-8)).catch(() => []);
    entry.log = log;
    const shot4 = def.id + "-4-denouement.jpg"; await page.screenshot({path: resolve(out, shot4), type: "jpeg", quality: 60}); entry.shots.push(shot4);
    console.log(JSON.stringify({id: def.id, attempts: entry.attempts, cue: !!cue, near: entry.cueNear, hudCue: entry.hudCue, started: entry.started, done: entry.done, steps: entry.steps.length}));
  }
} catch (error) {
  report.failure = String(error?.stack ?? error); console.error(error);
} finally {
  await browser?.close(); server.close();
}
report.missingAssets = [...missing].slice(0, 40);
await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
const failed = report.missions.filter(m => !m.started || !m.done);
console.log(report.failure ? "FAILURE" : failed.length ? "MISMATCH: " + failed.map(m => m.id).join(", ") : "DONE", report.errors.length ? "page errors: " + report.errors.length : "no page error");
if (report.failure || failed.length) process.exitCode = 1;
