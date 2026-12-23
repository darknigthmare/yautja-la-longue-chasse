/** Real Chromium look at the hive contracts: panel, hunt, receipt and stored campaign.
 *   node scripts/qa-queen-contract-v1.mjs [--save <dir>] [size…]
 * The QA state only shortens the wait: the hunter is placed before the queen, guards are put to sleep, her health is
 * lowered before the last blow. Her cycle, the blow, the rite, the boarding and the settlement are the game's own.
 * No full playthrough, balance or performance is claimed. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url)), args = process.argv.slice(2), at = args.indexOf("--save");
const out = at < 0 ? await mkdtemp(path.join(tmpdir(), "queen-contract-")) : path.resolve(args.splice(at, 2)[1]);
await mkdir(out, { recursive: true });
const sizes = args.length ? args : ["petite", "grande"];
const read = name => readFile(path.join(root, "public", name)).catch(() =>
  execFileSync("git", ["-c", "gc.auto=0", "show", "HEAD:public" + name], { cwd: root, maxBuffer: 40 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] }));
const mime = { ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".json": "application/json" };
const result = await build({ absWorkingDir: root, write: false, bundle: true, platform: "browser", jsx: "automatic", target: "es2022", format: "esm",
  define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" }, logLevel: "silent", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"],
  entryPoints: ["tests/browser/queen-contract-v1.fixture.tsx"], outfile: "host.js", loader: { ".module.css": "local-css" },
  plugins: [{ name: "image", setup(b) {
    b.onResolve({ filter: /^next\/image$/ }, () => ({ path: "img", namespace: "qa" }));
    b.onLoad({ filter: /.*/, namespace: "qa" }, () => ({ loader: "js", resolveDir: root,
      contents: 'import React from "react";export default function Image({src,alt,width,height,style,className}){return React.createElement("img",{src:typeof src==="string"?src:src?.src,alt:alt||"",width,height,style,className});}' }));
  } }] });
const host = new Map(result.outputFiles.map(f => ["/" + path.basename(f.path), Buffer.from(f.contents)])), files = new Map();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-accelerated-2d-canvas"] });
const failures = [];


/** Runs in the page: the first painted frame where the queen is in the wanted state. */
function catchFrame([want, seconds]) {
  return new Promise((resolve, reject) => {
    const until = performance.now() + seconds * 1000, canvas = document.querySelector("canvas.hunt-canvas");
    const look = () => {
      const g = window.hunt(), q = g.rootedBossV1, dead = g.boss.alive ? -1 : g.elapsed - g.bossDefeatedAt;
      const seen = want === "morte" ? dead > 2 : want === "agonie" ? dead > .2 && dead < 1.2 : want === "prelevee" ? g.trophyClaimedAt !== null
        : q && g.customLevel.rootedBoss.mouthX - g.cameraX < 1000 && [q.phase, q.attack].filter(Boolean).join(":") === want && q.seconds > .3 * (want.endsWith(":bite") ? .2 : 1);
      if (seen) return requestAnimationFrame(() => resolve({ picture: canvas.toDataURL("image/jpeg", .85), x: g.boss.x, health: Math.round(g.player.health), boss: Math.round(g.boss.health) }));
      if (performance.now() > until) return reject(new Error("never seen: " + want + " · " + JSON.stringify(q) + " phase " + g.phase + " x " + g.player.x));
      requestAnimationFrame(look);
    };
    look();
  });
}
/** Runs in the page: hunter on his feet at `distance` left of her mouth, guards asleep. */
function place(distance) {
  const g = window.hunt(), p = g.player, q = g.customLevel.rootedBoss, x = q.mouthX - distance - p.width / 2, y = g.world.floorY - p.height;
  for (const e of g.enemies) { e.active = false; e.waveActivationAt = null; }
  Object.assign(p, { x, y, previousY: y, velocityX: 0, velocityY: 0, grounded: true, health: p.maxHealth, facing: 1 });
}

