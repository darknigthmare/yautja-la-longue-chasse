#!/usr/bin/env node
/**
 * Story ISLES-IA-ANIM-V3 — browser recipe of the smell of the hunter carried by the wind, in the production IslesModeV1
 * (archipelago: the living world with its fauna), bundled with esbuild (fixture tests/browser/isles-hud-aaa.fixture.tsx)
 * and driven in Chromium. The hunter travels to Frost Isle (open tundra, no canopy) next to an arctic fox, a small
 * four-legged silhouette whose ears the pose pricks; still, out of its sight, he stands `METERS` m from it, first DOWNWIND of it (the wind blows from the fox to him: the approach a yautja hunter studies), then
 * UPWIND (the wind carries his smell to it). Time is stepped with Playwright's clock, so each capture falls inside the phase
 * it names (freeze, sniff, flight); the phase read from the game at that instant is written in verification.json, with the
 * check that the fox projects inside the frame and that the canvas, not a HUD panel, is on top at that point.
 * Game side only existing QA hooks: travel, place, forceWeather, setHour, project, scent (read-only).
 * /game and /audio are served read-only from ISLES_ASSET_ROOT (default: the main checkout's public/, this worktree being partial).
 * Usage: node scripts/qa-isles-scent-v3.mjs [--output dir]. SwiftShader: timings are not player performance.
 */
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile, mkdir, writeFile, stat} from "node:fs/promises";
import {existsSync} from "node:fs";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), at = args.indexOf("--output");
const out = resolve(root, at < 0 ? "production/qa/evidence/isles-ia3-20261215" : args[at + 1]);
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
const motion = JSON.parse(await readFile(resolve(root, "app/game/data/islesActorMotionV2.json"), "utf8")).fauna, R = motion.scentReaction;
/** By day the fox sees the hunter within 26 m: at 30 m only its nose can find him (its group mates may still see him). Downwind of him, with a wind of `minWind`
 * m/s or more, it smells him from 22 × 1.5 = 33 m; upwind of him from less than 14 m. */
const METERS = 30, minWind = 3.5, SPECIES = "renard-arctique";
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

const report = {story: "ISLES-IA-ANIM-V3", startedAt: new Date().toISOString(), viewport: "1280x720@1", meters: METERS, species: SPECIES, scenarios: [], captures: [], errors: [],
  note: "SwiftShader (logiciel) : aucune mesure de performance joueur. Temps de jeu avancé par l'horloge de Playwright pour viser chaque phase."};
let browser, page;
const q = (body, arg) => page.evaluate(([source, value]) => new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, value), [body.toString(), arg]);
const scent = (radius = 160) => q((q, r) => q.scent(r), radius);
const placeHunter = (x, z) => q((q, p) => { const h = q.mapTileAt(p.x, p.z); q.place(p.x, p.z, h.height); return q.actor(); }, {x, z});
/** Phase of the reaction shown by the fox, read from its senses and pose (the same tuning as the game). */
const phaseOf = a => !a ? "absent" : a.act === "sniff" ? (a.pose?.ears === R.poses.freeze.ears && a.pose?.lean === R.poses.freeze.lean ? "arret" : "flairage")
  : a.state === "flee" ? "fuite" : a.act === "approach" ? "approche" : a.act === "stand" ? "tient-tete" : a.alarm > 0 ? "alerte" : "calme";
/** Where the fox is on screen and what is on top there. */
const onScreen = animal => q((q, a) => { const p = q.project(a.x, a.y + 0.4, a.z), el = document.elementFromPoint(p.x, p.y);
  return {x: Math.round(p.x), y: Math.round(p.y), visible: p.visible, top: el ? el.tagName.toLowerCase() + (el.matches("[data-isles-play-v1] > canvas") ? ":scene" : "") : null}; }, animal);
