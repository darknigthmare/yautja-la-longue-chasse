#!/usr/bin/env node
/**
 * Story ISLES-LOT-W — browser recipe of the missions linked to a legendary (`legendary` step of islesMissionsIlesV1.json) in
 * the production IslesModeV1, same harness as scripts/qa-isles-lot-w-20261215.mjs. Two missions: I-IL-HL-01 (Le Seize-Cors,
 * lot T) and I-IL-EB-01 (Sultane, lot T, Eastbank peut rester fermée par le cordon) and I-IL-SO-01 (Le Solitaire des Garrigues, lot T). The cue is found through the Bio-mask (O, X, G), the steps are played, then at the
 * `legendary` step the hour of the legendary is set and the game is watched for the legendary called by the step (leg:<id>
 * among the animals) before its kill is told (missionKillLegendary). forceLegendary is used only if it did not show.
 * Usage: node scripts/qa-isles-lot-w-20261216.mjs [--output dir]. SwiftShader: no player performance is measured.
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
const out = resolve(root, at < 0 ? "production/qa/evidence/isles-lot-w-20261216" : args[at + 1]);
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-lot-w", logLevel: "silent", external: ["/game/*", "/audio/*"],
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
const { readdir } = await import("node:fs/promises");
const others = new Set();
for (const file of await readdir(resolve(root, "app/game/data"))) if (file.startsWith("isles") && file.endsWith(".json") && file !== "islesMissionsIlesV1.json")
  for (const m of (await readFile(resolve(root, "app/game/data", file), "utf8")).matchAll(/"(I-[A-Z]{2}-\d{2})"/g)) others.add(m[1]);
/** Mission, weather to find it, hour of the legendary of its `legendary` step (Seize-Cors at dawn, Sultane at night). */
const PICK = [{id: "I-IL-HL-01", weather: "brouillard", hour: 7}, {id: "I-IL-EB-01", weather: "orage", hour: 23}, {id: "I-IL-SO-01", weather: "canicule", hour: 23}];
const report = {story: "ISLES-LOT-W", startedAt: new Date().toISOString(), viewport: "960x540@1", missions: [], errors: [],
  note: "SwiftShader (logiciel) : aucune mesure de performance. Déplacements par les crochets QA travel/place ; la prise du légendaire est signalée par missionKillLegendary (lame) après observation de son apparition."};
let browser, page;
const q = (body, arg) => page.evaluate(([source, value]) => new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, value), [body.toString(), arg]);
const text = () => page.evaluate(() => document.body.innerText);
const groundAt = async (x, z) => (await q((q, p) => q.mapTileAt(p.x, p.z), {x, z}))?.height ?? 0;
const goTo = async (x, z) => { await q((q, p) => q.travel(p.x, p.z), {x, z}); await page.waitForTimeout(1500); await q((q, p) => q.place(p.x, p.z, p.y), {x, z, y: await groundAt(x, z)}); await page.waitForTimeout(600); };
const press = async key => { await page.keyboard.down(key); await page.waitForTimeout(160); await page.keyboard.up(key); await page.waitForTimeout(250); };
const maskOn = async () => {
  for (let i = 0; i < 6; i++) { const m = await q(q => q.missionMask()); if (m.masked) return m; await press(m.maskWorn ? "x" : "o"); await page.waitForTimeout(700); }
  return q(q => q.missionMask());
};
const legendHere = id => q((q, id) => { const a = q.vie()?.animals?.find(x => x.id === "leg:" + id && !x.dead); return a ? {x: a.x, z: a.z, state: a.state} : null; }, id);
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
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  for (const pick of PICK) {
    const def = ILES.list.find(m => m.id === pick.id), entry = {id: def.id, island: def.island, title: def.title, steps: [], shots: []};
    report.missions.push(entry);
    await q((q, w) => q.forceWeather(w), pick.weather);
    const cue = (await q((q, i) => q.missionCuesAll(i), def.island)).find(c => c.id === def.id);
    entry.cue = cue ?? null;
    if (!cue) { entry.error = "repère introuvable (cordon ou météo)"; continue; }
    await goTo(cue.x + 4, cue.z + 3); await page.waitForTimeout(1200);
    entry.mask = await maskOn();
    entry.hudCue = (await text()).split("\n").find(line => line.includes("Repère Bio-mask")) ?? null;
    let state = null;
    for (let tries = 0; tries < 4 && state?.id !== def.id; tries++) {
      if (tries) { await press("/"); await goTo(cue.x + 4, cue.z + 3); await maskOn(); }
      await press("g"); await page.waitForTimeout(800); state = await q(q => q.missionState());
    }
    entry.started = state?.id === def.id;
    const shot1 = def.id + "-1-decouverte.jpg"; await page.screenshot({path: resolve(out, shot1), type: "jpeg", quality: 60}); entry.shots.push(shot1);
    for (let guard = 0; guard < 10 && state?.id === def.id; guard++) {
      const step = def.steps[state.step], point = await q(q => q.missionPoint());
      const rec = {step: state.step, kind: step.kind, point}; entry.steps.push(rec);
      if (["reach", "clue", "hold", "listen"].includes(step.kind) && point) await goTo(point.x + 1, point.z + 1);
      if (step.kind === "clue") await press("g");
      if (step.kind === "prey") await q((q, s) => q.missionKillPrey(s, "blade"), step.species);
      if (step.kind === "legendary") {
        await q((q, h) => q.setHour(h), pick.hour);
        const home = await q((q, id) => q.archipelago().sites.find(s => s.id === id), step.zone);
        await goTo(home.x + 30, home.z + 30);
        let seen = null;
        for (let i = 0; i < 12 && !seen; i++) { await page.waitForTimeout(700); seen = await legendHere(step.legendary); }
        rec.calledByStep = !!seen; rec.legend = seen;
        if (!seen) { rec.forced = await q((q, id) => q.forceLegendary(id, 30), step.legendary); await page.waitForTimeout(800); }
        const body = await text();
        rec.hudStep = body.split("\n").find(line => line.includes(step.text.slice(0, 24))) ?? null;
        rec.hudLegend = body.split("\n").filter(line => /Seize-Cors|Sultane|présence rôde/.test(line)).slice(0, 4);
        rec.log = await q(q => q.living().log.slice(-6)).catch(() => null);
        const shot2 = def.id + "-2-legendaire.jpg"; await page.screenshot({path: resolve(out, shot2), type: "jpeg", quality: 60}); entry.shots.push(shot2);
        await q((q, id) => q.missionKillLegendary(id, "blade"), step.legendary);
      }
      await page.waitForTimeout(900);
      state = await q(q => q.missionState());
    }
    const profile = await q((q, id) => ({done: q.profile().missions[id], codex: q.profile().codex.slice(-2)}), def.id);
    entry.done = profile.done === "done"; entry.codex = profile.codex;
    entry.log = await q(q => q.living().log.slice(-6)).catch(() => []);
    const shot3 = def.id + "-3-denouement.jpg"; await page.screenshot({path: resolve(out, shot3), type: "jpeg", quality: 60}); entry.shots.push(shot3);
    console.log(JSON.stringify({id: def.id, started: entry.started, done: entry.done, steps: entry.steps}));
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
