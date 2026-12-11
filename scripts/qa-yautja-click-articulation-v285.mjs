import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { createPinnedNativePublicServerV94 } from "./qa-native-public-server-v94-20261203.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, process.env.FACE_QA_OUTPUT ?? "production/phg-mimicry-arsenal-20261211/v285/faces/browser");
await mkdir(out, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex"), sources = {};
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/yautja-click-articulation-v285.fixture.ts"],
  bundle: true, write: false, platform: "browser", target: "es2022", logLevel: "silent",
  plugins: [{ name: "hash-executed-sources", setup(builder) {
    builder.onLoad({ filter: /\.[cm]?[jt]sx?$/ }, args => {
      if (!args.path.startsWith(root + "/") || args.path.includes("/node_modules/")) return;
      const bytes = readFileSync(args.path); sources[relative(root, args.path)] = sha(bytes);
      return { contents: bytes, loader: args.path.endsWith(".ts") ? "ts" : "js" };
    });
  } }],
});
const js = bundle.outputFiles[0].contents;
for (const path of ["scripts/qa-yautja-click-articulation-v285.mjs", "scripts/qa-native-public-server-v94-20261203.mjs"])
  sources[path] = sha(readFileSync(resolve(root, path)));
const native = createPinnedNativePublicServerV94({ root });
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>V285 · articulation des clics</title><style>body{margin:20px;background:#0c1714;color:#e3eedb;font:15px system-ui}h1{font-size:25px}button{padding:10px 18px;font:inherit;background:#345f42;color:#fff;border:1px solid #8eae90;border-radius:4px}canvas{display:block;max-width:100%;height:auto}#live{position:absolute;right:25px;top:10px;width:210px;height:184px}#comparison{margin-top:24px}</style>
  <div id="root"></div><script src="/fixture.js"></script></html>`;
const server = createServer(async (req, res) => {
  if (await native.serve(req, res)) return;
  const script = req.url === "/fixture.js";
  res.writeHead(200, { "content-type": script ? "text/javascript" : "text/html;charset=utf-8" }); res.end(script ? js : html);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`, errors = [], checks = [];
const report = { createdAt: new Date().toISOString(), scope: "Small native Canvas fixture and actual Web Audio. No full gameplay or film-accuracy certification.",
  sourceSha256: sources, bundleSha256: sha(js), checks };
let browser, failure;
const check = async (name, action) => {
  try { const evidence = await action(); checks.push({ name, status: "pass", evidence }); console.log("PASS", name); }
  catch (error) { checks.push({ name, status: "fail", error: String(error) }); throw error; }
};
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--autoplay-policy=no-user-gesture-required"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 1360 }, deviceScaleFactor: 1 });
  native.observe(page, origin); page.on("pageerror", error => errors.push(String(error)));
  await page.goto(origin); await page.waitForFunction(() => window.yautjaClickQA?.ready);
  await check("four native heads visibly articulate actual accents and become neutral in their silent gap", async () => {
    const result = await page.evaluate(() => window.yautjaClickQA.comparison);
    for (const row of result.rows) {
      assert.ok(row.attack.before < .01 && row.attack.after > .35, JSON.stringify(row));
      assert.ok(row.silence.before > .35); assert.equal(row.silence.after, 0);
      assert.ok(row.attack.changedPixels > 20 && row.silence.changedPixels > 20);
    }
    await writeFile(resolve(out, "native-four-family-click-sync.png"), Buffer.from(result.png.split(",")[1], "base64"));
    return { clockKind: result.clockKind, rows: result.rows };
  });
  await check("actual offline audio contains four attacks with matching received articulation and three silent rests", async () => {
    const result = await page.evaluate(() => window.yautjaClickQA.offline());
    await writeFile(resolve(out, "four-original-synthetic-clicks.wav"), Buffer.from(result.wavBase64, "base64"));
    const evidence = { ...result }; delete evidence.wavBase64;
    await writeFile(resolve(out, "offline-audio-and-face-trace.json"), JSON.stringify(evidence, null, 2) + "\n");
    assert.equal(result.source, "synth");
    for (const time of [.018, .178, .388, .688]) {
      const face = result.marked.find(row => row.requestedTime === time);
      assert.ok(face.jawOpen > .34, JSON.stringify(face));
      assert.ok(Math.abs(face.audioAge - face.actualTime) < 1e-9);
      assert.ok(result.acousticWindows.find(row => row.time === time).rms > .0001);
    }
    // At .130 s the 10 ms window still includes the lowpass tail immediately
    // after the source stopped at .125 s. Preserve its measured energy; it is
    // not mathematical silence. The .145 s window checks the actual silence.
    assert.equal(result.marked.find(row => row.requestedTime === .13).jawOpen, 0);
    const tail = result.acousticWindows.find(row => row.time === .13).rms;
    assert.ok(tail >= 0 && tail < .00001, `short native filter tail exceeds the explicit RMS limit: ${tail}`);
    for (const time of [.145, .32, .54]) {
      assert.equal(result.marked.find(row => row.requestedTime === time).jawOpen, 0);
      assert.equal(result.acousticWindows.find(row => row.time === time).rms, 0);
    }
    assert.equal(result.trace.at(-1).jawOpen, 0);
    return { scope: result.scope, sampleRate: result.sampleRate, renderedSeconds: result.renderedSeconds,
      marked: result.marked, acousticWindows: result.acousticWindows };
  });
  await check("the live button delivers one real synthetic receipt and returns its rendered face to rest", async () => {
    await page.locator("#play-click").click();
    await page.waitForFunction(() => ["done", "error"].includes(window.yautjaClickQA.liveResult.status), null, { timeout: 10000 });
    const result = await page.evaluate(() => window.yautjaClickQA.liveResult);
    assert.equal(result.status, "done", result.error); assert.equal(result.source, "synth");
    assert.ok(result.trace.some(row => row.jawOpen > .2));
    assert.equal(result.trace.at(-1).jawOpen, 0);
    const gaps = result.trace.filter(row => row.audioAge !== null && row.audioAge > .50 && row.audioAge < .64);
    assert.ok(gaps.length > 0); assert.ok(gaps.every(row => row.jawOpen === 0));
    await writeFile(resolve(out, "live-received-click-trace.json"), JSON.stringify(result, null, 2) + "\n");
    await page.screenshot({ path: resolve(out, "native-click-review.png"), fullPage: true });
    return { source: result.source, sampledFrames: result.trace.length, peakJawOpen: Math.max(...result.trace.map(row => row.jawOpen)),
      silentGapFrames: gaps.length, finalJawOpen: result.trace.at(-1).jawOpen };
  });
  native.assertSuccessful(); assert.deepEqual(errors, []);
  assert.ok(Object.entries(sources).every(([path, hash]) => sha(readFileSync(resolve(root, path))) === hash), "executed sources must remain unchanged during the run");
} catch (error) { failure = error; report.failure = String(error); }
finally {
  report.assets = native.evidence(); report.browserErrors = errors; report.status = failure ? "fail" : "pass";
  await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
if (failure) throw failure;
console.log(JSON.stringify({ status: "pass", checks: checks.length, output: out }));
