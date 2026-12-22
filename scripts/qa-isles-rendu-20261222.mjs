#!/usr/bin/env node
/** Story ISLES-RENDU-A: the light of the hour and of the weather in the real Isles mode (islesDaylightV1), at eye level and from above.
 * Hour, weather and place are set with the QA hooks; the game runs otherwise untouched. WebGL runs on SwiftShader: no performance claim.
 * Usage: [QA_SCENES=midi,couchant] [QA_AVANT=1] [QA_OUT=dir] node scripts/qa-isles-rendu-20261222.mjs
 * QA_AVANT=1 leaves `daylight` out of the view, to compare. */
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {createServer} from "node:http";
import {extname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url)), before = process.env.QA_AVANT === "1", undone = [];
const out = resolve(root, process.env.QA_OUT ?? "production/qa/evidence/isles-rendu-20261222");
const SCENES = {
  matin: {hour: 7.4, weather: "clair", turns: 3}, midi: {hour: 12.5, weather: "clair"}, couchant: {hour: 18.6, weather: "clair", turns: 1}, nuit: {hour: 23, weather: "clair"},
  pluie: {hour: 14, weather: "pluie"}, orage: {hour: 16, weather: "orage"}, brouillard: {hour: 10, weather: "brouillard"}, neige: {hour: 12, weather: "neige"},
  sable: {hour: 15, weather: "tempete-de-sable"}, cendres: {hour: 13, weather: "cendres"},
};
const wanted = (process.env.QA_SCENES ?? Object.keys(SCENES).join(",")).split(",");
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false, format: "iife", platform: "browser",
  target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*"], loader: {".module.css": "local-css"}, jsx: "automatic",
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'},
  plugins: before ? [{name: "avant", setup(b) { b.onLoad({filter: /IslesModeV1\.tsx$/}, async args => {
    const text = await readFile(args.path, "utf8"); assert.ok(text.includes("daylight: {hour:")); undone.push("daylight");
    return {contents: text.replace("daylight: {hour:", "daylight: undefined && {hour:"), loader: "tsx"}; }); }}] : []});
const js = bundle.outputFiles.find(f => f.path.endsWith(".js")).contents, css = bundle.outputFiles.find(f => f.path.endsWith(".css"))?.contents ?? "", cache = new Map();
/** A file of public/, from the disk or, in a sparse checkout, from the commit. */
async function asset(url) {
  if (!cache.has(url)) cache.set(url, await readFile(resolve(root, "public" + url)).catch(() => {
    try { return execFileSync("git", ["-C", root, "show", "HEAD:public" + url], {maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"]}); } catch { return null; } }));
  return cache.get(url);
}
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary", ".svg": "image/svg+xml"};
const server = createServer(async (request, response) => {
  const url = decodeURIComponent(request.url.split("?")[0]);
  const send = (type, body) => { response.writeHead(200, {"content-type": type}); response.end(body); };
  if (url === "/fixture.js") return send("text/javascript", js);
  if (url === "/fixture.css") return send("text/css", css);
  if (url === "/") return send("text/html", '<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000}</style><div id="root"></div><script src="/fixture.js"></script></html>');
  const bytes = /^\/(game|audio)\//.test(url) && !url.split("/").includes("..") ? await asset(url) : null;
  if (bytes) return send(types[extname(url)] ?? "application/octet-stream", bytes);
  response.writeHead(404); response.end();
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const report = {story: "ISLES-RENDU-A", before, renderer: "Chromium headless, WebGL2 SwiftShader", scenes: {}, errors: []};
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]});
try {
  const page = await browser.newPage({viewport: {width: 1100, height: 620}});
  page.on("pageerror", error => report.errors.push(String(error).slice(0, 400)));
  page.on("console", message => { if (/THREE|shader|GL_|WebGL/i.test(message.text()) && message.type() === "error") report.errors.push(message.text().slice(0, 600)); });
  await page.goto("http://127.0.0.1:" + server.address().port);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.() && window.__islesV1.stats().drawCalls > 0, null, {timeout: 100000});
  if (process.env.QA_PLACE) await page.evaluate(([x, z]) => window.__islesV1.travel(x, z), process.env.QA_PLACE.split(",").map(Number));
  const mode = async label => { await page.keyboard.press("Escape"); await page.waitForFunction(() => window.__islesV1.paused());
    await page.getByRole("button", {name: label, exact: true}).click(); await page.getByRole("button", {name: "Reprendre la chasse", exact: true}).click(); await page.waitForFunction(() => !window.__islesV1.paused()); };
  let faced = 0;
  const take = async (name, suffix) => {
    const {hour, weather, turns = 0} = SCENES[name];
    // Key R turns the eye-level view by a quarter: towards the sun of the morning or of the evening.
    if (!suffix) while (faced % 4 !== turns) { await page.keyboard.press("KeyR"); faced++; }
    // The jump of the clock is long: the view shows the new weather at once instead of easing towards it.
    const seconds = await page.evaluate(([h, w]) => { const q = window.__islesV1; q.forceWeather(w); q.setHour(h); return q.seconds(); }, [hour, weather]);
    await page.waitForFunction(from => window.__islesV1.seconds() > from + .5, seconds, {timeout: 30000});
    await page.screenshot({path: resolve(out, (before ? "avant-" : "") + name + suffix + ".jpg"), type: "jpeg", quality: 78});
    report.scenes[name + suffix] = await page.evaluate(() => { const q = window.__islesV1, a = q.actor(); return {x: Math.round(a.x), z: Math.round(a.z), hidden: document.hidden, drawCalls: q.stats().drawCalls}; });
  };
  if (process.env.QA_VUE !== "oeil") for (const name of wanted) await take(name, "-dessus");
  if (process.env.QA_VUE !== "dessus") { await mode("FPS mobile"); for (const name of wanted) await take(name, ""); }
  assert.deepEqual(report.errors, []);
  if (before) assert.deepEqual(undone, ["daylight"]);
} finally {
  await writeFile(resolve(out, before ? "rapport-avant.json" : "rapport.json"), JSON.stringify(report, null, 1) + "\n");
  await browser.close(); server.close();
}
console.log(JSON.stringify(report));
