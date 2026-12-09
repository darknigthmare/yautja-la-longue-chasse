/** Actual MobilityGarage, source preview and save writer. Requires the shared Chromium slot. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, extname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { readPublicAssetV252 } from "./lib/read-public-asset-v252.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "production/freeroam-recovery-v258/canopy");
await mkdir(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/mobility/browser-entry.tsx"],
  bundle: true, write: false, platform: "browser", format: "iife", jsx: "automatic", target: "es2022", logLevel: "silent",
  metafile: true, outfile: "/tmp/yautja-canopy-v258/fixture.js", external: ["/game/*", "/assets/*"],
  plugins: [{ name: "distinct-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }],
});
const javascript = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const sourcePaths = [...new Set([...Object.keys(bundle.metafile.inputs).filter(path => !path.startsWith("node_modules/")),
  "scripts/qa-canopy-deployment-v258.mjs"])].sort();
const sourceHashes = Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, hash(await readFile(resolve(root, path)))])));
const manifest = JSON.parse(await readFile(resolve(root, "app/game/data/canopyDeploymentV257.json"), "utf8"));
const studySources = new Set(manifest.poses.map(pose => pose.src));
const sourceBytes = new Map(), requests = [], checks = [], captures = [], errors = [], missing = [];
const tiny = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==", "base64");
let fault = null, server, browser, failure;
const launchBrowser = () => chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--single-process", "--disable-gpu"] });
const detailsSelector = "[data-canopy-deployment-v257]";
const playerSelector = "[data-canopy-deployment-player-v257]";
const poseSelector = "[data-canopy-active-pose-v257]";
const stage = label => console.log(JSON.stringify({ stage: label }));
try {
  server = createServer((request, response) => {
    const url = new URL(request.url || "/", "http://localhost"), path = url.pathname;
    const send = (status, type, body = "", cache = "no-store") => {
      response.writeHead(status, { "Content-Type": type, "Cache-Control": cache }); response.end(body);
    };
    if (path === "/") return send(200, "text/html", '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Garage réel · Canopy V258</title><link rel="stylesheet" href="/qa.css"><style>body{margin:0;background:#0a1115;color:#e3ead7;font-family:system-ui,sans-serif}*{box-sizing:border-box}</style><div id="root"></div><script src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript", javascript.contents);
    if (path === "/qa.css") return send(200, "text/css", css?.contents ?? "");
    if (path === "/favicon.ico") return send(204, "text/plain");
    if (studySources.has(path)) {
      requests.push(url.pathname + url.search);
      if (fault?.src === path && !url.searchParams.has("canopyRetryV257")) {
        if (fault.kind === "http") return send(503, "text/plain", "controlled source outage");
        return send(200, "image/png", tiny, "public, max-age=3600");
      }
    }
    if (!sourceBytes.has(path)) sourceBytes.set(path, readPublicAssetV252(root, path));
    const bytes = sourceBytes.get(path);
    if (!bytes) { missing.push(path); return send(404, "text/plain"); }
    return send(200, ({ ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" })[extname(path)] ?? "application/octet-stream",
      bytes, studySources.has(path) ? "public, max-age=3600" : "no-store");
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  browser = await launchBrowser();
  const context = await browser.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(String(error))); page.setDefaultTimeout(20000);
  const url = `http://127.0.0.1:${server.address().port}/`;
  const selectCanopy = async target => {
    await target.locator('[data-mobility-model="canopy_glider"]').click();
    await target.locator(detailsSelector).waitFor();
  };
  const open = async target => { await target.locator(detailsSelector + " > summary").click(); await target.locator(playerSelector).waitFor(); };
  const ready = async target => target.locator('[data-canopy-source-ready-v257="true"]').waitFor();
  const active = target => target.locator(poseSelector).getAttribute("data-canopy-active-pose-v257");
  const stopped = target => target.locator('[data-canopy-playback-v257="stopped"]').waitFor();
  const choose = async (target, id) => target.getByRole("button", { name: manifest.poses.find(pose => pose.id === id).label, exact: true }).click();
  const screenshot = async (target, name) => {
    const path = resolve(out, name + ".png"); await target.locator(detailsSelector).screenshot({ path });
    captures.push({ path: relative(root, path), sha256: hash(await readFile(path)) });
  };
  const saved = target => target.evaluate(() => localStorage.getItem("yautja-long-hunt.save"));

  stage("closed-lazy-actual-garage");
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await selectCanopy(page);
  assert.equal(await page.locator(playerSelector).count(), 0);
  assert.equal(requests.filter(path => path.startsWith("/game/mobility/v257/")).length, 0, "closed study requests no new pose image");
  const before = await saved(page);
  assert.ok(before);
  await open(page); await ready(page);
  assert.equal(await active(page), "deployed");
  assert.equal(await page.locator("[data-canopy-pose-v257]").count(), 5);
  const sources = await page.locator("[data-canopy-pose-v257]").evaluateAll(images => images.map(image => ({
    id: image.getAttribute("data-canopy-pose-v257"), width: image.naturalWidth, height: image.naturalHeight,
  })));
  assert.ok(sources.every(source => source.width === 1536 && source.height === 1024));
  checks.push("Actual garage leaves the collapsed study unmounted and loads exactly five native-sized sources on opening.");

  stage("manual-and-playback");
  for (const pose of manifest.poses) { await choose(page, pose.id); assert.equal(await active(page), pose.id); }
  await page.getByRole("button", { name: "Replier", exact: true }).click();
  await page.locator('[data-canopy-active-pose-v257="folded"]').waitFor(); await stopped(page);
  await page.getByRole("button", { name: "Déployer", exact: true }).click();
  await page.locator('[data-canopy-active-pose-v257="deployed"]').waitFor(); await stopped(page);
  await choose(page, "half"); await screenshot(page, "garage-half-desktop");
  await page.getByRole("button", { name: "Replier", exact: true }).click();
  await page.getByRole("button", { name: "Arrêter", exact: true }).click();
  const held = await active(page); await page.waitForTimeout(450); assert.equal(await active(page), held);
  await page.getByRole("button", { name: "Déployer", exact: true }).click();
  await choose(page, "opening"); await stopped(page);
  await page.waitForTimeout(450); assert.equal(await active(page), "opening");
  checks.push("Five manual poses, finite fold/deploy playback and explicit or manual interruption preserve the selected pose.");

  stage("lifecycle-and-accessibility");
  await page.getByRole("button", { name: "Déployer", exact: true }).click();
  await page.locator(detailsSelector + " > summary").click();
  await page.locator(playerSelector).waitFor({ state: "detached" });
  await page.waitForTimeout(450); await open(page); await ready(page);
  assert.equal(await active(page), "deployed"); await stopped(page);
  await page.getByRole("button", { name: "Replier", exact: true }).click();
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); });
  await stopped(page); const hiddenPose = await active(page); await page.waitForTimeout(450); assert.equal(await active(page), hiddenPose);
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event("visibilitychange")); });
  await page.waitForTimeout(450); await stopped(page);
  await page.getByRole("button", { name: "Replier", exact: true }).click();
  await page.emulateMedia({ reducedMotion: "reduce" }); await stopped(page);
  assert.equal(await page.getByRole("button", { name: "Replier", exact: true }).isDisabled(), true);
  assert.equal(await page.getByRole("button", { name: "Déployer", exact: true }).isDisabled(), true);
  await choose(page, "half"); assert.equal(await active(page), "half");
  await page.setViewportSize({ width: 390, height: 844 });
  await screenshot(page, "garage-half-touch-reduced-motion");
  const layout = await page.locator(detailsSelector).evaluate(element => ({
    width: element.getBoundingClientRect().width, scrollWidth: document.documentElement.scrollWidth,
    viewport: window.innerWidth, visibleImages: [...element.querySelectorAll("img")].filter(image => !image.hidden).map(image => ({
      width: image.getBoundingClientRect().width, height: image.getBoundingClientRect().height,
    })),
  }));
  assert.ok(layout.width <= 390 && layout.scrollWidth <= layout.viewport + 1, JSON.stringify(layout));
  assert.equal(layout.visibleImages.length, 1);
  assert.ok(Math.abs(layout.visibleImages[0].width / layout.visibleImages[0].height - 1.5) < .02);
  assert.equal(await saved(page), before, "all study interactions leave the actual campaign save byte-for-byte unchanged");
  checks.push("Closing, document hiding and reduced motion stop playback without restarting; manual inspection remains available at 390px with unchanged save bytes.");
  await browser.close();
  browser = await launchBrowser();

  stage("cached-wrong-size-and-retry-remount");
  fault = { src: manifest.poses[0].src, kind: "dimensions" };
  const faultContext = await browser.newContext({ viewport: { width: 1100, height: 900 } });
  const faultPage = await faultContext.newPage();
  faultPage.on("pageerror", error => errors.push(String(error))); faultPage.setDefaultTimeout(20000);
  await faultPage.goto(url, { waitUntil: "domcontentloaded" }); await selectCanopy(faultPage);
  const faultBefore = await saved(faultPage);
  await open(faultPage);
  await faultPage.locator('[data-canopy-pose-v257="folded"][data-canopy-source-state-v257="failed"]').waitFor({ state: "attached" });
  assert.equal(await faultPage.getByRole("button", { name: "Replier", exact: true }).isDisabled(), true);
  await choose(faultPage, "almost"); assert.equal(await active(faultPage), "almost");
  const attemptBefore = requests.length;
  fault = null;
  await faultPage.getByRole("button", { name: "Recharger les vues indisponibles", exact: true }).click(); await ready(faultPage);
  const retried = requests.slice(attemptBefore);
  assert.deepEqual(retried, [manifest.poses[0].src + "?canopyRetryV257=1"], "only failed source receives a fresh URL");
  await faultPage.locator(detailsSelector + " > summary").click();
  await faultPage.locator(playerSelector).waitFor({ state: "detached" });
  await open(faultPage); await ready(faultPage);
  assert.equal(await faultPage.locator('[data-canopy-pose-v257="folded"]').getAttribute("data-canopy-attempt-v257"), "1");
  assert.ok((await faultPage.locator('[data-canopy-pose-v257="folded"]').getAttribute("src")).endsWith("?canopyRetryV257=1"));
  await faultPage.locator('[data-mobility-model="sand_skimmer"]').click();
  await faultPage.locator(detailsSelector).waitFor({ state: "detached" });
  await selectCanopy(faultPage); await open(faultPage); await ready(faultPage);
  assert.equal(await faultPage.locator('[data-canopy-pose-v257="folded"]').getAttribute("data-canopy-attempt-v257"), "1");
  await choose(faultPage, "folded"); await screenshot(faultPage, "garage-folded-after-cache-retry");
  assert.equal(await saved(faultPage), faultBefore);
  checks.push("A cacheable wrong-size PNG fails closed; only that source retries with a new URL, retained across details and full model remounts.");
  await browser.close();
  browser = await launchBrowser();

  stage("http-source-failure");
  fault = { src: manifest.poses[2].src, kind: "http" };
  const httpContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const httpPage = await httpContext.newPage();
  httpPage.on("pageerror", error => errors.push(String(error))); httpPage.setDefaultTimeout(20000);
  await httpPage.goto(url, { waitUntil: "domcontentloaded" }); await selectCanopy(httpPage); await open(httpPage);
  await httpPage.locator('[data-canopy-pose-v257="half"][data-canopy-source-state-v257="failed"]').waitFor({ state: "attached" });
  await choose(httpPage, "half"); await screenshot(httpPage, "garage-source-unavailable-touch");
  fault = null;
  await httpPage.getByRole("button", { name: "Recharger les vues indisponibles", exact: true }).click(); await ready(httpPage);
  checks.push("An unavailable HTTP source produces a usable failure state and an effective retry on touch.");
  await browser.close();
  assert.deepEqual(errors, [], "no runtime page errors");
  assert.deepEqual(missing, [], "all requested public sources exist");
} catch (error) { failure = String(error?.stack ?? error); console.error(failure); }
finally { await browser?.close(); if (server) await new Promise(resolve => server.close(resolve)); }
const report = { status: failure ? "FAIL" : "PASS", generatedAt: new Date().toISOString(),
  scope: "Actual MobilityGarage component with real save writer; isolated browser fixture, not a complete in-game travel session.",
  sourceHashes, generatedArtValidated: false, canonicalFidelity: "not-certified-1-to-1", historicalBrowserProofReused: false,
  checks, captures, requests, errors, missing, ...(failure ? { failure } : {}) };
await writeFile(resolve(out, "browser-verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, checks: checks.length, captures: captures.length, report: relative(root, resolve(out, "browser-verification.json")) }));
if (failure) process.exitCode = 1;
