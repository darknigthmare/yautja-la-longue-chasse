#!/usr/bin/env node
/** Actual upload callbacks and deterministic native/WebGL pixels, separately
 * from the full Isles performance recipe. Historical V271/V272 files are inputs
 * only. Baseline must be captured before the production optimization. */
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createServer} from "node:http";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {createRequire} from "node:module";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {createPinnedNativePublicServerV94} from "./qa-native-public-server-v94-20261203.mjs";

const root = path.resolve(fileURLToPath(new URL("../", import.meta.url))), require = createRequire(import.meta.url);
const args = process.argv.slice(2), argument = name => {const at = args.indexOf(name); return at < 0 ? undefined : args[at + 1];};
const mode = argument("--mode") ?? "baseline";
assert.ok(mode === "baseline" || mode === "after", "--mode must be baseline or after");
const baselinePath = argument("--baseline");
assert.ok(mode === "baseline" || baselinePath, "After mode requires --baseline /absolute/path/verification.json");
const out = path.resolve(root, argument("--output") ?? process.env.YAUTJA_OPTICS_UPLOAD_OUTPUT ?? `production/continuity-20261209-v273/optics-upload/${mode}`);
const sha = value => createHash("sha256").update(value).digest("hex"), sources = {};
const threeModule = path.join(path.dirname(require.resolve("three")), "three.module.js");
const observer = `
export * from ${JSON.stringify(threeModule)};
import {CanvasTexture as ActualCanvasTexture, WebGLRenderer as ActualRenderer} from ${JSON.stringify(threeModule)};
const key = Symbol.for("isles-optics-upload-v273");
const observation = globalThis[key] = {textures: [], uniforms: new WeakMap(), renderCalls: 0};
const wrapped = new WeakSet();
export class CanvasTexture extends ActualCanvasTexture {
  constructor(...args) {
    super(...args);
    const record = {texture: this, initialVersion: this.version, updates: 0, disposed: 0, updatedVersions: []};
    observation.textures.push(record);
    const previous = this.onUpdate;
    this.onUpdate = function(...values) {
      record.updates++; record.updatedVersions.push(this.version);
      if (previous) return Reflect.apply(previous, this, values);
    };
    this.addEventListener("dispose", () => {record.disposed++;});
  }
}
export class WebGLRenderer extends ActualRenderer {
  constructor(...args) {
    super(...args);
    const actualRender = this.render;
    this.render = (...values) => {
      const [scene, camera] = values;
      scene.traverse(node => {
        if (node.name !== "native-modular-hunter" || !node.isMesh) return;
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          if (wrapped.has(material)) continue;
          wrapped.add(material);
          const previous = material.onBeforeCompile;
          material.onBeforeCompile = function(shader, renderer) {
            Reflect.apply(previous, this, [shader, renderer]);
            observation.uniforms.set(material, shader.uniforms);
          };
        }
      });
      const result = Reflect.apply(actualRender, this, values);
      observation.renderCalls++; Object.assign(observation, {renderer: this, scene, camera});
      return result;
    };
  }
}`;

