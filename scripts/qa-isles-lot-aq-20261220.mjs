#!/usr/bin/env node
/**
 * Story ISLES-LOT-AQ — browser recipe (docs/campagne/ISLES_LOT_AQ_PHARE_CADRE_20261220.md) of the shaft of the Highland lighthouse, no longer cut
 * by the track that serves it, and of the frame of the « Plan de chasse » (key M) on an islet and on a large island, in the production
 * IslesModeV1 (archipelago) bundled with esbuild (tests/browser/isles-hud-aaa.fixture.tsx) and driven in Chromium, as
 * scripts/qa-isles-lot-an-20261220.mjs does. Only the QA hooks (window.__islesV1) and the key M are used. SwiftShader software rendering: the
 * captures show what is built and drawn, not the player's performance. Assets missing from the sparse checkout are served from
 * `git show HEAD:public/...`.
 *
 * Usage: node scripts/qa-isles-lot-aq-20261220.mjs [--avant] [scenes, e.g. phare,ilot,ile]
 *   --avant  the state before the lot: every tracked file the working tree changes is bundled as it is in HEAD (nothing is written to
 *            the tree). Captures are saved as `*-avant.*` and the report as verification-avant.json; the checks then state the defect.
 * Without it, the present files: captures `*-apres.*`, report verification.json. The report of the state before, when present, is read to
 * compare the plan of the large island mark by mark. Exit code 1 when a check fails.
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
const tag = avant ? "avant" : "apres", out = resolve(root, "production/qa/evidence/isles-lot-aq-20261220");
const git = (list, options = {}) => execFileSync("git", ["-C", root, ...list], {maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"], ...options});
// The state before: the tracked files the working tree changes, read in HEAD.
const changed = avant ? new Set(git(["diff", "--name-only", "HEAD"], {encoding: "utf8"}).split("\n").filter(Boolean)) : new Set();
// The plan opens on an islet only with the host of lot AP (`islesLevelDesignPlayLandOfZoneV1`). When the tree does not have it yet (the lot is not
// merged in this branch), the host alone is bundled from the branch of lot AP, in both states; nothing is written to the tree.
const HOST = "app/game/isles/islesLevelDesignPlayHostV1.ts", AP = "claude/isles-lot-ap-lame-plan-ilots-1220";
const hostFromAp = !/islesLevelDesignPlayLandOfZoneV1/.test(await readFile(resolve(root, HOST), "utf8"));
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
const MAP = JSON.parse(avant ? git(["show", "HEAD:app/game/data/islesLevelDesignPlayMapV1.json"], {encoding: "utf8"}) : await readFile(resolve(root, "app/game/data/islesLevelDesignPlayMapV1.json"), "utf8"));
const before = avant ? null : await readFile(resolve(out, "verification-avant.json"), "utf8").then(JSON.parse).catch(() => null);
const report = {story: "ISLES-LOT-AQ", etat: tag, startedAt: new Date().toISOString(), viewport: "960x540@1", fichiersLusDansHEAD: [...changed], hoteDuLotAP: hostFromAp ? AP + ":" + HOST : "celui de l’arbre", scenes: {}, errors: [], assertions: [],
  note: "SwiftShader (rendu logiciel) : captures de ce qui est construit et dessiné, pas une mesure de performance."};
const check = (name, ok, detail) => { report.assertions.push({name, ok: !!ok, ...(detail === undefined ? {} : {detail})}); console.log((ok ? "ok   " : "ÉCHEC ") + name + (detail === undefined ? "" : " " + JSON.stringify(detail))); };
let browser, page;
const q = (body, value) => page.evaluate(([s, v]) => { try { return new Function("q", "arg", "return (" + s + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
const fallen = async () => (await page.locator("text=LE CHASSEUR EST TOMBÉ").count()) > 0;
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

  // (1) The Highland lighthouse (zone 7.4). The subject is read in the running game: the tiles `pillar` within 8 m of the anchor of the zone
  // (the shaft is a disc of 3 tiles of radius there: 25 tiles), and what else stands in the square that holds them.
  if (want("phare")) {
    const rec = report.scenes.phare = {zone: "7.4"}, site = sites.find(s => s.id === "7.4");
    await q((q, s) => q.travel(s.x, s.z), {x: site.x + 14, z: site.z + 14}); await wait(2500);
    const tiles = await scan(site.x, site.z, 8), shaft = tiles.filter(t => t.kind === "pillar"), sol = Math.min(...tiles.map(t => t.height));
    const xs = shaft.map(t => t.x), zs = shaft.map(t => t.z), box = tiles.filter(t => t.x >= Math.min(...xs) && t.x <= Math.max(...xs) && t.z >= Math.min(...zs) && t.z <= Math.max(...zs));
    const kinds = {}; for (const t of box) { const key = t.kind + " " + round(t.height - sol); kinds[key] = (kinds[key] ?? 0) + 1; }
    Object.assign(rec, {ancre: [site.x, site.z], sol, tuilesDuFut: shaft.length, carreDuFut: box.length, dansLeCarre: kinds, plan: box.map(t => ({x: t.x - site.x, z: t.z - site.z, kind: t.kind, h: round(t.height - sol)}))});
    const piste = box.filter(t => t.kind === "mud" || t.kind === "road").length; rec.tuilesDePisteDansLeFut = piste;
    // Two views: 14 m east and south of the anchor (the side the track comes from), then nearer, south of the shaft.
    for (const [name, dx, dz] of [["1-phare-highland", 14, 14], ["1-phare-highland-sud", 1, 9]]) {
      await carry(site.x + dx, site.z + dz); const a = await actor();
      rec[name] = {hunter: {x: round(a.x - site.x), y: round(a.y - sol), z: round(a.z - site.z)}, fallen: await fallen()};
      await page.screenshot({path: resolve(out, `${name}-${tag}.jpg`), type: "jpeg", quality: 78});
    }
    if (avant) check("phare (avant) : la piste est dans le fût — défaut reproduit dans le jeu", piste > 0 && shaft.length < 25, {tuilesDuFut: shaft.length, tuilesDePiste: piste});
    else { check("phare : le fût est entier (25 tuiles de pilier, hautes de 33 m)", shaft.length === 25 && shaft.every(t => Math.abs(t.height - sol - 33) < 0.01), {tuilesDuFut: shaft.length});
      check("phare : aucune tuile de piste ni de route dans le carré du fût", piste === 0, {dansLeCarre: kinds}); }
    check("phare : le chasseur est en vie aux deux vues", !rec["1-phare-highland"].fallen && !rec["1-phare-highland-sud"].fallen);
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
      const cadre = p?.cadre ? p.cadre.split(",").map(Number) : null;
      check("îlot : le plan s’ouvre sur l’îlot du Navigateur", !!p && p.ouvert && p.terre === "navigator");
      check("îlot : le cadre ne s’étire plus jusqu’au débarcadère (côté = `cadre.minMetres`)", !!cadre && cadre[2] === MAP.cadre.minMetres, {cadre, debarcadereMetres: rec.debarcadereMetres});
      check("îlot : le débarcadère reste annoncé, accroché au bord du cadre avec sa distance", !!mark && mark.hors && mark.inside && Math.min(mark.u, 1 - mark.u, mark.v, 1 - mark.v) <= (MAP.cadre.bordMin ?? 0) + 0.01 && /\d+ m|km/.test(mark.texte ?? ""), mark);
      check("îlot : la statue et le chasseur sont dans le cadre, loin du bord", !!statue && !statue.hors && Math.abs(statue.u - 0.5) < 0.3 && Math.abs(statue.v - 0.5) < 0.3 && !!p?.chasseur && !p.chasseur.dehors, {statue, chasseur: p?.chasseur});
      check("îlot : la légende nomme toujours le débarcadère avec sa distance", !!p && p.proches.some(line => /Débarcadère|débarcadère/.test(line) && /\d+ m/.test(line)), p?.proches);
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
