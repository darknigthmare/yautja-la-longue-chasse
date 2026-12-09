/** Bounded mounted native pause/deployment/audio QA. Serves existing public files
 * in place: no asset copying, image replacement or synthetic substitute fixtures. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { mkdtemp, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = process.env.QA_MIMICRY_V275_OUT ? resolve(process.env.QA_MIMICRY_V275_OUT)
  : await mkdtemp(resolve(tmpdir(), "yautja-mimicry-native-v275-"));
await mkdir(output, { recursive: true });
const inherited = process.env.QA_MIMICRY_V275_PROVIDER === "1";
const missing = new Set(), served = new Set(), errors = [], checks = [];
const report = { scope: "Mounted production HuntCanvas, native pause and controls, real GameAudio factories and existing assets. Clear-ground encounter admission only; no full campaign or film-fidelity certification.",
  styles: "Native CSS; build-only Tailwind import omitted in this esbuild fixture.", audioServices: inherited ? "context-only" : "explicit-props", output, checks, errors, passed: false };
let browser, server, page, failure;
try {
  const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/hunt-mimicry-native-v275.fixture.jsx"],
    bundle: true, write: false, platform: "browser", format: "esm", jsx: "automatic", target: "es2022",
    external: ["/game/*", "/assets/*"], outfile: "/tmp/mimicry-native-v275/fixture.js", logLevel: "silent",
    plugins: [{ name: "native-mimicry-observation", setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
        if (!args.path.startsWith(root + sep) || args.path.includes("/node_modules/")) return;
        let contents = readFileSync(args.path, "utf8"); const extension = extname(args.path).slice(1);
        if (args.path === resolve(root, "app/globals.css")) contents = contents.replace('@import "tailwindcss";', "");
        if (args.path === resolve(root, "app/game/HuntCanvas.tsx")) {
          const marker = "    const fixedStep = 1 / 60;";
          assert.equal(contents.split(marker).length, 2, "unique native lifecycle hook");
          contents = contents.replace(marker, "    window.__onMimicryNativeV275?.({get game(){return game;},input,get assetsReady(){return assetsLoaded;}});\n" + marker);
          contents += "\nexport const qaMimicryNativeV275 = { makeEnemy, damageEnemy };\n";
        }
        return { contents, loader: extension === "css" ? args.path.endsWith(".module.css") ? "local-css" : "css" : extension };
      });
    } }, { name: "case-sensitive-biomask-modules", setup(builder) {
      builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
        args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")) }));
    } }],
  });
  const js = bundle.outputFiles.find(file => file.path.endsWith(".js")).contents;
  const css = bundle.outputFiles.find(file => file.path.endsWith(".css"))?.contents ?? "";
  const publicRoot = await realpath(resolve(root, "public"));
  const types = { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".wav": "audio/wav" };
  const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#09110f;color:#e5efde;font:14px system-ui}canvas{max-width:100%;height:auto}</style><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script type="module" src="/fixture.js"></script></html>';
  server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
      if (path === "/") { res.writeHead(200, { "content-type": "text/html" }); res.end(html); return; }
      if (path === "/favicon.ico") { res.writeHead(204); res.end(); return; }
      if (path === "/fixture.js" || path === "/fixture.css") {
        res.writeHead(200, { "content-type": path.endsWith(".js") ? "text/javascript" : "text/css" }); res.end(path.endsWith(".js") ? js : css); return;
      }
      if (!/^\/(game|assets|audio|sprites)\//.test(path) || path.includes("\\")) throw Error("Not a public asset path");
      const target = await realpath(resolve(publicRoot, "." + path));
      if (!target.startsWith(publicRoot + sep)) throw Error("Outside public root");
      const bytes = await readFile(target); served.add(path);
      res.writeHead(200, { "content-type": types[extname(target)] ?? "application/octet-stream" }); res.end(bytes);
    } catch { missing.add((req.url ?? "").split("?")[0]); res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium",
    headless: true, ignoreDefaultArgs: ["--disable-dev-shm-usage"],
    args: ["--no-sandbox", "--disable-accelerated-2d-canvas"] });
  page = await browser.newPage({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(16000);
  page.on("pageerror", error => errors.push(String(error)));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.goto(origin + (inherited ? "?provider=1" : ""));
  await page.waitForFunction(() => window.huntMimicryNativeV275?.state()?.ready, null, { timeout: 45000 });
  assert.equal(await page.evaluate(() => window.huntMimicryNativeV275.inherited), inherited);
  await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("heading", { name: "Chasse en pause · Carte et sac", exact: true }).waitFor();
  const lure = page.locator('[data-mimicry-gear="audio-decoy"]'), snare = page.locator('[data-mimicry-gear="snare"]');
  await lure.locator("select").selectOption("congo-releve");
  await lure.getByRole("button", { name: "Appels répétés", exact: true }).click();
  await lure.getByRole("button", { name: "Poser au sol", exact: true }).click();
  await snare.locator("select").selectOption("yautja-roar");
  assert.equal(await lure.locator('option[value="congo-guetteur"]').isDisabled(), true);
  assert.equal(await snare.getByRole("button", { name: "Fixer au corps", exact: true }).count(), 0);
  let state = await page.evaluate(() => window.huntMimicryNativeV275.state());
  assert.equal(state.program["audio-decoy"].clipId, "congo-releve");
  assert.equal(state.program["audio-decoy"].placement, "ground");
  assert.equal(state.program.snare.clipId, "yautja-roar");
  checks.push("native pause edits independent programs and locks uncaptured voices");
  await lure.scrollIntoViewIfNeeded(); await page.screenshot({ path: resolve(output, "pause-desktop.png") });
  const pausedAt = state.elapsed;
  await page.setViewportSize({ width: 390, height: 844 });
  await lure.scrollIntoViewIfNeeded(); await page.screenshot({ path: resolve(output, "pause-mobile.png") });
  const mobile = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth,
    elapsed: window.huntMimicryNativeV275.state().elapsed }));
  assert.ok(mobile.scroll <= mobile.width, "native mobile pause has no page-wide horizontal overflow");
  assert.equal(mobile.elapsed, pausedAt); checks.push("native pause freezes simulation and fits the mobile viewport");
  await page.setViewportSize({ width: 1280, height: 960 });
  await page.getByRole("button", { name: "Reprendre", exact: true }).click();
  await page.keyboard.press("3");
  await page.waitForFunction(() => window.huntMimicryNativeV275.state().recordings.some(item => item.accepted));
  state = await page.evaluate(() => window.huntMimicryNativeV275.state());
  assert.ok(state.recordings.some(item => item.name === "mimicry-congo-releve" && item.accepted));
  assert.ok(state.spatial.some(item => item.type === "recording" && item.gain > 0 && item.pan > 0));
  checks.push("native gear input plays the recorded capture through an independently spatialized GameAudio channel");
  if (!inherited) {
  await page.keyboard.press("4");
  await page.waitForFunction(() => window.huntMimicryNativeV275.state().traps.some(trap => trap.kind === "snare" && trap.armed));
  await page.evaluate(() => window.huntMimicryNativeV275.placePrey(true));
  await page.waitForFunction(() => window.huntMimicryNativeV275.state().voices.some(voice => voice.name === "roar" && voice.accepted));
  checks.push("real thrown snare arms and triggers its selected native vocal channel on a living prey");
  await page.locator("canvas.hunt-canvas").screenshot({ path: resolve(output, "deployed-devices.png") });
  await page.keyboard.press("Escape");
  await lure.getByRole("button", { name: "Fixer au corps", exact: true }).click();
  await lure.getByRole("button", { name: "À l’armement", exact: true }).click();
  state = await page.evaluate(() => window.huntMimicryNativeV275.state());
  assert.equal(state.traps.find(trap => trap.kind === "audio-decoy").mimicryV275.configuration.trigger, "repeat");
  assert.ok(state.stops.some(item => item.type === "recording" && item.action === "dispose"));
  checks.push("pause releases active audio and changing the next device leaves its deployed recording unchanged");
  await page.getByRole("button", { name: "Reprendre", exact: true }).click();
  await page.evaluate(() => window.huntMimicryNativeV275.placePrey(false));
  await page.waitForFunction(() => window.huntMimicryNativeV275.runtime.game.arsenal.slots[0].cooldownRemainingSeconds === 0);
  await page.keyboard.press("3");
  await page.waitForFunction(() => window.huntMimicryNativeV275.state().traps.some(trap => trap.mimicryV275.anchor));
  state = await page.evaluate(() => window.huntMimicryNativeV275.state());
  const anchored = state.traps.find(trap => trap.mimicryV275.anchor);
  assert.equal(anchored.mimicryV275.placement, "corpse");
  assert.ok(state.corpses.some(corpse => corpse.id === anchored.mimicryV275.anchor.corpseId));
  checks.push("native corpse attachment uses the real defeated body ledger and the selected program");
  await page.locator("canvas.hunt-canvas").screenshot({ path: resolve(output, "corpse-lure.png") });
  }
  assert.deepEqual(errors, []); report.passed = true;
} catch (error) {
  failure = error; report.failure = String(error);
  if (page) await page.screenshot({ path: resolve(output, "failure.png") }).catch(() => {});
} finally {
  if (page) report.state = await page.evaluate(() => window.huntMimicryNativeV275?.state()).catch(() => null);
  report.assets = { served: [...served], missing: [...missing], visualFidelityVerified: missing.size === 0 };
  await browser?.close(); await new Promise(resolve => server ? server.close(resolve) : resolve());
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ passed: report.passed, checks, missingAssets: missing.size, errors, output, failure: report.failure }, null, 2));
}
if (failure) process.exitCode = 1;
