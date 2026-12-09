#!/usr/bin/env node
/** A bounded actual-WebGL material check, separate from full Isles gameplay. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createServer} from "node:http";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {createRequire} from "node:module";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url)), require = createRequire(import.meta.url);
const out = path.resolve(root, process.env.YAUTJA_ISLES_VISION_OUTPUT ?? "production/continuity-20261208-v272/vision-render");
const digest = value => createHash("sha256").update(value).digest("hex"), sources = {};
const threeModule = path.join(path.dirname(require.resolve("three")), "three.module.js");
const built = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-vision-render-v272.fixture.ts"], bundle: true, write: false,
  format: "esm", platform: "browser", outfile: "fixture.js", logLevel: "silent", plugins: [
    {name: "observe-real-webgl", setup(builder) {
      builder.onResolve({filter: /^three$/}, () => ({path: "observed-three", namespace: "vision-observer"}));
      builder.onLoad({filter: /.*/, namespace: "vision-observer"}, () => ({resolveDir: root, loader: "js", contents:
        `export * from ${JSON.stringify(threeModule)};
         import {WebGLRenderer as ActualRenderer} from ${JSON.stringify(threeModule)};
         export class WebGLRenderer extends ActualRenderer {
           constructor(...args) {
             super(...args);
             const actualRender = this.render.bind(this);
             this.render = (scene, camera) => {
               const result = actualRender(scene, camera);
               globalThis[Symbol.for("isles-vision-webgl-v272")] = {renderer: this, scene, camera};
               return result;
             };
           }
         }`}));
    }},
    {name: "executed-project-source", setup(builder) {
      builder.onLoad({filter: /\.(?:tsx?|json)$/}, async args => {
        if (args.namespace !== "file" || !args.path.startsWith(root) || args.path.includes("/node_modules/")) return;
        const bytes = await readFile(args.path); sources[path.relative(root, args.path)] = digest(bytes);
        return {contents: bytes, loader: args.path.endsWith("json") ? "json" : args.path.endsWith("tsx") ? "tsx" : "ts"};
      });
    }},
  ],
});
const scriptPath = "scripts/qa-isles-vision-render-v272.mjs";
sources[scriptPath] = digest(await readFile(path.join(root, scriptPath)));
if (process.argv.includes("--build-only")) {
  console.log(`Fixture bundled: ${Object.keys(sources).length} project sources; no browser launched.`);
  process.exit(0);
}
await mkdir(out, {recursive: true});
const js = built.outputFiles[0], errors = [], warnings = [];
const report = {schema: 1, startedAt: new Date().toISOString(), status: "RUNNING",
  scope: "Actual production createIslesSceneV1 and WebGL shaders in a deterministic 24x24 map: marker material after traversal, vehicle heat updates, custom colours, cold decor, and the native attachment's already-coloured canvas. Controlled renderer inputs; not a full Isles UI/transport recipe, artwork validation, franchise-fidelity certification or GPU performance measurement.",
  arrangements: {mapTiles: [24, 24], streamRadius: 0, canvas: [960, 640], pixelRatio: 1,
    nativeInput: "Two known opaque colours per vision mode injected through loadHunterRenderer; the real native attachment and shader are used."},
  sourceSha256: sources, bundleSha256: digest(js.contents), checks: [], captures: []};
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url.pathname === "/favicon.ico") { res.writeHead(204); res.end(); return; }
  res.writeHead(200, {"content-type": "text/html;charset=utf-8"});
  res.end(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Matériaux Isles V272</title><style>
body{margin:0;background:#101b1a;color:#ecf2e9;font:14px system-ui}main{max-width:1320px;margin:auto;padding:20px}h1{font-size:24px;margin:0 0 8px}p{color:#b4c7b9;max-width:1000px}#live{display:none}#captures{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}figure{margin:0;background:#1a302b;border:1px solid #3b574c;border-radius:6px;overflow:hidden}img{display:block;width:100%;height:auto}figcaption{padding:9px;font-size:12px}@media(max-width:850px){#captures{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style><main><h1>Isles : matériaux après mise à jour du renderer</h1><p>Scène déterministe dans le renderer de production. À gauche, le marqueur ; au centre, le véhicule ; à droite, une texture témoin déjà colorée dans le chemin natif. Les deux rectangles vérifient le passage de palette, sans remplacer la validation artistique du personnage.</p><canvas id="live"></canvas><div id="captures"></div></main><script type="module" src="/fixture.js"></script>`);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser, page;
try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH ?? "/tmp/chromium",
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  report.browser = await browser.version();
  page = await browser.newPage({viewport: {width: 1360, height: 1100}});
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); else if (message.type() === "warning") warnings.push(message.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}`, {timeout: 60000});
  await page.waitForFunction(() => window.islesVisionRenderV272?.ready, null, {timeout: 30000});
  const state = await page.evaluate(() => window.islesVisionRenderV272);
  report.checks = state.checks; report.resourcesAfterDispose = state.resourcesAfterDispose;
  const capture = await page.locator("main").screenshot();
  await writeFile(path.join(out, "scene-materials.png"), capture);
  report.captures.push({file: "scene-materials.png", sha256: digest(capture)});
  assert.equal(state.error, undefined, state.error); assert.equal(report.checks.length, 5);
  assert.ok(report.checks.every(check => check.status === "PASS"), JSON.stringify(report.checks.filter(check => check.status !== "PASS")));
  assert.equal(state.resourcesAfterDispose.resources, 0); assert.deepEqual(errors, []); assert.deepEqual(warnings, []);
  for (const check of report.checks) console.log("PASS " + check.name);
  report.status = "PASS";
} catch (error) {
  report.status = "FAIL"; report.failure = String(error.stack ?? error); console.error(report.failure); process.exitCode = 1;
  await page?.screenshot({path: path.join(out, "failure.png"), fullPage: true}).catch(() => {});
} finally {
  report.errors = errors; report.warnings = warnings; report.changedDuringCheck = [];
  for (const [file, hash] of Object.entries(sources)) if (digest(await readFile(path.join(root, file))) !== hash) report.changedDuringCheck.push(file);
  if (report.changedDuringCheck.length) { report.status = "FAIL"; process.exitCode = 1; }
  report.finishedAt = new Date().toISOString();
  await writeFile(path.join(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
