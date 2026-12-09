/** Native rig review: all six authored morphologies, both facings, five leap phases. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { createPinnedNativePublicServerV94 } from "./qa-native-public-server-v94-20261203.mjs";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const out = resolve(root, process.env.PREDATOR_LEAP_REPORT_DIR ?? "production/restoration-20261208/leap-review");
const assetsMode = process.argv.includes("--assets");
const paths = ["app/game/systems/predatorLeap.ts", "app/game/systems/predatorLeapHunt.ts", "app/game/hunterLeapPose.ts",
  "app/game/HunterRigPreview.tsx", "app/game/hunterRig.ts", "tests/browser/predator-leap.fixture.tsx", "scripts/qa-predator-leap.mjs"];
const hashes = Object.fromEntries(await Promise.all(paths.map(async path => [path, createHash("sha256").update(await readFile(resolve(root, path))).digest("hex")])));
if (assetsMode) {
  const bundle = await build({ absWorkingDir: root, stdin: { contents: `
    import React from "react"; import {renderToStaticMarkup} from "react-dom/server";
    import {LeapReviewRow,LEAP_REVIEW_MORPHS} from "./tests/browser/predator-leap.fixture";
    export const markup=LEAP_REVIEW_MORPHS.map(morph=>renderToStaticMarkup(React.createElement(LeapReviewRow,{morph,facing:1}))).join("");
    export {hunterBodyPartPath,HUNTER_BODY_PART_IDS} from "./app/game/hunterVisuals";
  `, resolveDir: root, loader: "tsx" }, bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic",
    loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom", "react-dom/client", "react-dom/server"], logLevel: "silent" });
  const module = { exports: {} };
  runInNewContext(bundle.outputFiles[0].text, { module, exports: module.exports, require: createRequire(import.meta.url) });
  const found = new Set([...module.exports.markup.matchAll(/(?:src|href)="(\/game\/[^"?]+)(?:\?[^" ]*)?"/g)].map(match => "public" + match[1]));
  // Head raster may be rendered in a Canvas by the facial layer, not an <img>.
  for (const morph of ["classic", "elder", "super", "feral", "huntress", "young"]) for (const part of module.exports.HUNTER_BODY_PART_IDS) {
    const source = module.exports.hunterBodyPartPath(morph, part, "reference"); if (source?.startsWith("/game/")) found.add("public" + source);
  }
  const destination = process.env.PREDATOR_LEAP_ASSET_LIST ?? "/tmp/yautja-leap-assets.json";
  await writeFile(destination, JSON.stringify([...found].sort(), null, 2));
  console.log(JSON.stringify({ file: destination, assets: found.size }));
  process.exit(0);
}

await mkdir(out, { recursive: true });
const native = createPinnedNativePublicServerV94({ root });
const capturedSources = {};
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/predator-leap.fixture.tsx"],
  bundle: true, write: false, platform: "browser", jsx: "automatic", target: "es2022", outfile: "fixture.js", logLevel: "silent",
  plugins: [{ name: "capture-executed-source", setup(builder) {
    builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, async args => {
      if (!args.path.startsWith(root + "/") || args.path.includes("/node_modules/")) return;
      const bytes = await readFile(args.path);
      capturedSources[relative(root, args.path)] = createHash("sha256").update(bytes).digest("hex");
      const extension = args.path.split(".").pop();
      return { contents: bytes, resolveDir: dirname(args.path),
        loader: extension === "css" ? (args.path.endsWith(".module.css") ? "local-css" : "css") : extension };
    });
  } }] });
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
assert.ok(capturedSources["tests/browser/predator-leap.fixture.tsx"] && capturedSources["app/game/hunterLeapPose.ts"], "The executed production sources must be captured");
const bundleSha256 = createHash("sha256").update(js.contents).digest("hex");
const cssBundleSha256 = css ? createHash("sha256").update(css.contents).digest("hex") : null;
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bond Yautja</title><link rel="stylesheet" href="/fixture.css"><style>
body{margin:0;background:#111b19;color:#e4ede7;font:14px system-ui}main{padding:24px;max-width:1320px;margin:auto}h1{font-size:24px;margin:0 0 8px}p,footer{color:#b0c1b6}nav{display:flex;align-items:center;gap:20px;margin:22px 0}button,select{font:inherit;padding:8px}.poses{display:grid;grid-template-columns:repeat(5,256px);gap:8px}figure{margin:0}.rig{position:relative;width:256px;height:384px;background:linear-gradient(180deg,#1d2c28,#23392e);overflow:visible}.ground{position:absolute;left:0;right:0;top:366px;border-top:1px dashed #b6cba580;pointer-events:none}figcaption{text-align:center;padding:12px}footer{margin-top:22px;font-size:12px}
</style><body><div id="root"></div><script src="/fixture.js"></script></body></html>`;
const server = createServer(async (req, res) => {
  if (req.url?.split("?")[0] === "/") { res.writeHead(200, { "Content-Type": "text/html;charset=utf-8" }); res.end(html); }
  else if (req.url === "/fixture.js") { res.writeHead(200, { "Content-Type": "text/javascript" }); res.end(js.contents); }
  else if (req.url === "/fixture.css") { res.writeHead(200, { "Content-Type": "text/css" }); res.end(css?.contents ?? ""); }
  else if (!await native.serve(req, res)) { res.writeHead(404); res.end(); }
});
let browser, failure;
const results = [], captures = [], errors = [];
try {
  await new Promise((ok, fail) => { server.once("error", fail); server.listen(0, "127.0.0.1", ok); });
  const origin = "http://127.0.0.1:" + server.address().port;
  for (const morph of ["classic", "elder", "super", "feral", "huntress", "young"]) {
    // Each native morphology has many independent source rasters. A fresh
    // renderer bounds decoded-image memory without changing production art or poses.
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH ?? "/tmp/chromium", headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
    const page = await browser.newPage({ viewport: { width: 1380, height: 680 } });
    page.setDefaultTimeout(45000);
    page.on("pageerror", error => errors.push(error.message));
    native.observe(page, origin);
    await page.goto(`${origin}/?morph=${morph}`);
    for (const facing of [1, -1]) {
      if (await page.locator("[data-leap-poses]").getAttribute("data-facing") !== String(facing)) await page.locator("[data-leap-facing]").click();
      await native.ready(page);
      await page.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))));
      assert.equal(await page.locator("[data-leap-poses]").getAttribute("data-morph"), morph);
      assert.equal(await page.locator("[data-leap-index]").count(), 5);
      for (let index = 0; index < 5; index++) {
        const figure = page.locator(`[data-leap-index="${index}"]`);
        for (const slot of ["body-torso", "body-thigh-front", "body-thigh-back", "body-foot-front", "body-foot-back", "caster-muzzle"])
          assert.ok(await figure.locator(`[data-rig-slot="${slot}"]`).count() > 0, `${morph}/${facing}/${index}/${slot}`);
      }
      const transforms = await page.locator('[data-rig-slot="body-torso"]').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).transform));
      assert.ok(new Set(transforms).size > 3, "The leap phases must actually articulate the torso");
      const file = `${morph}-${facing === 1 ? "right" : "left"}.png`;
      await page.locator("main").screenshot({ path: resolve(out, file) }); captures.push(file);
      const renderSurfaces = await page.locator("canvas").evaluateAll(nodes => nodes.map(node => ({ width: node.width, height: node.height })));
      results.push({ morph, facing, phases: 5, nativePiecesPresent: true, torsoTransforms: transforms, renderSurfaces });
    }
    await browser.close(); browser = undefined;
    console.log(JSON.stringify({ morphologyReviewed: morph, captures: results.length }));
  }
  assert.deepEqual(errors, []);
  const evidence = native.evidence();
  assert.deepEqual(evidence.serverErrors, []); assert.deepEqual(evidence.httpErrors, []);
} catch (error) { failure = String(error.stack ?? error); }
finally {
  await browser?.close(); await new Promise(ok => server.close(ok));
  await writeFile(resolve(out, "verification.json"), JSON.stringify({ status: failure ? "FAIL" : "PASS", createdAt: new Date().toISOString(),
    bundleSha256, cssBundleSha256, bundleBytes: js.contents.length, sourceHashes: { ...hashes, ...capturedSources },
    viewport: { width: 1380, height: 680 }, results, captures, errors, failure: failure ?? null, native: native.evidence(),
    limits: ["Native modular poses inspected; gameplay is covered separately by real Hunt runtime/browser checks", "PHG-inspired authored animation, no frame-by-frame 1:1 validation", "No gamepad leap binding is added; keyboard and pointer/touch hold are supported"] }, null, 2));
}
if (failure) { console.error(failure); process.exitCode = 1; }
else console.log(JSON.stringify({ status: "PASS", checks: results.length, captures: captures.length, report: resolve(out, "verification.json") }));
