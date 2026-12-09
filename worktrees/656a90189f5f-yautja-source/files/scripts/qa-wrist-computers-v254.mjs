/** Dedicated production-helper/DOM/Canvas inspection; not a full-game or human art certification. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(root, "production/freeroam-continuation-v254/wrist-computers");
await mkdir(output, { recursive: true });
const sourceFiles = ["app/game/data/wristComputersV254.json", "app/game/hunterWristComputerV254.ts",
  "app/game/WristComputerLayerV254.tsx", "tests/browser/wrist-computers-v254.fixture.tsx", "scripts/qa-wrist-computers-v254.mjs"];
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const hashes = Object.fromEntries(await Promise.all(sourceFiles.map(async path => [path, sha(await readFile(resolve(root, path)))])));
const spec = JSON.parse(await readFile(resolve(root, sourceFiles[0]), "utf8"));
const assets = new Map(await Promise.all(spec.profiles.map(async profile => {
  const bytes = await readFile(resolve(root, "public", "." + profile.asset.src));
  assert.equal(sha(bytes), profile.asset.sha256); return [profile.asset.src, bytes];
})));
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/wrist-computers-v254.fixture.tsx"],
  bundle: true, write: false, platform: "browser", format: "iife", jsx: "automatic", target: "es2022", logLevel: "silent" });
let browser, server, failure;
const cases = [], captures = [], errors = [], missing = [];
try {
  server = createServer((request, response) => {
    const path = new URL(request.url || "/", "http://localhost").pathname;
    const send = (status, type, body = "") => { response.writeHead(status, { "Content-Type": type }); response.end(body); };
    if (path === "/") return send(200, "text/html", '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Wristcomputer V254 QA</title><style>body{margin:24px;background:#14221c;color:#e8e9dc;font:15px Arial}label{display:inline-block;margin:8px}main{display:flex;gap:12px;margin-top:24px}figure{margin:0;padding:16px;background:#25372d}figcaption{height:28px}canvas,[data-dom]{display:block;background:transparent}section{max-width:250px;padding:8px}output[hidden]{display:none}</style><div id="root"></div><script src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript", bundle.outputFiles[0].contents);
    if (path === "/favicon.ico") return send(204, "text/plain");
    if (assets.has(path)) return send(200, "image/png", assets.get(path));
    missing.push(path); return send(404, "text/plain");
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--single-process", "--disable-gpu"] });
  const page = await browser.newPage({ viewport: { width: 1000, height: 720 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(String(error)));
  const state = async () => JSON.parse(await page.locator("[data-state]").textContent());
  const ready = async () => {
    await page.waitForFunction(() => JSON.parse(document.querySelector("[data-state]").textContent).ready);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  const capture = async label => {
    const file = resolve(output, label + ".png"); await page.locator("[data-proof]").screenshot({ path: file });
    captures.push({ path: relative(root, file).split(sep).join("/"), sha256: sha(await readFile(file)) });
  };
  const compare = async label => {
    const dom = await sharp(await page.locator("[data-dom]").screenshot()).removeAlpha().raw().toBuffer();
    const canvas = await sharp(await page.locator("[data-canvas]").screenshot()).removeAlpha().raw().toBuffer();
    assert.equal(dom.length, canvas.length);
    let difference = 0, occupied = 0;
    for (let i = 0; i < dom.length; i++) { difference += Math.abs(dom[i] - canvas[i]); if (dom[i] !== [37, 55, 45][i % 3]) occupied++; }
    const meanDifference = difference / dom.length;
    assert.ok(occupied > 2000, "real occupied component pixels are rendered");
    assert.ok(meanDifference < 3, `${label}: DOM/Canvas mean difference ${meanDifference}`);
    cases.push({ label, state: await state(), meanDifference, nonBackgroundChannels: occupied });
  };
  await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: "domcontentloaded" }); await ready();
  for (const profile of spec.profiles) {
    await page.locator("[data-model]").selectOption(profile.id); await ready();
    for (const facing of [1, -1]) {
      await page.locator("[data-facing]").selectOption(String(facing));
      for (const progress of [0, .35, .7, 1]) {
        await page.locator("[data-progress]").fill(String(progress)); await ready();
        assert.equal((await state()).effective, progress);
        await compare(`${profile.id}/${facing}/${progress}`);
        if (facing === 1 && [0, .35, 1].includes(progress)) await capture(`${profile.id}-${progress === 0 ? "closed" : progress === 1 ? "open" : "opening"}`);
      }
    }
    await page.locator("[data-grip]").check(); await ready(); assert.equal((await state()).effective, 0);
    await compare(`${profile.id}/grip`);
    await page.locator("[data-cloak]").check(); await ready(); await compare(`${profile.id}/grip-cloak`);
    await capture(`${profile.id}-grip-cloak`);
    await page.locator("[data-cloak]").uncheck(); await page.locator("[data-grip]").uncheck(); await ready();
  }
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
  for (const path of sourceFiles) assert.equal(sha(await readFile(resolve(root, path))), hashes[path], "source changed during QA");
} catch (error) { failure = error; }
finally { await browser?.close(); if (server) await new Promise(resolve => server.close(resolve)); }
const report = { schemaVersion: 1, date: new Date().toISOString(), status: failure ? "failed" : "passed",
  scope: "Dedicated real helper and DOM/Canvas adapter. No full-game flow or human 1:1 art certification.",
  sourceHashes: hashes, assets: spec.profiles.map(p => p.asset), cases, captures, errors, missing,
  ...(failure ? { failure: String(failure) } : {}) };
await writeFile(resolve(output, "browser-verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, cases: cases.length, captures: captures.length,
  maximumPixelDifference: Math.max(...cases.map(c => c.meanDifference)), report: relative(root, resolve(output, "browser-verification.json")) }));
if (failure) throw failure;
