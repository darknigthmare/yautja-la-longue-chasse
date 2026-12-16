#!/usr/bin/env node
/**
 * Story ISLES-LOT-Y — browser recipe of the edge chevrons of the Bio-mask HUD, in the production IslesModeV1 bundled with esbuild
 * (tests/browser/isles-hud-aaa.fixture.tsx) and driven in headless Chromium, as scripts/qa-isles-lot-u-20261216.mjs does.
 * Only the QA hooks (window.__islesV1) are used.
 * `--phase avant` bundles the marker layout, the HUD tokens and the Bio-mask HUD of the base commit (`--base`, default b21a173add,
 * the branch point of lot Y); `--phase apres` bundles this branch.
 * Scenes, at 960×540 and 1920×1080:
 *  - Calder 4.1 Downtown at 11 h with fourteen people searching for the hunter: four close (labels) and ten on a ring 36-46 m
 *    away, all around and behind him (edge chevrons);
 *  - the Infestation mode started from its menu card (also at 720×405): its panel against the drawer tabs, the Bible button, the
 *    HUD groups (the navigation group apart), the top bar, the mission cards and the story card of the Bible (« I-SC-01 »).
 * Measures, from the DOM: pairs of marker boxes that overlap, pairs closer than 6 px when one is a chevron, markers over the glyph
 * rows of the visor and over a fixed panel; for Infestation, what its panel overlaps. The live scene moves between two runs, so
 * the same counts are also taken on a fixed scene: the marker layout of the phase run in Node on the panels measured in the page
 * (with the phase's own panel selector) and a fixed set of marks (four labels near the sides, fourteen off-screen states of three
 * kinds on a ring all around the hunter). Only that fixed scene compares « avant » and « après » mark for mark.
 * Usage: node scripts/qa-isles-lot-y-20261216.mjs --phase avant|apres [--output dir] [--port n]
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
const phase = arg("--phase", "apres"), base = arg("--base", "b21a173add");
const out = resolve(root, arg("--output", "production/qa/evidence/isles-lot-y-20261216"));
const port = Number(arg("--port", String(41000 + Math.floor(Math.random() * 8000))));
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
await mkdir(out, {recursive: true});

/** Phase « avant »: the three files lot Y changed, from the base commit. */
const BEFORE_FILES = ["app/game/isles/hud/islesHudMarkerLayoutV1.ts", "app/game/isles/hud/islesHudTokensV1.ts", "app/game/isles/hud/IslesBiomaskHudV1.tsx",
  "app/game/isles/IslesInfestationV1.module.css"];
const before = {name: "isles-lot-y-avant", setup(b) {
  if (phase !== "avant") return;
  b.onLoad({filter: /app[\\/]game[\\/]isles[\\/](hud[\\/](islesHudMarkerLayoutV1\.ts|islesHudTokensV1\.ts|IslesBiomaskHudV1\.tsx)|IslesInfestationV1\.module\.css)$/}, loaded => {
    const path = BEFORE_FILES.find(file => loaded.path.replace(/\\/g, "/").endsWith(file));
    return {contents: execFileSync("git", ["show", base + ":" + path], {cwd: root, encoding: "utf8", maxBuffer: 64 << 20}),
      loader: path.endsWith(".css") ? "local-css" : path.endsWith(".tsx") ? "tsx" : "ts", resolveDir: dirname(loaded.path)};
  });
}};
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-lot-y", logLevel: "silent", external: ["/game/*", "/audio/*"], plugins: [before],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
/** The marker layout and tokens of the phase, run in Node on the fixed scene. */
const kit = await build({absWorkingDir: root, stdin: {contents: ['export * from "./app/game/isles/hud/islesHudMarkerLayoutV1";',
  'export * from "./app/game/isles/hud/islesHudTokensV1";'].join("\n"), resolveDir: root, loader: "ts"},
platform: "node", bundle: true, write: false, format: "cjs", logLevel: "silent", plugins: [before]});
const L = {exports: {}};
new Function("exports", "module", kit.outputFiles[0].text)(L.exports, L);
const M = L.exports;
/** Four labels near the sides and fourteen off-screen states of three kinds on a ring around the screen (fractions of the screen). */
const KINDS = [["searching", "Fouille"], ["alerted", "Engagé"], ["wounded", "Blessé"]];
const fixedMarks = (width, height) => [
  ...[[0.03, 0.3], [0.05, 0.62], [0.96, 0.28], [0.5, 0.2]].map(([fx, fy], i) => ({id: "l" + i, text: "Fouille", tone: "state-searching", x: fx * width, y: fy * height,
    visible: true, edge: true, group: "state-searching|Fouille"})),
  ...Array.from({length: 14}, (_, i) => { const a = i / 14 * 2 * Math.PI, [state, text] = KINDS[i % 3];
    return {id: "r" + i, text, tone: "state-" + state, x: width / 2 + Math.cos(a) * width, y: height / 2 + Math.sin(a) * height, visible: false, edge: true, group: "state-" + state + "|" + text}; })];
