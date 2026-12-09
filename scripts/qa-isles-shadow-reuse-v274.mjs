#!/usr/bin/env node
/** Two-pass shadow equivalence on the real Isles renderer. Capture baseline
 * against intact V273 before editing production; never rewrite V273 evidence. */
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
const mode = argument("--mode") ?? "baseline", baselinePath = argument("--baseline");
assert.ok(mode === "baseline" || mode === "after", "--mode must be baseline or after");
assert.ok(mode === "baseline" || baselinePath, "After mode requires --baseline /absolute/path/verification.json");
const out = path.resolve(root, argument("--output") ?? `production/continuity-20261209-v274/shadow-reuse/${mode}`);
const sha = value => createHash("sha256").update(value).digest("hex"), sources = {};
const sceneFile = "app/game/isles/islesSceneV1.ts", runnerFile = "scripts/qa-isles-shadow-reuse-v274.mjs";
const fixtureFile = "tests/browser/isles-shadow-reuse-v274.fixture.ts";
const baselineCommit = "140c0a8873b95b6241c02d0fb33c09c3d48b7599";
const threeModule = path.join(path.dirname(require.resolve("three")), "three.module.js");
const observer = `
export * from ${JSON.stringify(threeModule)};
import {CanvasTexture as ActualCanvasTexture, WebGLRenderer as ActualRenderer} from ${JSON.stringify(threeModule)};
const observation = globalThis[Symbol.for("isles-shadow-reuse-v274")] = {
  textures: [], uniforms: new WeakMap(), passes: [], afterPass: null
};
const compiled = new WeakSet(), shadowLights = new WeakSet();
export class CanvasTexture extends ActualCanvasTexture {
  constructor(...args) {
    super(...args);
    const record = {texture: this, updates: 0, disposed: 0}; observation.textures.push(record);
    const previous = this.onUpdate;
    this.onUpdate = function(...values) {record.updates++; if (previous) return Reflect.apply(previous, this, values);};
    this.addEventListener("dispose", () => {record.disposed++;});
  }
}
export class WebGLRenderer extends ActualRenderer {
  constructor(...args) {
    super(...args); observation.renderer = this;
    let active = null, inShadow = 0;
    const actualShadow = this.shadowMap.render, actualDirect = this.renderBufferDirect, actualRender = this.render;
    this.shadowMap.render = (...values) => {
      if (active) active.shadowCalls++; inShadow++;
      try {return Reflect.apply(actualShadow, this.shadowMap, values);} finally {inShadow--;}
    };
    this.renderBufferDirect = (...values) => {
      if (active && inShadow) {
        active.shadowDraws++;
        const object = values[4], name = object.name || object.type;
        active.shadowObjects[name] = (active.shadowObjects[name] || 0) + 1;
      }
      return Reflect.apply(actualDirect, this, values);
    };
    this.render = (...values) => {
      const [scene, camera] = values, target = this.getRenderTarget();
      Object.assign(observation, {renderer: this, scene, camera});
      if (target) observation.backgroundTarget = target;
      scene.traverse(node => {
        if (node.isLight && node.castShadow && node.shadow && !shadowLights.has(node.shadow)) {
          shadowLights.add(node.shadow);
          const previous = node.shadow.updateMatrices;
          node.shadow.updateMatrices = function(...args) {
            if (active && inShadow) active.shadowUpdates++;
            return Reflect.apply(previous, this, args);
          };
        }
        if (node.name !== "native-modular-hunter" || !node.isMesh) return;
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          if (compiled.has(material)) continue; compiled.add(material);
          const previous = material.onBeforeCompile;
          material.onBeforeCompile = function(shader, renderer) {
            Reflect.apply(previous, this, [shader, renderer]); observation.uniforms.set(material, shader.uniforms);
          };
        }
      });
      const parent = active;
      const pass = active = {target: target ? "background" : "main", shadowCalls: 0, shadowUpdates: 0, shadowDraws: 0,
        shadowObjects: {}, calls: 0, triangles: 0, autoBefore: this.shadowMap.autoUpdate, needsBefore: this.shadowMap.needsUpdate};
      let completed = false;
      try {const result = Reflect.apply(actualRender, this, values); completed = true; return result;}
      catch (error) {pass.error = String(error.message || error); throw error;}
      finally {
        if (completed) {pass.calls = this.info.render.calls; pass.triangles = this.info.render.triangles;}
        pass.autoAfter = this.shadowMap.autoUpdate; pass.needsAfter = this.shadowMap.needsUpdate;
        observation.passes.push(pass); active = parent;
        if (completed && observation.afterPass) observation.afterPass(pass);
      }
    };
  }
}`;

