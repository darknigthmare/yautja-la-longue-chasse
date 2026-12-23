/** Real Chromium look at hunts 4 to 8 (story CHASSES-4-8-1222).
 *   node scripts/qa-hunt-course-20261222.mjs [--save <dir>] [mission…]
 * The native hunts run unchanged. The QA state only shortens the wait: the hunter is placed, clocks are advanced,
 * the boss is awakened. The danger seen on each picture is then drawn and resolved by the hunt itself.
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
const out = at < 0 ? await mkdtemp(path.join(tmpdir(), "hunt-course-")) : path.resolve(args.splice(at, 2)[1]);
await mkdir(out, { recursive: true });
const missions = args.length ? args : ["swamp-hydra", "desert-sandmaw", "ocean-leviathan", "fungal-hivemind", "ruins-ancient-guardian"];
const read = name => readFile(path.join(root, "public", name)).catch(() =>
  execFileSync("git", ["-c", "gc.auto=0", "show", "HEAD:public" + name], { cwd: root, maxBuffer: 40 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] }));
const mime = { ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".json": "application/json" };
const result = await build({ absWorkingDir: root, write: false, bundle: true, platform: "browser", jsx: "automatic", target: "es2022", format: "esm",
  define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" }, logLevel: "silent", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"],
  entryPoints: ["tests/browser/hunt-course-20261222.fixture.tsx"], outfile: "host.js", loader: { ".module.css": "local-css" },
  plugins: [{ name: "image", setup(b) {
    b.onResolve({ filter: /^next\/image$/ }, () => ({ path: "img", namespace: "qa" }));
    b.onLoad({ filter: /.*/, namespace: "qa" }, () => ({ loader: "js", resolveDir: root,
      contents: 'import React from "react";export default function Image({src,alt,width,height,style,className}){return React.createElement("img",{src:typeof src==="string"?src:src?.src,alt:alt||"",width,height,style,className});}' }));
  } }] });
const host = new Map(result.outputFiles.map(f => ["/" + path.basename(f.path), Buffer.from(f.contents)])), files = new Map();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-accelerated-2d-canvas"] });
const failures = [];