const overlapsFixed = (a, b, d = 0) => a.left - d < b.right && b.left < a.right + d && a.top - d < b.bottom && b.top < a.bottom + d;
/** Counts on the fixed scene: overlapping marker pairs, chevron pairs closer than 6 px, markers over the glyph rows or a panel. */
function fixedScene(width, height, top, panels, glyphs) {
  const T = M.ISLES_HUD_MARKERS_V1, widthOf = (text, tone) => text.length * (tone.startsWith("state-") ? T.stateCharWidth : T.charWidth) + (tone.startsWith("state-") ? T.statePadding : T.padding);
  const layout = M.layoutIslesWorldMarkersV1(fixedMarks(width, height), {...T, width, height, top, panels, widthOf});
  const half = T.edgeSize / 2, boxes = [...layout.labels.map(l => { const w = widthOf(l.text, l.tone); return {edge: false, r: {left: l.x - w / 2, top: l.y - T.labelHeight, right: l.x + w / 2, bottom: l.y}}; }),
    ...layout.edges.map(e => ({edge: true, r: {left: e.x - half, top: e.y - half, right: e.x + half, bottom: e.y + half}}))];
  let overlapping = 0, tooClose = 0;
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    if (overlapsFixed(boxes[i].r, boxes[j].r)) overlapping++;
    else if ((boxes[i].edge || boxes[j].edge) && overlapsFixed(boxes[i].r, boxes[j].r, 6)) tooClose++;
  }
  const accounted = [...layout.labels, ...layout.edges].reduce((n, m) => n + m.count, 0) + layout.hidden.length;
  return {marks: fixedMarks(width, height).length, accounted, labels: layout.labels.length, chevrons: layout.edges.filter(e => !e.overflow).length,
    overflowChips: (layout.overflow ?? []).length, overflowMarks: (layout.overflow ?? []).reduce((n, c) => n + c.count, 0), hidden: layout.hidden.length, overlapping, tooClose,
    overGlyphs: boxes.filter(b => glyphs.some(g => overlapsFixed(b.r, g))).length, overPanels: boxes.filter(b => panels.some(p => overlapsFixed(b.r, p))).length};
}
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
/** People searching for the hunter (metres east, south of him): four close, ten on a ring of 36-46 m all around him. */
const SEARCHERS = [[4, 3], [-5, 4], [6, -5], [-4, -6],
  ...Array.from({length: 10}, (_, i) => { const a = i / 10 * 2 * Math.PI, r = 36 + (i % 3) * 5; return [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]; })];
/** The fixed panels of lot U (the glyph rows are measured apart, by a selector valid before and after lot Y). */
const PANELS = ["header", "[data-isles-hud-rail] button", "details[open]", "[data-isles-suite-toggle]", "[data-isles-hud-context-stack] > *",
  "footer [role=status] > *", "[data-isles-hud-v1] [data-group]", "[data-isles-hud-banner]", "[data-isles-hud-notices] > *"].join(",");
const GLYPHS = "[data-isles-hud-visor] > span[data-side]";
const report = {story: "ISLES-LOT-Y", phase, base: phase === "avant" ? base : "HEAD", startedAt: new Date().toISOString(), scenes: [], errors: [],
  note: "SwiftShader (rendu logiciel). Seuls les crochets QA (window.__islesV1) sont utilisés ; qaSearchers place des gens en fouille autour du chasseur."};
