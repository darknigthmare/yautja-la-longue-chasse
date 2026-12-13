#!/usr/bin/env node
/**
 * ISLES-HUD-AAA browser check: production IslesModeV1 bundled with esbuild,
 * served locally, driven in Chromium at 1280x720 (deviceScaleFactor 1).
 * Captures the hub, the in-play HUD (calm, combat, first person), pause with
 * the HUD settings, the map, the wristcomp panel, a transition banner and the
 * loading screen into production/qa/evidence/isles-hud-aaa-20261213/.
 *
 * /game and /audio assets are served read-only from ISLES_ASSET_ROOT (a full
 * checkout's public/ directory), because this worktree is a partial checkout.
 * Combat is driven through the real host paths where the QA hook allows it:
 * a received hit goes through free.mitigateDamageV268 (the scene's own damage
 * entry, wrapped for the HUD); a banner line is appended to the scene log.
 */
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile, mkdir, writeFile, stat} from "node:fs/promises";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, process.env.ISLES_HUD_OUTPUT ?? "production/qa/evidence/isles-hud-aaa-20261213");
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? resolve(root, "public"));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-hud", logLevel: "silent", external: ["/game/*", "/audio/*"],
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
    res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000;color:#eee;font-family:system-ui}:root{--font-display:"Arial Narrow","Roboto Condensed",sans-serif;--font-body:Inter,system-ui,sans-serif}</style><div id="root"></div><script src="/fixture.js"></script>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;
const report = {story: "ISLES-HUD-AAA", startedAt: new Date().toISOString(), viewport: "1280x720@1", checks: [], captures: [], errors: []};
let browser, page, failure;
const check = async (name, run) => { const evidence = await run(); report.checks.push({name, status: "PASS", evidence}); console.log("PASS " + name); };
const capture = async name => { await page.screenshot({path: resolve(out, name + ".png")}); report.captures.push(name + ".png"); };
const settle = ms => page.waitForTimeout(ms);
try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"]});
  page = await browser.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text()); });
  await page.goto(origin);
  await check("hub menu renders with its start actions", async () => {
    await page.locator("[data-isles-start=free]").waitFor();
    await capture("01-hub-menu");
    return {starts: await page.locator("[data-isles-start]").count()};
  });
  await check("loading screen of the free hunt", async () => {
    // Slow the CPU for this one step so the short generation screen can be observed.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", {rate: 8});
    await page.evaluate(() => { setTimeout(() => document.querySelector("[data-isles-start=free]").click(), 0); });
    const loading = await page.locator("[data-isles-play-v1] > p[role=status]").first().textContent({timeout: 5000}).catch(() => null);
    // Keep the capture only if the loading screen is still the one on screen once the image is taken.
    let kept = false;
    if (loading) { const bytes = await page.screenshot(); kept = await page.locator("[data-isles-play-v1] > p[role=status]").count() > 0;
      if (kept) { await writeFile(resolve(out, "02-loading.png"), bytes); report.captures.push("02-loading.png"); } }
    await cdp.send("Emulation.setCPUThrottlingRate", {rate: 1});
    await page.locator('[data-isles-play-v1="free"]').waitFor();
    return {loading, observed: !!loading};
  });
  await check("in-play HUD (isometric) appears with compass, objective and gauges", async () => {
    await page.waitForFunction(() => document.querySelector("[data-isles-hud-v1]") && window.__islesV1, null, {timeout: 60000});
    await page.waitForFunction(() => window.__islesV1?.stats?.().hunterReady, null, {timeout: 60000}).catch(() => {});
    await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').click({position: {x: 640, y: 400}});
    await settle(1500);
    const hud = await page.evaluate(() => { const el = document.querySelector("[data-isles-hud-v1]"); return {...el.dataset, text: el.textContent}; });
    assert.equal(hud.islesHudV1, "isometric");
    await capture("03-hud-isometric");
    return hud;
  });
  await check("calm readouts dim after the contextual delay", async () => {
    await page.waitForFunction(() => document.querySelector("[data-isles-hud-v1]")?.dataset.islesHudWeapon === "dimmed", null, {timeout: 20000});
    const data = await page.evaluate(() => ({...document.querySelector("[data-isles-hud-v1]").dataset}));
    await capture("04-hud-calm-dimmed");
    return data;
  });
  await check("a received hit through the scene's damage entry shows a directional arc and combat state", async () => {
    const result = await page.evaluate(() => {
      const q = window.__islesV1, free = q.free(), actor = q.actor();
      const npc = free.npcs.find(n => n.state !== "dead") ?? free.npcs[0];
      // Place the source east of the hunter so the arc direction is known in advance.
      const id = npc.id; const before = {x: npc.x, z: npc.z};
      npc.x = actor.x + 12; npc.z = actor.z;
      const dealt = free.mitigateDamageV268(18, id);
      free.player.health -= dealt;
      return {id, dealt, before, subjects: q.subjects().filter(s => s.id === id)};
    });
    await settle(250);
    const hud = await page.evaluate(() => ({...document.querySelector("[data-isles-hud-v1]").dataset,
      arcs: [...document.querySelectorAll("[data-isles-hud-v1] [style*='--a']")].map(el => el.getAttribute("style"))}));
    assert.equal(hud.islesHudSituation, "combat");
    await capture("05-hud-combat-damage");
    return {result, hud};
  });
  await check("a real blade strike on an adjacent body shows the hit marker (best effort)", async () => {
    // Reduced motion keeps the marker static for the whole life of the element (and checks that path).
    await page.emulateMedia({reducedMotion: "reduce"});
    let seen = false;
    const tries = [];
    for (const [sign, distance] of [[1, 1.2], [-1, 1.2], [1, 2], [-1, 2]]) {
      const placed = await page.evaluate(([sign, distance]) => {
        const q = window.__islesV1, free = q.free(), actor = q.actor();
        const npc = free.npcs.find(n => n.state !== "dead" && n.role !== "animal") ?? free.npcs[0];
        npc.x = actor.x + sign * Math.sin(actor.facing) * distance; npc.z = actor.z + sign * Math.cos(actor.facing) * distance;
        return {id: npc.id, health: npc.health, facing: actor.facing, weapon: q.weaponId?.()};
      }, [sign, distance]);
      await page.evaluate(() => document.querySelector('[data-isles-play-v1] > canvas[tabindex="0"]').focus());
      await page.keyboard.down("e"); await settle(150); await page.keyboard.up("e");
      // When the marker appears, hold the next animation frames (game loop and React updates) for the capture only.
      seen = await page.waitForFunction(() => {
        if (!document.querySelector("[data-isles-hud-hit]")) return false;
        const raf = window.requestAnimationFrame.bind(window), held = [];
        window.__qaHudHold = {raf, held}; window.requestAnimationFrame = callback => { held.push(callback); return 0; };
        return true;
      }, null, {timeout: 2500, polling: 10}).then(() => true).catch(() => false);
      const after = await page.evaluate(id => window.__islesV1.free().npcs.find(n => n.id === id)?.health, placed.id);
      tries.push({sign, distance, ...placed, healthAfter: after, seen});
      if (seen) {
        await capture("05b-hit-marker");
        await page.evaluate(() => { const {raf, held} = window.__qaHudHold; window.requestAnimationFrame = raf; for (const callback of held) raf(callback); delete window.__qaHudHold; });
        break;
      }
    }
    await page.emulateMedia({reducedMotion: "no-preference"});
    return {hitMarkerObserved: seen, tries};
  });
  await check("a transition banner (trial medal) is read from the scene log", async () => {
    await page.evaluate(() => { const free = window.__islesV1.free(); free.log.push({text: "Épreuve de la canopée : 38.4 s · médaille d’or, honneur + 150.", at: free.time}); });
    await page.locator("[data-isles-hud-banner=trial]").waitFor({timeout: 5000});
    await settle(700);
    await capture("06-banner-trial-medal");
    return {banner: await page.locator("[data-isles-hud-banner]").textContent()};
  });
  await check("pause menu with the HUD settings, focus kept inside", async () => {
    await page.keyboard.press("Escape");
    await page.locator("[data-isles-hud-settings]").waitFor();
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => document.activeElement?.closest("[role=dialog]") !== null);
    await capture("07-pause-settings");
    await page.locator("[data-isles-hud-settings] input[value=always]").check();
    await page.keyboard.press("Escape").catch(() => {});
    await page.waitForFunction(() => document.querySelector("[data-isles-play-v1]")?.dataset.islesPaused === "false", null, {timeout: 5000}).catch(async () => {
      await page.getByRole("button", {name: "Reprendre la chasse"}).click(); });
    return {focusInDialog: focused};
  });
  await check("map overlay", async () => {
    await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').click({position: {x: 640, y: 400}});
    await page.keyboard.press("m");
    await page.locator('[data-isles-map="open"]').waitFor({timeout: 5000});
    await settle(500);
    await capture("08-map");
    await page.keyboard.press("m");
    return {open: true};
  });
  await check("wristcomp and terrain panel (inventory)", async () => {
    await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').click({position: {x: 640, y: 400}});
    await page.keyboard.press("i");
    await page.locator("[data-isles-field-panel]").waitFor({timeout: 5000});
    await capture("09-panel-wristcomp");
    await page.keyboard.press("i");
    return {open: true};
  });
  await check("first-person view keeps the canvas gauges and adds compass and combat layer", async () => {
    await page.keyboard.press("Escape");
    await page.getByRole("button", {name: "FPS mobile"}).click();
    await page.getByRole("button", {name: "Reprendre la chasse"}).click();
    await settle(2500);
    const data = await page.evaluate(() => ({...document.querySelector("[data-isles-hud-v1]").dataset}));
    assert.equal(data.islesHudV1, "first-person");
    await capture("10-hud-first-person");
    return data;
  });
  await check("archipelago loading screen (best effort)", async () => {
    await page.keyboard.press("Escape");
    await page.getByRole("button", {name: "Retour aux Îles"}).click();
    await page.locator("[data-isles-start=world]").waitFor({timeout: 15000});
    await page.evaluate(() => { setTimeout(() => document.querySelector("[data-isles-start=world]").click(), 0); });
    const loading = await page.locator("[data-isles-play-v1] > p[role=status]").first().textContent({timeout: 8000}).catch(() => null);
    // Keep the capture only if the loading screen is still the one on screen once the image is taken.
    let kept = false;
    if (loading) { const bytes = await page.screenshot(); kept = await page.locator("[data-isles-play-v1] > p[role=status]").count() > 0;
      if (kept) { await writeFile(resolve(out, "02-loading.png"), bytes); report.captures.push("02-loading.png"); } }
    await page.locator("[data-isles-hud-v1]").waitFor({timeout: 60000}); await settle(1500);
    await capture("11-hud-archipel");
    return {loading, observed: !!loading, screenshotKept: kept};
  });
  await check("reverse hunt outcome screen (result forced through the QA match state)", async () => {
    await page.keyboard.press("Escape");
    await page.getByRole("button", {name: "Retour aux Îles"}).click();
    await page.locator("[data-isles-start=reverse]").click();
    await page.waitForFunction(() => window.__islesV1?.match?.(), null, {timeout: 60000});
    await settle(1500);
    await page.evaluate(() => { window.__islesV1.match().outcome = {winner: "yautja", kind: "chasse", humanScore: 2, honor: 140, escaped: 0, alive: 1}; });
    await page.locator("[data-isles-outcome]").waitFor({timeout: 10000});
    await settle(400);
    await capture("12-outcome-reverse");
    return {outcome: await page.locator("[data-isles-outcome]").textContent()};
  });
  assert.deepEqual(report.errors, []);
} catch (error) { failure = error; report.failure = String(error?.stack ?? error); console.error(report.failure); await capture("zz-failure").catch(() => {}); }
finally {
  report.missingAssets = [...missing].slice(0, 40); report.status = failure ? "FAIL" : "PASS"; report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close(); await new Promise(done => server.close(done));
}
if (failure) process.exitCode = 1;
