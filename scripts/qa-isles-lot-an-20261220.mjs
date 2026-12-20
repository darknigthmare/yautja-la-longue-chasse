#!/usr/bin/env node
/**
 * Story ISLES-LOT-AN — browser recipe of the dressed flights of landings (metal catwalks with a guard rail, stone steps), of the two flights laid
 * over a named place of the generator, of a perch of an islet read by the grid in play, and of the bow of a hull
 * (docs/campagne/ISLES_LOT_AN_ILOTS_VOLEES_20261220.md),
 * measured by scripts/audit-isles-perchoirs-v1.mjs, in the production IslesModeV1 (archipelago) bundled with esbuild
 * (tests/browser/isles-hud-aaa.fixture.tsx) and driven in Chromium, as scripts/qa-isles-lot-aj-20261220.mjs does. Only the QA hooks
 * (window.__islesV1) are used: the hunter is carried next to each place and the isometric view is captured by day. SwiftShader software
 * rendering: the captures show what is built and where, not the player's performance. Assets missing from the sparse checkout are served
 * from `git show HEAD:public/...`.
 * Usage: node scripts/qa-isles-lot-an-20261220.mjs [place ids, e.g. 10.4-guet,4.3-parvis]
 * [shot names, e.g. 10.4-guet,montee]. verification.json carries, for each view, where the hunter stands and the tiles read in the running game, and for
 * the climb (keys only) each landing reached, the height of the hunter and the perch the grid says he holds.
 */