/** Runs in the page. Puts the hunt just before the danger; the hunt does the rest. */
function stage([mission, part]) {
  const g = window.hunt(), p = g.player, floor = g.world.floorY - p.height, arena = g.world.bossArena;
  const place = (x, y = floor) => Object.assign(p, { x, y, previousY: y, velocityX: 0, velocityY: 0, grounded: true, health: p.maxHealth, invulnerable: 0 });
  for (const e of g.enemies) e.active = false;
  if (part === "parcours") {
    const c = g.huntCourseV1;
    if (mission === "swamp-hydra") { place(3240); c.clock = 27; }
    if (mission === "desert-sandmaw") { place(2100); c.vibration = .7; }
    if (mission === "ocean-leviathan") { place(2600); c.untilWave = .1; }
    if (mission === "fungal-hivemind") { place(2600); c.routes = ["ground"]; c.bloom = { route: "ground", x: 2620, age: 0 }; }
    if (mission === "ruins-ancient-guardian") { const n = g.scanNodes.find(n => n.id === "trace-3"); place(n.x - 60); p.maskOn = true; p.scanCooldown = 0; }
    return;
  }
  const b = g.boss; b.active = true; b.health = b.maxHealth * (mission === "fungal-hivemind" ? .2 : mission === "ocean-leviathan" ? .22 : .5);
  place(arena.x + arena.width * .32); b.x = arena.x + arena.width * .68;
  // The Guardian only copies a height he sees: nothing may stand between them.
  if (mission === "ruins-ancient-guardian") { b.x = p.x + 230; b.y = g.world.floorY - b.height; }
  const s = g.bossMechanics.signature; if (!s) return;
  s.cooldown = 0;
  if (mission === "swamp-hydra") g.huntCourseV1.arenaDepth = 52;
  if (mission === "desert-sandmaw") s.heardX = p.x + p.width / 2;
  if (mission === "ocean-leviathan") s.action = { kind: "leap", x: b.x + b.width / 2, y: g.world.floorY, toX: arena.x + arena.width * .14, age: 0, hit: false };
  if (mission === "fungal-hivemind") s.veilClock = 6;
}
/** Runs in the page: the first frame that shows the danger, as painted. */
function catchFrame([want, seconds]) {
  return new Promise((resolve, reject) => {
    const until = performance.now() + seconds * 1000, canvas = document.querySelector("canvas.hunt-canvas");
    const look = () => {
      const g = window.hunt(), zones = [...g.huntCourseFrameV1?.zones ?? [], ...g.bossSignatureFrameV1?.zones ?? []], water = Math.max(0, ...(g.huntCourseFrameV1?.water ?? []).map(w => w.depth));
      const seen = want.startsWith("eau:") ? water >= Number(want.slice(4)) : want === "voile" ? (g.bossSignatureFrameV1?.veil ?? 0) > .5
        : want === "silence" ? !!g.huntCourseFrameV1?.silencedHazards.length : zones.some(z => z.kind + "/" + z.phase === want || z.kind === want);
      if (seen) return requestAnimationFrame(() => resolve({ picture: canvas.toDataURL("image/jpeg", .82), zones: zones.map(z => z.kind + "/" + z.phase), water, health: g.player.health / g.player.maxHealth }));
      if (performance.now() > until) return reject(new Error("never seen: " + want + " · zones " + JSON.stringify(zones) + " water " + water + " phase " + g.phase + " elapsed " + g.elapsed));
      requestAnimationFrame(look);
    };
    look();
  });
}
const wanted = { "swamp-hydra": ["eau:90", "ambush"], "desert-sandmaw": ["sand-collapse", "ridge"], "ocean-leviathan": ["swell", "leap"],
  "fungal-hivemind": ["memory-bloom", "voile"], "ruins-ancient-guardian": ["silence", "echo"] };

async function hunt(mission) {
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
  await page.goto("http://127.0.0.1:9731/?mission=" + mission);
  await page.getByRole("button", { name: "Commencer la chasse" }).click();
  await page.waitForFunction(() => window.hunt()?.elapsed > 0);
  await page.evaluate(() => document.querySelector("canvas.hunt-canvas").focus());
  for (const [i, part] of ["parcours", "boss"].entries()) {
    await page.evaluate(stage, [mission, part]);
    // The memory of a boss opens on its first step: the scene is set again once it exists.
    if (i) { await page.waitForFunction(() => window.hunt().bossMechanics.signature); await page.evaluate(stage, [mission, part]); }
    // Sand only hears a runner; in the vacuum of Acheron the Guardian only feels steps and heat.
    const run = mission === "desert-sandmaw" && !i || mission === "ruins-ancient-guardian" && !!i;
    if (run) await page.keyboard.down("KeyD");
    if (mission === "ruins-ancient-guardian" && !i) await page.keyboard.press("KeyV", { delay: 150 });
    try {
      const { picture, ...facts } = await page.evaluate(catchFrame, [wanted[mission][i], 40]);
      await writeFile(path.join(out, mission + "-" + part + ".jpg"), Buffer.from(picture.split(",")[1], "base64"));
      console.log("OK", mission, part, JSON.stringify(facts));
    } catch (error) { failures.push(mission + " " + part); console.log("ECHEC", mission, part, error.message.slice(0, 400)); }
    if (run) await page.keyboard.up("KeyD");
  }
  if (errors.length) { failures.push(mission + " console"); console.log("ERREURS", mission, [...new Set(errors)].slice(0, 5)); }
  await context.close();
}
try { for (const mission of missions) await hunt(mission); } finally { await browser.close(); }
console.log(failures.length ? "ECHECS " + failures.join(", ") : "0 échec, 0 erreur de page", "·", out);
process.exitCode = failures.length ? 1 : 0;