async function contract(size) {
  const errors = [], context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage();
  page.setDefaultTimeout(100_000);
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", async route => {
    const name = decodeURIComponent(new URL(route.request().url()).pathname);
    if (name === "/") return route.fulfill({ contentType: "text/html;charset=utf-8", body: '<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="/host.css"><div id="root"></div><script type="module" src="/host.js"></script></html>' });
    if (host.has(name)) return route.fulfill({ contentType: name.endsWith(".js") ? "text/javascript" : "text/css", body: host.get(name) });
    try {
      assert.ok(/^\/(game|audio|sprites|fonts|assets)\/[a-zA-Z0-9._/-]+$/.test(name) && !name.includes(".."), name);
      if (!files.has(name)) files.set(name, await read(name));
      return route.fulfill({ contentType: mime[path.extname(name)] ?? "application/octet-stream", body: files.get(name) });
    } catch (error) { errors.push(name + " " + String(error).slice(0, 120)); return route.abort(); }
  });
  await page.addInitScript(() => { window.__HUNT_QA_EXPOSE__ = true; window.hunt = () => document.querySelector("canvas.hunt-canvas")?.__huntQaState; });
  await page.goto("http://127.0.0.1:9731/");
  const shoot = async (name, want, seconds = 90) => {
    const { picture, ...facts } = await page.evaluate(catchFrame, [want, seconds]);
    await writeFile(path.join(out, size + "-" + name + ".jpg"), Buffer.from(picture.split(",")[1], "base64"));
    console.log("OK", size, name, JSON.stringify(facts));
    return facts;
  };
  try {
    await page.screenshot({ path: path.join(out, size + "-panneau.png"), fullPage: true });
    await page.locator(`[data-queen-hunt-size="${size}"] button`).click();
    await page.locator("[data-queen-contract-launch]").click();
    await page.locator("[data-queen-contract-start]").waitFor();
    await page.screenshot({ path: path.join(out, size + "-plan.png") });
    await page.locator("[data-queen-contract-start]").click();
    await page.getByRole("button", { name: "Commencer la chasse" }).click();
    await page.waitForFunction(() => window.hunt()?.elapsed > 0);
    await page.evaluate(() => document.querySelector("canvas.hunt-canvas").focus());
    await page.evaluate(place, 380);
    await page.waitForFunction(() => window.hunt().boss.active);
    // The lair is closed until its target is announced: the first placement was held at its door.
    await page.evaluate(place, 380);
    const start = await shoot("repos", "rest");
    await page.evaluate(place, 420);
    await shoot("annonce-souffle", "warn:breath");
    const breath = await shoot("souffle", "strike:breath");
    assert.ok(breath.health < start.health, "the breath hits a hunter standing in it");
    await shoot("vulnerable", "open");
    await page.evaluate(place, 110);
    await shoot("annonce-morsure", "warn:bite");
    await shoot("morsure", "strike:bite");
    // The last blow is a real one, given while she is open.
    await page.evaluate(place, 330); await page.evaluate(catchFrame, ["open", 90]);
    const before = await page.evaluate(() => { const g = window.hunt(); g.boss.health = 5; return g.boss.x; });
    await page.evaluate(place, 60);
    for (let i = 0; i < 30 && await page.evaluate(() => window.hunt().boss.alive); i += 1) await page.keyboard.press("KeyJ", { delay: 120 });
    await shoot("agonie", "agonie");
    assert.equal((await shoot("morte", "morte")).x, before, "she never moved");
    await page.evaluate(() => { const g = window.hunt(), p = g.player; p.x = g.boss.x + g.boss.width / 2 - p.width / 2; });
    // The rite with its own keys; the page answers each glyph inside its lit window.
    await page.keyboard.press("KeyE", { delay: 120 });
    await page.waitForFunction(() => window.hunt().trophyExtracting);
    await page.evaluate(() => new Promise((resolve, reject) => {
      const keys = { left: "ArrowLeft", right: "ArrowRight", melee: "KeyJ", interact: "KeyE" }, until = performance.now() + 60_000;
      let done = -1;
      const look = () => {
        const g = window.hunt(), r = g.trophyRitual;
        if (g.trophyClaimedAt !== null) return resolve();
        if (performance.now() > until) return reject(new Error("rite never ended " + JSON.stringify(r)));
        if (r && r.phase !== "ready" && r.cueIndex !== done && r.cueElapsedSeconds > .4) {
          done = r.cueIndex; const code = keys[r.sequence[done]], canvas = document.querySelector("canvas.hunt-canvas");
          const send = type => canvas.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
          send("keydown"); setTimeout(() => send("keyup"), 60);
        }
        requestAnimationFrame(look);
      };
      look();
    }));
    await shoot("prelevee", "prelevee");
    // Placed on the beacon; the ship comes, takes him aboard and leaves on its own.
    for (let i = 0; i < 200 && await page.locator('[data-queen-contract-v1="receipt"]').count() === 0; i += 1) {
      await page.evaluate(home => { const g = window.hunt(); if (!g) return; for (const e of g.enemies) e.active = false;
        if (home) Object.assign(g.player, { x: g.world.extraction.x - g.player.width / 2, velocityX: 0 }); }, i % 8 === 0);
      await page.keyboard.press("KeyE", { delay: 60 }); await page.waitForTimeout(500);
    }
    await page.locator('[data-queen-contract-v1="receipt"]').waitFor();
    await page.screenshot({ path: path.join(out, size + "-bilan.png") });
    const saved = await page.evaluate(() => { const s = window.campaign(); return { honor: s.profile.honor, trophies: s.trophies.map(t => t.definitionId), depot: s.inventory.harvestV112.specimens.map(x => x.label), results: s.queenHuntV163.results, active: s.queenHuntV163.activeContract }; });
    console.log("OK", size, "sauvegarde", JSON.stringify(saved));
    assert.equal(saved.honor, 5000 + { petite: 400, moyenne: 700, grande: 1100 }[size]);
    assert.deepEqual([saved.trophies, saved.active, saved.results.length], [["trophy-hive-queen"], null, 1]);
  } catch (error) { failures.push(size); console.log("ECHEC", size, error.message.slice(0, 500)); await page.screenshot({ path: path.join(out, size + "-echec.png") }); }
  if (errors.length) { failures.push(size + " console"); console.log("ERREURS", size, [...new Set(errors)].slice(0, 5)); }
  await context.close();
}
try { for (const size of sizes) await contract(size); } finally { await browser.close(); }
console.log(failures.length ? "ECHECS " + failures.join(", ") : "0 échec, 0 erreur de page", "·", out);
process.exitCode = failures.length ? 1 : 0;
