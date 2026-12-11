/** Native Crossbolt placement, paid shot and spectral evidence. No drawing
 * replacement or synthetic image is used. Historical V280 proofs stay intact. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(process.env.QA_PHG_CROSSBOLT_V282_OUT ?? resolve(root, "production/phg-mimicry-arsenal-20261210/v282/art/native-render"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceHashes = {}, served = new Map(), missing = new Set(), errors = [];
sourceHashes["scripts/qa-phg-crossbolt-v282.mjs"] = sha(await readFile(fileURLToPath(import.meta.url)));
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/phg-crossbolt-v282.fixture.jsx"],
  bundle: true, write: false, format: "esm", platform: "browser", jsx: "automatic", target: "es2022",
  outfile: "/tmp/phg-crossbolt-v282/fixture.js", loader: { ".css": "empty", ".module.css": "empty" },
  define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent",
  plugins: [{ name: "native-crossbolt-observation", setup(builder) {
    builder.onLoad({ filter: /\.(tsx?|jsx?|json)$/ }, async args => {
      if (!args.path.startsWith(root) || args.path.includes("/node_modules/")) return;
      let contents = await readFile(args.path, "utf8");
      sourceHashes[args.path.slice(root.length)] = sha(contents);
      if (args.path === resolve(root, "app/game/HuntCanvas.tsx")) {
        const marker = "  let lastTime = 0;\n  let lastCue: ModularHunterCanvasFrame";
        assert.equal(contents.split(marker).length, 2, "unique native compositor observation hook");
        contents = contents.replace(marker,
          "  window.__crossboltNativeV282 = {game, bank, context};\n" + marker);
        contents += `\nexport const qaCrossboltNativeV282 = {playerWeapon, updatePlayer, updatePlayerWeaponMechanics,
          selectWeaponSlot, interruptPlayerWeapons, drawHunterProjectile,
          createVisionCanvasContext, quietInput() { return {keyboardHeld:new Set(), touchHeld:new HuntHeldControls(),
          gamepadHeld:new Set(), pressed:new Set(), previousGamepadButtons:[], activeGamepadIndex:null,
          gamepadNeedsNeutral:true, gamepadDialogActions:[], pointerScreen:null}; }};\n`;
      }
      return { contents, loader: extname(args.path).slice(1), resolveDir: dirname(args.path) };
    });
  } }, { name: "case-sensitive-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
      args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")) }));
  } }],
});
stop();
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")).contents;
if (process.env.QA_PHG_CROSSBOLT_COMPILE_ONLY === "1") {
  console.log(JSON.stringify({ compiled: true, browserExecuted: false, sourceFiles: Object.keys(sourceHashes).length,
    bundleSha256: sha(js) })); process.exit(0);
}
const publicRoot = await realpath(resolve(root, "public"));
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
    if (path === "/") { res.setHeader("content-type", "text/html"); res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#182127}canvas{display:block}</style><canvas></canvas><script type="module" src="/fixture.js"></script>'); return; }
    if (path === "/fixture.js") { res.setHeader("content-type", "text/javascript"); res.end(js); return; }
    if (path === "/favicon.ico") { res.writeHead(204); res.end(); return; }
    if (!/^\/(game|assets|audio|sprites)\//.test(path) || path.includes("\\")) throw Error("Invalid asset path");
    const target = await realpath(resolve(publicRoot, "." + path));
    if (!target.startsWith(publicRoot + sep)) throw Error("Asset outside public root");
    const bytes = await readFile(target); served.set(path, { bytes: bytes.length, sha256: sha(bytes) });
    res.setHeader("content-type", ({ ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json" })[extname(target)] ?? "application/octet-stream"); res.end(bytes);
  } catch { missing.add((req.url ?? "").split("?")[0]); res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser, failure;
const final = { schemaVersion: 1, capturedAt: new Date().toISOString(), sourceHashes, bundleSha256: sha(js),
  humanArtReviewGranted: false, passed: false };
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  final.browser = browser.version();
  const page = await browser.newPage({ viewport: { width: 2048, height: 900 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(error.message));
  page.on("crash", () => errors.push("Chromium page crashed"));
  const origin = `http://127.0.0.1:${server.address().port}`;
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.goto(origin);
  const report = await page.evaluate(() => window.runCrossboltV282());
  Object.assign(final, report);
  const checks = [
    { name: "all thirty-six carried cases and four native projectile visions rendered", pass: report.cases.length === 36 && report.flights.length === 4 },
    { name: "all native body and equipment assets loaded", pass: !missing.size && !report.missingAssets.length },
    { name: "the new source bytes are the pinned native PNG", pass: served.get(report.component.src)?.sha256 === report.component.sha256 && served.get(report.component.src)?.bytes === report.component.bytes },
    { name: "loaded, empty, compact and remote cases paint exactly the required component count", pass: report.cases.every(row => row.componentDraws === Number(row.expectedLoaded)) },
    { name: "the real painted tip remains at the unchanged gun muzzle", pass: report.cases.filter(row => row.expectedLoaded).every(row => row.tipMuzzleError !== null && row.tipMuzzleError < .0001) },
    { name: "complete native silhouettes stay visible and inside the shared hunter canvas", pass: report.cases.every(row => row.visible > 10000 && row.border === 0) },
    { name: "one real native shot pays one round and emits one projectile", pass: report.lifecycle.paidAmmo === report.lifecycle.startAmmo - 1 && report.cases.find(row => row.label === "cycle-fired").projectiles === 1 },
    { name: "native cooldown restores the loaded bolt while the previous shot remains alive", pass: report.lifecycle.reloadSteps > 0 && report.lifecycle.liveAfterReload === 1 && report.cases.find(row => row.label === "cycle-reloaded").componentDraws === 1 },
    { name: "the last round stays empty after its native cooldown", pass: report.cases.find(row => row.label === "cycle-dry").ammo === 0 && report.cases.find(row => row.label === "cycle-dry").componentDraws === 0 },
    { name: "an empty real magazine stays empty before rearm, during rearm and after both interruptions", pass: ["empty", "rearming", "half", "pause", "switch", "restarted"]
      .every(stage => { const row = report.cases.find(item => item.label === `cycle-magazine-${stage}`);
        return row?.componentDraws === 0 && row.mechanism?.magazineRemaining === 0 && row.ammo > 0; }) },
    { name: "the paid three-shot cycle restores one bolt only after the actual magazine rearm completes", pass:
      report.lifecycle.magazinePaidAmmo === report.lifecycle.startAmmo - 3 &&
      report.cases.find(row => row.label === "cycle-magazine-ready")?.componentDraws === 1 &&
      report.cases.find(row => row.label === "cycle-magazine-ready")?.mechanism?.reloadRemainingSeconds === 0 &&
      report.cases.find(row => row.label === "cycle-magazine-ready")?.projectiles === 3 },
    { name: "this model's zero deployment delay keeps a loaded weapon ready immediately after switching", pass:
      report.cases.find(row => row.label === "cycle-switched-loaded")?.componentDraws === 1 &&
      report.cases.find(row => row.label === "cycle-switched-loaded")?.mechanism?.deployment < 1 &&
      report.cases.find(row => row.label === "cycle-switch-settled")?.componentDraws === 1 &&
      report.cases.find(row => row.label === "cycle-switch-settled")?.ammo === report.lifecycle.magazinePaidAmmo },
    { name: "carried drawing never changes ammunition, projectile simulation or the shot cooldown", pass: report.cases.every(row => row.combatUnchangedByRendering) },
    { name: "zero and maximum presentation recoil cannot bypass the native shot cooldown", pass: report.lifecycle.recoilGuards.length === 2 &&
      report.lifecycle.recoilGuards.every(row => row.cooldown > 0 && row.unchanged) },
    { name: "actual spectral wrappers visibly process loaded versus empty pixels", pass: report.differences.length === 3 && report.differences.every(row => row.changedPixels > 0) },
    { name: "all four projectile visions paint the same PNG exactly once with its tip at the paid native point", pass: report.flights.every(row => row.componentDraws === 1 && row.visible > 0 && row.border === 0 && row.tipError !== null && row.tipError < .0001 && row.projectileUnchanged) },
    { name: "no browser exception", pass: errors.length === 0 },
  ];
  final.changedInputs = [];
  for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) final.changedInputs.push(path);
  checks.push({ name: "every bundled source remained stable during the proof", pass: final.changedInputs.length === 0 });
  final.checks = checks; final.passed = checks.every(row => row.pass);
  await mkdir(output, { recursive: true });
  await page.screenshot({ path: resolve(output, "crossbolt-native.png"), fullPage: true });
  assert.ok(final.passed, "Every native Crossbolt placement and lifecycle gate must pass");
} catch (error) { failure = error; final.failure = String(error); final.passed = false; }
finally {
  try { await browser?.close(); } catch (error) {
    errors.push("Browser cleanup: " + String(error));
    failure ??= error; final.failure ??= "Browser cleanup: " + String(error); final.passed = false;
  }
  await new Promise(resolve => server.close(resolve));
  Object.assign(final, { served: Object.fromEntries([...served].sort()), missing: [...missing].sort(), errors });
  await mkdir(output, { recursive: true }); await writeFile(resolve(output, "report.json"), JSON.stringify(final, null, 2) + "\n");
  console.log(JSON.stringify({ output, passed: final.passed, cases: final.cases?.length ?? 0, assets: served.size,
    missing: final.missing, failure: final.failure, checks: final.checks }));
}
if (failure) throw failure;