let browser, page;
const q = (body, value) => page.evaluate(([source, v]) => { try { return new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
/** Every visible marker of the labels layer and the overlap counts between them, with the glyph rows and with the panels. */
const markers = () => page.evaluate(([panelSelector, glyphSelector]) => {
  const layer = [...document.querySelectorAll("span[data-tone]")][0]?.parentElement;
  if (!layer) return {list: [], counts: {markers: 0, chevrons: 0, overlapping: 0, tooClose: 0, overGlyphs: 0, overPanels: 0}};
  const rects = selector => [...layer.parentElement.querySelectorAll(selector)].map(n => n.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
  const panels = rects(panelSelector), glyphs = rects(glyphSelector);
  const hit = (a, b, d = 0) => a.left - d < b.right - 1 && b.left < a.right + d - 1 && a.top - d < b.bottom - 1 && b.top < a.bottom + d - 1;
  const list = [...layer.children].filter(n => !n.hidden && n.getBoundingClientRect().width > 0).map(n => { const r = n.getBoundingClientRect();
    return {text: n.textContent, tone: n.dataset.tone, edge: n.dataset.edge === "true", r, box: [r.left, r.top, r.right, r.bottom].map(v => Math.round(v))}; });
  let overlapping = 0, tooClose = 0;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    if (hit(list[i].r, list[j].r)) overlapping++;
    else if ((list[i].edge || list[j].edge) && hit(list[i].r, list[j].r, 6)) tooClose++;
  }
  const counts = {markers: list.length, chevrons: list.filter(m => m.edge).length, overlapping, tooClose,
    overGlyphs: list.filter(m => glyphs.some(g => hit(m.r, g))).length, overPanels: list.filter(m => panels.some(p => hit(m.r, p))).length};
  return {list: list.map(m => ({text: m.text, tone: m.tone, edge: m.edge, box: m.box})), counts};
}, [PANELS, GLYPHS]);
async function shot(name) {
  const file = `${phase}-${name}.jpg`;
  await page.screenshot({path: resolve(out, file), type: "jpeg", quality: 72});
  return file;
}

try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: VIEWPORTS[0], deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text().slice(0, 300)); });
  // 1. Searchers all around the hunter at Calder 4.1.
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
    const placed = await q((q, offsets) => q.qaSearchers(offsets), SEARCHERS); await wait(1800);
    const file = await shot("chevrons-" + tag), {list, counts} = await markers();
    report.scenes.push({scene: "Calder 4.1, quatorze personnes en fouille (quatre proches, dix sur un anneau de 36-46 m)", viewport: tag, placed, file, counts, markers: list});
    console.log(phase, "chevrons", tag, JSON.stringify(counts));
    const frame = await page.evaluate(([panelSelector, glyphSelector]) => {
      const layer = [...document.querySelectorAll("span[data-tone]")][0]?.parentElement ?? document.querySelector("[data-isles-hud-v1]")?.parentElement;
      const at = layer.getBoundingClientRect(), bar = layer.parentElement.querySelector("header")?.getBoundingClientRect();
      const rects = selector => [...layer.parentElement.querySelectorAll(selector)].map(n => n.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0)
        .map(r => ({left: r.left - at.left, top: r.top - at.top, right: r.right - at.left, bottom: r.bottom - at.top}));
      return {width: at.width || innerWidth, height: at.height || innerHeight, top: bar ? bar.bottom - at.top : 0, panels: rects(panelSelector), glyphs: rects(glyphSelector)};
    }, [M.ISLES_HUD_MARKER_PANELS_V1, GLYPHS]);
    const fixed = fixedScene(frame.width, frame.height, frame.top, frame.panels, frame.glyphs);
    report.scenes.push({scene: "Scène fixe (disposition de la phase, panneaux mesurés dans la page)", viewport: tag, counts: fixed});
    console.log(phase, "fixe", tag, JSON.stringify(fixed));
    await q(q => q.calm?.()); await wait(1500);
  }
  // 2. The Infestation panel, started from its menu card.
  await page.setViewportSize(VIEWPORTS[0]);
  await page.goto(`http://127.0.0.1:${port}`);
  await page.locator("[data-isles-infestation-card]").waitFor({timeout: 60000});
  await page.locator("[data-isles-start=infestation]").click();
  await page.waitForFunction(() => !!window.__islesV1?.infestation, null, {timeout: 180000});
  await page.locator("[data-isles-infestation-hud]").waitFor({timeout: 60000});
  await wait(4000);
  for (const viewport of [{width: 720, height: 405}, ...VIEWPORTS]) {
    const tag = viewport.width + "x" + viewport.height;
    await page.setViewportSize(viewport); await wait(2500);
    const file = await shot("infestation-" + tag);
    const panel = await page.evaluate(() => {
      const node = document.querySelector("[data-isles-infestation-hud]"), r = node?.getBoundingClientRect();
      if (!r || r.width === 0) return null;
      const hit = b => r.left < b.right - 1 && b.left < r.right - 1 && r.top < b.bottom - 1 && b.top < r.bottom - 1;
      const named = selector => [...document.querySelectorAll(selector)].filter(n => !node.contains(n)).map(n => n.getBoundingClientRect()).filter(b => b.width > 0 && hit(b)).length;
      return {box: [r.left, r.top, r.right, r.bottom].map(v => Math.round(v)), inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
        overTabs: named("[data-isles-hud-rail] button"), overBible: named("[data-isles-suite-toggle]"), overHudGroups: named("[data-isles-hud-v1] [data-group]"),
        overNav: named("[data-isles-hud-v1] [data-group=nav]"), overTopBar: named("header"),
        storyCard: document.querySelector("[data-isles-scene]")?.getAttribute("data-isles-scene") ?? null, overStoryCard: named("[data-isles-scene]"),
        overMissionCards: named("[data-isles-hud-context-stack] > *"), scrolls: node.scrollHeight > node.clientHeight + 1};
    });
    report.scenes.push({scene: "Infestation, panneau du mode", viewport: tag, file, panel});
    console.log(phase, "infestation", tag, JSON.stringify(panel));
  }
} catch (error) {
  report.errors.push("recette : " + String(error?.message ?? error).slice(0, 400));
} finally {
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, `verification-${phase}.json`), JSON.stringify(report, null, 2));
  await browser?.close(); server.close();
}
