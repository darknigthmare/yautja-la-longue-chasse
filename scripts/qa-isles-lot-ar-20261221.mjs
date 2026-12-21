#!/usr/bin/env node
/**
 * Story ISLES-LOT-AR — browser recipe: no beast inside the arena of a mission boss while the fight lasts (Hale, I-MP-08).
 * Doc: docs/campagne/ISLES_LOT_AR_ARENE_ENTRAINEMENT_20261221.md. Base: scripts/qa-isles-lot-ao-20261220.mjs (start of the fight).
 *
 * Assisted by hooks: missions before I-MP-08 marked done, the step of I-MP-08 forced to the glacier when the G of the radio
 * room does not reach it, places of the hunter (`travel`, `place`), healing (`calm`), and `arenaProbe` (lot AR, QA only),
 * which puts an ordinary beast of the world at a chosen point. Every other reading comes from the running game:
 * `bossArena`, `fauna`, `boss`, `damageBy`. SwiftShader software rendering: no performance measure.
 *
 * Usage: node scripts/qa-isles-lot-ar-20261221.mjs
 */
import {createServer} from "node:http";
import {readFile, writeFile, stat, mkdir} from "node:fs/promises";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."), req = createRequire(root + "/package.json");
const {build} = req("esbuild"); const {chromium} = req("playwright-core");
const out = resolve(root, "production/qa/evidence/isles-lot-ar-20261221"), prefix = "";
await mkdir(out, {recursive: true});
const data = async file => JSON.parse(await readFile(resolve(root, "app/game/data", file), "utf8"));
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(f => f.path.endsWith(".js")), css = bundle.outputFiles.find(f => f.path.endsWith(".css"));
const cache = new Map();
async function asset(url) {
  const local = resolve(root, "public." + url);
  try { if ((await stat(local)).isFile()) return readFile(local); } catch {}
  if (cache.has(url)) return cache.get(url);
  let bytes = null; try { bytes = execFileSync("git", ["-C", root, "show", "HEAD:public" + url], {maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"]}); } catch {}
  cache.set(url, bytes); return bytes;
}
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary"};
const server = createServer(async (rq, res) => {
  const url = decodeURIComponent((rq.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const bytes = await asset(url); if (!bytes) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {"content-type": types[extname(url)] ?? "application/octet-stream"}); res.end(bytes); return; }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"}); res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return; }
  res.writeHead(404); res.end();
});
const port = 43000 + Math.floor(Math.random() * 5000);
await new Promise(done => server.listen(port, "127.0.0.1", done));

const report = {story: "ISLES-LOT-AR", startedAt: new Date().toISOString(), viewport: "960x540@1", shots: [], checks: {}, errors: [],
  hooks: ["profilePatch (missions faites sauf I-MP-08)", "setHour", "forceWeather", "travel/place", "calm", "living().mission.step = 2 si le G ne l'atteint pas", "arenaProbe (bête posée dedans et au-dehors de l'arène)",
    "lectures : bossArena, fauna, boss, damageBy, missionPoint"],
  note: "SwiftShader (rendu logiciel) : aucune mesure de performance. Les bêtes sont posées par le crochet arenaProbe ; leur trajet ensuite vient du jeu."};
let browser, page;
const q = (body, value) => page.evaluate(([s, v]) => { try { return new Function("q", "arg", "return (" + s + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
const press = async (key, hold = 160) => { await page.keyboard.down(key); await wait(hold); await page.keyboard.up(key); await wait(140); };
const shot = async name => { const file = prefix + name + ".jpg"; await page.screenshot({path: resolve(out, file), type: "jpeg", quality: 66}); report.shots.push(file); };
const groundAt = async (x, z) => (await q((q, p) => q.mapTileAt(p.x, p.z), {x, z}))?.height ?? 0;
const round = value => Math.round(value * 10) / 10;
const finish = async code => {
  report.finishedAt = new Date().toISOString();
  report.ok = Object.values(report.checks).length > 0 && Object.values(report.checks).every(Boolean);
  await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 1));
  console.log(JSON.stringify({mode: report.mode, ok: report.ok, checks: report.checks, blocked: report.blocked ?? null, errors: report.errors.length}));
  await browser?.close(); server.close(); process.exit(code || (report.ok ? 0 : 1));
};
const site = id => q((q, z) => { const s = q.archipelago().sites.find(x => x.id === z); return s ? {x: s.x, z: s.z} : null; }, id);
const goTo = async (x, z, settle = 1800) => { await q((q, p) => q.place(p.x, p.z, p.y), {x, z, y: await groundAt(x, z)}); await wait(settle); };
const beastAt = id => q((q, i) => { const a = q.fauna().find(v => v.id === i); return a ? {x: a.x, z: a.z, dead: !!a.dead} : null; }, id);

try {
  browser = await chromium.launch({executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}});
  page.on("pageerror", error => report.errors.push(String(error).slice(0, 300)));
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.(), null, {timeout: 120000});
  await wait(2500);
  await q(q => q.forceWeather("clair"));
  const others = new Set();
  for (const file of ["islesMissionsV1.json", "islesMissionsIlesV1.json"]) for (const m of JSON.stringify(await data(file)).matchAll(/"(I-[A-Z]{2}-\d{2})"/g)) others.add(m[1]);
  const done = Object.fromEntries([...others].filter(id => !["I-MP-08", "I-SG-01"].includes(id)).map(id => [id, "done"]));
  await q((q, d) => { q.profilePatch({honor: 999999, reputationPenalty: 0, missions: {...q.profile().missions, ...d}}); q.setHour(12); }, done);
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  const station = await site("13.2"), glacier = await site("13.3");
  if (!station || !glacier) { report.blocked = "zones 13.2/13.3 introuvables"; await finish(1); }
  // Before the fight: no arena.
  report.checks.pasDArenaHorsCombat = (await q(q => q.bossArena())) === null;
  await q((q, p) => q.travel(p.x, p.z), station); await wait(3000);
  for (let i = 0; i < 4; i++) {
    const point = (await q(q => q.missionPoint?.() ?? null)) ?? station; await goTo(point.x, point.z); await q(q => q.calm());
    await press("g"); await wait(1200);
    if ((await q(q => q.missionState?.()?.step ?? 0)) >= 2) break;
    if (await q(q => q.living()?.riding)) { await press("g"); await wait(800); }
  }
  if ((await q(q => q.missionState?.()?.step ?? 0)) < 2) report.pasForce = await q(q => { const l = q.living(); if (l?.mission?.id === "I-MP-08") { l.mission.step = 2; return true; } return false; });
  await goTo(glacier.x + 150, glacier.z); await wait(2500);
  if (!(await q(q => q.boss()))) { await goTo(glacier.x + 40, glacier.z); await wait(3000); }
  const boss = await q(q => { const b = q.boss(); return b ? {status: b.status, x: b.x, z: b.z} : null; });
  report.checks.haleSeMontre = !!boss;
  if (!boss) { report.blocked = "Hale ne se montre pas"; await finish(1); }
  const arena = report.arena = await q(q => q.bossArena());
  report.checks.arenePendantLeCombat = !!arena && arena.radius > 0;
  if (!arena) { report.blocked = "aucune arène pendant le combat (statut " + boss.status + ")"; await finish(1); }
  await q(q => q.calm()); await shot("1-hale-arene");
  // Two beasts: one put 40 m inside the arena, one put 25 m beyond its edge, its goal across the arena.
  // Two different species of ordinary ground beasts of the world (arenaProbe takes the first beast of a species).
  const kinds = await q(q => [...new Set(q.fauna().filter(a => !a.dead && !String(a.id).startsWith("leg:")).map(a => a.species))]);
  report.especes = kinds;
  // Near the hunter (who stands 150 m east of Hale's origin), where the beasts are simulated: one inside the arena, 30 m from the
  // hunter; one outside, 219 m from the origin, its goal across the arena.
  const probe = async (x, z, taken, goal = {x, z}) => { for (const kind of kinds.filter(k => k !== taken?.species)) { const got = await q((q, p) => q.arenaProbe(p.x, p.z, p.s, p.gx, p.gz), {x, z, s: kind, gx: goal.x, gz: goal.z}); if (got?.id) return got; } return null; };
  const inside = await probe(arena.x + 120, arena.z, null);
  const outside = await probe(arena.x + 150, arena.z + 160, inside, {x: arena.x + 60, z: arena.z});
  report.betes = {dedans: inside, dehors: outside};
  report.positionsJusteApres = {dedans: await beastAt(inside?.id), dehors: await beastAt(outside?.id), chasseur: await q(q => { const a = q.actor(); return {x: a.x, z: a.z}; })};
  if (!inside?.id || !outside?.id || inside.id === outside.id) { report.blocked = "arenaProbe n'a pas posé deux bêtes"; await finish(1); }
  const ledger0 = await q(q => q.damageBy().ledger);
  const traces = {dedans: [], dehors: []}, dist = p => p ? Math.hypot(p.x - arena.x, p.z - arena.z) : null;
  for (let i = 0; i < 40; i++) {
    await wait(500);
    if (i % 4 === 0) await q(q => q.calm());
    const bi = await beastAt(inside.id), bo = await beastAt(outside.id); traces.dedans.push(round(dist(bi))); traces.dehors.push(round(dist(bo))); if (i % 10 === 0) (report.brut ??= []).push({i, bi, bo});
    if (i === 20) await shot("2-betes-pendant");
  }
  report.traces = traces;
  const still = await q(q => q.bossArena());
  report.areneEncoreActive = !!still;
  const ledger1 = await q(q => q.damageBy().ledger);
  report.ledger = {avant: ledger0, apres: ledger1};
  const bete = l => l?.by?.bete ?? 0;
  report.checks.betePosseeDedansSort = traces.dedans.at(-1) >= arena.radius - 1 || (traces.dedans.at(-1) > traces.dedans[0] + 10);
  report.checks.beteDehorsResteDehors = traces.dehors.filter(d => d !== null).every(d => d >= arena.radius - 1);
  report.checks.aucunDegatDeBeteDansLArene = JSON.stringify(bete(ledger1)) === JSON.stringify(bete(ledger0));
  await shot("3-betes-apres");
  await finish(0);
} catch (error) {
  report.errors.push(String(error?.stack ?? error).slice(0, 600)); report.checks.sansErreur = false; await finish(1);
}
