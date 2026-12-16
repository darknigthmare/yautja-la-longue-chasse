#!/usr/bin/env node
/**
 * Story ISLES-LOT-U — browser recipe of the readability of the world markers of the Bio-mask HUD, in the production IslesModeV1
 * (archipelago) bundled with esbuild (tests/browser/isles-hud-aaa.fixture.tsx) and driven in headless Chromium, as
 * scripts/qa-isles-lot-t-20261215.mjs does. Only the QA hooks (window.__islesV1) are used.
 * `--phase avant` bundles IslesModeV1.tsx and its CSS from the base commit (`--base`, default 9c31e19759, the tip of
 * origin/codex/retour-du-chasseur-20261215 when lot U started), with the QA hook `qaSearchers` copied from this branch so the same scene can be
 * staged; `--phase apres` bundles this branch.
 * Scenes, at 960×540 and 1920×1080: Calder 4.1 Downtown at 11 h (the spot of lot T), then the same spot with six people searching
 * for the hunter, two close together and four 38-44 m away (off screen at the default zoom).
 * Measures, from the DOM: each marker box, whether the screen edge cuts it, whether it covers a fixed HUD panel.
 * Usage: node scripts/qa-isles-lot-u-20261216.mjs --phase avant|apres [--output dir] [--port n]
 */
import {createServer} from "node:http";
import {readFile, mkdir, writeFile, stat} from "node:fs/promises";
import {existsSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), arg = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args[i + 1]; };
const phase = arg("--phase", "apres"), base = arg("--base", "9c31e19759");
const out = resolve(root, arg("--output", "production/qa/evidence/isles-lot-u-20261216"));
const port = Number(arg("--port", String(41000 + Math.floor(Math.random() * 8000))));
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
await mkdir(out, {recursive: true});

const HOOK_START = "        /** ISLES-LOT-U (QA only)", CALM = "        calm: () => { if (living) {";
/** Phase « avant »: the play layer and its CSS of the base branch, with the QA hook of this branch added. */
const before = {name: "isles-lot-u-avant", setup(b) {
  if (phase !== "avant") return;
  const git = path => execFileSync("git", ["show", base + ":" + path], {cwd: root, encoding: "utf8", maxBuffer: 64 << 20});
  b.onLoad({filter: /app[\\/]game[\\/]IslesModeV1\.tsx$/}, async loaded => {
    const mine = await readFile(loaded.path, "utf8"), hook = mine.slice(mine.indexOf(HOOK_START), mine.indexOf(CALM));
    return {contents: git("app/game/IslesModeV1.tsx").replace(CALM, hook + CALM), loader: "tsx", resolveDir: dirname(loaded.path)};
  });
  b.onLoad({filter: /app[\\/]game[\\/]IslesModeV1\.module\.css$/}, loaded => ({contents: git("app/game/IslesModeV1.module.css"), loader: "local-css", resolveDir: dirname(loaded.path)}));
}};
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-lot-u", logLevel: "silent", external: ["/game/*", "/audio/*"], plugins: [before],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".svg": "image/svg+xml", ".ktx2": "image/ktx2"};
const server = createServer(async (req, res) => {
  const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const file = resolve(assets, "." + url);
    try { if (!(await stat(file)).isFile()) throw new Error("dir"); res.writeHead(200, {"content-type": types[extname(file)] ?? "application/octet-stream"}); res.end(await readFile(file)); }
    catch { res.writeHead(404); res.end(); }
    return;
  }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"});
    res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000;color:#eee;font-family:system-ui}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(done => server.listen(port, "127.0.0.1", done));

const VIEWPORTS = [{width: 960, height: 540}, {width: 1920, height: 1080}];
/** People searching for the hunter (metres east, south of him): two close together, four away in four directions. */
const SEARCHERS = [[5, 4], [6.5, 6], [-42, 5], [-40, 12], [38, -20], [5, 43]];
const PANELS = ["header", "[data-isles-hud-rail] button", "details[open]", "[data-isles-suite-toggle]", "[data-isles-hud-context-stack] > *",
  "footer [role=status] > *", "[data-isles-hud-v1] [data-group]", "[data-isles-hud-banner]", "[data-isles-hud-notices] > *"].join(",");
