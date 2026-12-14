#!/usr/bin/env node
/**
 * Story ISLES-IA-ANIM-V3 — browser recipe of the smell of the hunter carried by the wind, in the production IslesModeV1
 * (archipelago, Verdant: the living world with its fauna), bundled with esbuild (fixture tests/browser/isles-hud-aaa.fixture.tsx) and driven in Chromium.
 * The hunter is put 32 m from a calm prey, first DOWNWIND of it (the wind blows from the animal to him: the approach a
 * yautja hunter studies), then UPWIND (the wind carries his smell to it). The animal's senses, pose and the journal are read
 * through the read-only hook window.__islesV1.scent(); the hunter is placed with the existing QA hook `place`.
 * /game and /audio are served read-only from ISLES_ASSET_ROOT (default: the main checkout's public/, this worktree being partial).
 * Usage: node scripts/qa-isles-scent-v3.mjs [--output dir]. SwiftShader: timings are not player performance.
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
const out = resolve(root, at < 0 ? "production/qa/evidence/isles-ia3-20261215" : args[at + 1]);
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
const motion = JSON.parse(await readFile(resolve(root, "app/game/data/islesActorMotionV2.json"), "utf8")).fauna;
/** The distance of the test: beyond the day sight of an animal (26 m), within the downwind reach of the smell once the wind is
 * at least `minWind` m/s, beyond its upwind reach. */
