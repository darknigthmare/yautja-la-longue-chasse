import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { createPinnedNativePublicServerV94 } from "./qa-native-public-server-v94-20261203.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, process.env.YAUTJA_NATIVE_CONTINUITY_OUTPUT ?? "production/continuity-20261208-v271/native");
await mkdir(out, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex"), sources = {};
const bundle = await build({
  absWorkingDir: root, entryPoints: ["tests/browser/yautja-native-continuity-v271.fixture.tsx"], bundle: true, write: false, metafile: true,
  external: ["/game/*"],
  jsx: "automatic", platform: "browser", target: "es2022", outfile: "/tmp/yautja-native-qa-v271/fixture.js", logLevel: "silent",
  plugins: [{ name: "capture-executed-source", setup(builder) {
    builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
      if (!args.path.startsWith(root + "/") || args.path.includes("/node_modules/")) return;
      const bytes = readFileSync(args.path); sources[relative(root, args.path)] = sha(bytes);
      const extension = args.path.split(".").pop(); return { contents: bytes, loader: extension === "css" ? (args.path.endsWith(".module.css") ? "local-css" : "css") : extension };
    });
  } }, { name: "case-sensitive-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")) }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
for (const path of ["scripts/qa-yautja-native-continuity-v271.mjs", "scripts/qa-native-public-server-v94-20261203.mjs"]) sources[path] = sha(readFileSync(resolve(root, path)));
const native = createPinnedNativePublicServerV94({ root });
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#101b19;color:#dfeadc;font:16px system-ui}h1,p{margin:12px 20px}canvas{display:block;max-width:100%}</style><link rel="stylesheet" href="/fixture.css"><h1>V271 · continuité du personnage natif</h1><p>Compositeur réel, petite scène Three, ressources natives. Banc technique ciblé.</p><script src="/fixture.js"></script></html>';
const server = createServer(async (req, res) => {
  if (await native.serve(req, res)) return;
  const path = (req.url ?? "/").split("?")[0];
  if (!["/", "/fixture.js", "/fixture.css"].includes(path)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" : "text/html" });
  res.end(path === "/fixture.js" ? js.contents : path === "/fixture.css" ? css?.contents ?? "" : html);
});
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
const origin = `http://127.0.0.1:${server.address().port}`;
const report = { schema: 1, createdAt: new Date().toISOString(), scope: "V271 actual modular Canvas factory, actual Web Audio receipts and actual Three/WebGL scene on a deterministic 32x32 test map.",
  limitations: ["Not two full Isles clients, a multiplayer transport test or a campaign playthrough.", "A deterministic authored test map and scripted events isolate optical and face continuity; no target-device FPS claim.", "Original provisional vocal synthesis, native artwork preserved; no 1:1 franchise certification."],
  sourceSha256: sources, bundleSha256: sha(js.contents), checks: [], captures: [], errors: [], warnings: [] };
const check = async (name, run) => { try { const evidence = await run(); report.checks.push({ name, status: "PASS", evidence }); console.log("PASS " + name); } catch (error) { report.checks.push({ name, status: "FAIL", error: String(error) }); throw error; } };
let browser, page, failure;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required", "--in-process-gpu", "--no-zygote", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  report.browser = browser.version();
  page = await browser.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 1 });
  native.observe(page, origin);
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") report.errors.push(message.text()); if (message.type() === "warning") report.warnings.push(message.text()); });
  await page.goto(origin); await page.waitForFunction(() => window.nativeContinuityQA);
  await check("native dead face releases a real audible expression and stays still across three spontaneous blink periods", async () => {
    const result = await page.evaluate(() => window.nativeContinuityQA.faceLifecycle());
    assert.deepEqual(result.missing, []); assert.equal(result.source, "synth"); assert.ok(result.speakingAge >= .7 && result.speakingAge < 2.1);
    assert.ok(result.speaking.changed > 20); assert.equal(result.deathStartsContinuously.changed, 0); assert.ok(result.deathSettles.changed > 20);
    for (const observation of result.stillness) assert.equal(observation.changed, 0, `dead face moved at ${observation.seconds}`);
    assert.equal(result.oldReceiptExpired, true); assert.equal(result.revivedWithoutOldVoice.changed, 0);
    assert.ok(result.freshVoice.changed > 20); assert.ok(result.freshAge > .5); assert.equal(result.unchangedProfile, true);
    return result;
  });
  for (const mask of ["jungle", "city", "feral"]) {
    await check(`native ${mask} optics obey real contours, lifecycle cancellation and spectral mapping`, async () => {
      const result = await page.evaluate(mask => window.nativeContinuityQA.nativeOptics(mask), mask);
      assert.deepEqual(result.missing, []);
      for (const key of ["baseline", "paused", "resumed", "removed", "reequipped", "dead", "revived"]) { assert.equal(result[key].count, 0, key); assert.equal(result[key].intensity, 0, key); }
      for (const active of [result.active, result.fresh]) {
        if (mask === "feral") { assert.equal(active.count, 0); assert.equal(active.intensity, 0); }
        else { assert.ok(active.count > 4); assert.ok(active.intensity > 0); }
      }
      for (const mode of result.spectral) { assert.equal(mode.count, 0); assert.equal(mode.intensity, 0); }
      return result;
    });
    await check(`real Isles shader preserves ${mask} emission under full camouflage and releases its textures`, async () => {
      const result = await page.evaluate(mask => window.nativeContinuityQA.sceneOptics(mask), mask);
      assert.equal(result.active.stats.hunterReady, true); assert.equal(result.active.stats.hunterMissing, 0);
      assert.equal(result.active.visual.native, true); assert.equal(result.active.visual.cloaked, 1); assert.equal(result.active.visual.opticsTexture, true);
      if (mask === "feral") { assert.equal(result.active.visual.optics, 0); assert.equal(result.emittedPixels.changed, 0); }
      else { assert.ok(result.active.visual.optics > 0); assert.ok(result.emittedPixels.changed > 4); assert.ok(result.emittedPixels.redIncreased > 2); }
      for (const mode of result.modes) { assert.equal(mode.visual.optics, 0); if (mode.vision === "thermal") assert.ok(mode.coldBlue > 1000); }
      for (const state of [result.pause, result.removed, result.death]) assert.equal(state.optics, 0);
      assert.equal(result.afterDispose.resources.closed, true); assert.equal(result.afterDispose.resources.resources, 0); assert.equal(result.afterDispose.resources.scopes, 0);
      assert.equal(result.unchangedProfile, true); return result;
    });
  }
  report.changedDuringRun = [];
  for (const [file, hash] of Object.entries(sources)) if (sha(await readFile(resolve(root, file))) !== hash) report.changedDuringRun.push(file);
  assert.deepEqual(report.changedDuringRun, []); native.assertSuccessful(); assert.deepEqual(report.errors, []); assert.deepEqual(report.warnings, []);
} catch (error) {
  failure = error; report.failure = String(error.stack ?? error); console.error(report.failure);
  try { await page.screenshot({ path: resolve(out, "failure.png") }); } catch { /* browser failure still retains its report */ }
} finally {
  try {
    const names = await page.evaluate(() => window.nativeContinuityQA.captures());
    for (const name of names) { const data = await page.evaluate(name => window.nativeContinuityQA.capture(name), name); const bytes = Buffer.from(data.split(",")[1], "base64"); await writeFile(resolve(out, name + ".png"), bytes); report.captures.push({ file: name + ".png", sha256: sha(bytes) }); }
  } catch (error) { report.captureFailure = String(error); if (!failure) failure = error; }
  report.assets = native.evidence(); report.status = failure ? "FAIL" : "PASS"; report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close(); await new Promise(ok => server.close(ok));
}
if (failure) process.exitCode = 1; else console.log(JSON.stringify({ status: "PASS", checks: report.checks.length, output: out }));