const bundle = await build({absWorkingDir: root, entryPoints: [fixtureFile], bundle: true, write: false, metafile: true,
  external: ["/game/*"], jsx: "automatic", platform: "browser", target: "es2022", outfile: "/tmp/yautja-shadow-reuse-v274/fixture.js", logLevel: "silent",
  plugins: [
    {name: "observe-actual-three-shadows-v274", setup(builder) {
      builder.onResolve({filter: /^three$/}, () => ({path: "observed-three", namespace: "shadow-reuse-observer"}));
      builder.onLoad({filter: /.*/, namespace: "shadow-reuse-observer"}, () => ({resolveDir: root, loader: "js", contents: observer}));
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
assert.ok(executedThree.some(file => file.endsWith("/three.module.js")) && executedThree.some(file => file.endsWith("/three.core.js")), "Actual Three implementation missing");
for (const file of [runnerFile, "scripts/qa-native-public-server-v94-20261203.mjs", "package.json", "package-lock.json", "node_modules/three/package.json", ...executedThree])
  sources[file] = sha(await readFile(path.join(root, file)));
assert.ok(sources[sceneFile] && sources[fixtureFile] && sources["app/game/HuntCanvas.tsx"] && Object.keys(sources).length > 500, "Incomplete executed source manifest");
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
assert.ok(js, "Browser bundle missing");
if (mode === "baseline") assert.equal(sources[sceneFile], sha(execFileSync("git", ["show", `${baselineCommit}:${sceneFile}`], {cwd: root, maxBuffer: 8 * 1024 * 1024})), "Baseline must use intact production V273 scene");
if (args.includes("--build-only")) {
  console.log(JSON.stringify({status: "BUNDLED_ONLY", projectSources: Object.keys(sources).length, bundleSha256: sha(js.contents), observerSha256: sha(observer), browserLaunched: false}));
  process.exit(0);
}
const baselineBytes = mode === "after" ? await readFile(path.resolve(baselinePath)) : null;
const baseline = baselineBytes ? JSON.parse(baselineBytes.toString("utf8")) : null;
if (baseline) {
  assert.equal(baseline.mode, "baseline"); assert.equal(baseline.status, "PASS");
  assert.equal(baseline.observer.sha256, sha(observer), "Observer changed between baseline and after");
  assert.deepEqual(Object.keys(baseline.sourceSha256).sort(), Object.keys(sources).sort(), "Executed graph changed");
  for (const file of Object.keys(sources)) if (file !== sceneFile) assert.equal(sources[file], baseline.sourceSha256[file], `Unexpected source change: ${file}`);
  assert.notEqual(sources[sceneFile], baseline.sourceSha256[sceneFile], "After scene equals baseline");
}
await mkdir(out, {recursive: true});
const native = createPinnedNativePublicServerV94({root});
const report = {schema: 1, mode, startedAt: new Date().toISOString(), status: "RUNNING",
  scope: "Actual createIslesSceneV1, native modular painters and immutable assets. Scene/body/optics RGBA hashes plus real shadow.updateMatrices calls and renderBufferDirect calls inside Three shadowMap.render.",
  limitations: ["Deterministic compact map; not full Isles UI, network timing, GPU duration, target-device FPS or artistic 1:1 validation.",
    "The fixture-owned animated caster is real Three geometry and AnimationMixer, not a loaded GLTF. Its presence and motion are explicit.",
    "The additive observer forwards every real render/compile/upload call. Explicit tests add a caster, request invalidation or throw from scene.onBeforeRender; production source is never substituted.",
    "Exceptions are recorded before explicit fixture recovery. V273 background-exception restoration is documented as absent, not required for baseline acceptance."],
  arrangements: {mapTiles: [32, 32], streamRadius: 0, canvas: [640, 480], nativeCanvas: [384, 512], pixelRatio: 1,
    scenarios: ["surface", "underground-first"], snapshots: 24, quality: "Unchanged production antialiasing and 2048px shadows. Compact framing only."},
  observer: {sha256: sha(observer), file: "observer.js", kind: "Additive wrappers around locked actual Three renderer, shadow matrices, draw submission, texture uploads and shader compilation."},
  head: execFileSync("git", ["rev-parse", "HEAD"], {cwd: root, encoding: "utf8"}).trim(), baselineCommit,
  sourceSha256: sources, executedThree, bundleSha256: sha(js.contents), baseline: baselineBytes ? {path: path.resolve(baselinePath), sha256: sha(baselineBytes)} : null,
  checks: [], scenarios: [], captures: [], errors: [], warnings: [], console: []};
await writeFile(path.join(out, "observer.js"), observer);
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Isles V274 — ombres</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#101b19;color:#dfeadc;font:16px system-ui}h1,p{margin:12px 20px}canvas{display:block;width:640px;height:480px;max-width:100%}</style><h1>Isles V274 · réutilisation des ombres</h1><p>Scène Three et personnages natifs réels. Contrôle ciblé des pixels, des mises à jour et des exceptions.</p><canvas id="live"></canvas><script src="/fixture.js"></script></html>`;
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
const samples = () => report.scenarios.flatMap(scenario => scenario.samples.map(sample => ({scenario: scenario.scenario, ...sample})));
let browser, page, failure;
try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH ?? process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required", "--in-process-gpu", "--no-zygote", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  report.browser = browser.version(); if (baseline) assert.equal(report.browser, baseline.browser, "Browser changed");
  page = await browser.newPage({viewport: {width: 1000, height: 800}, deviceScaleFactor: 1});
  page.setDefaultTimeout(180000); native.observe(page, origin);
  page.on("pageerror", error => {report.errors.push(error.message); report.console.push({type: "pageerror", text: error.stack ?? error.message});});
  page.on("console", message => {report.console.push({type: message.type(), text: message.text()});
    if (message.type() === "error") report.errors.push(message.text()); if (message.type() === "warning") report.warnings.push(message.text());});
  await page.goto(origin, {timeout: 60000}); await page.waitForFunction(() => window.islesShadowReuseV274);
  for (const scenario of report.arrangements.scenarios) {
    console.log(`Capturing ${scenario}: real pixels and actual shadow work`);
    report.scenarios.push(await page.evaluate(scenario => window.islesShadowReuseV274.run(scenario), scenario));
    await writeFile(path.join(out, "verification.partial.json"), JSON.stringify(report, null, 2) + "\n");
  }
  check("real native assets, production quality, first allocation and fallback replacement", () => {
    assert.equal(report.scenarios.length, 2); assert.equal(samples().length, 24);
    for (const scenario of report.scenarios) {
      assert.equal(scenario.unchangedKits, true); assert.deepEqual(scenario.missingAssets, []);
      assert.equal(scenario.actualRenderer.antialias, true); assert.deepEqual(scenario.actualRenderer.shadowSize, [2048, 2048]);
      for (const sample of scenario.samples) {assert.equal(sample.targetRestored, true); assert.equal(sample.shadowMapAllocated, true);
        assert.deepEqual(sample.sceneDimensions, [640, 480]); for (const native of sample.natives) assert.deepEqual(native.dimensions, [384, 512]);}
    }
    const surface = report.scenarios[0].samples;
    assert.equal(surface[0].stats.nativeRemoteReady, 0); assert.equal(surface[1].stats.nativeRemoteReady, 1);
    assert.equal(surface[1].natives.filter(native => native.attached).length, 2);
    return {states: samples().length, nativeProfiles: ["jungle-local", "city-remote"], shadows: "2048x2048"};
  });
  check("actual shadow matrix updates and depth draw calls match the scoped two-pass policy", () => {
    const results = [];
    for (const sample of samples()) {
      const label = `${sample.scenario}/${sample.name}`;
      const frozen = ["underground-entry", "underground-initialized"].includes(sample.name);
      const single = ["thermal", "last-refractor-disappears", "visible-next-frame", "all-hunters-departed"].includes(sample.name);
      const mustRefreshTwice = ["native-accessory-visible", "explicit-shadow-invalidation"].includes(sample.name);
      const expected = frozen ? 0 : single ? 1 : mode === "baseline" || mustRefreshTwice ? 2 : 1;
      assert.equal(sample.passes.length, single ? 1 : 2, label + " render count");
      assert.equal(sample.shadowUpdates, expected, label + " actual updates");
      assert.equal(sample.passes.filter(pass => pass.shadowDraws > 0).length, expected, label + " actual depth draw passes");
      for (const pass of sample.passes) {assert.equal(pass.error, undefined); assert.equal(pass.shadowCalls, 1);}
      assert.equal(sample.shadowAutoAfter, !frozen, label + " restored autoUpdate");
      results.push({state: label, updates: sample.shadowUpdates, shadowDraws: sample.shadowDraws});
    }
    return results;
  });
  check("animated caster, visible accessory guard and explicit invalidation execute real shadow draws", () => {
    const byName = name => report.scenarios[0].samples.find(sample => sample.name === name);
    const a = byName("animated-caster-a"), b = byName("animated-caster-b");
    assert.notEqual(a.casterRotation, b.casterRotation); assert.notEqual(a.sceneRgbaSha256, b.sceneRgbaSha256);
    for (const sample of [a, b]) assert.ok(sample.passes[0].shadowObjects["qa-v274-animated-caster"] > 0);
    const visible = byName("native-accessory-visible"), hidden = byName("native-accessory-hidden"), invalidated = byName("explicit-shadow-invalidation");
    assert.equal(visible.passes[0].shadowObjects["qa-v274-native-accessory-caster"] ?? 0, 0);
    assert.ok(visible.passes[1].shadowObjects["qa-v274-native-accessory-caster"] > 0);
    assert.equal(hidden.passes.reduce((sum, pass) => sum + (pass.shadowObjects["qa-v274-native-accessory-caster"] ?? 0), 0), 0);
    assert.equal(invalidated.passes[1].needsBefore, true); assert.equal(invalidated.passes[1].shadowUpdates, 1);
    return {animated: true, visibleAccessoryRequiresSecondShadowPass: true, explicitInvalidationHonored: true};
  });
  check("native cloak transitions, optical emissions, leap rigs and thermal rendering remain active", () => {
    const byName = name => report.scenarios[0].samples.find(sample => sample.name === name);
    for (const native of byName("two-native-pulse").natives) {assert.ok(native.intensity > 0); assert.ok(native.optics.visiblePixels > 4); assert.ok(native.optics.redPixels > 2);}
    for (const name of ["entering-cloak", "leaving-cloak"]) {
      const visual = byName(name).visuals.find(visual => visual.id === "me"); assert.ok(visual.cloaked > 0 && visual.cloaked < 1, name);
    }
    for (const name of ["leap-flight", "leap-land"]) assert.equal(byName(name).visuals.find(visual => visual.id === "me").leapRig, true);
    assert.notEqual(byName("thermal").sceneRgbaSha256, byName("thermal-return-normal").sceneRgbaSha256);
    return {twoNativeOpticalEmissions: true, transitions: 2, leapPhases: 2, thermal: true};
  });
  check("background and main exceptions are recorded before recovery and restore policy after the production fix", () => {
    const faults = report.scenarios[0].faults; assert.equal(faults.length, 2);
    for (const fault of faults) {
      assert.equal(fault.caught, fault.sentinel); assert.ok(fault.passes.some(pass => pass.error === fault.sentinel));
      assert.equal(fault.shadowAutoAfter, true);
      if (mode === "after" || fault.target === "main") {
        assert.equal(fault.targetRestored, true, fault.target); assert.equal(fault.nativeGroupsVisible, true, fault.target);
        assert.equal(fault.backgroundSamplersRestored, true, fault.target);
      }
    }
    return {mode, faults, baselineBackgroundFailureIsRecordedWithoutRequiringRestoration: mode === "baseline"};
  });
  check("all sampled scene, body and optical RGBA pixels remain exactly equal before and after", () => {
    if (!baseline) return {status: "BASELINE_CAPTURED_ONLY", comparison: "Requires an after run with this exact source/observer reference"};
    const comparisons = [];
    for (const scenario of report.scenarios) {
      const prior = baseline.scenarios.find(value => value.scenario === scenario.scenario); assert.ok(prior);
      assert.equal(prior.samples.length, scenario.samples.length);
      for (const [index, sample] of scenario.samples.entries()) {
        const before = prior.samples[index], label = `${scenario.scenario}/${sample.name}`;
        assert.equal(sample.name, before.name); assert.deepEqual(sample.options, before.options);
        assert.equal(sample.sceneRgbaSha256, before.sceneRgbaSha256, label + " scene pixels");
        assert.deepEqual(sample.natives, before.natives, label + " native body/optics pixels, emission and attachment");
        assert.equal(sample.passes.length, before.passes.length, label + " rendered image cadence");
        comparisons.push({state: label, pixels: "EXACT", updatesBefore: before.shadowUpdates, updatesAfter: sample.shadowUpdates,
          drawsBefore: before.shadowDraws, drawsAfter: sample.shadowDraws});
      }
    }
    return {status: "EXACT_PIXELS", frames: comparisons.length, comparisons};
  });
  check("owned render resources and native canvases are released", () => {
    for (const scenario of report.scenarios) {
      assert.equal(scenario.afterDispose.resources.closed, true); assert.equal(scenario.afterDispose.resources.resources, 0); assert.equal(scenario.afterDispose.resources.scopes, 0);
      for (const painter of scenario.painterCleanup) {assert.deepEqual(painter.body, [1, 1]); assert.deepEqual(painter.optics, [1, 1]);}
    }
    return {scenariosReleased: report.scenarios.length};
  });
  assert.ok(report.checks.every(check => check.status === "PASS"), JSON.stringify(report.checks.filter(check => check.status !== "PASS")));
  native.assertSuccessful(); assert.deepEqual(report.errors, []); assert.deepEqual(report.warnings, []);
} catch (error) {
  failure = error; report.failure = String(error.stack ?? error); console.error(report.failure);
  await page?.screenshot({path: path.join(out, "failure.png"), fullPage: true}).catch(() => {});
} finally {
  try {
    if (page) {
      const names = await page.evaluate(() => window.islesShadowReuseV274?.captures() ?? []);
      for (const name of names) {
        const data = await page.evaluate(name => window.islesShadowReuseV274.capture(name), name);
        const bytes = Buffer.from(data.split(",")[1], "base64"), file = name + ".png";
        await writeFile(path.join(out, file), bytes); report.captures.push({file, sha256: sha(bytes)});
      }
    }
  } catch (error) {report.captureFailure = String(error); failure ??= error;}
  report.changedDuringRun = [];
  for (const [file, hash] of Object.entries(sources)) if (sha(await readFile(path.join(root, file))) !== hash) report.changedDuringRun.push(file);
  if (report.changedDuringRun.length) failure ??= Error("Executed source changed during capture");
  report.assets = native.evidence(); report.status = failure ? "FAIL" : "PASS"; report.finishedAt = new Date().toISOString();
  await writeFile(path.join(out, "console.json"), JSON.stringify(report.console, null, 2) + "\n");
  await writeFile(path.join(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
if (failure) process.exitCode = 1; else console.log(JSON.stringify({status: report.status, mode, checks: report.checks.length, snapshots: samples().length, output: out}));