import {createServer} from "node:http";
import {readFile, writeFile, stat, mkdir} from "node:fs/promises";
import {dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {resolve, extname} from "node:path";
import {createRequire} from "node:module";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."), req = createRequire(root + "/package.json");
const {build} = req("esbuild"); const {chromium} = req("playwright-core");
const only = process.argv[2] ? new Set(process.argv[2].split(",")) : null;
const out = resolve(root, "production/qa/evidence/isles-lot-an-20261220");
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(f => f.path.endsWith(".js")), css = bundle.outputFiles.find(f => f.path.endsWith(".css"));
await mkdir(out, {recursive: true});
const cache = new Map();
async function asset(url) {
  const local = resolve(root, "public." + url);
  try { if ((await stat(local)).isFile()) return readFile(local); } catch {}
  if (cache.has(url)) return cache.get(url);
  let data = null; try { data = execFileSync("git", ["-C", root, "show", "HEAD:public" + url], {maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"]}); } catch {}
  cache.set(url, data); return data;
}
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary"};
const server = createServer(async (rq, res) => {
  const url = decodeURIComponent((rq.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const data = await asset(url); if (!data) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {"content-type": types[extname(url)] ?? "application/octet-stream"}); res.end(data); return; }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"}); res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return; }
  res.writeHead(404); res.end();
});
const port = 43000 + Math.floor(Math.random() * 5000);
await new Promise(d => server.listen(port, "127.0.0.1", d));
const bibleWorld = JSON.parse(await readFile(resolve(root, "app/game/data/islesBibleWorldV1.json"), "utf8"));
// Places captured: the id of a place of islesBibleWorldV1.json; the hunter stands `back` metres south-east of its centre.
// `dx`, `dz` (metres east and south of the centre) replace `back` for a second view of the same place, saved as `shot`.
// Views: `place` is a place of islesBibleWorldV1.json. The subject is found in the running game, not assumed: the tiles of `kinds` are read
// within `r` metres of the centre of the place (moved by `du`, `dv` metres east and south). `pied`: the hunter stands on the ground `back` metres
// south-east of the lowest of them (the camera looks north-west). `palier`: he stands on the landing at that share of the flight (0 = lowest,
// 1 = highest), so that the camera follows him up a shaft taller than the view.
const VIEWS = [
  // Lot AN. Dressed flights: metal catwalks with a guard rail (kind `wall`, prop `fence`), stone steps (kind `ruin`).
  {shot: "3.2-forage-passerelle", place: "3.2-forage", kinds: ["wall"], r: 8, back: 5},
  {shot: "1S.1-antenne-passerelle", place: "1S.1-antenne", kinds: ["wall"], r: 10, palier: 0.6},
  {shot: "BR.1-balise-passerelle", place: "BR.1-balise", kinds: ["wall"], r: 8, back: 5},
  // Campanile (stone): tried from a landing at 24 m; between the towers of Uptown the view shows only façades. Not kept.
  {shot: "7.4-phare-degres", place: "7.4-phare-degres", kinds: ["ruin"], r: 10, back: 5},
  {shot: "3.2-tours-passerelle", place: "3.2-tours-passerelle", kinds: ["wall"], r: 24, back: 5},
  // A perch of an islet read by the grid: the hunter on the highest landing of the statue of the Navigator (24 m of 30 m: above the need).
  {shot: "NV.1-statue-perchoir", place: "NV.1-statue", kinds: ["ruin"], r: 8, palier: 1},
  // The bow of a hull: the coaster moored at the Old Port (its stem is at the +u end, turned south by its angle of 90°).
  {shot: "3.3-caboteur-proue", place: "3.3-caboteur", dv: 16, kinds: ["wall"], r: 8, back: 6}];
const report = {story: "ISLES-LOT-AN", startedAt: new Date().toISOString(), viewport: "960x540@1", views: [], climb: null, errors: [], assertions: [],
  note: "SwiftShader (rendu logiciel) : captures de ce qui est construit, pas une mesure de performance. Zoom le plus large du jeu (demi-hauteur 24 m)."};
let browser, page;
const q = (body, value) => page.evaluate(([s, v]) => { try { return new Function("q", "arg", "return (" + s + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
const fallen = async () => (await page.locator("text=LE CHASSEUR EST TOMBÉ").count()) > 0;
const actor = () => q(q => { const a = q.actor(); return {x: a.x, y: a.y, z: a.z}; });
const tile = (x, z) => q((q, p) => { const t = q.ground(p.x, p.z); return t && {kind: t.kind, height: t.height}; }, {x, z});
const round = v => Math.round(v * 100) / 100;
/** Tiles read in the running game within `r` metres of a point: [{x, z, kind, height}], at tile centres. */
const scan = (x, z, r) => q((q, p) => { const list = [], T = 2; for (let tz = Math.floor((p.z - p.r) / T); tz <= Math.floor((p.z + p.r) / T); tz++) for (let tx = Math.floor((p.x - p.r) / T); tx <= Math.floor((p.x + p.r) / T); tx++) {
  const t = q.ground((tx + 0.5) * T, (tz + 0.5) * T); if (t) list.push({x: (tx + 0.5) * T, z: (tz + 0.5) * T, kind: t.kind, height: t.height}); } return list; }, {x, z, r});
const tally = tiles => { const out = {}; for (const item of tiles) { const key = item.kind + " " + item.height; out[key] = (out[key] ?? 0) + 1; } return out; };
try {
  browser = await chromium.launch({executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", e => report.errors.push(e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) report.errors.push(m.text().slice(0, 200)); });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.(), null, {timeout: 120000});
  await wait(2500);
  await q(q => q.forceWeather("clair")); await q(q => q.setHour(11));
  await page.keyboard.press("KeyV"); // the widest zoom of the isometric view
  const sites = await q(q => q.archipelago().sites.map(s => ({id: s.id, x: s.x, z: s.z})));
  const centreOf = id => { const zoneId = Object.keys(bibleWorld.zones).find(zone => bibleWorld.zones[zone].places.some(item => item.id === id));
    const place = bibleWorld.zones[zoneId].places.find(item => item.id === id), site = sites.find(s => s.id === zoneId); return {zoneId, place, x: site.x + place.at[0], z: site.z + place.at[1]}; };
  for (const view of VIEWS.filter(view => !only || only.has(view.shot))) {
    const c = centreOf(view.place), e = {shot: view.shot + ".jpg", place: view.place, name: c.place.name, shape: c.place.shape, h: c.place.h ?? null};
    try {
      const tiles = await scan(c.x + (view.du ?? 0), c.z + (view.dv ?? 0), view.r), found = tiles.filter(item => view.kinds.includes(item.kind)).sort((p, n) => p.height - n.height);
      const sol = Math.min(...tiles.map(item => item.height));
      e.sol = sol; e.trouve = found.map(item => ({x: item.x - c.x, z: item.z - c.z, kind: item.kind, auDessusDuSol: round(item.height - sol)}));
      if (!view.kinds.length) e.autour = tally(tiles);
      if (view.kinds.length && !found.length) throw new Error("sujet introuvable dans le monde : " + view.kinds.join(", ") + " ; autour : " + JSON.stringify(tally(tiles)));
      const landing = view.palier === undefined ? null : found[Math.min(found.length - 1, Math.round(view.palier * (found.length - 1)))];
      const low = found[0] ?? {x: c.x, z: c.z};
      const at = landing ? {x: landing.x, z: landing.z, y: landing.height} : {x: low.x + view.back, z: low.z + view.back, y: sol}; e.at = at;
      await q((q, s) => q.travel(s.x, s.z), at); await wait(2500); await q((q, s) => q.place(s.x, s.z, s.y), at); await q(q => q.calm?.()); await wait(4000);
      const a = await actor(); e.hunter = {x: round(a.x), y: round(a.y), z: round(a.z), auDessusDuSol: round(a.y - sol)}; e.under = await tile(a.x, a.z); e.fallen = await fallen();
      e.grille = await q(q => { const here = q.grille()?.here; return here ? {perchoir: here.perchoir?.id ?? null, extraction: here.extraction?.id ?? null} : null; });
      await page.screenshot({path: resolve(out, e.shot), type: "jpeg", quality: 72});
    } catch (err) { e.error = String(err?.message ?? err).slice(0, 300); }
    report.views.push(e); console.log(JSON.stringify(e));
  }
  // The climb, with the keys only: the derrick of drilling n° 3 (a mast of 24 m, landings at 6, 12 and 18 m). The hunter is put on the ground at
  // the foot, south of the mast (heights are counted from that ground: the terrace of the zone); from there the hooks only read his state. Each leg holds the two keys that best push toward its waypoint.
  if (!only || only.has("montee")) {
    const c = centreOf("3.2-forage"), climb = {place: "3.2-forage", legs: [], keys: {}}; report.climb = climb;
    // The path is read in the running game: the landings (tiles `wall`, the catwalk of lot AN) from the lowest to the highest, then the tile of the mast beside the last one.
    const tiles = await scan(c.x, c.z, 8), sol = Math.min(...tiles.map(item => item.height)), beside = (p, n) => Math.abs(p.x - n.x) + Math.abs(p.z - n.z) === 2;
    const landings = tiles.filter(item => item.kind === "wall").sort((p, n) => p.height - n.height), mast = tiles.filter(item => item.kind === "pillar");
    const foot = tiles.find(item => item.height === sol && item.kind !== "wall" && item.kind !== "pillar" && beside(item, landings[0])), summit = mast.find(item => beside(item, landings.at(-1)));
    if (!foot || !summit) throw new Error("montée : pied ou sommet introuvable près de la volée");
    const LEGS = [...landings, summit].map(item => ({x: item.x, z: item.z, top: round(item.height - sol), kind: item.kind}));
    climb.chemin = [{x: foot.x - c.x, z: foot.z - c.z, top: 0, kind: foot.kind}, ...LEGS.map(leg => ({x: leg.x - c.x, z: leg.z - c.z, top: leg.top, kind: leg.kind}))];
    const start = {x: foot.x, z: foot.z, y: sol};
    await q((q, s) => q.travel(s.x, s.z), start); await wait(2500); await q((q, s) => q.place(s.x, s.z, s.y), start); await q(q => q.calm?.()); await wait(1500);
    climb.start = await actor(); const base = sol; climb.sol = sol; climb.grilleAuPied = (await q(q => q.grille()?.here?.perchoir ?? null));
    // Which way each key pushes on screen, measured: W, then D, 350 ms each (the hunter is put back after).
    for (const code of ["KeyW", "KeyD"]) { const a = await actor(); await page.keyboard.down(code); await wait(350); await page.keyboard.up(code); await wait(250); const b = await actor();
      climb.keys[code] = {x: round(b.x - a.x), z: round(b.z - a.z)}; await q((q, s) => q.place(s.x, s.z, s.y), start); await wait(400); }
    const W = climb.keys.KeyW, D = climb.keys.KeyD, dirs = {KeyW: W, KeyS: {x: -W.x, z: -W.z}, KeyD: D, KeyA: {x: -D.x, z: -D.z}};
    const held = new Set(), hold = async codes => { for (const code of [...held]) if (!codes.includes(code)) { await page.keyboard.up(code); held.delete(code); }
      for (const code of codes) if (!held.has(code)) { await page.keyboard.down(code); held.add(code); } };
    await page.screenshot({path: resolve(out, "montee-0-pied.jpg"), type: "jpeg", quality: 72});
    let failed = null;
    for (const [index, leg] of LEGS.entries()) {
      const target = {x: leg.x, z: leg.z}, began = Date.now(), entry = {palier: leg.top, tuile: await tile(target.x, target.z)}; let a = await actor(), peak = a.y;
      while (Date.now() - began < 14000) {
        a = await actor(); peak = Math.max(peak, a.y);
        const dx = target.x - a.x, dz = target.z - a.z;
        if (Math.hypot(dx, dz) < 0.7 && Math.abs(a.y - base - leg.top) < 0.3) break;
        const codes = Object.entries(dirs).filter(([, d]) => (d.x * dx + d.z * dz) / (Math.hypot(d.x, d.z) || 1) > 0.25 * Math.hypot(dx, dz)).map(([code]) => code);
        await hold(codes); await wait(60);
      }
      await hold([]); await wait(500); a = await actor();
      Object.assign(entry, {hunter: {x: round(a.x), y: round(a.y), z: round(a.z)}, auDessusDuSol: round(a.y - base), plusHaut: round(peak - base), ecart: round(Math.hypot(target.x - a.x, target.z - a.z)), secondes: round((Date.now() - began) / 1000),
        atteint: Math.hypot(target.x - a.x, target.z - a.z) < 1 && Math.abs(a.y - base - leg.top) < 0.3});
      climb.legs.push(entry); console.log(JSON.stringify(entry));
      await page.screenshot({path: resolve(out, `montee-${index + 1}-${leg.top}m.jpg`), type: "jpeg", quality: 72});
      if (!entry.atteint) { failed = entry; break; }
    }
    await wait(1200);
    const here = await q(q => q.grille()?.here ?? null), end = await actor();
    climb.fin = {hunter: {x: round(end.x), y: round(end.y), z: round(end.z)}, perchoir: here?.perchoir ?? null, fallen: await fallen()};
    const heights = climb.legs.map(leg => leg.hunter.y);
    report.assertions.push({name: "montée : chaque palier est atteint avec les touches seules", ok: !failed && climb.legs.length === LEGS.length},
      {name: "montée : la hauteur du chasseur croît d’un palier à l’autre", ok: heights.length === LEGS.length && heights.every((y, i) => i === 0 || y > heights[i - 1])},
      {name: "montée : le chasseur finit au sommet du mât, à sa hauteur écrite", ok: Math.abs(end.y - base - c.place.h) < 0.3},
      {name: "montée : la grille tient le perchoir 3.2-forage à l’arrivée, pas au pied", ok: here?.perchoir?.id === "3.2-forage" && climb.grilleAuPied?.id !== "3.2-forage"});
    console.log(JSON.stringify(climb.fin));
  }
} catch (err) { report.errors.push(String(err?.message ?? err).slice(0, 300)); }
finally {
  report.assertions.push({name: "aucune erreur de page", ok: report.errors.length === 0}, {name: "chaque vue est prise, le chasseur en vie", ok: report.views.every(view => !view.error && view.fallen === false)});
  await writeFile(resolve(out, `verification${only ? "-" + [...only].join("_") : ""}.json`), JSON.stringify(report, null, 2)); await browser?.close(); server.close(); }
