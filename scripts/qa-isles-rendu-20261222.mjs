#!/usr/bin/env node
/** Story ISLES-RENDU-A: the light of the hour and of the weather in the real Isles mode (islesDaylightV1), at eye level and from above.
 * Hour, weather and place are set with the QA hooks; the game runs otherwise untouched. WebGL runs on SwiftShader: no performance claim.
 * Usage: [QA_SCENES=midi,couchant] [QA_AVANT=1] [QA_OUT=dir] node scripts/qa-isles-rendu-20261222.mjs
 * QA_AVANT=1 leaves `daylight` out of the view, and the eye-level plants of ISLES-RENDU-B, to compare. QA_SEEK=tree|pine|palm|bush|grass|shore|pond|lava finds such a place; QA_NAGE=1|2 swims or dives off a shore; QA_NU=1 hides the interface; QA_TURNS=0..3 turns the eye-level view by quarters. */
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
  tempete: {hour: 15, weather: "tempete"}, sable: {hour: 15, weather: "tempete-de-sable"}, cendres: {hour: 13, weather: "cendres"},
};
const wanted = (process.env.QA_SCENES ?? Object.keys(SCENES).join(",")).split(",");
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false, format: "iife", platform: "browser",
  target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*"], loader: {".module.css": "local-css"}, jsx: "automatic",
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'},
  plugins: before ? [{name: "avant", setup(b) { b.onLoad({filter: /IslesModeV1\.tsx$/}, async args => {
    const text = await readFile(args.path, "utf8"); assert.ok(text.includes("daylight: {hour:")); undone.push("daylight");
    return {contents: text.replace("daylight: {hour:", "daylight: undefined && {hour:"), loader: "tsx"}; });
    b.onLoad({filter: /islesSceneV1\.ts$/}, async args => { const text = await readFile(args.path, "utf8"), call = "applyNature(!!firstPerson && ";
      assert.ok(text.includes(call)); undone.push("nature"); return {contents: text.replace(call, "applyNature(false && "), loader: "ts"}; }); }}] : []});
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
const report = {story: "ISLES-RENDU", before, renderer: "Chromium headless, WebGL2 SwiftShader", scenes: {}, errors: []};
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]});
try {
  const page = await browser.newPage({viewport: {width: 1100, height: 620}});
  page.on("pageerror", error => report.errors.push(String(error).slice(0, 400)));
  page.on("console", message => { if (/THREE|shader|GL_|WebGL/i.test(message.text()) && message.type() === "error") report.errors.push(message.text().slice(0, 600)); });
  if (process.env.QA_QUALITY) await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [(await readFile(resolve(root, "app/game/IslesModeV1.tsx"), "utf8")).match(/SUITE_QUALITY_KEY = "([^"]+)"/)[1], process.env.QA_QUALITY]);
  await page.goto("http://127.0.0.1:" + server.address().port);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.() && window.__islesV1.stats().drawCalls > 0, null, {timeout: 100000});
  if (process.env.QA_PLACE) await page.evaluate(([x, z]) => window.__islesV1.travel(x, z), process.env.QA_PLACE.split(",").map(Number));
  // QA_SEEK=tree: a clearing beside trees of that kind (map tiles read by the hook), widening around the start or QA_PLACE.
  if (process.env.QA_SEEK) report.place = await page.evaluate(kind => {
    const q = window.__islesV1, a = q.actor(), t = 2, at = (x, z) => q.mapTileAt(x, z);
    for (const from of [a, ...q.archipelago().sites]) for (let ring = 0; ring < 45; ring++) for (let n = 0; n < Math.max(1, Math.min(24, ring)); n++) {
      const turn = n / Math.max(1, Math.min(24, ring)) * Math.PI * 2, x = Math.floor((from.x + Math.cos(turn) * ring * 8) / t) * t + 1, z = Math.floor((from.z + Math.sin(turn) * ring * 8) / t) * t + 1;
      const here = at(x, z); if (!here || !["grass", "jungle", "savanna", "snow", "sand", "mud"].concat(kind === "lava" ? ["rock"] : []).includes(here.kind)) continue;
      let wanted = 0, near = 0, open = 0; const side = [0, 0, 0, 0];
      for (let dz = -7; dz <= 7; dz++) for (let dx = -7; dx <= 7; dx++) { const cell = at(x + dx * t, z + dz * t), far = Math.hypot(dx, dz); if (!cell) continue;
        if (kind === "shore" ? cell.kind === "water" : kind === "pond" ? cell.kind === "ford" && cell.height > .5 : kind === "lava" ? cell.kind === "lava" : false) { if (far < 2) near++; else wanted++; if (Math.abs(dx) < 3 && Math.abs(dz) > 1) side[dz < 0 ? 0 : 2]++; if (Math.abs(dz) < 3 && Math.abs(dx) > 1) side[dx < 0 ? 1 : 3]++; continue; }
        if (cell.kind === kind) { if (far < 3) near++; else wanted++; } else if (["grass", "jungle", "savanna", "sand", "snow", "mud"].includes(cell.kind)) open++; }
      if (kind === "lava" ? wanted > 14 && near === 0 : kind === "shore" || kind === "pond" ? wanted > (kind === "shore" ? 80 : 20) && near < 3 && open > 30 && (kind === "pond" || here.height < 1.6) : kind === "grass" ? wanted > 120 : wanted >= 6 && near === 0 && open > 60) { q.place(x, z, here.height); return {kind, x, z, ground: here.kind, wanted, side}; }
    }
    return null;
  }, process.env.QA_SEEK);
  if (process.env.QA_SEEK) { assert.ok(report.place, "no such place"); await page.waitForFunction(p => Math.hypot(window.__islesV1.actor().x - p.x, window.__islesV1.actor().z - p.z) < 6, report.place); await page.waitForTimeout(1500); }
  const mode = async label => { await page.keyboard.press("Escape"); await page.waitForFunction(() => window.__islesV1.paused());
    await page.getByRole("button", {name: label, exact: true}).click(); await page.getByRole("button", {name: "Reprendre la chasse", exact: true}).click(); await page.waitForFunction(() => !window.__islesV1.paused()); };
  // QA_NAGE=1 puts the hunter in the sea of that shore; 2 also holds the key that dives.
  if (process.env.QA_NAGE && report.place) {
    await page.evaluate(([p, out]) => { const q = window.__islesV1, face = p.side.indexOf(Math.max(...p.side)), [dx, dz] = [[0, -1], [-1, 0], [0, 1], [1, 0]][face];
      for (let far = 2; far < 60; far += 2) { const cell = q.mapTileAt(p.x + dx * far, p.z + dz * far); if (cell?.kind === "water") { q.place(p.x + dx * (far + out), p.z + dz * (far + out), -.4); return; } } }, [report.place, process.env.QA_NAGE === "2" ? 46 : 10]);
    await page.waitForTimeout(1200);
  }
  let faced = 0;
  const take = async (name, suffix) => {
    const {hour, weather, turns: own = 0} = SCENES[name], side = report.place?.side ?? [0], face = side.indexOf(Math.max(...side));
    // Beside water the view turns to it, unless QA_TURNS says otherwise.
    const turns = process.env.QA_TURNS ? Number(process.env.QA_TURNS) : ["shore", "pond", "lava"].includes(process.env.QA_SEEK) ? [2, 1, 0, 3][face] : own;
    // Key R turns the eye-level view by a quarter: towards the sun of the morning or of the evening.
    if (!suffix) while (faced % 4 !== turns) { await page.keyboard.press("KeyR"); faced++; }
    // The jump of the clock is long: the view shows the new weather at once instead of easing towards it.
    const seconds = await page.evaluate(([h, w]) => { const q = window.__islesV1; q.forceWeather(w); q.setHour(h); return q.seconds(); }, [hour, weather]);
    if (process.env.QA_NAGE === "2" && !suffix) { await page.keyboard.down("Space"); await page.waitForFunction(() => window.__islesV1.dive().depth > 1, null, {timeout: 30000}); }
    if (process.env.QA_NAGE === "1") { await page.keyboard.down("KeyW"); await page.waitForTimeout(900); }
    if (process.env.QA_HAUT) { await page.keyboard.down("ArrowUp"); await page.waitForTimeout(Number(process.env.QA_HAUT)); await page.keyboard.up("ArrowUp"); }
    await page.waitForFunction(from => window.__islesV1.seconds() > from + .5, seconds, {timeout: 30000});
    const pace = await page.evaluate(() => new Promise(done => { let n = 0; const start = performance.now(), tick = () => ++n < 12 ? requestAnimationFrame(tick) : done(Math.round((performance.now() - start) / 12)); requestAnimationFrame(tick); }));
    const bare = process.env.QA_NU === "1" ? await page.addStyleTag({content: "body *{visibility:hidden!important} canvas{visibility:visible!important}"}) : null;
    await page.screenshot({path: resolve(out, (before ? "avant-" : "") + (process.env.QA_SEEK ? process.env.QA_SEEK + "-" : "") + name + suffix + ".jpg"), type: "jpeg", quality: 78});
    await page.keyboard.up("KeyW"); await page.keyboard.up("Space");
    await bare?.evaluate(node => node.remove());
    // Time between images of a software renderer: only useful to compare two runs of the same machine.
    report.scenes[name + suffix] = await page.evaluate(() => { const q = window.__islesV1, a = q.actor(); return {x: Math.round(a.x), z: Math.round(a.z), hidden: document.hidden, drawCalls: q.stats().drawCalls, triangles: q.stats().renderTriangles}; });
    report.scenes[name + suffix].msPerImage = pace;
  };
  if (process.env.QA_VUE !== "oeil") for (const name of wanted) await take(name, "-dessus");
  if (process.env.QA_VUE !== "dessus") { await mode("FPS mobile"); for (const name of wanted) await take(name, ""); }
  assert.deepEqual(report.errors, []);
  if (before) assert.deepEqual(undone.sort(), ["daylight", "nature"]);
} finally {
  await writeFile(resolve(out, before ? "rapport-avant.json" : "rapport.json"), JSON.stringify(report, null, 1) + "\n");
  await browser.close(); server.close();
}
console.log(JSON.stringify(report));
