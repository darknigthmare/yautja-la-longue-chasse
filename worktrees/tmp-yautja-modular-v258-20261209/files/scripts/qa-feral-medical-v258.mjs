/** New V258 evidence, deliberately independent of the lost V257 results. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve, extname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "production/freeroam-recovery-v258/medical-runtime");
await mkdir(out, { recursive: true });
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const source = await readFile(resolve(root, "app/game/HuntCanvas.tsx"), "utf8");
const marker = "    const fixedStep = 1 / 60;";
assert.equal(source.split(marker).length, 2);
const hook = "    window.__onFeralMedicalHuntV258?.({get game(){return game;},get alive(){return alive;},get loaded(){return assetsLoaded;},assets,native:{drawHunterLayered,solvePlayerRigFrame,huntFeralMedicalUseV257,interruptPlayerMedicomp}});\n";
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/feral-medical-v258.fixture.tsx"],
  bundle: true, write: false, platform: "browser", format: "iife", jsx: "automatic", target: "es2022", metafile: true,
  outfile: "/tmp/yautja-feral-v258/fixture.js", external: ["/game/*", "/assets/*"], logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"' }, plugins: [{ name: "readonly-hunt-v258-observer", setup(builder) {
    builder.onLoad({ filter: /\/HuntCanvas\.tsx$/ }, () => ({ loader: "tsx", resolveDir: resolve(root, "app/game"), contents: source.replace(marker, hook + marker) }));
  } }] });
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
assert.ok(js);
const sourceHashes = {};
for (const path of [...new Set([...Object.keys(bundle.metafile.inputs).filter(path => !path.startsWith("node_modules/")),
  "app/game/HuntCanvas.tsx", "scripts/qa-feral-medical-v258.mjs"])].sort()) sourceHashes[path] = hash(await readFile(resolve(root, path)));
const tree = execFileSync("git", ["ls-tree", "-r", "HEAD", "--", "public"], { cwd: root, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
const tracked = new Map(tree.trim().split("\n").filter(Boolean).map(line => { const [meta, path] = line.split("\t"); return [path, meta.split(" ")[2]]; }));
const objects = [...new Set(tracked.values())];
const checked = spawnSync("git", ["--no-lazy-fetch", "cat-file", "--batch-check"], { cwd: root, encoding: "utf8", input: objects.join("\n") + "\n", maxBuffer: 32 * 1024 * 1024 });
assert.equal(checked.status, 0, checked.stderr);
const present = new Set(checked.stdout.trim().split("\n").filter(line => !line.endsWith(" missing")).map(line => line.split(" ")[0]));
const missing = new Set(), cache = new Map(), requests = [], errors = [], cases = [], captures = [];
const toolPath = "/assets/produced-arsenal/feral-camo-medical-device.png", handPath = "/assets/mounted-grip-hands/classic/hand-front.png";
const tinyPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==", "base64");
const bodies = ["classic", "series02-rhino-rider", "series02-biomech-rider"];
const report = { schemaVersion: 1, sourceCommit: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
  workingTreeOverlay: true, sourceHashes, bundleSha256: hash(js.contents), hookSha256: hash(hook), browserExecuted: false, passed: false,
  scope: "Actual HuntCanvas loading/retry/remount plus real renderer on disclosed copies of treatment state.",
  limits: ["Rendering copies do not demonstrate a played campaign.", "The retained medical source and interpreted motion remain generated-unvalidated, not artist-certified 1:1.",
    "Three bodies inspected in Chromium; the eight-body geometric matrix is a separate new V258 Node test."], errors, cases, captures };
let server, browser, failure, discovery = true, inject = false;
const log = stage => console.log(JSON.stringify({ stage }));
try {
  server = createServer((request, response) => {
    const url = new URL(request.url || "/", "http://localhost"), path = url.pathname;
    const send = (status, type, body = "", cached = false) => { response.writeHead(status, { "Content-Type": type,
      "Cache-Control": cached ? "public,max-age=31536000,immutable" : "no-store" }); response.end(body); };
    if (path === "/") return send(200, "text/html", '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Feral V258</title><link rel="stylesheet" href="/qa.css"><style>body{margin:18px;background:#102019;color:#e8e9df;font:15px Arial}button{font:inherit;cursor:pointer}.proof-images{display:flex;gap:12px}figure{margin:0;background:#263a2d}figcaption{padding:10px}canvas[data-proof-opaque],canvas[data-proof-cloak]{display:block;width:400px;height:420px}.hunt-screen{margin-top:24px}</style><div id="root"></div><script src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript", js.contents);
    if (path === "/qa.css") return send(200, "text/css", css?.contents ?? "");
    if (path === "/favicon.ico") return send(204, "text/plain");
    if (inject && path === toolPath && !url.search) { requests.push({ path, url: request.url, injected: "cached-wrong-size-png" }); return send(200, "image/png", tinyPng, true); }
    if (inject && path === handPath && !url.search) { requests.push({ path, url: request.url, injected: "network-failure" }); return send(503, "text/plain"); }
    const local = resolve(root, "public", "." + decodeURIComponent(path));
    if (!local.startsWith(resolve(root, "public") + sep)) return send(400, "text/plain");
    try {
      if (!cache.has(path)) {
        const oid = tracked.get("public" + path);
        if (!existsSync(local) && (!oid || !present.has(oid))) {
          if (discovery && oid) missing.add(path);
          else if (!discovery) errors.push({ kind: "missing-source", path });
          return send(404, "text/plain");
        }
        cache.set(path, existsSync(local) ? readFileSync(local) : execFileSync("git", ["--no-lazy-fetch", "cat-file", "blob", oid], { cwd: root, maxBuffer: 64 * 1024 * 1024 }));
      }
      const bytes = cache.get(path); requests.push({ path, url: request.url, sha256: hash(bytes), bytes: bytes.length });
      return send(200, ({ ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".ogg": "audio/ogg", ".wav": "audio/wav" })[extname(path)] ?? "application/octet-stream", bytes);
    } catch (error) { errors.push({ kind: "source-read", path, error: String(error) }); return send(404, "text/plain"); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--single-process", "--disable-gpu"] });
  report.browserExecuted = true;
  const page = await browser.newPage({ viewport: { width: 1250, height: 1000 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push({ kind: "page", message: String(error) })); page.setDefaultTimeout(20000);
  const state = () => page.evaluate(() => window.feralMedicalQA.state());
  const ready = () => page.waitForFunction(() => window.feralMedicalQA?.state()?.loaded === true, undefined, { timeout: 60000 });
  const open = body => page.goto(`http://127.0.0.1:${server.address().port}/?body=${body}`, { waitUntil: "networkidle", timeout: 60000 });
  const capture = async (name, locator = page.locator("[data-proof]")) => {
    const path = resolve(out, name + ".png"); await locator.screenshot({ path });
    captures.push({ path: relative(root, path).split(sep).join("/"), sha256: hash(await readFile(path)) });
  };
  log("discovering-exact-current-hunt-assets");
  for (const body of bodies) { await open(body); await ready(); }
  const ids = [...new Set([...missing].map(path => tracked.get("public" + path)))];
  if (ids.length) {
    execFileSync("git", ["fetch", "--no-tags", "--no-write-fetch-head", "origin", ...ids], { cwd: root, stdio: "pipe", maxBuffer: 16 * 1024 * 1024 });
    ids.forEach(id => present.add(id));
  }
  report.prefetch = { discoveredPaths: missing.size, fetchedObjects: ids.length };
  discovery = false; inject = true; errors.length = 0;
  log("optional-images-fail-without-blocking-treatment-owner");
  await open("classic"); await ready();
  await page.locator("[data-hunt-feral-medical-error-v257]").waitFor();
  const failed = await state(); assert.equal(failed.ready, false); assert.equal(failed.loaded, true);
  const noTool = await page.evaluate(() => window.feralMedicalQA.render("application", .4, 1));
  assert.equal(noTool.toolDrawn, false); assert.equal(noTool.handDrawn, null);
  await capture("01-optional-image-error", page.locator("[data-hunt-feral-medical-error-v257]"));
  inject = false;
  await page.getByRole("button", { name: "Réessayer le dispositif Feral", exact: true }).click();
  await page.waitForFunction(() => window.feralMedicalQA.state().ready);
  const recovered = await state(); assert.equal(recovered.charges, failed.charges); assert.equal(recovered.health, failed.health);
  assert.deepEqual(recovered.appearance, failed.appearance); assert.deepEqual(recovered.treatment, failed.treatment);
  const retryUrls = requests.filter(r => [toolPath, handPath].includes(r.path) && r.url.includes("feral-medical-v258=")).map(r => r.url);
  assert.equal(new Set(retryUrls).size, 2);
  const previousGeneration = recovered.generation;
  await page.locator("[data-remount]").click();
  await page.waitForFunction(generation => window.feralMedicalQA.state().generation > generation && window.feralMedicalQA.state().loaded, previousGeneration);
  const remounted = await state(); assert.equal(remounted.ready, true); assert.equal(remounted.charges, failed.charges);
  const lastUrls = requests.filter(r => [toolPath, handPath].includes(r.path)).slice(-2).map(r => r.url).sort();
  assert.deepEqual(lastUrls, [...new Set(retryUrls)].sort(), "replacement AssetBank reuses successful cache-busted URLs");
  cases.push({ name: "real-optional-image-failure-retry-and-bank-recreation", failed, recovered, remounted, retryUrls });
  for (const body of bodies) {
    log("real-render-" + body);
    if (body !== "classic") { await open(body); await ready(); }
    for (const facing of [-1, 1]) for (const [phase, progress] of [
      ["idle", 0], ["preparation", .4], ["application", .4], ["application", .86], ["application", .98], ["interrupted", .4], ["climb", .4],
    ]) {
      const observation = await page.evaluate(([phase, progress, facing]) => window.feralMedicalQA.render(phase, progress, facing), [phase, progress, facing]);
      assert.ok(observation.pixels > 4000, JSON.stringify(observation)); assert.ok(observation.opaquePixels > 2000);
      assert.ok(observation.alphaError <= 1, JSON.stringify(observation)); assert.equal(observation.ghostPixels, 0);
      const active = phase === "preparation" || phase === "application";
      assert.equal(observation.toolDrawn, active); assert.equal(!!observation.handDrawn, active);
      if (observation.contact?.reach === 1) assert.ok(Math.hypot(observation.contact.application.x - observation.contact.target.x,
        observation.contact.application.y - observation.contact.target.y) < 1e-7);
      cases.push(observation);
      if (facing === 1 && (phase === "application" && progress < .9 || phase === "idle")) await capture(`${body}-${phase}-${progress}`);
    }
  }
  assert.deepEqual(errors, []); report.passed = true; log("passed");
} catch (error) { failure = error; report.failure = String(error.stack ?? error); console.error(report.failure); }
finally {
  await browser?.close(); await new Promise(resolve => server ? server.close(resolve) : resolve());
  report.requests = requests; report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
}
if (failure) process.exitCode = 1;
