#!/usr/bin/env node
/**
 * Story ISLES-LOT-AS — browser recipe (docs/campagne/ISLES_LOT_AS_PERCHOIRS_PLAN_ILOT_20261221.md): the landings of the three new flights of
 * the Bible (2.2 Hollowpine watchtower, 6.6 Eastbank car park, 10.5 Shallows lighthouse) read in the running world, and the « Plan de chasse »
 * (key M) of the Islet of the Navigator drawn on the whole islet with its coast, the plan of a large island unchanged. Base:
 * scripts/qa-isles-lot-aq-20261220.mjs (same bundle, same hooks). SwiftShader software rendering: no performance measure.
 *
 * Usage: node scripts/qa-isles-lot-as-20261221.mjs [--avant] [scenes, e.g. volees,ilot,ile]
 *   --avant  the state before the lot: every tracked file the working tree changes is bundled as it is in HEAD (nothing is written).
 */
import {createServer} from "node:http";
import {readFile, writeFile, stat, mkdir} from "node:fs/promises";
import {dirname, resolve, extname, relative} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."), req = createRequire(root + "/package.json");
const {build} = req("esbuild"); const {chromium} = req("playwright-core");
const args = process.argv.slice(2), avant = args.includes("--avant"), only = args.find(arg => !arg.startsWith("--")) ? new Set(args.find(arg => !arg.startsWith("--")).split(",")) : null;
const tag = avant ? "avant" : "apres", out = resolve(root, "production/qa/evidence/isles-lot-as-20261221");
const git = (list, options = {}) => execFileSync("git", ["-C", root, ...list], {maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"], ...options});
// The state before: the tracked files the working tree changes, read in HEAD.
const changed = avant ? new Set(git(["diff", "--name-only", "HEAD"], {encoding: "utf8"}).split("\n").filter(Boolean)) : new Set();
// The plan opens on an islet only with the host of lot AP (`islesLevelDesignPlayLandOfZoneV1`). When the tree does not have it yet (the lot is not
// merged in this branch), the host alone is bundled from the branch of lot AP, in both states; nothing is written to the tree.
const HOST = "app/game/isles/islesLevelDesignPlayHostV1.ts", AP = "claude/isles-lot-ap-lame-plan-ilots-1220";
const hostFromAp = false;
const loaders = {".ts": "ts", ".tsx": "tsx", ".json": "json", ".css": "local-css", ".mjs": "js", ".js": "js"};
const head = {name: "etat-d-avant", setup(b) { b.onLoad({filter: /\.(ts|tsx|json|css|mjs|js)$/}, file => { const path = relative(root, file.path);
  if (hostFromAp && path === HOST) return {contents: git(["show", AP + ":" + HOST], {encoding: "utf8"}), loader: "ts", resolveDir: dirname(file.path)};
  return changed.has(path) ? {contents: git(["show", "HEAD:" + path], {encoding: "utf8"}), loader: path.endsWith(".module.css") ? "local-css" : loaders[extname(path)], resolveDir: dirname(file.path)} : null; }); }};
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*"], plugins: avant || hostFromAp ? [head] : [],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(f => f.path.endsWith(".js")), css = bundle.outputFiles.find(f => f.path.endsWith(".css"));
await mkdir(out, {recursive: true});
const cache = new Map();
async function asset(url) {
  const local = resolve(root, "public." + url);
  try { if ((await stat(local)).isFile()) return readFile(local); } catch {}
  if (cache.has(url)) return cache.get(url);
  let data = null; try { data = git(["show", "HEAD:public" + url]); } catch {}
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
const before = avant ? null : await readFile(resolve(out, "verification-avant.json"), "utf8").then(JSON.parse).catch(() => null);
const report = {story: "ISLES-LOT-AS", etat: tag, startedAt: new Date().toISOString(), viewport: "960x540@1", fichiersLusDansHEAD: [...changed], hoteDuLotAP: hostFromAp ? AP + ":" + HOST : "celui de l’arbre", scenes: {}, errors: [], assertions: [],
  note: "SwiftShader (rendu logiciel) : captures de ce qui est construit et dessiné, pas une mesure de performance."};
const check = (name, ok, detail) => { report.assertions.push({name, ok: !!ok, ...(detail === undefined ? {} : {detail})}); console.log((ok ? "ok   " : "ÉCHEC ") + name + (detail === undefined ? "" : " " + JSON.stringify(detail))); };
let browser, page;
const q = (body, value) => page.evaluate(([s, v]) => { try { return new Function("q", "arg", "return (" + s + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
const actor = () => q(q => { const a = q.actor(); return {x: a.x, y: a.y, z: a.z}; });
const round = v => Math.round(v * 100) / 100;
/** Tiles read in the running game within `r` metres of a point: [{x, z, kind, height}], at tile centres. */
const scan = (x, z, r) => q((q, p) => { const list = [], T = 2; for (let tz = Math.floor((p.z - p.r) / T); tz <= Math.floor((p.z + p.r) / T); tz++) for (let tx = Math.floor((p.x - p.r) / T); tx <= Math.floor((p.x + p.r) / T); tx++) {
  const t = q.ground((tx + 0.5) * T, (tz + 0.5) * T); if (t) list.push({x: (tx + 0.5) * T, z: (tz + 0.5) * T, kind: t.kind, height: t.height}); } return list; }, {x, z, r});
/** Carries the hunter to a point on the ground and lets the world settle. */
const carry = async (x, z) => { await q((q, s) => q.travel(s.x, s.z), {x, z}); await wait(2500); const under = await q((q, s) => q.ground(s.x, s.z), {x, z});
  await q((q, s) => q.place(s.x, s.z, s.y), {x, z, y: under?.height ?? 0}); await q(q => q.calm?.()); await wait(3500); };
/** The plan of the land as the DOM shows it: frame, marks (centre as a share of the frame), hunter, legend, nearest marks. */
const readPlan = () => page.evaluate(() => {
  const plan = document.querySelector("[data-isles-grille-carte]"), frame = plan?.querySelector("[data-isles-grille-carte-frame]");
  if (!plan || !frame) return null;
  const f = frame.getBoundingClientRect(), share = r => ({u: Math.round((r.x + r.width / 2 - f.x) / f.width * 1000) / 1000, v: Math.round((r.y + r.height / 2 - f.y) / f.height * 1000) / 1000});
  const marks = [...frame.querySelectorAll("[data-isles-grille-marque]")].map(node => { const r = node.getBoundingClientRect();
    return {id: node.getAttribute("data-id"), rubrique: node.getAttribute("data-isles-grille-marque"), ...share(r), hors: node.hasAttribute("data-hors"), texte: node.textContent, title: node.getAttribute("title"),
      inside: r.x >= f.x - 1 && r.y >= f.y - 1 && r.right <= f.right + 1 && r.bottom <= f.bottom + 1}; });
  const hunter = frame.querySelector("[data-isles-grille-chasseur]");
  return {terre: plan.getAttribute("data-isles-grille-carte"), cadre: frame.getAttribute("data-isles-grille-cadre"), ouvert: plan.parentElement?.getAttribute("data-isles-map") === "open" && f.width > 0, cadrePx: [Math.round(f.width), Math.round(f.height)],
    marks, chasseur: hunter ? {...share(hunter.getBoundingClientRect()), dehors: hunter.hasAttribute("data-out")} : null,
    legende: [...plan.querySelectorAll("[data-isles-grille-legende] li")].map(li => li.textContent), proches: [...plan.querySelectorAll("[data-isles-grille-proches] li")].map(li => li.textContent),
    vide: plan.querySelector("p")?.textContent ?? null};
});
/** Opens the map (key M), reads the plan, captures the page and the plan, closes the map. */
async function plan(rec, name) {
  await page.keyboard.press("KeyM"); await wait(2500);
  rec.plan = await readPlan(); rec.carteOuverte = (await page.locator("[data-isles-map=open]").count()) > 0;
  await page.screenshot({path: resolve(out, `${name}-${tag}.jpg`), type: "jpeg", quality: 78}); rec.shots = [`${name}-${tag}.jpg`];
  const node = page.locator("[data-isles-grille-carte]"); if (await node.count()) { await node.screenshot({path: resolve(out, `${name}-plan-${tag}.png`)}); rec.shots.push(`${name}-plan-${tag}.png`); }
  await page.keyboard.press("KeyM"); await wait(500);
}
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
  const points = await q(q => q.grille()?.points.map(p => ({id: p.id, island: p.island, rubrique: p.rubrique, x: p.x, z: p.z})) ?? []);
  const want = id => !only || only.has(id);

  // (1) The three new flights: the tiles `wall`/`ruin` within 28 m of the anchor of each zone, their heights above the lowest ground tile there.
  if (want("volees")) {
    const NEW = {"2.2": [15, 9, 3], "6.6": [9, 3], "10.5": [27, 21, 15, 9, 3]};
    for (const [zone, heights] of Object.entries(NEW)) {
      const rec = report.scenes["volee-" + zone] = {zone}, site = sites.find(s => s.id === zone);
      await q((q, s) => q.travel(s.x, s.z), {x: site.x + 6, z: site.z + 6}); await wait(2500);
      const tiles = await scan(site.x, site.z, 28), sol = Math.min(...tiles.filter(t => t.kind !== "water").map(t => t.height));
      const found = [...new Set(tiles.filter(t => t.kind === "wall" || t.kind === "ruin").map(t => round(t.height - sol)))].sort((m, n) => m - n);
      Object.assign(rec, {ancre: [site.x, site.z], sol, hauteurs: found});
      await carry(site.x + 8, site.z + 8);
      await page.screenshot({path: resolve(out, `1-volee-${zone}-${tag}.jpg`), type: "jpeg", quality: 78});
      // The ground of the scan is the lowest tile within 28 m, not the terrace of the place (on the slope of 2.2 it is 3 m lower): the check
      // reads the landings as a flight, their number and their 6 m spacing, and the state before (verification-avant.json) had none.
      const want = [...heights].sort((m, n) => m - n), steps = found.slice(1).map((v, i) => round(v - found[i])), was = before?.scenes?.["volee-" + zone]?.hauteurs;
      if (avant) check(`volée ${zone} (avant) : paliers relevés`, true, {hauteurs: found});
      else check(`volée ${zone} : ${want.length} paliers espacés de 6 m (données : ${want.join(", ")} m au-dessus de la terrasse), absents avant le lot`,
        found.length === want.length && steps.every(d => Math.abs(d - 6) < 0.6) && Array.isArray(was) && was.length === 0, {hauteurs: found, avant: was ?? "verification-avant.json absent"});
    }
  }

  // (2) The plan on the Islet of the Navigator: the hunter on its esplanade, south of the statue.
  if (want("ilot")) {
    const rec = report.scenes.ilot = {terre: "navigator"}, site = sites.find(s => s.id === "NV.1"), dock = points.find(p => p.id === "NV.1-debarcadere");
    await carry(site.x + 10, site.z + 50); const a = await actor();
    rec.hunter = {x: round(a.x - site.x), z: round(a.z - site.z)}; rec.debarcadereMetres = dock ? Math.round(Math.hypot(dock.x - a.x, dock.z - a.z)) : null;
    await plan(rec, "2-plan-ilot");
    const p = rec.plan, mark = p?.marks.find(m => m.id === "NV.1-debarcadere"), statue = p?.marks.find(m => m.id === "NV.1-statue");
    if (avant) check("îlot (avant) : état du plan relevé", true, {planPresent: !!p, cadre: p?.cadre ?? null, marques: p?.marks.map(m => [m.id, m.u, m.v]) ?? null});
    else {
      const cadre = p?.cadre ? p.cadre.split(",").map(Number) : null, terre = await page.locator("[data-isles-grille-terre]").count();
      rec.terreDessinee = terre;
      check("îlot : le plan s’ouvre sur l’îlot du Navigateur", !!p && p.ouvert && p.terre === "navigator");
      check("îlot : la terre et la côte sont dessinées (data-isles-grille-terre)", terre > 0, {terre});
      check("îlot : le cadre englobe l’îlot (côté ≥ 1 660 m)", !!cadre && cadre[2] >= 1660, {cadre});
      check("îlot : aucune marque de l’îlot hors cadre ; le débarcadère est dedans", !!p && p.marks.every(m => m.inside && !m.hors) && !!mark, {debarcadere: mark});
      check("îlot : la statue et le chasseur loin du bord (5 %)", !!statue && !!p?.chasseur && [statue, p.chasseur].every(m => m.u > 0.05 && m.u < 0.95 && m.v > 0.05 && m.v < 0.95) && !p.chasseur.dehors, {statue, chasseur: p?.chasseur});
    }
  }

  // (3) The plan of a large island, unchanged: Halcyon Cay, from its boat (the scene of lot AM).
  if (want("ile")) {
    const rec = report.scenes.ile = {terre: "halcyon-cay"}, exit = points.find(p => p.id === "hc-bateau");
    await carry(exit.x + 6, exit.z + 6);
    await plan(rec, "3-plan-halcyon");
    const p = rec.plan, was = before?.scenes?.ile?.plan;
    check("île : le plan s’ouvre sur Halcyon Cay, ses marques dans le cadre, aucune hors cadre", !!p && p.ouvert && p.terre === "halcyon-cay" && p.marks.length > 0 && p.marks.every(m => m.inside && !m.hors), p && {marques: p.marks.length});
    if (!avant) check("île : chaque marque est à la place qu’elle avait avant le lot (verification-avant.json)", !!was && !!p && was.marks.length === p.marks.length
      && was.marks.every(m => { const now = p.marks.find(item => item.id === m.id); return !!now && Math.abs(now.u - m.u) <= 0.002 && Math.abs(now.v - m.v) <= 0.002; })
      && Math.abs(was.chasseur.u - p.chasseur.u) <= 0.01 && Math.abs(was.chasseur.v - p.chasseur.v) <= 0.01, was ? {marquesAvant: was.marks.length, marquesApres: p?.marks.length} : "verification-avant.json absent : lancer d’abord --avant");
  }
} catch (err) { report.errors.push(String(err?.stack ?? err).slice(0, 500)); }
finally {
  check("aucune erreur de page", report.errors.length === 0, report.errors.length ? report.errors : undefined);
  report.reussies = report.assertions.filter(a => a.ok).length; report.echecs = report.assertions.filter(a => !a.ok).map(a => a.name);
  await writeFile(resolve(out, `verification${avant ? "-avant" : ""}${only ? "-" + [...only].join("_") : ""}.json`), JSON.stringify(report, null, 2)); await browser?.close(); server.close();
  console.log(`${report.reussies} / ${report.assertions.length} vérifications tenues (${tag})`);
  process.exitCode = report.echecs.length ? 1 : 0;
}