const METERS = 32, minWind = 4;
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-scent", logLevel: "silent", external: ["/game/*", "/audio/*"],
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
    res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000;color:#eee;font-family:system-ui}</style><div id="root"></div><script src="/fixture.js"></script>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;
const report = {story: "ISLES-IA-ANIM-V3", startedAt: new Date().toISOString(), viewport: "1280x720@1", meters: METERS, scenarios: [], captures: [], errors: [],
  note: "SwiftShader (logiciel) : aucune mesure de performance joueur."};
let browser, page;
const capture = async (name, animal) => {
  await page.screenshot({path: resolve(out, name + ".png")}); report.captures.push(name + ".png");
  // A close crop around the animal (the isometric camera follows the hunter, 32 m away).
  const at = animal && await page.evaluate(a => window.__islesV1.project(a.x, a.y + 0.5, a.z), animal);
  if (at?.visible) {
    const px = at.x, py = at.y;
    const x = Math.max(0, Math.min(1280 - 320, px - 160)), y = Math.max(0, Math.min(720 - 200, py - 100));
    await page.screenshot({path: resolve(out, name + "-gros-plan.png"), clip: {x, y, width: 320, height: 200}}); report.captures.push(name + "-gros-plan.png");
    report.crops = [...(report.crops ?? []), {name, project: at, clip: {x, y}}];
  }
};
const scent = (radius = 160) => page.evaluate(radius => window.__islesV1.scent(radius), radius);
const hunterLine = () => page.evaluate(() => document.querySelector("[data-isles-hunt]")?.textContent ?? "");
try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text()); });
  await page.goto(origin);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.() && window.__islesV1.scent(), null, {timeout: 120000});
  await page.evaluate(() => window.__islesV1.forceWeather("clair"));
  // A wind strong enough to carry the smell (the hour block of the wind is drawn from the seed: move the clock forward).
  let air = null;
  for (let tries = 0; tries < 16; tries++) {
    await page.waitForTimeout(400);
    air = (await scent()).air;
    if (air && air.speed >= minWind) break;
    await page.evaluate(() => window.__islesV1.setHour(((window.__islesV1.living().hour + 3) % 24)));
  }
  report.air = air;
  // Zoom the camera out (mouse wheel, the player's own control) so the animal 32 m away is in the picture.
  await page.mouse.move(640, 360);
  for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 600); await page.waitForTimeout(80); }
  if (!air || air.speed < minWind) throw new Error("no wind of " + minWind + " m/s found: " + JSON.stringify(air));
  const len = Math.hypot(air.x, air.z), wx = air.x / len, wz = air.z / len;
  // A calm prey on the ground, away from the others of the hunt.
  const findPrey = async (tempers) => {
    for (let tries = 0; tries < 40; tries++) {
      const s = await scent();
      const list = s.animals.filter(a => tempers.includes(a.temper) && !a.flies && !a.airborne && a.alarm <= 0 && (a.state === "idle" || a.state === "wander" || a.state === "feed" || (a.state === "rest" && !tempers.includes("flee"))));
      if (list.length) return list[0];
      // None near: go and stand 70 m from the nearest calm one of the right temper the fauna has loaded (or wait for it to load).
      const far = (await scent(380)).animals.filter(a => tempers.includes(a.temper) && !a.flies && !a.airborne && a.alarm <= 0);
      if (far.length && tries % 4 === 3) await page.evaluate(([x, z]) => { const q = window.__islesV1, h = q.ground(x, z) ?? q.mapTileAt(x, z); q.place(x, z, h.height); }, [far[0].x + 70, far[0].z]);
      report.search = {tries, near: s.animals.length, loaded: (await scent(1e6)).animals.map(a => a.species + ":" + a.temper + ":" + a.state).slice(0, 30)};
      await page.waitForTimeout(500);
    }
    return null;
  };
  const scenario = async (label, side, tempers, shots) => {
    const prey = await findPrey(tempers);
    if (!prey) { report.scenarios.push({label, skipped: "no calm animal of " + tempers.join("/") + " near"}); return null; }
    // side +1: the hunter downwind of the animal (the wind blows from it to him); −1: upwind (it blows from him to it).
    const hx = prey.x + side * wx * METERS, hz = prey.z + side * wz * METERS;
    const logBefore = (await scent()).log.slice();
    await page.evaluate(([x, z]) => { const q = window.__islesV1, h = q.ground(x, z) ?? q.mapTileAt(x, z); q.place(x, z, h.height); }, [hx, hz]);
    const frames = [];
    const started = Date.now();
    let shot = 0;
    while (Date.now() - started < 6500) {
      const s = await scent(), a = s.animals.find(item => item.id === prey.id);
      const t = (Date.now() - started) / 1000;
      if (a) frames.push({t: +t.toFixed(2), state: a.state, act: a.act, alarm: +a.alarm.toFixed(1), sniff: +a.sniff.toFixed(2), approach: +a.approach.toFixed(2), stand: +a.stand.toFixed(2),
        d: +Math.hypot(a.x - hx, a.z - hz).toFixed(1), ears: a.pose?.ears ?? 0, lean: +(a.pose?.lean ?? 0).toFixed(3)});
      const next = shots[shot];
      if (next && (typeof next.when === "number" ? t >= next.when : a && next.when(a))) { await capture(next.name, a); shot++; }
      await page.waitForTimeout(120);
    }
    while (shot < shots.length) { await capture(shots[shot].name + "-tardive"); shot++; }
    const s = await scent();
    const result = {label, side: side > 0 ? "chasseur sous le vent de l'animal" : "chasseur au vent de l'animal", animal: {id: prey.id, species: prey.species, temper: prey.temper},
      newLog: s.log.filter(line => !logBefore.includes(line)), hudLine: await hunterLine(),
      acts: [...new Set(frames.map(f => f.act).filter(Boolean))], states: [...new Set(frames.map(f => f.state))], maxEars: Math.max(0, ...frames.map(f => f.ears)), frames};
    report.scenarios.push(result); console.log(JSON.stringify({...result, frames: frames.length}));
    // Move away and let the animals calm down before the next scenario.
    await page.evaluate(([x, z]) => { const q = window.__islesV1, h = q.ground(x, z) ?? q.mapTileAt(x, z); q.place(x, z, h.height); }, [hx - side * wx * 150, hz - side * wz * 150]);
    return result;
  };
  await scenario("proie, chasseur sous le vent", 1, ["flee"], [{name: "01-sous-le-vent", when: 2.5}]);
  await scenario("proie, chasseur au vent", -1, ["flee"], [
    {name: "02-au-vent-arret", when: a => a.act === "sniff" && a.sniff > motion.scentReaction.sniffSeconds - motion.scentReaction.freezeSeconds},
    {name: "03-au-vent-flairage", when: a => a.act === "sniff" && (a.pose?.ears ?? 1) < 1},
    {name: "04-au-vent-fuite", when: a => a.state === "flee"}]);
  await scenario("prédateur, chasseur au vent", -1, ["hunter", "pack", "tracker"], [{name: "05-predateur-remonte-le-vent", when: a => a.act === "approach"}]);
  await scenario("bête qui charge blessée, chasseur au vent", -1, ["charge-when-hurt"], [{name: "06-tient-tete", when: a => a.act === "stand"}]);
} catch (error) {
  report.failure = String(error?.stack ?? error); console.error(error);
} finally {
  await browser?.close(); server.close();
}
report.missingAssets = [...missing].slice(0, 40);
await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(report.failure ? "FAILURE" : "DONE", report.errors.length ? "page errors: " + report.errors.length : "no page error");