const inFrame = s => s.visible && s.x >= 40 && s.x <= 1240 && s.y >= 40 && s.y <= 680 && s.top === "canvas:scene";
const capture = async (name, fox, phase) => {
  const s = await onScreen(fox);
  await page.screenshot({path: resolve(out, name + ".png")});
  // Close-up: the 200 × 125 px around the fox in that same screenshot, enlarged four times without smoothing (no new detail).
  const x = Math.max(0, Math.min(1280 - 200, s.x - 100)), y = Math.max(0, Math.min(720 - 125, s.y - 62));
  await sharp(resolve(out, name + ".png")).extract({left: x, top: y, width: 200, height: 125}).resize(800, 500, {kernel: "nearest"}).toFile(resolve(out, name + "-gros-plan.png"));
  const entry = {name, files: [name + ".png", name + "-gros-plan.png"], phase, act: fox.act, state: fox.state, ears: fox.pose?.ears ?? 0, lean: fox.pose?.lean ?? 0,
    screen: s, animalInFrameNotUnderPanel: inFrame(s)};
  report.captures.push(entry);
  return entry;
};
try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text()); });
  await page.clock.install();
  await page.goto(origin);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.() && window.__islesV1.scent(), null, {timeout: 120000});
  await page.waitForTimeout(2000);
  // Frost Isle: open tundra. Each of its zones in turn until an arctic fox drawn as a silhouette (no form of the ecosystem) is loaded.
  const sites = (await q(q => q.archipelago().sites)).filter(site => String(site.id).startsWith("13."));
  let fox = null;
  for (const site of sites) {
    await q((q, p) => q.travel(p.x, p.z), site);
    await page.waitForTimeout(4000);
    await q(q => q.forceWeather("clair"));
    for (let tries = 0; tries < 12 && !fox; tries++) {
      const forms = new Map(((await q(q => q.vie()))?.animals ?? []).map(a => [a.id, a.form]));
      fox = (await scent(380)).animals.find(a => a.species === SPECIES && !forms.get(a.id) && a.alarm <= 0 && a.state !== "flee") ?? null;
      if (!fox) await page.waitForTimeout(800);
    }
    report.site = {id: site.id, name: site.name};
    if (fox) break;
  }
  assert.ok(fox, "no arctic fox loaded on Frost Isle");
  // A wind strong enough (its block of hours comes from the seed: move the clock on), in daylight.
  let air = null;
  for (let tries = 0; tries < 16; tries++) {
    air = (await scent()).air;
    const hour = (await q(q => q.living().hour)) % 24;
    if (air && air.speed >= minWind && hour >= 8 && hour <= 17) break;
    await q(q => q.setHour((q.living().hour + 3) % 24 < 8 ? 9 : (q.living().hour + 3) % 24));
    await page.waitForTimeout(600);
  }
  report.air = air; report.hour = await q(q => q.living().hour % 24);
  assert.ok(air && air.speed >= minWind, "wind too weak: " + JSON.stringify(air));
  const len = Math.hypot(air.x, air.z), wx = air.x / len, wz = air.z / len;
  const canvas = page.locator("[data-isles-play-v1] > canvas[tabindex=\"0\"]");
  const foxNow = async id => (await scent(200)).animals.find(a => a.id === id) ?? null;
  /** Frames the fox with the player's own controls, zoom (wheel) and rotation (R). The hunter stands 2 × METERS m away on the
   * wind line (out of reach of its eyes and nose); on this camera the screen offset of the fox from the hunter halves at METERS m,
   * so both of its places (downwind, upwind: mirrored about the hunter) are predicted and must fall on the scene, clear of the
   * HUD. The closest zoom that does is kept. */
  const frame = async (id, x, z) => {
    await placeHunter(x, z);
    const clear = ([px, py]) => page.evaluate(([px, py]) => { const el = document.elementFromPoint(px, py);
      return px >= 60 && px <= 1220 && py >= 60 && py <= 660 && !!el?.matches("[data-isles-play-v1] > canvas"); }, [px, py]);
    for (let turn = 0; turn < 4; turn++) {
      await page.mouse.move(640, 360);
      for (let i = 0; i < 6; i++) await page.mouse.wheel(0, -400);
      for (let step = 0; step < 6; step++) {
        await page.clock.runFor(150);
        const f = await foxNow(id); if (!f) return null;
        const [fs, hs] = await q((q, a) => [q.project(a.x, a.y + 0.4, a.z), q.project(q.actor().x, q.actor().y + 0.4, q.actor().z)], f);
        const half = [(fs.x - hs.x) / 2, (fs.y - hs.y) / 2], near = [hs.x + half[0], hs.y + half[1]], mirror = [hs.x - half[0], hs.y - half[1]];
        if (fs.visible && await clear(near) && await clear(mirror)) return {turn, zoomOut: step, hunter: [Math.round(hs.x), Math.round(hs.y)], predicted: {downwindFox: near.map(Math.round), upwindFox: mirror.map(Math.round)}};
        await page.mouse.wheel(0, 400);
      }
      await canvas.focus(); await page.keyboard.press("KeyR"); await page.clock.runFor(400);
    }
    return null;
  };
  const scenario = async (label, side, shots, doFrame) => {
    // Let the fox settle, then freeze the clock: the steps below are game time.
    let f = await foxNow(fox.id);
    for (let i = 0; i < 30 && f && (f.alarm > 0 || f.state === "flee"); i++) { await page.waitForTimeout(1000); f = await foxNow(fox.id); }
    if (!f) { report.scenarios.push({label, skipped: "fox gone"}); return; }
    const now = await page.evaluate(() => Date.now());
    await page.clock.pauseAt(now + 1000);
    const framing = doFrame ? await frame(fox.id, f.x + side * wx * METERS * 2, f.z + side * wz * METERS * 2) : "caméra du scénario précédent";
    f = await foxNow(fox.id) ?? f;
    const hx = f.x + side * wx * METERS, hz = f.z + side * wz * METERS;
    const logBefore = (await scent()).log.slice();
    await placeHunter(hx, hz);
    const frames = [];
    let t = 0, shot = 0;
    const startedAt = await page.evaluate(() => performance.now());
    while (t < 5 && shot < shots.length) {
      await page.clock.runFor(100);
      t = (await page.evaluate(() => performance.now()) - startedAt) / 1000;
      f = await foxNow(fox.id); const phase = phaseOf(f);
      frames.push({t: +t.toFixed(2), phase, act: f?.act ?? null, state: f?.state, alarm: +(f?.alarm ?? 0).toFixed(1), ears: f?.pose?.ears ?? 0, d: f ? +Math.hypot(f.x - hx, f.z - hz).toFixed(1) : null});
      const want = shots[shot];
      if (f && (want.phase === phase || (want.phase === "calme" && t >= want.after))) { await capture(want.name, f, phase); shot++; }
    }
    const s = await scent();
    const result = {label, side: side > 0 ? "chasseur sous le vent du renard" : "chasseur au vent du renard", fox: fox.id, framing, newLog: s.log.filter(line => !logBefore.includes(line)),
      hudLine: await page.evaluate(() => document.querySelector("[data-isles-hunt]")?.textContent ?? ""), phases: [...new Set(frames.map(x => x.phase))], missing: shots.slice(shot).map(x => x.name), frames};
    report.scenarios.push(result); console.log(JSON.stringify({...result, frames: frames.length}));
    // Run the clock again, away from the fox, so that it calms down.
    await page.clock.resume();
    await placeHunter(hx + side * wx * 120, hz + side * wz * 120);
    await page.waitForTimeout(2500);
  };
  await scenario("renard, chasseur sous le vent", 1, [{name: "01-sous-le-vent-calme", phase: "calme", after: 2.5}], true);
  await scenario("renard, chasseur au vent", -1, [{name: "02-au-vent-arret", phase: "arret"}, {name: "03-au-vent-flairage", phase: "flairage"}, {name: "04-au-vent-fuite", phase: "fuite"}], false);
  report.assertions = report.captures.map(c => ({name: c.name, phase: c.phase, animalInFrameNotUnderPanel: c.animalInFrameNotUnderPanel}));
} catch (error) {
  report.failure = String(error?.stack ?? error); console.error(error);
} finally {
  await browser?.close(); server.close();
}
report.missingAssets = [...missing].slice(0, 40);
await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
const failed = (report.assertions ?? []).filter(a => !a.animalInFrameNotUnderPanel);
console.log(report.failure ? "FAILURE" : failed.length ? "ANIMAL NOT IN FRAME: " + failed.map(a => a.name).join(", ") : "DONE", report.errors.length ? "page errors: " + report.errors.length : "no page error");
if (report.failure || failed.length) process.exitCode = 1;
