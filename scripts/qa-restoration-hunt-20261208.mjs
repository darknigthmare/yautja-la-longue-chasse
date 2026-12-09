#!/usr/bin/env node
/** Real HuntCanvas, real controls/art/audio. Instrumentation is read-only and build-local. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { createPinnedNativePublicServerV94 } from "./qa-native-public-server-v94-20261203.mjs";
import { createPinnedNativeAudioServer20261208 } from "./qa-native-audio-server-20261208.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = path.resolve(root, process.env.YAUTJA_RESTORATION_QA_OUTPUT ?? "production/restoration-20261208/hunt");
await mkdir(out, { recursive: true });
const native = createPinnedNativePublicServerV94({ root });
const nativeAudio = await createPinnedNativeAudioServer20261208({ root });
const discovering = process.env.YAUTJA_DISCOVER_ASSETS === "1", requested = new Set();
const errors = [], report = { schema: 1, sourceDate: "2026-12-08", checks: [], captures: [], limitations: ["Software Chromium; no hardware performance or film 1:1 approval."] };
const sourceFiles = ["app/game/HuntCanvas.tsx", "app/game/visionCanvas.ts", "app/game/visionMaterials.ts", "app/game/hunterCloakCanvas.ts", "app/game/huntFacePerformance.ts"];
const initialSourceHashes = Object.fromEntries(await Promise.all(sourceFiles.map(async file => [file, createHash("sha256").update(await readFile(path.join(root, file))).digest("hex")])));
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/restoration-hunt.fixture.tsx"],
  bundle: true, write: false, format: "esm", platform: "browser", jsx: "automatic", outfile: "fixture.js", logLevel: "silent",
  loader: { ".module.css": "local-css" }, external: ["/game/*"], define: { "process.env.NODE_ENV": '"production"' },
  plugins: [{ name: "read-only-hunt-observer", setup(builder) {
    builder.onLoad({ filter: /\/app\/game\/HuntCanvas\.tsx$/ }, async args => {
      let source = await readFile(args.path, "utf8");
      initialSourceHashes["app/game/HuntCanvas.tsx"] = createHash("sha256").update(source).digest("hex");
      source = source.replace('import { createVisionCanvasContext,', 'import { visionCanvasStats, createVisionCanvasContext,');
      source = source.replace('function renderGame(', 'function renderGameMeasured(');
      source += `
function renderGame(...args: Parameters<typeof renderGameMeasured>) {
        const start = performance.now();
        try { return renderGameMeasured(...args); }
        finally {
          const stats = (window as any).__restorationRenderMs ??= {frames:0,total:0,max:0,last:0};
          stats.last = performance.now() - start; stats.total += stats.last; stats.frames++; stats.max = Math.max(stats.max, stats.last);
        }
      }
`;
      const anchor = "    const fixedStep = 1 / 60;";
      assert.equal(source.split(anchor).length, 2);
      source = source.replace(anchor, `
        (window as any).__restorationHuntRead = () => {
          const face = getHuntFacePerformance(game), leap = predatorLeapState(game);
          return { ui: snapshot(game, mission), player: { x:game.player.x,y:game.player.y,grounded:game.player.grounded,
            stamina:game.player.stamina,energy:game.player.energy,maskOn:game.player.maskOn },
            leap: {phase:leap.phase,charge:leap.charge,preview:predatorLeapPreview(game)},
            viewport:{cameraX:game.cameraX,cameraY:game.cameraY??0,width:VIEW_WIDTH,height:VIEW_HEIGHT,floorY:game.world.floorY},
            face: {cue:face.faceCue?.cue,at:face.faceCue?.at,maskFlashAt:face.maskFlashAt,cloakAt:face.cloakAt,cloakFrom:face.cloakFrom,
              audioAge:face.vocalReceipt?.time() ?? null,audioCue:face.vocalReceipt?.cue},
            opening:openingActive, assetsLoaded, visionCache:visionCanvasStats(), render:(window as any).__restorationRenderMs };
        };
      ` + anchor);
      return { contents: source, loader: "tsx", resolveDir: path.dirname(args.path) };
    });
    builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, async args => {
      if (!args.path.startsWith(root) || args.path.includes("/node_modules/")) return;
      const bytes = await readFile(args.path);
      initialSourceHashes[path.relative(root, args.path)] = createHash("sha256").update(bytes).digest("hex");
      return { contents: bytes, loader: args.path.endsWith(".module.css") ? "local-css" : args.path.split(".").pop() };
    });
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;
  if (pathname === "/") { res.writeHead(200, { "Content-Type": "text/html;charset=utf-8" }); res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yautja · vérification intégrée</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#07110e;color:#eef6ef;font:15px system-ui}main{max-width:1180px;margin:auto;padding:16px}button{cursor:pointer}canvas{outline-offset:3px}</style><body><div id="root"></div><script type="module" src="/fixture.js"></script>'); return; }
  if (pathname === "/fixture.js") { res.writeHead(200, { "Content-Type": "text/javascript" }); res.end(js.contents); return; }
  if (pathname === "/fixture.css") { res.writeHead(200, { "Content-Type": "text/css" }); res.end(css?.contents ?? ""); return; }
  if (pathname.startsWith("/game/")) requested.add("public" + pathname);
  if (discovering && pathname.startsWith("/game/")) { res.writeHead(404); res.end(); return; }
  if (await nativeAudio.serve(req, res)) return;
  if (await native.serve(req, res)) return;
  res.writeHead(404); res.end();
});
server.listen(0, "127.0.0.1"); await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH ?? "/tmp/chromium", args: ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required", "--in-process-gpu", "--no-zygote", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 980 } });
page.setDefaultTimeout(15000);
page.on("pageerror", error => errors.push(error.message)); native.observe(page, base);
const read = () => page.evaluate(() => window.__restorationHuntRead());
const shot = async name => {
  const data = await page.locator(".hunt-canvas").evaluate(canvas => canvas.toDataURL("image/png"));
  const bytes = Buffer.from(data.split(",")[1], "base64");
  await writeFile(path.join(out, name + ".png"), bytes);
  report.captures.push({ file: name + ".png", sha256: createHash("sha256").update(bytes).digest("hex") });
};
const check = (name, details = {}) => { report.checks.push({ name, status: "PASS", ...details }); console.log("PASS " + name); };
try {
  await page.goto(base, { timeout: 240000 }); await page.bringToFront();
  await page.getByRole("button", { name: "Commencer la chasse", exact: true }).waitFor({ timeout: 240000 });
  if (discovering) { report.status = "ASSET_DISCOVERY"; throw new Error("ASSET_DISCOVERY_COMPLETE"); }
  assert.deepEqual(errors, []); native.assertSuccessful(); check("native asset preload", { assets: native.evidence().assets.length });
  await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click();
  await page.waitForFunction(() => window.__restorationHuntRead().ui.elapsed > .1);
  await page.locator(".hunt-canvas").focus();
  await shot("01-natural-hunt");
  console.log("NATURAL " + JSON.stringify((await read()).render));
  for (const mode of ["thermal", "electro", "predtech", "normal"]) {
    await page.keyboard.press("KeyF", {delay: 40});
    await page.waitForFunction(mode => window.__restorationHuntRead().ui.visionMode === mode, mode, {timeout: 60000});
    const state = await read(); console.log("VISION " + mode + " " + JSON.stringify({render:state.render, cache:state.visionCache}));
    if (mode === "thermal") await shot("02-thermal-hunt");
  }
  check("all four visions through real bound control");
  const start = await read();
  await page.locator(".hunt-canvas").evaluate(canvas => canvas.scrollIntoView({block:"center"}));
  const box = await page.locator(".hunt-canvas").boundingBox();
  await page.mouse.move(box.x + (start.player.x + 300 - start.viewport.cameraX) / start.viewport.width * box.width,
    box.y + (start.viewport.floorY - start.viewport.cameraY - 5) / start.viewport.height * box.height);
  await page.keyboard.down("KeyB");
  await page.waitForFunction(() => window.__restorationHuntRead().leap.phase === "aim" && window.__restorationHuntRead().leap.charge > .4);
  await page.waitForFunction(() => window.__restorationHuntRead().leap.preview?.valid === true);
  await shot("03-leap-preview");
  await page.keyboard.up("KeyB");
  await page.waitForFunction(() => window.__restorationHuntRead().leap.phase === "flight");
  const flight = await read();
  assert.ok(flight.player.stamina < start.player.stamina); assert.equal(flight.player.grounded, false);
  await shot("04-leap-flight");
  await page.waitForFunction(() => window.__restorationHuntRead().player.grounded && window.__restorationHuntRead().leap.phase !== "flight", null, { timeout: 15000 });
  const landed = await read(); assert.ok(Math.abs(landed.player.x - start.player.x) > 40);
  check("charged leap, real displacement and landing", { from: start.player, inFlight: flight.player, landing: landed.player });
  await page.getByText("Équipement et techniques", { exact: true }).click();
  const previousFlash = (await read()).face.maskFlashAt ?? -1;
  await page.getByRole("button", { name: "Flash biomask", exact: true }).click();
  await page.waitForFunction(previous => window.__restorationHuntRead().face.maskFlashAt > previous, previousFlash);
  check("manual optics event reaches the real face runtime", { previousFlash, manualFlash: (await read()).face.maskFlashAt });
  const cloak = page.getByRole("button", { name: /^Camouflage, raccourci/ });
  await cloak.click(); await page.waitForFunction(() => window.__restorationHuntRead().ui.cloaked);
  await shot("05-cloak-transition");
  await page.getByRole("button", { name: /^Visible, raccourci/ }).click();
  await page.waitForFunction(() => !window.__restorationHuntRead().ui.cloaked);
  check("cloak and decloak use real control events");
  await page.getByRole("button", { name: /^Retirer masque/ }).click();
  await page.getByRole("button", { name: "Rugissement", exact: true }).click();
  await page.waitForFunction(() => window.__restorationHuntRead().face.audioCue === "roar" && window.__restorationHuntRead().face.audioAge !== null);
  const voice = await read(); assert.equal(voice.face.cue, "roar");
  await shot("06-roar-open-face");
  await page.keyboard.press("Escape"); await page.waitForFunction(() => window.__restorationHuntRead().ui.paused);
  assert.equal((await read()).face.audioAge, null);
  check("owned roar receipt and immediate pause cancellation", { voice: voice.face });
  assert.deepEqual(errors, []); native.assertSuccessful(); nativeAudio.assertSuccessful();
  report.status = "PASS";
} catch (error) {
  if (discovering && error.message === "ASSET_DISCOVERY_COMPLETE") { report.status = "ASSET_DISCOVERY"; }
  else { report.status = "FAIL"; report.failure = String(error.stack ?? error); console.error(report.failure); process.exitCode = 1; }
  await page.screenshot({ path: path.join(out, "failure.png"), fullPage: true }).catch(() => {});
} finally {
  await writeFile(path.join(out, "requested-assets.json"), JSON.stringify([...requested], null, 2));
  report.finalState = await read().catch(() => null);
  report.errors = errors; report.native = native.evidence(); report.audio = nativeAudio.evidence();
  report.sourceHashes = initialSourceHashes;
  report.bundleSha256 = createHash("sha256").update(js.contents).digest("hex");
  await writeFile(path.join(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close(); await new Promise(resolve => server.close(resolve));
}