const report = {story: "ISLES-LOT-U", phase, base: phase === "avant" ? base : "HEAD", startedAt: new Date().toISOString(), scenes: [], errors: [],
  note: "SwiftShader (rendu logiciel). Seuls les crochets QA (window.__islesV1) sont utilisés ; qaSearchers place des gens en fouille autour du chasseur."};
let browser, page;
const q = (body, value) => page.evaluate(([source, v]) => { try { return new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
async function shrink(file) {
  if ((await stat(file)).size <= 400 * 1024) return;
  try { const sharp = (await import("sharp")).default; await writeFile(file, await sharp(file).png({palette: true, quality: 90, compressionLevel: 9}).toBuffer()); } catch { /* sharp absent */ }
}
/** Every visible marker of the labels layer: its text, box, whether the screen edge cuts it, whether it covers a panel. */
const markers = () => page.evaluate(panelSelector => {
  const layer = [...document.querySelectorAll("span[data-tone]")][0]?.parentElement;
  if (!layer) return [];
  const panels = [...layer.parentElement.querySelectorAll(panelSelector)].map(n => n.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
  const W = innerWidth, H = innerHeight;
  return [...layer.children].filter(n => !n.hidden && n.getBoundingClientRect().width > 0).map(n => { const r = n.getBoundingClientRect();
    return {text: n.textContent, tone: n.dataset.tone, edge: n.dataset.edge === "true", box: [r.left, r.top, r.right, r.bottom].map(v => Math.round(v)),
      cut: r.left < 0 || r.top < 0 || r.right > W || r.bottom > H,
      coversPanel: panels.some(p => r.left < p.right - 1 && p.left < r.right - 1 && r.top < p.bottom - 1 && p.top < r.bottom - 1)}; });
}, PANELS);
async function shot(name, entry) {
  const file = `${phase}-${name}.png`;
  await page.screenshot({path: resolve(out, file), type: "png"}); await shrink(resolve(out, file));
  entry.file = file; entry.markers = await markers();
  entry.summary = {markers: entry.markers.length, cut: entry.markers.filter(m => m.cut).length, overPanels: entry.markers.filter(m => m.coversPanel).length,
    chevrons: entry.markers.filter(m => m.edge).length};
  report.scenes.push(entry); console.log(phase, name, JSON.stringify(entry.summary));
}

try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: VIEWPORTS[0], deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text().slice(0, 300)); });
  await page.goto(`http://127.0.0.1:${port}`);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.(), null, {timeout: 120000});
  await wait(3000);
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  await q(q => q.forceWeather("clair"));
  await q((q, h) => q.setHour(h), 11);
  const site = await q(q => { const s = q.archipelago().sites.find(item => item.id === "4.1"); return s && {x: s.x, z: s.z}; });
  await q((q, p) => q.travel(p.x, p.z), site); await wait(3000);
  await q((q, p) => q.place(p.x, p.z), site); await q(q => q.calm?.()); await wait(4500);
  for (const viewport of VIEWPORTS) {
    const tag = viewport.width + "x" + viewport.height;
    await page.setViewportSize(viewport); await wait(2500);
    await shot("calder-4-1-" + tag, {scene: "Calder 4.1 Downtown, 11 h", viewport: tag});
    const placed = await q((q, offsets) => q.qaSearchers(offsets), SEARCHERS); await wait(1800);
    await shot("reperes-hors-ecran-" + tag, {scene: "Calder 4.1, six personnes en fouille (deux proches, quatre à 38-44 m)", viewport: tag, placed});
    await q(q => q.calm?.()); await wait(1500);
  }
} catch (error) {
  report.errors.push("recette : " + String(error?.message ?? error).slice(0, 400));
} finally {
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, `verification-${phase}.json`), JSON.stringify(report, null, 2));
  await browser?.close(); server.close();
}