const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-optics-upload-v273.fixture.ts"],
  bundle: true, write: false, metafile: true, external: ["/game/*"], jsx: "automatic", platform: "browser", target: "es2022",
  outfile: "/tmp/yautja-optics-upload-v273/fixture.js", logLevel: "silent", plugins: [
    {name: "observe-actual-three-optics-v273", setup(builder) {
      builder.onResolve({filter: /^three$/}, () => ({path: "observed-three", namespace: "optics-upload-observer"}));
      builder.onLoad({filter: /.*/, namespace: "optics-upload-observer"}, () => ({resolveDir: root, loader: "js", contents: observer}));
    }},
    {name: "executed-project-source", setup(builder) {
      builder.onLoad({filter: /\.(tsx?|jsx?|json|css)$/}, async args => {
        if (args.namespace !== "file" || !args.path.startsWith(root + "/") || args.path.includes("/node_modules/")) return;
        const bytes = await readFile(args.path); sources[path.relative(root, args.path)] = sha(bytes);
        const extension = args.path.split(".").pop();
        return {contents: bytes, loader: extension === "css" ? (args.path.endsWith(".module.css") ? "local-css" : "css") : extension};
      });
    }},
    {name: "case-sensitive-biomask-modules", setup(builder) {
      builder.onResolve({filter: /\/[bB]iomaskEditions$/}, args => ({path: path.resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts"))}));
    }},
  ]});
const executedThree = Object.keys(bundle.metafile.inputs).filter(file => file.startsWith("node_modules/three/"));
assert.ok(executedThree.some(file => file.endsWith("/three.module.js")) && executedThree.some(file => file.endsWith("/three.core.js")), "Actual Three implementation missing from executed graph");
for (const file of ["scripts/qa-isles-optics-upload-v273.mjs", "scripts/qa-native-public-server-v94-20261203.mjs", "package.json", "package-lock.json", "node_modules/three/package.json", ...executedThree])
  sources[file] = sha(await readFile(path.join(root, file)));
assert.ok(sources["app/game/isles/islesSceneV1.ts"] && sources["app/game/HuntCanvas.tsx"] && sources["tests/browser/isles-optics-upload-v273.fixture.ts"] && Object.keys(sources).length > 500,
  "Executed project source manifest is incomplete");
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
assert.ok(js, "Browser bundle missing");
if (args.includes("--build-only")) {
  console.log(JSON.stringify({status: "BUNDLED_ONLY", projectSources: Object.keys(sources).length, bundleSha256: sha(js.contents), observerSha256: sha(observer), browserLaunched: false}));
  process.exit(0);
}
const baselineBytes = mode === "after" ? await readFile(path.resolve(baselinePath)) : null;
const baseline = baselineBytes ? JSON.parse(baselineBytes.toString("utf8")) : null;
if (baseline) {
  assert.equal(baseline.mode, "baseline", "Reference was not captured in baseline mode");
  assert.equal(baseline.status, "PASS", "Reference baseline did not pass its behavioral checks");
  assert.equal(baseline.observer.sha256, sha(observer), "Observer changed between baseline and after");
  assert.deepEqual(Object.keys(baseline.sourceSha256).sort(), Object.keys(sources).sort(), "Executed source graph changed");
  for (const file of Object.keys(sources)) if (file !== "app/game/isles/islesSceneV1.ts")
    assert.equal(sources[file], baseline.sourceSha256[file], `Unexpected before/after source change: ${file}`);
  assert.notEqual(sources["app/game/isles/islesSceneV1.ts"], baseline.sourceSha256["app/game/isles/islesSceneV1.ts"], "After scene equals the baseline source");
}
await mkdir(out, {recursive: true});
const native = createPinnedNativePublicServerV94({root});
const report = {schema: 1, mode, startedAt: new Date().toISOString(), status: "RUNNING",
  scope: "Actual createIslesSceneV1, native modular painter, native assets and compiled Three optical sampler on a deterministic 32x32 map. Three Texture.onUpdate callbacks are counted independently of version increments. The baseline and after use the same observer and frame schedule.",
  limitations: [
    "The compact scene isolates optical texture uploads. It is not a full Isles UI, multiplayer transport, campaign, target-device FPS or GPU-time result.",
    "Texture.onUpdate is the real Three callback after a texture upload path; it is not GPU completion timing. Pixel readback is synchronized separately with a WebGL fence.",
    "Real YautjaVocalAudio receipts use a suspended real AudioContext and deterministic offsets. No audible voice or acoustic-latency claim is made.",
    "Tracked render resources and native canvases are checked after disposal. Browser/driver process memory reclamation is outside this check.",
    "Technical pixel identity does not certify canonical artwork, choreography, voices or 1:1 franchise fidelity.",
  ],
  arrangements: {mapTiles: [32, 32], streamRadius: 0, canvas: [640, 480], pixelRatio: 1, nativeCanvas: [384, 512],
    profiles: ["jungle-local", "city-local", "feral-local", "jungle-remote"], snapshotsPerProfile: 34,
    quality: "Production antialiasing and 2048px shadow configuration; no quality setting is lowered. Only the test map and framing are compact."},
  observer: {sha256: sha(observer), file: "observer.js", kind: "Additive subclasses of the installed actual Three classes; forwards real render, compile and update methods. No renderer mock, painter replacement or production-source rewrite.",
    onUpdateMeaning: "Callback count, separately from Texture.version request increments; initial CanvasTexture upload is reported in warmup."},
  head: execFileSync("git", ["rev-parse", "HEAD"], {cwd: root, encoding: "utf8"}).trim(),
  sourceSha256: sources, executedThree, bundleSha256: sha(js.contents), baseline: baselineBytes ? {path: path.resolve(baselinePath), sha256: sha(baselineBytes)} : null,
  checks: [], profiles: [], captures: [], errors: [], warnings: []};
await writeFile(path.join(out, "observer.js"), observer);
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Isles V273 — optiques</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#101b19;color:#dfeadc;font:16px system-ui}h1,p{margin:12px 20px}canvas{display:block;width:640px;height:480px;max-width:100%}</style><h1>Isles V273 · textures optiques</h1><p>Compositeur natif et renderer Three réels. Carte déterministe de contrôle des pixels et des transferts de textures.</p><canvas id="live"></canvas><script src="/fixture.js"></script></html>`;
const server = createServer(async (req, res) => {
  if (await native.serve(req, res)) return;
  const route = (req.url ?? "/").split("?")[0];
  if (!["/", "/fixture.js", "/fixture.css"].includes(route)) {res.writeHead(404); res.end(); return;}
  res.writeHead(200, {"content-type": route.endsWith(".js") ? "text/javascript" : route.endsWith(".css") ? "text/css" : "text/html;charset=utf-8"});
  res.end(route === "/fixture.js" ? js.contents : route === "/fixture.css" ? css?.contents ?? "" : html);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const check = (name, run) => {
  try {const evidence = run(); report.checks.push({name, status: "PASS", evidence}); console.log("PASS " + name);}
  catch (error) {report.checks.push({name, status: "FAIL", error: String(error.stack ?? error)});}
};
const allSamples = () => report.profiles.flatMap(profile => profile.samples.map(sample => ({profile: `${profile.mask}-${profile.role}`, ...sample})));
let browser, page, failure;
try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH ?? process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required", "--in-process-gpu", "--no-zygote", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  report.browser = browser.version();
  if (baseline) assert.equal(report.browser, baseline.browser, "Browser changed between baseline and after");
  page = await browser.newPage({viewport: {width: 1000, height: 800}, deviceScaleFactor: 1});
  page.setDefaultTimeout(180000); native.observe(page, origin);
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => {if (message.type() === "error") report.errors.push(message.text()); if (message.type() === "warning") report.warnings.push(message.text());});
  await page.goto(origin, {timeout: 60000}); await page.waitForFunction(() => window.islesOpticsUploadV273);
  for (const [mask, role] of [["jungle", "local"], ["city", "local"], ["feral", "local"], ["jungle", "remote"]]) {
    console.log(`Measuring ${mask}-${role}: native pixels and actual texture callbacks`);
    const profile = await page.evaluate(([mask, role]) => window.islesOpticsUploadV273.runProfile(mask, role), [mask, role]);
    report.profiles.push(profile);
    // Save each completed profile immediately; a later failure cannot erase it.
    await writeFile(path.join(out, "verification.partial.json"), JSON.stringify(report, null, 2) + "\n");
  }
  check("native local and remote profiles use committed assets and unchanged production render quality", () => {
    assert.equal(report.profiles.length, 4);
    for (const profile of report.profiles) {
      assert.deepEqual(profile.missingAssets, []); assert.equal(profile.unchangedProfile, true);
      assert.equal(profile.samples.length, 34); assert.equal(profile.actualRenderer.antialias, true);
      assert.deepEqual(profile.actualRenderer.shadows, [{width: 2048, height: 2048}]);
      assert.equal(profile.beforeDispose.hunterReady, true); assert.equal(profile.beforeDispose.hunterMissing, 0);
      if (profile.role === "remote") assert.equal(profile.beforeDispose.nativeRemoteReady, 1);
      for (const sample of profile.samples) {assert.deepEqual(sample.sceneDimensions, [640, 480]); assert.deepEqual(sample.nativeDimensions, [384, 512]);}
    }
    return {profiles: report.profiles.map(profile => `${profile.mask}-${profile.role}`), frames: allSamples().length};
  });
  check("Jungle and City emit registered optical pixels while Feral remains lensless", () => {
    for (const profile of report.profiles) {
      if (profile.mask === "feral") assert.equal(profile.emission.changed, 0);
      else {assert.ok(profile.emission.changed > 4); assert.ok(profile.emission.redIncreased > 2);}
      for (const sample of profile.samples) {
        assert.equal(sample.intensity > 0, sample.expectedEmission, `${profile.mask}/${sample.name} intensity`);
        assert.equal(sample.enabled, sample.expectedEmission ? 1 : 0, `${profile.mask}/${sample.name} shader gate`);
        if (sample.expectedEmission) {assert.ok(sample.canvasOptics.visiblePixels > 4); assert.ok(sample.canvasOptics.redPixels > 2);}
        else assert.equal(sample.canvasOptics.visiblePixels, 0, `${profile.mask}/${sample.name} retained native optical texels`);
      }
    }
    return report.profiles.map(({mask, role, emission}) => ({mask, role, emission}));
  });
  check("expiry, mask removal, pause and slow observer clocks consume old pulses and admit fresh events", () => {
    const cancelled = ["expired", "expired-held", "removed", "remasked-old", "paused", "received-paused", "resumed-old", "observer-expired"];
    const fresh = ["fresh-after-expiry", "remasked-new", "resumed-new", "observer-pulse", "relocated-pulse"];
    for (const profile of report.profiles) {
      for (const name of cancelled) {const sample = profile.samples.find(value => value.name === name); assert.equal(sample.enabled, 0, name);}
      for (const name of fresh) {const sample = profile.samples.find(value => value.name === name); assert.equal(sample.enabled, profile.mask === "feral" ? 0 : 1, name);}
    }
    return {cancelled, fresh};
  });
  check("death invalidates the old real vocal receipt and a new receipt accompanies a fresh optical event", () => {
    for (const profile of report.profiles) {
      const sample = name => profile.samples.find(value => value.name === name);
      assert.equal(sample("voice-pulse").receipt.source, "synth"); assert.equal(sample("voice-pulse").receipt.age, .7);
      for (const name of ["dead", "dead-settled", "revived-old"]) {assert.equal(sample(name).enabled, 0); assert.equal(sample(name).receipt.age, null);}
      assert.equal(sample("revived-new").receipt.source, "synth"); assert.equal(sample("revived-new").receipt.age, .5);
      assert.equal(sample("revived-new").enabled, profile.mask === "feral" ? 0 : 1);
    }
    return {receiptProvider: "Actual YautjaVocalAudio", clock: "Actual AudioContext suspended for deterministic age", audibleCheck: false};
  });
  check("spectral transitions disable separate optical emission and returning to normal refreshes it", () => {
    for (const profile of report.profiles) for (const vision of ["thermal", "electro", "predtech"]) {
      const spectral = profile.samples.find(sample => sample.name === `${vision}-pulse`);
      const normal = profile.samples.find(sample => sample.name === `${vision}-return-normal`);
      assert.equal(spectral.enabled, 0); assert.equal(spectral.canvasOptics.visiblePixels, 0);
      assert.notEqual(spectral.bodyRgbaSha256, normal.bodyRgbaSha256, `${vision} native body palette absent`);
      assert.equal(normal.enabled, profile.mask === "feral" ? 0 : 1);
    }
    return {visions: ["thermal", "electro", "predtech"], nativeBodyAndFinalFramebufferCaptured: true};
  });
  check("actual optical uploads are distinguished from version requests while body uploads and render passes continue", () => {
    const total = {bodyRequests: 0, bodyUpdates: 0, opticalRequests: 0, opticalUpdates: 0, activeFrames: 0, inactiveFrames: 0};
    for (const sample of allSamples()) {
      const label = `${sample.profile}/${sample.name}`;
      assert.equal(sample.body.versionDelta, 1, label + " body request"); assert.equal(sample.body.updateDelta, 1, label + " body upload");
      assert.equal(sample.renderCalls, sample.cloaked && sample.vision === "normal" ? 2 : 1, label + " render passes");
      const expected = mode === "baseline" || sample.expectedEmission ? 1 : 0;
      assert.equal(sample.optics.versionDelta, expected, label + " optical request");
      assert.equal(sample.optics.updateDelta, expected, label + " actual optical upload");
      total.bodyRequests += sample.body.versionDelta; total.bodyUpdates += sample.body.updateDelta;
      total.opticalRequests += sample.optics.versionDelta; total.opticalUpdates += sample.optics.updateDelta;
      total[sample.expectedEmission ? "activeFrames" : "inactiveFrames"]++;
    }
    for (const profile of report.profiles) {assert.ok(profile.warmup.optics.updates >= 1); assert.ok(profile.warmup.body.updates >= 1);}
    return total;
  });
  check("native canvases, observed optical textures, audio contexts and tracked scene resources are released", () => {
    for (const profile of report.profiles) {
      assert.equal(profile.afterDispose.resources.closed, true); assert.equal(profile.afterDispose.resources.resources, 0); assert.equal(profile.afterDispose.resources.scopes, 0);
      assert.equal(profile.textureCleanup.body.disposed, 1); assert.equal(profile.textureCleanup.optics.disposed, 1);
      for (const painter of profile.painterCleanup) {assert.deepEqual(painter.body, [1, 1]); assert.deepEqual(painter.optics, [1, 1]);}
      assert.deepEqual(profile.audioCleanup, {state: "closed", oldReceiptExpired: true, freshReceiptExpired: true});
    }
    return {profilesReleased: report.profiles.length};
  });
  check("before/after pixel evidence preserves every sampled state with no stale illuminated texels", () => {
    if (!baseline) return {status: "BASELINE_CAPTURED_ONLY", comparison: "Not performed until an after run uses this exact report", rawPixelHashes: allSamples().length * 3};
    const comparisons = [];
    for (const profile of report.profiles) {
      const previous = baseline.profiles.find(value => value.mask === profile.mask && value.role === profile.role);
      assert.ok(previous, "Baseline profile missing"); assert.equal(previous.samples.length, profile.samples.length);
      for (const [index, sample] of profile.samples.entries()) {
        const before = previous.samples[index], label = `${profile.mask}-${profile.role}/${sample.name}`;
        assert.equal(before.name, sample.name, label + " schedule");
        for (const field of ["sceneRgbaSha256", "bodyRgbaSha256", "opticsRgbaSha256"]) assert.equal(sample[field], before[field], label + " " + field);
        assert.equal(sample.body.updateDelta, before.body.updateDelta, label + " body cadence");
        assert.equal(sample.renderCalls, before.renderCalls, label + " render cadence");
        assert.equal(sample.intensity, before.intensity, label + " optical sample");
        if (!sample.expectedEmission) {assert.equal(before.optics.updateDelta, 1); assert.equal(sample.optics.updateDelta, 0);}
        comparisons.push({profile: `${profile.mask}-${profile.role}`, state: sample.name, pixels: "EXACT", opticalUploadsBefore: before.optics.updateDelta, opticalUploadsAfter: sample.optics.updateDelta});
      }
    }
    return {status: "EXACT_PIXELS", frames: comparisons.length, comparisons};
  });
  assert.ok(report.checks.every(check => check.status === "PASS"), JSON.stringify(report.checks.filter(check => check.status !== "PASS")));
  native.assertSuccessful(); assert.deepEqual(report.errors, []); assert.deepEqual(report.warnings, []);
} catch (error) {
  failure = error; report.failure = String(error.stack ?? error); console.error(report.failure);
  await page?.screenshot({path: path.join(out, "failure.png"), fullPage: true}).catch(() => {});
} finally {
  try {
    const names = await page.evaluate(() => window.islesOpticsUploadV273.captures());
    for (const name of names) {
      const data = await page.evaluate(name => window.islesOpticsUploadV273.capture(name), name);
      const bytes = Buffer.from(data.split(",")[1], "base64"), file = name + ".png";
      await writeFile(path.join(out, file), bytes); report.captures.push({file, sha256: sha(bytes)});
    }
  } catch (error) {report.captureFailure = String(error); failure ??= error;}
  report.changedDuringRun = [];
  for (const [file, hash] of Object.entries(sources)) if (sha(await readFile(path.join(root, file))) !== hash) report.changedDuringRun.push(file);
  if (report.changedDuringRun.length) failure ??= Error("Executed source changed during capture");
  report.assets = native.evidence(); report.status = failure ? "FAIL" : "PASS"; report.finishedAt = new Date().toISOString();
  await writeFile(path.join(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
if (failure) process.exitCode = 1; else console.log(JSON.stringify({status: report.status, mode, checks: report.checks.length, snapshots: allSamples().length, output: out}));
